import type { Services } from '../application/Extensions.js';
import { EditorError } from '../domain/EditorError.js';
import { Tokenizer } from './Tokenizer.js';

export class CommandDispatcher {
  readonly #tokenizer = new Tokenizer();
  constructor(private readonly services: Services) {}
  async run(source: string): Promise<readonly string[]> {
    try {
      const [head, ...args] = this.#tokenizer.tokenize(source);
      if (!head) return [];
      const command = this.services.catalog.commands.get(head.value);
      if (!command) throw new EditorError('unknown command: ' + head.value);
      if (command.needsDocument) this.services.session.document();
      if (args.length < command.min || args.length > command.max) throw new EditorError('usage: ' + command.usage);
      const result = await command.run(args, this.services);
      if (typeof result === 'string') return [result];
      if (!Array.isArray(result) || result.some((line) => typeof line !== 'string'))
        throw new EditorError('invalid command output: ' + command.name);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return ['error: ' + message.replace(/[\r\n]+/gu, ' ')];
    }
  }
}

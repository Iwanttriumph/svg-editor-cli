import type { AttributeHandler } from '../Extensions.js';
import type { SvgDocument } from '../../domain/SvgDocument.js';
import type { EditCommand } from './EditCommand.js';
export class SetCommand implements EditCommand {
  constructor(
    private readonly id: string,
    private readonly attribute: string,
    private readonly value: string,
    private readonly handlers: readonly AttributeHandler[] = [],
  ) {}
  execute(document: SvgDocument): string {
    const shape = document.find(this.id);
    const hits = this.handlers.filter((h) => {
      const hit = h.handles(shape.clone(), this.attribute);
      if (typeof hit !== 'boolean') throw Error('invalid handler: ' + h.name);
      return hit;
    });
    if (hits.length > 1) throw new Error('ambiguous attribute: ' + this.attribute);
    if (hits[0]) {
      const summary = hits[0].apply(shape, this.attribute, this.value);
      if (summary !== undefined && typeof summary !== 'string') throw Error('invalid handler: ' + hits[0].name);
      if (summary) return summary;
    } else shape.setAttribute(this.attribute, this.value);
    return `${shape.label} updated: ${this.attribute}=${JSON.stringify(this.value)}`;
  }
}

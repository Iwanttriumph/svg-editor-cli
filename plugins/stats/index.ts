import type { Command, PluginContext, Services, Argument } from '../../src/application/Extensions.js';

export class Stats implements Command {
  readonly name = 'stats';
  readonly usage = 'stats';
  readonly min = 0;
  readonly max = 0;
  readonly needsDocument = true;
  run(_args: readonly Argument[], { session }: Services) {
    const counts = new Map<string, number>();
    let total = 0,
      containers = 0;
    for (const node of session.document().all()) {
      if (node.container) {
        containers++;
        continue;
      }
      counts.set(node.kind, (counts.get(node.kind) ?? 0) + 1);
      total++;
    }
    return [
      ...Array.from(counts, ([name, n]) => name + ': ' + n),
      '(total ' + total + ', containers ' + containers + ')',
    ].join('  ');
  }
}
export default {
  activate(ctx: PluginContext) {
    ctx.register('commands', new Stats());
  },
};

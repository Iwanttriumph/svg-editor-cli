import type { PluginContext, TreeDecorator } from '../../src/application/Extensions.js';
import type { Shape } from '../../src/domain/Shape.js';
import type { SvgDocument } from '../../src/domain/SvgDocument.js';

// Include child order locally. A post-order walk propagates changes without storing a copy of every subtree.
export class ModifiedStar implements TreeDecorator {
  readonly name = 'modified-star';
  #base = new Map<string | undefined, string>();
  #changed = new Set<string | undefined>();
  private signature(doc: SvgDocument, node?: Shape) {
    const attrs = node
      ? Object.entries(node.attributes()).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      : [doc.width, doc.height];
    return JSON.stringify([node?.kind, attrs, node?.text, (node ?? doc).children.map((n) => n.id)]);
  }
  saved(doc: SvgDocument) {
    this.#base.clear();
    this.#changed.clear();
    this.#base.set(undefined, this.signature(doc));
    for (const node of doc.all()) this.#base.set(node.id, this.signature(doc, node));
  }
  prepare(doc: SvgDocument) {
    this.#changed.clear();
    const visit = (node?: Shape) => {
      const children = (node ?? doc).children;
      for (const c of children) visit(c);
      if (this.#base.get(node?.id) !== this.signature(doc, node) || children.some((c) => this.#changed.has(c.id)))
        this.#changed.add(node?.id);
    };
    visit();
  }
  tag(node?: Shape) {
    return this.#changed.has(node?.id) ? '*' : '';
  }
}
export default {
  activate(ctx: PluginContext) {
    ctx.register('decorators', new ModifiedStar());
  },
};

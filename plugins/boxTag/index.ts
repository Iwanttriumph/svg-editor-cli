import type { PluginContext, TreeDecorator } from '../../src/application/Extensions.js';
import type { Shape } from '../../src/domain/Shape.js';
export class BoxTag implements TreeDecorator {
  readonly name = 'box-type-label';
  tag(node?: Shape) {
    return node?.kind === 'box' ? '(box)' : '';
  }
}
export default {
  activate(ctx: PluginContext) {
    ctx.register('decorators', new BoxTag());
  },
};

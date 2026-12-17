import { Group } from '../../src/domain/Group.js';
import { Rect } from '../../src/domain/Rect.js';
import { TextShape } from '../../src/domain/TextShape.js';
import { Numbers } from '../../src/domain/Numbers.js';
import type { Shape } from '../../src/domain/Shape.js';
import type { ShapeProvider } from '../../src/domain/ShapeProvider.js';
import type { AttributeHandler, PluginContext } from '../../src/application/Extensions.js';

export class Box extends Group {
  override get kind() {
    return 'box';
  }
  override get label() {
    return 'box#' + this.id;
  }
  override get creation() {
    return this.label + ' created (g#' + this.id + ' + rect#' + this.id + '-rect + text#' + this.id + '-label)';
  }
  override summary() {
    return 'g#' + this.id;
  }
  override get canUngroup() {
    return false;
  }
  part(suffix: 'rect' | 'label') {
    const child = this.children.find((s) => s.id === this.id + '-' + suffix);
    if (!child || child.type !== (suffix === 'rect' ? 'rect' : 'text'))
      throw new Error('invalid box part: ' + this.id + '-' + suffix);
    return child;
  }
  override remove(shape: Shape) {
    if (shape === this.part('rect') || shape === this.part('label'))
      throw new Error('protected component: ' + shape.id);
    return super.remove(shape);
  }
  override clone(): Box {
    const copy = this.copyPresentation(new Box(this.id));
    for (const child of this.children) copy.insert(child.clone());
    return copy;
  }
}
export class BoxProvider implements ShapeProvider {
  readonly name = 'box';
  constructor(private readonly fill: string) {}
  create(id: string, params: readonly string[]) {
    if (params.length !== 5) throw new Error('invalid parameters for box');
    const [x, y, w, h] = params.slice(0, 4).map((v) => Numbers.finite(v)) as [number, number, number, number];
    const box = new Box(id),
      rect = new Rect(id + '-rect', x, y, w, h);
    rect.setAttribute('fill', this.fill);
    box.insert(rect);
    box.insert(new TextShape(id + '-label', x + w / 8, y + h / 2 + 5, params[4]!));
    return box;
  }
  read(id: string, attrs: Readonly<Record<string, string>>) {
    const box = new Box(id);
    for (const [k, v] of Object.entries(attrs)) if (k !== 'id' && k !== 'transform') box.importPresentation(k, v);
    return box;
  }
  validate(target: Shape) {
    if (!(target instanceof Box)) throw new Error('invalid box');
    target.part('rect');
    target.part('label');
  }
}
class BoxAttributes implements AttributeHandler {
  readonly name = 'box-attributes';
  handles(target: Shape, key: string) {
    return target instanceof Box && (key === 'fill' || key === 'label');
  }
  apply(target: Shape, key: string, value: string) {
    if (!(target instanceof Box)) throw new Error('invalid box');
    if (key === 'fill') {
      target.part('rect').setAttribute('fill', value);
      return target.label + ' fill propagated to ' + target.id + '-rect';
    }
    target.part('label').setAttribute('text', value);
    return target.label + ' label updated: ' + JSON.stringify(value);
  }
}
export default {
  activate(ctx: PluginContext, options: Readonly<Record<string, unknown>>) {
    ctx.register('shapes', new BoxProvider(typeof options.fill === 'string' ? options.fill : '#4a90d9'));
    ctx.register('attributes', new BoxAttributes());
  },
};

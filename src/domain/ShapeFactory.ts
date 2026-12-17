import { EditorError } from './EditorError.js';
import type { ShapeProvider } from './ShapeProvider.js';
import type { Shape } from './Shape.js';

export class ShapeFactory {
  constructor(private readonly providers: ReadonlyMap<string, ShapeProvider>) {}
  private provider(type: string): ShapeProvider {
    const provider = this.providers.get(type);
    if (!provider) throw new EditorError(`unknown shape type: ${type} (is the plugin loaded?)`);
    return provider;
  }
  create(type: string, id: string, params: readonly string[]): Shape {
    const provider = this.provider(type);
    const shape = provider.create(id, params);
    if (shape.id !== id || shape.kind !== provider.name)
      throw new EditorError('invalid shape from ' + provider.name);
    provider.validate?.(shape);
    return shape;
  }
  fromSvg(type: string, id: string, attrs: Readonly<Record<string, string>>, text: string): Shape {
    const { 'data-kind': kind, ...rest } = attrs;
    const provider = this.provider(kind && this.providers.has(kind) ? kind : type);
    const shape = provider.read(id, rest, text);
    if (shape.type !== type || shape.kind !== provider.name || shape.id !== id)
      throw new EditorError('wrong SVG element for ' + provider.name);
    return shape;
  }
  validate(shape: Shape): void {
    this.provider(shape.kind).validate?.(shape);
  }
}

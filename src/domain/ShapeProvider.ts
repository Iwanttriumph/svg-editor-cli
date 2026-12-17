import type { Shape } from './Shape.js';
export interface ShapeProvider {
  readonly name: string;
  create(id: string, params: readonly string[]): Shape;
  read(id: string, attrs: Readonly<Record<string, string>>, text: string): Shape;
  validate?(shape: Shape): void;
}

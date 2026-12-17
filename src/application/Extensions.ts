import type { Shape } from '../domain/Shape.js';
import type { SvgDocument } from '../domain/SvgDocument.js';
import type { ShapeProvider } from '../domain/ShapeProvider.js';
import type { EditorSession } from './EditorSession.js';
import type { ShapeFactory } from '../domain/ShapeFactory.js';
import type { DocumentPresenter } from './DocumentPresenter.js';

export interface Argument {
  readonly value: string;
  readonly quoted: boolean;
}
export interface Services {
  session: Pick<EditorSession, 'document' | 'init' | 'read' | 'save' | 'canvas' | 'execute' | 'undo' | 'redo'>;
  factory: ShapeFactory;
  presenter: Pick<DocumentPresenter, 'tree' | 'show'>;
  catalog: Catalog;
}
export interface Command {
  readonly name: string;
  readonly usage: string;
  readonly min: number;
  readonly max: number;
  readonly needsDocument: boolean;
  run(
    args: readonly Argument[],
    services: Services,
  ): string | readonly string[] | Promise<string | readonly string[]>;
}
export interface AttributeHandler {
  readonly name: string;
  handles(target: Shape, attr: string): boolean;
  apply(target: Shape, attr: string, value: string): string | void;
}
export interface TreeDecorator {
  readonly name: string;
  saved?(document: SvgDocument): void;
  prepare?(document: SvgDocument): void;
  tag(node: Shape | undefined): string;
}
export interface Extensions {
  shapes: ShapeProvider;
  commands: Command;
  attributes: AttributeHandler;
  decorators: TreeDecorator;
}
export type Category = keyof Extensions;
export type Catalog = { readonly [K in Category]: ReadonlyMap<string, Extensions[K]> };
export interface PluginContext {
  register<K extends Category>(kind: K, extension: Extensions[K]): void;
}
export interface Plugin {
  activate(context: PluginContext, options: Readonly<Record<string, unknown>>): void | Promise<void>;
}

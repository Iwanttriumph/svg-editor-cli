import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { registerBuiltins } from '../../plugins/builtin/index.js';
import { Registry } from '../application/Registry.js';
import { EditorSession } from '../application/EditorSession.js';
import { DocumentPresenter } from '../application/DocumentPresenter.js';
import { CommandDispatcher } from '../cli/CommandDispatcher.js';
import { ShapeFactory } from '../domain/ShapeFactory.js';
import { FileDocumentStore } from '../infrastructure/FileDocumentStore.js';
import { XmlSvgCodec } from '../infrastructure/XmlSvgCodec.js';
import type { DocumentStore } from '../application/ports/DocumentStore.js';

export const root = fileURLToPath(new URL('../../../', import.meta.url));
export async function boot(store?: DocumentStore) {
  const registry = new Registry(),
    catalog = registry.catalog;
  const factory = new ShapeFactory(catalog.shapes);
  const session = new EditorSession(store ?? new FileDocumentStore(new XmlSvgCodec(factory)), catalog.decorators);
  const presenter = new DocumentPresenter(catalog.decorators);
  const services = { session, factory, presenter, catalog };
  const manifest = JSON.parse(
    readFileSync(new URL('../../../plugins/builtin/package.json', import.meta.url), 'utf8'),
  );
  await registry.install(
    {
      activate(ctx) {
        registerBuiltins(ctx, services);
      },
    },
    manifest,
  );
  return { ...services, registry, cli: new CommandDispatcher(services) };
}

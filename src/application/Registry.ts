import type { Catalog, Category, Extensions, Plugin, PluginContext } from './Extensions.js';
export const categories = ['shapes', 'commands', 'attributes', 'decorators'] as const;
export interface Manifest {
  name: string;
  contributes?: Partial<Record<Category, string[]>>;
}
type Maps = { [K in Category]: Map<string, Extensions[K]> };
function empty(): Maps {
  return { shapes: new Map(), commands: new Map(), attributes: new Map(), decorators: new Map() };
}
function describe(map: Catalog) {
  return categories.flatMap((key) => Array.from(map[key].keys(), (n) => key + '/' + n)).sort();
}
export class Registry {
  readonly #entries = empty();
  get catalog(): Catalog {
    return this.#entries;
  }
  async install(plugin: Plugin, manifest: Manifest, options: Record<string, unknown> = {}): Promise<void> {
    const staged = empty();
    let conflict: string | undefined;
    const context: PluginContext = {
      register: <K extends Category>(key: K, item: Extensions[K]) => {
        if (!categories.includes(key) || typeof item.name !== 'string' || !item.name.trim())
          throw new Error('invalid contribution');
        if (this.#entries[key].has(item.name) || staged[key].has(item.name)) {
          conflict = 'duplicate registration: ' + key + '/' + item.name;
          throw new Error(conflict);
        }
        const methods = {
          commands: ['run'],
          shapes: ['create', 'read'],
          attributes: ['handles', 'apply'],
          decorators: ['tag'],
        };
        for (const method of methods[key])
          if (typeof Reflect.get(item, method) !== 'function') throw new Error('invalid ' + key + '/' + item.name);
        staged[key].set(item.name, item);
      },
    };
    try {
      await plugin.activate(context, options);
      if (conflict) throw new Error(conflict);
    } catch (e) {
      throw new Error(
        conflict ?? `plugin failed to activate: ${manifest.name} (${e instanceof Error ? e.message : String(e)})`,
      );
    }
    const list = manifest.contributes ?? {};
    const declared = categories
      .flatMap((key) =>
        list[key] === undefined
          ? []
          : Array.isArray(list[key]) && list[key].every((n) => typeof n === 'string')
            ? [...new Set(list[key])].map((n) => key + '/' + n)
            : ['invalid'],
      )
      .sort();
    const actual = describe(staged);
    if (
      Object.keys(list).some((k) => !categories.includes(k as Category)) ||
      declared.length !== actual.length ||
      declared.some((x, i) => x !== actual[i])
    )
      throw new Error(
        `plugin manifest mismatch: ${manifest.name} (declared: ${declared.join(', ')}, registered: ${actual.join(', ')})`,
      );
    const commit = <K extends Category>(key: K) => {
      for (const [name, value] of staged[key]) this.#entries[key].set(name, value);
    };
    categories.forEach(commit);
  }
}

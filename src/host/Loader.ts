import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from '../application/Extensions.js';
import { Registry, type Manifest } from '../application/Registry.js';

export interface Entry {
  module: string;
  enabled?: boolean;
  options?: Record<string, unknown>;
  plugin?: () => Promise<Plugin>;
}
function object(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x);
}
function valid(x: unknown): x is Entry {
  return (
    object(x) &&
    typeof x.module === 'string' &&
    !!x.module.trim() &&
    (x.enabled === undefined || typeof x.enabled === 'boolean') &&
    (x.options === undefined || object(x.options)) &&
    !('plugin' in x)
  );
}
export function configuration(path: string, report: (s: string) => void): Entry[] {
  try {
    const data: unknown = JSON.parse(readFileSync(path, 'utf8'));
    if (object(data) && Array.isArray(data.plugins) && data.plugins.every(valid)) return data.plugins;
  } catch {
    /* malformed or unreadable config */
  }
  report('error: invalid plugin config');
  return [];
}
export async function load(registry: Registry, entries: Entry[], file: string, report: (s: string) => void) {
  const resolveModule = createRequire(resolve(file)).resolve;
  for (const entry of entries) {
    if (entry.enabled === false) continue;
    let target: string;
    try {
      target = resolveModule(entry.module);
    } catch {
      report('error: plugin not found: ' + entry.module);
      continue;
    }
    let name = entry.module;
    let manifest: Manifest, plugin: Plugin | undefined;
    try {
      let dir = dirname(target);
      while (!existsSync(join(dir, 'package.json')) && dirname(dir) !== dir) dir = dirname(dir);
      manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as Manifest;
      name = manifest.name;
      plugin = entry.plugin ? await entry.plugin() : (await import(pathToFileURL(target).href)).default;
    } catch (e) {
      report(`error: plugin failed to activate: ${name} (${e instanceof Error ? e.message : String(e)})`);
      continue;
    }
    if (!plugin) {
      report('error: plugin has no default export: ' + entry.module);
      continue;
    }
    try {
      await registry.install(plugin, manifest, entry.options);
    } catch (e) {
      report('error: ' + (e instanceof Error ? e.message : String(e)));
    }
  }
}

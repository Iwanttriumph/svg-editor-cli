import { readdir } from 'node:fs/promises';
import type { Command, PluginContext } from '../../src/application/Extensions.js';
interface Item {
  name: string;
  directory: boolean;
}
export interface Directory {
  cwd(): string;
  list(path: string): Promise<Item[]>;
}
export class NodeDirectory implements Directory {
  cwd() {
    return process.cwd();
  }
  async list(path: string) {
    return (await readdir(path, { withFileTypes: true })).map((entry) => ({
      name: entry.name,
      directory: entry.isDirectory(),
    }));
  }
}
export class Dir implements Command {
  readonly name = 'dir';
  readonly usage = 'dir';
  readonly min = 0;
  readonly max = 0;
  readonly needsDocument = false;
  constructor(private readonly fs: Directory) {}
  async run() {
    const path = this.fs.cwd();
    try {
      const rows = (await this.fs.list(path)).filter((e) => e.name !== '.' && e.name !== '..');
      rows.sort(
        (a, b) => Number(b.directory) - Number(a.directory) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
      );
      return rows.length
        ? rows.map((e) => (e.directory ? '[DIR]' : '[FILE]') + '  ' + e.name)
        : ['(empty directory)'];
    } catch {
      return ['error: cannot read directory: ' + path];
    }
  }
}
export default {
  activate(ctx: PluginContext) {
    ctx.register('commands', new Dir(new NodeDirectory()));
  },
};

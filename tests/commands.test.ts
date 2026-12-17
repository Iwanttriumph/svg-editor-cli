import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from '../src/host/Bootstrap.js';
import stats from '../plugins/stats/index.js';
import { Dir, NodeDirectory } from '../plugins/dir/index.js';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

test('stats is optional, traverses depth first and preserves history', async () => {
  const { registry, cli } = await boot();
  assert.deepEqual(await cli.run('stats'), ['error: unknown command: stats']);
  await registry.install(stats, { name: 'stats', contributes: { commands: ['stats'] } });
  assert.match((await cli.run('help'))[0]!, /stats/);
  await cli.run('init');
  assert.deepEqual(await cli.run('stats'), ['(total 0, containers 0)']);
  for (const line of [
    'create g parent',
    'create circle c 1 2 3',
    'create text t 1 2 A in parent',
    'create circle d 1 2 3 in parent',
  ])
    await cli.run(line);
  assert.deepEqual(await cli.run('stats'), ['text: 1  circle: 2  (total 3, containers 1)']);
  await cli.run('undo');
  assert.deepEqual(await cli.run('stats'), ['text: 1  circle: 1  (total 2, containers 1)']);
});
test('dir sorts hidden entries and handles empty/failed reads without touching the document', async () => {
  const { registry, cli } = await boot();
  assert.deepEqual(await cli.run('dir'), ['error: unknown command: dir']);
  let failure = false,
    empty = false;
  const dir = new Dir({
    cwd: () => '/demo',
    async list() {
      if (failure) throw Error();
      return empty
        ? []
        : ['b', 'z', '.hidden', 'a', '..', '.', 'c'].map((name) => ({
            name,
            directory: ['z', 'c'].includes(name),
          }));
    },
  });
  await registry.install(
    {
      activate(c) {
        c.register('commands', dir);
      },
    },
    { name: 'dir', contributes: { commands: ['dir'] } },
  );
  const expected = ['[DIR]  c', '[DIR]  z', '[FILE]  .hidden', '[FILE]  a', '[FILE]  b'];
  assert.deepEqual(await cli.run('dir'), expected);
  assert.deepEqual(await cli.run('dir'), expected);
  assert.deepEqual(await cli.run('dir bad'), ['error: usage: dir']);
  empty = true;
  assert.deepEqual(await cli.run('dir'), ['(empty directory)']);
  await cli.run('init');
  await cli.run('create g a');
  await cli.run('create g b');
  await cli.run('undo');
  const tree = await cli.run('tree');
  await cli.run('dir');
  failure = true;
  assert.deepEqual(await cli.run('dir'), ['error: cannot read directory: /demo']);
  assert.deepEqual(await cli.run('tree'), tree);
  assert.match((await cli.run('redo'))[0]!, /^redone/);
  await cli.run('undo');
  await cli.run('undo');
  assert.deepEqual(await cli.run('tree'), ['svg (800x600)']);
});
test('real adapter reads one level without following directories', async (t) => {
  const p = mkdtempSync(join(tmpdir(), 'dir-'));
  t.after(() => rmSync(p, { recursive: true, force: true }));
  mkdirSync(join(p, 'docs'));
  writeFileSync(join(p, 'docs', 'ignored'), '');
  writeFileSync(join(p, '.x'), '');
  const adapter = new NodeDirectory();
  adapter.cwd = () => p;
  assert.deepEqual(await new Dir(adapter).run(), ['[DIR]  docs', '[FILE]  .x']);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, cpSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { boot } from '../src/host/Bootstrap.js';
import { load } from '../src/host/Loader.js';
test('a config launch does not evaluate absent optional code packages', (t) => {
  const dir = mkdtempSync(resolve('.test-host-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const part of ['dist/src', 'dist/plugins/builtin', 'plugins/builtin'])
    cpSync(part, join(dir, part), { recursive: true });
  writeFileSync(join(dir, 'tiny.json'), '{"plugins":[{"module":"./uninstalled","enabled":false}]}');
  const result = execFileSync(process.execPath, ['dist/src/main.js', '--config', 'tiny.json'], {
    cwd: dir,
    input: 'init\ncreate circle c 1 2 3\nstats\n',
    encoding: 'utf8',
  });
  assert.match(result, /circle#c created\nerror: unknown command: stats/);
  assert.doesNotMatch(result, /plugin not found/);
});
test('stats counts box contents, dir preserves dirty state and failed imports keep current document', async (t) => {
  const { registry, cli } = await boot();
  await load(
    registry,
    ['stats', 'dir', 'box', 'star'].map((n) => ({ module: './plugins/' + n })),
    resolve('plugins.config.json'),
    assert.fail,
  );
  const dir = mkdtempSync(join(tmpdir(), 'broken-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'broken.svg');
  writeFileSync(file, '<svg><g id="broken" data-kind="box"/></svg>');
  await cli.run('init');
  await cli.run('create box x 0 0 100 20 Title');
  assert.deepEqual(await cli.run('stats'), ['rect: 1  text: 1  (total 2, containers 1)']);
  const previous = await cli.run('tree');
  await cli.run('dir');
  assert.deepEqual(await cli.run('tree'), previous);
  assert.match((await cli.run('read "' + file + '"'))[0]!, /^error:/);
  assert.deepEqual(await cli.run('tree'), previous);
  assert.match((await cli.run('undo'))[0]!, /^undone/);
});

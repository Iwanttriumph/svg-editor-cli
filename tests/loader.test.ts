import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { configuration, load } from '../src/host/Loader.js';
import { boot } from '../src/host/Bootstrap.js';

test('loader isolates failures and retains successful neighbours', async (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'registry-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const config = join(temp, 'plugins.json'),
    errors: string[] = [];
  const report = (s: string) => errors.push(s);
  const { registry, catalog, cli } = await boot();
  function fixture(name: string, body: string, names: string[] = []) {
    const dir = join(temp, name);
    mkdirSync(dir);
    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ name, type: 'module', contributes: { decorators: names } }),
    );
    writeFileSync(join(dir, 'index.js'), body);
  }
  const make = (s: string) =>
    'export default {activate(c,o){const add=name=>c.register("decorators",{name,tag(){return o.label??"!"}});' +
    s +
    '}}';
  fixture('before', make('add("first")'), ['first']);
  fixture('empty', 'export const x=1');
  fixture('wrong', make('add("leak")'), ['other']);
  fixture('boom', make('add("leak");throw Error("boom")'));
  fixture('dup', make('add("leak");add("first")'));
  fixture('broken', 'import "./missing.js"');
  fixture('after', make('add("last")'), ['last']);
  const entries = ['before', 'missing', 'empty', 'wrong', 'boom', 'dup', 'broken', 'after'].map((n) => ({
    module: './' + n,
    options: { label: 'OK' },
  }));
  await load(registry, [{ module: 'absent', enabled: false }, ...entries], config, report);
  assert.deepEqual(errors.slice(0, 5), [
    'error: plugin not found: ./missing',
    'error: plugin has no default export: ./empty',
    'error: plugin manifest mismatch: wrong (declared: decorators/other, registered: decorators/leak)',
    'error: plugin failed to activate: boom (boom)',
    'error: duplicate registration: decorators/first',
  ]);
  assert.match(errors[5]!, /^error: plugin failed to activate: broken/);
  assert.deepEqual([...catalog.decorators.keys()], ['first', 'last']);
  await cli.run('init');
  assert.deepEqual(await cli.run('tree'), ['svg (800x600) OK OK']);
  for (const raw of ['{', '{}', '{"plugins":[{"module":4}]}']) {
    writeFileSync(config, raw);
    assert.deepEqual(configuration(config, report), []);
    assert.equal(errors.at(-1), 'error: invalid plugin config');
  }
});

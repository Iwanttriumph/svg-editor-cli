import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
for (const [ref, exception] of [
  ['120d478', 'src/main.ts'],
  ['9e05efe', 'plugins.config.json'],
  ['f337b35', 'src/main.ts'],
]) {
  const parent = ref + '^';
  for (const dir of ['src', 'plugins', 'src/host', 'plugins/builtin']) assert.ok(git('ls-tree', parent, dir));
  const tags = ref === 'f337b35';
  const folders = tags ? ['plugins/boxTag', 'plugins/star'] : ['plugins/box'];
  for (const p of folders) {
    assert.equal(git('ls-tree', parent, p), '');
    assert.ok(git('ls-tree', ref, p));
  }
  const allowed = [exception, ...(tags ? ['plugins.config.json', 'examples/flowchart-box.svg'] : [])];
  const files = git('diff', '--name-only', parent, ref).split('\n');
  assert.ok(files.includes(exception));
  for (const f of files)
    assert.ok(allowed.includes(f) || folders.some((p) => f.startsWith(p + '/')) || /^(tests|doc)\//.test(f), f);
  const core = git(
    'diff',
    '--name-only',
    parent,
    ref,
    '--',
    'src',
    'plugins',
    ...folders.map((d) => ':(exclude)' + d),
    ':(exclude)src/main.ts',
  );
  assert.equal(core, '');
  console.log(ref, files.join(', '));
}

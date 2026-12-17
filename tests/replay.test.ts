import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, mkdirSync, writeFileSync, rmSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
for (const n of [2, 3])
  test('same bytes in code and configuration mode, transcript ' + n, (t) => {
    const cwd = mkdtempSync(join(tmpdir(), 'replay-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    mkdirSync(join(cwd, 'docs'));
    writeFileSync(join(cwd, '.hidden'), '');
    const input = readFileSync('doc/transcript/cli-' + n + '.txt');
    const run = (...args: string[]) =>
      execFileSync(process.execPath, [resolve('dist/src/main.js'), ...args], { cwd, input });
    const a = run();
    const path = join(cwd, 'flowchart-box.svg');
    const saved = n === 2 ? readFileSync(path) : null;
    if (saved) unlinkSync(path);
    const b = run('--config', resolve('plugins.config.json'));
    assert.deepEqual(a, b);
    assert.doesNotMatch(a.toString(), /^error:/m);
    if (saved) {
      assert.deepEqual(saved, readFileSync(path));
      assert.match(a.toString(), /g#n2 \(box\) \*/);
      assert.match(a.toString(), /8 elements/);
    } else assert.match(a.toString(), /\[DIR\]  docs\n\[FILE\]  .hidden/);
    assert.deepEqual(a, readFileSync('doc/transcript/cli-' + n + '.expected'));
  });

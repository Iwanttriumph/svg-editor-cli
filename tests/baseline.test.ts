import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
test('bare and empty config both match the final capture byte for byte', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'base-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, 'empty.json'), '{"plugins":[]}');
  for (const args of [['--bare'], ['--config', 'empty.json']]) {
    cpSync('examples', join(cwd, 'examples'), { recursive: true });
    const actual = execFileSync(process.execPath, [resolve('dist/src/main.js'), ...args], {
      cwd,
      input: readFileSync('doc/transcript/cli-1.txt'),
    });
    assert.deepEqual(actual, readFileSync('doc/transcript/cli-1.expected'));
  }
});

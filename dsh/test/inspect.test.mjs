import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NativeToolRegistry } from '@deepseek-ai/dsh-tools/pipeline';
import { apply } from '../dist/index.js';
import { inspect, inspectFile } from '../dist/inspect.js';
test('real native registry accepts the plugin and inspects CLI output', async () => {
  const tools = new NativeToolRegistry();
  apply({ tools });
  const tool = tools.get('svg_inspect');
  assert.equal(tool.name, 'svg_inspect');
  const report = await tool.execute({ path: 'examples/flowchart-box.svg' }, {});
  assert.equal(report.valid, true);
  assert.equal(report.shapes, 5);
  assert.equal(report.elements, 8);
  assert.equal(report.hierarchy.find((n) => n.id === 'n2-rect').depth, 3);
  await assert.rejects(tool.execute({}, {}));
});
test('all structural faults, malformed syntax and forbidden DTD', async () => {
  const result = await inspectFile('examples/broken.svg');
  assert.equal(result.issues.length, 3);
  assert.deepEqual(
    result.issues.map((i) => i.line),
    [6, 3, 2],
  );
  assert.equal((await inspectFile('examples/truncated.svg')).complete, false);
  assert.equal(inspect('<!DOCTYPE svg><svg/>').complete, false);
});
test('workspace and file extension boundaries', async () => {
  await assert.rejects(inspectFile('../examples/flowchart-box.svg'), /工作区/);
  await assert.rejects(inspectFile('package.json'), /工作区/);
});

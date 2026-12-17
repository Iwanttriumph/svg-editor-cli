import { test } from 'node:test';
import assert from 'node:assert/strict';
import box, { BoxProvider } from '../plugins/box/index.js';
import { boot } from '../src/host/Bootstrap.js';
import { XmlSvgCodec } from '../src/infrastructure/XmlSvgCodec.js';
import { SetCommand } from '../src/application/commands/SetCommand.js';
import type { AttributeHandler } from '../src/application/Extensions.js';
const setup = async () => {
  const app = await boot();
  await app.registry.install(box, {
    name: 'box',
    contributes: { shapes: ['box'], attributes: ['box-attributes'] },
  });
  await app.cli.run('init');
  return app;
};
test('isolated box provider has stable derived IDs, independent snapshots and movement', () => {
  const p = new BoxProvider('red'),
    b = p.create('n', ['0', '0', '80', '20', 'A']),
    other = b.clone();
  other.move(5, 7);
  assert.equal(other.part('label').attributes().x, '15');
  assert.equal(b.part('label').attributes().x, '10');
  assert.equal(b.part('rect').attributes().fill, 'red');
});
test('composite ID preflight, nesting, protection, encoding, fallback and malformed reads', async () => {
  const { cli, session, factory } = await setup();
  const codec = new XmlSvgCodec(factory);
  await cli.run('create g collision-label');
  assert.match((await cli.run('create box collision 0 0 10 10 B'))[0]!, /id already exists/);
  assert.equal(session.document().has('collision'), false);
  await cli.run('create box b 10 20 30 40 A');
  await cli.run('create box n 0 0 1 1 B in b');
  await cli.run('create g dest');
  for (const cmd of ['ungroup b', 'delete b-rect', 'addto dest b-label', 'group x b-rect', 'ungroup n']) {
    assert.match((await cli.run(cmd))[0]!, /^error:/, cmd);
  }
  await cli.run('move b 2 3');
  const data = codec.encode(session.document());
  assert.match(data, /data-kind="box"/);
  assert.equal(codec.decode(data).document.find('n').kind, 'box');
  assert.equal(codec.decode(data).document.find('n-rect').attributes().x, '2');
  assert.equal(new XmlSvgCodec((await boot()).factory).decode(data).document.find('b').kind, 'g');
  for (const part of ['', '<circle id="b-rect"/>', '<rect id="b-label"/>'])
    assert.throws(
      () => codec.decode('<svg><g id="b" data-kind="box"><text id="b-label">A</text>' + part + '</g></svg>'),
      /invalid box part|id already exists/,
    );
});
test('set on box: one history entry per command, conflicts and partial changes roll back', async () => {
  const { cli, session } = await setup();
  await cli.run('create box n 1 2 3 4 A');
  const value = () => [
    session.document().find('n-rect').attributes().fill,
    session.document().find('n-label').text,
  ];
  await cli.run('set n fill red');
  assert.deepEqual(value(), ['red', 'A']);
  await cli.run('undo');
  assert.deepEqual(value(), ['#4a90d9', 'A']);
  await cli.run('redo');
  assert.deepEqual(value(), ['red', 'A']);
  await cli.run('set n label "处理数据 v2"');
  assert.deepEqual(value(), ['red', '处理数据 v2']);
  await cli.run('undo');
  assert.deepEqual(value(), ['red', 'A']);
  const bad: AttributeHandler = {
    name: 'bad',
    handles: () => true,
    apply(s) {
      s.children[0]!.setAttribute('fill', 'bad');
      throw Error('intentional');
    },
  };
  assert.throws(() => session.execute(new SetCommand('n', 'fill', 'x', [bad])), /intentional/);
  assert.throws(
    () => session.execute(new SetCommand('n', 'fill', 'x', [bad, { ...bad, name: 'other' }])),
    /ambiguous/,
  );
  assert.deepEqual(value(), ['red', 'A']);
  await cli.run('redo');
  assert.deepEqual(value(), ['red', '处理数据 v2']);
  await cli.run('undo');
  await cli.run('undo');
  assert.deepEqual(value(), ['#4a90d9', 'A']);
  assert.deepEqual(await cli.run('set n-rect label X'), ['error: unknown attribute: label']);
  await cli.run('set n-rect fill blue');
  assert.equal(value()[0], 'blue');
});

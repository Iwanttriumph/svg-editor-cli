import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from '../src/host/Bootstrap.js';
import { MemoryStore } from './MemoryStore.js';
import star from '../plugins/star/index.js';
import { BoxTag } from '../plugins/boxTag/index.js';
import { Group } from '../src/domain/Group.js';
test('box tag depends on public kind only', () => {
  const tag = new BoxTag();
  class Special extends Group {
    override get kind() {
      return 'box';
    }
  }
  assert.equal(tag.tag(new Special('n')), '(box)');
  assert.equal(tag.tag(new Group('g')), '');
  assert.equal(tag.tag(), '');
});
test('modified-star marks new nodes and ancestors and clears on save, undo and read', async () => {
  const { registry, cli } = await boot(new MemoryStore());
  await registry.install(star, { name: 'star', contributes: { decorators: ['modified-star'] } });
  const tree = async () => (await cli.run('tree'))[0]!;
  await cli.run('init');
  assert.doesNotMatch(await tree(), /\*/);
  await cli.run('create g group');
  await cli.run('create text t 1 2 A in group');
  assert.equal((await tree()).match(/\*/g)?.length, 3);
  await cli.run('save x.svg');
  assert.doesNotMatch(await tree(), /\*/);
  await cli.run('set t text B');
  assert.equal((await tree()).match(/\*/g)?.length, 3);
  await cli.run('undo');
  assert.doesNotMatch(await tree(), /\*/);
  await cli.run('redo');
  assert.match(await tree(), /B.*\*/);
  await cli.run('read x.svg');
  assert.doesNotMatch(await tree(), /\*/);
  await cli.run('delete t');
  assert.equal((await tree()).match(/\*/g)?.length, 2);
});

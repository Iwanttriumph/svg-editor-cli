import { test } from 'node:test';
import assert from 'node:assert/strict';
import { outline } from '../src/outline';
test('nesting, no id, quoted > and source ranges after Unicode', () => {
  const s = '<svg>\r\n<!-- 🌱 --><g id="main"><rect id="r" a=">"/><text>字</text></g></svg>';
  const group=outline(s)[0]!.children[0]!;
  assert.equal(group.name,'g#main');
  assert.deepEqual(group.children.map(n=>n.name),['rect#r','text']);
  const rect=group.children[0]!;
  assert.equal(s.slice(rect.start,rect.end),'<rect id="r" a=">"/>');
});
test('editing through a transient malformed document recovers',()=>{
  assert.deepEqual(outline('<svg><g></svg>'),[]);
  assert.deepEqual(outline('<svg><'),[]);
  assert.equal(outline('<svg id="new"/>')[0]?.name,'svg#new');
});

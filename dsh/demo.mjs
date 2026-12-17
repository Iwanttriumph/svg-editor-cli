import { NativeToolRegistry } from '@deepseek-ai/dsh-tools/pipeline';
import { apply } from './dist/index.js';
const tools = new NativeToolRegistry();
apply({ tools });
const inspector = tools.get('svg_inspect');
for (const path of process.argv.length > 2
  ? process.argv.slice(2)
  : ['examples/flowchart-box.svg', 'examples/broken.svg', 'examples/truncated.svg']) {
  const result = await inspector.execute({ path }, {});
  console.log(JSON.stringify({ tool: inspector.name, path, result }, null, 2));
}

import { defineTool, type ToolRegistry } from '@deepseek-ai/dsh-tools';
import { inspectFile } from './inspect.js';
export const name = 'svg-inspector';
export const inject = ['tools'];
export function apply(ctx: { tools: Pick<ToolRegistry, 'register'> }) {
  const root = process.cwd();
  ctx.tools.register(
    defineTool({
      name: 'svg_inspect',
      description: '只读检查启动工作区内的 SVG，报告层级、计数、重复 ID、XML 错误与 box 结构修复建议。',
      parameters: { path: { type: 'string', required: true, description: '相对启动目录的 .svg 路径' } },
      output: {
        schema: { type: 'json' },
        render: (_args, result) => [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      },
      async execute({ path }) {
        try {
          return await inspectFile(path, root);
        } catch (e) {
          return {
            valid: false,
            complete: false,
            error: e instanceof Error && 'code' in e ? '文件不存在或无法读取' : String(e),
          };
        }
      },
    }),
  );
}

import { realpath, readFile, stat } from 'node:fs/promises';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { SaxesParser } from 'saxes';

type ElementInfo = { tag: string; id: string; line: number; depth: number; children: ElementInfo[]; box: boolean };
type Issue = { line: number; problem: string; fix: string };
type Report =
  | { valid: boolean; complete: false; issues: Issue[] }
  | {
      valid: boolean;
      complete: true;
      issues: Issue[];
      elements: number;
      shapes: number;
      counts: Record<string, number>;
      hierarchy: { tag: string; id: string; line: number; depth: number }[];
    };
export function inspect(xml: string): Report {
  const issues: Issue[] = [];
  const counts: Record<string, number> = Object.create(null);
  const nodes: ElementInfo[] = [],
    stack: ElementInfo[] = [];
  const ids = new Map<string, number>();
  const p = new SaxesParser({ xmlns: true });
  let line = 1;
  const issue = (line: number, problem: string, fix: string) => issues.push({ line, problem, fix });
  p.on('doctype', () => {
    throw Error('不支持 DOCTYPE');
  });
  p.on('opentagstart', () => {
    line = p.line;
  });
  p.on('opentag', (tag) => {
    const id = tag.attributes.id?.value ?? '';
    const node = {
      id,
      tag: tag.local,
      line,
      depth: stack.length,
      children: [],
      box: tag.attributes['data-kind']?.value === 'box',
    };
    if (stack.length === 0 && node.tag !== 'svg') issue(line, '根元素不是 svg', '使用 <svg> 包裹图形');
    if (id && ids.has(id))
      issue(line, '重复 ID ' + id + '，首次出现在第 ' + ids.get(id) + ' 行', '重命名重复节点并更新引用');
    if (id && !ids.has(id)) ids.set(id, line);
    if (stack.length) counts[node.tag] = (counts[node.tag] ?? 0) + 1;
    stack.at(-1)?.children.push(node);
    nodes.push(node);
    stack.push(node);
  });
  p.on('closetag', () => {
    stack.pop();
  });
  try {
    p.write(xml).close();
  } catch (e) {
    issue(
      p.line,
      'XML 解析失败 ' + (e instanceof Error ? e.message : '异常'),
      '检查标签闭合、引号和转义后重新检查',
    );
    return { valid: false, complete: false, issues };
  }
  for (const node of nodes.filter((n) => n.box)) {
    if (node.tag !== 'g' || !node.id) {
      issue(node.line, 'box 必须是带 ID 的 g', '补齐 g 容器及唯一 ID');
      continue;
    }
    for (const [suffix, type] of [
      ['rect', 'rect'],
      ['label', 'text'],
    ]) {
      const id = node.id + '-' + suffix;
      const part = node.children.find((c) => c.id === id);
      if (part?.tag !== type)
        issue(
          part?.line ?? node.line,
          (part ? '类型错误 ' : '缺少子部件 ') + id,
          '确保该 box 直接包含 <' + type + ' id="' + id + '">',
        );
    }
  }
  const hierarchy = nodes.map(({ tag, id, line, depth }) => ({ tag, id, line, depth }));
  const leafTags = new Set([
    'rect',
    'circle',
    'line',
    'ellipse',
    'text',
    'path',
    'polygon',
    'polyline',
    'image',
    'use',
  ]);
  return {
    valid: issues.length === 0,
    complete: true,
    elements: nodes.length - 1,
    shapes: nodes.filter((n) => leafTags.has(n.tag)).length,
    counts,
    hierarchy,
    issues,
  };
}
export async function inspectFile(file: string, workspace = process.cwd()) {
  const root = await realpath(workspace);
  const path = await realpath(resolve(root, file));
  const local = relative(root, path);
  if (
    isAbsolute(local) ||
    local === '..' ||
    local.startsWith('..' + sep) ||
    extname(path).toLowerCase() !== '.svg'
  )
    throw Error('仅支持工作区内的 SVG 文件');
  const info = await stat(path);
  if (!info.isFile() || info.size > 2 * 1024 * 1024) throw Error('请选择不超过 2 MiB 的 SVG 文件');
  return inspect(await readFile(path, 'utf8'));
}

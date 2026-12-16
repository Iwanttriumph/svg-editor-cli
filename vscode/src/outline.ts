import { SaxesParser } from 'saxes';

export interface SymbolNode {
  name: string;
  start: number;
  end: number;
  tagLength: number;
  children: SymbolNode[];
}

// Saxes reports offsets after a token; VS Code also counts UTF-16 code units.
export function outline(xml: string): SymbolNode[] {
  const roots: SymbolNode[] = [], stack: SymbolNode[] = [];
  const parser = new SaxesParser();
  let start = 0;
  parser.on('doctype', () => { throw new Error('unsupported doctype'); });
  parser.on('opentagstart', () => { start = xml.lastIndexOf('<', parser.position - 1); });
  parser.on('opentag', tag => {
    const id = tag.attributes.id;
    const node: SymbolNode = {
      name: id ? tag.name + '#' + id : tag.name,
      start, end: parser.position, tagLength: tag.name.length, children: []
    };
    (stack.at(-1)?.children ?? roots).push(node);
    stack.push(node);
  });
  parser.on('closetag', () => { stack.pop()!.end = parser.position; });
  try {
    parser.write(xml).close();
    return roots;
  } catch { return []; }
}

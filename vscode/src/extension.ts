import * as vs from 'vscode';
import { outline, type SymbolNode } from './outline';

class SvgBadge implements vs.FileDecorationProvider {
  async provideFileDecoration(uri: vs.Uri) {
    if (!/\.svg$/i.test(uri.path)) return;
    try {
      const stat = await vs.workspace.fs.stat(uri);
      if (stat.type & vs.FileType.File) return new vs.FileDecoration('[]', 'SVG');
    } catch { /* the file may have been deleted */ }
  }
}

class SvgOutline implements vs.DocumentSymbolProvider {
  provideDocumentSymbols(doc: vs.TextDocument) {
    const convert = (node: SymbolNode): vs.DocumentSymbol => {
      const range = (a: number,b: number) => new vs.Range(doc.positionAt(a),doc.positionAt(b));
      const symbol = new vs.DocumentSymbol(node.name, '',
        node.children.length ? vs.SymbolKind.Namespace : vs.SymbolKind.Field,
        range(node.start,node.end), range(node.start+1,node.start+1+node.tagLength));
      symbol.children = node.children.map(convert);
      return symbol;
    };
    return outline(doc.getText()).map(convert);
  }
}

export function activate(context: vs.ExtensionContext) {
  const badge = new SvgBadge();
  context.subscriptions.push(
    vs.window.registerFileDecorationProvider(badge),
    vs.languages.registerDocumentSymbolProvider({pattern:'**/*.[sS][vV][gG]'}, new SvgOutline())
  );
  return { badge };
}

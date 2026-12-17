import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import ts from 'ts-ast';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const roles = {
  main: '启动与代码装配',
  Loader: '配置解析与包加载',
  Bootstrap: '组装内置服务',
  Extensions: '公开扩展契约',
  Registry: '暂存、校验与提交',
  ShapeFactory: '构造与读回分派',
  ShapeProvider: '图形契约',
  DocumentPresenter: '结构树与属性呈现',
  EditorSession: '文档生命周期',
  CommandDispatcher: '命令查找与校验',
  CommandHistory: '编辑事务与双栈',
  DocumentSnapshot: '保存副本',
  SvgDocument: '树结构与 ID 唯一性',
  XmlSvgCodec: 'SVG 解码与序列化',
  FileDocumentStore: '磁盘持久化',
  UniformTransform: '变换合成',
  Numbers: '数值校验',
  EditorError: '领域异常',
  Token: '词元结构',
  Tokenizer: '分词',
  Repl: '交互与管道',
  SvgCodec: '编解码端口',
  DocumentStore: '存储端口',
  extension: '注册文件标记与符号',
  outline: '带源位置的解析',
  shapes: '六种图形注册',
};
function complexity(code) {
  const t = ts.createSourceFile('file.ts', code, ts.ScriptTarget.Latest),
    k = ts.SyntaxKind;
  let cc = 0;
  function visit(n) {
    if (
      (ts.isFunctionLike(n) && n.body) ||
      [
        k.IfStatement,
        k.ConditionalExpression,
        k.CaseClause,
        k.CatchClause,
        k.ForStatement,
        k.ForOfStatement,
        k.ForInStatement,
        k.WhileStatement,
        k.DoStatement,
        k.AmpersandAmpersandToken,
        k.BarBarToken,
        k.QuestionQuestionToken,
      ].includes(n.kind)
    )
      cc++;
    ts.forEachChild(n, visit);
  }
  visit(t);
  return cc;
}
function collect(ref) {
  const files = git('ls-tree', '-r', '--name-only', ref, '--', 'src', 'plugins', 'vscode/src')
    .split('\n')
    .filter((f) => /\.[jt]s$/.test(f));
  return files.map((file) => {
    const code = git('show', ref + ':' + file);
    const [area, pkg] = file.split('/');
    const group =
      area === 'vscode'
        ? 'VS Code'
        : area === 'plugins'
          ? '插件'
          : file === 'src/main.ts' || pkg === 'host'
            ? '装配处'
            : '内核';
    const name = file.split('/').pop().split('.')[0];
    const role =
      roles[name] ??
      (file.endsWith('index.js')
        ? pkg + ' 模块入口'
        : group === '插件'
          ? pkg + ' 功能注册'
          : name.endsWith('Command')
            ? name + ' 编辑操作'
            : name + ' 图形模型');
    return { file, group, role, loc: code.trimEnd().split('\n').length, cc: complexity(code) };
  });
}
const [a, b] = process.argv.slice(2);
const before = collect(a ?? 'final'),
  after = collect(b ?? 'p2');
function totals(items, group) {
  const sub = items.filter((r) => (group === 'CLI' ? r.group !== 'VS Code' : r.group === group));
  return ['loc', 'cc'].map((k) => sub.reduce((s, r) => s + r[k], 0));
}
const rows = ['内核', '装配处', '插件', 'CLI', 'VS Code'].map((g) => {
  const [l, c] = totals(before, g),
    [n, d] = totals(after, g);
  return [g, l, n, n - l, c, d, d - c];
});
const table = rows.map((row) => '| ' + row.join(' | ') + ' |').join('\n');
mkdirSync('docs/metrics', { recursive: true });
writeFileSync(
  'docs/metrics/report.md',
  `# Git 源码度量

由 scripts/metrics.mjs 读取两个 Git 树。物理行数包含空行与注释。圈复杂度按每个有函数体的函数、方法或箭头函数计 1，每个 if、三元表达式、循环、非默认 case、catch、&&、||、?? 加 1。只计运行源码，排除测试、依赖、构建产物与 dsh。VS Code 单列。

| 区域 | 基线行数 | 当前行数 | 增量 | 基线 CC | 当前 CC | 增量 |
|---|---:|---:|---:|---:|---:|---:|
${table}

## 当前文件职责

| 文件 | 范围 | 职责 | 行数 | CC |
|---|---|---|---:|---:|
${after.map((r) => '| ' + [r.file, r.group, r.role, r.loc, r.cc].join(' | ') + ' |').join('\n')}
`,
);
console.log(table);

# Git 源码度量

由 scripts/metrics.mjs 读取两个 Git 树。物理行数包含空行与注释。圈复杂度按每个有函数体的函数、方法或箭头函数计 1，每个 if、三元表达式、循环、非默认 case、catch、&&、||、?? 加 1。只计运行源码，排除测试、依赖、构建产物与 dsh。VS Code 单列。

| 区域 | 基线行数 | 当前行数 | 增量 | 基线 CC | 当前 CC | 增量 |
|---|---:|---:|---:|---:|---:|---:|
| 内核 | 772 | 851 | 79 | 373 | 369 | -4 |
| 装配处 | 10 | 117 | 107 | 0 | 36 | 36 |
| 插件 | 0 | 248 | 248 | 0 | 60 | 60 |
| CLI | 782 | 1216 | 434 | 373 | 465 | 92 |
| VS Code | 0 | 67 | 67 | 0 | 17 | 17 |

## 当前文件职责

| 文件 | 范围 | 职责 | 行数 | CC |
|---|---|---|---:|---:|
| plugins/builtin/index.ts | 插件 | builtin 功能注册 | 165 | 35 |
| plugins/builtin/shapes.ts | 插件 | 六种图形注册 | 83 | 25 |
| src/application/CommandHistory.ts | 内核 | 编辑事务与双栈 | 34 | 8 |
| src/application/DocumentPresenter.ts | 内核 | 结构树与属性呈现 | 29 | 17 |
| src/application/DocumentSnapshot.ts | 内核 | 保存副本 | 6 | 2 |
| src/application/EditorSession.ts | 内核 | 文档生命周期 | 50 | 19 |
| src/application/Extensions.ts | 内核 | 公开扩展契约 | 53 | 0 |
| src/application/Registry.ts | 内核 | 暂存、校验与提交 | 72 | 28 |
| src/application/commands/AddToCommand.ts | 内核 | AddToCommand 编辑操作 | 6 | 2 |
| src/application/commands/BackCommand.ts | 内核 | BackCommand 编辑操作 | 6 | 2 |
| src/application/commands/CreateCommand.ts | 内核 | CreateCommand 编辑操作 | 11 | 3 |
| src/application/commands/DeleteCommand.ts | 内核 | DeleteCommand 编辑操作 | 6 | 2 |
| src/application/commands/EditCommand.ts | 内核 | EditCommand 编辑操作 | 2 | 0 |
| src/application/commands/FrontCommand.ts | 内核 | FrontCommand 编辑操作 | 6 | 2 |
| src/application/commands/GroupCommand.ts | 内核 | GroupCommand 编辑操作 | 6 | 2 |
| src/application/commands/MoveCommand.ts | 内核 | MoveCommand 编辑操作 | 10 | 2 |
| src/application/commands/ScaleCommand.ts | 内核 | ScaleCommand 编辑操作 | 6 | 2 |
| src/application/commands/SetCommand.ts | 内核 | SetCommand 编辑操作 | 16 | 6 |
| src/application/commands/UngroupCommand.ts | 内核 | UngroupCommand 编辑操作 | 6 | 2 |
| src/application/ports/DocumentStore.ts | 内核 | 存储端口 | 6 | 0 |
| src/application/ports/SvgCodec.ts | 内核 | 编解码端口 | 3 | 0 |
| src/cli/CommandDispatcher.ts | 内核 | 命令查找与校验 | 23 | 10 |
| src/cli/Repl.ts | 内核 | 交互与管道 | 17 | 7 |
| src/cli/Token.ts | 内核 | 词元结构 | 1 | 0 |
| src/cli/Tokenizer.ts | 内核 | 分词 | 33 | 16 |
| src/domain/Circle.ts | 内核 | Circle 图形模型 | 7 | 3 |
| src/domain/EditorError.ts | 内核 | 领域异常 | 3 | 1 |
| src/domain/Ellipse.ts | 内核 | Ellipse 图形模型 | 7 | 3 |
| src/domain/Group.ts | 内核 | Group 图形模型 | 29 | 21 |
| src/domain/Line.ts | 内核 | Line 图形模型 | 7 | 3 |
| src/domain/Numbers.ts | 内核 | 数值校验 | 16 | 8 |
| src/domain/Rect.ts | 内核 | Rect 图形模型 | 7 | 3 |
| src/domain/Shape.ts | 内核 | Shape 图形模型 | 64 | 38 |
| src/domain/ShapeFactory.ts | 内核 | 构造与读回分派 | 28 | 9 |
| src/domain/ShapeProvider.ts | 内核 | 图形契约 | 7 | 0 |
| src/domain/SvgDocument.ts | 内核 | 树结构与 ID 唯一性 | 90 | 54 |
| src/domain/TextShape.ts | 内核 | TextShape 图形模型 | 13 | 6 |
| src/host/Bootstrap.ts | 装配处 | 组装内置服务 | 33 | 3 |
| src/host/Loader.ts | 装配处 | 配置解析与包加载 | 70 | 28 |
| src/infrastructure/FileDocumentStore.ts | 内核 | 磁盘持久化 | 25 | 6 |
| src/infrastructure/UniformTransform.ts | 内核 | 变换合成 | 34 | 14 |
| src/infrastructure/XmlSvgCodec.ts | 内核 | SVG 解码与序列化 | 106 | 68 |
| src/main.ts | 装配处 | 启动与代码装配 | 14 | 5 |
| vscode/src/extension.ts | VS Code | 注册文件标记与符号 | 35 | 9 |
| vscode/src/outline.ts | VS Code | 带源位置的解析 | 32 | 8 |

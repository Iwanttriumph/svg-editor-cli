# 从 SVG 编辑器到插件框架

**高级软件开发技术 · Lab2 · 第 28 组**　[项目仓库与运行入口](https://github.com/Iwanttriumph/svg-editor-cli/tree/p2)　[Phase 1 基线](https://github.com/Iwanttriumph/svg-editor-cli/tree/final)　[完整测试](https://github.com/Iwanttriumph/svg-editor-cli/tree/p2/tests)

## 1　用一份流程图串起三种扩展

流程图中的“开始”由一个矩形和一段文字组成。编辑者希望移动时两者一起移动，改颜色时只改矩形，改标题时只改文字。保存后，普通 SVG 阅读器仍然要能打开它。这个例子同时涉及对象边界、编辑事务、文件兼容和插件生命周期。

| 宿主 | 用户操作 | 宿主掌握的能力 | 插件提供的能力 |
|---|---|---|---|
| SVG CLI | 创建一个 box，修改标题并撤销 | 命令分发、文档树、历史与持久化 | 如何构造部件、解释属性和追加标签 |
| VS Code | 点击大纲中的矩形 | 文件树、文本缓冲区、光标定位 | 判断哪些文件要标记，把 XML 变成带位置的符号树 |
| DeepSeek Harness | 请智能体检查保存结果 | 工具发现、参数校验、调用和结果展示 | 计数、检查 ID 和 box 结构、给出修复建议 |

**讨论课演示顺序**　先用 CLI 保存文件，再用 VS Code 打开它，最后让 dsh 检查同一份文件与故障样例。CLI 为便于读写会将图形压成一行，展示多行跳转时切换到专门排版的 [example.svg](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/vscode/example/example.svg)。

```sh
git clone https://github.com/Iwanttriumph/svg-editor-cli.git
cd svg-editor-cli
git switch --detach p2
npm ci
npm test
node dist/src/main.js
```

在编辑器中逐行运行以下命令。更完整的双节点版本见 [输入](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/doc/transcript/cli-2.txt) 与 [实际输出](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/doc/transcript/cli-2.expected)。

```text
init 800 600
create box n1 120 100 160 60 "开始"
save start.svg
set n1 label "处理数据 v2"
tree
undo
tree
redo
set n1 fill #f5a623
stats
save start.svg
```

第一次 `tree` 中，标题、box 和根节点带星，未修改的矩形不带星。一次撤销使标题和标记同时回到保存点。最后的统计应为 `rect: 1  text: 1  (total 2, containers 1)`。这几步分别检验属性语义、撤销粒度、祖先传播和复合图形计数。

## 2　VS Code 的扩展与调用方向

安装 [VSIX](https://github.com/Iwanttriumph/svg-editor-cli/raw/p2/svg-outline-lab.vsix)，打开 [vscode/example](https://github.com/Iwanttriumph/svg-editor-cli/tree/p2/vscode/example)，使用文本编辑器打开 example.svg，展开 Explorer 的 Outline。可通过 `code --install-extension svg-outline-lab.vsix` 安装。源码构建与测试运行 `npm ci --prefix vscode`、`npm test --prefix vscode`。

### 文件标记

[extension.ts](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/vscode/src/extension.ts) 的 `activate` 将 SvgBadge 注册给 `window.registerFileDecorationProvider`。宿主传入 URI，插件先检查后缀，再用文件系统的类型信息排除目录。返回的 FileDecoration 只带显示信息。文件消失时返回空值。注册句柄放入 subscriptions，扩展退出时释放。

![实际 Explorer。example.svg 获得标记，notes.txt 和 folder.svg 目录保持原样](https://raw.githubusercontent.com/Iwanttriumph/svg-editor-cli/p2/doc/assets/badge.jpg)

### 结构与定位

宿主调用 `languages.registerDocumentSymbolProvider` 注册的 SvgOutline，插件读取当前缓冲区。解析器按开始标签入栈、结束标签出栈，将源码区间保留为 UTF-16 偏移。适配层再用 `positionAt` 转成 VS Code 的 Range。完整范围用于判断嵌套，选择范围只指向标签名。选择下图中的 `rect#start` 后，右下角行列号为第 3 行第 6 列。

![原生 Outline 与第 3 行的矩形源码](https://raw.githubusercontent.com/Iwanttriumph/svg-editor-cli/p2/doc/assets/outline.jpg)

扩展宿主测试实际执行了“打开 → 改为未闭合 XML → 改为带新 ID 的合法 XML → 恢复原文”。宿主在无符号时可能返回 undefined，验证时将它与空列表统一处理。[宿主测试](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/vscode/test/host.cjs) · [运行记录](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/doc/transcript/vscode-host.txt) · [解析测试](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/vscode/test/outline.test.ts)

| 设计问题 | 对应关系与区别 |
|---|---|
| 文件装饰是否等于经典 Decorator | 两者都能附加表现。经典装饰器与原对象实现相同接口，并持有、转发原对象。SvgBadge 实现的是 Provider，宿主合成标记，它没有包装文件对象。 |
| Adapter 出现在哪里 | SvgOutline 接收解析器的 SymbolNode，转换为宿主要求的 DocumentSymbol。宿主不必理解 XML 栈，解析器也不依赖 VS Code。 |
| 为什么不用原 CLI 解码器 | Phase 1 导入需要补 ID、检查几何属性并规范化变换，这会改变原始信息，且领域图形不保留源码范围。这里沿用组合树与深度优先遍历思路，用 saxes 单独记录范围，保留无 ID 元素。 |

## 3　SVG 编辑器的架构变化

### Phase 1　两处注册表都知道具体实现

[原始 PlantUML](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/doc/architecture.puml) 中，main 组装会话和存储。CommandDispatcher 在构造时列出命令，ShapeFactory 持有六种构造规则。新增图形可能同时修改工厂、读回、属性分派与树输出。即使已有 Map，变化仍集中在内核中。

![Phase 1 模块依赖](https://raw.githubusercontent.com/Iwanttriumph/svg-editor-cli/p2/doc/assets/architecture.svg)

### Phase 2　将“装哪些功能”交给宿主

[重构后的 PlantUML](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/doc/phase2.puml) 中，实线表示源码依赖，虚线表示实现或使用契约。绿色块是扩展接口。配置模式通过字符串解析包，图中从 main 到具体扩展的箭头对应代码装配。

![Phase 2 模块依赖](https://raw.githubusercontent.com/Iwanttriumph/svg-editor-cli/p2/doc/assets/phase2.svg)

| 模块 | 持有的职责 | 依赖边界 |
|---|---|---|
| 入口与宿主 | main 选择装配方式，Bootstrap 创建会话，Loader 解析模块与读取清单 | 顶层入口了解代码装配的包名，通用加载器不枚举插件 |
| 内核 | Registry 暂存与校验，Dispatcher 分发，EditorSession 管理文档，History 管理快照 | 通过扩展接口及公开领域对象调用功能，不导入插件包 |
| 内置包 | 提供 19 条原有命令与六种图形的注册规则 | 复用原有编辑命令和图形类，禁用可选包时仍可运行 |
| 可选包 | stats、dir、box、boxTag、star | 各自通过上下文注册，标签之间不互相引用 |
| 基础设施 | FileDocumentStore、XmlSvgCodec 与变换解析 | 实现读写端口。领域层不依赖文件系统和 XML 库 |

**以 `set n1 label "处理数据 v2"` 为例。** Dispatcher 查注册表并校验参数。内置 set 创建 SetCommand，History 克隆文档。处理器用候选文档中的目标对象定位 `n1-label`，调用公开方法修改 text。成功后才记录前后快照并替换当前文档。渲染时装饰器再比较已保存内容，不需要让属性插件主动通知星号插件。

## 4　四个扩展点的可核验清单

[扩展契约](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/src/application/Extensions.ts) · [图形契约](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/src/domain/ShapeProvider.ts) · [注册与校验](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/src/application/Registry.ts)

| 接口和内核调用位置 | 实现及职责 | 禁用与违约处理 |
|---|---|---|
| ShapeProvider · `src/domain/ShapeFactory.ts` 的 create、fromSvg 和 validate | StandardProvider 注册 rect、circle、ellipse、line、text、g。BoxProvider 创建子树，XML 解码器在子节点完成后调用 validate | 无 box 时创建报 unknown shape type，标准 g 读回保留子树。返回的 ID、类型或元素标签不符时拒绝。 |
| Command · `src/cli/CommandDispatcher.ts` 的 run | Builtin、Stats、Dir 定义名称、参数数目、usage、文档前置条件和执行方法 | 未安装时从 help 消失，执行报 unknown command。参数错误返回 usage，非法返回值报 invalid command output。 |
| AttributeHandler · `src/application/commands/SetCommand.ts` 的 execute | BoxAttributes 处理 fill 和 label | 未命中沿用 Phase 1 白名单。多命中报 ambiguous attribute，异常或非法结果丢弃候选文档。 |
| TreeDecorator · `src/application/DocumentPresenter.ts` 的 tree，`src/application/EditorSession.ts` 的 baseline | BoxTag 提供类型标签，ModifiedStar 保存基线并计算变化 | 无标签时不添加空格，输出与基线一致。非字符串或换行标签报 invalid tree tag。 |

四类注册均先检查名称和必要方法。重名拒绝本次插件，已提交的其他插件继续工作。运行期异常由命令边界转成单行错误。

## 5　模式的作用与成本

| 模式或原则 | 在本项目中解决的问题 | 成本与局限 |
|---|---|---|
| Command | CLI 的 Command 负责语法和分发，EditCommand 承载可撤销编辑。stats、dir 不创建历史项 | 需要区分两层命令，避免把只读操作当成文档 IO |
| Composite | Group、Box 和叶子共享 Shape 操作，移动父容器会递归移动子节点 | 可变树需要防止循环、重复 ID 和必要部件被移除 |
| Memento | CommandHistory 维护前后快照，redo 不重复调用插件或文件系统 | 每次编辑需要复制文档，N 个节点、H 次编辑的最坏存储成本为 O(NH) |
| Adapter | Dir 只依赖 Directory，NodeDirectory 将 Node 的 Dirent 转成名称和目录标志 | 一层转换换来可替换的测试替身，符号链接按非目录项显示，不跟随 |
| Decorator | 渲染器按注册顺序合成每行后缀，各标签独立维护状态 | 采用多个提供者组合，区别于逐层包装同一接口的经典实现。顺序会影响展示 |
| 开闭原则 | 新增 box 时不改图形工厂与属性白名单，新增标签时不改渲染器 | 新增一种全新的扩展点仍需调整框架，接口设计本身有维护成本 |

**两个只读命令的边界。** stats 从画布子节点开始，沿当前顺序深度优先遍历，以 Map 记录叶子类型首次出现的顺序。g 和 box 只计入容器，内部的 rect、text 仍计入叶子。空画布返回 `(total 0, containers 0)`。

[dir 的适配器实现](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/plugins/dir/index.ts) 中，Dir 是客户端，Directory 是目标接口，NodeDirectory 是适配器，`process.cwd` 和 `fs.readdir` 是被适配的 API。它只列启动工作目录的直接子项，包含隐藏项，目录优先，组内按名称比较。链接和特殊项用 FILE 表示。目录为空返回 `(empty directory)`，读取失败返回 `error: cannot read directory: <path>`。执行 read 或 save 不会改变工作目录。模拟适配器覆盖异常和排序，真实临时目录验证不递归。

## 6　五项架构决策记录

### ADR 01　属性命中与撤销粒度

**决定**　handles 获得目标的副本，多命中直接拒绝。唯一命中的 apply 只修改候选树。没有处理器时才回退到原属性规则。每条 set 只有一次整体提交。

**理由与代价**　按照加载顺序覆盖会使配置顺序改变编辑语义。拒绝冲突更容易解释，代价是无法隐式叠加两个处理器。测试令处理器改完矩形后故意抛错，再执行 redo，验证原文档与两条历史栈仍有效。

### ADR 02　保存格式与降级

**决定**　box 写成标准 `<g data-kind="box">`，其内部保留真实矩形和文本。安装插件时按 kind 还原并检查必要部件，损坏则拒绝导入。未安装时按普通 g 读入。重复 ID 在解析树构造前统一拒绝。

**后果**　普通 SVG 软件也能展示图形。降级后丢失便捷属性，若在无插件状态下重新保存，不能指望自动恢复原始 box 语义。解析成功前不替换当前文档。

### ADR 03　修改标记与传播

**决定**　init、成功 read 和成功 save 建立基线。标签实例保存各节点的类型、属性、文字和子节点顺序。渲染前后序遍历，发生变化的子树向祖先和根传播星号。新节点立即标记，undo 恢复保存点后清除。默认先注册 boxTag 再注册 star，输出 `g#n1 (box) *`。

**后果**　避免在每条编辑命令里埋入通知逻辑。代价是每次 tree 需要遍历文档，也需要保留一份基线。交换配置中的标签顺序会相应改变行尾顺序。

### ADR 04　加载校验与失败隔离

**决定**　每个包先向独立临时表注册，activate 成功后比较清单和实际注册的类别及名称集合，完全一致才整体提交。省略类别等价于空列表。单个包失败后继续加载后续包。

**后果**　重复注册、清单不符、激活中途抛错都不会泄漏部分注册。事务只覆盖注册表，无法自动撤销第三方插件在激活时自行发起的外部操作。

### ADR 05　复合形状所有权

**决定**　令 `n1-rect` 和 `n1-label` 成为 n1 的必要直接子节点。新增整棵子树前检查 ID 全局唯一性。允许整体移动、删除、嵌套和被分组。拒绝 ungroup box，以及单独删除、移出或重新分组必要部件。

**后果**　普通命令无需识别 box 名称。Box 覆盖容器移除操作和拆组能力，保证部件不会失联。必要部件单独置前、置后同样受限，因为这两条命令在内部先移除再插入。

## 7　装配与 Git 验收

```sh
node dist/src/main.js
node dist/src/main.js --config plugins.config.json
node dist/src/main.js --bare
```

方式 A 由 [main.ts](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/src/main.ts) 提供带类型检查的延迟导入函数。方式 B 由 [配置](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/plugins.config.json) 决定模块名、顺序、开关与选项。两者都经过 [Loader.load](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/src/host/Loader.ts) 和 Registry.install。下方是**精简配置示例**，保存到仓库根另一个 JSON 文件即可试用。

```json
{
  "plugins": [
    { "module": "./plugins/box", "options": { "fill": "#f5a623" } },
    { "module": "./plugins/boxTag" },
    { "module": "./plugins/star", "enabled": false }
  ]
}
```

相对路径以配置文件目录为基准，包名交给 Node 解析。enabled 缺省为真，false 完全跳过。options 原样传给 activate，省略时传空对象。每个插件包的 package.json 使用 contributes 声明 shapes、commands、attributes、decorators 四类名称。仓库中的 index.js 负责转到编译后的实现。

| 故障 | 可观察结果 |
|---|---|
| 顶层模块不存在或无默认导出 | plugin not found 或 plugin has no default export |
| 模块内部依赖失败、模块求值或激活异常 | plugin failed to activate 并保留原因 |
| 实际注册与声明不符 | plugin manifest mismatch，列出两份集合 |
| 同类同名 | duplicate registration，指出类别和名称 |
| 配置语法或结构无效 | invalid plugin config，以内置能力启动 |

以上消息均以 `error:` 开头。[加载器故障测试](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/tests/loader.test.ts) 在失败包前后分别放置成功包，验证已加载结果保留且后续插件可接入。

### 如何证明扩展时没有修改内核

两个 box 提交都从 [68d9f98](https://github.com/Iwanttriumph/svg-editor-cli/commit/68d9f98) 分出，随后通过合并提交保留两份历史。运行 `node scripts/verify-history.mjs` 可核验目录存在性、允许的文件变化和排除新增包后的差异。

| 证据 | 既有运行文件的变化 | 其他文件及理由 |
|---|---|---|
| [方式 A · 120d478](https://github.com/Iwanttriumph/svg-editor-cli/commit/120d478) | 只改 src/main.ts | 新增 plugins/box 包与 tests/box.test.ts，用于验证读回、冲突与撤销 |
| [方式 B · 9e05efe](https://github.com/Iwanttriumph/svg-editor-cli/commit/9e05efe) | 只改 plugins.config.json | 同一份新包和独立测试。两种方式都不需要改根依赖或锁文件 |
| [标签 · f337b35](https://github.com/Iwanttriumph/svg-editor-cli/commit/f337b35) | 只改顶层入口和配置，渲染器不变 | 新增两个标签包、状态与回放测试、预期输出及保存样例 |
| [后续框架修正 · 95a2305](https://github.com/Iwanttriumph/svg-editor-cli/commit/95a2305) | 延迟加载可选包并检查运行期返回值 | 加入缺包启动测试。该通用修正独立于上述插件接入提交 |

## 8　dsh 插件需求与现场演示

**用户场景**　智能体拿到 SVG 后需要判断“文件能否解析、图形有多少、框体结构是否完整”。直接把全部 XML 交给模型，容易漏掉分散的重复 ID。SVG Inspector 先在本地做确定性检查，再把层级、位置和修复建议交给智能体。

插件遵循 [dsh 工具开发接口](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/tool.md) 和 [bundle 清单](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.md)。加载时注入 tools，在 apply 中调用 defineTool 和 register。参数 path 指向启动目录内不超过 2 MiB 的 SVG。工具只读文件，检查真实路径，拒绝 DTD。报告的 valid 只表示通过本工具的检查。shapes 按常见绘图标签计数，不推断最终可见性。

在仓库根使用 Node 24.24、pnpm 10 和 dsh 0.3.0-rc.3 运行。前三行可在未配置模型密钥时验证工具逻辑。

```sh
npm ci --prefix dsh
npm test --prefix dsh
npm run demo --prefix dsh
dsh plugin --profile lab28 add ./dsh
dsh --profile lab28 --dump-config
dsh --profile lab28 --patch dsh/test/host.patch.yml
```

最后一条启动真实宿主，测试插件从 ctx.tools 取得 svg_inspect 并打印三条 SVG_RESULT。完成后按 Ctrl+C。若采用对话演示，可在装有该插件的 Web 配置中提问“请用 svg_inspect 检查 dsh/examples/broken.svg，按源码行列出问题和修复建议”。本次验收直接调用注册工具，未发起付费模型对话。

| 宿主输入 | 实际结果 | 讨论时可以追问 |
|---|---|---|
| [正常流程图](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/examples/flowchart-box.svg) | 根之外 8 个元素，5 个图形、3 个 g，0 个问题 | 为什么 CLI 的 total 是 5，保存却是 8 个元素？ |
| [故障文件](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/dsh/examples/broken.svg) | 第 6 行 caption 与第 5 行重复，第 3 行 task-rect 是 circle，第 2 行的 box 缺 task-label | XML 格式合法为什么还会失败？ |
| [未闭合 XML](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/dsh/examples/truncated.svg) | 第 1 行解析失败，complete 为 false | 为什么不能把已解析的前缀当成完整统计？ |

[宿主的三份原始 JSON 返回值](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/dsh/host-results.json) · [安装与演示说明](https://github.com/Iwanttriumph/svg-editor-cli/tree/p2/dsh)

## 9　验收结果与代价

| 验证 | 结果及复现方式 |
|---|---|
| CLI | 31 项测试通过。仓库根执行 npm test。包含原有 17 项、事务、适配器、注册失败、缺包和回放测试 |
| VS Code | 2 项解析测试通过。另在 VS Code 1.151.0 的扩展宿主中验证文件与目录区分、大纲定位、非法 XML 与编辑恢复 |
| dsh | 3 项独立测试通过。专用 lab28 配置已加载，宿主探针验证三份样例 |
| 逐字节比较 | [基础会话](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/tests/baseline.test.ts) 的 bare 和空配置分别对照 final 捕获值。[新增会话](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/tests/replay.test.ts) 对照 A/B 两份输出及预期值，box 还比较保存字节。dir 使用固定临时目录，输出只进入内存 |

基础会话仅把示例文件路径统一到 examples 子目录，以现有 final 版本的真实输出为准。box 继承原 CLI 的撤销提示和几何字段格式。示例图中的缩写、空格和撤销措辞与现有 CLI 略有区别，完整结果已单独保存。

### 从 Git 历史生成指标

```sh
git fetch --tags
npm run metrics
node scripts/verify-history.mjs
```

[度量脚本](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/scripts/metrics.mjs) 从两个标签取出源文件并使用 TypeScript 语法树计算分支。每个带函数体的函数和每个判断、循环、非默认 case、catch、短路逻辑等各计一项。行数按含注释与空行的物理行计算。测试、依赖、构建产物与 dsh 不计入 CLI，VS Code 单列。[完整文件职责与数字](https://github.com/Iwanttriumph/svg-editor-cli/blob/p2/docs/metrics/report.md)

| 区域 | 基线行数 | 当前行数 | 增量 | 基线 CC | 当前 CC | 增量 |
|---|---:|---:|---:|---:|---:|---:|
| 内核 | 772 | 881 | 109 | 373 | 385 | 12 |
| 装配处 | 10 | 122 | 112 | 0 | 41 | 41 |
| 插件 | 0 | 471 | 471 | 0 | 137 | 137 |
| CLI | 782 | 1474 | 692 | 373 | 563 | 190 |
| VS Code | 0 | 67 | 67 | 0 | 17 | 17 |

新增 692 行中 471 行位于插件，112 行在装配处，109 行在内核。CLI 总圈复杂度增加 190，插件贡献 137，内核增加 12。新增验证与隔离机制本身也有成本，不能从这组数值推断总体复杂度下降。更有说服力的收益是下一次新增图形时，已有内核和其他插件可以保持不动。格式化也会改变物理行数，因此应结合上述接入提交看变化范围。

## 10　与智能体协作的检查与修正

| 初始实现与风险 | 如何发现 | 最终处理 |
|---|---|---|
| 把缺省的贡献类别当成非法值 | 首轮框架回归有 2 项失败，错误清单多出两个 invalid | 省略类别按空集合处理，真正的错误声明仍拒绝。增加清单异常和部分注册回滚验证 |
| 仅凭配置开关判断插件已隔离 | 检查入口发现静态 import 早于配置读取，物理移除包会影响启动 | 改成延迟导入。在隔离目录只复制内核和内置包，用空配置启动并运行原有命令 |
| 切换分支时沿用上次的 dist | 接入 box 后第一次回放提示 unknown shape type，检查发现运行的是旧入口 | 重新编译再回放，npm test 和 npm run cli 均先构建。输入、输出和保存文件独立比较 |
| 假设无大纲时一定返回数组 | 真实宿主测试读取 length 失败 | 按宿主 API 处理无返回值，并验证修复 XML 后重新出现符号 |

这些问题说明，AI 可以快速生成候选实现，但“能编译”“在模拟对象上可调用”“真实宿主行为正确”是不同的证据。组合测试保留了最容易被忽略的前置条件，尤其是当前目录、插件集合、编译版本与历史状态。

## 11　讨论课问答

**为什么 Map 仍然可能违反开闭原则？**　如果新增类型仍需修改工厂内的 Map 字面量，变化点还在内核。当前工厂只消费注入的接口，注册由包和宿主决定。

**为什么不把 label 直接加入 set 白名单？**　普通矩形没有标题。让处理器同时判断对象类型和属性，既能保留原规则，又能让 box 自己决定如何访问内部文字。

**为什么属性失败不能再试默认逻辑？**　处理器可能已经修改了一个子部件，继续执行默认逻辑会掩盖异常。丢弃候选树能让文档与 undo、redo 历史同时恢复。

**为什么 dir 不影响撤销？**　它不经过文档 IO 和编辑历史，只读目录接口。即使读取失败也不会触发文档的撤销屏障。

**标签为什么不会互相覆盖？**　每个实例只返回自己的行尾文本，渲染器按注册顺序拼接。改变配置顺序即可观察顺序变化。

**插件缺失时，怎么判断该拒绝还是降级？**　缺少专用插件时，合法的标准分组有可用的通用表示。全局 ID 冲突会破坏寻址，降级也无法消除，因此整次读入失败。

**怎么证明整体架构确实更容易扩展？**　展示两个同父提交的文件清单，再运行同一份流程图会话。Git 差异说明改动发生在哪里，测试说明不同入口是否保留相同行为。

# SVG Editor · Lab2

第 28 组使用同一份流程图演示三种插件机制。CLI 创建、编辑和保存图形，VS Code 在大纲中定位源码，DeepSeek Harness 工具检查结构并给出修复建议。

**[项目介绍与讨论课报告](doc/README.md)** · [架构度量](docs/metrics/report.md) · [会话与真实输出](doc/transcript) · [Phase 1 基线](https://github.com/Iwanttriumph/svg-editor-cli/tree/final)

## 运行 SVG 编辑器

使用 Node.js 22 或更高版本。在仓库根执行以下命令。

```sh
npm ci
npm test
node dist/src/main.js
```

进入 CLI 后逐行输入以下命令。

```text
init
create box n1 120 100 160 60 "开始"
set n1 fill #f5a623
stats
tree
save start.svg
```

默认入口使用代码装配。追加 `--config plugins.config.json` 改用配置装配，追加 `--bare` 只启用 Phase 1 功能。也可通过 `npm run cli` 构建并启动。

## 扩展与演示

- [VS Code](vscode) 提供 [VSIX 安装包](https://github.com/Iwanttriumph/svg-editor-cli/raw/p2/svg-outline-lab.vsix)。打开 vscode/example 文件夹，用文本编辑器打开 example.svg，在大纲中选择 rect#start。
- [SVG Inspector](dsh) 使用 Node 24.24 和 dsh 0.3.0-rc.3。在根目录依次运行 `npm ci --prefix dsh`、`npm test --prefix dsh` 和 `npm run demo --prefix dsh`，可离线调用官方工具注册表中的插件。
- 含完整 Git 历史和标签的检出可运行 `node scripts/verify-history.mjs` 和 `npm run metrics`，检查接入提交与 final → p2 度量。

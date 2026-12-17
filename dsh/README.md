# SVG Inspector

用工具 `svg_inspect` 读取启动目录内的 SVG。输出元素位置、层级、图形数、重复 ID、XML 语法问题与 box 子部件诊断。只读检查，不访问外部引用，不展开 DTD。图形数按常见可绘制标签统计，不能代替浏览器渲染或完整 SVG 规范校验。

## 本地演示

在仓库根运行，验证环境为 Node 24.24、dsh 0.3.0-rc.3、pnpm 10。

```sh
npm ci --prefix dsh
npm test --prefix dsh
npm run demo --prefix dsh
dsh plugin --profile lab28 add ./dsh
dsh --profile lab28 --dump-config
dsh --profile lab28 --patch dsh/test/host.patch.yml
```

最后一步在宿主注册表中查找工具并打印三条 SVG_RESULT。看到结果后按 Ctrl+C 结束。也可用 `node dsh/test/verify-host.mjs <dsh安装目录的lib/bin.js路径>` 自动检查并关闭测试子进程。真实输出见 [host-results.json](host-results.json)。

在已配置的对话环境中安装同一个包，从仓库根启动它，请智能体“使用 svg_inspect 检查 dsh/examples/broken.svg，按行说明问题和修复方法”。只接受启动目录内、大小不超过 2 MiB 的本地 SVG。正常、结构错误和未闭合文档的区别见 examples 目录。

安装包采用 [dsh bundle](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.md) 结构。开发时先构建，再安装本地目录，分发时使用 npm pack 生成的包。

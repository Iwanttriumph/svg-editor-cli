# SVG Outline · Lab 2

Open the example folder in VS Code and reopen example.svg with Text Editor. In Explorer, expand Outline and select rect#start to jump to line 3. Only SVG files get the [] decoration. The outline clears while XML is incomplete.

## 扩展与复用
扩展在 activate 中向 VS Code 注册两个 Provider，释放时由 subscriptions 注销。宿主负责调用、绘制和跳转。文件标记在视觉效果上类似装饰器，但没有包裹实现同一接口的文件对象。大纲将解析树转换为 DocumentSymbol，承担适配器职责。
Phase 1 的 XmlSvgCodec 会补 id、校验几何并丢失源码范围。这里复用树遍历思路，改用 saxes 记录编辑缓冲区的 UTF-16 偏移，保留无 id 元素。

从仓库根执行 npm ci --prefix vscode 和 npm test --prefix vscode，再用 VS Code 的 Install from VSIX 安装仓库根目录的安装包。Windows 上可在根目录执行以下宿主测试。

    code --extensionDevelopmentPath="$PWD\vscode" --extensionTestsPath="$PWD\vscode\test\host.cjs" --new-window "$PWD\vscode\example"

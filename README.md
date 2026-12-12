# Vibe Learning for Codex Desktop

面向 Codex 桌面版的交互式学习 Skill + MCP Apps UI。项目目录固定为 `vibe-learning-codex`。

## 能力

- 对话优先：普通学习内容仍在当前对话中完成，不默认导出 HTML。
- MCP Apps 内嵌 UI：概念卡片、代码行高亮、逐步执行轨迹、变量快照、参数实验、分支追问、理解检查。
- MCP Server：提供 `render_lesson`、`save_learning_progress`、`get_learning_progress`。
- 本地学习数据与 Git 源码分离，默认位于 `E:\agent\codex\vibe-learning`。
- UI 不执行任意代码；执行轨迹是教学模拟，除非另行真实运行并明确标注。

## 环境要求

- Windows 10/11
- Node.js 22.12 或更高版本
- npm
- Codex Desktop，且其 MCP Apps UI 渲染能力可用

## 安装 / 更新

在项目根目录 PowerShell 执行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

安装脚本会：
1. 安装 npm 依赖并构建 React UI 与 MCP Server。
2. 无备份地覆盖 `C:\Users\<当前用户>\.agents\skills\vibe-learning`。
3. 保留 `E:\agent\codex\vibe-learning` 中已有学习数据。
4. 在 `%USERPROFILE%\.codex\config.toml` 注册本地 stdio MCP Server `vibe_learning`。

安装完成后完全退出并重新打开 Codex Desktop。进入 Settings → MCP servers，确认 `vibe_learning` 已启用。

## 使用

```text
$vibe-learning 深入理解 Node.js 事件循环
$vibe-learning 深入理解 Python 列表推导式与 for 循环的关系
$vibe-learning 讲解 Linux free -h
```

中等或复杂主题会调用 `render_lesson`，由 MCP Apps 资源呈现交互界面。简单问题可直接简短回答。

## 本地 UI 开发预览

```powershell
cd .\mcp-server
npm run dev:ui
```

该预览仅用于 UI 开发，不是正常学习流程。MCP App 生产资源由 `npm run build` 生成在 `mcp-server\dist\ui\index.html`，并由 MCP Server 作为 `ui://vibe-learning/lesson.html` 提供。

## 测试

```powershell
cd .\mcp-server
npm run build
npm test
```

测试覆盖 lesson schema、代码行引用、执行轨迹与预期输出一致性、单文件 UI 打包。

## 目录

```text
vibe-learning-codex/
├── skill/                 # Codex Skill 与教学规范
├── mcp-server/
│   ├── src/                # MCP Server、数据 Schema、学习记录存储
│   ├── ui/                 # React + TypeScript MCP Apps UI
│   ├── tests/              # MCP lesson payload 测试
│   └── dist/               # 构建产物（不提交）
├── tests/                  # 项目验收标准
├── install.ps1             # 无备份安装与 MCP 配置
└── README.md
```

## License

MIT — [LICENSE](LICENSE)

# Vibe Learning for Codex

面向 Codex 对话的轻量级可视化学习 Skill：图文结合、代码执行演示、命令解析、知识分支和按需复述纠错。

## 核心特性
- 对话优先，按知识类型与复杂度选择认知图、对比、执行轨迹或参数实验。
- 支持宿主实际提供的交互能力；不支持时采用静态图文与对话式步进。
- 代码和命令整体作用、关键字段、执行顺序、输出解析。
- 默认关闭，显式调用；不默认生成 HTML 或其他文件。

## 安装（Windows）
在项目目录打开 PowerShell：
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```
重启 Codex，在对话中输入：
```text
$vibe-learning 深入理解 Python 列表推导式与 for 循环的关系
```
其他示例：`$vibe-learning 解释 free -h`、`$vibe-learning 讲解 LangGraph State`。

Skill 不会为 Codex 添加客户端未支持的原生 UI 控件。交互能力取决于宿主。

## License
MIT — [LICENSE](LICENSE)

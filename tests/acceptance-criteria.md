# Codex Desktop 验收标准

## 安装与连接
- [ ] `install.ps1` 检查 Node.js 22.12+，构建 MCP Server 和单文件 UI。
- [ ] 正式 Skill 安装到 `%USERPROFILE%\.agents\skills\vibe-learning`，不创建备份。
- [ ] `%USERPROFILE%\.codex\config.toml` 中存在 `mcp_servers.vibe_learning`。
- [ ] Codex Desktop 重启后 Settings → MCP servers 中能看到并启用 `vibe_learning`。

## UI
- [ ] `$vibe-learning Node.js 事件循环` 触发 `render_lesson`。
- [ ] MCP Apps UI 在对话中内嵌显示概念卡片、代码区、执行轨迹和变量状态。
- [ ] 上一步、下一步、重置会同步改变当前代码行、解释、变量和输出。
- [ ] 参数滑块实时更新实验值和说明。
- [ ] 本地切换分支，主动点击深入学习时才向对话发送问题。
- [ ] 选择题展示即时反馈与原因。
- [ ] 复述提交给模型进行因果理解检查。
- [ ] 进度仅在用户主动操作时写入独立学习数据目录。

## 教学准确性
- [ ] Node.js 示例预期输出为 A 0 / C 1 / B 11。
- [ ] `setTimeout(..., 0)` 解释为请求延迟，不承诺立即或精确执行。
- [ ] 执行步骤的行号必须与代码一致。
- [ ] 教学模拟不能标成真实运行结果。
- [ ] 不执行任意用户代码，不使用 `eval`。

## 宿主限制
- [ ] 若 Codex Desktop 未渲染 MCP App，先检查客户端版本、MCP Server 状态与 MCP Apps 支持；不把普通文本伪装成 UI。
- [ ] MCP tools 即使没有 UI 也必须返回可读文本与结构化结果。

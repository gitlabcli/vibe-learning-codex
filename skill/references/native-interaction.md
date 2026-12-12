# Codex Desktop UI and fallback

1. When the `render_lesson` MCP tool is connected, use it for medium/complex learning tasks. It is linked to the MCP Apps resource `ui://vibe-learning/lesson.html`.
2. The app's buttons, slider, quiz and branch actions are implemented in the UI itself. Branch and recall actions use the MCP Apps `ui/message` bridge; progress saving calls a server-side MCP tool.
3. Do not rely on app-provided tools registered inside the iframe. Keep all model-callable actions as server-side MCP tools for host compatibility.
4. If the MCP tool is missing, check Codex Desktop Settings → MCP servers and restart Codex after installation.
5. If tool invocation succeeds but the UI is not rendered, use the text fallback and report the host limitation. Do not fabricate a widget or open an HTML file as a substitute for inline UI.
6. The bundled local preview is for development/testing only. It is not the normal learning response.

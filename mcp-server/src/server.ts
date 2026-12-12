import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import * as z from "zod/v4";
import { lessonSchema } from "./lesson-schema.js";
import { readProgress, saveProgress } from "./storage.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uiFile = path.resolve(__dirname, "ui/index.html");
const UI_URI = "ui://vibe-learning/lesson.html";

const server = new McpServer({
  name: "vibe-learning-codex",
  version: "1.0.0",
}, {
  instructions: "Vibe Learning is an interactive teaching renderer. For an explicitly activated learning request, create a concise, accurate lesson payload and call render_lesson for medium or complex topics, code execution, CLI analysis, algorithms, or architecture. Include code lines, ordered flow steps, variable snapshots, output explanations, and only relevant branches. The UI's stepper is a teaching simulation unless code was actually executed. Do not claim arbitrary user code was executed. Keep the text result useful when a host does not render MCP Apps. Use save_learning_progress only when the user asks to save progress or an established recurring learning workflow requires it."
});

let uiHtml = "";

async function loadUi() {
  if (!uiHtml) uiHtml = await readFile(uiFile, "utf8");
  return uiHtml;
}

registerAppResource(
  server,
  "vibe-learning-lesson",
  UI_URI,
  { description: "Interactive Vibe Learning lesson renderer" },
  async () => ({
    contents: [{
      uri: UI_URI,
      mimeType: RESOURCE_MIME_TYPE,
      text: await loadUi(),
      _meta: { ui: { permissions: { clipboardWrite: {} } } },
    }],
  }),
);

registerAppTool(
  server,
  "render_lesson",
  {
    title: "Render Vibe Learning lesson",
    description: "Render an interactive lesson with concept cards, optional code, ordered steps with codeLine and variable snapshots, outputs, numeric experiment, branches and quiz. For two-party timelines or protocol comparisons, include sequences with one short diagram per scenario. Each message's from field identifies its sender (left or right). The stepper is a teaching trace unless independently run.",
    inputSchema: z.object({ lesson: lessonSchema }),
    _meta: {
      ui: { resourceUri: UI_URI },
      "openai/toolInvocation/invoking": "正在构建交互式学习界面…",
      "openai/toolInvocation/invoked": "学习界面已准备。",
    },
  },
  async ({ lesson }) => ({
    structuredContent: { lesson },
    content: [{
      type: "text" as const,
      text: [
        `学习主题：${lesson.title}`,
        `整体作用：${lesson.summary}`,
        ...lesson.sequences.map(({ title, left, right, messages }) => {
          const exchange = messages.map(({ from, label }) =>
            from === "left" ? `${left} → ${right}：${label}` : `${right} → ${left}：${label}`
          );
          return [title, ...exchange].join("\n");
        }),
        lesson.code ? `代码语言：${lesson.code.language}；代码用途：${lesson.code.purpose}` : "",
        lesson.flow.length ? `执行演示：${lesson.flow.length} 个步骤（教学轨迹，除非另行实际运行，不代表真实执行）。` : "",
        lesson.branches.length ? `可继续分支：${lesson.branches.map((item) => item.label).join("、")}` : "",
      ].filter(Boolean).join("\n"),
    }],
  }),
);

server.registerTool(
  "save_learning_progress",
  {
    title: "Save Vibe Learning progress",
    description: "Save a small learning progress record only when the user explicitly requests persistence or a recurring workflow requires it. Never save secrets or unrelated personal data.",
    inputSchema: z.object({
      topic: z.string().min(1).max(160),
      node: z.string().min(1).max(160),
      status: z.enum(["explained", "practiced", "mastered", "review"]),
      notes: z.string().max(800).optional(),
    }),
  },
  async ({ topic, node, status, notes }) => {
    const record = await saveProgress({ topic, node, status, notes });
    return {
      content: [{ type: "text", text: `已保存学习进度：${record.topic} / ${record.node}（${record.status}）。` }],
      structuredContent: { record },
    };
  },
);

server.registerTool(
  "get_learning_progress",
  {
    title: "Get Vibe Learning progress",
    description: "Read the user's Vibe Learning progress records from the configured learning-data directory.",
    inputSchema: z.object({}),
  },
  async () => {
    const records = (await readProgress()).slice(0, 30);
    return {
      content: [{ type: "text", text: records.length ? `读取到 ${records.length} 条学习记录。` : "当前没有已保存的学习记录。" }],
      structuredContent: { records },
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);

import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { lessonSchema } from "../dist/lesson-schema.js";

const lessonUrl = new URL("../ui/demo-lesson.json", import.meta.url);
const lesson = JSON.parse(await readFile(lessonUrl, "utf8"));

test("Node.js demo lesson satisfies the MCP lesson schema", () => {
  const parsed = lessonSchema.parse(lesson);
  assert.equal(parsed.title, "Node.js 事件循环：为什么 B 最后输出？");
  assert.equal(parsed.flow.length, 7);
});

test("execution trace line references stay within the source", () => {
  const lines = lesson.code.source.split("\n");
  for (const step of lesson.flow) {
    if (step.codeLine !== undefined) {
      assert.ok(step.codeLine >= 1 && step.codeLine <= lines.length, `${step.title}: line ${step.codeLine}`);
    }
  }
});

test("trace ends with the expected output sequence", () => {
  const output = lesson.flow.map((step) => step.output).filter(Boolean).join("\n");
  assert.equal(output, lesson.code.expectedOutput);
});

test("UI bundle is self-contained after build", async () => {
  const html = await readFile(new URL("../dist/ui/index.html", import.meta.url), "utf8");
  assert.match(html, /<div id="root"><\/div>/);
  assert.doesNotMatch(html, /https?:\/\//);
  assert.match(html, /Vibe Learning/);
});

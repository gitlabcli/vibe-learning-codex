import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { lessonSchema, renderSchema, locateStep } from "../dist/lesson-schema.js";
import { searchPhotos, photoPreview, sceneImages } from "../dist/photos.js";

const lessonUrl = new URL("../ui/demo-lesson.json", import.meta.url);
const lesson = JSON.parse(await readFile(lessonUrl, "utf8"));

test("new visual lessons require offline geometry and old lessons remain readable", async () => {
  const input = { title: "体积", kind: "math", summary: "切片求和" };
  assert.ok(lessonSchema.safeParse(input).success);
  assert.equal(renderSchema.safeParse(input).success, false);
  assert.ok(renderSchema.safeParse({ ...input, explorer: "integrals" }).success);
  const guide = await readFile(new URL("../../skill/references/lesson-payload.md", import.meta.url), "utf8");
  const sample = JSON.parse(guide.split("```json")[1].split("```")[0]);
  assert.equal(renderSchema.parse(sample).overview.frames.length, 2);
  sample.overview.base = [];
  sample.overview.frames[0].marks = [{ shape: "label", text: "圆", points: [0, 0] }];
  assert.equal(renderSchema.safeParse(sample).success, false);
});

test("variants, data focus and business choices reference existing items", () => {
  const step = { title: "交换", detail: "交换首尾", cells: ["2", "1"], focus: [0, 1], codeLine: 1 };
  const variant = { label: "交换", source: "a.reverse()", output: "1,2", interpretation: "倒序", flow: [step] };
  const input = { ...lesson, code: { ...lesson.code, variants: [variant] } };
  assert.ok(renderSchema.safeParse(input).success);
  step.focus = [2];
  assert.equal(renderSchema.safeParse(input).success, false);
  step.focus = [0];
  step.codeLine = 2;
  assert.equal(renderSchema.safeParse(input).success, false);
  const comparison = { columns: ["a", "b"], rows: [{ label: "a", values: ["1", "2"] }],
    scenarios: [{ label: "limit", column: 2, why: "cost" }] };
  assert.equal(renderSchema.safeParse({ ...lesson, comparison }).success, false);
});

test("an unavailable Commons still allows an Openverse preview in the correct scene", async t => {
  t.mock.method(globalThis, "fetch", async url => {
    if (String(url).includes("wikimedia")) return Response.json({});
    if (String(url).endsWith("/thumb/")) return new Response("preview", { headers: { "content-type": "image/jpeg" } });
    return Response.json({ results: [{ id: "a1-b2", attribution: "Test CC0", license: "cc0" }] });
  });
  const [{ photo }] = await searchPhotos("example");
  await photoPreview(photo.url);
  const result = await sceneImages([{}, { photo }]);
  assert.deepEqual(result, [undefined, "data:image/jpeg;base64,cHJldmlldw=="]);
  const scene = { title: "a", observation: "b", explanation: "c", illustration: {
    file: "../test.png", origin: "provided", alt: "example" } };
  assert.equal(lessonSchema.safeParse({ ...lesson, scenes: [scene] }).success, false);
});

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
  // Bundled libraries can contain namespace and documentation URLs as strings.
  assert.doesNotMatch(html, /<script\b[^>]*\bsrc\s*=/i);
  assert.doesNotMatch(html, /<link\b[^>]*\bhref\s*=/i);
  for (const [, css] of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    assert.doesNotMatch(css, /@import\b|url\(\s*['"]?(?:https?:)?\/\//i);
  }
  assert.match(html, /Vibe Learning/);
});

test("source anchors follow code blocks, repeats and asynchronous jumps", () => {
  const lines = lesson.code.source.split("\n");
  const trace = renderSchema.parse(lesson).flow;
  assert.deepEqual(trace.map(step => locateStep(lines, step).start), [1,3,5,10,11,6,7]);
  const check = step => renderSchema.safeParse({ ...lesson, flow: [{title:"step",detail:"test",...step}] }).success;
  assert.ok(check({anchor:"let count",endLine:3}));
  assert.ok(check({anchor:"console.log",codeLine:3}));
  for (const step of [{}, {codeLine:2}, {anchor:"console.log"}, {anchor:"let count",codeLine:3},
    {anchor:"let count",endLine:999}, {codeLine:7,endLine:5}]) assert.equal(check(step), false);
});

test("new sections use their own source, routes and documentation", () => {
  const flow = [{ actor:"浏览器", title:"解析", detail:"还原对象", anchor:"JSON.parse" }];
  const variant = { label:"客户端", language:"javascript", source:"const obj = JSON.parse(event.data)",
    output:"", interpretation:"无输出", fields:[{token:"event.data", value:"{}", meaning:"文本", effect:"解析得到空对象"}], flow };
  const input = { ...lesson, code:{...lesson.code,variants:[variant]},
    routes:[{label:"请求",nodes:[{name:"页面",detail:"发送"},{name:"服务器",detail:"接收",via:"HTTP"}]}],
    sources:[{title:"Node",url:"https://nodejs.org/"}] };
  assert.equal(renderSchema.parse(input).code.variants[0].flow[0].actor,"浏览器");
  flow[0].anchor="setTimeout";
  assert.equal(renderSchema.safeParse(input).success,false);
  flow[0].anchor="JSON.parse";
  input.sources[0].url="file:///tmp";
  assert.equal(renderSchema.safeParse(input).success,false);
});

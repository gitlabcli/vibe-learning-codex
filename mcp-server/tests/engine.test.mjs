import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { renderSchema } from "../dist/lesson-schema.js";
import {
  plan,
  initial,
  transition,
  restore,
  curve,
  pipeline,
} from "../dist/engine.js";
const lessons = JSON.parse(await readFile("examples/activities.json", "utf8"));
test("ten teaching plans and same graph under different goals", () => {
  assert.deepEqual(
    lessons.map((l) => plan(renderSchema.parse(l).activities[0])),
    [
      "code",
      "machine",
      "inspect",
      "timeline",
      "plot",
      "terminal",
      "inspect",
      "pipeline",
      "matrix",
      "timeline",
    ],
  );
  assert.equal(plan({ ...lessons[2].activities[0], goal: "trace" }), "flow");
  assert.deepEqual(pipeline(lessons[7].activities[0].data).at(-1), [
    "alice",
    "bob",
  ]);
  assert.equal(curve(lessons[4].activities[0].data, -2, 3), -20);
});
test("reject bad transitions, outputs, path references and incompatible records", () => {
  for (const mutate of [
    (a) => (a.data.steps[4].variables.total = "500"),
    (a) => (a.data.expectedOutput = "0"),
    (a) => (a.check.answer = 3),
    (a) => (a.requires = ["wrong"]),
    (a) => a.data.steps.reverse(),
  ]) {
    const l = structuredClone(lessons[0]);
    mutate(l.activities[0]);
    assert.equal(renderSchema.safeParse(l).success, false);
  }
  const g = structuredClone(lessons[1]);
  g.activities[0].data.paths[0].visits[1].node = 100;
  assert.equal(renderSchema.safeParse(g).success, false);
  assert.throws(() =>
    restore(lessons[0].activities, initial(lessons[1].activities)),
  );
});
test("MCP stdio renders all activities and saves progress across service restart", async () => {
  const root = await mkdtemp("node_modules/.qa-session-");
  const acts = lessons[0].activities;
  let state = initial(acts);
  for (const [type, value] of [
    ["step", 4],
    ["answer", 0],
    ["answer", 1],
    ["go", 1],
    ["go", 0],
  ])
    state = transition(acts, state, { type, value });
  assert.equal(state.items[0].at, 4);
  assert.deepEqual(state.items[0].answers, [0, 1]);
  try {
    for (const saving of [true, false]) {
      const client = new Client({ name: "qa", version: "1" });
      await client.connect(
        new StdioClientTransport({
          command: process.execPath,
          args: ["dist/server.js"],
          env: { ...process.env, VIBE_LEARNING_DATA_DIR: root },
        }),
      );
      try {
        assert.ok(
          (await client.listTools()).tools.some(
            (t) => t.name === "render_lesson",
          ),
        );
        if (saving)
          for (const lesson of lessons) {
            const r = await client.callTool({
              name: "render_lesson",
              arguments: { lesson },
            });
            assert.equal(
              r.structuredContent?.lesson?.lessonId,
              lesson.lessonId,
              r.content[0].text,
            );
          }
        const result = await client.callTool({
          name: "learning_session",
          arguments: {
            lessonId: "loop",
            ...(saving ? { checkpoint: state } : {}),
          },
        });
        assert.deepEqual(
          restore(acts, result.structuredContent.checkpoint),
          state,
        );
      } finally {
        await client.close();
      }
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

import { compose, presentation } from "../dist/planner.js";
test("semantic intent, group coverage, invalid dependencies",()=>{
  const graph=lessons[1].activities[0];
  assert.equal(presentation({...graph,intent:"structure"}).interaction,"explore");
  assert.equal(presentation({...graph,intent:"sequence"}).interaction,"replay");
  const a=Array.from({length:20},(_,i)=>({...graph,id:"item"+i,concept:"topic"+Math.floor(i/2)}));
  const lesson=renderSchema.parse({...lessons[1],activities:a});
  const groups=compose(lesson.activities);
  assert.equal(groups.length,10);
  assert.deepEqual(groups.flatMap(g=>g.indices),a.map((_,i)=>i));
  assert.equal(restore(a,initial(a)).items.length,20);
  a[0].links=[{target:"item1",relation:"causedBy",why:"forward"}];
  assert.equal(renderSchema.safeParse({...lessons[1],activities:a}).success,false);
});

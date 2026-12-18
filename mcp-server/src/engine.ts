import { visualSchema } from "./diagram.js";
import * as z from "zod/v4";
const text = z.string().trim().min(1).max(500);
const id = z.string().regex(/^[a-z][a-z0-9_-]{0,47}$/);
const index = z.number().int().nonnegative();
const values = z.record(z.string().max(80), z.string().max(500));
const visit = z.object({
  node: index,
  via: text.optional(),
  state: values.optional(),
  detail: text.optional(),
});
const traceStep = z.object({
  anchor: text,
  codeLine: index.positive().optional(),
  endLine: index.positive().optional(),
  title: text,
  detail: text,
  actor: text.optional(),
  variables: values.default({}),
  output: z.string().max(2000).optional(),
  cells: z.array(text).max(40).optional(),
  focus: z.array(index).max(40).optional(),
  change: z
    .object({ name: text, before: z.number(), add: z.number() })
    .optional(),
});
const field = z.object({
  token: text,
  meaning: text,
  value: text.optional(),
  effect: text.optional(),
});
const data = z.discriminatedUnion("type", [
  z.object({ type: z.literal("diagram"), diagram: visualSchema }),
  z.object({ type: z.literal("text"), body: z.string().min(1).max(1600) }),
  z.object({
    type: z.literal("trace"),
    source: z.string().min(1).max(12000),
    language: text,
    steps: z.array(traceStep).min(1).max(100),
    expectedOutput: z.string().max(6000).optional(),
    fields: z.array(field).max(20).optional(),
  }),
  z.object({
    type: z.literal("graph"),
    nodes: z
      .array(z.object({ name: text, role: text.optional(), detail: text }))
      .min(2)
      .max(40),
    paths: z
      .array(z.object({ label: text, visits: z.array(visit).min(2).max(80) }))
      .min(1)
      .max(8),
  }),
  z.object({
    type: z.literal("exchange"),
    left: text,
    right: text,
    messages: z
      .array(
        z.object({
          from: z.enum(["left", "right"]),
          label: text,
          detail: text,
        }),
      )
      .min(1)
      .max(40),
  }),
  z.object({
    type: z.literal("plot"),
    power: z.union([z.literal(1), z.literal(2)]),
    a: z.number().int().min(-5).max(5),
    b: z.number().min(-10).max(10),
  }),
  z.object({
    type: z.literal("terminal"),
    cases: z
      .array(
        z.object({
          label: text,
          command: text,
          output: z.string().max(4000),
          explain: text,
          abnormal: z.boolean().optional(),
          fields: z.array(field).max(20),
        }),
      )
      .min(1)
      .max(8),
  }),
  z.object({
    type: z.literal("pipeline"),
    rows: z.array(z.string().max(256)).min(1).max(100),
    rules: z
      .array(z.enum(["trim", "lowercase", "nonempty", "unique"]))
      .min(1)
      .max(12),
  }),
  z.object({
    type: z.literal("matrix"),
    columns: z.array(text).min(2).max(5),
    rows: z
      .array(z.object({ label: text, values: z.array(text).max(5) }))
      .min(1)
      .max(12),
    scenarios: z
      .array(z.object({ label: text, column: index, why: text }))
      .min(1)
      .max(8),
  }),
]);
export const activitySchema = z
  .object({
    id,
    goal: z.enum([
      "explain",
      "inspect",
      "trace",
      "experiment",
      "compare",
      "practice",
    ]),
    objective: text,
    concept: id.optional(),
    intent: z.enum(["structure", "sequence", "cause", "relation"]).optional(),
    depth: z.enum(["brief", "core", "extended"]).optional(),
    links: z.array(z.object({
      target: id,
      relation: z.enum(["partOf", "causedBy", "related", "applies"]),
      why: text,
    })).max(12).optional(),
    requires: z.array(id).max(12).optional(),
    data,
    check: z
      .object({
        question: text,
        choices: z
          .array(z.object({ label: text, feedback: text }))
          .min(2)
          .max(6),
        answer: index,
      })
      .optional(),
  })
  .superRefine(({ data: d, check, goal }, ctx) => {
    function fail(message: string) {
      ctx.addIssue({ code: "custom", message });
    }
    if (check && check.answer >= check.choices.length) fail("Invalid answer");
    if (goal === "practice" && !check) fail("Practice needs a check");
    if (d.type === "graph")
      for (const path of d.paths)
        path.visits.forEach((v, i) => {
          if (!d.nodes[v.node] || (i && !v.via))
            fail("Each visit needs a valid node and incoming edge label");
        });
    if (
      d.type === "matrix" &&
      (d.rows.some((r) => r.values.length !== d.columns.length) ||
        d.scenarios.some((s) => s.column >= d.columns.length))
    )
      fail("Invalid matrix dimension");
    if (d.type === "trace") {
      const lines = d.source.split("\n");
      d.steps.forEach((step, i) => {
        const found = lines.flatMap((line, n) =>
          line.includes(step.anchor) ? [n + 1] : [],
        );
        const n = step.codeLine ?? (found.length === 1 ? found[0] : 0);
        if (
          !found.includes(n) ||
          (step.endLine &&
            (step.endLine < n || !lines[step.endLine - 1]?.trim()))
        )
          fail("Invalid source anchor at step " + (i + 1));
        if (step.focus?.some((k) => !step.cells?.[k])) fail("Missing cell");
        const c = step.change;
        if (
          c &&
          (String(c.before) !== d.steps[i - 1]?.variables[c.name] ||
            String(c.before + c.add) !== step.variables[c.name])
        )
          fail("Invalid numeric transition");
      });
      if (
        d.expectedOutput !== undefined &&
        d.steps
          .flatMap((s) => (s.output === undefined ? [] : [s.output]))
          .join("\n") !== d.expectedOutput
      )
        fail("Output does not match trace");
    }
  });
export type Activity = z.infer<typeof activitySchema>;
export type Data = Activity["data"];
export type Model<K extends Data["type"]> = Extract<Data, { type: K }>;
export const courseFields = {
  schemaVersion: z.literal(2).optional(),
  lessonId: id.optional(),
  activities: z.array(activitySchema).min(1).max(64).optional(),
};

export const layouts = {
  diagram: "图解",
  reading: "阅读",
  code: "代码追踪",
  terminal: "终端实验",
  plot: "函数实验",
  timeline: "通信时序",
  pipeline: "转换管道",
  matrix: "对比矩阵",
  inspect: "结构与关系",
  machine: "状态路径",
  flow: "过程追踪",
};
export function plan({ data: d, goal, intent }: Activity): keyof typeof layouts {
  switch (d.type) {
    case "diagram": return "diagram";
    case "text":
      return "reading";
    case "trace":
      return "code";
    case "exchange":
      return "timeline";
    case "graph": {
      if (intent === "structure" || intent === "relation") return "inspect";
      if (intent === "sequence") return "flow";
      const hasState = d.paths.some((p) => p.visits.some((v) => v.state));
      if (hasState && goal !== "explain") return "machine";
      return goal === "trace" || d.paths.length > 1 ? "flow" : "inspect";
    }
    default:
      return d.type;
  }
}
export function pipeline(d: Model<"pipeline">) {
  const result = [d.rows];
  for (const rule of d.rules) {
    const a = result[result.length - 1];
    result.push(
      rule === "trim"
        ? a.map((v) => v.trim())
        : rule === "lowercase"
          ? a.map((v) => v.toLowerCase())
          : rule === "unique"
            ? [...new Set(a)]
            : a.filter(Boolean),
    );
  }
  return result;
}
export const curve = (d: Model<"plot">, a: number, x: number) =>
  a * x ** d.power + d.b;
export const snapshot = z.object({
  version: z.literal(2),
  revision: z.string().max(80),
  current: index,
  items: z
    .array(
      z.object({
        at: index,
        path: index,
        param: z.number().int().min(-5).max(5),
        answers: z.array(index).max(30),
      }),
    )
    .min(1)
    .max(64),
});
export type Snapshot = z.infer<typeof snapshot>;
export function lengthOf(d: Data, path: number) {
  switch (d.type) {
    case "graph":
      return d.paths[path]?.visits.length ?? 0;
    case "diagram": return d.diagram.frames.length;
    case "trace":
      return d.steps.length;
    case "exchange":
      return d.messages.length;
    case "terminal":
      return d.cases.length;
    case "pipeline":
      return d.rules.length + 1;
    case "matrix":
      return d.scenarios.length;
    default:
      return 1;
  }
}
export function initial(activities: Activity[]): Snapshot {
  let hash = 2166136261;
  for (const c of JSON.stringify(activities))
    hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return {
    version: 2,
    current: 0,
    revision: (hash >>> 0).toString(36),
    items: activities.map(({ data }) => ({
      at: 0,
      path: 0,
      param: data.type === "plot" ? data.a : 0,
      answers: [],
    })),
  };
}
export function restore(activities: Activity[], input: unknown) {
  const s = snapshot.parse(input);
  if (
    s.revision !== initial(activities).revision ||
    !activities[s.current] ||
    s.items.length !== activities.length ||
    s.items.some((item, i) => {
      const { data, check } = activities[i];
      return (
        item.at >= lengthOf(data, item.path) ||
        item.answers.some((x) => !check?.choices[x])
      );
    })
  )
    throw Error("记录与当前课程不匹配");
  return s;
}
export type Action =
  | { type: "go" | "path" | "step" | "param" | "answer"; value: number }
  | { type: "reset" }
  | { type: "restore"; value: Snapshot };
export function transition(
  activities: Activity[],
  s: Snapshot,
  event: Action,
): Snapshot {
  if (event.type === "restore") return restore(activities, event.value);
  if (event.type === "go")
    return activities[event.value] ? { ...s, current: event.value } : s;
  const i = s.current,
    item = s.items[i],
    a = activities[i];
  let next = { ...item };
  switch (event.type) {
    case "reset":
      next = { ...initial([a]).items[0], answers: item.answers };
      break;
    case "step":
      if (
        Number.isInteger(event.value) &&
        event.value >= 0 &&
        event.value < lengthOf(a.data, item.path)
      )
        next.at = event.value;
      break;
    case "path":
      if (a.data.type === "graph" && a.data.paths[event.value]) {
        next.path = event.value;
        next.at = 0;
      }
      break;
    case "param":
      if (
        a.data.type === "plot" &&
        Number.isInteger(event.value) &&
        Math.abs(event.value) <= 5
      )
        next.param = event.value;
      break;
    case "answer":
      if (a.check?.choices[event.value])
        next.answers = [...next.answers, event.value].slice(-30);
      break;
  }
  return { ...s, items: s.items.map((v, k) => (k === i ? next : v)) };
}

import { visualSchema } from "./diagram.js";
import { courseFields } from './engine.js';
import * as z from "zod/v4";

const fieldSchema = z.object({
  token: z.string().min(1).max(120),
  value: z.string().max(240).optional(),
  effect: z.string().max(280).optional(),
  meaning: z.string().min(1).max(500),
});

const outputFields = z.array(z.object({
  field: z.string().min(1).max(120),
  meaning: z.string().min(1).max(500),
  unit: z.string().max(24).optional(),
})).max(16);

const flowStepSchema = z.object({
  cells: z.array(z.string().max(64)).max(40).optional(),
  focus: z.array(z.number().int().nonnegative()).max(40).optional(),
  recovery: z.string().max(300).optional(),
  title: z.string().min(1).max(120),
  detail: z.string().min(1).max(900),
  anchor: z.string().trim().min(1).max(300).optional(),
  actor: z.string().max(40).optional(),
  endLine: z.number().int().positive().optional(),
  codeLine: z.number().int().positive().optional(),
  variables: z.record(z.string(), z.string()).default({}),
  output: z.string().optional(),
  phase: z.enum(["sync", "queue", "callback", "result", "concept"]).optional(),
}).refine(step => !step.focus || step.focus.every(i => i < (step.cells?.length ?? 0)), "focus must reference cells");

type Step = z.infer<typeof flowStepSchema>;

// Match the authored statement in the final source. Repeated text needs a line hint.
export function locateStep(lines: string[], step: Step) {
  const matches = step.anchor ? lines.flatMap((line, i) => line.includes(step.anchor!) ? [i + 1] : []) : [];
  const start = step.codeLine ?? (matches.length === 1 ? matches[0] : undefined);
  if (!start || !lines[start - 1]?.trim() || (step.anchor && !matches.includes(start))) return;
  const end = step.endLine ?? start;
  if (end < start || end > lines.length || !lines[end - 1].trim()) return;
  return { start, end };
}

const routeSchema = z.object({
  label: z.string().min(1).max(60),
  nodes: z.array(z.object({
    name: z.string().min(1).max(60),
    role: z.string().max(100).optional(),
    via: z.string().max(90).optional(),
    detail: z.string().min(1).max(360),
    tone: z.enum(["slate", "cyan", "blue", "violet", "green"]).optional(),
  })).min(2).max(8),
});

const sequenceSchema = z.object({
  title: z.string().min(1).max(80),
  left: z.string().min(1).max(32),
  right: z.string().min(1).max(32),
  messages: z.array(z.object({
    from: z.enum(["left", "right"]),
    label: z.string().min(1).max(120),
  })).min(1).max(12),
});

export const photoSchema = z.object({
  url: z.string().max(2048).regex(/^https:\/\/(?:(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/|api\.openverse\.org\/v1\/images\/[a-f0-9-]+\/thumb\/$)/),
  pageId: z.number().int().positive().optional(),
  source: z.string().max(2048).regex(/^https:\/\/openverse\.org\/image\/[a-f0-9-]+\/?$/).optional(),
  credit: z.string().min(1).max(500),
});

const sceneSchema = z.object({
  title: z.string().min(1).max(100),
  observation: z.string().min(1).max(360),
  explanation: z.string().min(1).max(600),
  photo: photoSchema.extend({ alt: z.string().min(1).max(200) }).optional(),
  illustration: z.object({
    file: z.string().regex(/^[a-zA-Z0-9_-]{1,100}\.(png|jpe?g|webp)$/i),
    alt: z.string().min(1).max(200),
    origin: z.enum(["generated", "provided"]),
  }).optional(),
  visual: visualSchema.optional(),
  formula: z.string().max(160).optional(),
  model: z.literal("angularMomentum").optional(),
}).refine(scene => !(scene.photo && scene.illustration), "Use one image source per scene");

export const lessonSchema = z.object({
  ...courseFields,
  title: z.string().min(1).max(160),
  subtitle: z.string().max(240).optional(),
  kind: z.enum(["concept", "code", "cli", "architecture", "algorithm", "comparison", "science", "tutorial",
    "math", "network", "database", "ml", "diagnosis", "operations", "permissions", "design", "language"]),
  overview: visualSchema.optional(),
  explorer: z.enum(["volume", "surface", "flux", "integrals"]).optional(),
  application: z.string().max(400).optional(),
  path: z.array(z.string().min(1).max(160)).max(8).default([]),
  recall: z.string().max(240).optional(),
  summary: z.string().min(1).max(1000),
  concepts: z.array(z.object({
    name: z.string().min(1).max(100),
    role: z.string().min(1).max(300),
    relation: z.string().max(240).optional(),
  })).max(8).default([]),
  scenes: z.array(sceneSchema).max(3).default([]),
  comparison: z.object({
    columns: z.array(z.string().min(1).max(60)).min(2).max(5),
    scenarios: z.array(z.object({
      label: z.string().min(1).max(80),
      column: z.number().int().nonnegative(),
      why: z.string().min(1).max(240),
    })).max(6).optional(),
    rows: z.array(z.object({
      label: z.string().min(1).max(80),
      values: z.array(z.string().min(1).max(200)).min(2).max(5),
    })).min(1).max(10),
  }).optional(),
  routes: z.array(routeSchema).max(5).optional(),
  sources: z.array(z.object({
    title: z.string().min(1).max(120),
    url: z.url({ protocol: /^https$/ }).max(2048),
  })).max(6).optional(),
  sequences: z.array(sequenceSchema).max(4).default([]),
  code: z.object({
    label: z.string().max(60).optional(),
    command: z.boolean().optional(),
    language: z.string().min(1).max(40),
    source: z.string().max(12000),
    purpose: z.string().min(1).max(800),
    fields: z.array(fieldSchema).max(12).default([]),
    expectedOutput: z.string().max(3000).optional(),
    outputNote: z.string().max(800).optional(),
    actual: z.boolean().optional(),
    variants: z.array(z.object({
      label: z.string().min(1).max(60),
      source: z.string().min(1).max(12000),
      output: z.string().max(3000),
      interpretation: z.string().min(1).max(400),
      language: z.string().max(40).optional(),
      purpose: z.string().max(500).optional(),
      abnormal: z.boolean().optional(),
      fields: z.array(fieldSchema).max(12).optional(),
      outputFields: outputFields.optional(),
      flow: z.array(flowStepSchema).max(24).default([]),
    })).max(5).optional(),
  }).optional(),
  outputFields: outputFields.default([]),
  flow: z.array(flowStepSchema).max(24).default([]),
  parameterLab: z.object({
    label: z.string().min(1).max(100),
    description: z.string().max(300),
    initial: z.number(),
    min: z.number(),
    max: z.number(),
    step: z.number().positive().default(1),
    unit: z.string().max(24).optional(),
    operation: z.enum(["add", "multiply", "divide", "percent_of", "inverse"]),
    operand: z.number(),
    resultLabel: z.string().max(100),
    resultUnit: z.string().max(24).optional(),
    interpretation: z.string().max(500),
  }).optional(),
  branches: z.array(z.object({
    label: z.string().min(1).max(100),
    detail: z.string().max(500).optional(),
    visual: visualSchema.optional(),
    prompt: z.string().min(1).max(500),
  })).max(4).default([]),
  quiz: z.array(z.object({
    question: z.string().min(1).max(500),
    choices: z.array(z.string().min(1).max(180)).min(2).max(5),
    answerIndex: z.number().int().min(0).max(4),
    explanation: z.string().min(1).max(600),
  })).max(3).default([]),
}).superRefine((lesson, context) => {
  if(lesson.schemaVersion || lesson.activities || lesson.lessonId){
    if(!lesson.schemaVersion || !lesson.lessonId || !lesson.activities) context.addIssue({code:'custom',message:'v2 needs lessonId and activities'});
    const known=new Set<string>();
    for(const a of lesson.activities ?? []){
      if(known.has(a.id)||a.requires?.some(k=>!known.has(k))) context.addIssue({code:'custom',message:'Duplicate or unresolved prerequisite: '+a.id});
      for(const link of a.links ?? []) {
        if(!known.has(link.target)) context.addIssue({code:'custom',message:'Link must reference an earlier activity: '+link.target});
      }
      known.add(a.id);
    }
  }
  const comparison = lesson.comparison;
  comparison?.scenarios?.forEach((item, index) => {
    if (item.column >= comparison.columns.length) {
      context.addIssue({ code: "custom", path: ["comparison", "scenarios", index], message: "Unknown column" });
    }
  });
  comparison?.rows.forEach((row, index) => {
    if (row.values.length !== comparison.columns.length) {
      context.addIssue({ code: "custom", path: ["comparison", "rows", index, "values"],
        message: "Supply one value per comparison column." });
    }
  });
  if (lesson.code) {
    function check(source: string, steps: Step[], prefix: (string | number)[]) {
      const lines = source.split("\n");
      steps.forEach((step, i) => {
        if ((step.codeLine || step.anchor || step.endLine) && !locateStep(lines, step)) {
          context.addIssue({ code: "custom", path: [...prefix, i],
            message: "Match anchor to one nonblank source line. Supply codeLine for repeated text and a valid inclusive endLine." });
        }
      });
    }
    check(lesson.code.source, lesson.flow, ["flow"]);
    lesson.code.variants?.forEach((v, i) => check(v.source, v.flow, ["code", "variants", i, "flow"]));
  }
  if (lesson.parameterLab) {
    const lab = lesson.parameterLab;
    if (lab.operation === 'divide' && lab.operand===0) context.addIssue({code:'custom',message:'Invalid zero divisor'});
    if (lab.operation === "inverse" && lab.min <= 0 && lab.max >= 0) {
      context.addIssue({ code: "custom", path: ["parameterLab", "min"],
        message: "An inverse experiment requires a range excluding zero." });
    }
    if (lab.min >= lab.max || lab.initial < lab.min || lab.initial > lab.max) {
      context.addIssue({
        code: "custom",
        path: ["parameterLab"],
        message: "parameterLab requires min < max and initial within [min, max]",
      });
    }
  }
  lesson.quiz.forEach((quiz, index) => {
    if (quiz.answerIndex >= quiz.choices.length) {
      context.addIssue({
        code: "custom",
        path: ["quiz", index, "answerIndex"],
        message: "answerIndex must point to an existing choice",
      });
    }
  });
});

export type Lesson = z.infer<typeof lessonSchema>;

// Apply authoring requirements to new tool calls while keeping older lessons readable.
export const renderSchema = lessonSchema.superRefine((lesson, ctx) => {
  if (lesson.code) {
    const traces = [lesson.flow, ...(lesson.code.variants ?? []).map(v => v.flow)];
    traces.forEach((steps, index) => steps.forEach((step, i) => {
      if (!step.anchor && !step.codeLine) ctx.addIssue({ code: "custom",
        path: [...(index ? ["code", "variants", index - 1] : []), "flow", i],
        message: "Identify the executing statement with a unique source anchor or exact codeLine." });
    }));
  }
  if(lesson.code?.actual) ctx.addIssue({code:'custom',path:['code','actual'],message:'Use an expected output. The renderer has no execution attestation.'});
  if(lesson.activities) return;
  if(lesson.kind==='code' && !lesson.code) ctx.addIssue({code:'custom',message:'Supply source or use a concept lesson.'});
  const hasDiagram = lesson.overview || lesson.explorer || lesson.scenes.some(s => s.model || s.visual);
  const hasTrace = lesson.routes?.length || lesson.sequences.length || lesson.flow.some(step => step.cells || (lesson.code && (step.anchor || step.codeLine)));
  if (!hasDiagram && (
    ["science", "math"].includes(lesson.kind) ||
    (["architecture", "network", "algorithm", "ml"].includes(lesson.kind) && !hasTrace)
  )) {
    ctx.addIssue({ code: "custom", path: ["overview"],
      message: "Supply an offline mechanism diagram with shapes and labels in overview or scenes[].visual, or a relevant native model." });
  }
});

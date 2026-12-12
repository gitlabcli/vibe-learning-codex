import * as z from "zod/v4";

const fieldSchema = z.object({
  token: z.string().min(1).max(120),
  meaning: z.string().min(1).max(500),
});

const flowStepSchema = z.object({
  title: z.string().min(1).max(120),
  detail: z.string().min(1).max(900),
  codeLine: z.number().int().positive().optional(),
  variables: z.record(z.string(), z.string()).default({}),
  output: z.string().optional(),
  phase: z.enum(["sync", "queue", "callback", "result", "concept"]).optional(),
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

export const lessonSchema = z.object({
  title: z.string().min(1).max(160),
  subtitle: z.string().max(240).optional(),
  kind: z.enum(["concept", "code", "cli", "architecture", "algorithm", "comparison"]),
  summary: z.string().min(1).max(1000),
  concepts: z.array(z.object({
    name: z.string().min(1).max(100),
    role: z.string().min(1).max(300),
    relation: z.string().max(240).optional(),
  })).min(1).max(8),
  sequences: z.array(sequenceSchema).max(4).default([]),
  code: z.object({
    language: z.string().min(1).max(40),
    source: z.string().max(12000),
    purpose: z.string().min(1).max(800),
    fields: z.array(fieldSchema).max(12).default([]),
    expectedOutput: z.string().max(3000).optional(),
    outputNote: z.string().max(800).optional(),
  }).optional(),
  outputFields: z.array(z.object({
    field: z.string().min(1).max(120),
    meaning: z.string().min(1).max(500),
    unit: z.string().max(24).optional(),
  })).max(16).default([]),
  flow: z.array(flowStepSchema).max(24).default([]),
  parameterLab: z.object({
    label: z.string().min(1).max(100),
    description: z.string().max(300),
    initial: z.number(),
    min: z.number(),
    max: z.number(),
    step: z.number().positive().default(1),
    unit: z.string().max(24).optional(),
    operation: z.enum(["add", "multiply", "divide", "percent_of"]),
    operand: z.number(),
    resultLabel: z.string().max(100),
    resultUnit: z.string().max(24).optional(),
    interpretation: z.string().max(500),
  }).optional(),
  branches: z.array(z.object({
    label: z.string().min(1).max(100),
    prompt: z.string().min(1).max(500),
  })).max(4).default([]),
  quiz: z.array(z.object({
    question: z.string().min(1).max(500),
    choices: z.array(z.string().min(1).max(180)).min(2).max(5),
    answerIndex: z.number().int().min(0).max(4),
    explanation: z.string().min(1).max(600),
  })).max(3).default([]),
}).superRefine((lesson, context) => {
  if (lesson.code) {
    const lineCount = lesson.code.source.split("\n").length;
    lesson.flow.forEach((step, index) => {
      if (step.codeLine !== undefined && step.codeLine > lineCount) {
        context.addIssue({
          code: "custom",
          path: ["flow", index, "codeLine"],
          message: `codeLine ${step.codeLine} exceeds source line count ${lineCount}`,
        });
      }
    });
  }
  if (lesson.parameterLab) {
    const lab = lesson.parameterLab;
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

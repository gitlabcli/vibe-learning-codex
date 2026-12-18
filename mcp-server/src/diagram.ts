import * as z from "zod/v4";
const mark = z.object({
  shape: z.enum(["line", "arrow", "ellipse", "box", "polygon", "label", "curve"]),
  points: z.array(z.number().min(-2000).max(2000)).min(2).max(256),
  tone: z.enum(["ink", "blue", "teal", "orange", "muted"]).default("blue"),
  fill: z.boolean().optional(),
  dashed: z.boolean().optional(),
  text: z.string().max(48).optional(),
}).superRefine(({ shape, points, text }, ctx) => {
  const minimum = shape === "label" ? 2 : shape === "polygon" || shape === "curve" ? 6 : 4;
  if (points.length < minimum || points.length % 2 || (shape === "label" && !text)) {
    ctx.addIssue({ code: "custom", message: "Use coordinate pairs and text for labels." });
  }
});

export const visualSchema = z.object({
  title: z.string().min(1).max(80),
  base: z.array(mark).max(80).default([]),
  frames: z.array(z.object({
    label: z.string().min(1).max(50),
    caption: z.string().max(240),
    marks: z.array(mark).max(80),
    formula: z.string().max(160).optional(),
  })).min(1).max(12),
}).refine(v => v.frames.every(f => v.base.concat(f.marks).some(m => m.shape !== "label")),
  "Draw the subject in every frame. Labels alone cannot illustrate a mechanism.");


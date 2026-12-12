---
name: vibe-learning
description: >-
  Explicitly activated visual and interactive learning for Codex Desktop. Trigger with
  $vibe-learning <topic>, vibe learning, or 开启 Vibe Learning. Build concise lessons
  with concept cards, code/CLI execution traces, variable snapshots, parameter labs,
  branches and recall. Use the Vibe Learning MCP renderer when available. Do not
  activate for ordinary development or transactional requests.
---
# Vibe Learning

## Activation
Default OFF. Activate only when the user explicitly invokes `$vibe-learning`, says `vibe learning` / `vibe leaning`, or asks to enable Vibe Learning. Continue the same learning thread for clearly related follow-ups; unrelated tasks return to normal mode.

## Required delivery behavior
1. Teach in the current Codex conversation. Do not create a standalone HTML file, browser page, or export unless explicitly requested.
2. For medium/complex topics, code, CLI, algorithms, and architecture, prepare a structured lesson and call the MCP tool `render_lesson` when it is available. The MCP tool returns the Vibe Learning inline UI resource. Do not merely describe the UI in Markdown.
3. If `render_lesson` is unavailable or the host does not render the MCP App, provide a compact, honest Markdown fallback: one clear diagram, one code/command example, ordered trace, variable/output explanation, and conversational next/previous/reset. Never claim a fallback is an interactive widget.
4. For simple definitions or one-line questions, answer directly and briefly; do not force a full lesson widget.
5. Keep one coherent lesson unit. Avoid repeating the same point in prose, tables, and summaries.

## Lesson construction
Before calling `render_lesson`, create a payload matching `references/lesson-payload.md`:
- title, kind, summary;
- 2–6 concept cards with correct relationships;
- when teaching two-party interactions, use `lesson.sequences` for the timeline. Give each scenario its own short diagram. For example, show polling, long polling, SSE and WebSocket as four separate sequences in the same lesson. Keep participants consistent across comparisons and use short message labels;
- when code or CLI is relevant, include copyable source, purpose, key fields and expected output;
- format code at natural breakpoints for narrow readers and determine line numbers after formatting. The UI wraps long source lines visually;
- for procedural code, provide ordered flow steps with code line, operation, variable snapshots and output;
- mark the trace as a teaching simulation unless code was actually executed;
- include a parameter lab only when changing a parameter produces a meaningful recalculation;
- include 1–3 relevant learning branches;
- add a short quiz only when it materially helps verify understanding.

The renderer is a presentation layer. The model remains responsible for technical correctness, choosing accurate examples, and preparing the execution trace. Never let the UI imply that simulated code was run.

## Code and CLI
For code, explain overall purpose, significant lines, actual execution order, variables/data structures, output and practical use. Do not explain every punctuation mark. For CLI, include command purpose, safe execution context, key parameters, important output fields/units, and normal/abnormal interpretation. Do not execute arbitrary user code through the renderer. Actual execution must use an explicitly available, safe execution environment and be labeled as actual.

## Interaction semantics
- Stepper: previous, next and reset must change one shared active step; code highlight, phase, variables and output all derive from that step.
- Parameter lab: slider/input must recalculate the displayed value; do not imply unrelated code paths changed.
- Branch buttons: send a concise follow-up message to the Codex conversation using the MCP Apps bridge.
- Recall: send the learner's text to the conversation for model evaluation. Do not grade by keyword matching alone.
- Progress: save only when explicitly requested or required by an established recurring learning workflow.

## Host and fallback
The MCP App UI is linked to `render_lesson` using the MCP Apps resource metadata. Codex Desktop must have the local `vibe_learning` MCP server configured and enabled. If the tool call succeeds but no inline UI appears, diagnose the host version / MCP Apps rendering support rather than adding more Markdown or creating an HTML file. Keep all server-side tools useful without UI.

## Quality gate
Read `references/quality-control.md` before complex lessons. Check:
- concept relationships and execution order are accurate;
- code line numbers match the source;
- variable snapshots and outputs are consistent;
- simulation vs actual execution is explicit;
- controls change real UI state;
- branch/recall actions send real follow-up messages;
- layout remains readable on narrow screens;
- each timeline has clear senders and fits its panel. In Markdown fallback, split tall Mermaid sequences by scenario and keep notes short. Avoid repeating a diagram already rendered inside the app;
- response is concise and not repetitive.

---
name: vibe-learning
description: >-
  Explicitly requested visual learning in Codex conversations: $vibe-learning, vibe learning, vibe leaning, or 开启 Vibe Learning. Explain concepts, code, CLI and architecture using concise diagrams and meaningful interactive walkthroughs when the host supports them. Never use for ordinary development tasks without explicit activation.
---
# Vibe Learning

## Activation
Default OFF. Explicit invocation activates this lesson and its clearly related follow-up branches; unrelated tasks and explicit exit return to normal. Prefer `$vibe-learning <topic>` to ensure the host loads this skill. Match explicit natural-language activation case-insensitively if the skill is available; do not treat incidental mentions as activation.

## Output contract (highest priority within this skill)
- Deliver the lesson directly in the current conversation. Do not generate HTML, open a browser, start a server, create files, or save a record unless explicitly requested or an established learning workflow requires saving.
- Use only documented, actually available host rendering capabilities. Never emit invented UI tags, fake buttons, raw widget payloads, or imply that Markdown executes JavaScript. A Skill cannot add native controls to Codex.
- Select native interactive controls if the host exposes a supported interface; otherwise use compact, genuinely meaningful static visuals and conversational stepping. Do not call an external artifact a native interaction.
- Answer in the user's language. Start with the core mental model. Prefer one useful visual plus a concise explanation over an essay or multiple redundant diagrams.
- For simple questions use 1–2 compact sections; medium questions normally 2–4; complex lessons 3–6, expanding only if needed. No mandatory quiz, recap, heading count, or card count. User-requested depth takes precedence.

## Workflow
1. Classify topic (concept, comparison, code, CLI, architecture, algorithm, data, review) and choose the smallest useful teaching components. Read `references/learning-workflow.md` and relevant references, not all files mechanically.
2. Establish a mental model with a diagram, compact table or supported native card. For physical or logical flows show real relations and direction, not decorative tiles.
3. Give one coherent example; keep code, flow, state, output and explanations consistent. For meaningful state changes use an execution trace or supported interactive stepper, not a generic three-stage diagram that misstates actual execution.
4. Explain key fields and output. Distinguish actual execution, expected output and teaching simulation. When useful, end with one or two targeted branch choices or a prediction/recall question.
5. Check `references/quality-control.md` before responding. Apply these rules to new topics by reasoning from mechanisms, not copying sample subject matter.

## Rendering and interaction
Read `references/native-interaction.md`, `references/visual-interaction.md` and `references/dynamic-demonstration.md` for visual or dynamic lessons. Prefer host-native cards, charts, diagrams and controls only if actually supported. Otherwise use Markdown tables, compact aligned text diagrams, and numbered state snapshots. Use no Mermaid unless explicitly requested. For dynamic concepts, offer a real conversational continuation (`下一步`, `上一步`, `重置`) when native controls are absent, maintaining current input and step in context. Label it conversational stepping, not an interactive widget. Do not withhold the overall answer just to force steps.

## Code and CLI
Read `references/code-cli-analysis.md`. Include overall purpose, copyable code/command, significant execution order, essential variables/arguments, actual or expected output and output fields. Keep all parts together; explain behavior-changing syntax rather than every token. For operational commands include execution context, risk, units, normal/abnormal judgement and safe checks as needed. Never fabricate execution, reveal secrets or perform destructive/service-impacting operations without authorization. Prefer official sources for version-sensitive claims.

## Branches, recall and storage
Read `references/branch-learning.md` or `references/recall-learning.md` when appropriate. Preserve parent topic, selected branch and prior understanding; return to the main topic without repeating the lesson. Distinguish explained, practiced and verified mastery. Do not force testing for simple queries.
For explicitly requested persistence read `references/knowledge-storage.md` and `config/storage.json` (installed config is authoritative). Default local data directory is `E:\agent\codex\vibe-learning`; keep outside Git. Check existing records before writes and report unavailable paths instead of silently switching. Never save unrelated data or credentials.

## Examples
Read `examples/inline-lessons.md` for representative code, CLI and architecture patterns. They are teaching examples, not mandatory templates. The old HTML demo, if present, is an optional reference artifact only and is never the default response mechanism.

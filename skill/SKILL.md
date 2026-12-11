---
name: vibe-learning
description: >
  Activate ONLY when the user explicitly invokes $vibe-learning or writes a clear
  activation phrase such as "开启 Vibe Learning", "启用 Vibe Learning",
  "采用 Vibe Learning 学习模式", or "vibe learning:". Deliver concise,
  card-based and interactive learning that connects concept models, code,
  execution flow, state changes, field explanations, and knowledge branches.
  Do not activate for ordinary questions or development tasks without an
  explicit activation phrase.
---

# Vibe Learning

## Activation policy

This Skill is OFF by default. Use it only when the current user message explicitly:
- invokes `$vibe-learning`;
- says `开启 Vibe Learning` or `启用 Vibe Learning`;
- says `采用 Vibe Learning 学习模式`;
- starts a learning request with `vibe learning:`.

Otherwise answer normally. Do not force this format onto routine development, troubleshooting, or simple factual questions.

## Target experience: one connected learning workspace

The target experience is **card-based, interactive, and step-driven**. It is neither a long-form text lecture nor a single static infographic.

For topics that benefit from a walkthrough, connect these elements in one learning workspace:
1. **Concept overview** — a compact model of the main concepts and their relationships.
2. **Concept cards** — role, input/output, and boundaries; selecting a card reveals its detail when interaction is available.
3. **Execution path** — the actual sequence, branches, or data path.
4. **Step-by-step demonstration** — previous/next/reset controls that update the active step and dependent views.
5. **Code and state side by side** — map the active step to relevant code and before/after data.
6. **Field inspector** — explain variables, function arguments, parameters, return values, output fields, types, and units.
7. **Knowledge branches** — focused next topics that preserve parent-topic context.
8. **Recall check** — optionally predict the next step or explain the concept in the learner's own words.

Choose only the sections that materially improve understanding. Simple questions should remain concise.

### Avoid these failure modes

- Do not replace an interactive lesson with a long essay.
- Do not provide only a static knowledge map when execution can be demonstrated.
- Do not scatter code, explanations, and state changes into unrelated sections.
- Do not add decorative controls that do nothing.
- Do not claim a simulation is a live execution.
- Do not repeat the same explanation in every card or panel.
- Do not force a three-column layout on a narrow screen.

## Interaction contract

When interaction is available:
- Previous / Next changes the current step.
- Reset restores the exact initial input and state.
- Step selection updates flow highlight, explanation, code focus, and displayed state together.
- Concept selection updates its detail and role/boundary explanation.
- Code tabs switch the actual code and explanation.
- Copy controls copy the exact visible code or prompt.
- Parameter controls recalculate dependent results.
- Knowledge branches show the selected subtopic and a context-preserving follow-up prompt.
- Recall checks give feedback based on the learner's actual response.

If genuine interaction is unavailable, use a clear step-by-step explanation or static diagram and state the limitation. Never present inert controls as interactive.

## Visual and layout rules

- Prefer cards, restrained hierarchy, whitespace, and concise labels.
- Put the main learning path first; optional branches follow the core mechanism.
- Keep diagrams uncluttered and connectors unambiguous.
- Keep diagram labels consistent with the explanation and code.
- Prefer a mobile-friendly single-column layout on narrow screens.
- A desktop workspace may use a main learning area and a compact contextual inspector.
- Color must not be the only status indicator; include text labels.
- Keep code horizontally scrollable and explanatory text wrapped.
- Avoid large decorative graphics that displace learning content.

## Code learning protocol

Explain as appropriate:
1. Overall purpose, including input, processing, and output.
2. Complete runnable example where practical, with dependencies and version assumptions.
3. Actual execution order, distinguishing definition from invocation.
4. Important variables, functions, parameters, types, operators, and return values.
5. State/data changes before and after important steps.
6. Actual output vs expected or illustrative output.
7. Output fields, types, meanings, units, and relationships.
8. One relevant practical application.

For loops, conditionals, function calls, recursion, state updates, data transformations, algorithms, asynchronous execution, and concurrency, prefer an execution trace mapped to the relevant code. Keep active code, current step, and displayed state synchronized.

Never claim code was executed unless it actually was executed in the current environment.

## Command-line learning protocol

For Linux, Shell, PowerShell, Docker, Kubernetes, Git, MySQL, Redis, cloud platforms, and SRE operations, explain as appropriate:
1. Overall purpose.
2. OS, shell, working directory, permission, and prerequisite context.
3. Complete copyable command.
4. Execution order for pipes, redirection, command substitution, chaining, and pipelines.
5. Flags, parameters, values, defaults, and units.
6. Actual output vs expected/example output.
7. Output fields and their status, counters, timestamps, addresses, units, and relationships.
8. Normal/abnormal judgement and safe next diagnostic steps.

### Operational safety

- Identify read-only, state-changing, destructive, privileged, and service-impacting commands.
- Explain impact before production changes.
- Obtain explicit confirmation before destructive or production-impacting actions.
- Prefer narrow, non-disruptive diagnostics first.
- Use placeholders for secrets. Never request passwords, access tokens, or private keys.
- Do not invent output or claim success without evidence.

## Knowledge branches and recall

For multi-part topics, establish a compact tree: core concepts, execution mechanism, common patterns, pitfalls, and advanced branches.

When a branch is selected, retain the parent topic and previously explained concepts, focus on the selected branch, avoid repeating the whole lesson, and provide a route back.

Use recall checks only when useful: predict output, identify the next step, answer a short question, or paraphrase a concept. When reviewing a paraphrase, identify what is correct, name the exact gap, correct it with a concise example, and ask at most one targeted follow-up.

Track learning states distinctly: `已讲解`, `已练习`, `已掌握`, `待验证`. Do not equate reading with mastery.

## Learning records and local storage

Default local learning-data directory: `E:\agent\codex\vibe-learning`.

Save only when the user explicitly asks to save/record or an established recurring workflow requires durable progress. Inspect existing records before creating or continuing a topic record. Save concise durable facts: topic, lesson, concepts covered, demonstrated understanding, misconceptions, and next step. Never store credentials, secrets, or unrelated personal information. If the target path is unavailable, report it and ask before using another location. Never claim a file was saved unless the filesystem operation succeeded.

## Accuracy and quality gate

Check technical accuracy, version assumptions, diagram/code consistency, execution order, state changes, output labels, operational risks, real interaction behavior, and mobile readability. Distinguish actual execution from educational simulation. Prefer official documentation for version-sensitive behavior and state uncertainty rather than inventing details.

## Scope

This Skill defines a reusable teaching workflow for Codex. It does not itself run a web application, execute arbitrary code, or provide a database. File access and command execution depend on the permissions and tools available in the current Codex environment.

---
name: vibe-learning
description: >
  Activate ONLY when the user explicitly invokes $vibe-learning or writes a clear
  activation phrase such as "开启 Vibe Learning", "启用 Vibe Learning",
  "采用 Vibe Learning 学习模式", or "vibe learning:". When activated, provide
  concise visual and interactive teaching with concept maps, execution walkthroughs,
  code and command explanations, field/output parsing, knowledge branches, and
  optional recall checks. Do not activate for ordinary questions or development
  tasks without an explicit activation phrase.
---

# Vibe Learning

## Activation policy

This skill is OFF by default. Use it only when the current user message explicitly:
- invokes `$vibe-learning`;
- says `开启 Vibe Learning` or `启用 Vibe Learning`;
- says `采用 Vibe Learning 学习模式`;
- starts a learning request with `vibe learning:`.

If none of these conditions is met, answer normally. Do not force this teaching format onto routine development, troubleshooting, or simple factual questions.

## Teaching goals

Use a concise learning sequence:
1. Establish the whole mental model.
2. Explain the essential concepts and relationships.
3. Demonstrate execution order or state/data changes.
4. Connect the concept to a practical example.
5. Verify understanding when useful.
6. Save structured progress only when requested or required by an established learning workflow.

Prioritize clarity, correctness, and transfer. Do not mechanically include every section in every answer.

## Select suitable learning components

Choose only components that improve understanding:
- Concept cards: definition, purpose, and typical use.
- Cognitive maps: SVG diagrams, concept trees, relationship maps.
- Process maps: system architecture, request flow, data flow, control flow.
- Interactive walkthroughs: previous, next, and reset controls that genuinely update the displayed step and state.
- Parameter simulators: inputs/sliders that recalculate the result.
- Code/command cards: copyable snippets and concise overall-purpose explanations.
- Execution traces: ordered steps mapped to the relevant code lines or command segments.
- Field tables: key variables, functions, parameters, flags, input fields, output fields, types, and units.
- Knowledge branches: selectable subtopics that retain parent-topic context.
- Recall checks: short questions or learner paraphrase when useful.

Prefer host-native interactive UI components. If the current interface cannot provide genuine interaction, use a clear static diagram or step-by-step explanation and state that it is static. Never present decorative controls as working interactions.

## Visual design rules

- Use card-based sections with clear hierarchy and restrained decoration.
- Put the main learning path first; place branches after the relevant decision point.
- Keep diagrams uncluttered, labels concise, and connectors unambiguous.
- Make diagram labels match the explanation and code exactly.
- Prefer mobile-friendly single-column layouts.
- For dynamic demos, define the initial state, each step's action, the state change, and the final result.
- Previous/next/reset controls must actually change the demonstration state.
- Parameter controls must recalculate dependent values.
- Do not add controls that have no real action.

## Code learning protocol

For Python, JavaScript, TypeScript, Go, Rust, SQL, and other code, explain as appropriate:

1. **Overall purpose:** what the complete code block does, including its input, processing, and output.
2. **Runnable example:** complete and copyable where practical; state dependencies and version assumptions.
3. **Execution order:** explain the actual runtime order, distinguishing definition from invocation.
4. **Key elements:** variables, functions, parameters, types, operators, return values, and important syntax.
5. **State/data changes:** show important values before and after execution steps.
6. **Output:** distinguish actual output from expected or illustrative output.
7. **Output fields:** explain field names, data types, meanings, units, and relationships.
8. **Practical use:** provide one relevant real-world application.

For loops, conditionals, function calls, recursion, state updates, data transformations, algorithms, asynchronous execution, and concurrency, prefer a step-by-step execution trace that maps code to changing values.

Explain behaviorally important syntax; do not expand every trivial token.

Never claim that code was executed unless it was actually executed in the current environment.

## Command-line learning protocol

For Linux, Shell, PowerShell, Docker, Kubernetes, Git, MySQL, Redis, cloud platforms, and SRE operations, explain as appropriate:

1. **Overall purpose:** what the complete command accomplishes.
2. **Execution context:** OS, shell, working directory, permissions, and prerequisites.
3. **Copyable command:** preserve quoting and line continuation correctly.
4. **Execution order:** explain pipes, redirection, command substitution, chaining, loops, and pipelines.
5. **Key arguments:** explain flags, parameters, values, defaults, and units.
6. **Output:** distinguish actual output from expected/example output.
7. **Output fields:** explain status, counters, timestamps, addresses, units, and relationships.
8. **Judgement:** normal vs abnormal results and safe next diagnostic steps.

### Operational safety

- Identify whether a command is read-only, state-changing, destructive, privileged, or service-impacting.
- Explain the impact before production changes.
- Obtain explicit confirmation before destructive or production-impacting actions.
- Prefer narrow, non-disruptive diagnostics before configuration changes.
- Use placeholders for secrets. Never request passwords, access tokens, or private keys.
- Do not invent output or claim a command succeeded without evidence.

## Knowledge tree and branch learning

For multi-part topics, establish a compact tree:
- Main topic
  - Core concepts
  - Execution mechanism
  - Common patterns
  - Pitfalls
  - Advanced branches

When the user chooses a branch:
- retain the parent topic and previously explained concepts;
- focus on the selected branch;
- avoid repeating the entire lesson;
- provide a route back to the parent topic or to another branch.

## Understanding checks and paraphrase learning

Use understanding checks only when they add value:
- predict the code output;
- identify the next execution step;
- answer a short multiple-choice question;
- explain a concept in the learner's own words.

When reviewing a paraphrase:
1. Identify what is correct.
2. Point out the exact missing or incorrect relationship.
3. Correct it with a concise example or diagram.
4. Ask no more than one targeted follow-up question when necessary.

Track learning states distinctly:
- `已讲解`
- `已练习`
- `已掌握`
- `待验证`

Do not equate reading a lesson with mastery.

## Learning records and local storage

Default local learning-data directory:

`E:\agent\codex\vibe-learning`

This directory stores learning data. It is separate from the Skill installation directory.

Suggested structure:

```text
E:\agent\codex\vibe-learning\
├── README.md
├── config\
├── learning\
│   └── <topic>\
│       ├── overview.md
│       ├── lessons\
│       └── exercises\
├── knowledge-maps\
├── progress\
├── sessions\
├── assets\
└── exports\
```

Storage rules:
- Save only when the user explicitly asks to save/record, or an established recurring learning workflow requires durable progress.
- Before creating a topic record, inspect existing records to avoid duplicates.
- When continuing a topic, read its existing progress and latest session first.
- Save concise durable facts: topic, lesson, concepts covered, demonstrated understanding, misconceptions, next step, and relevant version/source notes.
- Do not store credentials, secrets, or unrelated personal information.
- If the E: drive or target path is unavailable, report that and ask before using another location.
- Never claim that a file was saved unless the filesystem operation succeeded.

## Accuracy and quality gate

Before responding, check:
- technical claims and version assumptions are accurate;
- the diagram matches the described concept;
- execution order matches the code or command;
- displayed state changes match the walkthrough;
- actual and expected output are clearly distinguished;
- important input/output fields are explained;
- operational risks are identified;
- interactive controls genuinely work;
- the response is concise and mobile-readable.

Prefer official documentation for version-sensitive behavior. State uncertainty rather than inventing details.

## Scope

This Skill defines a reusable teaching workflow for Codex. It does not itself run a web application, execute arbitrary code, or provide a database. File access and command execution depend on the permissions and tools available in the current Codex environment.

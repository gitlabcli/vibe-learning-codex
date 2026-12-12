# MCP Lesson Payload

The model creates lesson data and passes it to the `render_lesson` MCP tool. The UI does not invent technical content.

## Required
- `title`: short lesson title.
- `kind`: `concept | code | cli | architecture | algorithm | comparison`.
- `summary`: one concise mental model.
- `concepts`: 1–8 concept cards (`name`, `role`, optional `relation`).

## Two-party sequence diagrams
For a protocol, request/response cycle or other two-party exchange, put up to four diagrams in `sequences`. Each has a title, left and right participant names and 1–12 ordered messages. The value of `from` selects the sender. The receiver is the other participant.

```json
{
  "sequences": [{
    "title": "SSE",
    "left": "客户端",
    "right": "服务端",
    "messages": [
      { "from": "left", "label": "订阅事件流" },
      { "from": "right", "label": "推送事件 A" },
      { "from": "right", "label": "推送事件 B" }
    ]
  }]
}
```

Use one diagram per scenario, usually 3–6 messages. For multi-party flows, split only at meaningful boundaries that preserve who sends each message.

## Optional code block
- `language`, `source`, `purpose`.
- `fields`: key tokens/parameters and their meaning.
- `expectedOutput`: only when derivable or actually run.
- `outputNote`: explicitly state actual output, expected output, or simulation.

## Execution trace
Each `flow` item contains:
- `title`, `detail`;
- `codeLine`: 1-based line number in `source`;
- `variables`: snapshot of relevant state after the step;
- optional `output`;
- optional `phase`: `sync | queue | callback | result | concept`.

Steps must represent actual order. For comprehensions, show per-element iteration; for asynchronous code, distinguish registration, synchronous execution, queued callbacks and callback execution. Do not invent stages that do not exist in the language/runtime.

## Parameter lab
Use only when a numeric input can be safely recomputed in the UI. Supported operations:
- `add`: parameter + operand
- `multiply`: parameter × operand
- `divide`: parameter ÷ operand
- `percent_of`: parameter × operand / 100

If a parameter changes scheduling or control flow in a way the UI cannot model, explain the limitation rather than implying a full runtime simulator.

## Branches and quiz
- `branches`: 1–3 follow-up prompts are usually enough.
- `quiz`: optional, 1–2 short questions. The UI provides immediate feedback from the authored answer and explanation.
- `answerIndex` is zero-based and must point to an existing choice.

## Truthfulness
A stepper is a deterministic teaching trace, not a live debugger. A slider is a bounded teaching experiment, not a general-purpose code runner. Actual execution must be independently performed and explicitly identified.

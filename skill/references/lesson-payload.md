# MCP Lesson Payload

The model creates lesson data and passes it to the `render_lesson` MCP tool. The UI does not invent technical content.

## Required
- `title`: short lesson title.
- `kind`: `concept | code | cli | architecture | algorithm | comparison | science | tutorial | math | network | database | ml | diagnosis | operations | permissions | design | language`.
- `summary`: one concise mental model.

## Inline visual contract

Use overview for the whole mechanism, scenes[].visual for a local view and branches[].visual for optional depth. They share one data structure. Base marks stay visible. Only the active frame's marks are added. Every frame needs visible geometry. Reserve labels for names and captions for meaning. Example lesson inside the tool's lesson argument:

```json
{
  "kind": "math", "title": "圆的半径与面积", "summary": "半径翻倍，圆的面积变为原来的四倍。",
  "overview": {
    "title": "从同一圆心量半径",
    "base": [{"shape":"ellipse","points":[300,160,65,65],"tone":"muted","dashed":true}],
    "frames": [
      {"label":"半径 1","caption":"把半径为 1 的圆作为参照。","formula":"A = π",
       "marks":[{"shape":"ellipse","points":[300,160,65,65],"fill":true},{"shape":"arrow","points":[300,160,365,160]},{"shape":"label","points":[332,137],"text":"1"}]},
      {"label":"半径 2","caption":"虚线是原来的圆。两个方向的长度都变为两倍。","formula":"A = π × 2² = 4π",
       "marks":[{"shape":"ellipse","points":[300,160,130,130],"fill":true,"tone":"teal"},{"shape":"arrow","points":[300,160,430,160]},{"shape":"label","points":[365,137],"text":"2"}]}
    ]
  }
}
```

Coordinates use 600 × 320, origin top left, y down. Use the available space, leave room for labels and separate crossings. line, arrow and polygon take flattened x,y pairs. ellipse takes center x,y and radii. box takes top left x,y and width,height. curve takes start, quadratic control and end. label takes center x,y and text. Optional tone is ink, blue, teal, orange or muted. Optional fill and dashed are booleans. Prefer 2–4 distinct frames.

Use explorer volume, surface, flux or integrals for the corresponding unit sphere experiment. Avoid an additional diagram of the same sphere. Use application for a short practical use.

## Choose only relevant sections
- Optional `concepts` holds up to 8 entries with name, role and optional relation. Skip repetitive definitions.
- Optional `scenes` holds 1–3 objects with title, observation, explanation, optional formula (plain text, e.g. L = Iω) and optional photo. For photos call search_learning_photos, copy the candidate's photo.url, photo.credit and photo.pageId or photo.source verbatim into the photo object and add photo.alt. Keep images and captions accurate. If search fails omit photo and draw a visual. For a verified local asset use illustration instead of photo, e.g. {"file":"lens.png","alt":"Lens cutaway","origin":"generated"}.
- Optional scene field `model: "angularMomentum"` adds a top-down model of two equal point masses with adjustable radius and conserved angular momentum. Use it once for that mechanism, skip a duplicate parameter lab. It illustrates a simplified system, not measured human motion.
- Optional `comparison` has columns (2–5 names) and rows (1–10 objects with label and matching values in column order). Add scenarios with label, zero-based column and why to illustrate decisions.
- Without source code, flow is an ordinary chronological explanation or procedure. Use natural titles and details with no codeLine, phase or mock debugger state.

## Component paths and sources
Use routes for vertical connected process diagrams, one route per alternative. Each route has label and 2–8 nodes. Give every node a name, optional role, detail and optional tone (slate, cyan, blue, violet, green). via labels the incoming connector. Example route {"label":"订阅","nodes":[{"name":"浏览器","role":"EventSource","detail":"打开订阅。"},{"name":"Node.js","via":"GET /events","detail":"返回事件流响应。"}]}.
Add sources as [{"title":"page title","url":"https://..."}] using consulted URLs only.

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
- `fields`: one row per actual token with meaning, optional value and effect when changed.
- `expectedOutput`: only when derivable or actually run.
- `outputNote`: explicitly state actual output, expected output, or simulation.

- Leave actual unset. Report separate run evidence outside the lesson if a verified run exists. Set command=true when including a shell command outside cli.
- Optional code.variants items have label, source, output, interpretation, optional abnormal boolean, fields, outputFields and flow. Each has a complete predicted example. Each variant has its own fields, optional purpose and language. Use code.label for the first tab. Provide outputFields separately for every variant that needs them. Each outputFields entry has field, meaning and optional unit.

## Execution trace
Each `flow` item contains:
- `title`, `detail`;
- Use anchor, an exact substring unique to a single source line. If repeated add codeLine (1-based). Use optional inclusive endLine for a block, actor for the executing side. Example step {"actor":"浏览器","anchor":"JSON.parse(e.data)","title":"还原对象","detail":"解析完成，进度值现在是数字。","variables":{"job.pct":"50"}}.
- `variables`: snapshot of relevant state after the step;
- optional output, recovery hint, cells (ordered strings) and focus (zero-based cell indices), e.g. {"cells":["3","1","2"],"focus":[0,1]}
- optional `phase`: `sync | queue | callback | result | concept`.

Steps must represent actual order. For comprehensions, show per-element iteration; for asynchronous code, distinguish registration, synchronous execution, queued callbacks and callback execution. Do not invent stages that do not exist in the language/runtime.

## Parameter lab
Use only when a numeric input can be safely recomputed in the UI. Supported operations:
- `add`: parameter + operand
- `multiply`: parameter × operand
- `divide`: parameter ÷ operand
- `inverse`: operand ÷ parameter, range must exclude zero. For a skater at constant angular momentum, choose min 40, max 100, initial 100, step 5, unit "%", operand 100, resultUnit "×". The parameter denotes relative moment of inertia. The result is relative angular speed. State the idealization.
- `percent_of`: parameter × operand / 100

If a parameter changes scheduling or control flow in a way the UI cannot model, explain the limitation rather than implying a full runtime simulator.

## Branches and quiz
- branches contain label, detail, optional visual and prompt. path lists ancestor titles in order. recall is an optional free-response question.
- `quiz`: optional, 1–2 short questions. The UI provides immediate feedback from the authored answer and explanation.
- `answerIndex` is zero-based and must point to an existing choice.

## Truthfulness
A stepper is a deterministic teaching trace, not a live debugger. A slider is a bounded teaching experiment, not a general-purpose code runner. Actual execution must be independently performed and explicitly identified.

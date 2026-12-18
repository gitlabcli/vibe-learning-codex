# Output and UI acceptance

## Lesson data
- The model payload passes the MCP lesson schema.
- Code line references exist in the supplied source.
- Flow steps reflect the real language/runtime order.
- Variable snapshots, step outputs and final expected output agree.
- Expected output is not described as actual execution.
- Parameter experiments use only supported operations and explain their scope.
- Match the format to the question. Check photo attribution and observation accuracy, model assumptions and aligned comparison columns when applicable.

- Confirm a relevant visual is in the payload itself. If a photo disappears, does the learner still see the mechanism? Verify geometry, labels, assumptions and frame changes.
- Keep variants internally consistent. Check that a changed command has its own units, flags, trace and interpretation where needed.
- Omit redundant sections and forced quizzes. Give one useful action after rendering.

## UI behavior
- `render_lesson` returns structured lesson data and the linked UI resource.
- Previous/next/reset update the active step and all dependent panels.
- Code highlighting follows the active step's codeLine.
- Parameter input recalculates the displayed result.
- Quiz choices show correct/incorrect feedback and explanation.
- Local branches keep the main lesson intact. Only explicit deeper study and recall submission send a message.
- Progress saving calls the server tool and only occurs with user intent.
- No remote scripts, external fonts, CDN, `eval`, or arbitrary code execution.
- Code and state share a row when space permits. Wheel scrolling can continue beyond the local scroll boundary.
- Mobile layout has no forced horizontal page overflow.

## Host acceptance
- Codex Desktop lists `vibe_learning` in Settings → MCP servers.
- `render_lesson` appears among available tools.
- Invoking `$vibe-learning` causes the model to call `render_lesson`.
- The inline MCP App appears in the conversation.
- If the host does not render the app, the fallback remains useful and clearly labeled.

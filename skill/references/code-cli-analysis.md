# Code and CLI analysis

## Code
- State the overall purpose and give complete, copyable code when useful.
- Explain meaningful variables, functions, parameters and syntax.
- For loops, conditions, callbacks and state transitions, prepare a step-by-step trace with matching source line numbers and variable snapshots.
- Explain output fields and distinguish actual output, derived expected output and teaching simulation.
- Do not execute arbitrary source in the MCP renderer.

## CLI
- State the command's overall purpose and execution context.
- Explain only the key flags and arguments used.
- Parse important output fields and units; give normal/abnormal interpretation.
- Add network path, permissions, risk and verification when they materially affect safe operation.
- Obtain explicit authorization before destructive or production-impacting actions.

## Payload choices
- Set code.language to the actual language or shell. Give setup assumptions in purpose and use complete, copyable source without prompt symbols. Break lines naturally, then number them. For operations and diagnosis set code.command=true for shell commands.
- Use flow[].cells for ordered data, focus for active zero-based indices and variables for values after that step. Use code.variants to demonstrate a new input or parameter with its own full source, predicted output, interpretation and optional trace. Include recovery for an actionable failure.
- Include field names, meanings and numeric units in outputFields. Omit actual. Keep verified run evidence separate from simulated steps. Clearly separate runtime-dependent output from invariants. State the practical application concisely.

## Progressive teaching
Start with the smallest unit that proves one idea, usually 4–12 readable lines. Use labelled variants for the next difficulty level. Keep the same data, name the new behavior and state whether each example is a fragment or a complete program. Provide a complete runnable tab when asked. Separate browser and server snippets when that makes execution easier to follow. Put wire formats in their own tab with language http or plaintext and omit flow for static data.

Follow every executed statement or coherent contiguous block in runtime order. Keep each step to one cause and its immediate effect. Copy a unique exact substring into anchor and use endLine only for one block. Include actor when execution crosses a boundary. Mark registration separately from invocation. Revisit lines in loops. Explain the trigger for jumps. Only show values known after the highlighted statement. Put output on the line that emits it. Verify against the source and available runtime results. Label the trace as a simulation. Never execute untrusted code. Avoid inventing a total order between concurrent actors.

For each field use its literal token, example value, who reads it and what it controls, then an effect such as a changed output if removed. Avoid grouping unrelated fields. In an SSE lesson distinguish HTTP headers, event stream fields and callback properties. For instance, event with value progress selects a named listener. Omitting it dispatches message. Explain HTTP version and proxy-specific behavior only where relevant. Verify protocol details against official references.

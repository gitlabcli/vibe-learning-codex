# Dynamic demonstration contract

A trace is an ordered, model-authored teaching simulation. It is not a debugger or code execution engine.

For each step, define:
1. The exact source line (1-based).
2. The operation that happens.
3. Variables/state after the operation.
4. Any output emitted at that point.
5. The next eligible operation.

The UI uses one active step to update the code highlight, explanation, variables, phase and output. Previous, next and reset must be functional. Parameter changes must recalculate the displayed result. Never use `eval`, run arbitrary code, or claim the trace is live execution.

# Learning records

- Default: do not persist a lesson or progress record unless the user explicitly asks or an established recurring learning workflow requires it.
- Default data root: `E:\agent\codex\vibe-learning`; it is separate from the Git repository.
- Use `get_learning_progress` to retrieve existing records when the user asks to continue/review saved learning progress.
- Use `save_learning_progress` only after explicit user intent or an established recurring workflow. The UI's save button is an explicit action.
- Save only topic, node, status (`explained`, `practiced`, `mastered`, `review`) and short learning notes.
- Never save passwords, tokens, private keys, production credentials or unrelated personal data.
- If the data directory is unavailable, say so; do not silently switch paths.

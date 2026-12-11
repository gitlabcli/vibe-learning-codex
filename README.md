# Vibe Learning for Codex

**Vibe Learning for Codex** is a visual and interactive learning Skill designed for Codex. It helps turn technical explanations into structured mental models, guided execution walkthroughs, code and command analysis, knowledge branches, and reusable learning records.

## Features

- **Visual learning** — concept maps, relationship diagrams, architecture diagrams, and process walkthroughs.
- **Tree-based learning** — explore a specific concept branch while preserving the parent learning context.
- **Recall learning** — explain concepts in your own words and identify gaps in understanding.
- **Code analysis** — concise overall-purpose explanations, execution order, key variables/functions/parameters, state changes, and output-field interpretation.
- **Command-line analysis** — command purpose, execution sequence, flags, arguments, output fields, normal/abnormal interpretation, and operational safety.
- **Interactive demonstrations** — step-by-step controls, state transitions, parameter experiments, and reset.
- **Knowledge retention** — structured notes, knowledge maps, progress, sessions, and exports.
- **Local storage** — learning resources default to `E:\agent\codex\vibe-learning`.

## Repository structure

```text
vibe-learning-codex/
├── README.md
├── LICENSE
├── .gitignore
├── install.ps1
├── skill/
│   ├── SKILL.md
│   ├── agents/
│   │   └── openai.yaml
│   ├── config/
│   │   └── storage.json
│   ├── references/
│   │   ├── learning-workflow.md
│   │   ├── code-cli-analysis.md
│   │   ├── visual-interaction.md
│   │   └── knowledge-storage.md
│   └── examples/
│       └── vibe-learning-demo.html
└── docs/
    └── vibe-learning-demo.html
```

## Requirements

- Codex with Agent Skills support.
- Windows PowerShell for the included Windows installer.
- Git 2.30+ when using a SHA-256 Git repository.
- An available `E:` drive if you want to use the default learning-data location.

## Install the Skill on Windows

Clone this repository or download and extract the project. Open PowerShell in the project directory and run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\install.ps1
```

Default installation locations:

| Purpose | Path |
|---|---|
| Codex user Skill | `%USERPROFILE%\.agents\skills\vibe-learning` |
| Learning resources | `E:\agent\codex\vibe-learning` |

The installer creates the learning-data folders and copies the Skill into the Codex user Skill directory. It backs up an existing installation before updating it.

Custom paths are supported:

```powershell
.\install.ps1 `
  -SkillTarget "$HOME\.agents\skills\vibe-learning" `
  -DataRoot "E:\agent\codex\vibe-learning"
```

## Use in Codex

After installation, open Codex and check the available Skills using `/skills`. If the Skill does not appear, restart Codex.

Explicitly activate it with:

```text
$vibe-learning Explain LangGraph State with a visual walkthrough and code analysis.
```

Or use the activation phrase:

```text
开启 Vibe Learning：讲解 Python 装饰器，包含执行顺序和变量变化演示。
```

The Skill is configured for explicit invocation only. It does not automatically change the style of ordinary questions or development tasks.

## Learning data layout

```text
E:\agent\codex\vibe-learning\
├── README.md
├── config\
├── learning\
├── knowledge-maps\
├── progress\
├── sessions\
├── assets\
└── exports\
```

Learning records are saved only when explicitly requested or when an established recurring learning workflow requires progress persistence. The learning-data directory is separate from the Git repository and is not included in version control.

## Preview the HTML demonstration

Open `docs/vibe-learning-demo.html` in a modern browser. It works as a standalone local HTML file and does not require a server, CDN, or external image resources.

The demonstration includes:
- concept cards;
- a State transition stepper with previous/next/reset;
- code tabs with purpose and field explanations;
- CLI parameter and output-field explanations;
- knowledge branch examples;
- a paraphrase input area.

The LangGraph walkthrough is a teaching simulation, not a live execution of a LangGraph application.

## Publish updates to GitHub

For a GitHub repository created with SHA-256, clone the remote repository first. Git automatically uses the repository's hash format when cloning.

```powershell
cd E:\agent\codex
git clone https://github.com/gitlabcli/vibe-learning-codex.git
cd .\vibe-learning-codex
```

Copy the project files into the cloned directory, then review and push:

```powershell
git status
git add .
git commit -m "Initial release: Vibe Learning for Codex"
git push
```

For later updates:

```powershell
git add .
git commit -m "Update Vibe Learning"
git push
```

Do not add personal learning records, credentials, access tokens, private keys, or machine-specific temporary files to this repository.

## License

This project is distributed under the MIT License. See [LICENSE](LICENSE).

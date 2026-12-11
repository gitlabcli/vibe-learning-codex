[CmdletBinding()]
param(
    [string]$SkillTarget = (Join-Path $HOME ".agents\skills\vibe-learning"),
    [string]$DataRoot = "E:\agent\codex\vibe-learning"
)

$ErrorActionPreference = "Stop"
$SourceSkill = Join-Path $PSScriptRoot "skill"

if (-not (Test-Path (Join-Path $SourceSkill "SKILL.md"))) {
    throw "Skill source not found: $SourceSkill"
}

# Back up an existing Skill before updating it.
$SkillParent = Split-Path -Parent $SkillTarget
New-Item -ItemType Directory -Path $SkillParent -Force | Out-Null

if (Test-Path $SkillTarget) {
    $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
    $backupPath = "$SkillTarget.backup-$stamp"
    Copy-Item -LiteralPath $SkillTarget -Destination $backupPath -Recurse
    Write-Host "Existing Skill backed up to: $backupPath" -ForegroundColor Yellow
}

New-Item -ItemType Directory -Path $SkillTarget -Force | Out-Null
Copy-Item -Path (Join-Path $SourceSkill "*") -Destination $SkillTarget -Recurse -Force

# Create the learning-data directory separately from the Skill installation.
$folders = @(
    "config",
    "learning",
    "knowledge-maps",
    "progress",
    "sessions",
    "assets",
    "exports"
)

foreach ($folder in $folders) {
    New-Item -ItemType Directory -Path (Join-Path $DataRoot $folder) -Force | Out-Null
}

# Write the resolved local paths into the installed Skill configuration.
$configPath = Join-Path $SkillTarget "config\storage.json"
if (Test-Path $configPath) {
    $config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
    $config.storage_root = $DataRoot
    $config.skill_install_path = $SkillTarget
    $config | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $configPath -Encoding UTF8
}

# Create a small README in the user's data directory without overwriting one.
$dataReadme = Join-Path $DataRoot "README.md"
if (-not (Test-Path $dataReadme)) {
@"
# Vibe Learning Data

This directory stores personal learning records.

- learning/: topic notes and lessons
- knowledge-maps/: concept maps and knowledge trees
- progress/: learning progress and review points
- sessions/: session summaries
- assets/: learning assets
- exports/: exported HTML and Markdown
- config/: local storage configuration

Skill installation: $SkillTarget
Learning data: $DataRoot
"@ | Set-Content -LiteralPath $dataReadme -Encoding UTF8
}

Write-Host ""
Write-Host "Vibe Learning Skill installation completed." -ForegroundColor Green
Write-Host "Skill: $SkillTarget"
Write-Host "Learning data: $DataRoot"
Write-Host "Open Codex and run /skills. Restart Codex if the Skill is not listed."

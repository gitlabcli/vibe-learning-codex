[CmdletBinding()]
param(
    [string]$SkillTarget = (Join-Path $HOME ".agents\skills\vibe-learning"),
    [string]$DataRoot = "E:\agent\codex\vibe-learning"
)

$ErrorActionPreference = "Stop"
$SourceSkill = Join-Path $PSScriptRoot "skill"
$SourceManifest = Join-Path $SourceSkill "SKILL.md"

if (-not (Test-Path -LiteralPath $SourceManifest -PathType Leaf)) {
    throw "Skill source not found: $SourceManifest"
}

# Replace the installed Skill in place. No backup is created.
$SkillParent = Split-Path -Parent $SkillTarget
New-Item -ItemType Directory -Path $SkillParent -Force | Out-Null

if (Test-Path -LiteralPath $SkillTarget) {
    Remove-Item -LiteralPath $SkillTarget -Recurse -Force
}
New-Item -ItemType Directory -Path $SkillTarget -Force | Out-Null
Copy-Item -Path (Join-Path $SourceSkill "*") -Destination $SkillTarget -Recurse -Force

# Create the separate learning-data folders without deleting existing learning data.
$folders = @("config", "learning", "knowledge-maps", "progress", "sessions", "assets", "exports")
foreach ($folder in $folders) {
    New-Item -ItemType Directory -Path (Join-Path $DataRoot $folder) -Force | Out-Null
}

# Set machine-local paths in the installed Skill configuration.
$configPath = Join-Path $SkillTarget "config\storage.json"
if (Test-Path -LiteralPath $configPath -PathType Leaf) {
    $config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
    $config.storage_root = $DataRoot
    $config.skill_install_path = $SkillTarget
    $config | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $configPath -Encoding UTF8
}

Write-Host ""
Write-Host "Vibe Learning Skill installed successfully." -ForegroundColor Green
Write-Host "Skill source: $SourceSkill"
Write-Host "Installed to: $SkillTarget"
Write-Host "Learning data: $DataRoot"
Write-Host "Backup: disabled (existing installation is replaced in place)."
Write-Host "Restart Codex, then run /skills or use `$vibe-learning <topic>."

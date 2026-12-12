[CmdletBinding()]
param(
    [string]$SkillTarget = (Join-Path $HOME ".agents\skills\vibe-learning"),
    [string]$DataRoot = "E:\agent\codex\vibe-learning",
    [switch]$SkipMcpConfig
)

$ErrorActionPreference = "Stop"
$ProjectRoot = $PSScriptRoot
$SourceSkill = Join-Path $ProjectRoot "skill"
$SourceManifest = Join-Path $SourceSkill "SKILL.md"
$McpRoot = Join-Path $ProjectRoot "mcp-server"
$McpConfig = Join-Path $HOME ".codex\config.toml"

if (-not (Test-Path -LiteralPath $SourceManifest -PathType Leaf)) {
    throw "Skill source not found: $SourceManifest"
}
if (-not (Test-Path -LiteralPath (Join-Path $McpRoot "package.json") -PathType Leaf)) {
    throw "MCP server source not found: $McpRoot"
}

# Check Node.js before changing the installed Skill.
$nodeVersionText = (& node --version 2>$null)
if (-not $nodeVersionText) { throw "Node.js 22.12+ is required. Install Node.js first." }
$nodeVersion = [version]($nodeVersionText.Trim().TrimStart("v"))
if ($nodeVersion -lt [version]"22.12.0") {
    throw "Node.js 22.12+ is required. Current version: $nodeVersionText"
}

# Build the MCP server and the bundled single-file UI first.
Push-Location $McpRoot
try {
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed." }

    npm run check:encoding
    if ($LASTEXITCODE -ne 0) { throw "Source encoding check failed. Skill installation was not changed." }

    npm run build
    if ($LASTEXITCODE -ne 0) { throw "MCP/UI build failed. Skill installation was not changed." }
}
finally {
    Pop-Location
}

$BuiltServer = Join-Path $McpRoot "dist\server.js"
$BuiltUi = Join-Path $McpRoot "dist\ui\index.html"
if (-not (Test-Path -LiteralPath $BuiltServer -PathType Leaf)) {
    throw "Build output missing: $BuiltServer"
}
if (-not (Test-Path -LiteralPath $BuiltUi -PathType Leaf)) {
    throw "UI build output missing: $BuiltUi"
}

# Replace the installed Skill directly. No backup directory is created.
$SkillParent = Split-Path -Parent $SkillTarget
New-Item -ItemType Directory -Path $SkillParent -Force | Out-Null
if (Test-Path -LiteralPath $SkillTarget) {
    Remove-Item -LiteralPath $SkillTarget -Recurse -Force
}
New-Item -ItemType Directory -Path $SkillTarget -Force | Out-Null
Copy-Item -Path (Join-Path $SourceSkill "*") -Destination $SkillTarget -Recurse -Force

# Preserve learning data; only ensure the required folders exist.
$folders = @("config", "learning", "knowledge-maps", "progress", "sessions", "assets", "exports")
foreach ($folder in $folders) {
    New-Item -ItemType Directory -Path (Join-Path $DataRoot $folder) -Force | Out-Null
}

# Write machine-local paths into the installed configuration.
$configPath = Join-Path $SkillTarget "config\storage.json"
$config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
$config.storage_root = $DataRoot
$config.skill_install_path = $SkillTarget
$config | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $configPath -Encoding UTF8

# Register the local stdio MCP server in Codex Desktop's shared config.
if (-not $SkipMcpConfig) {
    $configDir = Split-Path -Parent $McpConfig
    New-Item -ItemType Directory -Path $configDir -Force | Out-Null

    $existing = ""
    if (Test-Path -LiteralPath $McpConfig) {
        $existing = Get-Content -LiteralPath $McpConfig -Raw
    }

    # Replace only this server's section; leave all other MCP settings untouched.
    $pattern = '(?ms)^\[mcp_servers\.vibe_learning\][ \t]*\r?\n.*?(?=^\[|\z)'
    $existing = [regex]::Replace($existing, $pattern, "").TrimEnd()

    $serverPathToml = $BuiltServer.Replace("\", "\\")
    $dataRootToml = $DataRoot.Replace("\", "\\")
    $section = @"

[mcp_servers.vibe_learning]
command = "node"
args = ["$serverPathToml"]
env = { VIBE_LEARNING_DATA_DIR = "$dataRootToml" }
"@

    $updated = ($existing + "`r`n" + $section.Trim() + "`r`n").TrimStart()
    [System.IO.File]::WriteAllText($McpConfig, $updated, [System.Text.UTF8Encoding]::new($false))
}

Write-Host ""
Write-Host "Vibe Learning installed." -ForegroundColor Green
Write-Host "Skill: $SkillTarget"
Write-Host "MCP server: $BuiltServer"
Write-Host "MCP UI: $BuiltUi"
Write-Host "Learning data: $DataRoot"
if (-not $SkipMcpConfig) { Write-Host "Codex MCP config: $McpConfig" }
Write-Host "Backup: disabled."
Write-Host "Restart Codex Desktop to load the Skill and MCP server."

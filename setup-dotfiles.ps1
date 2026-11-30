# Installe les dossiers .claude, .github et apps/mobile/.vscode
# (les outils distants ne peuvent pas écrire directement dans ces dossiers protégés).
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
Copy-Item -Recurse -Force "_dotfiles\claude\*"        (New-Item -ItemType Directory -Force ".claude")
Copy-Item -Recurse -Force "_dotfiles\github\*"        (New-Item -ItemType Directory -Force ".github")
Copy-Item -Recurse -Force "_dotfiles\vscode-mobile\*" (New-Item -ItemType Directory -Force "apps\mobile\.vscode")
Remove-Item -Recurse -Force "_dotfiles"
Write-Host "OK : .claude, .github et apps/mobile/.vscode installés."

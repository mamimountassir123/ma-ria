# BHAR — premier envoi sur GitHub (Windows PowerShell)
# Prérequis : Git (https://git-scm.com) et GitHub CLI (https://cli.github.com).
# L'authentification passe par le navigateur (gh auth login) : aucun mot de passe n'est stocké ici.
param([string]$Repo = "bhar", [string]$Visibility = "private")
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
if (Test-Path "_dotfiles") { & "$PSScriptRoot\setup-dotfiles.ps1" }
if (-not (gh auth status 2>$null)) { gh auth login --web --git-protocol https }
if (-not (Test-Path ".git")) { git init -b main }
git add -A
git commit -m "BHAR: monorepo initial (core, Supabase, app Expo, docs, .claude)" 2>$null
$remote = git remote 2>$null
if (-not ($remote -contains "origin")) {
  gh repo create $Repo --$Visibility --source . --remote origin --push
} else {
  git push -u origin main
}
Write-Host "OK : $(gh repo view --json url -q .url)"

@echo off
REM One-click setup for a new Windows laptop. Run once after cloning ai-company.
cd /d "%~dp0"
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id Git.Git
winget install -e --id GitHub.cli
winget install -e --id Gitleaks.Gitleaks
winget install -e --id Python.Python.3.12
winget install -e --id Google.OSVScanner
REM bun: the claude-mem plugin needs it for its memory worker.
winget install -e --id Oven-sh.Bun --source winget
REM uv: installs the programs that some skills of skills.txt come with.
winget install -e --id astral-sh.uv
powershell -Command "if (-not (Get-Command claude -ErrorAction SilentlyContinue)) { irm https://claude.ai/install.ps1 | iex }"
call npm install -g ccusage
pip install semgrep
if not exist "%USERPROFILE%\.claude" mkdir "%USERPROFILE%\.claude"
for %%i in (rules agents skills templates) do (
  if exist "%USERPROFILE%\.claude\%%i" ren "%USERPROFILE%\.claude\%%i" "%%i.backup"
  mklink /J "%USERPROFILE%\.claude\%%i" "%CD%\claude\%%i"
)
REM Keep one copy of a handbook that was there before the first install.
if exist "%USERPROFILE%\.claude\CLAUDE.md" if not exist "%USERPROFILE%\.claude\CLAUDE.md.backup" copy "%USERPROFILE%\.claude\CLAUDE.md" "%USERPROFILE%\.claude\CLAUDE.md.backup"
copy /Y "claude\CLAUDE.md" "%USERPROFILE%\.claude\CLAUDE.md"
git config --global core.hooksPath "%CD:\=/%/claude/git-hooks"
git config --global init.defaultBranch main
call claude mcp add --scope user playwright npx @playwright/mcp@latest
REM Sentry: the site-monitor agent reads errors through it. You sign in with your own Sentry account on first use.
call claude mcp add --scope user --transport http sentry https://mcp.sentry.dev/mcp
gh auth status >nul 2>&1 || gh auth login
REM Plugins, reference repos and the final check. Re-run update.sh any time to update.
"%ProgramFiles%\Git\bin\bash.exe" "%CD%\update.sh" --no-pull
echo If a tool is "not found", close and reopen the terminal, then run this file again.
pause

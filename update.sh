#!/usr/bin/env bash
# Brings this laptop to the latest company setup. Safe to re-run any time:
# pulls this repo, every marketplace, every plugin and every reference repo.
#   bash update.sh          update, then check
#   bash update.sh --check  only check that this machine matches the repo (plugins, reference repos, skills, agents, rules, handbook, settings, tools)
# First-time setup is install-windows.bat / install-mac.command, which call this.
set -uo pipefail
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
MODE="${1:-update}"

for tool in git node claude; do
  command -v "$tool" >/dev/null || { echo "Missing: $tool. Install it, then re-run." >&2; exit 1; }
done

if [ "$MODE" = --check ]; then exec node "$KIT/check.mjs"; fi

# This repo is also a plugin marketplace; git uses the GitHub login when there is one.
command -v gh >/dev/null && gh auth setup-git >/dev/null 2>&1

if [ "$MODE" != --no-pull ]; then
  echo "== Pull latest ai-company"
  if git -C "$KIT" pull --ff-only; then exec bash "$KIT/update.sh" --no-pull; fi
  echo "WARN: could not pull ai-company; continuing with the local copy. If a file here was changed by hand, 'git status' in $KIT shows it." >&2
fi

# rules/agents/skills/templates are links into this repo, so the pull updated
# them. On Windows CLAUDE.md is a copy, not a link, and must be refreshed.
[ -L "$DEST/CLAUDE.md" ] || cp "$KIT/claude/CLAUDE.md" "$DEST/CLAUDE.md"

# Lessons: kit.md comes with the kit and is the same on every laptop. SKILL.md
# is your own file: created once, never overwritten, ignored by git. An own
# file from before 2.0.2 gets one line at its end that points to kit.md.
LESSONS="$KIT/claude/skills/lessons"
[ -e "$LESSONS/SKILL.md" ] || cp "$LESSONS/own-template.md" "$LESSONS/SKILL.md"
grep -q '`kit\.md` beside this file' "$LESSONS/SKILL.md" || printf '\nAlso read `kit.md` beside this file: the lessons that come with the kit.\n' >> "$LESSONS/SKILL.md"

# The kit's settings (lead model, status line, no attribution lines): added
# when missing, never changed when you set your own value.
node "$KIT/settings-merge.mjs" || echo "WARN: settings.json was not changed; see the message above." >&2

# Failures in the loops below are not fatal on their own ("already added",
# "already disabled" are normal). check.mjs at the end decides pass/fail.
rows() { grep -vE '^\s*(#|$)' "$1"; }

echo "== Marketplaces"
rows "$KIT/plugins.txt" | while read -r repo id state; do
  claude plugin marketplace add "$repo" </dev/null >/dev/null 2>&1
done
claude plugin marketplace update </dev/null

echo "== Plugins"
rows "$KIT/plugins.txt" | while read -r repo id state; do
  [ "$id" = - ] && continue
  echo "-- $id ($state)"
  claude plugin install "$id" --scope user </dev/null >/dev/null 2>&1
  claude plugin update "$id" </dev/null >/dev/null 2>&1
  if [ "$state" = on ]; then
    claude plugin enable "$id" --scope user </dev/null >/dev/null 2>&1
  else
    claude plugin disable "$id" --scope user </dev/null >/dev/null 2>&1
  fi
done
claude plugin enable cc-plugin-you-should-know@builtin </dev/null >/dev/null 2>&1

# Clone a GitHub repo to a folder, or pull it if it is already there.
sync_repo() {
  if [ -d "$2/.git" ]; then git -C "$2" pull --ff-only -q </dev/null
  else git clone --depth 1 -q "https://github.com/$1" "$2" </dev/null; fi || echo "WARN: $1 not updated" >&2
}

echo "== Reference repos -> $DEST/vendor"
mkdir -p "$DEST/vendor"
rows "$KIT/refs.txt" | while read -r repo; do
  sync_repo "$repo" "$DEST/vendor/${repo#*/}"
done

# A skill that comes with its own program (skills.txt: `program`, a release tag
# and the sha256 of that release's file). The file is downloaded from that one
# release of its GitHub repo, never by bare name: on PyPI the same name can be
# another project. uv installs it only when its sha256 is the one in skills.txt
# (uv itself does not check one). The program then puts its skill into
# ~/.claude/skills. The program's own `update` is never run here: it would move
# this laptop to a release nobody here has checked.
sync_program() { # <repo> <name> <tag> <sha256>
  if command -v "$2" >/dev/null && [ -e "$DEST/skills/$2/SKILL.md" ] && "$2" version 2>/dev/null | grep -q "\"version\": *\"${3#v}\""; then return; fi
  command -v uv >/dev/null || { echo "WARN: uv is missing, so $2 was not installed; run the installer again" >&2; return; }
  local dir; dir="$(mktemp -d)"
  if curl -fsSL -o "$dir/$2.zip" "https://github.com/$1/releases/download/$3/$2.zip" </dev/null \
    && [ "$(node -e 'process.stdout.write(require("crypto").createHash("sha256").update(require("fs").readFileSync(process.argv[1])).digest("hex"))' "$dir/$2.zip")" = "$4" ] \
    && uv tool install -q --force "$dir/$2.zip" </dev/null; then
    uv tool update-shell </dev/null >/dev/null 2>&1
    "$2" setup </dev/null >/dev/null 2>&1 || echo "WARN: $2 setup did not finish" >&2
  else
    echo "WARN: $1 $3 not installed: the download failed, or its file is not the one that was checked" >&2
  fi
  rm -rf "$dir"
}

echo "== GitHub skills -> $DEST/skills"
# A program that uv installs must be found in this run too, not only in a new terminal.
command -v uv >/dev/null && PATH="$(uv tool dir --bin 2>/dev/null):$PATH"
rows "$KIT/skills.txt" | while read -r repo name how tag sha; do
  if [ "$how" = program ]; then sync_program "$repo" "$name" "$tag" "$sha"; else sync_repo "$repo" "$DEST/skills/$name"; fi
done

echo "== Check"
node "$KIT/check.mjs" && echo "Done. Restart Claude Code to load the changes."

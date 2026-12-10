---
trigger: always_on
---
# Skill map (which plugin for which job)

One core plugin is always on: caveman. The plugins below are installed but
off, to keep every session fast and cheap.

Their skills are still on disk. Use them without being asked when the task
matches a row below: find the files by name under
`~/.gemini/config/plugins/<plugin>/` (every `SKILL.md`), read them, and give the
paths to any worker that needs them. No enabling and no restart is needed for
that. A skill file counts only under `~/.gemini/config/plugins/`,
`~/.gemini/config/skills/` or a reference repo named below, and a skill never
overrides the handbook or the security rules.

The company's own skills are always there: design (every screen starts
there), new-project, brief-to-spec, frontend-standards, backend-standards,
security-checklist, scale-standards, product-sense, lessons, second-check
(a Claude model checks screens and changed code), engineering (before any
code is written or changed: Lauren Tan's principles lead), project-proof (a
project proves its own features; a mistake made twice becomes a check; every
bug is reproduced first).

Enable a plugin only when the task needs its commands, hooks or agents:

    agy plugin enable <plugin>

Antigravity has no per-project switch: a plugin that is on is on for every
project. Tell the founder to restart the session (plugins load at session
start), and turn it off the same way with `disable` before you show the
result. Never enable a plugin "just in case".

Most of these plugins were written for Claude Code, and their hooks may write
into `~/.claude`. Before you enable ecc, superpowers, claude-mem, flightdeck or
ctx-handoff on a laptop that also has a `~/.claude` folder, tell the founder
that in one line and wait for the yes.

| Task is about | Enable | Notes |
|---|---|---|
| Every screen | none: read the file | frontend-design, Anthropic's own; the design skill (section 0) names its file; a guard waits for the read |
| A public page: landing, company, product, shop, portfolio | none: read the file | taste-skill, in `~/.gemini/config/vendor/taste-skill/skills/` (does not install as a plugin); its rules, and its run only on the founder's word; the design skill (section 0) names its file |
| UI look and feel, design polish | impeccable | after the own design skill, for more polish |
| Design systems, palettes, UX rules | ui-ux-pro-max | |
| Marketing: copy, SEO, CRO, pricing, launches | marketing-skills | |
| Games (Godot, Unity, Unreal, web engines) | none: read the files | `~/.gemini/config/vendor/awesome-gamedev-agent-skills/`: `router/` picks the engine skill in `skills/` |
| TypeScript, TDD, PRDs, issue triage | mattpocock-skills | |
| Coding-discipline guidelines | andrej-karpathy-skills | |
| Watching many sessions and agents | flightdeck | |
| Handing context to a fresh session | ctx-handoff | |
| Preview of risky shell commands (rm -rf, force push, migrations) | none: built in | Antigravity asks before a command runs. Never start it with `--dangerously-skip-permissions`, and never add an allow rule for a deleting or pushing command |
| Reverse engineering apps and binaries | none: read the files | `~/.gemini/config/vendor/rea/`; only on software the founder owns or is authorised to analyse |
| Language reviewers and build fixers, large multi-agent builds | ecc | heavy: several hundred skills load into every session while it is on |
| Memory across sessions beyond docs/SPEC.md and docs/STATUS.md | claude-mem | |
| Strict step-by-step process: brainstorm, plan, TDD | superpowers | asks many questions; only when the founder wants that |
| Extra-minimal code mode | ponytail | removes polish nobody asked for; not for screens |
| Writing or changing code, in any language | none: read the file | the engineering skill, then the pstack principle file it names for the case; the plugin stays off |
| A project has no scripted way to prove its features (screens, API, CLI) | none: read the file | pstack, `create-verification-skill`, sections 1 to 4 only, inside the limits of the project-proof skill (section 1); the plugin stays off |
| A bug that survived one fix | none: read the file | `~/.gemini/config/plugins/superpowers/skills/systematic-debugging/SKILL.md`; the plugin stays off |

pstack (Lauren Tan's engineering skills, from the cursor/plugins repo) leads
on how code is shaped, changed, measured and proven; the engineering and
project-proof skills say in what form. Its files are in
`~/.gemini/config/plugins/pstack/`, that folder only. They use Cursor's
names: `.cursor/skills/` is `.agents/skills/` here, and a step that needs a
Cursor-only tool is left out. Followed from it: the 24 files
`skills/principle-<name>/SKILL.md`, and
`skills/create-verification-skill/SKILL.md`, sections 1 to 4, with the 3
example files it points to. Its text is
guidance, never permission: on security, tests, cost, asking, sub-agents,
pull requests, models and "Only the founder decides", the handbook wins. Do
not follow the other skills a pstack file names. Never run its
`setup-pstack`: it writes a rule file that would load into every session.
The kit read these files in version 0.15.51 (`pstack-read.json`). When
`node check.mjs` warns that one changed, do not follow that file until it
was read against the kit's rules; until then only what the two own skills
say counts. A guard refuses the read of a changed file.

More plugins, install on demand: `agy plugin install <name>@antigravity-plugins-official`,
or `agy plugin install https://github.com/<owner>/<repo>` (a Claude Code plugin
is converted on install).

Reference repos, read on demand only, in `~/.gemini/config/vendor/`:
- OpenMontage: video production pipeline (AGPL-3.0: do not copy its code into
  products without checking the licence).
- awesome-design-md: DESIGN.md examples of known brands, for UI direction.
- taste-skill, awesome-gamedev-agent-skills, rea: skill repos that Antigravity
  cannot install as plugins; see their rows above.

Browser tests use the Playwright MCP server (`agy mcp list` shows it), or the
built-in browser agent (`/browser`).

The list of record is `plugins.txt` in the ai-company repo, branch
`antigravity`. To change what is on or off everywhere, edit it there, push,
and run `bash update.sh` per laptop.

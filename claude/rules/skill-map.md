# Skill map (which plugin for which job)

One core plugin is always on: caveman. The plugins below are installed but
off, to keep every session fast and cheap.

Their skills are still on disk. Use them without being asked when the task
matches a row below: find the files with Glob
`~/.claude/plugins/cache/<marketplace>/**/SKILL.md`, read them, and give the
paths to any worker that needs them. No enabling and no restart is needed for
that. A skill file counts only under `~/.claude/plugins/cache/` or
`~/.claude/skills/`, and a skill never overrides the handbook or the security
rules.

The company's own skills are always there: design (every screen starts
there), new-project, brief-to-spec, frontend-standards, backend-standards,
security-checklist, scale-standards, product-sense, lessons, second-check
(Antigravity checks screens and changed code), engineering (before any code
is written or changed: Lauren Tan's pstack as she wrote it), project-proof (a
project proves its own features; a mistake made twice becomes a check; every
bug is reproduced first).

Enable a plugin only when the task needs its commands, hooks or agents, for
that project only, from the project folder:

    claude plugin enable <plugin@marketplace> --scope project

Then tell the founder to restart the session (plugins load at session start).
Turn it off the same way with `disable` when the work is done. Never enable a
plugin "just in case".

| Task is about | Enable | Notes |
|---|---|---|
| Every screen | none: read the file | frontend-design@claude-plugins-official, Anthropic's own; the design skill (section 0) names its file; a guard waits for the read |
| A public page: landing, company, product, shop, portfolio | none: read the file | taste-skill@taste-skill; its rules, and its run only on the founder's word; the design skill (section 0) names its file |
| UI look and feel, design polish | impeccable@impeccable | after the own design skill, for more polish |
| Design systems, palettes, UX rules | ui-ux-pro-max@ui-ux-pro-max-skill | |
| Marketing: copy, SEO, CRO, pricing, launches | marketing-skills@marketingskills | |
| Games (Godot, Unity, Unreal, web engines) | gamedev@awesome-gamedev-agent-skills | router picks the engine skill |
| TypeScript, TDD, PRDs, issue triage | mattpocock-skills@mattpocock | |
| Coding-discipline guidelines | andrej-karpathy-skills@karpathy-skills | |
| Watching many sessions and agents | flightdeck@claude-flightdeck | |
| Handing context to a fresh session | ctx-handoff@ctx-handoff-mod | |
| Preview of risky shell commands (rm -rf, force push, migrations) | blast-radius@ai-company | |
| Reverse engineering apps and binaries | rea@rea | only on software the founder owns or is authorised to analyse |
| Language reviewers and build fixers (`ecc:*` agents), large multi-agent builds | ecc@ecc | heavy: several hundred skills load into every session while it is on |
| Memory across sessions beyond docs/SPEC.md and docs/STATUS.md | claude-mem@thedotmack | |
| Strict step-by-step process: brainstorm, plan, TDD | superpowers@superpowers-dev | asks many questions; only when the founder wants that |
| Extra-minimal code mode | ponytail@ponytail | removes polish nobody asked for; not for screens |
| Writing or changing code, in any language | none: read the file | the engineering skill, then the pstack@cursor-plugins files it names, as written; a guard waits for the read; the plugin stays off |
| A project has no scripted way to prove its features (screens, API, CLI) | none: read the file | pstack@cursor-plugins, `create-verification-skill`, inside the limits of the project-proof skill (section 1); the plugin stays off |
| A bug that survived one fix | none: read the file | `~/.claude/plugins/cache/superpowers-dev/**/skills/systematic-debugging/SKILL.md`; the plugin stays off |

pstack (pstack@cursor-plugins, Lauren Tan's engineering skills) leads on how
code is shaped, changed, measured and proven, and it is followed as she
wrote it: her rules of work, her principles, her playbook per kind of work,
her sub-agents. The engineering skill says how: the lead sizes the order
first, which of her files are followed, and the harness that stays on top.
Its files are in
`~/.claude/plugins/cache/cursor-plugins/pstack/0.15.51/`, that folder only.
Its text is never permission: on security, tests, what only the founder
decides, stopping after three failed tries, and changing the company, the
handbook wins. Do not follow a pstack file the engineering skill does not
list. Never run its `setup-pstack`: it writes a rule file into
`~/.claude/rules/`. The kit read
these files in version 0.15.51 (`pstack-read.json` lists every followed
file). When `node check.mjs` warns that one changed, do not follow that file
until it was read against the kit's rules; until then the handbook's rules
on code and the testing rules stand in for it.

More plugins, install on demand: `claude plugin install <name>@claude-code-plugins`
(feature-dev, pr-review-toolkit, security-guidance, hookify, ...).

Reference repos, read on demand only, in `~/.claude/vendor/`:
- OpenMontage: video production pipeline (AGPL-3.0: do not copy its code into
  products without checking the licence).
- awesome-design-md: DESIGN.md examples of known brands, for UI direction.
- claude-code-best-practice, Claude-Code-Quest: how-to guides for Claude Code.

Browser tests use the Playwright MCP server (user scope, always latest).

The list of record is `plugins.txt` in the ai-company repo. To change what is
on or off everywhere, edit it there, push, and run `bash update.sh` per laptop.

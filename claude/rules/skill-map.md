# Skill map (which plugin for which job)

Two core plugins are always on: caveman, and pstack (pstack@cursor-plugins,
Lauren Tan's engineering skills). pstack leads on all code work, as she
wrote it (handbook, "Code work: pstack leads"). The plugins below are
installed but off, to keep every session fast and cheap.

Their skills are still on disk. Use them without being asked when the task
matches a row below: find the files with Glob
`~/.claude/plugins/cache/<marketplace>/**/SKILL.md`, read them, and give the
paths to any worker that needs them. No enabling and no restart is needed for
that. A skill file counts only under `~/.claude/plugins/cache/` or
`~/.claude/skills/`, and none of these skills overrides pstack on code
work, the security rules or "Only the founder decides".

The company's own skills are always there, for what pstack has nothing
for: design (every screen starts there), new-project, brief-to-spec,
frontend-standards, backend-standards, security-checklist, scale-standards,
product-sense, lessons, second-check (Antigravity looks at changed screens,
and answers one narrow question when the lead is stuck).

Enable a plugin only when the task needs its commands, hooks or agents, for
that project only, from the project folder:

    claude plugin enable <plugin@marketplace> --scope project

Then tell the founder to restart the session (plugins load at session start).
Turn it off the same way with `disable` when the work is done. Never enable a
plugin "just in case". A row about how code is written (mattpocock,
karpathy, superpowers, ponytail, ecc) is used only on the founder's word:
pstack leads there.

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
| Writing or changing code, in any language | pstack: already on | `/pstack:poteto-mode` for work that needs rigor; a small change is done directly |
| A project has no scripted way to prove its features (screens, API, CLI) | pstack: already on | `/pstack:create-verification-skill`, once per project |
| The same mistake corrected twice | pstack: already on | `/pstack:correct` |
| A bug | pstack: already on | her bug-fix playbook, through `/pstack:poteto-mode` |

pstack's commands the founder may type: `/pstack:poteto-mode <goal>` (a real
task), `/pstack:create-verification-skill` (once per project),
`/pstack:correct` (a repeated mistake), `/pstack:how` and `/pstack:why`
(understand code), `/pstack:bro` (plain words), `/pstack:setup-pstack`
(models and budget; it writes `~/.claude/rules/pstack-models.md`). Its
files are in the newest folder under
`~/.claude/plugins/cache/cursor-plugins/pstack/`. Its Cursor-only steps
(Bugbot, automations, cloud agents) are skipped with one line, as her own
notes for Claude Code say.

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

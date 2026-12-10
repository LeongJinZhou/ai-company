# Changelog

All notable changes to this repo are listed here, in the Keep a Changelog format.

## [Unreleased]

### Added (brought over from `main`, 2.1.0 and the four changes after it, in Antigravity's own terms)
- Guards: hooks that refuse what a written rule did not stop, in Antigravity's own hook format. `bash update.sh` adds one entry, `ai-company-guard`, to `~/.gemini/config/hooks.json` (hooks of your own stay; an existing file is kept as `hooks.json.backup` once), and `check.mjs` fails when it is missing, switched off or an older one, and when the guard file does not answer. A: a file write through the shell is refused. B: a screen file cannot change before the session read the design skill, the project's `docs/DESIGN.md`, and the skills the screen is built with. C: a session that changed a screen cannot finish before the layout check ran and it looked at a picture. D: a session that changed code cannot finish before it ran something after the last change. C and D speak once per round of changes. A guard refuses by answering `{"decision": "deny"}` with exit code 0, and prints nothing to let a call pass: in Antigravity an empty `{}` answer refuses every call, and `"allow"` would walk past its own permission question
- Lessons with a rule line: `when: run <pattern>` or `when: edit <pattern>` under a lesson brings it once per session; `block:` refuses, every time. `check.mjs` reports a rule line with a broken pattern. Every message of the founder carries one line: a correction is written down as a lesson before the fix
- The company's own `design` skill and the template `DESIGN.md` (a product's look and every correction of it the founder gave). Every screen is built with Anthropic's `frontend-design` skill, a public page with `taste-skill`'s rules too; taste-skill's own run only on the founder's word. A new look starts from real material, and the founder picks it from 2 or 3 rough pictures: the one thing the lead waits for besides "Only the founder decides"
- `plugins.txt` installs `frontend-design` and `pstack`, off, each from one folder of a larger repo (`anthropics/claude-plugins-official/tree/main/plugins/frontend-design`, `cursor/plugins/tree/main/pstack`). Both were installed with the real `agy plugin install` first: their files land in `~/.gemini/config/plugins/<name>/`
- The `engineering` and `project-proof` skills: on how code is shaped, changed, measured and proven, Lauren Tan's way (pstack) leads, inside the kit's rules on security, tests, cost and what only the founder decides. A project's own verification skill goes in `.agents/skills/verify-<app>/`
- `pstack-read.json` holds the fingerprints of the 28 pstack files the kit follows, as Antigravity installs them. `node check.mjs` fails when they are not on the laptop or when a file that is not one of the kit's three sits in `~/.gemini/config/rules/`, and warns when a followed file is not the text the kit read. The frontend-design file is on the list too. `bash update.sh` installs pstack and frontend-design once and does not replace them
- A guard `main` does not have: a followed file from outside (pstack, frontend-design) whose text is not the text the kit read cannot be read with the file tool, and a screen no longer waits for it. Why: `agy plugin install` takes a branch, not a fixed commit, so a new laptop gets whatever that branch holds that day, and a warning in `check.mjs` reaches no session
- A second checker, the `second-check` skill: a Claude model inside Antigravity (`agy -p --model <a Claude model> --mode plan`, from an empty folder, the question from a file, `gitleaks` on what goes first) looks at the pictures of every changed screen before the founder sees them, reads the changed code before a push, and gets one narrow question after two failed tries. The lead tests every point. `check.mjs` warns when the account is offered no Claude model

### Changed
- BREAKING: the lead decides in the founder's place. The plan is shown and built at once; there is no wait for a yes. Commit, push, pull request and merge are the lead's, after the push-live check, on green CI and the checked commit. Still the founder's: deploying to production, deleting data or a repo, a database change that can lose data, a force push, making a repo public, a push to a repo that is public or someone else's, messages to real people, a paid service, secrets, switching off or weakening a guard, a test or a security rule, a choice between two products that costs days when wrong, and changing the handbook, rules, agents, plugins or settings
- Big work is cut into small parts, each built, checked and saved before the next. Builder agents run when parts share no files and that saves time. A second correction of the same kind becomes a guard (`block:`, or a check that fails)
- The handbook's budget is 220 lines and 12200 bytes (was 195 and 10500). The design skill may be 86 lines
- The skill map: impeccable is for more polish after the own design skill; taste-skill is for public pages

### Fixed (found by the push-live check of this change)
- A change made after a session was sent back by guard C or D finished unchecked: the finish gate spoke once and then let everything through. A new change is now a new round
- Guard D counted commands that run nothing: `Test-Path` (the word test), `Start-Sleep` (start), `npm i -D vitest`, `pip install pytest`, `findstr`, `sed`. Guard C counted `Test-Path` on the layout check as a run of it, and did not count the layout check started from a quoted path
- The second-check skill: the question file holds no `"` character, and lines of code go into a second file. Windows PowerShell ends an argument at a `"`, and the rest would reach `agy` as options

### Different from `main`, on purpose
- The second checker is a Claude model inside Antigravity, not the Claude Code command line tool: no second tool, no second login, and no Claude tokens on every screen
- A `when:` lesson arrives with the model's next step; the matching call itself is not held. A sub-agent is guarded on its own and its finish is held back like the lead's, but its first report can reach the lead before that
- pstack's notes for Claude Code are not followed (28 files, not 29); two of the followed files differ from the copies `main` read by the one line Claude Code's installer adds, so this branch has its own fingerprints
- Not brought over: the two changes `main` made after `198a2c4` (a guard that waits for the engineering skill before a code change; pstack followed as written)

### Fixed
- The layout check, after review: a field is never named by what was typed into it, so a password cannot reach a test report; a picture cropped by a frame that hides its overflow is no longer a defect; text cut by a fixed-height frame around it is found; a page that did not load is reported as not checked, not as clean; `2.0rem` is read as a raw spacing value; pictures of two addresses that differ only in their query no longer overwrite each other; scroll positions are put back after measuring. It now checks 320, 390 and 1280 px, because the layout rules name 320px. Started from the linked templates folder, the shell form did nothing; it now starts there too

### Added
- A layout check, `antigravity/templates/layout-check.mjs`, that a project copies to `e2e/support/`. It measures the rendered screen at phone and laptop width and reports: a page that scrolls sideways, a part that sticks out of the screen or of its box, a covered button, cut-off text, a tap target under 24 px, an edge that misses its neighbours by 1 to 4 px, and a gap that differs from the others by 1 to 4 px. It saves a picture with every finding framed. `--tokens` lists new raw spacing values in the diff of a project that has spacing tokens. The file is the same as on `main`
- `frontend-standards` has layout rules: spacing only from tokens, shared edges, one gap per kind, one gutter per width, nothing wider than the screen at 320px, no fixed size around text
- The handbook's check step runs the layout check before the lead looks at the pictures
- The plan has a line "Done when: how each point is checked", and the lead checks the result against it point by point before it shows anything
- At most 3 parallel sessions, each in a worktree. Measured on one laptop: about 25 sessions a day shared one test database and one cache, and three of the lessons are clashes between them
- Not on this branch: the allow list and the `.env` lock that `main` adds to Claude Code's settings. Antigravity has its own permission settings, and none were checked for this

### Changed
- An order is checked fast, by the lead alone: lint, typecheck, gitleaks, only the tests of the files the change touched, and a real browser. No reviewers, no sub-agents and no pull request during an order. The full check moved to one place, the new handbook section "Push live": on the founder's word "push live" every test runs and the reviewers read all that changed since the last one (code-reviewer; ux-reviewer for new screens; security-reviewer and security-researcher for risky changes). Why: measured on one laptop over 40 days, a model step took about 3 seconds on every day and every model, but once every change got the full check an order took about three times the model steps, and test runs grew from 0 to 9 hours a day
- The lead commits, pushes and merges itself, on the founder's word. github-secretary is only for a release. The lead merges only when CI is green, and only the commit that was checked. backend-dev and frontend-dev only when the founder asks for parallel work

### Added
- The handbook keeps `docs/STATUS.md` short: everything still open and the two newest rounds of work stay there in full, older rounds move, unchanged, to `docs/HISTORY.md`, which a session reads only when a task needs it. Open work never moves out of the status file: no session reads the history at the start. The project template names the new file. Seen on one project: the status file had grown to 65 KB because every round was appended, and every session read all of it; after the move it was 10 KB and nothing was lost. Existing projects are not changed by this: the lead moves the older rounds the next time it updates the status file

### Added (branch `antigravity` only)
- The company for Google Antigravity, on its own branch beside the Claude Code kit of `main`. The folder `claude/` is `antigravity/` here, the handbook is `antigravity/GEMINI.md`, and everything installs into `~/.gemini`: handbook, rules, agents, skills and templates in `~/.gemini/config`, the lead model in `~/.gemini/antigravity-cli/settings.json`. Nothing under `~/.claude` is read or written, and a test keeps it so
- The lead model is Gemini 4 Neon (High). The 13 agents name a model class: `pro` for reviewers, the architect and the planner, `flash` for builders and the site monitor. Each agent lists its tools by Antigravity's names; an agent without that line gets no shell and no file tools
- The three rule files start with `trigger: always_on`, the line that makes Antigravity load them into every session. The handbook no longer imports them with `@` lines
- `plugins.txt` names 12 plugins by the name `agy plugin list` shows. `update.sh` installs each with `agy plugin install https://github.com/<repo>`; Antigravity converts a Claude Code plugin on install. taste-skill, awesome-gamedev-agent-skills and rea do not install that way and are cloned as reference repos
- `check.mjs` asks `agy` for its models, so an `agy` that cannot list them fails the check; it warns when the account is not offered the lead model, and when a plugin that is on carries hooks written for Claude Code (they may write into `~/.claude`)
- The installers set git's global hooks path only when none is set, so a laptop with both kits keeps the hooks it has. The `commit-msg` hook also removes Gemini and Antigravity attribution lines

### Removed (branch `antigravity` only)
- What only exists for Claude Code: the blast-radius plugin and its marketplace file, the ccusage status line and tool, the attribution and GateGuard settings, and the two Claude Code how-to reference repos

## [2.0.3] - 2026-11-19

### Fixed
- The three project templates name one stack. The README template said Next.js, PostgreSQL and Prisma while the project CLAUDE.md template said React, PHP and MySQL; both now say React, PHP and MySQL, the stack the real projects use. The CI template runs PHPUnit when the project has `backend/composer.json` (it ran npm commands only, so backend tests never ran on GitHub) and has a `permissions:` block
- The gitignore template no longer ignores `docs/STATUS.md`: the handbook calls it the project's memory, and it never reached a second laptop. `*.sql` still keeps dumps out, but files under a `migrations` or `fixtures` folder now go into git (every real project had to add that exception by hand). `vendor/` is ignored. Existing projects keep their own `.gitignore`: remove the `docs/STATUS.md` line there by hand
- Several organisations are no longer forced on every project. `claude/rules/security.md` scopes owned data to its owner (the user, group or organisation it belongs to); the architect adds `organisation_id` only when the spec says so; backend-standards asks for caching and background jobs only when a measurement or the spec calls for them
- backend-dev and frontend-dev build one part of the approved plan. They follow `docs/API.md` when the project has one; without one the lead's brief must name each endpoint, or they stop and say so. They named `docs/PLAN.md` and `docs/API.md`, which most projects never have
- site-monitor writes no file any more: it reports, and the lead adds the bugs to `docs/STATUS.md`. It used to rewrite `docs/PLAN.md` as a whole, on the smallest model
- The architect's first job is the one the handbook names: review the data model in `docs/SPEC.md` and write it to `docs/ARCHITECTURE.md`. The API contract, the scaffold and CI are done only when the lead's brief asks for them
- The CI template gives its token only the rights it needs: `contents: read` and `pull-requests: read`

### Added
- `check.mjs` fails when this copy of the kit is behind GitHub. A pull that failed used to end in `OK` with the old company in place
- Tests that keep agents, skills and templates in line with the handbook: no file may name a doc that nothing writes, the templates must name one stack, the CI template must run every test runner the stack names, and the gitignore template is tried with real git

## [2.0.2] - 2026-11-19

### Changed
- The lessons skill has two files. `claude/skills/lessons/kit.md` (was `starter.md`) holds the lessons that come with the kit: it is in the repo, the same on every laptop, and `bash update.sh` brings new lessons to laptops that are already installed. `SKILL.md` stays each laptop's own file, ignored by git and never overwritten; a new one is created from `own-template.md` and starts empty. Before 2.0.2 the starter was copied once, so a laptop never got a lesson that was learned later
- A laptop installed with 2.0.0 or 2.0.1 keeps its own `SKILL.md` as it is; `bash update.sh` adds one line at its end that points to `kit.md`. That file still holds the copy of the old starter lessons: delete those lines once, they are in `kit.md` now
- `check.mjs` fails when `kit.md` is missing or the own lessons file does not point to it

### Added
- `check.mjs` prints a warning when semgrep is installed but cannot scan. Seen on one Windows laptop with semgrep 1.184.0: every scan stops with `Unix_error: Invalid argument socketpair`, while `semgrep --version` works

## [2.0.1] - 2026-11-18

### Added
- `bash update.sh` adds the kit's settings to `~/.claude/settings.json` itself (`settings-merge.mjs`): the lead model, ECC GateGuard off, no attribution lines, the ccusage status line. Only missing keys are added, a value you set yourself is never changed, and the file as it was is kept once as `settings.json.backup`. Nobody has to merge `claude/settings-additions.json` by hand any more
- Both installers add the Sentry MCP server, which the site-monitor agent uses; you sign in with your own Sentry account. A laptop installed before 2.0.1 gets it with `claude mcp add --scope user --transport http sentry https://mcp.sentry.dev/mcp`
- `check.mjs` also fails when a kit setting is missing, when the Playwright connection is missing, when one of gh, gitleaks, semgrep, osv-scanner, bun or ccusage does not run, or when a rule or template is not linked. `OK` now means the laptop has the same company as every other laptop that prints `OK`
- The starter lessons hold the git lesson about a file that was untracked and ignored

### Changed
- The installers no longer end with "merge the settings file"

## [2.0.0] - 2026-11-17

### Added
- MIT licence (`LICENSE`): anyone may use, copy and change the kit
- Your own lessons stay on your laptop: the repo ships `claude/skills/lessons/starter.md`, `update.sh` creates `claude/skills/lessons/SKILL.md` from it once and never overwrites it, git ignores that file, and `check.mjs` reports when it is missing
- README: who the kit is for, what it needs, what the installer changes on your machine and what a task cost in the benchmark
- The Windows installer keeps one copy (`CLAUDE.md.backup`) of a handbook that was in `~/.claude` before the first install

### Changed
- The handbook no longer describes one person, and `docs/STATUS.md` holds the current state only
- Assistant workflow: every order runs in five steps (study, propose one short plan, build, check itself, show). The lead studies the product instead of interviewing the founder, the founder says yes once, and the lead builds with the skills the task needs: a design skill for every screen, backend and security standards for server code
- Security and testing rules stay always on and apply from the first line of a prototype; testing grows with the product; scale rules apply only when the spec says the product needs them
- Only caveman stays a core plugin; ecc, superpowers, claude-mem and ponytail are installed but off (a new session loaded about 76,000 tokens with five plugins on)
- brief-to-spec writes the spec from its own study with recorded defaults and a look-and-theme section; github-secretary merges and releases only on the founder's word
- The scale rules moved from `claude/rules/` (loaded into every session) to the scale-standards skill (read on demand); the handbook has a Cost section: read only what the task needs, batch calls, sub-agents only when they save context, a new session per task
- A change to a permission check or a database query now also goes to security-reviewer. The benchmark of 2026-11-17 showed that such a change (order 3) was checked only by the lead itself
- Two modes. Building checks each change with independent reviewers: tools first, a new code-reviewer agent on every code change, ux-reviewer on every new screen, architect on the data model of a new project with a database or login, one saved browser test per feature. Production is the full sweep of the whole product on the founder's word "production", before real users or real data
- The skill map points a bug that survived one fix to the systematic-debugging skill file on disk, with the plugin off
- Business thinking: a new product-sense skill (who it is for, what exists, the simpler way, success numbers, cost to run), read only for a new product or large feature; the plan says why the product is worth building and gives plain advice when the lead would build less or something different
- The company learns: the lessons skill holds verified lessons across all projects (a skill, because a session cannot read a file outside its project folder), and the lead proposes one rule change when the founder corrects the same kind of thing twice
- Safety net: a local checkpoint before every substantial change and the word "undo" to return to it; a database change that can lose data asks first and is backed up first; reports say what a thing does for the user before its technical name and list what changed
- The README says the repo is public (the founder's decision of 2026-11-17)

### Removed
- founder-proxy, the tiers (Tiny, Normal, Risky), the founder gates and the chain of planner, approver, builder and reviewers per feature
- `docs/PLAN.md`, the plan for 1.3.0
- `claude/skills/lessons/SKILL.md` as a file in the repo. No release had it: it was on main only, between 1.3.0 and 2.0.0. A laptop that pulled main in that time: the pull removes the file and `bash update.sh` creates a new one from the starter; get the old lessons back with `git show 9ecebc4:claude/skills/lessons/SKILL.md`. If the file has changes that were never committed, the pull stops: save a copy, run `git checkout -- claude/skills/lessons/SKILL.md`, run `bash update.sh`, then put your copy back. If you committed your own changes to it, the pull also stops: save a copy, run `git reset --hard origin/main` (this drops every local commit on main and every change to a tracked file that was not committed), run `bash update.sh`, then put your copy back

## [1.3.0] - 2026-11-16

### Changed
- Right-sized workflow: Tiny tasks are planned by the lead in 5 lines with no planner and no founder-proxy call (one reviewer, the tool gate and the must-escalate check stay); plans cut the work into slices and Gate 1 runs once per plan; skills are proposed per project and per plan, checked by founder-proxy and proven by each worker; the caveman and ponytail rules are spelled out in the handbook Style section

## [1.2.0] - 2026-11-16

### Changed
- Chain of command: a Fable founder-proxy decides the routine founder gates (plan approval, merge, patch and minor releases) and logs each decision in docs/STATUS.md; the founder is asked only about the must-escalate list; briefs carry a "why" line; Tiny tasks get one proxy call, at the merge gate

## [1.1.1] - 2026-11-16

### Fixed
- Tier rule: the install lists (`plugins.txt`, `skills.txt`, `refs.txt`), everything under `rules/` and `templates/`, and `*.cmd` and `*.ps1` scripts are Risky; a file on the risky list is never Tiny because of its extension (#17)

## [1.1.0] - 2026-11-16

### Added
- Hard rule: workers change files only with the Write or Edit tools (#15)

### Changed
- Lean workflow: tiers by diff (Tiny, Normal, Risky), a tool gate before any reviewer, one security review, re-checks scoped to the fix, sonnet for security-reviewer and tester on Normal tasks, and a lead that warns and waits when it is not on opus (#15)
- CI uses actions/checkout and actions/setup-node v7 (#12, #13)

## [1.0.0] - 2026-11-15

### Added
- Initial company setup: handbook, rules, staff agents, skills, templates, installers (before #1)
- ECC-led company kit with plugins and one-command update (#1)
- myoffice live agent view as a GitHub-synced skill (#3)
- Open the office privately from a phone with Tailscale (#5)
- Tiered models (fable plans, opus checks, sonnet builds) and mandatory skill use (#10)

### Changed
- Say that myoffice hides sub-agents until Subagents is turned on (#4)
- Low-severity findings do not start a fix round (#7)
- Repo polish: README with banner and diagrams, settings in sync, PR template, Dependabot, changelog, Mac installer no longer suggests opusplan (#11)

### Fixed
- Handbook weak spots found in the ECC review (#2)
- Office launcher starts the forwarder on a cold start (#6)
- Model routing (fable thinks, opus does and checks, sonnet for GitHub) and workflow gaps (#8)
- Planner no longer suggests a model; ignore Playwright output (#9)

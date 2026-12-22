# Changelog

All notable changes to this repo are listed here, in the Keep a Changelog format.

## [Unreleased]

### Added
- `/go`: the founder types it and says what is wanted in rough words, in any language. The go skill reads the project's spec and status, picks the kind of work, shows the understood wish and the pstack order it wrote, runs that order her way, and ends with the app open and up to five things to click. Why: the first founder knows what is wanted but finds it hard to write an order in English, and cannot judge the work by reading it
- `/go ask me` (or "grill me"): an interview about an idea that is not clear yet, with Matt Pocock's `grilling` skill read from disk; his plugin stays off. At most 3 short questions a round, each with a suggested answer that "yes" accepts, and none about code
- Work profiles: a founder with more than one job can keep one Google Drive folder per job, each with a doc "<name> - START HERE". A session reads it first when the founder names the job, on any computer, and never mixes two jobs' material without asking
- agent-reach on every laptop: read-only search and reading on YouTube, Bilibili, Reddit, X, Xiaohongshu and other platforms, and `/go` sends such a wish to it. `skills.txt` names its release (`v1.6.2`) and that file's sha256; `bash update.sh` downloads that file, checks the sha256 and lets uv install it. Both installers install uv, and `node check.mjs` fails when uv or the program does not run. The program's own `update` is never run by the kit, and the kit adds no channel and no login

### Changed
- pstack is the main. Lauren Tan's pstack is switched on (`plugins.txt`: 2 core plugins) and used as she wrote it, with all its files, her sub-agents, her review panels and her own setup command. On code work a pstack file wins over the handbook and over the company's skills. The kit keeps only what she has nothing for: the study of a new product (product-sense, brief-to-spec, new-project), the look of screens (design skill, ux-reviewer), security (rules, checklist, security-reviewer, security-researcher), releases and the live site (devops-engineer, site-monitor, github-secretary), lessons across projects, and the list of what only the founder decides. That list, the security rules and a stop after three failed tries still hold inside her skills. The handbook went from 220 lines to 166. Why: the first founder decided to work fully her way, and said that where the kit and pstack do the same job the kit's part goes. This replaces the entries below that describe a harness on top of her files
- Her `setup-pstack` was followed at the budget `small`. It wrote `claude/rules/pstack-models.md`, the one file from outside in the rules folder: opus at medium effort for her main roles, opus at low effort for swarm workers, and in her two review panels one fable seat and one opus seat at low effort plus the session's model. `node check.mjs` fails when that file is missing or holds a line that is not "role: model effort"
- `bash update.sh` updates pstack like every other plugin. Its text can now change without anyone here reading it first
- The testing rules keep two things: a test is never weakened to get green (a test her files say to remove may go, and the report names it), and the three test levels before real users. How tests are written and run while code is built is hers
- A mistake corrected a second time goes to her `correct` skill, which makes it a check in the project. The line every message of the founder carries (the guard on `UserPromptSubmit`) says so; it no longer says to write a lesson first
- Push live adds only what her review does not cover: gitleaks, ux-reviewer, security-reviewer, security-researcher. Her code review is not repeated, and Antigravity reads changed code only on the founder's word. The production sweep reads the code her way (`/pstack:interrogate`)

### Removed
- The skills `engineering` and `project-proof`: they chose which of her files may be followed and put the kit's limits around them
- The agents planner, backend-dev, frontend-dev, tester, code-reviewer, architect and integration-checker: her playbooks, her sub-agents and her review panels do these jobs. 6 agents stay
- The fifth guard (a code file waits for a read of the `engineering` skill). 4 guards stay
- `pstack-read.json` and the fingerprint check of her files in `node check.mjs`. The check now fails only when her main file or her notes for Claude Code are missing
- The handbook's five-step order process, its rules on how code is built, its staff rules, the local checkpoint with "undo", and the skill map's row for a second debugging method
- From the testing rules: a failing test first for every bug, one saved browser test per feature, and "only the tests of the changed files". Her files decide these now

### Changed, before pstack became the main
- pstack's work is not done twice. For code, her restatement of the goal and the smallest change is the plan; the handbook's 15 lines are only for a new product, a large feature or a new look. A commit her review panel read is not read again by code-reviewer or by Antigravity; the security, ux and dependency reviews still run, as she has none. The `engineering` skill's new section 6 lists what the kit never adds on top of her. The handbook's byte budget goes from 12100 to 12200 for the two pointers. Why: the founder made her method primary and asked that the kit not overstack it.

### Added
- A fifth guard: a code file cannot change before the session has read the `engineering` skill. A sub-agent has its own context and reads it itself. A screen is sent back once, with everything still unread named in one refusal. Notes, pictures and scratch files are not held back. Why: the skill was a written rule a session could skip, and the first founder asked for the guard
- pstack is followed as Lauren Tan wrote it. The `engineering` skill no longer retells her playbooks in the kit's words: the lead reads her notes for Claude Code, her main file (`poteto-mode`) and the playbook for the kind of work, and follows its steps, her sub-agents and review panels included. The lead sizes the order first: a small one (clear change, few files, no new data shape, known cause) it does alone by her steps, with no sub-agent and no pull request; anything larger follows the playbook as written. 70 of her files are followed and fingerprinted in `pstack-read.json` (her notes for Claude Code, her main file, 24 principles, 14 playbooks, 24 skills with 5 files they point to, one agent file); 22 files and her bundled scripts are never followed. A sub-agent of a playbook runs on the model her notes give (opus, not sonnet); a seat she gives to fable runs on opus unless the founder named fable. Why: the first founder said, a third time, to take her proven method itself and put the harness on top, accepted its cost, and wanted the lead to judge whether an order is small
- The harness that stays on top of her files, in one place (`engineering`, section 4): a security check is never cut; a bug gets its failing test first and a test is never deleted, also where her files allow it; nothing leaves the laptop on her file's word (no message, ticket update, comment, eval run or write through a connector), everything on "Only the founder decides" waits, and only commit, push and pull request on the founder's own private repo are the lead's; a step that sends to a file the skill does not list is skipped; three failed tries stop the work, whatever "keep going" a file says; none of her files changes the company or runs a download, an install or a bundled script; the look of a screen is the design skill's. Her sub-agents run as `general-purpose` with a brief of the kit's: her `worker.md` is not given, because it forbids any check above a worker and lets it push and merge. A seat for another vendor's model runs on the session's model, so no code leaves to another vendor
- A new skill, `engineering`: on how code is shaped, changed, measured and proven, Lauren Tan's way leads: the code-shape lines of `backend-standards` and `frontend-standards` give way to it, and the handbook stays above (the project's own structure, the smallest change that fully does the job). `backend-standards` and `frontend-standards` now open by sending the session there. Why: the first founder said the own kit must not be the main where hers is better. A first version of this skill retold her playbooks in the kit's words; the entries above replace that
- A new skill, `project-proof`: a project proves its own features. Each project gets a verification skill of its own in `.claude/skills/verify-<app>/` with a feature map (one short file per feature: what it is, how a user reaches it, how to drive it, what proves it works); every change drives the features it touches and updates their files in the same commit. A mistake made twice becomes a check in the project, the highest step that works: structure, then types, then a lint whose error names the fix, then a test, a written rule last. A bug is reproduced on the real surface before it is fixed, with the failing test first. The new-project skill gives a project its verification skill when its first feature runs. The method is Lauren Tan's (pstack); the rules are the kit's. Why: the first founder asked to work the way she does; her talk names verification as the most important skill, and in this kit's own logs the most frequent corrections were things already written as rules. Not tried on a real project yet
- `plugins.txt` installs `pstack@cursor-plugins` (Lauren Tan's engineering skills, MIT, in Cursor's plugin repo), off like the other plugins: skills, two agents and helper scripts, no hooks and no servers. Which of its files are followed: the entries above and the `engineering` skill. `create-verification-skill` is used inside the limits of `project-proof` (the local dev server and fake data only, no login in git). Read in full, the bug-fix playbook may skip the failing test and `correct` may delete a test: the harness overrules both. Its `setup-pstack` is never run: it writes a rule file into `~/.claude/rules/`
- `node check.mjs` fails on a file in `~/.claude/rules/` that is not one of the kit's three (every file there loads into every session), fails when pstack's files are not in the plugin cache at all, and warns when a pstack file the kit follows is not the text the kit read: `pstack-read.json` lists the followed files with their fingerprints, so a change under the same version number shows too, and a changed file is not followed until it was read. `bash update.sh` installs pstack but no longer updates it, and the check fails when the folder of the version the kit read is gone or lacks a followed file. Why: its marketplace follows the main branch of someone else's repo, and its text is read as instructions
- A second checker: Antigravity (a different model, on the founder's Google quota) checks the lead's work, and the lead checks its answer. Before the founder sees a changed screen it looks at the phone and the laptop picture; before a push it reads the changed code. The lead tests every point, fixes the true ones and reports "Second check: N points, M fixed, K dropped". The how is the new `second-check` skill: always plan mode, from an empty folder outside the project, the question from a file, `gitleaks` on what goes first. This sends pictures (fake seed data only) and the changed code, without texts (`docs/`, `*.md`), `.claude` and data files, to Google; never a whole repo, a `.env` file, a secret, real people's data or an internal document. A picture or the code may show a client's own name; a question never names a client or a person. A laptop without Antigravity skips it and says so. Why: the first founder said the screens still needed many corrections and common things were missed; in a trial Antigravity listed 10 faults on a page that the lead's own check and a reviewer had passed, and 9 points on this change itself
- Screens are built with two skills from outside. Every screen: Anthropic's own `frontend-design` skill (direction, typefaces, wording, the looks that read as generated). A public page (landing, company, product, shop, portfolio): `taste-skill` as well. A screen behind a login gets no taste-skill: its rules are for public pages. The design skill (new section 0) names both files; frontend-dev and ux-reviewer are sent there
- The screen guard waits for these skills: a screen file cannot change before the session read `frontend-design` and every skill named on the line "Built with:" of the project's `docs/DESIGN.md` (the template has the line). A skill that is not on the laptop holds nothing back; `check.mjs` fails on a laptop that lacks `frontend-design` or `taste-skill`
- `plugins.txt` installs `frontend-design@claude-plugins-official`, off like the other plugins: its file is read from disk, about 2,400 tokens, only by a session that touches a screen
- The finish guard counts taste-skill's own gate and checkers as the layout check (arming the gate with `--start` does not count), and a script run from a quoted path counts as a run
- frontend-dev fixes what its own look calls empty, unfinished or generic before it reports, and never waives a check to reach a pass. ux-reviewer runs taste-skill's checker and says for each waiver whether its reason holds. Why: in the first trial a builder reached `GATE: PASS` by waiving the last FAIL and reported a page it called empty itself

### Changed
- The rule for asking Antigravity after two failed tries is shorter in the handbook and points to the `second-check` skill, which holds the command. "Never a repo" is now "never a whole repo": the changed code of a task may go
- A new look (a new product with screens, a redesign) starts from something real: the founder's link, screenshot, photographs, logo and text, or a known brand's look from `~/.claude/vendor/awesome-design-md`. The founder picks it from 2 or 3 rough pictures of the first screen; this is the one thing the lead waits for besides "Only the founder decides". The lead builds a new look itself; frontend-dev builds only inside a look `docs/DESIGN.md` already holds. The template `DESIGN.md` has the lines "Starts from:" and "Picked:". The handbook no longer names impeccable for more polish; the skill map still does
- A public page reads taste-skill for its rules only. Its run (its kit, a dealt look, its browser checks, its gate) is used only when the founder orders it by name. Why: the first trial page, built by a builder agent through that whole run and checked by a reviewer, cost about 500,000 tokens and two fix rounds, and the founder called it slow, costly and AI-made. Not tried yet on a real page
- The design skill may be 85 lines (was 75): section 0 is new, and its list of generic looks is shorter because `frontend-design` holds the long one
- Why: the founder named the skills to build screens with. An own design skill alone, with the design plugins left off, was not what was asked

## [2.1.0] - 2026-12-08

### Added
- Guards: hooks that refuse what a written rule did not stop. `bash update.sh` adds them to the `hooks` section of `~/.claude/settings.json` (hooks of your own stay), and `check.mjs` fails when one is off or when the guard file does not answer. A: a file write through the shell is refused (redirect, tee, `sed -i`, heredoc, inline code that writes, PowerShell `Set-Content` and `Out-File`), in Bash and PowerShell. B: a screen file cannot change before the session read the design skill and the project's `docs/DESIGN.md`. C: a session that changed a screen cannot finish before the layout check ran and it looked at a picture. D: a session that changed code cannot finish before it ran something after the last change. C and D speak once per round of changes. A sub-agent is guarded on its own
- Lessons with a rule line: `when: run <pattern>` or `when: edit <pattern>` under a lesson shows it at that moment, once per session; `block:` refuses, every time. `check.mjs` reports a rule line with a broken pattern. A pattern that matches almost anything is not used, and a lessons file is never held back by a lesson, so a bad rule can always be taken out
- Every message of the founder carries one line: a correction is written down as a lesson before the fix
- The company's own `design` skill: direction before code, what makes a screen look generic, type, colour, space, motion, every state, and the look with your own eyes. It is always listed; the three design plugins stay off. A new template `DESIGN.md` holds a product's look and every correction of it the founder gave
- A second brain: after two failed tries the lead asks Antigravity one narrow question (`agy -p`, plan mode, from an empty folder, the question passed from a file), when it is installed. The question goes to Google: never a repo, a secret, personal data, a client's name or an internal document
- The kit's lessons have a section "Results"
- A layout check, `claude/templates/layout-check.mjs`, that a project copies to `e2e/support/`. It measures the rendered screen at phone and laptop width and reports: a page that scrolls sideways, a part that sticks out of the screen or of its box, a covered button, cut-off text, a tap target under 24 px, an edge that misses its neighbours by 1 to 4 px, and a gap that differs from the others by 1 to 4 px. It saves a picture with every finding framed. Use it in a browser test (`expect(await layoutProblems(page)).toEqual([])`) or from the shell (`node e2e/support/layout-check.mjs <url>`). `--tokens` lists new raw spacing values in the diff of a project that has spacing tokens. Why: on one project, of 60 sessions that built screens, 7 read a design skill first, 23 never looked at a picture of the result and 29 never tried a second width
- `frontend-standards` has layout rules: spacing only from tokens, shared edges, one gap per kind, one gutter per width, nothing wider than the screen at 320px, no fixed size around text
- The handbook's check step runs the layout check before the lead looks at the pictures
- Tried on two real built sites: one had no defect, one had a caption 4 px off its column and one gap of 16 px among gaps of 14 px. A first version reported 107 false defects on a site whose cards are one big link; text now counts as covered only when the thing on top hides it. Not tried on a signed-in app
- `bash update.sh` adds two permission lists to `~/.claude/settings.json`. A short allow list: GitHub's read commands (`gh pr view`, `gh pr checks`, `gh run view`) and the project's own checks, each as one exact command with no arguments (`npm test`, `npm run lint`, `npm run typecheck`, `vendor/bin/phpunit`, `gitleaks dir .`), run without a question. A check with arguments is not on it: a flag such as `git diff --output=<file>` or `eslint -o <file>` could write any file. Nothing that pushes, merges, deletes, deploys or touches a database is on it, and a test keeps all of this so. A lock on `.env`: Claude's file tools cannot edit `.env`, `.env.local`, `.env.production` or `.env.staging` in any folder, in any permission mode; `.env.example` stays editable. A program that a session runs can still write the file. Tried on one laptop: a write to `.env` was refused, a write to `.env.example` went through. A laptop that already has its own allow or deny list keeps it
- The plan has a line "Done when: how each point is checked", and the lead checks the result against it point by point before it shows anything
- At most 3 parallel sessions, each in a worktree. Measured on one laptop: about 25 sessions a day shared one test database and one cache, and three of the lessons are clashes between them
- The handbook keeps `docs/STATUS.md` short: everything still open and the two newest rounds of work stay there in full, older rounds move, unchanged, to `docs/HISTORY.md`, which a session reads only when a task needs it. Open work never moves out of the status file: no session reads the history at the start. The project template names the new file. Seen on one project: the status file had grown to 65 KB because every round was appended, and every session read all of it; after the move it was 10 KB and nothing was lost. Existing projects are not changed by this: the lead moves the older rounds the next time it updates the status file

### Changed
- BREAKING: the lead decides in the founder's place. The plan is shown and built at once; there is no wait for a yes. Commit, push, pull request and merge are the lead's, after the push-live check, on green CI and the checked commit. Still the founder's: deploying to production, deleting data or a repo, a database change that can lose data, a force push, making a repo public, a push to a repo that is public or someone else's, messages to real people, a paid service, secrets, switching off or weakening a guard, a test or a security rule, a choice between two products that costs days when wrong, and changing the handbook, rules, agents, plugins or settings
- Big work is cut into small parts, each built, checked and saved before the next. Builder agents run when parts share no files and that saves time, no longer only when the founder asks
- A second correction of the same kind becomes a guard (`block:`, or a check that fails); before, it was a proposal that waited for a yes
- The handbook's budget is 220 lines and 12100 bytes (was 195 and 10500): about 400 tokens more in every session
- Why: counted over one founder's 640 messages, 126 were corrections. The most frequent after slowness: "done" that was broken on open, screens out of line, features that did not work, no motion. Of 60 sessions that built screens, 7 had read a design skill
- An order is checked fast, by the lead alone: lint, typecheck, gitleaks, only the tests of the files the change touched, and a real browser. No reviewers, no sub-agents and no pull request during an order. The full check moved to one place, the new handbook section "Push live": on the founder's word "push live" every test runs and the reviewers read all that changed since the last one (code-reviewer; ux-reviewer for new screens; security-reviewer and security-researcher for risky changes). Why: measured on one laptop over 40 days, a model step took about 3 seconds on every day and every model, but once every change got the full check an order took about three times the model steps, and test runs grew from 0 to 9 hours a day
- The lead commits, pushes and merges itself, on the founder's word. github-secretary is only for a release. The lead merges only when CI is green, and only the commit that was checked. backend-dev and frontend-dev only when the founder asks for parallel work

### Fixed
- The layout check, after review: a field is never named by what was typed into it, so a password cannot reach a test report; a picture cropped by a frame that hides its overflow is no longer a defect; text cut by a fixed-height frame around it is found; a page that did not load is reported as not checked, not as clean; `2.0rem` is read as a raw spacing value; pictures of two addresses that differ only in their query no longer overwrite each other; scroll positions are put back after measuring. It now checks 320, 390 and 1280 px, because the layout rules name 320px. Started from `~/.claude/templates`, a linked folder, the shell form did nothing; it now starts there too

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

# Status

## Done
- Screen skills (2026-12-08, after 2.1.0, not released): screens are built with Anthropic's `frontend-design` skill, public pages with `taste-skill` too; the design skill (section 0), frontend-dev and ux-reviewer send every screen worker there, the screen guard waits for the read of each skill named on the "Built with:" line of a project's `docs/DESIGN.md`, `check.mjs` fails on a laptop that lacks one, and taste-skill's gate counts as the layout check. Why: the first founder named these two skills; the own design skill alone was not what was asked. Checked: 78 tests (75 pass, 3 skip on Windows, 0 fail), gitleaks clean, code-reviewer on the whole change (1 medium, 5 low; the medium and 4 low fixed and re-checked, 2 low left as they are). Tried live in the desktop app on Windows: the guard refused the lead's write of a trial screen and named both skill files; frontend-dev (sonnet) built one trial page with taste-skill's full run, was refused once (design skill not read with the Read tool), read all three skills, and ended on `GATE: PASS` in gate round 2 of 3. That run took 19 minutes and 226,000 tokens for one short page. The trial page is tidy but thin: with only bundled photographs and no photograph of the shop, the hero is a flat colour field and sections hold empty space; taste-skill's gate passed it with warnings.
- 2.1.0 (2026-12-08): guards, and a company that learns without being told twice. Why: counted over the first founder's 640 messages, 126 were corrections; the most frequent after slowness were "done" that was broken on open, screens out of line, features that did not work and no motion, and every one of them was already a written rule. Built: four guards as Claude Code hooks (`claude/hooks/`: a shell file write is refused; a screen cannot change before the design skill and `docs/DESIGN.md` were read; a session cannot finish before it ran what it changed and, for a screen, ran the layout check and looked at a picture), lessons with a `when:` or `block:` rule line, one reminder line on every message of the founder, the company's own `design` skill and a `DESIGN.md` template, Antigravity as a second brain after two failed tries. The handbook changed: the lead decides in the founder's place and builds at once; big work is cut into small parts. Checked: 75 tests (72 pass, 3 skip on Windows, 0 fail), gitleaks clean, code-reviewer and security-reviewer on the whole change: 4 medium and 4 low from the first, 3 medium and 5 low from the second, every one fixed and re-checked by the reviewer that raised it; one stays open as low (see Open issues). Tried live in the desktop app on the first founder's laptop: guard A refused a redirect, guard B refused a screen write and let it through after the skill was read, a `when: run` lesson was shown, the reminder line arrived, a sub-agent's hand-back was refused once by guard D, and the lead's own session was stopped by guard D when it tried to finish with a changed file it had not run. The first live trial found that a sub-agent's finish sends no SubagentStop event in the desktop app; the gate now also sits on the hand-back tool call.
- 2.0.3 (2026-11-19): agents, skills and templates agree with the handbook again. An outside read of 2.0.2 found that the rewrite of the handbook in 2.0.0 left v1 wording behind: three templates with two different stacks, a CI template that never ran the PHP tests, a gitignore template that kept `docs/STATUS.md` and migration files out of git, organisation scoping forced on every project, and builders that followed `docs/PLAN.md` and `docs/API.md`. All confirmed against the files and against the real projects, then fixed; tests now check agreement, not only the handbook's wording. `check.mjs` fails when the copy is behind GitHub.
- 2.0.2 (2026-11-19): the kit's lessons are one file in git (`claude/skills/lessons/kit.md`), the same on every laptop and brought up to date by `bash update.sh`. Each laptop's own notes stay in its own ignored `SKILL.md`. Why: with the copied starter of 2.0.0 a second laptop never got a later lesson, and the first founder's lessons lived on one laptop only. `check.mjs` warns when semgrep cannot scan.
- 2.0.1 (2026-11-18): every laptop gets the same company without a manual step. `update.sh` adds the kit's missing settings to `~/.claude/settings.json` (never changes a value the user set, keeps one backup), the installers add the Sentry connection, and `check.mjs` also verifies settings, the Playwright connection, the tools and the rules and templates links. Found by comparing the first founder's laptop with what the repo installs: skills, agents, rules, plugins, reference repos and tools matched; the settings, the Sentry connection and one lesson did not reach other users.
- 2.0.0 (2026-11-17): the kit is ready for anyone to use. MIT licence. The founder's own lessons live in a file git ignores, created once from `claude/skills/lessons/starter.md`. The README says who the kit is for, what it needs, what the installer changes and what a task cost. The handbook no longer describes one person. `docs/PLAN.md` (the plan for 1.3.0) is removed. Release checks: 31/31 tests, gitleaks clean on the full history and the working files, code-reviewer and security-reviewer (opus) on the whole change with every medium or higher finding fixed and re-checked by the reviewer that raised it. Semgrep did not run. No full install on an empty machine was run; the new lessons lines of `update.sh` and the new backup line of `install-windows.bat` were each run twice against a temp folder.
- Safety net (PR 26): a local checkpoint before every substantial change and the word "undo" to go back; a database change that can lose data asks first and is backed up first; reports say what a thing does for the user before its technical name.
- Business sense and learning (PR 25): the product-sense skill, two plan lines ("Worth building because", "My advice"), an "I noticed" line in the report, the lessons skill, a rule-change proposal after two corrections of the same kind. Not added: departments, a CEO agent, agents on a schedule.
- Two strong modes (PR 24). Building: tools first, code-reviewer on every code change, ux-reviewer on every new screen, architect on the data model of a new project with a database or login, one saved browser test per feature. Production: the full sweep of the whole product on the word "production".
- Assistant workflow (PR 22): five steps (study, propose one short plan, build, check itself, show); no interview, one yes; a design skill for every screen; security and testing always on, scale only when the spec needs it; only caveman stays a core plugin. A new session loaded 76,290 tokens before the change and 54,959 after (`claude -p` on haiku in an empty folder).
- 1.0.0 to 1.3.0: the older workflows (tiers, founder gates, founder-proxy). All removed in 2.0.0; see `CHANGELOG.md`.
- GitHub settings: squash-only merges, merged branches auto-delete, wiki off, main protected (CI check `test` required).
- README has a banner, a CI badge and three diagrams; tests keep its numbers and links true.

## Decisions
- The lead decides in the founder's place (2026-12-08, on the first founder's word: "I will only see"). The plan is shown and built at once. What stays with the founder: deploying, deleting, a database change that can lose data, a force push, making a repo public, messages to real people, a paid service, secrets, switching off or weakening a guard, a test or a security rule, a choice between two products that costs days when wrong, and changing the handbook, rules, agents, plugins or settings. This replaces "one yes" of 2026-11-16.
- A rule that is skipped twice becomes a guard, not a longer rule (2026-12-08). Of 60 sessions that built screens, 7 had read a design skill while that was only a rule.
- The guards catch slips, not intent (2026-12-08): guard A reads the command, so a write inside a script file is not seen. The lock that matters for secrets stays the `.env` deny list.
- One public repo, not a private copy plus a public one (2026-11-17). Two copies drift apart, and everyone gets the same result only from the same files. What is private stays out of the repo instead.
- Licence: MIT (2026-11-17).
- Git history is not rewritten. Older commits hold earlier notes of the first founder; gitleaks found no secret in the full history.
- No interview, one yes (2026-11-16). Why the old workflow was dropped: one feature took 6 to 9 agent runs, the handbook told the lead to ask whenever the spec was silent, and nothing told it to make screens good.
- Lead model is opus (`claude/settings-additions.json`). The handbook does not make a lead on another model stop and wait.
- Squash merges only.

## Benchmark (2026-11-17)
Each run with `claude -p` on an opus lead in a throwaway folder; cost from the run's result event, at API prices. "Old" is the 1.0.0 handbook. One run per order.

| Order | Handbook | Cost old -> new | Agent runs | Opus tokens | Planted defects caught |
|---|---|---|---|---|---|
| 1 README polish | assistant workflow `c24068a` | $3.47 -> $0.99 | 14 -> 1 | 3.02M -> 1.03M | 3/3 -> 3/3 |
| 2 todo CLI | assistant workflow `c24068a` | $2.82 -> $0.64 | 12 -> 1 | 2.15M -> 0.56M | none planted |
| 3 notes search and delete | assistant workflow `c24068a` | $3.64 -> $0.67 | 16 -> 1 | 3.30M -> 0.83M | 2/2 -> 2/2 |
| 1 README polish | strong modes `f4961c1` | $3.47 -> $1.93 | 14 -> 5 | 3.02M -> 2.15M | 3/3 -> 6/6 (3 obvious, 3 subtle) |
| 2 todo CLI | strong modes `f4961c1` | $2.82 -> $1.26 | 12 -> 3 | 2.15M -> 1.06M | none planted |
| 3 notes search and delete | strong modes `f4961c1` | $3.64 -> $1.21 | 16 -> 4 | 3.30M -> 1.27M | 2/2 -> 5/5 (2 obvious, 3 subtle) |
| 4 notes web page (new screen) | strong modes `f4961c1` | no old run -> $3.78 | 7 | 5.70M | none planted |
| 5 production sweep | strong modes `f4961c1` | no old run -> $1.86 | 8 | 1.95M | 3/3 (1 security, 1 logic, 1 missing test) |

- Assistant workflow rows: no independent reviewer ran; the lead checked its own work. That is why the strong modes were added.
- Strong modes, orders 1 to 3: $4.40 together, against $9.93 on 1.0.0. 11 of 11 planted defects were caught. The opus lead named all 11 itself before any reviewer ran; the reviewers still raised 5 medium findings of their own, all fixed and re-checked. Sent to the raw drafts alone, code-reviewer found 6 of 6 and 5 of 5, security-reviewer 5 of 5.
- Order 4: the lead read the design skill, used the browser, and ux-reviewer found 1 medium (search box edge too faint), fixed. The look is for a person to judge.
- Order 5: all 3 planted defects were found by the reviewers, not by the lead; the tests went from 15 to 73. The sweep also changed more than the findings asked for.
- Limits: one run per order, an opus lead, small projects. No planted defect was missed by anyone, so the benchmark has not yet found the level at which this workflow fails. Semgrep did not run in the first rounds (its rules could not be downloaded).
- The older rows (tiers and founder-proxy, 2026-11-16) are in the git history of this file.

## Open issues
- 2.1.0 is switched on on the first founder's laptop only. Every other laptop gets it with `bash update.sh`, then a restart of Claude Code.
- The screen-skills change is on the first founder's laptop only (local main). It is not pushed: a push to the public repo is the founder's decision.
- From the review of the screen-skills change, left as they are (low): a Skill call marks both halves of `<plugin>:<skill>` as read, so any skill of a plugin named like a wanted folder counts; a line inside a heredoc body that starts with an interpreter and a quoted script counts as a run.
- taste-skill was tried on one page, a place, with bundled photographs only. Not tried: a live photo search (it downloads files), a software or product page, a page inside an existing React project, ux-reviewer on a taste-skill page.
- Sessions that were open before this change keep their old agent texts until Claude Code is restarted; the guard and the skill files are read fresh at once.
- From the security review, left open as low: a lesson's `block:` line needs no yes from the founder, so the lead can add a rule that refuses its own later work. A pattern that matches almost anything is dropped and a lessons file can always be edited, but a narrow pattern such as `\.tsx?$` would still refuse every edit of that kind until the line is taken out. `node check.mjs` lists every rule line that cannot be used; it does not list the ones in use.
- A guard that breaks lets the work go on (exit 1). The guards are a net for slips, not a security control.
- Guard C (layout check and a look at a picture) was not tried live on a real screen: its code path is the same as guard D's, which was seen live for the main session and for a sub-agent, and its rules are covered by tests.
- A guard sees the command, not its result: a layout check that failed still counts as run, and a test run that was red counts as "ran".
- `claude -p` could not be used to try the guards: the Claude CLI login on the first founder's laptop had expired (`claude auth login`). The guards were tried in the desktop app only, on Windows only. Mac and the plain CLI are untried.
- Not done from the 2.1.0 plan: the count of which agents, plugins and skills are really used, and the proposal of what to remove.
- The first founder's own lessons file is at its 60-line limit: the lessons worth sharing must move to `kit.md` at the next release.
- Semgrep cannot scan on the first founder's Windows laptop (1.184.0 from pip, `Unix_error: Invalid argument socketpair`, in Git Bash and PowerShell, with and without a rule download). Not fixed: tried pattern mode, one job and the experimental engine. Next try: semgrep 1.186.0. Until then no security check on that laptop includes semgrep.
- A lesson reaches other laptops only after it is moved from the own `SKILL.md` into `kit.md` and released. Notes written since the last release live on one laptop.
- `check.mjs` does not check the Sentry connection (a user without Sentry may remove it), the git hooks path, or which model a session really runs on.
- A laptop installed before 2.0.1 does not get the Sentry connection from `bash update.sh`; the command is in `CHANGELOG.md` under 2.0.1.
- CI actions are pinned by tag, not commit SHA. CI uses `node-version: 22`, which floats to the latest 22.x.
- Plugins in `plugins.txt` are unpinned, and nobody has checked them one by one for advisories. They run their own code on the machine.
- The installers leave ccusage and semgrep unpinned.
- The desktop app's model picker overrides `"model": "opus"` in `settings.json`; set the model in the app for each new session.
- Low, not fixed: `office-proxy.mjs` accepts any `*.ts.net` host, not only this machine; the pre-commit hook passes silently when gitleaks is missing; `claude/templates/ci.yml` installs semgrep without a version.
- From the outside read of 2.0.2, left as they are: planner repeats the slices of brief-to-spec; devops-engineer and site-monitor only fit a product that is deployed; impeccable is off and its files must be read from the plugin cache; a second install renames into an existing `.backup` folder.
- Projects started before 2.0.3 still ignore `docs/STATUS.md` in their own `.gitignore`, so their status file is on one laptop only.
- A laptop that pulled main between 1.3.0 and 2.0.0 has the lessons file as a tracked file. Local changes to it stop the pull. The steps are in `CHANGELOG.md` under 2.0.0.
- The installers set git's global hooks path without saving an older value; the README says so and gives the command to undo it.
- The older commits on main name one private project of the first founder in the old lessons file. Nothing secret; removing it needs a history rewrite and a force push.
- Watch item: workers sometimes skip the skill files named in their brief.
- This repo has no `docs/SPEC.md` of its own.

## Next step
On every laptop: `bash update.sh`, then restart Claude Code. It must end with `OK: ...`.

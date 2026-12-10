<p align="center"><img src="docs/assets/banner.svg" alt="ai-company" width="100%"></p>

[![ci](https://github.com/LeongJinZhou/ai-company/actions/workflows/ci.yml/badge.svg?branch=antigravity)](https://github.com/LeongJinZhou/ai-company/actions/workflows/ci.yml)

**This is the `antigravity` branch: the same company, for Google Antigravity.** The `main` branch is the original for Claude Code. The two do not share a file on your laptop: this branch installs into `~/.gemini` only and never touches `~/.claude`.

An AI assistant for Google Antigravity, built like a small software company. You are the founder.
You give a topic and a few rough points. It studies the product, shows you one short plan, builds at once, checks its own work and shows you the result.

## Who it is for

One person who builds software products with Antigravity and wants results to look at, not a process to manage: a solo founder, a freelancer, a small team with one decision maker. It is a working method (a handbook, rules, staff agents and skills), not an app. It is not for teams that need several people to approve a change.

## How it works

```mermaid
flowchart TD
    F["Founder<br>a topic and a few rough points,<br>then only looks"] --> L["Lead: the main session<br>studies, decides, builds,<br>checks and shows"]
    L --> S["Skills, picked per task<br>a design skill for every screen,<br>frontend, backend and security standards"]
    L --> W["13 staff agents<br>independent reviewers for code, security<br>and screens; builders for independent parts"]
    R["Always on<br>security and testing rules"] -.-> L
    R -.-> W
    D["Only the founder decides<br>deploy, delete, publish, pay, secrets,<br>switching a guard off"] -.-> L
    G["Guards (hooks), always on<br>refuse a shell file write, a screen change<br>before the design skill, an unrun finish"] -.-> L
```

## From order to result

```mermaid
flowchart TD
    A["Order: a topic and rough points"] --> B["1. Study<br>read and run the project, or find out<br>what a good product of this kind has"]
    B --> S{"Small order?<br>a fix or one clear tweak"}
    S -- yes --> D
    S -- no --> C["2. Decide<br>one plan, 15 lines at most: build, look,<br>data and security, left out, skills"]
    C -- "shown, then built at once" --> D["3. Build<br>in small parts, with the plan's skills: design for every screen,<br>clean code, security from the first line"]
    C -. "holds a thing only the founder decides" .-> Y{"Founder says yes?"}
    Y -- yes --> D
    D --> E["4. Check<br>fast, by the lead alone: tools, the tests of<br>the changed files and a real browser"]
    E -- "something is off" --> D
    E -- good --> G["5. Show<br>screenshot or URL, what was decided<br>and assumed, what is not done"]
    G --> L["Push live, before a merge:<br>every test, then independent reviewers<br>on all that changed since the last one"]
    L --> H["Commit, push, merge: the lead,<br>on green CI and the checked commit"]
    G --> P["Production, on the founder's word:<br>full sweep of the whole product<br>before real users or real data"]
```

The lead also thinks like a business partner. For a new product or a large feature it works out who it is for, what already exists, the simpler way and what it costs to run, and the plan says why the product is worth building and gives plain advice when it would build less or something different. What the company learns across projects goes into one short skill, lessons, read when a project starts. It has two files in `antigravity/skills/lessons/`. `kit.md` holds the lessons that come with the kit: it is in this repo, every laptop has the same one, and `bash update.sh` brings new lessons. `SKILL.md` is yours: `update.sh` creates it once, the company adds your own lessons there, and git ignores it, so your notes never leave your laptop. It lives inside your clone of this repo: keep a copy before you delete or re-clone that folder.

There are three checks. Building (steps 1 to 5) is the default and is fast: the lead alone runs lint, typecheck, gitleaks, the tests of the files the change touched and a real browser, with no reviewers, no sub-agents and no pull request. Push live, before a merge or on the founder's word "push live", is the full check of all that changed since the last one: every test, then a code-reviewer, and a reviewer of their own for new screens and risky changes; the builder never has the last word. Production is the full sweep of the whole product, run once on the founder's word "production" before real users or real data: every test level, semgrep, the full security checklist, every dependency, every screen and endpoint.

The founder is not interviewed: no rounds of questions. The lead fills the gaps itself from the order, the project and what a good product of that kind has, and puts every choice in the plan. It then builds at once: the founder looks, and changes a line when one is wrong. The lead decides in the founder's place, commit, push and merge included. The founder is asked first only for outward or irreversible actions: deploying to production, deleting data or a repo, a force push, making a repo public, a push to a repo that is public or someone else's, messages to real people, a paid service, secrets, and switching off or weakening a guard, a test or a security rule. Changing the company itself also needs the founder's yes.

Guards make the rules hold. A rule in a handbook can be skipped; a guard is a small script (`antigravity/hooks/`) that Antigravity runs before a tool call and before a session finishes, and it refuses. Four are on: a file write through the shell is refused (it is not shown as a change to approve); a screen file cannot change before the session has read the design skill and the project's `docs/DESIGN.md`, and the skills the screen is built with (Anthropic's frontend-design for every screen, taste-skill too for a public page); a session that changed a screen cannot finish before the layout check ran and it looked at a picture of the result; a session that changed code cannot finish before it ran something after the last change. The last two speak once per round of changes, so a session that cannot run the product says so and goes on. The guards catch slips, not someone who hides a write on purpose: a guard that breaks lets the work go on, so the security rules stay the real protection.

The company learns without being asked twice. Every message of the founder carries one line: a correction is written down as a lesson before the fix, and a correction of a screen's look also goes into that project's `docs/DESIGN.md`. A lesson can carry a rule line under it: `when: run <pattern>` or `when: edit <pattern>` shows the lesson when a matching command runs or a matching file changes, once per session; `block:` in place of `when:` refuses, every time. A second correction of the same kind becomes a `block:` line or a check. A second model checks the lead's work (the `second-check` skill): a Claude model, which Antigravity offers on the same Google account, started as a read-only `agy` session from an empty folder. Before the founder sees a changed screen it looks at the phone and the laptop picture, before a push it reads the changed code, and after two failed tries it gets one narrow question. The lead tests every point it raises, fixes the true ones and says what it dropped. It gets pictures with fake seed data, the changed code and the question, passed from a file; never a whole repo, a secret, real people's data, a client's name or an internal document. An account that is offered no Claude model skips the second check and says so.

## What is in here

| Path | What |
|---|---|
| `antigravity/GEMINI.md` | The handbook every session reads first |
| `antigravity/rules/` | Always-on rules: security, testing and the skill map. Every file here loads into every session, so nothing else goes in |
| `antigravity/agents/` | 13 staff agents |
| `antigravity/hooks/` | The guards: `guard.mjs` is what Antigravity runs; the rules are in the files beside it |
| `antigravity/skills/` | 12 company skills: design (the look of every screen; a guard makes a session read it), new-project, brief-to-spec, backend-standards, frontend-standards, security-checklist, scale-standards (read only when a product needs that scale), product-sense (business thinking for a new product or large feature), lessons (what was learned across all projects; the repo holds the kit's lessons in `kit.md`, your own notes are never committed), second-check (a Claude model checks screens and changed code, the lead checks its answer), engineering (how code is shaped, changed and measured: Lauren Tan's 24 principles and her way per kind of work lead here), project-proof (a project gets a scripted way to prove its features with a feature map, a mistake made twice becomes a check in the project, a bug is reproduced before it is fixed) |
| `antigravity/templates/` | 6 project templates (one is `DESIGN.md`: a product's look and the founder's corrections of it), and the layout check a project copies in |
| `pstack-read.json` | The fingerprint of every pstack file the kit follows |
| `antigravity/git-hooks/` | 2 git hooks: commit-msg, pre-commit |
| `plugins.txt` | Every plugin, and whether it is on or off |
| `refs.txt` | 5 reference repos kept in `~/.gemini/config/vendor` |
| `skills.txt` | Skills pulled from their own GitHub repo (`/myoffice`: live view of all agents) |
| `update.sh`, `check.mjs` | Update everything to latest, then verify |
| `antigravity/settings-additions.json`, `settings-merge.mjs` | The kit's settings, and the script that adds the missing ones to `~/.gemini/antigravity-cli/settings.json` and switches the guards on in `~/.gemini/config/hooks.json` |
| `office-proxy.mjs`, `office-remote.cmd` | Private phone access to the office page |
| `docs/STATUS.md` | Project state: done, decisions, benchmark, open issues |
| `CHANGELOG.md` | What changed, one line per change |
| `LICENSE` | MIT: use it, copy it, change it |

## What differs from the Claude Code kit

The handbook, the rules, the skills, the templates and the 13 agents say the same thing as on `main`. What had to change for Antigravity:

- Files live in `~/.gemini/config` (handbook `GEMINI.md`, `rules`, `agents`, `skills`, `templates`, `vendor`), not in `~/.claude`. A project's own file is `GEMINI.md`, not `CLAUDE.md`.
- A rule file starts with `trigger: always_on`; that line is what makes Antigravity load it into every session.
- An agent file names a model class, not one model: `pro` (was opus and fable) or `flash` (was sonnet and haiku). It lists its tools by the names Antigravity documents (`view_file`, `grep_search`, `run_command`, `write_to_file`, `replace_file_content`), and an agent that only reviews gets no tool that changes a file. The command line tool shows the same tools to the model as `read_file`, `run_command`, `write_file` and `edit_file`; the handbook's hard rule uses those names. The Playwright and Sentry connections reach an agent without being listed.
- Plugins are named without a marketplace (`impeccable`, not `impeccable@impeccable`) and are on or off for the whole machine, not per project.
- Left out, because they only exist for Claude Code: the blast-radius plugin, the ccusage status line, the "no attribution" setting, and the two Claude Code how-to repos. taste-skill, the gamedev skills and rea do not install as Antigravity plugins; they are cloned as reference repos and the skill map points to their files.
- The guards speak Antigravity's own hook format. They live in `~/.gemini/config/hooks.json` under one name (`ai-company-guard`), not in the settings file. A guard refuses by answering `{"decision": "deny"}` with exit code 0; a guard that lets a call pass prints nothing. Three things differ from `main`: a `when:` lesson arrives with the model's next step, not before the matching call (the call itself is not held); a sub-agent is guarded on its own and its finish is held back like the lead's, but its first report can reach the lead before that; a read is marked when the guard sees the call, before Antigravity's own permission question. What was tried in real `agy` sessions and what was not is in `docs/STATUS.md`.
- The second checker is a Claude model inside Antigravity (`agy -p --model <a Claude model> --mode plan`), not a second tool. The mirror image of `main` would be the Claude Code command line tool, which costs Claude tokens on every screen and needs a second login; the Claude models Antigravity offers give the same second pair of eyes on the Google quota the founder already pays.
- frontend-design and pstack are installed from one folder of a larger repo (`plugins.txt` names the folder). pstack has no version folder here: its files are in `~/.gemini/config/plugins/pstack/`. The kit follows 28 pstack files (the 24 principle files, the maker of a project's verification skill, its 3 example files), not pstack's notes for Claude Code; `pstack-read.json` holds the fingerprints of the copies Antigravity installs, and of the frontend-design file. `agy` installs a plugin from a branch, not from a fixed commit, so two things stand in for that: `bash update.sh` installs these two plugins once and does not replace them, and a guard `main` does not have refuses the read of a followed file whose text is not the text the kit read (a screen then no longer waits for that file). A project's own verification skill goes in `.agents/skills/verify-<app>/`.

## What you need

- Antigravity (the `agy` command line tool, 1.5.9 or newer) with a Google account that Antigravity accepts. A paid Google AI plan is needed for the stronger models.
- Windows or Mac.
- The models the company names. The lead runs on Gemini 4 Neon (High), the default model of Antigravity when this was written. Each staff agent names its model class in the `model:` line of its file in `antigravity/agents/`: reviewers and the architect use `pro`, builders and the site monitor use `flash`. If your plan lacks the lead model, `bash update.sh` says so in one WARN line: pick another with `/model`.

The installer changes your machine. Read `install-windows.bat` or `install-mac.command` before you run it. What it does:

- Programs: it installs the Antigravity command line tool if it is missing (its install script is downloaded from `antigravity.google` and run), and Node, Git, GitHub CLI, gitleaks, semgrep, osv-scanner and bun. On Windows also Python. On Mac also Homebrew if it is missing: its install script is downloaded and run.
- `~/.gemini/config`: `rules`, `agents`, `skills` and `templates` become links into this repo. A folder that is already there is renamed to `<name>.backup` first.
- The handbook goes to `~/.gemini/config/GEMINI.md`. On Mac a file that is already there is renamed to `GEMINI.md.backup`. On Windows it is copied to `GEMINI.md.backup` once, and then replaced at install and on every `bash update.sh`.
- Git, for every repo on the machine: the global hooks path is set to `antigravity/git-hooks`, so a repo's own `.git/hooks` no longer run unless that repo sets its own hooks path. This is done only when no hooks path is set: a laptop that also has the Claude Code kit keeps that kit's hooks. Those run gitleaks too, but their `commit-msg` hook removes Claude lines only, so on such a laptop a Gemini or Antigravity attribution line stays in the commit message. The `commit-msg` hook of this branch removes AI co-author and "Generated with" lines (Claude, Gemini, Antigravity) from every commit message; the `pre-commit` hook runs gitleaks. The default branch name becomes `main`, and GitHub CLI becomes git's sign-in helper for GitHub (`gh auth setup-git`). To undo the hooks: `git config --global --unset core.hooksPath`.
- GitHub CLI asks you to sign in (`gh auth login`) if you are not signed in.
- Antigravity: the Playwright MCP server, the Sentry MCP server, every plugin in `plugins.txt`, the 5 reference repos of `refs.txt` in `~/.gemini/config/vendor`, and the myoffice skill from the repo named in `skills.txt`. A plugin written for Claude Code is converted by Antigravity when it is installed. Sentry is a connection to `https://mcp.sentry.dev/mcp` that the site-monitor agent uses; nothing is sent until you sign in with your own Sentry account. If you do not use Sentry, remove it: `agy mcp remove sentry`.
- `~/.gemini/antigravity-cli/settings.json`: at install and on every `bash update.sh`, the keys of `antigravity/settings-additions.json` that your file lacks are added. Today that is one key: the lead model (`Gemini 4 Neon (High)`). A value you set yourself is never changed. A key you delete is added again on the next update: to differ from the kit, set your own value instead of deleting the key. The file as it was before the first change is kept as `settings.json.backup`, unless a file of that name is already there.
- The guards: the same step adds one entry, `ai-company-guard`, to `~/.gemini/config/hooks.json` (the file is made when it is missing, and kept as `hooks.json.backup` before the first change). It runs `node <this repo>/antigravity/hooks/guard.mjs` before a tool call, before each call of the model and before a finish, in every project on the machine. Hooks of your own, under their own names, stay as they are. The guards are the one thing a later update puts back when you remove them or switch them off: to work without them, remove the entry after each update. They keep one small file per session in `~/.gemini/config/state/ai-company-guard/`, with file paths and yes/no marks only (never a message, a command or a file's content), and delete it after 14 days. They send nothing anywhere.

## What it costs

You pay through your Google AI plan or a Gemini API key; the kit itself is free. Nothing has been measured on Antigravity yet. On the Claude Code kit (branch `main`, 2026-11-17, small test projects, API prices, one run each) a small task cost $1.21 to $1.93, a task with a new screen $3.78, and a production sweep of a small library $1.86; that table is in `docs/STATUS.md`. Expect other numbers here.

## Install

1. Install Git, then clone this branch into its own folder in your home folder:
   `git clone -b antigravity https://github.com/LeongJinZhou/ai-company ai-company-antigravity` (the repo is public; no sign-in is needed to clone it).
   If you also use the Claude Code kit, keep its clone as it is: the two folders must stay apart, because each kit links its files into its own clone.
   To change the company for yourself, fork it first and clone your fork.
2. Double-click `install-windows.bat` (Windows) or `install-mac.command` (Mac).
3. Restart Antigravity.

The installer prints `OK: ...` when the laptop matches the repo: plugins, reference repos, skills, agents, rules, handbook, settings, the guards (switched on, and the guard file really refuses), the browser connection and the tools, when `agy` can list its models, and when this copy is not behind GitHub. Every laptop that prints `OK` has the same company.

## Update (any laptop, any time)

    bash update.sh

It pulls this branch, then the latest version of every plugin and
reference repo, and checks the result. On Windows run it from Git Bash.
`bash update.sh --check` only checks.

```mermaid
flowchart TD
    R["This repo, branch antigravity"] --> I["install-windows.bat<br>install-mac.command<br>update.sh"]
    I --> H["~/.gemini/config<br>GEMINI.md, rules, agents,<br>skills, templates"]
    P["plugins.txt"] --> PI["plugins installed,<br>on or off"]
    X["refs.txt"] --> V["~/.gemini/config/vendor"]
    S["skills.txt"] --> K["~/.gemini/config/skills"]
    A["settings-additions.json"] --> T["~/.gemini/antigravity-cli/settings.json<br>missing keys added"]
    T --> C
    U["antigravity/hooks"] --> J["~/.gemini/config/hooks.json<br>the guards switched on"]
    J --> C
    H -- "GEMINI.md, agents, rules" --> C["check.mjs prints OK"]
    PI --> C
    V --> C
    K --> C
```

## Plugins

There is 1 core plugin, always on (caveman), and 13 plugins that are off until a task needs them. Two of those are never switched on, only read as files: Anthropic's frontend-design (every screen is built with it) and pstack, Lauren Tan's engineering skills from Cursor's plugin repo. On engineering her way leads: the kit's engineering and project-proof skills follow 28 pstack files and take her playbooks in the kit's own form. Security, tests, cost and what only the founder decides stay the kit's. `node check.mjs` warns when a followed pstack file is not the text the kit read, and that file is then not followed.

A plugin that is `on` in `plugins.txt` loads into every session, so the core
is kept small. The rest are installed but off, so they cost nothing
until needed. Their skill files are still on disk and the lead reads them
when a task matches. `antigravity/rules/skill-map.md` tells the lead which skill
or plugin fits which kind of task, and how to enable one:

    agy plugin enable <plugin>

To change the set everywhere: edit `plugins.txt`, commit, push, run
`bash update.sh` on each laptop.

Plugins run their own hooks and code on your machine. Only add ones you trust.

## Changing the company

In your own fork: edit files and open a pull request against the `antigravity`
branch. It is squash-merged, and `CHANGELOG.md` records each change. Other
laptops get it with `bash update.sh`. `node --test` runs the tests; CI runs
them on every push. This branch is never merged into `main`: the two kits are
kept side by side.

## Watching the agents

Type `/myoffice` in Antigravity. A local page opens at `http://localhost:4545`
showing every session and what it is doing. `/myoffice stop` closes it.

First time in each browser: open **Settings** (gear, top right) and turn on
**Subagents**. They are hidden by default, and without them the workers the lead
sends out never appear. Turn on **Idle** as well to keep finished workers listed.

The page shows your prompts and replies. Start it with `/myoffice --private` before
sharing your screen.

### From your phone (private)

The office answers only on the laptop itself. To open it from your own phone,
without putting it on the public internet, use Tailscale (free):

1. Install Tailscale on the laptop and the phone; sign in to the same account
   on both.
2. On the laptop, once: `"%ProgramFiles%\Tailscale\tailscale.exe" serve --bg --http=80 4546`
3. Run `office-remote.cmd`. To start it at every login, put a file in the
   Windows Startup folder that calls it.
4. On the phone open `http://<laptop-name>.<tailnet>.ts.net/` and bookmark it.
   `tailscale status` on the laptop shows the name.

Only devices on your tailnet can open that link. The
laptop must be on. `office-proxy.mjs` is the small forwarder that makes this
work; it refuses every address that is not a `.ts.net` name. Windows only for
now. Never use `tailscale funnel` for this: that would make the page public.

## Security notes

- This repo is public. It holds the working method only: rules, agents, skills and the installer. Project code stays in its own private repos, and your own lessons file stays on your laptop.
- No secrets, .env files or real data go in this repo. The `pre-commit` hook in `antigravity/git-hooks/` runs gitleaks on staged changes and blocks the commit if it finds a secret. It does nothing if gitleaks is not installed. It needs gitleaks 8.19 or newer; the installers install gitleaks.

## Licence

MIT, see [LICENSE](LICENSE). The plugins, the reference repos and the myoffice skill are fetched from their own repos when you install, and each keeps its own licence.

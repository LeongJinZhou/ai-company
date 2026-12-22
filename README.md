<p align="center"><img src="docs/assets/banner.svg" alt="ai-company" width="100%"></p>

[![ci](https://github.com/LeongJinZhou/ai-company/actions/workflows/ci.yml/badge.svg)](https://github.com/LeongJinZhou/ai-company/actions/workflows/ci.yml)

An AI assistant for Claude Code, built like a small software company. You are the founder.
You give a topic and a few rough points. Code work follows Lauren Tan's pstack, as she wrote it. The company adds only what she has nothing for: the study of a new product, the look of screens, security reviews, releases, and the short list of things only you decide.

## Who it is for

One person who builds software products with Claude Code and wants results to look at, not a process to manage: a solo founder, a freelancer, a small team with one decision maker. It is a working method (a handbook, rules, staff agents and skills), not an app. It is not for teams that need several people to approve a change.

## How it works

```mermaid
flowchart TD
    F["Founder<br>a topic and a few rough points,<br>then only looks"] --> L["Lead: the main session"]
    L --> K["pstack, always on<br>how code is planned, written,<br>reviewed, proven and shipped"]
    L --> S["Company skills, for what pstack lacks<br>product study, a design skill for every screen,<br>security standards"]
    L --> W["6 staff agents<br>reviewers for security and screens,<br>release and live-site staff"]
    R["Always on<br>security rules"] -.-> L
    R -.-> W
    D["Only the founder decides<br>deploy, delete, publish, pay, secrets,<br>switching a guard off"] -.-> L
    G["Guards (hooks), always on<br>refuse a shell file write, a screen change<br>before the design skill, an unrun finish"] -.-> L
    G -.-> W
```

## From order to result

```mermaid
flowchart TD
    A["Order: a topic and rough points,<br>or a pstack command"] --> N{"New product or<br>large feature?"}
    N -- yes --> B["Study the product<br>product-sense and brief-to-spec:<br>docs/SPEC.md and one short plan"]
    N -- no --> S
    B --> S{"Small, clear change?"}
    S -- yes --> D["Done directly,<br>by her principles"]
    S -- no --> P["pstack: poteto-mode<br>her playbook, her sub-agents,<br>her review and her proof"]
    P --> R["Push live: what her review does not cover<br>gitleaks, ux-reviewer, security-reviewer,<br>security-researcher"]
    D --> R
    R -. "holds a thing only the founder decides" .-> Y{"Founder says yes?"}
    R --> H["Commit, push, pull request, merge:<br>as pstack says"]
    H --> X["Production, on the founder's word:<br>full sweep of the whole product<br>before real users or real data"]
```

Code work is pstack's: the founder types `/go` and rough words in any language, or `/pstack:poteto-mode` and a goal, or gives a plain order; a small, clear change is done directly and anything else follows her main file. The company does not retell her method, wrap it or add a second plan or a second code review. Before code, for a new product or a large feature, the lead works out who it is for, what already exists, the simpler way and what it costs to run, and writes `docs/SPEC.md`. What the company learns across projects goes into one short skill, lessons, read when a project starts. It has two files in `claude/skills/lessons/`. `kit.md` holds the lessons that come with the kit: it is in this repo, every laptop has the same one, and `bash update.sh` brings new lessons. `SKILL.md` is yours: `update.sh` creates it once, the company adds your own lessons there, and git ignores it, so your notes never leave your laptop. It lives inside your clone of this repo: keep a copy before you delete or re-clone that folder.

The company adds two checks to hers. Push live: where her playbook reviews a change, the company adds gitleaks, a ux-reviewer for new screens, a security-reviewer for risky changes (login, permissions, database queries, payment, upload, personal data) and a security-researcher for a new dependency; her own code review is not repeated. Production is the full sweep of the whole product, run once on the founder's word "production" before real users or real data: every test level, semgrep, the full security checklist, every dependency and every screen.

The founder is not interviewed: no rounds of questions. Commit, push, pull request and merge on the founder's own private repo go as pstack says. The founder is asked first only for outward or irreversible actions, inside every pstack skill too: deploying to production, deleting data or a repo, a force push, making a repo public, a push to a repo that is public or someone else's, messages to real people, a paid service, secrets, and switching off or weakening a guard or a security rule. Changing the company itself also needs the founder's yes.

Guards make the rules hold. A rule in a handbook can be skipped; a guard is a small script (`claude/hooks/`) that Claude Code runs before a tool call and before a session finishes, and it refuses. Four are on: a file write through the shell is refused (it is not shown as a diff, and it walks past the lock on `.env`); a screen file cannot change before the session has read the design skill and the project's `docs/DESIGN.md`, and the skills the screen is built with (Anthropic's frontend-design for every screen, taste-skill too for a public page); a session that changed a screen cannot finish before the layout check ran and it looked at a picture of the result; a session that changed code cannot finish before it ran something after the last change. The last two speak once per round of changes, so a session that cannot run the product says so and goes on. The guards catch slips, not someone who hides a write on purpose: a guard that breaks lets the work go on, so the security rules and the `.env` lock stay the real protection.

The company learns her way. Every message of the founder carries one line: a mistake corrected a second time becomes a check in the project (pstack's `correct` skill: structure first, then types, lint or a test, a written rule last), and a correction of a screen's look goes into that project's `docs/DESIGN.md`. A lesson that holds across projects can carry a rule line under it: `when: run <pattern>` or `when: edit <pattern>` shows the lesson at the moment a matching command runs or a matching file changes, once per session; `block:` in place of `when:` refuses, every time. When the lead is stuck after two tries and Antigravity is installed, it asks Antigravity one narrow question from an empty folder, with only the lines the question needs, and checks the answer before using it. The question goes to Google, so it never holds a whole repo, a secret, real people's data, a client's name or an internal document; it is passed from a file, never typed into the command line. Antigravity is also the second checker (the `second-check` skill): before the founder sees a changed screen it looks at the phone and the laptop picture; it reads changed code only on the founder's word. The lead tests every point it raises, fixes the true ones and says what it dropped. This sends pictures (fake seed data only) to Google; a laptop without Antigravity skips the second check and says so.

## What is in here

| Path | What |
|---|---|
| `claude/CLAUDE.md` | The handbook every session reads first |
| `claude/rules/` | Always-on rules: security, testing, the skill map, and `pstack-models.md` (the model and effort per pstack role, written by her `/pstack:setup-pstack`). Every file here loads into every session, so nothing else goes in |
| `claude/agents/` | 6 staff agents: security-reviewer, security-researcher, ux-reviewer, devops-engineer, site-monitor, github-secretary |
| `claude/hooks/` | The guards: `guard.mjs` is what Claude Code runs; the rules are in the files beside it |
| `claude/skills/` | 11 company skills: go (the founder types `/go` and says it in rough words, in any language; it becomes a clear pstack order and runs), design (the look of every screen; a guard makes a session read it), new-project, brief-to-spec, backend-standards, frontend-standards, security-checklist, scale-standards (read only when a product needs that scale), product-sense (business thinking for a new product or large feature), lessons (what was learned across all projects; the repo holds the kit's lessons in `kit.md`, your own notes are never committed), second-check (Antigravity looks at changed screens and answers one narrow question when the lead is stuck; the lead checks its answer). How code is written, proven and corrected is pstack's, not a skill of the kit |
| `claude/templates/` | 6 project templates (one is `DESIGN.md`: a product's look and the founder's corrections of it), and the layout check a project copies in: it measures a screen at phone and laptop width and frames what is out of line |
| `claude/git-hooks/` | 2 git hooks: commit-msg, pre-commit |
| `plugins.txt` | Every plugin, and whether it is on or off |
| `refs.txt` | 4 reference repos kept in `~/.claude/vendor` |
| `skills.txt` | Skills pulled from their own GitHub repo (`/myoffice`: live view of all agents; `agent-reach`: read-only search and reading on YouTube, Bilibili, Reddit, X, Xiaohongshu and other platforms) |
| `.claude-plugin/marketplace.json` | This repo as a plugin marketplace (the blast-radius plugin) |
| `update.sh`, `check.mjs` | Update everything to latest, then verify |
| `claude/settings-additions.json`, `settings-merge.mjs` | The kit's settings, and the script that adds the missing ones to `~/.claude/settings.json` |
| `office-proxy.mjs`, `office-remote.cmd` | Private phone access to the office page |
| `docs/STATUS.md` | Project state: done, decisions, benchmark, open issues |
| `CHANGELOG.md` | What changed, one line per change |
| `LICENSE` | MIT: use it, copy it, change it |

## What you need

- Claude Code with a paid Claude plan or an API key.
- Windows or Mac.
- The models the company names. The lead runs on opus. Each staff agent names its own model in the `model:` line of its file in `claude/agents/`: the reviewers run on opus, the release and git staff on sonnet and the site monitor on haiku. If your plan lacks one, change that line. pstack's own roles take their model from `claude/rules/pstack-models.md` (budget `small`: opus at medium or low effort, and one fable seat at low effort in her two review panels); change it by typing `/pstack:setup-pstack`.

The installer changes your machine. Read `install-windows.bat` or `install-mac.command` before you run it. What it does:

- Programs: it installs Claude Code if it is missing, and Node, Git, GitHub CLI, gitleaks, semgrep, osv-scanner, bun, ccusage and uv. On Windows also Python. On Mac also Homebrew if it is missing: its install script is downloaded and run.
- `~/.claude`: `rules`, `agents`, `skills` and `templates` become links into this repo. A folder that is already there is renamed to `<name>.backup` first.
- The handbook goes to `~/.claude/CLAUDE.md`. On Mac a file that is already there is renamed to `CLAUDE.md.backup`. On Windows it is copied to `CLAUDE.md.backup` once, and then replaced at install and on every `bash update.sh`.
- Git, for every repo on the machine: the global hooks path is set to `claude/git-hooks`, so a repo's own `.git/hooks` no longer run unless that repo sets its own hooks path. The `commit-msg` hook removes Claude co-author and "Generated with Claude Code" lines from every commit message; the `pre-commit` hook runs gitleaks. The default branch name becomes `main`, and GitHub CLI becomes git's sign-in helper for GitHub (`gh auth setup-git`). To undo the hooks: `git config --global --unset core.hooksPath`.
- GitHub CLI asks you to sign in (`gh auth login`) if you are not signed in.
- Claude Code: the Playwright MCP server, the Sentry MCP server, every plugin in `plugins.txt`, the built-in plugin `cc-plugin-you-should-know`, the 4 reference repos of `refs.txt` in `~/.claude/vendor`, and the two skills of `skills.txt`: myoffice from its repo, and agent-reach. For agent-reach, the release file named in `skills.txt` (`v1.6.2`) is downloaded from `Panniantong/Agent-Reach` on GitHub, its sha256 is compared with the one in `skills.txt`, and uv installs the program `agent-reach` from it; `agent-reach setup` then installs the tools of its default channels and puts its skill in place. The kit never runs `agent-reach update`, and never adds a channel or a login. What to know before you use it: a web read sends the page's address to `r.jina.ai` or Exa, so do not use it on a private or signed link; and when you add a browser channel yourself and your own browser is connected through the OpenCLI extension, it copies that site's login into its own browser without asking. To remove it: `agent-reach uninstall`, then delete its line in `skills.txt`. Sentry is a connection to `https://mcp.sentry.dev/mcp` that the site-monitor agent uses; nothing is sent until you sign in with your own Sentry account. If you do not use Sentry, remove it: `claude mcp remove sentry -s user`.
- `~/.claude/settings.json`: at install and on every `bash update.sh`, the keys of `claude/settings-additions.json` that your file lacks are added: the lead model (`opus`), ECC GateGuard off, no Claude attribution on commits and pull requests, the ccusage status line, and two permission lists. The first is a short allow list: GitHub's read commands (`gh pr view`, `gh pr checks`, `gh run view`) and the project's own checks, each as one exact command with no arguments (`npm test`, `npm run lint`, `npm run typecheck`, `vendor/bin/phpunit`, `gitleaks dir .`), run without a question. A check with arguments is not on it, because a flag could write any file. Push, merge, delete, deploy and database commands are not on it. The second locks `.env`: Claude's file tools cannot edit `.env`, `.env.local`, `.env.production` or `.env.staging` in any folder, in any permission mode; `.env.example` stays editable. A program that a session runs can still write the file: the lock stops an edit, not a script. If you already have an allow or a deny list, yours is kept and the kit's is not added. A value you set yourself is never changed. A key you delete is added again on the next update: to differ from the kit, set your own value instead of deleting the key. The file as it was before the first change is kept as `settings.json.backup`, unless a file of that name is already there. GateGuard is ECC's check-before-edit gate; the blast-radius plugin is the preview for risky shell commands.
- The guards: the same step adds four entries to the `hooks` section of `~/.claude/settings.json` (`PreToolUse`, `UserPromptSubmit`, `Stop`, `SubagentStop`). Each runs `node <this repo>/claude/hooks/guard.mjs`, in every project on the machine. Hooks of your own stay as they are. The guards are the one thing a later update puts back when you remove them: to work without them, remove the entries after each update. They keep one small file per session in `~/.claude/state/ai-company-guard/`, with file paths and yes/no marks only (never a message, a command or a file's content), and delete it after 14 days. They send nothing anywhere.

## What it costs

You pay for tokens through your Claude plan or API key; the kit itself is free. Measured on 2026-11-17 on small test projects with an opus lead, at API prices, one run each: a small task cost $1.21 to $1.93, a task with a new screen $3.78, and a production sweep of a small library $1.86. Your numbers will differ. The table is in `docs/STATUS.md`.

## Install

1. Install Git, then clone this repo into your home folder:
   `git clone https://github.com/LeongJinZhou/ai-company` (the repo is public; no sign-in is needed to clone it).
   To change the company for yourself, fork it first and clone your fork.
2. Double-click `install-windows.bat` (Windows) or `install-mac.command` (Mac).
3. Restart Claude Code.

The installer prints `OK: ...` when the laptop matches the repo: plugins, reference repos, skills, agents, rules, handbook, settings, the browser connection and the tools, and when this copy is not behind GitHub. Every laptop that prints `OK` has the same company. The one thing no install can set is the model you pick: in the desktop app the model picker overrides the `opus` setting, so choose the model there for each new session.

## Update (any laptop, any time)

    bash update.sh

It pulls this repo, then the latest version of every marketplace, plugin and
reference repo, and checks the result. On Windows run it from Git Bash.
`bash update.sh --check` only checks.

```mermaid
flowchart TD
    R["This repo"] --> I["install-windows.bat<br>install-mac.command<br>update.sh"]
    I --> H["~/.claude<br>CLAUDE.md, rules, agents,<br>skills, templates"]
    P["plugins.txt"] --> PI["plugins installed,<br>on or off"]
    X["refs.txt"] --> V["~/.claude/vendor"]
    S["skills.txt"] --> K["~/.claude/skills"]
    A["settings-additions.json"] --> T["~/.claude/settings.json<br>missing keys added"]
    T --> C
    H -- "CLAUDE.md, agents, rules" --> C["check.mjs prints OK"]
    PI --> C
    V --> C
    K --> C
```

## Plugins

There are 2 core plugins, always on (caveman and pstack), and 16 plugins that are off until a task needs them; one more marketplace is added for on-demand installs. pstack is Lauren Tan's engineering skills from Cursor's plugin repo (MIT): 60 skills and two agents, no hooks and no servers. It is the main way of working here and is used as she wrote it, with all its files, her sub-agents, her review panels and her own setup command. The kit no longer picks which of her files may be followed, and it keeps no fingerprint list of them: `bash update.sh` updates pstack like every other plugin, so its text can change without anyone here reading it first. Three things of the kit still hold inside her skills: the security rules, the list of what only the founder decides (so a message to a real person, a deploy or a push to a public repo waits for a yes), and a stop after three failed tries at one problem. `node check.mjs` fails when her main file or her notes for Claude Code are missing, or when the models file is not in the shape her setup writes.

A plugin that is `on` in `plugins.txt` loads into every session, so the core
is kept small: with five plugins on, a new session loaded about 76,000 tokens
before the first word. The rest are installed but off, so they cost nothing
until needed. Their skill files are still on disk and the lead reads them
when a task matches. `claude/rules/skill-map.md` tells the lead which skill
or plugin fits which kind of task, and how to enable one for a project:

    claude plugin enable <plugin@marketplace> --scope project

To change the set everywhere: edit `plugins.txt`, commit, push, run
`bash update.sh` on each laptop.

Plugins run their own hooks and code on your machine. Only add ones you trust.

## Changing the company

In your own fork: edit files and open a pull request. It is squash-merged, and
`CHANGELOG.md` records each change. Other laptops get it with `bash update.sh`.
`node --test` runs the tests; CI runs them on every push.

## Watching the agents

Type `/myoffice` in Claude Code. A local page opens at `http://localhost:4545`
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
- No secrets, .env files or real data go in this repo. The `pre-commit` hook in `claude/git-hooks/` runs gitleaks on staged changes and blocks the commit if it finds a secret. It does nothing if gitleaks is not installed. It needs gitleaks 8.19 or newer; the installers install gitleaks.

## Licence

MIT, see [LICENSE](LICENSE). The plugins, the reference repos, the myoffice skill and agent-reach are fetched from their own repos when you install, and each keeps its own licence.

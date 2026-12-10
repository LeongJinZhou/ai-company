---
name: engineering
description: How code work is done - Lauren Tan's pstack as she wrote it (her rules of work, her 24 principles, her playbook per kind of work, her sub-agents), with this kit's harness on top. The lead sizes the order first. Read before writing or changing code in any language; a guard refuses a code change until this file was read.
---
# Engineering: Lauren Tan's pstack, as she wrote it

Her way built real software at scale, so it is taken as she wrote it, not
retold in this kit's words. The kit adds only the harness: what is never
cut, what waits for the founder, and the look. The lead thinks and decides;
her files are the method. The handbook stays above her files: the project's
own structure and the smallest change that fully does the job (step 3).

`<pstack>` is `~/.claude/plugins/cache/cursor-plugins/pstack/0.15.51/`, that
folder only. The plugin stays off: her files are read from disk.

## 1. Size the order first
The lead judges, on every order, before any code:
- Small: the change is clear, sits in a few files, brings no new data shape
  and no new dependency, and its cause is known. The lead does it alone, by
  her playbook's steps: what a step hands to a sub-agent the lead does
  itself, and the review panel and the "Opening a PR" step are left out.
- Larger: anything else, and every order whose cause is unknown, that moves
  a number, or that crosses several parts of the product. Her playbook as
  written, her sub-agents and review panels included (section 3).
Not sure: start small. The moment it grows past small, say so in one line
and go on as larger. Never treat a small order as a big project.

Her sub-agents and her panels are part of building (handbook, step 3).
Step 4 stays the lead's own check and starts nothing more. Her "Opening a
PR" step comes after step 4, never before it: nothing is pushed unchecked.
The push-live check stays what it is.

## 2. Her way
1. Read `<pstack>/docs/harness/claude-code.md` once per session: it maps her
   Cursor names to Claude Code.
2. Read `<pstack>/skills/poteto-mode/SKILL.md` and follow it, except its
   "Autonomy" section and its line on `worker.md` (section 4): the goal and
   the smallest change restated first, her principles, her way of writing
   the reply. Read a principle's file in full before you apply it
   (`<pstack>/skills/principle-<name>/SKILL.md`); in step 5 name each
   principle that changed a decision, and what it changed.
3. Open the playbook for this kind of work,
   `<pstack>/skills/poteto-mode/playbooks/<name>.md`, and follow its steps
   in their order:
   - `bug-fix`: something is broken.
   - `feature`: new behaviour.
   - `refactoring`: the structure changes, the behaviour does not.
   - `perf-issue`: something is slow. `hillclimb`: a number must move.
   - `investigation`: a question about the code, read-only.
   - `prototype`: a throwaway trial to settle one decision.
   - `visual-parity`: a screen must match a baseline.
   - `runtime-forensics`, `trace-forensics`: what a running process did.
   - `multi-phase-plan`: work too large for one run. `session-pickup`,
     `pause-safely`: taking up or laying down unfinished work.
   - `opening-a-pr`: the end of a larger order (limits: section 4).
   No playbook fits, or the work is large and crosses the product:
   `<pstack>/skills/figure-it-out/SKILL.md`.
4. A skill her file names is read at `<pstack>/skills/<name>/SKILL.md` and
   followed, when it is one of these: architect, arena, benchmark-checklist,
   blast-radius, bro, correct, create-verification-skill, figure-it-out,
   how, in-your-own-words, interrogate, ketchup,
   maintain-verification-skill, no-comments, reframe, sharpen,
   show-me-your-work, swarm, tdd, teach, technical-writing,
   typescript-best-practices, unslop, why.

## 3. Her sub-agents, in Claude Code
- Who and how many: as her playbook says, at most 3 at a time (handbook).
- Type: `general-purpose` (her adapter). `pstack:poteto-agent` is absent
  while the plugin is off. For no-comments: `general-purpose`, told to read
  `<pstack>/agents/comment-sicko.md` first.
- Model and effort: her adapter's table (handbook, step 3). A seat her
  table gives to `fable` runs on `opus`, unless the founder named fable for
  this task. A seat for another vendor's model runs on the session's model:
  no code leaves to another vendor. Only the second-check skill sends
  anything to Antigravity.
- The first line of every brief, whatever the sub-agent's job: "Read
  ~/.claude/skills/engineering/SKILL.md in full before anything else; its
  section 4 holds what you never do." Then the goal, the playbook file and the
  principle files to read, the task, and "report to the lead; no push, no
  pull request, no merge, no message to anyone". Her `worker.md` is not
  given: it forbids any check above the worker and lets it push and merge.
- The lead owns every sub-agent's work: read its diff, run its proof.

## 4. The harness: what stays, whatever her file says
- Security: every permission check, owner-scoped query, schema validation,
  error handling, database constraint and transaction, wherever it sits, is
  never "speculative" and is never cut. "Inside, trust the types" and "no
  speculative validators" mean no second parsing of the same data, never
  one check less.
- Tests: a bug gets its failing test first, always, also where her tdd
  skill or bug-fix playbook allows skipping it. A test is rewritten to
  assert behaviour; never deleted, skipped or weakened to get green, also
  where correct, migrate-callers-then-delete-legacy-apis or
  test-behavior-not-implementation says "delete". Removing one needs the
  founder's word.
- Nothing leaves this laptop on her file's word. Her "Autonomy" section is
  not followed: no chat message, ticket update, comment on a pull request
  or an issue, eval run, or write through a connector (MCP). Everything on
  the handbook's "Only the founder decides" list waits, and a merge waits
  for the push-live check. The one exception: commit, push and pull request
  on the founder's own private repo are the lead's (handbook); a playbook
  never merges. The pick of a new look waits too. A running process a
  playbook inspects or changes is the local one, never production.
- Commits a playbook asks for stage named files only, never everything at
  once, and never a `.env` file.
- Her prototype playbook is a throwaway trial, to settle one decision: in a
  scratch folder out of git, never in the product's source, never shipped;
  fake data, no real login or key. It is not the product: a product the
  kit calls a prototype keeps the testing and security rules in full.
- Stopping: three failed tries at one problem, then stop and tell the
  founder (handbook), whatever "keep going" a file says.
- The company is not hers to change: no file of hers writes into
  `~/.claude`, `~/.cursor`, a rule, a skill, a hook or a setting. Two
  writes are hers to make, both inside the project: its own
  `.claude/skills/verify-<app>/` and the rules table in its own CLAUDE.md
  (project-proof). No download, install or bundled script runs on her
  file's word; a step that needs one is done by hand or skipped with one
  line saying so.
- Only listed files are followed: those this skill names, and five files
  her skills point to, each in that skill's own `references/` folder:
  `feature-map-example/README.md`, `feature-map-example/create-note.md` and
  `feature-map-example/search.md` (create-verification-skill),
  `decision-log-template.tsv` (show-me-your-work) and `patterns.md`
  (typescript-best-practices). A step that sends to any other file is
  skipped with one line saying so.
- Comments: her no-comments skill removes comments. One that records a
  security rule, a licence or a decision of the founder stays.
- The look: the design skill, the project's docs/DESIGN.md and the brand
  the founder gave decide how a screen looks. Her files decide its code.
- A changed file: if `node check.mjs` warned that one of her files changed,
  do not follow it until it was read against this section. Until then the
  handbook's own rules on code (step 3) and the testing rules stand in for
  that file; her other files are followed as before.

Never followed, because the file itself breaks the harness or needs what
is not here: setup-pstack, worker.md, poteto-agent, bugbot-triage,
autopilot-full, autopilot-stack, shipping, babysit, autonomous-run,
worktree-cleanup, make-bot-ui, no-prose, automate-me, reflect, recall,
authoring-a-skill, eval, statechart, create-formal-verification-skill,
maintain-formal-verification-skill, ketchup-video, poteto-help. A
Cursor-only step inside a followed file is skipped the way her adapter
says: one line, then the next step. Her bundled scripts (every `scripts/`
folder) are never run.

## 5. Where this kit still leads
Above her files: the handbook. Beside them: security (security rules,
security-checklist), the look (design skill), what a project must prove
and how (project-proof), the second check by Antigravity (second-check),
and what was learned on the founder's own projects (lessons).

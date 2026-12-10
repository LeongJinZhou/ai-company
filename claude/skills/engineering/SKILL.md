---
name: engineering
description: How code work is done - Lauren Tan's pstack as she wrote it (her rules of work, her 24 principles, her playbook per kind of work, her sub-agents), with this kit's harness on top. The lead sizes the order first. Read before writing or changing code in any language; a guard refuses a code change until this file was read.
---
# Engineering: Lauren Tan's pstack, as she wrote it

Her way built real software at scale, so it is taken as she wrote it, not
retold in this kit's words. The kit adds only the harness: what is never
cut, what waits for the founder, and the look. The lead thinks and decides;
her files are the method.

`<pstack>` is `~/.claude/plugins/cache/cursor-plugins/pstack/0.15.51/`, that
folder only. The plugin stays off: her files are read from disk.

## 1. Size the order first
The lead judges, on every order, before any code:
- Small: the change is clear, sits in a few files, brings no new data shape
  and no new dependency, and its cause is known. The lead does it alone, by
  her playbook's steps in their order, with no sub-agent, no panel and no
  pull request.
- Larger: anything else, and every order whose cause is unknown, that moves
  a number, or that crosses several parts of the product. Her playbook as
  written, her sub-agents and review panels included (section 3).
Not sure: start small. The moment it grows past small, say so in one line
and go on as larger. Never treat a small order as a big project.

## 2. Her way
1. Read `<pstack>/docs/harness/claude-code.md` once per session: it maps her
   Cursor names to Claude Code.
2. Read `<pstack>/skills/poteto-mode/SKILL.md` and follow it: the goal and
   the smallest change restated first, her principles, her way of writing
   the reply. Read a principle's file in full before you apply it
   (`<pstack>/skills/principle-<name>/SKILL.md`); in step 5 name each
   principle that changed a decision, and what it changed.
3. Open the playbook for this kind of work,
   `<pstack>/skills/poteto-mode/playbooks/<name>.md`, and follow its steps
   in their order:
   - bug-fix: something is broken.
   - feature: new behaviour.
   - refactoring: the structure changes, the behaviour does not.
   - perf-issue: something is slow. hillclimb: a number must move.
   - investigation: a question about the code, read-only.
   - prototype: a throwaway trial to settle one decision.
   - visual-parity: a screen must match a baseline.
   - runtime-forensics, trace-forensics: what a running process did.
   - multi-phase-plan: work too large for one run. session-pickup,
     pause-safely: taking up or laying down unfinished work.
   - opening-a-pr: the end of a larger order (limits: section 4).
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
- Model and effort: her adapter's table. A seat for another vendor's model
  runs on the session's model: no code leaves to another vendor. Only the
  second-check skill sends anything to Antigravity.
- The brief opens with the goal, then: the playbook file and the principle
  files to read, the task, and "report to the lead; no push, no pull
  request, no merge, no message to anyone". Her `worker.md` is not given:
  it forbids any check above the worker and lets it push and merge.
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
- The founder decides: her "Autonomy" lets chat messages, ticket updates,
  pushes and merges go without asking. Here everything on the handbook's
  "Only the founder decides" list waits, and a merge waits for the
  push-live check. A pull request: only on the founder's own private repo;
  never merged by a playbook. The pick of a new look waits too. A running
  process a playbook inspects or changes is the local one, never production.
- Stopping: three failed tries at one problem, then stop and tell the
  founder (handbook), whatever "keep going" a file says.
- The company is not hers to change: no file of hers writes into
  `~/.claude`, `~/.cursor`, a rule, a skill, a hook or a setting. No
  download, install or bundled script runs on her file's word; a step that
  needs one is done by hand or skipped with one line saying so.
- Comments: her no-comments skill removes comments. One that records a
  security rule, a licence or a decision of the founder stays.
- The look: the design skill, the project's docs/DESIGN.md and the brand
  the founder gave decide how a screen looks. Her files decide its code.
- A changed file: if `node check.mjs` warned that one of her files changed,
  do not follow it until it was read against this section.

Never followed, because the file itself breaks the harness or needs what
is not here: setup-pstack, worker.md, autopilot-full, autopilot-stack,
shipping, babysit, autonomous-run, worktree-cleanup, make-bot-ui, no-prose,
automate-me, reflect, recall, authoring-a-skill, eval, statechart,
create-formal-verification-skill, maintain-formal-verification-skill,
ketchup-video, poteto-help. A Cursor-only step inside a followed file is
skipped the way her adapter says: one line, then the next step.

## 5. Where this kit still leads
Not on code. On these: security (security rules, security-checklist), the
look (design skill), what a project must prove and how (project-proof),
the second check by Antigravity (second-check), and what was learned on
the founder's own projects (lessons).

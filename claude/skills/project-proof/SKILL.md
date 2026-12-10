---
name: project-proof
description: How a project proves its own features and stops repeating mistakes - a verification skill with a feature map, a check for every mistake made twice, a bug reproduced before it is fixed. The method is Lauren Tan's (pstack), inside this kit's rules. Use when a project has no scripted way to prove its features, before and after every change in a project that has a verify skill, in the push-live check, when the same kind of mistake comes a second time, and for every bug.
---
# Project proof

A written rule does not hold; a check does. Counted over the first
founder's messages, the most frequent corrections were things already
written as rules. The method here is Lauren Tan's (pstack), followed as she
wrote it; the engineering skill says how her files are read, how an order
is sized, and the harness that stays on top (its section 4). This file adds
what a project of the founder's needs around her three files.

## 1. Every project can prove its features
A project gets one skill of its own, `.claude/skills/verify-<app>/`, in git:
- `SKILL.md`: how to start the app for a check and tell it is ready, a
  "doctor" check before driving, how to drive it like a user, what proof to
  capture and where, how to clean up without deleting the proof.
- `features/`: a README index and one short file per feature a user can
  reach: what it is, how a user gets to it, how to drive it, what end state
  proves it works, what usually goes wrong.

Make it with her `create-verification-skill`, as written, and keep it true
with her `maintain-verification-skill` (both: `<pstack>/skills/`; if `node
check.mjs` warned that one changed, do not follow it: this section alone is
enough), inside these limits:
- It uses the project's own Playwright setup and layout check. It does not
  replace the saved browser test of a feature or the layout check: it is
  the map of what they must cover, and of how each feature is reached.
- The local dev server only, with fake seed data and test accounts. Never
  production, never real people's data. A login comes from `.env`, never
  written into the skill or a feature file.
- Proof (traces, recordings, screenshots) stays out of git: its folder is
  in `.gitignore`. A trace can hold the login that was typed.
- Start with the 3 to 5 main features. Run the new skill once, end to end,
  on one feature, before it is called done.
- The new skill holds only how to start, drive and prove this app. No rule
  on models, sub-agents, asking, commits or pull requests goes into it: a
  later session loads it without this file. Read it once more for that.
- Its `description` says: use before and after any change of this app. The
  first line of its text, after the frontmatter, says: "How to use this
  map: the kit's project-proof skill, section 1." Those two lines bring a
  later session to it, and to the rules below.

When: an adopted project, at once; a new project, when its first feature
runs (new-project skill).

After that, every change:
- Before: open the feature files the change touches.
- After: drive those features (success, cancel, error, empty, and still
  there after a reload) and show the proof in step 5.
- The feature file changes in the same commit as the feature. A new
  feature gets its file.

Push-live check: the whole README index is walked once, top to bottom.
Features that share one test database are driven one after the other: two
drivers on one database spoil each other's data. A feature that cannot be
reached is named with the reason, never passed. Never weaken a journey to
make it pass.

## 2. A mistake made twice becomes a check
After the lesson is written (handbook, "The company learns"), and only for
the mistake at hand: her `correct` skill, as written
(`<pstack>/skills/correct/SKILL.md`). It changes the project so the mistake
cannot happen again: structure first, then types, then a lint or CI check
whose error names the fix, then a test; a written rule only for a judgment
call no check can hold. Around it:
- It adds checks only: never delete, skip or weaken a test or a lint rule,
  also where her file says "delete" (engineering skill, section 4).
- Prove the new check fails on the real past mistake, then passes on the
  fix.
- Her table of rules and what enforces each goes in the project's own
  CLAUDE.md, never in the company's handbook.
- A mistake in the way of working (a command, a skipped step), not in the
  project's code: a `block:` rule line under its lesson (handbook).

## 3. A bug is reproduced before it is fixed
Her bug-fix playbook, sized by the engineering skill (section 1): reproduce
on the surface where it was seen, find the cause by halving, fix at the
first place things went wrong, prove it on the same surface. Around it:
- The failing test first, always (testing rules), also where her file
  allows skipping it.
- Reproduce with the project's verify skill. Logging added to find the bug
  never holds a secret or personal data, and is removed after.
- A bug that survives one fix: the hard-bug row of the skill map.

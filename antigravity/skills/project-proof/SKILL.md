---
name: project-proof
description: How a project proves its own features and stops repeating mistakes - a verification skill with a feature map, a check for every mistake made twice, a bug reproduced before it is fixed. The method is Lauren Tan's (pstack), inside this kit's rules. Use when a project has no scripted way to prove its features, before and after every change in a project that has a verify skill, in the push-live check, when the same kind of mistake comes a second time, and for every bug.
---
# Project proof

A written rule does not hold; a check does. Counted over the first
founder's messages, the most frequent corrections were things already
written as rules. The method here is Lauren Tan's (pstack, installed off:
skill map), and it leads; the engineering skill holds the rest of her way.
Her files assume an engineer, sub-agents and a pull request for each step,
so this file says in what form the kit takes it. On security, tests, cost
and what only the founder decides, this file and the handbook win.

## 1. Every project can prove its features
A project gets one skill of its own, `.agents/skills/verify-<app>/`, in git
(pstack's file writes `.cursor/skills/`: in Antigravity it is this folder):
- `SKILL.md`: how to start the app for a check and tell it is ready, a
  "doctor" check before driving, how to drive it like a user, what proof to
  capture and where, how to clean up without deleting the proof.
- `features/`: a README index and one short file per feature a user can
  reach: what it is, how a user gets to it, how to drive it, what end state
  proves it works, what usually goes wrong.

Make it with pstack's `create-verification-skill`, sections 1 to 4 only
(its file: skill map; if `node check.mjs` warned that the file changed, do
not follow it: this section alone is enough), inside these limits:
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

Push-live check: the lead walks the whole README index once, top to bottom,
one feature after the other on one running app (two drivers on one test
database spoil each other's data). A feature that cannot be reached is
named with the reason, never passed. Never weaken a journey to make it
pass.

## 2. A mistake made twice becomes a check
After the lesson is written (handbook, "The company learns"), and only for
the mistake at hand, change the project so it cannot happen again. Take the
highest step that works:
1. Structure: one supported way to do the thing; remove the old way and the
   dead code a later session would copy.
2. Types: the wrong state cannot be written.
3. A lint or CI check whose error names the file or function to use instead.
4. A test of the behaviour.
5. A written rule, only for a judgment call that no check can hold:
   nothing fails when it is skipped, so make it prominent and add the
   example of the failure.

A mistake in the way of working (a command, a skipped step), not in the
project's code: a `block:` rule line under its lesson (handbook).

For steps 1 to 4: prove the new check fails on the real past mistake, then
passes on the fix. It adds checks only: never delete, skip or weaken a test
or a lint rule.
Keep a short table in the project's GEMINI.md: each rule, and what enforces
it. A rule with nothing behind it is the next one to encode.

## 3. A bug is reproduced before it is fixed
1. Reproduce it yourself, on the surface where it was seen (the screen, the
   command, the endpoint), with the project's verify skill. Not reproduced
   means not understood: narrow the conditions or add logging until it shows
   (never log a secret or personal data; remove the logging after).
2. Find the cause by halving: list what could cause it, take the test that
   rules out the most, look at what the running code does. No guessing.
3. The failing test first, always (testing rules). Then the smallest fix the
   evidence supports, at the first place things went wrong. A guard around
   the symptom is not a fix.
4. Prove it on the same surface: the reproduction from step 1 now passes. A
   unit test alone is not that proof.

The lead does this itself: no hand-off of the fix, no pull request per bug.
A bug that survives one fix: the hard-bug row of the skill map.

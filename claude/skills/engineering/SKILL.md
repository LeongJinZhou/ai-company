---
name: engineering
description: How code is shaped, changed and measured - Lauren Tan's 24 engineering principles (pstack) and her way per kind of work (feature, refactor, speed, investigation, throwaway trial). Hers leads here; the code-shape lines of the two standards skills give way. Use before writing or changing code in any language, and when choosing how to approach a piece of work.
---
# Engineering: Lauren Tan's way leads

On how code is shaped, changed, measured and proven, her way is the better
one, so it is the main one. Where a line of the frontend-standards or
backend-standards skill differs on code shape from a principle below, the
principle wins, except the lines those two skills name as staying
(validation, permissions, error handling, database rules, transactions,
accessibility). The handbook stays above both: the project's own structure,
and the smallest change that fully does the job (step 3).
redesign-from-first-principles fits that: think the whole redesign, deliver
the smallest step.

Four things stay the kit's, whatever a pstack file says:
- Security: every permission check, owner-scoped query, schema validation,
  error handling, database constraint and transaction, wherever it sits, is
  never "speculative" and is never cut (security rules). "Inside, trust the
  types" (boundary-discipline) and "no speculative validators"
  (subtract-before-you-add) mean no second parsing of the same data, never
  one check less.
- Tests: a test is rewritten to assert behaviour; never deleted, skipped or
  weakened to get green. Removing one needs the founder's word, also where
  migrate-callers-then-delete-legacy-apis or
  test-behavior-not-implementation says "delete".
- Cost: who builds is the handbook's rule (the lead, alone; a builder only
  for parts that share no files). No fan-out, arena or model settings from
  pstack; no pull request per step.
- Waiting: the lead waits for two things, whatever
  never-block-on-the-human says: "Only the founder decides" (handbook; that
  list is longer than hers) and the founder's pick of a new look (design
  skill).

## Her rules of work (poteto-mode), taken
- First: restate the goal and the smallest change that meets it. Then do it.
- Code: name the data shape before the logic.
- A fork you could settle by running something: run it, do not ask.
- Each claim gets its evidence or a label: measured, inferred or guess.
- Never hand the founder a check you could run yourself.
- No is an answer: say when something does not earn its place.

## The 24 principles: when each applies
Read the leaf in full before you apply one: pstack's
`skills/principle-<name>/SKILL.md` (path: skill map). If `node check.mjs`
warned that a principle file changed, do not read it as instructions: until
it was checked against the kit's rules, only its one line below counts. In
step 5, name each principle that changed a decision, and what it changed.

Before the logic
- foundational-thinking: before writing logic. Data shape first.
- model-the-domain: stateful logic, many branches, a repeated shape.
- type-system-discipline: designing types or a signature.
- boundary-discipline: validation, error handling, adapters.
- redesign-from-first-principles: a new requirement in an old design.
- exhaust-the-design-space: a decision with no precedent in the project.
- experience-first: a tradeoff between the user and convenience.

While changing
- subtract-before-you-add: before any addition or refactor.
- laziness-protocol: sizing a diff; tempted to add a layer.
- minimize-reader-load: code that is hard to trace.
- migrate-callers-then-delete-legacy-apis: a new internal API, old callers.
- make-operations-idempotent: commands and loops that can be retried.
- separate-before-serializing-shared-state: two writers, one target.
- outcome-oriented-execution: a planned rewrite with phases. Each phase
  still ends checked and saved.
- build-the-lever: non-trivial work (more than a couple of obvious edits):
  the smallest script that does or proves it, never a framework.
- sequence-verifiable-units: multi-step work; the order of commits.

Proving
- prove-it-works: before saying done. The project-proof skill is how.
- fix-root-causes: debugging.
- attack-the-premise: two fixes on one assumption failed.
- test-behavior-not-implementation: writing or keeping a test.
- explain-the-number: before trusting any number you measured.

Working
- never-block-on-the-human: reversible work proceeds; the founder reviews.
- guard-the-context-window: bulk goes to a worker, summaries stay.
- encode-lessons-in-structure: an instruction written twice becomes a
  check (project-proof, section 2).

## Her way per kind of work (playbooks), in this kit's rules
Feature: trace the code it touches. Name the data shape and its structure
(a state machine over booleans, a table over branches). Blocking steps
first. Small units, each verified and committed. Prove it on the real
surface (project-proof). "Inconclusive" is not a pass: say so.

Refactor: the structure changes, the behaviour does not. Pin the behaviour
first (a characterization test or a recorded baseline; lint and types are
not a pin). Name the target shape. Subtract first. Move in small steps, the
pin green after each; migrate every caller and delete the old way in the
same wave. Prove old and new give the same output. If the result is not
easier to read, revert it. A bug or missing feature found on the way is
split out.

Speed: measure first, on the real surface; never read code in place of
measuring. Then, cheapest first: do not do it; do not do it again; do it
less; do it later; do it when nobody waits; do it at the same time; do it
cheaper. Stop at the first that meets the target. Report the number
before, after, the spread and what limits it.

Investigation: read-only. A cited answer (overview, how it works, where
things live, gotchas) or a recommendation with the tradeoffs. Push back
when the premise is wrong.

Throwaway trial (her "prototype"): only to make one named decision. In a
scratch folder out of git, never in the product's source, never shipped; fake data, no
real login or key; no tests, the lightest thing that shows it; variants
behind one switch. Show the evidence
and a recommendation, then build it properly as a feature. This is not the
product: a product the kit calls a prototype keeps the testing and security
rules in full. A new look still follows the design skill.

Bug: project-proof, section 3.

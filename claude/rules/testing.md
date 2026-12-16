# Testing rules

How tests are written, run and removed while code is built is pstack's: her
tdd skill, her playbooks and her principles. The company adds two things.

## A test is never weakened to get green
Never delete, skip or weaken a test to make it pass. A test her files say to
remove (it tests a deleted API, or how the code is built and not what it
does) may go: name it and the reason in the report.

## Before real users or real data
All three levels, on a clean run, with CI on GitHub green:
- Unit: every function with logic, incl. edge cases and errors.
- Integration: units working together - service + real test database,
  endpoint -> service -> database, permission checks.
- End-to-end: every user story in SPEC.md run through the real product
  (Playwright for screens; a real test database, no mocks of our own code).
Coverage: 80%+ on services and business logic. No padding tests.

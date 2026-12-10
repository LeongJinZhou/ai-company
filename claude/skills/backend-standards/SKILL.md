---
name: backend-standards
description: Backend architecture, logic, testing and performance standards. Use when designing, building or testing server code.
---
How code is shaped comes first: the engineering skill. Where a line below
differs from it on code shape, it wins. Except every line on validation,
permissions, error handling, database rules and transactions: those stay.

Structure
- Route -> validation -> service (business rules) -> data access.
  Business logic never lives in route handlers or the UI.
- Follow docs/API.md exactly when the project has one. One error shape:
  { error: { code, message } } with correct HTTP status codes.
Data
- Schema changes only through migrations.
- The database enforces rules too: NOT NULL, UNIQUE, foreign keys.
- Multi-step writes run in one transaction.
- Indexes on foreign keys and on filter/sort columns.
- Several organisations or many users: the scale-standards skill.
Testing
- Test first. Every business rule has unit tests with edge cases.
- Integration tests run against a real test database.
- Every endpoint tested for 200, 400, 401, 403 and 404.
- 80%+ coverage on services; no padding tests.
Performance
- Paginate lists. No N+1 queries. Select only needed columns.
- Cache read-heavy data and move heavy work to background jobs when a
  measurement or docs/SPEC.md calls for it, not before.
Other
- No magic numbers: rules like "30 minutes" live in settings.
- Times in UTC from the server clock. Repeatable actions idempotent.

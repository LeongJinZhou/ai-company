---
name: frontend-standards
description: Frontend logic, quality, accessibility and performance standards. Use when building or reviewing screens.
---
How code is shaped comes first: the engineering skill. Where a line below
differs from it on code shape, it wins. Except every line on validation,
permissions, error handling and accessibility: those stay. The look stays
the design skill's.

Logic
- One API client. Server data through a query library with loading,
  error and empty states on every screen.
- Form validation uses the same schema as the server (client checks
  are for convenience only).
- Hide actions the role can't do (for looks; the server decides).
Quality
- The look comes first: the design skill and the project's docs/DESIGN.md.
- Small components, one design system, shared design tokens.
- Mobile-first: works on a phone screen first.
- WCAG 2.2 AA: labels on inputs, full keyboard use, visible focus,
  enough colour contrast.
Layout
- Spacing only from the project's spacing tokens, never a raw number. A
  project with no tokens gets a scale first (0.25rem steps), then screens.
- Parts in one column share a left edge; boxes in one column also a right
  edge. Parts in one row share a height: a field and its button are the
  same height. Parts of clearly different size share a centre line.
- One gap between parts of the same kind. Use `gap` on the container, not a
  margin on each child. A bigger gap means a new group, never an accident.
- One page gutter per screen width, the same on every screen.
- Nothing wider than the screen at 320px. Never a fixed width or height
  around text: long words, long names and a bigger font must still fit.
- Tap targets at least 24px, 44px on a phone where there is room.
- Run the layout check before showing a screen. It is
  `~/.gemini/config/templates/layout-check.mjs`; copy it to
  `e2e/support/layout-check.mjs` once. In the feature's browser test:
  `expect(await layoutProblems(page)).toEqual([])`. For a quick look:
  `node e2e/support/layout-check.mjs <url>`, which saves a picture at
  phone and laptop width with every finding framed. `--tokens` lists new
  raw spacing values in the diff. Fix every defect; read the notes.
- The check finds slips, not taste. Look at both pictures too: reading
  order, grouping, rhythm.
Testing
- A Playwright test for every user story the screen serves.
Safety
- No secrets or personal data in localStorage, URLs or console logs.
Performance
- Split code per page, optimise images, aim for LCP under 2.5s.

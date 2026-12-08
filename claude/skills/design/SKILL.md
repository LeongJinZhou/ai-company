---
name: design
description: How a screen gets a look of its own and feels finished - direction before code, type, colour, space, motion, every state, and the look with your own eyes. Read before the first change to any screen; a guard refuses the change until this file was read.
---
# Design (every screen)

Read the project's docs/DESIGN.md too, when it has one: this product's look
and every correction of the look the founder gave. It wins over this file.

## 0. The skills a screen is built with
Read these before the first change; a guard refuses the change until you
have. Both are on this laptop while their plugins are off: Glob the path.
- Every screen: Anthropic's frontend-design (direction, typefaces, wording):
  `~/.claude/plugins/cache/claude-plugins-official/frontend-design/*/skills/frontend-design/SKILL.md`
- A public page (landing, company, product, shop, portfolio): taste-skill
  too, for its rules; its own section 4 (the run) only on the founder's word.
  `~/.claude/plugins/cache/taste-skill/taste-skill/*/skills/taste-skill/SKILL.md`
- A screen behind a login (form, table, dashboard): no taste-skill.
- docs/DESIGN.md names the product's skills on its line "Built with:"; a
  public page adds `taste-skill` there before its first screen.
When they disagree: the founder's corrections in docs/DESIGN.md, then its
direction, then taste-skill, then frontend-design, then this file. Icons
stay drawn; a known product's logo is its real one.

## 1. Direction first, in words, before any code
- Who looks at this screen, on what device, and what is the one thing they
  came to do? That thing is the first and biggest thing on the screen.
- Take the look from the founder's words and the product. A comparison
  ("like a shirt shop", "like a cockpit") is direction, not only content:
  take its layout, density and mood from the thing it names.
- A new look (new product, redesign) starts from something real: the
  founder's link, screenshot, photographs, logo and text; with none, a known
  brand's look from `~/.claude/vendor/awesome-design-md`, named. The founder
  picks it from 2 or 3 rough pictures of the first screen, each a different
  direction. Write the pick into docs/DESIGN.md (`~/.claude/templates/DESIGN.md`)
  before the first screen. Never invent a second look.
- Existing product: open two of its screens first and match them. A feature
  added to an old screen is not done until the whole screen looks like one.

## 2. What makes a screen look generic
frontend-design has the long list. Never, without a reason from the direction:
a purple-to-blue gradient, glass cards, glow; a centred hero over three equal
cards; one font in one weight, sizes one step apart; every box with the same
corner, border and shadow; cards inside cards; emoji as icons, sparkle marks,
filler such as "Welcome back!"; no single first thing to look at.

## 3. Type, colour, space
- Type: at most two families. A real scale (12, 14, 16, 20, 28, 40):
  headings clearly bigger and tighter; body 16px, line height 1.5, lines of
  45 to 75 characters.
- Colour: one family of neutrals, tinted toward the accent; one accent, used
  only for the main action and the current state; red, amber and green only
  for status. Text contrast 4.5:1. A dark theme is designed, not inverted.
- Space: one scale, as tokens. Related things close, groups far apart.
  Everything sits on a shared edge. Room around what matters; density where
  people compare (tables, lists).
- One main action per view, clearly the strongest. A destructive action is
  never the default.

## 4. Motion
The founder has asked for motion more than once: a still product feels unfinished.
- Where something changes: opening and closing, an item arriving or leaving,
  success, a number changing, a section entering, a drag. 150 to 250 ms for
  small things, up to 400 ms for big ones; ease-out to enter, ease-in to
  leave. Animate transform and opacity only.
- One moment that belongs to this product, done well. Not sprinkles.
- None on login, forms and settings beyond hover, press and focus. Honour
  `prefers-reduced-motion`.
- Every control answers at once: hover, pressed, focus-visible, disabled,
  loading.

## 5. Finished means every state
Empty (says what to do next), loading (in the final layout, nothing jumps),
error (what happened and what to do), success, long text, many items, no
items, a phone at 320px and a laptop. Content that looks real, never lorem
ipsum.

## 6. Look before you show
Run the layout check, open the phone picture and the laptop picture, and ask:
- What do I see first? Is it the thing the user came for?
- Is anything a few pixels off its edge, cut off, crowded or floating alone?
- With eyes half closed: clear groups, or one grey wall?
- Would the founder call it generic or AI-made? Then back to section 2.
Fix, then look again. When the founder corrects the look, write the
correction into docs/DESIGN.md first, then fix it.

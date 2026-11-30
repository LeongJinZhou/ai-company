// Tests for the layout check that projects copy from antigravity/templates/layout-check.mjs.
// The rules are tested on plain numbers, without a browser. The two fixture pages are run in a
// real browser when Playwright can be found: set LAYOUT_CHECK_PLAYWRIGHT_FROM to a project folder
// that has @playwright/test installed. The kit itself has no browser, so on GitHub that test is skipped.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { analyse, collect, hasSpacingTokens, rawSpacing, startedDirectly, WIDTHS } from './antigravity/templates/layout-check.mjs';

// A page of parts: each part is { x, y, w, h } plus what the rule under test needs.
const page = (width, parts, scrollWidth = width) => ({
  width, scrollWidth,
  boxes: parts.map((part, i) => ({ i, parent: -1, name: `part${i}`, sig: 'DIV', flow: true, floats: false, scrollsX: false, hidesX: false, hidesY: false, control: false, inline: false, text: false, painted: false, clipped: '', coveredBy: '', ...part })),
});
const rules = (snapshot, level = 'defect') => analyse(snapshot).filter((f) => f.level === level).map((f) => f.rule);

test('a tidy column of parts has no finding', () => {
  const tidy = page(375, [{ x: 16, y: 0, w: 343, h: 40 }, { x: 16, y: 56, w: 343, h: 40 }, { x: 16, y: 112, w: 343, h: 40 }]);
  assert.deepEqual(analyse(tidy), []);
});

test('a page wider than the screen, and the part that makes it so', () => {
  const wide = page(375, [{ x: 16, y: 0, w: 343, h: 40 }, { x: 16, y: 56, w: 900, h: 40 }], 932);
  assert.deepEqual(rules(wide), ['sideways-scroll', 'sticks-out']);
  assert.match(analyse(wide)[1].text, /part1: sticks out 541 px past the right edge of the screen/);
  // Inside a part that scrolls sideways on purpose (a wide table), nothing sticks out.
  assert.deepEqual(rules(page(375, [{ x: 16, y: 0, w: 900, h: 40, scrollsX: true }])), []);
  // What a container cuts off is not seen: a wide picture inside a frame that hides its overflow.
  assert.deepEqual(rules(page(375, [{ x: 16, y: 0, w: 900, h: 40, seenLeft: 16, seenRight: 359 }])), []);
  // A part parked fully off the screen, such as a closed side menu, is hidden on purpose.
  assert.deepEqual(rules(page(375, [{ x: -300, y: 0, w: 280, h: 600 }])), []);
  // Partly off the left edge is a defect.
  assert.match(analyse(page(375, [{ x: -12, y: 0, w: 200, h: 40 }]))[0].text, /sticks out 12 px past the left edge/);
  // Only the outermost part is reported, not everything inside it.
  const nested = page(375, [{ x: 0, y: 0, w: 500, h: 40 }, { x: 0, y: 0, w: 500, h: 20, parent: 0 }]);
  assert.deepEqual(rules(nested), ['sticks-out']);
});

test('a part that sticks out of the box around it', () => {
  const card = { x: 16, y: 0, w: 200, h: 80, painted: true };
  assert.deepEqual(rules(page(1280, [card, { x: 32, y: 16, w: 240, h: 20, parent: 0 }])), ['out-of-box']);
  assert.deepEqual(rules(page(1280, [card, { x: 32, y: 16, w: 160, h: 20, parent: 0 }])), []);
  // A frame that hides its overflow crops a wide picture on purpose: nothing escapes it.
  assert.deepEqual(rules(page(1280, [{ ...card, hidesX: true }, { x: 16, y: 0, w: 1600, h: 80, parent: 0, seenLeft: 16, seenRight: 216 }])), []);
  assert.deepEqual(rules(page(1280, [{ ...card, hidesY: true }, { x: 32, y: 16, w: 160, h: 200, parent: 0 }])), []);
  // Hiding one direction does not excuse the other.
  assert.deepEqual(rules(page(1280, [{ ...card, hidesX: true }, { x: 32, y: 16, w: 160, h: 200, parent: 0 }])), ['out-of-box']);
  // A badge placed on a corner on purpose is not in the normal flow.
  assert.deepEqual(rules(page(1280, [card, { x: 200, y: -8, w: 24, h: 24, parent: 0, flow: false }])), []);
});

test('covered parts, cut-off text and small tap targets', () => {
  assert.deepEqual(rules(page(1280, [{ x: 16, y: 0, w: 200, h: 44, control: true, coveredBy: 'div.badge' }])), ['covered']);
  assert.deepEqual(rules(page(1280, [{ x: 16, y: 0, w: 150, h: 24, text: true, clipped: 'cut' }])), ['cut-text']);
  // Shortened with "..." is often meant: a note, not a defect.
  const shortened = page(1280, [{ x: 16, y: 0, w: 150, h: 24, text: true, clipped: 'shortened' }]);
  assert.deepEqual(rules(shortened), []);
  assert.deepEqual(rules(shortened, 'note'), ['cut-text']);
  const button = (size) => page(375, [{ x: 16, y: 0, w: size, h: size, control: true }]);
  assert.deepEqual(rules(button(16)), ['small-target']);
  assert.deepEqual(rules(button(30)), []);
  assert.deepEqual(rules(button(30), 'note'), ['small-target']);
  assert.deepEqual(analyse(button(44)), []);
  // A link inside a sentence is exempt, and on a laptop the size is not checked.
  assert.deepEqual(analyse(page(375, [{ x: 16, y: 0, w: 40, h: 18, control: true, inline: true }])), []);
  assert.deepEqual(analyse({ ...button(16), width: 1280, scrollWidth: 1280 }), []);
});

test('edges that miss each other by a few pixels', () => {
  // One part 3 px to the right: reported once, not once for it and once for the part after it.
  const column = page(375, [{ x: 16, y: 0, w: 343, h: 30 }, { x: 19, y: 40, w: 340, h: 30 }, { x: 16, y: 80, w: 343, h: 30 }]);
  const found = analyse(column);
  assert.deepEqual(found.map((f) => f.rule), ['near-miss-edge']);
  assert.match(found[0].text, /^part1: left edge is 3 px off from part0 in the same column$/);
  // A clear indent is meant, and half a pixel is rounding.
  assert.deepEqual(analyse(page(375, [{ x: 16, y: 0, w: 343, h: 30 }, { x: 40, y: 40, w: 319, h: 30 }])), []);
  assert.deepEqual(analyse(page(375, [{ x: 16, y: 0, w: 343, h: 30 }, { x: 16.5, y: 40, w: 343, h: 30 }])), []);
  // A field and a button side by side with 3 px between their heights.
  const row = page(375, [{ x: 16, y: 0, w: 258, h: 40, painted: true }, { x: 286, y: 0, w: 73, h: 37, painted: true }]);
  assert.match(analyse(row)[0].text, /^part1: is 3 px shorter than part0 beside it$/);
  // The same height, but one sits 2 px lower.
  const lower = page(375, [{ x: 16, y: 0, w: 100, h: 40, painted: true }, { x: 128, y: 2, w: 100, h: 40, painted: true }, { x: 240, y: 0, w: 100, h: 40, painted: true }]);
  assert.match(analyse(lower)[0].text, /^part1: top is 2 px off from the others in the same row$/);
  // Boxes in a column whose right edges miss each other.
  const ragged = page(375, [{ x: 16, y: 0, w: 343, h: 30, painted: true }, { x: 16, y: 40, w: 340, h: 30, painted: true }, { x: 16, y: 80, w: 343, h: 30, painted: true }]);
  assert.match(analyse(ragged)[0].text, /^part1: right edge is 3 px off from the other boxes in the same column$/);
  // A row that wraps to the next line starts again: the first part of line two is not compared with the last of line one.
  const wrapped = page(375, [{ x: 16, y: 0, w: 160, h: 40 }, { x: 188, y: 0, w: 160, h: 40 }, { x: 16, y: 52, w: 160, h: 40 }, { x: 188, y: 52, w: 160, h: 40 }]);
  assert.deepEqual(analyse(wrapped), []);
});

test('gaps between parts of the same kind', () => {
  const column = (gaps) => { let y = 0; return page(375, [0, ...gaps].map((gap) => { y += gap; const part = { x: 16, y, w: 343, h: 40 }; y += 40; return part; })); };
  assert.deepEqual(analyse(column([12, 12, 12])), []);
  const found = analyse(column([15, 12, 12]));
  assert.deepEqual(found.map((f) => f.rule), ['uneven-gap']);
  assert.match(found[0].text, /^part1: the gap before it is 15 px; the others in this column are 12 px$/);
  // A much larger gap is a new group, not a slip.
  assert.deepEqual(analyse(column([12, 40, 12])), []);
});

test('new spacing values that bypass the spacing tokens', () => {
  const diff = [
    'diff --git a/web/src/card.css b/web/src/card.css',
    '--- a/web/src/card.css',
    '+++ b/web/src/card.css',
    '@@ -10,0 +11,6 @@ .card {',
    '+  padding: 13px 16px;',
    '+  margin: 0;',
    '+  gap: var(--space-3);',
    '+  border: 1px solid #ddd;',
    '+  margin-top: calc(var(--space-2) + 3px);',
    '+  --space-9: 4rem;',
    '@@ -40 +47 @@ .card {',
    '-  left: 4px;',
    '+  left: 5px;',
    '+++ b/api/src/thing.ts',
    '@@ -1,0 +2 @@',
    "+const style = 'padding: 12px';",
  ].join('\n');
  assert.deepEqual(rawSpacing(diff), [
    { file: 'web/src/card.css', line: 11, text: 'padding: 13px 16px' },
    { file: 'web/src/card.css', line: 15, text: 'margin-top: calc(var(--space-2) + 3px)' },
    { file: 'web/src/card.css', line: 47, text: 'left: 5px' },
  ]);
  // A length is read whole: 2.0rem is 2, not "2." and a zero. Zero in any spelling is no spacing choice.
  const decimals = ['+++ b/a.css', '@@ -1,0 +1,5 @@', '+ padding: 2.0rem;', '+ margin: 0.0rem;', '+ gap: 0px 0;', '+ top: .5em;', '+ left: -4px;'].join('\n');
  assert.deepEqual(rawSpacing(decimals).map((f) => f.text), ['padding: 2.0rem', 'top: .5em', 'left: -4px']);
  assert.equal(hasSpacingTokens(':root { --space-1: 0.25rem; }'), true);
  assert.equal(hasSpacingTokens(':root { --brand: #b91c1c; }'), false);
});

test('the shell form starts through a linked folder, and checks the narrowest phone', () => {
  // ~/.gemini/config/templates is a link into the kit. Started from there, the script path and the
  // module path differ until both are followed to the real file.
  const file = join(import.meta.dirname, 'antigravity', 'templates', 'layout-check.mjs');
  assert.equal(startedDirectly(file, pathToFileURL(file).href), true);
  assert.equal(startedDirectly(join(import.meta.dirname, 'check.mjs'), pathToFileURL(file).href), false);
  assert.equal(startedDirectly(undefined, pathToFileURL(file).href), false);
  // The layout rules say nothing may be wider than the screen at 320px, so that width is checked.
  assert.deepEqual(WIDTHS, [320, 390, 1280]);
});

test('a part is never named by what was typed into it', () => {
  // The names of parts end up in test reports. What a person typed can be a password or their own data.
  assert.doesNotMatch(collect.toString(), /\.value\b/);
});

const from = process.env.LAYOUT_CHECK_PLAYWRIGHT_FROM;
const playwright = from && existsSync(join(from, 'node_modules', '@playwright', 'test'));
test('the fixture pages in a real browser: clean has no defect, broken shows every rule', { skip: !playwright && 'no Playwright here: set LAYOUT_CHECK_PLAYWRIGHT_FROM to a project that has @playwright/test' }, async () => {
  const { chromium } = createRequire(join(from, 'package.json'))('@playwright/test');
  const browser = await chromium.launch();
  try {
    const run = async (file, width) => {
      const context = await browser.newContext({ viewport: { width, height: 800 } });
      const tab = await context.newPage();
      await tab.goto(pathToFileURL(join(import.meta.dirname, 'test-fixtures', 'layout', file)).href);
      await tab.fill('input', 'typed-secret-9431');
      await tab.evaluate(() => scrollTo(0, 120));
      const snapshot = await tab.evaluate(collect);
      // What was typed into a field is not in any name, and the page is back where it was.
      assert.ok(!JSON.stringify(snapshot).includes('typed-secret-9431'), 'a typed value is in the names');
      assert.equal(await tab.evaluate(() => scrollY), Math.min(120, await tab.evaluate(() => document.documentElement.scrollHeight - innerHeight)));
      await context.close();
      return analyse(snapshot);
    };
    for (const width of WIDTHS) assert.deepEqual(await run('clean.html', width), [], `clean page at ${width} px`);
    const phone = await run('broken.html', 375);
    const seen = new Set(phone.filter((f) => f.level === 'defect').map((f) => f.rule));
    for (const rule of ['sideways-scroll', 'sticks-out', 'covered', 'cut-text', 'small-target', 'near-miss-edge', 'uneven-gap']) assert.ok(seen.has(rule), `${rule} was not found on the broken page`);
    // Text under a solid colour is covered, also when the colour's last channel is 0 (rgb(255, 255, 0)).
    assert.ok(phone.some((f) => f.rule === 'covered' && /^p "Bring your student card/.test(f.text)), 'text under solid yellow was not reported');
    // A paragraph whose second line is hidden by the fixed-height frame around it.
    assert.ok(phone.some((f) => f.rule === 'cut-text' && /^p "First line of a notice/.test(f.text)), 'text cut by the frame around it was not reported');
    // The paragraph that is 3 px off is reported once; the list below it is not blamed for it.
    assert.equal(phone.filter((f) => /left edge/.test(f.text)).length, 1);
    // On a laptop the wide line fits its card again, and tap size is not checked.
    const laptop = await run('broken.html', 1280);
    assert.ok(!laptop.some((f) => f.rule === 'small-target' || f.rule === 'sideways-scroll'));
  } finally {
    await browser.close();
  }
});

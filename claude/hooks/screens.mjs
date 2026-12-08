// Guards B and C: what counts as a screen file, and what a session must do around one.
// B: before the first change to a screen, the design skill and the project's own look
// (docs/DESIGN.md) must have been read. C: after a change, the layout check must run and the
// pictures must be looked at before the session says it is finished.
import { dirname, join } from 'node:path';

const SCREEN = /\.(html?|css|scss|sass|less|[jt]sx|vue|svelte|astro|twig|erb|hbs|ejs|blade\.php)$/i;
const NOT_A_SCREEN = /(^|\/)(node_modules|vendor|dist|build|coverage|fixtures|test-fixtures|__tests__|tests?|e2e|playwright-report|test-results)\/|\.(test|spec|stories)\.[a-z]+$|^\/tmp\/|\/te?mp\//i;
const PICTURE = /\.(png|jpe?g|webp|gif)$/i;

export const slashes = (path) => String(path || '').replace(/\\/g, '/');

export const isScreen = (path) => SCREEN.test(slashes(path)) && !NOT_A_SCREEN.test(slashes(path));
export const isDesignSkill = (path) => /\/skills\/design\/SKILL\.md$/i.test(slashes(path));
export const isDesignDoc = (path) => /\/docs\/DESIGN\.md$/i.test(slashes(path));
export const isPicture = (path) => PICTURE.test(slashes(path));

// The docs/DESIGN.md of the project a file belongs to: the nearest one above the file. '' when there is none.
export function designDocFor(file, exists) {
  let folder = dirname(file);
  for (let depth = 0; depth < 12; depth += 1) {
    const doc = join(folder, 'docs', 'DESIGN.md');
    if (exists(doc)) return doc;
    const parent = dirname(folder);
    if (parent === folder) break;
    folder = parent;
  }
  return '';
}

// What is still unread before this screen may change: a list of files, empty when the change may go on.
export function unreadBeforeScreen(file, state, exists, skillFile) {
  const unread = [];
  if (!state.design) unread.push(skillFile);
  const doc = designDocFor(file, exists);
  if (doc && !state.docs?.[slashes(doc).toLowerCase()]) unread.push(doc);
  return unread;
}

export const screenGateMessage = (file, unread) =>
  `Guard: ${slashes(file)} is a screen. Before the first change to a screen, read ` +
  unread.map((path) => `${slashes(path)} (${isDesignDoc(path) ? 'this product\'s look and every correction of it the founder gave' : 'the design skill'})`).join(' and ') +
  '. Then make the change again.';

// Marks a screen as changed: the check and the look that came before no longer count.
export function screenChanged(state, file) {
  return { ...state, screens: [...new Set([...(state.screens || []), slashes(file)])], checked: false, looked: false };
}

// True when a session that changed screens may finish.
export const screensVerified = (state) => !state.screens?.length || (state.checked && state.looked);

export const finishGateMessage = (state) =>
  `Guard: this session changed ${state.screens.length === 1 ? 'a screen' : 'screens'} (${state.screens.slice(0, 5).join(', ')}) and has not ` +
  `${state.checked ? '' : 'run the layout check'}${state.checked || state.looked ? '' : ' or '}${state.looked ? '' : 'looked at a picture of the result'}. ` +
  'Run `node e2e/support/layout-check.mjs <url>` (copy it from ~/.claude/templates/layout-check.mjs once), open the phone and the laptop picture, fix what is wrong. ' +
  'If this screen cannot be opened in a browser, or the screen work is not finished in this turn, say that plainly in your report instead.';

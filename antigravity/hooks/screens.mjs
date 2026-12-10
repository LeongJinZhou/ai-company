// Guards B and C: what counts as a screen file, and what a session must do around one.
// B: before the first change to a screen, the design skill, the project's own look
// (docs/DESIGN.md) and the skills the screen is built with must have been read. C: after a change, the layout check must run and the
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

// The skills from outside that a screen is built with. Anthropic's frontend-design: every screen.
// A project names the others in its docs/DESIGN.md, on the line "Built with: a, b"
// (a public page adds taste-skill). A name is the skill's folder: <name>/SKILL.md.
const EVERY_SCREEN = ['frontend-design'];
const BUILT_WITH = /^[-*\s]*[*_]*Built with:[*_]*[ \t]*(.*)$/im;
const NAME = /^[a-z0-9][a-z0-9-]*$/;

export const skillName = (path) => slashes(path).match(/\/([a-z0-9][a-z0-9-]*)\/SKILL\.md$/i)?.[1].toLowerCase() || '';
// The names on the line, as written in markdown (bold, in backticks). A note in brackets ends
// the list, and an entry that is not one name (", and others") is prose, not a skill.
export function builtWith(designDoc) {
  const line = String(designDoc || '').match(BUILT_WITH)?.[1].split('(')[0] || '';
  const named = line.toLowerCase().split(',').map((entry) => entry.replace(/[`*_]/g, '').trim().replace(/\.$/, '')).filter((entry) => NAME.test(entry));
  return [...new Set([...EVERY_SCREEN, ...named])];
}

// What is still unread before this screen may change: a list of files, empty when the change may go on.
// `world` is what the guard may look at: exists(path), read(path), skillFile (the design skill) and
// findSkill(name), which answers '' for a skill this laptop does not have: there is nothing to read then.
// Nor is there for a skill whose text changed since the kit read it (changed(path)): its read is refused.
export function unreadBeforeScreen(file, state, world) {
  const unread = [];
  if (!state.design) unread.push(world.skillFile);
  const doc = designDocFor(file, world.exists);
  if (doc && !state.docs?.[slashes(doc).toLowerCase()]) unread.push(doc);
  for (const name of builtWith(doc ? world.read(doc) : '')) {
    const skill = state.skills?.[name] ? '' : world.findSkill(name);
    if (skill && !isDesignSkill(skill) && !world.changed?.(skill)) unread.push(skill);
  }
  return unread;
}

const whatItIs = (path) => {
  if (isDesignDoc(path)) return 'this product\'s look and every correction of it the founder gave';
  return isDesignSkill(path) ? 'the design skill' : `the ${skillName(path)} skill, which this screen is built with`;
};

export const screenGateMessage = (file, unread) =>
  `Guard: ${slashes(file)} is a screen. Before the first change to a screen, read ` +
  unread.map((path) => `${slashes(path)} (${whatItIs(path)})`).join(' and ') +
  '. Then make the change again.';

// Marks a screen as changed: the check and the look that came before no longer count, and a
// change made after the session was sent back starts a new round.
export function screenChanged(state, file) {
  return { ...state, screens: [...new Set([...(state.screens || []), slashes(file)])], checked: false, looked: false, sentBack: false };
}

// True when a session that changed screens may finish.
export const screensVerified = (state) => !state.screens?.length || (state.checked && state.looked);

export const finishGateMessage = (state) =>
  `Guard: this session changed ${state.screens.length === 1 ? 'a screen' : 'screens'} (${state.screens.slice(0, 5).join(', ')}) and has not ` +
  `${state.checked ? '' : 'run the layout check'}${state.checked || state.looked ? '' : ' or '}${state.looked ? '' : 'looked at a picture of the result'}. ` +
  'Run `node e2e/support/layout-check.mjs <url>` (copy it from ~/.gemini/config/templates/layout-check.mjs once; a page from the taste-skill run: its `gate.mjs`), open the phone and the laptop picture, fix what is wrong. ' +
  'If this screen cannot be opened in a browser, or the screen work is not finished in this turn, say that plainly in your report instead.';

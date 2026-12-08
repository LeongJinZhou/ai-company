// Guard D: a session that changed code cannot finish before it ran something after the last
// change. "Done" that was never run was the founder's most frequent complaint about results:
// a blank page on open, a feature that did not work, a test that was never green.
import { slashes } from './screens.mjs';

// Text, pictures and notes are not code. A worktree lives under .claude/worktrees and is a project like any other.
// So are the files that only tell git or an editor what to do, and the example of an env file.
const NOT_CODE = /\.(md|mdx|txt|rst|log|csv|svg|png|jpe?g|gif|webp|ico|pdf|lock)$|(^|\/)(docs?|\.github|\.claude(?!\/worktrees\/))\/|(^|\/)(LICENSE|CHANGELOG|README)[^/]*$|(^|\/)\.(gitignore|gitattributes|editorconfig|env\.example)$|^\/tmp\/|\/te?mp\//i;

// A command that runs the product or a check of it: a test, a build, a linter, a server, a request, or a script file.
const RUNS = /\b(test|tests|spec|phpunit|pest|pytest|vitest|jest|playwright|cypress|tsc|typecheck|lint|eslint|phpstan|build|serve|dev|start|artisan|curl|layout-check|check\.mjs|update\.sh)\b|\b(node|bun|deno|php|python[\d.]*|ruby|bash|sh|pwsh|go run|cargo run|dotnet run)(\.exe)?\s+["']?[\w./\\~:-]+\.\w+/i;
// Opening the product in a browser is running it too.
const OPENS_A_BROWSER = /(navigate|preview_start|screenshot)$/i;

export const isCode = (path) => Boolean(path) && !NOT_CODE.test(slashes(path));
// Looking at files or at git, or moving files about, proves nothing about the product, whatever
// words the command holds: `mkdir build` builds nothing, and copying the layout check does not run it.
const RUNS_NOTHING = /^(git|gh|ls|dir|cat|type|echo|cd|pwd|grep|rg|head|tail|wc|find|which|cp|mv|mkdir|rm|touch|Get-ChildItem|Get-Content|Select-String|Copy-Item|Move-Item|New-Item|Remove-Item)\b/i;
const LAYOUT_CHECK = /layout-check|playwright(\.cmd)?\s+test/i;

// The parts of a command that can run something. Quoted text is left out first: a commit message
// that names "the build" runs nothing.
const runningParts = (command) =>
  String(command || '').slice(0, 4000).replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, '""').split(/&&|\|\||[;|\n]/).filter((part) => !RUNS_NOTHING.test(part.trim()));

// True when one part of the command runs the product or a check.
export const runsSomething = (command) => runningParts(command).some((part) => RUNS.test(part));
// True when one part of the command runs the layout check, by itself or inside a Playwright run.
export const runsLayoutCheck = (command) => runningParts(command).some((part) => LAYOUT_CHECK.test(part));
export const opensBrowser = (tool) => OPENS_A_BROWSER.test(String(tool || ''));

// Marks code as changed: what was run before no longer proves anything.
export function codeChanged(state, file) {
  return { ...state, code: [...new Set([...(state.code || []), slashes(file)])].slice(-20), ran: false };
}

export const codeWasRun = (state) => !state.code?.length || Boolean(state.ran);

export const unrunMessage = (state) =>
  `Guard: this session changed code (${state.code.slice(0, 5).join(', ')}${state.code.length > 5 ? ', ...' : ''}) and ran nothing after the last change. ` +
  'Run the tests of what changed, or open the product, and see it work. If it cannot be run here, write "not run" plainly in your report, with the reason.';

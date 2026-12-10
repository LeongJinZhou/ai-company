// Guard D: a session that changed code cannot finish before it ran something after the last
// change. "Done" that was never run was the founder's most frequent complaint about results:
// a blank page on open, a feature that did not work, a test that was never green.
import { slashes } from './screens.mjs';

// Text, pictures and notes are not code, nor is what a project keeps for its agents (.agents, .gemini,
// .claude). A worktree under .claude/worktrees is a project like any other.
// So are the files that only tell git or an editor what to do, and the example of an env file.
const NOT_CODE = /\.(md|mdx|txt|rst|log|csv|svg|png|jpe?g|gif|webp|ico|pdf|lock)$|(^|\/)(docs?|\.github|\.agents|\.gemini|\.claude(?!\/worktrees\/))\/|(^|\/)(LICENSE|CHANGELOG|README)[^/]*$|(^|\/)\.(gitignore|gitattributes|editorconfig|env\.example)$|^\/tmp\/|\/te?mp\//i;

// A command that runs the product or a check of it: a test, a build, a linter, a server, a request, or a script file.
const RUNS = /\b(test|tests|spec|phpunit|pest|pytest|vitest|jest|playwright|cypress|tsc|typecheck|lint|eslint|phpstan|build|serve|dev|start|artisan|curl|layout-check|check\.mjs|update\.sh)\b|\b(node|bun|deno|php|python[\d.]*|ruby|bash|sh|pwsh|go run|cargo run|dotnet run)(\.exe)?\s+["']?[\w./\\~:-]+\.\w+/i;
// Opening the product in a browser is running it too: a tool of the Playwright connection
// (browser_navigate, browser_take_screenshot) or one of Antigravity's own browser tools.
const OPENS_A_BROWSER = /^browser_|navigate|screenshot/i;
const TAKES_A_PICTURE = /screenshot/i;

export const isCode = (path) => Boolean(path) && !NOT_CODE.test(slashes(path));
// Looking at files or at git, or moving files about, proves nothing about the product, whatever
// words the command holds: `mkdir build` builds nothing, and copying the layout check does not run it.
// Nor does asking whether a file is there (`Test-Path` holds the word test), waiting
// (`Start-Sleep` holds start) or installing a tool (`npm i -D vitest` names one).
const RUNS_NOTHING = /^(git|gh|ls|dir|cat|type|echo|cd|pwd|grep|rg|head|tail|wc|find|which|cp|mv|mkdir|rm|touch|sed|findstr|less|more|Get-ChildItem|Get-Content|Get-Item|Select-String|Copy-Item|Move-Item|New-Item|Remove-Item|Test-Path|Resolve-Path|Start-Sleep|Write-Host|Write-Output|(npm|pnpm|yarn|bun)\s+(i|install|ci|add)|npx\s+playwright\s+install|pip3?\s+install|composer\s+(install|require|update))\b/i;
const LAYOUT_CHECK = /layout-check|playwright(\.cmd)?\s+test/i;
// taste-skill checks its own pages in a browser. `gate.mjs --start` only arms the gate and
// `--done` ends the build unchecked: neither is a check, nor is a call for help or from a hook.
const TASTE_CHECK = /(^|[\\/\s"'])(scripts[\\/](gate|consistency)|assets[\\/]layout[\\/]check)\.mjs(?!.*\s--(start|done|hook|help)\b)/i;
// The layout check started from a quoted path: `node "C:/Users/Some One/proj/e2e/support/layout-check.mjs"`.
const QUOTED_LAYOUT_CHECK = /^\s*node(\.exe)?\s+["'][^"']*layout-check\.mjs["']/i;
// A script whose path is quoted, as it must be when a folder name holds a space.
const RUNS_QUOTED_SCRIPT = /^\s*(node|bun|deno|php|python[\d.]*|ruby|bash|sh|pwsh)(\.exe)?\s+["'][^"']+\.\w+["']/i;

// The parts of a command that can run something. Quoted text is left out first: a commit message
// that names "the build" runs nothing.
const runningParts = (command) =>
  String(command || '').slice(0, 4000).replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, '""').split(/&&|\|\||[;|\n]/).filter((part) => !RUNS_NOTHING.test(part.trim()));

// The same parts with their quoted text kept, for a script path in quotes. A separator inside
// quotes starts no new part.
const typedParts = (command) =>
  String(command || '').slice(0, 4000).replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, (quoted) => quoted.replace(/[;|&\n]/g, '_')).split(/&&|\|\||[;|\n]/);

// True when one part of the command runs the product or a check.
export const runsSomething = (command) => runningParts(command).some((part) => RUNS.test(part)) || typedParts(command).some((part) => RUNS_QUOTED_SCRIPT.test(part));
// True when one part of the command runs the layout check, by itself or inside a Playwright run,
// or one of taste-skill's own browser checks.
export const runsLayoutCheck = (command) =>
  runningParts(command).some((part) => LAYOUT_CHECK.test(part)) || typedParts(command).some((part) => /^\s*node(\.exe)?\s/i.test(part) && (TASTE_CHECK.test(part) || QUOTED_LAYOUT_CHECK.test(part)));
export const opensBrowser = (tool) => OPENS_A_BROWSER.test(String(tool || ''));
export const takesPicture = (tool) => TAKES_A_PICTURE.test(String(tool || ''));

// Marks code as changed: what was run before no longer proves anything. A change made after
// the session was sent back starts a new round, so the finish gate asks about it again.
export function codeChanged(state, file) {
  return { ...state, code: [...new Set([...(state.code || []), slashes(file)])].slice(-20), ran: false, sentBack: false };
}

export const codeWasRun = (state) => !state.code?.length || Boolean(state.ran);

export const unrunMessage = (state) =>
  `Guard: this session changed code (${state.code.slice(0, 5).join(', ')}${state.code.length > 5 ? ', ...' : ''}) and ran nothing after the last change. ` +
  'Run the tests of what changed, or open the product, and see it work. If it cannot be run here, write "not run" plainly in your report, with the reason.';

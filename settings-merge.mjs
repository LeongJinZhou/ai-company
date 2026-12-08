// Adds the kit's settings (claude/settings-additions.json) to ~/.claude/settings.json.
// Only missing keys are added: a value you set yourself is never changed.
// The file as it was before the first change is kept as settings.json.backup,
// unless a file of that name is already there.
// It also switches the guards on (hooks that run claude/hooks/guard.mjs). The guards are the
// one thing a later run puts back: hooks of your own are never touched.
import { copyFileSync, existsSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const kit = dirname(fileURLToPath(import.meta.url));
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

// The keys of `additions` that `current` lacks, as dotted paths ("env.ECC_GATEGUARD").
export function missing(current, additions, prefix = '') {
  const out = [];
  for (const [key, value] of Object.entries(additions)) {
    if (!Object.hasOwn(current, key)) out.push(prefix + key);
    else if (isObject(value) && isObject(current[key])) out.push(...missing(current[key], value, `${prefix}${key}.`));
  }
  return out;
}

// `current` plus every key of `additions` it lacks. Neither input is changed.
export function merge(current, additions) {
  const out = { ...current };
  for (const [key, value] of Object.entries(additions)) {
    if (!Object.hasOwn(out, key)) out[key] = structuredClone(value);
    else if (isObject(value) && isObject(out[key])) out[key] = merge(out[key], value);
  }
  return out;
}

export const additions = () => JSON.parse(readFileSync(join(kit, 'claude', 'settings-additions.json'), 'utf8'));

const GUARD = 'claude/hooks/guard.mjs';
// The tools the guards look at: both shells, the file tools, reading (the design skill, a picture),
// a sub-agent's hand-back (how it finishes in the desktop app), and opening or picturing a page
// in any of the three browsers.
const GUARDED_TOOLS = [
  'Bash', 'PowerShell', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit', 'Read', 'Skill', 'SubagentHandback',
  'mcp__playwright__browser_navigate', 'mcp__playwright__browser_take_screenshot',
  'mcp__Claude_Browser__navigate', 'mcp__Claude_Browser__preview_start', 'mcp__Claude_Browser__computer',
  'mcp__claude-in-chrome__navigate', 'mcp__claude-in-chrome__computer',
].join('|');

// The guards as hook entries. The command names the kit folder of this machine, so the entries
// are made here and are not part of settings-additions.json.
// Throws when the folder's path cannot stand inside the quotes of a shell command: a shell would
// run a part of such a path as a command of its own.
export function guardHooks(kitFolder = kit) {
  const file = join(kitFolder, GUARD).replaceAll('\\', '/');
  if (/["$`]/.test(file)) throw new Error(`the guards cannot start from ${file}: move the ai-company folder to a path without ", $ or a backtick`);
  const hooks = [{ type: 'command', command: `node "${file}"`, timeout: 20 }];
  return { PreToolUse: [{ matcher: GUARDED_TOOLS, hooks }], UserPromptSubmit: [{ hooks }], Stop: [{ hooks }], SubagentStop: [{ hooks }] };
}

const isGuardHook = (hook) => String(hook?.command || '').includes(GUARD);
const isGuard = (entry) => isObject(entry) && Array.isArray(entry.hooks) && entry.hooks.some(isGuardHook);
const guardsOf = (settings, event) => (isObject(settings.hooks) && Array.isArray(settings.hooks[event]) ? settings.hooks[event].filter(isGuard) : []);
// An entry without the kit's guard. An entry that also holds hooks of the user keeps those; null when nothing is left.
function withoutGuard(entry) {
  if (!isGuard(entry)) return entry;
  const own = entry.hooks.filter((hook) => !isGuardHook(hook));
  return own.length ? { ...entry, hooks: own } : null;
}

// The events whose guard is missing, or is an older one (another folder, another list of tools).
export function guardsMissing(settings, wanted) {
  return Object.keys(wanted).filter((event) => JSON.stringify(guardsOf(settings, event)) !== JSON.stringify(wanted[event]));
}

// `settings` with the guards switched on. Hooks that are not the kit's guards stay as they are, in their order.
export function withGuards(settings, wanted) {
  // A hooks section written as another type is the user's own: left alone, and the check then says the guards are off.
  if (Object.hasOwn(settings, 'hooks') && !isObject(settings.hooks)) return settings;
  const hooks = { ...settings.hooks };
  for (const [event, entries] of Object.entries(wanted)) {
    const own = Array.isArray(hooks[event]) ? hooks[event].map(withoutGuard).filter(Boolean) : [];
    hooks[event] = [...own, ...structuredClone(entries)];
  }
  return { ...settings, hooks };
}

// The settings of this machine: {} when there is no file yet, null when the file cannot be read as a JSON object.
export function readSettings(file) {
  if (!existsSync(file)) return {};
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
    return isObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'settings.json');
  const current = readSettings(file);
  if (current === null) {
    console.error(`settings: ${file} could not be read as a JSON object; nothing was changed. Repair the file, then run bash update.sh.`);
    process.exit(1);
  }
  const wanted = additions();
  let guards;
  try {
    guards = guardHooks();
  } catch (error) {
    console.error(`settings: ${error.message}; nothing was changed.`);
    process.exit(1);
  }
  const added = [...missing(current, wanted), ...(guardsMissing(current, guards).length ? ['the guards (hooks)'] : [])];
  if (added.length) {
    // A settings file that is a link (a dotfiles setup) stays a link: the real file is written.
    const target = existsSync(file) ? realpathSync(file) : file;
    const tmp = `${target}.tmp`;
    try {
      if (existsSync(file) && !existsSync(`${file}.backup`)) copyFileSync(file, `${file}.backup`);
      // Written beside the file and renamed, so a stopped run never leaves half a settings file.
      // The file keeps its permissions; a new one is for its owner only, as settings can hold tokens.
      const mode = existsSync(target) ? statSync(target).mode & 0o777 : 0o600;
      rmSync(tmp, { force: true });
      writeFileSync(tmp, JSON.stringify(withGuards(merge(current, wanted), guards), null, 2) + '\n', { mode });
      renameSync(tmp, target);
    } catch (error) {
      rmSync(tmp, { force: true });
      console.error(`settings: ${file} could not be written (${error.code || error.message}); nothing was changed. Close other Claude sessions, then run bash update.sh.`);
      process.exit(1);
    }
    console.log(`settings: added ${added.join(', ')}`);
  }
}

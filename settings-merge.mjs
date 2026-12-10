// Adds the kit's settings (antigravity/settings-additions.json) to the Antigravity CLI's
// settings file, ~/.gemini/antigravity-cli/settings.json.
// Only missing keys are added: a value you set yourself is never changed.
// The file as it was before the first change is kept as settings.json.backup,
// unless a file of that name is already there.
// It also switches the guards on: one named entry in ~/.gemini/config/hooks.json that runs
// antigravity/hooks/guard.mjs. The guards are the one thing a later run puts back; hooks of
// your own, under their own names, are never touched.
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUARDED_TOOLS } from './antigravity/hooks/decide.mjs';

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

export const additions = () => JSON.parse(readFileSync(join(kit, 'antigravity', 'settings-additions.json'), 'utf8'));

// This machine's settings file. AI_COMPANY_SETTINGS_DIR names another folder; the tests use it.
export const settingsFile = () => join(process.env.AI_COMPANY_SETTINGS_DIR || join(homedir(), '.gemini', 'antigravity-cli'), 'settings.json');

// This machine's hooks file: Antigravity reads its hooks from here, not from the settings.
// AI_COMPANY_CONFIG_DIR names another config folder; the tests use it.
export const hooksFile = () => join(process.env.AI_COMPANY_CONFIG_DIR || join(homedir(), '.gemini', 'config'), 'hooks.json');

// The name of the kit's entry in hooks.json. Antigravity keeps hooks by name, so the guards
// stand beside the hooks of a user and of plugins without touching them.
export const GUARD_NAME = 'ai-company-guard';
const GUARD = 'antigravity/hooks/guard.mjs';

// The guards as the kit's entry in hooks.json: before a tool call, before each call of the model
// (the correction line, a lesson that waits) and before a finish. The command names the kit
// folder of this machine, so the entry is made here and is not a file in the repo.
// Throws when the folder's path cannot stand inside the quotes of a shell command: a shell would
// run a part of such a path as a command of its own (Windows reads %NAME% inside quotes too).
export function guardHooks(kitFolder = kit) {
  const file = join(kitFolder, GUARD).replaceAll('\\', '/');
  if (/["$`%]/.test(file)) throw new Error(`the guards cannot start from ${file}: move the ai-company folder to a path without ", $, % or a backtick`);
  const hook = { type: 'command', command: `node "${file}"`, timeout: 20 };
  return { PreToolUse: [{ matcher: GUARDED_TOOLS.join('|'), hooks: [hook] }], PreInvocation: [hook], Stop: [hook] };
}

// True when the kit's entry in `hooks` is exactly the wanted one: not missing, not switched off
// ("enabled": false), not an older one (another folder, another list of tools).
export const guardsOn = (hooks, wanted) => isObject(hooks) && JSON.stringify(hooks[GUARD_NAME]) === JSON.stringify(wanted);

// `hooks` with the guards switched on. Every other entry stays as it is, in its order.
export const withGuards = (hooks, wanted) => ({ ...hooks, [GUARD_NAME]: structuredClone(wanted) });

// The settings of this machine: {} when there is no file yet, null when the file cannot be read as a JSON object.
// The hooks file is read the same way.
export function readSettings(file) {
  if (!existsSync(file)) return {};
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
    return isObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

// Writes `value` to a settings or hooks file. The file as it was before the first change is kept
// as <file>.backup, unless a file of that name is already there.
function save(file, value) {
  // A file that is a link (a dotfiles setup) stays a link: the real file is written.
  const target = existsSync(file) ? realpathSync(file) : file;
  const tmp = `${target}.tmp`;
  try {
    // A laptop where the CLI never saved a setting has no settings folder yet.
    mkdirSync(dirname(target), { recursive: true });
    if (existsSync(file) && !existsSync(`${file}.backup`)) copyFileSync(file, `${file}.backup`);
    // Written beside the file and renamed, so a stopped run never leaves half a file.
    // The file keeps its permissions; a new one is for its owner only, as settings can hold tokens.
    const mode = existsSync(target) ? statSync(target).mode & 0o777 : 0o600;
    rmSync(tmp, { force: true });
    writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', { mode });
    renameSync(tmp, target);
  } catch (error) {
    rmSync(tmp, { force: true });
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const stop = (message) => {
    console.error(message);
    process.exit(1);
  };
  // Both files are read before either is written: a file that cannot be read stops the run with nothing changed.
  const file = settingsFile();
  const current = readSettings(file);
  if (current === null) stop(`settings: ${file} could not be read as a JSON object; nothing was changed. Repair the file, then run bash update.sh.`);
  const hooksPath = hooksFile();
  const hooks = readSettings(hooksPath);
  if (hooks === null) stop(`hooks: ${hooksPath} could not be read as a JSON object; nothing was changed. Repair the file, then run bash update.sh.`);
  let guards;
  try {
    guards = guardHooks();
  } catch (error) {
    stop(`hooks: ${error.message}; nothing was changed.`);
  }
  const wanted = additions();
  const added = missing(current, wanted);
  if (added.length) {
    try {
      save(file, merge(current, wanted));
    } catch (error) {
      stop(`settings: ${file} could not be written (${error.code || error.message}); nothing was changed. Close other Antigravity sessions, then run bash update.sh.`);
    }
    console.log(`settings: added ${added.join(', ')}`);
  }
  if (!guardsOn(hooks, guards)) {
    try {
      save(hooksPath, withGuards(hooks, guards));
    } catch (error) {
      stop(`hooks: ${hooksPath} could not be written (${error.code || error.message}); the guards are not switched on. Close other Antigravity sessions, then run bash update.sh.`);
    }
    console.log('hooks: switched the guards on');
  }
}

// What the guards remember about one session: a small file per session (and per sub-agent,
// which has its own context and must read the design skill itself). It holds file paths and
// yes/no marks only, never a message, a command or a file's content.
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const KEEP_DAYS = 14;
const safe = (id) => String(id || 'unknown').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80);

export const stateFile = (configDir, input) =>
  join(configDir, 'state', 'ai-company-guard', `${safe(input.session_id)}${input.agent_id ? `-${safe(input.agent_id)}` : ''}.json`);

export function readState(file) {
  try {
    const state = JSON.parse(readFileSync(file, 'utf8'));
    return state && typeof state === 'object' && !Array.isArray(state) ? state : {};
  } catch {
    return {};
  }
}

export function writeState(file, state) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(state));
}

// Removes the files of sessions that ended long ago. `now` is a time in milliseconds.
export function forgetOldSessions(folder, now) {
  let names = [];
  try {
    names = readdirSync(folder);
  } catch {
    return;
  }
  for (const name of names) {
    const file = join(folder, name);
    try {
      if (now - statSync(file).mtimeMs > KEEP_DAYS * 86400000) rmSync(file);
    } catch {
      // Another session removed it first.
    }
  }
}

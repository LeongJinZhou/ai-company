// What the guards remember about one session: a small file per session (and per sub-agent,
// which has its own context and must read the design skill itself). It holds file paths and
// yes/no marks only, never a message, a command or a file's content.
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const KEEP_DAYS = 14;
const LOCK_WAIT_MS = 2000;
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

// Written beside the file and renamed, so a reader never sees half a file. For its owner only.
export function writeState(file, state) {
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(state), { mode: 0o600 });
  renameSync(tmp, file);
}

// Runs `work` while no other guard of the same session reads or writes its state. Tool calls sent
// in one message reach the guard at the same time; without this, one call's mark could erase
// another's. A lock that is not freed in time is taken over: a guard must never hang a session.
export function alone(file, work) {
  const lock = `${file}.lock`;
  mkdirSync(dirname(file), { recursive: true });
  const pause = new Int32Array(new SharedArrayBuffer(4));
  const until = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    try {
      mkdirSync(lock);
      break;
    } catch {
      if (Date.now() > until) break;
      Atomics.wait(pause, 0, 0, 15);
    }
  }
  try {
    return work();
  } finally {
    try {
      rmdirSync(lock);
    } catch {
      // Taken over, or already freed.
    }
  }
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
      if (now - statSync(file).mtimeMs > KEEP_DAYS * 86400000) rmSync(file, { recursive: true });
    } catch {
      // Another session removed it first.
    }
  }
}

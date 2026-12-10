// The company's guards: Antigravity runs this file before a tool call, before each call of the
// model and when a session wants to finish (hooks in ~/.gemini/config/hooks.json, put there by
// settings-merge.mjs). A rule in the handbook can be skipped; a guard cannot.
//   A  a file write through the shell is refused
//   B  a screen file cannot change before the design skill and docs/DESIGN.md were read
//   C  a session that changed a screen cannot finish before the layout check ran and a picture was looked at
//   D  a session that changed code cannot finish before it ran something after the last change
//   a followed file from outside (pstack, frontend-design) whose text changed since the kit read it is not read
//   lessons with a "when:" or "block:" line show up, or refuse, at the moment they matter
//   every message of the founder carries one line: a correction is written down first
// This file only runs; the decisions are in decide.mjs.
// To let a call go on it prints nothing: Antigravity reads any JSON answer without a decision,
// "{}" included, as a refusal.
import { homedir } from 'node:os';
import { join } from 'node:path';
import { answer } from './decide.mjs';

try {
  let text = '';
  for await (const chunk of process.stdin) text += chunk;
  const out = answer(JSON.parse(text.replace(/^﻿/, '')), process.env.AI_COMPANY_CONFIG_DIR || join(homedir(), '.gemini', 'config'));
  if (out) process.stdout.write(out + '\n');
} catch (error) {
  // A broken guard must be seen, but it must not stop the session: Antigravity logs a hook that
  // fails and lets the work go on.
  process.stderr.write(`ai-company guard failed (${error.message}); run bash update.sh in the ai-company-antigravity folder.\n`);
  process.exit(1);
}

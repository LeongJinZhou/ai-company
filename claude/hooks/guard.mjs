// The company's guards: Claude Code runs this file before a tool call, when the founder sends a
// message and when a session wants to finish (hooks in ~/.claude/settings.json, put there by
// settings-merge.mjs). A rule in the handbook can be skipped; a guard cannot.
//   A  a file write through the shell is refused
//   B  a screen file cannot change before the design skill and docs/DESIGN.md were read
//   C  a session that changed a screen cannot finish before the layout check ran and a picture was looked at
//   D  a session that changed code cannot finish before it ran something after the last change
//      (C and D also hold for a sub-agent: at its SubagentStop, or at its hand-back in the desktop app)
//   lessons with a "when:" or "block:" line show up, or refuse, at the moment they matter
//   every message of the founder carries one line: a mistake corrected twice becomes a check
// This file only runs; the decisions are in decide.mjs.
import { homedir } from 'node:os';
import { join } from 'node:path';
import { answer } from './decide.mjs';

try {
  let text = '';
  for await (const chunk of process.stdin) text += chunk;
  const out = answer(JSON.parse(text), process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'));
  if (out) process.stdout.write(out + '\n');
} catch (error) {
  // A broken guard must be seen, but it must not stop the session: exit 1 shows the line and lets the work go on.
  process.stderr.write(`ai-company guard failed (${error.message}); run bash update.sh in the ai-company folder.\n`);
  process.exit(1);
}

// What the guards decide. guard.mjs feeds this one event from Antigravity and prints the answer.
// Antigravity's events are not Claude Code's: the tool call is in `toolCall` ({ name, args }),
// a session is a `conversationId`, and the answers have their own words (see `answer` below).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lessonKey, loadRules, matching } from './lessons.mjs';
import { changedSinceRead, changedTextMessage, readFollowed } from './outside.mjs';
import { codeChanged, codeWasRun, isCode, opensBrowser, runsLayoutCheck, runsSomething, takesPicture, unrunMessage } from './ran.mjs';
import { finishGateMessage, isDesignDoc, isDesignSkill, isPicture, isScreen, screenChanged, screenGateMessage, screensVerified, skillName, slashes, unreadBeforeScreen } from './screens.mjs';
import { shellWrite, shellWriteMessage } from './shell-write.mjs';
import { findSkill } from './skills.mjs';
import { alone, forgetOldSessions, readState, stateFile, writeState } from './state.mjs';

// The tool names the command line tool sends (seen in a live session), and the names the
// Antigravity documents give for the same tools in the app.
const SHELLS = new Set(['run_command']);
const EDITORS = new Set(['write_file', 'edit_file', 'write_to_file', 'replace_file_content', 'multi_replace_file_content']);
const READERS = new Set(['read_file', 'view_file']);
// The tools the guards look at: the hook entry in hooks.json runs the guard for these only.
export const GUARDED_TOOLS = [...SHELLS, ...EDITORS, ...READERS, 'call_mcp_tool', 'browser_.*'];

export const CORRECTION_REMINDER =
  'Guard: if this message corrects your work or repeats an earlier request, write the lesson down before anything else ' +
  '(lessons skill; a correction of how a screen looks also goes in the project\'s docs/DESIGN.md), then go on.';

// Keeps each matching "when:" lesson to show once per session. Antigravity lets a hook add
// text only before a call of the model, so the lesson waits in `pending` until then.
function remind(rules, state) {
  const fresh = rules.filter((rule) => rule.kind === 'when' && !state.shown?.[lessonKey(rule)]);
  if (!fresh.length) return { state };
  const shown = { ...state.shown };
  for (const rule of fresh) shown[lessonKey(rule)] = true;
  const pending = [...(state.pending || []), ...fresh.map((rule) => `Lesson from an earlier project: ${rule.lesson}`)].slice(-10);
  return { state: { ...state, shown, pending } };
}

// A skill that was read, by its folder name: the screen guard asks for some by that name.
const skillRead = (state, name) => ({ ...state, skills: { ...state.skills, [name.toLowerCase()]: true } });

const text = (path) => {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return '';
  }
};

// The file a file tool reads or changes. `Path` is what the command line tool sends.
const fileOf = (args) => String(args.Path || args.TargetFile || args.AbsolutePath || '');

// Decides one tool call. `world` is what the decision may look at outside the call:
// exists(path), read(path), rules (the lessons with a rule line), skillFile (the design skill),
// findSkill(name), the file of a skill on this laptop, and changed(path): true for a followed
// file from outside whose text is not the text the kit read.
// Returns { deny } with the reason, or { state } to let the call go on.
export function beforeTool(input, state, world) {
  const tool = String(input.toolCall?.name || '');
  const args = input.toolCall?.args && typeof input.toolCall.args === 'object' ? input.toolCall.args : {};
  if (SHELLS.has(tool)) {
    const command = String(args.CommandLine || '');
    const why = shellWrite(command);
    if (why) return { deny: shellWriteMessage(why) };
    const hits = matching(world.rules, 'run', command);
    const block = hits.find((rule) => rule.kind === 'block');
    if (block) return { deny: `Guard: refused by a lesson. ${block.lesson}` };
    const ran = runsSomething(command) ? { ...state, ran: true } : state;
    return remind(hits, runsLayoutCheck(command) ? { ...ran, checked: true } : ran);
  }
  if (EDITORS.has(tool)) {
    const file = fileOf(args);
    const hits = matching(world.rules, 'edit', slashes(file));
    const block = hits.find((rule) => rule.kind === 'block');
    if (block) return { deny: `Guard: refused by a lesson. ${block.lesson}` };
    // Who writes the project's look knows it: that counts as having read it.
    const known = isDesignDoc(file) ? { ...state, docs: { ...state.docs, [slashes(file).toLowerCase()]: true } } : state;
    const changed = isCode(file) ? codeChanged(known, file) : known;
    if (!isScreen(file)) return remind(hits, changed);
    const unread = unreadBeforeScreen(file, state, world);
    if (unread.length) return { deny: screenGateMessage(file, unread) };
    return remind(hits, screenChanged(changed, file));
  }
  if (READERS.has(tool)) {
    // Antigravity loads a skill by reading its SKILL.md: there is no tool of its own for that.
    const file = fileOf(args);
    // A followed file from outside whose text changed since the kit read it is not read as instructions.
    if (world.changed?.(file)) return { deny: changedTextMessage(file) };
    if (isDesignSkill(file)) return { state: { ...state, design: true } };
    if (isDesignDoc(file)) return { state: { ...state, docs: { ...state.docs, [slashes(file).toLowerCase()]: true } } };
    if (isPicture(file)) return { state: { ...state, looked: true } };
    return { state: skillName(file) ? skillRead(state, skillName(file)) : state };
  }
  // A browser: the Playwright connection arrives as call_mcp_tool with the tool's own name in its
  // arguments. A screenshot is a look at the result; opening a page is running the product.
  const browserTool = tool === 'call_mcp_tool' ? String(args.ToolName || '') : tool;
  const seen = takesPicture(browserTool) ? { ...state, looked: true } : state;
  return { state: opensBrowser(browserTool) ? { ...seen, ran: true } : seen };
}

// A finish the guards may hold back: the model ended its turn by itself. A stop by the founder,
// an error or a limit is never answered with "go on".
const endsByItself = (input) => !input.terminationReason || input.terminationReason === 'NO_TOOL_CALL';

// Decides whether a session may finish. Returns { block } with the reason, or { state }.
// The gates speak once for each round of changes: a session that was sent back and answered may
// finish. `sentBack` is the guard's own mark for that: in agy 1.5.27 the event's own
// `continuationActive` stayed false after a hook had sent the session back.
export function beforeStop(input, state) {
  if (!endsByItself(input)) return { state };
  if (!state.sentBack && !input.continuationActive) {
    const open = [codeWasRun(state) ? '' : unrunMessage(state), screensVerified(state) ? '' : finishGateMessage(state)].filter(Boolean);
    if (open.length) return { block: open.join('\n'), state: { ...state, sentBack: true } };
  }
  const changed = state.screens?.length || state.code?.length || state.sentBack;
  return { state: changed ? { ...state, screens: [], checked: false, looked: false, code: [], ran: false, sentBack: false } : state };
}

// What is added before a call of the model: the lessons that wait, and on the founder's own
// message (the first call of a turn, in the lead's conversation) the correction line.
export function beforeModel(input, state) {
  const lines = [...(state.pending || [])];
  const lead = !input.rootConversationId || input.rootConversationId === input.conversationId;
  const typed = String(input.lastUserInput || '').trim();
  if (input.invocationNum === 0 && lead && typed && !typed.startsWith('/')) lines.push(CORRECTION_REMINDER);
  return { say: lines.join('\n'), state: state.pending?.length ? { ...state, pending: [] } : state };
}

// The text Antigravity gets back for one event ('' for nothing to say). `configDir` is ~/.gemini/config.
//   PreToolUse     {"decision":"deny","reason":...} refuses; nothing lets the call go on
//   Stop           {"decision":"continue","reason":...} sends the session back to work
//   PreInvocation  {"injectSteps":[...]} adds a message the model reads
export function answer(input, configDir) {
  const event = input.hookEventName;
  if (event !== 'PreToolUse' && event !== 'Stop' && event !== 'PreInvocation') return '';
  const file = stateFile(configDir, input);
  // Read, decide and write as one step: tool calls sent in one message reach the guard together.
  const result = alone(file, () => {
    const state = readState(file);
    let decided;
    if (event === 'Stop') decided = beforeStop(input, state);
    else if (event === 'PreInvocation') decided = beforeModel(input, state);
    else {
      const tool = input.toolCall?.name;
      const needsRules = SHELLS.has(tool) || EDITORS.has(tool);
      const lessons = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'lessons');
      decided = beforeTool(input, state, {
        exists: existsSync,
        read: text,
        rules: needsRules ? loadRules(lessons) : [],
        skillFile: join(configDir, 'skills', 'design', 'SKILL.md'),
        findSkill: (name) => findSkill(configDir, name),
        changed: (path) => changedSinceRead(path, configDir, readFollowed, text),
      });
    }
    if (decided.state && JSON.stringify(decided.state) !== JSON.stringify(state)) writeState(file, decided.state);
    return decided;
  });
  if (event === 'Stop') forgetOldSessions(dirname(file), Date.now());
  if (result.deny) return JSON.stringify({ decision: 'deny', reason: result.deny });
  if (result.block) return JSON.stringify({ decision: 'continue', reason: result.block });
  if (result.say) return JSON.stringify({ injectSteps: [{ systemMessage: { systemMessage: result.say } }] });
  return '';
}

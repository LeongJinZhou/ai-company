// What the guards decide. guard.mjs feeds this one event from Claude Code and prints the answer.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codeGateMessage, readsEngineering, unreadBeforeCode } from './engineering.mjs';
import { lessonKey, loadRules, matching } from './lessons.mjs';
import { codeChanged, codeWasRun, isCode, opensBrowser, runsLayoutCheck, runsSomething, unrunMessage } from './ran.mjs';
import { finishGateMessage, isDesignDoc, isDesignSkill, isPicture, isScreen, screenChanged, screenGateMessage, screensVerified, skillName, slashes, unreadBeforeScreen } from './screens.mjs';
import { shellWrite, shellWriteMessage } from './shell-write.mjs';
import { findSkill } from './skills.mjs';
import { alone, forgetOldSessions, readState, stateFile, writeState } from './state.mjs';

const SHELLS = new Set(['Bash', 'PowerShell']);
const EDITORS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const HAND_BACK = 'SubagentHandback';

export const CORRECTION_REMINDER =
  'Guard: if this message corrects your work or repeats an earlier request, write the lesson down before anything else ' +
  '(lessons skill; a correction of how a screen looks also goes in the project\'s docs/DESIGN.md), then go on.';

// Shows each matching "when:" lesson once per session.
function remind(rules, state) {
  const fresh = rules.filter((rule) => rule.kind === 'when' && !state.shown?.[lessonKey(rule)]);
  if (!fresh.length) return { state };
  const shown = { ...state.shown };
  for (const rule of fresh) shown[lessonKey(rule)] = true;
  return { state: { ...state, shown }, context: fresh.map((rule) => `Lesson from an earlier project: ${rule.lesson}`).join('\n') };
}

// A skill that was read, by its folder name: the screen guard asks for some by that name.
const skillRead = (state, ...names) => ({ ...state, skills: { ...state.skills, ...Object.fromEntries(names.filter(Boolean).map((name) => [name.toLowerCase(), true])) } });

const text = (path) => {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return '';
  }
};

// Decides one tool call. `world` is what the decision may look at outside the call:
// exists(path), read(path), rules (the lessons with a rule line), skillFile (the design skill)
// and findSkill(name), the file of a skill on this laptop.
// Returns { deny } with the reason, or { state, context } to let the call go on.
export function beforeTool(input, state, world) {
  const { tool_name: tool, tool_input: args = {} } = input;
  if (SHELLS.has(tool)) {
    const command = String(args.command || '');
    const why = shellWrite(command);
    if (why) return { deny: shellWriteMessage(why) };
    const hits = matching(world.rules, 'run', command);
    const block = hits.find((rule) => rule.kind === 'block');
    if (block) return { deny: `Guard: refused by a lesson. ${block.lesson}` };
    const ran = runsSomething(command) ? { ...state, ran: true } : state;
    return remind(hits, runsLayoutCheck(command) ? { ...ran, checked: true } : ran);
  }
  if (EDITORS.has(tool)) {
    const file = args.file_path || args.notebook_path || '';
    const hits = matching(world.rules, 'edit', slashes(file));
    const block = hits.find((rule) => rule.kind === 'block');
    if (block) return { deny: `Guard: refused by a lesson. ${block.lesson}` };
    // Who writes the project's look knows it: that counts as having read it.
    const known = isDesignDoc(file) ? { ...state, docs: { ...state.docs, [slashes(file).toLowerCase()]: true } } : state;
    const changed = isCode(file) ? codeChanged(known, file) : known;
    // One refusal names everything still unread, so a screen is sent back once, not twice.
    const skill = unreadBeforeCode(file, state, world);
    const unread = isScreen(file) ? unreadBeforeScreen(file, state, world) : [];
    const waits = [skill ? codeGateMessage(file, skill) : '', unread.length ? screenGateMessage(file, unread) : ''].filter(Boolean);
    if (waits.length) return { deny: waits.join('\n') };
    return remind(hits, isScreen(file) ? screenChanged(changed, file) : changed);
  }
  if (tool === 'Read') {
    const file = args.file_path || '';
    if (readsEngineering(tool, args, world)) return { state: { ...state, engineering: true } };
    if (isDesignSkill(file)) return { state: { ...state, design: true } };
    if (isDesignDoc(file)) return { state: { ...state, docs: { ...state.docs, [slashes(file).toLowerCase()]: true } } };
    if (isPicture(file)) return { state: { ...state, looked: true } };
    return { state: skillName(file) ? skillRead(state, skillName(file)) : state };
  }
  if (tool === 'Skill') {
    if (readsEngineering(tool, args, world)) return { state: { ...state, engineering: true } };
    // A plugin's skill is called <plugin>:<skill>; either half may be the folder the guard asks for.
    const loaded = String(args.skill || '');
    return { state: loaded === 'design' ? { ...state, design: true } : skillRead(state, ...loaded.split(':')) };
  }
  if (tool === HAND_BACK) {
    // Seen in a live trial: in the desktop app a sub-agent finishes with this tool call and no
    // SubagentStop event follows, so the finish gates speak here. Once, like every finish gate.
    const stop = beforeStop({ stop_hook_active: Boolean(state.sentBack) }, state);
    return stop.block ? { deny: stop.block, state: { ...state, sentBack: true } } : { state: { ...stop.state, sentBack: false } };
  }
  // A screenshot taken in a browser is a look at the result too.
  const looked = /screenshot/i.test(tool) || (/__computer$/.test(tool) && /^(screenshot|zoom)$/.test(args.action || ''));
  const seen = looked ? { ...state, looked: true } : state;
  return { state: looked || opensBrowser(tool) ? { ...seen, ran: true } : seen };
}

// Decides whether a session may finish. Returns { block } with the reason, or { state }.
// The gates speak once for each round of changes: a session that was sent back and answered may finish.
export function beforeStop(input, state) {
  if (!input.stop_hook_active) {
    const open = [codeWasRun(state) ? '' : unrunMessage(state), screensVerified(state) ? '' : finishGateMessage(state)].filter(Boolean);
    if (open.length) return { block: open.join('\n') };
  }
  const changed = state.screens?.length || state.code?.length;
  return { state: changed ? { ...state, screens: [], checked: false, looked: false, code: [], ran: false } : state };
}

// The text Claude Code gets back for one event ('' for nothing to say). `configDir` is ~/.claude.
export function answer(input, configDir) {
  const event = input.hook_event_name;
  if (event === 'UserPromptSubmit') return String(input.prompt || '').trim().startsWith('/') ? '' : CORRECTION_REMINDER;
  const finishes = event === 'Stop' || event === 'SubagentStop';
  if (event !== 'PreToolUse' && !finishes) return '';
  const file = stateFile(configDir, input);
  // Read, decide and write as one step: tool calls sent in one message reach the guard together.
  const result = alone(file, () => {
    const state = readState(file);
    let decided;
    if (finishes) decided = beforeStop(input, state);
    else {
      const needsRules = SHELLS.has(input.tool_name) || EDITORS.has(input.tool_name);
      const lessons = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'lessons');
      decided = beforeTool(input, state, {
        exists: existsSync,
        read: text,
        rules: needsRules ? loadRules(lessons) : [],
        skillFile: join(configDir, 'skills', 'design', 'SKILL.md'),
        findSkill: (name) => findSkill(configDir, name),
      });
    }
    if (decided.state && JSON.stringify(decided.state) !== JSON.stringify(state)) writeState(file, decided.state);
    return decided;
  });
  if (finishes) forgetOldSessions(dirname(file), Date.now());
  if (result.deny) return JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: result.deny } });
  if (result.block) return JSON.stringify({ decision: 'block', reason: result.block });
  if (result.context) return JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: result.context } });
  return '';
}

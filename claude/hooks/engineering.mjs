// Guard E: code cannot change before the engineering skill was read in this session. A written
// rule did not make a session read it; a sub-agent has its own context and must read it itself.
import { isCode } from './ran.mjs';
import { slashes } from './screens.mjs';

export const ENGINEERING = 'engineering';

const same = (a, b) => slashes(a).toLowerCase() === slashes(b).toLowerCase();

// True when this tool call read the engineering skill of this laptop, the whole file: a file of the
// same name in another folder, a plugin's skill of that name and a read of a part do not count.
export function readsEngineering(tool, args, world) {
  if (tool === 'Skill') return args.skill === ENGINEERING;
  if (tool !== 'Read' || Number(args.offset) > 1 || args.limit != null) return false;
  const skill = world.findSkill(ENGINEERING);
  return Boolean(skill) && same(args.file_path, skill);
}

// The engineering skill's file while this change must wait for it; '' when the change may go on.
// `world.findSkill` answers '' on a laptop that does not have the skill: there is nothing to read then.
export function unreadBeforeCode(file, state, world) {
  if (!isCode(file) || state.engineering) return '';
  return world.findSkill(ENGINEERING);
}

export const codeGateMessage = (file, skill) =>
  `Guard: ${slashes(file)} is code. Before the first change to code, read ${slashes(skill)} in full ` +
  '(the engineering skill: how code is shaped, changed and proven, and which way of working this order gets). Then make the change again.';

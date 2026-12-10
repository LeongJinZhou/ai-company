// Guard E: code cannot change before the engineering skill was read in this session. A written
// rule did not make a session read it; a sub-agent has its own context and must read it itself.
import { isCode } from './ran.mjs';
import { slashes } from './screens.mjs';

export const ENGINEERING = 'engineering';

// The engineering skill's file while this change must wait for it; '' when the change may go on.
// `world.findSkill` answers '' on a laptop that does not have the skill: there is nothing to read then.
export function unreadBeforeCode(file, state, world) {
  if (!isCode(file) || state.skills?.[ENGINEERING]) return '';
  return world.findSkill(ENGINEERING);
}

export const codeGateMessage = (file, skill) =>
  `Guard: ${slashes(file)} is code. Before the first change to code, read ${slashes(skill)} ` +
  '(the engineering skill: how code is shaped, changed and proven, and which way of working this order gets). Then make the change again.';

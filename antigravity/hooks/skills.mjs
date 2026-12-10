// Where a skill's file is on this laptop. The company's own skills are in ~/.gemini/config/skills;
// a plugin's skills are in ~/.gemini/config/plugins/<plugin>/skills, on disk even while the plugin
// is off; a skill repo that does not install as a plugin is in ~/.gemini/config/vendor/<repo>/skills.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// The skills from outside that the kit builds screens with. check.mjs wants both on every laptop.
export const SCREEN_SKILLS = ['frontend-design', 'taste-skill'];

const names = (folder) => {
  try {
    return readdirSync(folder).sort();
  } catch {
    return [];
  }
};

// The SKILL.md of the skill folder `name`, or '' when this laptop does not have it.
export function findSkill(configDir, name) {
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(String(name))) return '';
  const own = join(configDir, 'skills', name, 'SKILL.md');
  if (existsSync(own)) return own;
  for (const shelf of ['plugins', 'vendor']) {
    for (const source of names(join(configDir, shelf))) {
      const file = join(configDir, shelf, source, 'skills', name, 'SKILL.md');
      if (existsSync(file)) return file;
    }
  }
  return '';
}

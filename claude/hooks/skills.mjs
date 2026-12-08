// Where a skill's file is on this laptop. The company's own skills are in ~/.claude/skills;
// a plugin's skills are in ~/.claude/plugins/cache/<marketplace>/<plugin>/<version>/skills,
// on disk even while the plugin is off.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// The skills from outside that the kit builds screens with. check.mjs wants both on every laptop.
export const SCREEN_SKILLS = ['frontend-design', 'taste-skill'];

const names = (folder) => {
  try {
    return readdirSync(folder);
  } catch {
    return [];
  }
};
const newestFirst = (versions) => [...versions].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));

// The SKILL.md of the skill folder `name`, or '' when this laptop does not have it.
export function findSkill(configDir, name) {
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(String(name))) return '';
  const own = join(configDir, 'skills', name, 'SKILL.md');
  if (existsSync(own)) return own;
  const cache = join(configDir, 'plugins', 'cache');
  for (const marketplace of names(cache)) {
    for (const plugin of names(join(cache, marketplace))) {
      for (const version of newestFirst(names(join(cache, marketplace, plugin)))) {
        const file = join(cache, marketplace, plugin, version, 'skills', name, 'SKILL.md');
        if (existsSync(file)) return file;
      }
    }
  }
  return '';
}

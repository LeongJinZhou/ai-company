// Lessons that show up by themselves. A lesson in kit.md or in the laptop's own SKILL.md may
// carry a line under it that says when it matters:
//     when: run <pattern>     shown once per session, before a shell command that matches
//     when: edit <pattern>    shown once per session, before a change to a file whose path matches
//     block: run <pattern>    the command is refused, every time, with the lesson as the reason
//     block: edit <pattern>   the change is refused, every time
// The pattern is a regular expression; upper and lower case are the same.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const RULE = /^\s+(when|block):\s+(run|edit)\s+(.+?)\s*$/;

// Every lesson with a rule line, and every rule line that cannot be used.
export function parseLessons(text) {
  const rules = [];
  const problems = [];
  let lesson = null;
  for (const line of String(text).split(/\r?\n/)) {
    const rule = line.match(RULE);
    if (rule) {
      if (!lesson) problems.push(`"${line.trim()}" stands under no lesson`);
      else {
        try {
          rules.push({ kind: rule[1], on: rule[2], pattern: new RegExp(rule[3], 'i'), lesson: lesson.join(' ') });
        } catch {
          problems.push(`"${line.trim()}" is not a valid pattern`);
        }
      }
    } else if (line.startsWith('- ')) lesson = [line.slice(2).trim()];
    else if (lesson && /^\s+\S/.test(line)) lesson.push(line.trim());
    else if (line.trim()) lesson = null;
  }
  return { rules, problems };
}

// The rules of both lessons files in a lessons folder. A file that is missing or unreadable has none.
export function loadRules(folder) {
  return ['kit.md', 'SKILL.md'].flatMap((name) => {
    const file = join(folder, name);
    try {
      return existsSync(file) ? parseLessons(readFileSync(file, 'utf8')).rules : [];
    } catch {
      return [];
    }
  });
}

export const matching = (rules, on, subject) => rules.filter((rule) => rule.on === on && rule.pattern.test(String(subject).slice(0, 4000)));

export const lessonKey = (rule) => rule.lesson.slice(0, 80);

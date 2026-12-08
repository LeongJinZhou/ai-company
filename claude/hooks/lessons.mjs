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
// A pattern that matches these matches almost anything. As a `block:` it would refuse every
// command or every edit in every project, so such a `block:` is not used at all.
const TOO_BROAD = ['', 'a', 'ls', 'src/index.js'];
// The lessons files themselves are never held back: a bad rule must stay removable.
const LESSONS_FILE = /\/skills\/lessons\/[^/]+\.md$/i;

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
        let pattern = null;
        try {
          pattern = new RegExp(rule[3], 'i');
        } catch {
          problems.push(`"${line.trim()}" is not a valid pattern`);
        }
        // Only a `block:` can lock a session out; a broad `when:` is a reminder shown once.
        if (pattern && rule[1] === 'block' && TOO_BROAD.some((text) => pattern.test(text))) problems.push(`"${line.trim()}" matches almost anything`);
        else if (pattern) rules.push({ kind: rule[1], on: rule[2], pattern, lesson: lesson.join(' ') });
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

export const matching = (rules, on, subject) =>
  on === 'edit' && LESSONS_FILE.test(String(subject)) ? [] : rules.filter((rule) => rule.on === on && rule.pattern.test(String(subject).slice(0, 4000)));

export const lessonKey = (rule) => rule.lesson.slice(0, 80);

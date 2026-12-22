// Verifies this machine matches plugins.txt, refs.txt, claude/ and the tools the installers add. Exit 1 on any mismatch.
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseLessons } from './claude/hooks/lessons.mjs';
import { SCREEN_SKILLS, findSkill } from './claude/hooks/skills.mjs';
import { additions, guardHooks, guardsMissing, missing, readSettings } from './settings-merge.mjs';

const kit = dirname(fileURLToPath(import.meta.url));
const dest = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');

// The programs the handbook's checks call. Both installers install every one.
export const tools = ['gh', 'gitleaks', 'semgrep', 'osv-scanner', 'bun', 'ccusage', 'uv'];

// True when a command runs on this machine. It runs from the kit folder, never from the
// folder the user stands in (on Windows that folder is searched for programs first), and
// a command that hangs counts as not running.
export const runs = (command) => {
  try {
    execSync(command, { cwd: kit, stdio: 'ignore', timeout: 60000 });
    return true;
  } catch {
    return false;
  }
};

// One problem line for each key of the kit's settings that this machine's settings lack.
export function settingsProblems(current, wanted) {
  if (current === null) return ['settings.json: cannot be read as a JSON object; repair the file, then run bash update.sh'];
  return missing(current, wanted).map((key) => `settings.json: ${key} is missing; run bash update.sh`);
}

// True when the guard file, run the way Claude Code runs it, refuses a file write through the shell.
// A guard that is switched on but answers nothing would look fine in the settings and guard nothing.
export function guardAnswers(guardFile = join(kit, 'claude', 'hooks', 'guard.mjs')) {
  const event = { hook_event_name: 'PreToolUse', session_id: 'check', tool_name: 'Bash', tool_input: { command: 'echo x > a.txt' } };
  try {
    // Started without a shell: the file's path is an argument, never a part of a command line.
    const out = execFileSync(process.execPath, [guardFile], { cwd: kit, input: JSON.stringify(event), encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'], timeout: 20000 });
    return JSON.parse(out).hookSpecificOutput.permissionDecision === 'deny';
  } catch {
    return false;
  }
}

// One problem line for each guard that is not switched on in this machine's settings, and one when the guard file does not answer.
export function guardProblems(settings, wanted, answers) {
  const out = settings === null ? [] : guardsMissing(settings, wanted).map((event) => `settings.json: the guard for ${event} is not switched on; run bash update.sh`);
  if (!answers()) out.push('guards: claude/hooks/guard.mjs does not refuse a file write through the shell; run node --test in the ai-company folder');
  return out;
}

// One problem line for each "when:" or "block:" line of a lessons file that the guards cannot use.
export function ruleProblems(folder) {
  return ['kit.md', 'SKILL.md'].flatMap((name) => {
    try {
      return parseLessons(readFileSync(join(folder, name), 'utf8')).problems.map((problem) => `lessons: ${name}: ${problem}`);
    } catch {
      return [];
    }
  });
}

// One problem line for each file of the kit's linked folders that this machine's config folder lacks.
export function linkProblems(kitFolder, configFolder) {
  const out = [];
  for (const folder of ['agents', 'rules', 'templates']) {
    for (const name of readdirSync(join(kitFolder, folder))) {
      if (!existsSync(join(configFolder, folder, name))) out.push(`${folder}/${name}: not linked into ${configFolder}`);
    }
  }
  return out;
}

// Problems with the lessons skill. kit.md is the kit's file, the same on every laptop;
// SKILL.md is the laptop's own file and must tell the reader to read kit.md too.
export function lessonsProblems(folder) {
  const own = join(folder, 'SKILL.md');
  if (!existsSync(own)) return ['lessons: your own lessons file is missing; run bash update.sh'];
  const out = [];
  if (!existsSync(join(folder, 'kit.md'))) out.push('lessons: kit.md, the lessons that come with the kit, is missing');
  let text = '';
  try {
    text = readFileSync(own, 'utf8');
  } catch {
    return [...out, 'lessons: your own lessons file cannot be read'];
  }
  // The same words update.sh looks for before it adds the pointer line.
  if (!text.includes('`kit.md` beside this file')) out.push('lessons: your own lessons file does not point to kit.md; run bash update.sh');
  return out;
}

// One problem line for each skill of skills.txt that is not in place. A row with the third
// word `program` also needs its own command-line program, which answers `<name> version`.
export const skillProblems = (list, hasSkill, works) =>
  list.flatMap(([repo, name, how]) => [
    ...(hasSkill(name) ? [] : [`${repo}: skill ${name} missing; run bash update.sh`]),
    ...(how === 'program' && !works(`${name} version`) ? [`${name}: its program does not run; run bash update.sh, then open a new terminal`] : []),
  ]);

// One problem line for each tool that does not run.
export const toolProblems = (names, works) =>
  names.filter((name) => !works(`${name} --version`)).map((name) => `${name}: not installed; run the installer again`);

// How many commits this copy of the kit is behind its branch on GitHub. 0 when that cannot
// be known: no network, or a branch that follows nothing. `git` runs one git command in the kit folder.
export function commitsBehind(git) {
  try {
    git('fetch --quiet');
  } catch {
    // No network: what the last fetch learned still counts.
  }
  try {
    return Number(git('rev-list --count HEAD..@{u}')) || 0;
  } catch {
    return 0;
  }
}

export const rows = (file) =>
  readFileSync(join(kit, file), 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split(/\s+/));

// Returns the list of problems; empty means the machine matches.
export function problems(wanted, installed) {
  const out = [];
  for (const [, id, state] of wanted) {
    if (id === '-') continue;
    // A plugin can be listed once per scope; the user-scope entry is the one the kit manages.
    const found = installed.find((p) => p.id === id && p.scope === 'user');
    if (!found) out.push(`${id}: not installed`);
    else if (found.enabled !== (state === 'on')) out.push(`${id}: should be ${state}`);
  }
  return out;
}

// The skills from outside that screens are built with: the design skill sends every session to
// their files, and the screen guard asks only for the ones it finds. A laptop without one would
// build screens without it and nothing would say so.
export const screenSkillProblems = (find) =>
  SCREEN_SKILLS.filter((name) => !find(name)).map((name) => `${name} skill: its SKILL.md is not in ~/.claude/plugins/cache; run bash update.sh`);

// pstack leads on code work, and the handbook sends every session to two of its files: her main
// file and her notes for Claude Code. A laptop without them would do code work with no method.
export const PSTACK_FILES = ['skills/poteto-mode/SKILL.md', 'docs/harness/claude-code.md'];
// versions: the folder names under ~/.claude/plugins/cache/cursor-plugins/pstack. has(version, file)
// says whether that folder holds the file.
export const pstackProblems = (versions, has) => {
  if (!versions.length) return ['pstack: its files are not in ~/.claude/plugins/cache/cursor-plugins/pstack; run bash update.sh'];
  return versions.some((version) => PSTACK_FILES.every((file) => has(version, file)))
    ? []
    : [`pstack: no installed version holds ${PSTACK_FILES.join(' and ')}; the handbook sends every session to them`];
};

// Every file in the rules folder loads into every session, and the folder is a link into this
// repo: a file an outside tool wrote there would steer every session. pstack-models.md is the one
// file from outside: her setup-pstack writes it, and it holds only a model and an effort per role.
export const RULE_FILES = ['pstack-models.md', 'security.md', 'skill-map.md', 'testing.md'];
// The models file must keep the shape her setup writes: a budget line, then one line per role.
export const modelsProblems = (text) => {
  if (text === null) return ['rules/pstack-models.md: missing; type /pstack:setup-pstack in a session'];
  const out = [];
  if (!/^# budget: (small|medium|large) \(/m.test(text)) out.push('rules/pstack-models.md: no budget line; type /pstack:setup-pstack in a session');
  const strange = text.split(/\r?\n/).filter((line) => line.trim() && !line.startsWith('#') && !/^[a-z][a-z ,-]*: [a-z0-9 ,-]+$/.test(line));
  if (strange.length) out.push(`rules/pstack-models.md: ${strange.length} line(s) are not "role: model effort"; the file loads into every session, look at it`);
  return out;
};
export const strayRuleProblems = (files) =>
  files.filter((file) => file.endsWith('.md') && !RULE_FILES.includes(file)).map((file) => `rules/${file}: not a rule of the kit, and it loads into every session; look at it, then remove it`);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const wanted = rows('plugins.txt');
  const installed = JSON.parse(execSync('claude plugin list --json', { encoding: 'utf8' }));
  const bad = problems(wanted, installed);
  for (const [repo] of rows('refs.txt')) {
    if (!existsSync(join(dest, 'vendor', repo.split('/')[1], '.git'))) bad.push(`${repo}: reference repo missing`);
  }
  bad.push(...skillProblems(rows('skills.txt'), (name) => existsSync(join(dest, 'skills', name, 'SKILL.md')), runs));
  bad.push(...lessonsProblems(join(dest, 'skills', 'lessons')));
  bad.push(...linkProblems(join(kit, 'claude'), dest));
  const handbook = join(dest, 'CLAUDE.md');
  if (!existsSync(handbook)) bad.push('CLAUDE.md: missing; run bash update.sh');
  else if (readFileSync(handbook, 'utf8') !== readFileSync(join(kit, 'claude', 'CLAUDE.md'), 'utf8')) {
    bad.push('CLAUDE.md: differs from the repo copy');
  }
  const settings = readSettings(join(dest, 'settings.json'));
  bad.push(...settingsProblems(settings, additions()));
  try {
    bad.push(...guardProblems(settings, guardHooks(), guardAnswers));
  } catch (error) {
    bad.push(`guards: ${error.message}`);
  }
  bad.push(...ruleProblems(join(dest, 'skills', 'lessons')));
  // The screen guard sends a session to this file; without it the guard would wait for a read of nothing.
  if (!existsSync(join(dest, 'skills', 'design', 'SKILL.md'))) bad.push('design skill: skills/design/SKILL.md is missing; run bash update.sh');
  bad.push(...screenSkillProblems((name) => findSkill(dest, name)));
  // Rule files in a subfolder load too.
  if (existsSync(join(dest, 'rules'))) bad.push(...strayRuleProblems(readdirSync(join(dest, 'rules'), { recursive: true })));
  const pstackDir = join(dest, 'plugins', 'cache', 'cursor-plugins', 'pstack');
  bad.push(...pstackProblems(existsSync(pstackDir) ? readdirSync(pstackDir) : [], (version, file) => existsSync(join(pstackDir, version, file))));
  const models = join(dest, 'rules', 'pstack-models.md');
  bad.push(...modelsProblems(existsSync(models) ? readFileSync(models, 'utf8') : null));
  if (!runs('claude mcp get playwright')) {
    bad.push('playwright: browser connection missing; run: claude mcp add --scope user playwright npx @playwright/mcp@latest');
  }
  bad.push(...toolProblems(tools, runs));
  // A pull that failed leaves an old company in place; without this line the check would still say OK.
  const behind = commitsBehind((args) => execSync(`git ${args}`, { cwd: kit, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 30000 }));
  if (behind) bad.push(`ai-company: this copy is ${behind} commits behind GitHub; run bash update.sh, and if its pull fails run git status in ${kit}`);
  if (bad.length) {
    console.error('FAIL\n' + bad.map((b) => '  ' + b).join('\n'));
    process.exit(1);
  }
  console.log(`OK: ${wanted.filter((r) => r[1] !== '-').length} plugins, ${rows('refs.txt').length} reference repos, ${rows('skills.txt').length} GitHub skills, handbook, settings, guards and tools in place.`);
  // semgrep can be installed and still unable to scan (seen on Windows). The laptop still
  // matches the kit, so this is a warning: the lead then reports that semgrep did not run.
  if (!runs('semgrep scan -e "eval(...)" --lang js --metrics off --quiet check.mjs')) {
    console.log('WARN: semgrep is installed but cannot scan on this laptop. Security checks run without it; say so in every report.');
  }
}

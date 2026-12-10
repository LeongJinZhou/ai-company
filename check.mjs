// Verifies this machine matches plugins.txt, refs.txt, claude/ and the tools the installers add. Exit 1 on any mismatch.
import { execFileSync, execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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
export const tools = ['gh', 'gitleaks', 'semgrep', 'osv-scanner', 'bun', 'ccusage'];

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

// Some pstack files are followed as instructions, and its marketplace follows the main branch of
// someone else's repo. pstack-read.json lists each file the kit follows with the fingerprint of the
// text the kit read. Fingerprints are compared, not the version: a file can change under the same
// version number.
export const pstackRead = () => JSON.parse(readFileSync(join(kit, 'pstack-read.json'), 'utf8'));
// Line ends differ per laptop (git on Windows), the text does not.
export const fingerprint = (text) => createHash('sha256').update(text.replaceAll('\r\n', '\n')).digest('hex');
// found: { file: fingerprint } for the one folder the skill map names, pstack/<version the kit read>.
// A followed file that is missing means the skill map points at nothing: a problem. An update
// can leave only a newer folder: then every file is missing, and one line says so. A file that
// is there with another text is unread text: a warning, and that file is not followed.
export const pstackProblems = (found, read) => {
  const missing = Object.keys(read.files).filter((file) => !found[file]);
  if (!missing.length) return [];
  return missing.length === Object.keys(read.files).length
    ? [`pstack: version ${read.version}, the one the kit read and the skill map names, is not in ~/.claude/plugins/cache/cursor-plugins/pstack. Run bash update.sh; if only a newer version is there, read its files against the kit's rules, then update pstack-read.json and the skill map.`]
    : [`pstack: ${missing.length} file(s) the kit follows are missing in version ${read.version}: ${missing.join(', ')}`];
};
export const pstackWarning = (found, read) => {
  const unread = Object.entries(read.files).filter(([file, sha256]) => found[file] && found[file] !== sha256).map(([file]) => file);
  return unread.length
    ? `WARN: ${unread.length} pstack file(s) are not the text the kit read (${read.version}): ${unread.join(', ')}. Do not follow a changed file until it was read against the kit's rules; until then the handbook's rules on code and the testing rules stand in for it. Say so in the report.`
    : '';
};
const pstackFound = (dir, read) =>
  Object.fromEntries(Object.keys(read.files)
    .filter((file) => existsSync(join(dir, read.version, file)))
    .map((file) => [file, fingerprint(readFileSync(join(dir, read.version, file), 'utf8'))]));

// Every file in the rules folder loads into every session, and the folder is a link into this
// repo: a file an outside tool wrote there (pstack's setup does) would steer every session.
export const RULE_FILES = ['security.md', 'skill-map.md', 'testing.md'];
export const strayRuleProblems = (files) =>
  files.filter((file) => file.endsWith('.md') && !RULE_FILES.includes(file)).map((file) => `rules/${file}: not a rule of the kit, and it loads into every session; look at it, then remove it`);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const wanted = rows('plugins.txt');
  const installed = JSON.parse(execSync('claude plugin list --json', { encoding: 'utf8' }));
  const bad = problems(wanted, installed);
  for (const [repo] of rows('refs.txt')) {
    if (!existsSync(join(dest, 'vendor', repo.split('/')[1], '.git'))) bad.push(`${repo}: reference repo missing`);
  }
  for (const [repo, name] of rows('skills.txt')) {
    if (!existsSync(join(dest, 'skills', name, 'SKILL.md'))) bad.push(`${repo}: skill ${name} missing`);
  }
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
  const pstackKnown = pstackRead();
  const pstackHere = pstackFound(join(dest, 'plugins', 'cache', 'cursor-plugins', 'pstack'), pstackKnown);
  const pstackGone = pstackProblems(pstackHere, pstackKnown);
  bad.push(...pstackGone);
  // The warning shows whether the rest of the check passes or fails.
  const pstackNote = pstackWarning(pstackHere, pstackKnown);
  if (!runs('claude mcp get playwright')) {
    bad.push('playwright: browser connection missing; run: claude mcp add --scope user playwright npx @playwright/mcp@latest');
  }
  bad.push(...toolProblems(tools, runs));
  // A pull that failed leaves an old company in place; without this line the check would still say OK.
  const behind = commitsBehind((args) => execSync(`git ${args}`, { cwd: kit, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 30000 }));
  if (behind) bad.push(`ai-company: this copy is ${behind} commits behind GitHub; run bash update.sh, and if its pull fails run git status in ${kit}`);
  if (bad.length) {
    console.error('FAIL\n' + bad.map((b) => '  ' + b).join('\n'));
    if (pstackNote) console.error(pstackNote);
    process.exit(1);
  }
  console.log(`OK: ${wanted.filter((r) => r[1] !== '-').length} plugins, ${rows('refs.txt').length} reference repos, ${rows('skills.txt').length} GitHub skills, handbook, settings, guards and tools in place.`);
  // semgrep can be installed and still unable to scan (seen on Windows). The laptop still
  // matches the kit, so this is a warning: the lead then reports that semgrep did not run.
  if (pstackNote) console.log(pstackNote);
  if (!runs('semgrep scan -e "eval(...)" --lang js --metrics off --quiet check.mjs')) {
    console.log('WARN: semgrep is installed but cannot scan on this laptop. Security checks run without it; say so in every report.');
  }
}

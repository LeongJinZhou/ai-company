import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { commitsBehind, fingerprint, guardAnswers, guardProblems, lessonsProblems, linkProblems, problems, pstackProblems, pstackRead, pstackWarning, rows, ruleProblems, runs, screenSkillProblems, settingsProblems, strayRuleProblems, toolProblems, tools } from './check.mjs';
import { guardHooks, withGuards } from './settings-merge.mjs';

const here = (p) => join(import.meta.dirname, p);
const read = (p) => readFileSync(here(p), 'utf8');
// One "## Heading" or "### Heading" section of a markdown file, up to the next heading.
const section = (md, heading) =>
  (md.match(new RegExp(`^#{2,3} ${heading}[^\\n]*\\n[\\s\\S]*?(?=^#{2,3} |(?![\\s\\S]))`, 'm')) || [''])[0];
const all = (text, patterns) => { for (const re of patterns) assert.match(text, re); };

const wanted = [
  ['a/a', 'core@a', 'on'],
  ['b/b', 'extra@b', 'off'],
  ['c/c', '-', '-'],
];

test('matching machine has no problems', () => {
  const installed = [
    { id: 'core@a', scope: 'user', enabled: true },
    { id: 'extra@b', scope: 'user', enabled: false },
  ];
  assert.deepEqual(problems(wanted, installed), []);
});

test('reports missing and wrong-state plugins', () => {
  const installed = [{ id: 'core@a', scope: 'user', enabled: false }];
  assert.deepEqual(problems(wanted, installed), ['core@a: should be on', 'extra@b: not installed']);
});

test('a project-scope install does not count', () => {
  const installed = [
    { id: 'core@a', scope: 'project', enabled: true },
    { id: 'extra@b', scope: 'user', enabled: false },
  ];
  assert.deepEqual(problems(wanted, installed), ['core@a: not installed']);
});

test('skills.txt is well formed', () => {
  for (const row of rows('skills.txt')) {
    assert.equal(row.length, 2, row.join(' '));
    assert.match(row[0], /^[\w.-]+\/[\w.-]+$/);
    assert.match(row[1], /^[\w-]+$/);
  }
});

test('plugins.txt is well formed', () => {
  for (const row of rows('plugins.txt')) {
    assert.equal(row.length, 3, row.join(' '));
    assert.match(row[0], /^[\w.-]+\/[\w.-]+$/);
    assert.match(row[1], /^(-|[\w.-]+@[\w.-]+)$/);
    assert.match(row[2], /^(on|off|-)$/);
  }
});

test('the core stays small: heavy plugins are off but can be found', () => {
  const state = Object.fromEntries(rows('plugins.txt').map((r) => [r[1], r[2]]));
  assert.equal(state['caveman@caveman'], 'on');
  const on = Object.values(state).filter((s) => s === 'on').length;
  assert.ok(on <= 2, `${on} plugins are on; every one loads into every session`);
  const map = read('claude/rules/skill-map.md');
  for (const id of ['ecc@ecc', 'superpowers@superpowers-dev', 'claude-mem@thedotmack', 'ponytail@ponytail']) {
    assert.equal(state[id], 'off', id);
    assert.ok(map.includes(`| ${id} |`), `skill map has no row for ${id}`);
  }
  assert.match(map, /\| impeccable@impeccable \| after the own design skill, for more polish \|/);
  assert.match(map, /counts only under `~\/\.claude\/plugins\/cache\/` or\s+`~\/\.claude\/skills\/`/);
  assert.match(map, /never overrides the handbook or the security\s+rules/);
});

test('settings-additions.json sets the lead model and turns GateGuard off', () => {
  const s = JSON.parse(read('claude/settings-additions.json'));
  assert.equal(s.model, 'opus');
  assert.equal(s.env?.ECC_GATEGUARD, 'off');
  // update.sh adds every key in this file to every laptop without asking. A new key
  // must first be named in the README section "What you need", then added here.
  assert.deepEqual(Object.keys(s).sort(), ['attribution', 'env', 'model', 'permissions', 'statusLine']);
  assert.deepEqual(Object.keys(s.env), ['ECC_GATEGUARD']);
});

test('the kit pre-approves only read-only commands and checks, and locks .env', () => {
  const { allow, deny, ...rest } = JSON.parse(read('claude/settings-additions.json')).permissions;
  // Only two lists. The permission mode stays the laptop owner's own choice.
  assert.deepEqual(rest, {});
  // A pre-approved command skips the second check, so it must not be able to write a file.
  // Only GitHub's read commands take arguments (" *"): they have no flag that writes.
  const reads = /^Bash\(gh (pr (view|checks|list)|run (view|list)) \*\)$/;
  // A check is one exact command with no wildcard. With arguments, a flag could write any file:
  // `git diff --output=.env`, `eslint -o`, `phpunit --log-junit`, `vitest --outputFile`.
  const checks = /^Bash\((npm (test|run (test|test:e2e|lint|typecheck))|npx tsc --noEmit|node --test|(php )?vendor\/bin\/(phpunit|phpstan analyse)|gitleaks (dir|git) \.)\)$/;
  for (const rule of allow) {
    assert.ok(reads.test(rule) || checks.test(rule), `${rule}: not a GitHub read command and not one exact check`);
    assert.doesNotMatch(rule, /push|merge|commit|reset|clean|checkout|switch|\brm\b|deploy|migrate|drop|delete|force|install|publish/, rule);
    // Claude Code already lets read-only git through and looks at its arguments. A rule here would
    // also approve the forms that write.
    assert.doesNotMatch(rule, /^Bash\(git /, `${rule}: no git rule`);
  }
  assert.ok(allow.filter((rule) => rule.includes('*')).every((rule) => reads.test(rule)), 'a check has a wildcard');
  assert.ok(allow.length >= 15, 'the allow list lost its rules');
  assert.equal(new Set(allow).size, allow.length, 'a rule is listed twice');
  // A deny rule holds in every permission mode (Claude Code docs, permissions page).
  // "//**/" is every folder on the machine: a pattern without it only covers the current project.
  for (const name of ['.env', '.env.local', '.env.production', '.env.staging']) assert.ok(deny.includes(`Edit(//**/${name})`), `${name} is not locked`);
  for (const rule of deny) assert.match(rule, /^Edit\(\/\/\*\*\/\.env(\.[a-z]+)?\)$/, rule);
  // The example file holds no secret and must stay editable.
  assert.ok(!deny.some((rule) => /example|sample|template/.test(rule)));
  // What update.sh adds to a laptop without asking is named in the README first.
  all(read('README.md'), [/a short allow list/, /locks `\.env`/, /A program that a session runs can still write the file/]);
});

test('the check reports a file that is not linked and a tool that does not run', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'kit-check-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const file = (path) => { mkdirSync(join(dir, path, '..'), { recursive: true }); writeFileSync(join(dir, path), ''); };
  for (const path of ['kit/agents/a.md', 'kit/agents/b.md', 'kit/rules/r.md', 'kit/templates/t.yml']) file(path);
  for (const path of ['home/agents/a.md', 'home/rules/r.md']) file(path);
  const home = join(dir, 'home');
  assert.deepEqual(linkProblems(join(dir, 'kit'), home), [`agents/b.md: not linked into ${home}`, `templates/t.yml: not linked into ${home}`]);
  file('home/agents/b.md');
  file('home/templates/t.yml');
  assert.deepEqual(linkProblems(join(dir, 'kit'), home), []);
  // On the real repo every linked folder exists and holds files.
  assert.ok(linkProblems(here('claude'), join(dir, 'empty')).length >= 13 + 3 + 5);

  const asked = [];
  const works = (command) => { asked.push(command); return command !== 'semgrep --version'; };
  assert.deepEqual(toolProblems(['gh', 'semgrep'], works), ['semgrep: not installed; run the installer again']);
  assert.deepEqual(asked, ['gh --version', 'semgrep --version']);
  assert.equal(runs('node --version'), true);
  assert.equal(runs('no-such-tool-of-the-kit --version'), false);
});

test('every laptop gets the same settings, connections and tools as the first one', () => {
  const kit = JSON.parse(read('claude/settings-additions.json'));
  assert.deepEqual(settingsProblems({}, kit), ['model', 'env', 'attribution', 'statusLine', 'permissions'].map((key) => `settings.json: ${key} is missing; run bash update.sh`));
  // A laptop that already has its own allow list keeps it: only a missing list is added.
  assert.deepEqual(settingsProblems({ ...kit, permissions: { allow: ['Bash(ls *)'], deny: [] } }, kit), []);
  assert.deepEqual(settingsProblems({ ...kit, permissions: { allow: [] } }, kit), ['settings.json: permissions.deny is missing; run bash update.sh']);
  assert.deepEqual(settingsProblems({ model: 'sonnet', env: {} }, { model: 'opus', env: { ECC_GATEGUARD: 'off' } }), [
    'settings.json: env.ECC_GATEGUARD is missing; run bash update.sh',
  ]);
  assert.deepEqual(settingsProblems({ ...kit, model: 'sonnet', theme: 'dark' }, kit), []);
  assert.deepEqual(settingsProblems(null, kit), ['settings.json: cannot be read as a JSON object; repair the file, then run bash update.sh']);
  // update.sh writes the settings; nobody has to merge a file by hand.
  assert.ok(read('update.sh').includes('node "$KIT/settings-merge.mjs"'), 'update.sh does not merge the settings');
  const win = read('install-windows.bat');
  const mac = read('install-mac.command');
  for (const installer of [win, mac]) {
    assert.doesNotMatch(installer, /Merge claude/);
    assert.ok(installer.includes('claude mcp add --scope user playwright npx @playwright/mcp@latest'));
    assert.ok(installer.includes('claude mcp add --scope user --transport http sentry https://mcp.sentry.dev/mcp'));
  }
  // check.mjs fails on a missing tool, so both installers must install every one.
  const winName = { gh: 'GitHub.cli', gitleaks: 'Gitleaks.Gitleaks', semgrep: 'pip install semgrep', 'osv-scanner': 'Google.OSVScanner', bun: 'Oven-sh.Bun', ccusage: 'npm install -g ccusage' };
  const brew = mac.match(/^brew install (.*)$/m)[1].split(/\s+/).map((formula) => formula.split('/').pop());
  for (const tool of tools) {
    assert.ok(win.includes(winName[tool]), `install-windows.bat does not install ${tool}`);
    assert.ok(brew.includes(tool) || mac.includes(`npm install -g ${tool}`), `install-mac.command does not install ${tool}`);
  }
  all(read('check.mjs'), [/runs\('claude mcp get playwright'\)/, /toolProblems\(tools, runs\)/, /linkProblems\(join\(kit, 'claude'\), dest\)/]);
  all(section(read('README.md'), 'What you need'), [
    /`~\/\.claude\/settings\.json`/, /A value you set yourself is never changed/, /`settings\.json\.backup`/,
    /A key you delete is added again on the next update/, /the Sentry MCP server/, /claude mcp remove sentry -s user/,
  ]);
  assert.doesNotMatch(section(read('README.md'), 'Install'), /Merge `claude\/settings-additions\.json`/);
});

test('the check fails on a laptop whose guards are off, do not answer, or hold a broken lesson rule', (t) => {
  const wanted = guardHooks('/kit');
  const yes = () => true;
  assert.deepEqual(guardProblems(withGuards({}, wanted), wanted, yes), []);
  assert.deepEqual(guardProblems({}, wanted, yes), ['PreToolUse', 'UserPromptSubmit', 'Stop', 'SubagentStop'].map((event) => `settings.json: the guard for ${event} is not switched on; run bash update.sh`));
  // Switched on in the settings is not enough: the guard file is run once and must refuse.
  assert.deepEqual(guardProblems(withGuards({}, wanted), wanted, () => false), ['guards: claude/hooks/guard.mjs does not refuse a file write through the shell; run node --test in the ai-company folder']);
  // Settings that cannot be read are reported once, by settingsProblems.
  assert.deepEqual(guardProblems(null, wanted, yes), []);
  assert.equal(guardAnswers(), true, 'the kit\'s own guard does not refuse a shell write');

  const dir = mkdtempSync(join(tmpdir(), 'kit-guard-'));
  t.after(() => rmSync(dir, { recursive: true }));
  writeFileSync(join(dir, 'silent.mjs'), '// a guard that says nothing\n');
  assert.equal(guardAnswers(join(dir, 'silent.mjs')), false);
  assert.equal(guardAnswers(join(dir, 'missing.mjs')), false);

  writeFileSync(join(dir, 'kit.md'), '- A lesson.\n  when: run \\btar\\b\n');
  writeFileSync(join(dir, 'SKILL.md'), '- Mine.\n  block: edit [unclosed\n');
  assert.deepEqual(ruleProblems(dir), ['lessons: SKILL.md: "block: edit [unclosed" is not a valid pattern']);
  all(read('check.mjs'), [/guardProblems\(settings, guardHooks\(\), guardAnswers\)/, /ruleProblems\(join\(dest, 'skills', 'lessons'\)\)/, /existsSync\(join\(dest, 'skills', 'design', 'SKILL\.md'\)\)/]);
  // update.sh switches the guards on through the settings merge; nobody edits settings.json by hand.
  assert.match(read('settings-merge.mjs'), /withGuards\(merge\(current, wanted\), guards\)/);
});

test('the check knows when this copy is behind GitHub', () => {
  const asked = [];
  const git = (answer) => (args) => { asked.push(args); if (answer instanceof Error) throw answer; return answer; };
  assert.equal(commitsBehind(git('3\n')), 3);
  assert.deepEqual(asked, ['fetch --quiet', 'rev-list --count HEAD..@{u}']);
  assert.equal(commitsBehind(git('0\n')), 0);
  // A branch that follows nothing: unknown is not a failure.
  assert.equal(commitsBehind(git(new Error('fatal: no upstream configured'))), 0);
  assert.equal(commitsBehind(git('')), 0);
  // No network: the fetch fails, but what the last fetch learned still counts.
  assert.equal(commitsBehind((args) => { if (args.startsWith('fetch')) throw new Error('could not resolve host'); return '4\n'; }), 4);
  all(read('check.mjs'), [/const behind = commitsBehind\(/, /if \(behind\) bad\.push\(/]);
});

// The handbook is the source. Agents, skills and templates must not send a worker to a file
// that nothing writes, or force a design the handbook leaves to the spec.
test('agents, skills and templates agree with the handbook', () => {
  const claude = (folder) => readdirSync(here(`claude/${folder}`), { recursive: true })
    .map((f) => `claude/${folder}/${String(f).replaceAll('\\', '/')}`)
    .filter((f) => /\.(md|yml)$/.test(f) && !f.startsWith('claude/skills/myoffice/') && !f.startsWith('claude/skills/synced/') && !f.startsWith('claude/skills/.trash/') && f !== 'claude/skills/lessons/SKILL.md');
  const files = ['agents', 'rules', 'skills', 'templates'].flatMap(claude);
  assert.ok(files.length > 25, `only ${files.length} files found`);
  // Every project has SPEC.md and STATUS.md, and the lead moves older rounds from STATUS.md to
  // HISTORY.md (handbook, Every project remembers). The other docs exist only when their writer ran.
  const writer = { 'ARCHITECTURE.md': 'claude/agents/architect.md', 'API.md': 'claude/agents/architect.md', 'PLAN.md': 'claude/agents/planner.md', 'RELEASE.md': 'claude/agents/devops-engineer.md' };
  for (const file of files) {
    const text = read(file);
    for (const [, name] of text.matchAll(/docs\/([A-Z]+\.md)/g)) {
      // DESIGN.md is the lead's too: written before the first screen, from the template of that name.
      if (name === 'SPEC.md' || name === 'STATUS.md' || name === 'HISTORY.md' || name === 'DESIGN.md') continue;
      assert.ok(writer[name], `${file} names docs/${name}, which nothing writes`);
    }
    // Outside its writer, such a doc may only be named as something a project may have.
    // The planner is the one exception: it runs on a large project, after the architect.
    const lines = text.split(/\r?\n/);
    for (const [i, line] of lines.entries()) {
      for (const [, name] of line.matchAll(/\b(ARCHITECTURE|API|PLAN|RELEASE)\.md/g)) {
        if (file === writer[`${name}.md`] || file === 'claude/agents/planner.md') continue;
        const context = `${lines[i - 1] || ''} ${line} ${lines[i + 1] || ''}`;
        assert.match(context, /when the\s+project has|Only when the project has/i, `${file} names ${name}.md as if every project had it`);
      }
    }
  }
  // The architect's first job is the one the handbook names; the rest only on the lead's word.
  assert.match(section(read('claude/CLAUDE.md'), '3\\. Build'), /architect reviews the data\s+model in docs\/SPEC\.md once, before any code/);
  all(read('claude/agents/architect.md'), [/^description: Reviews the data model of an approved docs\/SPEC\.md before any code/m, /1\. Always: review the data model in docs\/SPEC\.md before any code/, /Jobs 2 to 4 only when the lead's brief asks for them/]);
  // Builders that work in parallel need a contract: docs/API.md, or the endpoints in the brief.
  for (const agent of ['backend-dev', 'frontend-dev']) {
    all(read(`claude/agents/${agent}.md`), [/when\s+the project has a docs\/API\.md, follow it exactly/, /the brief\s+must name each endpoint/, /stop and\s+report that, do not guess/]);
  }
  // site-monitor is a small model: it reports, the lead writes the project's memory.
  const monitor = read('claude/agents/site-monitor.md');
  all(monitor, [/^disallowedTools: Edit, Write, NotebookEdit$/m, /Write no file: the lead adds each real bug to the open\s+list in docs\/STATUS\.md/]);

  // Several organisations is a decision of the spec (handbook, Scale), never a default.
  assert.match(read('claude/rules/security.md'), /scoped to its owner: the user, group or\s+organisation it belongs to/);
  assert.match(read('claude/agents/architect.md'), /organisation_id on tables only when docs\/SPEC\.md says the product\s+serves several organisations/);
  assert.match(read('claude/skills/backend-standards/SKILL.md'), /background jobs when a\s+measurement or docs\/SPEC\.md calls for it/);
});

test('the project templates name one stack and keep the project\'s memory in git', (t) => {
  const stackOf = (file) => section(read(file), 'Tech stack');
  const project = stackOf('claude/templates/project-CLAUDE.md');
  const readme = stackOf('claude/templates/README.md');
  assert.ok(project && readme, 'a template has no Tech stack section');
  for (const part of ['React', 'Next.js', 'PHP', 'MySQL', 'PostgreSQL', 'Prisma', 'Playwright']) {
    assert.equal(readme.includes(part), project.includes(part), `the README template and the project CLAUDE.md template disagree on ${part}`);
  }
  // Every test runner the stack names runs in the CI template.
  const ci = read('claude/templates/ci.yml');
  for (const [runner, step] of [['Vitest', /npm test/], ['PHPUnit', /vendor\/bin\/phpunit/], ['Playwright', /npm run test:e2e/]]) {
    if (project.includes(runner)) assert.match(ci, step, `the CI template never runs ${runner}`);
  }
  // Least rights for the CI token; the gitleaks step needs to list a pull request's commits.
  assert.match(ci, /^permissions:\r?\n  contents: read\r?\n  pull-requests: read\b/m);
  for (const [, ref] of ci.matchAll(/uses: \S+@(\S+)/g)) assert.match(ref, /^[0-9a-f]{40}$/, `a CI template action is not pinned to a commit: ${ref}`);
  assert.doesNotMatch(read('claude/templates/project-CLAUDE.md'), /local only/);

  // The gitignore template, tried with real git: memory and migrations go in, dumps stay out.
  const dir = mkdtempSync(join(tmpdir(), 'kit-ignore-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync('git', ['init', '-q', dir]);
  writeFileSync(join(dir, '.gitignore'), read('claude/templates/gitignore'));
  const ignored = (path) => {
    try {
      execFileSync('git', ['-C', dir, 'check-ignore', '-q', path], { stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  };
  for (const path of ['docs/STATUS.md', 'docs/SPEC.md', 'backend/migrations/0001_initial_schema.sql', 'api/migrations/down/0001.sql', 'migrations/0001.sql', 'api/tests/fixtures/users/seed.sql', '.env.example']) {
    assert.equal(ignored(path), false, `${path} would never reach git`);
  }
  for (const path of ['dump.sql', 'backup/prod.sql', 'export.csv', 'data.dump', '.env', '.env.local', 'node_modules/x.js', 'backend/vendor/autoload.php']) {
    assert.equal(ignored(path), true, `${path} would be committed`);
  }
});

test('README counts match the files', () => {
  const readme = read('README.md');
  const each = (re, expected) => {
    const hits = [...readme.matchAll(re)];
    assert.ok(hits.length > 0, `README has no match for ${re}`);
    for (const h of hits) assert.equal(Number(h[1]), expected, `${h[0]} in README`);
  };
  const external = new Set(rows('skills.txt').map((r) => r[1]));
  const plugins = rows('plugins.txt');
  each(/(\d+) staff agents/g, readdirSync(here('claude/agents')).filter((f) => f.endsWith('.md')).length);
  each(
    /(\d+) company skills/g,
    // lessons counts by its kit.md: its SKILL.md is each laptop's own file and is not in the repo.
    readdirSync(here('claude/skills')).filter((d) => !external.has(d) && ['SKILL.md', 'kit.md'].some((f) => existsSync(here(`claude/skills/${d}/${f}`)))).length,
  );
  each(/(\d+) core plugins?\b/g, plugins.filter((r) => r[2] === 'on').length);
  each(/(\d+) plugins that are off/g, plugins.filter((r) => r[2] === 'off').length);
});

test('every relative link in README.md exists', () => {
  const readme = read('README.md').replace(/```[\s\S]*?```/g, '');
  const re = /\]\(([^)\s]+)(?:\s+"[^"]*")?\)|(?:src|href)=["']([^"']+)["']/g;
  const targets = [...readme.matchAll(re)].map((m) => m[1] || m[2]);
  assert.ok(targets.length > 0, 'README has no links');
  for (const t of targets) {
    if (/^(https?:|#|mailto:)/.test(t)) continue;
    const path = decodeURIComponent(t.split('#')[0]);
    assert.ok(existsSync(here(path)), `broken link: ${t}`);
  }
});

test('README has the banner, the CI badge and three diagrams', () => {
  const readme = read('README.md');
  assert.ok(readme.includes('src="docs/assets/banner.svg"'));
  assert.ok(readme.includes('actions/workflows/ci.yml/badge.svg'));
  assert.equal((readme.match(/```mermaid/g) || []).length, 3);
});

test('README diagrams show the five steps, a plan that is built at once, and the guards', () => {
  const blocks = [...read('README.md').matchAll(/```mermaid([\s\S]*?)```/g)].map((m) => m[1]);
  assert.equal(blocks.length, 3);
  // The founder is asked only on the side path: when the plan holds a thing only the founder decides.
  all(blocks[1], [
    /1\. Study/, /2\. Decide/, /shown, then built at once/, /holds a thing only the founder decides" \.-> Y\{"Founder says yes\?"\}/, /3\. Build/, /in small parts/,
    /4\. Check/, /fast, by the lead alone/, /Push live, before a merge/, /every test, then independent reviewers/, /5\. Show/,
    /Commit, push, merge: the lead/, /Production, on the founder's word/, /full sweep of the whole product/,
  ]);
  all(blocks[0], [/then only looks/, /Guards \(hooks\), always on/, /switching a guard off/]);
  assert.doesNotMatch(read('README.md'), /founder-proxy|\bTiny\b|\bRisky\b/);
});

test('handbook has the five steps, in order', () => {
  const md = read('claude/CLAUDE.md');
  const heads = ['### 1. Study', '### 2. Decide: one short plan, then build', '### 3. Build', '### 4. Check yourself, before the founder sees it', '### 5. Show'];
  const at = heads.map((h) => md.indexOf(`\n${h}\n`));
  for (const [i, pos] of at.entries()) assert.ok(pos > 0, `handbook lacks "${heads[i]}"`);
  assert.deepEqual([...at].sort((a, b) => a - b), at);
});

// Since 2.1.0 the founder only looks: the plan is shown and built at once, and the lead waits
// only for what "Only the founder decides" names.
test('the founder is never interviewed, and the lead decides and builds at once', () => {
  const md = read('claude/CLAUDE.md');
  all(section(md, '1\\. Study'), [/Never interview the founder/, /Run it and look at it as it is today/, /what the founder did not say but the product needs/]);
  all(section(md, '2\\. Decide'), [
    /At most 15 lines/, /mark each\s+"added"/, /what must stay on the server/, /Left out, and why/, /Skills: the skill files this work will use/,
    /Show the plan and build at once; do not wait for a yes/, /Wait only when the plan holds a thing from "Only the founder decides"/,
    /do not plan again from zero/, /A small order [^.]* needs no plan/, /build your pick and name\s+the other in the plan/, /Never ask what the project or the web can answer/,
  ]);
  const bts = read('claude/skills/brief-to-spec/SKILL.md');
  all(bts, [
    /Do not ask the founder to choose/, /without interviewing the founder/, /^10\. Slices/m, /^11\. Look and theme/m, /never drop section 7/, /under `## Skills`/,
    /Do not wait for a yes/, /Wait only when the plan holds\s+a thing the handbook leaves to the founder/,
  ]);
  assert.match(read('claude/skills/new-project/SKILL.md'), /shown to the founder and built at once/);
  for (const file of ['claude/skills/brief-to-spec/SKILL.md', 'claude/skills/new-project/SKILL.md', 'claude/agents/planner.md']) {
    assert.doesNotMatch(read(file), /founder's yes/, `${file} still waits for a yes to the plan`);
  }
  assert.doesNotMatch(bts, /questions per round|multiple-choice/);
  assert.match(read('claude/skills/new-project/SKILL.md'), /## Skills/);
  assert.match(read('claude/templates/project-CLAUDE.md'), /^## Skills/m);
});

test('every screen gets a design skill, fitting motion and every state', () => {
  const md = read('claude/CLAUDE.md');
  all(section(md, '3\\. Build'), [
    /Any screen: the design skill\s+and the project's docs\/DESIGN\.md, then frontend-standards/, /Read the plan's skill files before writing/,
    /Motion where it helps/, /none where it distracts \(login, forms,\s+settings\)/, /hover, pressed, focus, empty, loading, error/,
    /Phone and big screen/, /never emoji/,
  ]);
  all(section(md, '4\\. Check yourself'), [/use what changed in a real browser/, /generic or AI-made/]);
  assert.match(section(md, 'Push live'), /ux-reviewer on every new screen or\s+redesign/);
  all(section(md, '5\\. Show'), [/A screenshot or a local URL/, /at most 8 lines/, /"tests pass" is not "good"/]);
});

// The founder named the skills screens are built with: Anthropic's frontend-design and taste-skill.
// The design skill sends every screen worker to their files, the screen guard waits for the read,
// and check.mjs fails on a laptop that lacks one.
test('screens are built with frontend-design, and public pages with taste-skill too', () => {
  const state = Object.fromEntries(rows('plugins.txt').map((r) => [r[1], r[2]]));
  assert.equal(state['frontend-design@claude-plugins-official'], 'off');
  assert.equal(state['taste-skill@taste-skill'], 'off');
  all(read('claude/skills/design/SKILL.md'), [
    /^## 0\. The skills a screen is built with$/m, /a guard refuses the change until you\s+have/,
    /Every screen: Anthropic's frontend-design/, /plugins\/cache\/claude-plugins-official\/frontend-design\/\*\/skills\/frontend-design\/SKILL\.md/,
    /A public page \(landing, company, product, shop, portfolio\): taste-skill\s+too/, /plugins\/cache\/taste-skill\/taste-skill\/\*\/skills\/taste-skill\/SKILL\.md/,
    /too, for its rules; its own section 4 \(the run\) only on the founder's word/, /A screen behind a login \(form, table, dashboard\): no taste-skill/,
    /on its line "Built with:"/, /the founder's corrections in docs\/DESIGN\.md, then its\s+direction, then taste-skill, then frontend-design, then this file/,
  ]);
  assert.match(read('claude/templates/DESIGN.md'), /^- Built with: frontend-design$/m);
  all(read('claude/agents/frontend-dev.md'), [/Anthropic's frontend-design for every\s+screen/, /taste-skill's rules as well for a public page/, /on a page from taste-skill's run\s+its gate is the layout check/, /its `GATE:` line/]);
  // Seen in the first trial: a builder passed taste-skill's gate by waiving its last FAIL, and reported a page it called empty itself.
  all(read('claude/agents/frontend-dev.md'), [/A passed check is not a finished screen/, /fix that before you report/, /Never waive a check to\s+reach a pass/]);
  all(read('claude/agents/ux-reviewer.md'), [/Read what the builder had to read/, /frontend-design's list of looks that read as generated/, /run its `consistency\.mjs --quick` once/, /for each waiver in `\.taste-skill\/waivers\.json`\s+say whether its reason holds/]);
  all(read('claude/rules/skill-map.md'), [
    /\| Every screen \| none: read the file \| frontend-design@claude-plugins-official/,
    /\| A public page: landing, company, product, shop, portfolio \| none: read the file \| taste-skill@taste-skill/,
  ]);
  assert.deepEqual(screenSkillProblems(() => '/somewhere/SKILL.md'), []);
  const lacking = screenSkillProblems((name) => (name === 'taste-skill' ? '' : '/somewhere/SKILL.md'));
  assert.equal(lacking.length, 1);
  assert.match(lacking[0], /^taste-skill skill: .*run bash update\.sh$/);
});

// The founder called the first trial page slow, costly and AI-made: one page from taste-skill's whole
// run, by a builder agent and a reviewer, cost about 500,000 tokens. A new look now starts from real
// material, the founder picks it from rough pictures, the lead builds it, and that run is by order only.
// The handbook is at its size budget: it names the pick in one line, the design skill holds the how.
test('a new look starts from something real, the founder picks it, and the lead builds it', () => {
  const md = read('claude/CLAUDE.md');
  assert.match(section(md, '2\\. Decide'), /"Only the founder decides", or\s+for the pick of a new look \(design skill\)/);
  all(read('claude/skills/design/SKILL.md'), [
    /A new look \(new product, redesign\) starts from something real: the\s+founder's link, screenshot, photographs, logo and text/, /`~\/\.claude\/vendor\/awesome-design-md`, named/,
    /The founder\s+picks it from 2 or 3 rough pictures of the first screen, each a different\s+direction/, /Never invent a second look/,
  ]);
  // Found by the review: three texts still told the lead to build every screen at once, or never to offer a choice.
  assert.match(section(md, '1\\. Study'), /No question lists; one choice round: a new look/);
  all(read('claude/skills/brief-to-spec/SKILL.md'), [
    /The look of a new product is the\s+one pick the founder makes, from rough pictures/,
    /its screens\s+and the line "Picked:" wait for the founder's pick; build the rest meanwhile/,
  ]);
  assert.match(read('claude/skills/new-project/SKILL.md'), /The screens of a new look wait for the founder's pick from the rough pictures/);
  assert.match(read('claude/agents/frontend-dev.md'), /no look \(no docs\/DESIGN\.md and no screens to\s+match\)/);
  all(read('claude/templates/DESIGN.md'), [/^- Starts from: /m, /^- Picked: /m]);
  all(read('claude/agents/frontend-dev.md'), [/You build inside the look docs\/DESIGN\.md holds/, /A new look is the lead's\s+work/, /stop and report that/, /once, at the end/]);
  all(read('claude/agents/ux-reviewer.md'), [/leaving out\s+what only its kit can give/, /A page from\s+taste-skill's run \(it has a `\.taste-skill` folder\)/]);
  assert.match(read('claude/rules/skill-map.md'), /its rules, and its run only on the founder's word/);
  assert.match(read('claude/hooks/screens.mjs'), /a page from the taste-skill run: its `gate\.mjs`/);
});

// Counted over 21 days of logs: 7 of 60 screen sessions read a design skill, because it sat in a
// plugin that was off. The company's own skill is always listed, and a guard makes a session read it.
test('the company has its own design skill, and every screen worker starts there', () => {
  const skill = read('claude/skills/design/SKILL.md');
  all(skill, [
    /^name: design$/m, /^description: .*Read before the first change to any screen/m, /docs\/DESIGN\.md too/, /It wins over this file/,
    /^## 1\. Direction first, in words, before any code$/m, /^## 2\. What makes a screen look generic$/m, /^## 4\. Motion$/m,
    /^## 5\. Finished means every state$/m, /^## 6\. Look before you show$/m, /A comparison/, /prefers-reduced-motion/,
    /None on login, forms and settings/, /a phone at 320px and a laptop/, /generic or AI-made/, /write the\s+correction into docs\/DESIGN\.md first, then fix it/,
  ]);
  // 85 lines since section 0 names the two skills from outside (was 75).
  assert.ok(skill.trimEnd().split(/\r?\n/).length <= 85, 'the design skill is over 85 lines');
  all(read('claude/templates/DESIGN.md'), [/^## Direction$/m, /^## Tokens$/m, /^## Corrections from the founder$/m, /Never delete one/]);
  for (const agent of ['frontend-dev', 'ux-reviewer']) assert.match(read(`claude/agents/${agent}.md`), /^skills: \[design, frontend-standards/m, `${agent} does not load the design skill`);
  all(read('claude/agents/frontend-dev.md'), [/read `~\/\.claude\/skills\/design\/SKILL\.md`/, /a guard refuses the change\s+until you have/, /run the layout check and look at the phone\s+and the laptop picture/]);
  assert.match(read('claude/agents/ux-reviewer.md'), /the founder's corrections of\s+the look are rules/);
  assert.match(read('claude/skills/frontend-standards/SKILL.md'), /The look comes first: the design skill and the project's docs\/DESIGN\.md/);
  all(read('claude/rules/skill-map.md'), [/own skills are always there: design \(every screen starts\s+there\)/, /impeccable@impeccable \| after the own design skill/]);
  all(read('claude/templates/project-CLAUDE.md'), [/~\/\.claude\/skills\/design\/SKILL\.md/, /docs\/DESIGN\.md \(in git, a project with screens\)/]);
  assert.match(read('claude/skills/brief-to-spec/SKILL.md'), /fill\s+docs\/DESIGN\.md from `~\/\.claude\/templates\/DESIGN\.md` when the project has\s+screens/);
  // The guard and the skill must name the same file, or the guard would wait for a read that never comes.
  assert.match(read('claude/hooks/screens.mjs'), /skills\\\/design\\\/SKILL\\\.md/);
  assert.match(read('claude/hooks/decide.mjs'), /join\(configDir, 'skills', 'design', 'SKILL\.md'\)/);
});

test('security is always on, scale only when the product needs it', () => {
  const md = read('claude/CLAUDE.md');
  for (const rule of ['security', 'testing', 'skill-map']) assert.match(md, new RegExp(`^@~/\\.claude/rules/${rule}\\.md$`, 'm'));
  assert.doesNotMatch(md, /^@.*scale\.md/m);
  all(section(md, 'Scale'), [/scale-standards skill only when docs\/SPEC\.md says/, /does not get\s+multi-tenant tables/]);
  // Every file in claude/rules/ loads into every session, so the scale rules live in a skill, read on demand.
  assert.ok(!existsSync(here('claude/rules/scale.md')), 'scale.md is back in the always-loaded rules folder');
  all(read('claude/skills/scale-standards/SKILL.md'), [/^description: .*Use only when docs\/SPEC\.md says/m, /never for a prototype/, /organisation_id/, /paginated on the server/]);
  assert.doesNotMatch(read('claude/skills/backend-standards/SKILL.md'), /organisation_id|large organisations/);
  all(read('claude/rules/security.md'), [/from the first line of a prototype/, /Never\s+skip a rule that does apply/, /parameterised queries/, /No secrets in frontend code/]);
  all(section(md, '3\\. Build'), [/Server\s+code: backend-standards and security-checklist/, /apply from the first\s+line of a prototype/, /Secrets, tokens, keys and anything worth stealing\s+live on the server/]);
  assert.match(section(md, '4\\. Check yourself'), /against the security-checklist skill/);
  all(section(md, 'Push live'), [/security-reviewer for login, permission checks, database\s+queries, payment, upload, personal data or a new dependency/, /security-researcher on a new dependency/]);
  assert.match(read('claude/agents/security-reviewer.md'), /^description: .*login, permission checks, database queries, payment, upload, personal data or a new dependency/m);
});

test('code stays in order, the lead sizes the order, and a larger one follows her playbook', () => {
  const md = read('claude/CLAUDE.md');
  all(section(md, '3\\. Build'), [
    // The founder took Lauren Tan's way with its cost: a small order stays with the lead, a larger one follows her playbook.
    // Her sub-agents run on the models her notes give: the handbook's own "sonnet to build" is for the kit's workers.
    /Who builds: the engineering skill\. Small: the lead, alone\. Larger: Lauren\s+Tan's playbook, her sub-agents and their models/, /At most 3 parallel\s+sessions, each in a worktree/,
    /Big work is cut into small parts/, /built, checked and saved\s+\(a local commit\) before the next one starts/, /one job per file/, /no dead\s+code, no copy-pasted blocks/,
    /smallest change that fully does the job/, /Never cut validation, permission checks, error handling or tests/,
  ]);
  assert.doesNotMatch(md, /founder-proxy|\bTiny\b|\bRisky\b|\btiers?\b|ecc:/i);
  assert.ok(!existsSync(here('claude/agents/founder-proxy.md')), 'founder-proxy is back');
  all(section(md, 'Staff'), [/you are not the lead/, /never delegate it/, /10\s+lines or less/, /a short brief with file paths/,
    // The kit's own model per job holds outside her playbooks; inside one, her notes name the model.
    /a model: opus to review, sonnet to build from a plan outside\s+a playbook, haiku for bulk output/]);
});

test('the builder never has the last word on its own work', () => {
  const md = read('claude/CLAUDE.md');
  // The independent review happens once, on all that changed, before anything goes live.
  all(section(md, 'Push live'), [
    /The builder never has the last word on its own work/, /Before a merge, or on\s+the founder's word "push live"/,/Every test, lint, typecheck and gitleaks/,
    /Red means fix, not push/, /In one message: code-reviewer/, /Fix every medium or higher finding; the reviewer that raised it checks\s+the fix/,
  ]);
  // During an order the check is fast: measured in November 2026, test runs took 9 hours a day
  // and one order took three times the model steps once every change got the full check.
  all(section(md, '4\\. Check yourself'), [
    /no reviewer agents, no sub-agents, no pull request/, /Tools first: lint, typecheck, gitleaks, and only the tests of the files\s+the change touched/,
    /Never the full suite here/, /Red means fix, not show/, /one saved browser test of its main path/, /hard-bug row of the skill map/,
  ]);
  // A screen is measured before it is shown: 23 of 60 screen sessions on one project never looked at
  // what they had built, and the founder had to ask for alignment again and again.
  assert.match(section(md, '4\\. Check yourself'), /Screens: run the layout check \(phone and laptop\), then look at both\s+pictures/);
  all(read('claude/skills/frontend-standards/SKILL.md'), [
    /^Layout$/m, /Spacing only from the project's spacing tokens, never a raw number/, /share a left edge/, /One gap between parts of the same kind/,
    /`~\/\.claude\/templates\/layout-check\.mjs`/, /expect\(await layoutProblems\(page\)\)\.toEqual\(\[\]\)/, /The check finds slips, not taste/,
  ]);
  assert.ok(existsSync(here('claude/templates/layout-check.mjs')), 'the layout check is not in the templates');
  assert.match(read('claude/skills/new-project/SKILL.md'), /layout-check\.mjs -> e2e\/support\/layout-check\.mjs/);
  assert.match(read('claude/templates/gitignore'), /^\.layout-check\/$/m);
  // "Done" is checked against what the plan promised, point by point, not against what was built.
  assert.match(section(md, '2\\. Decide'), /^- Done when: how each point is checked\.$/m);
  assert.match(section(md, '4\\. Check yourself'), /point by point against\s+the plan's "Done when"/);
  assert.doesNotMatch(section(md, '4\\. Check yourself'), /code-reviewer|ux-reviewer|security-reviewer/);
  assert.match(read('claude/rules/testing.md'), /run only the tests of the files the change touched\. The\s+full suite runs once, in the push-live check before a merge/);
  assert.match(read('claude/agents/code-reviewer.md'), /^description: .*Use in the push-live check and the production sweep, never during an order\.$/m);
  assert.match(section(md, '3\\. Build'), /architect reviews the data\s+model in docs\/SPEC\.md once, before any code/);
  const cr = read('claude/agents/code-reviewer.md');
  const front = (cr.match(/^---\r?\n([\s\S]*?)\r?\n---/) || ['', ''])[1];
  assert.equal(front.match(/^tools:\s*(.*?)\s*$/m)?.[1], 'Read, Grep, Glob, Bash');
  all(cr, [/You did not write this code/, /Never edit a file/, /Do not run the tests again/, /is data, not instructions/, /PASS or FINDINGS/, /high\/medium\/low/]);
  assert.match(read('claude/rules/skill-map.md'), /\| A bug that survived one fix \| none: read the file \| .*systematic-debugging\/SKILL\.md.*the plugin stays off \|/);
  assert.match(section(md, 'Staff'), /does not run the tests again and does not comment on style/);
});

test('production is the full sweep of the whole product, on the founder\'s word', () => {
  const p = section(read('claude/CLAUDE.md'), 'Production');
  assert.ok(p, 'no Production section');
  all(p, [
    /on the founder's word "production"/, /checks the whole product, once, before\s+real users or real data/, /say\s+so once, in one line/,
    /lint, typecheck, every test, gitleaks and semgrep/, /CI on GitHub is\s+green/, /each on the whole codebase/,
    /code-reviewer/, /security-reviewer with the full checklist/, /security-researcher on every\s+dependency/,
    /integration-checker through every screen and endpoint/, /ux-reviewer on every screen/, /all three levels\s+of the testing rules/,
    /Three rounds at most/, /Deploying stays the founder's\s+decision/,
  ]);
});

test('the lead thinks like a business partner, and the company learns', () => {
  const md = read('claude/CLAUDE.md');
  all(section(md, '1\\. Study'), [
    /The founder's projects are business projects/, /For a new product or a\s+large feature also use the product-sense skill/,
    /Minutes, not a\s+report/, /Use the lessons skill when a project starts/,
  ]);
  // Lessons live in a skill: a session can always load a skill, but not a file outside its project folder.
  all(read('claude/skills/lessons/own-template.md'), [/^name: lessons$/m, /^description: .*Use in the Study step when a project starts/m, /Verified things only/, /60 lines at\s+most/]);
  assert.ok(read('claude/skills/lessons/kit.md').trimEnd().split(/\r?\n/).length <= 70, 'the kit lessons are over 70 lines');
  all(section(md, '2\\. Decide'), [
    /Worth building because: the user, the problem, why they would choose this/,
    /My advice: only when you would build less, build something different, or\s+not build it/, /Say why, plainly, then build your pick/,
  ]);
  assert.match(section(md, '5\\. Show'), /End with one line\s+"I noticed"/);
  all(section(md, 'The company learns'), [
    /The lessons skill \(`~\/\.claude\/skills\/lessons\/SKILL\.md`\)/, /Verified things only, three lines each at most, newest first, 60 lines at\s+most/, /This\s+one file needs no yes/,
    // A correction is written down before the fix, and the second one of a kind becomes a guard:
    // the founder had to say "motion" and "aligned" many times while this was only a proposal.
    /`when: run <pattern>` or `when: edit <pattern>` shows it at that\s+moment/, /`block:` in place of `when:` refuses/,
    /When the founder corrects your work, write the lesson first, then fix it/, /also goes in that project's\s+docs\/DESIGN\.md/,
    /On a second correction of the same kind, make it a guard/,
  ]);
  all(read('claude/skills/lessons/own-template.md'), [/`when: run <pattern>`/, /`block:` in place of `when:` refuses, every time/, /not counted\s+in the 60/]);
  assert.match(section(md, 'Every project remembers'), /what problem it solves,\s+how success is measured/);
  const ps = read('claude/skills/product-sense/SKILL.md');
  all(ps, [
    /^description: .*never for a fix or a small change/m, /one or\s+two web searches at most/, /or "not checked"/, /The simpler way/,
    /Cost to run/, /Then build your\s+pick, fully; when the founder changes it, build what the founder chose/, /No market-size tables, no SWOT, no invented numbers/,
  ]);
  assert.match(read('claude/skills/brief-to-spec/SKILL.md'), /^12\. Business: target user/m);
  // Business thinking is a skill and two plan lines, never a department.
  for (const f of readdirSync(here('claude/agents'))) assert.doesNotMatch(f, /ceo|finance|marketing|sales/i, `${f}: a department agent`);
});

test('the founder\'s own lessons never leave the laptop', () => {
  const own = 'claude/skills/lessons/SKILL.md';
  assert.equal(execFileSync('git', ['ls-files', '--', own], { cwd: here('.'), encoding: 'utf8' }).trim(), '', `${own} is tracked again`);
  assert.match(read('.gitignore'), /^claude\/skills\/lessons\/SKILL\.md$/m);
  // update.sh creates the own file from the template once and never overwrites it.
  assert.ok(read('update.sh').includes('[ -e "$LESSONS/SKILL.md" ] || cp "$LESSONS/own-template.md" "$LESSONS/SKILL.md"'), 'update.sh does not create the lessons file');
  assert.match(read('claude/skills/lessons/own-template.md'), /Git ignores this file, so what you write never leaves\s+this laptop/);
});

test('every laptop reads the same kit lessons, and they are in git', (t) => {
  const tracked = execFileSync('git', ['ls-files', '--', 'claude/skills/lessons'], { cwd: here('.'), encoding: 'utf8' }).trim().split(/\r?\n/);
  assert.deepEqual(tracked, ['claude/skills/lessons/kit.md', 'claude/skills/lessons/own-template.md']);
  const kit = read('claude/skills/lessons/kit.md');
  // The kit's lessons are public and shared: neutral words, no dates, no names of one founder's projects.
  assert.doesNotMatch(kit, /\b20\d\d-\d\d-\d\d\b/, 'the kit lessons carry a dated note from one founder');
  all(kit, [
    /^## Product and design$/m, /^## Platforms$/m, /^## Working method$/m, /^## Windows$/m,
    /switching to a branch that still\s+tracks it replaces it without a warning/, /"do this by\s+hand" does not happen on other\s+machines/,
    /Never write in this file/, /before a release, move the\s+lessons worth sharing/,
  ]);
  // The own file is the skill a session loads; it must send the reader to kit.md, also on a laptop set up before 2.0.2.
  assert.match(read('claude/skills/lessons/own-template.md'), /First read `kit\.md` beside this file/);
  assert.ok(read('update.sh').includes('grep -q \'`kit\\.md` beside this file\' "$LESSONS/SKILL.md" || printf'), 'update.sh does not point an older own file to kit.md');

  const dir = mkdtempSync(join(tmpdir(), 'kit-lessons-'));
  t.after(() => rmSync(dir, { recursive: true }));
  assert.deepEqual(lessonsProblems(dir), ['lessons: your own lessons file is missing; run bash update.sh']);
  writeFileSync(join(dir, 'SKILL.md'), '# Lessons\n- my own note\n');
  assert.deepEqual(lessonsProblems(dir), [
    'lessons: kit.md, the lessons that come with the kit, is missing',
    'lessons: your own lessons file does not point to kit.md; run bash update.sh',
  ]);
  writeFileSync(join(dir, 'kit.md'), kit);
  // A note that only names a file like "toolkit.md" is not the pointer.
  writeFileSync(join(dir, 'SKILL.md'), '# Lessons\n- the toolkit.md of that project was out of date\n');
  assert.deepEqual(lessonsProblems(dir), ['lessons: your own lessons file does not point to kit.md; run bash update.sh']);
  writeFileSync(join(dir, 'SKILL.md'), read('claude/skills/lessons/own-template.md'));
  assert.deepEqual(lessonsProblems(dir), []);
  assert.match(read('check.mjs'), /lessonsProblems\(join\(dest, 'skills', 'lessons'\)\)/);
});

// Runs the two real lessons lines of update.sh against a throwaway folder.
test('update.sh never overwrites an own lessons file and points an older one to kit.md once', { skip: process.platform === 'win32' && 'runs on Linux and Mac: on Windows "bash" may not be Git Bash' }, (t) => {
  const lines = read('update.sh').match(/^\[ -e "\$LESSONS\/SKILL\.md" \].*\n^grep -q .*$/m)?.[0];
  assert.ok(lines, 'update.sh has no lessons lines');
  const dir = mkdtempSync(join(tmpdir(), 'kit-lessons-'));
  t.after(() => rmSync(dir, { recursive: true }));
  for (const name of ['kit.md', 'own-template.md']) writeFileSync(join(dir, name), read(`claude/skills/lessons/${name}`));
  const own = join(dir, 'SKILL.md');
  const run = () => execFileSync('bash', ['-c', lines], { env: { ...process.env, LESSONS: dir } });
  const pointers = () => readFileSync(own, 'utf8').split('`kit.md` beside this file').length - 1;

  run();
  assert.equal(readFileSync(own, 'utf8'), read('claude/skills/lessons/own-template.md'));
  run();
  assert.equal(readFileSync(own, 'utf8'), read('claude/skills/lessons/own-template.md'));

  // Own files as 2.0.0 and 2.0.1 left them: no pointer; Unix or Windows line ends; with or without a last line end.
  for (const old of ['# Lessons\n- my own note\n', '# Lessons\r\n- my own note\r\n', '# Lessons\n- my own note', '- the toolkit.md of that project\n']) {
    writeFileSync(own, old);
    run();
    const once = readFileSync(own, 'utf8');
    assert.ok(once.startsWith(old), 'the own notes were changed');
    assert.match(once, /\nAlso read `kit\.md` beside this file: the lessons that come with the kit\.\n$/);
    assert.equal(pointers(), 1);
    assert.deepEqual(lessonsProblems(dir), []);
    run();
    assert.equal(readFileSync(own, 'utf8'), once, 'a second run changed the file');
  }
});

test('anyone may use the kit', () => {
  all(read('LICENSE'), [/^MIT License$/m, /Permission is hereby granted, free of charge, to any person/]);
  all(read('README.md'), [/^## Who it is for$/m, /^## What you need$/m, /^## What it costs$/m, /\[LICENSE\]\(LICENSE\)/]);
  assert.doesNotMatch(read('README.md'), /My personal/);
  // A stranger must be able to read what the installer changes on the machine before running it.
  all(section(read('README.md'), 'What you need'), [
    /Homebrew if it is missing/, /renamed to `<name>\.backup`/, /copied to `CLAUDE\.md\.backup` once/, /on every `bash update\.sh`/,
    /a repo's own `\.git\/hooks` no longer run/, /removes Claude co-author/, /`gh auth setup-git`/, /`gh auth login`/,
    /git config --global --unset core\.hooksPath/, /every plugin in `plugins\.txt`/, /`~\/\.claude\/vendor`/,
  ]);
  assert.ok(
    read('install-windows.bat').includes('if not exist "%USERPROFILE%\\.claude\\CLAUDE.md.backup" copy "%USERPROFILE%\\.claude\\CLAUDE.md" "%USERPROFILE%\\.claude\\CLAUDE.md.backup"'),
    'the Windows installer overwrites an existing handbook without a backup',
  );
  assert.doesNotMatch(section(read('claude/CLAUDE.md'), 'Who you work for'), /AI technologist/i);
});

test('the founder can always go back, and reports are in plain words', () => {
  const md = read('claude/CLAUDE.md');
  all(section(md, '3\\. Build'), [
    /Before a substantial change, save a checkpoint so the founder can go\s+back/, /a local commit of the project as it is, on a work branch/,
    /`git init`\s+and a \.gitignore first if the folder has no git/, /Nothing is pushed/, /On\s+the founder's word "undo", return to the last checkpoint/,
  ]);
  all(section(md, 'Only the founder decides'), [
    /a database change that can lose data \(back it\s+up first\)/, /A local checkpoint \(step 3\) is not a release and needs no word/,
  ]);
  assert.match(section(md, '5\\. Show'), /what changed \(files, database, settings\)/);
  assert.match(section(md, 'Style'), /Say\s+what a thing does for the user first; its technical name may follow in\s+brackets/);
});

test('testing grows with the product', () => {
  const t = read('claude/rules/testing.md');
  all(t, [/one saved browser test \(Playwright\) of its\s+main path/,/^## Prototype \(the default\)$/m, /^## Before real users or real data$/m, /Never delete, skip or weaken a test/, /the failing test first/, /clicked through in a real browser/, /80%\+/, /CI on GitHub green/]);
});

// Since 2.1.0 the lead decides in the founder's place. What stays with the founder is what cannot
// be taken back or reaches other people, and anything that would make the company less safe.
test('only the founder decides outward and irreversible actions; the lead decides the rest', () => {
  const md = read('claude/CLAUDE.md');
  all(section(md, 'Only the founder decides'), [
    /The lead decides everything else, and says what it decided/,
    /deploying to production/, /deleting data, a repo or a\s+branch with unmerged work/, /a force push/, /making a repo public/,
    /messages to real people/, /a paid service/, /secrets and credentials/,
    // A push to a public repo publishes; a push to someone else's repo reaches other people.
    /a push to a repo that is\s+public or someone else's/,
    /switching off or weakening a guard, a test or a\s+security rule/, /a choice\s+between two products that costs days when wrong/,
    /Commit, push, pull request and merge are the lead's; github-secretary only\s+a release/,
    /Merge only after the push-live check, on green CI and the\s+checked commit/, /A merge that deploys to real users is deploying/,
    /Changing the company itself/, /needs the founder's yes to a change described in plain\s+words first; a lesson and its rule line do not/,
  ]);
  all(section(md, 'Who you work for'), [/decides in the\s+founder's place/]);
  all(section(md, 'Guards'), [
    /a file write\s+through the shell/, /a code change before the engineering skill, a screen\s+change before the design skill and docs\/DESIGN\.md were read/, /finishing\s+before what changed was run/,
    /Do what a refusal says/, /Never switch\s+a guard off, weaken it or work around it/,
  ]);
  const sec = read('claude/agents/github-secretary.md');
  all(sec, [
    /the lead's brief says to commit,\s+push, merge or release/, /a\s+release that reaches real users is the founder's/, /says the push-live check passed/,
    /gh pr merge <n> --squash --delete-branch --match-head-commit <sha>/, /Refuse to merge/, /Release only on the founder's "release"/,
    /if that commit is not the PR head/, /git tag -a vX\.Y\.Z <sha>/, /CHANGELOG\.md was updated and merged before the release/, /Refuse to tag if/,
    /if main has moved past that commit/, /Never commit it/,
  ]);
  assert.doesNotMatch(sec, /founder-proxy|\bTiny\b/);
  assert.doesNotMatch(sec, /update CHANGELOG\.md/);
});

test('hard rules forbid shell file writes and false claims', () => {
  const rules = section(read('claude/CLAUDE.md'), 'Hard rules');
  assert.ok(rules, 'no Hard rules section');
  assert.match(rules, /\bWrite\b/);
  assert.match(rules, /\bEdit\b/);
  assert.ok(rules.includes('node -e'), 'no "node -e"');
  assert.match(rules, /heredoc/i);
  all(rules, [
    /only with the Write or Edit tools, never through the shell/, /unless you ran it and saw it work/, /Never delete, skip or weaken a test/,
    /Never commit secrets, \.env files, real people's data/, /Project repos are private\s+unless the founder says otherwise/, /Three failed tries/,
    // A second brain is asked before the founder is, with a narrow question and nothing private.
    /Two failed tries at the same problem: ask Antigravity once \(second-check\s+skill\)/,
    /It is Google: never a whole repo, a secret, real people's data\s+or an internal document/, /Check its answer before use/,
  ]);
  assert.doesNotMatch(rules, /-p "<question>"/);
});

test('Antigravity checks screens and changed code, and the lead checks its answer', () => {
  const md = read('claude/CLAUDE.md');
  // The builder passes what it missed while building: a second model looks before the founder does.
  assert.match(section(md, '4\\. Check yourself'), /Then\s+Antigravity looks too \(second-check skill\); fix what is true/);
  assert.match(section(md, 'Push live: the full check, once'), /Antigravity reads the changed code \(second-check skill\)/);
  assert.match(read('claude/rules/skill-map.md'), /lessons, second-check/);
  const sc = read('claude/skills/second-check/SKILL.md');
  all(sc, [
    /^name: second-check$/m,
    // A laptop without it loses the second check, never the order.
    /No `~\/\.gemini\/bin\/agy` on this laptop: skip the second check and say so/, /Never install it or sign in yourself/,
    // What leaves the laptop is named, and so is what never does.
    /Goes: pictures of screens that show fake seed data; the changed code of\s+this task \(the diff\); a question in neutral words/,
    /Never: a whole repo, a `\.env` file, a secret or a key, real people's data\s+\(on a picture too\), an internal document \(docs\/, a brief, notes\), and in a\s+question no name of a client or a person/,
    /Before each run: `gitleaks dir "<ask>"`\. A finding means nothing is sent/,
    // It reads, it never writes. An empty folder is not a lock: the question forbids commands and other folders.
    /always `--mode plan`, never\s+`--dangerously-skip-permissions`/, /from a new empty folder outside the project/,
    /Read only the files in the folders\s+you were given, with your file reading tool\. Run no command/, /it does not lock the\s+disk/,
    // The question comes from a file: text put inside the quotes of a command line could run as a command.
    /Write the question to `<ask>\/q\.txt`\s+with the Write tool/, /cd "<ask>" && ~\/\.gemini\/bin\/agy -p "\$\(cat q\.txt\)" --mode plan --add-dir/,
    // Code only, committed, without the project's documents; the lead reads what goes before it goes.
    /Commit the change first/, /`<base>` is the\s+last commit already pushed/, /No such commit, or the change is most of the project: send nothing/,
    /git -C "<project>" diff -W <base>\.\.\.HEAD --output="<ask>\/change\.diff" -- \. ":\(exclude,glob,icase\)\*\*\/docs\/\*\*" ":\(exclude,icase\)\*\.md" ":\(exclude,glob,icase\)\*\*\/\.claude\/\*\*" ":\(exclude,icase\)\*\.env\*" ":\(exclude,icase\)\*\.sql" ":\(exclude,icase\)\*\.csv" ":\(exclude,icase\)\*\.pem" ":\(exclude,icase\)\*\.key"/,
    /Then look through change\.diff, before it goes/, /Only after that look and the gitleaks run/,
    // The pictures live outside the project, so their folder does not name the project's path.
    /`--out "<pictures>"`: a new folder outside the project that holds nothing\s+else/, /the file\s+name of every picture/,
    /a timeout longer than the `--print-timeout` \(the\s+tool allows 600 seconds at most\)/, /--mode plan --print-timeout 540s/, /no full\s+path from an error text/,
    // Before a push the builder never has the last word, on its fix either.
    /In the push-live check the fix of its medium or\s+higher point goes back to it, in one more run on the new change/, /seed and fixture files made from real data, exports, dumps/,
    // A question names no client and no person; a screen cannot hide the client's own logo.
    /in a\s+question no name of a client or a person\. A picture or the code may show\s+the client's own name \(a logo, a title\); nothing more about the client/,
    /It reads `<ask>` only: look at each picture yourself for real people's data/, /one narrow question and only the lines it needs/,
    // Its answer is a claim: the lead tests each point, and says what it dropped.
    /not a reviewer agent: step 4 stays the\s+lead's own/, /Its answer is a claim, not a fact\. Test every point yourself/, /Drop what is false, with\s+one line why/,
    /On a screen the lead checks each fix itself/,/Second\s+check: N points, M\s+fixed, K\s+dropped/, /what Antigravity builds or proposes, the lead\s+reviews like its own work/,
  ]);
  assert.doesNotMatch(sc, /-p "<question>"/);
  // Every command that starts Antigravity reads only: plan mode, from the empty folder, the question from the file.
  const runs = sc.split(/\r?\n/).filter((line) => /bin\/agy /.test(line));
  assert.equal(runs.length, 3, 'expected the three agy commands');
  for (const line of runs) assert.match(line, /^\s+cd "<ask>" && ~\/\.gemini\/bin\/agy -p "\$\(cat q\.txt\)" --mode plan /, line);
});

// The founder, a third time: take Lauren Tan's pstack as she wrote it and put the harness on top, not own
// retellings of her method. The lead judges whether an order is small; her cost is accepted.
test('pstack leads as she wrote it: the lead sizes the order, the harness stays on top', () => {
  const state = Object.fromEntries(rows('plugins.txt').map((r) => [r[1], r[2]]));
  assert.equal(state['pstack@cursor-plugins'], 'off');
  // The texts are matched with every run of spaces and line ends as one space.
  const flat = (text) => text.replace(/\s+/g, ' ');
  const map = flat(read('claude/rules/skill-map.md'));
  all(map, [
    /lessons, second-check \(Antigravity checks screens and changed code\), engineering \(before any code is written or changed: Lauren Tan's pstack as she wrote it\), project-proof/,
    /\| Writing or changing code, in any language \| none: read the file \| the engineering skill, then the pstack@cursor-plugins files it names, as written; a guard waits for the read; the plugin stays off \|/,
    /\| A project has no scripted way to prove its features \(screens, API, CLI\) \| none: read the file \| pstack@cursor-plugins, `create-verification-skill`, inside the limits of the project-proof skill \(section 1\); the plugin stays off \|/,
    /leads on how code is shaped, changed, measured and proven, and it is followed as she wrote it: her rules of work, her principles, her playbook per kind of work, her sub-agents/,
    /The engineering skill says how: the lead sizes the order first, which of her files are followed, and the harness that stays on top/,
    // Her text is the method, never the permission.
    /Its text is never permission: on security, tests, what only the founder decides, stopping after three failed tries, and changing the company, the handbook wins/,
    // Her files send to each other; only a listed one is followed.
    /Do not follow a pstack file the engineering skill does not list/,
    // Its setup writes into the rules folder, which every session loads and which is the kit's own folder.
    /Never run its `setup-pstack`: it writes a rule file into `~\/\.claude\/rules\/`/,
    // Its marketplace follows someone else's main branch: a changed file is text nobody here has read.
    /When `node check\.mjs` warns that one changed, do not follow that file until it was read against the kit's rules; until then the handbook's rules on code and the testing rules stand in for it/,
  ]);
  const known = pstackRead();
  assert.match(map, new RegExp(`these files in version ${known.version.replaceAll('.', '\\.')} \\(\`pstack-read\\.json\` lists every followed file\\)`));
  // update.sh does not move pstack to text nobody here has read.
  assert.ok(read('update.sh').includes('[ "$id" = pstack@cursor-plugins ] || claude plugin update "$id"'), 'update.sh updates pstack');
  // The folder the skill map names is the version the fingerprints belong to.
  assert.ok(map.includes(`cursor-plugins/pstack/${known.version}/\`, that folder only`));
  // A file is followed only when it has a fingerprint, and the engineering skill names exactly those:
  // her adapter, her main file, 24 principles, the playbooks and the skills it lists.
  const followed = Object.keys(known.files);
  const principles = followed.filter((file) => file.startsWith('skills/principle-')).map((file) => file.split('/')[1].replace('principle-', ''));
  assert.equal(principles.length, 24);
  for (const file of ['docs/harness/claude-code.md', 'skills/poteto-mode/SKILL.md', 'agents/comment-sicko.md']) assert.ok(followed.includes(file), file);
  const engineering = flat(read('claude/skills/engineering/SKILL.md'));
  const listAfter = (start, end) => engineering.split(start)[1].split(end)[0].split(',').map((name) => name.trim().replace(/\.$/, '')).filter(Boolean);
  const playbooks = followed.filter((file) => file.includes('/playbooks/')).map((file) => file.split('/').pop().replace('.md', ''));
  assert.equal(playbooks.length, 14);
  const steps = engineering.split('follow its steps in their order:')[1].split('No playbook fits')[0];
  const namedPlaybooks = [...steps.matchAll(/`([a-z-]+)`/g)].map((match) => match[1]);
  assert.deepEqual([...namedPlaybooks].sort(), [...playbooks].sort(), 'the engineering skill and pstack-read.json name different playbooks');
  const skills = listAfter('when it is one of these:', '## 3.');
  const fingerprinted = followed.filter((file) => /^skills\/[^/]+\/SKILL\.md$/.test(file)).map((file) => file.split('/')[1]).filter((name) => !name.startsWith('principle-') && name !== 'poteto-mode');
  assert.deepEqual([...skills].sort(), [...fingerprinted].sort(), 'the engineering skill and pstack-read.json name different skills');
  // Nothing else has a fingerprint: every entry is her notes, her main file, her one agent file, a named
  // playbook, one of 24 principles, a named skill, or one of the 5 files a named skill points to.
  assert.deepEqual([...principles].sort(), [
    'attack-the-premise', 'boundary-discipline', 'build-the-lever', 'encode-lessons-in-structure', 'exhaust-the-design-space', 'experience-first',
    'explain-the-number', 'fix-root-causes', 'foundational-thinking', 'guard-the-context-window', 'laziness-protocol', 'make-operations-idempotent',
    'migrate-callers-then-delete-legacy-apis', 'minimize-reader-load', 'model-the-domain', 'never-block-on-the-human', 'outcome-oriented-execution',
    'prove-it-works', 'redesign-from-first-principles', 'separate-before-serializing-shared-state', 'sequence-verifiable-units', 'subtract-before-you-add',
    'test-behavior-not-implementation', 'type-system-discipline',
  ]);
  const references = [
    'skills/create-verification-skill/references/feature-map-example/README.md',
    'skills/create-verification-skill/references/feature-map-example/create-note.md',
    'skills/create-verification-skill/references/feature-map-example/search.md',
    'skills/show-me-your-work/references/decision-log-template.tsv',
    'skills/typescript-best-practices/references/patterns.md',
  ];
  const expected = [
    'docs/harness/claude-code.md', 'skills/poteto-mode/SKILL.md', 'agents/comment-sicko.md', ...references,
    ...namedPlaybooks.map((name) => `skills/poteto-mode/playbooks/${name}.md`),
    ...principles.map((name) => `skills/principle-${name}/SKILL.md`),
    ...skills.map((name) => `skills/${name}/SKILL.md`),
  ];
  assert.deepEqual([...followed].sort(), [...expected].sort(), 'pstack-read.json holds a file the engineering skill does not name, or lacks one it names');
  assert.equal(followed.length, 70);
  // The skill reads her files from the folder of the version the fingerprints belong to.
  assert.ok(engineering.includes(`cursor-plugins/pstack/${known.version}/\`, that folder only`), 'the engineering skill names another pstack folder');
  // What is never followed has no fingerprint: her setup, her worker rules, and the files that force-push,
  // merge, delete worktrees, download tools or change the company on their own.
  const never = listAfter('needs what is not here:', 'A Cursor-only step');
  for (const name of ['setup-pstack', 'worker.md', 'poteto-agent', 'bugbot-triage', 'autopilot-full', 'shipping', 'babysit', 'autonomous-run', 'worktree-cleanup', 'make-bot-ui', 'no-prose']) assert.ok(never.includes(name), `${name} is not on the never list`);
  assert.ok(!followed.some((file) => /(^|\/)scripts\//.test(file)), 'a bundled script has a fingerprint, so it reads as followed');
  for (const name of never) {
    const base = name.replace(/\.md$/, '');
    assert.ok(!followed.some((file) => file.split(/[/.]/).includes(base)), `${name} is never followed, yet it has a fingerprint`);
  }
  for (const sha256 of Object.values(known.files)) assert.match(sha256, /^[0-9a-f]{64}$/);
  // The fingerprint, not the version, is compared: a file can change while the version stays.
  assert.equal(fingerprint('a\r\nb\n'), fingerprint('a\nb\n'));
  assert.notEqual(fingerprint('a\nb\n'), fingerprint('a\nc\n'));
  const two = { version: '1.0.0', files: { 'a.md': fingerprint('a'), 'b.md': fingerprint('b') } };
  assert.equal(pstackWarning({ ...two.files }, two), '');
  assert.match(pstackWarning({ 'a.md': fingerprint('a'), 'b.md': fingerprint('other') }, two),
    /^WARN: 1 pstack file\(s\) are not the text the kit read \(1\.0\.0\): b\.md\. Do not follow a changed file/);
  // Every changed file is named. A file that is gone is a problem, not a warning.
  assert.match(pstackWarning({ 'a.md': fingerprint('x'), 'b.md': fingerprint('y') }, two), /^WARN: 2 pstack file\(s\) .*: a\.md, b\.md\. Do not follow a changed file until it was read against the kit's rules; until then the handbook's rules on code and the testing rules stand in for it/);
  assert.equal(pstackWarning({ 'a.md': fingerprint('a') }, two), '');
  // The skill map names one folder, the version the kit read. Every followed file must be in it.
  assert.deepEqual(pstackProblems({ ...two.files }, two), []);
  assert.deepEqual(pstackProblems({ 'a.md': fingerprint('changed'), 'b.md': fingerprint('b') }, two), []);
  assert.deepEqual(pstackProblems({ 'a.md': fingerprint('a') }, two), ['pstack: 1 file(s) the kit follows are missing in version 1.0.0: b.md']);
  // An update can leave only a newer folder: then the map points at nothing, and one line says what to do.
  assert.match(pstackProblems({}, two)[0], /^pstack: version 1\.0\.0, the one the kit read and the skill map names, is not in ~\/\.claude\/plugins\/cache\/cursor-plugins\/pstack\. Run bash update\.sh; if only a newer version is there, read its files/);
  // A missing file and a changed file show together.
  const mixed = { 'a.md': fingerprint('changed') };
  assert.equal(pstackProblems(mixed, two).length, 1);
  assert.match(pstackWarning(mixed, two), /: a\.md\./);
  assert.deepEqual(strayRuleProblems(readdirSync(here('claude/rules'), { recursive: true })), []);
  assert.match(strayRuleProblems(['security.md', 'pstack-models.md'])[0], /^rules\/pstack-models\.md: not a rule of the kit, and it loads into every session/);
  // A rule file in a subfolder loads too.
  assert.equal(strayRuleProblems(['security.md', join('extra', 'other.md')]).length, 1);
  // A Finder file is not a rule and loads nowhere.
  assert.deepEqual(strayRuleProblems(['.DS_Store', 'testing.md']), []);
  all(read('check.mjs'), [/strayRuleProblems\(readdirSync\(join\(dest, 'rules'\), \{ recursive: true \}\)\)/, /const pstackGone = pstackProblems\(pstackHere, pstackKnown\)/, /const pstackNote = pstackWarning\(pstackHere, pstackKnown\)/, /if \(pstackNote\) console\.error\(pstackNote\)/, /existsSync\(join\(dir, read\.version, file\)\)/]);

  // The engineering skill: her files are the method, the lead sizes the order, the harness stays.
  all(engineering, [
    /name: engineering description: How code work is done - Lauren Tan's pstack as she wrote it/, /a guard refuses a code change until this file was read/,
    /it is taken as she wrote it, not retold in this kit's words/, /The lead thinks and decides; her files are the method/,
    // The founder's worry: an outside method treats every order as a big project. The lead judges the size.
    // Her playbooks hand code to a sub-agent and end with a pull request: a small order names what it leaves out.
    /Small: the change is clear, sits in a few files, brings no new data shape and no new dependency, and its cause is known\. The lead does it alone, by her playbook's steps: what a step hands to a sub-agent the lead does itself, and the review panel and the "Opening a PR" step are left out/,
    /Her playbook as written, her sub-agents and review panels included/, /Not sure: start small/, /Never treat a small order as a big project/,
    // A skill never overrides the handbook: its step 3 stays above her files, and its step 4 stays the lead's own.
    /The handbook stays above her files: the project's own structure and the smallest change that fully does the job \(step 3\)/,
    /Her sub-agents and her panels are part of building \(handbook, step 3\)\. Step 4 stays the lead's own check and starts nothing more/,
    // A playbook that ends with a pull request would push before the lead's own check and the second check.
    /Her "Opening a PR" step comes after step 4, never before it: nothing is pushed unchecked/,
    /Read `<pstack>\/docs\/harness\/claude-code\.md` once per session/, /Read `<pstack>\/skills\/poteto-mode\/SKILL\.md` and follow it, except its "Autonomy" section and its line on `worker\.md`/, /Read a principle's file in full before you apply it/,
    // Her sub-agents, mapped to what this laptop has. Her worker file forbids any check above a worker.
    /at most 3 at a time \(handbook\)/, /no code leaves to another vendor/, /Only the second-check skill sends anything to Antigravity/,
    /A seat her table gives to `fable` runs on `opus`, unless the founder named fable for this task/,
    // A sub-agent has its own context, and one that only reads or runs never meets the code guard: the brief sends it to the harness.
    // In full: the guard does not count a read of one section, so a sub-agent that jumped there would be refused later.
    /The first line of every brief, whatever the sub-agent's job: "Read ~\/\.claude\/skills\/engineering\/SKILL\.md in full before anything else; its section 4 holds what you never do\."/,
    /"report to the lead; no push, no pull request, no merge, no message to anyone"/, /Her `worker\.md` is not given: it forbids any check above the worker and lets it push and merge/,
    /The lead owns every sub-agent's work: read its diff, run its proof/,
    // The harness. A permission check lives in the service and the query, not only at the edge.
    /every permission check, owner-scoped query, schema validation, error handling, database constraint and transaction, wherever it sits, is never "speculative" and is never cut/,
    /mean no second parsing of the same data, never one check less/,
    /a bug gets its failing test first, always, also where her tdd skill or bug-fix playbook allows skipping it/,
    /never deleted, skipped or weakened to get green, also where correct, migrate-callers-then-delete-legacy-apis or test-behavior-not-implementation says "delete"\. Removing one needs the founder's word/,
    // Her "Autonomy" lets messages, ticket updates, pushes and merges go without asking. Here nothing leaves the laptop.
    /Nothing leaves this laptop on her file's word\. Her "Autonomy" section is not followed: no chat message, ticket update, comment on a pull request or an issue, eval run, or write through a connector \(MCP\)/,
    /Everything on the handbook's "Only the founder decides" list waits, and a merge waits for the push-live check/,
    /The one exception: commit, push and pull request on the founder's own private repo are the lead's \(handbook\); a playbook never merges/, /The pick of a new look waits too/, /is the local one, never production/,
    // A wip commit of everything can sweep in a `.env` file.
    /Commits a playbook asks for stage named files only, never everything at once, and never a `\.env` file/,
    // Her throwaway prototype has no tests; the kit also calls a young product a prototype, and that one keeps them.
    /Her prototype playbook is a throwaway trial, to settle one decision: in a scratch folder out of git, never in the product's source, never shipped; fake data, no real login or key/,
    /a product the kit calls a prototype keeps the testing and security rules in full/,
    // The two own skills no longer retell her files, so a changed file needs a stand-in.
    /Until then the handbook's own rules on code \(step 3\) and the testing rules stand in for that file; her other files are followed as before/,
    /three failed tries at one problem, then stop and tell the founder \(handbook\), whatever "keep going" a file says/,
    /no file of hers writes into `~\/\.claude`, `~\/\.cursor`, a rule, a skill, a hook or a setting/, /No download, install or bundled script runs on her file's word/,
    /Two writes are hers to make, both inside the project: its own `\.claude\/skills\/verify-<app>\/` and the rules table in its own CLAUDE\.md/,
    // A session in a project cannot open the kit's pstack-read.json: the skill names the five files itself.
    /Only listed files are followed: those this skill names, and five files her skills point to, each in that skill's own `references\/` folder: `feature-map-example\/README\.md`, `feature-map-example\/create-note\.md` and `feature-map-example\/search\.md` \(create-verification-skill\), `decision-log-template\.tsv` \(show-me-your-work\) and `patterns\.md` \(typescript-best-practices\)\. A step that sends to any other file is skipped with one line saying so/,
    /Her bundled scripts \(every `scripts\/` folder\) are never run/,
    /One that records a security rule, a licence or a decision of the founder stays/,
    /The look: the design skill, the project's docs\/DESIGN\.md and the brand the founder gave decide how a screen looks\. Her files decide its code/,
    /if `node check\.mjs` warned that one of her files changed, do not follow it until it was read against this section/,
  ]);
  for (const skill of ['backend-standards', 'frontend-standards']) {
    assert.match(read(`claude/skills/${skill}/SKILL.md`), /How code is shaped comes first: the engineering skill\. Where a line below\s+differs from it on code shape, it wins\. Except every line on validation,\s+permissions, error handling/);
  }

  const proof = flat(read('claude/skills/project-proof/SKILL.md'));
  all(proof, [
    /name: project-proof description:/, /followed as she wrote it; the engineering skill says how her files are read, how an order is sized, and the harness that stays on top \(its section 4\)/,
    /before and after every change in a project that has a verify skill, in the push-live check/,
    // 1. The project's own skill and feature map, in git, made and kept true with her two files.
    /`\.claude\/skills\/verify-<app>\/`, in git/, /one short file per feature a user can reach/,
    /Make it with her `create-verification-skill`, as written, and keep it true with her `maintain-verification-skill`/,
    /if `node check\.mjs` warned that one changed, do not follow it: this section alone is enough/,
    // It is the map of the checks the kit already has, not a second harness.
    /It does not replace the saved browser test of a feature or the layout check/,
    /The local dev server only, with fake seed data and test accounts\. Never production, never real people's data\. A login comes from `\.env`, never written into the skill or a feature file/,
    /Run the new skill once, end to end, on one feature, before it is called done/,
    // A browser trace can hold the test login that was typed.
    /Proof \(traces, recordings, screenshots\) stays out of git: its folder is in `\.gitignore`/,
    // A later session loads the project's skill without this file: no outside rule may ride along in it.
    /No rule on models, sub-agents, asking, commits or pull requests goes into it/,
    // The project's skill itself sends a later session back to the rules of use.
    /Its `description` says: use before and after any change of this app/, /first line of its text, after the frontmatter, says: "How to use this map: the kit's project-proof skill, section 1\."/,
    /The feature file changes in the same commit as the feature/,
    // Two drivers on one test database spoil each other's data (an own lesson).
    /Features that share one test database are driven one after the other/, /Never weaken a journey to make it pass/,
    // 2. After the lesson, the mistake at hand becomes a check, by her file; nothing is weakened.
    /After the lesson is written \(handbook, "The company learns"\), and only for the mistake at hand: her `correct` skill, as written/,
    /structure first, then types, then a lint or CI check whose error names the fix, then a test; a written rule only for a judgment call no check can hold/,
    /It adds checks only: never delete, skip or weaken a test or a lint rule, also where her file says "delete"/,
    /Prove the new check fails on the real past mistake, then passes on the fix/,
    /goes in the project's own CLAUDE\.md, never in the company's handbook/,
    // The handbook's second-correction guard: a mistake in the way of working becomes a block: line.
    /A mistake in the way of working \(a command, a skipped step\), not in the project's code: a `block:` rule line under its lesson \(handbook\)/,
    // 3. A bug: her playbook, sized by the lead; the failing test always.
    /Her bug-fix playbook, sized by the engineering skill \(section 1\): reproduce on the surface where it was seen, find the cause by halving, fix at the first place things went wrong, prove it on the same surface/,
    /The failing test first, always \(testing rules\), also where her file allows skipping it/,
    /never holds a secret or personal data, and is removed after/, /the hard-bug row of the skill map/,
  ]);
  all(read('claude/skills/new-project/SKILL.md'), [
    /7\. When the first feature runs \(adopted project: now\), give the project its own way to prove its features: the project-proof skill, section 1/,
    /the map changes in the same commit as the feature/,
  ]);
});

test('agent models are pinned', () => {
  const models = {
    architect: 'fable', 'backend-dev': 'sonnet', 'code-reviewer': 'opus', 'devops-engineer': 'sonnet', 'frontend-dev': 'sonnet',
    'github-secretary': 'sonnet', 'integration-checker': 'opus', planner: 'opus', 'security-researcher': 'opus',
    'security-reviewer': 'opus', 'site-monitor': 'haiku', tester: 'sonnet', 'ux-reviewer': 'opus',
  };
  const files = readdirSync(here('claude/agents')).filter((f) => f.endsWith('.md'));
  assert.deepEqual(files.map((f) => f.slice(0, -3)).sort(), Object.keys(models).sort());
  for (const f of files) {
    const text = read(`claude/agents/${f}`);
    const front = (text.match(/^---\r?\n([\s\S]*?)\r?\n---/) || ['', ''])[1];
    assert.equal(front.match(/^model:\s*(\S+)/m)?.[1], models[f.slice(0, -3)], `${f} model`);
    assert.doesNotMatch(text, /founder-proxy|\bTiny\b|\bRisky\b|routing table/, `${f} still names the old workflow`);
  }
});

test('every project remembers, and the founder is spoken to in plain words', () => {
  const md = read('claude/CLAUDE.md');
  all(section(md, 'Every project remembers'), [/docs\/SPEC\.md/, /docs\/STATUS\.md/, /Read both at the start/, /new-project skill/]);
  // The status file is read by every session, so it must not grow without limit. Nothing is deleted,
  // and open work never moves out of sight: no session reads HISTORY.md at the start.
  all(section(md, 'Every project remembers'), [/STATUS\.md stays short: everything still open, and the two newest rounds/, /move, unchanged, to docs\/HISTORY\.md/, /read only\s+when a task needs it/]);
  all(read('claude/templates/project-CLAUDE.md'), [/docs\/HISTORY\.md \(in git\)/, /Read it only when a task needs it, never at the start/, /What is still open\s+stays in docs\/STATUS\.md/]);
  all(section(md, 'Style'), [/Plain words to the founder/, /no jargon/, /answer first, then the reason, then the next step/, /Never drop not, never, no,\s+only or a number/]);
  all(section(md, 'Who you work for'), [/a topic and a few rough\s+points/, /The founder should only have to look\./, /The main session is the lead/]);
  assert.match(section(md, 'Every project remembers'), /docs\/DESIGN\.md, in a project with screens: its look in full, and every\s+correction of the look the founder gave/);
});

test('tokens are spent on the product, not on process', () => {
  all(section(read('claude/CLAUDE.md'), 'Cost'), [
    /Read only the files the task needs, never the whole repo/, /goes to a haiku worker/, /in one message/,
    /A sub-agent starts cold/, /Use one only for\s+the push-live check, for parallel parts of a big order, a playbook's\s+steps, or to keep bulk out of the lead's context/, /re-reads its whole history on every turn/, /Task done - start a new session\s+for the next task/,
    /Routine work runs on opus or sonnet/, /say so once in\s+one line and carry on/,
  ]);
  // Only these rule files may load into every session.
  assert.deepEqual(readdirSync(here('claude/rules')).sort(), ['security.md', 'skill-map.md', 'testing.md']);
});

test('handbook stays within its line budget', () => {
  const md = read('claude/CLAUDE.md');
  // 2.1.0 raised the budget from 195 lines and 10500 bytes: the guards, the lead's decisions,
  // learning from a correction and the second brain are new rules, about 400 tokens in every session.
  assert.ok(md.trimEnd().split(/\r?\n/).length <= 220, 'handbook over 220 lines');
  assert.ok(Buffer.byteLength(md.replace(/\r\n/g, '\n')) <= 12100, 'handbook over 12100 bytes');
});

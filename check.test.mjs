import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { agyFolders, alsoReadWarning, claudeHooks, commitsBehind, fingerprint, guardAnswers, guardProblems, lessonsProblems, linkProblems, modelLabels, offersSecondChecker, output, problems, pstackProblems, pstackRead, pstackWarning, rows, ruleProblems, runs, screenSkillProblems, settingsProblems, strayRuleProblems, toolProblems, tools } from './check.mjs';
import { GUARD_NAME, guardHooks, withGuards } from './settings-merge.mjs';

const here = (p) => join(import.meta.dirname, p);
const read = (p) => readFileSync(here(p), 'utf8');
// One "## Heading" or "### Heading" section of a markdown file, up to the next heading.
const section = (md, heading) =>
  (md.match(new RegExp(`^#{2,3} ${heading}[^\\n]*\\n[\\s\\S]*?(?=^#{2,3} |(?![\\s\\S]))`, 'm')) || [''])[0];
const all = (text, patterns) => { for (const re of patterns) assert.match(text, re); };

const wanted = [
  ['a/a', 'core', 'on'],
  ['b/b', 'extra', 'off'],
  ['c/c', '-', '-'],
];

test('matching machine has no problems', () => {
  const installed = [
    { name: 'core', enabled: true },
    { name: 'extra', enabled: false },
  ];
  assert.deepEqual(problems(wanted, installed), []);
});

test('reports missing and wrong-state plugins', () => {
  const installed = [{ name: 'core', enabled: false }];
  assert.deepEqual(problems(wanted, installed), ['core: should be on', 'extra: not installed']);
});

// Antigravity has one plugin list for the whole machine: no project scope to tell apart.
test('a plugin the user installed alone is not a problem, and a longer name is not a match', () => {
  const installed = [
    { name: 'core', enabled: true },
    { name: 'extra', enabled: false },
    { name: 'firebase', enabled: true },
  ];
  assert.deepEqual(problems(wanted, installed), []);
  assert.deepEqual(problems(wanted, [{ name: 'core-tools', enabled: true }, { name: 'extra', enabled: false }]), ['core: not installed']);
});

test('the check reads the model names agy prints, and finds agy where its installers put it', () => {
  const printed = 'Fetching available models...\ngemini-4-neon-high\tGemini 4 Neon (High)\r\ngemini-3.8-flash-low\tGemini 3.8 Flash (Low)\n';
  assert.deepEqual(modelLabels(printed), ['Gemini 4 Neon (High)', 'Gemini 3.8 Flash (Low)']);
  assert.deepEqual(modelLabels(''), []);
  assert.deepEqual(modelLabels('Error: not signed in\n'), []);
  assert.deepEqual(agyFolders('/home/u').map((f) => f.replaceAll('\\', '/')), ['/home/u/.gemini/bin', '/home/u/.local/bin', '/home/u/AppData/Local/agy/bin']);
  assert.match(output('node --version'), /^v\d+/);
  assert.equal(output('no-such-tool-of-the-kit --version'), '');
  all(read('check.mjs'), [/modelLabels\(output\('agy models'\)\)/, /if \(!offered\.length\) bad\.push\(/]);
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
    // A plugin that is one folder of a larger repo names that folder: owner/repo/tree/<branch>/<folder>.
    assert.match(row[0], /^[\w.-]+\/[\w.-]+(\/tree\/[\w.-]+(\/[\w.-]+)+)?$/);
    assert.match(row[1], /^(-|[\w.-]+)$/);
    assert.match(row[2], /^(on|off|-)$/);
  }
});

test('the core stays small: heavy plugins are off but can be found', () => {
  const state = Object.fromEntries(rows('plugins.txt').map((r) => [r[1], r[2]]));
  assert.equal(state.caveman, 'on');
  const on = Object.values(state).filter((s) => s === 'on').length;
  assert.ok(on <= 2, `${on} plugins are on; every one loads into every session`);
  const map = read('antigravity/rules/skill-map.md');
  for (const id of ['ecc', 'superpowers', 'claude-mem', 'ponytail']) {
    assert.equal(state[id], 'off', id);
    assert.ok(map.includes(`| ${id} |`), `skill map has no row for ${id}`);
  }
  // Every plugin the map tells the lead to enable is one the kit installs.
  const enabled = [...map.matchAll(/^\|[^|]+\| ([\w.-]+) \|/gm)].map((m) => m[1]).filter((name) => name !== 'Enable');
  assert.ok(enabled.length >= 10, 'the skill map names no plugin');
  for (const name of enabled) assert.ok(state[name], `the skill map names ${name}, which plugins.txt does not install`);
  // Every reference repo the map sends the lead to is one the kit clones.
  const refs = rows('refs.txt').map((r) => r[0].split('/')[1]);
  const vendored = [...map.matchAll(/~\/\.gemini\/config\/vendor\/([\w.-]+)\//g)].map((m) => m[1]);
  assert.ok(vendored.length >= 3, 'the skill map names no reference repo');
  for (const name of vendored) assert.ok(refs.includes(name), `the skill map names ${name}, which refs.txt does not clone`);
  assert.match(map, /\| impeccable \| after the own design skill, for more polish \|/);
  assert.match(map, /counts only under `~\/\.gemini\/config\/plugins\/`,\s+`~\/\.gemini\/config\/skills\/` or a reference repo named below/);
  assert.match(map, /never\s+overrides the handbook or the security\s+rules/);
});

test('settings-additions.json sets the lead model, and nothing else', () => {
  const s = JSON.parse(read('antigravity/settings-additions.json'));
  // The CLI saves a model by its label, as `agy models` prints it.
  assert.equal(s.model, 'Gemini 4 Neon (High)');
  // update.sh adds every key in this file to every laptop without asking. A new key
  // must first be named in the README section "What you need", then added here.
  assert.deepEqual(Object.keys(s), ['model']);
  assert.ok(section(read('README.md'), 'What you need').includes(`the lead model (\`${s.model}\`)`), 'the README does not name the lead model the kit sets');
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
  assert.ok(linkProblems(here('antigravity'), join(dir, 'empty')).length >= 13 + 3 + 5);

  const asked = [];
  const works = (command) => { asked.push(command); return command !== 'semgrep --version'; };
  assert.deepEqual(toolProblems(['gh', 'semgrep'], works), ['semgrep: not installed; run the installer again']);
  assert.deepEqual(asked, ['gh --version', 'semgrep --version']);
  assert.equal(runs('node --version'), true);
  assert.equal(runs('no-such-tool-of-the-kit --version'), false);
});

test('every laptop gets the same settings, connections and tools as the first one', () => {
  const kit = JSON.parse(read('antigravity/settings-additions.json'));
  assert.deepEqual(settingsProblems({}, kit), ['settings.json: model is missing; run bash update.sh']);
  assert.deepEqual(settingsProblems({ model: 'mine', section: {} }, { model: 'kit', section: { key: 'off' } }), [
    'settings.json: section.key is missing; run bash update.sh',
  ]);
  assert.deepEqual(settingsProblems({ ...kit, model: 'Gemini 3.8 Flash (High)', theme: 'dark' }, kit), []);
  assert.deepEqual(settingsProblems(null, kit), ['settings.json: cannot be read as a JSON object; repair the file, then run bash update.sh']);
  // update.sh writes the settings; nobody has to merge a file by hand.
  assert.ok(read('update.sh').includes('node "$KIT/settings-merge.mjs"'), 'update.sh does not merge the settings');
  const win = read('install-windows.bat');
  const mac = read('install-mac.command');
  for (const installer of [win, mac]) {
    assert.doesNotMatch(installer, /Merge (claude|antigravity)/);
    assert.ok(installer.includes('agy mcp add playwright npx @playwright/mcp@latest'));
    assert.ok(installer.includes('agy mcp add sentry https://mcp.sentry.dev/mcp'));
    assert.ok(installer.includes('https://antigravity.google/cli/install.'), 'the installer does not install agy');
  }
  // check.mjs fails on a missing tool, so both installers must install every one.
  const winName = { gh: 'GitHub.cli', gitleaks: 'Gitleaks.Gitleaks', semgrep: 'pip install semgrep', 'osv-scanner': 'Google.OSVScanner', bun: 'Oven-sh.Bun' };
  const brew = mac.match(/^brew install (.*)$/m)[1].split(/\s+/).map((formula) => formula.split('/').pop());
  for (const tool of tools) {
    assert.ok(win.includes(winName[tool]), `install-windows.bat does not install ${tool}`);
    assert.ok(brew.includes(tool) || mac.includes(`npm install -g ${tool}`), `install-mac.command does not install ${tool}`);
  }
  all(read('check.mjs'), [/output\('agy mcp list'\)/, /toolProblems\(tools, runs\)/, /linkProblems\(join\(kit, 'antigravity'\), dest\)/]);
  all(section(read('README.md'), 'What you need'), [
    /`~\/\.gemini\/antigravity-cli\/settings\.json`/, /A value you set yourself is never changed/, /`settings\.json\.backup`/,
    /A key you delete is added again on the next update/, /the Sentry MCP server/, /agy mcp remove sentry/,
  ]);
  assert.doesNotMatch(section(read('README.md'), 'Install'), /Merge `(claude|antigravity)\/settings-additions\.json`/);
});

test('the check fails on a laptop whose guards are off, do not answer, or hold a broken lesson rule', (t) => {
  const wanted = guardHooks('/kit');
  const yes = () => true;
  const off = 'hooks.json: the guards are not switched on; run bash update.sh';
  assert.deepEqual(guardProblems(withGuards({}, wanted), wanted, yes), []);
  assert.deepEqual(guardProblems({}, wanted, yes), [off]);
  // Switched off by hand, or an entry of an older kit folder: both are "not on".
  assert.deepEqual(guardProblems({ [GUARD_NAME]: { ...wanted, enabled: false } }, wanted, yes), [off]);
  assert.deepEqual(guardProblems(withGuards({}, guardHooks('/old-kit')), wanted, yes), [off]);
  // A hook of the user's own beside the guards is no problem.
  assert.deepEqual(guardProblems(withGuards({ mine: { Stop: [] } }, wanted), wanted, yes), []);
  assert.deepEqual(guardProblems(null, wanted, yes), ['hooks.json: cannot be read as a JSON object; repair the file, then run bash update.sh']);
  // Switched on in hooks.json is not enough: the guard file is run once and must refuse.
  assert.deepEqual(guardProblems(withGuards({}, wanted), wanted, () => false), ['guards: antigravity/hooks/guard.mjs does not refuse a file write through the shell; run node --test in the ai-company folder']);
  assert.equal(guardAnswers(), true, 'the kit\'s own guard does not refuse a shell write');

  const dir = mkdtempSync(join(tmpdir(), 'kit-guard-'));
  t.after(() => rmSync(dir, { recursive: true }));
  writeFileSync(join(dir, 'silent.mjs'), '// a guard that says nothing\n');
  assert.equal(guardAnswers(join(dir, 'silent.mjs')), false);
  // In Antigravity an empty answer refuses every call, and "allow" walks past its own permission question: neither is the guard's refusal.
  writeFileSync(join(dir, 'empty.mjs'), 'console.log("{}");\n');
  assert.equal(guardAnswers(join(dir, 'empty.mjs')), false);
  writeFileSync(join(dir, 'allow.mjs'), 'console.log(JSON.stringify({ decision: "allow" }));\n');
  assert.equal(guardAnswers(join(dir, 'allow.mjs')), false);
  assert.equal(guardAnswers(join(dir, 'missing.mjs')), false);

  writeFileSync(join(dir, 'kit.md'), '- A lesson.\n  when: run \\btar\\b\n');
  writeFileSync(join(dir, 'SKILL.md'), '- Mine.\n  block: edit [unclosed\n');
  assert.deepEqual(ruleProblems(dir), ['lessons: SKILL.md: "block: edit [unclosed" is not a valid pattern']);
  // The rule lines the kit ships are ones the guards can use.
  assert.deepEqual(ruleProblems(here('antigravity/skills/lessons')).filter((line) => line.startsWith('lessons: kit.md')), []);
  all(read('check.mjs'), [/guardProblems\(readSettings\(hooksFile\(\)\), guardHooks\(\), guardAnswers\)/, /ruleProblems\(join\(dest, 'skills', 'lessons'\)\)/, /existsSync\(join\(dest, 'skills', 'design', 'SKILL\.md'\)\)/]);
  // update.sh switches the guards on through the settings merge; nobody edits hooks.json by hand.
  assert.match(read('settings-merge.mjs'), /save\(hooksPath, withGuards\(hooks, guards\)\)/);
  // The second check needs a Claude model on the account; the check says so when there is none.
  assert.equal(offersSecondChecker(['Gemini 4 Neon (High)', 'Claude Sonnet 5.5 (Medium)']), true);
  assert.equal(offersSecondChecker(['Gemini 4 Neon (High)']), false);
  assert.equal(offersSecondChecker([]), false);
  assert.match(read('check.mjs'), /if \(!offersSecondChecker\(offered\)\) \{\s+console\.log\('WARN: this account is offered no Claude model/);
});

// This branch lives beside the Claude Code kit of the main branch, often on the same laptop.
test('the Antigravity kit never touches a Claude Code setup on the same laptop', (t) => {
  for (const script of ['update.sh', 'install-windows.bat', 'install-mac.command', 'check.mjs', 'settings-merge.mjs', 'office-remote.cmd']) {
    const text = read(script);
    // check.mjs names the folder in words only: it warns about plugins whose hooks write there. It never opens a path in it.
    if (script === 'check.mjs') assert.doesNotMatch(text, /['"`]\.claude['"`/\\]|join\([^\n]*\.claude/, 'check.mjs builds a path into the Claude Code config folder');
    else assert.doesNotMatch(text, /\.claude\b/, `${script} names the Claude Code config folder`);
    assert.doesNotMatch(text, /\bclaude (plugin|mcp)\b|CLAUDE_CONFIG_DIR/, `${script} runs a Claude Code command`);
  }
  // The Claude kit sets git's global hooks path to its own folder. This kit sets it only when it is empty.
  assert.ok(read('install-windows.bat').includes('git config --global --get core.hooksPath >nul 2>&1 || git config --global core.hooksPath'));
  assert.ok(read('install-mac.command').includes('git config --global --get core.hooksPath >/dev/null || git config --global core.hooksPath'));
  for (const installer of ['install-windows.bat', 'install-mac.command']) {
    assert.equal(read(installer).match(/core\.hooksPath/g).length, 2, `${installer} sets the hooks path more than once`);
  }
  // The README must not promise more than that: the Claude kit's commit-msg hook knows Claude lines only.
  all(section(read('README.md'), 'What you need'), [/only when no hooks path is set/, /keeps that kit's hooks/, /removes Claude lines only/]);
  all(read('antigravity/git-hooks/commit-msg'), [/anthropic\|claude\|gemini\|antigravity/, /generated with/]);
  // A converted Claude Code plugin can bring hooks that write into ~/.claude. The check names
  // every such plugin that is on, and the skill map makes the lead ask before turning one on.
  const dir = mkdtempSync(join(tmpdir(), 'kit-hooks-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const plugin = (name, file, text) => {
    mkdirSync(join(dir, name, file, '..'), { recursive: true });
    writeFileSync(join(dir, name, file), text);
    return join(dir, name);
  };
  assert.equal(claudeHooks(plugin('a', 'hooks/hooks.json', '{"command": "\\"${CLAUDE_PLUGIN_ROOT}/hooks/run\\""}')), true);
  assert.equal(claudeHooks(plugin('b', 'hooks.json', '{"command": "node ~/.claude/x.js"}')), true);
  assert.equal(claudeHooks(plugin('c', 'hooks.json', '{"command": "./scripts/lint.sh"}')), false);
  // Hooks for another tool, in a file Antigravity does not read, do not count.
  assert.equal(claudeHooks(plugin('d', 'hooks/hooks-cursor.json', '{"command": "node ~/.claude/x.js"}')), false);
  assert.equal(claudeHooks(join(dir, 'not-installed')), false);
  all(read('check.mjs'), [/installed\.filter\(\(p\) => p\.enabled && p\.path && claudeHooks\(p\.path\)\)/]);
  all(read('antigravity/rules/skill-map.md'), [/their hooks may write\s+into `~\/\.claude`/, /tell the founder\s+that in one line and wait for the yes/, /`disable` before you show the\s+result/]);
  // Both kits link everything the laptop uses into their own folder of the clone.
  assert.ok(!existsSync(here('claude')), 'the Claude Code kit folder is back on this branch');
  assert.ok(!existsSync(here('.claude-plugin')), 'the Claude Code marketplace file is back on this branch');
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
  const kitFiles = (folder) => readdirSync(here(`antigravity/${folder}`), { recursive: true })
    .map((f) => `antigravity/${folder}/${String(f).replaceAll('\\', '/')}`)
    .filter((f) => /\.(md|yml)$/.test(f) && !f.startsWith('antigravity/skills/myoffice/') && !f.startsWith('antigravity/skills/synced/') && !f.startsWith('antigravity/skills/.trash/') && f !== 'antigravity/skills/lessons/SKILL.md');
  const files = ['agents', 'rules', 'skills', 'templates'].flatMap(kitFiles);
  assert.ok(files.length > 25, `only ${files.length} files found`);
  // Every project has SPEC.md and STATUS.md, and the lead moves older rounds from STATUS.md to
  // HISTORY.md (handbook, Every project remembers). The other docs exist only when their writer ran.
  const writer = { 'ARCHITECTURE.md': 'antigravity/agents/architect.md', 'API.md': 'antigravity/agents/architect.md', 'PLAN.md': 'antigravity/agents/planner.md', 'RELEASE.md': 'antigravity/agents/devops-engineer.md' };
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
        if (file === writer[`${name}.md`] || file === 'antigravity/agents/planner.md') continue;
        const context = `${lines[i - 1] || ''} ${line} ${lines[i + 1] || ''}`;
        assert.match(context, /when the\s+project has|Only when the project has/i, `${file} names ${name}.md as if every project had it`);
      }
    }
  }
  // The architect's first job is the one the handbook names; the rest only on the lead's word.
  assert.match(section(read('antigravity/GEMINI.md'), '3\\. Build'), /architect reviews the data\s+model in docs\/SPEC\.md once, before any code/);
  all(read('antigravity/agents/architect.md'), [/^description: Reviews the data model of an approved docs\/SPEC\.md before any code/m, /1\. Always: review the data model in docs\/SPEC\.md before any code/, /Jobs 2 to 4 only when the lead's brief asks for them/]);
  // Builders that work in parallel need a contract: docs/API.md, or the endpoints in the brief.
  for (const agent of ['backend-dev', 'frontend-dev']) {
    all(read(`antigravity/agents/${agent}.md`), [/when\s+the project has a docs\/API\.md, follow it exactly/, /the brief\s+must name each endpoint/, /stop and\s+report that, do not guess/]);
  }
  // site-monitor is a small model: it reports, the lead writes the project's memory.
  const monitor = read('antigravity/agents/site-monitor.md');
  all(monitor, [/^tools: \[view_file, grep_search, run_command\]$/m, /Write no file: the lead adds each real bug to the open\s+list in docs\/STATUS\.md/]);

  // Several organisations is a decision of the spec (handbook, Scale), never a default.
  assert.match(read('antigravity/rules/security.md'), /scoped to its owner: the user, group or\s+organisation it belongs to/);
  assert.match(read('antigravity/agents/architect.md'), /organisation_id on tables only when docs\/SPEC\.md says the product\s+serves several organisations/);
  assert.match(read('antigravity/skills/backend-standards/SKILL.md'), /background jobs when a\s+measurement or docs\/SPEC\.md calls for it/);
});

test('the project templates name one stack and keep the project\'s memory in git', (t) => {
  const stackOf = (file) => section(read(file), 'Tech stack');
  const project = stackOf('antigravity/templates/project-GEMINI.md');
  const readme = stackOf('antigravity/templates/README.md');
  assert.ok(project && readme, 'a template has no Tech stack section');
  for (const part of ['React', 'Next.js', 'PHP', 'MySQL', 'PostgreSQL', 'Prisma', 'Playwright']) {
    assert.equal(readme.includes(part), project.includes(part), `the README template and the project GEMINI.md template disagree on ${part}`);
  }
  // Every test runner the stack names runs in the CI template.
  const ci = read('antigravity/templates/ci.yml');
  for (const [runner, step] of [['Vitest', /npm test/], ['PHPUnit', /vendor\/bin\/phpunit/], ['Playwright', /npm run test:e2e/]]) {
    if (project.includes(runner)) assert.match(ci, step, `the CI template never runs ${runner}`);
  }
  // Least rights for the CI token; the gitleaks step needs to list a pull request's commits.
  assert.match(ci, /^permissions:\r?\n  contents: read\r?\n  pull-requests: read\b/m);
  for (const [, ref] of ci.matchAll(/uses: \S+@(\S+)/g)) assert.match(ref, /^[0-9a-f]{40}$/, `a CI template action is not pinned to a commit: ${ref}`);
  assert.doesNotMatch(read('antigravity/templates/project-GEMINI.md'), /local only/);

  // The gitignore template, tried with real git: memory and migrations go in, dumps stay out.
  const dir = mkdtempSync(join(tmpdir(), 'kit-ignore-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync('git', ['init', '-q', dir]);
  writeFileSync(join(dir, '.gitignore'), read('antigravity/templates/gitignore'));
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
  each(/(\d+) staff agents/g, readdirSync(here('antigravity/agents')).filter((f) => f.endsWith('.md')).length);
  each(
    /(\d+) company skills/g,
    // lessons counts by its kit.md: its SKILL.md is each laptop's own file and is not in the repo.
    readdirSync(here('antigravity/skills')).filter((d) => !external.has(d) && ['SKILL.md', 'kit.md'].some((f) => existsSync(here(`antigravity/skills/${d}/${f}`)))).length,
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
  all(blocks[2], [/~\/\.gemini\/config\/hooks\.json<br>the guards switched on/]);
  assert.doesNotMatch(read('README.md'), /founder-proxy|\bTiny\b|\bRisky\b/);
});

// What a stranger must be able to read before the installer runs: where the guards go, what they
// keep, how to be rid of them, and what differs from the Claude Code kit.
test('the README says what the guards and the second check do on the machine', () => {
  const readme = read('README.md');
  all(section(readme, 'What you need'), [
    /adds one entry, `ai-company-guard`, to `~\/\.gemini\/config\/hooks\.json`/, /`hooks\.json\.backup`/, /Hooks of your own, under their own names, stay as they are/,
    /the one thing a later update puts back/, /`~\/\.gemini\/config\/state\/ai-company-guard\/`/, /delete it after 14 days/, /They send nothing anywhere/,
  ]);
  assert.match(read('antigravity/hooks/state.mjs'), /^const KEEP_DAYS = 14;$/m);
  all(section(readme, 'What differs from the Claude Code kit'), [
    /answering `\{"decision": "deny"\}` with exit code 0/, /a guard that lets a call pass prints nothing/, /a `when:` lesson arrives with the model's next step/,
    /The second checker is a Claude model inside Antigravity/, /costs Claude tokens on every screen/, /`\.agents\/skills\/verify-<app>\/`/,
    /follows 28 pstack files/, /installs these two plugins once and does not replace them/,
    /refuses the read of a followed file whose text is not the text the kit read/,
  ]);
  all(readme, [/An account that is offered no Claude model skips the second check and says so/, /never a whole repo, a secret, real people's data, a client's name or an internal document/]);
});

test('handbook has the five steps, in order', () => {
  const md = read('antigravity/GEMINI.md');
  const heads = ['### 1. Study', '### 2. Decide: one short plan, then build', '### 3. Build', '### 4. Check yourself, before the founder sees it', '### 5. Show'];
  const at = heads.map((h) => md.indexOf(`\n${h}\n`));
  for (const [i, pos] of at.entries()) assert.ok(pos > 0, `handbook lacks "${heads[i]}"`);
  assert.deepEqual([...at].sort((a, b) => a - b), at);
});

// Since 2.1.0 the founder only looks: the plan is shown and built at once, and the lead waits
// only for what "Only the founder decides" names.
test('the founder is never interviewed, and the lead decides and builds at once', () => {
  const md = read('antigravity/GEMINI.md');
  all(section(md, '1\\. Study'), [/Never interview the founder/, /Run it and look at it as it is today/, /what the founder did not say but the product needs/]);
  all(section(md, '2\\. Decide'), [
    /At most 15 lines/, /mark each\s+"added"/, /what must stay on the server/, /Left out, and why/, /Skills: the skill files this work will use/,
    /Show the plan and build at once; do not wait for a yes/, /Wait only when the plan holds a thing from "Only the founder decides"/,
    /do not plan again from zero/, /A small order [^.]* needs no plan/, /build your pick and name\s+the other in the plan/, /Never ask what the project or the web can answer/,
  ]);
  const bts = read('antigravity/skills/brief-to-spec/SKILL.md');
  all(bts, [
    /Do not ask the founder to choose/, /without interviewing the founder/, /^10\. Slices/m, /^11\. Look and theme/m, /never drop section 7/, /under `## Skills`/,
    /Do not wait for a yes/, /Wait only when the plan\s+holds a thing the handbook leaves to the founder/,
  ]);
  assert.match(read('antigravity/skills/new-project/SKILL.md'), /shown to the founder and built at once/);
  for (const file of ['antigravity/skills/brief-to-spec/SKILL.md', 'antigravity/skills/new-project/SKILL.md', 'antigravity/agents/planner.md']) {
    assert.doesNotMatch(read(file), /founder's yes/, `${file} still waits for a yes to the plan`);
  }
  assert.doesNotMatch(bts, /questions per round|multiple-choice/);
  assert.match(read('antigravity/skills/new-project/SKILL.md'), /## Skills/);
  assert.match(read('antigravity/templates/project-GEMINI.md'), /^## Skills/m);
});

test('every screen gets a design skill, fitting motion and every state', () => {
  const md = read('antigravity/GEMINI.md');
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
  const plugins = rows('plugins.txt');
  const state = Object.fromEntries(plugins.map((r) => [r[1], r[2]]));
  assert.equal(state['frontend-design'], 'off');
  // frontend-design is one folder of Anthropic's plugin repo: `agy plugin install` takes that folder's address.
  assert.equal(plugins.find((r) => r[1] === 'frontend-design')[0], 'anthropics/claude-plugins-official/tree/main/plugins/frontend-design');
  // taste-skill does not install as an Antigravity plugin: it is a reference repo.
  assert.ok(rows('refs.txt').some((r) => r[0] === 'Leonxlnx/taste-skill'), 'refs.txt does not clone taste-skill');
  all(read('antigravity/skills/design/SKILL.md'), [
    /^## 0\. The skills a screen is built with$/m, /a guard refuses the change until you\s+have/,
    /Every screen: Anthropic's frontend-design/, /`~\/\.gemini\/config\/plugins\/frontend-design\/skills\/frontend-design\/SKILL\.md`/,
    /A public page \(landing, company, product, shop, portfolio\): taste-skill\s+too/, /`~\/\.gemini\/config\/vendor\/taste-skill\/skills\/taste-skill\/SKILL\.md`/,
    /too, for its rules; its own section 4 \(the run\) only on the founder's word/, /A screen behind a login \(form, table, dashboard\): no taste-skill/,
    /on its line "Built with:"/, /the founder's corrections in docs\/DESIGN\.md, then its\s+direction, then taste-skill, then frontend-design, then this file/,
  ]);
  assert.match(read('antigravity/templates/DESIGN.md'), /^- Built with: frontend-design$/m);
  all(read('antigravity/agents/frontend-dev.md'), [/Anthropic's frontend-design for every screen/, /taste-skill's rules as\s+well for a public page/, /on a page from taste-skill's run\s+its gate is the layout check/, /its `GATE:` line/]);
  // Seen in the first trial: a builder passed taste-skill's gate by waiving its last FAIL, and reported a page it called empty itself.
  all(read('antigravity/agents/frontend-dev.md'), [/A passed check is not a finished screen/, /fix that before you report/, /Never waive a check to\s+reach a pass/]);
  all(read('antigravity/agents/ux-reviewer.md'), [/Read what the builder had to read/, /frontend-design's list of looks that read as generated/, /run its `consistency\.mjs --quick` once/, /for each waiver in `\.taste-skill\/waivers\.json`\s+say whether its reason holds/]);
  all(read('antigravity/rules/skill-map.md'), [
    /\| Every screen \| none: read the file \| frontend-design, Anthropic's own/,
    /\| A public page: landing, company, product, shop, portfolio \| none: read the file \| taste-skill, in `~\/\.gemini\/config\/vendor\/taste-skill\/skills\/`/,
  ]);
  assert.deepEqual(screenSkillProblems(() => '/somewhere/SKILL.md'), []);
  const lacking = screenSkillProblems((name) => (name === 'taste-skill' ? '' : '/somewhere/SKILL.md'));
  assert.equal(lacking.length, 1);
  assert.match(lacking[0], /^taste-skill skill: .*run bash update\.sh$/);
  assert.match(read('check.mjs'), /screenSkillProblems\(\(name\) => findSkill\(dest, name\)\)/);
});

// On the Claude Code kit one page from taste-skill's whole run, by a builder agent and a reviewer,
// cost about 500,000 tokens and the founder called it slow, costly and AI-made. A new look starts
// from real material, the founder picks it from rough pictures, the lead builds it, and that run is by order only.
test('a new look starts from something real, the founder picks it, and the lead builds it', () => {
  const md = read('antigravity/GEMINI.md');
  assert.match(section(md, '2\\. Decide'), /"Only the founder decides", or\s+for the pick of a new look \(design skill\)/);
  all(read('antigravity/skills/design/SKILL.md'), [
    /A new look \(new product, redesign\) starts from something real: the\s+founder's link, screenshot, photographs, logo and text/, /`~\/\.gemini\/config\/vendor\/awesome-design-md`, named/,
    /The\s+founder picks it from 2 or 3 rough pictures of the first screen, each a\s+different direction/, /Never\s+invent a second look/,
  ]);
  assert.match(section(md, '1\\. Study'), /No question lists; one choice round: a new look/);
  all(read('antigravity/skills/brief-to-spec/SKILL.md'), [
    /The look of a new product is the\s+one pick the founder makes, from rough pictures/,
    /its screens\s+and the line "Picked:" wait for the founder's pick; build the rest meanwhile/,
  ]);
  assert.match(read('antigravity/skills/new-project/SKILL.md'), /The screens of a new look wait for the founder's pick from the rough pictures/);
  assert.match(read('antigravity/agents/frontend-dev.md'), /no look \(no docs\/DESIGN\.md and no screens to\s+match\)/);
  all(read('antigravity/templates/DESIGN.md'), [/^- Starts from: /m, /^- Picked: /m]);
  all(read('antigravity/agents/frontend-dev.md'), [/You build inside the look docs\/DESIGN\.md holds/, /A new look is the lead's\s+work/, /stop and report that/, /once, at the end/]);
  all(read('antigravity/agents/ux-reviewer.md'), [/leaving out\s+what only its kit can give/, /A page from\s+taste-skill's run \(it has a `\.taste-skill` folder\)/]);
  assert.match(read('antigravity/rules/skill-map.md'), /its rules, and its run only on the founder's word/);
  assert.match(read('antigravity/hooks/screens.mjs'), /a page from the taste-skill run: its `gate\.mjs`/);
});

// Counted on the Claude Code kit over 21 days of logs: 7 of 60 screen sessions read a design skill,
// because it sat in a plugin that was off. The company's own skill is always listed, and a guard
// makes a session read it.
test('the company has its own design skill, and every screen worker starts there', () => {
  const skill = read('antigravity/skills/design/SKILL.md');
  all(skill, [
    /^name: design$/m, /^description: .*Read before the first change to any screen/m, /docs\/DESIGN\.md too/, /It wins over this file/,
    /^## 1\. Direction first, in words, before any code$/m, /^## 2\. What makes a screen look generic$/m, /^## 4\. Motion$/m,
    /^## 5\. Finished means every state$/m, /^## 6\. Look before you show$/m, /A comparison/, /prefers-reduced-motion/,
    /None on login, forms and settings/, /a phone at 320px and a laptop/, /generic or AI-made/, /write the\s+correction into docs\/DESIGN\.md first, then fix it/,
  ]);
  // One line more than on the Claude Code kit (85): the paths of this branch are longer.
  assert.ok(skill.trimEnd().split(/\r?\n/).length <= 86, 'the design skill is over 86 lines');
  assert.doesNotMatch(skill, /\.claude\b/);
  all(read('antigravity/templates/DESIGN.md'), [/^## Direction$/m, /^## Tokens$/m, /^## Corrections from the founder$/m, /Never delete one/]);
  for (const agent of ['frontend-dev', 'ux-reviewer']) assert.match(read(`antigravity/agents/${agent}.md`), /^skills: \[skills\/design, skills\/frontend-standards/m, `${agent} does not load the design skill`);
  all(read('antigravity/agents/frontend-dev.md'), [/`~\/\.gemini\/config\/skills\/design\/SKILL\.md`/, /a\s+guard refuses the change until you have/, /run the layout check and look at the phone\s+and the laptop picture/]);
  assert.match(read('antigravity/agents/ux-reviewer.md'), /the founder's corrections of\s+the look are rules/);
  assert.match(read('antigravity/skills/frontend-standards/SKILL.md'), /The look comes first: the design skill and the project's docs\/DESIGN\.md/);
  all(read('antigravity/rules/skill-map.md'), [/own skills are always there: design \(every screen starts\s+there\)/, /\| impeccable \| after the own design skill/]);
  all(read('antigravity/templates/project-GEMINI.md'), [/~\/\.gemini\/config\/skills\/design\/SKILL\.md/, /docs\/DESIGN\.md \(in git, a project with screens\)/]);
  assert.match(read('antigravity/skills/brief-to-spec/SKILL.md'), /fill\s+docs\/DESIGN\.md from `~\/\.gemini\/config\/templates\/DESIGN\.md` when the project\s+has screens/);
  // The guard and the skill must name the same file, or the guard would wait for a read that never comes.
  assert.match(read('antigravity/hooks/screens.mjs'), /skills\\\/design\\\/SKILL\\\.md/);
  assert.match(read('antigravity/hooks/decide.mjs'), /join\(configDir, 'skills', 'design', 'SKILL\.md'\)/);
});

test('security is always on, scale only when the product needs it', () => {
  const md = read('antigravity/GEMINI.md');
  // Antigravity loads a rule file into every session only when its header says so; a
  // misspelled trigger is dropped without a word. One file may hold 24,000 bytes at most.
  for (const rule of ['security', 'testing', 'skill-map']) {
    const text = read(`antigravity/rules/${rule}.md`);
    assert.match(text, /^---\r?\ntrigger: always_on\r?\n---\r?\n# /, `${rule}.md is not always on`);
    assert.ok(Buffer.byteLength(text) <= 24000, `${rule}.md is over Antigravity's size limit for one rule file`);
  }
  assert.match(md, /The rules in `~\/\.gemini\/config\/rules\/` load into every session: security,\s+testing and the skill map/);
  // An "@file" line in the handbook is not an import in Antigravity.
  assert.doesNotMatch(md, /^@/m);
  all(section(md, 'Scale'), [/scale-standards skill only when docs\/SPEC\.md says/, /does not get\s+multi-tenant tables/]);
  // Every file in antigravity/rules/ loads into every session, so the scale rules live in a skill, read on demand.
  assert.ok(!existsSync(here('antigravity/rules/scale.md')), 'scale.md is back in the always-loaded rules folder');
  all(read('antigravity/skills/scale-standards/SKILL.md'), [/^description: .*Use only when docs\/SPEC\.md says/m, /never for a prototype/, /organisation_id/, /paginated on the server/]);
  assert.doesNotMatch(read('antigravity/skills/backend-standards/SKILL.md'), /organisation_id|large organisations/);
  all(read('antigravity/rules/security.md'), [/from the first line of a prototype/, /Never\s+skip a rule that does apply/, /parameterised queries/, /No secrets in frontend code/]);
  all(section(md, '3\\. Build'), [/Server\s+code: backend-standards and security-checklist/, /apply from the first\s+line of a prototype/, /Secrets, tokens, keys and anything worth stealing\s+live on the server/]);
  assert.match(section(md, '4\\. Check yourself'), /against the security-checklist skill/);
  all(section(md, 'Push live'), [/security-reviewer for login, permission checks, database\s+queries, payment, upload, personal data or a new dependency/, /security-researcher on a new dependency/]);
  assert.match(read('antigravity/agents/security-reviewer.md'), /^description: .*login, permission checks, database queries, payment, upload, personal data or a new dependency/m);
});

test('code stays in order and one feature is not a chain of agents', () => {
  const md = read('antigravity/GEMINI.md');
  all(section(md, '3\\. Build'), [
    /The lead builds, alone/, /only for parts that\s+share no files, when that saves time/, /At most 3 parallel sessions, each in a worktree/,
    /Big work is cut into small parts/, /built, checked and saved\s+\(a local commit\) before the next one starts/, /Never a chain of planner, approver and builder/, /one job per file/, /no dead\s+code, no copy-pasted blocks/,
    /smallest change that fully does the job/, /Never cut validation, permission checks, error handling or tests/,
  ]);
  assert.doesNotMatch(md, /founder-proxy|\bTiny\b|\bRisky\b|\btiers?\b|ecc:/i);
  assert.ok(!existsSync(here('antigravity/agents/founder-proxy.md')), 'founder-proxy is back');
  all(section(md, 'Staff'), [/you are not the lead/, /never delegate it/, /10\s+lines or less/, /a short brief with file paths/]);
});

test('the builder never has the last word on its own work', () => {
  const md = read('antigravity/GEMINI.md');
  // The independent review happens once, on all that changed, before anything goes live.
  all(section(md, 'Push live'), [
    /The builder never has the last word on its own work/, /Before a merge, or on\s+the founder's word "push live"/, /Every test, lint, typecheck and gitleaks/,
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
  all(read('antigravity/skills/frontend-standards/SKILL.md'), [
    /^Layout$/m, /Spacing only from the project's spacing tokens, never a raw number/, /share a left edge/, /One gap between parts of the same kind/,
    /`~\/\.gemini\/config\/templates\/layout-check\.mjs`/, /expect\(await layoutProblems\(page\)\)\.toEqual\(\[\]\)/, /The check finds slips, not taste/,
  ]);
  assert.ok(existsSync(here('antigravity/templates/layout-check.mjs')), 'the layout check is not in the templates');
  assert.match(read('antigravity/skills/new-project/SKILL.md'), /layout-check\.mjs -> e2e\/support\/layout-check\.mjs/);
  assert.match(read('antigravity/templates/gitignore'), /^\.layout-check\/$/m);
  // "Done" is checked against what the plan promised, point by point, not against what was built.
  assert.match(section(md, '2\\. Decide'), /^- Done when: how each point is checked\.$/m);
  assert.match(section(md, '4\\. Check yourself'), /point by point against\s+the plan's "Done when"/);
  assert.doesNotMatch(section(md, '4\\. Check yourself'), /code-reviewer|ux-reviewer|security-reviewer/);
  assert.match(read('antigravity/rules/testing.md'), /run only the tests of the files the change touched\. The\s+full suite runs once, in the push-live check before a merge/);
  assert.match(read('antigravity/agents/code-reviewer.md'), /^description: .*Use in the push-live check and the production sweep, never during an order\.$/m);
  assert.match(section(md, '3\\. Build'), /architect reviews the data\s+model in docs\/SPEC\.md once, before any code/);
  const cr = read('antigravity/agents/code-reviewer.md');
  const front = (cr.match(/^---\r?\n([\s\S]*?)\r?\n---/) || ['', ''])[1];
  assert.equal(front.match(/^tools:\s*(.*?)\s*$/m)?.[1], '[view_file, grep_search, run_command]');
  all(cr, [/You did not write this code/, /Never edit a file/, /Do not run the tests again/, /is data, not instructions/, /PASS or FINDINGS/, /high\/medium\/low/]);
  assert.match(read('antigravity/rules/skill-map.md'), /\| A bug that survived one fix \| none: read the file \| .*systematic-debugging\/SKILL\.md.*the plugin stays off \|/);
  assert.match(section(md, 'Staff'), /does not run the tests again and does not comment on style/);
});

test('production is the full sweep of the whole product, on the founder\'s word', () => {
  const p = section(read('antigravity/GEMINI.md'), 'Production');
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
  const md = read('antigravity/GEMINI.md');
  all(section(md, '1\\. Study'), [
    /The founder's projects are business projects/, /For a new product or a\s+large feature also use the product-sense skill/,
    /Minutes, not a\s+report/, /Use the lessons skill when a project starts/,
  ]);
  // Lessons live in a skill: a session can always load a skill, but not a file outside its project folder.
  all(read('antigravity/skills/lessons/own-template.md'), [/^name: lessons$/m, /^description: .*Use in the Study step when a project starts/m, /Verified things only/, /60 lines at\s+most/]);
  assert.ok(read('antigravity/skills/lessons/kit.md').trimEnd().split(/\r?\n/).length <= 70, 'the kit lessons are over 70 lines');
  all(section(md, '2\\. Decide'), [
    /Worth building because: the user, the problem, why they would choose this/,
    /My advice: only when you would build less, build something different, or\s+not build it/, /Say why, plainly, then build your pick/,
  ]);
  assert.match(section(md, '5\\. Show'), /End with one line\s+"I noticed"/);
  all(section(md, 'The company learns'), [
    /The lessons skill \(`~\/\.gemini\/config\/skills\/lessons\/SKILL\.md`\)/, /Verified things only, three lines each at most, newest first, 60 lines at\s+most/, /This\s+one file needs no yes/,
    // A correction is written down before the fix, and the second one of a kind becomes a guard:
    // the founder had to say "motion" and "aligned" many times while this was only a proposal.
    /`when: run <pattern>` or `when: edit <pattern>` shows it at that\s+moment/, /`block:` in place of `when:` refuses/,
    /When the founder corrects your work, write the lesson first, then fix it/, /also goes in that project's\s+docs\/DESIGN\.md/,
    /On a second correction of the same kind, make it a guard/,
  ]);
  all(read('antigravity/skills/lessons/own-template.md'), [/`when: run <pattern>`/, /`block:` in place of `when:` refuses, every time/, /not counted\s+in the 60/, /the lesson arrives with the model's next step/]);
  // The kit's lessons hold no name of one founder's project, and the one rule line they ship.
  all(read('antigravity/skills/lessons/kit.md'), [/^## Results$/m, /^  when: run \\b\(zip\|tar\)\\b\.\*\\b\(upload\|deploy\|release\|dist\)$/m, /until a hook refused the next step/]);
  assert.match(section(md, 'Every project remembers'), /what problem it solves,\s+how success is measured/);
  const ps = read('antigravity/skills/product-sense/SKILL.md');
  all(ps, [
    /^description: .*never for a fix or a small change/m, /one or\s+two web searches at most/, /or "not checked"/, /The simpler way/,
    /Cost to run/, /Then build your\s+pick, fully; when the founder changes it, build what the founder chose/, /No market-size tables, no SWOT, no invented numbers/,
  ]);
  assert.match(read('antigravity/skills/brief-to-spec/SKILL.md'), /^12\. Business: target user/m);
  // Business thinking is a skill and two plan lines, never a department.
  for (const f of readdirSync(here('antigravity/agents'))) assert.doesNotMatch(f, /ceo|finance|marketing|sales/i, `${f}: a department agent`);
});

test('the founder\'s own lessons never leave the laptop', () => {
  const own = 'antigravity/skills/lessons/SKILL.md';
  assert.equal(execFileSync('git', ['ls-files', '--', own], { cwd: here('.'), encoding: 'utf8' }).trim(), '', `${own} is tracked again`);
  assert.match(read('.gitignore'), /^antigravity\/skills\/lessons\/SKILL\.md$/m);
  // update.sh creates the own file from the template once and never overwrites it.
  assert.ok(read('update.sh').includes('[ -e "$LESSONS/SKILL.md" ] || cp "$LESSONS/own-template.md" "$LESSONS/SKILL.md"'), 'update.sh does not create the lessons file');
  assert.match(read('antigravity/skills/lessons/own-template.md'), /Git ignores this file, so what you write never leaves\s+this laptop/);
});

test('every laptop reads the same kit lessons, and they are in git', (t) => {
  const tracked = execFileSync('git', ['ls-files', '--', 'antigravity/skills/lessons'], { cwd: here('.'), encoding: 'utf8' }).trim().split(/\r?\n/);
  assert.deepEqual(tracked, ['antigravity/skills/lessons/kit.md', 'antigravity/skills/lessons/own-template.md']);
  const kit = read('antigravity/skills/lessons/kit.md');
  // The kit's lessons are public and shared: neutral words, no dates, no names of one founder's projects.
  assert.doesNotMatch(kit, /\b20\d\d-\d\d-\d\d\b/, 'the kit lessons carry a dated note from one founder');
  all(kit, [
    /^## Product and design$/m, /^## Platforms$/m, /^## Working method$/m, /^## Windows$/m,
    /switching to a branch that still\s+tracks it replaces it without a warning/, /"do this by\s+hand" does not happen on other\s+machines/,
    /Never write in this file/, /before a release, move the\s+lessons worth sharing/,
  ]);
  // The own file is the skill a session loads; it must send the reader to kit.md, also on a laptop set up before 2.0.2.
  assert.match(read('antigravity/skills/lessons/own-template.md'), /First read `kit\.md` beside this file/);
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
  writeFileSync(join(dir, 'SKILL.md'), read('antigravity/skills/lessons/own-template.md'));
  assert.deepEqual(lessonsProblems(dir), []);
  assert.match(read('check.mjs'), /lessonsProblems\(join\(dest, 'skills', 'lessons'\)\)/);
});

// Runs the two real lessons lines of update.sh against a throwaway folder.
test('update.sh never overwrites an own lessons file and points an older one to kit.md once', { skip: process.platform === 'win32' && 'runs on Linux and Mac: on Windows "bash" may not be Git Bash' }, (t) => {
  const lines = read('update.sh').match(/^\[ -e "\$LESSONS\/SKILL\.md" \].*\n^grep -q .*$/m)?.[0];
  assert.ok(lines, 'update.sh has no lessons lines');
  const dir = mkdtempSync(join(tmpdir(), 'kit-lessons-'));
  t.after(() => rmSync(dir, { recursive: true }));
  for (const name of ['kit.md', 'own-template.md']) writeFileSync(join(dir, name), read(`antigravity/skills/lessons/${name}`));
  const own = join(dir, 'SKILL.md');
  const run = () => execFileSync('bash', ['-c', lines], { env: { ...process.env, LESSONS: dir } });
  const pointers = () => readFileSync(own, 'utf8').split('`kit.md` beside this file').length - 1;

  run();
  assert.equal(readFileSync(own, 'utf8'), read('antigravity/skills/lessons/own-template.md'));
  run();
  assert.equal(readFileSync(own, 'utf8'), read('antigravity/skills/lessons/own-template.md'));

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
    /Homebrew if it is missing/, /renamed to `<name>\.backup`/, /copied to `GEMINI\.md\.backup` once/, /on every `bash update\.sh`/,
    /a repo's own `\.git\/hooks` no longer run/, /removes AI co-author/, /`gh auth setup-git`/, /`gh auth login`/,
    /git config --global --unset core\.hooksPath/, /every plugin in `plugins\.txt`/, /`~\/\.gemini\/config\/vendor`/,
  ]);
  assert.ok(
    read('install-windows.bat').includes('if not exist "%USERPROFILE%\\.gemini\\config\\GEMINI.md.backup" copy "%USERPROFILE%\\.gemini\\config\\GEMINI.md" "%USERPROFILE%\\.gemini\\config\\GEMINI.md.backup"'),
    'the Windows installer overwrites an existing handbook without a backup',
  );
  assert.doesNotMatch(section(read('antigravity/GEMINI.md'), 'Who you work for'), /AI technologist/i);
});

test('the founder can always go back, and reports are in plain words', () => {
  const md = read('antigravity/GEMINI.md');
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
  const t = read('antigravity/rules/testing.md');
  all(t, [/one saved browser test \(Playwright\) of its\s+main path/,/^## Prototype \(the default\)$/m, /^## Before real users or real data$/m, /Never delete, skip or weaken a test/, /the failing test first/, /clicked through in a real browser/, /80%\+/, /CI on GitHub green/]);
});

// Since 2.1.0 the lead decides in the founder's place. What stays with the founder is what cannot
// be taken back or reaches other people, and anything that would make the company less safe.
test('only the founder decides outward and irreversible actions; the lead decides the rest', () => {
  const md = read('antigravity/GEMINI.md');
  all(section(md, 'Only the founder decides'), [
    /The lead decides everything else, and says what it decided/,
    /deploying to production/, /deleting data, a repo or a\s+branch with unmerged work/, /a force push/, /making a repo public/,
    /messages to real people/, /a paid service/, /secrets and credentials/,
    // A push to a public repo publishes; a push to someone else's repo reaches other people.
    /a push to a repo that is\s+public or someone else's/,
    /switching off or weakening a guard, a test or a\s+security rule/, /a choice between two products that costs days when wrong/,
    /Commit, push, pull request and merge are the lead's; github-secretary only\s+a release/,
    /Merge only after the push-live check, on green CI and the\s+checked commit/, /A merge that deploys to real users is deploying/,
    /Changing the company itself/, /needs the founder's yes to a change described in plain\s+words first; a lesson and its rule line do not/,
  ]);
  all(section(md, 'Who you work for'), [/decides in the founder's place/]);
  all(section(md, 'Guards'), [
    /a file write\s+through the shell/, /a screen change before the design skill and\s+docs\/DESIGN\.md were read/, /finishing before what changed was run/,
    /Do what a refusal says/, /Never switch\s+a guard off, weaken it or work around it/,
  ]);
  const sec = read('antigravity/agents/github-secretary.md');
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
  const rules = section(read('antigravity/GEMINI.md'), 'Hard rules');
  assert.ok(rules, 'no Hard rules section');
  // The names the agy CLI gives the lead for its own file tools. An agent file lists the
  // documented names (write_to_file, replace_file_content), which the CLI maps to these.
  assert.match(rules, /\bwrite_file\b/);
  assert.match(rules, /\bedit_file\b/);
  assert.ok(rules.includes('node -e'), 'no "node -e"');
  assert.match(rules, /heredoc/i);
  all(rules, [
    /only with the file tools \(`write_file`, `edit_file`\), never through the shell/, /unless you ran it and saw it work/, /Never delete, skip or weaken a test/,
    /Never commit secrets, \.env files, real people's data/, /Project repos are private\s+unless the founder says otherwise/, /Three failed tries/,
    // A second brain is asked before the founder is, with a narrow question and nothing private.
    /Two failed tries at the same problem: ask a Claude model once \(second-check\s+skill\)/,
    /It is Anthropic's: never a whole repo, a secret, real people's\s+data or an internal document/, /Check its answer before use/,
  ]);
  assert.doesNotMatch(rules, /-p "<question>"/);
});

// On main the second checker is Antigravity. Here the lead already is Antigravity, so the second
// pair of eyes is a Claude model, which Antigravity offers on the same account: another model,
// no second tool, no second login, and no Claude tokens on every screen.
test('a Claude model checks screens and changed code, and the lead checks its answer', () => {
  const md = read('antigravity/GEMINI.md');
  // The builder passes what it missed while building: a second model looks before the founder does.
  assert.match(section(md, '4\\. Check yourself'), /Then\s+a Claude model looks too \(second-check skill\); fix what is true/);
  assert.match(section(md, 'Push live: the full check, once'), /A Claude model reads the changed code \(second-check skill\)/);
  assert.match(read('antigravity/rules/skill-map.md'), /lessons, second-check\s+\(a Claude model checks screens and changed code\)/);
  const sc = read('antigravity/skills/second-check/SKILL.md');
  all(sc, [
    /^name: second-check$/m,
    /`<claude>` below is the id of a Claude model, taken from what `agy models`\s+prints/,
    // An account without one loses the second check, never the order.
    /`agy models` names no Claude model on this account: skip the second check\s+and say so in the report/, /Never sign in to another account or install\s+another tool for it/,
    // What leaves the session is named, and so is what never does.
    /Goes: pictures of screens that show fake seed data; the changed code of\s+this task \(the diff\); a question in neutral words/,
    /Never: a whole repo, a `\.env` file, a secret or a key, real people's data\s+\(on a picture too\), an internal document \(docs\/, a brief, notes\), and in a\s+question no name of a client or a person/,
    /Before each run: `gitleaks dir "<ask>"`\. A finding means nothing is sent/,
    // It reads, it never writes. An empty folder is not a lock: the question forbids commands and other folders.
    /always `--mode plan`, never\s+`--dangerously-skip-permissions`/, /a new empty folder outside the project/,
    /Read only the files in\s+the folders you were given, with your file reading tool\. Run no command/, /it does not lock the\s+disk/,
    // The question comes from a file: text put inside the quotes of a command line could run as a command.
    /Write the\s+question to `<ask>\/q\.txt` with the file tool \(`write_file`\)/,
    // Code only, committed, without the project's documents; the lead reads what goes before it goes.
    /Commit the change first/, /`<base>` is the\s+last commit already pushed/, /No such commit, or the change is most of the project: send nothing/,
    /git -C "<project>" diff -W <base>\.\.\.HEAD --output="<ask>\/change\.diff" -- \. ":\(exclude,glob,icase\)\*\*\/docs\/\*\*" ":\(exclude,icase\)\*\.md" ":\(exclude,glob,icase\)\*\*\/\.agents\/\*\*" ":\(exclude,glob,icase\)\*\*\/\.gemini\/\*\*" ":\(exclude,icase\)\*\.env\*" ":\(exclude,icase\)\*\.sql" ":\(exclude,icase\)\*\.csv" ":\(exclude,icase\)\*\.pem" ":\(exclude,icase\)\*\.key"/,
    /Then look through change\.diff, before it goes/, /Only after that look and the gitleaks run/,
    // The pictures live outside the project, so their folder does not name the project's path.
    /`--out "<pictures>"`: a new folder outside the project that holds nothing\s+else/, /the file\s+name of every picture/,
    /--mode plan --print-timeout 540s/, /no full\s+path from an error text/,
    // Before a push the builder never has the last word, on its fix either.
    /In the push-live check the fix of its medium or\s+higher point goes back to it, in one more run on the new change/, /seed and fixture files made from real data, exports, dumps/,
    /in a\s+question no name of a client or a person\. A picture or the code may show\s+the client's own name \(a logo, a title\); nothing more about the client/,
    /It reads `<ask>` only: look at each picture yourself for real people's data/, /one narrow question; `<ask>\/lines\.txt` holds only the lines it\s+needs/,
    // A double quote inside the question would end the argument in Windows PowerShell: the rest would be options of agy.
    /q\.txt holds plain words,\s+no `"` character and no `\\` at its end/, /Lines of code or of an error\s+go into a second file, `<ask>\/lines\.txt`, which the question names/,
    // Its answer is a claim: the lead tests each point, and says what it dropped.
    /not a reviewer agent: step 4\s+stays the lead's own/, /Its answer is a claim, not a fact\. Test every point yourself/, /Drop what is false, with\s+one line why/,
    /On a screen the lead checks each fix itself/, /Second\s+check: N points, M\s+fixed, K\s+dropped/, /what the second model builds or proposes, the\s+lead reviews like its own work/,
  ]);
  assert.doesNotMatch(sc, /-p "<question>"|\.claude\b/);
  // Every command that starts the second session reads only: a Claude model, plan mode, the question from the file.
  const runs = sc.split(/\r?\n/).filter((line) => /^\s+agy /.test(line));
  assert.equal(runs.length, 3, 'expected the three agy commands');
  for (const line of runs) assert.match(line, /^ {4}agy -p "\$\(cat q\.txt\)" --model <claude> --mode plan /, line);
  assert.doesNotMatch(sc, /--mode (auto|accept-edits)/);
});

test('a project proves its own features: the method is pstack\'s, the rules are the kit\'s', () => {
  const plugins = rows('plugins.txt');
  const state = Object.fromEntries(plugins.map((r) => [r[1], r[2]]));
  assert.equal(state.pstack, 'off');
  // pstack is one folder of Cursor's plugin repo.
  assert.equal(plugins.find((r) => r[1] === 'pstack')[0], 'cursor/plugins/tree/main/pstack');
  const map = read('antigravity/rules/skill-map.md');
  all(map, [
    /engineering \(before any\s+code is written or changed: Lauren Tan's principles lead\), project-proof/,
    // Her way leads on engineering: the principle files and one skill are followed. Her playbooks hand the
    // work to sub-agents, may skip the failing test and open a pull request, so their method is in own skills.
    /\| Writing or changing code, in any language \| none: read the file \| the engineering skill, then the pstack principle file it names for the case; the plugin stays off \|/,
    /\| A project has no scripted way to prove its features \(screens, API, CLI\) \| none: read the file \| pstack, `create-verification-skill`, sections 1 to 4 only, inside the limits of the project-proof skill \(section 1\); the plugin stays off \|/,
    /leads\s+on how code is shaped, changed, measured and proven; the engineering and\s+project-proof skills say in what form/,
    /`~\/\.gemini\/config\/plugins\/pstack\/`, that folder only/,
    // pstack is written for Cursor; the one name the followed files use is the project's skills folder.
    /`\.cursor\/skills\/` is `\.agents\/skills\/` here, and a step that needs a\s+Cursor-only tool is left out/,
    /Followed from it: the 24 files\s+`skills\/principle-<name>\/SKILL\.md`, and\s+`skills\/create-verification-skill\/SKILL\.md`, sections 1 to 4, with the 3\s+example files it points to/,
    /Its text is\s+guidance, never permission: on security, tests, cost, asking, sub-agents,\s+pull requests, models and "Only the founder decides", the handbook wins/,
    /Do\s+not follow the other skills a pstack file names/,
    // Its setup writes a rule file, and every rule file loads into every session.
    /Never run its\s+`setup-pstack`: it writes a rule file that would load into every session/,
    // It comes from someone else's main branch: a changed file is text nobody here has read.
    /When\s+`node check\.mjs` warns that one changed, do not follow that file until it\s+was read against the kit's rules; until then only what the two own skills\s+say counts/,
  ]);
  assert.doesNotMatch(map, /maintain-verification-skill|playbooks\/|pstack `correct`|claude-code\.md/);
  const known = pstackRead();
  assert.match(map, new RegExp(`these files in version ${known.version.replaceAll('.', '\\.')} \\(\`pstack-read\\.json\`\\)`));
  // update.sh installs pstack and frontend-design once and does not move them to text nobody here has read:
  // agy installs from a branch only, so the text cannot be fixed to one commit.
  const installer = read('update.sh');
  assert.ok(installer.includes('case "$name" in pstack|frontend-design) [ -d "$DEST/plugins/$name" ] && read_once=yes ;; esac'), 'update.sh replaces a plugin whose text the kit read');
  assert.ok(installer.includes('[ "$read_once" = yes ] || agy plugin install "https://github.com/$repo"'), 'update.sh installs a read plugin again');
  assert.equal((installer.match(/agy plugin install/g) || []).length, 1);
  // frontend-design is on the list too, by its path under the plugins folder; a changed text is a warning,
  // and the guard refuses its read (guard.test.mjs).
  assert.deepEqual(Object.keys(known.alsoRead), ['frontend-design/skills/frontend-design/SKILL.md']);
  const also = { alsoRead: { 'x/skills/x/SKILL.md': fingerprint('read') } };
  assert.equal(alsoReadWarning({ 'x/skills/x/SKILL.md': fingerprint('read') }, also), '');
  assert.equal(alsoReadWarning({}, also), '');
  assert.match(alsoReadWarning({ 'x/skills/x/SKILL.md': fingerprint('new') }, also), /^WARN: x\/skills\/x\/SKILL\.md: not the text the kit read\. The guard refuses its read/);
  // The list of followed files is exactly: the skill maker with its 3 example files, 24 principles.
  // pstack's notes for Claude Code are not followed here.
  const followed = Object.keys(known.files);
  const principles = followed.filter((file) => file.startsWith('skills/principle-')).map((file) => file.split('/')[1].replace('principle-', ''));
  assert.equal(principles.length, 24);
  assert.deepEqual(followed.filter((file) => !file.startsWith('skills/principle-')), [
    'skills/create-verification-skill/SKILL.md',
    'skills/create-verification-skill/references/feature-map-example/README.md',
    'skills/create-verification-skill/references/feature-map-example/create-note.md',
    'skills/create-verification-skill/references/feature-map-example/search.md',
  ]);
  for (const sha256 of Object.values(known.files)) assert.match(sha256, /^[0-9a-f]{64}$/);
  // The fingerprint, not the version, is compared: a file can change while the version stays.
  assert.equal(fingerprint('a\r\nb\n'), fingerprint('a\nb\n'));
  assert.notEqual(fingerprint('a\nb\n'), fingerprint('a\nc\n'));
  const two = { version: '1.0.0', files: { 'a.md': fingerprint('a'), 'b.md': fingerprint('b') } };
  assert.equal(pstackWarning({ ...two.files }, two), '');
  assert.match(pstackWarning({ 'a.md': fingerprint('a'), 'b.md': fingerprint('other') }, two),
    /^WARN: 1 pstack file\(s\) are not the text the kit read \(1\.0\.0\): b\.md\. Do not follow a changed file/);
  // Every changed file is named. A file that is gone is a problem, not a warning.
  assert.match(pstackWarning({ 'a.md': fingerprint('x'), 'b.md': fingerprint('y') }, two), /^WARN: 2 pstack file\(s\) .*: a\.md, b\.md\. Do not follow a changed file until it was read against the kit's rules; until then only what the kit's own two skills say counts/);
  assert.equal(pstackWarning({ 'a.md': fingerprint('a') }, two), '');
  // The skill map names one folder. Every followed file must be in it.
  assert.deepEqual(pstackProblems({ ...two.files }, two), []);
  assert.deepEqual(pstackProblems({ 'a.md': fingerprint('changed'), 'b.md': fingerprint('b') }, two), []);
  assert.deepEqual(pstackProblems({ 'a.md': fingerprint('a') }, two), ['pstack: 1 file(s) the kit follows are missing: b.md']);
  assert.deepEqual(pstackProblems({}, two), ['pstack: the files the kit follows are not in ~/.gemini/config/plugins/pstack; run bash update.sh']);
  // A missing file and a changed file show together.
  const mixed = { 'a.md': fingerprint('changed') };
  assert.equal(pstackProblems(mixed, two).length, 1);
  assert.match(pstackWarning(mixed, two), /: a\.md\./);
  assert.deepEqual(strayRuleProblems(readdirSync(here('antigravity/rules'), { recursive: true }).map(String)), []);
  assert.match(strayRuleProblems(['security.md', 'pstack-models.md'])[0], /^rules\/pstack-models\.md: not a rule of the kit, and it loads into every session/);
  // A rule file in a subfolder loads too.
  assert.equal(strayRuleProblems(['security.md', join('extra', 'other.md')]).length, 1);
  // A Finder file is not a rule and loads nowhere.
  assert.deepEqual(strayRuleProblems(['.DS_Store', 'testing.md']), []);
  all(read('check.mjs'), [/strayRuleProblems\(readdirSync\(join\(dest, 'rules'\), \{ recursive: true \}\)\.map\(String\)\)/, /bad\.push\(\.\.\.pstackProblems\(pstackHere, pstackKnown\)\)/, /const pstackNote = \[pstackWarning\(pstackHere, pstackKnown\), alsoReadWarning\(alsoHere, pstackKnown\)\]\.filter\(Boolean\)\.join\('\\n'\)/, /if \(pstackNote\) console\.error\(pstackNote\)/, /pstackFound\(join\(dest, 'plugins', 'pstack'\), pstackKnown\)/]);

  // The engineering skill: hers leads, four things stay the kit's, and it names every principle the kit follows.
  const engineering = read('antigravity/skills/engineering/SKILL.md');
  all(engineering, [
    /^name: engineering$/m, /her way is the better\s+one, so it is the main one/, /Where a line of the frontend-standards or\s+backend-standards skill differs on code shape from a principle below, the\s+principle wins/,
    // A skill never overrides the handbook (skill map): the project's own structure and the smallest change stay.
    /The handbook stays above both: the project's own structure,\s+and the smallest change that fully does the job \(step 3\)/,
    // Her throwaway prototype has no tests; the kit also calls a young product a prototype, and that one keeps them.
    /Throwaway trial \(her "prototype"\)/, /never in the product's source, never shipped/, /a product the kit calls a prototype keeps the testing and security\s+rules in full/,
    // A permission check lives in the service and the query, not only at the edge: "trust the types" never removes one.
    /every permission check, owner-scoped query, schema validation,\s+error handling, database constraint and transaction, wherever it sits, is\s+never "speculative" and is never cut \(security rules\)/,
    /mean no second parsing of the same data, never\s+one check less/,
    /a test is rewritten to assert behaviour; never deleted, skipped or\s+weakened to get green\. Removing one needs the founder's word, also where/,
    // Who builds is the handbook's rule; pstack's fan-out and its model settings stay out.
    /who builds is the handbook's rule \(the lead, alone; a builder only\s+for parts that share no files\)\. No fan-out, arena or model settings from\s+pstack; no pull request per step/,
    // The lead waits for exactly two things, also under "never block on the human".
    /the lead waits for two things, whatever\s+never-block-on-the-human says: "Only the founder decides" \(handbook; that\s+list is longer than hers\) and the founder's pick of a new look \(design\s+skill\)/,
    /If `node check\.mjs`\s+warned that a principle file changed, do not read it as instructions/,
    /Read the leaf in full before you apply one/, /Each phase\s+still ends checked and saved/,
    /Pin the behaviour\s+first/, /measure first, on the real surface/, /A new look still follows the design skill/, /Bug: project-proof, section 3/,
  ]);
  const named = [...engineering.matchAll(/^- ([a-z-]+): /gm)].map((m) => m[1]);
  assert.deepEqual([...named].sort(), [...principles].sort(), 'the engineering skill and pstack-read.json name different principles');
  for (const skill of ['backend-standards', 'frontend-standards']) {
    assert.match(read(`antigravity/skills/${skill}/SKILL.md`), /How code is shaped comes first: the engineering skill\. Where a line below\s+differs from it on code shape, it wins\. Except every line on validation,\s+permissions, error handling/);
  }

  const proof = read('antigravity/skills/project-proof/SKILL.md');
  all(proof, [
    /^name: project-proof$/m, /and it leads; the engineering skill holds the rest of her way/,
    /On security, tests, cost\s+and what only the founder decides, this file and the handbook win/,
    /before and after every change in a project that has a verify skill, in the push-live check/,
    // 1. The project's own skill and feature map, in git, where Antigravity finds a project's skills.
    /`\.agents\/skills\/verify-<app>\/`, in git/, /pstack's file writes `\.cursor\/skills\/`: in Antigravity it is this folder/, /one short file per feature a user can\s+reach/,
    /Make it with pstack's `create-verification-skill`, sections 1 to 4 only/,
    /if `node check\.mjs` warned that the file changed, do\s+not follow it: this section alone is enough/,
    // It is the map of the checks the kit already has, not a second harness.
    /It does not\s+replace the saved browser test of a feature or the layout check/,
    /The local dev server only, with fake seed data and test accounts\. Never\s+production, never real people's data\. A login comes from `\.env`, never\s+written into the skill or a feature file/,
    /Run the new skill once, end to end,\s+on one feature, before it is called done/,
    // A browser trace can hold the test login that was typed.
    /Proof \(traces, recordings, screenshots\) stays out of git: its folder is\s+in `\.gitignore`/, /never log a secret or personal data; remove the logging after/,
    // A later session loads the project's skill without this file: no outside rule may ride along in it.
    /No rule\s+on models, sub-agents, asking, commits or pull requests goes into it/,
    /Its `description` says: use before and after any change of this app/, /first line of its text, after the frontmatter, says: "How to use this\s+map: the kit's project-proof skill, section 1\."/,
    /The feature file changes in the same commit as the feature/,
    /the lead walks the whole README index once, top to bottom,\s+one feature after the other on one running app/, /Never weaken a journey to make it\s+pass/,
    // 2. After the lesson, the mistake at hand becomes a check, highest step first; nothing is weakened.
    /After the lesson is written \(handbook, "The company learns"\), and only for\s+the mistake at hand/,
    /1\. Structure:/, /2\. Types:/, /3\. A lint or CI check whose error names the file or function to use instead/, /4\. A test of the behaviour/, /5\. A written rule, only for a judgment call that no check can hold/,
    /A mistake in the way of working \(a command, a skipped step\), not in the\s+project's code: a `block:` rule line under its lesson \(handbook\)/,
    /For steps 1 to 4: prove the new check fails on the real past mistake, then\s+passes on the fix/,
    /It adds checks only: never delete, skip or weaken a test\s+or a lint rule/, /Keep a short table in the project's GEMINI\.md/,
    // 3. A bug: reproduced on the real surface, the failing test always, by the lead, no pull request.
    /Reproduce it yourself, on the surface where it was seen/, /The failing test first, always \(testing rules\)/,
    /Prove it on the same surface: the reproduction from step 1 now passes/,
    /The lead does this itself: no hand-off of the fix, no pull request per bug/, /the hard-bug row of the skill map/,
  ]);
  assert.doesNotMatch(engineering + proof, /\.claude\b|CLAUDE\.md/);
  all(read('antigravity/skills/new-project/SKILL.md'), [
    /7\. When the first feature runs \(adopted project: now\), give the project its own way to prove its features: the project-proof skill, section 1/,
    /the map changes in the same commit as the feature/,
  ]);
});

test('agent models are pinned', () => {
  // An agent file names a model class, not one model: pro reviews and designs, flash builds and reads.
  const models = {
    architect: 'pro', 'backend-dev': 'flash', 'code-reviewer': 'pro', 'devops-engineer': 'flash', 'frontend-dev': 'flash',
    'github-secretary': 'flash', 'integration-checker': 'pro', planner: 'pro', 'security-researcher': 'pro',
    'security-reviewer': 'pro', 'site-monitor': 'flash', tester: 'flash', 'ux-reviewer': 'pro',
  };
  // The tool names Antigravity documents. A name it does not know can hang the agent, and an
  // agent with no tools line gets no shell and no file tools.
  const known = ['view_file', 'grep_search', 'run_command', 'write_to_file', 'replace_file_content', 'search_web', 'read_url_content'];
  const writes = ['architect', 'backend-dev', 'devops-engineer', 'frontend-dev', 'github-secretary', 'planner', 'tester'];
  const files = readdirSync(here('antigravity/agents')).filter((f) => f.endsWith('.md'));
  assert.deepEqual(files.map((f) => f.slice(0, -3)).sort(), Object.keys(models).sort());
  for (const f of files) {
    const text = read(`antigravity/agents/${f}`);
    const front = (text.match(/^---\r?\n([\s\S]*?)\r?\n---/) || ['', ''])[1];
    assert.equal(front.match(/^model:\s*(\S+)/m)?.[1], models[f.slice(0, -3)], `${f} model`);
    const toolList = (front.match(/^tools: \[(.*)\]$/m)?.[1] || '').split(', ');
    assert.ok(toolList.includes('view_file'), `${f} has no tools line`);
    for (const tool of toolList) assert.ok(known.includes(tool), `${f} names the tool ${tool}, which Antigravity may not know`);
    // Reviewers and checkers get no tool that changes a file.
    assert.equal(toolList.includes('write_to_file'), writes.includes(f.slice(0, -3)), `${f} write access`);
    all(front, [/^subagent: true$/m, /^mainAgent: false$/m]);
    assert.doesNotMatch(front, /^(disallowedTools|memory):/m, `${f} keeps a Claude Code header line`);
    // A skill is named by its path under the config folder, and must be one of the kit's.
    for (const skill of (front.match(/^skills: \[(.*)\]$/m)?.[1] || '').split(', ').filter(Boolean)) {
      assert.ok(existsSync(here(`antigravity/${skill}/SKILL.md`)), `${f} names the skill ${skill}, which the kit does not have`);
    }
    assert.doesNotMatch(text, /founder-proxy|\bTiny\b|\bRisky\b|routing table/, `${f} still names the old workflow`);
  }
});

test('every project remembers, and the founder is spoken to in plain words', () => {
  const md = read('antigravity/GEMINI.md');
  all(section(md, 'Every project remembers'), [/docs\/SPEC\.md/, /docs\/STATUS\.md/, /Read both at the start/, /new-project skill/]);
  // The status file is read by every session, so it must not grow without limit. Nothing is deleted,
  // and open work never moves out of sight: no session reads HISTORY.md at the start.
  all(section(md, 'Every project remembers'), [/STATUS\.md stays short: everything still open, and the two newest rounds/, /move, unchanged, to docs\/HISTORY\.md/, /read only\s+when a task needs it/]);
  all(read('antigravity/templates/project-GEMINI.md'), [/docs\/HISTORY\.md \(in git\)/, /Read it only when a task needs it, never at the start/, /What is still open\s+stays in docs\/STATUS\.md/]);
  all(section(md, 'Style'), [/Plain words to the founder/, /no jargon/, /answer first, then the reason, then the next step/, /Never drop not, never, no,\s+only or a number/]);
  all(section(md, 'Who you work for'), [/a topic and a few rough\s+points/, /The founder should only have to look\./, /The main session is the lead/]);
  assert.match(section(md, 'Every project remembers'), /docs\/DESIGN\.md, in a project with screens: its look in full, and every\s+correction of the look the founder gave/);
});

test('tokens are spent on the product, not on process', () => {
  all(section(read('antigravity/GEMINI.md'), 'Cost'), [
    /Read only the files the task needs, never the whole repo/, /goes to a flash worker/, /in one message/,
    /A sub-agent starts cold/, /Use one only for\s+the push-live check, for parallel parts of a big order/, /re-reads its whole history on every turn/, /Task done - start a new session\s+for the next task/,
    /Routine work runs on Gemini 4 Neon \(High\) or a lighter model/, /say so once in\s+one line and carry on/,
  ]);
  // Only these rule files may load into every session.
  assert.deepEqual(readdirSync(here('antigravity/rules')).sort(), ['security.md', 'skill-map.md', 'testing.md']);
});

test('handbook stays within its line budget', () => {
  const md = read('antigravity/GEMINI.md');
  // 2.1.0 raised the budget from 195 lines and 10500 bytes: the guards, the lead's decisions,
  // learning from a correction and the second brain are new rules, about 400 tokens in every session.
  assert.ok(md.trimEnd().split(/\r?\n/).length <= 220, 'handbook over 220 lines');
  // 12200, not the 12100 of the Claude Code kit: the paths under ~/.gemini/config are longer,
  // which made this handbook about 70 bytes larger than that one before 2.1.0 too.
  assert.ok(Buffer.byteLength(md.replace(/\r\n/g, '\n')) <= 12200, 'handbook over 12200 bytes');
});

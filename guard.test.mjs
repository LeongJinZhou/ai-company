// Tests for the guards (claude/hooks): each rule is fed the tool call Claude Code would send.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { CORRECTION_REMINDER, beforeStop, beforeTool } from './claude/hooks/decide.mjs';
import { loadRules, parseLessons } from './claude/hooks/lessons.mjs';
import { isCode, runsLayoutCheck, runsSomething } from './claude/hooks/ran.mjs';
import { builtWith, designDocFor, isScreen } from './claude/hooks/screens.mjs';
import { shellWrite } from './claude/hooks/shell-write.mjs';
import { findSkill } from './claude/hooks/skills.mjs';
import { alone, forgetOldSessions, readState, stateFile } from './claude/hooks/state.mjs';

const kit = dirname(fileURLToPath(import.meta.url));
const guard = join(kit, 'claude', 'hooks', 'guard.mjs');
const SKILL = '/home/me/.claude/skills/design/SKILL.md';
const world = (files = [], rules = [], more = {}) => ({ exists: (path) => files.includes(path.replace(/\\/g, '/')), read: () => '', findSkill: () => '', rules, skillFile: SKILL, ...more });
const call = (tool_name, tool_input) => ({ hook_event_name: 'PreToolUse', session_id: 's1', tool_name, tool_input });

test('guard A lets ordinary commands through', () => {
  const fine = [
    'git status', 'npm test', 'echo ---', 'ls -la | head -20', 'grep "a > b" notes.txt', 'git commit -m "fix: a -> b"',
    'node --test 2>&1', 'gitleaks dir . > /dev/null', 'npm run lint 2>/dev/null', 'echo done >&2', 'cmd &>/dev/null',
    'node -e "console.log(process.version)"', 'python -c "print(1)"', 'npm run build > /tmp/build.log 2>&1',
    'node build.mjs > "C:/Users/me/AppData/Local/Temp/out.log"', 'git commit -F - <<EOF\nfix: a > b\nEOF',
    'git commit -m "$(cat <<\'EOF\'\nfeat: x > y\nEOF\n)"', 'gh pr create --body "$(cat <<\'EOF\'\n## What\nEOF\n)"',
    "git commit -m @'\nfix: the guard's > sign\n'@", 'Get-ChildItem 2>$null', 'Get-Content a.txt | Select-Object -First 3',
    "sed -n '1,5p' file.txt", "sed -e 's/-i/x/' file.txt", 'npm test | tee /dev/null', 'git log --format="%an <%ae>"',
    "gh api repos/a/b --jq '.[] | select(.size > 1)'", 'cat <<< "one line"', 'Get-Process | Tee-Object -Variable all',
    // Naming a writer is not running one: a search for it, or a commit message about it.
    'rg -n "Set-Content" claude/', 'git commit -m "guard: refuse Out-File writes"', 'git commit -m "forbid sed -i and Set-Content in shell"',
    'rg "sed -i" docs', 'git commit -m "refuse node -e with writeFileSync"', "Select-String -Pattern 'Add-Content' -Path a.ps1",
    'node -e "process.stdout.write(JSON.stringify(require(\'./package.json\').version))"', 'python -c "import sys; sys.stdout.write(\'x\')"',
    "perl -Mstrict -e 'print 1'", "perl -MList::Util -ne 'print' a.txt",
  ];
  for (const command of fine) assert.equal(shellWrite(command), '', command);
});

test('guard A refuses a file write through the shell', () => {
  const refused = {
    'echo hello > notes.txt': /redirect to notes\.txt/,
    'echo KEY=1 >> .env': /redirect to \.env/,
    'printf "%s" x > "my file.txt"': /redirect to my file\.txt/,
    'npm run build &> out.txt': /redirect to out\.txt/,
    'cat > src/app.js <<EOF\nconsole.log(1)\nEOF': /heredoc/,
    'python - <<EOF\nopen("a","w")\nEOF': /heredoc/,
    'npm test | tee result.txt': /tee to result\.txt/,
    "sed -i 's/a/b/' file.txt": /in-place/,
    "sed -e 's/a/b/' -i.bak file.txt": /in-place/,
    "perl -pi -e 's/a/b/' file.txt": /in-place/,
    'node -e "require(\'fs\').writeFileSync(\'a.txt\', \'x\')"': /inline code/,
    'python -c "open(\'a.txt\', \'w\').write(\'x\')"': /inline code/,
    'python3 -c "import pathlib; pathlib.Path(\'a\').write_text(\'x\')"': /inline code/,
    'bash -c "echo x > a.txt"': /redirect to a\.txt/,
    "Set-Content -Path a.txt -Value 'x'": /Set-Content/,
    "'x' | Out-File a.txt": /Out-File/,
    "Add-Content a.txt 'x'": /Add-Content/,
    'Get-Process > procs.txt': /redirect to procs\.txt/,
    "@'\nline\n'@ | Set-Content a.txt": /Set-Content/,
    '[IO.File]::WriteAllText("a.txt", "x")': /IO\.File/,
    'Get-Process | Tee-Object -FilePath a.txt': /Tee-Object/,
    // A heredoc for git's message does not let the rest of the command through unseen.
    'git status; cat <<E > .env\nKEY=1\nE': /heredoc/,
    'git commit -F - <<EOF\nmsg\nEOF\necho KEY=1 > .env': /redirect to \.env/,
    "perl -pi.bak -e 's/a/b/' file.txt": /in-place/,
    'Set-Content -Path "a.txt" -Value "x"': /Set-Content/,
  };
  for (const [command, why] of Object.entries(refused)) assert.match(shellWrite(command), why, command);
  // The refusal reaches the model as the reason of a denied tool call, for both shells.
  for (const tool of ['Bash', 'PowerShell']) {
    assert.match(beforeTool(call(tool, { command: 'echo x > a.txt' }), {}, world()).deny, /Use the Write or Edit tool/);
  }
});

test('a screen is a file a person looks at, not a test or a build product', () => {
  for (const file of ['src/App.tsx', 'C:\\proj\\resources\\views\\home.blade.php', 'public/index.html', 'src/styles/main.css', 'src/pages/Home.vue']) {
    assert.ok(isScreen(file), file);
  }
  for (const file of [
    'src/server.ts', 'README.md', 'src/App.test.tsx', 'e2e/home.spec.tsx', 'test-fixtures/layout/clean.html', 'node_modules/x/index.html',
    'public/build/app.css', 'C:\\Users\\me\\AppData\\Local\\Temp\\page.html', 'tests/Feature/view.blade.php',
  ]) {
    assert.ok(!isScreen(file), file);
  }
});

test('guard B: a screen cannot change before the design skill and the project look were read', () => {
  const screen = '/proj/src/pages/Home.tsx';
  const doc = '/proj/docs/DESIGN.md';
  const here = world([doc]);
  assert.equal(designDocFor(screen, here.exists).replace(/\\/g, '/'), doc);

  let state = {};
  const first = beforeTool(call('Write', { file_path: screen, content: '<main/>' }), state, here);
  assert.match(first.deny, /is a screen/);
  assert.ok(first.deny.includes(SKILL) && first.deny.includes(doc), 'the refusal does not name both files');

  state = beforeTool(call('Read', { file_path: 'C:\\Users\\me\\.claude\\skills\\design\\SKILL.md' }), state, here).state;
  const second = beforeTool(call('Edit', { file_path: screen }), state, here);
  assert.ok(second.deny.includes(doc) && !second.deny.includes(SKILL), 'only the project look is still unread');

  state = beforeTool(call('Read', { file_path: doc }), state, here).state;
  const third = beforeTool(call('Edit', { file_path: screen }), state, here);
  assert.equal(third.deny, undefined);
  assert.deepEqual(third.state.screens, [screen]);

  // A project with no docs/DESIGN.md needs the skill only; loading it as a skill counts as reading it.
  const viaSkill = beforeTool(call('Skill', { skill: 'design' }), {}, world()).state;
  assert.equal(beforeTool(call('Write', { file_path: screen }), viaSkill, world()).deny, undefined);
  // A file that is no screen is never held back.
  assert.equal(beforeTool(call('Write', { file_path: '/proj/src/server.ts' }), {}, here).deny, undefined);
  // A new project: who has just written docs/DESIGN.md is not sent to read it.
  const wrote = beforeTool(call('Write', { file_path: doc, content: '# Look' }), { design: true }, here).state;
  assert.equal(beforeTool(call('Write', { file_path: screen }), wrote, here).deny, undefined);
});

test('guard B: a screen also waits for the skills it is built with', () => {
  const screen = '/proj/src/pages/Home.tsx';
  const doc = '/proj/docs/DESIGN.md';
  const cache = '/home/me/.claude/plugins/cache';
  const frontend = `${cache}/claude-plugins-official/frontend-design/1.0.0/skills/frontend-design/SKILL.md`;
  const taste = `${cache}/taste-skill/taste-skill/2.5.1/skills/taste-skill/SKILL.md`;
  const onDisk = { 'frontend-design': frontend, 'taste-skill': taste };
  const laptop = (designDoc) => world([doc], [], { read: () => designDoc, findSkill: (name) => onDisk[name] || '' });
  const ready = { design: true, docs: { [doc.toLowerCase()]: true } };

  // Anthropic's frontend-design: every screen, whatever docs/DESIGN.md says.
  const app = laptop('# Design: an app\n- Built with: frontend-design\n');
  const first = beforeTool(call('Edit', { file_path: screen }), ready, app);
  assert.ok(first.deny.includes(frontend) && !first.deny.includes(taste), 'only frontend-design is asked for');
  assert.match(first.deny, /the frontend-design skill/);
  let state = beforeTool(call('Read', { file_path: frontend.replace(/\//g, '\\') }), ready, app).state;
  assert.equal(beforeTool(call('Edit', { file_path: screen }), state, app).deny, undefined);
  // A project with no docs/DESIGN.md is asked for it too.
  assert.ok(beforeTool(call('Edit', { file_path: screen }), { design: true }, world([], [], { findSkill: (name) => onDisk[name] || '' })).deny.includes(frontend));

  // A public page names taste-skill on its "Built with:" line.
  const page = laptop('# Design: a shop\n\n## Direction\n- Built with: frontend-design, taste-skill\n');
  const second = beforeTool(call('Edit', { file_path: screen }), state, page);
  assert.ok(second.deny.includes(taste) && !second.deny.includes(frontend), 'only taste-skill is still unread');
  // Loading it as a skill of its plugin counts as reading it.
  state = beforeTool(call('Skill', { skill: 'taste-skill:design-taste-frontend' }), state, page).state;
  assert.equal(beforeTool(call('Edit', { file_path: screen }), state, page).deny, undefined);

  // Words after the names are not names. A skill this laptop does not have holds nothing back.
  assert.deepEqual(builtWith('- Built with: frontend-design (add taste-skill for a public page)'), ['frontend-design']);
  assert.deepEqual(builtWith('Built with: Taste-Skill , impeccable'), ['frontend-design', 'taste-skill', 'impeccable']);
  assert.deepEqual(builtWith(''), ['frontend-design']);
  // The line as people write markdown; prose after a comma is no skill.
  assert.deepEqual(builtWith('- **Built with:** `frontend-design`, `taste-skill`.'), ['frontend-design', 'taste-skill']);
  assert.deepEqual(builtWith('Built with: taste-skill, and others, lessons too'), ['frontend-design', 'taste-skill']);
  // An empty line names nothing: the next line is not read in its place.
  assert.deepEqual(builtWith('Built with:\nlessons\n'), ['frontend-design']);
  const bare = world([doc], [], { read: () => 'Built with: frontend-design, taste-skill' });
  assert.equal(beforeTool(call('Edit', { file_path: screen }), ready, bare).deny, undefined);
});

test('a skill is found among the own skills and in the plugin cache, newest version first', () => {
  const home = mkdtempSync(join(tmpdir(), 'skills-'));
  const put = (...folders) => {
    mkdirSync(join(home, ...folders), { recursive: true });
    writeFileSync(join(home, ...folders, 'SKILL.md'), '# a skill');
    return join(home, ...folders, 'SKILL.md');
  };
  try {
    const own = put('skills', 'design');
    put('plugins', 'cache', 'market', 'plugin', '2.9.0', 'skills', 'taste-skill');
    const newest = put('plugins', 'cache', 'market', 'plugin', '2.10.0', 'skills', 'taste-skill');
    assert.equal(findSkill(home, 'design'), own);
    assert.equal(findSkill(home, 'taste-skill'), newest);
    assert.equal(findSkill(home, 'frontend-design'), '');
    assert.equal(findSkill(home, '../skills/design'), '', 'a name is a folder name, never a path');
    assert.equal(findSkill(join(home, 'no-such-home'), 'design'), '');
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('guard C: a session that changed a screen cannot finish before the check ran and a picture was seen', () => {
  const stop = { hook_event_name: 'Stop', session_id: 's1', stop_hook_active: false };
  assert.equal(beforeStop(stop, {}).block, undefined, 'a session with no screen change may finish');

  let state = { design: true, screens: ['/proj/src/Home.tsx'], checked: false, looked: false };
  assert.match(beforeStop(stop, state).block, /has not run the layout check or looked at a picture/);

  state = beforeTool(call('Bash', { command: 'node e2e/support/layout-check.mjs http://localhost:5173' }), state, world()).state;
  assert.match(beforeStop(stop, state).block, /has not looked at a picture/);
  state = beforeTool(call('Read', { file_path: '/proj/layout-check/home-390.png' }), state, world()).state;
  const done = beforeStop(stop, state);
  assert.equal(done.block, undefined);
  assert.deepEqual(done.state.screens, [], 'the next round starts clean');

  // A new change after the check makes the check old.
  state = beforeTool(call('Edit', { file_path: '/proj/src/Home.tsx' }), state, world()).state;
  assert.match(beforeStop(stop, state).block, /has not run the layout check/);
  // A browser screenshot is a look too; a Playwright run that holds the layout check is a check.
  state = beforeTool(call('Bash', { command: 'npx playwright test e2e/home.spec.ts' }), state, world()).state;
  state = beforeTool(call('mcp__playwright__browser_take_screenshot', {}), state, world()).state;
  assert.equal(beforeStop(stop, state).block, undefined);

  // Copying the layout check into the project, as the gate's own text says, is not running it.
  const copied = beforeTool(call('Bash', { command: 'cp ~/.claude/templates/layout-check.mjs e2e/support/' }), { screens: ['/proj/a.css'], code: ['/proj/a.css'] }, world()).state;
  assert.deepEqual([copied.checked, copied.ran], [undefined, undefined]);

  // taste-skill checks its own pages: its gate and its checkers are a layout check, arming the gate is not.
  // Its path is quoted when the user folder holds a space, and such a run still counts as a run.
  const gate = '"C:/Users/Some One/.claude/plugins/cache/taste-skill/taste-skill/2.5.1/skills/taste-skill/scripts/gate.mjs"';
  assert.equal(runsLayoutCheck(`cd site && node ${gate} index.html`), true);
  assert.equal(runsLayoutCheck(`node ${gate} --start index.html --kind place`), false);
  // Ending the build on the user's word runs no check, nor does asking the gate for help.
  assert.equal(runsLayoutCheck(`node ${gate} --done "ship it as it is"`), false);
  assert.equal(runsLayoutCheck(`node ${gate} --help`), false);
  assert.equal(runsLayoutCheck('node assets/layout/check.mjs --url index.html --sizes 1440x900,390x844'), true);
  assert.equal(runsLayoutCheck('git commit -m "ran node scripts/gate.mjs; node \'scripts/gate.mjs\' x"'), false);
  assert.equal(runsSomething(`node ${gate} index.html`), true);
  assert.equal(runsSomething('git commit -m "then: node \'a.mjs\'; node \'b.mjs\'"'), false);

  // The gate speaks once: a session that was sent back and answered may finish, and is not asked again.
  const answered = beforeStop({ ...stop, stop_hook_active: true }, { screens: ['/proj/a.css'], checked: false, looked: false });
  assert.equal(answered.block, undefined);
  assert.deepEqual(answered.state.screens, []);
});

test('guard D: a session that changed code cannot finish before it ran something after the last change', () => {
  for (const file of ['src/server.ts', 'app/Http/Kernel.php', 'package.json', 'C:\\kit\\.claude\\worktrees\\x\\check.mjs', 'src/App.tsx']) assert.ok(isCode(file), file);
  for (const file of ['README.md', 'docs/SPEC.md', 'CHANGELOG.md', 'public/logo.png', '.claude/settings.json', 'C:\\Users\\me\\AppData\\Local\\Temp\\s.mjs', '.gitignore', 'api/.env.example']) assert.ok(!isCode(file), file);
  for (const command of ['npm test', 'node --test guard.test.mjs', 'vendor/bin/phpunit', 'npx playwright test', 'npm run build', 'php artisan migrate', 'curl -s http://localhost:3000/health', 'node scripts/seed.mjs', 'python tools/zip-dir.py out']) {
    assert.ok(runsSomething(command), command);
  }
  for (const command of ['git status', 'ls -la', 'git commit -m "feat: add the build step"', 'cat src/server.ts', 'git diff --stat', 'mkdir build', 'cp a.test.js b.test.js', 'rm -rf dist']) assert.ok(!runsSomething(command), command);
  assert.ok(runsSomething('rm -rf dist && npm run build'));

  const stop = { hook_event_name: 'Stop', session_id: 's1', stop_hook_active: false };
  let state = beforeTool(call('Edit', { file_path: '/proj/src/server.ts' }), {}, world()).state;
  assert.match(beforeStop(stop, state).block, /changed code \(\/proj\/src\/server\.ts\) and ran nothing after the last change/);
  // Looking at git is not running the product.
  state = beforeTool(call('Bash', { command: 'git status' }), state, world()).state;
  assert.ok(beforeStop(stop, state).block);
  state = beforeTool(call('Bash', { command: 'npm test' }), state, world()).state;
  assert.equal(beforeStop(stop, state).block, undefined);
  // A change after the run makes the run old; opening the page in a browser is a run too.
  state = beforeTool(call('Write', { file_path: '/proj/src/server.ts' }), state, world()).state;
  assert.ok(beforeStop(stop, state).block);
  state = beforeTool(call('mcp__playwright__browser_navigate', { url: 'http://localhost:3000' }), state, world()).state;
  assert.equal(beforeStop(stop, state).block, undefined);
  // A session that only wrote notes may finish, and the gate speaks once.
  assert.equal(beforeStop(stop, beforeTool(call('Write', { file_path: '/proj/docs/STATUS.md' }), {}, world()).state).block, undefined);
  const answered = beforeStop({ ...stop, stop_hook_active: true }, { code: ['/proj/a.ts'], ran: false });
  assert.deepEqual([answered.block, answered.state.code], [undefined, []]);
});

test('guard E: code cannot change before the engineering skill was read', () => {
  const skill = 'C:/Users/me/.claude/skills/engineering/SKILL.md';
  const laptop = (files = []) => world(files, [], { findSkill: (name) => (name === 'engineering' ? skill : '') });
  const code = '/proj/src/server.ts';

  const first = beforeTool(call('Edit', { file_path: code }), {}, laptop());
  assert.match(first.deny, /is code\. Before the first change to code, read .* in full/);
  assert.ok(first.deny.includes(skill), 'the refusal does not name the file to read');
  assert.equal(first.state, undefined, 'a refused change is not counted as a change');

  // Reading the file, with either slash and in any letter case, opens the gate for the rest of the session.
  const read = beforeTool(call('Read', { file_path: 'c:\\users\\me\\.claude\\skills\\engineering\\SKILL.md' }), {}, laptop()).state;
  const second = beforeTool(call('Edit', { file_path: code }), read, laptop());
  assert.equal(second.deny, undefined);
  assert.deepEqual(second.state.code, [code]);
  assert.equal(beforeTool(call('Write', { file_path: '/proj/src/other.ts' }), second.state, laptop()).deny, undefined);
  // Loading it as a skill counts as reading it.
  const viaSkill = beforeTool(call('Skill', { skill: 'engineering' }), {}, laptop()).state;
  assert.equal(beforeTool(call('Write', { file_path: code }), viaSkill, laptop()).deny, undefined);
  // What does not count: another skill, a file of the same name in another folder, a plugin's
  // skill of that name, and a read of only a part of the file.
  for (const attempt of [
    call('Read', { file_path: 'C:/Users/me/.claude/skills/backend-standards/SKILL.md' }),
    call('Read', { file_path: '/proj/notes/engineering/SKILL.md' }),
    call('Skill', { skill: 'other-plugin:engineering' }),
    call('Read', { file_path: skill, limit: 5 }),
    call('Read', { file_path: skill, limit: 0 }),
    call('Read', { file_path: skill, offset: 40 }),
  ]) {
    const after = beforeTool(attempt, {}, laptop()).state;
    assert.ok(beforeTool(call('Write', { file_path: code }), after, laptop()).deny, JSON.stringify(attempt.tool_input));
  }

  // Notes, the skill itself and a scratch file are not code: never held back.
  for (const file of ['/proj/docs/STATUS.md', '/proj/README.md', skill, 'C:\\Users\\me\\AppData\\Local\\Temp\\try.mjs']) {
    assert.equal(beforeTool(call('Write', { file_path: file }), {}, laptop()).deny, undefined, file);
  }
  // A laptop without the skill has nothing to read: nothing is held back.
  assert.equal(beforeTool(call('Edit', { file_path: code }), {}, world()).deny, undefined);

  // A screen is code too: one refusal names everything unread, and each read takes its part away.
  const screen = '/proj/src/pages/Home.tsx';
  const both = beforeTool(call('Edit', { file_path: screen }), {}, laptop());
  assert.ok(both.deny.includes(skill) && both.deny.includes(SKILL), 'one refusal names both skills');
  const lookOnly = beforeTool(call('Edit', { file_path: screen }), { design: true }, laptop());
  assert.ok(lookOnly.deny.includes(skill) && !lookOnly.deny.includes(SKILL));
  const codeOnly = beforeTool(call('Edit', { file_path: screen }), read, laptop());
  assert.ok(codeOnly.deny.includes(SKILL) && !codeOnly.deny.includes(skill));
  // Reading the design skill after the engineering skill keeps the first mark.
  const thenLook = beforeTool(call('Read', { file_path: SKILL }), read, laptop()).state;
  assert.deepEqual([thenLook.engineering, thenLook.design], [true, true]);
  // A screen that may change is counted both as changed code and as a changed screen.
  const changed = beforeTool(call('Edit', { file_path: screen }), { ...read, design: true }, laptop());
  assert.equal(changed.deny, undefined);
  assert.deepEqual([changed.state.code, changed.state.screens], [[screen], [screen]]);
});

test('guard E, through the guard file: the lead and each sub-agent read the skill themselves', (t) => {
  const home = mkdtempSync(join(tmpdir(), 'guard-home-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const skill = join(home, 'skills', 'engineering', 'SKILL.md');
  mkdirSync(dirname(skill), { recursive: true });
  writeFileSync(skill, '# Engineering\n');
  const session = { session_id: 'eng-1', cwd: home, hook_event_name: 'PreToolUse' };
  // Outside the temp folder: a file in a temp folder is a scratch file, not the product's code.
  const edit = { ...session, tool_name: 'Edit', tool_input: { file_path: join(kit, 'no-such-project', 'src', 'server.ts') } };

  const refused = JSON.parse(run(edit, home).out).hookSpecificOutput;
  assert.equal(refused.permissionDecision, 'deny');
  assert.ok(refused.permissionDecisionReason.includes(skill.replace(/\\/g, '/')), refused.permissionDecisionReason);
  run({ ...session, tool_name: 'Read', tool_input: { file_path: skill } }, home);
  assert.equal(run(edit, home).out, '');
  // What the lead read does not count for a sub-agent. Its own read opens its own gate, and nobody else's.
  const worker = { agent_id: 'agent-3', agent_type: 'backend-dev' };
  assert.match(JSON.parse(run({ ...edit, ...worker }, home).out).hookSpecificOutput.permissionDecisionReason, /is code/);
  run({ ...session, ...worker, tool_name: 'Read', tool_input: { file_path: skill } }, home);
  assert.equal(run({ ...edit, ...worker }, home).out, '');
  assert.match(JSON.parse(run({ ...edit, agent_id: 'agent-4', agent_type: 'backend-dev' }, home).out).hookSpecificOutput.permissionDecisionReason, /is code/);
  assert.match(JSON.parse(run({ ...edit, session_id: 'eng-2' }, home).out).hookSpecificOutput.permissionDecisionReason, /is code/);
});

test('a sub-agent that hands back its report passes the finish gates first, once', () => {
  const handBack = call('SubagentHandback', { report: 'done' });
  const unrun = { code: ['/proj/src/a.ts'], ran: false };
  const first = beforeTool(handBack, unrun, world());
  assert.match(first.deny, /changed code \(\/proj\/src\/a\.ts\) and ran nothing/);
  // Sent back once: the second hand-back goes through, and the next round starts clean.
  const second = beforeTool(handBack, first.state, world());
  assert.equal(second.deny, undefined);
  assert.deepEqual([second.state.code, second.state.sentBack], [[], false]);
  // A sub-agent that ran what it changed, or changed nothing, hands back at once.
  assert.equal(beforeTool(handBack, { code: ['/proj/src/a.ts'], ran: true }, world()).deny, undefined);
  assert.equal(beforeTool(handBack, {}, world()).deny, undefined);
});

test('a lesson with a rule line shows up once, or refuses every time', () => {
  const text = [
    '## Own lessons',
    '- Git Bash tar writes a TAR named .zip.',
    '  Zip only with Python zipfile.',
    '  when: run \\btar\\b.*\\.zip',
    '- Never patch an old upload folder.',
    '  block: edit /upload-old/',
    '- A lesson with no rule line.',
    '',
    '  when: run [unclosed',
  ].join('\n');
  const { rules, problems } = parseLessons(text);
  assert.deepEqual(rules.map((r) => [r.kind, r.on, r.lesson]), [
    ['when', 'run', 'Git Bash tar writes a TAR named .zip. Zip only with Python zipfile.'],
    ['block', 'edit', 'Never patch an old upload folder.'],
  ]);
  assert.deepEqual(problems, ['"when: run [unclosed" is not a valid pattern']);

  // A pattern that matches almost anything would refuse every command or every edit: it is reported and not used.
  // A reminder may be broad: it is shown once and refuses nothing.
  const wide = parseLessons('- Never.\n  block: run .*\n  block: edit .\n  block: run \\bcrontab\\b\n  when: edit \\.(jsx?|tsx?)$\n');
  assert.deepEqual(wide.problems, ['"block: run .*" matches almost anything', '"block: edit ." matches almost anything']);
  assert.deepEqual(wide.rules.map((r) => r.pattern.source), ['\\bcrontab\\b', '\\.(jsx?|tsx?)$']);
  // A lessons file is never held back by a lesson, so a bad rule can always be taken out again.
  const locked = parseLessons('- Never touch notes.\n  block: edit \\.md$\n').rules;
  assert.ok(beforeTool(call('Edit', { file_path: '/proj/docs/notes.md' }), {}, world([], locked)).deny);
  assert.equal(beforeTool(call('Edit', { file_path: 'C:\\Users\\me\\.claude\\skills\\lessons\\SKILL.md' }), {}, world([], locked)).deny, undefined);

  const first = beforeTool(call('Bash', { command: 'tar -a -c -f site.zip -C dist .' }), {}, world([], rules));
  assert.match(first.context, /Lesson from an earlier project: Git Bash tar writes a TAR named \.zip/);
  const again = beforeTool(call('Bash', { command: 'tar -c -f other.zip .' }), first.state, world([], rules));
  assert.equal(again.context, undefined, 'the same lesson was shown twice in one session');
  assert.equal(beforeTool(call('Bash', { command: 'tar -xf a.tgz' }), {}, world([], rules)).context, undefined);

  for (let i = 0; i < 2; i += 1) {
    assert.match(beforeTool(call('Edit', { file_path: 'C:\\site\\upload-old\\index.php' }), {}, world([], rules)).deny, /refused by a lesson\. Never patch an old upload folder/);
  }
});

test('the lessons that come with the kit hold no broken rule line', () => {
  assert.deepEqual(parseLessons(readFile('claude/skills/lessons/kit.md')).problems, []);
  assert.ok(loadRules(join(kit, 'claude', 'skills', 'lessons')).every((rule) => rule.pattern instanceof RegExp));
});

function readFile(path) {
  return spawnSync('git', ['show', `:${path}`], { cwd: kit, encoding: 'utf8' }).stdout;
}

// The real file, run the way Claude Code runs it: one JSON event on stdin, the answer on stdout.
function run(event, home) {
  const done = spawnSync(process.execPath, [guard], { input: typeof event === 'string' ? event : JSON.stringify(event), encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: home } });
  return { code: done.status, out: done.stdout.trim(), err: done.stderr.trim() };
}

test('the guard file answers Claude Code in its own format', (t) => {
  const home = mkdtempSync(join(tmpdir(), 'guard-home-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const session = { session_id: 'abc-123', cwd: home };

  const denied = run({ ...session, hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'echo x > a.txt' } }, home);
  assert.equal(denied.code, 0);
  const decision = JSON.parse(denied.out).hookSpecificOutput;
  assert.deepEqual([decision.hookEventName, decision.permissionDecision], ['PreToolUse', 'deny']);
  assert.match(decision.permissionDecisionReason, /^Guard: this command changes a file through the shell/);

  assert.deepEqual(run({ ...session, hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git status' } }, home), { code: 0, out: '', err: '' });

  // A screen change is held back, then let through once the design skill was read; the session then cannot finish unchecked.
  // The screen's path is outside the temp folder: a page in a temp folder is a scratch file, not a product screen.
  const screen = join(kit, 'no-such-project', 'src', 'Home.tsx');
  const edit = { ...session, hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: screen, content: 'x' } };
  assert.match(JSON.parse(run(edit, home).out).hookSpecificOutput.permissionDecisionReason, /is a screen/);
  run({ ...session, hook_event_name: 'PreToolUse', tool_name: 'Read', tool_input: { file_path: join(home, 'skills', 'design', 'SKILL.md') } }, home);
  assert.equal(run(edit, home).out, '');
  const stop = { ...session, hook_event_name: 'Stop', stop_hook_active: false };
  const blocked = JSON.parse(run(stop, home).out);
  assert.equal(blocked.decision, 'block');
  assert.match(blocked.reason, /has not run the layout check/);
  assert.equal(run({ ...stop, stop_hook_active: true }, home).out, '');
  assert.equal(run(stop, home).out, '', 'the gate asked a second time');

  // A sub-agent has its own context, so what the lead read does not count for it.
  const worker = { ...edit, agent_id: 'agent-9', agent_type: 'frontend-dev' };
  assert.match(JSON.parse(run(worker, home).out).hookSpecificOutput.permissionDecisionReason, /is a screen/);
  assert.notEqual(stateFile(home, session), stateFile(home, { ...session, agent_id: 'agent-9' }));

  assert.equal(run({ ...session, hook_event_name: 'UserPromptSubmit', prompt: 'the button is still wrong' }, home).out, CORRECTION_REMINDER);
  assert.equal(run({ ...session, hook_event_name: 'UserPromptSubmit', prompt: '/clear' }, home).out, '');
  assert.equal(run({ ...session, hook_event_name: 'Notification' }, home).out, '');

  // A guard that cannot read its event says so and lets the session go on (exit 1 is "error, not blocked").
  const broken = run('not json', home);
  assert.equal(broken.code, 1);
  assert.match(broken.err, /ai-company guard failed/);
});

test('the guards remember file names and marks only, and forget old sessions', (t) => {
  const home = mkdtempSync(join(tmpdir(), 'guard-home-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  run({ session_id: 'keep/../me', hook_event_name: 'PreToolUse', tool_name: 'Read', tool_input: { file_path: join(home, 'docs', 'DESIGN.md') } }, home);
  const folder = join(home, 'state', 'ai-company-guard');
  assert.deepEqual(readdirSync(folder), ['keep____me.json'], 'a session id became a path');

  const old = join(folder, 'old.json');
  mkdirSync(folder, { recursive: true });
  writeFileSync(old, '{}');
  const longAgo = new Date(Date.now() - 20 * 86400000);
  utimesSync(old, longAgo, longAgo);
  forgetOldSessions(folder, Date.now());
  assert.ok(!existsSync(old) && existsSync(join(folder, 'keep____me.json')));
});

test('marks from tool calls that arrive at the same time are all kept', async (t) => {
  const home = mkdtempSync(join(tmpdir(), 'guard-home-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const session = { session_id: 'together', hook_event_name: 'PreToolUse' };
  const reads = [
    { tool_name: 'Read', tool_input: { file_path: join(home, 'skills', 'design', 'SKILL.md') } },
    { tool_name: 'Read', tool_input: { file_path: '/proj/shot.png' } },
    { tool_name: 'Bash', tool_input: { command: 'npm test' } },
    ...['a', 'b', 'c', 'd', 'e'].map((name) => ({ tool_name: 'Read', tool_input: { file_path: `/proj-${name}/docs/DESIGN.md` } })),
  ];
  // Eight guards started together, as Claude Code does for tool calls sent in one message.
  await Promise.all(reads.map((read) => new Promise((done, failed) => {
    const child = spawn(process.execPath, [guard], { env: { ...process.env, CLAUDE_CONFIG_DIR: home }, stdio: ['pipe', 'ignore', 'inherit'] });
    child.on('error', failed).on('close', done);
    child.stdin.end(JSON.stringify({ ...session, ...read }));
  })));
  const file = stateFile(home, session);
  const state = readState(file);
  assert.deepEqual([state.design, state.looked, state.ran, Object.keys(state.docs || {}).length], [true, true, true, 5]);
  // No lock and no half-written file is left behind, and the file is its owner's only.
  assert.deepEqual(readdirSync(dirname(file)), ['together.json']);
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600);

  // A lock that was never freed (a guard that was killed) is taken over: the guard still answers.
  mkdirSync(`${file}.lock`);
  const started = Date.now();
  assert.equal(alone(file, () => 'went on'), 'went on');
  assert.ok(Date.now() - started < 5000 && !existsSync(`${file}.lock`));
});

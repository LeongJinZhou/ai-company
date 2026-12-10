// Tests for the guards (antigravity/hooks): each rule is fed the tool call Antigravity would send.
// The shape of these events was taken from a live agy 1.5.27 session (see docs/STATUS.md).
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { CORRECTION_REMINDER, GUARDED_TOOLS, beforeModel, beforeStop, beforeTool } from './antigravity/hooks/decide.mjs';
import { loadRules, parseLessons } from './antigravity/hooks/lessons.mjs';
import { changedSinceRead, fingerprint, followedFiles } from './antigravity/hooks/outside.mjs';
import { isCode, runsLayoutCheck, runsSomething } from './antigravity/hooks/ran.mjs';
import { builtWith, designDocFor, isScreen } from './antigravity/hooks/screens.mjs';
import { shellWrite } from './antigravity/hooks/shell-write.mjs';
import { findSkill } from './antigravity/hooks/skills.mjs';
import { alone, forgetOldSessions, readState, stateFile } from './antigravity/hooks/state.mjs';

const kit = dirname(fileURLToPath(import.meta.url));
const guard = join(kit, 'antigravity', 'hooks', 'guard.mjs');
const SKILL = '/home/me/.gemini/config/skills/design/SKILL.md';
const world = (files = [], rules = [], more = {}) => ({ exists: (path) => files.includes(path.replace(/\\/g, '/')), read: () => '', findSkill: () => '', rules, skillFile: SKILL, ...more });
const call = (name, args) => ({ hookEventName: 'PreToolUse', conversationId: 'c1', toolCall: { id: 'call_1', name, args } });
const browser = (ToolName, Arguments = {}) => call('call_mcp_tool', { ServerName: 'playwright', ToolName, Arguments });
const stop = { hookEventName: 'Stop', conversationId: 'c1', terminationReason: 'NO_TOOL_CALL', continuationActive: false, executionNum: 0 };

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
    'rg -n "Set-Content" antigravity/', 'git commit -m "guard: refuse Out-File writes"', 'git commit -m "forbid sed -i and Set-Content in shell"',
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
  // The refusal reaches the model as the reason of a denied tool call, and names Antigravity's file tools.
  assert.match(beforeTool(call('run_command', { CommandLine: 'echo x > a.txt' }), {}, world()).deny, /Use the file tools \(write_file or edit_file\)/);
  assert.equal(beforeTool(call('run_command', { CommandLine: 'git status' }), {}, world()).deny, undefined);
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
  const first = beforeTool(call('write_file', { Path: screen, Content: '<main/>' }), state, here);
  assert.match(first.deny, /is a screen/);
  assert.ok(first.deny.includes(SKILL) && first.deny.includes(doc), 'the refusal does not name both files');

  // Antigravity loads a skill by reading its SKILL.md.
  state = beforeTool(call('read_file', { Path: 'C:\\Users\\me\\.gemini\\config\\skills\\design\\SKILL.md' }), state, here).state;
  const second = beforeTool(call('edit_file', { Path: screen, Target: 'a', Replacement: 'b' }), state, here);
  assert.ok(second.deny.includes(doc) && !second.deny.includes(SKILL), 'only the project look is still unread');

  state = beforeTool(call('read_file', { Path: doc }), state, here).state;
  const third = beforeTool(call('edit_file', { Path: screen }), state, here);
  assert.equal(third.deny, undefined);
  assert.deepEqual(third.state.screens, [screen]);

  // A project with no docs/DESIGN.md needs the skill only. The tool names the documents give for
  // the app (view_file, write_to_file with TargetFile) are read the same way.
  const viaApp = beforeTool(call('view_file', { AbsolutePath: SKILL }), {}, world()).state;
  assert.equal(beforeTool(call('write_to_file', { TargetFile: screen }), viaApp, world()).deny, undefined);
  assert.match(beforeTool(call('replace_file_content', { TargetFile: screen }), {}, world()).deny, /is a screen/);
  // A file that is no screen is never held back.
  assert.equal(beforeTool(call('write_file', { Path: '/proj/src/server.ts' }), {}, here).deny, undefined);
  // A new project: who has just written docs/DESIGN.md is not sent to read it.
  const wrote = beforeTool(call('write_file', { Path: doc, Content: '# Look' }), { design: true }, here).state;
  assert.equal(beforeTool(call('write_file', { Path: screen }), wrote, here).deny, undefined);
});

test('guard B: a screen also waits for the skills it is built with', () => {
  const screen = '/proj/src/pages/Home.tsx';
  const doc = '/proj/docs/DESIGN.md';
  const config = '/home/me/.gemini/config';
  const frontend = `${config}/plugins/frontend-design/skills/frontend-design/SKILL.md`;
  const taste = `${config}/vendor/taste-skill/skills/taste-skill/SKILL.md`;
  const onDisk = { 'frontend-design': frontend, 'taste-skill': taste };
  const laptop = (designDoc) => world([doc], [], { read: () => designDoc, findSkill: (name) => onDisk[name] || '' });
  const ready = { design: true, docs: { [doc.toLowerCase()]: true } };

  // Anthropic's frontend-design: every screen, whatever docs/DESIGN.md says.
  const app = laptop('# Design: an app\n- Built with: frontend-design\n');
  const first = beforeTool(call('edit_file', { Path: screen }), ready, app);
  assert.ok(first.deny.includes(frontend) && !first.deny.includes(taste), 'only frontend-design is asked for');
  assert.match(first.deny, /the frontend-design skill/);
  let state = beforeTool(call('read_file', { Path: frontend.replace(/\//g, '\\') }), ready, app).state;
  assert.equal(beforeTool(call('edit_file', { Path: screen }), state, app).deny, undefined);
  // A project with no docs/DESIGN.md is asked for it too.
  assert.ok(beforeTool(call('edit_file', { Path: screen }), { design: true }, world([], [], { findSkill: (name) => onDisk[name] || '' })).deny.includes(frontend));

  // A public page names taste-skill on its "Built with:" line.
  const page = laptop('# Design: a shop\n\n## Direction\n- Built with: frontend-design, taste-skill\n');
  const second = beforeTool(call('edit_file', { Path: screen }), state, page);
  assert.ok(second.deny.includes(taste) && !second.deny.includes(frontend), 'only taste-skill is still unread');
  state = beforeTool(call('read_file', { Path: taste }), state, page).state;
  assert.equal(beforeTool(call('edit_file', { Path: screen }), state, page).deny, undefined);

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
  assert.equal(beforeTool(call('edit_file', { Path: screen }), ready, bare).deny, undefined);
});

test('a skill is found among the own skills, the plugins and the reference repos', () => {
  const home = mkdtempSync(join(tmpdir(), 'skills-'));
  const put = (...folders) => {
    mkdirSync(join(home, ...folders), { recursive: true });
    writeFileSync(join(home, ...folders, 'SKILL.md'), '# a skill');
    return join(home, ...folders, 'SKILL.md');
  };
  try {
    const own = put('skills', 'design');
    const plugin = put('plugins', 'frontend-design', 'skills', 'frontend-design');
    const vendor = put('vendor', 'taste-skill', 'skills', 'taste-skill');
    assert.equal(findSkill(home, 'design'), own);
    assert.equal(findSkill(home, 'frontend-design'), plugin);
    assert.equal(findSkill(home, 'taste-skill'), vendor);
    assert.equal(findSkill(home, 'impeccable'), '');
    assert.equal(findSkill(home, '../skills/design'), '', 'a name is a folder name, never a path');
    assert.equal(findSkill(join(home, 'no-such-home'), 'design'), '');
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('guard C: a session that changed a screen cannot finish before the check ran and a picture was seen', () => {
  assert.equal(beforeStop(stop, {}).block, undefined, 'a session with no screen change may finish');

  let state = { design: true, screens: ['/proj/src/Home.tsx'], checked: false, looked: false };
  assert.match(beforeStop(stop, state).block, /has not run the layout check or looked at a picture/);

  state = beforeTool(call('run_command', { CommandLine: 'node e2e/support/layout-check.mjs http://localhost:5173' }), state, world()).state;
  assert.match(beforeStop(stop, state).block, /has not looked at a picture/);
  state = beforeTool(call('read_file', { Path: '/proj/layout-check/home-390.png' }), state, world()).state;
  const done = beforeStop(stop, state);
  assert.equal(done.block, undefined);
  assert.deepEqual(done.state.screens, [], 'the next round starts clean');

  // A new change after the check makes the check old.
  state = beforeTool(call('edit_file', { Path: '/proj/src/Home.tsx' }), state, world()).state;
  assert.match(beforeStop(stop, state).block, /has not run the layout check/);
  // A browser screenshot is a look too; a Playwright run that holds the layout check is a check.
  state = beforeTool(call('run_command', { CommandLine: 'npx playwright test e2e/home.spec.ts' }), state, world()).state;
  state = beforeTool(browser('browser_take_screenshot'), state, world()).state;
  assert.equal(beforeStop(stop, state).block, undefined);

  // Copying the layout check into the project, as the gate's own text says, is not running it.
  const copied = beforeTool(call('run_command', { CommandLine: 'cp ~/.gemini/config/templates/layout-check.mjs e2e/support/' }), { screens: ['/proj/a.css'], code: ['/proj/a.css'] }, world()).state;
  assert.deepEqual([copied.checked, copied.ran], [undefined, undefined]);

  // taste-skill checks its own pages: its gate and its checkers are a layout check, arming the gate is not.
  // Its path is quoted when the user folder holds a space, and such a run still counts as a run.
  const gate = '"C:/Users/Some One/.gemini/config/vendor/taste-skill/skills/taste-skill/scripts/gate.mjs"';
  assert.equal(runsLayoutCheck(`cd site && node ${gate} index.html`), true);
  assert.equal(runsLayoutCheck(`node ${gate} --start index.html --kind place`), false);
  // Ending the build on the user's word runs no check, nor does asking the gate for help.
  assert.equal(runsLayoutCheck(`node ${gate} --done "ship it as it is"`), false);
  assert.equal(runsLayoutCheck(`node ${gate} --help`), false);
  assert.equal(runsLayoutCheck('node assets/layout/check.mjs --url index.html --sizes 1440x900,390x844'), true);
  assert.equal(runsLayoutCheck('git commit -m "ran node scripts/gate.mjs; node \'scripts/gate.mjs\' x"'), false);
  assert.equal(runsSomething(`node ${gate} index.html`), true);
  assert.equal(runsSomething('git commit -m "then: node \'a.mjs\'; node \'b.mjs\'"'), false);
});

test('the finish gates speak once, and never against a stop by the founder', () => {
  const unchecked = { screens: ['/proj/a.css'], checked: false, looked: false };
  // Sent back once: the guard keeps its own mark, because agy 1.5.27 sent continuationActive: false
  // on every later stop. The second stop goes through and the next round starts clean.
  const first = beforeStop(stop, unchecked);
  assert.ok(first.block);
  assert.equal(first.state.sentBack, true);
  const second = beforeStop({ ...stop, executionNum: 1 }, first.state);
  assert.equal(second.block, undefined);
  assert.deepEqual([second.state.screens, second.state.sentBack], [[], false]);
  // A new round of changes is asked about again.
  assert.ok(beforeStop(stop, { ...second.state, code: ['/proj/a.ts'], ran: false }).block);
  // A change made after the session was sent back is a new round too: it does not finish unchecked.
  const changedAgain = beforeTool(call('write_file', { Path: '/proj/b.ts' }), first.state, world()).state;
  assert.ok(beforeStop(stop, changedAgain).block, 'code changed after the hold finished unchecked');
  const screenAgain = beforeTool(call('write_file', { Path: '/proj/c.css' }), { ...first.state, design: true }, world()).state;
  assert.deepEqual([screenAgain.screens.includes('/proj/c.css'), screenAgain.sentBack], [true, false]);
  // Sent back, then run and looked at with no new change: the session may finish.
  assert.equal(beforeStop(stop, { ...first.state, checked: true, looked: true }).block, undefined);
  // Another hook already sent the session back: the guard does not add a second round.
  assert.equal(beforeStop({ ...stop, continuationActive: true }, unchecked).block, undefined);
  // The founder pressed stop, a limit was hit or the run failed: nothing is answered, and the
  // open check is still there at the next finish.
  for (const terminationReason of ['USER_CANCELED', 'ERROR', 'MAX_INVOCATIONS', 'MAX_FORCED_INVOCATIONS']) {
    const held = beforeStop({ ...stop, terminationReason }, unchecked);
    assert.deepEqual([held.block, held.state], [undefined, unchecked], terminationReason);
  }
});

test('a command that only looks, waits or installs runs nothing, whatever words it holds', () => {
  // Found by the second check: "Test-Path" holds the word test, "Start-Sleep" the word start.
  const nothing = [
    'Test-Path src/app.ts', 'Start-Sleep 3', 'Write-Host build done', 'Resolve-Path dist/build', 'Get-Item src/test.ts',
    'npm i -D vitest', 'npm install', 'npm ci', 'npm i -D @playwright/test', 'npx playwright install', 'pnpm add -D eslint', 'yarn add jest',
    'pip install pytest', 'composer require phpunit/phpunit', 'findstr /s build *.json', 'sed -n 1p src/build.ts',
  ];
  for (const command of nothing) assert.equal(runsSomething(command), false, command);
  for (const command of ['npm test', 'npm run build', 'npx playwright test', 'node --test', 'npm install && npm test', 'npx vitest run']) assert.equal(runsSomething(command), true, command);
  // Asking whether the layout check exists is not running it.
  assert.equal(runsLayoutCheck('Test-Path e2e/support/layout-check.mjs'), false);
  // Its path is quoted when a folder name holds a space: that run is a layout check.
  assert.equal(runsLayoutCheck('node "C:/Users/Some One/proj/e2e/support/layout-check.mjs" http://localhost:3000'), true);
  assert.equal(runsLayoutCheck('git commit -m "ran node \'e2e/support/layout-check.mjs\' x"'), false);
});

test('a followed file from outside whose text changed is not read as instructions', () => {
  const config = mkdtempSync(join(tmpdir(), 'guard-outside-'));
  try {
    const pstackFile = join(config, 'plugins', 'pstack', 'skills', 'principle-fix-root-causes', 'SKILL.md');
    const designFile = join(config, 'plugins', 'frontend-design', 'skills', 'frontend-design', 'SKILL.md');
    const otherFile = join(config, 'plugins', 'pstack', 'skills', 'arena', 'SKILL.md');
    for (const file of [pstackFile, designFile, otherFile]) {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, 'new text nobody here has read\r\n');
    }
    const followed = followedFiles({ files: { 'skills/principle-fix-root-causes/SKILL.md': fingerprint('the text the kit read\n') }, alsoRead: { 'frontend-design/skills/frontend-design/SKILL.md': fingerprint('new text nobody here has read\n') } });
    const read = (file) => (existsSync(file) ? 'new text nobody here has read\r\n' : '');
    // Another fingerprint: changed. The same text with other line ends: not changed.
    assert.equal(changedSinceRead(pstackFile, config, followed, read), true);
    // Windows opens a file under any spelling of its path, so the list is matched without case.
    // (On Linux the path in capitals names no file; the text is given here, not read from disk.)
    assert.equal(changedSinceRead(pstackFile.toUpperCase(), config, followed, () => 'new text nobody here has read\r\n'), true);
    assert.equal(changedSinceRead(designFile, config, followed, read), false);
    // A file the kit does not follow, a file elsewhere and a file that is not there are not judged.
    assert.equal(changedSinceRead(otherFile, config, followed, read), false);
    assert.equal(changedSinceRead(join(config, 'skills', 'principle-fix-root-causes', 'SKILL.md'), config, followed, read), false);
    assert.equal(changedSinceRead(join(config, 'plugins', 'pstack', 'skills', 'principle-laziness-protocol', 'SKILL.md'), config, followed, read), false);
    // A folder named like a built-in word of the language is not on the list.
    assert.equal(changedSinceRead(join(config, 'plugins', 'constructor'), config, followed, () => 'some text'), false);
    // A path cannot step out of the plugins folder and back in to dodge the list.
    assert.equal(changedSinceRead(join(config, 'plugins', 'x', '..', 'pstack', 'skills', 'principle-fix-root-causes', 'SKILL.md'), config, followed, read), true);
    // The real list names real files, pstack's under their plugin folder.
    const real = followedFiles(JSON.parse(readFileSync(join(kit, 'pstack-read.json'), 'utf8')));
    assert.equal(Object.keys(real).length, 29);
    assert.match(real['frontend-design/skills/frontend-design/skill.md'], /^[0-9a-f]{64}$/);
    assert.ok(real['pstack/skills/principle-fix-root-causes/skill.md']);

    // The read is refused, with what to do next, and it does not count as a read.
    const changed = (file) => changedSinceRead(file, config, followed, read);
    const refused = beforeTool(call('read_file', { Path: pstackFile }), {}, world([], [], { changed }));
    assert.match(refused.deny, /^Guard: .*principle-fix-root-causes\/SKILL\.md is not the text the kit read/);
    assert.match(refused.deny, /print it with the shell and read it as data/);
    assert.equal(beforeTool(call('read_file', { Path: designFile }), {}, world([], [], { changed })).deny, undefined);
    // A screen does not wait for a skill whose text changed: there is nothing to read then.
    const waitsFor = (isChanged) => beforeTool(call('write_file', { Path: '/proj/src/a.css' }), { design: true }, world([], [], { findSkill: (name) => (name === 'frontend-design' ? designFile : ''), changed: isChanged })).deny;
    assert.match(waitsFor(() => false), /frontend-design/);
    assert.equal(waitsFor(() => true), undefined);

    // The guard as Antigravity runs it, with the kit's real list: a changed pstack file is refused.
    const run = (Path) => spawnSync(process.execPath, [guard], { input: JSON.stringify(call('read_file', { Path })), encoding: 'utf8', env: { ...process.env, AI_COMPANY_CONFIG_DIR: config } });
    const live = run(pstackFile);
    assert.equal(live.status, 0);
    assert.equal(JSON.parse(live.stdout).decision, 'deny');
    assert.match(JSON.parse(live.stdout).reason, /is not the text the kit read/);
    // A file the kit does not follow is read as before: the guard prints nothing.
    assert.equal(run(otherFile).stdout, '');
  } finally {
    rmSync(config, { recursive: true, force: true });
  }
});

test('guard D: a session that changed code cannot finish before it ran something after the last change', () => {
  for (const file of ['src/server.ts', 'app/Http/Kernel.php', 'package.json', 'C:\\kit\\.claude\\worktrees\\x\\check.mjs', 'src/App.tsx']) assert.ok(isCode(file), file);
  for (const file of ['README.md', 'docs/SPEC.md', 'CHANGELOG.md', 'public/logo.png', '.agents/hooks.json', '.agents/skills/verify-shop/features/cart.md', '.gemini/settings.json', '.claude/settings.json', 'C:\\Users\\me\\AppData\\Local\\Temp\\s.mjs', '.gitignore', 'api/.env.example']) assert.ok(!isCode(file), file);
  for (const command of ['npm test', 'node --test guard.test.mjs', 'vendor/bin/phpunit', 'npx playwright test', 'npm run build', 'php artisan migrate', 'curl -s http://localhost:3000/health', 'node scripts/seed.mjs', 'python tools/zip-dir.py out']) {
    assert.ok(runsSomething(command), command);
  }
  for (const command of ['git status', 'ls -la', 'git commit -m "feat: add the build step"', 'cat src/server.ts', 'git diff --stat', 'mkdir build', 'cp a.test.js b.test.js', 'rm -rf dist']) assert.ok(!runsSomething(command), command);
  assert.ok(runsSomething('rm -rf dist && npm run build'));

  let state = beforeTool(call('edit_file', { Path: '/proj/src/server.ts' }), {}, world()).state;
  assert.match(beforeStop(stop, state).block, /changed code \(\/proj\/src\/server\.ts\) and ran nothing after the last change/);
  // Looking at git is not running the product.
  state = beforeTool(call('run_command', { CommandLine: 'git status' }), state, world()).state;
  assert.ok(beforeStop(stop, state).block);
  state = beforeTool(call('run_command', { CommandLine: 'npm test' }), state, world()).state;
  assert.equal(beforeStop(stop, state).block, undefined);
  // A change after the run makes the run old; opening the page in a browser is a run too.
  state = beforeTool(call('write_file', { Path: '/proj/src/server.ts' }), state, world()).state;
  assert.ok(beforeStop(stop, state).block);
  state = beforeTool(browser('browser_navigate', { url: 'http://localhost:3000' }), state, world()).state;
  assert.equal(beforeStop(stop, state).block, undefined);
  // Another tool of a connection proves nothing.
  const other = beforeTool(call('call_mcp_tool', { ServerName: 'sentry', ToolName: 'list_issues' }), { code: ['/proj/a.ts'], ran: false }, world()).state;
  assert.ok(beforeStop(stop, other).block);
  // A session that only wrote notes may finish.
  assert.equal(beforeStop(stop, beforeTool(call('write_file', { Path: '/proj/docs/STATUS.md' }), {}, world()).state).block, undefined);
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
  assert.ok(beforeTool(call('edit_file', { Path: '/proj/docs/notes.md' }), {}, world([], locked)).deny);
  assert.equal(beforeTool(call('edit_file', { Path: 'C:\\Users\\me\\.gemini\\config\\skills\\lessons\\SKILL.md' }), {}, world([], locked)).deny, undefined);

  // A "when:" lesson does not stop the command. It waits, and the model reads it before its next step.
  const first = beforeTool(call('run_command', { CommandLine: 'tar -a -c -f site.zip -C dist .' }), {}, world([], rules));
  assert.equal(first.deny, undefined);
  assert.deepEqual(first.state.pending, ['Lesson from an earlier project: Git Bash tar writes a TAR named .zip. Zip only with Python zipfile.']);
  const again = beforeTool(call('run_command', { CommandLine: 'tar -c -f other.zip .' }), first.state, world([], rules));
  assert.equal(again.state.pending.length, 1, 'the same lesson was shown twice in one session');
  assert.equal(beforeTool(call('run_command', { CommandLine: 'tar -xf a.tgz' }), {}, world([], rules)).state.pending, undefined);
  const told = beforeModel({ hookEventName: 'PreInvocation', conversationId: 'c1', invocationNum: 3 }, again.state);
  assert.match(told.say, /^Lesson from an earlier project: Git Bash tar writes a TAR named \.zip/);
  assert.deepEqual(told.state.pending, []);
  assert.equal(beforeModel({ hookEventName: 'PreInvocation', conversationId: 'c1', invocationNum: 4 }, told.state).say, '');

  for (let i = 0; i < 2; i += 1) {
    assert.match(beforeTool(call('edit_file', { Path: 'C:\\site\\upload-old\\index.php' }), {}, world([], rules)).deny, /refused by a lesson\. Never patch an old upload folder/);
  }
});

test('the correction line goes with the founder\'s own message, once per turn, to the lead only', () => {
  const turn = { hookEventName: 'PreInvocation', conversationId: 'c1', rootConversationId: 'c1', invocationNum: 0, lastUserInput: 'the button is still wrong' };
  assert.equal(beforeModel(turn, {}).say, CORRECTION_REMINDER);
  // The model is called again after every tool result: no second line in the same turn.
  assert.equal(beforeModel({ ...turn, invocationNum: 1 }, {}).say, '');
  // A slash command is no message about the work, and a sub-agent's brief is not the founder's.
  assert.equal(beforeModel({ ...turn, lastUserInput: '/clear' }, {}).say, '');
  assert.equal(beforeModel({ ...turn, conversationId: 'worker-7' }, {}).say, '');
  // A lesson that waits and the correction line go out together.
  assert.equal(beforeModel(turn, { pending: ['Lesson from an earlier project: x.'] }).say, `Lesson from an earlier project: x.\n${CORRECTION_REMINDER}`);
});

test('the lessons that come with the kit hold no broken rule line', () => {
  assert.deepEqual(parseLessons(readFile('antigravity/skills/lessons/kit.md')).problems, []);
  assert.ok(loadRules(join(kit, 'antigravity', 'skills', 'lessons')).every((rule) => rule.pattern instanceof RegExp));
});

function readFile(path) {
  return spawnSync('git', ['show', `:${path}`], { cwd: kit, encoding: 'utf8' }).stdout;
}

// The real file, run the way Antigravity runs it: one JSON event on stdin, the answer on stdout.
function run(event, home) {
  const done = spawnSync(process.execPath, [guard], { input: typeof event === 'string' ? event : JSON.stringify(event), encoding: 'utf8', env: { ...process.env, AI_COMPANY_CONFIG_DIR: home } });
  return { code: done.status, out: done.stdout.trim(), err: done.stderr.trim() };
}

test('the guard file answers Antigravity in its own format', (t) => {
  const home = mkdtempSync(join(tmpdir(), 'guard-home-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const session = { conversationId: 'abc-123', rootConversationId: 'abc-123', cwd: home, workspacePaths: [home] };
  const tool = (name, args) => ({ ...session, hookEventName: 'PreToolUse', toolCall: { id: 'call_1', name, args } });

  const denied = run(tool('run_command', { CommandLine: 'echo x > a.txt' }), home);
  assert.equal(denied.code, 0, 'a refusal must exit 0: Antigravity lets a call go on when its hook fails');
  const refusal = JSON.parse(denied.out);
  assert.deepEqual(Object.keys(refusal), ['decision', 'reason']);
  assert.equal(refusal.decision, 'deny');
  assert.match(refusal.reason, /^Guard: this command changes a file through the shell/);

  // To let a call go on the guard prints nothing at all: Antigravity reads "{}" as a refusal,
  // and "allow" would take away its own question before a command.
  assert.deepEqual(run(tool('run_command', { CommandLine: 'git status' }), home), { code: 0, out: '', err: '' });
  assert.deepEqual(run(tool('read_file', { Path: join(home, 'notes.txt') }), home), { code: 0, out: '', err: '' });

  // A screen change is held back, then let through once the design skill was read; the session then cannot finish unchecked.
  // The screen's path is outside the temp folder: a page in a temp folder is a scratch file, not a product screen.
  const screen = join(kit, 'no-such-project', 'src', 'Home.tsx');
  const edit = tool('write_file', { Path: screen, Content: 'x' });
  assert.match(JSON.parse(run(edit, home).out).reason, /is a screen/);
  run(tool('read_file', { Path: join(home, 'skills', 'design', 'SKILL.md') }), home);
  assert.equal(run(edit, home).out, '');
  const finish = { ...session, hookEventName: 'Stop', terminationReason: 'NO_TOOL_CALL', continuationActive: false, executionNum: 0, fullyIdle: true };
  const blocked = JSON.parse(run(finish, home).out);
  assert.deepEqual(Object.keys(blocked), ['decision', 'reason']);
  assert.equal(blocked.decision, 'continue');
  assert.match(blocked.reason, /has not run the layout check/);
  assert.equal(run({ ...finish, executionNum: 1 }, home).out, '', 'the gate asked a second time');
  assert.equal(run(finish, home).out, '');

  // A sub-agent is a conversation of its own, so what the lead read does not count for it.
  const worker = { ...edit, conversationId: 'worker-9' };
  assert.match(JSON.parse(run(worker, home).out).reason, /is a screen/);
  assert.notEqual(stateFile(home, session), stateFile(home, worker));

  const prompt = { ...session, hookEventName: 'PreInvocation', invocationNum: 0, initialNumSteps: 1, lastUserInput: 'the button is still wrong' };
  assert.deepEqual(JSON.parse(run(prompt, home).out), { injectSteps: [{ systemMessage: { systemMessage: CORRECTION_REMINDER } }] });
  assert.equal(run({ ...prompt, invocationNum: 2 }, home).out, '');
  assert.equal(run({ ...prompt, lastUserInput: '/clear' }, home).out, '');
  assert.equal(run({ ...session, hookEventName: 'PostToolUse' }, home).out, '');
  assert.equal(run({ ...session, hookEventName: 'SessionStart' }, home).out, '');

  // A file saved with a byte order mark is still read.
  assert.equal(JSON.parse(run(`\uFEFF${JSON.stringify(tool('run_command', { CommandLine: 'echo x > a.txt' }))}`, home).out).decision, 'deny');
  // A guard that cannot read its event says so and lets the session go on.
  const broken = run('not json', home);
  assert.equal(broken.code, 1);
  assert.equal(broken.out, '');
  assert.match(broken.err, /ai-company guard failed/);
});

test('the hook entry names every tool the guards decide on', () => {
  const matcher = new RegExp(`^(${GUARDED_TOOLS.join('|')})$`);
  for (const name of ['run_command', 'write_file', 'edit_file', 'read_file', 'view_file', 'write_to_file', 'replace_file_content', 'multi_replace_file_content', 'call_mcp_tool', 'browser_subagent']) {
    assert.match(name, matcher);
  }
  assert.doesNotMatch('list_dir', matcher);
});

test('the guards remember file names and marks only, and forget old sessions', (t) => {
  const home = mkdtempSync(join(tmpdir(), 'guard-home-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  run({ conversationId: 'keep/../me', hookEventName: 'PreToolUse', toolCall: { name: 'read_file', args: { Path: join(home, 'docs', 'DESIGN.md') } } }, home);
  const folder = join(home, 'state', 'ai-company-guard');
  assert.deepEqual(readdirSync(folder), ['keep____me.json'], 'a conversation id became a path');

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
  const session = { conversationId: 'together', hookEventName: 'PreToolUse' };
  const calls = [
    { name: 'read_file', args: { Path: join(home, 'skills', 'design', 'SKILL.md') } },
    { name: 'read_file', args: { Path: '/proj/shot.png' } },
    { name: 'run_command', args: { CommandLine: 'npm test' } },
    ...['a', 'b', 'c', 'd', 'e'].map((name) => ({ name: 'read_file', args: { Path: `/proj-${name}/docs/DESIGN.md` } })),
  ];
  // Eight guards started together, as happens for tool calls sent in one message.
  await Promise.all(calls.map((toolCall) => new Promise((done, failed) => {
    const child = spawn(process.execPath, [guard], { env: { ...process.env, AI_COMPANY_CONFIG_DIR: home }, stdio: ['pipe', 'ignore', 'inherit'] });
    child.on('error', failed).on('close', done);
    child.stdin.end(JSON.stringify({ ...session, toolCall }));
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

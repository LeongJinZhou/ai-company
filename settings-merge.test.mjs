import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { GUARD_NAME, additions, guardHooks, guardsOn, merge, missing, readSettings, withGuards } from './settings-merge.mjs';

// Sample settings with sections, to test the merge itself. The kit's own file
// (antigravity/settings-additions.json) holds one key today: the lead model.
const kitSettings = { model: 'opus', env: { ECC_GATEGUARD: 'off' }, attribution: { commit: '', pr: '', sessionUrl: false } };

test('missing keys are added, at the top and inside a section', () => {
  const current = { theme: 'dark', env: { MY_VAR: '1' } };
  assert.deepEqual(missing(current, kitSettings), ['model', 'env.ECC_GATEGUARD', 'attribution']);
  assert.deepEqual(merge(current, kitSettings), {
    theme: 'dark',
    env: { MY_VAR: '1', ECC_GATEGUARD: 'off' },
    model: 'opus',
    attribution: { commit: '', pr: '', sessionUrl: false },
  });
});

test('a value the user set is never changed', () => {
  const current = { model: 'sonnet', env: { ECC_GATEGUARD: 'on' }, attribution: { commit: 'mine', pr: '', sessionUrl: true } };
  assert.deepEqual(missing(current, kitSettings), []);
  assert.deepEqual(merge(current, kitSettings), current);
});

test('a falsy or empty value the user set still counts as set', () => {
  const current = { model: '', env: {}, attribution: { commit: null, pr: 0, sessionUrl: false } };
  assert.deepEqual(missing(current, kitSettings), ['env.ECC_GATEGUARD']);
  assert.deepEqual(merge(current, kitSettings), { ...current, env: { ECC_GATEGUARD: 'off' } });
});

test('a section the user wrote as another type is left alone', () => {
  const current = { model: 'opus', env: 'none', attribution: ['x'] };
  assert.deepEqual(missing(current, kitSettings), []);
  assert.deepEqual(merge(current, kitSettings), current);
});

test('merging changes neither input, and a second merge adds nothing', () => {
  const current = { env: { MY_VAR: '1' } };
  const before = JSON.stringify([current, kitSettings]);
  const merged = merge(current, kitSettings);
  assert.equal(JSON.stringify([current, kitSettings]), before);
  merged.attribution.commit = 'changed';
  assert.equal(kitSettings.attribution.commit, '', 'the merged copy shares a section with the kit settings');
  assert.deepEqual(missing(merge(current, kitSettings), kitSettings), []);
});

// The real script, with both of its files in throwaway folders: it must never reach this laptop's own.
const script = (settingsDir, configDir) =>
  spawnSync(process.execPath, [join(import.meta.dirname, 'settings-merge.mjs')], { env: { ...process.env, AI_COMPANY_SETTINGS_DIR: settingsDir, AI_COMPANY_CONFIG_DIR: configDir }, encoding: 'utf8' });

// Runs the real script against a throwaway settings folder, which is its config folder too.
function run(settingsText, hooksText) {
  const dir = mkdtempSync(join(tmpdir(), 'kit-settings-'));
  const file = join(dir, 'settings.json');
  const hooks = join(dir, 'hooks.json');
  if (settingsText !== undefined) writeFileSync(file, settingsText);
  if (hooksText !== undefined) writeFileSync(hooks, hooksText);
  return { dir, file, hooks, once: () => script(dir, dir), text: () => readFileSync(file, 'utf8'), hooksText: () => readFileSync(hooks, 'utf8') };
}

test('a machine with no settings file gets the kit settings, and no backup', (t) => {
  const m = run();
  t.after(() => rmSync(m.dir, { recursive: true }));
  const result = m.once();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(m.text()), additions());
  assert.ok(!existsSync(`${m.file}.backup`));
  assert.ok(!existsSync(`${m.file}.tmp`));
  // Settings can hold tokens: a new file is for its owner only. Windows has no such file mode.
  if (process.platform !== 'win32') assert.equal(statSync(m.file).mode & 0o777, 0o600);
});

// The Antigravity CLI makes its settings folder only when it first saves a setting.
test('a machine with no settings folder yet gets the folder and the kit settings', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'kit-settings-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const folder = join(dir, 'not', 'there', 'yet');
  const config = join(dir, 'no', 'config', 'yet');
  const result = script(folder, config);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(join(folder, 'settings.json'), 'utf8')), additions());
  assert.ok(!existsSync(join(folder, 'settings.json.backup')));
  assert.deepEqual(JSON.parse(readFileSync(join(config, 'hooks.json'), 'utf8')), { [GUARD_NAME]: guardHooks() });
  assert.ok(!existsSync(join(config, 'hooks.json.backup')));
});

test('a settings file that is a link stays a link and keeps its permissions', { skip: process.platform === 'win32' && 'Windows needs admin rights to make a link' }, (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'kit-settings-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const real = join(dir, 'dotfiles-settings.json');
  const config = join(dir, 'config');
  const link = join(config, 'settings.json');
  mkdirSync(config);
  writeFileSync(real, '{ "theme": "dark" }', { mode: 0o640 });
  chmodSync(real, 0o640);
  symlinkSync(real, link);
  const result = script(config, config);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(lstatSync(link).isSymbolicLink(), 'the link was replaced by a plain file');
  const merged = JSON.parse(readFileSync(real, 'utf8'));
  assert.equal(merged.theme, 'dark');
  assert.deepEqual(missing(merged, additions()), []);
  assert.equal(statSync(real).mode & 0o777, 0o640);
  assert.equal(readFileSync(`${link}.backup`, 'utf8'), '{ "theme": "dark" }');
  assert.ok(!existsSync(`${real}.tmp`));
});

test('existing settings keep their values, get one backup, and a second run changes nothing', (t) => {
  const original = '﻿{ "theme": "dark", "permissions": { "allow": ["command(git status)"] } }';
  const m = run(original);
  t.after(() => rmSync(m.dir, { recursive: true }));
  const first = m.once();
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /^settings: added model$/m);
  const merged = JSON.parse(m.text());
  assert.equal(merged.model, additions().model);
  assert.equal(merged.theme, 'dark');
  assert.deepEqual(merged.permissions, { allow: ['command(git status)'] });
  assert.deepEqual(missing(merged, additions()), []);
  assert.equal(readFileSync(`${m.file}.backup`, 'utf8'), original);

  const afterFirst = m.text();
  const second = m.once();
  assert.equal(second.status, 0, second.stderr);
  assert.equal(second.stdout, '');
  assert.equal(m.text(), afterFirst);
  assert.equal(readFileSync(`${m.file}.backup`, 'utf8'), original, 'the backup was replaced');
});

test('the guards are one named entry beside the hooks a user already has', () => {
  const wanted = guardHooks('/kit');
  const hook = { type: 'command', command: 'node "/kit/antigravity/hooks/guard.mjs"', timeout: 20 };
  // Antigravity's own shapes: a tool event groups its hooks under a matcher, the others list them flat.
  assert.deepEqual(wanted, { PreToolUse: [{ matcher: wanted.PreToolUse[0].matcher, hooks: [hook] }], PreInvocation: [hook], Stop: [hook] });
  // The shell, every file tool and reading are guarded, by the names the command line tool sends.
  for (const tool of ['run_command', 'write_file', 'edit_file', 'read_file', 'call_mcp_tool']) assert.ok(wanted.PreToolUse[0].matcher.split('|').includes(tool), `${tool} is not guarded`);
  assert.doesNotThrow(() => new RegExp(wanted.PreToolUse[0].matcher));

  const mine = { PostToolUse: [{ matcher: 'run_command', hooks: [{ type: 'command', command: 'my-own-hook' }] }] };
  const current = { 'my-lint': mine };
  assert.equal(guardsOn(current, wanted), false);
  assert.equal(guardsOn({}, wanted), false);
  const on = withGuards(current, wanted);
  assert.deepEqual(on, { 'my-lint': mine, [GUARD_NAME]: wanted });
  assert.equal(guardsOn(on, wanted), true);
  assert.deepEqual(withGuards(on, wanted), on, 'a second run changed the file');
  assert.deepEqual(current, { 'my-lint': mine }, 'the input was changed');
  on[GUARD_NAME].Stop[0].timeout = 1;
  assert.equal(wanted.Stop[0].timeout, 20, 'the written copy shares a part with the wanted entry');

  // A guard from an older kit folder, or one that was switched off, is replaced: the guards are put back.
  assert.equal(guardsOn(withGuards(current, guardHooks('/old-kit')), wanted), false);
  assert.deepEqual(withGuards(withGuards(current, guardHooks('/old-kit')), wanted), { 'my-lint': mine, [GUARD_NAME]: wanted });
  assert.equal(guardsOn({ [GUARD_NAME]: { ...wanted, enabled: false } }, wanted), false);
});

test('a kit folder whose path a shell would read as a command gets no guards', () => {
  for (const folder of ['/kit/$(rm -rf ~)', '/kit/`id`', '/kit/a"b', 'C:\\kit\\%USERNAME%']) assert.throws(() => guardHooks(folder), /move the ai-company folder/, folder);
  // Spaces and Windows drive paths are fine: the path stands inside quotes.
  assert.equal(guardHooks('C:\\Users\\Some One\\ai-company-antigravity').Stop[0].command, 'node "C:/Users/Some One/ai-company-antigravity/antigravity/hooks/guard.mjs"');
});

test('the real run switches the guards on, pointing at this kit folder, and a second run changes nothing', (t) => {
  const mine = { 'my-lint': { PostToolUse: [{ matcher: 'run_command', hooks: [{ type: 'command', command: 'my-own-hook' }] }] } };
  const original = JSON.stringify(mine);
  const m = run(JSON.stringify(additions()), original);
  t.after(() => rmSync(m.dir, { recursive: true }));
  const first = m.once();
  assert.equal(first.status, 0, first.stderr);
  assert.equal(first.stdout.trim(), 'hooks: switched the guards on');
  const written = JSON.parse(m.hooksText());
  assert.deepEqual(written['my-lint'], mine['my-lint']);
  assert.deepEqual(Object.keys(written), ['my-lint', GUARD_NAME]);
  const guardFile = written[GUARD_NAME].Stop[0].command.match(/^node "(.+)"$/)[1];
  assert.ok(!guardFile.includes('\\') && existsSync(guardFile), `${guardFile} is not a file of this kit`);
  assert.equal(readFileSync(`${m.hooks}.backup`, 'utf8'), original);
  assert.ok(!existsSync(`${m.hooks}.tmp`));
  const afterFirst = m.hooksText();
  assert.equal(m.once().stdout, '');
  assert.equal(m.hooksText(), afterFirst);

  // Switched off by hand: the next run puts the guards back, and the first backup stays.
  writeFileSync(m.hooks, JSON.stringify({ ...written, [GUARD_NAME]: { ...written[GUARD_NAME], enabled: false } }));
  assert.equal(m.once().stdout.trim(), 'hooks: switched the guards on');
  assert.equal(m.hooksText(), afterFirst);
  assert.equal(readFileSync(`${m.hooks}.backup`, 'utf8'), original, 'the backup was replaced');
});

test('a settings file that is not a JSON object is refused and left as it is', (t) => {
  for (const broken of ['{ "model": "opus", ', '[1, 2]', '"text"']) {
    const m = run(broken);
    t.after(() => rmSync(m.dir, { recursive: true }));
    const result = m.once();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /could not be read as a JSON object; nothing was changed/);
    assert.equal(m.text(), broken);
    assert.ok(!existsSync(`${m.file}.backup`));
    assert.equal(readSettings(m.file), null);
    assert.ok(!existsSync(m.hooks), 'the guards were written although the run was refused');
  }
});

test('a hooks file that is not a JSON object is refused, and the settings stay as they are too', (t) => {
  const m = run('{ "theme": "dark" }', '[ "not", "an", "object" ]');
  t.after(() => rmSync(m.dir, { recursive: true }));
  const result = m.once();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^hooks: .*hooks\.json could not be read as a JSON object; nothing was changed/);
  assert.equal(m.text(), '{ "theme": "dark" }');
  assert.equal(m.hooksText(), '[ "not", "an", "object" ]');
});

// Guard A: finds a shell command that changes a file's content. The handbook allows that only
// through the file tools (write_file, edit_file): a shell write is not shown as a diff, and it
// walks past Antigravity's own question before a change to a sensitive file such as .env.
// This catches slips, not someone who hides a write on purpose.

const NOWHERE = /^(\/dev\/(null|stdout|stderr)|nul|\$null)$/i;
const TEMP = /^\/tmp\/|[\\/]te?mp[\\/]|^(\$\{?|\$env:|%)(TMPDIR|TEMP|TMP)\b/i;
const INLINE_CODE = /\b(node|bun|deno)(\.exe)?\s+(-e|--eval|-p|--print)\b|\bpython[\d.]*(\.exe)?\s+-c\b|\bphp(\.exe)?\s+-r\b|\b(ruby|perl)(\.exe)?\s+-[a-z]*e\b/i;
const WRITES_A_FILE = /writeFile|appendFile|createWriteStream|\bfs\.(rm|unlink|rename|cp|copyFile|mkdir)|open\([^)]*,\s*['"][wax]|(?<!std(?:out|err))\.write\(|write_text|write_bytes|file_put_contents|fwrite|shutil\.|os\.(remove|rename|unlink)|File\.(write|open)/;
const POWERSHELL_WRITERS = /\b(Set-Content|Add-Content|Out-File)\b|\[(System\.)?IO\.File\]::(Write|Append)|\bNew-Item\b[^|;]*\s-Value\b|\bTee-Object\b(?![^|;]*-Variable)/i;
const INNER_SHELL = /\b(?:bash|sh|zsh|pwsh|powershell)(?:\.exe)?\b[^|;&]*?\s(?:-c|-Command)\s+(["'])([\s\S]*?)\1|\beval\s+(["'])([\s\S]*?)\3/gi;

const unquote = (word) => word.replace(/^(["'])(.*)\1$/, '$2');
const harmless = (target) => NOWHERE.test(target) || TEMP.test(target);

// The command with everything inside quotes made harmless: a ">" or "|" in a quoted text is
// text, not a redirect. PowerShell here-strings (the usual way to pass a commit message) go first,
// as their text may hold single quotes.
const QUOTED = /"(?:\\.|`.|[^"\\`])*"|'[^']*'/g;
export function mask(command) {
  const hide = (text) => text.replace(/[<>|&;]/g, '_');
  return command.replace(/@(["'])\r?\n[\s\S]*?\r?\n\1@/g, '""').replace(QUOTED, hide);
}

// The command with every quoted text emptied: a search for "Set-Content" or a commit message
// that names `sed -i` only names a writer, it does not run one.
const bare = (masked) => masked.replace(QUOTED, '""');

// What a file redirect in the masked command writes to: '' when there is none.
function redirectTarget(masked) {
  for (const found of masked.matchAll(/(?:^|[^-=<>&\\])(?:&|\d)?>{1,2}(?![>&(])\s*("[^"]*"|'[^']*'|[^\s;|&)]+)/g)) {
    const target = unquote(found[1]);
    if (!harmless(target)) return target;
  }
  return '';
}

function teeTarget(masked) {
  for (const found of masked.matchAll(/(?:^|[|;&]\s*)tee(?:\.exe)?\s+([^|;&]*)/g)) {
    const target = found[1].split(/\s+/).map(unquote).find((word) => word && !word.startsWith('-') && !harmless(word));
    if (target) return target;
  }
  return '';
}

// perl groups one-letter switches (-pi, -pi.bak); -Mstrict or -mList::Util names a module.
const editsInPlace = (masked) =>
  [...bare(masked).matchAll(/\b(sed|perl)(?:\.exe)?\s+([^|;&]*)/g)].some(([, program, rest]) =>
    rest.split(/\s+/).some((word) => (program === 'sed' ? /^(-[a-z]*i[a-z]*|--in-place)(\b|=|\.)/i : /^-(?!m)[a-z0-9]*i/).test(word)),
  );

// The masked command without the heredocs that hand git or gh a commit message or a PR text,
// their text included. null when a heredoc feeds anything else: that is a file write or a script.
// "<<<" passes one line of text and is no heredoc.
function withoutMessageHeredocs(masked) {
  let text = masked;
  for (let round = 0; round < 8; round += 1) {
    const found = text.match(/(?<!<)<<(?!<)-?\s*(["']?)([A-Za-z_]\w*)\1/);
    if (!found) return text;
    // The heredoc belongs to the part of the command it stands in, not to the command's first word.
    const part = text.slice(0, found.index).split(/&&|\|\||[;|\n]/).pop();
    if (!/^\s*(git|gh)\s/.test(part)) return null;
    const lines = text.slice(found.index + found[0].length).split('\n');
    const end = lines.findIndex((line, at) => at > 0 && line.trim() === found[2]);
    text = text.slice(0, found.index) + lines[0] + (end < 0 ? '' : `\n${lines.slice(end + 1).join('\n')}`);
  }
  return null;
}

// Why this command is refused, in plain words, or '' when it does not write a file.
export function shellWrite(command) {
  const text = String(command || '').slice(0, 20000);
  if (INLINE_CODE.test(bare(mask(text))) && WRITES_A_FILE.test(text)) return 'inline code that writes a file';
  for (const inner of text.matchAll(INNER_SHELL)) {
    const why = shellWrite(inner[2] ?? inner[4]);
    if (why) return why;
  }
  const masked = withoutMessageHeredocs(mask(text));
  if (masked === null) return 'a heredoc';
  const redirect = redirectTarget(masked);
  if (redirect) return `a redirect to ${redirect}`;
  const tee = teeTarget(masked);
  if (tee) return `tee to ${tee}`;
  if (editsInPlace(masked)) return 'an in-place edit (sed -i or perl -i)';
  const writer = masked.split(/[|;]/).find((part) => POWERSHELL_WRITERS.test(bare(part)) && !TEMP.test(part.replace(/["']/g, ' ')));
  if (writer) return `a PowerShell file write (${bare(writer).match(POWERSHELL_WRITERS)[0]})`;
  return '';
}

export const shellWriteMessage = (why) =>
  `Guard: this command changes a file through the shell (${why}). Use the file tools (write_file or edit_file). ` +
  'For a longer script: save it with write_file, then run the file. Output you do not need goes to /dev/null or a temp folder.';

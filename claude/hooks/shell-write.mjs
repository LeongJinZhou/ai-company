// Guard A: finds a shell command that changes a file's content. The handbook allows that only
// through the Write and Edit tools: a shell write is not shown as a diff, and it walks past the
// lock on .env files. This catches slips, not someone who hides a write on purpose.

const NOWHERE = /^(\/dev\/(null|stdout|stderr)|nul|\$null)$/i;
const TEMP = /^\/tmp\/|[\\/]te?mp[\\/]|^(\$\{?|\$env:|%)(TMPDIR|TEMP|TMP)\b/i;
const INLINE_CODE = /\b(node|bun|deno)(\.exe)?\s+(-e|--eval|-p|--print)\b|\bpython[\d.]*(\.exe)?\s+-c\b|\bphp(\.exe)?\s+-r\b|\b(ruby|perl)(\.exe)?\s+-[a-z]*e\b/i;
const WRITES_A_FILE = /writeFile|appendFile|createWriteStream|\bfs\.(rm|unlink|rename|cp|copyFile|mkdir)|open\([^)]*,\s*['"][wax]|\.write\(|write_text|write_bytes|file_put_contents|fwrite|shutil\.|os\.(remove|rename|unlink)|File\.(write|open)/;
const POWERSHELL_WRITERS = /\b(Set-Content|Add-Content|Out-File)\b|\[(System\.)?IO\.File\]::(Write|Append)|\bNew-Item\b[^|;]*\s-Value\b|\bTee-Object\b(?![^|;]*-Variable)/i;
const INNER_SHELL = /\b(?:bash|sh|zsh|pwsh|powershell)(?:\.exe)?\b[^|;&]*?\s(?:-c|-Command)\s+(["'])([\s\S]*?)\1|\beval\s+(["'])([\s\S]*?)\3/gi;

const unquote = (word) => word.replace(/^(["'])(.*)\1$/, '$2');
const harmless = (target) => NOWHERE.test(target) || TEMP.test(target);

// The command with everything inside quotes made harmless: a ">" or "|" in a quoted text is
// text, not a redirect. PowerShell here-strings (the usual way to pass a commit message) go first,
// as their text may hold single quotes.
export function mask(command) {
  const hide = (text) => text.replace(/[<>|&;]/g, '_');
  return command
    .replace(/@(["'])\r?\n[\s\S]*?\r?\n\1@/g, '""')
    .replace(/"(?:\\.|`.|[^"\\`])*"|'[^']*'/g, hide);
}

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

const editsInPlace = (masked) =>
  [...masked.matchAll(/\b(sed|perl)(?:\.exe)?\s+([^|;&]*)/g)].some(([, program, rest]) =>
    rest.split(/\s+/).some((word) => (program === 'sed' ? /^(-[a-z]*i[a-z]*|--in-place)(\b|=|\.)/i : /^-[a-z]*i/i).test(word)),
  );

// Why this command is refused, in plain words, or '' when it does not write a file.
export function shellWrite(command) {
  const text = String(command || '').slice(0, 20000);
  if (INLINE_CODE.test(text) && WRITES_A_FILE.test(text)) return 'inline code that writes a file';
  for (const inner of text.matchAll(INNER_SHELL)) {
    const why = shellWrite(inner[2] ?? inner[4]);
    if (why) return why;
  }
  let masked = mask(text);
  // "<<<" passes one line of text and writes nothing.
  const heredoc = masked.search(/(?<!<)<<(?!<)-?\s*["']?[A-Za-z_]\w*/);
  if (heredoc >= 0) {
    // git and gh take a commit message or a PR text this way; anything else is a file write or a script.
    if (!/^\s*(git|gh)\s/.test(masked)) return 'a heredoc';
    masked = masked.slice(0, heredoc);
  }
  const redirect = redirectTarget(masked);
  if (redirect) return `a redirect to ${redirect}`;
  const tee = teeTarget(masked);
  if (tee) return `tee to ${tee}`;
  if (editsInPlace(masked)) return 'an in-place edit (sed -i or perl -i)';
  const writer = masked.split(/[|;]/).find((part) => POWERSHELL_WRITERS.test(part) && !TEMP.test(part.replace(/["']/g, ' ')));
  if (writer) return `a PowerShell file write (${writer.match(POWERSHELL_WRITERS)[0]})`;
  return '';
}

export const shellWriteMessage = (why) =>
  `Guard: this command changes a file through the shell (${why}). Use the Write or Edit tool. ` +
  'For a longer script: save it with Write, then run the file. Output you do not need goes to /dev/null or a temp folder.';

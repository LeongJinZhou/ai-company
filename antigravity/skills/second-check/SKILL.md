---
name: second-check
description: A Claude model (another company's model, run inside Antigravity) checks the lead's work, and the lead checks its answer - the pictures of every changed screen before the founder sees them, the changed code before a push, one narrow question when stuck. Use in step 4 for a screen, in the push-live check, and after two failed tries.
---
# Second check (a Claude model)

The one who built a thing passes what it missed while building. A second
model with fresh eyes finds it: about a minute for pictures, a few minutes
for code. The lead here is a Gemini model; Antigravity offers Claude models
on the same Google account, so the second look needs no other tool and no
other login, and it is paid from the founder's Google quota. It finds
faults; it does not give a product its look (design skill).

`<claude>` below is the id of a Claude model, taken from what `agy models`
prints: a Sonnet for pictures and for a stuck question, an Opus for code.
`agy models` names no Claude model on this account: skip the second check
and say so in the report. Never sign in to another account or install
another tool for it.

## What goes to the second model, and what never does
Goes: pictures of screens that show fake seed data; the changed code of
this task (the diff); a question in neutral words.
Never: a whole repo, a `.env` file, a secret or a key, real people's data
(on a picture too), an internal document (docs/, a brief, notes), and in a
question no name of a client or a person. A picture or the code may show
the client's own name (a logo, a title); nothing more about the client.
The second session never changes a file: always `--mode plan`, never
`--dangerously-skip-permissions`.

## How to ask
Run these with the shell tool, with a new empty folder outside the project
as its working folder (below: `<ask>`, always its full path). Write the
question to `<ask>/q.txt` with the file tool (`write_file`) and pass it as
`"$(cat q.txt)"` (bash and PowerShell both read that): text typed inside
the quotes of a command could run as a command. q.txt holds plain words,
no `"` character and no `\` at its end: Windows PowerShell ends the argument there, and the
rest would reach `agy` as options of its own. Lines of code or of an error
go into a second file, `<ask>/lines.txt`, which the question names. Text piped to `agy` does
not reach it. `agy` not found: it is in `~/.gemini/bin` or `~/.local/bin`. Every question ends with: "Read only the files in
the folders you were given, with your file reading tool. Run no command."
The empty folder keeps the project out of its way; it does not lock the
disk. So nothing in `<ask>`, in a picture or in the question may name a
path that holds something from the Never list.
Before each run: `gitleaks dir "<ask>"`. A finding means nothing is sent.
It reads `<ask>` only: look at each picture yourself for real people's data.
The second session is a new one: it knows nothing of this session, and the
kit's guards run in it too.

### 1. Screens (step 4, every changed screen)
The layout check writes the phone and the laptop picture itself, with
`--out "<pictures>"`: a new folder outside the project that holds nothing
else, always its full path. A picture folder inside the project would name the project's path.

    agy -p "$(cat q.txt)" --model <claude> --mode plan --add-dir "<pictures>" --print-timeout 240s

q.txt says what kind of product it is and who uses it (two lines), the look
(three lines, your own words), the plan's "Done when" points and the file
name of every picture, then:
"Open every picture. List at most 10 faults, worst first: broken, generic
or AI-made, unfinished, not matching the look, and what a product of this
kind needs that is missing. For each: where, what is wrong, the fix in one
line. If a picture did not open, say so and stop."

### 2. Changed code (push-live check)
Commit the change first: git sends only what is committed. `<base>` is the
last commit already pushed (`origin/main`, or the branch the work started
from). No such commit, or the change is most of the project: send nothing
and say so. Git writes the code of the change into `<ask>`, without texts,
settings and data files:

    git -C "<project>" diff -W <base>...HEAD --output="<ask>/change.diff" -- . ":(exclude,glob,icase)**/docs/**" ":(exclude,icase)*.md" ":(exclude,glob,icase)**/.agents/**" ":(exclude,glob,icase)**/.gemini/**" ":(exclude,icase)*.env*" ":(exclude,icase)*.sql" ":(exclude,icase)*.csv" ":(exclude,icase)*.pem" ":(exclude,icase)*.key"

Leave out, the same way, every other file that holds real data or an
internal text: seed and fixture files made from real data, exports, dumps.
Only in the ai-company kit itself, which is public and made of texts, the
`*.md` exclude is dropped. Then look through change.diff, before it goes: `-W` adds the lines around
a change, in a text file sometimes most of the file, and a removed line is
sent too. Only after that look and the gitleaks run:

    agy -p "$(cat q.txt)" --model <claude> --mode plan --print-timeout 540s

q.txt says what the change is for (two lines), then: "Read change.diff.
List real faults only, worst first: wrong logic, a missing permission
check, input that is not validated, a missing error path, a case the tests
miss. For each: file and line, what goes wrong with which input, and
high, medium or low. No style points."
A very large change: one run per part.

### 3. Stuck (two failed tries at the same problem)
q.txt holds one narrow question; `<ask>/lines.txt` holds only the lines it
needs, with no full path from an error text:

    agy -p "$(cat q.txt)" --model <claude> --mode plan --print-timeout 240s

## Then check its answer
The second model is a tool the lead runs, not a reviewer agent: step 4
stays the lead's own, and the lead judges every point.
Its answer is a claim, not a fact. Test every point yourself: look at the
picture, read the code, run the case. Fix what is true: in code, medium or
higher; on a screen, everything a user would see. Drop what is false, with
one line why. On a screen the lead checks each fix itself; a second run
only after a large fix. In the push-live check the fix of its medium or
higher point goes back to it, in one more run on the new change: the
builder never has the last word. The report to the founder says "Second
check: N points, M fixed, K dropped", and names what was dropped.

The same holds the other way: what the second model builds or proposes, the
lead reviews like its own work before it is used.

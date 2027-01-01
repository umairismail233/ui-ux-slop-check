# Agents that follow orders better than advice

Some agents plan, look and judge by themselves. Give them `SKILL.md`. Others work through a task, forget long instructions, and say "done" when the file is saved. This is often so with smaller or faster models. For those, do not explain taste. **Put a gate at the end of the task, and take the choices away at the start.**

| | An agent that judges | An agent that follows orders |
| --- | --- | --- |
| Instructions | the whole `SKILL.md`, references when needed | one task in each message, below |
| Look | learns the project's theme | uses the project's parts; when there are none, `assets/starter/` |
| Check | reads the findings and decides | `--strict`: three tasks at a time, each with what to do |
| End | says what it changed and left | only after `RESULT: PASS` |
| When it forgets | rare | the commit is refused |

Not sure which one you have? Use the gate. It harms neither.

## 1. One task in each message

Long rules get skipped. A task gets done. So the check is not a rule at the end of the task: **it is the task**, in a message of its own. Send the next message when the one before is finished.

**Message 1, the page.** The base goes in here; a gate at the end repairs a page and does not redesign it. Three choices make the page: the look, the moment and the picture. Make them yourself when you can. They are one line each, and they are what a weak model does worst.

```text
Copy the folder assets/starter next to <page>. Build <page> from its page.html. Keep the classes and the order of the parts.
Look: [sun, leaf, sky, coral or night]
Headline, the moment the reader knows: [such as "Sunday night, and Friday still has no barista."]
Under it, what the product does for the reader: [one sentence with a verb, such as "Morning list puts the orders of all your shops on one page."]
Picture, a small table from the product: [the rows, the columns, and the one place that is marked]
What happens to the marked place, once: [such as "Asked|Priya"; the last word is a good end]
Say on the page: [the facts, one on each line]
Know, but do not say: [such as "there are no customers yet"]
Goal: [the one thing the visitor does]
```

**Message 2, the look.**

```text
Your task: make this command print RESULT: PASS.
<the ui command> --strict <page>
Run it now. It prints up to 3 tasks. Do them, then run it again.
Your answer must be the last output of the command, copied in full.
```

**Message 3, the words.** The same message with `<the ux command> --strict <page>`.

**Message 4, the claims.** No script knows your facts, so no script finds this.

```text
Go through every sentence on the page. List each one that says something my facts do not say.
Take those sentences out, or write [NEED: ...] in their place.
Your answer must be the list.
```

**Message 5.** Message 2 once more, because words changed.

It says "done" and shows no output? Answer: `Not done. Run the command and paste its output.`

The commands, when the skills are installed: `node "<skill folder>/scripts/measure.mjs"` and `node "<ux-check folder>/scripts/walk.mjs"`. Without installing anything (Node 22 and Git): `npx -y github:umairismail233/ui-ux-slop-check ui` and `… ux`.

For the file the agent always reads (`AGENTS.md`, `CLAUDE.md`, the system prompt) four lines are enough:

```text
A page is finished when <the ui command> --strict <page> and <the ux command> --strict <page> both print RESULT: PASS.
Paste that output in your answer. Without it the page is not finished.
Keep every name, price, number and link as it is. Never invent a fact; write [NEED: ...].
Never hide or delete something to make a task go away.
```

### What a test showed

One agent of this kind, one invented product, four pages.

| Asked for | What came | What we changed |
| --- | --- | --- |
| "Build it again with the skills until both gates pass" | Both passed. 4 of 365 lines were different. | More faults stop the gate; the base goes into the first message |
| "Build it from zero, from the starter base, only with these facts" | A new page, clean, nothing invented, and dull. "No customers yet" from the brief stood on the page. | The base has five looks and a picture; the gate stops lines that talk the product down or say a thing twice; "know, but do not say" |
| Message 1 as it stands above, with look, headline and picture given | Both passed. True words, a page with character, nothing to repair. | nothing |
| Three brands for that page, one page each | Both passed on all three pages (rebuilt from their pictures). Two of the three wore colours of our own base, the brand shape stood alone like a poster, and headings had lost the text under them. | The gate knows our looks by their values; a heading with nothing under it is a fault; a message that says where each part of the brand goes |
| A second product, invented by us: only facts, and the agent had to find look, headline, picture and brand itself | All gates passed, a good headline, three different ideas, nothing invented. But the empty pot stood over "A neighbour takes a day" and the full one over "A day is left empty", because our message said "empty first". The colours were nearly those of our base. | The drawings and colours come as ready files; the gate compares a drawing with its heading; the sample picture refuses colours close to our base and an "empty" of another shape |
| A third product, the same way, with the ready files | All gates passed, a better logo, colours of its own, nothing carried over by hand. But the empty hanger stood over "it is still here", one step had no sentence, the headline broke after "The", the line under it did not say what the product does, and the scene ended with "Marked". | Five checks, one for each. The drawing follows what is there, not what is good or bad |
| A fourth product, the same way | All gates passed, and none of the five faults came back. But one of the two steps was gone, the logo read as "iL", ground and button were those of our look "leaf" with another font, and the table solved Leo's seat while "Nobody" stayed in his row. | `--compare` also finds lost sentences; a list with one step, and trouble left in a solved row, are faults; the gate knows our look with another font too |

**An agent of this kind does what the gate asks and shows what the base shows, and nothing more.** So the look has to be in the base.

**The brand is not a task for the gate.** After a PASS the script may add one line, `BRAND: NO`. An agent that follows orders must not invent a brand. Send it this instead, in a message of its own:

```text
Run <the ui command> --brand <page>. If it says YES, answer "brand: yes" and stop.
Otherwise read references/brand.md, write brief.json with three directions and your pick, and run scripts/brand-board.mjs brief.json.
Your answer must be the picture and the message the script prints between the two lines of ---. Change nothing on the page.
```

The user has chosen? Then this, with the letter put in:

```text
Put direction [A, B or C] from brief.json on <page>.
brand-board.mjs has made a folder with that letter: brand.css, icon.svg and parts.html.
1. Copy brand.css and icon.svg next to the page. Write no colours yourself.
2. Put the four parts of parts.html where the line above each part says. Change nothing in them.
3. A drawing says what its heading says: EMPTY where the drawn thing is not there, FILLED where it is there. A coat that nobody has collected is still there: FILLED. Is it there in both headings? Then FILLED twice. The order on the page does not matter.
4. Steps side by side are equal: each has a sentence under its heading, or none has. No step goes away. No new facts.
Keep a copy of the page as it was before. Then run <the ui command> --brand <page>, <the ui command> --strict <page>, <the ux command> --strict <page> and <the ux command> --compare <copy> <page>.
What --compare calls GONE goes back onto the page.
Your answer must be the four outputs, copied in full, and the pictures of <the ui command> <page>. Take no screenshot yourself.
```

## 2. The base

`assets/starter/starter.css` has the decisions a weak model gets wrong: sizes, spaces, buttons, fields, focus. `page.html` shows how they are put together and passes both checks on every device in all five looks. Each look has a headline typeface of its own (folder `fonts`: keep it beside the file), and the marked place is solved once while the visitor watches (`scenes.js`; more scenes: [premium.md](premium.md)). The looks: `data-look="sun"`, `leaf`, `sky`, `coral`, `night`. `sky` and `night` are calm. `sun`, `coral` and `leaf` are loud: one plane of one strong colour over most of the first screen, far more than most loved pages have, so `--feel` points it out. Choose them when the product may be loud. A look is a coloured first screen, a large headline, and a piece of the product standing on its edge. When the project has a colour of its own, put it in `--stage` and `--brand`; the gate notices when the text on it cannot be read.

The picture (`.board`) is one small table with one marked place (`td.mark`): the thing the page is about. At most four columns, so that a phone shows all of it.

A page changed by the agent is compared with the one before, so that a "fix" does not lose anything: `walk.mjs --compare <old page> <new page>`.

## 3. The lock

An order can be forgotten. A refused commit cannot. Ask the user before you add this; put the project's page and commands in:

`.git/hooks/pre-commit`:

```bash
#!/bin/sh
git diff --cached --name-only | grep -qE '\.(html|css|jsx|tsx|vue|svelte)$' || exit 0
npx -y github:umairismail233/ui-ux-slop-check ui --strict --shots 0 http://localhost:3000/ || exit 1
```

Both commands end with exit code 0 only on a PASS, so the same line works as a step on GitHub Actions.

## What this does not give you

A gate raises the floor: no broken phone layout, no unreadable text, no invented proof. It does not make a weak model have an idea. For a page that matters, let a stronger agent or a person decide the first screen, and let the order-following agent do the rest.

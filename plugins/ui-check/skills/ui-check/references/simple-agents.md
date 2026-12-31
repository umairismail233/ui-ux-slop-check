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

**Message 1, the page.** The base goes in here; a gate at the end repairs a page and does not redesign it.

```text
Copy starter.css and page.html, and build this page from their classes: [what the page is for].
Facts: [the facts, one on each line]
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

### What one test showed

One such agent built a page, then was asked to build it again with both skills until both gates pass. It ran the commands and both passed. It changed 4 of 365 lines: three colours too pale to read, and a headline that promised more than the product does. It did not build the page again. Looking at the pictures still showed a table whose main point was out of sight on a phone, a column more than five times as wide as the others and a button in another font. The gate now stops at these. It is one test with one page; take from it that **an agent does what the gate asks and nothing more**.

## 2. The base

`assets/starter/starter.css` has the decisions a weak model gets wrong: sizes, spaces, equal rows, buttons, fields, focus. `page.html` shows how they are put together, and passes both checks. Set `--brand` to the project's colour (dark enough for white text; the gate notices when it is not). It is plain on purpose: the character comes from a real picture and true words, which a person gives.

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

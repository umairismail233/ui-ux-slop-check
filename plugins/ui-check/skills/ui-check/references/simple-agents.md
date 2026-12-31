# Agents that follow orders better than advice

Some agents plan, look and judge by themselves. Give them `SKILL.md`. Others work through a task, forget long instructions, and say "done" when the file is saved. This is often so with smaller or faster models. For those, do not explain taste. **Put a gate at the end of the task, and take the choices away at the start.**

| | An agent that judges | An agent that follows orders |
| --- | --- | --- |
| Instructions | the whole `SKILL.md`, references when needed | the ten lines below |
| Look | learns the project's theme | uses the project's parts; when there are none, `assets/starter/` |
| Check | reads the findings and decides | `--strict`: three tasks at a time, each with what to do |
| End | says what it changed and left | only after `RESULT: PASS` |
| When it forgets | rare | the commit is refused |

Not sure which one you have? Use the gate. It harms neither.

## 1. The ten lines

Put them into the file the agent always reads (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules`, or the system prompt), with the right command for the project:

```text
RULES FOR EVERY PAGE PEOPLE LOOK AT
1. Use the project's own CSS classes, colours and components. If there are none, copy starter.css and page.html and use only their classes.
2. Do not write a new colour, font size or space.
3. Keep every product name, price, number, address and link exactly as it is. Never invent a fact, a customer or a number. Write [NEED: ...] and ask.
4. When the page is written, run:   <the ui command> --strict <page>
5. Do the tasks it prints. Change nothing else. Run it again.
6. Then run:   <the ux command> --strict <page>   and do the same.
7. Repeat until both print RESULT: PASS.
8. Never hide or delete something to make a task go away.
9. After six rounds without a PASS, stop and show the last output.
10. Do not say "done" without the line RESULT: PASS in your answer.
```

The commands, when the skills are installed: `node "<skill folder>/scripts/measure.mjs"` and `node "<ux-check folder>/scripts/walk.mjs"`. Without installing anything (Node 22 and Git): `npx -y github:umairismail233/ui-ux-slop-check ui` and `… ux`.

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

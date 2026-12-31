# Follow the theme

A theme is what the project already does, not what you would choose. Find it, use it, and leave it as tidy as you found it.

## 1. Find it

In this order, and stop when the answer is complete:

1. What the project says: `DESIGN.md`, `CLAUDE.md`, a brand or style guide.
2. What the code defines: CSS variables, the Tailwind theme, a tokens file, the shared components.
3. What the accepted screens show: open two or three with the script and look at the pictures.

```bash
node "<skill folder>/scripts/measure.mjs" <page> <page> --out <folder>
```

When the three disagree, the newest screen the user accepted counts. Tell the user about the disagreement in one line.

## 2. Write it down, once

If the project has no `DESIGN.md`, offer to write one; if it has one, add only what is missing. Keep it to one page. The values are the ones really in use:

```md
---
name: <project>
colors:        # by job, not by look: text, ground, surface, line, brand, on-brand, good, warn, bad
  brand: "#0f6b58"
typography:    # family, size, weight and line height for heading, title, body, small
  body: { fontFamily: Inter, fontSize: 16px, lineHeight: 1.5 }
spacing: { xs: 4px, sm: 8px, md: 16px, lg: 24px, xl: 32px }
rounded: { control: 8px, card: 12px }
---
## Overview      what it should feel like, in two sentences
## Colors        what each colour is for, and where it must not be used
## Layout        margins, columns, symmetry
## Components    the one button, card, field and table, with the file each lives in
## Do and don't  the corrections the user has already made
```

The layout follows Google's open [DESIGN.md format](https://github.com/google-labs-code/design.md) (Apache-2.0), so other tools can read it.

The last section matters most. Each time the user corrects the look, add the rule there the same day, so that nobody has to say it twice.

## 3. Build from it

- Use the component that exists. A new one is needed only when no existing one does the job.
- Every colour, size, space, corner and shadow comes from a token. No raw hex in a component.
- A colour keeps its meaning. If green means "done", it is not also decoration.
- One main button on a screen. One icon family, one line thickness.
- Symmetry as in the neighbouring screens: the same margins on both sides, equal columns.
- Light and dark are both checked, when the project has both.
- Outside the browser (email, document, slide, social post) use the same values, with the nearest safe font.

Something the theme does not answer: take the closest rule it has, use it, and tell the user what you decided.

## 4. Find what strays

In the code, search the changed files (or the whole project, when asked) for values that go around the theme:

- colours: `#[0-9a-fA-F]{3,8}\b`, `rgba?\(`, `hsla?\(`, `oklch\(` outside the file with the tokens; in Tailwind also `-\[#`
- sizes: `font-size:\s*[\d.]+px`, `-\[\d+px\]`, corners and shadows written by hand
- a second button, card or field that does what a shared one already does

On the screen, run the script above. Under "theme" it lists colours, spaces and corner sizes that are not in the system, with the place.

Sort what you find: **a slip** (nearly a token: use the token), **missing** (used in many places on purpose: propose a token), **on purpose** (a chart, a partner's logo: leave it).

## 5. Finish

- In your own change, fix the slips without asking.
- In the rest of the project, report them grouped by cause, and ask before a wide clean-up.
- Put the new screen beside an accepted one and look at both. If someone could tell they were made on different days, it is not done. Then do the check in `SKILL.md`.

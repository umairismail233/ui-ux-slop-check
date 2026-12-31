# One brief, two pages

Both pages are for the same invented product and use the same facts. We wrote the first one with the usual faults on purpose, and the second one by following the two skills.

| | |
| --- | --- |
| [slop/index.html](slop/index.html) | what a page looks like when nobody checks it |
| [fixed/index.html](fixed/index.html) | the same product after `ux-check` (the words) and `ui-check` (the look) |

## The brief

- **Name:** Rotabean. It is the same on both pages. A skill never changes a name.
- **What it does:** makes the weekly staff rota for a café. It marks a shift nobody has, asks the people who are free that day, and sends the finished week to everyone's phone.
- **Price:** free for one café, no card needed.
- **Goal of the page:** the owner leaves an email and gets a sign-in link.
- **Proof:** none yet. So "10,000+ teams", "99.9% satisfaction" and "10x" on the first page are invented, and the second page leaves them out.

Rotabean does not exist.

## Measure them yourself

```bash
node plugins/ui-check/skills/ui-check/scripts/measure.mjs examples/slop/index.html examples/fixed/index.html
node plugins/ux-check/skills/ux-check/scripts/walk.mjs examples/slop/index.html
```

The font of the second page is [Figtree](https://github.com/erikdkennedy/figtree), SIL Open Font License ([text](fixed/FIGTREE-OFL.txt)).

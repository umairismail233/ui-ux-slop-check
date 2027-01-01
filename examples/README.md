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

## A brand and a scene

[brand/](brand) shows the next step for the same product. [before.html](brand/before.html) has a good idea and no brand: the gate says NO. [brief.json](brand/brief.json) holds three directions, the user chose A, and [index.html](brand/index.html) is the page with it: now the gate says YES. Open it and scroll.

```bash
node cli.mjs ui --brand examples/brand/before.html
node cli.mjs brand examples/brand/brief.json
```

## Three flyers, repaired

[repair/](repair) holds three flyers with the habits of image tools, and the same three without them: same headline, photo, colours and facts.

## Five new social posts

[posts/](posts) holds five posts for five invented shops. Each has one idea, and passes the check for posts.

<img src="posts/all-five.jpg" width="100%" alt="Five posts: a croissant as the moon for a night bakery, Psssssss for a flat tyre, a keyhole with the key inside, an open mouth for a dentist, and a tax return as a ghost for 31 October.">

## Measure them yourself

```bash
node plugins/ui-check/skills/ui-check/scripts/measure.mjs examples/slop/index.html examples/fixed/index.html
node plugins/ux-check/skills/ux-check/scripts/walk.mjs examples/slop/index.html
```

The font of the second page is [Figtree](https://github.com/erikdkennedy/figtree), SIL Open Font License ([text](fixed/FIGTREE-OFL.txt)).

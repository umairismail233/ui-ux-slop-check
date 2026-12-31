# Choose a colour palette

**First the brand gate ([brand.md](brand.md)).** For a site or an app without a brand, a palette alone changes the paint and not the impression; the colours come out of the brand idea there. This file is for the rest: a tool, a dashboard, an extra colour, or a user who wants colours only.

Only for a project without colours, or when the user asks for new ones. A project that has colours keeps them: [follow-theme.md](follow-theme.md).

## 1. What it has to do

Find out from the project: who looks at it and where, what they should feel (calm, quick, serious, playful), what the closest competitors use, which colours the user dislikes or already owns (a logo). Ask only what the project cannot answer, in one message.

## 2. Let the user look at many

There is no limit. The user should browse, not read a list of three.

1. **Open the palette page for them:** `<skill folder>/assets/palettes.html` in their browser. It works without internet and holds 1,200 palettes of five colours in twelve moods, and endless new ones with Space. "Start from my colour" builds all of them around a logo colour. A click shows the palette on a light screen, a dark screen and a post. Every text pair in it has been measured (4.5 or better).
2. "Copy for Claude" gives a line with the name, the five colours and the job of each. The user pastes it in the chat: that is the choice. An address such as `palettes.html#Sunset/3` opens the fourth Sunset palette.
3. The user has a palette from elsewhere (Coolors, a photo, a competitor's mood)? Take the colours they paste, give each a job from the table below, and measure.
4. Then draw **four to six versions of the chosen one on this project's own screen** (step 4): calmer, louder, another colour as the brand, another ground.
5. The user does not want to browse: choose six palettes from different moods yourself, draw them as in step 4, and say which one you would take and why.

For a product with one brand colour and greys, these twelve were measured in light and dark:

| Direction | Feels | Hue | Chroma | Brand, light | Brand, dark | Words on it (light) |
| --- | --- | --- | --- | --- | --- | --- |
| Teal | calm, trusted | 175 | 0.08 | 0.48 | 0.76 | white |
| Forest | grounded, natural | 150 | 0.09 | 0.42 | 0.76 | white |
| Lime | quick, fresh | 122 | 0.18 | 0.9 | 0.9 | dark |
| Olive | warm, crafted | 110 | 0.08 | 0.45 | 0.8 | white |
| Honey | friendly, sunny | 85 | 0.15 | 0.84 | 0.84 | dark |
| Clay | earthy, human | 45 | 0.12 | 0.48 | 0.76 | white |
| Brick | bold, direct | 28 | 0.15 | 0.47 | 0.74 | white |
| Rose | personal, soft | 5 | 0.14 | 0.5 | 0.78 | white |
| Plum | rich, thoughtful | 330 | 0.13 | 0.45 | 0.77 | white |
| Indigo | focused, modern | 275 | 0.15 | 0.45 | 0.74 | white |
| Ocean | clear, reliable | 240 | 0.11 | 0.47 | 0.77 | white |
| Graphite | quiet, premium | 250 | 0.012 | 0.3 | 0.9 | white |

Any hue between them works the same way. Mark the looks every other product has now (violet to blue gradients, cream with terracotta), so the user chooses them knowingly.

Each palette has few colours, named by job:

| Name | Job | Share of a screen |
| --- | --- | --- |
| `ground`, `surface`, `line` | background, card, borders | about 60%, neutral |
| `text`, `text-quiet` | words | about 30% |
| `brand`, `on-brand`, `brand-soft` | the main button, the chosen thing | about 10% |
| `accent`, `on-accent` | one highlight; leave it out when it has no job | almost nothing |
| `good`, `warn`, `bad`, each with a `-soft` ground | states only, never decoration | when needed |

## 3. Build them in OKLCH

In `oklch(lightness chroma hue)` equal steps look equal, and the hue stays the same from light to dark. Start here, then measure:

| | Light | Dark |
| --- | --- | --- |
| ground | `0.98 0.006 H` | `0.17 0.012 H` |
| surface | `1 0 0` | `0.22 0.012 H` |
| line | `0.89 0.012 H` | `0.34 0.012 H` |
| text | `0.23 0.02 H` | `0.96 0.006 H` |
| text-quiet | `0.48 0.012 H` | `0.74 0.012 H` |
| brand | `0.48 C H` | `0.76 C H` |
| on-brand | white | `0.2 0.02 H` |
| brand-soft | `0.95 0.03 H` | `0.28 0.05 H` |
| good, warn, bad (hue 150, 75, 25) | `0.45 0.12` on `0.95 0.03` | `0.8 0.12` on `0.28 0.05` |

`H` is the hue of the brand, so that the greys belong to it. `C` is 0.08 (calm) to 0.18 (loud).

- Yellow, lime and cyan are light by nature: keep them light (lightness 0.8 to 0.92) with dark words on them, and use a darker step of the same hue for text.
- The colour of a logo stays exactly as it is. The other colours move around it.
- A colour outside what a normal screen shows gets less chroma, not another lightness.
- Dark mode is its own set, not the light one turned over.
- Never say something by colour alone: a state also has a word or an icon. Red and green of the same lightness look alike to one man in twelve, so give `good` and `bad` different icons.

## 4. Show them, do not list them

Nobody can choose from hex codes. Draw one HTML file with the options side by side, at most four in a row and full rows, **the same small real screen in each**: heading, quiet line, card, main and second button, the three states, and the swatches with their names. Light and dark for each. Use content from this project. Equal columns, equal heights.

```html
<section class="screen" style="--h: 175; --c: .09"> … </section>
```

```css
.screen { --brand: oklch(.48 var(--c) var(--h)); --ground: oklch(.98 .006 var(--h)); background: var(--ground); }
```

Measure it. Every contrast fault is fixed before the user sees the board:

```bash
node "<skill folder>/scripts/measure.mjs" options.html --out <folder>
```

WCAG asks for 4.5 for text, 3 for large text and for the outline of a field. Then open the picture: can you tell the options apart at a glance? Does the main button stand out in each?

Show the picture, say which one you would take and why, and let the user choose.

## 5. Make it the theme

Write the chosen one as CSS variables (hex or OKLCH, whichever the project uses) and into `DESIGN.md` as in [follow-theme.md](follow-theme.md). Replace the old values everywhere, look at three real screens in light and dark, and only then call it done.

Ideas from `ArnavPuri/designskills` and `jakubkrehel/oklch-skill` (both MIT), written new here.

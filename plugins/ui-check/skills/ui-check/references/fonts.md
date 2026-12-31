# Choose and check fonts

A project that has a font keeps it: [follow-theme.md](follow-theme.md). Choose a new one only when there is none, or when the user asks.

## 1. Easy to read comes first

The font for running text has to pass these, whatever the mood:

- Letters that look alike stay different: `Il1`, `O0`, `rn m`, `5S`, `8B`. Look at them in the picture. Seen on 2026-12-31: clearly different in Atkinson Hyperlegible Next, Public Sans, Source Sans 3 and Literata; in Inter, Figtree and Manrope the capital I and small l look the same. Those three are fine for running text, but codes, keys and passwords then need another font, such as JetBrains Mono.
- Open shapes (a, c, e, s do not close up) and tall small letters.
- It has the weights 400, 600 and 700, real italics if they are used, and figures of equal width for tables (`font-variant-numeric: tabular-nums`).
- It has every letter the project needs: `é ş ñ ž`, the currency signs, and the script of each language. Urdu, Arabic, Hindi or Chinese need their own font chosen with the same care.
- Its licence allows the use. All fonts in the table below are free under the SIL Open Font License.

A font with a strong character goes in headings only.

## 2. Match the theme

One family is enough for an app. Two at most: one for headings, one for text. They are clearly different, or the same; never nearly the same.

| The theme feels | Headings | Text | Goes with (colours) |
| --- | --- | --- | --- |
| neutral, precise, a tool | Inter | Inter | Graphite, Indigo, Ocean |
| official, trusted | Public Sans | Public Sans | Ocean, Teal |
| technical, exact | IBM Plex Sans | IBM Plex Sans | Graphite, Ocean |
| friendly, modern | Figtree | Figtree | Teal, Lime, Honey |
| warm, young | Plus Jakarta Sans | Plus Jakarta Sans | Rose, Plum, Lime |
| soft, for families or learners | Nunito | Nunito Sans | Honey, Rose, Teal |
| quiet, premium | Manrope | Manrope | Graphite, Forest |
| calm reading, a magazine | Newsreader | Source Sans 3 | Forest, Olive, Clay |
| crafted, characterful | Fraunces | Work Sans | Clay, Olive, Plum |
| books, long texts | Literata | Literata | Brick, Clay, Forest |
| readers with weak eyesight, everyone included | Atkinson Hyperlegible Next | Atkinson Hyperlegible Next | any |
| lively, food, shops | Bricolage Grotesque | Figtree | Honey, Lime, a dark ground with one light |
| clear, public, travel, schools | Schibsted Grotesk | Figtree | Ocean, Indigo |
| round and warm, events | Gabarito | Figtree | Rose, Honey |
| technical with a face of its own | Funnel Display | Figtree | Graphite, night |
| code | JetBrains Mono | (with any of these) | any |
| Urdu | Noto Nastaliq Urdu, line height about 2 | Noto Naskh Arabic for small text | any |

Bricolage Grotesque, Fraunces, Schibsted Grotesk, Gabarito, Funnel Display and Figtree lie ready in `assets/starter/fonts/` with their licences (Latin letters of Western Europe). Copy the licence file with the font.

Each has a stand-in of the same width in `starter.css` ("Bricolage near" and so on), so that nothing moves when the font arrives late. Copy that `@font-face` too, keep the stand-in second in the list, and give text widths in `em`, not in `ch`.

These are starting points, not a limit. In the first round show six pairs on the project's own words, in the project's own colours, and let the user point. Say which one you would take and why.

## 3. Show them, do not list them

One HTML file, the same small screen in each card: a heading, a paragraph of three lines, a number in a table, a button, and the test line `Il1 O0 rn m 5S 8B`. Use a real name and a real price from the project. Equal columns.

```bash
node "<skill folder>/scripts/measure.mjs" fonts.html --out <folder>
```

It names a font that did not load, so nobody chooses from a replacement by mistake.

## 4. Set them well

| | Value |
| --- | --- |
| Running text | 16 px or more (15 at least in a dense tool), line height 1.5, 50 to 75 letters a line (`max-width: 65ch`) |
| Small text | 13 to 14 px, never thinner than 400, never under 12 px |
| Headings | line height 1.05 to 1.25, letters slightly closer (-0.01 to -0.03em) only from 24 px up, `text-wrap: balance` |
| Sizes | five to seven in all, each at least 2 px from the next |
| Weights | two or three |
| Capitals | short labels only, with letters 0.04 to 0.08em apart |
| Alignment | left for paragraphs; centred for at most three lines; never stretched to both edges |

Load only the weights in use, as WOFF2 from the project's own address, with `font-display: swap`, and a fallback of the same width so that nothing jumps ([layout-shift.md](layout-shift.md)).

## 5. What the script measures

Under "fonts": a font that is not there, lines too tight, lines too long, thin or pushed-together small letters, whole sentences in capitals, stretched text, more than two families. Under "text size" and "contrast": too small, nearly equal sizes, too pale. Whether the font suits the theme, only the picture shows.

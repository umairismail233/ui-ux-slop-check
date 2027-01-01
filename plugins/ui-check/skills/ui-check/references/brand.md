# The brand gate

A palette makes a page coloured. A brand makes it **recognised**: cover the name, and people still know whose it is. That takes one idea, seen again in the mark, the shape, the typeface, the colour and the picture. So before a new page, a redesign or a new palette, ask first whether there is a brand.

## 1. Ask the gate

```bash
node "<skill folder>/scripts/measure.mjs" --brand <start page>
```

| Answer | Do |
| --- | --- |
| **YES** | Keep all of it: name, logo, colours, typeface. No new palette. Go on with [follow-theme.md](follow-theme.md). |
| **PARTLY** | What is there stays, the logo above all. Complete the rest: steps 2 to 4. |
| **NO** | Steps 2 to 4 before you design anything. |

It looks for five signs: a drawn logo, a typeface that is not a default, a colour that is not a toolkit's, an icon in the tab, a picture when shared. 20 well-known home pages were tried on 1 January 2027 and all 20 got YES (one of them refuses a hidden browser and was opened in a visible one). It sees that a brand **is there**, not whether it is good. It can be wrong: when the project has a brand guide, or the user says "that is our brand", that is the answer. Write it down, and nobody is asked again:

```json
{ "brand": "yes, see brand/guide.pdf" }
```

in `.ui-check.json` ("no, leave it as it is" is an answer too), or a section `## Brand` in `DESIGN.md`.

**The choice is the user's.** Never put a brand on a page without asking. A small repair (spacing, a broken form) needs no gate; do the repair.

## 2. Find three ideas

Each one is a different answer to "what would people remember?", never one idea in three colours. Look here:

1. **The name.** Rotabean has a bean in it.
2. **The moment in the headline.** Thursday night, one dark window.
3. **A thing the customers hold every day:** a name tag, an order slip, a loaf.
4. **The shape of the problem:** the gap, the queue, the missing piece.

From each idea come four things that belong together:

| | What it is | Test |
| --- | --- | --- |
| **mark** | the idea as the simplest drawing: two or three shapes, filled, no thin lines | known at 16 px, and in one colour |
| **unit** | the shape that is repeated through the site, the posts, the print; and the same shape **empty** | three units and one empty tell the story without words |
| **typeface** | a headline face whose voice fits | the name set in it does not look like the default |
| **colour** | one ground that is owned, one ink, one loud colour, one quiet helper | about 6 parts ground, 2 ink, 1 loud, the rest almost nothing |

- A look of the starter base is a start, not a brand: its large plane has to change to the ground of the direction. A small mark on the old colours is not a brand, and the gate says so. The same goes for its button colour together with its headline font, and for its colours under a new name. The sample picture refuses them.
- "Empty" is the unit again, every part of it, as an outline. A plant that turns into a bare box does not say that the plant is missing. A word belongs inside the shape or at least 8 units away from it. The script measures both.
- Cover the title and ask: what would a stranger call this drawing? If the answer is a letter, a pile of blocks or nothing, draw it again. A thing is known by its outline: a seat leans back and has a headrest, an "L" with a dot has not.
- The words under the filled drawings are those that are not missing. When the headline says "Leo has no seat", Leo does not stand under a seat.
- Mark and unit are **one** shape. Put them side by side: a pedal in the header and a wheel on the page are two ideas.
- One ground colour used boldly is remembered. Five equal colours are not.
- Look at the closest competitors first. If they are all blue, blue is not yours.
- The first idea is everybody's idea: a bulb for ideas, a rocket for speed, a spark for AI, a globe, a speech bubble, a letter in a circle. Leave it.
- Does the mark look like a logo you know? Four squares are Microsoft's, a bitten fruit is Apple's. Draw again. This is only a look, not a legal check: say so to the user, who has the name and the mark checked before printing or registering them.
- Keep the name exactly. Say nothing that is not on the page or in the project; the short line for the post is a line about the idea, not a new claim.

## 3. Draw the sample picture

Write the brief (the fields are explained at the top of the script), with the name, headline and button **word for word from the page**:

```bash
node "<skill folder>/scripts/brand-board.mjs" brief.json --out <folder>
```

One picture comes out: the page today with what is missing, then A, B and C, each as logo, first screen, post, icon and colours in their real shares. The script refuses words that are not on the page, colours that cannot be read, two directions that differ only in colour, colours close to a look of the starter base, and a new mark where there is a logo already. Beside the picture it makes a folder for each letter, ready for a page of the starter base: `brand.css`, `icon.svg`, `parts.html`.

Open it before the user sees it. Weak mark? Draw it again: fewer shapes, larger. Three rounds at most.

## 4. Advise, and ask one question

The script prints the message: what is missing, what A, B and C are in one line each, which one you would take ("pick" and "because" in the brief), and what each answer does. Send it with the picture, in the user's language. **Never ask only "A, B or C?"**: somebody who has not opened the picture cannot answer that. Can you ask with buttons? Then make four: A, B and C with their titles, and "Keep it as it is". No way to show a picture? Give its full path, above the message.

- "I don't know": take your own pick, say why in one sentence, and ask only for a yes.
- "Something from A and something from B": one more picture, with that mix.
- "None": ask which **one** thing is wrong, the idea or the look, and draw three new ones.
- "Keep it": respect it, write it into `.ui-check.json`, go on with the work.
- Nobody can answer now (an agent working alone): do the work inside the present look, leave the picture, and say that the choice is open.

## 5. Put it everywhere, the same day

1. The mark in the header (linked to the start, with the name beside it), as `icon.svg` in the tab, 180 px for the phone's home screen, and in the picture for sharing (1200 x 630, [social-post.md](social-post.md); give its full address with https in `og:image`).
2. The colours by job and the typeface as variables ([follow-theme.md](follow-theme.md)). The unit beside the words it belongs to, never alone in a section of its own: a poster between two sections says nothing. On the starter base it stands in the steps, and **the drawing says what its heading says**: empty over "A day is left empty", filled over "A neighbour takes a day", whichever comes first. Ask only whether the drawn thing is there, not whether that is good: a coat that nobody has collected is still there, so it is filled. Take both from `parts.html`, and the colours from `brand.css`: in the brief `var(--ink)` is the ink of the direction, on the page it is the ink of the page, so a drawing copied from the brief can turn invisible.
3. `## Brand` in `DESIGN.md`: the idea in one sentence, the mark and the space around it, the unit, the four colours with their shares, the typeface, and what never to do.
4. Pictures for the user come from the check (`measure.mjs <page>`), not from a screenshot of your own: that one often catches a page in the middle of its movement, half faded, with a word that has changed and a colour that has not.
5. Run the gate again. It has to say YES. Then the usual check, `--strict` or `--devices`.

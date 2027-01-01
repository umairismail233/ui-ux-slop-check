# The sums of a picture

For every post, flyer, invitation, notice, infographic. Nothing is placed by eye: first the grid, then the sizes, then the picture, then the gaps. A layout that is free of faults and still looks weak nearly always has no sums: 46, 42 and 36 px beside each other, a photo of "about half", gaps of 20, 28 and 36.

## 1. One unit

**u = width / 72.** At 1080 px that is 15 px, and 1080, 1350, 1440 and 1920 are all whole numbers of it. Every margin, gap, line height and box is a number of units.

| What | Units | At 1080 px |
| --- | --- | --- |
| margin on all sides | 5 (never under 4) | 75 |
| column, 12 of them | 3 1/3 | 50 |
| space between columns | 2 | 30 |
| gap inside a group of small text (up to 51 px) | 1 to 2 | 15 to 30 |
| gap under a large line | **at least 0.4 of the height of its capitals**, better 0.45 | capitals 75 high: 30; 150 high: 60 to 75 |
| gap between groups | 3 to 5, at least twice the gap inside | 45 to 75 |

The sum: 12 x 50 + 11 x 30 + 2 x 75 = 1080. Columns begin at **75, 155, 235, 315, 395, 475, 555, 635, 715, 795, 875, 955**. Every left edge of a text is one of these, or 2 u inside a panel whose own edge is on a third or a half. Two or three edges are enough for a whole picture.

## 2. One ladder of sizes

Each step times 1.4 (the square root of 2), so two steps are double:

| Step | Size / line height at 1080 px | For |
| --- | --- | --- |
| 1 | 36 / 45 | details |
| 2 | 51 / 60 | second line, names |
| 3 | 72 / 75 | sub-heading |
| 4 | 102 / 105 | heading |
| 5 | 144 / 135 | the price, the number, the one word |

Three to five steps in one picture. Two sizes closer than x 1.2 look like a mistake. Jump two steps between the heading and the text under it.

**Fitted lines.** A heading of two or three lines may leave the ladder when each line is made exactly as wide as the same columns: a short line large, a long line smaller, both ending on one edge. Measure the line, then size = wanted width / measured width x size.

## 3. The picture is a simple share

The photo takes **1/2, 1/3, 2/3** or **1/4** of the height or width, edge to edge. Several photos: 2 : 1 : 1, with the same small gap (1 u). A line that one photo starts is used again below: the edge of the photo is the edge of the card and of the text under it.

The face or the thing sits on the middle line of its own field, or on a third of it. Cut out things may stand over the edge of a field: that gives depth.

## 4. Measure letters, not the air around them

A line of text has air above its capitals. Cut it off, and 75 px is really 75 px:

```css
h1, h2, p { text-box: trim-both cap alphabetic; }
```

- Old style figures (1 2 3 that hang under the line) only in running text. A price: `font-variant-numeric: lining-nums`, written after `font`.
- **Lines need air in proportion to their letters.** Two different texts: at least 0.4 of the height of the larger capitals between them. Two lines of one heading: at least 0.25. 30 px is right under text of 51 px and far too little under a headline of 200 px: we made that mistake in three posts, and no check saw it. Now `tight lines` does.
- No two letters may touch: less negative letter-spacing at heavy weights.

## 5. Ready to start from (1080 px wide)

```css
body { width: 1080px; height: 1350px; margin: 0; position: relative; overflow: hidden; font: 500 36px/45px var(--text); }
.a { position: absolute; }                  /* top and height: numbers of 15 */
.l { left: 75px; } .m { left: 555px; }      /* the two edges */
.s2 { font-size: 51px; line-height: 60px; } .s3 { font-size: 72px; line-height: 75px; }
.s4 { font-size: 102px; line-height: 105px; } .s5 { font-size: 144px; line-height: 135px; }
```

Plan the height first, in units, and write the sum down. Three that worked:

| Picture | Sum |
| --- | --- |
| invitation, 90 u high | left 1/2 text on one middle line; right 1/2 three photos 44 + 22 + 22, two gaps of 1 |
| notice, 90 u high | heading 26, details beside the picture 34, warning 15, address 15 |
| event, 72 u high | logo and face 21, heading painted on the photo of the place 30, date and details 21 |

## 6. Check the sums

```bash
node "<skill folder>/scripts/measure.mjs" post.html --post portrait --grid --out <folder>
```

`--grid` saves one more picture with the 12 columns, the halves and the thirds over it, and prints the sizes with their steps and every left edge. Open it: does each block begin on a column? Do photo and panel end on the red lines or on a unit? `size steps` and `edges` name what nearly fits.

## 7. Judge it by the rules, one by one

Not "it looks fine": answer each line with a number or with what you see, on the phone picture. One no: repair, measure again, and go through all of them again. Do not show it before.

| Rule | Passes when |
| --- | --- |
| **One first thing** | with half closed eyes one thing stays visible, and it is the message |
| **Every photo has a job** | say in one sentence what each photo does for the message. "It shows the place" is not enough when it is an empty place: let the heading stand on it, or make it small |
| **One picture, not a board of boxes** | fields flow into each other: a shared ground, a heading across the whole width, a thing that stands over an edge. Four fields of the same weight beside each other look like a form |
| **Order of importance** | what, when, where and how much stand on the upper steps of the ladder; the place is never the smallest line |
| **Alignment** | every text begins on one of two or three edges, or on one middle line |
| **Air** | between any two lines at least 0.4 of the height of the larger capitals (0.25 inside one heading) |
| **Closeness** | what belongs together has at most half the gap to the next group |
| **Contrast** | 4.5 : 1 for text, and the point still shows when you take the colour away (grey picture) |
| **Balance** | the weight of left and right feels even; text on one side needs a picture on the other |
| **Readable** | small letters are 6 px high on a phone; an elegant serif needs 51 px where a sans needs 36 |
| **Colour** | one ground, one second colour, one accent for the one thing to do |
| **Repetition** | the same job has the same size, weight and colour everywhere; pages of a carousel share their head |
| **Empty space** | it lies around groups, not inside them and not in one forgotten corner |
| **Truth** | every name, date, price and the logo are those of the original |

**When it is right by all numbers and still strange,** look for the idea in the news itself. An event about a new mural had the artist, a photo of an empty garage wall and a white box of text, all on the grid, and looked like a collage. The repair: the heading painted on that very wall, across the full width. Same photos, same facts, one picture.

Numbers give order, not an idea. What stops a thumb is still the one thing to look at ([loved-posts.md](loved-posts.md)).

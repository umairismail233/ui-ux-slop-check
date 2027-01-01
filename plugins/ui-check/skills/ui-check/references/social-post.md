# Social post

For a **new** picture. One that exists and looks machine-made is repaired: [picture-slop.md](picture-slop.md).

One picture, one idea, understood in two seconds on a phone. It is drawn as HTML, measured, and saved as PNG, so the words are always spelled right and the brand is exact. No API key is needed.

The project's rules win: its look, its words, its list of things never to say.

## 1. Settle the message

From the request and the project, not from a questionnaire, find: who it is for, the one thing they should remember, what they can do next, where it goes. Ask only when the idea or the place is truly unknown.

- Only true things. No invented numbers, customers, quotes or results. An invented example is labelled as one.
- One post, one idea. A second idea is a second post, or the next page of a carousel.

## 2. Pick the place and the kind

| Place | `--post` | Size |
| --- | --- | --- |
| Instagram, LinkedIn, Facebook feed; carousel page (the default) | `portrait` | 1080 x 1350 |
| The same picture everywhere | `square` | 1080 x 1080 |
| Instagram, posted from the app | `instagram-3x4` | 1080 x 1440 |
| Story, WhatsApp status | `story` | 1080 x 1920 |
| Cover of a Reel, TikTok or Short | `reel` | 1080 x 1920 |
| X | `x` | 1600 x 900 |
| Link preview, og:image | `link` | 1200 x 630 |
| YouTube thumbnail, channel banner | `youtube`, `youtube-banner` | 1280 x 720, 2560 x 1440 |
| Pinterest | `pinterest` | 1000 x 1500 |
| Banners | `linkedin-banner`, `linkedin-company`, `x-header`, `facebook-cover` | see `scripts/formats.json` |

Checked 2026-12-31 against public size guides. Platforms change them, and sources disagree on how much of a Reel the buttons cover: the script keeps the bottom 35% free. For a paid campaign, look at the platform's own help page.

| The idea is | Kind | How it is built |
| --- | --- | --- |
| a sentence people will repeat | quote | the words large, the name small, nothing else |
| a number | number | the number fills a third of the picture, one line says what it means, the source is on it |
| better or worse, before and after | comparison | two equal halves, the same things in the same places, one difference |
| how to do something | carousel | one step a page |
| a thing people can see | product | the real thing large, one part pointed at |
| news | announcement | what, when, where; the date is readable |
| a person's story | person | the face large, looking towards the words |

**Then find the idea: [post-idea.md](post-idea.md).** The usual picture is named and left, five questions, five tests. It decides whether anybody stops; everything after it only decides whether it is tidy. No idea passes the tests: take one of the twelve plain plans in [loved-posts.md](loved-posts.md), which also says when several pages are better than one.

For a series, make each kind once and keep it as the template.

## 3. Design

1. Take colours, font, corners and logo from the project ([follow-theme.md](follow-theme.md)). No brand yet: [color-palette.md](color-palette.md) first. Never bring in "platform colours" such as blue for LinkedIn.
2. **Symmetry first.** The same margin left and right; the same margin above and below, or everything centred. Halves are exactly equal. Pages of a carousel keep logo, heading and page mark in the same places. Uneven only when the user asks for it.
3. **Nothing by eye.** One unit, 12 columns, one ladder of sizes, photos as a simple share of the picture: [layout-math.md](layout-math.md), with CSS to start from. One thing is clearly the largest.
4. One background, one accent colour, used on the thing to remember.
5. On a 1080 px wide picture: heading 102 or 144 px, or each line fitted to the same width; text 36 or 51 px; nothing people must read under 32 px. At most 8 words in the heading and about 30 in all. Set a large heading tight, but no two letters may touch.
6. One strong picture, a photo before a drawing, and one plain area for the words: in the good posts we measured a third to 60% of the picture is calm. That is the ground under the words, not a goal: between two posts designers mostly preferred the one with more to see. Take small things out and make the large ones larger; do not leave holes. A post of words only needs a sentence people will repeat.
7. Never the habits of image tools ([picture-slop.md](picture-slop.md)): a headline in several colours, ribbons and badges around words, an icon before every line, "Great people • Great food".
8. Never: a stock gradient with floating shapes, emoji as icons, fake likes or comments, a rival's logo, text over a busy photo without a calm ground under it, a face or photo you have no right to.

If it could belong to any brand after changing the logo, start again at the idea.

**Carousel:** page 1 makes a promise in at most 8 words and shows there is more. Then one idea a page, 5 to 8 pages, each page making sense alone. The last page gives the summary and one thing to do. For LinkedIn the pages are joined into a PDF.

## 4. Build and measure

Write one self-contained HTML file next to the project's other posts. The body (or each page) has the exact pixel size and `overflow: hidden`. Start from the CSS in [layout-math.md](layout-math.md) and write the sum of the heights down before you place anything. Put `aria-hidden="true"` on tiny text that is only part of a drawing.

```bash
node "<skill folder>/scripts/measure.mjs" post.html --post portrait --grid --sharp 2 --out <folder>
node "<skill folder>/scripts/measure.mjs" carousel.html --post portrait --each .page --out <folder>
```

It saves the PNG and a small `-phone.png` in the size people really see, and names what is wrong: size, text under the app's buttons, text too small, covered text, unequal margins, contrast, too many words, lines without air between them, text at or across an edge, letters that touch or are squashed, a blurred or missing photo, and the habits of machine-made pictures (labels, icon list, slogan, letter colours, the same sentence again, no calm place), and sums that nearly fit (size steps, edges). An agent that follows orders adds `--strict`: three tasks at a time until `RESULT: PASS`. Use `--sharp 1` where a platform asks for the exact size.

Fix every [fix]. A [look] is decided on the picture.

## 5. Look at both pictures

Open the `-phone.png` **first**, with the Read tool, and the `-grid.png` last (do blocks begin on columns?):

- What do you see in two seconds? Is it the one idea? Cover the words, then the picture: does each say only half?
- Beside the two nearest posts of [loved-posts.md](loved-posts.md): what is weaker in yours? Repair that first.
- **Go down the picture line by line: has each line air above and below?** Say the gap under the headline in px and the height of its capitals.
- Can every word be read without zooming?
- Fold it down the middle: do both sides weigh the same?

Then go through the table of rules in [layout-math.md](layout-math.md), part 7, line by line.

Then the large one: spelling, line breaks (no word alone on the last line of the heading), edges, the logo. For a carousel look at all pages together: do they look like one family? Fix, run again, look again. Show it only then.

## 6. The words that go with it

- **First line:** says something on its own, because the rest is folded away. No "I'm excited to announce".
- **Body:** short paragraphs, one idea each, in the voice of the person who posts.
- **End:** one question or one next step. A link goes where the platform does not hide it, for example in the first comment.
- **Hashtags:** none to three, only real topics.
- **Alt text:** what the picture shows and what it says, in one or two sentences.

Read it aloud once. When the skill `ux-check` is installed, run its `words.mjs` on headline and caption and answer the ten questions of its `post-words.md`; `humanizer` is for the caption.

## Hand over

The picture first, then the caption ready to paste, the alt text, and the file paths. Posting is always done by the user.

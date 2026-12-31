# Social post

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

For a series, make each kind once and keep it as the template.

## 3. Design

1. Take colours, font, corners and logo from the project ([follow-theme.md](follow-theme.md)). No brand yet: [color-palette.md](color-palette.md) first. Never bring in "platform colours" such as blue for LinkedIn.
2. **Symmetry first.** The same margin left and right; the same margin above and below, or everything centred. Halves are exactly equal. Pages of a carousel keep logo, heading and page mark in the same places. Uneven only when the user asks for it.
3. One thing is clearly the largest. Then one step smaller. Then the small print. Three text sizes, two weights.
4. One background, one accent colour, used on the thing to remember.
5. On a 1080 px wide picture: heading 88 to 140 px, text 36 to 48 px, nothing people must read under 32 px. At most 8 words in the heading and about 30 in all.
6. Leave a quarter of the picture empty. Remove one more thing than feels right.
7. Never: a stock gradient with floating shapes, emoji as icons, fake likes or comments, a rival's logo, text over a busy photo without a calm ground under it, a face or photo you have no right to.

Decide what makes this one worth stopping for: an unexpected crop, the real object very large, a drawn metaphor, a number in its true proportion. If it could belong to any brand after changing the logo, start again.

**Carousel:** page 1 makes a promise in at most 8 words and shows there is more. Then one idea a page, 5 to 8 pages, each page making sense alone. The last page gives the summary and one thing to do. For LinkedIn the pages are joined into a PDF.

## 4. Build and measure

Write one self-contained HTML file next to the project's other posts. The body (or each page) has the exact pixel size and `overflow: hidden`. Use grid and one margin variable; do not place text by eye. Put `aria-hidden="true"` on tiny text that is only part of a drawing.

```bash
node "<skill folder>/scripts/measure.mjs" post.html --post portrait --sharp 2 --out <folder>
node "<skill folder>/scripts/measure.mjs" carousel.html --post portrait --each .page --out <folder>
```

It saves the PNG and a small `-phone.png` in the size people really see, and names what is wrong: size, text under the app's buttons, text too small, covered text, unequal margins, contrast, too many words. Use `--sharp 1` where a platform asks for the exact size.

Fix every [fix]. A [look] is decided on the picture.

## 5. Look at both pictures

Open the `-phone.png` **first**, with the Read tool:

- What do you see in two seconds? Is it the one idea?
- Can every word be read without zooming?
- Fold it down the middle: do both sides weigh the same?

Then the large one: spelling, line breaks (no word alone on the last line of the heading), edges, the logo. For a carousel look at all pages together: do they look like one family? Fix, run again, look again. Show it only then.

## 6. The words that go with it

- **First line:** says something on its own, because the rest is folded away. No "I'm excited to announce".
- **Body:** short paragraphs, one idea each, in the voice of the person who posts.
- **End:** one question or one next step. A link goes where the platform does not hide it, for example in the first comment.
- **Hashtags:** none to three, only real topics.
- **Alt text:** what the picture shows and what it says, in one or two sentences.

Read it aloud once. When the skill `humanizer` is installed, use it on the caption.

## Hand over

The picture first, then the caption ready to paste, the alt text, and the file paths. Posting is always done by the user.

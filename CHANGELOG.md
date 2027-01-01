# Changelog

## 1.10.0 (2027-01-02)

A repair stays the same post. In 1.9.0 our pictures showed new posts with new headlines, and that is not what somebody wants who brings a flyer with the AI look. Every check had passed. So we asked what the checks are worth, and held them against the votes of designers.

- **ui-check 1.20.0**
  - `--before <old picture>`: how much of the old colours and of the detail is left. `another post` and `emptied` are faults, also in `--strict`.
  - [picture-slop.md](plugins/ui-check/skills/ui-check/references/picture-slop.md): every part is marked STAYS or CHANGES first; old and new are compared one question at a time, in three rounds at most. The headline may get better words, the post stays.
  - Our advice "calm is good" is gone. Designers preferred the emptier picture in only 41 of 100 clear cases. Now: rich in the picture, calm under the words.
  - Then our own repaired flyers still had two lines that stuck together, and every check had passed. The cause was a rule of ours: "15 to 30 px" under a line of any size. Large letters need more, so the room is now measured in heights of the capitals.
  - So we broke eight good posts on purpose, in 40 ways, and looked at what passed. Of 198 faults a person can see, the gate stopped 125 before. Now it stops 193 and names the other five for the eye; with the newer kinds it is 252 of 252 noticed. None of the eight good posts is accused. New faults: tight lines, texts that run into each other, text at or across an edge, letters that touch, are squashed, lean or have a thick line around them, a strip between two areas, centred text beside the middle, a list with one odd gap, a blurred photo, a background picture that is not there, words that only hold a place.
  - Words drawn in an SVG were not read at all in a post. Now they are. A drawing that lies over the words is seen too.
  - We know of more that still passes on web pages, text lying on text for one. That is next.
  - Two false alarms are gone: text on a page whose colours change while it is measured, and two lines set to the same width that differ a little in size.
- **ux-check 2.9.2:** in a repair the old headline is the first candidate. "Lorem ipsum" with a capital L, "[Your company]" and the opening line of a chatbot ("Certainly! Here is …") are unfinished text now; they passed before.
- [research/posts.md](research/posts.md): all sources, what each one changed, our count on 643 AI-made pictures, and a script to do it again.
- [Three repaired flyers](examples/repair) for invented shops.

## 1.9.0 (2027-01-01)

Social posts. Our posts were tidy and could have been anyone's. So we read the designer and copywriter skills of others, made the same posts their way and our way, and kept only what came out better. We judged the designs ourselves; no outside jury did.

- **ui-check 1.18.1**
  - [post-idea.md](plugins/ui-check/skills/ui-check/references/post-idea.md): the idea before the layout. Name the usual picture and leave it, five questions, five tests, one way of making.
  - [layout-math.md](plugins/ui-check/skills/ui-check/references/layout-math.md): the sums of a post: unit, margin, columns, size steps. `--grid` draws them over your post.
  - [picture-slop.md](plugins/ui-check/skills/ui-check/references/picture-slop.md): how machine-made flyers give themselves away, and ten steps to repair one without losing the name, logo or photos.
  - [loved-posts.md](plugins/ui-check/skills/ui-check/references/loved-posts.md): 22 good posts and the 12 plans behind them.
  - `--post` finds more: too full, no picture, too many sizes, uneven edges, small letters, a row of icons, the same thing said twice, text under the buttons of the app. A photo cut by the edge is a choice, not a fault.
- **ux-check 2.9.0**
  - `words.mjs`, also as `ui-ux-slop-check words`: reads a post, caption or ad without a browser and lists the lines that fit any company. It found 35 of 56 weak examples from other people's collections and accused none of 75 good texts. In long texts it misses a lot.
  - [post-words.md](plugins/ux-check/skills/ux-check/references/post-words.md): ten questions for the words of a post, and three kinds of headline.
- Five [example posts](examples/posts) for invented shops, with the sources of the photos.

## 1.8.0 (2027-01-01)

A fourth product by the same agent. None of the five faults of 1.7.0 came back. What was left is a check now.

- **ui-check 1.13.1**
  - A false alarm is gone: on a slow computer, text over a picture or gradient was sometimes measured in the middle of a change and called unreadable. A weak result is now confirmed on a second photograph.
  - New faults, also in `--strict`: a list of steps with one step, and a row of the table that is solved while "Nobody" still stands in it.
  - The ground and the button of a look of our starter base are still that look when only the font is another one.
  - `brand-board.mjs` refuses a name under a filled drawing when the headline says that this name has none. A drawing without its word stands in the middle of its box.
- **ux-check 2.8.0:** `--compare` also lists whole sentences that are gone or new. Before, a lost step counted as "nothing".

## 1.7.0 (2027-01-01)

The next agent, a third product, the ready files of 1.6.0. The brand was better and nothing was carried over by hand. Five faults were left that a person sees and no check did. Three came from our own instructions.

- **ui-check 1.12.0**, all of it also in `--strict`
  - The empty drawing over words that say "it is still here".
  - A row of steps in which one has a sentence and its neighbour has none.
  - A headline line that ends with the first word of the next sentence. The starter base and the sample picture now break between sentences.
  - A scene in the table that ends with the trouble still there.
  - `brand-board.mjs` keeps room around the drawings, and a long headline no longer pushes them to the edge.
- **ux-check 2.7.0**
  - The line under the headline says what the product is, and not what it does.
  - "Said twice" no longer asks to empty one step of a row.

## 1.6.0 (2027-01-01)

An agent got only the facts of an invented product and made the page and the brand alone. Every check passed, and still an empty pot stood over "A neighbour takes a day" and a full one over "A day is left empty". Our own message had told it to.

- **ui-check 1.11.0**
  - New fault, also in `--strict`: a drawing that says the opposite of its heading.
  - `brand-board.mjs` makes a folder for each direction with everything ready for the page: colours, icon, logo and both drawings. Nobody has to carry colours over by hand.
  - It measures the drawings. An "empty" of another shape and a word that touches the drawing are refused, and a logo that fills only a part of its box is cut to size.
  - Colours close to a look of the starter base, with the same headline font, are no longer a brand.

## 1.5.1 (2027-01-01)

- **ui-check 1.10.1:** `--strict` looked for the logo after it had scrolled down for the pictures, did not find it, and said "BRAND: PARTLY" for a page that `--brand` called YES. Now both give the same answer.

## 1.5.0 (2027-01-01)

An agent made three brands for one page. We rebuilt the pages from its pictures, and all three passed our checks, with faults a person sees at once.

- **ui-check 1.10.0**
  - The brand gate knows the looks of the starter base by their colours and fonts, also under another name. `brand-board.mjs` refuses them as a new direction.
  - It finds a mark that stands beside the name without a link.
  - The starter base: every moment of its movement can be read, so an early screenshot is not half faded any more. The steps stand in the middle, under a line that shows on white, with a place for the shape of the brand.
  - A ready message for putting the chosen direction on the page.
- **ux-check 2.6.0**
  - New fault, also in `--strict`: headings with nothing under them.
  - On Windows, a local site opened with a small drive letter (`d:`) was read only up to its first page. Now all pages are read.

## 1.4.2 (2027-01-01)

An agent put a small logo on our starter base, left the rest as it was, and both checks passed.

- **ui-check 1.9.2:** a look of the starter base with its own colours unchanged is no longer a brand. The gate says PARTLY.
- **ux-check 2.5.1:** finds text that only says its own heading again.

## 1.4.1 (2027-01-01)

- **ui-check 1.9.1:** nobody has to choose between A, B and C without knowing what they are. The script now writes the whole message for the user: what is missing, each direction in one line with its colours, which one the agent would take and why, and what every answer does. The picture says which part is the logo, the first screen, the post and the icon.

## 1.4.0 (2027-01-01)

- **ui-check 1.9.0**
  - **The brand gate**, `--brand`: does the page have a logo, typeface, colour, icon and sharing picture of its own? If yes, all of it stays. If not, `brand-board.mjs` draws one picture with three directions on the user's own words, and the user chooses. It refuses a changed name, colours nobody can read, and three versions that differ only in colour.
  - **Premium:** a guide that starts with one idea, five scenes without a library, six open-licence fonts in the starter base, and a list of 12 libraries with licence and size.
  - **All devices**, `--devices`: seven screens, then with movement and without scripts. `--strict` always does this now, so it takes about 20 seconds a page and can find more than before.
  - New faults: a word cut in two, content that needs a mouse, fields that make an iPhone zoom, bars that cover a phone, text that needs a script to be seen, too much or costly movement, a heavy page.
  - The starter base holds still when its fonts arrive late: a stand-in of the same width for each font, and text widths that do not depend on the font. The test on Linux found this one.
- **ux-check 2.5.0**
  - The way on a phone: wrong keyboard, fields the phone may not fill in, a main button below the first screen of a small phone.
- The slop example has a field of 16 px instead of 14, so that it still has the 17 faults of the pictures.

## 1.3.1 (2027-01-01)

- **ui-check 1.7.1:** says which looks are calm and which are loud. The README shows one agent's four tries.

## 1.3.0 (2027-01-01)

The same agent built the page again from the base: clean, nothing invented, and dull.

- **ui-check 1.7.0**
  - The starter base has five looks, a large first screen and a picture of the product with one marked place. It replaces the plain white base; its classes are new.
  - Ready messages for agents that follow orders now ask for the look, the moment and the picture, and keep "know, but do not say" apart from "say".
  - No more false alarm for a card that stands on the edge of a coloured section.
- **ux-check 2.4.0**
  - Two new signs, also in `--strict`: a line that talks the product down ("no customers yet"), and sentences that say again what a line above has said.

## 1.2.0 (2027-01-01)

After a test with an agent that follows orders: its page passed the gate and still had faults a person sees at once.

- **ui-check 1.6.0**
  - New faults: a button or field in the browser's own font, pale sample text in a field, one long cell that makes its column far wider than the others.
  - New to look at, and tasks in `--strict`: table columns that a phone does not show, one word alone on the last line. Text sizes that are nearly the same are now a task in `--strict` too.
  - Agents that follow orders get one task in each message, ready to copy. The gate is a task of its own and no longer a rule at the end.

## 1.1.0 (2026-12-31)

- **ui-check 1.5.0**
  - `--feel`: your first screen next to 20 well-loved home pages, with [the data](research). A guide from "it's boring" to the cause.
  - Text on photos and gradients is measured by its pixels.
  - Reports the generated look: gradient, emoji icons, glow and other habits, when several come together.
  - `--strict`: three tasks at a time, then PASS or FAIL. For agents that follow orders better than advice. With a ready CSS base.
  - Fewer false alarms, found on real sites: spaced links, hidden button text, pages that count in fives, error pages.
  - Faults of one kind are one line now, so the numbers are lower than in 1.0.0 for the same page.
- **ux-check 2.3.0**
  - Clarity first: a tell-back test for pages, web apps, posts and messages, what confuses, and what stops a decision.
  - Counts unexplained letters, too many buttons on the first screen, one page with many names, walls of text.
  - Counts claims without a source, words that fit any company, false hurry, empty buttons, unfinished text, very long sentences.
  - `--compare`: which names, prices, numbers, links and questions a new version lost or changed.
  - `--strict`, as above. First lines of loved products, and what to do when a text leaves people cold.
  - Waits for pages that load late.
- Run both without installing: `npx -y github:umairismail233/ui-ux-slop-check ui|ux <page>`.

## 1.0.0 (2026-12-31)

First public release.

- **ui-check 1.4.2:** checks a page in a real browser, follows your theme, chooses colours and fonts, makes social pictures.
- **ux-check 2.1.1:** walks the way to your goal, names the feeling at each step, writes and repairs the copy.
- Names, logos, prices and facts are never changed by either skill.
- When `ux-check` is given a local file, it opens only pages in that file's folder.

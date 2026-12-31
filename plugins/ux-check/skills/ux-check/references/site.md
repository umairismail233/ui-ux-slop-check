# A site: wireframe, journey, lines

Work from large to small. A perfect line on a page nobody needs is wasted work.

## 1. The map

Run `scripts/walk.mjs` with `--goal`. It prints the pages with their distance from the start, the shortest way to the goal with its cost, the names its links have, and remarks under "TO JUDGE". Those are counts, not verdicts: a button "See it working" that opens a demo is fine.

- Take in every page the visitor can meet before the goal (`--pages 20`). Leave out legal pages unless the goal passes through them.
- Give each page one sentence: "People come here from … asking …, and leave knowing … to …". A page for which you cannot write it has no job.
- Two pages with the same sentence compete. A question in one sentence that no page answers is a missing page.
- What the script does not see: buttons that open something without a link, closed parts, steps after a form, the thank-you page, the email that follows. Look in the code or ask. Never send a real form.

## 2. The wireframe of each page

From the `.txt` file, write the page as blocks in order, each with its job:

| Screen | Block | Its job (the question it answers) | Main action |
| --- | --- | --- | --- |

Then look at the picture beside it:

- **First screen, five seconds:** what is it, what do I get, where do I act? Quote the words on the screen that answer each. No words to quote means that the answer is missing.
- **Order:** do the jobs follow the path in `feelings.md`? Mark each block that answers a question the reader has not asked yet, and each question left open for more than a screen.
- **The skimmer:** read only the headlines and buttons. They must tell the whole story alone, because many people read nothing else.
- **One main action** for each page, the same words each time it appears.
- **Cut test:** take a block away. If no question loses its answer, it goes.

## 3. The journey

From before the first page until after the goal, one row for each step:

| Step | Sees | Does | Thinks | Feels now | Should feel | Change |
| --- | --- | --- | --- | --- | --- | --- |

- **Before:** the ad, post, search result or message that brought them. The first screen must keep exactly that promise, in its words.
- **Between pages:** the button is a promise and the next headline keeps it or breaks it. Read them as a pair, at the exact place where the link lands: `pricing/#form` opens at the form, not at the headline above it. The `-at-` pictures show it.
- **What they expected:** beside each step write what the step before made them expect. Where the two differ the most, there is the finding. A page can be fine alone and still disappoint.
- **The two or three moments that decide:** the first proof, the first request, the first use. Spend the work there; a weak moment elsewhere is forgiven.
- **At the goal:** every field asks something of the reader. For each: why now, and does the page say why? What happens after they press, how soon, from whom?
- **After:** the thank-you page, the first email, the first use. Here they decide whether they were right.
- **Off the path:** back from an error, an empty result, "not now". Leaving without a slammed door is what brings people back.
- **The last screen** answers the first one: the trouble named at the top is gone at the bottom, in the same words.

Walk it as each of the three readers. Most pages work for the wanted reader; the burnt one shows what is missing.

Then take the way to the goal once more, action by action, with [path.md](path.md).

## 4. Line by line

On the pages on the way to the goal, check every line with `lines.md`, including the small ones: under the button, in the form, in the error. On the other pages, check the first screen, the headlines and the last screen.

## 5. One name for one thing

Keep the list as you read, and give it with the findings:

| Thing | Names found | Keep | Why this one |
| --- | --- | --- | --- |

Look at the product, the person who buys, the person who uses, the trial, the main action, and states such as "sent" or "live". Two faults: one thing with several names, and one name for two things (is "your team" the buyer's or the customer's?). Keep the word the readers use, not the one the company uses. Then use it everywhere, also in the button, the error and the email.

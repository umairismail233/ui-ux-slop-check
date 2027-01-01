# The words of a post

For a picture with words, an ad, a caption, a headline: writing them and judging them. Long texts go through [lines.md](lines.md).

## 1. What a script can see

```bash
node "${CLAUDE_SKILL_DIR}/scripts/words.mjs" --text "Your headline" --post
node "${CLAUDE_SKILL_DIR}/scripts/words.mjs" post.html --post      # or caption.txt
```

It names, line by line: words of any company, praise, "not X but Y", a run-up, a lesson at the end, threes for the rhythm, pressure, claims without proof, a next step that says nothing, a text in which nothing can be checked. English only, and only places to look at. No finding does not mean good: an empty text can be clean.

## 2. What only a reader can see

Ten questions. Answer with the words themselves; no words to quote, then the answer is No.

| | Question | No means |
| --- | --- | --- |
| 1 | After two seconds: what is offered, by whom? | put the plain line back under the headline |
| 2 | Could a rival, or another trade, print it? | start from the reader's minute or a detail only you know |
| 3 | Is it about the reader's day, not about how good you are? | turn the sentence round: who is standing where, with what in the hand |
| 4 | Do picture and words each say **half**? Cover one, then the other | they say the same: change one of them |
| 5 | Is it **one** step from the words to the offer? | write the steps with arrows; more than one: another idea |
| 6 | Does it stop in time? | cut the line that explains the joke or sums up |
| 7 | Is every fact there, exact, once? Who, what, when, where, how much, and its condition | add it, or write `[NEED: …]` |
| 8 | Does the next step say what happens? | "Call 555 0142", "Come by, no appointment" |
| 9 | Does the page or person behind it keep the same promise, in the same words? | change one of the two |
| 10 | Whom does it hurt or leave out? An accident, an illness, a body, an origin, a pun that only insiders get | another idea |

**Verdict:** 1, 7 or 10 is No: not ready. 2 to 6: three or more No means start again, do not polish. Say the verdict first, then the one line to change, and give the new line.

Read it aloud to the end. Where you hear an advertiser, a person stops reading.

## 3. Write the headline three ways

**Is it a repair?** Then the old headline is the first candidate, and often the best: "Locked out?" needs no new idea. Change it only when yours says the same thing more strongly, and show the user both.

One of each, then choose by where the reader is:

| Kind | Example, a locksmith | Take it when |
| --- | --- | --- |
| **plain** | "Locked out? We open your door, day or night." | they are searching, in a hurry, or in trouble and need the number |
| **their minute** | "You only took the bins out." | they scroll, and know the trouble |
| **two halves** | "There it is." (the key, seen through the keyhole) | there is a picture that says the other half |

The freer the headline, the plainer the line under it. How to find the two halves: five questions in `post-idea.md` of the skill `ui-check`, in short: what has the same shape, what is before their eyes at that minute, how does it sound, which word has a second meaning, which date or number already means something.

On the picture 2 to 8 words large, and the facts. Everything else goes into the caption, and the caption does not repeat the picture.

## Where this comes from

`words.mjs` was tried on 56 weak examples that **other** people had written into their own skills, with their repaired versions beside them: our older list of words saw 2 of them, this one 35. On the 56 repaired ones and on 19 headlines of loved products and posts it accused none. 26 of the 56 were kept aside while the first rules were written: there it saw 10, and 13 after three general habits were added. So it misses many, mostly in long texts.

Learned from, in our own words: [marketing-os](https://github.com/Yuzzyuk/marketing-os), [copyskills](https://github.com/srstomp/copyskills), [boring-marketing-skills](https://github.com/boringmarketer/boring-marketing-skills) (facts first, the same promise on both sides), [social-media-skills](https://github.com/social-media-skills/skills) (many beginnings, true before strong), [xiaoma-durex-copywriter](https://github.com/crawfordxx/xiaoma-durex-copywriter) (two meanings, one step), [marketingskills](https://github.com/coreyhaines31/marketingskills), and the skill humanizer.

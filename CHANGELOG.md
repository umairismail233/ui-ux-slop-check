# Changelog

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

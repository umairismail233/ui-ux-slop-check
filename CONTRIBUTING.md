# Help the skills catch more

**You found slop they miss.** [Open an issue](https://github.com/umairismail233/ui-ux-slop-check/issues/new?template=missed-slop.yml) with a small HTML page or a picture, and say what is wrong with it. Do not send private pages.

**You want to change something.** Keep it small, one idea for each pull request.

1. A new check needs its fault on the `bad` page in the script's `fixtures` folder. The `good` page has to stay without alarms.
2. Run both tests:
   ```bash
   node plugins/ui-check/skills/ui-check/scripts/measure.mjs --self-test
   node plugins/ux-check/skills/ux-check/scripts/walk.mjs --self-test
   ```
3. Plain words, short sentences, no invented numbers. A claim about people needs its source in `evidence.md`.
4. The scripts have no dependencies. Please keep it that way.

`browser.mjs` in ux-check is the browser part of ui-check's `measure.mjs`. A repair in one belongs in both.

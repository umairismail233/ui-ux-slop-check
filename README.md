<h1 align="center">ui-ux-slop-check: teach your AI agent to avoid AI slop</h1>

<p align="center"><img src="assets/ai-slop-before-after.png" width="100%" alt="The same café rota page twice. Left: a purple gradient AI slop landing page with 17 things to fix. Right: the page after ui-check and ux-check with 0 to fix."></p>

<p align="center">
<a href="https://github.com/umairismail233/ui-ux-slop-check/actions/workflows/test.yml"><img src="https://github.com/umairismail233/ui-ux-slop-check/actions/workflows/test.yml/badge.svg" alt="Tests on Windows, macOS and Linux"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-c6f24e?labelColor=111418" alt="MIT licence"></a>
<a href="https://github.com/umairismail233/ui-ux-slop-check/releases"><img src="https://img.shields.io/github/v/release/umairismail233/ui-ux-slop-check?label=release&color=c6f24e&labelColor=111418" alt="Latest release"></a>
</p>

**ui-ux-slop-check is two free [Agent Skills](https://agentskills.io) for Claude Code, Cursor, Codex and other coding agents.** `ui-check` opens your page in a real browser, measures it and fixes what looks wrong. `ux-check` reads it as a tired visitor would and rewrites the lines that lose them.

An agent writes the page, says "done", and often never opens it. You are the one who finds the uneven cards, the text that cannot be read on a phone, and the headline that could belong to any company. These two skills make the agent look first.

## Install

**Claude Code**

```text
/plugin marketplace add umairismail233/ui-ux-slop-check
/plugin install ui-check@ui-ux-slop-check
/plugin install ux-check@ui-ux-slop-check
```

**Cursor, Codex, OpenCode and other agents**, with the [skills](https://github.com/vercel-labs/skills) command:

```bash
npx skills add umairismail233/ui-ux-slop-check
```

You need Node 22 or newer, and Chrome or Edge. The scripts install nothing else.

Then say what you want in your own words:

| Say | What happens |
| --- | --- |
| "Check the UI of this page" | measures it on a phone and a laptop, fixes it, measures again |
| "Check it on all devices" | seven screens, from a small phone to a large monitor, then with movement and without scripts |
| "Make it look like a brand" | looks whether you have one; if not, draws three directions with your own words, says what each one is, and asks you |
| "Make it premium" | finds the one idea of the page first, and takes a library last |
| "Will this confuse people?" | tells back what a newcomer understands from the first screen, and repairs what is missing |
| "Why does nobody press the button?" | walks from the first screen to the button and names the place where people stop |
| "Write a landing page for this" | asks for the facts, then writes three different beginnings |
| "Which colours and font fit us?" | shows palettes and fonts that fit, with readable text checked |
| "Make a LinkedIn post about this" | finds the idea first, draws it at the right size, and measures it before you see it |
| "Take the AI look out of this flyer" | keeps your name, logo, photos and facts, and repairs the layout |
| "Check the words of this post" | lists the lines any company could have written, and the claims without a source |

## What is AI slop?

Merriam-Webster made "slop" its [word of the year 2025](https://www.merriam-webster.com/wordplay/word-of-the-year): "digital content of low quality that is produced usually in quantity by means of artificial intelligence."

On a web page you know it when you see it:

| The sign | Who catches it |
| --- | --- |
| Cards of different heights, labels off centre, more space on one side | `ui-check` measures it |
| Grey text on purple, letters of 10 px, buttons too small for a thumb | `ui-check` measures it |
| A page that slides sideways on a phone | `ui-check` measures it |
| A look that ignores your own colours, fonts and components | `ui-check` learns your theme first |
| "Unlock the future of seamless…" | `ux-check` asks: would it still fit a competitor? |
| "Trusted by 10,000+ teams" on day one | `ux-check` asks: says who? No proof, no claim |
| "Get Started", and no word about what comes next | `ux-check` reads the button as a promise |

## See it work

We made a page with the usual faults for an invented product. Then we followed the two skills, with the same brief and the same name. On a phone and a laptop together, the first page has 17 things to fix and the second has none. [Open both pages](examples) and run the check yourself.

<img src="assets/ai-slop-on-a-phone.png" width="100%" alt="The two pages on a phone. Before: 10 to fix, the page scrolls sideways by 330 pixels. After: 0 to fix, same name and same product.">

This is what `ui-check` tells the agent about the first page (shortened):

```text
examples/slop/index.html at 390px: 10 to fix, 8 to look at
  [fix] edge: the page scrolls sideways by 330px
  [fix] even rows: boxes in one row have different heights: 306, 486, 249px
  [fix] balance: label is not in the middle: 11px above, 16px below   "Learn More"
  [fix] text size: text is too small to read (3 times)                10px, 11px, 11px
  [fix] contrast: text is hard to read on its ground (15 times)       1.6, needs 4.5: footer
  [fix] fonts: a field or button has the browser's own font (2 times)
  [fix] names: a control without a name for screen readers
  [look] generated look: habits of pages nobody designed (7 times)

examples/fixed/index.html at 390px: 0 to fix, 0 to look at
```

And this is the report `ux-check` makes: what to change first, and where the reader starts to leave.

<img src="assets/ux-check-report.png" width="100%" alt="A ux-check report: the goal, the reader, three lines to change first with old and new words, and a curve of how the reader feels at each step.">

## We measured 20 home pages people love

"I don't love it" is hard to tell an agent. So we opened 20 home pages that won a design award, a public vote or a hand rating, or that designers name often, and measured what they share.

<img src="assets/what-loved-pages-share.png" width="100%" alt="Three dot charts of 20 well-loved home pages on a laptop. Words on the first screen: the middle page has 48, our slop example 105. Text sizes on the first screen: middle 5, slop example 9. Strong colour on the first screen: middle 3 percent, slop example 42 percent.">

| On the first screen, laptop | 20 loved pages, the middle one | Our slop example |
| --- | --- | --- |
| Words, menu included | **48** | 105 |
| Text sizes | **5** | 9 |
| Strong colour | **3%** | 42% |
| Words in the headline | **5** | 7 |

On 11 of the 20, you see the real product at once: a true screen or a true object, not a drawing of an idea.

`ui-check --feel` puts your page next to these numbers. When you say "it's boring" or "it looks cheap", the skill has a list of what that usually means and what to change. It is a hint, not a law: a page can fit every number and still be dull. [How we measured, all pages, all values](research).

## No brand yet? It asks before it paints

A palette makes a page coloured. A brand makes it recognised. So before a new design, `ui-check` looks for five signs of a brand: a drawn logo, a typeface, a colour, an icon in the tab, a picture when shared.

- **You have a brand:** it stays exactly as it is.
- **You don't:** you get one picture, your page today and three directions made from your own name and headline. You pick A, B, C, or keep it as it is. Nothing changes before you answer.

<img src="assets/three-brand-directions.png" width="100%" alt="A sample picture for the invented product Rotabean. On top the page today, without a logo. Below, three brand directions, each with logo, first screen, post, app icon and colours: the lit window in black and yellow, one bean short in green and coral, the empty name tag in pink and burgundy.">

We tried the gate on the 20 loved home pages above: it found a brand on all 20. It sees that a brand is there, not whether it is a good one, and it is no trademark check.

## Premium starts with an idea, not a library

On about half of those 20 pages we found no animation library in the code. What they share is one idea, one good typeface and something real on the first screen. So the skill looks for the idea first. Here it was in the headline: every filled shift is a lit window, and one is dark.

<img src="assets/premium-night-to-morning.png" width="100%" alt="Three screens of the same page. Thursday night: a dark page with lit yellow windows for each shift and one empty. While scrolling, the empty window lights up. At the end the page turns yellow like the morning, with the form.">

[The page](examples/brand) uses no library. The skill brings six open-licence fonts, five ready scenes, and a list of 12 libraries with licence, size, and when not to use them: [premium.md](plugins/ui-check/skills/ui-check/references/premium.md).

## Take the AI look out of a post

Three letter colours, a ribbon, a star, an icon before every line: that is what image tools make. `ui-check` takes it out and keeps your post: the same headline, photo, colours and facts.

<img src="assets/post-repair-before-after.jpg" width="100%" alt="Three flyers for invented shops, before and after. Before: outlined letters in several colours, ribbons, starbursts, icons and sparkles. After: the same headlines Breakfast from 4 am, Flat tyre? and Locked out?, the same croissant, bicycle and padlock, the same colours, without the clutter.">

We made the three old flyers ourselves, with the habits we counted on 24 real ones. [Open and measure them](examples/repair). Starting from nothing? Then the skill looks for an idea first: [five new posts](examples/posts).

```bash
npx -y github:umairismail233/ui-ux-slop-check ui --post portrait --before old-flyer.png new-flyer.html
npx -y github:umairismail233/ui-ux-slop-check words post.txt
```

`--before` says no when the repair became another post, or an empty one.

**Tested against designers.** We held our numbers against the votes of ten designers on 643 AI-made pictures. They preferred the picture with more to see, and the emptier one in only 41 of 100 clear cases. Our old advice was wrong, so we changed it. No number reached more than 62%: the check finds faults, and whether a post is good stays with you. [All sources, what each one changed, and how to count it again](research/posts.md).

## The two skills

### ui-check gives the agent eyes

- **Measures in a real browser**, on a phone and a laptop, or on seven screens with `--devices`: contrast, text size, line height, tap size, equal cards, symmetry, centred labels, sideways scrolling, missing names, words cut in two, bars that cover a phone, things that jump while loading. Text on a photo or a gradient is measured by its pixels.
- **Knows the generated look:** purple gradients, emoji as icons, three equal cards. One can be a choice; several together get reported.
- **Compares the feel** with pages people love, before you have to say that something is missing.
- **Learns your theme** before it changes anything, and can write a `DESIGN.md` when you have none.
- **Colours and fonts:** 1,200 palettes in one offline page, every text pair at 4.5 contrast or better, and font pairs chosen by feeling and easy reading.
- **Social pictures** for LinkedIn, Instagram, X, YouTube, Pinterest and link previews, at the right size.

### ux-check gives the agent a reader

- **Asks first: is it clear?** What is this, is it for me, what do I get, what do I press, what happens then? Each answer needs words on the page. Confused people do not ask, they leave.
- **Finds what stops the decision:** options nobody can compare, letters nobody explained, three names for one page, a button that hides the next step.
- **Walks the site** from the first screen to your goal and says what the way costs: clicks, questions, typing.
- **Checks the way on a phone:** the right keyboard for each field, what the phone may fill in by itself, the main button on the first screen of a small one.
- **Names the feeling at every step**, with its cause on the page and the smallest change that helps.
- **Writes copy from an empty page:** facts first, then the reader's questions, then three beginnings that go in different directions.
- **Never invents proof.** A missing fact is written as `[NEED: price after the pilot]` and comes back to you.
- **Counts the weak lines:** claims without a source, notes to the writer that ended up on the page, the same thing said twice, words that fit any company, false hurry, buttons that say nothing.
- **Notices what got lost:** `--compare` lists every name, price, number, link and sentence that a new version dropped or changed.
- **Shows its sources.** What research supports, and what it does not, is in [evidence.md](plugins/ux-check/skills/ux-check/references/evidence.md).

Both keep what is yours: your name, logo, prices and facts stay as they are.

## Strong agents judge. Others need a gate.

Some agents plan, look and decide. Others, often smaller or faster models, work through a task and say "done" when the file is saved. More advice does not help those. A gate does.

```bash
npx -y github:umairismail233/ui-ux-slop-check ui --strict page.html
npx -y github:umairismail233/ui-ux-slop-check ux --strict page.html
```

```text
RESULT: FAIL. 9 kinds of fault left. Do these 3 now, in this order.

TASK 1: edge (at 390px)
  Wrong: the page scrolls sideways by 330px
  Where: div.card "Smart Insights"
  Do:    Find the element named here that is wider than the screen. Give it max-width: 100% ...

The work is not done before it prints RESULT: PASS.
```

- **Three tasks at a time**, each with the place and what to do. Nothing to judge.
- **It sees what a quick look misses:** the half of a table that a phone hides, a button in another font, one word left alone under a heading.
- **A ready base:** one [CSS file and one page](plugins/ui-check/skills/ui-check/assets/starter) with sizes, spaces, buttons and fields already decided, in five looks.

  <img src="assets/starter-looks.png" width="100%" alt="The same example page in four looks: yellow, light blue, coral and dark. Each has a large headline, one button and a table with one marked place.">

- **One task in each message:** [ready messages](plugins/ui-check/skills/ui-check/references/simple-agents.md) to copy. The base goes first and the gate last; below is why.
- **A lock:** the command ends with an error until it passes, so a commit or a build can refuse the page.

**One agent, four tries, the same invented product:**

<img src="assets/one-agent-four-tries.png" width="100%" alt="Four first screens made by the same agent. One, no skill: beige page. Two, the checks at the end: nearly the same page. Three, from a plain base: clean and dull. Four, from the new base with a clear brief: yellow page, the headline Thursday night and Saturday still has no barista, and the rota with the empty place.">

With the checks only at the end, it changed 4 of 365 lines. From the new base, with the look, the headline and the picture named in the brief, it made the fourth page, and both checks passed. We wrote that headline; the agent built the page. It is one test, not a benchmark.

Works with any agent that can run a command, without installing the skill. Messages to copy, and four lines for `AGENTS.md`: [simple-agents.md](plugins/ui-check/skills/ui-check/references/simple-agents.md).

## What they do not do

- They do not know your users. `ux-check` predicts; it ends with a short test you can do with five real people.
- They do not replace taste. The script finds a gap that is 5 px off and a page that is too loud. The ideas come from your agent, and the choice is yours.
- They do not hold a real phone. Chrome plays the devices; look at your page once on a real iPhone before a launch.
- They do not click, type or send forms on your page.
- A page the script could not open is reported as "not checked", never as fine.

## Questions

### How do I stop Claude Code from making pages that look AI-generated?

Give it a way to see the result and a rule to look before it says "done". Install `ui-check` and add this line to your `CLAUDE.md` or `AGENTS.md`:

```text
After every change to something people look at, run ui-check and fix what it finds before you show it.
```

### What is the difference between ui-check and ux-check?

`ui-check` is about how a page looks: spacing, contrast, balance, theme. `ux-check` is about what a page does to the reader: is it clear, is it believed, do they go on. Use `ux-check` first for the words, then `ui-check` for the look.

### Do the skills work with Cursor, Codex and other agents?

They are plain `SKILL.md` folders with Node scripts, so any agent that reads Agent Skills and can run a command can use them. An agent without skills can still run the two `--strict` commands above. We built and tested them in Claude Code, not yet with every model. If something does not work in your agent, [tell us](https://github.com/umairismail233/ui-ux-slop-check/issues).

### Does my page leave my computer?

The scripts open it in your own Chrome or Edge, with an empty profile, and write the pictures to a folder on your disk. They have no server and no tracking. Your agent then reads the pictures, as it reads your code.

### Can I check a page behind a sign-in?

Yes, with a test account. Put its cookie in `UI_CHECK_COOKIE` or `UX_CHECK_COOKIE`. The skills are told never to ask for a password.

### Is it free for commercial work?

Yes. MIT licence, for private and commercial projects.

## Your agent has a guide now. Do your users?

A clean page brings people in. Then they sign in to your web app, and the next question is: where do I click?

**[Adoption Coach](https://adoptioncoach.online/?from=social)** is from the same maker. It shows people what to do inside your web app, step by step: tours, tips and checklists, on your own screens. Your developer adds one line; your team makes the guides without code. It never reads what your users type. It is in Beta, with a free pilot.

**[See how it works →](https://adoptioncoach.online/?from=social)**

## Tests

Each script has pages with planted faults and a clean page. It has to find every fault and give no false alarm. The tests run on Windows, macOS and Linux for every change.

```bash
node plugins/ui-check/skills/ui-check/scripts/measure.mjs --self-test
node plugins/ux-check/skills/ux-check/scripts/walk.mjs --self-test
node plugins/ux-check/skills/ux-check/scripts/words.mjs --self-test
```

Found slop that they miss? [Send the page or a picture](https://github.com/umairismail233/ui-ux-slop-check/issues/new?template=missed-slop.yml). It can become the next planted fault. More in [CONTRIBUTING.md](CONTRIBUTING.md).

## Thanks

The scripts are our own. Parts of the method come from these MIT-licensed skills, read whole and written again in our words:

| Skill | From | Taken |
| --- | --- | --- |
| ui-check | [vercel-labs/web-interface-guidelines](https://github.com/vercel-labs/web-interface-guidelines) | interface rules |
| ui-check | [emilkowalski/skills](https://github.com/emilkowalski/skills) | worst-case data, things that jump |
| ui-check | [crawfordxx/xiaoma-durex-copywriter](https://github.com/crawfordxx/xiaoma-durex-copywriter) | two meanings, one step from picture to offer |
| ui-check | [mankidev/antialgorithm](https://github.com/mankidev/antialgorithm) | name the usual answer and leave it |
| ui-check | [victorzhang016-code/victor-design](https://github.com/victorzhang016-code/victor-design) | one way of making, chosen from the subject |
| ux-check | [aniusch/human-interfaces](https://github.com/aniusch/human-interfaces) | four questions at every action |
| ux-check | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | so what, says who, ideas for copywriting |
| ux-check | [Trystan-SA/product-engineer-skills](https://github.com/Trystan-SA/product-engineer-skills) | what the way to the goal costs |
| ux-check | [45ck/hci-review-skill](https://github.com/45ck/hci-review-skill) | when it goes wrong, one name for one thing |
| ux-check | [cuellarfr/design-skills](https://github.com/cuellarfr/design-skills) | what people expected at each step |
| ux-check | [yaxeen/storytelling-skills](https://github.com/yaxeen/storytelling-skills) | one promise from picture to page |
| ux-check | [crawfordxx/xiaoma-durex-copywriter](https://github.com/crawfordxx/xiaoma-durex-copywriter) | the headline that says half |
| ux-check | [Yuzzyuk/marketing-os](https://github.com/Yuzzyuk/marketing-os) | picture, headline and line under it each say something else |
| ux-check | [srstomp/copyskills](https://github.com/srstomp/copyskills) | a verdict first, a new line for each weak one |
| ux-check | [boringmarketer/boring-marketing-skills](https://github.com/boringmarketer/boring-marketing-skills) | the same promise on both sides of the link |
| ux-check | [social-media-skills/skills](https://github.com/social-media-skills/skills) | several beginnings, true before strong |

The exact versions are in [NOTICE.md](NOTICE.md), the licence texts in each skill's `licenses` folder. These projects did not take part in this one.

Made by [Umair Ismail](https://umairismail.online), who builds [Adoption Coach](https://adoptioncoach.online/?from=social). [MIT licence](LICENSE).

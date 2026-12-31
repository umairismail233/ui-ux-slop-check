# The feel: "it is correct, but I don't love it"

Read this for a new page or a redesign, and whenever the user says something about how it feels. Every measurement can be right and the page can still be dull. This file gives you eyes: pages that people really rated highly, what they do alike, and what to change for each vague complaint.

**The user must not have to say it.** Do the comparison below before you show the screen. If you would have to defend a part, repair it first.

## Compare before showing

1. Pick **two or three references** from the list below that do the same job as your page: same kind of visitor, same kind of thing to show. One of them may look nothing like yours.
2. Photograph them and yours the same way, and open the pictures one after the other:

   ```bash
   node "<skill folder>/scripts/measure.mjs" --shots 2 --only fix <reference url> [<second reference>]
   node "<skill folder>/scripts/measure.mjs" --feel <your page>
   ```

   A reference that shows a robot check, a cookie wall or an empty page: take the next one. Never try to get round it.
3. Write down for yours and for theirs, from the pictures: what the eye lands on first; what one thing I now know; what I can press; what is real on it; what I would remember tomorrow.
4. Find the **one** row where yours is weakest, and repair that. Then look again. Three rounds at most.

**Take the principle, never the look.** Not their colours, words, pictures, or layout piece by piece. "Their product is on the first screen, ours is a drawing of nothing" is a lesson. "Dark with a purple glow like theirs" is a copy, and the user's own theme wins.

## The list

20 home pages, opened and measured on 31 December 2026. They are here because of an award, a public vote or a hand rating, not because of our taste. The app awards are for the app, so for its site they are a hint. Pages change: look at them as they are today.

| Site | Why it is here | Look at it for |
| --- | --- | --- |
| [duolingo.com](https://www.duolingo.com) | Apple Design Award 2023, delight | almost nothing on the page, and still a character |
| [flighty.com](https://flighty.com) | Apple Design Award 2023, interaction | a headline that takes the traveller's side |
| [headspace.com](https://www.headspace.com) | Apple Design Award 2023, social impact | a mood made with colour and one drawing style |
| [gentler.app](https://gentler.app) | Apple Design Award 2024, social impact | the product in the hand of the person who uses it |
| [crouton.app](https://crouton.app) | Apple Design Award 2024, interaction | the plainest layout there is, and it works |
| [speechify.com](https://www.speechify.com) | Apple Design Award 2025, inclusivity | the product can be tried on the first screen |
| [watchduty.org](https://www.watchduty.org) | Apple Design Award 2025, social impact | calm for people in an alarming moment |
| [procreate.com](https://procreate.com) | Apple Design Award 2022, inclusivity | the customer's work is the picture |
| [getslopes.com](https://getslopes.com) | Apple Design Award 2022, interaction | the place where it is used, as the ground |
| [halide.cam](https://halide.cam) | Apple Design Award 2022, visuals | one dramatic object, nearly no colour |
| [culturedcode.com/things](https://culturedcode.com/things/) | Apple Design Award 2017 | confidence: an icon, a name, one sentence |
| [affinity.studio](https://www.affinity.studio) | Webby People's Voice 2026, visual design | a lively page that still has one centre |
| [gov.uk](https://www.gov.uk) | Design of the Year 2013, Design Museum | the task first: a search box, plain words |
| [target.com](https://www.target.com) | Baymard top 1% 2026, by hand on 500+ points | a crowded shop kept in order |
| [vzug.com](https://www.vzug.com/ch/en) | Baymard top 1% 2026, design and interaction | luxury through quiet |
| [linear.app](https://linear.app), [stripe.com](https://stripe.com), [notion.com](https://www.notion.com), [raycast.com](https://www.raycast.com), [vercel.com](https://vercel.com) | named again and again by designers (no vote or award behind it) | real product on show, strict order, one accent |

Sources: Apple Design Awards [2022](https://developer.apple.com/design/awards/2022/), [2023](https://developer.apple.com/design/awards/2023/), [2024](https://developer.apple.com/design/awards/2024/), [2025](https://developer.apple.com/design/awards/2025/), [2017](https://9to5mac.com/2017/06/07/2017-apple-design-award-winners/); [Webby](https://winners.webbyawards.com/winners/websites-and-mobile-sites/features-design/best-visual-design-function); [Design of the Year](https://www.gov.uk/government/news/govuk-wins-design-of-the-year-2013); [Baymard](https://baymard.com/blog/ux-awards-2026).

## What they do alike

- **One short headline.** The middle one has 5 to 6 words. On a laptop it is about 3.4 times the size of the running text, on a phone 2.2 times.
- **Few words.** About 50 on the whole first screen, menu included.
- **Few text sizes.** 5 on the first screen; more than 7 or 8 is rare.
- **Colour is rare.** Strong colour covers about 3% of the first screen on a laptop, 9% on a phone. Where there is more, it is one plane of one colour.
- **The real thing is there.** On 11 of the 20, the product itself can be seen on the first screen: a true screen, a true object. Not a drawing of an idea.
- **One idea is theirs alone:** a character, a place, a light, a voice. The rest is ordinary on purpose.

The last two lines were counted by eye. Research says the same about the ordinary part: in [a study with 17 to 50 milliseconds of looking](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/), people found pages that are simple **and** look like others of their kind the most beautiful. So: familiar structure, one surprise.

`--feel` prints where your page lies outside the range of these pages (`loved.json`). It is a hint in one direction: a page outside it is often too loud or too full; a page inside it can still be dull. The ranges are for pages that **introduce** something. Not for a dashboard, form, table, article or shop list; there, the user's accepted screens are the reference.

## What they say, what it usually is

Do not answer a vague complaint with a new colour. Find the cause on the picture, name it in one line, repair it, look again.

| They say | Usual cause | Do |
| --- | --- | --- |
| "It's boring", "no fun", "maza nahi aa raha" | everything has the same weight; nothing real; no idea of its own | make one thing clearly bigger and the rest quieter; put the real product or a real moment there; one surprise, used once |
| "I don't feel anything", "feel nahi aa rahi" | it talks about the product, not about the person's moment | picture and headline from that moment (`ux-check:ux-check` when it is installed) |
| "It looks cheap" | many colours, sizes and corner shapes; stretched pictures; tight space | one accent, 4 to 5 text sizes, one corner size, twice the space around groups, better pictures or none |
| "It looks like AI made it" | several habits at once | [generated-look.md](generated-look.md) |
| "Too much", "I'm lost" | several things call at the same volume | one main action; cut words by half; move the rest down or behind a press |
| "It's empty" | space without order: things float | bring what belongs together closer, line up the edges, make the main thing larger |
| "Something is off" | small slips: edges 3 px apart, uneven gaps, optical centre | steps 2 and 3 of `SKILL.md`; icons and arrows centred by eye, not only by box |
| "Not premium" | loud: strong colours, heavy shadows, big words about itself; or no idea of its own | [premium.md](premium.md): one idea, a typeface with a voice, one very good picture, exact spacing |
| "Not modern" | old habits: borders round everything, tiny grey text, centred long texts | space instead of lines, 16 px and more, left-aligned running text |
| "Childish" | bright colours together, round everything, toys on a serious subject | one of them at most; calm the rest |
| "It doesn't fit together" | parts from different days | one icon style, one picture style, one way for cards; from the tokens |
| "Make it pop" | the important thing is not first | quieten the neighbours before you make it louder |

Said twice about the same screen? Then the direction is wrong, not a detail. Stop polishing: show **two different directions** next to each other, each with one sentence on the feeling it aims for, and let the user point. Write what they chose, and why, into the project's `DESIGN.md`, so that it is never asked again.

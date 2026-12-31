# Premium: a page that looks as if a senior designer made it

Read this when the user says "premium", "world class", "top designer", "wow", or when a page that introduces something is correct and forgettable. Not for a form, a table, a dashboard or settings: there, premium means exact and quiet, and steps 1 to 5 of `SKILL.md` are enough.

**No library makes a page premium.** On about half of the 20 loved pages in [feel.md](feel.md) we found no animation library at all (searched in their code on 1 January 2027, so roughly). What they share is one idea, one good typeface, something real on the first screen, and the courage to leave the rest out.

## 1. Find the one idea

No brand yet? Then start with [brand.md](brand.md): the idea of the brand and the idea of the page are the same one.

Write this sentence before any CSS: **"Tomorrow they will remember the page where ___."** One idea, theirs alone. If the sentence fits a competitor, look again.

Where to look, in this order:

1. **The moment in the headline.** "Thursday night, and Saturday still has no barista": the page begins at night, every filled shift is a lit window, one window is dark. At the end it lights up, and the page turns to morning. The idea was in the words.
2. **The material of the product:** paper, bread, a timetable, sound, a map, a receipt.
3. **One detail, very large:** the one cell, button or number that everything is about.
4. **What changes:** the thing before, the thing after.

Then test it: does it still work as a still picture, without colour names and without explaining it? Is it true for this product? Then everything else on the page becomes quiet so that it can be heard.

An effect is not an idea. Particles, glass, a glow behind the headline, a tilted card, a 3D shape that means nothing: they fit every page, so they say nothing about this one.

## 2. The six decisions that people feel as "expensive"

| | Usual | Senior |
| --- | --- | --- |
| Typeface | the default sans | one headline face with a voice, one quiet face for text ([fonts.md](fonts.md)); large, tight (-0.02 to -0.04em), line height about 1 |
| Size | everything medium | one thing far larger than the rest; the rest smaller than you dare, never under 14 px |
| Space | the same everywhere | tight inside a group, two to four times that around it |
| Colour | five accents | one ground, one ink, one accent that means one thing |
| Picture | a drawing of nothing | the real screen, object, place or person, large and sharp. No good picture? Use type and the product itself. Never a stretched, stock or invented one |
| Movement | everything fades in | one scene that explains, the rest stands still |

And the small ones nobody names and everybody feels: figures of equal width in tables, a pressed state on the button, a focus ring in the page's own colour, `theme-color` on the phone, a text selection in the right colour, icons centred by eye, no single word on a last line, pictures that do not jump in.

## 3. Movement: one scene

Choose at most **one** scene. `assets/starter/scenes.css` and `scenes.js` have five, made without a library (about 2 KB of script). All of them can be read without the script and stand still for people who ask for less movement.

| Scene | Use it when | How |
| --- | --- | --- |
| `arrive` | always allowed beside another one: the first screen comes in once | class `arrive` on `.stack` |
| `moment` | one thing gets solved: an empty place is filled, a wrong number is corrected | `data-then="Asked\|Priya"` on the marked cell |
| `story` | two to four steps that change one picture; it may move closer to the detail | `<ol class="story">`, shown in the file |
| `open` | the ground changes: night to morning, problem to rest | class `open` on the last section |
| `compare` | before and after say it all, as two pictures of the same size (not two texts) | `<div class="compare">` with a range field |

The rules, also measured:

- `transform`, `opacity` and `clip-path` only. 150 to 300 ms for a reaction, up to 1 second for a scene, never a wait before someone can read or press.
- Nothing runs without end on the first screen, or it can be stopped.
- The text is visible in the CSS. Only the script may hide it, and only just before it moves it.
- Never take over the scroll wheel. Never a loading screen.
- `prefers-reduced-motion: reduce` shows the finished state.

## 4. Libraries: only when the scene needs one

Take none first: CSS transitions, `@keyframes`, `animation-timeline: view()` and the View Transitions API do most of it. One library on a page, installed in the project (not from a foreign server), loaded when its part comes near. Licence and size read from npm on 1 January 2027, packed (gzip), whole file; look again before you use one.

| For | Library | Licence | About | Not when |
| --- | --- | --- | --- | --- |
| movement of React components, lists, layout | `motion` | MIT | 70 KB, less when only parts are imported | the page has no React and one effect |
| long scenes tied to scrolling, drawing lines, split text | `gsap` with ScrollTrigger | its own free licence, not open source | 28 + 18 KB | the project is a tool in which people build animations without code: the licence forbids tools that compete with Webflow's |
| small scenes on a plain page | `animejs` | MIT | small, by parts | CSS can do it |
| lists that grow and shrink | `@formkit/auto-animate` | MIT | 4 KB | you need control of each step |
| carousel | `embla-carousel` | MIT | 7 KB | three things fit side by side |
| calm scrolling | `lenis` | MIT | 7 KB | nearly always: people know their own scroll wheel. Only for a scene that needs it |
| a drawn character that reacts | `@rive-app/canvas` | MIT | 157 KB and more | nobody has drawn one |
| a drawn loop | `lottie-web` (light) | MIT | 46 KB | an SVG or a short video does it |
| a real 3D object | `three` | MIT | 195 KB | the thing is not three-dimensional |
| a small effect on the graphics card | `ogl` | Unlicense | less than three | it is only decoration |
| icons | `lucide-static`, `@phosphor-icons/web` | ISC, MIT | one file for each icon | two sets on one page |

A Lottie or Rive file and a photo have a licence of their own; check each. Ready components from the web come with somebody else's look: take the mechanics, not the look.

**Budget for a phone:** under 1.5 MB for everything, under 150 KB of script on a page that only introduces something. The check speaks up from 3 MB and 800 KB.

## 5. Take away

Look at the finished page and remove, one after the other: the second accent, the second effect, the label over the headline, the line that says the same again, the border that only separates what space already separates. Stop when something is missing, and put that one back.

## 6. Prove it

```bash
node "<skill folder>/scripts/measure.mjs" --devices --shots 4 <page>
node "<skill folder>/scripts/measure.mjs" --feel <page>
```

Open the pictures of the small phone, the phone on its side and the large screen as well; that is where a scene breaks. `--feel` may point at a page that is quieter or bolder than the loved ones: have a reason, or change it. Movement cannot be judged on a still: scroll through it once yourself or take pictures one second apart.

Show the user the first screen and the scene, and say the sentence from step 1. If they do not see it without the explanation, the idea was not on the page.

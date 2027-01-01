# The generated picture

For a flyer, invitation, notice, infographic, menu, brochure or greeting card that looks as if ChatGPT, Gemini or another image tool made it. Also for making a new one, so that it does not become that.

**The aim is a picture that works better, not one that is empty.** A post has to stop a thumb and bring somebody to act. Take out what makes it look machine-made and **keep what sells: the photo, the colours, the mood, the offer.** When the owner says "that is another post", you went too far.

**A repair is not a new post.** The headline may get better words when they say the same thing more strongly. Ground, photo, colours and the place of things stay. A new idea ([post-idea.md](post-idea.md)) only when the user asks for a new post.

## What research says

| Found | So |
| --- | --- |
| On 147,963 Instagram pictures of companies, some variety of colour and light got the most likes; very little and very much got fewer. The paper is called "Simplicity is not key" ([Overgoor and others, 2022](https://news.ncsu.edu/2022/01/what-people-like-on-instagram/)) | aim for the middle, not for white space |
| Good, professional photos brought more response in every group looked at; faces helped on Twitter and not on Instagram ([Li and Xie, 2020](https://kellercenter.hankamer.baylor.edu/news/story/2021/using-images-increase-social-media-engagement)) | never take the photo out; make it larger and sharper |
| In 1,363 print ads the picture caught the eye whatever its size; text only by its size ([Pieters and Wedel, 2004](https://cir.nii.ac.jp/crid/1362825894564575360)) | one strong picture, few large words |
| In 249 ads many small details hurt the brand and the liking; a well-made composition helped both picture and brand ([Pieters, Wedel and Batra, 2010](https://research.tilburguniversity.edu/en/publications/the-stopping-power-of-advertising-measures-and-effects-of-visual-/)) | take out the small stuff, keep a layout with some tension |
| Ads with machine-made pictures got more clicks than others, but only when they did not look machine-made; strong colour saturation made them look so, large clear faces did not ([AI in disguise, 2025 draft](https://www.columbia.edu/~on2110/Papers/AI_in_disguise.pdf)) | calm the colours a little, keep them |

| Ten designers compared AI-made posts: the one with more to see was preferred in 62 of 100 clear cases, the emptier one in 41. On the question where the eye goes first, crowded ones lost ([votes counted by us](https://github.com/umairismail233/ui-ux-slop-check/blob/main/research/posts.md)) | rich in the picture, calm under the words |

These are averages over many pictures. They do not promise anything for one post: say so, and let the user test two versions.

## What gives it away

Counted by eye on 24 real machine-made flyers, cards and infographics from the web (2027-01-01). The first line is measured by the script.

| Habit | In how many | Do |
| --- | --- | --- |
| No place where the eye can rest: a quarter of the picture or less is calm | 24 | one plain area for the words, beside or under the photo |
| The headline in two or more colours | 20 | one colour; one word may have the accent |
| Three or more ribbons, brush strokes, badges or boxes around a few words | 18 | one at most, for the thing to do |
| A small icon before every line | 13 | the word itself in bold: When, Where, Price |
| A row of praises without a fact: "Great people • Great food • Great vibes" | 12 | take it out |

And, not counted: handwriting next to block letters next to a serif · hearts, stars, paws and leaves in every free corner · photo, cartoon and 3D object together · fire, glow, gold, torn paper · the same fact in several places · food, rooms and people that do not exist.

The number of colours does not give it away, and no script can say who made a picture: many good museum posters are full as well. The fault is that everything is equally loud.

## Repair one: keep, take out, make larger

1. **Measure and open it:** `node "<skill folder>/scripts/measure.mjs" flyer.png`. Read every word, the small ones too.
2. **List the facts** word for word: names, date, time, place, price, phone, address, conditions. Letters that are no letters, a logo that is nearly right: ask. Never guess a date, a price or a number.
3. **Mark every part of the old picture STAYS or CHANGES,** with its place, before you touch anything. Only what is marked CHANGES may change. These stay:
   - the **photo or the main drawing** (people, animals, food, the place)
   - the **two or three colours** it is known by
   - the **layout in one sentence**: "text left, photos right, a curve between them"
   - the **headline**: its own words, or the same promise said better. Show the user both when you change it
   - the **logo**, cut out of the picture itself when there is no file; **every photo**; one ornament that belongs to the day (the leaves of a wedding)
   - the **mood**: warm, loud, festive, serious. A comedy night stays loud
4. **Take out** the habits of the table above, every second mention and every praise without a fact.
5. **Find its plan** in [loved-posts.md](loved-posts.md): the one that is nearest to the layout it has. It shows where the weight belongs; it is no reason to build another post.
6. **Put it on sums** ([layout-math.md](layout-math.md)): the same composition, but on columns, one ladder of sizes, photos as 1/2, 1/3 or 2 : 1 : 1. This, more than taking things out, is what makes it look designed.
7. **Make larger what is left:** the photo first, then the headline, then the price or the date. The freed space goes to them, not to emptiness.
8. **Build it as HTML, measure, look** ([social-post.md](social-post.md), steps 4 and 5). **`--before <old picture>`** says whether it is still the same post: at least 60% of the old colours and 70% of the detail. Less is a fault, with `another post` or `emptied` as its name. `--post <format>` names the habits when they come back, `--strict` refuses them, and `no picture` says when only words are left.
9. **Lay old and new side by side** and compare, one question at a time; do not give marks. Is it the same post? Is every fact of step 2 there, and the word people call the thing by ("elopement weddings")? Which one is easier to read, which shows first what matters, which has the better colours, which would I stop for? The new one has to win or draw each. Then write one list of what is still worse, with its place, repair that and compare again: three rounds at most.
10. Tell the user in two lines what you took out and what you worded anew.

**The photos.** Ask for the originals: a piece cut out of the flyer is small, and the tool may have changed it. None there, or only machine-made animals, food or people? A real photo with a free licence (Openverse, Unsplash, Pexels; write down the source), or the owner's own phone. Never show stock food, rooms, products or staff as if they were those of the business: the guest will look for them. Only when no photo fits: one large drawing.

**No room for everything?** What is good to know goes into the caption or on a second page. Do not make the letters smaller.

## What carries each kind

| Kind | The reader wants | Large | Small |
| --- | --- | --- | --- |
| **Invitation, venue** | to see it, and what, when, how much | the real place or the two people | details in one column, one button |
| **Notice, job, warning** | does it concern me, what do I do | a photo of what the work is about, or the one thing to do | the details in two or three columns |
| **Infographic** | to understand one thing | one drawing in colour that carries the points: steps, layers, a path; the text stands in it | the source; the second topic on page 2 |
| **Menu, price list** | what, how much | one real photo that makes hungry | names and prices in lines, the numbers under each other |
| **Event, sale** | what, when, where | a face or the thing itself, and the date | the rest in one band |
| **Greeting** | to feel meant | a photo or drawing of these people or this day | one sentence that fits only them |
| **Brochure, several pages** | to find their part | a photo on each page, the same places for the same things | one question and its answer a page |

## When an image tool has to be used

Let it make **the picture only, never the words.** One subject, one technique, natural light, colours a little calmer than it offers, and the free space named: "A paper bag with bagels on a wooden counter, morning light from the left, the upper third plain wall. No text, no logo, no frame." Then set the words in HTML over the free part. Say that it is made with AI where the platform or the law asks for it, and never use it to show a product or a place that is for sale.

## The three ways to fail

- **Too much:** everything shouts. The table above.
- **Too little:** clean, empty, no photo, could be a form. `--before` calls it `emptied`. It happens when an agent takes out and puts nothing back. We did it ourselves in the first try of this page, and the author said: "without pictures the posts look strange". Empty space was not the fault: good posts are just as calm. Nothing stood in it.
- **Another post:** `--before` finds it by the colours; a new layout in the old colours only your eyes find. Tidy, but the logo, two photos and half of the facts are gone and the layout is new. That was our second try. The third kept the composition and everything in it, and changed only the sums. It is the one to copy.

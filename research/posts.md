# The research behind the post checks

What we read, what it changed in the skill, and what came out when we tested it. Collected on 1 and 2 January 2027.

**In short:** keep what there is to see, clear the ground under the words, stay the same post. And no script can say "this is a good post": that is why the skill has a gate for faults and a side-by-side look for everything else.

## We asked ten designers, through their votes

[TASTE](https://arxiv.org/abs/2605.20731) (Zhu and others, 2026) is a public set of AI-made posts, flyers, cards and posters. Ten professional designers compared them two by two, five for each pair. We measured 643 of the 644 pictures with the numbers our check uses and looked at 4,355 pairs: does the number point to the picture the designers preferred? 50% is a coin.

| When at least four of five designers agree | The picture with more **detail** won | The **more colourful** one won | The **calmer, emptier** one won |
| --- | --- | --- | --- |
| Which one do you prefer? (304 pairs) | **62%** (56 to 68) | **60%** (54 to 66) | **41%** (35 to 47) |
| Where does the eye go first? (248 pairs) | 44% (37 to 52) | 43% (37 to 50) | 57% (49 to 64) |
| Which has the better type? (253 pairs) | 50% (42 to 58) | 42% (35 to 50) | 51% (44 to 58) |

In brackets: the range that comes out 95 times of 100 when the prompts are drawn again.

- **We had it wrong.** Our instructions praised calm pictures, so a repair came out emptier than the post it began with. Designers preferred the emptier picture in 41 of 100 cases.
- **Full has a limit.** On the question where the eye goes first, pictures with a quarter or less of calm ground won 35% (21 to 49) of 75 pairs.
- **No number is a judge.** The best one reaches 62%. A PASS says that we found no fault. It does not say that the post is good.

We looked at many numbers at once, so small differences may be chance. The designers compared AI pictures with each other, not a flyer with its repair.

**Do it again:** [designer-votes.py](designer-votes.py) with our numbers in [designer-votes.csv](designer-votes.csv).

**The agent as a judge.** The agent that wrote this skill (Claude) chose the better one of 24 such pairs before it saw the votes: 17 right, 71%. In five of the seven misses it had taken the more crowded one. 24 pairs are few: the true share may lie anywhere between about 50 and 85%.

## When is a repair still the same post?

We had 13 repairs of four real machine-made flyers, all from our own tries: four we kept in the end, and nine we threw away because the owner of this project said "so plain" or "that is another post".

| | Old colours kept | Detail kept |
| --- | --- | --- |
| The 4 we kept | 74 to 97% | 72 to 91% |
| The 9 we threw away | 20 to 73% | 30 to 71% |
| The limit in `--before` | 60% | 70% |

Each of the nine misses at least one limit, each of the four passes both. The limits were set on these 13, so they are a starting point and no proof. The flyers belong to real businesses and are not shown here; three invented ones are in [examples/repair](../examples/repair).

## What others found, and what we did with it

| Found | Changed in the skill |
| --- | --- |
| Ready-made judges, large models included, agreed with the majority of the designers in less than 55% of the pairs of TASTE ([Zhu and others, 2026](https://arxiv.org/abs/2605.20731)) | the skill never lets a score decide |
| Comparing two pictures agrees better with people than giving marks to one ([GenArena, 2026](https://arxiv.org/abs/2602.06013)) | old and new are laid side by side, one question at a time |
| A reviewer that marks what has to change, and a second step that changes only that, in several rounds: 32 people rated the slides higher after each round, until it levelled off ([DesignLab, 2025](https://arxiv.org/abs/2507.17202)) | every part is marked STAYS or CHANGES first; three rounds at most |
| Critiques tied to a place in the picture, refined in steps, were generally preferred by experts ([Duan and others, 2024](https://arxiv.org/abs/2412.16829)); examples by designers made them 55% better, still below people ([UICrit, 2024](https://arxiv.org/abs/2407.08850)) | each fault is named with its place |
| Sums for alignment, overlap and white space follow people to a degree, less than a large model does, and fail between two quite different designs ([Haraguchi and others, 2024](https://arxiv.org/abs/2410.08885)) | sums find faults, they do not choose a design |
| Six image tools scored higher than award-winning posters for order and lower for originality; the judge was a model ([DesignTaste, 2026](https://arxiv.org/abs/2611.16442)) | tidiness is not what AI posts lack; a new post begins with an idea |
| Some variety of colour and light got the most likes on 147,963 Instagram pictures of companies, very little and very much got fewer ([Overgoor and others, 2022](https://news.ncsu.edu/2022/01/what-people-like-on-instagram/)) | aim for the middle |
| Good photos brought more response in every group ([Li and Xie, 2020](https://kellercenter.hankamer.baylor.edu/news/story/2021/using-images-increase-social-media-engagement)) | the photo stays and gets larger |
| The picture caught the eye whatever its size, text only by its size, in 1,363 print ads ([Pieters and Wedel, 2004](https://cir.nii.ac.jp/crid/1362825894564575360)) | one strong picture, few large words |
| Many small details hurt an ad, a well-made composition helped it, in 249 ads ([Pieters, Wedel and Batra, 2010](https://research.tilburguniversity.edu/en/publications/the-stopping-power-of-advertising-measures-and-effects-of-visual-/)) | icons and ribbons go, the composition stays |
| Ads with machine-made pictures got more clicks only when they did not look machine-made ([AI in disguise, 2025 draft](https://www.columbia.edu/~on2110/Papers/AI_in_disguise.pdf)) | the habits are named one by one |
| Brands that keep their look and idea over the years do better, in 4,000 ads of 56 brands; by a company that sells ad tests ([System1 and IPA, 2024](https://ipa.co.uk/news/creative-consistency)) | a repair keeps what people know the post by |

Of TASTE, DesignLab, DesignTaste and Haraguchi we read the papers, not every page. Of GenArena, Duan, UICrit, and System1 we read the summary.

**More sources:** the sums of a post in [layout-math.md](../plugins/ui-check/skills/ui-check/references/layout-math.md), 22 good posts in [loved-posts.md](../plugins/ui-check/skills/ui-check/references/loved-posts.md), words and decisions in [evidence.md](../plugins/ux-check/skills/ux-check/references/evidence.md), home pages in [README.md](README.md).

## We broke our own posts

Our repaired flyers had two lines that stuck together, and every check had passed. A person saw it at once. So we took eight good posts, planted 40 kinds of fault a person sees (a line too close, letters that touch, a stretched photo, text half on a band), and counted what the gate said (2027-01-02).

| Faults of the first 32 kinds that can be seen in the picture: 198 | Before | Now |
| --- | --- | --- |
| The gate stops it | 125 | 193 |
| Only a line for the eye | not counted | 5 |
| Good posts accused | 0 of 8 | 0 of 8 |

These are faults we thought of, in posts we made. The next one may be of a kind nobody has thought of: then tell us. On web pages the same test still finds faults that pass.

## What nobody has shown yet

That a post repaired with this skill sells more. For that, somebody has to run the old and the new one against each other on real people. When you do, tell us in an issue.

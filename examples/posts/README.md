# Five social posts

<img src="all-five.jpg" width="100%" alt="The five posts side by side.">

The shops, prices and phone numbers are invented. Each post was made the way [post-idea.md](../../plugins/ui-check/skills/ui-check/references/post-idea.md) describes: name the usual picture, leave it, find one picture that carries the offer. The sizes follow [layout-math.md](../../plugins/ui-check/skills/ui-check/references/layout-math.md).

| Post | The usual picture | The idea |
| --- | --- | --- |
| [bakery.html](bakery.html) | bread on a wooden table | open from 4 am: the croissant is the moon |
| [bike.html](bike.html) | a mechanic with a wheel | the headline loses its air |
| [locks.html](locks.html) | a padlock | you look through the keyhole, and the key lies inside |
| [dentist.html](dentist.html) | a smiling patient | the mouth is the post |
| [tax.html](tax.html) | a calculator and coins | due on 31 October: the form is the ghost |

```bash
node cli.mjs ui --post portrait --strict examples/posts/bakery.html
node cli.mjs words --post examples/posts/bakery.html
```

## Photos

All four are CC0. We cut out the croissant and the key, bent the croissant into a moon, and painted the maker's name off the bicycle.

- [Croissant](https://commons.wikimedia.org/wiki/File:Croissant-Petr_Kratochvil.jpg), Petr Kratochvil, Wikimedia Commons
- [Keys](https://www.rawpixel.com/image/5916960), rawpixel
- Bicycle, StockSnap, photo S28MUJMXYJ
- [Kitchen table](https://stocksnap.io/photo/kitchen-table-B3M57Q3I7H), StockSnap

The mouth and the ghost are drawn in code. The fonts are Funnel Display, Gabarito and Schibsted Grotesk, SIL Open Font License, from the [starter base](../../plugins/ui-check/skills/ui-check/assets/starter/fonts).

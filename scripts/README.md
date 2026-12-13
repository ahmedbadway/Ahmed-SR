# Project cover screenshots

One cover per project in `public/projects/`, referenced by the `image` field in `src/data/projects.js`.

This guide lives outside `public/` so it is not deployed with the site.

To add or replace a cover, drop a PNG/JPEG screenshot into `public/projects/` named after the
project (for example `nefeera.png`, ideally a 1440x900 viewport captured at
1600px wide), then run:

```bash
npm run images:optimize
```

The script crops it to the 16:10 frame the Work grid uses (top-anchored),
converts it to WebP under 200KB, and writes an 800px `-800.webp` companion
that phones load through `srcset`.

| File               | Project                 | Live site |
| ------------------ | ----------------------- | --------- |
| `elo.webp`         | ELO Perfumes            | https://ahmedbadway.github.io/omar-berfun/ |
| `amr-ziada.webp`   | Amr Ziada Interiors     | https://ahmedbadway.github.io/amr-zida/ |
| `dr-galal.webp`    | Dr. Ahmed Galal Clinic  | https://ahmedbadway.github.io/dr-ahmed-gala/ |
| `moghazy.webp`     | DR. Moghazy             | https://ahmedbadway.github.io/DR-Moghzy-/ |
| `apothy.webp`      | Apothy Beauty           | https://ahmedbadway.github.io/Apothy-Beauty/ |
| `dasani.webp`      | Dasani                  | https://ahmedbadway.github.io/Dasani/ |
| `lufara.webp`      | Lufara                  | https://ahmedbadway.github.io/Lufara/ |
| `amr-samir.webp`   | Amr Samir               | https://ahmedbadway.github.io/AMR-SMAIER/ |
| `nefeera.webp`     | Nefeera                 | https://ahmedbadway.github.io/Nefeera/ |
| `mirva.webp`       | Mirva Jewels            | https://ahmedbadway.github.io/Mirva-jewels/ |
| `hosni-arc.webp`   | Hosni Arc Studio        | https://www.hosniarcstudio.com/ |

# Hero scene

The home page is one illustration in `public/hero/`: the full scene plus five
cutouts (me, laptop, tea, phone, radio) on the same canvas, in the exact same
position.

To replace it (for example with a 4K export of the same composition), drop six
PNGs of the same size into `public/hero/`: `hero-scene.png`, `hero-me.png`,
`hero-laptop.png`, `hero-tea.png`, `hero-phone.png`, `hero-radio.png`. Keep the 16:9 frame and
keep every cutout on the full canvas (never crop or move one). To fix a single
layer, drop only that PNG: just the files that are there get converted (a
scene in a new size still needs every cutout with it). Then run:

```bash
npm run images:hero
```

The script writes `hero-scene.webp` (plus a 1360px copy when the source is
bigger), turns each cutout into a small alpha mask that drives the glow and the
star cut-out (see-through patches in the matte are filled automatically),
cuts the Contact avatar, rebuilds `public/og.jpg` (1200x630), records the
available widths in `src/data/HeroImages.json`, and deletes the PNGs.
Every position in the code is a percentage of the 1360x768 reference, so no
code changes are needed.

The radio on the wall corner is not in the original artwork: it was painted
into `hero-scene` with an AI image edit (Higgsfield, Seedream 5.5) on
2026-12-13. A fresh export of the original scene will not have it, so paint it
in again on the new export and cut `hero-radio.png` from that same canvas.

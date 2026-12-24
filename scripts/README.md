# Project cover screenshots

One cover per project in `public/projects/`, referenced by the `image` field in `src/data/projects.js`.

This guide lives outside `public/` so it is not deployed with the site.

To add or replace a cover, drop a PNG/JPEG screenshot into `public/projects/` named after the
project (for example `nefeera.png`, ideally a 1440x900 viewport captured at
1600px wide), then run:

```bash
npm run images:optimize
```

The script crops it to a 16:10 frame (top-anchored), converts it to WebP
under 200KB, and writes an 800px `-800.webp` companion that phones load
through `srcset`. Work shows the cover on a 16:9 card anchored at the top, so
the bottom tenth of the screenshot is cut off there: keep nothing important in
it. A project without a video (see below) also shows its cover behind the
whole Work page, blurred.

Keep the screenshot at 16:10. A wider one loses its sides, and the logo goes
first. When you replace a cover, delete its old `-800.webp` before you run the
script, or phones keep the old picture.

Nothing refreshes these by itself: when a site is redesigned, retake its cover
here, and its video (below) if it has one. Mirva, Dr. Ahmed Galal, ELO, Nefeera
and Hosni Arc were last taken on 2026-12-24, the rest on 2026-12-22 or before,
all at 1440x900. Some need a moment to look their best:


- Dasani: 9.6s into the hero video, the whole bottle with its label.
- Apothy: switched to English, at the start of the hero video.
- Lufara: switched to Spanish (it has no English) and scrolled 2640px down,
  where the menu bar and the full pile are both in view.
- Mirva: 7s after it opens, once the chain has woven through the name.
- DR. Moghazy: 1s into the hero video, with reduced motion on, so its title
  is in view.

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

# Work videos

Behind Work, the site in the middle plays its own hero video, muted and on a
loop. Every site with a hero video has one (Ahmed, 2026-12-24); Dr. Ahmed Galal,
Amr Samir and Mirva have none (Mirva's went with its black redesign) and show
their cover. They live in
`public/work/`, each with a poster of its first frame beside it (same name,
`.webp`), and are named in the `video` field of `src/data/projects.js`.

| File          | From (the site's own repository)           | Encoded             |
| ------------- | ------------------------------------------ | ------------------- |
| `dasani.mp4`  | Dasani, `public/videos/Dasani.mp4`         | 640px wide, 0.9MB   |
| `nefeera.mp4` | Nefeera, `public/assets/video/hero.mp4`    | 464px wide, 0.7MB   |
| `elo.mp4`     | omar-berfun, `public/video/bg.mp4`         | 960px wide, from 0.5s in, 0.6MB |
| `amr-ziada.mp4` | live site, `videos/Home-1.mp4`           | 576px wide, first 12s, 0.7MB |
| `apothy.mp4`  | live site, `videos/background.mp4`         | 624px wide, 0.2MB   |
| `lufara.mp4`  | live site, `videos/lufara_combined.mp4`    | 640px wide, from 18.2s in, 0.3MB |
| `moghazy.mp4` | live site, `videos/hero-video.mp4`         | 13s to 18s, cropped to 560x890 from 8,110: no blood, no words, 0.3MB |
| `hosni-arc.mp4` | live site, `assets/videos/hero-bg.mp4`   | 640px wide, 0.5MB   |

The page shows them blurred and dimmed, so a small, soft file looks the same
as the original. To add or replace one (keep it under about 1MB, no sound):

```bash
ffmpeg -i source.mp4 -an -vf "scale=640:-2:flags=lanczos,format=yuv420p" \
  -c:v libx264 -profile:v high -level:v 4.0 -preset veryslow -refs 4 \
  -crf 32 -g 48 -movflags +faststart public/work/<id>.mp4
ffmpeg -i public/work/<id>.mp4 -frames:v 1 -c:v libwebp -quality 70 public/work/<id>.webp
```

then add `video: '<id>.mp4'` to the project in `src/data/projects.js`. Use
the source's own width when it is under 640px (`scale=464:-2` for Nefeera);
to start later in the video, put `-ss 0.5` (seconds) before `-i`. A visitor
who asks for less motion, or saves data, sees the poster only.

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

The phone's cutout in the original export did not fit the phone (it took in
some table and laptop and missed the bottom edge, so the glow drew a second,
crooked phone). `hero-phone` was traced again by hand from the scene on
2026-12-24, and the bite the same shape took out of `hero-laptop` was filled.
With a fresh export, check each cutout against the scene first.

# Tea glass (the Build page)

The tea page (`#/build`, `src/components/tea/`) shows one glass in five
states, all generated on 2026-12-16 (Higgsfield, Nano Banana) as edits of one
another, so the glass is the same in every picture: `glass-empty`,
`glass-tea` (dry tea), `glass-sugar`, `glass-mint` and `glass-full` (the
finished tea), plus a loose `sugar-cube` and `spoon`. They live in
`public/tea/` as WebP with transparency, 565x555 for the glass. In
`glass-full` the leaves at the bottom of the tea came out looking like
letters, so that spot was softened by hand: check a new picture for anything
that reads as text (the site's words are in code, never in a picture).

To replace one, drop a PNG with the same name into `public/tea/` (same size,
the glass in exactly the same place, transparent background), then run:

```bash
npm run images:tea
```

The script converts every PNG it finds to WebP and deletes the PNG. The glass
pictures were generated with the handle on the right and are mirrored so the
handle is on the left, like the glass on the rooftop; a new picture that
already has its handle on the left needs `MIRROR = false` in
`scripts/BuildTeaImages.mjs`. Every position in `src/data/TeaGeometry.js` is
a fraction of these pictures.

The same script also cuts the tea glass out of the rooftop scene
(`public/tea/hero-glass.webp`, the glass that lifts off the table when the
page opens) and paints the table under it without the glass
(`public/tea/hero-table.webp`), and records where both sit on the scene in
`src/data/TeaImages.json`. Run it again after `npm run images:hero`, so they
match a new scene.

Optional sounds: `public/audio/tea/leaves.mp3`, `cube.mp3`, `pour.mp3` and
`clink.mp3`. Each one plays only if it is there when the site is built.

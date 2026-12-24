# Project: Ahmed Badway Portfolio (Ahmed-SR)

> Project brief for this client. Claude reads this after CLAUDE.md. Anything written here wins over CLAUDE.md for this project.
> This is Ahmed's own portfolio: Ahmed is the client. Filled from the code and content on 2026-12-08.

---

## 👤 Client
- **Name (Arabic / English):** أحمد بدوي / Ahmed Badway
- **Field:** Frontend developer and freelance web designer (bilingual Arabic + English websites)
- **City:** Mansoura, Egypt
- **Years of experience:** not stated on the site; proof is 11 live client sites
- **Target audience:** Arabic- and English-speaking business owners who need a premium site: clinics and doctors, product and e-commerce brands, interior/architecture studios, wedding planners, coaches. They decide on a phone and contact on WhatsApp
- **What makes him different:** Every site designed from scratch (no templates), bilingual with real RTL from day one, one person from first idea to launch, fast on phones

---

## 📱 Contact & Social
- **WhatsApp (international, digits only):** 201552886293
- **Phone:** +20 155 288 6293 (the WhatsApp number; no page shows it, so it is not in `src/data/Config.js`)
- **Email:** ahoshos@icloud.com
- **Instagram:** @ahoshos993 (https://instagram.com/ahoshos993)
- **TikTok:** none
- **Facebook:** none
- **GitHub:** https://github.com/ahmedbadway
- **Google Maps link / address:** none (Mansoura, Egypt, shown as text only)
- **Old website:** none; current live URL is https://ahmedbadway.github.io/Ahmed-SR/

> These values live in `src/data/Config.js` (an empty value hides its row; an empty WhatsApp number turns the WhatsApp buttons off). The JSON-LD in `index.html` repeats the email and socials by hand: update it too.
> Default language is not in Config on purpose: the prerendered HTML is English, so switching the default to Arabic needs a change in `index.html`'s inline script and the prerender, not just a value.

---

## 🎨 Brand
- **Logo:** custom "AB" SVG monogram in `src/components/Logo.jsx` (A in ink, B in gold, shared stroke) + wordmark "Ahmed Badway" (stays in English in both language versions, see Project exceptions)
- **Brand colors (OKLCH, `src/styles/index.css`):**
  - Background `oklch(0.15 0.008 265)` (cool off-black), surfaces `0.198` / `0.242`
  - Accent champagne gold `oklch(0.81 0.125 88)` (hover `0.89 0.105 92`, dim `0.67 0.115 84`)
  - Text `oklch(0.98 0.003 260)`, muted `0.78`, faint `0.64` (all pass WCAG AA on bg and surfaces)
- **Vibe:** dark luxury, editorial, confident, quiet
- **Design direction:** `design-rules` alone with a soft-premium lean (no direction from `design-directions` was applied). Corner radius: cards 18px, contact panel 28px (the large radius is part of the Vitra glass look Ahmed picked on 2026-12-13, so it is a deliberate exception to `design-rules`' 16px cap), Work's site cards 14px, pills for buttons
- **Motion level:** medium, all of it on the rooftop scene: a slow staggered glow on the five objects (the radio's dial lights up while the music plays), a star sky that twinkles and drifts with an occasional shooting star, a camera dive into the laptop for Work and the sites floating there, the About turn (the scene turns over to its back), the tea glass lifting off the table and being made on the tea page, and glass panels that fade and scale in. CSS, one canvas, WAAPI (the laptop zoom and dive, the About turn, the tea lift and every step of the tea) and one requestAnimationFrame clock for the Work cards: no motion library and no smooth-scroll library (Lenis was removed on 2026-12-13). All of it respects `prefers-reduced-motion` as reduce, never remove (Ahmed, 2026-12-13): under reduce the glow still breathes, the stars still fade in and twinkle and the intro loop still names the objects; the sky's turn, the shooting stars and the laptop zoom stop, Work's cards stop floating and the row snaps from site to site while the backgrounds still cross-fade (the sites' videos rest on their first frame), the About turn and its pan become a fade, and on the tea page the glass fades in where it stands, the bubbles stand still and every step of the tea is a cross-fade (the steam still breathes)
- **Default language on first visit:** en (prerendered English; Arabic restored from `localStorage` key `ab-lang`)
- **Default theme on first visit:** dark only (see Project exceptions below)
- **Fonts (self-hosted):**
  - Latin: "AB Sans" (Mona Sans, OFL, Latin subset instanced to wdth 100-125 / wght 400-700, renamed per OFL). Display type uses the 125% width
  - Arabic display: Reem Kufi Variable; Arabic running text: Alexandria Variable
  - Labels/figures: Geist Mono Variable (switches to Alexandria under RTL)
- **Reference sites he likes:** not stated
- **Things he does NOT want:** generic templates, gradient text on headings, neon glows, flags in the language switch, emojis, em-dashes in UI copy

---

## ⚖️ Project exceptions to CLAUDE.md
Decided by Ahmed on 2026-12-08. These win over CLAUDE.md for this project.

1. **Dark-only, no light theme.** Exception to CLAUDE.md "Light + Dark Mode — ALWAYS".
   - **Reason:** dark is part of the brand identity (champagne gold on cool off-black). The brand gold `oklch(0.81 0.125 88)` fails contrast on a light background, so a light theme would force a different gold and weaken the identity.
   - **What this means:** no theme toggle, no `[data-theme]` variables, no light `theme-color`. Keep `color-scheme: dark` on `:root` and `<meta name="color-scheme" content="dark">`. Contrast still has to pass WCAG AA in the dark theme.
   - **Do not add a light theme** unless Ahmed asks for it in the current session.
2. **Logo wordmark "Ahmed Badway" stays in English** in both the Arabic and English versions. It is part of the brand mark with the AB monogram, not UI copy, so it is not translated. The home button keeps its translated `aria-label` (`nav.home`).
3. **Custom i18n Context** (`src/i18n/LanguageProvider.jsx` + `translations.js`) instead of i18next. The string set is small and it keeps the bundle lean.
4. **No client-image-system.** Ahmed maintains the images himself with `scripts/optimizeImages.mjs` and `public/projects/` (see Images & Media).

---

## 📄 Pages & Content
- **Pages (hash routes, `src/hooks/useHashRoute.js`):**
  - `/` the rooftop scene (one illustration, no scrolling). Four objects are the navigation: me opens About (`#/about`, the back of the rooftop, see below), the laptop opens Work (`#/work`, the sites floating as cards, see below), the tea glass lifts off the table into `/build` (the tea page, see below), the phone opens Contact (`#/contact`). A fifth object, the old radio on the wall corner between Ahmed's shoulder and the pyramids, turns the music on and off. A glass menu button sits on the rooftop with the language switch beside it, always in view, naming the other language (Ahmed, 2026-12-24; it used to hide in the menu). Geometry lives in `src/data/SceneGeometry.js`, images in `public/hero/` (see `scripts/README.md`)
  - Scene headline: the name as the h1, a gold signature a step below the invitation (Ahmed asked about making the name the big line on 2026-12-13; we kept the invitation leading and made the name 25% larger), over an invitation in the rooftop's voice: "F*ck matcha, let's have a cup of tea & build your website together" / "تجي نعملك موقع سوا؟ بس الأول نشرب شاي" (`scene.invite`, `scene.offer` in `src/i18n/translations.js`). Ahmed's own words, 2026-12-13, replacing "Come up for tea. Let's build your website."; the English is cheekier than the Arabic on purpose. Placement (2026-12-13): on landscape screens it hangs in the open sky just right of Ahmed's head, where he is looking; landscape phones keep the upper right; on portrait it is centred in the sky between the menu and the scene. It fades out while a panel is open
  - **Intro loop (always on, Ahmed 2026-12-13):** 1.6s after load the names take turns, one at a time, in this order: About me, Build your design, See my work, Contact me, the radio. Each pops up in its bubble as its object lights, stays 2.2s, goes, then the next; after the radio it starts over (a 1.2s longer pause), forever, on every visit and after reloads. It pauses while the mouse is on an object or an object has a visible keyboard focus ring, so two names never show at once, and stops while a panel is open. Runs under reduced motion too (fades only). The first shooting star comes 3s after load. Ahmed turned down more glow (neon) and shaking for discoverability
  - **`/build`, the tea page (Ahmed, 2026-12-16):** replaced the 5-step brief studio (clients got lost in it). Tapping the tea, the glass lifts off the table to the middle of the screen while the camera pushes in a little and the rooftop softens behind it (blur 8px, brightness .52: `SOFT` in `src/utils/TeaLift.js`); it is not a flip (the flip is About's) and it never dives in (the laptop does). Three questions come one at a time as glass bubbles orbiting the glass (style C, "glass bubble", his pick), five answers each: the website type (Portfolio, Clinic, Shop, Restaurant, Company, each with a line icon: the dry tea falls in), the size (1 page, 2-3, 4-6, 7-10, 10+ pages: that many sugar cubes drop in) and two-tone colours (Black & White, Black & Gold, Cream & Brown, Navy & Silver, Olive & Beige: mint, hot water, the tea rises, a spoon stirs). Each answer becomes a small circle beside the glass (a column on wide screens, a row on phones) that asks its question again; the finished tea goes to Ahmed on WhatsApp in the visitor's language. The answers stay for the visit. The glass pictures are Higgsfield Nano Banana edits of one another (`public/tea/`, mirrored so the handle is on the left like the painted glass; `npm run images:tea`, see `scripts/README.md`). `#/build?type=clinic` still brings the type in (the old `ecommerce` is the shop). Optional sounds in `public/audio/tea/` (leaves, cube, pour, clink .mp3): none yet; the Epidemic Sound clips used for the videos are licensed for video only, so the site needs Ahmed's own recordings or free ones. If the page's file cannot load, the rooftop stays up (`src/hooks/useTeaPanel.js` loads it by hand; `React.lazy` blanked the whole site): one reload when the site still answers (a tab left open through a deploy), otherwise the tea itself says "No connection? Tap again" / "النت فصل؟ دوس تاني" for 4s. Files: `src/components/tea/`, `src/data/TeaGeometry.js` (every position, and the layout per screen), `src/data/TeaOptions.js`, `src/utils/TeaLift.js`, `src/utils/TeaBrew.js`, `src/utils/TeaSounds.js`, `.tea-*` in `index.css`
  - **About, the back of the rooftop (Ahmed, 2026-12-15):** tapping Ahmed turns the scene over like a card. The word "About / Ahmed" pops out of his head and flies through the camera, the scene steps back, blurs and darkens, turns edge-on, and the back turns in and pulls into focus (after a Pinterest reference Ahmed sent). On the back he sits on the same rooftop seen from behind, looking at the pyramids (`public/about/about-back.webp`, a Higgsfield Nano Banana edit of the hero: no face and no lettering in the picture, so it survives regeneration and both languages). The title hangs in the sky in the scene title's own type and voice: "About the guy with the tea" / "No agency, no templates, no matcha." / "Just me, my laptop and a lot of tea." and a hint to the laptop and the tea (`about.*` in `translations.js`; the Arabic is a first draft for Ahmed to review). The lower lantern lights the numbers on the bare wall beside it: "11 sites live." and the sites per industry, both counted from `projects.js`. Each object does one job, so About has no buttons to Work or Build. Phones and anything narrower than 5:4 land on Ahmed and the camera pans to the wall. A tap or a key skips the turn; Escape, the X and Back play it backwards. Deep links and reduced motion get a fade, no turn and no pan. Files: `AboutPanel.jsx`, `src/utils/AboutFlip.js` (the timeline, one WAAPI clock), `src/data/AboutGeometry.js` (the wall's corners and the crop, in % of the picture), `.about-*` in `index.css`
  - **Work, the laptop (Ahmed, 2026-12-18):** tapping the laptop, the camera flies into its screen, where the first site is already playing; just before the camera lands the glass opens out to the whole page and the site settles behind it, blurred and dimmed (he turned down a white flash for this). The sites float in the air as wide 16:9 cards, held by nothing (he turned down a picture rail, a clothesline and string lights). The card in the middle is the whole page's background: the site's own hero video for every site that has one (Ahmed, 2026-12-24: all but Dr. Ahmed Galal, Amr Samir and Mirva; the portrait ones stay as they are, his call), its cover, blurred, for the rest; moving from one site to the next cross-fades the page. The middle site's details sit under the cards: dots, name, type and industry, description, stack, the arrows, a "1 of 11" counter (phones keep the dots only) and one gold "Visit site" button (his pick, over cream and per-site colours). A tap on the middle card opens the live site in a new tab (no lift step, his call); a tap on a card at the side brings it to the middle; a drag, a swipe, the arrows or the keyboard (arrows follow the reading direction, Home, End) move along. At either end the arrow is `aria-disabled`, never `disabled`, which would drop the keyboard's focus and stop the arrow keys with it. A site passed before its video has loaded plays it the next time it is in the middle. The industry filter stays. Title "Late nights, live sites" / "سهر كتير، ومواقع شغالة" (he asked for one in his voice). Back, Escape and browser Back fly the camera out. Deep links and reduced motion fade in with no dive. Files: `WorkPanel.jsx`, `src/utils/WorkRail.js` (one clock for the spring, the floating, the backgrounds and the dive), `src/utils/LaptopZoom.js` (the camera, shared with `HeroScene.jsx`), `LAPTOP_GLASS` in `SceneGeometry.js` (the corners of the laptop's glass, which the site is cut to during the dive), videos and posters in `public/work/` (see `scripts/README.md`), `.work-*` in `index.css`. The old glass-card row over the rooftop (`.glass-card`, `GlassLayers.jsx`, `useGlassTilt.js`, `RooftopBackdrop.jsx`) was removed with it
  - Contrast over a picture is measured against what is actually behind each text. On the tea page the worst case is 5.8:1 (the hint over the softened rooftop). On Work it was measured over every site's background, in both languages, at 375, 768, 1024 and 1440px: 4.5:1 (measured 2026-12-24 with the brightest single pixel behind the words, on four frames of every video: the type line over DR. Moghazy's at 1024px); a phone held sideways is 5.9:1 at worst. Keep the `--tea-shade-*` and `--work-shade-*` values, the tea page's blur and dim and Work's `--bg-dim`, at least as dark as they are
  - **The names' bubbles (Ahmed, 2026-12-24):** the old dark glass pill went unnoticed, so the names sit in comic speech bubbles: paper (`--paper`) with a thick ink outline (`--ink`), a tail that touches the object, and a 400ms pop out of the tail's tip (a plain fade under reduced motion). Turned down: a swinging wooden sign, and lettering with a gold arrow. CSS only (`.scene-label`); `--tail` leans a bubble away from a screen edge, the title or the menu. "Contact me" hangs under the phone on wide screens and stands over it on upright screens and sideways phones, where it would be cut off
  - **The way back to the rooftop (Ahmed, 2026-12-24):** one control on Work, About and the tea page, in the corner reading starts from: a small gold-framed view of the rooftop with "Back to the rooftop" / "ارجع للسطح" beside it (`src/components/panels/RoofBack.jsx`). He turned down the old glass pill; the other options were a thin gold arrow with no button, and a gold circle. The tea page below 1024px, and About and the tea on a sideways phone, have no room for the words: a 44px square with an arrow. The picture grows a little on hover, except under reduced motion. Contact and the menu keep their X
- **Main CTA:** Message on WhatsApp (Contact panel) and Build your design (the tea glass and the menu, opens `/build`)
- **Contact method:** WhatsApp (primary) + email, Instagram, GitHub links. No form, no EmailJS
- **Music:** the radio on the rooftop is the only control: a tap plays or stops the track and its dial glows while it plays; the music carries on under every panel and the tea page (the small player that sat on the old `/build` studio went with it, 2026-12-16). It stops when the visitor leaves the tab or locks the phone, and fades back in when they return. The state lives in one shared store, `src/hooks/useMusic.js`. Ahmed supplies the track as `public/audio/ambient.mp3`: a licensed oriental instrumental (oud or qanun in the spirit of the Umm Kulthum era), agreed 2026-12-13 instead of Spotify (30-second previews for most visitors) or an Umm Kulthum recording (rights in dispute). Until that file exists the radio says "Music coming soon" on hover or tap, its glow stays dim, and nothing is requested
- **The radio is painted into the scene:** it was added to `hero-scene` with an AI image edit (Higgsfield, Seedream 5.5, 2026-12-13), only its own pixels changed. A new export of the original artwork will not have it: paint it in again and cut a matching `hero-radio.png` before running `npm run images:hero` (see `scripts/README.md`)
- **Services and Process: removed from the site (Ahmed, 2026-12-15).** About became the back of the rooftop, and the laptop (Work) and the tea (Build) carry the offer. A link can still bring the website type into the tea (`#/build?type=clinic`) for Ahmed to send to a client. No prices shown; price is quoted after the brief
- **Projects (order fixed, `src/data/projects.js`, do not re-sort):**

  | id | Name | Category | Type | Live URL |
  |---|---|---|---|---|
  | dasani | Dasani | brands | Product landing | https://ahmedbadway.github.io/Dasani/ |
  | nefeera | Nefeera | studios | Wedding planning | https://ahmedbadway.github.io/Nefeera/ |
  | elo | ELO Perfumes | brands | Luxury e-commerce | https://ahmedbadway.github.io/omar-berfun/ |
  | amr-ziada | Amr Ziada Interiors | studios | Interior design | https://ahmedbadway.github.io/amr-zida/ |
  | dr-galal | Dr. Ahmed Galal Clinic | clinics | Aesthetic medicine | https://ahmedbadway.github.io/dr-ahmed-gala/ |
  | moghazy | DR. Moghazy | clinics | Hair restoration | https://ahmedbadway.github.io/DR-Moghzy-/ |
  | apothy | Apothy Beauty | brands | Skincare | https://ahmedbadway.github.io/Apothy-Beauty/ |
  | lufara | Lufara | brands | Natural products | https://ahmedbadway.github.io/Lufara/ |
  | amr-samir | Amr Samir | studios | Sports coaching | https://ahmedbadway.github.io/AMR-SMAIER/ |
  | mirva | Mirva Jewels | brands | Jewelry e-commerce | https://ahmedbadway.github.io/Mirva-jewels/ |
  | hosni-arc | Hosni Arc Studio | studios | Architecture & interiors | https://www.hosniarcstudio.com/ |

  Dasani, Nefeera and ELO Perfumes lead Work (Ahmed, 2026-12-13). There is no separate "featured" list: the order above is the order on the site
- **Copy (text):** written by Ahmed/Claude; Arabic is Egyptian colloquial, English is plain and direct. All UI copy lives in `src/i18n/translations.js`; project copy (`type_ar`, `description_ar`) lives in `src/data/projects.js`
- **Testimonials:** none yet
- **Gallery / portfolio items:** 11 project covers (see Images)

---

## 🖼️ Images & Media
- **Photos:** project cover screenshots in `public/projects/` (`<id>.webp` 1600x1000 + `<id>-800.webp`): Work's cards, and the page's background for a site without a video. Dasani, Lufara, Apothy and DR. Moghazy were retaken on 2026-12-22 (the old ones were cut at the sides), Mirva, Dr. Ahmed Galal, ELO, Nefeera and Hosni Arc on 2026-12-24 (their sites had changed). Covers and videos are copies: a redesigned site needs a new one here; how is in `scripts/README.md`. Plus `public/og.jpg` (1200x630) and `public/apple-touch-icon.png`
- **Pipeline:** `npm run images:optimize` (`scripts/optimizeImages.mjs`): drops a PNG/JPEG named after the project, crops to 16:10 top-anchored, WebP under 200KB, writes the 800px companion, deletes the source. Run manually; outputs are committed
- **Project exception:** this site does NOT use the client-image-system (`public/image/` + `ConvertImages.mjs`). Ahmed maintains it himself. Keep `optimizeImages.mjs` working
- **Cover guide:** `scripts/README.md` (kept outside `public/` so it is not deployed)
- **Videos:** the eight sites with a hero video play it behind Work: `public/work/<id>.mp4` (muted H.264, under 1MB each) with a `.webp` poster of its first frame, named in the `video` field of `projects.js`. Recipe in `scripts/README.md`
- **Who uploads images later:** Ahmed

---

## 🏗️ Build specifics (keep working)
- `npm run build` = `vite build` + `vite build --ssr src/EntryServer.jsx` + `node scripts/prerender.mjs`: prerenders the English home route into `dist/index.html`, preloads the AB Sans Latin font, inlines the CSS, deletes `dist-ssr/`
- Returning Arabic visitors: inline script in `index.html` sets `lang/dir` and the `pre-ar` class to hide the English markup until React renders Arabic
- i18n is a custom Context (`src/i18n/LanguageProvider.jsx`), not i18next (see Project exceptions)
- `prefers-reduced-transparency`: `--glass-fill` and `--glass-fill-hover` turn solid on `:root`, and the controls that float on a picture turn solid in the last block of `index.css`. A new one goes in that block: its own rule would win over an earlier one
- In cloud sessions `NODE_ENV=production` is set, so install with `npm ci --include=dev`

---

## 🚀 Delivery
- **Platform:** GitHub Pages via `.github/workflows/deploy.yml` (two jobs)
- **Domain:** https://ahmedbadway.github.io/Ahmed-SR/ (Vite `base: '/Ahmed-SR/'`), no custom domain
- **EmailJS:** no
- **Deadline:** none (ongoing)

---

## 💬 Notes
- `document.title` and the meta description switch with the language (`meta.*` keys). `og:` tags stay English because there is one URL and crawlers do not run JavaScript
- `index.html` hardcodes "Eleven live projects" in its description; update it when the project list changes
- The title on the rooftop (`.scene-title`): each sentence keeps to one line in a laptop window, so the first-visit hint under it ends above Ahmed's raised arm; in a window much wider than the picture the words start past his elbow. The hint was measured at 40 window sizes in both languages: 5.3:1 at worst
- **`design-rules` tried on the site (2026-12-24), look kept as it was.** Changed: no lone word at the end of a paragraph, no grey tap flash or double-tap zoom, a pressed colour on the menu links, About's hint and the language switch, a 44px mouse target on Work's filter, plain hyphens in the page counts. Left as they are because they are part of the approved look: about 20 text sizes, 11px labels, the pulsing availability dot
- **Work's contrast fixed (Ahmed, 2026-12-24):** the lead line failed AA over ELO Perfumes and Dr. Ahmed Galal Clinic on a phone held sideways and on an upright tablet. Tablets and small laptops (640 to 1279px) use a darker head shade (`--work-shade-head-tablet`), and a sideways phone an even one (`--work-shade-short`), because its page scrolls over the picture. Now 5.9:1 sideways and 4.9:1 on an upright tablet, at worst. The head shades went darker again the same day for the five new videos (`--work-shade-head` 0.68, `--work-shade-head-tablet` 0.72)

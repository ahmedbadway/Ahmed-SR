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
- **Phone:** +20 155 288 6293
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
- **Design direction:** Taste alone with a soft-premium lean (no single direction skill was applied). Corner radius: cards 18px, contact panel 28px and glass cards 24px (the large radius is part of the Vitra glass look Ahmed picked on 2026-12-13, so it is a deliberate exception to impeccable's 16px cap), pills for buttons
- **Motion level:** medium, all of it on the rooftop scene: a slow staggered glow on the five objects (the radio's dial lights up while the music plays), a star sky that twinkles and drifts with an occasional shooting star, a camera zoom into the laptop for Work, the About turn (the scene turns over to its back), the tea glass lifting off the table and being made on the tea page, and glass panels that fade and scale in. CSS, one canvas and WAAPI (the laptop zoom, the About turn, the tea lift and every step of the tea): no motion library and no smooth-scroll library (Lenis was removed on 2026-12-13). All of it respects `prefers-reduced-motion` as reduce, never remove (Ahmed, 2026-12-13): under reduce the glow still breathes, the stars still fade in and twinkle and the intro loop still names the objects; the sky's turn, the shooting stars, the laptop zoom, the card tilt and slides stop, the About turn and its pan become a fade, and on the tea page the glass fades in where it stands, the bubbles stand still and every step of the tea is a cross-fade (the steam still breathes)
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
  - `/` the rooftop scene (one illustration, no scrolling). Four objects are the navigation: me opens About (`#/about`, the back of the rooftop, see below), the laptop opens Work (`#/work`, filters + every project as a sideways row of glass cards), the tea glass lifts off the table into `/build` (the tea page, see below), the phone opens Contact (`#/contact`). A fifth object, the old radio on the wall corner between Ahmed's shoulder and the pyramids, turns the music on and off. A glass menu button sits on every route. Geometry lives in `src/data/SceneGeometry.js`, images in `public/hero/` (see `scripts/README.md`)
  - Scene headline: the name as the h1, a gold signature a step below the invitation (Ahmed asked about making the name the big line on 2026-12-13; we kept the invitation leading and made the name 25% larger), over an invitation in the rooftop's voice: "F*ck matcha, let's have a cup of tea & build your website together" / "تجي نعملك موقع سوا؟ بس الأول نشرب شاي" (`scene.invite`, `scene.offer` in `src/i18n/translations.js`). Ahmed's own words, 2026-12-13, replacing "Come up for tea. Let's build your website."; the English is cheekier than the Arabic on purpose. Placement (2026-12-13): on landscape screens it hangs in the open sky just right of Ahmed's head, where he is looking; landscape phones keep the upper right; on portrait it is centred in the sky between the menu and the scene. It fades out while a panel is open
  - **Intro loop (always on, Ahmed 2026-12-13):** 1.6s after load the names take turns, one at a time, in this order: About me, Build your design, See my work, Contact me, the radio. Each fades in with its object lit, holds 2.2s, fades out, then the next; after the radio it starts over (a 1.2s longer pause), forever, on every visit and after reloads. It pauses while the mouse is on an object or an object has a visible keyboard focus ring, so two names never show at once, and stops while a panel is open. Runs under reduced motion too (fades only). The first shooting star comes 3s after load. Ahmed turned down more glow (neon) and shaking for discoverability
  - **`/build`, the tea page (Ahmed, 2026-12-16):** replaced the 5-step brief studio (clients got lost in it). Tapping the tea, the glass lifts off the table to the middle of the screen while the camera pushes in a little and the rooftop softens behind it (blur 8px, brightness .52: `SOFT` in `src/utils/TeaLift.js`); it is not a flip (the flip is About's) and it never dives in (the laptop does). Three questions come one at a time as glass bubbles orbiting the glass (style C, "glass bubble", his pick), five answers each: the website type (Portfolio, Clinic, Shop, Restaurant, Company, each with a line icon: the dry tea falls in), the size (1 page, 2-3, 4-6, 7-10, 10+ pages: that many sugar cubes drop in) and two-tone colours (Black & White, Black & Gold, Cream & Brown, Navy & Silver, Olive & Beige: mint, hot water, the tea rises, a spoon stirs). Each answer becomes a small circle beside the glass (a column on wide screens, a row on phones) that asks its question again; the finished tea goes to Ahmed on WhatsApp in the visitor's language. The answers stay for the visit. The glass pictures are Higgsfield Nano Banana edits of one another (`public/tea/`, mirrored so the handle is on the left like the painted glass; `npm run images:tea`, see `scripts/README.md`). `#/build?type=clinic` still brings the type in (the old `ecommerce` is the shop). Optional sounds in `public/audio/tea/` (leaves, cube, pour, clink .mp3): none yet; the Epidemic Sound clips used for the videos are licensed for video only, so the site needs Ahmed's own recordings or free ones. Files: `src/components/tea/`, `src/data/TeaGeometry.js` (every position, and the layout per screen), `src/data/TeaOptions.js`, `src/utils/TeaLift.js`, `src/utils/TeaBrew.js`, `src/utils/TeaSounds.js`, `.tea-*` in `index.css`
  - **About, the back of the rooftop (Ahmed, 2026-12-15):** tapping Ahmed turns the scene over like a card. The word "About / Ahmed" pops out of his head and flies through the camera, the scene steps back, blurs and darkens, turns edge-on, and the back turns in and pulls into focus (after a Pinterest reference Ahmed sent). On the back he sits on the same rooftop seen from behind, looking at the pyramids (`public/about/about-back.webp`, a Higgsfield Nano Banana edit of the hero: no face and no lettering in the picture, so it survives regeneration and both languages). The title hangs in the sky in the scene title's own type and voice: "About the guy with the tea" / "No agency, no templates, no matcha." / "Just me, my laptop and a lot of tea." and a hint to the laptop and the tea (`about.*` in `translations.js`; the Arabic is a first draft for Ahmed to review). The lower lantern lights the numbers on the bare wall beside it: "11 sites live." and the sites per industry, both counted from `projects.js`. Each object does one job, so About has no buttons to Work or Build. Phones and anything narrower than 5:4 land on Ahmed and the camera pans to the wall. A tap or a key skips the turn; Escape, the X and Back play it backwards. Deep links and reduced motion get a fade, no turn and no pan. Files: `AboutPanel.jsx`, `src/utils/AboutFlip.js` (the timeline, one WAAPI clock), `src/data/AboutGeometry.js` (the wall's corners and the crop, in % of the picture), `.about-*` in `index.css`
  - **Glass everywhere (Ahmed, 2026-12-13):** every card on the site is the same glass (first made for the service cards): one `.glass-card` class in `index.css`, `GlassLayers.jsx` for the rim, sheen and glare, `useGlassTilt.js` for the lean toward the mouse (desktop only). Glass needs a picture behind it, so Work sits over the rooftop (`RooftopBackdrop.jsx`) and closes in on the pyramids, lantern and laptop so Ahmed's face never sits behind the glass; the tea page uses the live rooftop itself, softened, behind its glass bubbles. Work's projects slide sideways (swipe on phones, arrows on desktop, a "3 of 11" counter), the arrows follow the reading direction in Arabic. Contact stays a plain glass panel
  - Contrast over the picture was measured against the brightest pixel behind each text (lanterns, laptop glow). On the tea page the worst case is 5.8:1 (the hint over the softened rooftop); keep the `--rt-shade-*` and `--tea-shade-*` values, and the tea page's blur and dim, at least as dark as they are
- **Main CTA:** Message on WhatsApp (Contact panel) and Build your design (the tea glass and the menu, opens `/build`)
- **Contact method:** WhatsApp (primary) + phone, email, Instagram, GitHub links. No form, no EmailJS
- **Music:** the radio on the rooftop is the only control: a tap plays or stops the track and its dial glows while it plays; the music carries on under every panel and the tea page (the small player that sat on the old `/build` studio went with it, 2026-12-16). The state lives in one shared store, `src/hooks/useMusic.js`. Ahmed supplies the track as `public/audio/ambient.mp3`: a licensed oriental instrumental (oud or qanun in the spirit of the Umm Kulthum era), agreed 2026-12-13 instead of Spotify (30-second previews for most visitors) or an Umm Kulthum recording (rights in dispute). Until that file exists the radio says "Music coming soon" on hover or tap, its glow stays dim, and nothing is requested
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
- **Photos:** project cover screenshots in `public/projects/` (`<id>.webp` 1600x1000 + `<id>-800.webp`), plus `public/og.jpg` (1200x630) and `public/apple-touch-icon.png`
- **Pipeline:** `npm run images:optimize` (`scripts/optimizeImages.mjs`): drops a PNG/JPEG named after the project, crops to 16:10 top-anchored, WebP under 200KB, writes the 800px companion, deletes the source. Run manually; outputs are committed
- **Project exception:** this site does NOT use the client-image-system (`public/image/` + `ConvertImages.mjs`). Ahmed maintains it himself. Keep `optimizeImages.mjs` working
- **Cover guide:** `scripts/README.md` (kept outside `public/` so it is not deployed)
- **Videos:** none
- **Who uploads images later:** Ahmed

---

## 🏗️ Build specifics (keep working)
- `npm run build` = `vite build` + `vite build --ssr src/EntryServer.jsx` + `node scripts/prerender.mjs`: prerenders the English home route into `dist/index.html`, preloads the AB Sans Latin font, inlines the CSS, deletes `dist-ssr/`
- Returning Arabic visitors: inline script in `index.html` sets `lang/dir` and the `pre-ar` class to hide the English markup until React renders Arabic
- i18n is a custom Context (`src/i18n/LanguageProvider.jsx`), not i18next (see Project exceptions)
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

import { test, expect } from '@playwright/test';

// End-to-end coverage for the portfolio. The server (build + vite preview) is
// started automatically by playwright.config.ts, which also serves the app
// under the GitHub-Pages base path, so every test just goes to '/'.
//
// The home is one interactive scene: Ahmed on a Cairo rooftop at night. Four
// objects lead on: me -> About, laptop -> Work and phone -> Contact open glass
// panels, and the tea glass opens the Build Your Design page. A fifth, the old
// radio on the wall, plays the music. The glass menu in the top corner reaches
// everything else.

const PROJECT_COUNT = 11;
const CHANNELS = ['WhatsApp', 'Email', 'Instagram', 'GitHub'];
const TYPES = ['Portfolio', 'Clinic / Medical', 'E-commerce', 'Landing Page', 'Restaurant / Café', 'SaaS Dashboard'];

const object = (page, id) => page.locator(`.scene-hit[data-obj="${id}"]`);

// The radio's name says what a tap does, or, until public/audio/ambient.mp3
// exists, that the music is on its way.
const RADIO = {
  waiting: { en: 'Music coming soon', ar: 'المزيكا جاية قريب' },
  off: { en: 'Turn on the radio', ar: 'شغّل الراديو' },
  on: { en: 'Turn off the radio', ar: 'اقفل الراديو' },
};

// Whether the track was there at build time (vite preview answers a missing
// file with the app's HTML, so the content type decides).
async function hasTrack(request) {
  const res = await request.get('audio/ambient.mp3');
  return res.ok() && /audio/.test(res.headers()['content-type'] ?? '');
}
const aboutPanel = (page) => page.getByRole('dialog', { name: 'About' });
const aboutDialog = (page) => page.locator('dialog.about');
const workPanel = (page) => page.getByRole('dialog', { name: 'Selected work' });
const contactPanel = (page) => page.getByRole('dialog', { name: "Let's talk" });
const menuPanel = (page) => page.locator('dialog#site-menu');

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

// Waits for every finite animation on the page to end (the studio's first
// step slides in, and overflows by a few pixels while it does).
async function settle(page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {}))
    )
  );
}

// The Web Animations the About turn runs. CSS animations (the glows, the
// lantern light on the wall) are not counted.
const flipAnimations = (page) =>
  page.evaluate(
    () => document.getAnimations().filter((a) => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).length
  );

async function noOverflow(page) {
  const { doc, win } = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: window.innerWidth,
  }));
  expect(doc).toBeLessThanOrEqual(win + 1);
}

test.describe('page shell', () => {
  test('loads with the title, meta and og image, with no horizontal overflow', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Ahmed Badway/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og\.jpg$/);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0d1829');
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
    await noOverflow(page);
  });

  test('ships every panel prerendered, with the scene and font preloaded', async ({ request }) => {
    const html = await (await request.get('/')).text();
    expect(html).toContain('class="scene"');
    // Work, About and Contact are in the HTML before any JavaScript runs, so
    // search engines and slow phones get the content.
    expect(html).toContain('Selected work');
    expect(html.match(/class="work-item/g)?.length).toBe(PROJECT_COUNT);
    expect(html).toContain('About the guy with the tea');
    expect(html).toContain(`${PROJECT_COUNT} sites live.`);
    expect(html).toContain('Available for new work');
    expect(html).toMatch(/rel="preload" as="image" href="[^"]*hero-scene\.webp"[^>]*fetchpriority="high"/);
    expect(html).toMatch(/rel="preload"[^>]+AbSansLatin/);
  });

  test('logs no errors while every panel opens and closes', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/');
    await object(page, 'radio').click({ force: true });
    for (const [id, panel] of [
      ['me', aboutPanel],
      ['laptop', workPanel],
      ['phone', contactPanel],
    ]) {
      await object(page, id).click();
      await expect(panel(page)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(panel(page)).toBeHidden();
    }
    await object(page, 'tea').click();
    await expect(page.getByText('Step 1 of 5')).toBeVisible();
    await page.goBack();
    await expect(object(page, 'tea')).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe('rooftop scene', () => {
  test('the picture, the stars and the five glow layers share one stage at every size', async ({ page }) => {
    await page.goto('/');
    for (const size of [
      { width: 375, height: 812 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
      { width: 812, height: 375 },
    ]) {
      await page.setViewportSize(size);
      const offsets = await page.evaluate(() => {
        const stage = document.querySelector('.scene-stage').getBoundingClientRect();
        return [...document.querySelectorAll('.scene-img, .scene-glow img')].map((el) => {
          const r = el.getBoundingClientRect();
          return [r.left - stage.left, r.top - stage.top, r.width - stage.width, r.height - stage.height];
        });
      });
      expect(offsets).toHaveLength(6);
      for (const values of offsets) for (const v of values) expect(Math.abs(v)).toBeLessThan(0.5);
      await noOverflow(page);
    }
  });

  test('portrait screens keep the group whole at the bottom, under an extended sky', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const stage = await page.locator('.scene-stage').boundingBox();
    // The 4:3 crop fills the width and sits on the bottom edge.
    expect(Math.round(stage.y + stage.height)).toBe(812);
    expect(stage.height).toBeCloseTo(375 * 0.75, 0);
    await expect(page.locator('.scene-join')).toBeVisible();
    // The stars cover the extended sky too.
    const stars = await page.locator('canvas.scene-stars').boundingBox();
    expect(stars.y).toBeLessThanOrEqual(1);
  });

  test('each object is a link to its panel or page and at least 44px each way', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    for (const [id, href, name] of [
      ['me', '#/about', 'About me'],
      ['laptop', '#/work', 'See my work'],
      ['tea', '#/build', 'Build your design'],
      ['phone', '#/contact', 'Contact me'],
    ]) {
      const link = object(page, id);
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAccessibleName(name);
      const box = await link.boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('the radio is a button of at least 44px each way, named for what a tap does', async ({ page, request }) => {
    const track = await hasTrack(request);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const radio = object(page, 'radio');
    await expect(radio).toHaveJSProperty('tagName', 'BUTTON');
    await expect(radio).toHaveAccessibleName(track ? RADIO.off.en : RADIO.waiting.en);
    if (track) await expect(radio).not.toHaveAttribute('aria-disabled', 'true');
    else await expect(radio).toHaveAttribute('aria-disabled', 'true');
    const box = await radio.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  });

  test('object targets never overlap, stay 44px and inside the frame, and stack phone > tea > laptop and radio > me', async ({
    page,
  }) => {
    await page.goto('/');
    for (const size of [
      { width: 320, height: 568 },
      { width: 375, height: 812 },
      { width: 768, height: 1024 },
      { width: 1280, height: 640 },
      { width: 1440, height: 900 },
      { width: 812, height: 375 },
    ]) {
      await page.setViewportSize(size);
      const where = `${size.width}x${size.height}`;
      const hits = await page.evaluate(() =>
        [...document.querySelectorAll('.scene-hit')].map((link) => ({
          id: link.dataset.obj,
          z: Number(getComputedStyle(link).zIndex),
          // The link's own box plus any extra box it owns (.scene-hit-extra).
          rects: [link, ...link.querySelectorAll('.scene-hit-extra')]
            .map((el) => el.getBoundingClientRect())
            .filter((r) => r.width > 0.5 && r.height > 0.5)
            .map((r) => ({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom })),
        }))
      );
      const by = Object.fromEntries(hits.map((hit) => [hit.id, hit]));
      expect(Object.keys(by).sort()).toEqual(['laptop', 'me', 'phone', 'radio', 'tea']);
      // Different objects may touch but never share area.
      for (const a of hits) {
        for (const b of hits) {
          if (a.id >= b.id) continue;
          for (const r of a.rects) {
            for (const q of b.rects) {
              const w = Math.min(r.x1, q.x1) - Math.max(r.x0, q.x0);
              const h = Math.min(r.y1, q.y1) - Math.max(r.y0, q.y0);
              expect(w > 0.5 && h > 0.5, `${a.id} overlaps ${b.id} at ${where}`).toBe(false);
            }
          }
        }
      }
      // The small objects keep a 44px target inside the visible frame (the
      // 4:3 crop on portrait screens).
      for (const id of ['tea', 'phone', 'radio']) {
        const [r] = by[id].rects;
        expect(r.x1 - r.x0, `${id} width at ${where}`).toBeGreaterThanOrEqual(43.5);
        expect(r.y1 - r.y0, `${id} height at ${where}`).toBeGreaterThanOrEqual(43.5);
        expect(r.x0).toBeGreaterThanOrEqual(0);
        expect(r.x1).toBeLessThanOrEqual(size.width);
        expect(r.y1).toBeLessThanOrEqual(size.height);
      }
      expect(by.phone.z).toBeGreaterThan(by.tea.z);
      expect(by.tea.z).toBeGreaterThan(by.laptop.z);
      expect(by.laptop.z).toBeGreaterThan(by.me.z);
      expect(by.radio.z).toBeGreaterThan(by.me.z);
    }
  });

  test('Tab reaches the menu, then the objects in their glow order, in both languages', async ({
    page,
    request,
    isMobile,
  }) => {
    test.skip(isMobile, 'Tab order is a keyboard concern.');
    const radio = (await hasTrack(request)) ? RADIO.off : RADIO.waiting;
    const order = async () => {
      const names = [];
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press('Tab');
        names.push(
          await page.evaluate(() => {
            const el = document.activeElement;
            return el.getAttribute('aria-label') || el.textContent.trim();
          })
        );
      }
      return names;
    };
    await page.goto('/');
    await expect(object(page, 'me')).toHaveAccessibleName('About me');
    expect(await order()).toEqual(['Open menu', 'About me', 'See my work', 'Build your design', 'Contact me', radio.en]);
    await page.evaluate(() => window.localStorage.setItem('ab-lang', 'ar'));
    await page.reload();
    // The Arabic render replaces the prerendered English one; wait for it, so
    // the first Tab does not land on a node that is about to be swapped out.
    await expect(object(page, 'me')).toHaveAccessibleName('عنّي');
    expect(await order()).toEqual(['افتح القائمة', 'عنّي', 'شوف شغلي', 'اعمل تصميمك', 'كلّمني', radio.ar]);
  });

  test('the title is the name as one h1, then the invitation, and the hint shows once per visit', async ({ page, context }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Ahmed Badway');
    await expect(page.locator('.scene .scene-line')).toHaveText("F*ck matcha, let's have a cup of tea & build your website together");
    const hint = page.locator('.scene-hint-inner');
    await expect(hint).toBeVisible();
    await expect(hint).toHaveText('Tap the glowing things');

    await object(page, 'phone').click();
    await expect(page.locator('html')).toHaveClass(/hint-seen/);
    await page.keyboard.press('Escape');

    // index.html hides it before the first paint for the rest of the visit.
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/hint-seen/);
    await expect(hint).toBeHidden();

    // A new visit (a new tab) shows it again.
    const next = await context.newPage();
    await next.goto('/');
    await expect(next.locator('.scene-hint-inner')).toBeVisible();
  });

  test('the names take turns, one at a time, and loop back to the start', async ({ page }) => {
    // A whole loop (about 15s) plus two holds: longer than the default 30s on a busy machine.
    test.setTimeout(60_000);
    await page.goto('/');
    // Ahmed's order: About me, Build your design, See my work, Contact me, the radio.
    const ids = ['me', 'tea', 'laptop', 'phone', 'radio'];
    for (const id of ids) {
      await expect(object(page, id)).toHaveAttribute('data-lit', '', { timeout: 5000 });
      // Only one name is ever on screen.
      await expect(page.locator('.scene-hit[data-lit]')).toHaveCount(1);
    }
    // The lit name fades all the way in (read from whichever is lit now, so a
    // slow machine never waits on a name that has already gone).
    await expect
      .poll(() =>
        page.evaluate(() => {
          const label = document.querySelector('.scene-hit[data-lit] .scene-label');
          return label ? getComputedStyle(label).opacity : null;
        })
      )
      .toBe('1');
    // After the radio it starts over from About me.
    await expect(object(page, 'me')).toHaveAttribute('data-lit', '', { timeout: 6000 });

    // Pointing at an object holds the loop, so its own name is the only one.
    await object(page, 'phone').hover();
    await expect(page.locator('.scene-hit[data-lit]')).toHaveCount(0);
    await page.waitForTimeout(3000);
    await expect(page.locator('.scene-hit[data-lit]')).toHaveCount(0);
    await page.mouse.move(2, 2);
    await expect(page.locator('.scene-hit[data-lit]')).toHaveCount(1, { timeout: 3000 });

    // Keyboard focus on an object holds it too, while its focus ring shows the name.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(object(page, 'me')).toBeFocused();
    await page.waitForTimeout(3000);
    await expect(page.locator('.scene-hit[data-lit]')).toHaveCount(0);
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await expect(page.locator('.scene-hit[data-lit]')).toHaveCount(1, { timeout: 3000 });

    // It keeps running after the scene has been used, and after a reload.
    await object(page, 'phone').click();
    await contactPanel(page).getByRole('button', { name: 'Close' }).click();
    await page.mouse.move(2, 2);
    await expect(page.locator('.scene-hit[data-lit]')).toHaveCount(1, { timeout: 5000 });
    await page.reload();
    await expect(page.locator('.scene-hit[data-lit]')).toHaveCount(1, { timeout: 5000 });
  });

  test('the sky is drawn on a canvas that stays out of the accessibility tree', async ({ page }) => {
    await page.goto('/');
    const canvas = page.locator('canvas.scene-stars');
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toHaveAttribute('aria-hidden', 'true');
    await expect(page.getByRole('img', { name: /rooftop/i })).toHaveCount(1);
  });
});

test.describe('panels', () => {
  test('me opens About; Escape closes it and hands focus back to me', async ({ page }) => {
    await page.goto('/');
    await object(page, 'me').click();
    await expect(aboutPanel(page)).toBeVisible();
    await expect(page).toHaveURL(/#\/about$/);
    await page.keyboard.press('Escape');
    await expect(aboutPanel(page)).toBeHidden();
    await expect(object(page, 'me')).toBeFocused();
    await expect(page).not.toHaveURL(/#\/about/);
  });

  test('the phone opens Contact; the X closes it', async ({ page }) => {
    await page.goto('/');
    await object(page, 'phone').click();
    const panel = contactPanel(page);
    await expect(panel).toBeVisible();
    await panel.getByRole('button', { name: 'Close' }).click();
    await expect(panel).toBeHidden();
    await expect(object(page, 'phone')).toBeFocused();
  });

  test('the tea opens Build Your Design, and coming back hands focus to the tea', async ({ page }) => {
    await page.goto('/');
    await object(page, 'tea').click();
    await expect(page).toHaveURL(/#\/build$/);
    await expect(page.getByText('Step 1 of 5')).toBeVisible();
    await page.goBack();
    await expect(object(page, 'tea')).toBeFocused();
    await expect(page).not.toHaveURL(/#\/build/);
  });

  test('a click outside the card closes the panel', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await object(page, 'phone').click();
    await expect(contactPanel(page)).toBeVisible();
    await page.mouse.click(12, 450);
    await expect(contactPanel(page)).toBeHidden();
  });

  test('Tab never reaches the page behind an open panel', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Tab order is a keyboard concern.');
    await page.goto('/');
    await object(page, 'phone').click();
    await expect(contactPanel(page)).toBeVisible();
    // A native modal dialog makes the page inert: after the last control,
    // focus may step out to the browser's own toolbar (the document body
    // here), then comes back into the dialog, but never onto the page.
    let visitsToClose = 0;
    for (let i = 0; i < 16; i++) {
      await page.keyboard.press('Tab');
      const where = await page.evaluate(() => {
        const a = document.activeElement;
        if (!a || a === document.body) return 'browser';
        if (!a.closest('dialog[open]')) return 'page';
        return a.getAttribute('aria-label') === 'Close' ? 'close' : 'dialog';
      });
      expect(where).not.toBe('page');
      if (where === 'close') visitsToClose += 1;
    }
    // Focus went round the dialog more than once.
    expect(visitsToClose).toBeGreaterThan(1);
  });

  test('the laptop flies into Work, and Back flies out to the rooftop', async ({ page }) => {
    await page.goto('/');
    await object(page, 'laptop').click();
    await expect(workPanel(page)).toBeVisible();
    await expect(page.locator('section.scene')).toHaveAttribute('data-zoom', '');
    await page.getByRole('button', { name: 'Back to the rooftop' }).click();
    await expect(workPanel(page)).toBeHidden();
    await expect(page.locator('section.scene')).not.toHaveAttribute('data-zoom', '');
    await expect(object(page, 'laptop')).toBeFocused();
  });

  test('deep links open their panel without the camera move, and Back closes it', async ({ page }) => {
    await page.goto('/#/work');
    await expect(workPanel(page)).toBeVisible();
    await expect(page.locator('section.scene')).not.toHaveAttribute('data-zoom', '');
    await page.getByRole('button', { name: 'Back to the rooftop' }).click();
    await expect(workPanel(page)).toBeHidden();

    // In-app: the browser's Back button closes the panel it opened.
    await object(page, 'me').click();
    await expect(aboutPanel(page)).toBeVisible();
    await page.goBack();
    await expect(aboutPanel(page)).toBeHidden();
  });

  test('Work lists every project as a link to its live site, and the filters narrow it', async ({ page }) => {
    await page.goto('/#/work');
    const panel = workPanel(page);
    const items = panel.locator('a.work-item');
    await expect(items).toHaveCount(PROJECT_COUNT);
    for (const href of await items.evaluateAll((links) => links.map((a) => a.getAttribute('href')))) {
      expect(href).toMatch(/^https:\/\//);
    }
    const all = panel.getByRole('button', { name: /^All/ });
    await expect(all).toHaveAttribute('aria-pressed', 'true');
    await panel.getByRole('button', { name: /^Clinics/ }).click();
    const clinics = await items.count();
    expect(clinics).toBeGreaterThan(0);
    expect(clinics).toBeLessThan(PROJECT_COUNT);
    await all.click();
    await expect(items).toHaveCount(PROJECT_COUNT);
  });

  test('every Work cover loads once Work opens', async ({ page }) => {
    await page.goto('/#/work');
    const card = page.locator('.work-card');
    await expect(card).toBeVisible();
    // Covers are lazy: bring the row into view, then slide it to the end so
    // every one is requested.
    const row = page.locator('.work-track');
    await row.scrollIntoViewIfNeeded();
    for (let i = 0; i < 12; i++) {
      await row.evaluate((el) => el.scrollBy(el.clientWidth, 0));
      await page.waitForTimeout(150);
    }
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...document.querySelectorAll('.work-cover img')].every((img) => img.complete && img.naturalWidth > 0)
        )
      )
      .toBe(true);
  });

  test('Work slides sideways as glass cards, and the arrows follow the reading direction', async ({ page }) => {
    for (const [lang, next, prev] of [
      ['en', 'Next project', 'Previous project'],
      ['ar', 'المشروع اللي بعده', 'المشروع اللي قبله'],
    ]) {
      await page.goto('/');
      await page.evaluate((l) => window.localStorage.setItem('ab-lang', l), lang);
      await page.goto('/#/work');
      await page.reload();
      const panel = page.locator('dialog[open]');
      const row = panel.locator('.work-track');
      await expect(row).toHaveCSS('scroll-snap-type', 'x mandatory');
      await expect(panel.locator('a.work-item.glass-card')).toHaveCount(PROJECT_COUNT);
      await expect(panel.getByRole('button', { name: prev })).toBeDisabled();
      await panel.getByRole('button', { name: next }).click();
      // scrollLeft runs negative under RTL: either way the row moved forward.
      await expect.poll(() => row.evaluate((el) => Math.abs(el.scrollLeft))).toBeGreaterThan(50);
      await expect(panel.getByRole('button', { name: prev })).toBeEnabled();
      await noOverflow(page);
    }
  });

  test('a missing cover hides the broken image instead of showing an icon', async ({ page }) => {
    await page.route(/\/projects\/.*\.webp/, (route) => route.fulfill({ status: 404, body: '' }));
    await page.goto('/#/work');
    await expect(page.locator('.work-cover img').first()).toHaveCSS('visibility', 'hidden');
  });

  test('me turns the scene over to About, and the back lands with every word in place', async ({ page }) => {
    await page.goto('/');
    await object(page, 'me').click();
    const panel = aboutPanel(page);
    await expect(panel).toBeVisible();
    // The front turns away while the word flies out of Ahmed.
    await expect(page.locator('section.scene')).toHaveAttribute('data-flip', '');
    await expect(panel.getByRole('heading', { name: 'About the guy with the tea' })).toBeVisible();
    await expect(panel.getByRole('img', { name: /from behind on the rooftop/ })).toBeVisible();
    await expect(panel.getByText(`${PROJECT_COUNT} sites live.`)).toBeVisible();
    // Landed: nothing is left animating, and the resting styles hold the look.
    await expect.poll(() => flipAnimations(page), { timeout: 8000 }).toBe(0);
    await expect(panel.locator('.about-face')).toHaveCSS('transform', 'none');
    await expect(panel.locator('.about-face')).toHaveCSS('opacity', '1');
  });

  test('a tap during the turn skips to the end', async ({ page }) => {
    await page.goto('/');
    await object(page, 'me').click();
    await expect(page.locator('section.scene')).toHaveAttribute('data-flip', '');
    await aboutDialog(page).click({ position: { x: 40, y: 300 } });
    await expect.poll(() => flipAnimations(page), { timeout: 1500 }).toBe(0);
    await expect(aboutPanel(page)).toBeVisible();
  });

  test('the X plays the turn back before the dialog closes, then hands focus to me', async ({ page }) => {
    await page.goto('/');
    await object(page, 'me').click();
    await expect.poll(() => flipAnimations(page), { timeout: 8000 }).toBe(0);
    await aboutPanel(page).getByRole('button', { name: 'Close' }).click();
    // The turn runs backwards while the dialog is still open.
    await expect
      .poll(() => page.evaluate(() => document.getAnimations().some((a) => a.playbackRate < 0)))
      .toBe(true);
    await expect(aboutDialog(page)).toHaveJSProperty('open', true);
    await expect(aboutPanel(page)).toBeHidden();
    await expect(object(page, 'me')).toBeFocused();
    // Home: nothing is left on the scene.
    await expect(page.locator('section.scene')).not.toHaveAttribute('data-flip', '');
    expect(await flipAnimations(page)).toBe(0);
    await expect(page.locator('section.scene')).toHaveCSS('transform', 'none');
  });

  test('the hint under the title takes you back to the rooftop', async ({ page }) => {
    await page.goto('/#/about');
    await expect(aboutPanel(page)).toBeVisible();
    await aboutPanel(page)
      .getByRole('button', { name: 'The laptop has my work. The tea starts yours.' })
      .click();
    await expect(aboutPanel(page)).toBeHidden();
    await expect(page).not.toHaveURL(/#\/about/);
  });

  test('a deep link opens About without the turn, and reduced motion never turns', async ({ page }) => {
    await page.goto('/#/about');
    await expect(aboutPanel(page)).toBeVisible();
    await expect(page.locator('section.scene')).not.toHaveAttribute('data-flip', '');
    await expect(page.locator('.about-word')).toHaveCSS('opacity', '0');
    await page.keyboard.press('Escape');
    await expect(aboutPanel(page)).toBeHidden();

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await object(page, 'me').click();
    await expect(aboutPanel(page)).toBeVisible();
    await expect(page.locator('section.scene')).not.toHaveAttribute('data-flip', '');
    await page.keyboard.press('Escape');
    await expect(aboutPanel(page)).toBeHidden();
    await expect(object(page, 'me')).toBeFocused();
  });

  test('About counts the live sites and the industries from the data, in both languages', async ({ page }) => {
    await page.goto('/#/about');
    const wall = page.locator('.about-wall');
    await expect(wall.locator('.about-wall-big')).toHaveText(`${PROJECT_COUNT} sites live.`);
    // "2 clinics, 5 brands, 4 studios": the industries add up to every site.
    const line = (await wall.locator('.about-wall-small').textContent()) ?? '';
    const counts = [...line.matchAll(/(\d+) (?:clinic|brand|studio)s?/g)].map((m) => Number(m[1]));
    expect(counts).toHaveLength(3);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(PROJECT_COUNT);

    await page.evaluate(() => window.localStorage.setItem('ab-lang', 'ar'));
    await page.reload();
    await expect(aboutDialog(page)).toHaveAttribute('aria-label', 'عنّي');
    await expect(aboutDialog(page).getByRole('heading', { level: 2 })).toHaveText('عن اللي عازمك على الشاي');
    // 3-10 take مواقع, 11 and up take موقع.
    const noun = PROJECT_COUNT >= 3 && PROJECT_COUNT <= 10 ? 'مواقع' : 'موقع';
    await expect(wall.locator('.about-wall-big')).toHaveText(`${PROJECT_COUNT} ${noun} لايف.`);
  });

  test('the words on the wall stay on the wall at every size, in both languages', async ({ page }) => {
    for (const lang of ['en', 'ar']) {
      await page.goto('/');
      await page.evaluate((l) => window.localStorage.setItem('ab-lang', l), lang);
      for (const size of [
        { width: 360, height: 740 },
        { width: 390, height: 844 },
        { width: 844, height: 390 },
        { width: 1024, height: 768 },
        { width: 1440, height: 900 },
      ]) {
        await page.setViewportSize(size);
        await page.goto('/#/about');
        await page.reload();
        await expect(aboutDialog(page)).toHaveJSProperty('open', true);
        const spill = await page.evaluate(() => {
          const wall = document.querySelector('.about-wall');
          const style = getComputedStyle(wall);
          const inner = wall.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
          return [...wall.children].map((line) => {
            const range = document.createRange();
            range.selectNodeContents(line);
            return range.getBoundingClientRect().width - inner;
          });
        });
        for (const px of spill) expect(px).toBeLessThanOrEqual(1);
        await noOverflow(page);
      }
    }
  });

  test('Contact offers every channel from Config, the email as text, and the Cairo time', async ({ page }) => {
    await page.goto('/');
    await object(page, 'phone').click();
    const panel = contactPanel(page);
    await expect(panel.getByRole('link', { name: /Message on WhatsApp/ })).toHaveAttribute(
      'href',
      /^https:\/\/wa\.me\/\d+$/
    );
    for (const name of CHANNELS.slice(1)) {
      await expect(panel.getByRole('link', { name, exact: true })).toBeVisible();
    }
    await expect(panel.locator('a[href^="mailto:"]')).toHaveCount(1);
    await expect(panel.getByText(/@/)).toBeVisible();
    await expect(panel.getByText('Available for new work · Mansoura')).toBeVisible();
    await expect(panel.locator('time')).toHaveText(/^\d{1,2}:\d{2}\s?(AM|PM)$/);
    await expect(panel.getByRole('img', { name: 'Ahmed Badway' })).toBeVisible();
  });
});

test.describe('menu', () => {
  test('opens from the corner, reaches every panel and the studio, and closes', async ({ page }) => {
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Open menu' });
    await button.click();
    const menu = menuPanel(page);
    await expect(menu).toBeVisible();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    for (const name of ['Home', 'Work', 'About', 'Contact']) {
      await expect(menu.getByRole('link', { name, exact: true })).toBeVisible();
    }
    await expect(menu.getByRole('link', { name: /Build your design/ })).toHaveAttribute('href', '#/build');

    // A panel opened from the menu hands focus back to the menu button.
    await menu.getByRole('link', { name: 'About', exact: true }).click();
    await expect(menu).toBeHidden();
    await expect(aboutPanel(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(aboutPanel(page)).toBeHidden();
    await expect(button).toBeFocused();

    await button.click();
    await menu.getByRole('button', { name: 'Close menu' }).click();
    await expect(menu).toBeHidden();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  test('the studio link opens Build Your Design', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await menuPanel(page).getByRole('link', { name: /Build your design/ }).click();
    await expect(page).toHaveURL(/#\/build$/);
    await expect(page.getByText('Step 1 of 5')).toBeVisible();
  });
});

test.describe('language', () => {
  test('switches to Arabic with RTL from the menu and persists across reloads', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('button', { name: 'العربية' }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('.scene .scene-line')).toHaveText('تجي نعملك موقع سوا؟ بس الأول نشرب شاي');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('.scene .scene-line')).toHaveText('تجي نعملك موقع سوا؟ بس الأول نشرب شاي');
    await expect(page.locator('html')).not.toHaveClass(/pre-ar/);
    // The wordmark stays English in both languages.
    await expect(page.locator('h1')).toHaveText('Ahmed Badway');
    await noOverflow(page);
  });
});

test.describe('reduced motion', () => {
  test('light still changes (glow, names) but nothing travels, and panels still open', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    // Reduce, never remove: the glow still breathes (opacity only) and the
    // intro tour still names the objects (Ahmed, 2026-12-13).
    const names = await page.evaluate(() =>
      [...document.querySelectorAll('.scene-glow img')].map((img) => getComputedStyle(img).animationName)
    );
    expect(names.slice(0, 4)).toEqual(['glow-pulse', 'glow-pulse', 'glow-pulse', 'glow-pulse']);
    await expect(object(page, 'me')).toHaveAttribute('data-lit', '');
    await expect(object(page, 'me').locator('.scene-label')).toHaveCSS('transform', 'none');

    await object(page, 'laptop').click();
    await expect(workPanel(page)).toBeVisible();
    await expect(page.locator('section.scene')).not.toHaveAttribute('data-zoom', '');
    const moving = await page.evaluate(() => document.querySelector('.scene-stage').getAnimations().length);
    expect(moving).toBe(0);
  });
});

test.describe('music', () => {
  test('the radio plays the music; until the track exists it says so and requests nothing', async ({
    page,
    request,
  }) => {
    const track = await hasTrack(request);
    const fetched = [];
    page.on('request', (req) => /ambient\.mp3/.test(req.url()) && fetched.push(req.url()));
    await page.goto('/');
    const radio = object(page, 'radio');
    const label = radio.locator('.scene-label');
    // On the rooftop the radio is the only music control.
    await expect(page.locator('.music')).toHaveCount(0);
    if (!track) {
      await expect(radio).toHaveAccessibleName(RADIO.waiting.en);
      await expect(radio).toHaveAttribute('aria-disabled', 'true');
      // A tap answers with the label (touch has no hover), and nothing loads.
      await radio.click({ force: true });
      await expect(radio).toHaveAttribute('data-says', '');
      await expect.poll(() => label.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
      await expect(page.locator('.scene-dial')).toHaveCount(0);
      expect(fetched).toEqual([]);
      return;
    }
    // Nothing downloads before the visitor asks, and nothing autoplays.
    await expect(radio).toHaveAccessibleName(RADIO.off.en);
    expect(fetched).toEqual([]);
    await radio.click();
    await expect(radio).toHaveAccessibleName(RADIO.on.en);
    await expect(page.locator('.scene-dial')).toHaveAttribute('data-on', '');
    expect(fetched.length).toBeGreaterThan(0);
    await radio.click();
    await expect(radio).toHaveAccessibleName(RADIO.off.en);
    await expect(page.locator('.scene-dial')).not.toHaveAttribute('data-on', '');
  });

  test('the music carries on from the radio to the player on /build, and back', async ({ page, request }) => {
    test.skip(!(await hasTrack(request)), 'Needs public/audio/ambient.mp3.');
    await page.goto('/');
    await object(page, 'radio').click();
    await expect(object(page, 'radio')).toHaveAccessibleName(RADIO.on.en);
    await object(page, 'tea').click();
    const pause = page.getByRole('button', { name: 'Pause music' });
    await expect(pause).toBeVisible();
    await pause.click();
    await expect(page.getByRole('button', { name: 'Play music' })).toBeVisible();
    await page.goBack();
    await expect(object(page, 'radio')).toHaveAccessibleName(RADIO.off.en);
  });

  test('on the Build Your Design page the player docks at the top and covers none of its controls', async ({
    page,
    request,
  }) => {
    const track = await hasTrack(request);
    for (const lang of ['en', 'ar']) {
      if (lang === 'ar') await page.addInitScript(() => window.localStorage.setItem('ab-lang', 'ar'));
      for (const size of [
        { width: 1440, height: 900 },
        { width: 375, height: 812 },
        { width: 812, height: 375 },
      ]) {
        await page.setViewportSize(size);
        await page.goto('/#/build');
        await expect(page.locator('.builder')).toBeVisible();
        if (!track) {
          // Nothing to play yet, so no player at all.
          await expect(page.locator('.music')).toHaveCount(0);
          continue;
        }
        const music = await page.locator('.music').boundingBox();
        expect(music.y + music.height).toBeLessThan(size.height / 2);
        const covered = await page.evaluate(
          (m) =>
            [...document.querySelectorAll('main a, main button, main input, main textarea')]
              .filter((el) => el.getClientRects().length > 0)
              .filter((el) => {
                const r = el.getBoundingClientRect();
                const w = Math.min(r.right, m.x + m.width) - Math.max(r.left, m.x);
                const h = Math.min(r.bottom, m.y + m.height) - Math.max(r.top, m.y);
                return w > 0.5 && h > 0.5;
              })
              .map((el) => el.getAttribute('aria-label') || el.textContent.trim().slice(0, 40)),
          music
        );
        expect(covered, `${lang} ${size.width}x${size.height}`).toEqual([]);
      }
    }
  });

  test('on /build the player never covers the menu button on a 320px phone, in either language', async ({
    page,
    request,
  }) => {
    test.skip(!(await hasTrack(request)), 'The player only shows once the track exists.');
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/#/build');
    for (const lang of ['en', 'ar']) {
      if (lang === 'ar') {
        await page.evaluate(() => window.localStorage.setItem('ab-lang', 'ar'));
        await page.reload();
      }
      await expect(page.locator('.music')).toBeVisible();
      await settle(page);
      const music = await page.locator('.music').boundingBox();
      const menu = await page.locator('.menu-button').boundingBox();
      const apart = music.x >= menu.x + menu.width || menu.x >= music.x + music.width;
      expect(apart, `player and menu overlap in ${lang}`).toBe(true);
      await noOverflow(page);
    }
  });
});

// Swap window.open so the WhatsApp link is captured instead of followed.
async function captureWindowOpen(page) {
  await page.evaluate(() => {
    window.open = (url) => {
      window.__openedUrl = url;
      return null;
    };
  });
}

test.describe('build your design studio', () => {
  test('five steps, edit from the summary, and every choice in the WhatsApp brief', async ({ page }) => {
    await page.goto('/#/build');
    await captureWindowOpen(page);
    const next = page.getByRole('button', { name: 'Next', exact: true });

    await expect(page.getByText('Step 1 of 5')).toBeVisible();
    // Step 1 moves on by itself once a type is picked.
    await page.getByRole('button', { name: /Clinic \/ Medical/ }).click();
    await expect(page.getByText('Step 2 of 5')).toBeVisible();
    await expect(page.getByRole('heading', { level: 2 })).toBeFocused();

    await page.getByRole('button', { name: 'Luxury' }).click();
    await page.getByRole('button', { name: 'Luxe Rosé' }).click();
    await next.click();

    await expect(page.getByText('Step 3 of 5')).toBeVisible();
    // Three size cards replace the old page counter.
    await expect(page.getByRole('button', { name: /^(Small|Medium|Large)/ })).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Fewer pages' })).toHaveCount(0);
    await page.getByRole('button', { name: /^Medium/ }).click();
    await page.getByRole('button', { name: 'Rush (1-2 wks)' }).click();
    await next.click();

    await expect(page.getByText('Arabic + English', { exact: false }).first()).toBeVisible();
    await page.getByRole('button', { name: /^Contact form/ }).click();
    await page.getByRole('button', { name: /^Online booking/ }).click();
    await next.click();

    await expect(page.getByText('Step 5 of 5')).toBeVisible();
    await page.getByLabel('Your name').fill('Mona Fathy');

    // Tap a summary line, change it, and come straight back.
    await page.getByRole('button', { name: /^Project .*Edit$/ }).click();
    await expect(page.getByText('Step 1 of 5')).toBeVisible();
    await page.getByRole('button', { name: /^SaaS Dashboard/ }).click();
    await expect(page.getByText('Step 1 of 5')).toBeVisible();
    await page.getByRole('button', { name: 'Back to summary' }).click();
    await expect(page.getByText('Step 5 of 5')).toBeVisible();
    await expect(page.getByLabel('Your name')).toHaveValue('Mona Fathy');

    await page.getByRole('button', { name: 'Send brief on WhatsApp' }).click();
    const url = decodeURIComponent(await page.evaluate(() => window.__openedUrl));
    expect(url).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    for (const part of [
      'SaaS Dashboard',
      'Luxury',
      'Luxe Rosé',
      'Medium (4-6 pages)',
      'Rush (1-2 wks)',
      'Contact form',
      'Online booking',
      'Arabic + English',
      'Mona Fathy',
    ]) {
      expect(url).toContain(part);
    }
    expect(url).not.toContain('Clinic / Medical');
  });

  test('a shared link can pick the project type, and an unknown type picks nothing', async ({ page }) => {
    await page.goto('/#/build?type=ecommerce');
    await expect(page.getByText('Step 1 of 5')).toBeVisible();
    for (const name of TYPES) {
      await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute(
        'aria-pressed',
        String(name === 'E-commerce')
      );
    }
    // The pick can still change, and a click moves on as usual.
    await page.getByRole('button', { name: 'Portfolio', exact: true }).click();
    await expect(page.getByText('Step 2 of 5')).toBeVisible();

    await page.goto('/#/build?type=spaceship');
    await page.reload();
    await expect(page.getByText('Step 1 of 5')).toBeVisible();
    for (const name of TYPES) {
      await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'false');
    }
  });

  test('the Arabic brief carries the choices in Arabic', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('ab-lang', 'ar'));
    await page.goto('/#/build');
    await captureWindowOpen(page);
    await page.getByRole('button', { name: /عيادة/ }).click();
    await expect(page.getByText('خطوة 2 من 5')).toBeVisible();
    await page.getByRole('button', { name: 'فخامة' }).click();
    const next = page.getByRole('button', { name: 'التالي', exact: true });
    await next.click();
    await page.getByRole('button', { name: /^متوسط/ }).click();
    await next.click();
    await page.getByRole('button', { name: /^حجز أونلاين/ }).click();
    await next.click();
    await page.getByRole('button', { name: 'ابعت الطلب على واتساب' }).click();
    const url = decodeURIComponent(await page.evaluate(() => window.__openedUrl));
    for (const part of ['عيادة / طبّي', 'فخامة', 'متوسط (4-6 صفحات)', 'حجز أونلاين']) {
      expect(url).toContain(part);
    }
  });

  test('on phones the preview opens from the dock as a sheet and closes', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'The dock and sheet are phone-only.');
    await page.goto('/#/build');
    const sheet = page.locator('dialog.builder-sheet');
    await expect(sheet).not.toBeVisible();
    await page.getByRole('button', { name: /Show preview/ }).click();
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('.pv')).toBeVisible();
    await page.getByRole('button', { name: 'Close preview' }).click();
    await expect(sheet).not.toBeVisible();
  });
});

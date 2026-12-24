import { test, expect } from '@playwright/test';

// End-to-end coverage for the portfolio. The server (build + vite preview) is
// started automatically by playwright.config.ts, which also serves the app
// under the GitHub-Pages base path, so every test just goes to '/'.
//
// The home is one interactive scene: Ahmed on a Cairo rooftop at night. Four
// objects lead on: me -> About, laptop -> Work and phone -> Contact open glass
// panels, and the tea glass lifts off the table into Build your design, where
// the visitor makes their website's brief as a glass of tea. A fifth, the old
// radio on the wall, plays the music. The glass menu in the top corner reaches
// everything else.

const PROJECT_COUNT = 11;
const CHANNELS = ['WhatsApp', 'Email', 'Instagram', 'GitHub'];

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
const workPanel = (page) => page.getByRole('dialog', { name: 'Late nights, live sites' });
// What Work tells a screen reader as the middle site changes: "Dasani, 1 of 11".
const workLive = (panel) => panel.locator('[aria-live="polite"]');
// Where a Work card floats across the room the cards float in, from 0 (its
// left edge) to 1 (its right). A slot is a point at its card's centre.
const across = (slot) =>
  slot.evaluate((el) => {
    const room = el.closest('.work-stage').getBoundingClientRect();
    return (el.getBoundingClientRect().left - room.left) / room.width;
  });
// Work is open and its cards have risen into place (they come up one after
// another as the page opens).
async function workReady(panel) {
  await expect(panel).toHaveAttribute('data-phase', 'in');
  await expect(panel.locator('.work-slot').nth(1)).toHaveCSS('opacity', '1');
}
const contactPanel = (page) => page.getByRole('dialog', { name: "Let's talk" });
const menuPanel = (page) => page.locator('dialog#site-menu');

// The tea page. Its questions, in both languages, and the dialog's name.
const TEA = {
  en: {
    name: 'Build your design',
    questions: ['What are we building?', 'How big is it?', 'Pick your colors'],
    ready: 'Your tea is ready',
    send: 'Send my tea to Ahmed',
  },
  ar: {
    name: 'اعمل تصميمك',
    questions: ['هنعمل موقع لإيه؟', 'كام صفحة تقريباً؟', 'تحب ألوانه إيه؟'],
    ready: 'شايك جاهز',
    send: 'ابعت الشاي لأحمد',
  },
};
const teaPage = (page, lang = 'en') => page.getByRole('dialog', { name: TEA[lang].name });

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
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
    expect(html).toContain('Late nights, live sites');
    expect(html.match(/class="work-card"/g)?.length).toBe(PROJECT_COUNT);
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
    await expect(teaPage(page).getByRole('heading', { name: TEA.en.questions[0] })).toBeVisible();
    await page.goBack();
    await expect(teaPage(page)).toBeHidden();
    await expect(object(page, 'tea')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('works in a browser that blocks storage', async ({ page }) => {
    const errors = collectErrors(page);
    await page.addInitScript(() => {
      for (const name of ['localStorage', 'sessionStorage']) {
        Object.defineProperty(window, name, {
          get() {
            throw new DOMException('Access is denied for this document.', 'SecurityError');
          },
        });
      }
    });
    await page.goto('/');
    // The prerendered page is there either way: the switch to Arabic only
    // works once the app is.
    await page.getByRole('button', { name: 'العربية' }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(object(page, 'me')).toHaveAccessibleName('عنّي');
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

  test('Tab reaches the menu and the language, then the objects in their glow order, in both languages', async ({
    page,
    request,
    isMobile,
  }) => {
    test.skip(isMobile, 'Tab order is a keyboard concern.');
    const radio = (await hasTrack(request)) ? RADIO.off : RADIO.waiting;
    const order = async () => {
      const names = [];
      for (let i = 0; i < 7; i++) {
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
    expect(await order()).toEqual(['Open menu', 'العربية', 'About me', 'See my work', 'Build your design', 'Contact me', radio.en]);
    await page.evaluate(() => window.localStorage.setItem('ab-lang', 'ar'));
    await page.reload();
    // The Arabic render replaces the prerendered English one; wait for it, so
    // the first Tab does not land on a node that is about to be swapped out.
    await expect(object(page, 'me')).toHaveAccessibleName('عنّي');
    expect(await order()).toEqual(['افتح القائمة', 'English', 'عنّي', 'شوف شغلي', 'اعمل تصميمك', 'كلّمني', radio.ar]);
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

  test('in a laptop window each sentence of the title keeps to one line and the hint stays off the arm', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A phone has its own layout.');
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    // Laptop screens, whole and with the browser's own bars taken off.
    for (const [width, height] of [[1280, 593], [1280, 720], [1366, 657], [1366, 768], [1440, 789], [1440, 900], [1536, 730], [1728, 990]]) {
      await page.setViewportSize({ width, height });
      const at = await page.evaluate(() => {
        const box = (selector) => document.querySelector(selector).getBoundingClientRect();
        const stage = box('.scene-stage');
        const hint = box('.scene-hint-inner');
        return {
          lines: [...document.querySelectorAll('.scene .scene-line > span')].map((sentence) => {
            const range = document.createRange();
            range.selectNodeContents(sentence);
            return range.getClientRects().length;
          }),
          left: (hint.left - stage.left) / stage.width,
          bottom: (hint.bottom - stage.top) / stage.height,
        };
      });
      expect(at.lines, `${width}x${height}`).toEqual([1, 1]);
      // Painted in the picture: the raised arm starts a third of the way down
      // and ends just short of the middle.
      expect(at.bottom < 0.34 || at.left > 0.485, `${width}x${height}: hint at ${at.left}, ${at.bottom}`).toBe(true);
    }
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
    // Every bubble is whole on screen, wherever its object stands.
    const cut = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.scene-label')]
        .filter((label) => {
          label.style.cssText = 'transform: none; transition: none; animation: none';
          const box = label.getBoundingClientRect();
          label.style.cssText = '';
          return box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight;
        })
        .map((label) => label.textContent)
    );
    expect(cut).toEqual([]);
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
    // The menu, the language, then me.
    await page.keyboard.press('Tab');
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

  test('the tea opens Build your design, and coming back hands focus to the tea', async ({ page }) => {
    await page.goto('/');
    await object(page, 'tea').click();
    await expect(page).toHaveURL(/#\/build$/);
    await expect(teaPage(page).getByRole('heading', { name: TEA.en.questions[0] })).toBeVisible();
    await page.goBack();
    await expect(teaPage(page)).toBeHidden();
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

  test('the laptop screen opens out into Work: the first site rides the camera in, then the page comes in', async ({
    page,
  }) => {
    await page.goto('/');
    // Every phase the Work dialog goes through, from before the tap.
    await page.evaluate(() => {
      const dialog = document.getElementById('work-title').closest('dialog');
      window.workPhases = [];
      new MutationObserver(() => window.workPhases.push(dialog.dataset.phase)).observe(dialog, {
        attributes: true,
        attributeFilter: ['data-phase'],
      });
    });
    await object(page, 'laptop').click();
    const panel = workPanel(page);
    await expect(panel).toHaveAttribute('data-phase', 'in');
    const phases = await page.evaluate(() => window.workPhases);
    expect(phases[0]).toBe('dive');
    expect(phases.at(-1)).toBe('in');
    // Landed: the first site is the page's background, whole and at rest.
    const layer = panel.locator('.work-bg-layer').first();
    await expect(layer).toHaveCSS('clip-path', 'none');
    await expect.poll(() => layer.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(panel.getByRole('heading', { level: 3 })).toHaveText('Dasani');
  });

  test('deep links open their panel without the camera move, and Back closes it', async ({ page }) => {
    await page.goto('/#/work');
    await expect(workPanel(page)).toBeVisible();
    await expect(workPanel(page)).toHaveAttribute('data-phase', 'in');
    await expect(page.locator('section.scene')).not.toHaveAttribute('data-zoom', '');
    await page.getByRole('button', { name: 'Back to the rooftop' }).click();
    await expect(workPanel(page)).toBeHidden();

    // In-app: the browser's Back button closes the panel it opened.
    await object(page, 'me').click();
    await expect(aboutPanel(page)).toBeVisible();
    await page.goBack();
    await expect(aboutPanel(page)).toBeHidden();
  });

  test('Work floats every project as a card linked to its live site, and the filter narrows the row', async ({
    page,
  }) => {
    await page.goto('/#/work');
    const panel = workPanel(page);
    await workReady(panel);
    const cards = panel.locator('a.work-card');
    await expect(cards).toHaveCount(PROJECT_COUNT);
    for (const href of await cards.evaluateAll((links) => links.map((a) => a.getAttribute('href')))) {
      expect(href).toMatch(/^https:\/\//);
    }
    // Only the card in the middle is a tab stop, and the gold button goes to
    // the same site.
    const middle = panel.locator('a.work-card[tabindex="0"]');
    await expect(middle).toHaveCount(1);
    await expect(panel.getByRole('link', { name: /^Visit site/ })).toHaveAttribute(
      'href',
      await middle.getAttribute('href')
    );
    await expect(panel.locator('.work-dots span')).toHaveCount(PROJECT_COUNT);

    const all = panel.getByRole('button', { name: /^All/ });
    await expect(all).toHaveAttribute('aria-pressed', 'true');
    const chip = panel.getByRole('button', { name: /^Clinics/ });
    const clinics = Number(await chip.locator('.filter-count').textContent());
    expect(clinics).toBeGreaterThan(0);
    expect(clinics).toBeLessThan(PROJECT_COUNT);
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await expect(panel.locator('.work-dots span')).toHaveCount(clinics);
    await expect(panel.locator('.work-slot:not([aria-hidden])')).toHaveCount(clinics);
    await expect(workLive(panel)).toHaveText(new RegExp(`, 1 of ${clinics}$`));
    await expect(panel.locator('.work-meta')).toContainText('Clinics');
    await all.click();
    await expect(panel.locator('.work-dots span')).toHaveCount(PROJECT_COUNT);
  });

  test('the next site waits on the reading side, and the arrows follow the reading direction', async ({ page }) => {
    for (const [lang, next, prev, of] of [
      ['en', 'Next project', 'Previous project', 'of'],
      ['ar', 'المشروع اللي بعده', 'المشروع اللي قبله', 'من'],
    ]) {
      await page.goto('/');
      await page.evaluate((l) => window.localStorage.setItem('ab-lang', l), lang);
      await page.goto('/#/work');
      await page.reload();
      const panel = page.locator('dialog[open]');
      await workReady(panel);
      await expect(panel.getByRole('button', { name: prev })).toBeDisabled();
      // English reads on to the right, Arabic to the left.
      const second = panel.locator('.work-slot').nth(1);
      if (lang === 'en') await expect.poll(() => across(second)).toBeGreaterThan(0.6);
      else await expect.poll(() => across(second)).toBeLessThan(0.4);
      await panel.getByRole('button', { name: next }).click();
      await expect(second).toHaveAttribute('data-active', '');
      await expect.poll(() => across(second)).toBeCloseTo(0.5, 1);
      await expect(panel.getByRole('button', { name: prev })).toBeEnabled();
      await expect(workLive(panel)).toHaveText(new RegExp(` 2 ${of} ${PROJECT_COUNT}$`));
      await noOverflow(page);
    }
  });

  test('a tap on a card at the side brings it to the middle, and a tap on the middle one opens its site', async ({
    page,
    context,
  }) => {
    // The live sites, answered here so the test stays offline.
    await context.route(/^https:\/\//, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Live site</title>' })
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/work');
    const panel = workPanel(page);
    await workReady(panel);
    const popups = [];
    page.on('popup', (popup) => popups.push(popup));
    // The cards float and never hold still, hence force.
    const second = panel.locator('.work-slot').nth(1);
    const card = second.locator('a.work-card');
    await card.click({ force: true });
    await expect(second).toHaveAttribute('data-active', '');
    await expect(panel.getByRole('heading', { level: 3 })).toHaveText('Nefeera');
    await expect.poll(() => across(second)).toBeCloseTo(0.5, 1);
    const [popup] = await Promise.all([page.waitForEvent('popup'), card.click({ force: true })]);
    await popup.waitForLoadState();
    expect(popup.url()).toBe(await card.getAttribute('href'));
    expect(popups).toHaveLength(1);
  });

  test('a drag moves the row along and opens nothing', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/work');
    const panel = workPanel(page);
    await workReady(panel);
    let popups = 0;
    page.on('popup', () => (popups += 1));
    const room = await panel.locator('.work-stage').boundingBox();
    const y = room.y + room.height * 0.45;
    await page.mouse.move(room.x + room.width * 0.6, y);
    await page.mouse.down();
    await page.mouse.move(room.x + room.width * 0.2, y, { steps: 12 });
    await page.mouse.up();
    await expect(panel.getByRole('button', { name: 'Previous project' })).toBeEnabled();
    await expect(workLive(panel)).not.toHaveText(new RegExp(` 1 of ${PROJECT_COUNT}$`));
    await page.waitForTimeout(300);
    expect(popups).toBe(0);
  });

  test('the keyboard walks the row, and focus stays on the card in the middle', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Arrow keys are a keyboard concern.');
    await page.goto('/#/work');
    const panel = workPanel(page);
    await workReady(panel);
    const cards = panel.locator('a.work-card');
    await cards.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(cards.nth(1)).toBeFocused();
    await page.keyboard.press('End');
    await expect(cards.nth(PROJECT_COUNT - 1)).toBeFocused();
    await expect(panel.getByRole('button', { name: 'Next project' })).toBeDisabled();
    await page.keyboard.press('Home');
    await expect(cards.first()).toBeFocused();
    await expect(panel.locator('a.work-card[tabindex="0"]')).toHaveCount(1);
  });

  test('an arrow button keeps focus at the last site, and the arrow keys carry on from there', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Arrow keys are a keyboard concern.');
    await page.goto('/#/work');
    const panel = workPanel(page);
    await workReady(panel);
    const next = panel.getByRole('button', { name: 'Next project' });
    await next.focus();
    await page.keyboard.press('End');
    await expect(next).toBeDisabled();
    await expect(next).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(workLive(panel)).toHaveText(new RegExp(` ${PROJECT_COUNT - 1} of ${PROJECT_COUNT}$`));
  });

  test('a site passed before its video has loaded plays it when it comes back', async ({ page }) => {
    // The videos stay on their way until the row has moved on.
    let arrive;
    const arrived = new Promise((resolve) => {
      arrive = resolve;
    });
    await page.route(/\/work\/.*\.mp4$/, async (route) => {
      await arrived;
      await route.continue();
    });
    await page.goto('/#/work');
    const h264 = await page.evaluate(() => document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E"'));
    test.skip(!h264, 'This browser has no H.264.');
    const panel = workPanel(page);
    await workReady(panel);
    const video = panel.locator('.work-bg video').first();
    await expect(video).toHaveJSProperty('paused', false);
    const next = panel.getByRole('button', { name: 'Next project' });
    await next.click();
    await next.click();
    await expect(video).toHaveJSProperty('paused', true);
    arrive();
    const previous = panel.getByRole('button', { name: 'Previous project' });
    await previous.click();
    await previous.click();
    await expect.poll(() => video.evaluate((el) => el.currentTime)).toBeGreaterThan(0);
  });

  test('every Work cover loads as its card comes by', async ({ page }) => {
    await page.goto('/#/work');
    const panel = workPanel(page);
    await workReady(panel);
    const next = panel.getByRole('button', { name: 'Next project' });
    for (let n = 2; n <= PROJECT_COUNT; n++) {
      await next.click();
      await expect(workLive(panel)).toHaveText(new RegExp(` ${n} of ${PROJECT_COUNT}$`));
    }
    await expect(next).toBeDisabled();
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...document.querySelectorAll('.work-card img')].every((img) => img.complete && img.naturalWidth > 0)
        )
      )
      .toBe(true);
  });

  test('a missing cover hides the broken image instead of showing an icon', async ({ page }) => {
    await page.route(/\/projects\/.*\.webp/, (route) => route.fulfill({ status: 404, body: '' }));
    await page.goto('/#/work');
    await expect(page.locator('.work-card img').first()).toHaveCSS('visibility', 'hidden');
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
    await aboutPanel(page).getByRole('button', { name: 'Back to the rooftop' }).click();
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
    // In Arabic too, focus starts on the X, not on the hint above it.
    await expect(aboutDialog(page).locator('.roof-back')).toBeFocused();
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
  test('opens from the corner, reaches every panel and the tea, and closes', async ({ page }) => {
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

  test('the menu link opens Build your design', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await menuPanel(page).getByRole('link', { name: /Build your design/ }).click();
    await expect(page).toHaveURL(/#\/build$/);
    await expect(teaPage(page).getByRole('heading', { name: TEA.en.questions[0] })).toBeVisible();
  });
});

test.describe('language', () => {
  test('switches to Arabic with RTL straight from the rooftop and persists across reloads', async ({ page }) => {
    await page.goto('/');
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
    const work = workPanel(page);
    await expect(work).toBeVisible();
    await expect(page.locator('section.scene')).not.toHaveAttribute('data-zoom', '');
    const moving = await page.evaluate(() => document.querySelector('.scene-stage').getAnimations().length);
    expect(moving).toBe(0);
    // No dive into the screen: the page fades in, the sites' videos rest on
    // their first frame, and the next site still comes in.
    await expect(work).toHaveAttribute('data-phase', 'in');
    const videos = work.locator('.work-bg video');
    await expect.poll(() => videos.count()).toBeGreaterThan(0);
    await work.getByRole('button', { name: 'Next project' }).click();
    await expect(work.getByRole('heading', { level: 3 })).toHaveText('Nefeera');
    expect(await videos.evaluateAll((all) => all.every((video) => video.paused))).toBe(true);
  });
});

test.describe('reduced transparency', () => {
  test('the controls that float on a picture turn solid, and stay solid under the pointer', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium can be asked for this setting.');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
    });
    const solid = async (selector) => {
      const control = page.locator(selector).first();
      for (const hover of [false, true]) {
        if (hover) await control.hover();
        await control.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
        await expect(control).toHaveCSS('backdrop-filter', 'none');
        // See-through colours carry an alpha: "oklch(0.24 0.03 258 / 0.55)".
        await expect(control).toHaveCSS('background-color', /^oklch\([^/]+\)$/);
      }
    };
    await page.goto('/');
    await solid('.menu-button');
    for (const [route, controls] of Object.entries({
      about: ['dialog[open] .roof-back'],
      work: ['.work-back', '.work-step'],
      build: ['dialog[open] .roof-back'],
    })) {
      await page.goto(`/#/${route}`);
      await page.reload();
      for (const selector of controls) await solid(selector);
    }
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
    // The dial lights at once; the request reaches the test a moment later.
    await expect.poll(() => fetched.length).toBeGreaterThan(0);
    await radio.click();
    await expect(radio).toHaveAccessibleName(RADIO.off.en);
    await expect(page.locator('.scene-dial')).not.toHaveAttribute('data-on', '');
  });

  test('the music stops when the visitor leaves the tab and comes back when they do', async ({ page, request }) => {
    test.skip(!(await hasTrack(request)), 'There is no track yet.');
    // The player is not in the page, so keep hold of it as it is made.
    await page.addInitScript(() => {
      const { Audio } = window;
      window.Audio = function (src) {
        window.player = new Audio(src);
        return window.player;
      };
    });
    const player = () => page.evaluate(() => ({ playing: !window.player.paused, volume: window.player.volume }));
    // A page under test never really leaves the screen, so it is told it did.
    const leave = (hidden) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    await page.goto('/');
    const radio = object(page, 'radio');
    await radio.click();
    await expect.poll(player).toEqual({ playing: true, volume: 0.6 });

    await leave(true);
    expect((await player()).playing).toBe(false);
    // The radio is still on: only the visitor has gone.
    await expect(radio).toHaveAccessibleName(RADIO.on.en);
    await leave(false);
    await expect.poll(player).toEqual({ playing: true, volume: 0.6 });

    // Turned off, it stays off.
    await radio.click();
    await expect.poll(player).toEqual({ playing: false, volume: 0 });
    await leave(true);
    await leave(false);
    expect((await player()).playing).toBe(false);
  });
});

// The glass takes a few seconds with each answer (the hot water and the
// spoon the longest).
const BREW = { timeout: 15_000 };

// The page's code, which is only fetched for a visitor who goes for the tea.
const TEA_FILE = /\/assets\/TeaPanel-[\w-]+\.js$/;

const teaRing = (page, lang = 'en') => teaPage(page, lang).locator('.tea-ring');

// The bubbles drift round the glass, so a click skips Playwright's wait for a
// target that holds still.
const answer = (page, name, lang = 'en') =>
  teaRing(page, lang).getByRole('button', { name, exact: true }).click({ force: true });

// Answers the three questions, each once the glass is ready for it.
async function makeTea(page, answers, lang = 'en') {
  const { questions, ready } = TEA[lang];
  for (const [i, name] of answers.entries()) {
    await expect(teaPage(page, lang).getByRole('heading', { name: questions[i] })).toBeVisible(BREW);
    await answer(page, name, lang);
  }
  await expect(teaPage(page, lang).getByRole('heading', { name: ready })).toBeVisible(BREW);
}

async function onScreen(page, locator) {
  const box = await locator.boundingBox();
  const { width, height } = page.viewportSize();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y + box.height).toBeLessThanOrEqual(height);
}

test.describe('build your design (the tea)', () => {
  test('the tea lifts off the table, three answers make it, and it goes to Ahmed on WhatsApp', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/');
    await object(page, 'tea').click();
    await expect(page).toHaveURL(/#\/build$/);
    const tea = teaPage(page);
    await expect(tea).toBeVisible();
    // The rooftop stays behind the page, softened.
    await expect(page.locator('section.scene')).toHaveAttribute('data-tea', '');
    await expect(teaRing(page).getByRole('button')).toHaveCount(5);

    await makeTea(page, ['Clinic', '4-6 pages', 'Black & Gold']);
    // Every answer is a circle beside the glass.
    for (const name of [
      'Change the website type: Clinic',
      'Change the size: 4-6 pages',
      'Change the colors: Black & Gold',
    ]) {
      await expect(tea.getByRole('button', { name })).toBeVisible();
      await onScreen(page, tea.getByRole('button', { name }));
    }
    const send = tea.getByRole('link', { name: 'Send my tea to Ahmed' });
    await expect(send).toBeFocused();
    await expect(send).toHaveAttribute('target', '_blank');
    await onScreen(page, send);
    const brief = decodeURIComponent(await send.getAttribute('href'));
    expect(brief).toMatch(/^https:\/\/wa\.me\/\d+\?text=Hi Ahmed/);
    for (const line of ['Website: Clinic', 'Size: 4-6 pages', 'Colors: Black & Gold']) {
      expect(brief).toContain(line);
    }
    await noOverflow(page);

    // Escape takes the glass back to the table, and focus back to the tea.
    await page.keyboard.press('Escape');
    await expect(tea).toBeHidden();
    await expect(object(page, 'tea')).toBeFocused();
    await expect(page.locator('section.scene')).not.toHaveAttribute('data-tea', '');
    expect(errors).toEqual([]);
  });

  test('a picked circle asks its question again, and the brief follows the new answer', async ({ page }) => {
    await page.goto('/#/build');
    await makeTea(page, ['Shop', '1 page', 'Navy & Silver']);
    const tea = teaPage(page);
    const size = tea.getByRole('button', { name: 'Change the size: 1 page' });
    await size.click();
    await expect(size).toHaveAttribute('aria-expanded', 'true');
    await expect(tea.getByRole('heading', { name: 'How big is it?' })).toBeVisible();
    await expect(tea.getByText('change the sugar')).toBeVisible();
    await expect(teaRing(page).getByRole('button', { name: '1 page', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    // The WhatsApp button steps aside while a question is open.
    await expect(tea.getByRole('link', { name: 'Send my tea to Ahmed' })).toBeHidden();

    await answer(page, '7-10 pages');
    await expect(tea.getByRole('heading', { name: 'Your tea is ready' })).toBeVisible(BREW);
    await expect(tea.getByRole('button', { name: 'Change the size: 7-10 pages' })).toBeVisible();
    const brief = decodeURIComponent(await tea.getByRole('link', { name: 'Send my tea to Ahmed' }).getAttribute('href'));
    expect(brief).toContain('Size: 7-10 pages');
    expect(brief).not.toContain('1 page');

    // Tapping the circle being changed puts its question away.
    const type = tea.getByRole('button', { name: 'Change the website type: Shop' });
    await type.click();
    await expect(type).toHaveAttribute('aria-expanded', 'true');
    await type.click();
    await expect(type).toHaveAttribute('aria-expanded', 'false');
    await expect(tea.getByRole('heading', { name: 'Your tea is ready' })).toBeVisible();
  });

  test('a shared link can bring the website type, and an unknown one asks from the start', async ({ page }) => {
    // The old studio's "ecommerce" is the shop.
    await page.goto('/#/build?type=ecommerce');
    const tea = teaPage(page);
    await expect(tea.getByRole('button', { name: 'Change the website type: Shop' })).toBeVisible(BREW);
    await expect(tea.getByRole('heading', { name: 'How big is it?' })).toBeVisible(BREW);

    await page.goto('/#/build?type=spaceship');
    await page.reload();
    await expect(tea.getByRole('heading', { name: 'What are we building?' })).toBeVisible();
    await expect(teaRing(page).getByRole('button')).toHaveCount(5);
    await expect(tea.locator('.tea-pick')).toHaveCount(0);
  });

  test('closing mid-brew takes the glass back, and the answers are still there when it opens again', async ({ page }) => {
    await page.goto('/');
    await object(page, 'tea').click();
    const tea = teaPage(page);
    await expect(teaRing(page).getByRole('button')).toHaveCount(5);
    await answer(page, 'Company');
    await page.keyboard.press('Escape');
    await expect(tea).toBeHidden();
    await expect(object(page, 'tea')).toBeFocused();

    await object(page, 'tea').click();
    await expect(tea.getByRole('button', { name: 'Change the website type: Company' })).toBeVisible();
    await expect(tea.getByRole('heading', { name: 'How big is it?' })).toBeVisible(BREW);
  });

  test('the keyboard makes the tea: each new question puts focus on its first answer', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A keyboard concern.');
    await page.goto('/');
    await object(page, 'tea').focus();
    await page.keyboard.press('Enter');
    const first = teaRing(page).getByRole('button').first();
    await expect(first).toHaveText('Portfolio');
    await expect(first).toBeFocused(BREW);
    await page.keyboard.press('Enter');
    await expect(first).toHaveText('1 page', BREW);
    await expect(first).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(first).toHaveText('Black & White', BREW);
    await page.keyboard.press('Enter');
    await expect(teaPage(page).getByRole('link', { name: 'Send my tea to Ahmed' })).toBeFocused(BREW);
  });

  test('in Arabic the tea asks, answers and writes the brief in Arabic, from the right', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('ab-lang', 'ar'));
    await page.goto('/#/build');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await makeTea(page, ['عيادة', '2-3 صفحات', 'كريمي وبني'], 'ar');
    const tea = teaPage(page, 'ar');
    const send = tea.getByRole('link', { name: TEA.ar.send });
    const brief = decodeURIComponent(await send.getAttribute('href'));
    for (const line of ['أهلاً يا أحمد', 'الموقع: عيادة', 'الحجم: 2-3 صفحات', 'الألوان: كريمي وبني']) {
      expect(brief).toContain(line);
    }
    // The first answer's circle is on the side Arabic starts from.
    const type = await tea.getByRole('button', { name: 'غيّر نوع الموقع: عيادة' }).boundingBox();
    expect(type.x + type.width / 2).toBeGreaterThan(page.viewportSize().width / 2);
    await onScreen(page, send);
    await noOverflow(page);
  });

  test('with no connection the rooftop stays up, the tea says so, and the next tap opens it', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await context.setOffline(true);
    const tea = object(page, 'tea');
    await tea.click();
    await expect(tea).toHaveAccessibleName('No connection? Tap again');
    await expect(tea.locator('.scene-label')).toHaveCSS('opacity', '1');
    await expect(page.locator('.scene [role="status"]')).toHaveText('Build your design: No connection? Tap again');
    await expect(page).not.toHaveURL(/#\/build/);

    await context.setOffline(false);
    await tea.click();
    await expect(teaPage(page).getByRole('heading', { name: TEA.en.questions[0] })).toBeVisible();
    await expect(tea.locator('.scene-label')).toHaveText('Build your design');
  });

  test('in a tab left open through a deploy the tea reloads the page, once', async ({ page }) => {
    // The old build's file is gone; a fresh page brings the new build's, and
    // then, in the second round, that one is missing too.
    for (const back of [true, false]) {
      let reloads = 0;
      const count = (request) => {
        if (request.isNavigationRequest()) reloads += 1;
      };
      await page.route(TEA_FILE, (route) =>
        back && reloads ? route.continue() : route.fulfill({ status: 404, body: '' })
      );
      await page.goto('/');
      page.on('request', count);
      await object(page, 'tea').click();
      if (back) await expect(teaPage(page).getByRole('heading', { name: TEA.en.questions[0] })).toBeVisible();
      else await expect(object(page, 'tea')).toHaveAttribute('data-says', '');
      expect(reloads).toBe(1);
      page.off('request', count);
      await page.unroute(TEA_FILE);
    }
  });

  test('with reduced motion the glass fades in where it stands, and the tea is still made', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await object(page, 'tea').click();
    const tea = teaPage(page);
    await expect(tea).toBeVisible();
    // Nothing travels: the glass makes no trip and the camera does not push in.
    expect(await page.evaluate(() => document.querySelector('.tea-lift').getAnimations().length)).toBe(0);
    expect(await page.evaluate(() => document.querySelector('.scene').style.getPropertyValue('--tea-push'))).toBe('1');
    await makeTea(page, ['Restaurant', '1 page', 'Olive & Beige']);
    await expect(tea.getByRole('link', { name: 'Send my tea to Ahmed' })).toBeVisible();
  });
});

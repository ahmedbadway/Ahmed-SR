import { test, expect } from '@playwright/test';

// End-to-end coverage for the portfolio. The server (build + vite preview) is
// started automatically by playwright.config.ts, which also serves the app
// under the GitHub-Pages base path, so every test just goes to '/'.
//
// The home is one interactive scene: Ahmed on a Cairo rooftop at night. Three
// objects open glass panels (me -> About, laptop -> Work, phone -> Contact),
// and the glass menu in the top corner reaches everything else.

const PROJECT_COUNT = 11;
const CHANNELS = ['WhatsApp', 'Email', 'Instagram', 'GitHub'];

const object = (page, id) => page.locator(`.scene-hit[data-obj="${id}"]`);
const aboutPanel = (page) => page.getByRole('dialog', { name: 'About' });
const workPanel = (page) => page.getByRole('dialog', { name: 'Selected work' });
const contactPanel = (page) => page.getByRole('dialog', { name: "Let's talk" });
const menuPanel = (page) => page.locator('dialog#site-menu');

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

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
    // Work, About (all three tabs) and Contact are in the HTML before any
    // JavaScript runs, so search engines and slow phones get the content.
    expect(html).toContain('Selected work');
    expect(html.match(/class="work-item/g)?.length).toBe(PROJECT_COUNT);
    expect(html).toContain('How a project runs');
    expect(html).toContain('Available for new work');
    expect(html).toMatch(/rel="preload" as="image" href="[^"]*hero-scene\.webp"[^>]*fetchpriority="high"/);
    expect(html).toMatch(/rel="preload"[^>]+AbSansLatin/);
  });

  test('logs no errors while every panel opens and closes', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/');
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
    expect(errors).toEqual([]);
  });
});

test.describe('rooftop scene', () => {
  test('the picture, the stars and the three glow layers share one stage at every size', async ({ page }) => {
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
      expect(offsets).toHaveLength(4);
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

  test('each object is a link to its panel and at least 44px each way', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    for (const [id, href, name] of [
      ['me', '#/about', 'About me'],
      ['laptop', '#/work', 'See my work'],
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

  test('the title is one h1 in the sky, and the hint shows once ever', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Ahmed Badway');
    const hint = page.locator('.scene-hint-inner');
    await expect(hint).toBeVisible();
    await expect(hint).toHaveText('Tap the glowing things');

    await object(page, 'phone').click();
    await expect(page.locator('html')).toHaveClass(/hint-seen/);
    await page.keyboard.press('Escape');

    // index.html hides it before the first paint on the next visit.
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/hint-seen/);
    await expect(hint).toBeHidden();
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
    // Covers are lazy: scroll the layer to the end so every one is requested.
    for (let i = 0; i < 12; i++) {
      await card.evaluate((el) => el.scrollBy(0, el.clientHeight));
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

  test('a missing cover hides the broken image instead of showing an icon', async ({ page }) => {
    await page.route(/\/projects\/.*\.webp/, (route) => route.fulfill({ status: 404, body: '' }));
    await page.goto('/#/work');
    await expect(page.locator('.work-cover img').first()).toHaveCSS('visibility', 'hidden');
  });

  test('About has three tabs that switch with the arrow keys', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Arrow keys are a keyboard concern.');
    await page.goto('/#/about');
    const panel = aboutPanel(page);
    const tabs = panel.getByRole('tab');
    await expect(tabs).toHaveCount(3);
    await panel.getByRole('tab', { name: 'About' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(panel.getByRole('tab', { name: 'Services' })).toHaveAttribute('aria-selected', 'true');
    await expect(panel.getByRole('tabpanel', { name: 'Services' })).toBeVisible();
    await page.keyboard.press('End');
    await expect(panel.getByRole('tab', { name: 'Process' })).toBeFocused();
    await expect(panel.getByRole('heading', { name: 'How a project runs' })).toBeVisible();
  });

  test('About states plain facts, with the live-site count taken from the data', async ({ page }) => {
    await page.goto('/#/about');
    const facts = aboutPanel(page).locator('dl');
    await expect(facts.locator('dt')).toHaveCount(4);
    await expect(facts).toContainText(`${PROJECT_COUNT} sites, and every one is open to visit`);
  });

  test('the Arabic site count uses the plural form that fits the number', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('ab-lang', 'ar'));
    await page.goto('/#/about');
    // 3-10 take مواقع, 11 and up take موقع.
    const noun = PROJECT_COUNT >= 3 && PROJECT_COUNT <= 10 ? 'مواقع' : 'موقع';
    await expect(page.locator('dialog dl').first()).toContainText(`${PROJECT_COUNT} ${noun}،`);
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
    await expect(menu.getByRole('link', { name: /Start a project/ })).toHaveAttribute('href', '#/build');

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
    await menuPanel(page).getByRole('link', { name: /Start a project/ }).click();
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
    await expect(page.locator('.scene-role')).toHaveText('مطوّر واجهات ومصمّم مواقع من مصر');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('.scene-role')).toHaveText('مطوّر واجهات ومصمّم مواقع من مصر');
    await expect(page.locator('html')).not.toHaveClass(/pre-ar/);
    // The wordmark stays English in both languages.
    await expect(page.locator('h1')).toHaveText('Ahmed Badway');
    await noOverflow(page);
  });
});

test.describe('reduced motion', () => {
  test('the glow holds still, the camera does not move, and panels still open', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const names = await page.evaluate(() =>
      [...document.querySelectorAll('.scene-glow img')].map((img) => getComputedStyle(img).animationName)
    );
    expect(names).toEqual(['none', 'none', 'none']);
    // A soft glow stays visible.
    const opacity = await page.locator('.scene-glow').first().evaluate((el) => Number(getComputedStyle(el).opacity));
    expect(opacity).toBeGreaterThan(0.3);

    await object(page, 'laptop').click();
    await expect(workPanel(page)).toBeVisible();
    await expect(page.locator('section.scene')).not.toHaveAttribute('data-zoom', '');
    const moving = await page.evaluate(() => document.querySelector('.scene-stage').getAnimations().length);
    expect(moving).toBe(0);
  });
});

test.describe('music', () => {
  test('the player stays hidden until public/audio/ambient.mp3 exists, and never autoplays', async ({ page, request }) => {
    const res = await request.get('audio/ambient.mp3');
    const hasAudio = res.ok() && /audio/.test(res.headers()['content-type'] ?? '');
    await page.goto('/');
    if (!hasAudio) {
      await expect(page.locator('.music')).toHaveCount(0);
      return;
    }
    await expect(page.getByRole('group', { name: 'Stay with me' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Play music' })).toBeVisible();
    expect(await page.locator('audio').evaluate((a) => a.paused)).toBe(true);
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

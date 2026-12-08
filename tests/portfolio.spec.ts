import { test, expect } from '@playwright/test';

// End-to-end coverage for the portfolio. The server (build + vite preview) is
// started automatically by playwright.config.ts, which also serves the app
// under the GitHub-Pages base path, so every test just goes to '/'.

const PROJECT_COUNT = 10;

// Real wheel input, not a raw scrollTo jump: Lenis drives window.scrollY from
// wheel events the same way it does for a visitor.
async function wheelDown(page, steps = 12, delta = 400) {
  await page.mouse.move(200, 200);
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, delta);
    await page.waitForTimeout(60);
  }
}

test.describe('page shell', () => {
  test('loads with the correct title, meta, and no horizontal overflow', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Ahmed Badway/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og\.jpg$/);

    const { doc, win } = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      win: window.innerWidth,
    }));
    expect(doc).toBeLessThanOrEqual(win + 1);
  });

  test('ships prerendered HTML so content paints before JavaScript', async ({ request }) => {
    const res = await request.get('/');
    const html = await res.text();
    expect(html).toContain('id="work"');
    expect(html).toContain('Selected work');
    expect(html).toMatch(/rel="preload"[^>]+AbSansLatin/);
  });

  test('has no animated background layers and no canvas', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.site-backdrop')).toHaveCount(1);
    await expect(page.locator('.gradient-mesh')).toHaveCount(0);
    await expect(page.locator('canvas')).toHaveCount(0);
  });

  test('every home section exists once', async ({ page }) => {
    await page.goto('/');
    for (const id of ['hero', 'work', 'services', 'about', 'contact']) {
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
  });

  test('logs no errors while scrolling the whole page', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto('/');
    await wheelDown(page, 40);
    expect(errors).toEqual([]);
  });
});

test.describe('hero', () => {
  test('primary CTA opens the Build Your Design studio', async ({ page }) => {
    await page.goto('/');
    await page.locator('#hero').getByRole('button', { name: 'Start a project' }).click();
    await expect(page).toHaveURL(/#\/build$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Build your');
  });

  test('secondary CTA scrolls to the work grid', async ({ page }) => {
    await page.goto('/');
    await page.locator('#hero').getByRole('button', { name: 'See the work' }).click();
    await expect
      .poll(async () => page.evaluate(() => document.getElementById('work').getBoundingClientRect().top))
      .toBeLessThan(200);
  });
});

test.describe('work', () => {
  test('features four projects as large cards linking to live sites', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('#work [data-featured] > li');
    await expect(cards).toHaveCount(4);

    const first = cards.first().getByRole('link');
    await expect(first).toHaveAttribute('href', /^https:\/\//);
    await expect(first).toHaveAttribute('target', '_blank');
    await expect(first).toHaveAttribute('rel', /noopener/);
  });

  test('cards reveal once scrolled into view', async ({ page }) => {
    await page.goto('/');
    const firstCard = page.locator('#work [data-featured] > li a').first();
    await firstCard.scrollIntoViewIfNeeded();
    await expect(firstCard).toHaveAttribute('data-in', '');
    await expect(firstCard).toHaveCSS('opacity', '1');
  });

  test('the index lists every project as a link to its live site', async ({ page }) => {
    await page.goto('/');
    const rows = page.locator('#work [data-index] > li');
    await expect(rows).toHaveCount(PROJECT_COUNT);

    const first = rows.first().getByRole('link');
    await expect(first).toHaveAttribute('href', /^https:\/\//);
    await expect(first).toHaveAttribute('target', '_blank');
    await expect(first).toHaveAttribute('rel', /noopener/);
  });

  test('filters narrow the index and "All" restores it', async ({ page }) => {
    await page.goto('/');
    const filters = page.getByRole('group', { name: /Filter projects/ });
    const rows = page.locator('#work [data-index] > li');

    await filters.getByRole('button', { name: /Clinics/ }).click();
    await expect(rows).toHaveCount(2);
    await expect(filters.getByRole('button', { name: /Clinics/ })).toHaveAttribute('aria-pressed', 'true');

    await filters.getByRole('button', { name: /Studios/ }).click();
    await expect(rows).toHaveCount(4);

    await filters.getByRole('button', { name: /^All/ }).click();
    await expect(rows).toHaveCount(PROJECT_COUNT);
  });

  test('hovering an index row floats its cover beside the pointer', async ({ page, isMobile }) => {
    test.skip(isMobile, 'hover preview is for fine pointers only');
    await page.goto('/');
    const row = page.locator('#work [data-index] > li a').nth(2);
    await row.scrollIntoViewIfNeeded();
    const box = await row.boundingBox();
    await page.mouse.move(box.x + 120, box.y + box.height / 2, { steps: 4 });

    const cover = page.locator('#work img[src*="dr-galal-800"]').last();
    await expect(cover).toHaveCSS('opacity', '1');
    // The other rows dim so the hovered one leads.
    await expect(page.locator('#work [data-index] > li a').first()).not.toHaveCSS('opacity', '1');
  });

  test('every cover image loads', async ({ page }) => {
    await page.goto('/');
    await wheelDown(page, 30);
    const broken = await page.evaluate(() =>
      [...document.querySelectorAll('#work img')]
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.currentSrc || img.src)
    );
    expect(broken).toEqual([]);
  });

  test('a missing cover hides the broken image and shows the project name', async ({ page }) => {
    await page.route(/\/projects\/.*\.webp/, (route) => route.fulfill({ status: 404, body: '' }));
    await page.goto('/');
    const card = page.locator('#work a.group').first();
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator('img')).toHaveCSS('visibility', 'hidden');
    await expect(card.locator('span[aria-hidden="true"]').first()).toBeVisible();
  });
});

test.describe('about', () => {
  test('states plain facts, with the live-site count taken from the data', async ({ page }) => {
    await page.goto('/');
    const facts = page.locator('#about dl');
    await expect(facts.locator('dt')).toHaveCount(4);
    await expect(facts).toContainText(`${PROJECT_COUNT} sites, and every one is open to visit`);
    await expect(page.locator('.marquee')).toHaveCount(0);
  });

  test('the Arabic site count uses the plural form that fits the number', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('ab-lang', 'ar'));
    await page.goto('/');
    // 3-10 take مواقع, 11 and up take موقع.
    const noun = PROJECT_COUNT >= 3 && PROJECT_COUNT <= 10 ? 'مواقع' : 'موقع';
    await expect(page.locator('#about dl')).toContainText(`${PROJECT_COUNT} ${noun}،`);
  });
});

test.describe('navigation', () => {
  test('the bar gains its surface once the page scrolls', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav).toHaveClass(/border-transparent/);
    await wheelDown(page, 4);
    await expect(nav).toHaveClass(/bg-surface/);
  });

  test('desktop links mark the section in view', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop link row is hidden on phones');
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await nav.getByRole('button', { name: 'Services' }).click();
    await expect(nav.getByRole('button', { name: 'Services' })).toHaveAttribute('aria-current', 'location');
  });

  test('mobile menu opens, links, and closes', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'the sheet only exists below md');
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Open menu' });
    await toggle.click();
    const sheet = page.locator('#mobile-menu');
    await expect(sheet).toHaveAttribute('aria-hidden', 'false');
    await sheet.getByRole('button', { name: 'Contact' }).click();
    await expect(sheet).toHaveAttribute('aria-hidden', 'true');
    await expect
      .poll(async () => page.evaluate(() => document.getElementById('contact').getBoundingClientRect().top))
      .toBeLessThan(200);
  });
});

test.describe('process journey', () => {
  const states = (page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('.journey-step')].map((el) => el.getAttribute('data-state'))
    );

  test('steps light up in order as the page scrolls, earlier ones settle to done', async ({ page }) => {
    await page.goto('/');
    expect(await states(page)).toEqual(['upcoming', 'upcoming', 'upcoming', 'upcoming']);

    // Real wheel input through the section (Lenis drives the scroll).
    const order = [];
    await page.mouse.move(200, 200);
    for (let i = 0; i < 400; i++) {
      await page.mouse.wheel(0, 160);
      await page.waitForTimeout(30);
      const active = (await states(page)).indexOf('active');
      if (active >= 0 && order[order.length - 1] !== active) order.push(active);
      if (active === 3) break;
    }
    expect(order).toEqual([0, 1, 2, 3]);
    expect(await states(page)).toEqual(['done', 'done', 'done', 'active']);
  });

  test('with reduced motion every step shows at once and nothing pins', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce', baseURL: 'http://localhost:4173/Ahmed-SR/' });
    const page = await context.newPage();
    await page.goto('/');
    await expect.poll(() => states(page)).toEqual(['done', 'done', 'done', 'active']);
    const position = await page.evaluate(
      () => getComputedStyle(document.querySelector('.journey-stage')).position
    );
    expect(position).not.toBe('sticky');
    for (const el of await page.locator('.journey-text').all()) await expect(el).toBeVisible();
    await context.close();
  });
});

test.describe('language', () => {
  test('switches to Arabic with RTL and persists across reloads', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'العربية' }).first().click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('#work h2')).toHaveText('أعمال مختارة');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('#work h2')).toHaveText('أعمال مختارة');
    await expect(page.locator('html')).not.toHaveClass(/pre-ar/);
  });
});

test.describe('contact', () => {
  test('offers WhatsApp plus direct channels', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('#contact');
    await expect(section.getByRole('link', { name: 'Message on WhatsApp' })).toHaveAttribute(
      'href',
      /^https:\/\/wa\.me\/\d+$/
    );
    await expect(section.locator('a[href^="tel:"]')).toHaveCount(1);
    await expect(section.locator('a[href^="mailto:"]')).toHaveCount(1);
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
    await expect(page.locator('html')).not.toHaveClass(/lenis-stopped/);
  });
});

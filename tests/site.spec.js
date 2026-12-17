import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ORIGIN = 'http://127.0.0.1:4173';
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.beforeEach(async ({ page }, testInfo) => {
  testInfo._problems = [];
  page.on('pageerror', (error) => testInfo._problems.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') testInfo._problems.push(`console.error: ${message.text()}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) testInfo._problems.push(`HTTP ${response.status()}: ${response.url()}`);
  });
});

test.afterEach(async ({}, testInfo) => {
  expect(testInfo._problems, 'The browser should not report errors or missing assets.').toEqual([]);
});

async function loadHome(page) {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(450);
}

async function revealAll(page) {
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    const step = Math.max(420, window.innerHeight - 120);
    const total = document.documentElement.scrollHeight;
    for (let y = 0; y <= total; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
    await new Promise((resolve) => setTimeout(resolve, 950));
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(180);
}

async function canvasFingerprint(page, selector) {
  return page.evaluate((target) => {
    const canvas = document.querySelector(target);
    const context = canvas.getContext('2d');
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const stride = Math.max(4, Math.floor(pixels.length / 20_000 / 4) * 4);
    let hash = 2166136261;
    let lit = 0;
    for (let i = 0; i < pixels.length; i += stride) {
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      if (r + g + b > 140) lit += 1;
      hash ^= r + g * 3 + b * 7 + (i % 251);
      hash = Math.imul(hash, 16777619);
    }
    return { hash: hash >>> 0, lit };
  }, selector);
}

async function axe(page) {
  const result = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  return result.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.map((node) => node.target.join(' ')),
  }));
}

test('home loads locally, reveals every section, and keeps the layout contained', async ({ page }, testInfo) => {
  const externalRequests = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(ORIGIN) && !request.url().startsWith('data:')) externalRequests.push(request.url());
  });

  await loadHome(page);
  await expect(page).toHaveTitle(/刘超 Liu Chao/);
  await expect(page.locator('#hero-title')).toHaveAttribute('aria-label', '把想法，做成有回响的数字体验。');
  await expect(page.locator('.hero-kicker')).toBeVisible();
  await expect(page.locator('.hero-art')).toBeVisible();

  const initial = await page.evaluate(() => ({
    fonts: document.fonts.status,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    hero: document.querySelector('.hero').getBoundingClientRect().height,
    flowCanvas: (() => {
      const canvas = document.getElementById('flow-canvas');
      return { width: canvas.width, height: canvas.height };
    })(),
  }));
  expect(initial.fonts).toBe('loaded');
  expect(initial.scrollWidth).toBeLessThanOrEqual(initial.clientWidth);
  expect(initial.hero).toBeGreaterThan(800);
  expect(initial.flowCanvas.width).toBeGreaterThan(800);
  expect(initial.flowCanvas.height).toBeGreaterThan(400);

  await revealAll(page);
  const reveal = await page.evaluate(() => ({
    visible: document.querySelectorAll('[data-reveal].is-visible').length,
    total: document.querySelectorAll('[data-reveal]').length,
    hiddenOrTransparent: [...document.querySelectorAll('[data-reveal]')].filter((element) => {
      const style = getComputedStyle(element);
      return Number(style.opacity) < 0.99;
    }).length,
  }));
  expect(reveal.total).toBeGreaterThan(15);
  expect(reveal.visible).toBe(reveal.total);
  expect(reveal.hiddenOrTransparent).toBe(0);

  await page.locator('.desktop-nav a[href="#work"]').click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.locator('.desktop-nav a[href="#work"]')).toHaveAttribute('aria-current', 'location');
  await expect(page.locator('[data-header]')).toHaveClass(/is-scrolled/);

  expect(externalRequests, 'The page should be self-contained with no third-party requests.').toEqual([]);
});

test('theme toggle has a persisted, accessible state', async ({ page }) => {
  await loadHome(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.locator('[data-theme-toggle]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('[data-theme-toggle]')).toHaveAttribute('aria-label', '切换到日间模式');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#141310');
  await page.waitForTimeout(800);

  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('lc-theme'))).toBe('dark');

  await page.locator('[data-theme-toggle]').click();
  await page.waitForTimeout(800);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('system dark preference is respected on a first visit', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await loadHome(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('Spectrum updates live, cycles presets, and copies valid CSS', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await loadHome(page);
  await page.locator('[data-dialog-open="spectrum-dialog"]').click();
  const dialog = page.locator('#spectrum-dialog');
  await expect(dialog).toBeVisible();
  await expect(page.locator('html')).toHaveClass(/dialog-open/);

  const initialCss = await dialog.locator('[data-spectrum-code]').innerText();
  expect(initialCss).toContain('radial-gradient');
  expect(initialCss).toContain('#FF5A36');

  await dialog.locator('[data-spectrum-layout="drift"]').click();
  await expect(dialog.locator('[data-spectrum-layout="drift"]')).toHaveAttribute('aria-pressed', 'true');
  await dialog.locator('[data-spectrum-color="0"]').evaluate((input) => {
    input.value = '#1222aa';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(dialog.locator('[data-spectrum-hex="0"]')).toHaveText('#1222AA');
  const editedCss = await dialog.locator('[data-spectrum-code]').innerText();
  expect(editedCss).not.toBe(initialCss);
  expect(editedCss).toContain('#1222AA');
  expect(editedCss).toContain('at 2% 96%');

  await dialog.locator('[data-spectrum-shuffle]').click();
  await expect(dialog.locator('[data-spectrum-hex="0"]')).toHaveText('#2D4BFF');
  await expect(dialog.locator('[data-spectrum-layout="halo"]')).toHaveAttribute('aria-pressed', 'true');

  await dialog.locator('[data-spectrum-copy]').click();
  await expect(dialog.locator('[data-copy-label]')).toHaveText('已复制 ✓');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('background:');
  expect(clipboard).toContain('#2D4BFF');
  expect(clipboard).toContain('background-color: #11100e');

  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/dialog-open/);
});

test('Type Space edits the poster in place and switches moods', async ({ page }) => {
  await loadHome(page);
  await page.locator('[data-dialog-open="type-dialog"]').click();
  const dialog = page.locator('#type-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-type-preview]')).toHaveAttribute('data-style', 'song');

  await dialog.locator('[data-type-input]').fill('慢慢来，比较快。');
  await expect(dialog.locator('[data-type-output]')).toHaveText('慢慢来，比较快。');
  await expect(dialog.locator('[data-type-count]')).toHaveText('8 CHARACTERS');

  await dialog.locator('[data-type-style="modern"]').click();
  await expect(dialog.locator('[data-type-preview]')).toHaveAttribute('data-style', 'modern');
  await expect(dialog.locator('[data-type-style="modern"]')).toHaveAttribute('aria-pressed', 'true');

  await dialog.locator('[data-type-input]').fill('把好奇心做成可以玩的东西，把普通的日子过成喜欢的样子。');
  await expect(dialog.locator('[data-type-preview]')).toHaveAttribute('data-length', 'lg');

  await dialog.locator('[data-type-style="editorial"]').click();
  await expect(dialog.locator('[data-type-preview]')).toHaveAttribute('data-style', 'editorial');
  await expect(dialog.locator('[data-type-output]')).toHaveText('把好奇心做成可以玩的东西，把普通的日子过成喜欢的样子。');

  const original = await dialog.locator('[data-type-input]').inputValue();
  await dialog.locator('[data-type-shuffle]').click();
  expect(await dialog.locator('[data-type-input]').inputValue()).not.toBe(original);

  await dialog.locator('[data-dialog-close]').click();
  await expect(dialog).not.toBeVisible();
});

test('command palette searches, runs with the keyboard, and opens experiments', async ({ page }) => {
  await loadHome(page);
  await page.keyboard.press('Control+K');
  const palette = page.locator('#command-dialog');
  const input = page.locator('#command-input');
  await expect(palette).toBeVisible();
  await expect(input).toBeFocused();

  await input.fill('字间');
  await expect(page.locator('.command-item:visible')).toHaveCount(1);
  await expect(page.locator('.command-item:visible')).toContainText('打开「字间」排印实验');
  await input.press('Enter');
  await expect(palette).not.toBeVisible();
  await expect(page.locator('#type-dialog')).toBeVisible();
  await page.locator('#type-dialog [data-dialog-close]').click();

  await page.keyboard.press('/');
  await expect(palette).toBeVisible();
  await expect(input).toHaveValue('');
  await page.keyboard.type('游乐场');
  await expect(page.locator('.command-item:visible')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(palette).not.toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1500);
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#playground');

  await page.keyboard.press('Control+K');
  await input.fill('asdfghjkl-not-a-command');
  await expect(page.locator('.command-empty')).toBeVisible();
  await expect(page.locator('.command-item:visible')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(palette).not.toBeVisible();
});

test('Flow particles animate, pause, change palette, reset, and react to pointer input', async ({ page }) => {
  await loadHome(page);
  await page.locator('.flow-stage').scrollIntoViewIfNeeded();
  await page.waitForTimeout(650);

  const first = await canvasFingerprint(page, '#flow-canvas');
  expect(first.lit).toBeGreaterThan(25);
  await page.waitForTimeout(300);
  const second = await canvasFingerprint(page, '#flow-canvas');
  expect(second.hash).not.toBe(first.hash);
  await expect(page.locator('[data-flow-status]')).toHaveText('FLOWING');

  await page.locator('[data-flow-toggle]').click();
  await expect(page.locator('[data-flow-status]')).toHaveText('PAUSED');
  await expect(page.locator('[data-flow-toggle-label]')).toHaveText('播放');
  await page.waitForTimeout(300);
  const pausedA = await canvasFingerprint(page, '#flow-canvas');
  await page.waitForTimeout(300);
  const pausedB = await canvasFingerprint(page, '#flow-canvas');
  expect(pausedB.hash).toBe(pausedA.hash);

  await page.locator('[data-flow-toggle]').click();
  await expect(page.locator('[data-flow-status]')).toHaveText('FLOWING');
  await page.waitForTimeout(350);
  const resumed = await canvasFingerprint(page, '#flow-canvas');
  expect(resumed.hash).not.toBe(pausedB.hash);

  await page.locator('[data-flow-palette="neon"]').click();
  await expect(page.locator('[data-flow-palette="neon"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-flow-palette-name]')).toHaveText('霓虹 / Neon');
  await page.waitForTimeout(350);
  const neon = await canvasFingerprint(page, '#flow-canvas');
  expect(neon.hash).not.toBe(resumed.hash);

  await page.locator('[data-flow-reset]').click();
  await page.waitForTimeout(250);
  const reset = await canvasFingerprint(page, '#flow-canvas');
  expect(reset.lit).toBeGreaterThan(20);

  const box = await page.locator('#flow-canvas').boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.55);
  await expect(page.locator('[data-flow-hint]')).toHaveClass(/is-hidden/);
  await page.waitForTimeout(300);
  const tapped = await canvasFingerprint(page, '#flow-canvas');
  expect(tapped.hash).not.toBe(reset.hash);
});

test('page link copy shows feedback and writes the current URL', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await loadHome(page);
  await page.locator('[data-copy-link]').scrollIntoViewIfNeeded();
  await page.locator('[data-copy-link]').click();
  await expect(page.locator('[data-copy-link] span')).toHaveText('已复制 ✓');
  await expect(page.locator('[data-toast]')).toContainText('页面链接已复制');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('127.0.0.1:4173');
});

test('no serious accessibility violations across core states', async ({ page }) => {
  await loadHome(page);
  expect(await axe(page), 'initial light page').toEqual([]);
  await revealAll(page);
  expect(await axe(page), 'revealed light page').toEqual([]);

  await page.locator('[data-dialog-open="spectrum-dialog"]').click();
  await expect(page.locator('#spectrum-dialog')).toBeVisible();
  await page.waitForTimeout(500);
  expect(await axe(page), 'Spectrum dialog').toEqual([]);
  await page.locator('#spectrum-dialog [data-dialog-close]').click();

  await page.locator('[data-dialog-open="type-dialog"]').click();
  await expect(page.locator('#type-dialog')).toBeVisible();
  await page.waitForTimeout(500);
  expect(await axe(page), 'Type Space — Song').toEqual([]);
  await page.locator('[data-type-style="modern"]').click();
  await page.waitForTimeout(500);
  expect(await axe(page), 'Type Space — Modern').toEqual([]);
  await page.locator('[data-type-style="editorial"]').click();
  await page.waitForTimeout(500);
  expect(await axe(page), 'Type Space — Editorial').toEqual([]);
  await page.locator('#type-dialog [data-dialog-close]').click();

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.keyboard.press('Control+K');
  await expect(page.locator('#command-dialog')).toBeVisible();
  await page.waitForTimeout(500);
  expect(await axe(page), 'command palette').toEqual([]);
  await page.keyboard.press('Escape');

  await page.locator('[data-theme-toggle]').click();
  await page.waitForTimeout(850);
  expect(await axe(page), 'dark theme').toEqual([]);
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });

  test('layout is contained and the menu traps focus context correctly', async ({ page }) => {
    await loadHome(page);
    const baseline = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      heroTitle: (() => {
        const rect = document.querySelector('.hero-title').getBoundingClientRect();
        return { left: rect.left, right: rect.right };
      })(),
    }));
    expect(baseline.scrollWidth).toBeLessThanOrEqual(baseline.clientWidth);
    expect(baseline.heroTitle.left).toBeGreaterThanOrEqual(0);
    expect(baseline.heroTitle.right).toBeLessThanOrEqual(390);

    const toggle = page.locator('[data-menu-toggle]');
    await toggle.tap();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#mobile-menu')).toBeVisible();
    expect(await page.locator('main').evaluate((element) => element.inert)).toBe(true);
    expect(await axe(page), 'mobile menu').toEqual([]);

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await page.waitForTimeout(380);
    expect(await page.locator('main').evaluate((element) => element.inert)).toBe(false);

    await toggle.tap();
    await page.locator('.mobile-nav a[href="#about"]').tap();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#about');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

    await revealAll(page);
    const after = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      hiddenReveals: [...document.querySelectorAll('[data-reveal]')].filter((element) => !element.classList.contains('is-visible')).length,
    }));
    expect(after.scrollWidth).toBeLessThanOrEqual(after.clientWidth);
    expect(after.hiddenReveals).toBe(0);

    await page.locator('[data-dialog-open="spectrum-dialog"]').tap();
    const dialog = page.locator('#spectrum-dialog');
    await expect(dialog).toBeVisible();
    const panel = await dialog.locator('.dialog-panel').evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: window.innerWidth, height: window.innerHeight };
    });
    expect(panel.left).toBeGreaterThanOrEqual(0);
    expect(panel.right).toBeLessThanOrEqual(panel.width);
    expect(panel.top).toBeGreaterThanOrEqual(0);
    expect(panel.bottom).toBeLessThanOrEqual(panel.height);
    await dialog.locator('[data-dialog-close]').tap();
    await expect(dialog).not.toBeVisible();
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('content is visible immediately and Flow waits for an explicit play', async ({ page }) => {
    await loadHome(page);
    const state = await page.evaluate(() => ({
      aboutOpacity: getComputedStyle(document.querySelector('#about [data-reveal]')).opacity,
      tickerAnimation: getComputedStyle(document.querySelector('.ticker__track')).animationName,
      cursorDisplay: getComputedStyle(document.querySelector('[data-cursor-follower]')).display,
      status: document.querySelector('[data-flow-status]').textContent,
      toggleLabel: document.querySelector('[data-flow-toggle-label]').textContent,
    }));
    expect(state.aboutOpacity).toBe('1');
    expect(state.tickerAnimation).toBe('none');
    expect(state.cursorDisplay).toBe('none');
    expect(state.status).toBe('PAUSED');
    expect(state.toggleLabel).toBe('播放');

    await page.locator('.flow-stage').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const staticFrame = await canvasFingerprint(page, '#flow-canvas');
    expect(staticFrame.lit).toBeGreaterThan(20);
    await page.waitForTimeout(300);
    expect((await canvasFingerprint(page, '#flow-canvas')).hash).toBe(staticFrame.hash);

    await page.locator('[data-flow-toggle]').click();
    await expect(page.locator('[data-flow-status]')).toHaveText('FLOWING');
    await page.waitForTimeout(350);
    expect((await canvasFingerprint(page, '#flow-canvas')).hash).not.toBe(staticFrame.hash);
  });
});

import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.OG_PORT || 4188);
const origin = `http://127.0.0.1:${port}`;

// OG artwork is a local design tool, not a deployment step. The generated cover
// is committed at assets/img/og-cover.png, so skip browser rendering in CI.
if (process.env.WORKERS_CI === '1' || process.env.CF_PAGES === '1') {
  process.stdout.write('Cloudflare build detected: skipping local OG cover rendering (assets/img/og-cover.png is already committed).\n');
  process.exit(0);
}

const server = spawn(process.execPath, [path.join(root, 'scripts', 'serve.mjs'), String(port)], {
  cwd: root,
  stdio: 'ignore',
  windowsHide: true,
});

let browser;
try {
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`${origin}/scripts/og-card.html`);
      if (response.ok) { ready = true; break; }
    } catch (error) {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (!ready) throw new Error('Could not start the local preview server for the OG image.');

  const channel = process.env.PW_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined);
  browser = await chromium.launch({ channel, headless: true });
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
    colorScheme: 'light',
  });
  await page.goto(`${origin}/scripts/og-card.html`, { waitUntil: 'load', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  await page.locator('.og').screenshot({ path: path.join(root, 'assets', 'img', 'og-cover.png') });
  process.stdout.write('OG cover saved to assets/img/og-cover.png (1200 × 630)\n');
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
}

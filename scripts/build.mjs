import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The site is hand-written static HTML/CSS/JS, so "building" just means
 * copying the public entries into a clean dist/ folder for hosting.
 * No browser, Playwright or network access is needed — safe for any CI.
 */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'dist');
const publicEntries = ['index.html', 'assets', 'robots.txt', 'sitemap.xml'];

if (path.dirname(outDir) !== root || path.basename(outDir) !== 'dist') {
  throw new Error(`Unexpected output directory: ${outDir}`);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const entry of publicEntries) {
  const source = path.join(root, entry);
  if (!fs.existsSync(source)) throw new Error(`Missing public entry: ${entry}`);
  fs.cpSync(source, path.join(outDir, entry), { recursive: true });
}

const requiredFiles = [
  'index.html',
  'assets/css/styles.css',
  'assets/js/app.js',
  'assets/js/flow.js',
  'assets/img/favicon.svg',
  'assets/img/og-cover.png',
  'robots.txt',
  'sitemap.xml',
];

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(outDir, file))) throw new Error(`Build output is missing: ${file}`);
}

const forbiddenEntries = [
  'node_modules',
  'tests',
  'scripts',
  'playwright.config.mjs',
  'package.json',
  'package-lock.json',
  'wrangler.jsonc',
  'README.md',
];

for (const entry of forbiddenEntries) {
  if (fs.existsSync(path.join(outDir, entry))) throw new Error(`Development-only entry leaked into dist: ${entry}`);
}

let fileCount = 0;
let byteCount = 0;
function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath);
    else {
      fileCount += 1;
      byteCount += fs.statSync(fullPath).size;
    }
  }
}
walk(outDir);

process.stdout.write(
  `Built static site -> dist/ (${fileCount} files, ${(byteCount / 1024 / 1024).toFixed(1)} MB)\n`,
);

#!/usr/bin/env node
/**
 * Renders the PNG icons and the Chrome Web Store images from their sources,
 * using a locally installed Chrome or Edge in headless mode. No npm packages.
 *
 *   node scripts/render-assets.mjs          # icons + store images
 *   node scripts/render-assets.mjs icons    # icons only
 *
 * Set CHROME_PATH if your browser is not in a standard location.
 */

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { startPreviewServer } from './preview-server.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv[2];

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);
  const found = candidates.find((path) => existsSync(path));
  if (!found) throw new Error('No Chrome/Chromium found. Set CHROME_PATH.');
  return found;
}

const browser = findBrowser();
const profile = mkdtempSync(join(tmpdir(), 'ipp-render-'));
const baseArgs = ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${profile}`];

// Async on purpose: the preview server below runs in this same process and
// must keep answering requests while the browser renders.
const execFileAsync = promisify(execFile);

async function run(args) {
  const { stdout } = await execFileAsync(browser, [...baseArgs, ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    timeout: 60000
  });
  return stdout;
}

/* --- Icons --------------------------------------------------------------- */

async function renderIcons() {
  const big = readFileSync(join(root, 'assets/icon.svg'), 'utf8');
  const small = readFileSync(join(root, 'assets/icon-small.svg'), 'utf8');

  // [svg, canvas size, artwork inset, output file]
  const jobs = [
    [small, 16, 0, 'icons/icon16.png'],
    [small, 32, 0, 'icons/icon32.png'],
    [big, 48, 0, 'icons/icon48.png'],
    [big, 128, 0, 'icons/icon128.png'],
    // Web Store guideline: 96x96 artwork with 16px transparent padding.
    [big, 128, 16, 'store/icon-store-128.png'],
    [big, 512, 0, 'assets/icon-512.png']
  ];

  const html = `<!DOCTYPE html><meta charset="utf-8"><pre id="out"></pre><script>
    const jobs = ${JSON.stringify(jobs.map(([svg, size, inset]) => ({ svg, size, inset })))};
    (async () => {
      const out = [];
      for (const job of jobs) {
        const img = new Image();
        img.src = 'data:image/svg+xml,' + encodeURIComponent(job.svg);
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = job.size;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        const art = job.size - job.inset * 2;
        ctx.drawImage(img, job.inset, job.inset, art, art);
        out.push(canvas.toDataURL('image/png'));
      }
      document.getElementById('out').textContent = JSON.stringify(out);
    })();
  </script>`;

  const page = join(profile, 'icons.html');
  writeFileSync(page, html);
  const dom = await run(['--virtual-time-budget=10000', '--dump-dom', pathToFileURL(page).href]);
  const json = dom.match(/<pre id="out">(.*?)<\/pre>/s)?.[1];
  if (!json) throw new Error('Icon rendering produced no output');
  const images = JSON.parse(json.replace(/&quot;/g, '"').replace(/&amp;/g, '&'));

  images.forEach((dataUrl, i) => {
    const file = join(root, jobs[i][3]);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
    console.log('wrote', jobs[i][3]);
  });
}

/* --- Store images -------------------------------------------------------- */

async function renderStore() {
  const server = await startPreviewServer(root, 0);
  const base = `http://localhost:${server.port}`;
  // Pin the colour scheme; otherwise headless Chrome follows the OS setting.
  const LIGHT = '--blink-settings=preferredColorScheme=1';
  const DARK = '--blink-settings=preferredColorScheme=0';
  const shots = [
    ['store/screenshot-1-warning.html', 1280, 800, 'store/screenshot-1-warning.png'],
    ['store/screenshot-2-popup.html', 1280, 800, 'store/screenshot-2-popup.png'],
    ['store/screenshot-3-custom.html', 1280, 800, 'store/screenshot-3-custom.png', [DARK]],
    ['store/promo-small.html', 440, 280, 'store/promo-small-440x280.png'],
    ['store/promo-marquee.html', 1400, 560, 'store/promo-marquee-1400x560.png']
  ];
  try {
    for (const [page, width, height, out, extra = [LIGHT]] of shots) {
      for (const lang of ['en', 'nl']) {
        const target = lang === 'en' ? out : out.replace('.png', `.${lang}.png`);
        await run([
          ...extra,
          `--window-size=${width},${height}`,
          '--virtual-time-budget=4000',
          `--screenshot=${join(root, target)}`,
          `${base}/${page}?lang=${lang}`
        ]);
        console.log('wrote', target);
      }
    }
  } finally {
    server.close();
  }
}

try {
  if (!only || only === 'icons') await renderIcons();
  if (!only || only === 'store') await renderStore();
} finally {
  rmSync(profile, { recursive: true, force: true });
}

#!/usr/bin/env node
/**
 * Records exact 1600x900 (16:9 zero-letterbox) live footage from https://barrierdrop.faizzz.web.id
 * using Playwright Chromium and converts each clip into crisp 30fps CFR H.264 MP4s for HyperFrames.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/faiz/lomba/cloud9-jetbrains/web/node_modules/@playwright/test');

const BASE_URL = 'https://barrierdrop.faizzz.web.id';
const DEMO_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const RAW_DIR = path.join(DEMO_DIR, 'raw-clips');
const ASSETS_DIR = path.join(DEMO_DIR, 'assets');

fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(ASSETS_DIR, { recursive: true });

function transcodeToCfrMp4(webmPath, outMp4Path, trimStartSec = 0) {
  const args = ['-y', '-v', 'error'];
  if (trimStartSec > 0) {
    args.push('-ss', String(trimStartSec));
  }
  args.push(
    '-i', webmPath,
    '-vf', 'fps=30,scale=1600:900:flags=lanczos',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '16',
    '-pix_fmt', 'yuv420p',
    '-an',
    '-movflags', '+faststart',
    outMp4Path,
  );
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  const dur = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', outMp4Path],
    { encoding: 'utf-8' },
  ).trim();
  console.log(`Saved ${path.basename(outMp4Path)} (${dur}s)`);
}

const CACHED_CHROME = path.join(process.env.HOME || '/home/faiz', '.cache/ms-playwright/chromium-1243/chrome-linux64/chrome');

async function recordClip(name, runFn, trimStart = 0.25) {
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(CACHED_CHROME) ? CACHED_CHROME : undefined,
  });
  const context = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    recordVideo: {
      dir: RAW_DIR,
      size: { width: 1600, height: 900 },
    },
    deviceScaleFactor: 1,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const video = page.video();

  try {
    await runFn(page);
  } finally {
    await context.close();
    await browser.close();
  }

  const webmPath = await video.path();
  const outMp4 = path.join(ASSETS_DIR, `${name}.mp4`);
  transcodeToCfrMp4(webmPath, outMp4, trimStart);
}

async function smoothScroll(page, targetY, steps = 24, delayMs = 35) {
  const startY = await page.evaluate(() => window.scrollY);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const y = Math.round(startY + (targetY - startY) * eased);
    await page.evaluate((pos) => window.scrollTo(0, pos), y);
    await page.waitForTimeout(delayMs);
  }
}

async function main() {
  const only = new Set(process.argv.slice(2));
  const want = (id) => only.size === 0 || only.has(id);
  const SHOTS_DIR = path.resolve(DEMO_DIR, '..', 'docs', 'screenshots');

  // CLIP 1: Preloader breach -> Landing Hero -> Blind Spot & Battlegrounds peek
  if (want('clip1')) await recordClip('clip_01_landing', async (page) => {
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3900); // Full Buy-Phase Breach preloader + curtain split into Hero!
    await page.waitForTimeout(2200); // Hold crisp Hero stage
    await smoothScroll(page, 880, 28, 32); // Smooth scroll to The Blind Spot
    await page.waitForTimeout(1100);
    await page.getByRole('button', { name: /02 · First 20s Swing/i }).click();
    await page.waitForTimeout(1800);
  }, 0.35);

  // CLIP 2: Full Live War-Table (/brief) happy path -> Round Clock -> Map Pin -> Class D -> VOD Drawer -> Guide -> Export .md
  if (want('clip2')) await recordClip('clip_02_brief', async (page) => {
    await page.goto(`${BASE_URL}/brief`, { waitUntil: 'networkidle' });
    await page.locator('[role="status"][aria-label="Loading Barrierdrop VALORANT telemetry"]').waitFor({ state: 'detached', timeout: 10000 });
    await page.waitForTimeout(600); // Let clean /brief settle (start recording visibly right after trim)
    await page.screenshot({ path: path.join(SHOTS_DIR, '03-war-table-brief.png') });

    // Hold full War-Table overview (~5s)
    await page.waitForTimeout(4800);

    // Beat: Highlight Rule 01 Buy-Phase Sentinel via VALORANT Round Clock (~6s)
    await page.getByRole('button', { name: /Buy Phase 0:30 · Traps/i }).click();
    await page.waitForTimeout(2400);
    // Tap first interactive anchor pin on 60cm map to reveal live Telemetry Readout Bar!
    await page.locator('main svg.cad-svg g.cad-hit-target').first().click();
    await page.waitForTimeout(3600);

    // Beat: Switch to Rule 02 (Barrier Drop 1:40-1:20) & expand Class D Refused Overlays (~8s)
    await page.getByRole('button', { name: /Barrier Drop 1:40-1:20 · Util/i }).click();
    await page.waitForTimeout(2200);
    const refusedToggle = page.getByRole('button', { name: /Refused overlays/i });
    if (await refusedToggle.count()) {
      await refusedToggle.click();
    }
    await page.waitForTimeout(4500);

    // Beat: Switch to Rule 03 Operator Window (~7s)
    await page.getByRole('button', { name: /Op Window · 35k\+¤ Bank/i }).click();
    await smoothScroll(page, 210, 16, 28);
    await page.waitForTimeout(5500);

    // Beat: Scroll to Key VOD Rounds -> Open Slide-Over VOD Drawer (~7s)
    await smoothScroll(page, 560, 18, 28);
    await page.waitForTimeout(900);
    await page.locator('button', { hasText: /G\d+ · R\d+/ }).first().click();
    await page.waitForTimeout(4200);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);

    // Beat: Open 5-Step Interactive Coach Guide -> Step 03 60cm Map Legend (~6.5s)
    await smoothScroll(page, 0, 14, 24);
    await page.getByRole('button', { name: 'Open interactive coach guide' }).click();
    await page.waitForTimeout(1000);
    await page.getByRole('tab', { name: /03.*60cm Map/i }).click();
    await page.waitForTimeout(3800);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);

    // Beat: Open Export Brief dropdown -> Download real .md file -> toast confirmation (~6s)
    await page.getByRole('button', { name: /Export Brief/i }).click();
    await page.waitForTimeout(2200);
    const dlPromise = page.waitForEvent('download');
    await page.getByRole('menuitem', { name: /Download Brief \(\.md\)/i }).click();
    await dlPromise;
    await page.waitForTimeout(3400);
  }, 4.3);

  // CLIP 3: Cloud9 Self-Scout (/self-scout) -> Haven 91.4% Site C Tell -> Summit (3g) Hard Refusal Gate
  if (want('clip3')) await recordClip('clip_03_selfscout', async (page) => {
    await page.goto(`${BASE_URL}/self-scout`, { waitUntil: 'networkidle' });
    await page.locator('[role="status"][aria-label="Loading Barrierdrop VALORANT telemetry"]').waitFor({ state: 'detached', timeout: 10000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS_DIR, '04-c9-self-scout.png') });

    // Hold Cloud9 GC · Haven 91.4% Site C Self-Tell (~8.5s)
    await page.waitForTimeout(8200);

    // Click Summit (3g · REFUSED) -> Hard Refusal Gate locks percentages! (~9.5s)
    await page.locator('main').getByRole('button', { name: /Summit/i }).click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOTS_DIR, '05-summit-refused.png') });
    await page.waitForTimeout(8400);
  }, 4.2);

  // CLIP 4: Audit Evidence (/audit) -> Physics Contract -> 717-Fold Walk-Forward -> Killed Hypotheses
  if (want('clip4')) await recordClip('clip_04_audit', async (page) => {
    await page.goto(`${BASE_URL}/audit`, { waitUntil: 'networkidle' });
    await page.locator('[role="status"][aria-label="Loading Barrierdrop VALORANT telemetry"]').waitFor({ state: 'detached', timeout: 10000 });
    await page.waitForTimeout(500);

    // Hold Physics Contract (179,284 hits, 6.65 deg, ±5.52m MAE) (~5.5s)
    await page.waitForTimeout(5200);

    // Switch to 717-Fold Walk-Forward (~5.5s)
    await page.getByRole('tab', { name: /Walk-Forward/i }).click();
    await page.waitForTimeout(5200);

    // Switch to Killed Hypotheses & License (~5.5s)
    await page.getByRole('tab', { name: /Killed Hypotheses/i }).click();
    await page.waitForTimeout(5200);
  }, 4.2);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

#!/usr/bin/env node
/**
 * Records silky-smooth, retina-crisp 1920x1080 (1440x810 desktop UI @ 2x DPR) live footage
 * from https://barrierdrop.faizzz.web.id synced to audio_timeline_v2.json,
 * with a clean eased pointer and exact click marker timestamps for frame-locked SFX + callouts.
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
const TIMELINE = JSON.parse(fs.readFileSync(path.join(DEMO_DIR, 'audio_timeline_v2.json'), 'utf-8'));

fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(ASSETS_DIR, { recursive: true });

const CACHED_CHROME = path.join(
  process.env.HOME || '/home/faiz',
  '.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
);

function beatById(id) {
  return TIMELINE.beats.find((b) => b.id === id);
}

async function installCommercialCursor(page) {
  await page.evaluate(() => {
    if (document.getElementById('bd-film-cursor')) return;
    const ns = 'http://www.w3.org/2000/svg';
    const el = document.createElement('div');
    el.id = 'bd-film-cursor';
    Object.assign(el.style, {
      position: 'fixed',
      top: '0px',
      left: '0px',
      width: '30px',
      height: '30px',
      pointerEvents: 'none',
      zIndex: '999999',
      transform: 'translate3d(-120px, -120px, 0)',
      filter: 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.55))',
    });
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 28 28');
    svg.setAttribute('width', '30');
    svg.setAttribute('height', '30');
    svg.setAttribute('fill', 'none');
    svg.style.transition = 'transform 0.08s ease-out';
    svg.style.transformOrigin = '4px 4px';
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', 'M4.5 3.5L22.5 12.2L14.2 14.9L11.4 23.2L4.5 3.5Z');
    p.setAttribute('fill', '#F3F0E8');
    p.setAttribute('stroke', '#061012');
    p.setAttribute('stroke-width', '2');
    p.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(p);
    el.appendChild(svg);
    document.body.appendChild(el);
    window.__bdCurPos = { x: 1160, y: 220 };
    window.__moveBdCursor = (x, y) => {
      window.__bdCurPos = { x, y };
      el.style.transform = `translate3d(${Math.round(x - 4)}px, ${Math.round(y - 3)}px, 0)`;
    };
    window.__clickBdCursor = (down) => {
      svg.style.transform = down ? 'scale(0.84)' : 'scale(1)';
    };
    window.__moveBdCursor(1160, 220);
  });
}

async function glideToLocator(page, locator, durationMs = 520) {
  await locator.waitFor({ state: 'visible', timeout: 8000 });
  const box = await locator.boundingBox();
  if (!box) throw new Error('Target element has no bounding box');
  const tx = box.x + box.width * 0.5;
  const ty = box.y + box.height * 0.5;
  const start = await page.evaluate(() => window.__bdCurPos || { x: 720, y: 405 });
  const steps = Math.max(12, Math.round(durationMs / 16));
  const stepMs = durationMs / steps;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    // Cubic ease-in-out for silky human pointer travel
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const cx = start.x + (tx - start.x) * e;
    const cy = start.y + (ty - start.y) * e;
    await page.mouse.move(cx, cy);
    await page.evaluate(({ x, y }) => window.__moveBdCursor?.(x, y), { x: cx, y: cy });
    await page.waitForTimeout(stepMs);
  }
  return { x: tx, y: ty };
}

async function smoothClick(page, locator, markerLog, markerName, clipStartMs, glideMs = 460) {
  await glideToLocator(page, locator, glideMs);
  await page.evaluate(() => window.__clickBdCursor?.(true));
  const clickT = (Date.now() - clipStartMs) / 1000;
  await locator.click();
  markerLog[markerName] = Number(clickT.toFixed(3));
  await page.waitForTimeout(110);
  await page.evaluate(() => window.__clickBdCursor?.(false));
  return clickT;
}

async function smoothScroll(page, targetY, durationMs = 680) {
  const startY = await page.evaluate(() => window.scrollY);
  const steps = Math.max(14, Math.round(durationMs / 20));
  const stepMs = durationMs / steps;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(startY + (targetY - startY) * e));
    await page.waitForTimeout(stepMs);
  }
}

async function waitUntilClipSec(clipStartMs, targetSec) {
  const elapsed = (Date.now() - clipStartMs) / 1000;
  const remainMs = Math.round((targetSec - elapsed) * 1000);
  if (remainMs > 20) {
    await new Promise((r) => setTimeout(r, remainMs));
  }
}

function transcodeCfr1080p(webmPath, outMp4Path, trimStartSec) {
  const args = [
    '-y', '-v', 'error',
    '-ss', trimStartSec.toFixed(3),
    '-i', webmPath,
    '-vf', 'fps=30,scale=1920:1080:flags=lanczos',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '15',
    '-pix_fmt', 'yuv420p',
    '-an',
    '-movflags', '+faststart',
    outMp4Path,
  ];
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  const dur = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', outMp4Path],
    { encoding: 'utf-8' },
  ).trim();
  console.log(`Saved ${path.basename(outMp4Path)} (${dur}s, trimmed ${trimStartSec.toFixed(3)}s)`);
  return Number(dur);
}

async function recordLiveScene(name, route, runFn) {
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(CACHED_CHROME) ? CACHED_CHROME : undefined,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 810 },
    deviceScaleFactor: 2,
    bypassCSP: true,
    recordVideo: {
      dir: RAW_DIR,
      size: { width: 1920, height: 1080 },
    },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const video = page.video();
  const recOriginMs = Date.now();
  let trimStartSec = 0;
  const markers = {};

  try {
    await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
    await page.locator('[role="status"][aria-label="Loading Barrierdrop VALORANT telemetry"]').waitFor({
      state: 'detached',
      timeout: 12000,
    });
    await page.waitForTimeout(450);
    await installCommercialCursor(page);
    // Exact instant clean UI is settled -> everything before this is trimmed cleanly
    const clipStartMs = Date.now();
    trimStartSec = (clipStartMs - recOriginMs) / 1000;
    await runFn(page, clipStartMs, markers);
  } finally {
    await context.close();
    await browser.close();
  }

  const webmPath = await video.path();
  const outMp4 = path.join(ASSETS_DIR, `${name}.mp4`);
  const dur = transcodeCfr1080p(webmPath, outMp4, trimStartSec);
  return { duration: dur, markers };
}

async function main() {
  const s3 = TIMELINE.scenes.s3;
  const s4 = TIMELINE.scenes.s4;
  const s5 = TIMELINE.scenes.s5;
  const s3_02_rel = beatById('s3_02').start - s3.start;
  const s3_03_rel = beatById('s3_03').start - s3.start;
  const s3_04_rel = beatById('s3_04').start - s3.start;
  const s3_05_rel = beatById('s3_05').start - s3.start;
  const s4_02_rel = beatById('s4_02').start - s4.start;
  const s5_01_dur = beatById('s5_01').end - s5.start;

  const allMarkers = {};

  // 1. SCENE 3: Live War-Table (/brief) synced tightly to s3_01 .. s3_05
  allMarkers.clip_v2_brief = await recordLiveScene('clip_v2_brief', '/brief', async (page, t0, m) => {
    // Beat s3_01: Hold full War-Table -> click Buy Phase 0:30 Traps -> tap emerald Site B/C anchor pin
    await waitUntilClipSec(t0, 1.5);
    await smoothClick(page, page.getByRole('button', { name: /Buy Phase 0:30 · Traps/i }), m, 'click_rule1', t0, 460);
    await waitUntilClipSec(t0, 4.2);
    await smoothClick(page, page.locator('main svg.cad-svg g.cad-hit-target').first(), m, 'click_pin', t0, 480);

    // Beat s3_02: Barrier Drop 1:40-1:20 (3D Rays) + expand Refused overlays (Class D)
    await waitUntilClipSec(t0, Math.max(6.8, s3_02_rel + 0.4));
    await smoothClick(page, page.getByRole('button', { name: /Barrier Drop 1:40-1:20 · Util/i }), m, 'click_rule2', t0, 480);
    await waitUntilClipSec(t0, s3_02_rel + 3.4);
    const refusedBtn = page.getByRole('button', { name: /Refused overlays/i });
    if (await refusedBtn.count()) {
      await smoothClick(page, refusedBtn, m, 'click_refused_overlays', t0, 460);
    }

    // Beat s3_03: Operator Window 35k+ -> smooth scroll down slightly so curve is hero-centered
    await waitUntilClipSec(t0, s3_03_rel + 0.35);
    await smoothClick(page, page.getByRole('button', { name: /Op Window · 35k\+¤ Bank/i }), m, 'click_rule3', t0, 480);
    await smoothScroll(page, 210, 620);

    // Beat s3_04: Key VOD drawer -> Coach Guide Step 03
    await waitUntilClipSec(t0, s3_04_rel + 0.2);
    await smoothScroll(page, 540, 520);
    await smoothClick(page, page.locator('button', { hasText: /G\d+ · R\d+/ }).first(), m, 'click_vod_drawer', t0, 420);
    await waitUntilClipSec(t0, s3_04_rel + 3.4);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(220);
    await smoothScroll(page, 0, 380);
    await smoothClick(page, page.getByRole('button', { name: 'Open interactive coach guide' }), m, 'click_guide', t0, 360);
    await page.waitForTimeout(250);
    await smoothClick(page, page.getByRole('tab', { name: /03.*60cm Map/i }), m, 'click_guide_map', t0, 320);

    // Beat s3_05: Export Brief dropdown -> Download .md (then HyperFrames glides 1-page Print Card on top!)
    await waitUntilClipSec(t0, s3_05_rel - 0.15);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    await smoothClick(page, page.getByRole('button', { name: /Export Brief/i }), m, 'click_export', t0, 380);
    await page.waitForTimeout(650);
    const dlPromise = page.waitForEvent('download');
    await smoothClick(page, page.getByRole('menuitem', { name: /Download Brief \(\.md\)/i }), m, 'click_download_md', t0, 360);
    await dlPromise;
    await waitUntilClipSec(t0, s3.duration + 1.2);
  });

  // 2. SCENE 4: Cloud9 Self-Scout (/self-scout) -> Haven 91.4% Site C -> Summit Hard Refusal
  allMarkers.clip_v2_selfscout = await recordLiveScene('clip_v2_selfscout', '/self-scout', async (page, t0, m) => {
    // Beat s4_01: Hold crisp Cloud9 GC Haven 91.4% Site C
    await waitUntilClipSec(t0, 2.2);
    // Gentle pointer glance toward Haven Site C anchor pin without hiding text
    await glideToLocator(page, page.locator('main svg.cad-svg g.cad-hit-target').first(), 650);

    // Beat s4_02: Click Summit (3g · REFUSED) right as narrator says "Switch to Summit"
    await waitUntilClipSec(t0, Math.max(5.5, s4_02_rel + 0.35));
    await smoothClick(page, page.locator('main').getByRole('button', { name: /Summit/i }), m, 'click_summit_refused', t0, 520);
    await waitUntilClipSec(t0, s4.duration + 1.2);
  });

  // 3. SCENE 5A: Audit Evidence (/audit) -> Physics Contract -> 717-Fold Walk-Forward -> Killed Hypotheses
  allMarkers.clip_v2_audit = await recordLiveScene('clip_v2_audit', '/audit', async (page, t0, m) => {
    // Show Physics Contract (179,284 5Hz hits)
    await waitUntilClipSec(t0, 3.2);
    // Click Walk-Forward (717 folds)
    await smoothClick(page, page.getByRole('tab', { name: /Walk-Forward/i }), m, 'click_walkforward', t0, 440);
    await waitUntilClipSec(t0, 6.4);
    // Click Killed Hypotheses (5 disproved before shipping)
    await smoothClick(page, page.getByRole('tab', { name: /Killed Hypotheses/i }), m, 'click_killed', t0, 440);
    await waitUntilClipSec(t0, s5_01_dur + 1.4);
  });

  fs.writeFileSync(
    path.join(DEMO_DIR, 'clip_markers_v2.json'),
    JSON.stringify(allMarkers, null, 2) + '\n',
    'utf-8',
  );
  console.log('Saved clip_markers_v2.json:', JSON.stringify(allMarkers, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

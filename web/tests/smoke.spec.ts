import { expect, test } from '@playwright/test';

const PRELOADER_SELECTOR = '[role="status"][aria-label="Loading Barrierdrop VALORANT telemetry"]';

test.describe('Barrierdrop v4.2 Production E2E, Preloader, Export, VALORANT Map & Responsive QA', () => {
  test('Desktop 1440x900: Preloader -> Story Landing (13 Maps) -> /brief War-Table & Real .md Export -> /self-scout -> /audit', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // 0. Capture Buy-Phase Barrier Preloader mid-sync, then verify smooth auto-open curtain reveal
    const preloader = page.locator(PRELOADER_SELECTOR);
    await expect(preloader).toBeVisible();
    await page.waitForTimeout(750);
    await page.screenshot({ path: 'test-results/desktop-preloader.png', fullPage: false });
    await expect(preloader).toHaveCount(0, { timeout: 8000 });

    // 1. Pure Storytelling Landing (/) with Split Story Nav, The Blind Spot, How Coaches Prep, 6 Guides & All 13 Maps
    await expect(page.getByRole('heading', { name: 'BARRIERDROP', exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Story sections' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /The Blind Spot/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /How Coaches Prep/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /The 6 Tactical Guides/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /The Battlegrounds/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /All 13 VALORANT Maps Ready in War-Table/i })).toBeVisible();

    const heroImg = page.locator('img.hero-plate-img');
    await expect(heroImg).toBeVisible();
    const imgWidth = await heroImg.evaluate((el: HTMLImageElement) => el.naturalWidth);
    expect(imgWidth).toBeGreaterThan(600);

    await page.waitForTimeout(600);
    await page.screenshot({ path: 'test-results/desktop-landing-hero.png', fullPage: false });

    // Interactive The Blind Spot Sumi-Ink Dossier switch (01 -> 02)
    await page.getByRole('button', { name: /02 · First 20s Swing/i }).click();
    await expect(page.getByRole('button', { name: /Inspect Operator Window/i })).toBeVisible();

    // Interactive 6 Tactical Guides switch (Warden -> Cipher)
    await page.getByRole('button', { name: /Cipher/i }).click();
    await expect(page.getByText(/Module Brief · Cipher/i)).toBeVisible();

    // Interactive Live 60cm Map preview flip on Haven Battleground
    await page.getByRole('button', { name: /Preview Live 60cm Map/i }).first().click();
    await expect(page.getByRole('button', { name: /Show Painted Art/i }).first()).toBeVisible();
    await page.getByRole('button', { name: /Show Painted Art/i }).first().click();

    // Zero horizontal overflow on Landing
    const landingOverflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(landingOverflowX).toBeLessThanOrEqual(1);

    // Scroll once so GSAP ScrollTrigger reveals settle before fullPage capture
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(700);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'test-results/desktop-landing-full.png', fullPage: true });

    // 2. Enter /brief via Hero Painted Brush CTA -> FlyQuest Red · Haven 5Hz
    await page.getByRole('button', { name: /Launch War-Table/i }).nth(1).click();
    await expect(page).toHaveURL(/\/brief$/);
    await expect(page.getByRole('navigation', { name: 'Primary sections' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '01 · Buy-Phase Sentinel Anchor' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '02 · 0-20s Calibrated Aim Corridor' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '03 · Operator Trigger & 0-20s Window' })).toBeVisible();
    await expect(page.getByText(/Un-anchored gap: Site A un-anchored 98\.6%/i)).toBeVisible();
    await expect(page.locator('main').getByText(/Recon Bolt/i)).toBeVisible();
    await expect(page.locator('main').getByText(/Operator 4,700¤/i)).toBeVisible();

    const screenSvg = page.locator('main svg.cad-svg').first();
    await expect(screenSvg).toBeVisible();

    // Tap an interactive anchor/corridor pin on the 60cm map -> verify Telemetry Readout Strip appears
    await screenSvg.locator('g.cad-hit-target').first().click();
    await expect(page.getByRole('button', { name: 'Clear' })).toBeVisible();

    // Verify unified SiteFooter interactive controls
    await expect(page.locator('footer').getByRole('button', { name: /Summit Refusal Gate/i })).toBeVisible();

    const briefOverflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(briefOverflowX).toBeLessThanOrEqual(1);

    await page.waitForTimeout(300);
    await page.screenshot({ path: 'test-results/desktop-hero-brief.png', fullPage: false });
    await page.screenshot({ path: 'test-results/desktop-brief-full.png', fullPage: true });

    // Verify REAL Export Brief menu -> Download Brief (.md) triggers local file download + Toast confirmation
    await page.getByRole('button', { name: /Export Brief/i }).click();
    await expect(page.getByRole('menu', { name: 'Export brief options' })).toBeVisible();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('menuitem', { name: /Download Brief \(\.md\)/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('barrierdrop-flyquest-red-haven.md');
    await expect(page.getByText(/Downloaded barrierdrop-flyquest-red-haven\.md/i)).toBeVisible();

    // Verify Interactive 5-Step Coach Guide Modal -> Step 03 60cm Map Legend -> Live Rule 02 Focus
    await page.getByRole('button', { name: 'Open interactive coach guide' }).click();
    await expect(page.getByRole('dialog', { name: 'How to use Barrierdrop War-Table' })).toBeVisible();
    await page.getByRole('tab', { name: /03.*60cm Map/i }).click();
    await expect(page.getByText('Emerald Anchor Ring')).toBeVisible();
    await page.waitForTimeout(150);
    await page.screenshot({ path: 'test-results/desktop-coach-guide.png', fullPage: false });
    await page.getByRole('button', { name: /Try It: Isolate 0-20s Corridors/i }).click();
    await expect(page.getByRole('dialog', { name: 'How to use Barrierdrop War-Table' })).toHaveCount(0);
    await expect(screenSvg).toHaveAttribute('data-active-rule', '2');

    // Click VALORANT Round Clock phase filter to verify data-active-rule isolation
    await page.getByRole('button', { name: /Buy Phase 0:30 · Traps/i }).click();
    await expect(screenSvg).toHaveAttribute('data-active-rule', '1');

    // Open clickable Slide-Over Round Evidence Drawer (Dark Obsidian-Teal Dossier)
    const firstVodBtn = page.locator('button', { hasText: /G\d+ · R\d+/ }).first();
    await expect(firstVodBtn).toBeVisible();
    await firstVodBtn.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Copy VOD Ref')).toBeVisible();
    await page.screenshot({ path: 'test-results/desktop-vod-drawer.png', fullPage: false });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // 3. Switch to C9 Self-Scout (/self-scout) & inspect Cloud9 GC Haven + Summit (n=3) Hard Refusal
    await page.getByRole('button', { name: 'C9 Self-Scout' }).first().click();
    await expect(page).toHaveURL(/\/self-scout$/);
    await expect(page.getByText(/C9 GC Self-Tell/i)).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'test-results/desktop-c9-self-scout.png', fullPage: false });

    // Click Summit map button under Cloud9 GC -> MUST trigger REFUSED hard gate!
    await page.locator('main').getByRole('button', { name: /Summit/i }).click();
    await expect(page.getByText(/REFUSED · 3 Corpus Games/i)).toBeVisible();
    await expect(page.locator('main').getByText(/OBSERVED CORRIDORS ONLY/i)).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'test-results/desktop-summit-refused.png', fullPage: false });

    // Switch to Cloud9 VCT (1Hz)
    await page.getByRole('button', { name: /Cloud9 VCT/i }).click();
    await expect(page.getByText(/C9 VCT Self-Tell/i)).toBeVisible();

    // 4. Switch to Audit Evidence (/audit) & walk all 4 sub-tabs
    await page.getByRole('button', { name: 'Audit Evidence' }).first().click();
    await expect(page).toHaveURL(/\/audit$/);
    await expect(page.getByText(/Class A — Verified Ballistic Aim Corridors/i)).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'test-results/desktop-audit-physics.png', fullPage: false });

    await page.getByRole('tab', { name: /Telemetry Hygiene/i }).click();
    await expect(page.getByText(/8-Guard Hygiene Ledger/i)).toBeVisible();

    await page.getByRole('tab', { name: /Walk-Forward/i }).click();
    await expect(page.getByText(/Task A — Sentinel Anchor Persistence/i)).toBeVisible();
    await expect(page.getByText(/beta_binomial_networth/i)).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'test-results/desktop-audit-walkforward.png', fullPage: false });

    await page.getByRole('tab', { name: /Killed Hypotheses/i }).click();
    await expect(page.getByText(/Empirical Falsification Ledger/i)).toBeVisible();
    await expect(page.getByText(/KILL-05/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('Direct Deep-Link /brief loads cleanly without redirect error', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/brief', { waitUntil: 'networkidle' });
    await expect(page.locator(PRELOADER_SELECTOR)).toHaveCount(0, { timeout: 8000 });
    await expect(page.getByRole('heading', { name: '01 · Buy-Phase Sentinel Anchor' })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Mobile 390x844: Zero horizontal overflow on Landing (/) and Brief (/brief), interactive map tap readout, bottom dock', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator(PRELOADER_SELECTOR)).toBeVisible();
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'test-results/mobile-preloader-390.png', fullPage: false });
    await expect(page.locator(PRELOADER_SELECTOR)).toHaveCount(0, { timeout: 8000 });
    await expect(page.getByRole('heading', { name: 'BARRIERDROP', exact: true })).toBeVisible();
    await page.waitForTimeout(500);

    const landingOverflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(landingOverflowX).toBeLessThanOrEqual(1);

    const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
    await expect(mobileNav).toBeVisible();
    await page.screenshot({ path: 'test-results/mobile-landing-390.png', fullPage: false });

    // Tap Brief on bottom thumb dock -> verify /brief zero overflow & interactive map tap readout
    await mobileNav.getByRole('button', { name: 'Brief' }).click();
    await expect(page.getByRole('heading', { name: '01 · Buy-Phase Sentinel Anchor' })).toBeVisible();
    await page.waitForTimeout(300);
    await page.locator('main svg.cad-svg g.cad-hit-target').first().click();
    await expect(page.getByRole('button', { name: 'Clear' })).toBeVisible();

    const briefOverflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(briefOverflowX).toBeLessThanOrEqual(1);
    await page.screenshot({ path: 'test-results/mobile-hero-390.png', fullPage: false });

    expect(consoleErrors).toEqual([]);
  });

  test('Print Media on /brief: 1-Page Landscape A4 and US-Letter PDF verification', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/brief', { waitUntil: 'networkidle' });
    await expect(page.locator(PRELOADER_SELECTOR)).toHaveCount(0, { timeout: 8000 });
    await expect(page.getByRole('heading', { name: '01 · Buy-Phase Sentinel Anchor' })).toBeVisible();

    await page.emulateMedia({ media: 'print' });
    await page.setViewportSize({ width: 1056, height: 740 });
    await page.screenshot({ path: 'test-results/print-coach-card.png', fullPage: true });
    const a4Pdf = await page.pdf({ format: 'A4', landscape: true, printBackground: true });
    const letterPdf = await page.pdf({ format: 'Letter', landscape: true, printBackground: true });

    const decoder = new TextDecoder('latin1');
    const countPages = (buf: Uint8Array) => (decoder.decode(buf).match(/\/Type\s*\/Page\b/g) ?? []).length;
    expect(countPages(a4Pdf)).toBe(1);
    expect(countPages(letterPdf)).toBe(1);
  });
});

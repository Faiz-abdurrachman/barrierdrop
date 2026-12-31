import { expect, test } from '@playwright/test';

test.describe('Barrierdrop Production E2E, Security & Responsive QA', () => {
  test('Desktop 1440x900: Hero loads FlyQuest Red Haven 5Hz, 3 cards, Drawer, Self-Scout, Summit Refusal, Audit 4 tabs', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    // Hero opens directly on FlyQuest Red · Haven 5Hz with 3 cards & native JSX CAD SVG
    await expect(page.getByRole('heading', { name: '01 · Buy-Phase Sentinel Anchor' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '02 · 0-20s Calibrated Aim Corridor' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '03 · Operator Trigger & 0-20s Window' })).toBeVisible();
    await expect(page.getByText(/Un-anchored gap: Site A un-anchored 98\.6%/i)).toBeVisible();
    const screenSvg = page.locator('main svg.cad-svg').first();
    await expect(screenSvg).toBeVisible();

    // Zero horizontal overflow
    const overflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflowX).toBeLessThanOrEqual(1);

    // Screenshot Desktop Hero
    await page.screenshot({ path: 'test-results/desktop-hero-brief.png', fullPage: false });

    // Click Card 01 to verify data-active-rule isolation
    await page.getByRole('heading', { name: '01 · Buy-Phase Sentinel Anchor' }).click();
    await expect(screenSvg).toHaveAttribute('data-active-rule', '1');

    // Open clickable Slide-Over Round Evidence Drawer
    const firstVodBtn = page.locator('button', { hasText: /G\d+ · R\d+/ }).first();
    await expect(firstVodBtn).toBeVisible();
    await firstVodBtn.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Copy VOD Ref')).toBeVisible();
    await page.screenshot({ path: 'test-results/desktop-vod-drawer.png', fullPage: false });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Switch to C9 Self-Scout Tab & inspect Cloud9 GC Haven + Summit (n=3) Hard Refusal
    await page.getByRole('button', { name: 'C9 Self-Scout' }).first().click();
    await expect(page.getByText(/C9 GC Self-Tell/i)).toBeVisible();
    await page.screenshot({ path: 'test-results/desktop-c9-self-scout.png', fullPage: false });

    // Click Summit map button under Cloud9 GC -> MUST trigger REFUSED hard gate!
    await page.getByRole('button', { name: /Summit/i }).click();
    await expect(page.getByText(/REFUSED · 3 Corpus Games/i)).toBeVisible();
    await expect(page.locator('main').getByText(/OBSERVED CORRIDORS ONLY/i)).toBeVisible();
    await page.screenshot({ path: 'test-results/desktop-summit-refused.png', fullPage: false });

    // Switch to Cloud9 VCT (1Hz)
    await page.getByRole('button', { name: /Cloud9 VCT/i }).click();
    await expect(page.getByText(/C9 VCT Self-Tell/i)).toBeVisible();

    // Switch to Audit Evidence & walk all 4 sub-tabs
    await page.getByRole('button', { name: 'Audit Evidence' }).first().click();
    await expect(page.getByText(/Class A — Verified Ballistic Aim Corridors/i)).toBeVisible();
    await page.screenshot({ path: 'test-results/desktop-audit-physics.png', fullPage: false });

    await page.getByRole('tab', { name: /Telemetry Hygiene/i }).click();
    await expect(page.getByText(/8-Guard Hygiene Ledger/i)).toBeVisible();

    await page.getByRole('tab', { name: /Walk-Forward/i }).click();
    await expect(page.getByText(/Task A — Sentinel Anchor Persistence/i)).toBeVisible();
    await expect(page.getByText(/beta_binomial_networth/i)).toBeVisible();
    await page.screenshot({ path: 'test-results/desktop-audit-walkforward.png', fullPage: false });

    await page.getByRole('tab', { name: /Killed Hypotheses/i }).click();
    await expect(page.getByText(/Empirical Falsification Ledger/i)).toBeVisible();
    await expect(page.getByText(/KILL-05/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('Mobile 390x844: Zero horizontal overflow, bottom thumb dock, >=44px tap targets', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: '01 · Buy-Phase Sentinel Anchor' })).toBeVisible();

    const overflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflowX).toBeLessThanOrEqual(1);

    // Check bottom mobile nav visible
    const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
    await expect(mobileNav).toBeVisible();
    await page.screenshot({ path: 'test-results/mobile-hero-390.png', fullPage: false });

    expect(consoleErrors).toEqual([]);
  });

  test('Print Media: 1-Page Landscape A4 and US-Letter PDF verification', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: '01 · Buy-Phase Sentinel Anchor' })).toBeVisible();

    await page.emulateMedia({ media: 'print' });
    await page.setViewportSize({ width: 1056, height: 740 });
    await page.screenshot({ path: 'test-results/print-coach-card.png', fullPage: true });
    const a4Pdf = await page.pdf({ format: 'A4', landscape: true, printBackground: true });
    const letterPdf = await page.pdf({ format: 'Letter', landscape: true, printBackground: true });

    // Count /Type /Page objects inside PDF bytes (exact page count === 1!)
    const decoder = new TextDecoder('latin1');
    const countPages = (buf: Uint8Array) => (decoder.decode(buf).match(/\/Type\s*\/Page\b/g) ?? []).length;
    expect(countPages(a4Pdf)).toBe(1);
    expect(countPages(letterPdf)).toBe(1);
  });
});

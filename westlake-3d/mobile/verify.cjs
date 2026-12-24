// With playwright-core and Chromium installed:
// node mobile/verify.cjs http://127.0.0.1:4190/westlake-3d/checkin.html
// Use a gzip-enabled server for the bandwidth budget. Set BROWSER_CHANNEL
// for a system Chrome or Edge. These profiles do not replace phone testing.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const url = new URL(process.argv[2]);
url.search = '?nearby=1&v=origin-search';

function observeOpening() {
  const metrics = window.openingTest = {early: false, guide: false};
  function tick() {
    const loader = document.getElementById('loader');
    const meta = window.__westlakeLoaderMeta?.();
    if (document.getElementById('lake-guide')) metrics.guide = true;
    if (!window.__ready && loader && (loader.inert || loader.hidden ||
        loader.classList.contains('wl-backdrop-melt') || meta?.shownPct >= 100)) metrics.early = true;
    if (window.__ready && !metrics.scene) {
      const d = window.__sceneDiagnostics(), s = window.__stats;
      metrics.scene = { buildings: s.buildings, trees: s.groveCrowns, roads: s.roads, sites: s.sites,
        horizon: d.horizon.visible, frame: d.performance.renderFrame, streaming: d.performance.streaming };
    }
    if (window.__ready && loader?.hidden) metrics.ms = Math.round(performance.now());
    else requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

async function usable(page, selectors) {
  for (const id of selectors) {
    const button = page.locator('#' + id);
    // Do not let Playwright scroll a clipped control into view before checking.
    const hit = await button.evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.width >= 40 && box.height >= 40 && box.top >= 0 && box.bottom <= innerHeight + 1 &&
        el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    });
    assert(hit, id + ' is covered, clipped or too small');
  }
}

async function verify(browser, width, height, mbps, fault) {
  const client = width === 360 ? 'MQQBrowser/14.3 QQ/9.0' : 'MicroMessenger/8.0.54';
  const context = await browser.newContext({
    viewport: {width, height}, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/121.0.6167.101 Mobile Safari/537.36 ' + client,
    serviceWorkers: 'block', locale: 'zh-CN', timezoneId: 'Asia/Shanghai'
  });
  try {
    const p = await context.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(18000);
    if (mbps) {
      const cd = await context.newCDPSession(p);
      await cd.send('Emulation.setCPUThrottlingRate', {rate: 4});
      await cd.send('Network.enable');
      await cd.send('Network.emulateNetworkConditions', {offline: false, latency: 100,
        downloadThroughput: mbps * 125000, uploadThroughput: 500000});
    }
    if (fault) {
      // Both responses are HTTP 200 and incomplete. Neither may trigger a reveal.
      await p.route('**/checkin-layout-*.css*', r => r.fulfill({contentType:'text/css', body:'body{}'}), {times:1});
      await p.route('**/mobile/scenery-*.bin', r => r.fulfill({body:Buffer.alloc(64)}), {times:1});
    }
    await p.addInitScript(observeOpening);
    await p.goto(url.href, {waitUntil:'commit'});
    await p.waitForFunction(() => window.openingTest?.ms);
    const result = await p.evaluate(() => window.openingTest);
    const s = result.scene;
    console.log(width, height, mbps ? mbps + ' Mbps, 4x CPU' : fault ? 'interrupted assets' : 'landscape', result.ms + ' ms');
    assert.equal(new URL(p.url()).searchParams.get('view'), 'map');
    assert(!result.guide && !result.early && s.horizon && s.frame >= 2 && !s.streaming);
    assert(s.buildings >= 19781 && s.trees >= 36175 && s.roads >= 8000 && s.sites >= 34);
    if (mbps) assert(result.ms <= 10000, 'Cold start exceeded 10 seconds');
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await usable(p, ['westlake-search-pill','westlake-time-pill','reset','north','zoom-in','zoom-out','rotate']);
    if (width === 320 || width === 667) {
      const seasons = p.locator('#westlake-season-dock [data-wl-season-quick]');
      const positions = () => seasons.evaluateAll(buttons => buttons.map(b => Math.round(b.getBoundingClientRect().x)));
      const before = await positions();
      await p.locator('#westlake-season-dock [data-wl-season-quick][aria-pressed="false"]').first().tap();
      await p.locator('#westlake-return-now').waitFor();
      assert.deepEqual(await positions(), before, 'Season controls moved');
      await usable(p, ['westlake-return-now']);
      await p.locator('#westlake-return-now').tap();
      await p.locator('#westlake-return-now').waitFor({state: 'hidden'});
    }
    await p.locator('#westlake-search-pill').tap();
    await p.locator('#checkin-directory-query').fill('雷峰塔');
    const tower = p.locator('#checkin-directory-results button').filter({hasText:'雷峰塔'}).first();
    await tower.tap();
    await p.locator('#lightscape-navigate').waitFor();
    await p.waitForFunction(() => /雷峰塔/.test(document.querySelector('#westlake-spot-window')?.textContent));
    await p.locator('#lightscape-spot-nav').waitFor();
    await p.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations === 1 &&
      a.effect.getTiming().duration < 700).map(a => a.finished.catch(()=>{}))));
    await usable(p, ['lightscape-navigate','lightscape-photo-toggle','lightscape-back-to-results']);
    assert.deepEqual(errors, []);
  } finally { await context.close() }
}

(async () => {
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL, args: ['--enable-unsafe-swiftshader']});
  try {
    await verify(browser, 390, 844, 1.5);
    await verify(browser, 360, 767, 1.5);
    await verify(browser, 320, 568, 0, true);
    await verify(browser, 568, 320);
    await verify(browser, 667, 320);
    await verify(browser, 844, 390);
  } finally { await browser.close() }
})().catch(e => { console.error(e); process.exitCode = 1 });

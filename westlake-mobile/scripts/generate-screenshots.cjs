const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('C:/Users/30479/.codex/skills/huashu-design/node_modules/playwright-core');

const mobileRoot = path.resolve(__dirname, '..');
const wwwDir = path.join(mobileRoot, 'www');
const outDir = path.join(mobileRoot, 'store-assets/screenshots');
fs.mkdirSync(outDir, { recursive: true });

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};

(async () => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const file = path.join(wwwDir, rel);
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404);
      res.end('404');
      return;
    }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/index.html?nearby=1&plan=1`;

  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    // 360x780 @ 3x = 1080x2340 crisp store screenshot resolution
    const ctx = await browser.newContext({
      viewport: { width: 360, height: 780 },
      deviceScaleFactor: 3,
      hasTouch: true,
      isMobile: true
    });
    const p = await ctx.newPage();
    await p.addInitScript(() => {
      localStorage.setItem('westlake_privacy_consent_v1', 'accepted');
    });

    await p.goto(url, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 25000 });
    await p.waitForTimeout(1000);
    const openBtn = await p.$('#lightscape-open');
    if (openBtn && await openBtn.isVisible()) {
      await openBtn.click();
      await p.waitForTimeout(1000);
    }

    // 1. Spring Day — Nearby Spots
    await p.click('[data-wl-season-quick="spring"]');
    await p.waitForTimeout(650);
    await p.screenshot({ path: path.join(outDir, '01-spring-nearby.png') });

    // 2. Summer Day — Spot Real Photo Detail
    await p.click('[data-wl-season-quick="summer"]');
    await p.waitForTimeout(550);
    const feat = await p.$('#westlake-feature, .lightscape-explore-option');
    if (feat) { await feat.click(); await p.waitForTimeout(650); }
    await p.screenshot({ path: path.join(outDir, '02-summer-detail.png') });

    // Return to nearby list
    const backBtn = await p.$('#lightscape-back-to-results');
    if (backBtn && await backBtn.isVisible()) { await backBtn.click(); await p.waitForTimeout(500); }

    // 3. Autumn Day — Solar Time & Lightscape Panel
    await p.click('[data-wl-season-quick="autumn"]');
    await p.waitForTimeout(450);
    await p.click('#westlake-time-pill');
    await p.waitForTimeout(450);
    await p.screenshot({ path: path.join(outDir, '03-autumn-solar.png') });

    // 4. Winter Night — While #westlake-scenes is open, click 冬 then 夜景, then close scenes!
    await p.click('#westlake-scenes [data-wl-season="winter"]');
    await p.waitForTimeout(450);
    await p.click('[data-westlake-scene="night"]');
    await p.waitForTimeout(450);
    await p.click('#westlake-scenes-close');
    await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(outDir, '04-winter-night.png') });

    // 5. Route Navigation Preview (switch to Autumn daytime + click 查看路线)
    await p.click('[data-wl-season-quick="autumn"]');
    await p.waitForTimeout(550);
    const routeBtn = await p.$('#lightscape-route');
    if (routeBtn && await routeBtn.isVisible()) {
      await routeBtn.click();
      await p.waitForTimeout(800);
    }
    await p.screenshot({ path: path.join(outDir, '05-route-navigation.png') });

    console.log('Generated 5 HD store screenshots (1080x2340) in store-assets/screenshots/.');
    await ctx.close();
  } finally {
    await browser.close();
    server.close();
  }
})();

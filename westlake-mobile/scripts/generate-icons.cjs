const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('C:/Users/30479/.codex/skills/huashu-design/node_modules/playwright-core');

const mobileRoot = path.resolve(__dirname, '..');
const assetsDir = path.join(mobileRoot, 'assets');
fs.mkdirSync(assetsDir, { recursive: true });

// Oriental West Lake ("西湖光景") App Icon SVG — deep celadon pine-jade + golden reflection moon & pavilion silhouette
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="#14332f"/>
      <stop offset="52%" stop-color="#1e5147"/>
      <stop offset="100%" stop-color="#0f2523"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="38%" r="42%">
      <stop offset="0%" stop-color="#ffe7b8" stop-opacity="0.42"/>
      <stop offset="55%" stop-color="#edd09a" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#edd09a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="moon" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff8e8"/>
      <stop offset="100%" stop-color="#e8c284"/>
    </linearGradient>
    <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2c695b" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#173832" stop-opacity="0.96"/>
    </linearGradient>
    <linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1a463d"/>
      <stop offset="100%" stop-color="#0e2623"/>
    </linearGradient>
    <linearGradient id="goldLine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#f3d8a4" stop-opacity="0.15"/>
      <stop offset="50%" stop-color="#ffedc8" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#f3d8a4" stop-opacity="0.15"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#sky)"/>
  <rect width="1024" height="1024" fill="url(#glow)"/>
  <!-- Moon / Sun over West Lake -->
  <circle cx="512" cy="378" r="126" fill="url(#moon)"/>
  <circle cx="512" cy="378" r="154" fill="none" stroke="#ffebc2" stroke-opacity="0.22" stroke-width="4"/>
  <!-- Distant misty hills -->
  <path d="M0 578 Q210 472 440 540 T1024 522 L1024 1024 L0 1024 Z" fill="url(#hill1)"/>
  <!-- Closer shoreline + arched Broken Bridge silhouette -->
  <path d="M0 638 Q260 584 512 618 T1024 606 L1024 1024 L0 1024 Z" fill="url(#hill2)"/>
  <!-- Three Pools stone pagoda reflection & golden water ripples -->
  <rect x="202" y="676" width="620" height="14" rx="7" fill="url(#goldLine)"/>
  <rect x="292" y="728" width="440" height="11" rx="5.5" fill="url(#goldLine)" opacity="0.78"/>
  <rect x="372" y="776" width="280" height="9" rx="4.5" fill="url(#goldLine)" opacity="0.54"/>
  <!-- Delicate pavilion / pagoda spire on horizon -->
  <g fill="#f6dfb2" opacity="0.94">
    <path d="M512 468 L554 514 L470 514 Z"/>
    <path d="M512 498 L572 544 L452 544 Z"/>
    <rect x="492" y="544" width="40" height="54" rx="4"/>
    <circle cx="512" cy="458" r="7"/>
  </g>
</svg>`;

const foregroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <linearGradient id="moon" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff8e8"/>
      <stop offset="100%" stop-color="#e8c284"/>
    </linearGradient>
    <linearGradient id="goldLine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#f3d8a4" stop-opacity="0.2"/>
      <stop offset="50%" stop-color="#ffedc8" stop-opacity="0.98"/>
      <stop offset="100%" stop-color="#f3d8a4" stop-opacity="0.2"/>
    </linearGradient>
  </defs>
  <circle cx="512" cy="404" r="108" fill="url(#moon)"/>
  <g fill="#f6dfb2">
    <path d="M512 478 L548 518 L476 518 Z"/>
    <path d="M512 504 L564 544 L460 544 Z"/>
    <rect x="494" y="544" width="36" height="44" rx="4"/>
  </g>
  <rect x="262" y="624" width="500" height="14" rx="7" fill="url(#goldLine)"/>
  <rect x="332" y="670" width="360" height="11" rx="5.5" fill="url(#goldLine)" opacity="0.78"/>
  <rect x="402" y="712" width="220" height="9" rx="4.5" fill="url(#goldLine)" opacity="0.54"/>
</svg>`;

const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0%" stop-color="#132b28"/>
      <stop offset="55%" stop-color="#1c443c"/>
      <stop offset="100%" stop-color="#0e201e"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="42%" r="36%">
      <stop offset="0%" stop-color="#ffebc2" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#ffebc2" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1080" height="1920" fill="url(#bg)"/>
  <rect width="1080" height="1920" fill="url(#halo)"/>
  <circle cx="540" cy="790" r="92" fill="#f7e2b6"/>
  <rect x="340" y="924" width="400" height="10" rx="5" fill="#f7e2b6" opacity="0.88"/>
  <rect x="410" y="958" width="260" height="8" rx="4" fill="#f7e2b6" opacity="0.55"/>
  <text x="540" y="1095" text-anchor="middle" fill="#f7f4ea" font-family="'Microsoft YaHei', sans-serif" font-size="68" font-weight="700" letter-spacing="10">西湖光景</text>
  <text x="540" y="1152" text-anchor="middle" fill="#b7cfc5" font-family="'Segoe UI', sans-serif" font-size="26" letter-spacing="8">WEST LAKE 3D ATLAS</text>
</svg>`;

async function renderPng(page, svg, width, height, outPath, omitBg = false) {
  await page.setViewportSize({ width, height });
  await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent;overflow:hidden">${svg}</body></html>`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await page.screenshot({ path: outPath, omitBackground: omitBg });
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage();
    // Master store assets (1024x1024 no-alpha icon for App Store / Huawei / Xiaomi + splash)
    await renderPng(page, iconSvg, 1024, 1024, path.join(assetsDir, 'icon-1024.png'), false);
    await renderPng(page, foregroundSvg, 1024, 1024, path.join(assetsDir, 'icon-foreground-1024.png'), true);
    await renderPng(page, splashSvg, 1080, 1920, path.join(assetsDir, 'splash-1080x1920.png'), false);

    // Android mipmap densities (if android/ already exists)
    const androidRes = path.join(mobileRoot, 'android/app/src/main/res');
    if (fs.existsSync(androidRes)) {
      const densities = [
        ['mdpi', 48, 108],
        ['hdpi', 72, 162],
        ['xhdpi', 96, 216],
        ['xxhdpi', 144, 324],
        ['xxxhdpi', 192, 432]
      ];
      for (const [d, legacySize, fgSize] of densities) {
        const dir = path.join(androidRes, `mipmap-${d}`);
        await renderPng(page, iconSvg, legacySize, legacySize, path.join(dir, 'ic_launcher.png'), false);
        await renderPng(page, iconSvg, legacySize, legacySize, path.join(dir, 'ic_launcher_round.png'), false);
        await renderPng(page, foregroundSvg, fgSize, fgSize, path.join(dir, 'ic_launcher_foreground.png'), true);
      }
      // Update splash drawables
      for (const rel of ['drawable/splash.png', 'drawable-port-hdpi/splash.png', 'drawable-port-xhdpi/splash.png', 'drawable-port-xxhdpi/splash.png', 'drawable-port-xxxhdpi/splash.png']) {
        const target = path.join(androidRes, rel);
        if (fs.existsSync(path.dirname(target))) {
          await renderPng(page, splashSvg, 540, 960, target, false);
        }
      }
      // Adaptive icon background color matching West Lake pine-jade
      const bgXml = path.join(androidRes, 'values/ic_launcher_background.xml');
      fs.writeFileSync(bgXml, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#172E2C</color>\n</resources>\n`, 'utf8');
      console.log('Generated Android mipmap icons & splash screens.');
    }
    console.log('Master 1024x1024 icon & splash saved in assets/.');
  } finally {
    await browser.close();
  }
})();

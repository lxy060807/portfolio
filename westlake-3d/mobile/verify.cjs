// With playwright-core and Chromium installed:
// node mobile/verify.cjs http://127.0.0.1:4190/westlake-3d/checkin.html
// Use a gzip-enabled server for the bandwidth budget. Set BROWSER_CHANNEL
// for a system Chrome or Edge. These profiles do not replace phone testing.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const url = new URL(process.argv[2]);
url.search = '?nearby=1&v=origin-search';

function observeOpening() {
  const metrics = window.openingTest = {early: false, guide: false, moved:false};
  // The composited shoreline worker owns the true start point. A fixed
  // center alone does not catch a path that slides around the same lake.
  if(window.Worker){
    const post=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(message,...rest){
      const origin=message?.state?.lakeScreen?.pts?.[0];
      if(origin){
        const key=JSON.stringify(origin);
        if(metrics.origin && metrics.origin!==key)metrics.moved=true;
        metrics.origin=key;
      }
      return post.call(this,message,...rest);
    };
  }
  function tick() {
    const loader = document.getElementById('loader');
    const meta = window.__westlakeLoaderMeta?.();
    if (document.getElementById('lake-guide')) metrics.guide = true;
    if (loader?.dataset.failed) { metrics.failure=loader.textContent; return }
    if (meta?.lakeCenterScreen && meta.lakePts) {
      const key = meta.lakeCenterScreen.map(Math.round).join();
      if (!metrics.center) metrics.center = key;
      else if (metrics.center !== key) metrics.moved = true;
    }
    if (!window.__ready && loader && (loader.inert || loader.hidden ||
        loader.classList.contains('wl-backdrop-melt') || meta?.meltTriggered ||
        meta?.spreadStartedAt || meta?.shownPct >= 100)) metrics.early = true;
    if (window.__ready && !metrics.scene) {
      const d = window.__sceneDiagnostics(), s = window.__stats;
      metrics.scene = { buildings: s.buildings, trees: s.groveCrowns, roads: s.roads, sites: s.sites,
        triangles: d.triangles, horizon: d.horizon.visible, frame: d.performance.renderFrame, streaming: d.performance.streaming };
    }
    if (window.__ready && loader?.hidden) {
      metrics.ms = Math.round(performance.now());
      if(window.watchGestures) {
        metrics.frames=[performance.now()];
        function frame(){
          const t=performance.now();
          metrics.frames.push(t);
          if(t-metrics.ms<5000)requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      }
      const el = document.getElementById('scene');
      const rc = el.getBoundingClientRect(), style = getComputedStyle(el);
      metrics.visible = el.width && el.height && rc.width > .68 * innerWidth && rc.height > .45 * innerHeight &&
        style.visibility === 'visible' && +style.opacity > 0 && !document.body.hasAttribute('data-map-loading');
    } else requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// Use actual touch input. A free-running requestAnimationFrame loop alone
// doesn't tell us whether the camera moved or the renderer drew anything.
async function gestures(page,cd,width,height) {
  const snapshot = () => page.evaluate(() => {
    const d=window.__sceneDiagnostics();
    return {camera:d.camera, frame:d.performance.renderFrame, t:performance.now()};
  });
  const touch = (type,points=[]) => cd.send('Input.dispatchTouchEvent',{
    type, touchPoints:points.map((x,id)=>({x:Math.round(x*width), y:Math.round(height*.285), id}))
  });
  async function move(points) {
    const start=await snapshot();
    await touch('touchStart',points(0).slice(0,1));
    if(points(0).length>1)await touch('touchStart',points(0));
    for(let i=1;i<=16;i++){
      await touch('touchMove',points(i/16));
      await page.waitForTimeout(20);
    }
    await touch('touchEnd');
    await page.waitForTimeout(150);
    const end=await snapshot();
    const fps=Math.round(1000*(end.frame-start.frame)/(end.t-start.t));
    assert(start.camera.some((x,i)=>Math.abs(x-end.camera[i])>.002),'Touch input did not move camera');
    assert(fps>=20,'Fewer than 20 map frames/s during gesture');
    return fps;
  }
  const pan=await move(t=>[.25+.43*t]);
  await page.waitForTimeout(320);
  const pinch=await move(t=>[.38-.19*t,.62+.19*t]);
  const times=await page.evaluate(()=>window.openingTest.frames);
  const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
  const p95=Math.round(gaps[Math.floor(gaps.length*.95)]);
  console.log('Pan / pinch fps',pan,pinch,'p95 / max frame gap (ms)',p95,Math.round(gaps.at(-1)));
  assert(gaps.length>15&&p95<=50,'Unresponsive first gestures');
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
    const p = await context.newPage(), errors = [], extra = [];
    p.on('request', req => {
      const file = new URL(req.url()).pathname.split('/').pop();
      if (/^(app-mobile-.*\.js|checkin-layout-.*\.css|scenery-.*\.bin|ground-.*\.(?:bin|webp))$/.test(file)) extra.push(file);
    });
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(18000);
    let cd;
    if (mbps) {
      await p.addInitScript(()=>{window.watchGestures=true});
      cd = await context.newCDPSession(p);
      await cd.send('Emulation.setCPUThrottlingRate', {rate: 4});
      await cd.send('Network.enable');
      await cd.send('Network.emulateNetworkConditions', {offline: false, latency: 100,
        downloadThroughput: mbps * 125000, uploadThroughput: 500000});
    }
    if (fault) {
      // Interrupt either the entire stream or just its final texture.
      // Block the first recovery response too. A late cut must keep the
      // valid script, styles, terrain and buildings already in memory.
      if(fault!=='surface'){
        await p.route('**/checkin.html*',async route=>{
          const html=await (await route.fetch()).text();
          const end=html.indexOf('<!-- wl-stream -->');
          assert(end>128);
          await route.fulfill({contentType:'text/html;charset=utf-8',body:html.slice(0,end)});
        },{times:1});
      }
      await p.route('**/wl-map-*.bin',async route=>{
        if(fault!=='surface')return route.abort();
        const response=await route.fetch();
        const bytes=await response.body();
        assert(bytes.length>500000);
        await route.fulfill({body:bytes.subarray(0,-128),contentType:'application/octet-stream',
          headers:{'access-control-allow-origin':'*'}});
      });
      await p.route('**/app-mobile-*.js*', r => r.fulfill({status:503, contentType:'text/javascript', body:''}), {times:1});
      await p.route('**/checkin-layout-*.css*', r => r.fulfill({contentType:'text/css', body:'body{}'}), {times:1});
      await p.route('**/mobile/scenery-*.bin', r => r.fulfill({body:Buffer.alloc(64)}), {times:1});
    }
    await p.addInitScript(observeOpening);
    await p.goto(url.href, {waitUntil:'commit'});
    await p.waitForFunction(() => window.openingTest?.ms || window.openingTest?.failure);
    const result = await p.evaluate(() => window.openingTest);
    assert(!result.failure, result.failure);
    const s = result.scene;
    if (fault) {
      const files = fault === 'surface' ? ['ground-v1.webp'] : ['app-mobile-v3.js','checkin-layout-v1.css','scenery-v3.bin'];
      assert.deepEqual(extra.sort(), fault==='surface'?files:files.flatMap(v => [v,v]));
    } else assert.deepEqual(extra, [], 'Unexpected recovery request');
    assert(result.visible && result.center && !result.moved, 'Invisible 3D map or shifted loading view');
    console.log(width, height, mbps ? mbps + ' Mbps, 4x CPU' : fault ? 'interrupted assets' : 'landscape', result.ms + ' ms');
    assert.equal(new URL(p.url()).searchParams.get('view'), 'map');
    assert(!result.guide && !result.early && s.horizon && s.frame >= 2 && !s.streaming);
    assert(s.buildings >= 19781 && s.trees >= 36175 && s.roads >= 8456 && s.sites >= 34);
    if (mbps) {
      assert(result.origin, 'Shoreline worker did not receive a starting point');
      assert(result.ms <= 10000, 'Cold start exceeded 10 seconds');
      assert(s.triangles>600000,'Incomplete 3D scene');
      await gestures(p,cd,width,height);
    }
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
    const count = Number(process.env.COLD_RUNS || 1);
    assert(Number.isInteger(count) && count >= 1);
    for (let i = 0; i < count; i++) {
      await verify(browser, 390, 844, 1);
      await verify(browser, 360, 767, 1);
    }
    await verify(browser, 320, 568, 0, true);
    await verify(browser, 375, 812, 0, 'surface');
    await verify(browser, 568, 320);
    await verify(browser, 667, 320);
    await verify(browser, 844, 390);
  } finally { await browser.close() }
})().catch(e => { console.error(e); process.exitCode = 1 });

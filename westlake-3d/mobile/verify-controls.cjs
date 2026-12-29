// Run from westlake-3d with Playwright installed. Use a disposable browser
// context so creating a test postcard never touches a visitor's collection.
const {chromium, webkit} = require('playwright-core');
const assert = require('node:assert/strict');
const url = new URL(process.argv[2]);
url.searchParams.set('view', 'map');
const channel = process.env.BROWSER_CHANNEL || 'msedge';
const apple = channel === 'webkit';
const screens = {
  phone: [390, 844, 'MicroMessenger/8.0.54'],
  small: [320, 568, 'QQ/9.0 MQQBrowser/14.3'],
  wide: [844, 390, 'MicroMessenger/8.0.54']
};

async function verify(browser, screen) {
  const [width, height, app] = screens[screen];
  const userAgent = apple
    ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'
    : 'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/121.0.6167.101 Mobile Safari/537.36';
  const context = await browser.newContext({
    viewport:{width,height}, hasTouch:true, isMobile:true, deviceScaleFactor:2,
    serviceWorkers:'block', userAgent:userAgent + ' ' + app, locale:'zh-CN', timezoneId:'Asia/Shanghai',
    reducedMotion:screen==='small' ? 'reduce' : 'no-preference'
  });
  const page = await context.newPage();
  const errors = [], artwork = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{
    if(/(?:iconpark|iconify|phosphor-icons|shuimo-design|control-symbols|lake-ripples\.svg)/i.test(req.url())) artwork.push(req.url());
  });
  page.setDefaultTimeout(9200);
  const select = key => page.locator(key).first();
  const pause = ms => page.waitForTimeout(ms);
  const wait = (key,state='visible') => select(key).waitFor({state});
  async function tap(key, settle=200) {
    await select(key).tap();
    await pause(settle);
  }
  async function checkTargets(keys, minHeight=40) {
    const failures = await page.evaluate(({keys,minHeight})=>{
      let found = [];
      if (document.documentElement.scrollWidth > innerWidth + 1) found.push('page overflow');
      for (const key of keys) {
        const items = document.querySelectorAll(key);
        if (!items.length) found.push('missing '+key);
        for (const el of items) {
          const b=el.getBoundingClientRect();
          const target=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
          if (b.width<34 || b.height<minHeight || b.top < -1 || b.bottom>innerHeight+1 ||
              b.left < -1 || b.right > innerWidth+1 || !el.contains(target)) {
            found.push([key,el.id||el.textContent.trim().slice(0,16),
              [b.x,b.y,b.width,b.height].map(Math.round),target?.id||target?.tagName]);
          }
        }
      }
      return found;
    },{keys,minHeight});
    assert.deepEqual(failures,[]);
  }
  async function open() {
    await page.goto(url.href,{waitUntil:'commit',timeout:45000});
    await page.waitForFunction(()=>window.__ready && document.getElementById('loader')?.hidden,null,{timeout:45000});
    await pause(520);
  }
  // Check the actual composite. A WebKit canvas can become transparent
  // after a resize while every frame counter, label and GL readback is valid.
  async function checkSurface(step, nearby=false) {
    if (screen!=='phone') return;
    const png=await page.screenshot({scale:'css'});
    const detail=await page.evaluate(async ({src,nearby})=>{
      const image=new Image();
      image.src='data:image/png;base64,'+src;
      await image.decode();
      const canvas=document.createElement('canvas');
      const width=canvas.width=image.naturalWidth, height=canvas.height=image.naturalHeight;
      const context=canvas.getContext('2d');
      context.drawImage(image,0,0);
      const {data}=context.getImageData(0,0,width,height);
      // Labels and buttons survive a lost WebGL surface. Look for real
      // street/terrain texture across the exposed area, not their edges.
      const x0=Math.floor(width*.18), x1=Math.floor(width*.82);
      const y0=Math.floor(height*(nearby ? .27 : .34)),y1=Math.floor(height*(nearby ? .43 : .62));
      let edges=0,count=0;
      for(let y=y0;y<y1;y+=2) for(let x=x0;x<x1;x++){
        const i=4*(y*width+x);
        if(Math.abs(data[i+4]-data[i])+Math.abs(data[i+5]-data[i+1])+Math.abs(data[i+6]-data[i+2])>10)edges++;
        count++;
      }
      return edges/count;
    }, {src:png.toString('base64'),nearby});
    assert(detail>.18,step+' is missing visible map detail ('+detail.toFixed(3)+')');
  }
  async function checkRotation() {
    if(screen!=='phone')return;
    await checkSurface('initial');
    await page.setViewportSize({width:height,height:width});
    await pause(720);
    await checkSurface('landscape');
    await page.setViewportSize({width,height});
    await pause(780);
    await checkSurface('portrait');
  }
  async function trails() {
    await tap('#route-open',420);
    await checkTargets(['#trail-choices button','#atlas-close']);
    const trails=page.locator('#trail-choices button.wl-trail-color');
    assert.equal(await trails.count(),6);
    const order=screen==='phone'?[0,1,2,3,4,5]:[0,5];
    for (const index of order) {
      const item=trails.nth(index);
      const title=(await item.textContent()).trim();
      await item.tap();
      await wait('#trail-selection');
      await pause(400);
      assert.equal(await item.getAttribute('aria-pressed'),'true');
      assert.equal((await select('#trail-name').textContent()).trim(), title);
      assert((await page.locator('#trail-steps li').count())>0);
      const box=await select('#atlas-details').boundingBox();
      assert(box && box.y>=0 && box.y+box.height<=height && height-box.y-box.height<22,
        'unfilled gap below route details');
      if (screen==='wide') assert(box.x>width*0.4 && box.width<width*0.55,'sheet covered map in landscape');
      await tap('#trail-choices button:first-child',320);
      await wait('#trail-selection','hidden');
    }
    await tap('#atlas-close',470);
    await wait('#atlas-details','hidden');
  }
  async function nearby(restoring=false) {
    await page.evaluate(()=>{
      window.tapEvents=[];
      document.addEventListener('click', e=>{
        const target=e.target.closest('button');
        window.tapEvents.push(target?.dataset.westlakeNav || target?.id || e.target.id);
      },true);
    });
    await tap('[data-westlake-nav=explore]',780);
    assert.deepEqual(await page.evaluate(()=>window.tapEvents),['explore'],'touch activated another control under the navigation bar');
    if (restoring) {
      const back=page.locator('#lightscape-detail-toggle .lightscape-detail-back:visible');
      const list=page.locator('#lightscape-dock[data-searched]:not([data-settings-open]) #westlake-feature:visible');
      await back.or(list).first().waitFor({state:'visible'});
      if (await back.isVisible()) await tap('#lightscape-detail-toggle',590);
    }
    await wait('#lightscape-dock[data-searched]:not([data-settings-open]) #westlake-feature');
    await checkSurface(restoring ? 'restored places' : 'nearby places',true);
  }
  try {
    await page.clock.setFixedTime(new Date(screen==='small'?'2026-07-19T13:47:00Z':'2026-04-08T05:22:00Z'));
    await open();
    await checkTargets(['#westlake-nav [data-westlake-nav]','#westlake-more-open','#westlake-time-pill','#westlake-search-pill','#mobile-layers']);
    await checkRotation();
    await trails();
    if(screen!=='wide') {
      await tap('#mobile-layers');
      await checkTargets(['#spatial-layers label input']);
      assert.equal(await page.locator('#spatial-layers svg.wl-cut').count(),5);
      const before=await select('#layer-roads').isChecked();
      await tap('#layer-roads');
      assert.equal(await select('#layer-roads').isChecked(),!before);
      await tap('#layer-roads');
      await tap('#mobile-layers');
      await tap('#westlake-more-open');
      await checkTargets(['#westlake-more-dialog .wl-more-actions [data-wl-more]']);
      const framed=await page.locator('#westlake-more-dialog .wl-more-actions [data-wl-more]').evaluateAll(btns=>
        btns.map(el=>getComputedStyle(el).getPropertyValue('--wl-paint').includes('data:image/svg+xml')));
      assert.deepEqual(framed,[true,true,true,true]);
      const paintings=await page.locator('#westlake-more-dialog .wl-more-actions [data-wl-more]').evaluateAll(async cards=>{
        const urls=cards.map(el=>getComputedStyle(el).getPropertyValue('--wl-paint').match(/data:image\/svg\+xml,[^"'\s)]+/)?.[0]);
        for(const url of urls){
          const embedded=decodeURIComponent(url||'').match(/data:image\/webp;base64,[\w+/=]+/)?.[0];
          if(!embedded)return 0;
          const img=new Image();
          img.src=embedded;
          await img.decode();
          if(img.naturalWidth<180)return 0;
        }
        return new Set(urls).size;
      });
      assert.equal(paintings,4,'independent paintings for the four lake tools');
      await tap('#westlake-more-dialog .wl-more-close');
      // Opening a place reparents the fold button. After saving, the
      // highlight must fit the segment and the pin must clear its name.
      // The photo guide replaces the old text labels. Pick a named place
      // from the actual directory, keeping the saved-pin checks below.
      await wait('#labels button.wg-pin:visible');
      await tap('#place-index-open');
      await select('#place-query').fill('雷峰塔');
      await tap('#place-index .place-result:visible',1450);
      await tap('#place-panel .place-primary button',670);
      await wait('#labels .trip-pin.wl-picked');
      const pins=await page.evaluate(()=>{
        const box=q=>document.querySelector(q).getBoundingClientRect();
        const mark=box('#labels .trip-pin.wl-picked');
        const clear=q=>{
          const b=q.getBoundingClientRect();
          return !b.width || !b.height || mark.top >= b.bottom || mark.bottom<=b.top ||
            mark.right<=b.left || mark.left>=b.right;
        };
        const current=box('#westlake-nav [aria-current]');
        const thumb=box('#westlake-nav .wl-seg-thumb');
        return {label:[...document.querySelectorAll('#labels button.map-label.selected,#mobile-draft,#mobile-map-tools')].every(clear),
          fit:current.width>=40 && Math.abs(current.width-thumb.width)<2 && Math.abs(current.left-thumb.left)<2};
      });
      assert.deepEqual(pins,{label:true,fit:true});
      await open();
      await tap('#westlake-origin-pill',410);
      // Compact first, with live feedback on range and mode, including
      // devices where entrance animation is disabled.
      await checkTargets(['#wl-scope','#lightscape-search-submit','#lightscape-origin-pick','#lightscape-locate','#lightscape-origin-search-open']);
      await wait('#lightscape-distance','hidden');
      await tap('#wl-scope');
      await wait('#lightscape-distance');
      await tap('#westlake-modes [data-mode=walk]');
      assert.match(await select('#wl-scope').textContent(),/步行/);
      await tap('#westlake-modes [data-mode=auto]');
      await tap('#wl-scope');
      await wait('#lightscape-more','hidden');
      await tap('.wl-origin-preview-trigger');
      const menu=select('.wl-origin-preview-menu:visible');
      const rect=await menu.boundingBox();
      assert(rect && rect.y>=0 && rect.y+rect.height<=height+1,'origin list clipped at a screen edge');
      await tap('.wl-origin-preview-menu [data-origin-value]:last-child');
      await wait('.wl-origin-preview-menu','hidden');
      await open();
    }
    await nearby();
    await checkTargets(['#wl-choose-view','#lightscape-explore-list','#westlake-feature']);
    await wait('#westlake-mood-chips','hidden');
    await tap('#wl-choose-view');
    await wait('#westlake-quick-chips');
    await wait('#westlake-mood-chips');
    await wait('#lightscape-map-range');
    await tap('#wl-choose-view');
    await wait('#westlake-quick-chips','hidden');
    await tap('#westlake-feature',950);
    await wait('#wl-choose-view','hidden');
    await tap('#lightscape-route',570);
    await wait('#lightscape-route-navigate');
    await wait('#wl-way-name');
    await wait('#lightscape-route-note','hidden');
    await wait('#lightscape-continue','hidden');
    assert.equal(await select('#westlake-route-min').getAttribute('aria-expanded'),'false');
    await checkTargets(['#lightscape-route-navigate','#westlake-route-min','#lightscape-route']);
    await tap('#westlake-route-min');
    assert.equal(await select('#westlake-route-min').getAttribute('aria-expanded'),'true');
    await wait('#lightscape-route-note');
    if (height>470) await checkTargets(['#lightscape-route-navigate','#lightscape-continue','#westlake-route-min']);
    await tap('#westlake-route-min');
    assert.equal(await select('#westlake-route-min').getAttribute('aria-expanded'),'false');
    await tap('#lightscape-route-navigate');
    await wait('#lightscape-navigation-dialog[open]');
    await tap('#lightscape-navigation-dialog input[value=bike] + span');
    assert(await select('#lightscape-navigation-dialog input[value=bike]').isChecked());
    await tap('#lightscape-navigation-dialog .close');
    await open();
    await nearby(true);
    await tap('#wl-contrast-entry',560);
    const host = '#wl-contrast-showcase ';
    await checkTargets([host+'.wl-cd-filter-btn',host+'.wl-cd-close']);
    for (const [category,pattern] of Object.entries({
      snow:/雪/,fog:/雾/,sunset:/落|夕|暮|霞/,night:/夜|灯|蓝调/,season:/./,all:/./
    })) {
      await tap(host+'[data-cd-cat='+category+']',220);
      const left=(await select(host+'.wl-curtain-tag--left').textContent()).trim();
      assert(pattern.test(left),category+' opened '+left);
      assert.equal(await page.locator(host+'.wl-cd-card[aria-pressed=true]').count(),1);
      if(await select(host+'#wl-cd-pairs').isVisible()) {
        assert.equal(await page.locator(host+'.wl-cd-pair-btn[aria-pressed=true]').count(),1);
      }
      const name=await select(host+'#wl-cd-sync-scene').textContent();
      assert(left.includes(name.slice(2)),'preview does not match the visible photo');
    }
    await tap(host+'.wl-cd-close');
    await tap('#wl-contribute-open',430);
    await checkTargets(['#wl-studio-tab-create','#wl-studio-tab-mine','#wl-studio-close','#wl-studio-next']);
    await tap('#wl-spot-inspire');
    await tap('#wl-studio-pick-map',510);
    await checkTargets(['#wl-spot-picker-confirm','#wl-spot-picker-cancel']);
    await tap('#wl-spot-picker-confirm',620);
    await select('#wl-spot-name').fill('西湖 · 暮色试笺');
    await tap('.wl-theme-btn[data-theme=sunset-amber]');
    await tap('#wl-studio-next');
    await wait('#wl-studio-vibes','hidden');
    await tap('#wl-studio-vibes-toggle');
    await wait('#wl-studio-vibes button');
    await tap('#wl-studio-vibes-toggle');
    await tap('#wl-studio-times [data-time=sunset]');
    assert.equal(await select('#wl-studio-times [aria-checked=true]').getAttribute('data-time'),'sunset');
    await tap('#wl-studio-next',350);
    await wait('#wl-studio-crowd','hidden');
    await tap('#wl-studio-crowd-toggle');
    await wait('#wl-studio-crowd button');
    assert.equal(await page.locator('#wl-studio-crowd svg.wl-cut').count(),8);
    await tap('#wl-studio-crowd-toggle');
    await wait('#wl-studio-crowd','hidden');
    const cover=await select('#wl-postcard-img').evaluate(async image=>{await image.decode();return image.src});
    assert(cover.startsWith('data:image/svg+xml,'));
    // Check the first frame, not just the eventual result. A delayed
    // gallery could reveal the last photo for most of a second on save.
    await page.evaluate(expected=>{
      window.firstCover=null;
      const dialog=document.getElementById('wl-spot-studio');
      const figure=document.getElementById('lightscape-photo');
      const check=()=>{
        if(dialog.open||figure.hidden||!figure.getClientRects().length) {
          requestAnimationFrame(check);
          return;
        }
        const active=figure.querySelector('.gallery-slide:not([inert]) .gallery-open img');
        window.firstCover=active?.getAttribute('src')===expected;
        // The card must use its final height during the entrance, including
        // in landscape. A drag-only style previously hid the cover offscreen.
        const sheet=document.getElementById('lightscape-dock');
        const samples=window.coverPositions=[];
        const first=performance.now();
        function inspect(){
          const rect=sheet.getBoundingClientRect();
          samples.push([rect.top,rect.height,window.innerHeight,sheet.hasAttribute('data-sheet-moving')]);
          if(performance.now()-first<340)requestAnimationFrame(inspect);
        }
        inspect();
      };
      requestAnimationFrame(check);
    },cover);
    await tap('#wl-studio-submit',1100);
    await wait('#wl-spot-studio','hidden');
    await wait('#lightscape-photo img:visible');
    await page.waitForFunction(()=>window.firstCover!==null);
    assert.equal(await page.evaluate(()=>window.firstCover),true,'wrong or missing cover on first frame');
    const rows=await page.evaluate(()=>window.coverPositions);
    const [endY,endHeight]=rows.at(-1);
    assert(rows.length>1&&endHeight>0&&rows.every(([y,h,screenH,moving])=>
      !moving&&y>=-0.5&&y<=screenH&&Math.abs(y-endY)<=11&&Math.abs(h-endHeight)<=1),
      'sheet moved during save: '+JSON.stringify([rows[0],rows.at(-1)]));
    assert.equal(await select('#lightscape-photo img:visible').getAttribute('src'),cover,'the saved cover changed');
    assert.deepEqual(artwork,[]);
    assert.deepEqual(errors,[]);
    console.log(channel,screen,'passed');
  } catch(e) {
    if(process.env.CONTROL_DEBUG) await page.screenshot({path:process.env.CONTROL_DEBUG+'-'+channel+'-'+screen+'.png',scale:'css'}).catch(()=>{});
    if(errors.length) console.error('Page errors',errors);
    throw e;
  } finally { await context.close() }
}
(async()=>{
  const browser=apple ? await webkit.launch() : await chromium.launch({channel,args:['--enable-unsafe-swiftshader','--no-proxy-server']});
  let failures=0;
  try {
    for (const screen of process.argv[3] ? process.argv[3].split(',') : Object.keys(screens)) {
      try { await verify(browser,screen) } catch (e) { console.error(screen,e); failures++; }
    }
  } finally { await browser.close() }
  if(failures) process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});

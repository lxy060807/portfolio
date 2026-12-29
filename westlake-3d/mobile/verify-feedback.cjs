// BROWSER_CHANNEL=msedge (or webkit) node mobile/verify-feedback.cjs <checkin.html URL>
// Real touch events in an emulated phone viewport. Recording the API calls
// verifies intent, deduplication and opt-out, not the phone's vibration motor.
const {chromium,webkit}=require('playwright-core');
const assert=require('node:assert/strict');
const url=new URL(process.argv[2]);
url.searchParams.set('view','map');
const apple=process.env.BROWSER_CHANNEL==='webkit';
const cases=[['web',390,844],['none',320,568],['native',360,767]];
async function check(browser,[mode,width,height]){
  const ctx=await browser.newContext({
    viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',
    locale:'zh-CN',timezoneId:'Asia/Shanghai',reducedMotion:mode==='native'?'reduce':'no-preference',
    userAgent:(apple?'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 ':
      'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/125.0.0.0 Mobile Safari/537.36 ')+
      (mode==='native'?'QQ/9.0 MQQBrowser/14.3':'MicroMessenger/8.0.54')
  });
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('popup',()=>errors.push('popup'));
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(new Date(mode==='none'?'2026-04-05T13:00:00Z':'2026-04-05T06:05:00Z'));
  await page.addInitScript(mode=>{
    window.pulses=[];
    Object.defineProperty(navigator,'vibrate',{configurable:true,value:mode==='none'?undefined:ms=>{
      pulses.push(ms);
      if(window.denyVibration)throw new Error('blocked');
      return true;
    }});
    if(mode==='native')window.Capacitor={Plugins:{Haptics:{impact:async({style})=>{
      if(window.rejectHaptic)throw new Error('no bridge');
      pulses.push(style);
    }}}};
    if(mode==='none')localStorage.setItem('westlake-dining-labels','true');
  },mode);
  const first=s=>page.locator(s).first(), pause=ms=>page.waitForTimeout(ms);
  const drain=()=>page.evaluate(()=>pulses.splice(0));
  const open=async(bare=false)=>{
    const request=new URL(url);
    if(bare)request.searchParams.delete('view');
    await page.goto(request.href,{waitUntil:'commit',timeout:50000});
    await page.waitForFunction(()=>window.__ready&&document.getElementById('loader')?.hidden,null,{timeout:70000});
    await pause(800);
    assert.deepEqual(await drain(),[],'startup must be silent');
    assert.equal(await first(map).getAttribute('aria-current'),'page','start in 3D');
    assert.equal(page.url(),request.href,'no entry redirect');
  };
  const tap=async(s,expected=[],ms=360)=>{
    await first(s).tap();
    await pause(ms);
    assert.deepEqual(await drain(),expected,s);
  };
  const more='#westlake-more-open',close='#westlake-more-dialog .wl-more-close',toggle='#wl-feedback',
    near='[data-westlake-nav=explore]',map='[data-westlake-nav=map]',layers='#mobile-layers',
    prices='#labels .dining-marker.place-dot:visible',photo='#labels .wg-pin:visible';
  async function checkPrices(){
    const rows=await page.locator(prices).evaluateAll(nodes=>nodes.map(n=>{
      const r=n.getBoundingClientRect(),c=getComputedStyle(n,'::before');
      return {x:r.x,y:r.y,w:r.width,h:r.height,price:n.dataset.diningPrice,
        ink:[parseFloat(c.width),parseFloat(c.height)],accessible:n.getAttribute('aria-label')};
    }));
    assert(rows.length>0&&rows.length<=(width<360?4:5),'overview prices: '+rows.length);
    for(const [i,a] of rows.entries()){
      assert(a.w>=44&&a.h>=44&&a.ink[0]>=29&&a.ink[0]<=39&&a.ink[1]<=21,JSON.stringify(a));
      assert(a.accessible.includes(a.price.slice(1)));
      for(const b of rows.slice(i+1))assert(Math.abs(a.x-b.x)>=44||Math.abs(a.y-b.y)>=44,'overlapping price buttons');
    }
    await tap(prices,mode==='none'?[]:[10],900);
    assert(await first('#place-panel').isVisible());
    assert((await first('#dining-price').textContent()).includes(rows[0].price));
    assert(rows[0].accessible.includes((await first('#place-title').textContent()).trim()));
    return rows.length;
  }
  let stamps,photos;
  try{
    await open();
    if(mode==='none'){
      assert.equal(await page.locator(toggle).count(),0);
      await tap(near,[],700);await tap(map,[],750);
      stamps=await checkPrices();
    }else if(mode==='native'){
      // Respect reduced motion by default. Never fire both bridges.
      await tap(near,[],700);
      await tap(more);assert.equal(await first(toggle).getAttribute('aria-checked'),'false');
      await tap(toggle,['LIGHT']);await tap(close);
      await tap(map,['LIGHT'],700);
      await page.evaluate(()=>{window.rejectHaptic=true});
      await tap(near,[13],700);
      await page.evaluate(()=>{window.denyVibration=true});
      await tap(map,[13],700);
      assert.equal(await first(map).getAttribute('aria-current'),'page');
    }else{
      const dims=await page.locator(photo).evaluateAll(nodes=>nodes.map(n=>[n.offsetWidth,n.offsetHeight]));
      photos=dims.length;assert(photos>0&&photos<=3,JSON.stringify(dims));
      assert(dims.every(([w,h])=>w>=44&&w<=50&&h===44));
      await tap(photo,[10]);assert(await first('#wl-field-guide').isVisible());
      await tap('.wg-exit');
      await tap('#wl-drag-mode [data-drag=orbit]',[10]);
      await tap('#wl-drag-mode [data-drag=orbit]');
      await tap('#wl-drag-mode [data-drag=pan]',[10]);
      await tap('#view-top',[10],670);await tap('#view-perspective',[10],850);
      await tap('[data-wl-season-quick=summer]',[10],600);
      await tap('[data-wl-season-quick=summer]');
      await tap(near,[13],770);await tap(near);
      const badge=await first('.westlake-pin-cluster:visible').evaluate(n=>{
        const c=getComputedStyle(n,'::before');
        return [n.offsetWidth,n.offsetHeight,n.offsetWidth-parseFloat(c.left)-parseFloat(c.right)];
      });
      assert.deepEqual(badge,[44,44,24]);
      await tap(map,[13],700);await tap(map);
      const returned=await page.locator(photo).count();
      assert(returned>0&&returned<=3,'too many photos on returning to 3D');
      await tap(more);await tap(toggle);await tap(close);
      await tap(near,[],700);await tap(map,[],700);
      await open(true);
      assert.equal(await first(toggle).getAttribute('aria-checked'),'false');
      await tap(near,[],700);await tap(map,[],700);
      await tap(more);await tap(toggle,[10]);await tap(close);
      await tap(layers,[10]);await tap('#layer-dining',[10]);await tap(layers,[10]);
      stamps=await checkPrices();
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({mode,engine:apple?'webkit':'chromium',width,photos,stamps,pass:true}));
  }catch(error){
    if(process.env.CONTROL_DEBUG)await page.screenshot({path:process.env.CONTROL_DEBUG+'-feedback-'+mode+'.png'}).catch(()=>{});
    console.error({mode,errors});throw error;
  }finally{await ctx.close()}
}
(async()=>{
  const browser=apple?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
  try{
    for(const c of cases){
      if(process.argv[3]&&process.argv[3]!==c[0])continue;
      try{await check(browser,c)}catch(e){console.error(e);process.exitCode=1}
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

// BROWSER_CHANNEL=msedge node mobile/verify-wayfinding.cjs <checkin.html URL>
// Real browser events, simulated phone and geolocation. Never open a provider.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright-core');
const apple=process.env.BROWSER_CHANNEL==='webkit';
const base=new URL(process.argv[2]);
const screens=[
  [390,844,'MicroMessenger/8.0.54','view=map'],
  [320,568,'MicroMessenger/8.0.54','nearby=1&v=origin-search&scene=1011&from=singlemessage#wechat_redirect'],
  [360,767,'QQ/9.0 MQQBrowser/14.3','nearby=1']
];
const add=(a,b,sign=1)=>a.map((x,i)=>x+sign*b[i]);
const dist=(a,b)=>Math.hypot(...add(a,b,-1));
async function check(browser,[width,height,ua,query]){
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width,height},
    deviceScaleFactor:1,locale:'zh-CN',timezoneId:'Asia/Shanghai',serviceWorkers:'block',
    userAgent:apple?'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 '+ua:
      'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/125.0.0.0 Mobile Safari/537.36 '+ua});
  const page=await ctx.newPage();
  const faults=[],docs=[],navigations=[];
  page.setDefaultTimeout(6500);
  page.on('pageerror',e=>faults.push(e.message));
  page.on('popup',()=>faults.push('unexpected popup'));
  page.on('framenavigated',f=>navigations.push(f.url()));
  page.on('request',r=>{if(r.isNavigationRequest())docs.push(r.url())});
  await page.clock.setFixedTime(new Date('2026-04-05T06:05:00Z'));
  await page.addInitScript(()=>{
    window.requests=[];
    for(const fn of ['replaceState','pushState'])history[fn]=()=>{
      requests.push(fn);
      throw new DOMException('blocked by test WebView','SecurityError');
    };
    for(const fn of ['getCurrentPosition','watchPosition'])navigator.geolocation[fn]=(ok,fail)=>{
      requests.push(fn);
      setTimeout(()=>window.allowPosition
        ?ok({coords:{latitude:30.231131,longitude:120.144341,accuracy:10}})
        :fail({code:1}),55);
      return 1;
    };
  });
  const id=s=>page.locator(s).first(), pause=n=>page.waitForTimeout(n);
  const tap=async(s,n=230)=>{await id(s).tap();await pause(n)};
  const visible=async s=>id(s).waitFor({state:'visible'});
  const explore='[data-westlake-nav=explore]',map='[data-westlake-nav=map]';
  const dialog='#lightscape-navigation-dialog',editor='#lightscape-dock[data-wl-origin-edit]';
  const navData=async()=>page.evaluate(()=>{
    const field=k=>document.querySelector('#lightscape-navigation-dialog [data-navigation="'+k+'"]');
    const query=k=>new URL(field(k).href).searchParams;
    return {start:field('start').textContent,end:field('end').textContent,
      from:query('amap').get('from'),origin:query('baidu').get('origin'),
      to:query('amap').get('to'),destination:query('baidu').get('destination'),
      mode:query('amap').get('mode')};
  });
  const results=async()=>{
    await visible('#lightscape-dock[data-searched]:not([data-settings-open])');
    await pause(430);
    if(await id('#lightscape-detail-toggle').isVisible())await tap('#lightscape-detail-toggle',490);
    await visible('#westlake-feature');
  };
  async function noRedirect(){
    assert.deepEqual(faults,[]);
    assert.deepEqual(navigations,[entry.href]);
    assert.equal(page.url(),entry.href);
    assert.equal(docs.length,1);
    assert.deepEqual(await page.evaluate(()=>requests),[]);
    assert(await page.evaluate(()=>window.sceneReference===document.querySelector('#scene')&&__sceneDiagnostics().ready));
  }
  const entry=new URL(base);
  const parts=query.split('#');
  const version=base.searchParams.get('v');
  entry.search=parts[0];
  if(version&&!entry.searchParams.has('v'))entry.searchParams.set('v',version);
  entry.hash=parts[1]||'';
  const start=Date.now();
  try{
    await page.goto(entry.href,{waitUntil:'commit',timeout:45000});
    await page.waitForFunction(()=>window.__ready&&document.getElementById('loader')?.hidden,null,{timeout:60000});
    const ready=Date.now()-start;
    await page.evaluate(()=>{window.sceneReference=document.querySelector('#scene')});
    await pause(720);
    if(query==='nearby=1'){
      await results();
      await tap(map,1100);
    }
    const pan='#wl-drag-mode [data-drag=pan]',orbit='#wl-drag-mode [data-drag=orbit]';
    await visible(pan);
    assert.equal(await id(pan).getAttribute('aria-pressed'),'true');
    if(apple){
      // WebKit supports touch taps but not Chromium's multi-touch protocol.
      await tap(orbit);
      assert.equal(await id(orbit).getAttribute('aria-pressed'),'true');
      assert.equal(await id(pan).getAttribute('aria-pressed'),'false');
    }else{
      const cd=await ctx.newCDPSession(page);
      const pose=()=>page.evaluate(()=>{const d=__sceneDiagnostics();return [d.target,d.camera]});
      const touch=(type,list=[])=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:list.map((pos,id)=>({x:width*pos,y:height*.30,id}))});
      async function drag(pinch=false){
        const points=t=>pinch?[.4-.16*t,.60+.16*t]:[.23+.33*t];
        await touch('touchStart',points(0).slice(0,1));
        if(pinch)await touch('touchStart',points(0));
        for(let i=1;i<=12;i++){await touch('touchMove',points(i/12));await pause(15)}
        await touch('touchEnd');
        await pause(520);
      }
      const [t0,c0]=await pose();
      await drag();
      const [t1,c1]=await pose();
      assert(dist(t1,t0)>.02,'single finger must move the map');
      assert(dist(add(c0,t0,-1),add(c1,t1,-1))<.04,'pan rotated the camera');
      await tap(orbit);
      await drag();
      const [t2,c2]=await pose();
      assert(dist(t1,t2)<.03 && dist(c1,c2)>.04,'rotation failed');
      await drag(true);
      const [t3,c3]=await pose();
      assert(dist(t3,c3)<dist(t2,c2)*.86,'pinch failed');
    }
    await tap('#view-top',450);
    assert(await id(pan).isHidden());
    await tap('#view-perspective',600);
    await visible(pan);
    assert.equal(await id(pan).getAttribute('aria-pressed'),'true');
    await tap('#reset',850);
    for(let i=0;i<3;i++){
      await tap(explore,560);
      await results();
      await tap(map,620);
      await visible(pan);
    }
    await tap(explore,650);
    await results();
    await noRedirect();
    await tap('#wl-origin-action');
    await visible(editor);
    await tap('#checkin-early-back');
    await tap('#westlake-feature',720);
    await visible('#wl-origin-action');
    const next=await id('#lightscape-navigate').boundingBox();
    assert(next&&next.y+next.height<=height,'clipped navigation action');
    await tap('#lightscape-route',520);
    await visible('#wl-route-origin');
    await tap('#lightscape-route-navigate');
    await visible(dialog+'[open]');
    await tap(dialog+' input[value=walk]+span');
    const old=await navData();
    assert.match(old.end,/太子湾/);
    assert.match(old.start,/净慈寺/);
    // Test the name itself, then the explicit edit action.
    await tap('[data-navigation=start]');
    await visible(editor);
    await tap('.wl-origin-preview-trigger');
    await tap('.wl-origin-preview-menu [data-origin-value=north]');
    await tap('#checkin-early-back');
    await visible(dialog+'[open]');
    assert.deepEqual(await navData(),old,'cancel lost the route or mode');
    await tap('#wl-nav-origin');
    await tap('#lightscape-origin-search-open');
    await id('#lightscape-origin-query').fill('断桥');
    await tap('#lightscape-origin-results button');
    await tap('#lightscape-search-submit',650);
    await visible(dialog+'[open]');
    const now=await navData();
    assert.equal(now.start,'断桥');
    for(const k of ['to','destination','mode','end'])assert.equal(now[k],old[k],k);
    for(const k of ['origin','from']){
      assert.match(now[k],/断桥/);
      assert.notEqual(now[k].split(/[|,]/)[0],old[k].split(/[|,]/)[0]);
    }
    assert.equal(await id('#lightscape-route-start').textContent(),'断桥');
    await tap(dialog+' .close');
    await visible('#wl-route-origin');
    await tap('#wl-route-origin');
    await tap('.wl-origin-preview-trigger');
    await tap('.wl-origin-preview-menu [data-origin-value=south]');
    await tap('#lightscape-search-submit',700);
    await tap('#lightscape-route',510);
    await tap('#wl-origin-action');
    await tap('#lightscape-origin-pick',430);
    await visible('#wl-use-center');
    await tap('#wl-use-center',420);
    if(await id('#wl-use-center').isVisible()){
      // A water hit is rejected; the user may choose nearby land instead.
      await page.touchscreen.tap(width*.61,height*.34);
      await pause(330);
    }
    assert.equal(await id('#lightscape-origin').inputValue(),'map');
    assert(await id('#wl-use-center').isHidden());
    await tap('#checkin-early-back',430);
    await tap('#lightscape-navigate');
    assert.equal((await navData()).end,old.end);
    await noRedirect();
    await tap('#wl-nav-origin');
    await tap('#lightscape-locate',310);
    assert.match(await id('#lightscape-feedback').textContent(),/无法定位/);
    await page.evaluate(()=>{window.allowPosition=true});
    await tap('#lightscape-locate',310);
    await tap('#lightscape-search-submit',620);
    await visible(dialog+'[open]');
    const located=await navData();
    assert.equal(located.end,old.end);
    assert.match(located.origin,/30\.231131,120\.144341/);
    assert.deepEqual(await page.evaluate(()=>requests),['getCurrentPosition','getCurrentPosition']);
    assert.deepEqual(faults,[]);
    assert.equal(docs.length,1);
    assert.equal(navigations.length,1);
    if(width===390) {
      await tap(dialog+' .close');
      await tap('#lightscape-detail-toggle',650);
      await tap(map,900);
      await tap('#reset',910);
      await tap('#labels .wg-pin:visible',500);
      await tap('#wl-field-guide .wg-locate',900);
      await visible('#lightscape-dock[data-catalogue]');
      await tap('#lightscape-navigate');
      const pin=await navData();
      await tap('#wl-nav-origin');
      await visible(editor);
      await tap('.wl-origin-preview-trigger');
      await tap('.wl-origin-preview-menu [data-origin-value=north]');
      await tap('#lightscape-search-submit',530);
      await visible(dialog+'[open]');
      const same=await navData();
      assert.equal(same.start,'西泠桥附近');
      assert.equal(same.destination,pin.destination);
      await tap(dialog+' .close');
      await visible('#lightscape-dock[data-catalogue]');
      await tap('#lightscape-catalogue-back',740);
      await visible(pan);
      assert.equal(docs.length,1);
      assert.equal(navigations.length,1);
      assert.deepEqual(faults,[]);
    }
    console.log(JSON.stringify({width,query,ready,documents:docs.length,engine:apple?'webkit':'chromium',touchGestures:!apple,modeButtons:true,edit:true,from:now.start,to:now.end}));
  } catch(e) {
    if(process.env.CONTROL_DEBUG)await page.screenshot({path:process.env.CONTROL_DEBUG+'-journey-'+width+'.png',scale:'css'}).catch(()=>{});
    console.error('failed',width,await page.evaluate(()=>[window.requests,document.querySelector('#lightscape-feedback')?.textContent]).catch(()=>null),faults);
    throw e;
  } finally {await ctx.close()}
}
(async()=>{
  const browser=apple?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
  try{
    let failures=0;
    for(const screen of screens){
      if(process.argv[3]&&Number(process.argv[3])!==screen[0])continue;
      try{await check(browser,screen)}catch(e){console.error(e);failures++}
    }
    if(failures)process.exitCode=1;
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

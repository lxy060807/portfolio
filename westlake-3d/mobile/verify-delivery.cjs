// node mobile/verify-delivery.cjs with playwright-core and a Chromium channel.
// Use the built page, real stream, real renderer and a blocked main response.
// Intercept every request locally, including the two optional HTTPS hosts.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const source=fs.readFileSync(path.join(__dirname,'..','checkin.html'),'utf8');
const url='https://lxy060807.github.io/portfolio/westlake-3d/checkin.html?nearby=1&v=origin-search';
const main=new URL(url).hostname;
const hosts=[main,'gcore.jsdelivr.net','testingcf.jsdelivr.net'];
const marker='<script>\nwindow.wlInline?.("layout"';
const normal=source.replace(/\r/g,'');
const appStart=Number(normal.match(/\[\["engine",(\d+),/)?.[1]);
assert(appStart>0,'Missing engine packet');
const first=normal.indexOf('<script id="wl-map-assets"');
assert(first>0&&normal.indexOf(marker)>first);
const held=normal.slice(0,first)+'<script src="./slow-head.js"></script>'+
  normal.slice(first).replace(marker,'<script src="./slow-base.js"></script>'+marker);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function check(browser,mode,qq){
  const agent=qq?'MQQBrowser/14.3 QQ/9.0':'MicroMessenger/8.0.54 NetType/4G';
  const context=await browser.newContext({isMobile:true,hasTouch:true,deviceScaleFactor:3,
    viewport:qq?{width:360,height:767}:{width:390,height:844},serviceWorkers:'block',
    userAgent:'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/121.0.6167.101 Mobile Safari/537.36 '+agent});
  let release;
  const barrier=new Promise(resolve=>{release=resolve});
  const calls={map:[],land:[],directory:[],view:[],terrain:[],sites:[]},errors=[];
  const directory=mode.startsWith('points-');
  const slow=mode.startsWith('held-');
  const burst=mode.startsWith('burst-');
  const view=mode.startsWith('view-');
  const tail=mode.startsWith('tail-');
  const suffix=mode==='tail-height'?'terrain':'sites';
  const pauseBefore=tail?marker.replace('layout',suffix==='terrain'?'height':'sites'):
    mode==='view-intro'?'<template id="wl-view-intro">':'<template id="wl-view-controls">';
  const paused=normal.replace(pauseBefore,'<script src="./slow-base.js"></script>'+pauseBefore);
  if(view||tail)assert.notEqual(paused,normal);
  const delayed=['slow-start','no-digest','save-data'].includes(mode);
  try{
    await context.addInitScript(({noStream,mode})=>{
      Object.defineProperty(navigator,'connection',{value:{effectiveType:'4g',downlink:1.5,saveData:mode==='save-data'}});
      if(mode==='no-digest')Object.defineProperty(window.crypto,'subtle',{value:null});
      if(noStream)Object.defineProperty(Response.prototype,'body',{get:()=>null});
      const append=Node.prototype.appendChild;
      window.starts=window.engines=window.warmed=window.reused=0;
      let renderer;
      Object.defineProperty(window,'wlPreparedRenderer',{
        configurable:true,
        get(){if(renderer&&window.starts)window.reused++;return renderer},
        set(value){renderer=value;if(value)window.warmed++}
      });
      Node.prototype.appendChild=function(child){
        if(child.tagName==='SCRIPT'){
          if(child.textContent.includes('window.wlThree='))window.engines++;
          if(child.textContent.includes('window.wlModuleStarted='))window.starts++;
        }
        return append.call(this,child);
      };
      function tick(){
        const loader=document.getElementById('loader');
        if(loader && (loader.hidden||loader.inert) && !window.__ready)window.exposed=true;
        if(!loader?.hidden)requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },{noStream:mode==='no-stream',mode});
    await context.route('**/*',async route=>{
      const req=route.request(),u=new URL(req.url());
      if(req.isNavigationRequest()&&u.pathname.endsWith('/checkin.html')){
        if(delayed)await sleep(410);
        if(burst)await sleep(160);
        return route.fulfill({contentType:'text/html;charset=utf-8',body:view||tail?paused:slow?held:normal});
      }
      if(u.pathname.endsWith('/slow-head.js')||u.pathname.endsWith('/slow-base.js')){
        if(u.pathname.endsWith('/slow-head.js'))await sleep(520);
        else await barrier;
        return route.fulfill({contentType:'text/javascript',body:'void 0'}).catch(()=>{});
      }
      const file=u.pathname.split('/').pop();
      const kind=file==='nearby-v3.bin'?'directory':/^wl-(map|land|view|terrain|sites)-[a-f0-9]{16}\.bin$/.exec(file)?.[1];
      if(!kind||!hosts.includes(u.hostname))return route.abort();
      if(u.search||u.protocol!=='https:'||req.headers().cookie||req.headers().referer)errors.push('Request metadata leak');
      const initial=!calls[kind].length;
      calls[kind].push(u.hostname);
      if(kind==='sites'&&mode==='tail-block'&&u.hostname!==main)return route.abort();
      if(kind==='view'&&mode==='view-off'){
        if(calls.view.length===3)release();
        return route.abort();
      }
      if(kind==='directory'&&u.hostname!==main){
        if(mode==='points-local')return route.abort();
        if(mode==='points-delay'&&initial)await sleep(4800);
      }
      if(mode==='held-no-mirror'&&u.hostname!==main){
        if(calls.land.length===2)release();
        return route.abort();
      }
      if(initial&&mode==='timeout'&&kind==='map')await sleep(3950);
      let body=fs.readFileSync(path.join(__dirname,file));
      if(initial&&kind==='sites'&&mode==='tail-bad')body[37]^=255;
      if(initial&&kind==='view'&&mode==='view-bad')body[38077]^=255;
      if(initial&&mode==='points-bad'&&kind==='directory')body[21]^=255;
      if(initial&&mode==='held-tamper'){
        if(kind==='map')body[18]^=255;
        else body=body.subarray(0,body.length-20);
      }
      if(initial&&mode==='late-app'&&kind==='map')body[appStart+20]^=255;
      if(initial&&mode==='last-cut')body=body.subarray(0,-120);
      return route.fulfill({body,contentType:'application/octet-stream',
        headers:{'Access-Control-Allow-Origin':'*'}}).catch(()=>{});
    });
    const p=await context.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url,{waitUntil:'commit'});
    await p.waitForFunction(()=>window.__ready&&document.querySelector('#loader')?.hidden,null,{timeout:12500});
    const m=await p.evaluate(()=>{
      const s=window.__stats,d=window.__sceneDiagnostics();
      return {ms:Math.round(performance.now()),state:document.readyState,view:document.body.dataset.atlasView,
        early:!!window.exposed,buildings:s.buildings,trees:s.groveCrowns,roads:s.roads,sites:s.sites,
        horizon:d.horizon.visible,streaming:d.performance.streaming,frame:d.performance.renderFrame};
    });
    if(slow&&mode!=='held-no-mirror')assert.equal(m.state,'loading');
    assert.equal(m.view,'map');assert(!m.early&&m.horizon&&!m.streaming&&m.frame>=2);
    assert(m.buildings>=19781&&m.trees>=36175&&m.roads>=8456&&m.sites>=34);
    assert(m.ms<10000,'Slow recovery: '+JSON.stringify(m));
    assert.equal(calls.map[0]===main,!slow&&!burst&&mode!=='slow-start');
    assert.equal(calls.map.length,mode==='held-no-mirror'?3:['held-tamper','timeout','last-cut','late-app'].includes(mode)?2:1);
    if(mode==='held-no-mirror'){
      assert.deepEqual(calls.land.slice(0,2),hosts.slice(1).reverse());
      if(calls.land.length>2)assert.deepEqual(calls.land.slice(2),[main]);
    }else assert.equal(calls.land.length,slow?1:0);
    if(tail){
      assert.equal(m.state,'loading','Waited for the original document');
      assert.equal(calls.view.length,0);
      assert.equal(calls[suffix].length,mode==='tail-bad'?2:mode==='tail-block'?3:1);
      assert.equal(calls[suffix==='terrain'?'sites':'terrain'].length,0);
      assert.equal(calls[suffix].includes(main),mode==='tail-block');
    }else{
      // held-tamper truncates the first response of each kind. After
      // the complete CSS and elevation are verified, both remaining
      // attempts must request only sites, ending on the original host.
      assert.equal(calls.sites.length,mode==='held-tamper'?2:0);
      if(mode==='held-tamper')assert.equal(calls.sites.at(-1),main);
      assert.equal(calls.terrain.length,0);
    }
    if(view){
      assert.equal(calls.view.length,mode==='view-off'?3:mode==='view-bad'?2:1);
      if(mode!=='view-off')assert.equal(m.state,'loading','Was still waiting for the original page');
      await p.locator('#westlake-search-pill').tap();
      await p.locator('#checkin-directory-query').fill('雷峰塔');
      await p.evaluate(()=>{window.firstCanvas=document.getElementById('scene')});
    }
    release();
    await p.waitForLoadState('domcontentloaded');
    if(view){
      assert.deepEqual(await p.evaluate(()=>[
        window.firstCanvas===document.getElementById('scene'),
        ...['scene','loader','westlake-search-pill'].map(id=>document.querySelectorAll('#'+id).length),
        document.getElementById('checkin-directory-query').value,
        document.querySelectorAll('template[id^="wl-view-"]').length
      ]),[true,1,1,1,'雷峰塔',0],'A late response replaced the map or the query');
    }
    if(directory){
      const find=async()=>{
        await p.locator('#westlake-search-pill').tap();
        await p.locator('#checkin-directory-query').fill('雷峰塔');
        await p.locator('#checkin-directory-results button').filter({hasText:'雷峰塔'}).first().waitFor({timeout:4000});
      };
      await find();
      assert.equal(calls.directory.length,mode==='points-local'?3:mode==='points-cache'?1:2);
      assert.equal(calls.directory.includes(main),mode==='points-local');
      if(mode==='points-cache'){
        await p.reload({waitUntil:'commit'});
        await p.waitForFunction(()=>window.__ready&&document.querySelector('#loader')?.hidden);
        await find();
        assert.equal(calls.directory.length,1,'Second lookup did not reuse the local directory');
      }
    }
    const counts=await p.evaluate(()=>[window.starts,window.engines,window.warmed,window.reused]);
    assert.deepEqual(counts.slice(0,2),[1,1],'Duplicate engine or app');
    if(counts[2]||mode==='late-app')assert.deepEqual(counts.slice(2),[1,1],'Renderer was not reused');
    assert.deepEqual(errors,[]);
    console.log(mode,m.ms+'ms',...Object.values(calls).map(a=>a.length));
  }finally{release();await context.close()}
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});
  try{
    for(const [i,mode] of ['normal','held-ok','held-tamper','no-stream','held-no-mirror','last-cut','timeout',
      'slow-start','no-digest','save-data','late-app','burst-qq','burst-wechat','points-local','points-bad',
      'points-delay','points-cache','view-intro','view-controls','view-bad','view-off',
      'tail-height','tail-sites','tail-bad','tail-block'].entries())
      await check(browser,mode,i%2===1);
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

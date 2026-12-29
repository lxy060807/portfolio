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
const marker='<!-- wl-stream -->';
const normal=source.replace(/\r/g,'');
const start=normal.indexOf('[["wl-map-'),end=normal.indexOf(']]]]',start);
assert(start>0&&end>start);
const [map,packets]=JSON.parse(normal.slice(start,end+4))[0];
const asset=kind=>normal.match(new RegExp('wl-'+kind+'-[a-f0-9]{16}\\.bin'))[0];
const bin=file=>fs.readFileSync(path.join(__dirname,file));
const original=bin(map);
const sections=new Map();
let cursor=0;
for(const [key,size] of packets){
  sections.set(key,original.subarray(cursor,cursor+size));
  cursor+=size;
}
assert.equal(cursor,original.length);
for(const [file,parts] of [['core',['engine','height','layout','sites','surface']],['district',['app','city']]]){
  assert(bin(asset(file)).equals(Buffer.concat(parts.map(key=>sections.get(key)))),'Inconsistent split '+file);
}
const positions={};
let offset=0;
for(const [name,size] of packets){
  positions[name]=offset;
  offset+=size;
}
const {app:appStart,height:heightStart,layout:layoutStart,sites:sitesStart}=positions;
assert(layoutStart>heightStart&&appStart>layoutStart&&sitesStart>appStart,'Missing scene packets');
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
  const ranges=[],ranged=mode.startsWith('split-range');
  const calls={map:[],land:[],directory:[],view:[],core:[],district:[]},errors=[];
  const directory=mode.startsWith('points-');
  const slow=mode.startsWith('held-');
  const burst=mode.startsWith('burst-')||mode.startsWith('split-');
  const narrow=mode==='split-narrow';
  const split=slow||(burst&&!narrow)||mode==='slow-start';
  const view=mode.startsWith('view-');
  const tail=mode.startsWith('tail-');
  const pauseBefore=tail?marker:
    mode==='view-intro'?'<template id="wl-view-intro">':'<template id="wl-view-controls">';
  const paused=normal.replace(pauseBefore,'<script src="./slow-base.js"></script>'+pauseBefore);
  if(view||tail)assert.notEqual(paused,normal);
  const reuse=mode.startsWith('reuse-');
  const delayed=['slow-start','no-digest','save-data'].includes(mode);
  try{
    await context.addInitScript(({noStream,mode})=>{
      Object.defineProperty(navigator,'connection',{value:{effectiveType:'4g',downlink:mode==='split-narrow' ? .7 : mode==='split-estimate' ? .92 : 1.5,saveData:mode==='save-data'}});
      if(mode==='no-digest')Object.defineProperty(window.crypto,'subtle',{value:null});
      if(noStream)Object.defineProperty(Response.prototype,'body',{get:()=>null});
      if(mode.startsWith('reuse-')){
        const nav=performance.getEntriesByType('navigation')[0];
        Object.defineProperties(nav,{
          connectStart:{value:1},connectEnd:{value:895},
          nextHopProtocol:{value:mode==='reuse-stall'?'h3':'h2'}
        });
        const request=window.fetch;
        window.connectionModes=[];
        window.fetch=(url,options)=>{
          if(String(url).includes('wl-map-'))window.connectionModes.push([options.mode,options.credentials]);
          return request(url,options);
        };
      }
      // A busy WebView can deliver several seconds of data in a burst.
      // Preserve that response, but still replace sustained slow delivery.
      if(mode==='map-buffered'||mode==='map-trickle'){
        const request=window.fetch;
        let first=true;
        window.fetch=async(url,init)=>{
          const response=await request(url,init);
          if(!first||!String(url).includes('wl-map-'))return response;
          first=false;
          const bytes=new Uint8Array(await response.arrayBuffer());
          return new Response(new ReadableStream({start(controller){
            controller.enqueue(bytes.subarray(0,12288));
            let at=12288;
            function next(){
              if(init.signal.aborted)return;
              if(mode==='map-buffered'&&at>12288){
                controller.enqueue(bytes.subarray(at));
                controller.close();
                return;
              }
              controller.enqueue(bytes.subarray(at,at+8192));
              at+=8192;
              if(at>=bytes.length)controller.close();
              else setTimeout(next,mode==='map-buffered'?55:320);
            }
            setTimeout(next,1290);
          }}));
        };
      }
      if(mode==='points-leave'||mode==='points-restore'){
        // Some WebViews cancel a request one event loop turn before the
        // pagehide notification. Only a restorable page may try again.
        const request=window.fetch;
        window.fetch=(input,options)=>{
          if(String(input).endsWith('/nearby-v3.bin')&&!window.cancelledLookup){
            window.cancelledLookup=true;
            const persisted=mode==='points-restore';
            setTimeout(()=>{
              window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted}));
              if(persisted)window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted}));
            },0);
            return Promise.reject(new TypeError('Load request cancelled'));
          }
          return request(input,options);
        };
      }
      // Reproduce a successful connection which stops immediately after a
      // tiny header, and one which sends a full record before stalling.
      if(mode==='split-header'||mode==='split-idle'){
        const request=window.fetch;
        let first=true;
        window.fetch=async(url,init)=>{
          const response=await request(url,init);
          if(!first||!String(url).includes('wl-core-'))return response;
          first=false;
          const prefix=new Uint8Array(await response.arrayBuffer()).subarray(0,mode==='split-header'?96:16384);
          return new Response(new ReadableStream({start(controller){
            controller.enqueue(prefix);
            init.signal.addEventListener('abort',()=>controller.error(new DOMException('aborted','AbortError')),{once:true});
          }}));
        };
      }
      // The second district range can complete seconds before the first.
      // Exercise both a byte-exact catch-up and keeping the first request
      // alive when an intermediary ignores or delays the catch-up.
      if(mode.startsWith('split-range-lag')){
        const request=window.fetch;
        window.fetch=async(url,init)=>{
          const res=await request(url,init);
          if(res.status!==206||!url.includes('wl-district-')||
             !init.headers?.Range?.startsWith('bytes=0-'))return res;
          const data=new Uint8Array(await res.arrayBuffer());
          let timer;
          return new Response(new ReadableStream({
            start(controller){
              let n=0,at=65536;
              controller.enqueue(data.subarray(0,at));
              timer=setInterval(()=>{
                const last=++n===13&&mode!=='split-range-lag';
                const end=last?data.length:Math.min(data.length,at+5600);
                controller.enqueue(data.subarray(at,end));
                at=end;
                if(at===data.length){clearInterval(timer);controller.close()}
              },475);
            },
            cancel(){clearInterval(timer)}
          }),{status:206,headers:res.headers});
        };
      }
      // Each suffix takes longer than the inactivity timeout overall,
      // but it is delivering data throughout. Never discard that progress.
      if(mode==='split-range-steady'){
        const request=window.fetch;
        window.fetch=async(url,init)=>{
          const res=await request(url,init);
          if(res.status!==206||!init.headers?.Range||init.headers.Range.startsWith('bytes=0-'))return res;
          const body=new Uint8Array(await res.arrayBuffer());
          return new Response(new ReadableStream({start(controller){
            let n=0;
            const timer=setInterval(()=>{
              const start=Math.floor(body.length*n/12);
              controller.enqueue(body.subarray(start,Math.floor(body.length*++n/12)));
              if(n===12){clearInterval(timer);controller.close()}
            },385);
            init.signal.addEventListener('abort',()=>{
              clearInterval(timer);
              if(n<12)controller.error(new DOMException('aborted','AbortError'));
            },{once:true});
          }}),{status:206,headers:res.headers});
        };
      }
      // Keep the response open after a small fraction of the second
      // range. The retry must start where the stalled body left off.
      if(mode==='split-range-stalled'){
        const request=window.fetch,seen=new Set();
        window.fetch=async(url,init)=>{
          const res=await request(url,init);
          if(res.status!==206||!init.headers?.Range||
             init.headers.Range.startsWith('bytes=0-')||seen.has(url))return res;
          seen.add(url);
          const prefix=new Uint8Array(await res.arrayBuffer()).subarray(0,32768);
          return new Response(new ReadableStream({start(controller){
            controller.enqueue(prefix);
            init.signal.addEventListener('abort',()=>controller.error(new DOMException('aborted','AbortError')),{once:true});
          }}),{status:206,headers:res.headers});
        };
      }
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
        if(reuse)await sleep(940);
        if(burst)await sleep(160);
        if(mode==='split-busy'||mode==='split-queued'){
          // Initial requests continue on the network during a long
          // compositor task. Their callbacks are queued with the timers.
          const block='window.blockEnd=performance.now()+1400;while(performance.now()<blockEnd){}';
          const task=mode==='split-busy'?block:'setTimeout(()=>{'+block+'},80)';
          const body=normal.replace('<script id="wl-pack-codec">',
            '<script>'+task+'</script><script id="wl-pack-codec">');
          assert.notEqual(body,normal);
          return route.fulfill({contentType:'text/html;charset=utf-8',body});
        }
        return route.fulfill({contentType:'text/html;charset=utf-8',body:view||tail?paused:slow?held:normal});
      }
      if(u.pathname.endsWith('/slow-head.js')||u.pathname.endsWith('/slow-base.js')){
        if(u.pathname.endsWith('/slow-head.js'))await sleep(520);
        else await barrier;
        return route.fulfill({contentType:'text/javascript',body:'void 0'}).catch(()=>{});
      }
      const file=u.pathname.split('/').pop();
      const kind=file==='nearby-v3.bin'?'directory':/^wl-(map|land|view|core|district)-[a-f0-9]{16}\.bin$/.exec(file)?.[1];
      if(!kind||!hosts.includes(u.hostname))return route.abort();
      if(u.search||u.protocol!=='https:'||req.headers().cookie||req.headers().referer)errors.push('Request metadata leak');
      const initial=!calls[kind].length;
      calls[kind].push(u.hostname);
      if(kind==='land'&&mode==='tail-block'&&u.hostname!==main)return route.abort();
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
      if(initial&&(mode==='timeout'||mode==='reuse-stall')&&kind==='map')await sleep(3950);
      if((mode==='split-busy'||mode==='split-queued')&&(kind==='core'||kind==='district'))await sleep(180);
      if(mode==='split-silent'&&(kind==='core'||kind==='district')&&u.hostname!==main)await sleep(5700);
      if(mode==='split-code-first'&&kind==='district')await sleep(500);
      if(mode==='split-city-first'&&kind==='core')await sleep(460);
      if(initial&&mode==='split-stall'&&kind==='district')await sleep(4900);
      if(mode==='split-local'&&kind==='district'&&u.hostname!==main)return route.abort();
      let body=fs.readFileSync(path.join(__dirname,file));
      if(ranged&&(kind==='core'||kind==='district')){
        if(u.hostname!==main){
          if(!initial||mode!=='split-range-resume')return route.abort();
          const keep=kind==='core'?positions.layout:sections.get('app').length;
          body=body.subarray(0,keep+60);
        }else if(req.headers().range){
          const [,start,end]=/^bytes=(\d+)-(\d+)$/.exec(req.headers().range).map(Number);
          ranges.push([kind,start,end]);
          if(mode.startsWith('split-range-lag')&&kind==='district'&&start>0&&start<sections.get('app').length){
            if(mode==='split-range-lag-whole')return route.fulfill({status:200,body});
            if(mode==='split-range-lag-late')await sleep(4200);
          }
          const total=body.length;
          body=body.subarray(start,end+1);
          if(mode==='split-range-cut'&&start)body=body.subarray(0,-1);
          if(mode==='split-range-corrupt'&&start)body[body.length-4]^=17;
          if(mode==='split-range-layout'&&kind==='core'&&start)body[4]^=17;
          const claimed=mode==='split-range-position'?start+1:start;
          return route.fulfill({status:206,contentType:'application/octet-stream',body,
            headers:{'Content-Range':'bytes '+claimed+'-'+end+'/'+total}}).catch(()=>{});
        }
      }
      // Stop the parser after the interface scripts. Even multiple failures
      // must recover the stylesheet without a second map or partial draw.
      if((kind==='map'||kind==='core')&&(slow||mode==='tail-bad'||mode==='tail-block'))body[layoutStart+15]^=255;
      if(initial&&kind==='land'&&mode==='tail-bad')body[37]^=255;
      if(initial&&kind==='map'&&mode==='tail-height')body=body.subarray(0,heightStart+31);
      if(initial&&kind==='map'&&mode==='tail-sites')body[sitesStart+37]^=255;
      if(initial&&kind==='view'&&mode==='view-bad')body[38077]^=255;
      if(initial&&mode==='points-bad'&&kind==='directory')body[21]^=255;
      if(initial&&mode==='held-tamper'){
        if(kind==='map'||kind==='core')body[18]^=255;
        else body=body.subarray(0,body.length-20);
      }
      if(initial&&mode==='late-app'&&kind==='map')body[appStart+20]^=255;
      if(initial&&mode==='split-cut'&&kind==='district')body=body.subarray(0,-150);
      if(initial&&mode==='split-corrupt'&&kind==='core')body[18]^=255;
      if(initial&&mode==='split-app'&&kind==='district')body[29]^=255;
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
    if(reuse){
      assert.equal(calls.core.length+calls.district.length,0);
      const stalled=mode==='reuse-stall';
      assert.deepEqual(calls.map,stalled?[main,hosts[2]]:[main]);
      const modes=[['same-origin','same-origin']];
      if(stalled)modes.push(['cors','omit']);
      assert.deepEqual(await p.evaluate(()=>window.connectionModes),modes);
    }else if(split){
      if(mode==='split-header'||mode==='split-idle')assert(m.ms<4200,'Slow recovery of a stalled first response');
      assert.equal(calls.map.length,0,'Redundant download of the full map');
      assert.equal(calls.core[0],'gcore.jsdelivr.net');
      assert.equal(calls.district[0],'testingcf.jsdelivr.net');
      if(mode==='split-silent'){
        assert.equal(calls.core[2],main);
        assert.equal(calls.district[2],main);
        assert(m.ms<4400,'Waited on both unresponsive mirrors');
      }
      if(ranged){
        for(const kind of ['core','district']){
          const actual=ranges.filter(([k])=>k===kind).sort((a,b)=>a[1]-b[1]);
          let at=mode==='split-range-resume'?(kind==='core'?positions.layout:sections.get('app').length):0;
          assert(actual.length&&actual[0][1]===at,'Redownloaded a verified section');
          const indexes=actual.map(([,a,b])=>[a,b]);
          const border=kind==='core'?positions.layout:sections.get('app').length;
          if(mode.startsWith('split-range-lag')&&kind==='district'){
            assert.equal(indexes.length,3,'Missing or duplicated catch-up');
            assert(indexes[1][0]>=65536&&indexes[1][0]<border);
            assert.equal(indexes[1][1],border-1);
            assert.equal(calls[kind].length,5,'Re-downloaded the entire map');
            if(mode==='split-range-lag')assert(m.ms<7900,'Slow range did not recover');
            else assert(m.ms>=6150,'Entered before first stream completed');
            indexes.splice(1,1);
          }
          if(mode==='split-range-steady'){
            assert.equal(indexes.length,2,'Restarted an active range');
            assert.equal(calls[kind].length,4,'Discarded a slow but active response');
            assert(m.ms>=4500,'Did not wait for the complete map');
          }
          if(mode==='split-range-stalled'){
            assert.equal(indexes.length,3);
            assert.deepEqual(indexes[2],[border+32768,indexes[1][1]]);
            assert(m.ms<5600,'Slow suffix resume');
          }
          for(const [a,b] of indexes.slice(0,2)){
            assert.equal(a,at);
            assert(b>=a&&b-a<200*1024);
            if(!a)assert.equal(b+1,border);
            at=b+1;
          }
          if(mode!=='split-range-position')assert.equal(at,bin(asset(kind)).length);
          const extra=['split-range-corrupt','split-range-position','split-range-cut'].includes(mode)?1:0;
          assert.equal(calls[kind].filter(q=>q===main).length,actual.length+extra);
        }
      }else{
      assert.equal(calls.core.length,['held-no-mirror','split-silent'].includes(mode)?3:['held-tamper','split-corrupt','split-header','split-idle'].includes(mode)?2:1);
      assert.equal(calls.district.length,['held-no-mirror','split-local','split-silent'].includes(mode)?3:
        ['held-tamper','split-cut','split-stall','split-app'].includes(mode)?2:1);
      }
    }else{
      assert.equal(calls.core.length+calls.district.length,0);
      assert.equal(calls.map[0]===main,!narrow);
      assert.equal(calls.map.length,['timeout','last-cut','late-app','tail-height','tail-sites','map-trickle'].includes(mode)?2:1);
      if(mode==='map-trickle')assert(m.ms<4700,'Slow stream was not replaced promptly');
    }
    if(mode==='held-no-mirror'){
      assert.deepEqual(calls.land,['gcore.jsdelivr.net','testingcf.jsdelivr.net',main]);
    }else if(tail){
      assert.equal(m.state,'loading','Waited for the original document');
      assert.equal(calls.view.length,0);
      assert.equal(calls.land.length,mode==='tail-bad'?2:mode==='tail-block'?3:0);
      assert.equal(calls.land.includes(main),mode==='tail-block');
    }else{
      // A truncated CSS packet must be replaced without re-running the app.
      assert.equal(calls.land.length,mode==='held-tamper'?2:(slow||mode==='split-range-layout')?1:0);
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
    if(mode==='points-leave'){
      await p.evaluate(()=>window.wlPrepareNearby?.());
      await p.waitForFunction(()=>window.cancelledLookup);
      await sleep(500);
      assert.equal(calls.directory.length,0,'Retried a cancelled directory on a discarded page');
    }else if(directory){
      const find=async()=>{
        await p.locator('#westlake-search-pill').tap();
        await p.locator('#checkin-directory-query').fill('雷峰塔');
        await p.locator('#checkin-directory-results button').filter({hasText:'雷峰塔'}).first().waitFor({timeout:4000});
      };
      await find();
      if(mode==='points-restore')assert(await p.evaluate(()=>window.cancelledLookup));
      assert.equal(calls.directory.length,mode==='points-local'?3:['points-cache','points-restore'].includes(mode)?1:2);
      assert.equal(calls.directory.includes(main),mode==='points-local');
      if(mode==='points-cache'){
        await p.reload({waitUntil:'commit'});
        await p.waitForFunction(()=>window.__ready&&document.querySelector('#loader')?.hidden);
        await find();
        assert.equal(calls.directory.length,1,'Second lookup did not reuse the local directory');
      }
    }
    if(mode==='normal'||mode==='no-stream'){
      // The clock button must lead to a fully tappable, unclipped sheet,
      // including after shrinking the WebView to a short portrait screen.
      const height=qq?640:568, width=qq?360:320;
      await p.setViewportSize({width,height});
      await p.locator('#westlake-time-pill').tap();
      const enter=p.locator('#westlake-immersive-lake');
      await enter.waitFor({state:'visible'});
      await p.waitForFunction(()=>{
        const button=document.getElementById('westlake-immersive-lake');
        const r=button.getBoundingClientRect();
        return r.height>=44&&r.bottom<=innerHeight&&button.contains(document.elementFromPoint(r.x+r.width/2,r.bottom-4));
      });
      assert.equal(await p.locator('#westlake-scenes .wl-weather-symbol').count(),4);
      await enter.tap();
      await p.waitForFunction(()=>document.body.hasAttribute('data-wl-map-only')&&
        document.querySelector('#scene').getBoundingClientRect().height===innerHeight);
      assert.equal(await p.locator('#scene').count(),1);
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
      'tail-height','tail-sites','tail-bad','tail-block','split-narrow','split-estimate','split-code-first',
      'split-city-first','split-stall','split-local','split-cut','split-corrupt','split-app','split-header','split-idle','split-silent',
      'split-range-full','split-range-resume','split-range-stalled','split-range-position','split-range-cut','split-range-corrupt','split-range-layout','split-range-steady',
      'split-range-lag','split-range-lag-whole','split-range-lag-late','split-busy','split-queued',
      'points-leave','points-restore','map-buffered','map-trickle','reuse-fast','reuse-stall'].entries())
      await check(browser,mode,i%2===1);
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

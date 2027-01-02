// Run with node guide/verify-planner.cjs <checkin.html URL> [phone|small|wide|desktop].
// Use GUIDE_SCENE/ GUIDE_MAP only for local tests with personal screenshots.
// The test accepts no form uploads, and uses a disposable browser context.
const {chromium,webkit}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const source=new URL(process.argv[2]);
const engine=process.env.BROWSER_CHANNEL||'msedge';
const apple=engine==='webkit', evidence=process.env.GUIDE_EVIDENCE;
const profiles={phone:[390,844],small:[320,568],wide:[667,320],desktop:[1366,860]};
const photo=n=>'button[data-wg-photo="'+n+'"]';
const tab=n=>'[data-wg-topic="'+n+'"]';
const apply='.wg-picker .wg-locate', exit='.wg-head .wg-exit';
const test=async(browser,key)=>{
  const [width,height]=profiles[key],desk=key==='desktop';
  const ua=(apple?'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148':
    'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/121.0.6167.101 Mobile Safari/537.36')+
    (key==='small'?' QQ/9.0 MQQBrowser/14.3':' MicroMessenger/8.0.54');
  const context=await browser.newContext({viewport:{width,height},hasTouch:!desk,isMobile:!desk,locale:'zh-CN',
    timezoneId:'Asia/Shanghai',serviceWorkers:'block',userAgent:desk?undefined:ua,deviceScaleFactor:desk?1:2});
  const p=await context.newPage(),errors=[],writes=[],docs=[],pictures=[],assets=[],network=[];
  const l=s=>p.locator(s).first(), pause=t=>p.waitForTimeout(t),text=s=>l(s).innerText();
  const tap=async s=>{if(desk)await l(s).click();else await l(s).tap();};
  const snap=async(name,delay=240)=>{
    if(!evidence)return;
    fs.mkdirSync(evidence,{recursive:true});
    await pause(delay);
    if(name!=='failed')await p.waitForFunction(()=>[...document.querySelectorAll('.wg-paper img,.wg-original img')].every(im=>{
      const r=im.getBoundingClientRect(),pane=im.closest('.wg-grid,.wg-scroll')?.getBoundingClientRect();
      return !pane||!r.width||r.top>=pane.bottom||r.bottom<=pane.top||im.naturalWidth>0;
    }),null,{timeout:12000});
    await p.screenshot({path:path.join(evidence,engine+'-'+key+'-'+name+'.png'),timeout:12000});
  };
  const ids=()=>p.locator('.wg-print').evaluateAll(els=>els.map(el=>Number(el.dataset.wgPhoto)));
  const layout=async where=>{
    const overflow=await p.evaluate(()=>[...document.querySelectorAll('#wl-field-guide[open],.wg-head,.wg-picker[open],.wg-grid,.wg-scroll,.wg-detail>.wg-action')].filter(n=>{
      const r=n.getBoundingClientRect();
      return n.offsetWidth&&n.offsetHeight&&(n.clientWidth+2<n.scrollWidth||r.left< -1||r.right>innerWidth+1);
    }).map(n=>[n.className,n.scrollWidth,n.clientWidth]));
    assert.deepEqual(overflow,[],where+' horizontal overflow '+JSON.stringify(overflow));
  };
  const choose=async (m,part)=>{
    await tap('.wg-date');await tap('[data-wg-month="'+m+'"]');await tap('[data-wg-part="'+part+'"]');
    await layout('calendar');
  };
  const get=async query=>{
    const pageUrl=new URL(source);
    pageUrl.searchParams.set('view','map');
    if(query)pageUrl.searchParams.set('guide',query);else pageUrl.searchParams.delete('guide');
    await p.goto(pageUrl.href,{waitUntil:'commit',timeout:40000});
    await p.waitForFunction(()=>window.__ready&&document.getElementById('loader').hidden,null,{timeout:50000});
    if(query)await l('#wl-field-guide[open]').waitFor();
    await pause(500);
  };
  const file=async f=>{
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),tap('.wg-import')]);
    await chooser.setFiles(f);
    await p.waitForFunction(()=>!document.querySelector('.wg-import').disabled,null,{timeout:18000});
    await layout('picture');
  };
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{
    if(r.isNavigationRequest()&&r.frame()===p.mainFrame())docs.push(r.url());
    if(/\/guide\/(similar\.js|scene-index-v1\.json)/.test(r.url()))assets.push(r.url());
    if(/\/photos\/guide-v1\//.test(r.url()))pictures.push(r.url());
    network.push(r.url());
  });
  await context.route('**/*',r=>{
    const req=r.request();
    if(!['GET','HEAD'].includes(req.method())||req.postData()){
      writes.push(req.method());return r.abort();
    }
    return r.continue();
  });
  let stage='map';
  p.setDefaultTimeout(8500);
  try{
    await get();
    await l('#wg-when').waitFor();
    const initial=pictures.length;
    assert(initial<30,'Full catalogue loaded at boot');
    assert.equal(assets.length,0);
    assert(await l('#wg-when').evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),'Map entry covered');
    await snap('map');
    await tap('#wg-when');
    await l(photo(10)).waitFor();
    const initialGrid=await ids();
    assert(initialGrid.length>=10&&initialGrid.length<40,'Too many initial cards');
    await layout('planner');await snap('planner');
    if(key==='phone'){
      stage='continuous scrolling';
      for(let i=0;i<12&&await l('.wg-more').count();i++){
        const before=(await ids()).length;
        await l('.wg-grid').evaluate(n=>n.scrollTop=n.scrollHeight);
        await p.waitForFunction(n=>document.querySelectorAll('.wg-print').length>n,before);
      }
      const full=await ids();
      assert.equal(new Set(full).size,116);
      assert.equal(full.length,116);
      await l('.wg-grid').evaluate(n=>n.scrollTop=0);
    }
    stage='topics / search';
    await tap(tab(1));assert((await ids()).includes(71));
    await tap(tab(2));assert(!(await ids()).includes(10));
    await tap(tab(0));await tap('[aria-label="搜索图鉴"]');
    for(const [word,id] of [['雨中荷花',71],['雨后竹林',13],['荷花船',73],['下雨 竹林',13]]){
      await l('.wg-search input').fill(word);
      assert((await ids()).includes(id),word+' not found');
    }
    await tap('[aria-label="搜索图鉴"]');
    await tap('.wg-discover');assert.equal(assets.length,0);
    stage='local match';
    if(process.env.GUIDE_SCENE){
      await file(process.env.GUIDE_SCENE);
      const list=await ids();
      assert(list.length>0&&list.length<=8&&list.includes(13)&&list.includes(10),JSON.stringify(list));
      await snap('matches',480);
      await tap(photo(13));await l('.wg-fit').waitFor();await tap('.wg-fit');
      assert.equal(await l('.wg-fit').getAttribute('aria-pressed'),'true');
      await tap('.wg-detail .wg-back');
      await choose(4,1);await tap(apply);
      assert.match(await text(photo(13)),/常绿/);
      await tap('.wg-date');await tap('.wg-picker .wg-back');
      assert.equal(await l('.wg-against').count(),0);
    }
    if(process.env.GUIDE_MAP){
      await file(process.env.GUIDE_MAP);
      assert.match(await text('.wg-import-note'),/没有找到/);
    }
    await file({name:'local-unreadable.png',mimeType:'image/png',buffer:Buffer.from('bad png')});
    assert.match(await text('.wg-import-note'),/读不出/);
    const known=path.join(__dirname,'../photos/guide-v1/71.webp');
    await file(known);
    const match=await ids();
    assert.equal(match[0],71,'Reference image not matched '+JSON.stringify(match));
    assert(assets.some(x=>x.includes('scene-index-v1.json')));
    assert(!network.some(x=>x.includes('local-unreadable')),'Local file data in URL');
    stage='lotus / April';
    await tap(photo(71));await l('.wg-best').waitFor();
    assert.equal(await text('.wg-best'),'6月下旬至8月中旬');
    assert.equal(await p.locator('.wg-lit').count(),6);
    assert.match(await text('.wg-why'),/小雨/);
    await layout('lotus');await snap('lotus',430);
    await choose(7,1);
    assert.match(await text('.wg-summary'),/观赏期内.*小雨/);
    await tap('[data-wg-month="4"]');
    assert.match(await text('.wg-summary'),/看盛荷还早/);
    await snap('picker');
    await tap(apply);await l('.wg-compare').waitFor();
    assert.equal(await p.locator('.wg-mark').count(),1);
    assert.match(await text('.wg-compare'),/看牡丹/);
    await snap('comparison',400);await layout('comparison');
    await tap('.wg-compare');await l(photo(62)).waitFor();
    assert.equal((await ids())[0],62);assert(!(await ids()).includes(71));
    await layout('April picks');await snap('april');
    await tap(exit);await pause(640);
    stage='date pins';
    assert.match(await text('#wg-when'),/4月中旬/);
    const visible=await p.locator('.wg-pin:visible').evaluateAll(els=>els.map(x=>+x.dataset.wgPin));
    assert(visible.length,'No pins shown');
    assert(await p.evaluate(rows=>{
      const b=window.wlPhotoGuide;
      return rows.every(n=>b.places.some(pl=>pl.id&&pl.items.some(x=>x.n===n&&!x.aerial&&b.visits.contains(b.visits.of(x),10))));
    },visible),'Ineligible recommendations on map');
    await snap('pins');
    await tap('#wg-when');
    await tap(photo(62));
    assert.match(await text('.wg-compare'),/晚开的牡丹/);
    await tap('.wg-detail .wg-locate');
    await l('#wl-field-guide').waitFor({state:'hidden'});
    await l('#westlake-spot-window:visible, .wg-figure-time:visible').waitFor();
    if(await l('#westlake-spot-window').isVisible()){
      assert.match(await text('#westlake-spot-window'),/牡丹/);
      assert.match(await text('#westlake-spot-window small'),/4月/);
      await snap('place',950);
      await tap('#westlake-spot-window');
    }
    assert.match(await text('.wg-figure-time'),/牡丹.*4月/);
    await tap('.wg-figure-time');
    assert.match(await text('.wg-best'),/4月/);
    assert.equal(docs.length,1,'Unwanted navigation');
    if(key==='phone'){
      stage='direct links and year-round selections';
      await get('when');await l(photo(10)).waitFor();
      await tap(photo(10));assert.match(await text('.wg-why'),/小雨/);
      await snap('canopy',660);await tap('.wg-detail .wg-back');
      await choose(10,2);await tap(apply);await layout('autumn');
      await l('.wg-local-tip').waitFor();await snap('october');
      assert(await l('.wg-local-tip').evaluate(x=>x.getBoundingClientRect().top<x.parentNode.getBoundingClientRect().top+60));
      const coverage=await p.evaluate(()=>{
        const b=window.wlPhotoGuide, get=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s)),
          hit=s=>get(s).click(), labels=[];
        for(let n=0;n<36;n++){
          hit('.wg-date');
          hit('[data-wg-month="'+b.visits.month(n)+'"]');
          hit('[data-wg-part="'+n%3+'"]');
          hit('.wg-picker .wg-locate');
          const label=get('.wg-date').innerText;
          if(label!==b.visits.label(n))throw Error('Date '+label);
          for(let k=0;k<8&&get('.wg-more');k++)hit('.wg-more');
          const photos=all('.wg-print').map(a=>Number(a.dataset.wgPhoto));
          if(!photos.length||new Set(photos).size!==photos.length)throw Error('Missing or repeated photos '+label);
          for(const id of photos){
            const item=b.places.flatMap(x=>x.items).find(x=>x.n===id);
            const rule=b.visits.of(item);
            if(!b.visits.contains(rule,n)&&!rule.frame)throw Error('Mismatch '+label+' #'+id);
          }
          if(get('.wg-head').scrollWidth>get('.wg-head').clientWidth+1)throw Error('Header '+label);
          labels.push(label);
        }
        return labels.length;
      });
      assert.equal(coverage,36);
      await choose(2,1);await tap(apply);assert.equal((await ids())[0],116);
      await snap('february',450);
      await tap('.wg-date-summary button');
      assert.equal(await text('#wg-when'),'几月去');
      await p.evaluate(()=>{
        for(let i=0;i<12&&document.querySelector('.wg-more');i++)document.querySelector('.wg-more').click();
      });
      await tap(photo(29));assert.equal(await text('.wg-best'),'时节待核');
      assert.equal(await l('.wg-band').count(),0);
      await tap('.wg-detail .wg-back');await tap(photo(17));
      assert.match(await text('.wg-best'),/有雪/);assert.match(await text('.wg-why'),/积雪/);
      await tap('.wg-detail .wg-back');await tap(photo(72));
      assert.match(await text('.wg-why'),/喷雾/);
      await get('photo-71');assert.equal(await text('.wg-best'),'6月下旬至8月中旬');
      await tap('.wg-detail .wg-back');
      assert(await l(photo(71)).evaluate(el=>{
        const r=el.getBoundingClientRect(),parent=el.parentElement.getBoundingClientRect();
        return r.bottom>parent.top&&r.top<parent.bottom;
      }),'Reader did not return to the linked photograph');
      assert.equal(docs.length,3);
    }
    assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
    console.log(JSON.stringify({engine,key,initial,visible,assets:assets.length,writes,errors,pass:true}));
  }catch(e){
    await snap('failed',120).catch(()=>{});
    console.error(engine,key,stage,JSON.stringify({docs,errors,writes,assets}).slice(0,720));
    throw e;
  }finally{await context.close()}
};
(async()=>{
  const b=await (apple?webkit.launch():chromium.launch({channel:engine,args:['--enable-unsafe-swiftshader','--no-proxy-server']}));
  try{
    for(const name of process.argv[3]?[process.argv[3]]:Object.keys(profiles))await test(b,name);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

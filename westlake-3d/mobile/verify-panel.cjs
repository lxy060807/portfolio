// Run with node mobile/verify-panel.cjs http://127.0.0.1:4286/westlake-3d/checkin.html
// Optional BROWSER_CHANNEL=msedge / chrome / webkit. Simulated devices only.
const {chromium,webkit} = require('playwright-core');
const assert = require('node:assert/strict');
const url=new URL(process.argv[2]);
if (!url.search) url.search='?nearby=1&v=origin-search';
const channel=process.env.BROWSER_CHANNEL || 'chrome';
const apple=channel==='webkit';
const sheet='#westlake-scenes';
const time='#westlake-time-pill';

async function verify(page,short) {
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date('2027-04-05T07:00:00Z'));
  page.setDefaultTimeout(5200);
  await page.goto(url.href,{waitUntil:'commit',timeout:32000});
  await page.waitForFunction(()=>window.__ready && document.getElementById('loader').hidden,null,{timeout:38000});
  const panel=page.locator(sheet);
  const tap=async selector=>{await page.locator(selector).tap();await page.waitForTimeout(140)};
  const open=async()=>{
    if(await panel.isHidden()) await tap(time);
    await panel.locator('.hl-clock').waitFor({state:'visible'});
    await page.waitForTimeout(260);
  };
  // A successful click isn't enough if the inline painting failed to decode.
  // Exercise both graphics engines without depending on system fonts or CDNs.
  const verifyPaint=async()=>{
    const images=await panel.evaluate(async el=>{
      const fonts=await document.fonts.load('600 16px "Lake Print"','西湖光景春夏秋冬');
      const read=async url=>{
        if(!url?.startsWith('data:image/webp;base64,'))return false;
        const img=new Image();
        img.src=url;
        await img.decode();
        return img.naturalWidth>=120 && img.naturalHeight>=80;
      };
      const picked=el.querySelectorAll('[role=tabpanel]:not([hidden]) .hl-print image');
      const view=getComputedStyle(el).getPropertyValue('--hl-shore').match(/data:image\/webp;base64,[\w+/=]+/)?.[0];
      const ok=await Promise.all([read(view),...[...picked].map(tag=>read(tag.getAttribute('href')))]);
      return {font:fonts.length,missing:ok.filter(x=>!x).length,count:picked.length};
    });
    assert(images.count>=3 && images.font>0 && !images.missing,'missing local art '+JSON.stringify(images));
  };
  const check=async(topic,description)=>{
    const state=await panel.evaluate(el=>{
      const issues=[],q=s=>el.querySelector(s),rect=e=>e.getBoundingClientRect();
      const area=rect(el),active=q('[aria-selected="true"]'),shown=el.querySelectorAll('[role=tabpanel]:not([hidden])');
      if(shown.length!==1||active?.getAttribute('aria-controls')!==shown[0]?.id)issues.push('tab state');
      if(el.clientWidth<el.scrollWidth-1||el.clientHeight<el.scrollHeight-1||el.scrollTop>0)issues.push('overflow '+[el.scrollHeight,el.clientHeight,el.scrollTop]);
      if(area.x<0||area.bottom>innerHeight+1||area.right>innerWidth+1)issues.push('screen bounds');
      for(const b of el.querySelectorAll('button,input')){
        const r=rect(b);
        if(!r.width||!r.height)continue;
        const title=b.id||b.textContent.trim();
        if(r.width<43.9||r.height<43.9||r.left<area.left||r.right>area.right||r.top<area.top||r.bottom>area.bottom)issues.push(title+' bounds '+[r.width,r.height]);
        const h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        if(!(b.closest('.wl-elastic-slider')||b).contains(h))issues.push(title+' covered by '+h?.outerHTML.slice(0,72));
      }
      const items=[...shown[0].querySelectorAll('button')];
      if(items.length!=={hour:4,season:5,weather:4,view:3}[el.dataset.wlTopic])issues.push('option count');
      const ids=[...el.querySelectorAll('.hl-print [id]')].map(e=>e.id);
      if(ids.length!==new Set(ids).size)issues.push('duplicate paint IDs');
      for(const b of items){
        const label=b.querySelector('.hl-name'),image=b.querySelector('.hl-print[aria-hidden=true] svg');
        if(!image||!label?.textContent||!image.querySelector('path')||!image.clientWidth)issues.push('missing art or label');
        const box=rect(b);
        for(const part of b.children){
          const r=rect(part);
          if(!r.width||!r.height)continue;
          if(r.left<box.left-1||r.right>box.right+1||r.top<box.top-1||r.bottom>box.bottom+1)
            issues.push(label.textContent+' clipped '+[part.className,r.width,r.height,box.width,box.height]);
        }
      }
      const input=q('input[type=range]'),n=+input.value;
      const slider=rect(input.closest('.wl-elastic-slider')),close=rect(q('#westlake-scenes-close'));
      const sun=rect(q('.hl-orb'));
      if(sun.width>0&&Math.abs(sun.height-sun.width)>.25)issues.push('distorted sun');
      if(['day','dawn','dusk','night'].includes(el.dataset.hlSky)&&(!sun.width||sun.top<area.top||sun.right>=close.left))issues.push('hidden sun or moon');
      if(close.bottom>slider.top)issues.push('boat overlaps close target');
      if(getComputedStyle(q('.wl-elastic-thumb'),'::before').backgroundImage==='none')issues.push('missing boat');
      if(q('.hl-ticks').offsetHeight){
        const track=rect(q('.wl-elastic-track'));
        [...el.querySelectorAll('.hl-ticks span')].forEach((label,i)=>{
          if(Math.abs(rect(label).x-track.x-track.width*i/4)>1)issues.push('off-grid time '+label.textContent);
        });
      }
      const text=[Math.floor(n/60),n%60].map(x=>('0'+x).slice(-2)).join(':');
      for(const str of [q('.hl-clock').textContent,q('#westlake-solar-readout').textContent,input.getAttribute('aria-valuetext')]){
        if(!str?.includes(text)||/:\d+\.\d+/.test(str))issues.push('clock '+str+' != '+text);
      }
      const source=document.querySelector('#checkin-mobile-credits button');
      if(source&&source.offsetWidth){
        const r=rect(source);
        if(el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push('credit covered');
      }
      return {issues,topic:el.dataset.wlTopic,text,sky:el.dataset.hlSky,season:document.body.dataset.season,
        sunrise:el.style.getPropertyValue('--hl-rise'),seal:q('.hl-seal').textContent};
    });
    assert.deepEqual(state.issues,[],description+' '+JSON.stringify(state));
    assert.equal(state.topic,topic);
    return state;
  };
  const choose=async tab=>{
    await tap(sheet+' [data-wl-tab="'+tab+'"]');
    await verifyPaint();
    return check(tab,'switch '+tab);
  };
  const select=async (key,value,topic)=>{
    const selector=sheet+' [data-'+key+'="'+value+'"]';
    await tap(selector);
    await page.waitForTimeout(190);
    assert.equal(await page.getAttribute(selector,'aria-pressed'),'true',key+' '+value);
    return check(topic,key+' '+value);
  };
  if(short){await tap('[data-westlake-nav=explore]');await page.waitForTimeout(675)}
  await open();
  const first=await check('hour','open');
  await verifyPaint();
  assert.equal(first.text,'15:00');
  assert.equal(first.seal,'申时');
  for(const [id,result,sky] of [['sunrise','05:45','dawn'],['noon','12:03','day'],['sunset','18:20','dusk'],['now','15:00','day']]){
    const x=await select('sun-moment',id,'hour');
    assert.equal(x.text,result);
    assert.equal(x.sky,sky);
    assert.equal(await page.locator('#westlake-time-pill-text').getAttribute('data-clock'),result);
  }
  const rail=page.locator(sheet+' .wl-elastic-track');
  const tapTick=async (fraction,expected)=>{
    const r=await rail.boundingBox();
    await page.touchscreen.tap(r.x+fraction*r.width,r.y+r.height/2-13);
    await page.waitForTimeout(210);
    assert(await panel.isVisible(),'tap on the boat closed the panel');
    assert.equal((await check('hour','hour tick')).text,expected);
  };
  for(const [fraction,result] of [[0,'00:00'],[.25,'06:00'],[.5,'12:00'],[.75,'18:00'],[1,'23:59']]){
    await tapTick(fraction,result);
  }
  const track=await rail.boundingBox();
  await page.touchscreen.tap(track.x+track.width*.15,track.y+track.height/2);
  await page.waitForTimeout(420);
  const early=await check('hour','time rail');
  assert.equal(early.sky,'night');
  await choose('season');
  for (const season of ['spring','summer','autumn','winter','now']){
    const x=await select('wl-season',season,'season');
    if(season!=='now')assert.equal(x.season,season);
    if(season==='summer')assert.notEqual(x.sunrise,first.sunrise);
  }
  await choose('weather');
  for(const sky of ['night','rain','snow','day']){
    const x=await select('westlake-scene',sky,'weather');
    if(sky!=='day')assert.equal(x.sky,sky);
    if(sky==='rain'||sky==='snow'){
      const atNight=await page.locator(time).evaluate(el=>el.hasAttribute('data-night'));
      if(atNight)assert.equal(await page.getAttribute('body','data-ui-theme'),'dark','night '+sky);
    }
  }
  await choose('view');
  for(const camera of ['top','sky','perspective']){
    const button=sheet+' [data-westlake-camera="'+camera+'"]';
    await tap(button);
    await page.waitForTimeout(380);
    assert.equal(await page.getAttribute(button,'aria-pressed'),'true',camera);
    await open();
    await choose('view');
  }
  await page.locator('#hl-open-view').focus();
  await page.keyboard.press('ArrowRight');
  await check('hour','keyboard wrap');
  await page.keyboard.press('End');
  await check('view','keyboard end');
  await tap('#westlake-scenes-close');
  assert(await panel.isHidden());
  assert(!await page.locator('#stage').evaluate(el=>el.hasAttribute('data-wl-light-open')));
  await open();
  assert.equal(await panel.locator('.hl-tabs').count(),1);
  await check('hour','reopen');
  const dims=page.viewportSize();
  await page.setViewportSize({width:dims.height,height:dims.width});
  await page.waitForTimeout(550);
  await open();
  await check('hour','horizontal');
  await tapTick(1,'23:59');
  await tapTick(.5,'12:00');
  await choose('season');
  await choose('weather');
  await choose('view');
  await page.setViewportSize(dims);
  await page.waitForTimeout(570);
  await open();
  // The painted ridge should recede with the camera, including on a
  // throttled phone. A narrow viewport must not leave it over the lake.
  await page.evaluate(()=>{
    const haze=document.getElementById('wl-ink-hills');
    const samples=window.wlGlideSamples=[];
    const tick=()=>{
      if(haze.hasAttribute('data-wl-glide')){
        const {opacity,display,pointerEvents}=getComputedStyle(haze);
        samples.push([Number(opacity),display,pointerEvents]);
      }
      if(window.wlGlideSamples)requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await tap('#westlake-immersive-lake');
  await page.waitForFunction(()=>document.body.hasAttribute('data-wl-map-only'));
  assert(await panel.isHidden());
  await page.waitForTimeout(660);
  await page.touchscreen.tap(Math.floor(dims.width/2),Math.floor(dims.height*.43));
  await page.waitForFunction(()=>!document.body.hasAttribute('data-wl-map-only'));
  await page.waitForTimeout(400);
  await page.waitForFunction(()=>!document.getElementById('wl-ink-hills').hasAttribute('data-wl-glide'));
  const sweep=await page.evaluate(()=>{
    const result=window.wlGlideSamples;
    delete window.wlGlideSamples;
    return result;
  });
  if(short)assert.equal(sweep.length,0,'Reduced motion should bypass the glide');
  else{
    assert(sweep.some(([value])=>value===1)&&sweep.some(([value])=>value>0&&value<1),'Ridge did not fade');
    assert(sweep.every(([a,d,p],i)=>d!=='none'&&p==='none'&&(!i||a<=sweep[i-1][0])),'Unexpected overlay or flash');
  }
  await page.locator(time).waitFor({state:'visible'});
  await open();
  await check('hour','return from lake');
  if (!short) {
    await page.setViewportSize({width:1160,height:830});
    await page.waitForTimeout(700);
    if(await panel.isHidden())await tap(time);
    assert.equal(await panel.locator('[role=tablist]:visible').count(),0);
    assert.equal(await panel.locator('.hl-print,.hl-name,.hl-caption').count(),0);
    for(const key of ['[data-wl-season=summer]','[data-sun-moment=noon]','[data-westlake-camera=sky]','[data-westlake-scene=rain]','#westlake-immersive-lake']){
      assert(await panel.locator(key).isVisible(),'desktop missing '+key);
    }
    await page.setViewportSize(dims);
    await page.waitForTimeout(600);
    await open();
    await check('hour','return from desktop');

    // A WeChat referral code must not force the automatic map into daylight.
    const link=new URL(url);
    link.search='?nearby=1&v=origin-search&scene=1001';
    await page.clock.setFixedTime(new Date('2026-12-27T13:00:00Z'));
    await page.goto(link.href,{waitUntil:'commit',timeout:32000});
    await page.waitForFunction(()=>window.__ready&&document.getElementById('loader').hidden,null,{timeout:38000});
    assert.equal(page.url(),link.href,'must preserve the original WeChat address');
    assert.equal(await page.getAttribute('body','data-atlas-view'),'map');
    assert.equal(await page.locator('body.lightscape-mode').count(),0);
    assert.equal(await page.getAttribute('html','data-loader-tone'),'night');
    assert.equal(await page.getAttribute('html','data-lighting'),'night');
    await open();
    const evening=await check('hour','night entry');
    assert.equal(evening.text,'21:00');
    assert.equal(evening.sky,'night');
    await choose('weather');
    assert.equal(await panel.locator('[data-westlake-scene][aria-pressed=true]').getAttribute('data-westlake-scene'),'night');
  }
  assert.deepEqual(errors,[]);
  console.log(channel,dims.width+'x'+dims.height,short?'nearby':'map','passed');
}
(async()=>{
  const browser=apple?await webkit.launch():await chromium.launch({channel,args:['--enable-unsafe-swiftshader','--no-proxy-server']});
  try{
    for(const short of [false,true]){
      const ua=apple?'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148':'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/121.0.6167.101 Mobile Safari/537.36';
      const p=await browser.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:2,timezoneId:'Asia/Shanghai',locale:'zh-CN',
        userAgent:ua+(short?' QQ/9.0 Mobile':' MicroMessenger/8.0.54'),reducedMotion:short?'reduce':'no-preference',
        viewport:short?{width:320,height:568}:{width:390,height:844}});
      try { await verify(p,short) }
      catch (e) {
        if(process.env.PANEL_DEBUG)await p.screenshot({path:process.env.PANEL_DEBUG+'.png',scale:'css'});
        throw e;
      } finally { await p.close() }
    }
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});

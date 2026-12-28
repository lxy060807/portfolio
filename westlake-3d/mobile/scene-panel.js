// The map owns the range, the moment calculations and the actual buttons.
// Enhance them on first open, including when the controls arrive by the repair path.
(() => {
  const sheet = document.getElementById('westlake-scenes');
  const media = matchMedia('(max-width: 959px)');
  if (!sheet) return;
  const get = selector => sheet.querySelector(selector);
  const all = selector => [...sheet.querySelectorAll(selector)];
  const range = get('#westlake-solar-time');
  const note = get('#westlake-solar-note');
  const readout = get('#westlake-solar-readout');
  const enter = get('#westlake-immersive-lake');
  const themes = ['hour','season','weather','view'];
  const panels = [get('.westlake-solar-moments'),get('.westlake-season-row'),...all('fieldset > div')];
  if (!range || !readout || !note || !enter || panels.length !== themes.length || panels.some(el=>!el)) return;
  let tabBar, art, tabs, captions, time, date, seal, orb, reflection, current;
  let visible = false;
  let solarDay = '';
  const named = new Map();
  const localTime = minute => [Math.floor(minute/60),minute%60].map(x=>String(x).padStart(2,'0')).join(':');
  const setText = (el,text) => { if (el.textContent !== text) el.textContent=text; };
  /* WL_WINDOWS */
  let illustrate;
  const originals=new Map();
  const names={
    spring:'春晓',summer:'夏荷',autumn:'秋枫',winter:'冬雪',
    day:'晴日',night:'月夜',rain:'烟雨',snow:'落雪',
    perspective:'3D 鸟瞰',top:'2D 平面',sky:'湖畔'
  };
  function showWindows(panel) {
    if(originals.has(panel.querySelector('button')))return;
    const date=new Date(Date.now()+8*3600000);
    const now=date.getUTCHours()*60+date.getUTCMinutes();
    const sun=note.textContent.match(/\d+/g)?.map(Number);
    const rise=sun?.length>=7?sun[3]*60+sun[4]:360;
    const set=sun?.length>=7?sun[5]*60+sun[6]:1080;
    for(const button of panel.querySelectorAll('button')){
      const {sunMoment,wlSeason,westlakeScene,westlakeCamera}=button.dataset;
      const id=sunMoment||(wlSeason==='now'?'month':wlSeason)||westlakeScene||westlakeCamera;
      if(!id)continue;
      originals.set(button,[...button.childNodes]);
      const sample=document.createElement('span');
      sample.className='hl-print';
      sample.setAttribute('aria-hidden','true');
      sample.innerHTML=illustrate(id,now,date.getUTCMonth()+1,rise,set);
      const label=document.createElement('span');
      label.className='hl-name';
      label.textContent=names[id]||button.textContent;
      button.replaceChildren(sample,label);
      if(sunMoment){
        const small=captions[sunMoment]=document.createElement('span');
        small.id='hl-time-'+sunMoment;
        small.className='hl-caption';
        small.setAttribute('aria-hidden','true');
        button.append(small);
      }
    }
  }
  function activate(key,focus=false) {
    showWindows(panels[themes.indexOf(key)]);
    sheet.dataset.wlTopic=key;
    tabs.forEach((button,i) => {
      const on=themes[i]===key;
      button.setAttribute('aria-selected',String(on));
      button.tabIndex=on?0:-1;
      panels[i].toggleAttribute('hidden',!on);
      if(focus&&on)button.focus({preventScroll:true});
    });
  }
  // A pixel on a small phone can represent almost six minutes. Round a
  // stationary tap at a major tick before the slider commits its change.
  // Drags and keyboard steps retain the full one-minute resolution.
  function enableHourTicks() {
    const slider=range.closest('.wl-elastic-slider');
    if(!slider)return;
    let start=null;
    slider.addEventListener('pointerdown',event=>{
      start=visible&&event.button===0?{id:event.pointerId,x:event.clientX}:null;
    });
    slider.addEventListener('pointercancel',()=>{start=null});
    slider.addEventListener('pointerup',event=>{
      const down=start;
      start=null;
      if(!visible||!down||down.id!==event.pointerId||Math.abs(event.clientX-down.x)>2)return;
      const minute=range.valueAsNumber;
      const tick=Math.min(+range.max,Math.round(minute/360)*360);
      if(minute===tick||Math.abs(minute-tick)>8)return;
      range.value=String(tick);
      range.dispatchEvent(new Event('input',{bubbles:true}));
    },true);
  }
  function makeSheet() {
    art=document.createElement('div');
    art.className='hl-paint';
    art.setAttribute('aria-hidden','true');
    art.innerHTML=`<div class="hl-sky">/* WL_PANORAMA */<i class="hl-orb"></i></div>
      <div class="hl-line"><span class="hl-clock"></span><span class="hl-seal"></span></div>
      <span class="hl-date"></span><div class="hl-ticks"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>`;
    sheet.prepend(art);
    time=get('.hl-clock');date=get('.hl-date');seal=get('.hl-seal');
    orb=get('.hl-orb');reflection=get('.hl-glint');
    const artNames=['时段','四季','天气','视角'];
    tabBar=document.createElement('div');
    tabBar.className='hl-tabs';
    tabBar.setAttribute('role','tablist');
    tabBar.setAttribute('aria-label','光景预览');
    tabs=themes.map((key,index)=>{
      const tab=document.createElement('button'),panel=panels[index];
      if(!panel.id)panel.id='hl-set-'+key;
      named.set(panel,[panel.getAttribute('role'),panel.getAttribute('aria-label')]);
      tab.type='button';
      tab.id='hl-open-'+key;
      tab.dataset.wlTab=key;
      tab.setAttribute('role','tab');
      tab.setAttribute('aria-controls',panel.id);
      tab.textContent=artNames[index];
      tab.addEventListener('click',()=>activate(key));
      tabBar.append(tab);
      return tab;
    });
    panels[0].before(tabBar);
    tabBar.addEventListener('keydown',event=>{
      const i=tabs.indexOf(event.target);
      if(i<0)return;
      const next={ArrowRight:(i+1)%4,ArrowLeft:(i+3)%4,Home:0,End:3}[event.key];
      if(next==null)return;
      event.preventDefault();
      activate(themes[next],true);
    });

    enableHourTicks();
    captions={};
    const label=enter.textContent;
    enter.innerHTML='<span class="hl-old"></span><span class="hl-enter">沉浸湖畔<svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 13 13 3M4 3h9v9"/></svg></span>';
    enter.firstElementChild.textContent=label;
    current=enter.querySelector('.hl-enter');
    current.hidden=true;
  }
  function sync() {
    if(!visible)return;
    const minute=Math.round(range.valueAsNumber);
    const numbers=note.textContent.match(/\d+/g);
    if(!numbers||numbers.length<7||!Number.isFinite(minute))return;
    const [year,month,day,rh,rm,sh,sm]=numbers.map(Number);
    const rise=rh*60+rm,set=sh*60+sm;
    if(solarDay!==note.textContent){
      solarDay=note.textContent;
      sheet.style.setProperty('--hl-rise',(rise/14.4).toFixed(3)+'%');
      sheet.style.setProperty('--hl-set',(set/14.4).toFixed(3)+'%');
    }
    const weather=document.documentElement.dataset.lighting||'day';
    const cloudy=weather==='rain'||weather==='snow';
    const night=minute<rise-22||minute>set+22;
    const key=cloudy?weather:night?'night':minute<rise+65?'dawn':minute>=set-65?'dusk':'day';
    sheet.toggleAttribute('data-hl-storm-night',cloudy&&(minute<rise||minute>=set));
    if(sheet.dataset.hlSky!==key)sheet.dataset.hlSky=key;
    const daypart='子丑寅卯辰巳午未申酉戌亥'[Math.floor((minute+60)/120)%12]+'时';
    const weekday='日一二三四五六'[new Date(Date.UTC(year,month-1,day)).getUTCDay()];
    setText(time,localTime(minute));
    setText(seal,daypart);
    setText(date,month+'月'+day+'日 · 周'+weekday);
    const clock=new Date(Date.now()+8*3600000);
    const now=clock.getUTCHours()*60+clock.getUTCMinutes();
    for(const [name,value] of Object.entries({now,sunrise:rise,noon:Math.round((rise+set)/2),sunset:set})){
      setText(captions[name],localTime(value));
    }
    // Track the arc only across the open sky between the bridge and the pagoda.
    const p=night?(minute>set?minute-set:1440-set+minute)/(1440-set+rise):(minute-rise)/(set-rise);
    const position=Math.max(0,Math.min(1,p));
    const x=+(168+position*88).toFixed(1);
    const y=+(43-27*Math.sin(position*Math.PI)).toFixed(1);
    orb.style.left=(x/3.6).toFixed(3)+'%';
    orb.style.top=(y/1.2).toFixed(3)+'%';
    reflection.setAttribute('transform','translate('+x+' 0)');
  }
  const tracker=new MutationObserver(sync);
  function refresh() {
    const mobile=media.matches;
    if (mobile && !illustrate) illustrate=lakeWindows();
    sheet.closest('#stage')?.toggleAttribute('data-wl-light-open',mobile&&!sheet.hidden);
    if(!mobile||sheet.hidden){
      tracker.disconnect();
      visible=false;
      if(!mobile&&tabBar){
        sheet.classList.remove('hl-active');
        for(const [button,children] of originals)button.replaceChildren(...children);
        originals.clear();
        for(const [panel,[role,label]] of named){
          panel.hidden=false;
          panel.removeAttribute('aria-labelledby');
          if(role)panel.setAttribute('role',role);
          else panel.removeAttribute('role');
          if(label)panel.setAttribute('aria-label',label);
        }
        for(const button of all('[data-sun-moment]'))button.removeAttribute('aria-describedby');
        current.hidden=true;
        enter.firstElementChild.hidden=false;
      }
      return;
    }
    if(visible)return;
    if(!tabBar)makeSheet();
    sheet.classList.add('hl-active');
    current.hidden=false;
    enter.firstElementChild.hidden=true;
    panels.forEach((panel,i)=>{
      panel.setAttribute('role','tabpanel');
      panel.removeAttribute('aria-label');
      panel.setAttribute('aria-labelledby',tabs[i].id);
    });
    activate('hour');
    for(const button of all('[data-sun-moment]')){
      button.setAttribute('aria-describedby',captions[button.dataset.sunMoment].id);
    }
    visible=true;
    sync();
    tracker.observe(note,{subtree:true,childList:true,characterData:true});
    tracker.observe(readout,{subtree:true,childList:true,characterData:true});
    tracker.observe(document.documentElement,{attributes:true,attributeFilter:['data-lighting']});
  }
  new MutationObserver(refresh).observe(sheet,{attributes:true,attributeFilter:['hidden']});
  if(media.addEventListener)media.addEventListener('change',refresh);
  else media.addListener(refresh);
  refresh();
})();

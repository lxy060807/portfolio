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
  const glyph = shape => '<svg viewBox="0 0 32 32" class="hl-glyph" aria-hidden="true" focusable="false">'+shape+'</svg>';
  function activate(key,focus=false) {
    sheet.dataset.wlTopic=key;
    tabs.forEach((button,i) => {
      const on=themes[i]===key;
      button.setAttribute('aria-selected',String(on));
      button.tabIndex=on?0:-1;
      panels[i].toggleAttribute('hidden',!on);
      if(focus&&on)button.focus({preventScroll:true});
    });
  }
  function makeSheet() {
    art=document.createElement('div');
    art.className='hl-paint';
    art.setAttribute('aria-hidden','true');
    art.innerHTML=`/* WL_PANORAMA */
      <div class="hl-line"><span class="hl-clock"></span><span class="hl-seal"></span></div>
      <span class="hl-date"></span>`;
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

    // A clock, two horizons and a high sun distinguish the four times.
    const edge='<path d="M2 19h28M6 22h19M11 25h10M14 28h4"/>';
    const dawn='<path class="hl-tone" d="M8.5 19a7.5 7.5 0 1 1 15 0Z"/>';
    const iconSet={
      now:'<circle cx="16" cy="16" r="11"/><path d="M16 7v1m0 16v1M7 16h1m16 0h1"/><path class="hl-hand" d="M16 10v6l4.8 2.5"/>',
      sunrise:dawn+edge+'<path d="M16 3v4m-9-.6 2.2 2.4M25 6.4l-2.2 2.4M2 13l3 1m22 0 3-1"/>',
      noon:'<circle class="hl-tone" cx="16" cy="16" r="7.3"/><path d="M16 2v4m0 20v4M2 16h4m20 0h4M6 6l2.9 2.9m14.2 14.2L26 26m0-20-2.9 2.9M8.9 23.1 6 26"/>',
      sunset:dawn+edge+'<path d="M2 9q3.8-.5 5.3 2.2Q9 8.1 12 8m6-1q2-1 3.5 1Q23 5.5 26 5.5"/>',
      perspective:'<path d="m16 3 12 7v13l-12 7-12-7V10Z M4 10l12 7 12-7M16 17v13"/>',
      top:'<path d="m3 7 9-3 8 3 9-3v21l-9 3-8-3-9 3ZM12 4v21M20 7v21"/>',
      sky:'<path class="hl-tone" d="M8 19a8 8 0 0 1 16 0Z"/><path d="M2 18q3-3 7 0t7 0 7 0 7 0M2 22q3-3 7 0t7 0 7 0 7 0M10 26h12"/>'
    };
    captions={};
    for(const button of all('[data-sun-moment],[data-westlake-camera]')){
      const m=button.dataset.sunMoment;
      button.insertAdjacentHTML('afterbegin',glyph(iconSet[m||button.dataset.westlakeCamera]));
      if(m){
        const small=captions[m]=document.createElement('span');
        small.id='hl-time-'+m;
        small.className='hl-caption';
        small.setAttribute('aria-hidden','true');
        button.append(small);
      }
    }
    const month=get('[data-wl-season="now"]');
    month.insertAdjacentHTML('afterbegin',glyph('<rect x="4" y="6" width="24" height="22" rx="4"/><path d="M4 12h24M10 3v6m12-6v6m-11 11 3 3 7-7"/>'));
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
    const x=+(182+position*58).toFixed(1);
    const y=+(54-31*Math.sin(position*Math.PI)).toFixed(1);
    orb.setAttribute('transform','translate('+x+' '+y+')');
    reflection.setAttribute('transform','translate('+x+' 0)');
  }
  const tracker=new MutationObserver(sync);
  function refresh() {
    const mobile=media.matches;
    sheet.closest('#stage')?.toggleAttribute('data-wl-light-open',mobile&&!sheet.hidden);
    if(!mobile||sheet.hidden){
      tracker.disconnect();
      visible=false;
      if(!mobile&&tabBar){
        sheet.classList.remove('hl-active');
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
    for(const button of all('[data-sun-moment]')){
      button.setAttribute('aria-describedby',captions[button.dataset.sunMoment].id);
    }
    visible=true;
    activate('hour');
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

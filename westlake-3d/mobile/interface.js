// Enhance the existing buttons in place so long presses, keyboard focus and
// other native events keep the same targets. No map or animation polling.
(() => {
  const byId=id=>document.getElementById(id);
  const compact=matchMedia('(max-width: 959px)');
  const time=byId('westlake-time-pill-text');
  function clock(){
    const text=time.textContent.match(/\d{1,2}:\d{2}/)?.[0]||'此刻';
    const date=time.parentElement.getAttribute('aria-label')?.match(/\d{1,2}\/\d{1,2}/)?.[0]||'';
    if(time.dataset.clock!==text)time.dataset.clock=text;
    if(time.dataset.date!==date)time.dataset.date=date;
  }
  clock();
  new MutationObserver(clock).observe(time.parentElement,{
    subtree:true,characterData:true,childList:true,attributes:true,attributeFilter:['aria-label']
  });

  const feature=byId('westlake-feature'), note=byId('wl-contribute-bar');
  const moods=byId('westlake-mood-chips');
  const banner=byId('westlake-now-banner');
  const brand=document.querySelector('header .brand');
  function adapt(){
    // Present the recommended photograph before the contribution tools.
    feature.insertAdjacentElement(compact.matches?'afterend':'beforebegin',note);
    (compact.matches?note:banner).insertAdjacentElement('beforebegin',moods);
    brand.href=compact.matches?'./checkin.html?view=map':'./checkin.html';
  }
  adapt();
  // Animate the controls, never the map, its markers, or the fixed header.
  // Independent translate preserves the transform used by the navigation.
  window.wlArrive=()=>{
    if(!compact.matches || !Element.prototype.animate ||
       matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Keep all four groups inside the 255 ms in-app map reveal so
    // the first drag has no lingering entrance animations.
    // Use the same timeline instant for every group. A busy first frame
    // must not delay the start of this animation until after the reveal.
    const start=document.timeline?.currentTime;
    const duration=window.wlEmbedded?195:320;
    const stagger=window.wlEmbedded?14:34;
    const groups=[
      ['header .wl-location-tools, #westlake-utility', -4],
      ['.wl-map-switches, #lightscape-heading, #lightscape-map-controls', -3],
      ['#stage .tools, #mobile-map-tools, #reset', 3],
      ['#westlake-nav', 5]
    ];
    groups.forEach(([selectors, y],i)=>{
      for(const node of document.querySelectorAll(selectors)){
        if(node.hidden)continue;
        const entry=node.animate([{opacity:.18,translate:'0 '+y+'px'},{opacity:1,translate:'0 0'}],
          {duration,delay:i*stagger,easing:'cubic-bezier(.23,.74,.32,1)',fill:'backwards'});
        if(start!=null)entry.startTime=start;
      }
    });
  };
  if(compact.addEventListener)compact.addEventListener('change',adapt);
  else compact.addListener(adapt);

  // Repeat the four original botanical glyphs in the time sheet.
  for(const season of document.querySelectorAll('#westlake-season-dock [data-wl-season-quick]')){
    const target=document.querySelector('#westlake-scenes [data-wl-season="'+season.dataset.wlSeasonQuick+'"]');
    const icon=season.querySelector('svg')?.cloneNode(true);
    if(target&&icon){
      icon.classList.add('wl-date-symbol');
      target.prepend(icon);
    }
  }
  const symbols={
    explore:'<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3M6 16l4.8-5.6L16 16m-3.2-3.4 1.9-1.8 3.4 4M7.5 17.6h8.8"/><circle cx="14.8" cy="7.5" r="1.6" stroke="none" fill="currentColor"/>',
    map:'<path d="M12 1.8V4M6.9 7Q10.1 6.4 12 4q1.9 2.4 5.1 3M8.6 7.1h6.8M9 7.4v2m6-2v2M5.4 11q4.6-1.1 6.6-2.6 2 1.5 6.6 2.6M7.8 11h8.4M8.3 11.4v2.5m7.4-2.5v2.5M4.2 15.5c3.1-.7 5.9-1.8 7.8-3.1 1.9 1.3 4.7 2.4 7.8 3.1M6.8 15.5h10.4M7.7 15.8V19m8.6-3.2V19M3.2 19h17.6M6.8 21.7h5.4m2.8 0h2.2"/>'
  };
  for(const [key,icon] of Object.entries(symbols)){
    const target=document.querySelector('#westlake-nav [data-westlake-nav="'+key+'"]');
    target?.querySelector('svg')?.insertAdjacentHTML('afterend','<svg class="wl-nav-art" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+icon+'</svg>');
  }

  // Keep the featured check-in card cleanly aligned at top after switching
  // season, time-of-day, mood or filter on mobile so it is never half-clipped.
  const dock=byId('lightscape-dock'), explore=byId('lightscape-explore'), resultsScroll=byId('checkin-results-scroll');
  const resetExploreScroll=()=>{
    if(!compact.matches)return;
    for(const el of [resultsScroll,dock,explore]){
      if(el&&el.scrollTop>0)el.scrollTop=0;
    }
  };
  document.addEventListener('click',event=>{
    if(!compact.matches)return;
    if(event.target?.closest?.('#westlake-season-dock button, #westlake-scenes button, #westlake-mood-chips button, #westlake-quick-chips button')){
      requestAnimationFrame(()=>{ resetExploreScroll(); setTimeout(resetExploreScroll, 60); });
    }
  },true);
})();

// Keep the real controls, including the native focus and touch targets.
(() => {
  const scenes=document.getElementById('westlake-scenes');
  if(!scenes)return;
  const sky = {
    day:'<circle cx="12" cy="12" r="4.6"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
    night:'<path d="M20.5 14A9 9 0 0 1 10 3.5a9 9 0 1 0 10.5 10.5ZM17 2v6m-3-3h6"/>',
    rain:'<path d="M5 14a3.4 3.4 0 0 1 0-6.7A5.7 5.7 0 0 1 16 6a4.2 4.2 0 1 1 2 8M8.7 13l-2 4m6-2-3 6m7-8-2 4"/>',
    snow:'<path d="M12 2v20m-9-5L21 7M3 7l18 10M9 4l3 2 3-2m-6 16 3-2 3 2M4 10l2.8-1.2L6.5 5M20 14l-2.8 1.2.3 3.8M4 14l2.8 1.2-.3 3.8M20 10l-2.8-1.2.3-3.8"/>'
  };
  for(const button of scenes.querySelectorAll('[data-westlake-scene]')){
    const path=sky[button.dataset.westlakeScene];
    if(path)button.insertAdjacentHTML('afterbegin','<svg class="wl-date-symbol wl-weather-symbol" aria-hidden="true" viewBox="0 0 24 24">'+path+'</svg>');
  }
})();

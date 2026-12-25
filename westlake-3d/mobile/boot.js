(() => {
  const compact=matchMedia('(max-width: 959px)').matches || window.Capacitor?.isNativePlatform?.();
  window.wlEmbedded=/MicroMessenger|MQQBrowser|\bQQ\//i.test(navigator.userAgent);
  // Stalled downloads keep the complete loading scene on screen. A slow
  // connection must never expose an empty canvas or an unstyled document.
  let monitor, hint;
  const reload=()=>location.reload();
  function connectionHint() {
    const loader=document.getElementById('loader');
    if(!loader||loader.dataset.failed||window.__ready)return;
    if(!hint){
      hint=document.createElement('button');
      hint.type='button';
      hint.className='wl-reconnect';
      hint.onclick=reload;
      loader.append(hint);
    }
    hint.textContent=navigator.onLine===false?'网络已断开 · 点击重试':'加载较慢 · 点击重试';
  }
  function monitorStart() {
    if(window.__ready||document.getElementById('loader')?.dataset.failed)return;
    monitor=setTimeout(connectionHint,10000);
    addEventListener('offline',connectionHint);
    if(navigator.onLine===false)connectionHint();
  }
  window.wlBootDone=success=>{
    clearTimeout(monitor);
    removeEventListener('offline',connectionHint);
    hint?.remove();
    if(success&&window.__ready){
      setTimeout(()=>{
        if(window.__wlContrastBooted)return;
        window.__wlContrastBooted=true;
        const css=document.createElement('link');
        css.rel='stylesheet';css.href='./westlake-contrast.css?v=1';
        document.head.appendChild(css);
        const js=document.createElement('script');
        js.defer=true;js.src='./westlake-contrast.js?v=1';
        document.head.appendChild(js);
      },compact?320:40);
    }
    if(success&&compact&&window.__ready&&/^https?:$/.test(location.protocol)){
      // Let the browser present the entire scene first. Seed the offline copy
      // from the HTTP cache, never by downloading the same bundle again.
      async function remember(){
        try{
          if(!navigator.serviceWorker)return;
          const sw=navigator.serviceWorker;
          const source=performance.getEntriesByType('navigation')[0]?.name;
          let notified;
          function seed(){
            if(!sw.controller||notified===sw.controller)return;
            notified=sw.controller;
            notified.postMessage({type:'lake-ready',entry:window.wlEntry,source});
          }
          // During an upgrade ready may still refer to the previous worker.
          sw.addEventListener('controllerchange',seed);
          await sw.register('./westlake-ui-worker.js');
          await sw.ready;
          seed();
        }catch{/* Some embedded browsers disable persistent storage. */}
      }
      setTimeout(remember,850);
    }
  };
  if(compact)document.addEventListener('DOMContentLoaded',monitorStart,{once:true});
  window.wlLoadFailed=error=>{
    console.error('West Lake 3D',error);
    const loader=document.getElementById('loader');
    if(!loader || loader.dataset.failed)return;
    window.wlBootDone();
    loader.dataset.failed='1';
    window.wlStopLoader?.();
    window.atlasQuickSearch?.fail();
    loader.hidden=loader.inert=false;
    loader.classList.remove('hidden','wl-backdrop-melt','wl-boot-complete');
    const title=document.createElement('strong'),retry=document.createElement('button');
    title.textContent=window.wlNo3D?'请用支持 WebGL 2 的浏览器打开':'三维地图加载失败';
    retry.textContent='重新加载';
    if(navigator.onLine===false&&!window.wlNo3D){
      title.textContent='网络已断开，联网后自动重试';
      addEventListener('online',reload,{once:true});
    }
    retry.onclick=reload;
    loader.replaceChildren(title,retry);
    loader.style.cssText='display:flex!important;align-items:center;justify-content:center;gap:16px;flex-direction:column;opacity:1!important;visibility:visible!important;pointer-events:auto!important';
    retry.style.cssText='background:#fff;color:#183631;padding:12px 22px;border-radius:22px;pointer-events:auto';
  };
  if (!window.WebGL2RenderingContext || !window.fetch || !window.AbortController) {
    window.wlNo3D=true;
    return;
  }
  if(compact)window.wlLayoutQueue=new Set();
  if (!Object.hasOwn) Object.hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  if (!Array.prototype.at) Object.defineProperty(Array.prototype,'at',{value(i){return this[i<0?i+this.length:i]},configurable:true});
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function reconnect(){
    if(navigator.onLine!==false)return wait(280);
    await new Promise(resolve=>{
      function resume(){
        clearTimeout(timer);
        removeEventListener('online',resume);
        resolve();
      }
      const timer=setTimeout(resume,6500);
      addEventListener('online',resume,{once:true});
    });
  }
  window.wlEntry=compact?'./app-mobile-v3.js?v=8':'./app-YZ7OMR73.js?v=mobile-lake-11';
  // Failed dynamic imports stay in a WebView's module map. Only retry a
  // network or parse failure, never re-run a module that began evaluation.
  window.wlImportMap=async()=>{
    try{return await import(window.wlEntry)}
    catch(error){
      if(!compact||window.wlModuleStarted||!(error instanceof TypeError||error instanceof SyntaxError))throw error;
      await reconnect();
      return import(window.wlEntry+'&retry=1');
    }
  };
  // A failed link can have a non-null CSSStyleSheet in Chromium. Check
  // the end-of-file token on the document that will actually be displayed.
  let finishLayout;
  const layout=new Promise(resolve=>{finishLayout=resolve});
  window.wlStyleLoaded=link=>{
    link.media='all';
    if(getComputedStyle(document.documentElement).getPropertyValue('--wl-layout-ready').trim()==='10'){
      finishLayout(true);
    }else window.wlStyleRetry(link);
  };
  window.wlStyleRetry=async link=>{
    if(link.dataset.retry){
      finishLayout(false);
      return;
    }
    link.dataset.retry='1';
    link.media='print';
    await reconnect();
    link.href=link.href+'&retry=1';
  };
  window.wlRequireLayout=async()=>{
    let deadline;
    try{
      const ok=await Promise.race([layout,new Promise(resolve=>{deadline=setTimeout(()=>resolve(false),12000)})]);
      if(!ok)throw Error('Map stylesheet unavailable');
    }finally{clearTimeout(deadline)}
  };
  for (const href of compact?[window.wlEntry]:[window.wlEntry,'./map-ZM2ANRP6.js','./map-YJTIW2MX.js']){
    const link=document.createElement('link');
    link.rel='modulepreload';link.href=href;
    if(compact){link.fetchPriority='high';link.onload=()=>window.wlBeginCity?.()}
    document.head.appendChild(link);
  }
  const pending=new Map();
  async function load(name,decode,attempt=0){
    const ctl=new AbortController();
    // Bound idle time, not the duration of a transfer that is progressing.
    let timer, retry=compact&&!attempt;
    function heartbeat(){
      clearTimeout(timer);
      timer=setTimeout(()=>ctl.abort(),compact?5500:45000);
    }
    heartbeat();
    try{
      const response=await fetch('./'+name,{signal:ctl.signal,cache:attempt?'reload':'default'});
      if(!response.ok){
        if(response.status>=400&&response.status<500&&![408,429].includes(response.status))retry=false;
        throw Error(name+' '+response.status);
      }
      if(!decode)return await (name.endsWith('.bin')?response.arrayBuffer():name.endsWith('.png')?response.blob():response.text());
      if(!response.body?.getReader)return decode(await response.arrayBuffer());
      const reader=response.body.getReader(), chunks=[];
      let size=0;
      try{
        while(true){
          const {done,value}=await reader.read();
          if(done)break;
          heartbeat();
          size+=value.byteLength;
          if(size>2*1024*1024){ctl.abort();throw Error('Oversized map data')}
          chunks.push(value);
        }
      }finally{reader.releaseLock()}
      const bytes=new Uint8Array(size);
      let at=0;
      for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.byteLength}
      return decode(bytes.buffer);
    }catch(error){
      if(!retry)throw error;
      clearTimeout(timer);
      await reconnect();
      return load(name,decode,1);
    }finally{clearTimeout(timer)}
  }
  const prime=name=>pending.set(name,load(name).catch(()=>null));
  if(compact){
    let complete=0;
    async function pair(name) {
      const parts=await load('mobile/'+name+'.bin',buffer=>{
        const header=new DataView(buffer);
        const cut=8+header.getUint32(0,true);
        if(cut<=8 || cut>=buffer.byteLength || cut+header.getUint32(4,true)!==buffer.byteLength)
          throw Error('Incomplete '+name);
        return [buffer.slice(8,cut),buffer.slice(cut)];
      });
      window.wlMapProgress?.(28+ ++complete*11);
      return parts;
    }
    const nearby=new URLSearchParams(location.search).get('view')!=='map';
    if(nearby&&window.Worker)try{
      const worker=new Worker('./mobile/routes-v2.js',{type:'module'});
      window.wlRouteWorker=worker;
      worker.onerror=()=>{worker.terminate();window.wlRouteWorker=null};
    }catch{}
    // For the full-map camera only fetch the optional list after the GPU
    // fence. The planner runs only when the visitor asks for nearby places.
    window.wlPrepareNearby=()=>{
      if(!window.wlPrepareNearby)return;
      delete window.wlPrepareNearby;
      const trip=pair('nearby-v3');
      pending.set('mobile/route-v2.bin',trip.then(parts=>parts[0]).catch(()=>null));
      pending.set('checkin-spots-01c535c2b0.json',trip.then(parts=>new TextDecoder().decode(parts[1])).catch(()=>null));
    };
    // Begin the next set while the browser finishes parsing the module.
    // Stagger downloads to avoid delaying WebGL setup on a slow link.
    let started=false;
    window.wlBeginCity=()=>{
      if(started)return;
      started=true;
      window.wlCity=pair('scenery-v3');
      window.wlCity.catch(()=>{});
      if(nearby)window.wlPrepareNearby?.();
    };
    // Start secondary requests even when a WebView holds the load event.
    // High latency links benefit from an earlier request. Leave bandwidth
    // to the renderer when a low downlink speed is reported.
    const net=navigator.connection;
    const start=net?.rtt>=300&&net.downlink>1.5?2350:5200;
    setTimeout(window.wlBeginCity,start);
  }else{
    document.getElementById('atlas-packed-map').rel='preload';
    const land=load('checkin-layers-v1.json').then(JSON.parse).catch(()=>null);
    for(const key of ['checkin-map-detail-a919c0bf41.json','westlake-horizon-ad3324f765.json',
      'building-height-estimates-7d752a9403.json','context-building-footprints-e787047efe.json'])
      pending.set(key,land.then(layers=>layers?.[key]));
    prime('building-footprints.json');
    for(const key of ['groves-v1.bin','groves-rim.bin','crowns-v1.png','groves-v1.png','groves-rim.png'])prime('nature/'+key);
  }
  if(!compact && new URLSearchParams(location.search).get('view')!=='map'){
    prime('trip-network-packed-74b302b292.json');
    prime('checkin-spots-01c535c2b0.json');
  }
  function demandNearby(name){
    if(name==='mobile/route-v2.bin'||name==='checkin-spots-01c535c2b0.json')window.wlPrepareNearby?.();
  }
  window.wlTakeAsset=async name=>{
    demandNearby(name);
    const job=pending.get(name);
    pending.delete(name);
    return (await job)??load(name);
  };
  window.wlHasAsset=name=>{
    demandNearby(name);
    return pending.has(name);
  };
})();

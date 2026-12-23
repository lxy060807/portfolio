(() => {
  const compact=matchMedia('(max-width: 959px)').matches || window.Capacitor?.isNativePlatform?.();
  window.wlEmbedded=/MicroMessenger|MQQBrowser|\bQQ\//i.test(navigator.userAgent);
  window.wlLoadFailed=error=>{
    console.error('West Lake 3D',error);
    const loader=document.getElementById('loader');
    if(!loader || loader.dataset.failed)return;
    loader.dataset.failed='1';
    window.wlStopLoader?.();
    window.atlasQuickSearch?.fail();
    loader.hidden=loader.inert=false;
    loader.classList.remove('hidden','wl-backdrop-melt','wl-boot-complete');
    const title=document.createElement('strong'),retry=document.createElement('button');
    title.textContent=window.wlNo3D?'请用支持 WebGL 2 的浏览器打开':'三维地图加载失败';
    retry.textContent='重新加载';
    retry.onclick=()=>location.reload();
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
  window.wlEntry=compact?'./app-mobile-v3.js?v=4':'./app-YZ7OMR73.js?v=mobile-lake-9';
  for (const href of compact?[window.wlEntry]:[window.wlEntry,'./map-ZM2ANRP6.js','./map-YJTIW2MX.js']){
    const link=document.createElement('link');
    link.rel='modulepreload';link.href=href;
    if(compact){link.fetchPriority='high';link.onload=()=>window.wlBeginCity?.()}
    document.head.appendChild(link);
  }
  const pending=new Map();
  const load=async name=>{
    const ctl=new AbortController(), timeout=setTimeout(()=>ctl.abort(),45000);
    try{
      const response=await fetch('./'+name,{signal:ctl.signal});
      if(!response.ok)throw Error(name+' '+response.status);
      if(name.endsWith('.bin'))return await response.arrayBuffer();
      return await (name.endsWith('.png')?response.blob():response.text());
    }finally{clearTimeout(timeout)}
  };
  const prime=name=>pending.set(name,load(name).catch(()=>null));
  if(compact){
    let complete=0;
    async function pair(name) {
      const buffer=await load('mobile/'+name+'.bin');
      const header=new DataView(buffer);
      const cut=8+header.getUint32(0,true);
      if(cut<=8 || cut>=buffer.byteLength || cut+header.getUint32(4,true)!==buffer.byteLength)
        throw Error('Incomplete '+name);
      window.wlMapProgress?.(28+ ++complete*11);
      return [buffer.slice(8,cut),buffer.slice(cut)];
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
      window.wlCity=pair('scenery-v3').catch(()=>[]);
      if(nearby)window.wlPrepareNearby();
    };
    // Start secondary requests even when a WebView holds the load event.
    setTimeout(window.wlBeginCity,3500);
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
  window.wlTakeAsset=async name=>{
    const job=pending.get(name);
    pending.delete(name);
    return (await job)??load(name);
  };
  window.wlHasAsset=name=>pending.has(name);
})();

(() => {
  const compact=matchMedia('(max-width: 959px)').matches || window.Capacitor?.isNativePlatform?.();
  window.wlEmbedded=/MicroMessenger|MQQBrowser|\bQQ\//i.test(navigator.userAgent);
  // East-bank detail is independent of the five critical map packets.
  // Both clients pass the live atlas camera and their own Three classes.
  const areaQuery=new URLSearchParams(location.search);
  let visit=areaQuery.get('hubin')==='1'&&!['trip','focus','at'].some(k=>areaQuery.has(k));
  let detail,loading=false,retryAt=0;
  window.wlHubinFrame=(camera,controls,layers,height,fly,sky,Mesh,Geometry,Attribute,Material,Instances,PerInstance)=>{
    if(detail){detail();return}
    if(loading||!window.__ready)return;
    const pos=camera.position;
    if(!visit&&((pos.x-1.56)**2+(pos.z+.93)**2+pos.y**2>2.89))return;
    if(performance.now()<retryAt||!document.getElementById('loader')?.hidden)return;
    loading=true;
    const from=controls.target.clone();
    import(new URL('./mobile/hubin-v4.js',document.baseURI).href).then(async module=>{
      const focus=visit&&from.distanceToSquared(controls.target)<.001;
      detail=await module.install({camera,controls,layers,height,fly,sky,Mesh,Geometry,Attribute,Material,Instances,PerInstance,focus});
    }).catch(error=>{
      // The normal city stays fully usable if an optional detail is unavailable.
      console.warn('Hubin detail unavailable',error);
      retryAt=performance.now()+30000;
    }).finally(()=>{visit=false;loading=false});
  };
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
    monitor=setTimeout(connectionHint,Math.max(500,10000-performance.now()));
    addEventListener('offline',connectionHint);
    if(navigator.onLine===false)connectionHint();
  }
  window.wlBootDone=success=>{
    clearTimeout(monitor);
    removeEventListener('offline',connectionHint);
    hint?.remove();
    // A fresh map often gets a pan or pinch immediately. Optional work
    // waits for a quiet interval. Explicit requests still load on demand.
    let lastTouch=performance.now(),deferred=0,fingers=0;
    const events=['pointerdown','pointerup','pointercancel','pointermove','touchstart','touchend','touchcancel'];
    const touched=e=>{
      if(e.touches)fingers=e.touches.length;
      if(e.type!=='pointermove'||e.buttons||fingers)lastTouch=performance.now();
    };
    function afterEntry(task,delay){
      if(!compact)return setTimeout(task,delay);
      if(!deferred++)for(const type of events)addEventListener(type,touched,{capture:true,passive:true});
      const run=()=>{
        // A stationary finger or the pause between a drag and a pinch
        // isn't spare time. A lost touchend must not block caching forever.
        const idle=performance.now()-lastTouch;
        if(fingers&&idle<5000)return setTimeout(schedule,800);
        const quiet=nearbyView?550:950;
        if(idle<quiet)return setTimeout(schedule,quiet-idle);
        if(!--deferred)for(const type of events)removeEventListener(type,touched,true);
        task();
      };
      function schedule(){
        if(window.requestIdleCallback)requestIdleCallback(run,{timeout:450});
        else run();
      }
      setTimeout(schedule,delay);
    }
    if(success&&window.__ready){
      const loadContrast=()=>{
        if(window.__wlContrastBooted)return;
        window.__wlContrastBooted=true;
        const css=document.createElement('link');
        css.rel='stylesheet';css.href='./westlake-contrast.css?v=7';
        document.head.appendChild(css);
        const js=document.createElement('script');
        js.defer=true;js.src='./westlake-contrast.js?v=5';
        document.head.appendChild(js);
      };
      window.wlLoadContrast=loadContrast;
      afterEntry(loadContrast,compact?(nearbyView?360:1450):40);
      const connection=navigator.connection;
      if(compact&&!nearbyView&&!connection?.saveData&&!/^(slow-2g|2g)$/.test(connection?.effectiveType)){
        afterEntry(()=>window.wlPrepareNearby?.(),window.wlEmbedded?1100:2300);
      }
    }
    if(success&&compact&&window.__ready&&/^https?:$/.test(location.protocol)){
      // Let the browser present the entire scene first. Seed the offline copy
      // from the HTTP cache, never by downloading the same bundle again.
      async function remember(){
        try{
          if(!navigator.serviceWorker)return;
          const sw=navigator.serviceWorker;
          if(packed)packed=await delivery.remember();
          const source=performance.getEntriesByType('navigation')[0]?.name;
          let notified;
          function seed(){
            if(!sw.controller||notified===sw.controller)return;
            notified=sw.controller;
            notified.postMessage({type:'lake-ready',entry:window.wlEntry,source,complete:packed});
          }
          // During an upgrade ready may still refer to the previous worker.
          sw.addEventListener('controllerchange',seed);
          await sw.register('./westlake-ui-worker.js');
          await sw.ready;
          seed();
        }catch{/* Some embedded browsers disable persistent storage. */}
      }
      if(document.readyState==='loading') addEventListener('DOMContentLoaded',()=>afterEntry(remember,1120),{once:true});
      else afterEntry(remember,1120);
    }
  };
  if(compact)monitorStart();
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
  // Warm the exact scene context while the client is still in flight.
  // Leave lower-density screens to the renderer's adaptive MSAA policy.
  let graphicsReady=false,graphicsSettling=0;
  function warmRenderer(){
    if(!graphicsReady||!window.wlThree||window.wlPreparedRenderer||window.wlModuleStarted)return;
    // The app reuses this very renderer, canvas and GL context.
    try{
      window.wlPreparedRenderer=new window.wlThree.Ja({
        canvas:window.wlBootCanvas||document.getElementById('scene'),antialias:false,alpha:false,powerPreference:'default'
      });
      const renderer=window.wlPreparedRenderer;
      renderer.wlBase=window.wlThree.prepareBase(renderer,heightReady);
      renderer.wlBase.catch(()=>{});
    }catch{/* The normal renderer initialization handles a lost context. */}
  }
  if(compact&&devicePixelRatio>=1.5)window.wlPrepareGraphics=()=>{
    delete window.wlPrepareGraphics;
    const began=performance.now();
    try{
      const canvas=document.getElementById('scene')||
        (window.wlBootCanvas=document.createElement('canvas'));
      const gl=canvas.getContext('webgl2',{
        alpha:true,antialias:false,powerPreference:'default'
      });
      if(!gl)return;
      // These are exactly the capabilities the mobile renderer requests.
      // Let the driver answer during the download, before program linking.
      for(const name of ['EXT_color_buffer_float','WEBGL_clip_cull_distance',
        'OES_texture_float_linear','EXT_color_buffer_half_float',
        'WEBGL_multisampled_render_to_texture','WEBGL_render_shared_exponent',
        'KHR_parallel_shader_compile','EXT_texture_filter_anisotropic']){
        gl.getExtension(name);
      }
      graphicsReady=true;
      warmRenderer();
    }catch{/* Renderer creation remains the capability check. */}
    finally{
      const ended=performance.now();
      if(ended-began>140)graphicsSettling=ended+425;
    }
  };
  if (!Object.hasOwn) Object.hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  if (!Array.prototype.at) Object.defineProperty(Array.prototype,'at',{value(i){return this[i<0?i+this.length:i]},configurable:true});
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  // A cancelled fetch can reject before WebKit sends pagehide. Do not
  // restart it from a discarded document. A page in the back/forward
  // cache can still resume normally.
  let discarded=false;
  if(compact)addEventListener('pagehide',event=>{if(!event.persisted)discarded=true});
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
  window.wlEntry=compact?'./app-mobile-v3.js?v=22':'./app-YZ7OMR73.js?v=mobile-hubin-motion';
  // Failed dynamic imports stay in a WebView's module map. Only retry a
  // network or parse failure, never re-run a module that began evaluation.
  let moduleJob;
  window.wlImportMap=()=>moduleJob??=startMap();
  async function startMap(){
    await window.wlEndTransfer?.();
    if(compact&&window.wlModuleStarted)return;
    // Fall back to the original standalone module if the app packet failed.
    window.wlPreparedRenderer?.dispose();
    delete window.wlPreparedRenderer;
    delete window.wlThree;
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
  for (const href of compact?[]:[window.wlEntry,'./map-ZM2ANRP6.js','./map-YJTIW2MX.js']){
    const link=document.createElement('link');
    link.rel='modulepreload';link.href=href;
    document.head.appendChild(link);
  }
  // A partial HTML response must not bypass the loader. The small normal
  // files remain a second source for each individual missing section.
  let sendSites, settledSites=false;
  const sitesReady=new Promise(resolve=>{sendSites=resolve});
  let sendCity, packed=false, settledCity=false, ranLayout=false, recoveringLayout=false;
  const cityReady=new Promise(resolve=>{sendCity=resolve});
  let sendHeight,sendSurface,settledHeight=false,settledSurface=false;
  const heightReady=new Promise(resolve=>{sendHeight=resolve});
  const surfaceReady=new Promise(resolve=>{sendSurface=resolve});
  const unpackPair=(buffer,name)=>{
    const header=new DataView(buffer);
    const cut=8+header.getUint32(0,true);
    if(cut<=8 || cut>=buffer.byteLength || cut+header.getUint32(4,true)!==buffer.byteLength)
      throw Error('Incomplete '+name);
    return [buffer.slice(8,cut),buffer.slice(cut)];
  };
  function ensureLayout(){
    if(ranLayout||recoveringLayout)return;
    recoveringLayout=true;
    const link=document.createElement('link');
    link.rel='stylesheet';
    link.href='./checkin-layout-v1.css?v=17';
    link.media='print';
    link.fetchPriority='high';
    link.onload=()=>window.wlStyleLoaded(link);
    link.onerror=()=>window.wlStyleRetry(link);
    document.getElementById('wl-atlas-layout').after(link);
  }

  // Desktop retains its separate client and requests the stylesheet
  // while the much larger map layers are in flight.
  if(!compact)window.wlPrepareDesktopStyle=ensureLayout;

  // The checksum is over the compressed bytes. Validate them before decoding
  // even if a WebView delivered a partial cached document as HTTP 200.
  const crcTable=Uint32Array.from({length:256},(_,n)=>{
    for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
    return n;
  });
  function verifyCRC(bytes,crc){
    let hash=-1;
    for(let i=0;i<bytes.length;i++)hash=crcTable[(hash^bytes[i])&255]^(hash>>>8);
    if((~hash>>>0)!==crc)throw Error('Incomplete map transfer');
    return bytes;
  }
  function unpack(bytes,length,image){
    if(image){
      if(bytes.length!==length)throw Error('Incomplete map image');
      if(!window.createImageBitmap&&typeof bytes.toBase64==='function')return 'data:image/webp;base64,'+bytes.toBase64();
      return bytes.slice().buffer;
    }
    const out=window.wlDecoder(bytes);
    if(out.length!==length)throw Error('Unexpected map size');
    return out;
  }
  const received=new Set();
  /* WL_DELIVERY */
  let delivery;
  function applySection(name,bytes){
    if(received.has(name))return;
    if(name==='layout'){
      // Resolve the final map selectors while the main module is still on
      // the wire, so its first viewport read does not restyle the page.
      if(compact){
        document.body.dataset.renderProfile='mobile-balanced';
        if(!nearbyView)document.body.dataset.atlasView='map';
      }
      const style=document.getElementById('wl-atlas-layout');
      style.textContent=new TextDecoder().decode(bytes);
      if(getComputedStyle(document.documentElement).getPropertyValue('--wl-layout-ready').trim()!=='10')
        throw Error('Incomplete map theme');
      ranLayout=true;
      finishLayout(true);
    }else if(name==='engine'||name==='app'){
      if(window.wlModuleStarted)return;
      const entry=document.createElement('script');
      entry.textContent=new TextDecoder().decode(bytes);
      document.head.appendChild(entry);
      entry.remove();
      if(name==='engine'){
        if(!window.wlThree?.Ja)throw Error('Incomplete rendering engine');
        if(!graphicsReady)window.wlPrepareGraphics?.();
        else warmRenderer();
      }else{
        delete window.wlThree;
        delete window.wlPreparedRenderer;
      }
    }else if(name==='height'){
      // The decoder can return a subarray after its private header.
      sendHeight([bytes.slice().buffer,false]);
      settledHeight=true;
    }else if(name==='surface'){
      sendSurface(bytes);
      settledSurface=true;
    }else if(name==='city'){
      const scene=bytes.slice().buffer;
      const count=new DataView(scene).getUint32(0,true);
      if(!count||16+9*count>scene.byteLength)throw Error('Invalid districts');
      // Use the original packet as the source and interleave into the
      // already independent building buffer, without another allocation.
      const columns=new Uint8Array(scene,16,6*count);
      for(let p=0;p<columns.length;p+=2*count){
        for(let i=0;i<count;i++){
          columns[p+2*i]=bytes[16+p+i];
          columns[p+2*i+1]=bytes[16+p+count+i];
        }
      }
      sendCity(scene);
      settledCity=true;
    }else if(name==='sites'){
      sendSites(bytes.slice().buffer);
      settledSites=true;
    }
    received.add(name);
  }
  let finalizing;
  window.wlEndTransfer=()=>finalizing??=finishTransfer();
  async function finishTransfer(){
    delivery?.finishDocument();
    if(!compact)ensureLayout();
    await delivery?.finished;
    if(compact)ensureLayout();
    packed=!!(ranLayout&&window.wlModuleStarted&&settledHeight&&settledCity&&settledSurface&&settledSites);
    if(compact&&window.wlModuleStarted){
      if(!settledHeight)sendHeight(load('mobile/ground-v1.bin',buffer=>{
        const view=new DataView(buffer);
        const n=view.getFloat32(0,true),c=view.getFloat32(12,true);
        if(52+n*n+c*c/8!==buffer.byteLength)throw Error('Incomplete elevation');
        return [buffer,true];
      }));
      if(!settledSurface)sendSurface(load('mobile/ground-v1.webp',buffer=>{
        if(new DataView(buffer).getUint32(4,true)+8!==buffer.byteLength)throw Error('Incomplete surface');
        return buffer;
      }));
    }
    if(compact&&(!settledCity||!settledSites)){
      const repair=load('mobile/scenery-v3.bin',buffer=>unpackPair(buffer,'scenery'));
      if(!settledCity)sendCity(repair.then(pair=>pair[0]));
      if(!settledSites)sendSites(repair.then(pair=>pair[1]));
    }
    delete window.wlEndTransfer;
    delete window.wlDecoder;
  };
  // The deferred module below also calls this on a truncated final packet.
  if(compact){
    window.wlCity=cityReady;
    window.wlSites=sitesReady;
    sitesReady.catch(()=>{});
    window.wlElevation=heightReady;
    window.wlSurvey=surfaceReady;
    cityReady.catch(()=>{});
    heightReady.catch(()=>{});
    surfaceReady.catch(()=>{});
  }
  delivery=watchDelivery(__WL_GROUPS__);
  // Mobile WebKit may spend its first compositor frame initializing
  // graphics. Warm the actual map context in the same startup window,
  // once both network requests are in flight, before mounting controls.
  if(window.wlPrepareGraphics&&/iPhone|iPad|iPod/i.test(navigator.userAgent))
    setTimeout(()=>window.wlPrepareGraphics?.(),0);
  const nearbyView=new URLSearchParams(window.wlInitialSearch??location.search).get('view')!=='map';
  const pending=new Map();
  async function load(name,decode,attempt=0){
    if(discarded)throw new DOMException('Page closed','AbortError');
    const ctl=new AbortController();
    // Bound idle time, not the duration of a transfer that is progressing.
    let timer, retry=compact&&!attempt;
    function heartbeat(){
      clearTimeout(timer);
      timer=setTimeout(()=>ctl.abort(),compact?5500:45000);
    }
    heartbeat();
    try{
      const response=await fetch('./'+name,{signal:ctl.signal,cache:attempt?'reload':'default',
        credentials:'omit',referrerPolicy:'no-referrer'});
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
    async function directory() {
      const data=await delivery.directory();
      if(data)return unpackPair(data,'nearby');
      return load('mobile/nearby-v3.bin',buffer=>unpackPair(buffer,'nearby'));
    }
    const nearby=nearbyView;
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
      const trip=directory();
      pending.set('mobile/route-v2.bin',trip.then(parts=>parts[0]).catch(()=>null));
      pending.set('checkin-spots-01c535c2b0.json',trip.then(parts=>new TextDecoder().decode(parts[1])).catch(()=>null));
    };
    if(nearby)window.wlPrepareNearby?.();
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

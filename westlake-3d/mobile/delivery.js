// Start the renderer alongside the navigation. The original document
// supplies the layout, terrain and landmarks, even on a cold visit.
function watchDelivery([stream,land,view,terrain,sites]) {
  clearTimeout(window.wlFlightTimer);
  delete window.wlFlightTimer;
  let flight=window.wlFlight;
  delete window.wlFlight;
  if(!compact){flight?.ctl.abort();return}
  const revision='__WL_REVISION__';
  const published=!!revision&&location.origin==='https://lxy060807.github.io'&&!!window.crypto?.subtle;
  const first=performance.getEntriesByType('navigation')[0]?.responseStart||performance.now();
  let shellMs=0;
  // A 32 KiB header that has not even reached the body after 1.3 s
  // predicts > 8 s for the full document. Repair the terrain earlier on
  // those links, while leaving scarce aggregate bandwidth to the map.
  let lateBody=false;
  const ready=new Promise(resolve=>{window.wlShellReady=()=>{
    if(!shellMs)shellMs=performance.now()-first;
    resolve();
  }});
  const key='./mobile/'+stream[0], cacheName='westlake-ui-map-10';
  let archive,fromStore=false,landTimer,landController,closed=false,connected;
  const cdn=['testingcf','gcore'];
  const viewRevision='__WL_VIEW_REVISION__';
  const suffixRevision='__WL_SUFFIX_REVISION__';
  const isSuffix=file=>file===terrain[0]||file===sites[0];
  const bodyReady=new Promise(resolve=>{window.wlBodyReady=resolve});
  const [pointRevision,pointSize,pointHash]=__WL_DIRECTORY__;
  const points=['nearby-v3.bin',[['directory',pointSize,0,pointHash]]];
  const radio=navigator.connection?.downlink;
  const narrow=radio&&radio<1.3;

  async function accept(bytes,[name,count,length,digest,crc]){
    if(bytes.length!==count)throw Error('Incomplete map section');
    if(window.crypto?.subtle){
      const hash=await crypto.subtle.digest('SHA-256',bytes);
      if(btoa(String.fromCharCode(...new Uint8Array(hash)))!==digest)throw Error('Stale map section');
    }else verifyCRC(bytes,crc);
    if(name==='directory'||received.has(name))return;
    if(name==='intro'||name==='controls'){
      if(!window.wlPresentView)await bodyReady;
      if(!window.wlShellParsed)window.wlPresentView(name,unpack(bytes,length,false));
      return;
    }
    if(!window.wlDecoder)await ready;
    if(received.has(name))return;
    const result=unpack(bytes,length,name==='surface');
    if(name==='layout'&&!document.body)await ready;
    // Let the map module build its graph as soon as the DOM is complete.
    // The scene still awaits wlRequireLayout before measuring the stage.
    if(name==='app')await ready;
    if(!received.has(name))applySection(name,result);
  }
  function request(file,host,signal){
    const pin=file===points[0]?pointRevision:file===view[0]?viewRevision:isSuffix(file)?suffixRevision:revision;
    const path=host?'https://'+host+'.jsdelivr.net/gh/lxy060807/portfolio@'+pin+'/westlake-3d/mobile/'+file:'./mobile/'+file;
    // Keep search parameters, location, cookies and referrers off the mirrors.
    let pending;
    if(flight&&host===cdn[0]&&file===stream[0]){
      const {ctl,response}=flight;
      flight=null;
      signal.addEventListener('abort',()=>ctl.abort(),{once:true});
      pending=response;
    }else pending=fetch(path,{credentials:'omit',referrerPolicy:'no-referrer',
      mode:host?'cors':'same-origin',redirect:'error',signal,priority:'high'
    });
    return pending.then(async response=>{
      if(!response.ok)throw Error('Map source unavailable');
      const reader=response.body?.getReader?.();
      if(!reader)return {response,host};
      const first=await reader.read();
      if(first.done||!first.value?.length)throw Error('Missing first packet');
      return {reader,chunk:first.value,host};
    });
  }
  async function connect(file,ctl,routes){
    const host=routes.shift(),primary=new AbortController();
    ctl.signal.addEventListener('abort',()=>primary.abort(),{once:true});
    const pending=request(file,host,primary.signal);
    if(!routes.length||!Promise.any||navigator.connection?.saveData)return pending;
    // If no bytes at all have arrived, let the next connection try. The
    // first nonempty packet wins. Never wait for a whole duplicate file.
    let timer;
    const delay=file===points[0]?700:host?(file===stream[0]?(narrow?595:440):isSuffix(file)?850:1240):1770;
    try{
      const early=await Promise.race([pending,new Promise(resolve=>{timer=setTimeout(resolve,delay)})]);
      if(early)return early;
    }finally{clearTimeout(timer)}
    if(ctl.signal.aborted)throw Error('Map connection closed');
    const other=routes.shift(),secondary=new AbortController();
    ctl.signal.addEventListener('abort',()=>secondary.abort(),{once:true});
    const winner=await Promise.any([pending,request(file,other,secondary.signal)]);
    const original=winner.host===host;
    (original?secondary:primary).abort();
    // The unused source is still a fallback for a corrupt or broken stream.
    routes.unshift(original?other:host);
    return winner;
  }
  async function pull(group,routes,cached){
    const [file,parts]=group;
    const ctl=new AbortController();
    if(group!==stream&&group!==points)landController=ctl;
    let deadline,reader,complete=false;
    const reset=ms=>{clearTimeout(deadline);deadline=setTimeout(()=>ctl.abort(),ms)};
    try{
      // Reserve time for a complete same-origin retry when both external
      // endpoints are silent. This is a FIRST-packet limit only.
      reset(!published?5500:group===points?2400:!cached&&routes[0]&&routes.includes(null)?2700:4200);
      const source=cached?{response:cached,reader:cached.body?.getReader?.()}:await connect(file,ctl,routes);
      if(group===stream&&source.host)connected=source.host;
      if(!source.reader)reset(12000);
      const size=parts.reduce((n,p)=>n+p[1],0);
      reader=source.reader;
      const buffer=reader?new Uint8Array(size):new Uint8Array(await source.response.arrayBuffer());
      if(buffer.length!==size)throw Error('Wrong map size');
      if(source.chunk)buffer.set(source.chunk);
      let offset=0,used=reader?(source.chunk?.length||0):size,previous=0;
      const began=performance.now();
      for(const part of parts){
        const end=offset+part[1];
        while(used<end){
          reset(published?3800:5500);
          const {done,value}=await reader.read();
          if(done||value.length>size-used)throw Error('Partial map response');
          buffer.set(value,used);
          used+=value.length;
          const elapsed=performance.now()-began;
          if(group===stream&&!cached&&published&&!source.host&&routes.length&&used<110000&&
             elapsed>1150&&used<elapsed*43)throw Error('Map connection too slow');
          if(group===stream&&used-previous>=16384){
            previous=used;
            window.wlMapProgress?.(Math.round(12+64*used/size));
          }
        }
        if(reader&&end===size){
          reset(3500);
          const tail=await reader.read();
          if(!tail.done)throw Error('Unexpected map size');
        }
        clearTimeout(deadline);
        await accept(buffer.subarray(offset,end),part);
        offset=end;
      }
      complete=true;
      if(group===points)return buffer.buffer;
      if(cached)fromStore=true;
      else if(group===stream)archive=buffer;
    }finally{
      clearTimeout(deadline);
      if(reader){
        if(!complete)reader.cancel().catch(()=>{});
        reader.releaseLock();
      }
    }
  }
  async function loadStream(){
    // The stored response contains only the public sections, each
    // checked again before use. Private browsing may disable cache storage.
    try{
      if(!flight&&navigator.serviceWorker?.controller&&window.caches){
        const hit=await Promise.race([
          caches.open(cacheName).then(cache=>cache.match(key)),wait(300)
        ]);
        if(hit){
          try{return await pull(stream,null,hit)}
          catch{caches.open(cacheName).then(cache=>cache.delete(key)).catch(()=>{})}
        }
      }
    }catch{}
    // This script ends after about 8 KiB compressed. Use that passive
    // sample rather than delaying all users to make an extra speed test.
    // Pages may burst the first 16-64 KiB and then drop to a trickle.
    // On high-latency embedded visits, that burst is not evidence that
    // the origin can also deliver a half-megabyte second response.
    const slow=!!flight||performance.now()-first>171||
      (window.wlEmbedded&&first>__WL_APP_RTT__&&!navigator.connection?.saveData);
    const routes=!published?[null]:slow?[...cdn,null]:[null,...cdn];
    while(routes.length){
      if(navigator.onLine===false)await reconnect();
      try{return await pull(stream,routes)}
      catch{/* A verified earlier section stays valid across a retry. */}
    }
    // The original separate module and data files are a final local source.
  }
  // If the original document is far behind schedule or stops partway
  // through its embedded sections, repair it through a verified source.
  async function rescueLand(){
    if(closed||ranLayout&&settledHeight&&settledSites)return;
    // A complete response may still be in the parser's queue. Give it
    // one brief chance to finish without a redundant 120 KiB transfer.
    // A stopped parser must still be recoverable.
    const end=performance.getEntriesByType('navigation')[0]?.responseEnd;
    if(end>0 && performance.now()<end+1000){
      landTimer=setTimeout(rescueLand,Math.ceil(end+1000-performance.now()));
      return;
    }
    const elapsed=performance.now()-first;
    // Use the actual parse milestones. The shoreline precedes the layout
    // payload. A fast shell followed by total silence is also a stall.
    // Opening a second connection too eagerly competes with an in-flight
    // transfer. A verified stylesheet/height is a stronger signal than time.
    // A very late first byte leaves little time for a second stall in
    // the controls. Let a different connection repair that missing part.
    const behind=window.wlEmbedded&&first>1250&&!window.wlShellParsed;
    const due=behind?1620:!shellMs
      ? (lateBody?1300:window.__westlakeNightLoaderSync?3660:2410)
      : settledHeight ? Math.min(8170,shellMs*2.5+680)
      : ranLayout ? Math.min(7410,shellMs*2.18+710)
      : Math.min(6500,shellMs*1.94+690);
    // Include the first byte in the budget. Once CSS has arrived, at most
    // 49 KB remain. Avoid queueing those behind the full 120 KB fallback.
    const lateTail=suffixRevision&&ranLayout&&performance.now()>=5800;
    if(!lateTail&&elapsed<Math.max(lateBody||behind?1300:2150,due)){
      landTimer=setTimeout(rescueLand,200);
      return;
    }
    // On a severely limited origin use the other already-warmed connection,
    // so the small terrain recovery cannot queue behind the big map file.
    const preferOther=lateBody||behind?connected!==cdn[1]:connected===cdn[1];
    const routes=preferOther?[cdn[1],cdn[0],null]:[...cdn,null];
    while(routes.length&&!closed){
      if(ranLayout&&settledHeight&&settledSites)return;
      const group=viewRevision&&!window.wlShellParsed?view:
        suffixRevision&&ranLayout?(settledHeight?sites:terrain):land;
      try{return await pull(group,routes)}catch{}
    }
  }
  if(published)landTimer=setTimeout(()=>{
    lateBody=!document.body&&!narrow;
    rescueLand();
  },Math.max(0,first+1300-performance.now()));
  return {
    finished:loadStream(),
    // Never wait on the directory to show the map. If the visitor opens it,
    // reuse a verified local copy or the connection that delivered the map.
    async directory(){
      if(!published||!pointRevision||(!connected&&!window.wlEmbedded)||navigator.connection?.saveData)return;
      const url='./mobile/'+points[0];
      let cache;
      try{
        cache=await Promise.race([caches.open(cacheName),wait(120)]);
        const hit=cache&&await Promise.race([cache.match(url),wait(150)]);
        if(hit)return await pull(points,null,hit);
      }catch{cache?.delete(url).catch(()=>{})}
      const primary=connected||cdn[0];
      const routes=[primary,...cdn.filter(host=>host!==primary)];
      while(routes.length){
        try{
          const buffer=await pull(points,routes);
          if(cache)cache.put(url,new Response(buffer,{headers:{'Content-Type':'application/octet-stream'}})).catch(()=>{});
          return buffer;
        }catch{/* Keep the same-origin directory available as a last resort. */}
      }
    },
    finishDocument(){
      closed=true;
      clearTimeout(landTimer);
      landController?.abort();
      window.wlShellReady?.();
      delete window.wlShellReady;
      delete window.wlBodyReady;
    },
    async remember(){
      if(!window.caches)return false;
      try{
        const cache=await caches.open(cacheName);
        if(fromStore)return !!(await cache.match(key));
        if(!archive)return false;
        await cache.put(key,new Response(archive,{headers:{'Content-Type':'application/octet-stream'}}));
        return true;
      }finally{archive=null}
    }
  };
}

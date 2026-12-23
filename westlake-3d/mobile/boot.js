(() => {
  // The guide is part of the document. No secondary requests are necessary to use it.
  const compact = matchMedia('(max-width: 959px)').matches || window.Capacitor?.isNativePlatform?.();
  const inApp = /MicroMessenger|MQQBrowser|\bQQ\//i.test(navigator.userAgent);
  if (!window.WebGL2RenderingContext || !window.fetch || !window.AbortController) {
    window.wlNo3D = true;
    return;
  }
  window.wlEmbedded = inApp;
  // Measure segmented controls once their sheet and the final scene are present.
  if(compact)window.wlLayoutQueue = new Set();
  if (!Object.hasOwn) Object.hasOwn = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  if (!Array.prototype.at) Object.defineProperty(Array.prototype,'at',{value(i){return this[i < 0 ? i+this.length : i]},configurable:true});
  const pending = new Map();
  async function request(name,signal,priority='auto'){
    const response=await fetch('./'+name,{signal,priority});
    if(!response.ok)throw Error(name+' '+response.status);
    if(name.endsWith('.bin'))return response.arrayBuffer();
    return name.endsWith('.png')?response.blob():response.text();
  }
  // A single deadline per asset. Preserve a transfer that is making progress on a slow radio.
  // Only a failed group is eligible for a fallback, never race two copies of it.
  const load = async (name,priority) => {
    const ctl=new AbortController(), timeout=setTimeout(()=>ctl.abort(),45000);
    try{return await request(name,ctl.signal,priority)}
    finally{clearTimeout(timeout)}
  };
  const prime = name => pending.set(name,load(name).catch(()=>null));
  const archive = async (name) => {
    const data=await load(name);
    let offset=4+new DataView(data).getUint32(0,true);
    const manifest=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,offset-4)));
    const files=new Map();
    for(const [key,length] of manifest){
      const bytes=new Uint8Array(data,offset,length);
      files.set(key,key.endsWith('.bin')||key.endsWith('.json') ? bytes.slice().buffer :
        new Blob([bytes],{type:'image/webp'}));
      offset+=length;
    }
    if(offset!==data.byteLength)throw Error('Incomplete atlas archive');
    return files;
  };
  const detail='checkin-map-detail-a919c0bf41.json', skyline='westlake-horizon-ad3324f765.json';
  const heights='building-height-estimates-7d752a9403.json', outer='context-building-footprints-e787047efe.json';
  const city='building-footprints.json';
  if(compact)pending.set(detail,load(detail,'high').catch(()=>null));
  const land=load(compact?'mobile/land-v1.json':'checkin-layers-v1.json','auto')
    .then(JSON.parse).catch(()=>null);
  for(const key of compact?[skyline,heights]:[detail,skyline,heights])pending.set(key,land.then(layers=>layers?.[key]));
  const trees=['groves-v1.bin','groves-rim.bin','crowns-v1.png'];
  if(compact){
    const districts=archive('mobile/districts-v1.bin').catch(()=>null);
    for(const key of [city,outer])pending.set(key,districts.then(files=>files?.get(key)));
    const canopy=archive('mobile/canopy-v1.bin').catch(()=>null);
    for(const key of [...trees,'groves-mobile-v1.png'])
      pending.set('nature/'+key,canopy.then(files=>files?.get(key)));
    window.wlSurfaces=canopy.then(files=>{
      if(!files)return;
      const urls={};
      for(const [key,blob] of files)if(key.endsWith('.webp'))urls[key.slice(0,-5)]=URL.createObjectURL(blob);
      window.WESTLAKE_EMBEDDED_NATURE=urls;
    });
    if(window.Worker)try{
      const worker=new Worker('./atlas-city-worker-ZG73EHYC.js?v=districts1',{type:'module'});
      window.wlCityWorker=worker;
      worker.onerror=()=>{worker.terminate();window.wlCityWorker=null};
    }catch{}
  }else{
    pending.set(outer,land.then(layers=>layers?.[outer]));
    prime(city);
    for(const key of [...trees,'groves-v1.png','groves-rim.png'])prime('nature/'+key);
  }
  if(new URLSearchParams(location.search).get('view')!=='map'){
    prime('trip-network-packed-74b302b292.json');
    prime('checkin-spots-01c535c2b0.json');
  }
  window.wlTakeAsset=async (name,signal)=>{
    const job=pending.get(name);
    pending.delete(name);
    const data=await job;
    return data ?? (job?load(name):request(name,signal));
  };
  window.wlHasAsset=name=>pending.has(name);
})();

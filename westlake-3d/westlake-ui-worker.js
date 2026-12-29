// Only keep same-origin public map assets. Never cache location queries,
// submitted places, search results, third-party requests, or partial files.
const scope=new URL(self.registration.scope);
// The mobile HTML build reads this name for its verified map archive too.
const cacheName='westlake-ui-map-23';
const entry='app-mobile-v3.js?v=22';
const layout='checkin-layout-v1.css?v=17';
const recovery=[entry,layout,'mobile/scenery-v3.bin','mobile/westlake-boot-map-mobile.webp'];
const optional=['mobile/westlake-boot-mobile.webp','mobile/nearby-v3.bin','mobile/routes-v2.js',
  'atlas-season-worker-VDGS52CL.js','map-UPEJCTU7.js','westlake-contrast.css?v=7','westlake-contrast.js?v=5'];
const assets=new Set(['mobile/hubin-v2.js',...recovery,...optional,'westlake-icon-192.png','westlake-icon-512.png',
  'fonts/noto-sans-sc.woff2','fonts/noto-serif-sc.woff2','fonts/inter.woff2']);
const absolute=key=>new URL(key,scope).href;
const page=absolute('checkin.html');
const local=url=>url.origin===scope.origin&&url.pathname.startsWith(scope.pathname);

self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await self.clients.claim();
    const old=(await caches.keys()).filter(k=>/^westlake-ui-(?:v|map-)\d+$/.test(k)&&k!==cacheName);
    await Promise.all(old.map(k=>caches.delete(k)));
  })().catch(()=>{}));
});

async function valid(key,response){
  if(response?.status!==200||response.redirected||response.type==='opaque')return false;
  const type=response.headers.get('content-type')||'';
  if(key.endsWith('.bin')){
    const data=await response.clone().arrayBuffer();
    if(data.byteLength<16)return false;
    const view=new DataView(data);
    return view.getUint32(0,true)>0&&view.getUint32(4,true)>0&&
      view.getUint32(0,true)+view.getUint32(4,true)+8===data.byteLength;
  }
  if(key.endsWith('.webp'))return type.startsWith('image/webp');
  if(key===layout)return type.startsWith('text/css')&&(await response.clone().text()).includes('--wl-layout-ready: 10');
  if(key===entry){
    if(!/javascript/i.test(type))return false;
    const script=await response.clone().text();
    return script.includes('window.wlModuleStarted=true;')&&script.trimEnd().endsWith('/* wl-mobile-end */');
  }
  if(key.endsWith('.js'))return /javascript/i.test(type);
  return !type.startsWith('text/html');
}

// On the first visit registration follows the two full WebGL draws. Seed
// using only-if-cached so an empty WebView cache cannot duplicate traffic.
// A failed quota check must never change the network response.
async function seed(data){
  const cache=await caches.open(cacheName);
  async function copy(key){
    const target=absolute(key);
    if(await cache.match(target))return true;
    // A retry may be the only intact response in the HTTP cache.
    const candidates=key===entry||key===layout?[target,target+'&retry=1']:[target];
    for(const url of candidates){
      const response=await fetch(url,{cache:'only-if-cached',mode:'same-origin'}).catch(()=>null);
      if(!await valid(key,response).catch(()=>false))continue;
      await cache.put(target,response);
      return true;
    }
    return false;
  }
  await Promise.all(optional.map(key=>copy(key).catch(()=>false)));
  // The ready message follows a complete visible WebGL frame. A successful
  // fallback should not turn a damaged navigation into the offline copy.
  if(!data.source||!data.complete)return;
  const source=new URL(data.source);
  if(!local(source)||source.pathname!==new URL(page).pathname)return;
  const response=await fetch(source.href,{cache:'only-if-cached',mode:'same-origin'});
  if(response.status!==200||response.redirected)return;
  const html=await response.clone().text();
  if(!html.includes(entry)||!html.includes(layout)||!html.includes('<!-- /wl-stream -->')||
     !html.trimEnd().endsWith('</html>'))return;
  // One canonical offline copy, no deep links or user coordinates as keys.
  await cache.put(page,new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','X-Westlake-Entry':entry}}));
}
self.addEventListener('message',event=>{
  const data=event.data;
  if(data?.type!=='lake-ready'||data.entry!=='./'+entry||!event.source?.url)return;
  const sender=new URL(event.source.url);
  if(!local(sender)||sender.pathname!==new URL(page).pathname)return;
  event.waitUntil(seed(data).catch(()=>{}));
});

async function asset(request,key){
  const cache=await caches.open(cacheName).catch(()=>null);
  if(!cache)return fetch(request);
  const cached=await cache.match(request).catch(()=>null);
  if(cached&&request.cache!=='reload'&&request.cache!=='no-cache')return cached;
  try{
    const response=await fetch(request);
    if(!response.ok&&cached&&response.status>=500)return cached;
    if(await valid(key,response).catch(()=>false)){
      await cache.put(request,response.clone()).catch(()=>{});
    }
    return response;
  }catch(error){
    if(cached)return cached;
    throw error;
  }
}
async function navigate(request){
  // Always give a deployment the first opportunity to serve the new HTML.
  // Only the public mobile 3D entry has a complete offline asset set.
  const offline=caches.open(cacheName).then(c=>c.match(page)).catch(()=>null);
  const live=fetch(request).then(async response=>{
    const backup=await offline;
    if(!backup)return response;
    if(!response.ok)return backup;
    // A successful status only covers the headers. A stalled or truncated
    // body can still fail. Give the complete cached scene the same deadline.
    const text=await response.clone().text();
    return text.trimEnd().endsWith('</html>')?response:backup;
  });
  // The network can reject before a cold CacheStorage lookup completes.
  live.catch(()=>{});
  try{
    const cached=await offline;
    if(!cached)return await live;
    // An older visit must be able to update even if the compressed HTML
    // takes more than 950ms to arrive. Keep its complete offline scene
    // available if this attempt is interrupted.
    const deadline=cached.headers.get('X-Westlake-Entry')===entry?950:3200;
    let timer;
    try{
      return await Promise.race([live,new Promise(resolve=>{timer=setTimeout(()=>resolve(cached),deadline)})]);
    }finally{clearTimeout(timer)}
  }catch(error){
    const backup=await offline;
    if(backup)return backup;
    throw error;
  }
}
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||!local(url)||req.headers.has('range'))return;
  const key=url.pathname.slice(scope.pathname.length)+url.search;
  if(assets.has(key))event.respondWith(asset(req,key));
  else if(req.mode==='navigate'&&/Mobile|Android|iPad|iPhone|MicroMessenger|MQQBrowser/i.test(req.headers.get('user-agent')||self.navigator.userAgent)&&
    url.pathname===new URL(page).pathname&&
    (url.searchParams.get('view')==='map'||url.searchParams.get('v')==='origin-search')&&
    [...url.searchParams.keys()].every(k=>['v','view','nearby','from','isappinstalled','clicktime','enterid','sessionid','subscene','share_from','share_source','wx_header','platform','qq_from','src','scene'].includes(k)||k.startsWith('utm_'))){
    event.respondWith(navigate(req));
  }
});

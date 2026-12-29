// Use the same verified scene and theme with either copy of the interface.
// A stalled document must not hold the renderer or the GPU upload hostage.
function watchDelivery([stream,land,view]) {
  clearTimeout(window.wlFlightTimer);
  delete window.wlFlightTimer;
  const flight=window.wlFlight;
  delete window.wlFlight;
  if(!compact){flight?.render?.ctl.abort();flight?.scene?.ctl.abort();return}
  const revision='__WL_REVISION__';
  const published=!!revision&&location.origin==='https://lxy060807.github.io'&&!!window.crypto?.subtle;
  const first=performance.getEntriesByType('navigation')[0]?.responseStart||performance.now();
  // A blocking WebGL initialization (or a suspended in-app browser) can
  // queue both data and a timeout. Let queued reads run before starting
  // another download. On a real network stall use the original deadline.
  function networkTimer(callback,ms){
    let id,due,turns=0;
    function arm(delay){
      due=performance.now()+delay;
      id=setTimeout(check,delay);
    }
    function check(){
      const now=performance.now();
      if(turns++<2&&(now-due>140||now<graphicsSettling)){
        // On a long pause even the first two responses can arrive on
        // separate turns: decoding the renderer may hold the second
        // reader behind it. Give the queue up to one connection budget.
        arm(Math.max(320,Math.min(600,now-due),graphicsSettling-now));
      }else callback();
    }
    arm(ms);
    return ()=>clearTimeout(id);
  }
  let lateBody=false;
  const codec=new Promise(resolve=>{window.wlCodecReady=resolve});
  const ready=new Promise(resolve=>{window.wlShellReady=resolve});
  const key='./mobile/'+stream[0], cacheName='__WL_CACHE_NAME__';
  let archive,fromStore=false,viewTimer,viewController,closed=false,connected;
  const cdn=['gcore','testingcf'];
  let milestone=0,templateStage=-1;
  const bodyReady=new Promise(resolve=>{window.wlBodyReady=()=>{
    milestone=performance.now();
    resolve();
  }});
  const [pointRevision,pointSize,pointHash]=__WL_DIRECTORY__;
  const points=['nearby-v3.bin',[['directory',pointSize,0,pointHash]]];
  const [graphics,atlas]=__WL_SPLIT__.map(keys=>keys.map(name=>stream[1].find(p=>p[0]===name)));
  const core=['__WL_CLIENT__',graphics],districts=['__WL_DISTRICTS__',atlas];
  let startClient,baseReady;
  const total=stream[1].reduce((bytes,part)=>bytes+part[1],0);
  let coreBytes=0,districtBytes=0;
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
    if(!window.wlDecoder)await codec;
    if(received.has(name))return;
    const result=unpack(bytes,length,name==='surface');
    if((name==='layout'||name==='app')&&!window.wlShellParsed)await ready;
    if(name==='app'&&baseReady){
      await baseReady;
      // A failed renderer packet leaves the original standalone bundle
      // as the fallback. Don't run an entry with unresolved imports.
      if(!received.has('engine'))return;
    }
    if(!received.has(name))applySection(name,result);
  }
  // Only request ranges from the same origin. Some mobile proxies send
  // a fast first record and then trickle the rest of a large transfer.
  // Bound each fallback request and retain any verified section prefix.
  async function openParts(file,path,options,progress){
    const group=file===core[0]?core:districts;
    const bytes=group[1].reduce((s,p)=>s+p[1],0);
    const offset=progress?.verified||0;
    const optionsFor=(a,b)=>({...options,headers:{Range:'bytes='+a+'-'+(b-1)}});
    const valid=(response,a,b)=>response.status===206&&
      response.headers.get('Content-Range')==='bytes '+a+'-'+(b-1)+'/'+bytes;
    // Two adjacent ranges, cut on verified section boundaries. A third
    // competing range used to hold up the last ~60 KiB of the city.
    const border=group===core?graphics[0][1]+graphics[1][1]:atlas[0][1];
    const end=offset<border?border:bytes;
    const first=await fetch(path,optionsFor(offset,end));
    // The server may ignore Range. The ordinary full response is usable.
    if(first.status===200)return {response:first};
    if(!valid(first,offset,end)||!first.body?.getReader){
      first.body?.cancel().catch(()=>{});
      return {response:await fetch(path,options)};
    }
    // Don't request the suffix until the first range wins. If the
    // connection stalls, permit one retry at the last received byte.
    // Keep the original data private until every section hash passes.
    return {response:first,offset,limit:end,rest:()=>{
      progress.partial=true;
      if(end===bytes)return null;
      // Forward chunks as they arrive. Waiting for one promise for the
      // whole suffix would make a healthy slow stream look idle for 3.8 s,
      // discard verified progress and fetch the packet a second time.
      let at=end;
      const read=async (sink,retry)=>{
        const ctl=new AbortController();
        const stop=()=>ctl.abort();
        options.signal.addEventListener('abort',stop,{once:true});
        let timer,last=at,stalled=false;
        const watch=()=>{
          timer?.();
          if(!retry)timer=networkTimer(()=>{stalled=true;stop()},1800);
        };
        try{
          if(options.signal.aborted)throw Error('Closed map request');
          watch();
          const res=await fetch(path,{...optionsFor(at,bytes),signal:ctl.signal});
          if(!valid(res,at,bytes))throw Error('Missing map range');
          const reader=res.body?.getReader();
          if(!reader)throw Error('Missing map stream');
          while(at<bytes){
            const {value,done}=await reader.read();
            if(done||value.length>bytes-at)throw Error('Incomplete map range');
            sink.enqueue(value);
            at+=value.length;
            if(at-last>=8192){last=at;watch()}
          }
          if(!(await reader.read()).done)throw Error('Extra range bytes');
          sink.close();
        }catch(error){
          stop();
          if(stalled&&at<bytes&&!options.signal.aborted)return read(sink,true);
          throw error;
        }finally{
          timer?.();
          options.signal.removeEventListener('abort',stop);
        }
      };
      return new ReadableStream({start:sink=>read(sink,false)}).getReader();
    }};
  }
  function request(file,host,signal,progress){
    const pin=file===points[0]?pointRevision:revision;
    const path=host?'https://'+host+'.jsdelivr.net/gh/lxy060807/portfolio@'+pin+'/westlake-3d/mobile/'+file:'./mobile/'+file;
    // Keep search parameters, location, cookies and referrers off the mirrors.
    let pending;
    const early=(host===cdn[1]&&file===stream[0]||host===cdn[0]&&file===core[0])?'render':
      host===cdn[1]&&file===districts[0]?'scene':null;
    if(early&&flight?.[early]){
      const {ctl,response}=flight[early];
      flight[early]=null;
      signal.addEventListener('abort',()=>ctl.abort(),{once:true});
      pending=response.then(response=>({response}));
    }else{
      // Anonymous fetches can use a different socket pool than navigation.
      // Only the exact same-origin archive may share the page's connection.
      const options={credentials:!host&&flight?.reuse&&file===stream[0]?'same-origin':'omit',referrerPolicy:'no-referrer',
        mode:host?'cors':'same-origin',redirect:'error',signal,priority:'high'};
      pending=!host&&progress&&!progress.whole&&typeof ReadableStream==='function'?openParts(file,path,options,progress):
        fetch(path,options).then(response=>({response}));
    }
    return pending.then(async ({response,offset=0,limit,rest})=>{
      if(!response.ok)throw Error('Map source unavailable');
      const reader=response.body?.getReader?.();
      if(!reader)return {response,host};
      const first=await reader.read();
      if(first.done||!first.value?.length)throw Error('Missing first packet');
      // A CDN may flush only its gzip header or a small first record and
      // then go silent. Keep the other route available until useful bytes
      // arrive. Retain every byte of the winner for section verification.
      let chunk=first.value;
      const threshold=rest?Math.min(32768,Number(response.headers.get('Content-Length'))||32768):host?17408:8192;
      if((file===stream[0]||file===core[0]||file===districts[0])&&chunk.length<threshold){
        const chunks=[chunk];
        let size=chunk.length;
        while(size<threshold){
          const next=await reader.read();
          if(next.done){if(rest)break;throw Error('Partial map response')}
          chunks.push(next.value);
          size+=next.value.length;
        }
        chunk=new Uint8Array(size);
        let i=0;
        for(const part of chunks){chunk.set(part,i);i+=part.length}
      }
      return {reader,chunk,host,offset,limit,rest};
    });
  }
  async function connect(file,ctl,routes,progress){
    // Prefer the chosen source. Only race a second connection when the
    // first one has not delivered a usable packet. If both CDN routes
    // are silent, reuse the navigation origin before the first timeout.
    const host=routes.shift();
    if(!routes.length||!Promise.any||navigator.connection?.saveData)
      return request(file,host,ctl.signal,progress);
    const attempts=[];
    function start(route){
      const controller=new AbortController();
      ctl.signal.addEventListener('abort',()=>controller.abort(),{once:true});
      const pending=request(file,route,controller.signal,progress);
      attempts.push({route,controller,pending});
      return pending;
    }
    const map=file===stream[0]||file===core[0]||file===districts[0];
    // Count the time spent waiting for the parser against the initial
    // connection budget. Never let an idle renderer wait for a full
    // district transfer before an independent connection gets its turn.
    const firstTry=map&&host&&routes.length===2&&routes[1]===null;
    const lead=firstTry&&flight?performance.now()-flight.at:0;
    const constrained=firstTry&&(narrow||first>850);
    const allowance=file===points[0]?700:!host?1770:
      file===stream[0]?(narrow?595:440):
      file===core[0]?(constrained?240:525):file===districts[0]?(constrained?475:600):
      file===land[0]?850:1240;
    const delays=[Math.max(125,allowance-lead)];
    if(firstTry)delays.push(Math.max(340,(constrained?1340:1770)-lead-delays[0]));
    let pending=start(host);
    for(const delay of delays){
      let timer;
      try{
        const early=await Promise.race([pending,new Promise(resolve=>{timer=networkTimer(resolve,delay)})]);
        if(early)return use(early);
      }finally{timer?.()}
      if(ctl.signal.aborted)throw Error('Map connection closed');
      start(routes.shift());
      pending=Promise.any(attempts.map(a=>a.pending));
    }
    return use(await pending);
    function use(source){
      // Abort losers at the first usable packet. Retain their addresses
      // in case verification or transfer of the winning stream fails.
      const unused=[];
      for(const {route,controller} of attempts){
        if(route===source.host)continue;
        controller.abort();
        unused.push(route);
      }
      routes.unshift(...unused);
      return source;
    }
  }
  // A very slow first range can outlive the entire second one. Ask
  // Pages once for just the missing bytes when the measured rate puts
  // entry at risk. The original reader keeps running. The replacement
  // also goes through the same section size and SHA-256 checks.
  function guardReader(file,source,position,size,signal,progress){
    const input=source.reader;
    const segment=source.limit||size;
    const start=performance.now(),initial=position();
    let helper,stop,done=false,drainUntil=0;
    function cover(from){
      progress.covered=true;
      const ctl=new AbortController();
      stop=()=>ctl.abort();
      signal.addEventListener('abort',stop,{once:true});
      const headers={Range:'bytes='+from+'-'+(segment-1)};
      return fetch('./mobile/'+file,{credentials:'omit',referrerPolicy:'no-referrer',
        mode:'same-origin',redirect:'error',headers,signal:ctl.signal,priority:'high'}).then(async res=>{
        if(res.status!==206||res.headers.get('Content-Range')!=='bytes '+from+'-'+(segment-1)+'/'+size){
          stop();
          return null;
        }
        const bytes=new Uint8Array(await res.arrayBuffer());
        return bytes.length===segment-from?{bytes,from}:null;
      }).catch(()=>null).finally(()=>signal.removeEventListener('abort',stop));
    }
    const read=async()=>{
      if(done)return {done:true};
      const at=position();
      if(at>=segment){stop?.();return input.read()}
      const task=input.read();
      if(!helper){
        const elapsed=performance.now()-start,left=segment-at;
        if(progress.covered||left<16384||left>143360||elapsed<650)return task;
        const rate=(at-initial)/elapsed;
        const now=performance.now();
        // On a metered connection both halves and the document share a
        // single bandwidth limit. Only race the suffix if reads actually
        // go idle. A low per-stream average by itself is normal here.
        const behind=!narrow&&rate<38&&now>=4600&&now+left/Math.max(rate,1)>=8100;
        // Let already buffered reads drain after a busy compositor frame.
        // Share one short grace period across all chunks in a slow range.
        if(!behind)drainUntil=0;
        else if(!drainUntil)drainUntil=now+190;
        const budget=behind?drainUntil-now:Math.max(1150,5150-now);
        if(budget>0){
          let id;
          try{
            const chunk=await Promise.race([task,new Promise(r=>{id=networkTimer(r,budget)})]);
            if(chunk)return chunk;
          }finally{id?.()}
        }
        if(signal.aborted)return task;
        helper=cover(at);
      }
      const winner=await Promise.race([task,helper]);
      if(!winner){helper=null;return task}
      if(!winner.bytes)return winner;
      done=true;
      input.cancel().catch(()=>{});
      return {done:false,value:winner.bytes.subarray(at-winner.from)};
    };
    return read;
  }
  async function pull(group,routes,cached,progress){
    const [file,parts]=group;
    const ctl=new AbortController();
    if(group===view)viewController=ctl;
    let deadline,reader,complete=false;
    const reset=ms=>{deadline?.();deadline=networkTimer(()=>ctl.abort(),ms)};
    try{
      // Reserve time for a complete same-origin retry when both external
      // endpoints are silent. This is a FIRST-packet limit only.
      const map=group===stream||group===core||group===districts;
      reset(!published?5500:group===points?2400:!map&&!cached&&routes[0]&&routes.includes(null)?2700:4200);
      const source=cached?{response:cached,reader:cached.body?.getReader?.()}:await connect(file,ctl,routes,progress);
      if((group===stream||group===core)&&source.host)connected=source.host;
      if(!source.reader)reset(12000);
      const size=parts.reduce((n,p)=>n+p[1],0);
      reader=source.reader;
      const resume=source.offset||0;
      const buffer=resume?progress.buffer:reader?new Uint8Array(size):new Uint8Array(await source.response.arrayBuffer());
      if(buffer.length!==size)throw Error('Wrong map size');
      if(source.chunk)buffer.set(source.chunk,resume);
      let offset=0,used=reader?resume+(source.chunk?.length||0):size,previous=resume;
      const next=progress&&reader&&!navigator.connection?.saveData&&!progress.covered?
        guardReader(file,source,()=>used,size,ctl.signal,progress):()=>reader.read();
      const extra=source.rest?.();
      let firstDone=false;
      const readPacket=async()=>{
        if(!firstDone){
          const chunk=await next();
          if(!chunk.done||!extra)return chunk;
          firstDone=true;
        }
        return extra.read();
      };
      const began=performance.now();
      let surfaceError,repaired=false,slowAt=0,slowBytes=0;
      for(const part of parts){
        const end=offset+part[1];
        if(end<=resume){offset=end;continue}
        while(used<end){
          const earlyStall=map&&routes?.length&&used<65536;
          reset(earlyStall?1800:published?3800:5500);
          const {done,value}=await readPacket();
          if(done||value.length>size-used)throw Error('Partial map response');
          buffer.set(value,used);
          used+=value.length;
          const elapsed=performance.now()-began;
          if(group===stream&&!cached&&published&&!source.host&&routes.length&&used<110000&&
             elapsed>1150&&used<elapsed*43){
            // A WebView can pause reads to initialize its first frame. Do
            // not discard the transfer on the first callback afterwards:
            // check how fast the queued bytes are actually arriving.
            if(!slowAt){
              slowAt=elapsed;
              slowBytes=used;
            }else if(elapsed-slowAt>=240){
              if(used-slowBytes<(elapsed-slowAt)*43)throw Error('Map connection too slow');
              slowAt=0;
            }
          }else slowAt=0;
          if((group===stream||group===core||group===districts)&&used-previous>=16384){
            previous=used;
            if(group===core)coreBytes=Math.max(used,coreBytes);
            if(group===districts)districtBytes=Math.max(used,districtBytes);
            const bytes=group===stream?used:coreBytes+districtBytes;
            window.wlMapProgress?.(Math.round(12+64*bytes/total));
          }
        }
        if(reader&&end===size){
          reset(3500);
          const tail=await readPacket();
          if(!tail.done)throw Error('Unexpected map size');
        }
        deadline?.();
        try{await accept(buffer.subarray(offset,end),part)}
        catch(error){
          if((group===stream||group===core)&&part[0]==='layout'){
            // Repair just the damaged section, not the other six. Never
            // persist a corrupt original, even if the repair succeeded.
            repaired=true;
            if(!await repairTheme())ensureLayout();
          }else if(part[0]==='surface'){
            // Its known length lets us still verify the city that follows.
            surfaceError=error;
          }else throw error;
        }
        if(progress&&!surfaceError&&!repaired&&end<size&&end>(progress.verified||0)){
          progress.buffer=buffer;
          progress.verified=end;
        }
        // The scene only needs the engine and the height field to start.
        // Its layout and final drawing buffer are gated separately.
        if(group===core&&part[0]==='height')startClient();
        offset=end;
      }
      if(surfaceError)throw surfaceError;
      complete=true;
      if(group===points)return buffer.buffer;
      if(repaired){
        if(cached)caches.open(cacheName).then(cache=>cache.delete(key)).catch(()=>{});
        return;
      }
      if(group===core||group===districts)return buffer;
      if(cached)fromStore=true;
      else if(group===stream)archive=buffer;
    }finally{
      deadline?.();
      if(!complete)ctl.abort();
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
    // A slow TLS setup is distinct from a stalled transfer. The combined
    // archive keeps renderer-first order. connect() still races a mirror
    // on silence, and pull() verifies every section before applying it.
    if(published&&flight?.reuse)return download(stream,[null,cdn[1]]);
    // This script ends after about 8 KiB compressed. Use that passive
    // sample rather than delaying all users to make an extra speed test.
    // Pages may burst the first 16-64 KiB and then drop to a trickle.
    // On high-latency embedded visits, that burst is not evidence that
    // the origin can also deliver a half-megabyte second response.
    const slow=!!flight||performance.now()-first>171||
      (window.wlEmbedded&&first>__WL_APP_RTT__&&!navigator.connection?.saveData);
    // Stick to the file selected by the early request, even if the
    // connection estimate changes while the parser is receiving this script.
    const split=flight?.split??(window.wlEmbedded&&!(radio&&radio<__WL_SPLIT_MBPS__)&&!navigator.connection?.saveData);
    if(published&&slow&&split){
      // A single slow connection must not serialize renderer setup, UI
      // parsing and model transfer. Race only an unanswered first packet.
      // If one file fails, retry just that part on the other host.
      baseReady=new Promise(resolve=>{startClient=resolve});
      const [client,data]=await Promise.all([
        download(core,[...cdn,null]).finally(startClient),
        download(districts,[cdn[1],cdn[0],null])
      ]);
      if(client&&data){
        // Keep the regular packet order in CacheStorage for offline use.
        archive=new Uint8Array(total);
        let offset=0,left=0,right=0;
        for(const part of stream[1]){
          const size=part[1];
          if(graphics.includes(part)){
            archive.set(client.subarray(left,left+size),offset);
            left+=size;
          }else{
            archive.set(data.subarray(right,right+size),offset);
            right+=size;
          }
          offset+=size;
        }
      }
      return;
    }
    // The combined archive can hit gcore's package-size limit. Reuse the
    // early testingcf stream and keep the verified Pages copy as fallback.
    return download(stream,!published?[null]:slow?[cdn[1],null]:[null,cdn[1]]);
  }
  async function download(group,routes){
    const progress=published&&(group===core||group===districts)?{}:null;
    while(routes.length){
      if(navigator.onLine===false)await reconnect();
      try{return await pull(group,routes,null,progress)}
      catch{
        // A proxy can serve a range incorrectly or block subsequent
        // ranges. Fall back once to the original full response then.
        if(progress?.partial&&!routes.length&&!progress.whole){
          progress.whole=true;
          routes.push(null);
        }
      }
    }
    // The original separate module and data files are a final local source.
  }
  async function repairTheme(){
    const routes=published?[...cdn,null]:[null];
    while(routes.length&&!ranLayout){
      try{await pull(land,routes)}catch{/* Try the next checked copy. */}
    }
    return ranLayout;
  }
  // A stalled HTML parser can be replaced with just the two missing
  // template fragments. Their scripts run once, including on late arrival.
  async function rescueView(){
    if(closed||window.wlShellParsed)return;
    const end=performance.getEntriesByType('navigation')[0]?.responseEnd;
    if(end>0 && performance.now()<end+1000){
      viewTimer=networkTimer(rescueView,Math.ceil(end+1000-performance.now()));
      return;
    }
    const now=performance.now(),elapsed=now-first;
    // Read parser progress without layout. A silent fragment, even very
    // near the end of the page, otherwise keeps the entire map waiting.
    const controls=document.getElementById('wl-view-controls');
    const intro=document.getElementById('wl-view-intro');
    const stage=controls?1000+controls.content.childElementCount:
      intro?10+intro.content.childElementCount:milestone?1:0;
    if(stage>templateStage){
      if(templateStage>=0||(narrow&&controls))milestone=now;
      templateStage=stage;
    }
    const behind=window.wlEmbedded&&first>1250;
    // When the first byte itself took over a second, a silent HTML
    // parser must not wait for the city shaders to finish before fetching
    // the view. Leave an advancing document and data-saver sessions alone.
    const delayed=behind&&!narrow&&!navigator.connection?.saveData;
    const due=delayed?890:lateBody?1300:navigator.connection?.saveData?3660:2100;
    const active=!lateBody&&milestone&&now-milestone<(delayed?380:690)&&now<4190;
    // The illustrated controls arrive as two large, self-contained tags.
    // On split connections the HTML and both map sections share bandwidth.
    // Avoid requesting a second copy while those tags are still streaming.
    // A stopped body, an early stall or a finished map uses normal recovery.
    // A style or script can span many packets with no new DOM elements.
    // Count the arrival of the controls template as progress, even when
    // the very first probe happens inside that template. Leave bounded
    // recovery in place for a stopped parser or an unmoving transfer.
    const streamingUI=narrow&&controls&&milestone&&now-milestone<3500&&
      elapsed<6000&&coreBytes+districtBytes<total*.9;
    const receivingArt=controls&&!lateBody&&!delayed&&coreBytes&&districtBytes&&
      coreBytes+districtBytes<total*.8&&now<6250&&now-milestone<2650;
    if(active||streamingUI||receivingArt||elapsed<due){
      viewTimer=networkTimer(rescueView,180);
      return;
    }
    const preferOther=lateBody||behind?connected!==cdn[1]:connected===cdn[1];
    const routes=preferOther?[cdn[1],cdn[0],null]:[...cdn,null];
    while(routes.length&&!closed&&!window.wlShellParsed){
      try{return await pull(view,routes)}
      catch{/* Retry the missing interface on another connection. */}
    }
  }
  if(published){
    const probe=window.wlEmbedded&&first>1250&&!navigator.connection?.saveData?560:1300;
    viewTimer=networkTimer(()=>{
      lateBody=!document.body&&!narrow;
      rescueView();
    },Math.max(0,first+probe-performance.now()));
  }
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
      while(routes.length&&!discarded){
        try{
          const buffer=await pull(points,routes);
          if(cache)cache.put(url,new Response(buffer,{headers:{'Content-Type':'application/octet-stream'}})).catch(()=>{});
          return buffer;
        }catch{
          // Let an in-flight navigation retire this page before a failed
          // request starts a second CDN or a same-origin fallback.
          await wait(75);
        }
      }
    },
    finishDocument(){
      closed=true;
      viewTimer?.();
      viewController?.abort();
      window.wlShellReady?.();
      delete window.wlShellReady;
      delete window.wlCodecReady;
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

// A slow navigation can take hundreds of ms to reach the main boot script.
// Open each selected packet once before the slower body can block it.
// No separate speed probe, navigation, user data, or duplicate download.
(() => {
  const revision='__WL_REVISION__';
  if(!revision||location.origin!=='https://lxy060807.github.io'||
     !matchMedia('(max-width: 959px)').matches||!window.crypto?.subtle||
     !window.fetch||!window.AbortController||!window.WebGL2RenderingContext||
     navigator.connection?.saveData||navigator.serviceWorker?.controller)return;
  const nav=performance.getEntriesByType('navigation')[0];
  if(!nav?.responseStart)return;
  // A slow handshake can cost more than the entire map transfer. If the
  // navigation already opened a multiplexed connection, use it first.
  if(nav.connectEnd-nav.connectStart>800&&/^h[23]/.test(nav.nextHopProtocol)){
    window.wlFlight={reuse:true};
    return;
  }
  const embedded=/MicroMessenger|MQQBrowser|\bQQ\//i.test(navigator.userAgent);
  const rate=navigator.connection?.downlink;
  // On a constrained link the single stream puts the renderer first.
  const split=embedded&&!(rate&&rate<__WL_SPLIT_MBPS__);
  const packet=(host,file)=>{
    const ctl=new AbortController();
    const response=fetch('https://'+host+'.jsdelivr.net/gh/lxy060807/portfolio@'+revision+'/westlake-3d/mobile/'+file,{
      credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',redirect:'error',signal:ctl.signal,priority:'high'
    });
    response.catch(()=>{});
    return {ctl,response};
  };
  const start=()=>{
    window.wlFlight={
      split,at:performance.now(),
      render:packet(split?'gcore':'testingcf',split?'__WL_CLIENT__':'__WL_FILE__'),
      scene:split?packet('testingcf','__WL_DISTRICTS__'):null
    };
  };
  // Start TLS in the first HTML packet on high-latency in-app visits.
  // A fast response still gets the ordinary same-origin path.
  if(nav.responseStart>__WL_APP_RTT__&&embedded)start();
  else window.wlFlightTimer=setTimeout(start,Math.max(0,nav.responseStart+145-performance.now()));
})();

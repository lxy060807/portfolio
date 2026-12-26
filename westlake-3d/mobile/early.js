// A slow navigation can take hundreds of ms to reach the main boot script.
// Open its first request here only if the parser still has not reached it.
// No separate speed probe, navigation, user data, or duplicate download.
(() => {
  const revision='__WL_REVISION__';
  if(!revision||location.origin!=='https://lxy060807.github.io'||
     !matchMedia('(max-width: 959px)').matches||!window.crypto?.subtle||
     !window.fetch||!window.AbortController||!window.WebGL2RenderingContext||
     navigator.connection?.saveData||navigator.serviceWorker?.controller)return;
  const nav=performance.getEntriesByType('navigation')[0];
  if(!nav?.responseStart)return;
  const start=()=>{
    const ctl=new AbortController();
    const response=fetch('https://'+'testingcf'+'.jsdelivr.net/gh/lxy060807/portfolio@'+revision+'/westlake-3d/mobile/__WL_FILE__',{
      credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',redirect:'error',signal:ctl.signal,priority:'high'
    });
    response.catch(()=>{});
    window.wlFlight={ctl,response};
  };
  // Start TLS in the first HTML packet on high-latency in-app visits.
  // A fast response still gets the ordinary same-origin path.
  if(nav.responseStart>__WL_APP_RTT__&&/MicroMessenger|MQQBrowser|\bQQ\//i.test(navigator.userAgent))start();
  else window.wlFlightTimer=setTimeout(start,Math.max(0,nav.responseStart+145-performance.now()));
})();

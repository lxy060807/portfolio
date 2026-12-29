// One short pulse per intentional change. The map sends its own clicks
// from a touch release, so click.isTrusted alone would miss the nav tabs.
const wlFeedback=(()=>{
  const find=id=>document.getElementById(id);
  const key='westlake-touch-feedback';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let native, stored=null, last=-Infinity, armed=null;
  try{
    const host=window.Capacitor;
    if(host?.isPluginAvailable?.('Haptics')!==false)native=host?.Plugins?.Haptics;
  }catch{}
  const web=typeof navigator.vibrate==='function';
  if(!web && !native?.impact)return ()=>{};
  try{stored=localStorage.getItem(key)}catch{}
  const enabled=()=>stored===null?!reduce.matches:stored==='on';
  function pulse(kind='switch'){
    const now=performance.now();
    if(!Ot.matches||!enabled()||document.hidden||!window.__ready||now-last<125)return;
    last=now;
    const ms=kind==='confirm'?18:kind==='tick'?7:kind==='switch'?13:10;
    const fallback=()=>{
      if(!web || last!==now || performance.now()-now>160 || !enabled() || document.hidden)return;
      try{navigator.vibrate(ms)}catch{}
    };
    try{
      if(native?.impact){
        Promise.resolve(native.impact({style:kind==='confirm'?'MEDIUM':'LIGHT'})).catch(fallback);
      }else fallback();
    }catch{fallback()}
  }
  const toggle=document.createElement('button');
  toggle.id='wl-feedback';
  toggle.type='button';
  toggle.setAttribute('role','switch');
  toggle.innerHTML='<span>振动反馈</span><i aria-hidden="true"></i>';
  const sync=()=>toggle.setAttribute('aria-checked',String(enabled()));
  sync();
  reduce.addEventListener?.('change',sync);
  toggle.addEventListener('click',()=>{
    stored=enabled()?'off':'on';
    try{localStorage.setItem(key,stored)}catch{}
    sync();
    if(enabled())pulse('tap');
  });
  find('westlake-theme')?.closest('.wl-more-controls')?.after(toggle);

  // Read only the tapped control, never watch the map's per-frame changes.
  const buttons='.trip-choice, [data-wl-season-quick], #wl-drag-mode button, #view-perspective, #view-top, #view-sky, #westlake-time-pill, #mobile-layers';
  function state(node){
    // Inactive tabs have no aria-current attribute. The mode belongs to
    // the page and remains stable when the nav buttons refresh.
    if(node.hasAttribute('data-westlake-nav'))return document.body.classList.contains('lightscape-mode');
    if(node.matches(buttons))return node.getAttribute('aria-current') ||
      node.getAttribute('aria-pressed') || node.getAttribute('aria-expanded');
    if(node.matches('.dining-marker[data-place]'))return find('place-panel')?.hidden;
    if(node.matches('.wg-pin'))return !!find('wl-field-guide')?.open;
    if(node.matches('#lightscape-navigate,#lightscape-route-navigate'))return !!find('lightscape-navigation-dialog')?.open;
    if(node.matches('#wl-origin-action,#wl-route-origin,#wl-nav-origin,[data-navigation="start-row"],#lightscape-search-submit'))
      return find('lightscape-dock')?.hasAttribute('data-wl-origin-edit');
    return null;
  }
  find('spatial-layers')?.addEventListener('change',e=>{
    if(e.isTrusted&&e.target.matches('input[type=checkbox]'))pulse('tap');
  });
  window.addEventListener('pointerdown',e=>{
    armed=null;
    if(!e.isTrusted || e.pointerType!=='touch'||!e.isPrimary||!enabled()||!Ot.matches)return;
    const node=e.target.closest?.('[data-navigation="start-row"],button');
    if(!node||node.disabled||node===toggle)return;
    const before=state(node);
    if(before!=null)armed={node,before,id:e.pointerId,x:e.clientX,y:e.clientY};
  },{capture:true,passive:true});
  window.addEventListener('pointercancel',()=>{armed=null},{capture:true,passive:true});
  window.addEventListener('pointerup',e=>{
    const tap=armed;
    armed=null;
    if(!e.isTrusted||!tap||tap.id!==e.pointerId||Math.hypot(tap.x-e.clientX,tap.y-e.clientY)>10)return;
    const {node,before}=tap;
    const kind=node.id==='lightscape-search-submit'?'confirm':node.dataset.westlakeNav?'switch':'tap';
    requestAnimationFrame(()=>{
      if(node.isConnected && state(node)!==before)pulse(kind);
    });
  },{capture:true,passive:true});
  return pulse;
})();
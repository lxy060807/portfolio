// The page and the verified recovery response contain the same two fragments.
// Keep a single copy active, even if the original parser catches up much later.
(() => {
  if(window.wlLayoutQueue){
    // Prime only the ruler belonging to this control. The first finger
    // of a pinch can land on a place button, just before a second hit
    // test. Laying out hidden rulers there would delay both fingers.
    const rulers=new Map([
      ['[data-wl-season-quick]','wl-time-scrubber'],
      ['[data-westlake-nav="map"]','wl-pitch-scrubber'],
      ['#lightscape-recenter','wl-radar-overlay']
    ]);
    function primeGestures(event){
      for(const [selector,id] of rulers){
        if(!event.target.closest?.(selector))continue;
        const ruler=document.getElementById(id);
        if(!ruler)return;
        ruler.dataset.wlPrimed='1';
        rulers.delete(selector);
        if(!rulers.size)removeEventListener('pointerdown',primeGestures,true);
        return;
      }
    }
    addEventListener('pointerdown',primeGestures,{capture:true,passive:true});
  }
  // Start the driver during transfer, after allowing the poster to paint.
  if(window.wlPrepareGraphics)requestAnimationFrame(()=>setTimeout(()=>window.wlPrepareGraphics?.(),0));
  const anchor=document.currentScript;
  const shown=new Set();
  const tone=document.documentElement.dataset.loaderTone;
  const title=document.getElementById('wl-loader-title');
  if(title&&tone!=='day')title.textContent=tone==='dusk'?'暮色西湖':'夜游西湖';
  window.wlPresentView=(name,bytes)=>{
    const source=bytes?document.createElement('template'):document.getElementById('wl-view-'+name);
    if(!shown.has(name)){
      if(bytes)source.innerHTML=new TextDecoder().decode(bytes);
      // Each template is consumed once. Move its subtree without cloning it.
      const view=document.adoptNode(source.content);
      // The engine can finish before the markup. Mount the prewarmed
      // canvas itself, keeping its shader programs and the original labels.
      const canvas=window.wlBootCanvas;
      if(canvas&&name==='controls'){
        const original=view.querySelector('#scene');
        for(const {name,value} of original.attributes)canvas.setAttribute(name,value);
        original.replaceWith(canvas);
        delete window.wlBootCanvas;
      }
      // A template parsed from an HTML string has inert script elements.
      // Activate the same inline scripts in order for both delivery paths.
      for(const old of view.querySelectorAll('script:not([type])')){
        const script=document.createElement('script');
        if(old.id)script.id=old.id;
        script.textContent=old.textContent;
        old.replaceWith(script);
      }
      shown.add(name);
      anchor.before(view);
      if(name==='controls'){
        window.wlShellReady?.();
        // The original parser can still be stalled after this point.
        // Include the same final fallback as the ordinary module tag.
        if(bytes)window.wlImportMap().catch(window.wlLoadFailed);
      }
    }
    if(!bytes)source.remove();
  };
  window.wlBodyReady?.();
})();

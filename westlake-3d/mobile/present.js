// The page and the verified recovery response contain the same two fragments.
// Keep a single copy active, even if the original parser catches up much later.
(() => {
  const anchor=document.currentScript;
  const shown=new Set();
  window.wlPresentView=(name,bytes)=>{
    const source=bytes?document.createElement('template'):document.getElementById('wl-view-'+name);
    if(!shown.has(name)){
      if(bytes)source.innerHTML=new TextDecoder().decode(bytes);
      const view=document.importNode(source.content,true);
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
      if(bytes&&name==='controls')window.wlShellReady?.();
    }
    if(!bytes)source.remove();
  };
  window.wlBodyReady?.();
})();

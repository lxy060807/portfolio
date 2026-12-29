// Compiled into the phone entry, beside the shared OrbitControls instance.
// Only select the native one-finger mapping. Pinch, tap, mouse and the
// long-press magnifier stay on the original canvas and pointer handlers.
const wlDragMode = (() => {
  const tools = be('#mobile-map-tools');
  const group = document.createElement('div');
  group.id = 'wl-drag-mode';
  group.setAttribute('role','group');
  group.setAttribute('aria-label','单指拖动方式');
  const hint = document.createElement('span');
  hint.id = 'wl-drag-hint';
  hint.setAttribute('role','status');
  group.append(hint);
  let orbit = false, timeout;
  const modes = [
    ['pan','平移','M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3'],
    ['orbit','旋转','M4.5 8C3 9 2 10.4 2 12c0 3.3 4.5 6 10 6s10-2.7 10-6-4.5-6-10-6H8m3-3L8 6l3 3M9 15l3 3-3 3']
  ];
  const buttons = modes.map(([key,label,path])=>{
    const button=document.createElement('button');
    button.type='button';
    button.dataset.drag=key;
    button.setAttribute('aria-label','单指'+label);
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg><span>'+label+'</span>';
    button.addEventListener('click',()=>{
      orbit=key==='orbit';
      Nl();
      clearTimeout(timeout);
      hint.textContent='单指'+label+' · 双指缩放';
      timeout=setTimeout(()=>{hint.textContent=''},2200);
    });
    group.append(button);
    return button;
  });
  tools.append(group);
  Ot.addEventListener('change',Nl);
  return (nearby,isMap,flat)=>{
    const enabled=Ot.matches && isMap && !nearby && !flat && ot.dataset.view!=='sky';
    group.hidden=!enabled;
    if(!enabled) {
      orbit=false;
      hint.textContent='';
      return;
    }
    buttons[0].setAttribute('aria-pressed',String(!orbit));
    buttons[1].setAttribute('aria-pressed',String(orbit));
    Ce.touches.ONE=orbit?Pi.ROTATE:Pi.PAN;
    Ln.setAttribute('aria-label','西湖三维地图。单指'+(orbit?'旋转':'平移')+'，双指缩放。可在地图工具切换平移和旋转。');
  };
})();

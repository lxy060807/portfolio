// This controller lives inside the map's existing nearby planner. Use that
// planner's one origin, rollback snapshot and place search for all entries.
const wlOriginEdit = (() => {
  const nav = p('navigation-dialog');
  const row = nav.querySelector('[data-navigation="start-row"]');
  const pen = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5.5 4 4M4 20l4.7-1.2L21 6.5a2 2 0 0 0 0-2.8l-.7-.7a2 2 0 0 0-2.8 0L5.2 15.3 4 20ZM13 20h7"/></svg>';
  function action(id,text,parent) {
    const button = document.createElement('button');
    button.type='button';
    button.id=id;
    button.innerHTML=pen+'<span>'+text+'</span>';
    button.setAttribute('aria-controls','lightscape-settings-fields');
    button.addEventListener('click',()=>start(button));
    parent.append(button);
    return button;
  }
  const nearby=action('wl-origin-action','改起点',p('detail-toggle').parentElement);
  const change=action('wl-nav-origin','更改',row.querySelector('dt'));
  // Make the place name itself tappable, with one keyboard focus target.
  row.addEventListener('click',event=>{
    if(!change.contains(event.target))start(change);
  });
  const center=document.createElement('button');
  center.type='button';
  center.id='wl-use-center';
  center.hidden=true;
  center.textContent='选准星处';
  center.addEventListener('click',()=>{
    if(!Cn)return;
    const box=p('origin-crosshair').getBoundingClientRect();
    if(box.width)M1(box.left+box.width/2,box.top+box.height/2);
  });
  v.after(center);
  const destination=document.createElement('span');
  destination.id='wl-origin-destination';
  oe.before(destination);
  let edit=null, held=null;
  function sync(){
    const label='更改起点，当前为'+C.selectedOptions[0].textContent;
    nearby.setAttribute('aria-label',label);
    change.setAttribute('aria-label',label);
  }
  function start(button){
    if(!Yt || !vt.matches || En || !pn)return;
    const fromDialog=button===change;
    const detail=Zt || fromDialog || !f.hasAttribute('data-spot-collapsed');
    const spot=detail?Ie?.spot:null;
    const mode=fromDialog?nav.querySelector('input:checked')?.value:null;
    if(fromDialog)nav.close();
    // Pin → photo → destination opens catalogue mode. Its sheet style
    // hides the settings; suspend only that style while keeping the tour.
    if(lt)f.removeAttribute('data-catalogue');
    edit={button,mode,spot,route:Zt,folded:f.hasAttribute('data-westlake-route-min'),caption:oe.textContent};
    so(true);
    f.setAttribute('data-wl-origin-edit','');
    destination.textContent=spot?'去 '+spot.name.replace(/\s*·\s*花景$/,''):'';
    destination.title=destination.textContent;
    oe.textContent=spot?(Zt?'更新路线':'确认起点'):'从这里出发';
    p('origin-search-open').focus({preventScroll:true});
  }
  function finish(commit) {
    if(!edit)return;
    const state=edit;
    edit=null;
    f.removeAttribute('data-wl-origin-edit');
    if(lt && Yt)f.setAttribute('data-catalogue','');
    oe.textContent=state.caption;
    // Do not reopen after leaving Nearby. Closing the old dialog and
    // opening it again from the saved place rebuilds every provider URL.
    if(state.button===change)queueMicrotask(()=>{
      if(!Yt||En||nav.open||Ie?.spot?.id!==state.spot?.id)return;
      p(Zt?'route-navigate':'navigate').click();
      const option=nav.querySelector('input[value="'+state.mode+'"]');
      if(option && !option.checked){
        option.checked=true;
        option.dispatchEvent(new Event('change',{bubbles:true}));
      }
      change.focus({preventScroll:true});
    });
    else if(commit)queueMicrotask(()=>{
      if(Yt&&!En)state.button.focus({preventScroll:true});
    });
  }
  function apply(){
    if(!edit)return false;
    if(Cn){Xn('请先在地图上选好起点，或取消选点。');return true}
    if(Ha){Xn('正在定位，也可以搜索地点或在地图选点。');return true}
    const {spot,route,folded}=edit;
    // The original "find nearby" button deliberately clears the destination
    // when the center moves. Editing a route must keep that destination.
    held=spot?.id??null;
    if(spot)Pt=spot.id;
    else {Pt=null;An=false;Yo=null;Qn=null;ii=0;Zn().scrollTop=0}
    bs=mn().join(',');
    oi=null;
    zn=true;
    if(et.value==='direct')Uo='direct';
    f.setAttribute('data-searched','');
    so(false,true);
    if(!spot){
      Lo(false);
      to(false);
      h(mn(),ko());
    }
    As();
    if(spot && Ie?.spot?.id===spot.id){
      if(route && Ie.walk){
        Lo(true);
        f.toggleAttribute('data-westlake-route-min',folded);
        y(Ie.walk.coordinates);
      }else{
        m(spot.coordinates,1,spot.id);
      }
    }
    return true;
  }
  function holds(){
    return held!=null && held===Pt && !lt && !f.hasAttribute('data-spot-collapsed');
  }
  function resolve(spot,date,minute){
    // A chosen destination may now be outside the filtered nearby list.
    // Compute its route separately; keep the list radius and count truthful.
    let reach=ho;
    if(ln && spot.routeAnchor && !reach?.routes.has(spot.id)){
      // The longest preset journeys can cross the whole lake. These
      // extra edges are never drawn as part of the user's nearby radius.
      reach=ln.checkinReach(mn(),16000,[{id:spot.id,coordinates:spot.routeAnchor}],Jn);
    }
    const plan=Ys(spot,reach,date,minute,Wn);
    plan.metres=$o(mn(),spot.coordinates)*1000;
    return plan;
  }
  f.addEventListener('click',event=>{
    const trigger=event.target.closest('#wl-route-origin');
    if(trigger)start(trigger);
  });
  document.getElementById('westlake-origin-pill').addEventListener('click',event=>{
    if(vt.matches && Yt && !En && Ie?.spot && (Zt||!f.hasAttribute('data-spot-collapsed'))){
      event.stopImmediatePropagation();
      start(event.currentTarget);
    }
  },true);
  return {apply,finish,holds,resolve,sync,picking(value){center.hidden=!value},release(){held=null}};
})();

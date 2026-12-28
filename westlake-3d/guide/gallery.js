// Lightweight reader shared by the native search and tools dialogs.
(() => {
  'use strict';
  const book=window.wlPhotoGuide;
  if(!book)return;
  const get=id=>document.getElementById(id);
  const make=(tag,cls,value)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(value!=null)el.textContent=value;
    if(tag==='button')el.type='button';
    return el;
  };
  const icon=(path,extra='')=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/>'+extra+'</svg>';
  const landscape=icon('M4 17l5-6 4 4 2-2 5 5M8 20h8a5 5 0 0 0 5-5V9a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v6a5 5 0 0 0 5 5Z','<circle cx="15.5" cy="8.5" r="1.5"/>');
  const closeIcon=icon('m6 6 12 12M18 6 6 18');
  const leftIcon=icon('m14.5 5-7 7 7 7');
  const rightIcon=icon('m9.5 5 7 7-7 7');
  const searchIcon=icon('m17 17 4 4','<circle cx="10.5" cy="10.5" r="7"/>');
  const pin=icon('M19 10q0 4-7 11Q5 14 5 10a7 7 0 1 1 14 0Z','<circle cx="12" cy="10" r="2.4"/>');
  const link=(a,to)=>{if(to){a.href=to;a.target='_blank';a.rel='noopener noreferrer'}else a.removeAttribute('href')};
  const matches=(p,q)=>q.split(/\s+/).every(part=>p.index.includes(book.normalize(part)));
  let sheet,grid,detail,filter='all',field,searchRow,searchBtn,returnTo,sequence=[],current=-1,lastCard,fromMenu,heading,trail,seasonNav;
  let observer,loadingFull,revision=0,fromPin=false;
  // Detached images keep downloading in some WebViews. Release pending
  // requests when a season is replaced or the user moves to another photo.
  function stopPhotos(container){
    for(const img of container.querySelectorAll('img[src]')){
      if(!img.complete)img.removeAttribute('src');
    }
  }
  function stopDetail(){
    if(loadingFull){
      loadingFull.onload=loadingFull.onerror=null;
      loadingFull.removeAttribute('src');loadingFull=null;
    }
    stopPhotos(detail);detail.replaceChildren();
  }
  const chapters={...book.labels,unknown:'未明'};
  const pages=book.places.flatMap(p=>p.items.map(item=>({p,item}))).sort((a,b)=>a.item.order-b.item.order);
  function card(cover,first,chapter){
    const b=make('button','wg-print'+(chapter?' wg-main':''));
    const frame=make('span','wg-paper');
    const img=make('img');
    img.alt=cover.alt;img.width=cover.width;img.height=cover.height;
    img.decoding='async';img.draggable=false;
    img.fetchPriority=first?'high':'low';img.dataset.path=cover.preview;
    img.addEventListener('error',()=>{
      const src=img.getAttribute('src');
      if(!src)return;
      if(src===cover.preview)img.src=cover.thumb;
      else if(src!==cover.src)img.src=cover.src;
      else {img.hidden=true;frame.prepend(make('small','wg-unavailable','照片未载入'))}
    });
    frame.append(img);
    // Only the first viewport gets thumbnails. Opening the reader loads one full photo.
    if(observer)observer.observe(img);
    else {img.loading=first?'eager':'lazy';img.src=cover.preview}
    if(chapter&&!field.value.trim()){
      frame.append(make('span','wg-chapter',chapters[cover.bucket]));
    }
    const title=make('span','wg-print-name',chapter?cover.location:cover.name);
    b.dataset.wgPhoto=String(cover.n);
    b.append(frame,title);
    b.append(make('span',chapter?'wg-lead':'wg-place',chapter?cover.name:cover.location));
    b.addEventListener('click',()=>{lastCard=b;show(sequence.findIndex(x=>x.item===cover))});
    return b;
  }
  function render(){
    observer?.disconnect();stopPhotos(grid);
    const q=field.value.trim();
    sequence=pages.filter(({item})=>(filter==='all'||item.bucket===filter)&&(!q||matches(item,q)));
    if(q){
      const term=book.normalize(q);
      const score=({item,p})=>[item.location,p.title,item.name].some(x=>book.normalize(x)===term)?2:
        book.normalize(item.location+item.name).includes(term)?1:0;
      sequence.sort((a,b)=>score(b)-score(a));
    }
    const rows=document.createDocumentFragment();
    sequence.forEach(({item},i)=>rows.append(card(item,i===0,
      i===0||(!q&&item.bucket!==sequence[i-1].item.bucket))));
    trail.textContent=sequence.length+' 张';
    if(!sequence.length){
      const empty=make('div','wg-empty','没有匹配的实拍');
      const clear=make('button','wg-clear','看全部照片');
      clear.onclick=()=>{field.value='';choose('all')};
      empty.append(clear);rows.append(empty);
    }
    grid.replaceChildren(rows);grid.scrollTop=0;
  }
  function choose(key){
    filter=key;
    for(const b of seasonNav.children)b.setAttribute('aria-pressed',String(b.dataset.wgSeason===filter));
    render();
  }
  function unzoom(){
    const viewed=sequence[current]?.item;
    stopDetail();
    current=-1;revision++;
    sheet.removeAttribute('data-reading');
    grid.hidden=false;detail.hidden=true;seasonNav.hidden=false;searchBtn.hidden=false;
    searchRow.hidden=searchBtn.getAttribute('aria-expanded')!=='true';
    heading.textContent='实拍图鉴';
    trail.textContent=sequence.length+' 张';
    if(viewed){
      lastCard=grid.querySelector('[data-wg-photo="'+viewed.n+'"]');
      lastCard?.scrollIntoView({block:'nearest'});
      for(const img of grid.querySelectorAll('img[data-path]:not([src])')){
        if(observer)observer.observe(img);else img.src=img.dataset.path;
      }
    }
    lastCard?.focus({preventScroll:true});
  }
  const back=()=>current>=0&&!fromPin?unzoom():sheet.close();
  function show(index){
    if(index<0||index>=sequence.length)return;
    if(current<0){observer?.disconnect();stopPhotos(grid)}
    stopDetail();current=index;
    const pass=++revision;
    const {item,p}=sequence[index];
    sheet.setAttribute('data-reading','');
    detail.hidden=false;grid.hidden=seasonNav.hidden=searchRow.hidden=searchBtn.hidden=true;
    heading.textContent=fromPin?'此处实拍':'实拍图鉴';
    trail.textContent=(index+1)+' / '+sequence.length;
    const frame=make('div','wg-frame');
    frame.style.setProperty('--wg-bg','url("'+item.preview+'")');
    const original=make('a','wg-original');
    original.setAttribute('aria-label','查看完整尺寸图片');
    link(original,item.src);
    const shot=make('img');
    shot.alt=item.alt;shot.width=item.width;shot.height=item.height;shot.draggable=false;
    shot.decoding='async';
    shot.fetchPriority='high';shot.src=item.preview;
    shot.onerror=()=>{if(shot.getAttribute('src')===item.preview)shot.src=item.thumb};
    original.append(shot);
    const zoom=loadingFull=new Image();
    zoom.fetchPriority='high';
    zoom.onload=()=>{if(revision===pass){loadingFull=null;shot.src=item.src}};
    zoom.onerror=()=>{if(revision===pass){
      loadingFull=null;frame.append(make('span','wg-unavailable','原图未载入，轻点重试'));
    }};
    zoom.src=item.src;
    frame.append(original);
    for(const dir of [-1,1]){
      const b=make('button','wg-step');
      b.dataset.step=String(dir);
      b.setAttribute('aria-label',dir<0?'上一张':'下一张');
      b.innerHTML=dir<0?leftIcon:rightIcon;
      b.disabled=!sequence[index+dir];
      b.onclick=()=>show(index+dir);
      frame.append(b);
    }
    let start;
    original.addEventListener('touchstart',e=>{
      const t=e.touches[0];start=e.touches.length===1?[t.clientX,t.clientY]:null;
    },{passive:true});
    original.addEventListener('touchend',e=>{
      if(!start||e.touches.length)return;
      const t=e.changedTouches[0],dx=t.clientX-start[0],dy=t.clientY-start[1];
      if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.5){
        if(e.cancelable)e.preventDefault();
        show(index+(dx>0?-1:1));
      }
      start=null;
    },{passive:false});
    const info=make('div','wg-info');
    const row=make('div','wg-caption'),author=make('a','wg-by',item.credit+(item.source?' ↗':''));
    link(author,item.source);
    if(item.source)author.setAttribute('aria-label','查看原文 · '+item.credit);
    else author.title='来源 · '+item.license;
    row.append(make('span','wg-take',item.name),author);
    const title=make('h3','',item.location);
    const note=make('p','wg-note',item.note);
    const meta=make('div','wg-meta');
    if(item.seasonText){
      const label=make('span','wg-tag',item.seasonText);
      label.title=item.why;meta.append(label);
    }
    if(item.reference){
      const a=make('a','wg-source',item.refLabel+' ↗');
      link(a,item.reference);meta.append(a);
    }
    info.append(row,title,note);
    if(item.tip||item.access){
      const hint=make('p','wg-hint',item.tip||item.access);
      hint.hidden=true;hint.id='wg-tip';
      const toggle=make('button','wg-advice',item.accessLabel||'取景建议');
      toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',hint.id);
      toggle.onclick=()=>{
        hint.hidden=!hint.hidden;toggle.setAttribute('aria-expanded',String(!hint.hidden));
        if(!hint.hidden)hint.scrollIntoView({block:'nearest'});
      };
      meta.append(toggle);info.append(meta,hint);
    }else if(meta.childElementCount)info.append(meta);
    const action=make('div','wg-action');
    const up=make('button','wg-back',fromPin?'全部实拍':'返回图鉴');
    up.onclick=()=>{
      if(fromPin){
        const active=sequence[current].item;
        fromPin=false;field.value='';searchBtn.setAttribute('aria-expanded','false');
        choose('all');
        current=sequence.findIndex(x=>x.item===active);
      }
      unzoom();
    };
    action.append(up);
    if(p.id){
      const locate=make('button','wg-locate');
      locate.innerHTML=pin+'<span>'+(item.aerial?'查看航拍地标':item.area?'查看参照点':'在地图查看')+'</span>';
      locate.addEventListener('click',()=>openMap(p,item,locate));
      action.append(locate);
    }else if(p.mode==='external'){
      const a=make('a','wg-locate','查看周边地图 ↗');
      link(a,book.mapURL(p.ref));action.append(a);
    }else{
      action.append(make('span','wg-pending','位置待核'));
    }
    const strip=make('div','wg-strip');
    if(sequence.length>1&&item.width>item.height&&matchMedia('(min-height:710px)').matches){
      const start=Math.max(0,Math.min(index-2,sequence.length-5));
      for(let i=start;i<Math.min(sequence.length,start+5);i++){
        const photo=sequence[i].item,preview=make('button','wg-mini');
        preview.setAttribute('aria-current',String(i===index));
        preview.setAttribute('aria-label',photo.caption);
        preview.onclick=()=>show(i);
        const img=make('img');
        img.alt='';img.fetchPriority='low';img.src=photo.preview;img.draggable=false;
        img.onerror=()=>{if(img.getAttribute('src')===photo.preview)img.src=photo.thumb};
        preview.append(img);strip.append(preview);
      }
    }
    detail.replaceChildren(frame,strip,info,action);
    detail.scrollTop=0;
    detail.focus({preventScroll:true});
  }
  async function openMap(p,item,btn){
    const pass=revision,bridge=window.__wlContrastBridge;
    if(!bridge?.openGuide){btn.querySelector('span').textContent='地图准备中，请重试';return}
    btn.disabled=true;btn.querySelector('span').textContent='正在定位…';
    try {
      const shot=detail.querySelector('.wg-original img');
      book.useDisplayedImage(item,shot?.complete&&shot.naturalWidth?shot.getAttribute('src'):item.preview);
      const displayed=await bridge.openGuide(p.id,item.n);
      if(revision!==pass)return;
      if(!displayed||bridge.getActiveSpot()?.id!==p.id)throw Error('Unavailable spot');
      if(returnTo?.open){
        // Rows can be reused on the next search. Restore their lazy sources
        // after closing the underlying dialog so no detached row stays blank.
        returnTo.close();resumeDirectory();
      }
      sheet.close();
    }catch{
      book.focus(null);
      btn.disabled=false;btn.querySelector('span').textContent='重试定位';
    }
  }
  function build(){
    sheet=make('dialog');sheet.id='wl-field-guide';sheet.setAttribute('aria-labelledby','wg-title');
    const head=make('div','wg-head');
    heading=make('h2',null,'实拍图鉴');heading.id='wg-title';heading.tabIndex=-1;
    trail=make('span','wg-total');trail.setAttribute('aria-live','polite');
    searchBtn=make('button','wg-tool');searchBtn.innerHTML=searchIcon;
    searchBtn.setAttribute('aria-label','搜索图鉴');searchBtn.setAttribute('aria-expanded','false');
    const exit=make('button','wg-tool wg-exit');
    exit.setAttribute('aria-label','关闭实拍图鉴');exit.innerHTML=closeIcon;exit.onclick=()=>sheet.close();
    head.append(heading,trail,searchBtn,exit);
    seasonNav=make('div','wg-seasons');
    seasonNav.setAttribute('role','group');seasonNav.setAttribute('aria-label','按季节看实拍');
    for(const [id,value] of Object.entries({all:'全部',...chapters})){
      const b=make('button','',value);
      if(id==='unknown')b.setAttribute('aria-label','季节未明');
      b.dataset.wgSeason=id;b.onclick=()=>choose(id);seasonNav.append(b);
    }
    searchRow=make('div','wg-search');field=make('input');field.type='search';
    field.setAttribute('aria-label','搜索实拍地点或景物');field.placeholder='搜地点、景物或作者';
    field.autocomplete='off';field.oninput=render;field.enterKeyHint='done';
    field.onkeydown=e=>{if(e.key==='Enter')field.blur()};
    searchRow.append(field);searchRow.hidden=true;
    searchBtn.onclick=()=>{
      searchRow.hidden=!searchRow.hidden;
      searchBtn.setAttribute('aria-expanded',String(!searchRow.hidden));
      if(searchRow.hidden){field.value='';render()}else field.focus();
    };
    grid=make('div','wg-grid');
    detail=make('section','wg-detail');detail.tabIndex=-1;detail.hidden=true;
    if('IntersectionObserver' in window)observer=new IntersectionObserver(entries=>{
      if(grid.hidden||!sheet.open)return;
      for(const {target,isIntersecting} of entries)if(isIntersecting&&target.isConnected){
        observer.unobserve(target);target.src=target.dataset.path;
      }
    },{root:grid,rootMargin:'72px 0px'});
    sheet.append(head,seasonNav,searchRow,grid,detail);
    sheet.addEventListener('cancel',e=>{if(current>=0&&!fromPin){e.preventDefault();unzoom()}});
    sheet.addEventListener('keydown',e=>{
      if(current<0||!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();show(current+(e.key==='ArrowLeft'?-1:1));
    });
    sheet.addEventListener('click',e=>{
      if(e.target!==sheet)return;
      const r=sheet.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)back();
    });
    sheet.addEventListener('close',()=>{
      revision++;observer?.disconnect();stopPhotos(grid);grid.replaceChildren();stopDetail();
      if(returnTo?.open&&fromMenu?.isConnected){
        resumeDirectory();fromMenu.focus({preventScroll:true});
      }
      returnTo=fromMenu=null;current=-1;fromPin=false;
    });
    document.body.append(sheet);
  }
  // The map search dialog remains underneath the gallery. Stop just the
  // unfinished row images while it is covered and restore them on return.
  function resumeDirectory(){
    for(const img of returnTo?.querySelectorAll('img.checkin-list-cover[data-wg-paused]')||[]){
      if(!img.hasAttribute('src'))img.src=img.dataset.thumb||img.dataset.wgPaused;
      delete img.dataset.wgPaused;
    }
  }
  // Open just the photographs at this point. The full reader remains one tap away.
  book.openPin=(trigger,id,n)=>{
    if(!sheet)build();
    if(sheet.open||!id)return;
    const local=pages.filter(x=>x.p.id===id);
    const index=local.findIndex(x=>x.item.n===n);
    if(index<0)return;
    lastCard=null;returnTo=null;fromMenu=trigger;fromPin=true;
    sequence=local;sheet.showModal();show(index);
  };
  function open(trigger,query=''){
    if(!sheet)build();
    if(sheet.open)return;
    lastCard=null;fromMenu=trigger;returnTo=trigger?.closest('dialog');
    if(returnTo?.id==='checkin-directory'){
      for(const img of returnTo.querySelectorAll('img.checkin-list-cover[src]')){
        if(!img.complete){
          img.dataset.wgPaused=img.getAttribute('src');
          img.removeAttribute('src');
        }
      }
    }
    field.value=query;searchBtn.setAttribute('aria-expanded',String(!!query));
    unzoom();sheet.showModal();heading.focus({preventScroll:true});choose('all');
  }
  function init(){
    const query=get('checkin-directory-query');
    // Extend text search with photographs that cannot be plotted. Never feed
    // a placeholder coordinate into the route planner or the renderer.
    book.supplement=(list,q,status,count)=>{
      if(!q.trim())return;
      let extra=0;
      for(const g of book.places){
        if(g.id)continue;
        const match=g.items.find(item=>matches(item,q));
        if(!match)continue;
        const row=make('li','wg-found'),b=make('button'),image=make('img','checkin-list-cover');
        b.dataset.wgMatch=String(match.n);
        image.alt='';image.loading='lazy';image.fetchPriority='low';
        image.src=match.preview;image.width=62;image.height=46;
        const caption=g.mode==='external'?'周边延伸 · 查看实拍':'位置待核 · 查看实拍';
        b.append(image,make('strong','',g.title),make('small','',caption),make('span'));
        b.onclick=()=>{
          open(b,q);lastCard=grid.querySelector('[data-wg-photo="'+match.n+'"]');
          show(sequence.findIndex(x=>x.item===match));
        };
        row.append(b);list.append(row);extra++;
      }
      if(extra){
        list.removeAttribute('data-unmatched');
        status.textContent=(count?count+' 处 · ':'')+extra+' 组图鉴';
      }
    };
    for(const titleId of ['checkin-directory-title','westlake-more-title']){
      const title=get(titleId);
      if(!title||title.parentNode.querySelector('.wg-entry'))continue;
      const b=make('button','wg-entry');
      b.innerHTML=landscape+'<span>实拍图鉴</span>';
      b.setAttribute('aria-haspopup','dialog');
      const directory=titleId==='checkin-directory-title';
      b.setAttribute('aria-label','实拍图鉴');
      const q=()=>directory?query?.value?.trim()||'':'';
      const found=()=>q()&&pages.some(({item})=>matches(item,q()));
      b.onclick=e=>{e.stopPropagation();open(b,found()?q():'')};
      if(directory){
        const label=()=>{b.lastChild.textContent=found()?'看实拍':'实拍图鉴';b.setAttribute('aria-label',found()?'查看匹配的实拍图鉴':'实拍图鉴')};
        query?.addEventListener('input',label);
        title.closest('dialog')?.addEventListener('click',()=>requestAnimationFrame(label));
      }
      title.after(b);
    }
    // The app clock and walking durations are still useful. Never carry an
    // older photo's inferred shooting window onto a photograph from this guide.
    const fig=get('lightscape-photo'),body=get('lightscape-spot-body');
    if(fig&&body){
      const line=make('p','wg-location');line.hidden=true;
      // In compact mode the distance moves into the pager row. Notes must
      // follow it so its negative margin never overlaps the guide caption.
      const travel=get('lightscape-spot-time');
      if(travel)travel.after(line);
      else get('lightscape-spot-title')?.parentElement.after(line);
      fig.addEventListener('wl:gallery-update',event=>{
        const {photos,index}=event.detail;
        const item=photos[index];
        const visible=!!item?.guide;
        body.toggleAttribute('data-wg-photo',visible);
        line.hidden=!visible;
        line.textContent=visible?item.note:'';
      });
      window.addEventListener('wl:spot-peek',event=>{
        const x=event.detail.photos?.[0];
        body.toggleAttribute('data-wg-photo',!!x?.guide);
        line.hidden=!x?.guide;
        line.textContent=x?.guide?x.note:'';
      });
    }
    const param=new URLSearchParams(location.search).get('guide');
    // Public links keep the photo identity even when the reading order changes.
    const direct=/^photo-(\d{1,3})$/.exec(param||'');
    if(param==='1'||direct){
      // Warm only the requested photograph before the first map frame.
      const lead=direct?pages.find(x=>x.item.n===Number(direct[1])):pages[0];
      if(lead){
        const pre=make('link');pre.as='image';pre.rel='preload';pre.href=lead.item.preview;
        pre.fetchPriority='low';document.head.append(pre);
      }
      const loader=get('loader');
      const ready=()=>{
        if(!window.__wlContrastBridge||!window.__ready||(loader&&!loader.hidden))return;
        clearInterval(wait);open(null);
        if(direct){
          const index=sequence.findIndex(entry=>entry.item.n===Number(direct[1]));
          if(index>=0)show(index);
        }
      };
      const wait=setInterval(ready,150);ready();
      window.addEventListener('pagehide',()=>clearInterval(wait),{once:true});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();

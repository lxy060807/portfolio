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
  const visits=book.visits;
  const calendar=icon('M7 3v4M17 3v4M3 9h18M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3ZM7 16l3-3 4 4 2-2 2 2','<circle cx="16.5" cy="12.5" r="1.25" fill="currentColor" stroke="none"/>');
  const viewTopics=[
    ['全部',()=>true],
    ['雨景',item=>item.weather==='雨景'],
    ['荷花',item=>['lotus','buds','summer','mist'].includes(visits.of(item).ref)],
    ['春花',item=>['cherry','peach','plum','tulip','peony'].includes(visits.of(item).ref)],
    ['秋色',item=>item.bucket==='autumn'],
    ['冬雪',item=>item.weather==='雪景']
  ];
  let planning=false,period=null,topic=0,timeButton,topicNav,rangeRow,picker;
  const activePeriod=()=>visits.valid(period);
  const matches=(p,q)=>q.split(/\s+/).every(part=>{
    const term=book.normalize(part);
    return p.index.includes(term)||visits.words(p).includes(term);
  });
  let photoButton,photoTools,photoNote,chooseFile,upload,matchIds=null,matchPass=0,dateMode=false,listed=null;
  function clearPhoto(){
    matchPass++;matchIds=null;
    photoTools.hidden=true;chooseFile.disabled=false;upload.value='';
    photoButton.setAttribute('aria-expanded','false');
  }
  function buildPhotoTools(){
    photoButton=make('button','wg-discover');
    photoButton.innerHTML=landscape+'<span>以图找景</span>';
    photoButton.setAttribute('aria-label','以图找景');
    photoButton.setAttribute('aria-controls','wg-upload');
    photoButton.setAttribute('aria-expanded','false');
    photoTools=make('div','wg-photo-tools');photoTools.id='wg-upload';photoTools.hidden=true;
    photoNote=make('span','wg-import-note');
    photoNote.setAttribute('aria-live','polite');
    chooseFile=make('button','wg-import','选照片');
    upload=make('input');upload.type='file';upload.accept='image/*';upload.hidden=true;
    upload.setAttribute('aria-label','选择一张实景照片或截图');
    chooseFile.onclick=()=>upload.click();
    const done=make('button','wg-cancel-photo');
    done.innerHTML=closeIcon;done.setAttribute('aria-label','退出以图找景');
    done.onclick=()=>{clearPhoto();dateMode=activePeriod();choose('all');photoButton.focus({preventScroll:true})};
    photoButton.onclick=()=>{
      if(!photoTools.hidden){done.click();return}
      dateMode=false;resetQuery();topic=0;choose('all');
      photoTools.hidden=false;photoButton.setAttribute('aria-expanded','true');
      photoNote.textContent='选择风景照或视频截图。仅在本机比对，不上传。';
      chooseFile.textContent='选照片';
    };
    upload.onchange=async()=>{
      const file=upload.files?.[0];upload.value='';
      if(!file)return;
      const token=++matchPass;
      chooseFile.disabled=true;
      photoNote.textContent='正在比对图鉴里的色调和构图…';
      // No matching code, index, image or file picker is needed at map boot.
      let timer;
      try{
        const referenceIds=new Set(pages.filter(x=>visits.of(x.item).kind==='seasonal').map(x=>x.item.n));
        const lookup=import(new URL('./guide/similar.js?v=1',document.baseURI).href).then(m=>m.fromFile(file,referenceIds));
        const ids=await Promise.race([lookup,new Promise((_,fail)=>{
          timer=setTimeout(()=>fail(Error('timeout')),12000);
        })]);
        if(token!==matchPass)return;
        matchIds=ids.length?ids:null;
        photoNote.textContent=matchIds?'仅按色调和构图比对。点最像的实拍看时节。':'没有找到相似实景，试试清晰的风景照，或按景色浏览。';
      }catch(error){
        if(token!==matchPass)return;
        matchIds=null;
        photoNote.textContent=error.message==='format'?'读不出这张图片，换张截图试试。':'比对暂时不可用，请重试或按景色浏览。';
      }finally{
        clearTimeout(timer);
        if(token===matchPass){
          chooseFile.disabled=false;chooseFile.textContent='换一张';
          if(current<0)render();
        }
      }
    };
    photoTools.append(upload,photoNote,chooseFile,done);
    return photoButton;
  }
  function setPeriod(value){
    period=value;
    const when=get('wg-when');
    if(when){
      when.lastChild.textContent=activePeriod()?visits.label(period):'几月去';
      when.setAttribute('aria-label',activePeriod()?'几月去，已选'+visits.label(period):'几月去');
      when.classList.toggle('wg-selected',activePeriod());
    }
    book.pins?.setPeriod?.(period);
  }
  // Month and third of a month only. No calendar access or year-specific forecasts.
  function buildPicker(){
    const box=make('dialog','wg-picker');
    box.setAttribute('aria-labelledby','wg-picker-title');
    const head=make('div','wg-choice-top');
    const title=make('h3','', '打算什么时候去？');title.id='wg-picker-title';
    const close=make('button','wg-tool wg-exit');
    close.innerHTML=closeIcon;close.setAttribute('aria-label','取消选择');
    close.onclick=()=>box.close();
    head.append(title,close);
    const months=make('div','wg-months'),parts=make('div','wg-parts');
    for(const [el,name] of [[months,'月份'],[parts,'上中下旬']]){
      el.setAttribute('role','group');el.setAttribute('aria-label',name);
    }
    const summary=make('p','wg-summary');summary.setAttribute('aria-live','polite');
    const action=make('div','wg-action');
    const reset=make('button','wg-back'),apply=make('button','wg-locate');
    let draft,today;
    function update(value){
      draft=value;
      reset.textContent=activePeriod()?'清除日期':draft===today?'取消':'回到本旬';
      Array.from(months.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Math.floor(draft/3))));
      Array.from(parts.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===draft%3)));
      const item=sequence[current]?.item;
      const date=visits.label(draft);
      if(item){
        const v=visits.of(item);
        const hint=visits.contains(v,draft)&&v.condition?' · '+v.condition:'';
        summary.textContent=date+' · '+visits.compare(item,draft)+hint;
      }else{
        const picks=pages.filter(x=>visits.contains(visits.of(x.item),draft)).sort((a,b)=>visits.order(a,b,draft));
        const names=[...new Set(picks.filter(x=>visits.group(x.item)<2).map(x=>visits.of(x.item).subject))].slice(0,2);
        summary.textContent=names.length?'往年可看 · '+names.join('、'):'这段时间先看同季实拍，具体旬期未核实';
      }
      if(!item&&visits.localTip(draft))summary.textContent='想去满觉陇寻桂，先查当年花讯';
      if(!item&&matchIds)summary.textContent='选好日期，对照每张实拍的观赏条件。';
      apply.textContent=item||matchIds?'对照'+date:'看'+date+'的景';
    }
    for(let i=0;i<12;i++){
      const b=make('button','',i+1+'月');b.dataset.wgMonth=i+1;
      b.onclick=()=>update(i*3+draft%3);
      months.append(b);
    }
    ['上旬','中旬','下旬'].forEach((text,i)=>{
      const b=make('button','',text);b.dataset.wgPart=i;
      b.append(make('small','',['1–10 日','11–20 日','21 日至月底'][i]));
      b.onclick=()=>update(Math.floor(draft/3)*3+i);parts.append(b);
    });
    function commit(value){
      box.close();
      setPeriod(value);
      if(current<0){
        if(matchIds){
          render();
        }else{
          dateMode=activePeriod();
          clearPhoto();resetQuery();topic=0;choose('all');
        }
      }else{
        refreshDate();
        const before=detail.querySelector('.wg-visit');
        const after=timing(sequence[current].item);
        before.replaceWith(after);
        after.scrollIntoView({block:'nearest'});
      }
    }
    reset.onclick=()=>activePeriod()?commit(null):draft===today?box.close():update(today);
    apply.onclick=()=>commit(draft);
    action.append(reset,apply);
    box.append(head,months,parts,summary,action);
    box.addEventListener('keydown',e=>e.stopPropagation());
    box.addEventListener('cancel',e=>e.stopPropagation());
    box.addEventListener('click',e=>{
      e.stopPropagation();
      if(e.target===box){
        const r=box.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
      }
    });
    sheet.append(box);
    return {box,open(){
      today=visits.current();update(activePeriod()?period:today);
      box.showModal();
      months.children[Math.floor(draft/3)].focus({preventScroll:true});
    }};
  }
  function refreshDate(){
    const chosen=activePeriod();
    const text=chosen?visits.label(period):'选出行日';
    timeButton.lastChild.textContent=text;
    timeButton.setAttribute('aria-label',chosen?'修改出行日期，已选'+text:'选出行日期');
    timeButton.classList.toggle('wg-chosen',chosen);
    photoButton.hidden=current>=0||!planning||!!matchIds;
    trail.hidden=!photoButton.hidden;
    searchBtn.hidden=current>=0||!!matchIds;
    if(current>=0){
      rangeRow.hidden=topicNav.hidden=seasonNav.hidden=true;
      return;
    }
    sheet.toggleAttribute('data-dated',dateMode);
    rangeRow.hidden=!dateMode;
    topicNav.hidden=dateMode||!planning||!!matchIds;
    seasonNav.hidden=dateMode||planning;
    heading.textContent=matchIds?'相似实拍':dateMode?'这时看什么':planning?'几月去':'实拍图鉴';
    for(const [i,el] of Array.from(topicNav.children).entries())el.setAttribute('aria-pressed',String(i===topic));
  }
  function resetQuery(){
    field.value='';searchRow.hidden=true;searchBtn.setAttribute('aria-expanded','false');
  }
  function listForPeriod(){
    fromPin=false;
    clearPhoto();dateMode=activePeriod();planning=true;topic=0;filter='all';lastCard=null;
    resetQuery();
    // This list has a different order from the pin or the original search.
    unzoom(true);choose('all');heading.focus({preventScroll:true});
  }
  function timing(item){
    const v=visits.of(item);
    const section=make('section','wg-visit');
    section.setAttribute('aria-label','出行参考');
    const head=make('div','wg-when-row');
    const time=make('strong','wg-best',v.span);
    const basis=make(v.url?'a':'span','wg-basis',v.url?'往年参考 ↗':
      v.kind==='unknown'?'月份未注明':item.inferred?'据画面推测':'仅按原文季节');
    if(v.url){link(basis,v.url);basis.setAttribute('aria-label','查看'+v.subject+'的往年参考资料')}
    head.append(time,basis);section.append(head);
    if(v.kind==='seasonal'){
      const band=make('div','wg-band');
      band.setAttribute('aria-hidden','true');
      for(let m=0;m<12;m++){
        const tick=make('span','wg-tick');
        for(let part=0;part<3;part++){
          const i=3*m+part;
          const dot=make('i',visits.contains(v,i)?'wg-lit':'');
          if(period===i)dot.classList.add('wg-mark');
          tick.append(dot);
        }
        tick.append(make('small','',String(m+1)));band.append(tick);
      }
      section.append(band);
    }
    const hint=make('p','wg-why',v.tip);
    section.append(hint);
    if(activePeriod()){
      const compare=make('button','wg-compare');
      const verdict=make('span','',visits.label(period)+' · '+visits.compare(item,period));
      compare.classList.toggle('wg-miss',!visits.contains(v,period));
      const option=visits.contains(v,period)?null:pages
        .filter(x=>visits.group(x.item)===0&&visits.contains(visits.of(x.item),period))
        .sort((a,b)=>visits.order(a,b,period))[0];
      if(option&&navigator.connection?.saveData!==true){
        // Only warm the tiny thumbnail linked by the visible alternative.
        const preview=new Image();preview.fetchPriority='low';preview.src=option.item.preview;
      }
      const other=option&&visits.of(option.item).subject;
      const alt=make('strong','',other&&other.length<=4?'看'+other:'看同期风景');
      if(other)alt.setAttribute('aria-label','看同期风景，推荐'+other);
      compare.append(verdict,alt);compare.onclick=listForPeriod;
      section.append(compare);
    }
    return section;
  }
  let sheet,grid,detail,filter='all',field,searchRow,searchBtn,returnTo,sequence=[],current=-1,lastCard,fromMenu,heading,trail,seasonNav;
  let observer,moreObserver,more,loadingFull,revision=0,fromPin=false;
  let mounted=0,extendList=null;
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
    img.fetchPriority=first?'high':'low';
    img.dataset.path=matchIds&&cover.width>2*cover.height?cover.thumb:cover.preview;
    if(first&&chapter&&(planning||dateMode)&&navigator.connection?.saveData!==true){
      // Decode the same small preview that a shared link preloads. Keep
      // it visible while fetching the larger cover after the first paint.
      img.addEventListener('load',()=>{
        if(img.getAttribute('src')!==cover.preview)return;
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
          if(!img.isConnected||!sheet.open||grid.hidden)return;
          img.dataset.shown='1';img.fetchPriority='low';img.src=cover.thumb;
        }));
      },{once:true});
    }
    img.addEventListener('error',()=>{
      const src=img.getAttribute('src');
      if(!src)return;
      if(src===cover.preview)img.src=cover.thumb;
      else if(src===cover.thumb&&img.dataset.path===cover.preview&&img.dataset.shown){
        img.dataset.shown='';img.src=cover.preview;
      }else if(src!==cover.src)img.src=cover.src;
      else {img.hidden=true;frame.prepend(make('small','wg-unavailable','照片未载入'))}
    });
    frame.append(img);
    // Only the first viewport gets thumbnails. Opening the reader loads one full photo.
    if(first&&chapter&&(planning||dateMode))img.src=img.dataset.path;
    else if(observer)observer.observe(img);
    else {img.loading=first?'eager':'lazy';img.src=img.dataset.path}
    const v=visits.of(cover);
    if(chapter&&!field.value.trim()&&!planning&&!dateMode){
      frame.append(make('span','wg-chapter',chapters[cover.bucket]));
    }
    if(planning||dateMode){
      const brief=v.kind==='broad'?cover.seasonText:v.caption;
      const text=dateMode&&v.frame?'看构图':brief+(v.condition&&v.kind!=='weather'?' · '+v.condition:'');
      if(chapter)b.classList.add('wg-timed');
      const stamp=make('span','wg-window',text);
      if(matchIds&&activePeriod()&&v.kind!=='unknown')stamp.append(make('small','wg-against',visits.compare(cover,period)));
      frame.append(stamp);
    }
    const title=make('span','wg-print-name',chapter?cover.location:cover.name);
    b.dataset.wgPhoto=String(cover.n);
    b.append(frame,title);
    b.append(make('span',chapter?'wg-lead':'wg-place',chapter?cover.name:cover.location));
    b.addEventListener('click',()=>{lastCard=b;show(sequence.findIndex(x=>x.item===cover))});
    return b;
  }
  function render(){
    observer?.disconnect();moreObserver?.disconnect();stopPhotos(grid);
    grid.scrollTop=0;mounted=0;extendList=null;
    const q=field.value.trim();
    const dated=dateMode;
    listed=dated?period:null;
    const matchDate=item=>visits.contains(visits.of(item),period);
    const planned=planning||dated;
    refreshDate();
    let subset=pages.filter(({item})=>!q||matches(item,q));
    if(matchIds){
      sequence=matchIds.map(n=>pages.find(x=>x.item.n===n)).filter(Boolean);
    }else if(dated){
      sequence=subset.filter(({item})=>matchDate(item));
      if(sequence.filter(x=>visits.group(x.item)<3).length<5&&!q){
        sequence.push(...subset.filter(x=>visits.of(x.item).frame));
      }
    }else{
      sequence=subset.filter(({item})=>planning?viewTopics[topic][1](item):filter==='all'||item.bucket===filter);
    }
    if(planned&&!matchIds)sequence.sort((a,b)=>visits.order(a,b,period));
    if(q&&!dated){
      const term=book.normalize(q);
      const score=({item,p})=>[item.location,p.title,item.name].some(x=>book.normalize(x)===term)?2:
        book.normalize(item.location+item.name).includes(term)?1:0;
      sequence.sort((a,b)=>score(b)-score(a));
    }
    const rows=document.createDocumentFragment();
    const tip=dated&&!q&&visits.localTip(period);
    if(tip){
      const note=make('div','wg-local-tip');note.setAttribute('role','note');
      const a=make('a','','往年花讯 ↗');link(a,tip.url);
      note.append(make('strong','',tip.title),a,make('p','',tip.text));rows.append(note);
    }
    let group=-1;
    const headings=['往年观赏期内','还要看天气或现场安排','同季实拍 · 仅供参考','遇到降雪再去','不靠花期的构图 · 月份未明'];
    // Keep the full ordering for search and swipes, but only lay out the
    // next few rows. Paging a long way in the reader can skip many batches.
    const batch=matchMedia('(max-width:700px)').matches?11:16;
    extendList=(until=mounted+batch)=>{
      if(mounted>=sequence.length)return;
      moreObserver?.disconnect();more.remove();
      const end=Math.min(sequence.length,until);
      for(;mounted<end;mounted++){
        const i=mounted,item=sequence[i].item;
        if(dated){
          const next=visits.group(item);
          if(group!==next&&(i||next>0))rows.append(make('h3','wg-category',headings[next]));
          group=next;
        }
        const hero=i===0?(!matchIds||sequence.length===1):!planned&&!q&&item.bucket!==sequence[i-1].item.bucket;
        rows.append(card(item,i===0,hero));
      }
      if(mounted<sequence.length)rows.append(more);
      grid.append(rows);
      if(more.isConnected)moreObserver?.observe(more);
    };
    grid.replaceChildren();
    trail.textContent=sequence.length+' 张';
    if(!sequence.length){
      const empty=make('div','wg-empty',dated?'这个时节暂无匹配的实拍':'没有匹配的实拍');
      const clear=make('button','wg-clear',dated?'看同期其他实拍':'看全部照片');
      clear.onclick=()=>{resetQuery();topic=0;choose('all')};
      empty.append(clear);rows.append(empty);
    }
    if(sequence.length)extendList();else grid.append(rows);
  }
  function choose(key){
    filter=key;
    for(const b of seasonNav.children)b.setAttribute('aria-pressed',String(b.dataset.wgSeason===filter));
    render();
  }
  function unzoom(fresh=false){
    const viewed=fresh?null:sequence[current]?.item;
    stopDetail();
    current=-1;revision++;
    sheet.removeAttribute('data-reading');
    grid.hidden=false;detail.hidden=true;seasonNav.hidden=false;searchBtn.hidden=false;
    searchRow.hidden=searchBtn.getAttribute('aria-expanded')!=='true';
    refreshDate();
    trail.textContent=sequence.length+' 张';
    if(viewed){
      const index=sequence.findIndex(x=>x.item===viewed);
      if(index>=mounted)extendList?.(index+1);
      if(more.isConnected)moreObserver?.observe(more);
      lastCard=grid.querySelector('[data-wg-photo="'+viewed.n+'"]');
      lastCard?.scrollIntoView({block:'nearest'});
      for(const img of grid.querySelectorAll('img[data-path]:not([src])')){
        if(observer)observer.observe(img);else img.src=img.dataset.path;
      }
    }
    lastCard?.focus({preventScroll:true});
  }
  const backToList=()=>dateMode&&listed!==period?listForPeriod():unzoom();
  const back=()=>current>=0&&!fromPin?backToList():sheet.close();
  function show(index){
    if(index<0||index>=sequence.length)return;
    if(current<0){
      if(chooseFile.disabled)clearPhoto();
      observer?.disconnect();moreObserver?.disconnect();stopPhotos(grid);
    }
    stopDetail();current=index;
    const pass=++revision;
    const {item,p}=sequence[index];
    sheet.setAttribute('data-reading','');
    detail.hidden=false;grid.hidden=seasonNav.hidden=searchRow.hidden=searchBtn.hidden=true;
    heading.textContent=fromPin?'此处实拍':'实拍图鉴';
    refreshDate();
    trail.textContent=(index+1)+' / '+sequence.length;
    const frame=make('div','wg-frame');
    if(item.width>item.height*2.65)frame.classList.add('wg-wide');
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
    if(frame.classList.contains('wg-wide')){
      const fit=make('button','wg-fit','看全图');
      fit.setAttribute('aria-pressed','false');
      fit.onclick=()=>{
        const entire=frame.classList.toggle('wg-entire');
        fit.setAttribute('aria-pressed',String(entire));fit.textContent=entire?'放大':'看全图';
      };
      frame.append(fit);
    }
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
    if(item.seasonText&&visits.of(item).kind!=='broad'){
      const label=make('span','wg-tag','原图 · '+item.seasonText);
      label.title=item.why;meta.append(label);
    }
    if(item.reference){
      const a=make('a','wg-source',item.refLabel+' ↗');
      link(a,item.reference);meta.append(a);
    }
    info.append(row,title,timing(item),note);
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
      if(!fromPin){backToList();return}
      if(fromPin){
        dateMode=false;planning=false;topic=0;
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
    const contents=make('div','wg-scroll');
    contents.append(frame,strip,info);
    detail.replaceChildren(contents,action);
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
    timeButton=make('button','wg-date');
    timeButton.setAttribute('aria-haspopup','dialog');
    timeButton.innerHTML=calendar+'<span>选出行日</span>';
    timeButton.onclick=()=>{if(!picker)picker=buildPicker();picker.open()};
    head.append(heading,trail,buildPhotoTools(),timeButton,searchBtn,exit);
    topicNav=make('div','wg-seasons wg-topics');
    topicNav.setAttribute('role','group');topicNav.setAttribute('aria-label','想看什么景色');
    viewTopics.forEach(([name],i)=>{
      const b=make('button','',name);
      b.onclick=()=>{topic=i;clearPhoto();resetQuery();choose('all')};
      b.dataset.wgTopic=i;topicNav.append(b);
    });
    rangeRow=make('div','wg-date-summary');
    const clearDate=make('button','', '清除日期');
    clearDate.onclick=()=>{setPeriod(null);dateMode=false;topic=0;resetQuery();choose('all')};
    rangeRow.append(make('span','','按往年景况推荐，出发前请核对实况'),clearDate);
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
      clearPhoto();searchRow.hidden=!searchRow.hidden;
      searchBtn.setAttribute('aria-expanded',String(!searchRow.hidden));
      if(searchRow.hidden){field.value='';render()}else field.focus();
    };
    grid=make('div','wg-grid');
    detail=make('section','wg-detail');detail.tabIndex=-1;detail.hidden=true;
    more=make('button','wg-more','更多实拍');
    more.onclick=()=>{
      const n=mounted;
      extendList?.();
      const next=sequence[n]?.item.n;
      if(next)grid.querySelector('[data-wg-photo="'+next+'"]')?.focus({preventScroll:true});
    };
    if('IntersectionObserver' in window)moreObserver=new IntersectionObserver(entries=>{
      if(!grid.hidden&&sheet.open&&more.isConnected&&entries.some(e=>e.isIntersecting))extendList?.();
    },{root:grid,rootMargin:'0px 0px 380px'});
    if('IntersectionObserver' in window)observer=new IntersectionObserver(entries=>{
      if(grid.hidden||!sheet.open)return;
      for(const {target,isIntersecting} of entries)if(isIntersecting&&target.isConnected){
        observer.unobserve(target);target.src=target.dataset.path;
      }
    },{root:grid,rootMargin:'72px 0px'});
    sheet.append(head,photoTools,seasonNav,topicNav,rangeRow,searchRow,grid,detail);
    sheet.addEventListener('cancel',e=>{if(current>=0&&!fromPin){e.preventDefault();back()}});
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
      clearPhoto();dateMode=false;picker?.box.close();revision++;
      observer?.disconnect();moreObserver?.disconnect();extendList=null;mounted=0;
      stopPhotos(grid);grid.replaceChildren();stopDetail();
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
    dateMode=false;topic=0;planning=false;resetQuery();
    sequence=local;sheet.showModal();show(index);
  };
  function open(trigger,query='',plan=false){
    if(!sheet)build();
    if(sheet.open)return;
    dateMode=plan&&activePeriod();topic=0;planning=plan;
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
    unzoom();choose('all');sheet.showModal();heading.focus({preventScroll:true});
  }
  function init(){
    const query=get('checkin-directory-query');
    const reset=get('reset');
    if(reset){
      const when=make('button','wl-view-layer');
      when.id='wg-when';when.innerHTML=calendar+'<span>几月去</span>';
      when.setAttribute('aria-haspopup','dialog');
      when.onclick=event=>{event.stopPropagation();open(when,'',true)};
      reset.before(when);
      // A deliberate switch back to a season restores that season's pins.
      // Automatic clock or lighting changes must not erase a planned visit.
      const seasonChanged=e=>{
        if(activePeriod()&&e.target.closest('[data-wl-season-quick],[data-wl-season],#westlake-return-now')){
          setPeriod(null);
        }
      };
      get('westlake-season-dock')?.addEventListener('click',seasonChanged);
      get('westlake-scenes')?.addEventListener('click',seasonChanged);
    }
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
        if(visible){
          // The foundation gallery writes its caption after dispatching.
          // Keep the photo credit and link, and replace only the time label.
          queueMicrotask(()=>{
            const caption=fig.querySelector('figcaption');
            if(!caption||caption.firstChild?.nodeType!==3)return;
            const v=visits.of(item);
            const showTime=make('button','wg-figure-time',item.name+' · '+v.caption);
            showTime.setAttribute('aria-label',item.name+'，'+v.caption+'，查看观赏建议');
            showTime.onclick=e=>{
              e.stopPropagation();
              const id=pages.find(x=>x.item.n===item.n)?.p.id;
              if(id)book.openPin(showTime,id,item.n);
            };
            caption.firstChild.replaceWith(showTime);
          });
        }
      });
      window.addEventListener('wl:spot-peek',event=>{
        const x=event.detail.photos?.[0];
        body.toggleAttribute('data-wg-photo',!!x?.guide);
        line.hidden=!x?.guide;
        line.textContent=x?.guide?x.note:'';
        if(x?.guide&&event.detail.peek){
          const v=visits.of(x);
          const windowLabel=get('westlake-spot-window')?.querySelector('small');
          if(windowLabel)windowLabel.textContent=v.caption+(v.condition&&v.kind!=='weather'?' · '+v.condition:'');
        }
      });
    }
    const param=new URLSearchParams(location.search).get('guide');
    // Public links keep the photo identity even when the reading order changes.
    const direct=/^photo-(\d{1,3})$/.exec(param||'');
    if(param==='1'||param==='when'||direct){
      // Warm only the requested photograph before the first map frame.
      const lead=direct?pages.find(x=>x.item.n===Number(direct[1])):param==='when'?pages.find(x=>x.item.n===10):pages[0];
      if(lead){
        const pre=make('link');pre.as='image';pre.rel='preload';pre.href=lead.item.preview;
        pre.fetchPriority='low';document.head.append(pre);
      }
      const loader=get('loader');
      const ready=()=>{
        if(!window.__wlContrastBridge||!window.__ready||(loader&&!loader.hidden))return;
        clearInterval(wait);open(null,'',param==='when');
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

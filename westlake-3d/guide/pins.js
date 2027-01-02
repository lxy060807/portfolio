// Use the map's camera, depth test, control bounds and gesture handling. Only
// the currently displayed covers need an image request, never the whole book.
(()=>{
  'use strict';
  const book=window.wlPhotoGuide;
  if(!book)return;
  const phoneView=matchMedia('(max-width:959px)');
  const lake=[120.14,30.245];
  const anchors=new Map(), shots=new Map();
  for(const place of book.places){
    if(!place.id)continue;
    if(place.mapAnchor)anchors.set(place.id,place.mapAnchor);
    for(const item of place.items)shots.set(item.n,{id:place.id,item,p:place});
  }
  // Stable photo numbers, independent of document reordering. Skip duplicate
  // venues, commercial stops and aerial views in the default walking guide.
  const featured=[23,44,19,90,21,36,100,65,77,95,42,94,43,66,13];
  const picks={
    spring:[23,44,61,57,54,60,56,38,8,62,46,59,55,58],
    summer:[19,77,66,68,65,78,69,43,42,24,72,73,67,82,39,80,6,10,13,83,1,2,11],
    autumn:[90,21,20,99,94,88,95,96,27,92,31,28,98,89,97,37,32,33,93,30],
    winter:[100,14,7,16,113,17,101,105,112,107,116,104,22,102,114,18],
    other:[36,3,29,41,35,4]
  };
  const names={4:'音乐喷泉',6:'杭饭码头',8:'虎跑',10:'含晖亭',12:'杭饭码头',13:'洗心亭',14:'集贤亭',19:'集贤亭',20:'孤山路',28:'龙井山路',
    35:'三台阁',38:'西泠印社',41:'竹林石阶',43:'满觉陇',54:'北山街',55:'友好公园',56:'曲渡清波',
    60:'乌龟潭',61:'太子湾',62:'牡丹亭',63:'龙井村',65:'月亮桥',66:'双投桥',67:'后孤山',68:'平湖秋月',69:'断桥水榭',
    70:'环碧桥',77:'乌龟潭',78:'霁虹桥',87:'集贤亭',88:'北山街',89:'西泠桥',90:'三潭映月',96:'郭庄',97:'郭庄',99:'夕影亭',100:'断桥',105:'断桥荷塘',
    107:'玉带桥',113:'玉涧桥',114:'岳王庙',116:'孤山'};
  const crop={23:'45% 50%',19:'50% 42%',100:'50% 74%',21:'27% 50%',24:'50% 34%',35:'50% 74%',
    39:'50% 74%',56:'50% 62%',65:'75% 50%',72:'50% 34%',83:'50% 68%',95:'50% 60%',101:'50% 64%',
    42:'50% 24%',61:'24% 50%',57:'66% 50%',60:'23% 50%',66:'39% 50%',43:'50% 66%',67:'50% 16%',
    99:'50% 78%',88:'26% 50%',14:'40% 50%',16:'32% 50%',113:'26% 50%',105:'11% 50%',3:'28% 50%',89:'50% 90%'};
  for(const [n,shot] of shots)if(crop[n])shot.item.position=crop[n];
  const all=[...featured,...Object.values(picks).flat()];
  function covers(season){
    const ids=new Set(),list=[];
    for(const n of season?[...picks[season],...all]:all){
      const shot=shots.get(n);
      if(!shot||!anchors.has(shot.id)||ids.has(shot.id)||shot.item.aerial||
         (season&&!shot.item.seasons.includes(season)))continue;
      ids.add(shot.id);list.push(shot);
    }
    return list;
  }
  let ranked=covers(''),season='',layer,api,centre,timer,waiting,lastW=0,lastH=0;
  const buttons=new Map(),points=new Map(),visible=new Set();
  let planned=null;
  function setPeriod(value){
    if(planned===value)return;
    planned=value;
    if(book.visits.valid(value)){
      const v=book.visits;
      const list=[...shots.values()].filter(s=>anchors.has(s.id)&&!s.item.aerial&&
        v.contains(v.of(s.item),value)).sort((a,b)=>v.order(a,b,value));
      const seen=new Set();
      ranked=list.filter(s=>{
        if(seen.has(s.id))return false;
        seen.add(s.id);return true;
      });
    }else ranked=covers(season);
    api?.refresh();
  }
  function syncSeason(event){
    const next=event.detail?.autoNow?'':document.body.dataset.season;
    if(season===next||next&&!picks[next])return;
    season=next||'';if(!book.visits.valid(planned)){ranked=covers(season);api?.refresh()}
  }
  addEventListener('westlake-solar-change',syncSeason);
  function card(shot){
    const {item,id,p:place}=shot;
    const node=document.createElement('button');
    node.type='button';node.className='wg-pin';node.dataset.wgPin=item.n;
    node.setAttribute('aria-label',item.alt+'，查看实拍');
    const img=document.createElement('img');
    img.alt='';img.draggable=false;img.decoding='async';img.fetchPriority='low';
    img.style.objectPosition=item.position;
    img.onload=()=>node.classList.add('wg-loaded');
    img.onerror=()=>{
      if(img.getAttribute('src')===item.preview)img.src=item.thumb;
      else node.classList.add('wg-text-only');
    };
    const caption=document.createElement('span');
    caption.textContent=names[item.n]||place.title.split('·')[0];
    const print=document.createElement('span');
    print.className='wg-mount';print.append(img,caption);
    node.append(print);layer.append(node);
    api.bind(node,()=>book.openPin(node,id,item.n));
    buttons.set(shot,node);
    return node;
  }
  function fetchVisible(){
    timer=0;
    for(const shot of visible){
      const img=buttons.get(shot).querySelector('img');
      if(!img.hasAttribute('src'))img.src=shot.item.preview;
    }
  }
  function hide(){
    if(layer&&!layer.hidden)layer.hidden=true;
    visible.clear();clearTimeout(timer);timer=0;
  }
  const collides=(a,b,gap)=>a.left<b.right+gap&&a.right>b.left-gap&&a.top<b.bottom+gap&&a.bottom>b.top-gap;
  function draw(camera,w,h,dist,blocked,count,origin){
    api=camera;
    if(!window.__ready){
      // The first projected frame already knows which photos fit. Start
      // only those images while the GPU finishes, beneath the loader.
      // Recheck the control bounds after the scene becomes interactive.
      if(!waiting)waiting=setTimeout(()=>{waiting=0;api.refresh()},120);
      if(!book.openPin||!(w>0&&h>0))return true;
    }
    if(!layer){
      if(!book.openPin)return false;
      layer=document.createElement('div');
      layer.className='wg-pins';layer.setAttribute('role','group');layer.setAttribute('aria-label','实拍导览');
      layer.addEventListener('contextmenu',e=>e.preventDefault());
      document.getElementById('labels').append(layer);
      centre=api.anchor(lake);
    }
    const resized=w!==lastW||h!==lastH;lastW=w;lastH=h;
    // Keep a small selection at lake scale. The dimensions here are also
    // the tap and collision bounds, so the printed card can be narrower.
    const phone=phoneView.matches,small=w<700||h<520,compact=w<360||h<420;
    const detail=dist<5?2:dist<(phone?6.5:8)?1:0;
    const width=phone?(compact?48:50)+detail*4:compact?61:small?69:88;
    const height=phone?44+detail*3:compact?52:small?60:73;
    const stem=phone?7:compact?10:small?13:16;
    const gap=phone?(detail?9:14):compact?7:small?9:17;
    const limit=phone?3+detail*2:(small?5:9)+detail*2;
    if(layer.dataset.size!==String(width)){
      layer.dataset.size=width;
      layer.style.setProperty('--pin-w',width+'px');
      layer.style.setProperty('--pin-h',height+'px');
      layer.style.setProperty('--pin-stem',stem+'px');
    }
    const cy=api.project(centre,w,h)?centre.sy:h/2;
    const rn=document.getElementById('westlake-return-now');
    const rnRect=rn&&!rn.hidden&&rn.offsetWidth?rn.getBoundingClientRect():null;
    // The calendar and return-to-today buttons extend below the toolbar.
    const when=document.getElementById('wg-when');
    const whenRect=when?.offsetWidth?when.getBoundingClientRect():null;
    const base=(rnRect||whenRect)&&!count?layer.getBoundingClientRect():origin;
    const occupied=[],next=new Set();
    for(const rect of [rnRect,whenRect]){
      if(rect)occupied.push({left:rect.left-base.left,right:rect.right-base.left,top:rect.top-base.top,bottom:rect.bottom-base.top});
    }
    for(const shot of ranked){
      if(next.size>=limit)break;
      let point=points.get(shot.id);
      if(!point){point=api.anchor(anchors.get(shot.id));points.set(shot.id,point)}
      if(!api.project(point,w,h))continue;
      const x=Math.round(point.sx),y=Math.round(point.sy);
      const left=Math.round(x-width/2),right=left+width;
      if(left<7||right>w-7)continue;
      const last=visible.has(shot)?buttons.get(shot):null;
      let below=!resized&&last?last.classList.contains('wg-below'):y>cy+5;
      for(let side=0;side<2;side++,below=!below){
        const top=y+(below?stem:-height-stem);
        const box={left,right,top:below?y-4:top,bottom:below?top+height:y+4};
        if(box.top<8||box.bottom>h-10||occupied.some(rect=>collides(box,rect,gap)))continue;
        let occluded=false;
        for(let i=0;!occluded&&i<count;i++){
          const b=blocked[i];
          if(collides(box,{left:b.left-origin.left,right:b.right-origin.left,top:b.top-origin.top,bottom:b.bottom-origin.top},6)){
            occluded=true;break;
          }
        }
        if(occluded)continue;
        const node=last||buttons.get(shot)||card(shot);
        node.classList.toggle('wg-below',below);
        node.style.transform='translate3d('+left+'px,'+top+'px,0)';
        if(node.hidden)node.hidden=false;
        next.add(shot);occupied.push(box);break;
      }
    }
    let changed=layer.hidden||visible.size!==next.size;
    for(const [shot,node] of buttons)if(!next.has(shot)&&!node.hidden)node.hidden=true;
    for(const shot of next)if(!visible.has(shot))changed=true;
    visible.clear();for(const shot of next)visible.add(shot);
    if(layer.hidden)layer.hidden=false;
    if(changed){
      clearTimeout(timer);
      if(window.__ready)timer=setTimeout(fetchVisible,85);
      else fetchVisible();
    }
    return true;
  }
  function order(id,n){
    // Carry the selected frame into the map's native previous/next navigator.
    const tour=new Map([[id,n]]);
    // Sweep clockwise through the current selection. This is a viewing
    // order only: travel directions always use the route planner.
    const bearing=key=>{
      const [lon,lat]=anchors.get(key);
      return Math.atan2((lon-lake[0])*.864,lat-lake[1]);
    };
    const zero=bearing(id),turn=2*Math.PI;
    const offset=shot=>(bearing(shot.id)-zero+turn)%turn;
    const entries=visible.size>1&&[...visible].some(s=>s.id===id)?visible:ranked;
    for(const s of [...entries].sort((a,b)=>offset(a)-offset(b))){
      if(!tour.has(s.id))tour.set(s.id,s.item.n);
    }
    const route=Array.from(tour.keys());route.tour=tour;return route;
  }
  book.pins={draw,hide,order,setPeriod};
})();

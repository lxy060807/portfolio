// This list is compiled into the existing page. Photo pins request only visible previews after map setup.
// The document identifies places, not geotags, so the pictures carry no coordinates,
// capture time, upload date or assumed time of day.
(() => {
  'use strict';
  const {posts,places,photos}=/* GUIDE_CATALOG */ null;
  const labels={spring:'春',summer:'夏',autumn:'秋',winter:'冬'};
  const byId=new Map(), byScene=new Map(), byNumber=new Map(photos.map(p=>[p.n,p]));
  const append=(map,id,item)=>{
    if(!id)return;
    if(!map.has(id))map.set(id,[]);
    map.get(id).push(item);
  };
  const normalize=value=>String(value||'').toLowerCase().replace(/[·，,。\s（）()　]/g,'');
  const mapURL=code=>!code?'':code.startsWith('https://')?code:
    'https://www.openstreetmap.org/'+(code.startsWith('n')?'node/':'way/')+code.slice(1);
  function photo(row,place) {
    const {n,season,inferred,name,weather,width,height}=row;
    const location=row.place||place.title;
    const seasons=season==='plum'?['winter','spring']:season?[season]:[];
    // Follow the guide's chapter order. The plum blossom pages are in winter
    // and still qualify for spring recommendations on the live map.
    const bucket=season==='plum'?'winter':season||'unknown';
    const phase=row.phase||(labels[season]?labels[season]+'季':'');
    const seasonText=phase?phase+(inferred?'（推测）':''):'';
    const caption=[location,name,seasonText].filter(Boolean).join(' · ');
    const prefix='./photos/guide-v1/'+String(n).padStart(2,'0');
    const author=row.author?(row.publisher?row.author:'@'+row.author):'未署名';
    const source=posts[row.post]||'';
    const license=row.publisher||(source?'抖音原帖':'抖音收藏');
    const credit=row.publisher?[row.publisher,row.author||row.byline].filter(Boolean).join(' · '):
      author==='未署名'?license:author;
    // Two previously published photographs were turned upright in the new document.
    const version=row.rotated&&n<=43?'?v=2':'';
    return {n,order:row.order,bucket,guide:true,key:'wl-guide-'+n,alt:location+'，'+name,caption,location,name,
      note:row.note||place.note,area:row.area||place.mode==='area',aerial:place.mode==='aerial',author,source,license,licenseUrl:source,
      credit,reference:row.reference||place.link,refLabel:row.refLabel||place.linkLabel||(row.reference?'位置参考':'门店位置'),
      tip:row.tip,access:row.access,accessLabel:row.accessLabel,keywords:row.keywords||[],
      imageType:'B',seasons,seasonText,seasonTag:labels[season]?season:'',
      contextTag:weather||seasonText||'景点实拍',inferred:!!inferred,why:row.why,
      alternate:row.alternate,weather:weather||'',moodTag:weather==='雪景'?'snow':'',
      preview:prefix+'-p.webp',thumb:prefix+'-t.webp'+version,src:prefix+'.webp'+version,position:'center',width,height};
  }
  for(const p of places){
    p.items=p.photos.map(i=>photo(byNumber.get(i),p));
    const common=[p.title,...p.aliases||[]];
    p.words=[...new Set([...common,...p.items.flatMap(x=>{
      const words=[x.name,x.location,x.weather,x.author,x.credit,x.seasonText,...x.keywords,...x.seasons.map(key=>labels[key]+'季')].filter(Boolean);
      x.index=normalize([...common,...words].join(' '));
      return words;
    })])];
    p.index=normalize(p.words.join(' '));
    append(byId,p.id,p);
    append(byScene,p.scene,p);
  }
  // Merge at the common boundary for the existing offline packet, direct
  // JSON and desktop fallback. Reuse a mapped landmark wherever possible.
  function attach(dataset){
    if(!dataset?.features)return dataset;
    const ids=new Map(dataset.features.map(f=>[f.id,f]));
    // Keep the pavilion query on its own photo, not the separate maple tree.
    const maple=ids.get('hupao-maple-king')?.properties;
    if(maple?.aliases)maple.aliases=maple.aliases.filter(name=>name!=='含晖亭');
    for(const [id,groups] of byId){
      const p=groups[0];
      let f=ids.get(id);
      if(!f && p.point && id.startsWith('guide-')){
        const site=mapURL(p.ref);
        f={id,type:'Feature',geometry:{type:'Point',coordinates:p.point.slice()},properties:{
          name:p.title,area:p.zone,zone:p.zone,category:'景点实拍',subjects:p.items.map(item=>item.name),
          aliases:[],featured:false,arrivalMode:p.mode==='aerial'?'view_only':'walk',catalogueOnly:true,mapOnly:true,
          positionSource:{kind:p.mode==='aerial'?'aerial_subject':'site_reference',url:site},contextSources:[site],notes:p.note
        }};
        dataset.features.push(f);
      }
      if(!f)continue;
      const a=f.properties;
      a.aliases=[...new Set([...(a.aliases||[]),a.name,'西湖实拍','打卡图鉴',...groups.flatMap(g=>g.words)])];
      // Replace the automatically numbered path label only. Keep all established landmarks.
      if(id==='scenic-way-32078513-1735-12014819-3026156')a.name=p.title;
      // When an existing path marker represents the shore, retain its original
      // coordinates and open the point for reference without starting a route.
      if(p.landmark&&!p.point){
        a.name=p.title;
        a.guideRef=p.landmark;
        a.notes=p.note;
      }
      a.guideNames=[...new Set(groups.flatMap(g=>[g.title,...g.items.map(x=>x.location)]))];
      if(p.point&&p.id.startsWith('guide-')){
        const refs={
          'guide-cui-guang':'御码头翠光亭附近','guide-hangfan':'杭饭码头乘船点',
          'guide-lianyu':'曲院风荷园区','guide-gushan-road':'孤山路沿湖段',
          'guide-gushan-coffee':'星巴克杭州孤山路店','guide-longjing-trail':'龙井村上山步道',
          'guide-quyuan':'曲院风荷园区','guide-duanqiao-coffee':'星巴克杭州断桥店',
          'guide-bamboo-steps':'杭州植物园北门','guide-xiaxia':'十五奎巷与晓霞弄交会处'
        };
        a.guideRef=p.landmark||refs[id]||p.title;
      }
    }
    return dataset;
  }
  let focus=null,displayed=null;
  function gallery(id,original,context,scenic=false){
    const groups=(scenic?byScene.get(id):null)||byId.get(id);
    if(!groups)return original;
    const list=groups.flatMap(p=>p.items);
    const {wantSeason,wantMood}=context||{};
    const fit=x=>x.seasons.includes(wantSeason);
    const score=x=> (focus?.id===id&&focus.n===x.n?100:0)+
      (wantMood && x.moodTag===wantMood?12:0)+(fit(x)?7:x.seasons.length?0:2)-
      (x.alternate?1:0);
    list.sort((a,b)=>score(b)-score(a));
    // Hand the decoded photo to the map card. A separate thumbnail request
    // here would briefly show an empty card on slower connections.
    if(focus?.id===id&&list[0]?.n===focus.n){
      const photo=list[0];
      list[0]={...photo,thumb:focus.thumb||(focus.tour?photo.thumb:photo.preview)};
      if(!scenic&&focus.tour)return list;
    }
    if(!scenic && context && focus?.id!==id){
      const live=original.filter(x=>wantMood&&wantMood!=='auto'&&x.moodTag===wantMood);
      if(live.length&&!list.some(x=>x.moodTag===wantMood))
        return [...live,...list,...original.filter(x=>!live.includes(x))];
      if(wantSeason&&!list.some(fit)&&original[0]?.seasonTag===wantSeason)
        return [original[0],...list,...original.slice(1)];
    }
    return [...list,...original];
  }
  function names(feature,query,normal){
    const options=feature.guideNames;
    if(!options||!query)return normal;
    const q=normalize(query);
    return options.find(x=>normalize(x)===q)||options.find(x=>normalize(x).includes(q))||normal;
  }
  const preferredByQuery=new Map();
  function cover(id,query){
    const list=byId.get(id);
    if(!list)return;
    const q=normalize(query);
    // Several viewpoints can share one park marker. Prefer a named viewpoint
    // to a partial match in the first park picture's description.
    const exact=text=>normalize(text)===q;
    const matching=q&&(list.find(g=>exact(g.title))||
      list.find(g=>g.items.some(x=>exact(x.location)||exact(x.name)||x.keywords.some(exact)))||
      list.find(g=>g.aliases?.some(exact))||list.find(g=>g.index.includes(q)));
    const items=(matching||list[0]).items;
    const pick=(q&&(items.find(x=>exact(x.location)||exact(x.name)||x.keywords.some(exact))||
      items.find(x=>normalize([x.name,x.location,x.credit,x.seasonText,x.weather].join(' ')).includes(q))||
      items.find(x=>x.index.includes(q))))||items[0];
    if(q)preferredByQuery.set(id,pick.n);
    else preferredByQuery.delete(id);
    // Directory rows occupy 62 × 46 CSS pixels. Keep the higher quality
    // thumbnail for map cards and expose only the compact preview here.
    return {n:pick.n,thumb:pick.preview,position:pick.position};
  }
  window.wlPhotoGuide={places,labels,normalize,mapURL,attach,gallery,names,cover,
    pick(id){const n=preferredByQuery.get(id);focus=n?{id,n}:null},
    useDisplayedImage(photo,src){
      displayed={n:photo.n,src:[photo.src,photo.thumb].includes(src)?src:photo.preview};
    },
    focus(id,n,tour=false){
      focus=id?{id,n,tour,thumb:displayed?.n===n?displayed?.src:null}:null;
      displayed=null;
    },
    forget(id){if(focus?.id!==id)focus=null}
  };
})();

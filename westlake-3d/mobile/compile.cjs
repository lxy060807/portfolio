// Run bun install --frozen-lockfile in mobile/ first. Use Node >=22.15.
// Run node mobile/compile.cjs from westlake-3d. Keep the Antigravity UI
// and camera code shared with the desktop build. Fail if its hooks change.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
process.chdir(path.dirname(__dirname));
const read=name=>fs.readFileSync(name,'utf8').replace(/\r\n/g,'\n');
const original=read('app-YZ7OMR73.js');
function between(start,end){
  const i=original.indexOf(start), j=original.indexOf(end,i);
  assert(i!==-1&&j>i,start+' .. '+end);
  return original.slice(i,j);
}
async function build(){
  // Keep the worker's offline entry, layout and comparison in sync with
  // what the completed scene asks it to remember.
  const worker=read('westlake-ui-worker.js'), boot=read('mobile/boot.js');
  for(const name of ['app-mobile-v3.js','checkin-layout-v1.css','westlake-contrast.js','westlake-contrast.css']){
    const key=boot.split(name+'?v=')[1]?.match(/^\d+/)?.[0];
    assert(key&&worker.includes("'"+name+"?v="+key+"'"),'Stale offline key for '+name);
  }
  let app=original;
  const replace=(from,to)=>{
    assert(app.includes(from),'Missing hook '+from.slice(0,70));
    app=app.replace(from,()=>to);
  };
  // Short phone labels. Match the escaped string literals in the upstream
  // bundle so studio edits and tab changes keep the same captions as HTML.
  const escaped=text=>text.replace(/[^\x00-\x7f]/gu,ch=>{
    const point=ch.codePointAt(0),hex=point.toString(16).toUpperCase();
    if(point>65535)return '\\u{'+hex+'}';
    return point>255?'\\u'+hex.padStart(4,'0'):'\\x'+hex;
  });
  for(const [from,to] of [
    ['全图点位目录','全湖寻景'],['起雾绝美','晨雾'],
    ['🔖 「${te.name}」已钤印入图！现在可在附近打卡查看并分享给好友','已收藏「${te.name}」'],
    ['✅ 已更新私藏机位「${te.name}」','已更新「${te.name}」'],
    [' · 拖动地图或轻点确认',' 拖动地图选点'],
    ['先给这个宝藏机位起个名字吧（或点右上角「换个灵感示例」试试）','请填写机位名称，或点“换个示例”。'],
    ['下一步：择时选季 →','下一步 · 选时节'],['下一步：写给后来人 →','下一步 · 写拍法'],
    ['🔖 钤印收录 · 加入地图','保存到地图'],['🔖 保存修改 · 更新机位','保存修改'],
    ['烟雨有味','烟雨'],['下雪必冲','雪景'],['蓝调亮灯','华灯初上'],
    ['工作日几乎包场','工作日人少'],['下雨天独占机位','雨天人少'],
    ['8点前人很少','八点前人少'],['建议2x以上长焦','两倍以上长焦'],
    ['低机位贴水面拍','贴近水面拍'],['湖边风大注意保暖','风大需保暖']
  ])replace(escaped(from),to);
  for(let i=0;i<3;i++)replace('T.textContent="'+escaped('藏一处私藏机位')+'"','T.textContent="收藏机位"');
  // The artwork on each control carries the pictogram. Keep text-only
  // names in its accessibility label, cover preview and saved list.
  replace('<strong>${G.icon} ${G.label}</strong><small>${G.range}', '<strong>${G.label}</strong><small>${G.range}');
  for(let i=0;i<2;i++){
    replace('te.textContent=`${G.icon} ${G.label}`,te.addEventListener','te.textContent=G.label,te.addEventListener');
    replace('.map(t=>`${t.icon} ${t.label}`)}','.map(t=>t.label)}');
  }
  replace('${te.icon} ${te.label} \\xB7 ${G.author}', '${te.label} \\xB7 ${G.author}');
  replace('${nt.icon} ${nt.label} (${nt.range})', '${nt.label} (${nt.range})');
  // The studio preview, saved list and map card all use the same original illustration.
  // An uploaded photograph still takes precedence. Keep the original canvas fallback.
  replace('function rl(e){let t=nl.find','function rl(e){if(window.wlLakeCover)return window.wlLakeCover(e.coverTheme);let t=nl.find');
  replace('<span>${G.icon}</span><strong>${G.label}</strong><small>${G.hint}', '<span aria-hidden="true"></span><strong>${G.label}</strong><small>${G.hint}');
  // Measure on each open instead of assuming a fixed amount of room above the trigger.
  replace('Ge=innerHeight-Te.bottom<Math.min(310,Te.top);V.dataset.openUp=String(Ge)',
    'Ge=innerHeight-Te.bottom<Math.min(340,Te.top);V.style.setProperty("--wl-origin-room",Math.max(50,(Ge?Te.top:innerHeight-Te.bottom)-16)+"px"),V.dataset.openUp=String(Ge)');
  // The initial "now" readout needs the same solar setting as tapping it.
  // Apply before the first render without emitting a departure or camera event.
  const initialClock='Ee(ct,{announce:!1}),Se("now",ct),we(me.date,me.minute,';
  replace(initialClock,'window.wlOpeningSun&&n(window.wlOpeningSun,""),'+initialClock);
  // The range uses whole minutes. Round solar noon once, before updating
  // the clock, its accessible value, and the sun position together.
  replace('de=Y==="sunrise"?Z:Y==="sunset"?ne:(Z+ne)/2;_e(de,',
          'de=Y==="sunrise"?Z:Y==="sunset"?ne:Math.round((Z+ne)/2);_e(de,');
  // A preset may be today's date (e.g. spring on April 5). Keep that
  // explicit selection when the map echoes the date back to the controls.
  replace('function Se(L,Y){let $=Y||(L==="now"?D(Rn().date):L);for(let Z of E)',
    'let wlSeasonToday="";function Se(L,Y){let $=Y||(L==="now"?D(Rn().date):L);if(L==="now"&&wlSeasonToday===$)L=$;for(let Z of E)');
  replace('function Qe(){let L=Rn();clearTimeout(z)',
    'function Qe(){wlSeasonToday="";let L=Rn();clearTimeout(z)');
  replace('let $=F(L),Z=Number(f?.value??Rn().minute)',
    'let $=F(L);wlSeasonToday=$===Rn().date?L:"";let Z=Number(f?.value??Rn().minute)');
  // Rain and snow describe precipitation, not daylight. On phones the
  // automatic theme also follows the solar dial. Respect manual overrides.
  replace('ce=S?c.dataset.lightscapeTone==="night":oe==="night",K=z==="auto"?',
    'ce=(S?c.dataset.lightscapeTone==="night":oe==="night")||(innerWidth<=959&&(oe==="rain"||oe==="snow")&&E?.hasAttribute("data-night")),K=z==="auto"?');
  replace('M.observe(m,{attributes:!0,attributeFilter:["hidden"]}),F&&M.observe(F,',
    'M.observe(m,{attributes:!0,attributeFilter:["hidden"]}),E&&M.observe(E,{attributes:!0,attributeFilter:["data-night"]}),F&&M.observe(F,');
  // A press still belongs to the original control. Keep the vertical
  // scale next to it, with room on the wider side for the entire readout.
  // Measure once on open, never while moving the finger.
  for(const [x,edge] of [['Et','.54'],['Ut','.45']]){
    const position='Q.style.left='+x+'.toFixed(1)+"px"';
    replace(position,`if(innerWidth<=959){
      const left=${x}>innerWidth/2;
      const room=Math.min(innerWidth-42,Math.max(222,left?${x}:innerWidth-${x}));
      ${x}=left?room:innerWidth-room;
      Q.style.setProperty('--wl-room',room.toFixed(1)+'px');
    }${position}`);
    replace(`Ve.classList.toggle("is-left",${x}>innerWidth*${edge})`,
      `Ve.classList.toggle("is-left",${x}>innerWidth*(innerWidth<=959 ? .5 : ${edge}))`);
  }
  // On phones the single-line cue fits beside the rail even at 320px.
  // The seasonal hour and the pitch label already appear above the number.
  for(const [target,caption,hint] of [['N','qt.phase','qt.cue'],['Ke','te.title','te.cue']]){
    const text=caption+'+" \\xB7 "+'+hint;
    replace(target+'.textContent='+text,target+'.textContent=innerWidth<=959?'+hint+':'+text);
  }
  // High-density phones can initialize WebGL while the second section is in
  // flight. Low-density and recovery builds retain their existing MSAA policy.
  // Stay at the same render density throughout entry and camera gestures.
  // A slow CPU can otherwise spend the first seconds queuing excess GPU work.
  replace('function ua(e=!1,t=ta){if(Je)return Math.min(devicePixelRatio,Ta||window.wlEmbedded?1.25:1.5);',
    'var wlLowBudget;function ua(e=!1,t=ta){if(Je)return Math.min(devicePixelRatio,wlLowBudget?1:Ta||window.wlEmbedded?1.25:1.5);');
  replace('Qt=new Zm({canvas:Ln,antialias:',
    'Qt=(__WL_STREAM__&&window.wlPreparedRenderer)||new Zm({canvas:Ln,antialias:');
  // The shell and control sheet can resize the stage several times.
  // Update the camera as usual, but allocate the full framebuffer once,
  // after the device budget and final CSS size are both known.
  // Redefining the drawing buffer after the first paint can leave WebKit's
  // composited canvas transparent even though the GPU keeps drawing. Reserve
  // one rotation-safe surface and only shade the visible, centered viewport.
  // CSS object-fit:cover crops the same pixels, keeping taps and pins in the
  // stage coordinate system. The cap also bounds memory on tablets.
  replace('Qt.atlasFrameUniforms=Je;Qt.setPixelRatio(ua());',
    `var wlBufferReady=false,wlCrop=null;
    Qt.atlasFrameUniforms=Je;Qt.setPixelRatio(ua());
    function fitMap(width,height){
      if(!wlCrop){Qt.setSize(width,height,false);return}
      const ratio=Qt.getPixelRatio(),side=Ln.width,k=side/Math.max(width,height);
      const w=Math.round(width*k),h=Math.round(height*k);
      const x=Math.floor((side-w)/2),y=Math.floor((side-h)/2);
      wlCrop={x,y,w,h};
      Qt.setViewport(x/ratio,y/ratio,w/ratio,h/ratio);
      Qt.setScissor(x/ratio,y/ratio,w/ratio,h/ratio);
      Qt.setScissorTest(true);
    }
    function saveMap(){
      if(!wlCrop)return Ln.toDataURL("image/png");
      const {x,y,w,h}=wlCrop;
      const shot=document.createElement('canvas');
      shot.width=w;shot.height=h;
      shot.getContext('2d').drawImage(Ln,x,Ln.height-y-h,w,h,0,0,w,h);
      return shot.toDataURL('image/png');
    }`);
  replace('e.href=Ln.toDataURL("image/png"),e.click()', 'e.href=saveMap(),e.click()');
  replace('n&&(Qt.setSize(e,t,!1),mt&&!Je&&Ba(ua(),!1))',
    'n&&wlBufferReady&&fitMap(e,t)');
  replace('function Ba(e,t=!0){Math.abs(Qt.getPixelRatio()',
    'function Ba(e,t=!0){if(!wlBufferReady||wlCrop)return;Math.abs(Qt.getPixelRatio()');
  const causes=(await import('../map-ZM2ANRP6.js')).T;
  const trailIds=new Set([...between('var Dy="https://','function Qf(').matchAll(/Mn\("(\d+)"/g)].map(m=>m[1]));
  const roads=JSON.parse(read('westlake.json')).roads.filter(road=>causes.has(road.id)||trailIds.has(road.id))
    .map(({id,walk,kind,nodes,c})=>trailIds.has(id)?{id,walk,kind,nodes,c}:{id,c});
  for(const id of [...causes,...trailIds]) assert(roads.some(r=>r.id===id),'Missing path '+id);
  // The two causeways and historic towers only need their small set of
  // paths and the height field. Use exactly the desktop generators in the
  // first packet while the rest of the atlas is still in flight.
  const importsForWaterfront=['ZM2ANRP6','YJTIW2MX'].map(id=>{
    const tag=original.match(/import\{[^}]*\}from"\.\/map-\w+\.js";/g).find(line=>line.endsWith('map-'+id+'.js";'));
    assert(tag,'Missing map imports');return tag;
  }).join('\n');
  const crossings=roads.filter(r=>causes.has(r.id)).map(({id,c})=>({id,c}));
  const earlyWaterfront=importsForWaterfront+'\n'+
    between('var hl=.02;function P2','var pl=[[.43')+
    between('var yo=(e,t,n={})=>',',jn={earth:')+';'+
    between('var lo=(e,t,n,o)=>',',qo=[],Qs=')+';'+
    'function buildWaterfront(terrainAt){const paths='+JSON.stringify(crossings)+`;
      // Deferred references let the real scene retain ownership of the
      // weather and layer materials. No placeholder is ever drawn.
      const materials={road:{},wood:{}};
      const bridges=_g(Pg(paths,dt),{terrainAt,mesh:lo,mat:yo,materials,treeRow:[]});
      return {historic:ff(),attach(actual){
        for(const {group,planting} of bridges)for(const root of [group,planting]){
          root.traverse(node=>{
            if(node.material===materials.road)node.material=actual.road;
            if(node.material===materials.wood)node.material=actual.wood;
          });
        }
        return bridges;
      }};
    }`;
  const routes=roads.filter(r=>trailIds.has(r.id));
  const shore='async function addShoreFeatures(early){const e={roads:__WL_STREAM__?'+JSON.stringify(routes)+':'+JSON.stringify(roads)+'},B=__WL_STREAM__?null:Pg(e.roads,dt);'+
    between('let pt=mt?[]:null,fe=_g(','let[ne,de]=dt(nn[6].c)')
      .replace('fe=_g(','fe=__WL_STREAM__?early.attach(jn):_g(')
      .replace('ke?.leifeng?ke:ff()','__WL_STREAM__?early.historic:ff()')
      .replace('t||kt.populateRoads(e.roads,Va,dt,cn,co,e.bbox);','')+
    between('let qe=Bg({project:dt','Object.assign(ei.userData,{bbox:e.bbox')+
    'return Ve}';
  assert(shore.includes('early.historic')&&shore.includes('early.attach'));
  // The terrain and its material mask must both be available to start building
  // any geometry. Ship them with the renderer to avoid waiting on two more
  // connections. Keep the optional trip planner out of the 3D-only entry.
  // Encode the square height field as signed residuals. Preserve the exact
  // original elevations, including the water mask and the 52-byte header.
  const heights=fs.readFileSync('mobile/ground-v1.bin'), n=heights.readFloatLE();
  const terrain=Buffer.from(heights);
  assert(Number.isInteger(n)&&n>1&&n<=255);
  for(let i=n*n-1;i>=0;i--){
    const p=52+i, a=i%n?heights[p-1]:0, b=i>=n?heights[p-n]:0, c=i%n&&i>=n?heights[p-n-1]:0;
    const predictor=Math.max(Math.min(a,b),Math.min(Math.max(a,b),a+b-c));
    const d=(heights[p]-predictor)<<24>>24;
    terrain[p]=(d<<1)^(d>>7);
    assert.equal((predictor+((terrain[p]>>1)^-(terrain[p]&1)))&255,heights[p]);
  }
  const scene=read('mobile/scene.js')
    .replace('/* ATLAS_CAMERA */',()=>between('if(Gp)for(let C of uo.restore()', 'if(on){Cl(4,"正在连接湖畔步道")'))
    .replace('__HEIGHT_B64__',terrain.toString('base64'))
    .replace('__MASK_B64__',fs.readFileSync('mobile/ground-v1.webp').toString('base64'));
  function pair(name,first,second) {
    const header=Buffer.alloc(8);
    header.writeUInt32LE(first.length); header.writeUInt32LE(second.length,4);
    fs.writeFileSync('mobile/'+name+'.bin',Buffer.concat([header,first,second]));
  }
  pair('scenery-v3',fs.readFileSync('mobile/city-v1.bin'),fs.readFileSync('mobile/sites-v1.bin'));
  pair('nearby-v3',fs.readFileSync('mobile/route-v2.bin'),
    Buffer.from(JSON.stringify(JSON.parse(read('checkin-spots-01c535c2b0.json')))));
  replace(between('async function jb(){','var na=()=>'),scene+'\n'+shore+'\n');
  replace(between('async function Bb(e,','function mr(){'),'');
  replace(between('async function Fb(e){','async function Zo(e,'),`
    import {buildRoute} from './mobile/routes-v2.js';
    async function getGraph(){
      const routeSource=await window.wlTakeAsset('mobile/route-v2.bin');
      const graph=await zp({routeSource});
      x1=!!graph;
      return vf(graph || buildRoute({routeSource}));
    }
    function k1(){return Tl??=getGraph().catch(err=>{Tl=null;throw err})}
  `);
  replace('./mobile/routes-v1.js','./mobile/routes-v2.js');
  replace('(!e.routeSource&&window.wlCityWorker)','window.wlRouteWorker');
  replace('!e.routeSource&&(window.wlCityWorker=null)','window.wlRouteWorker=null');
  // Selecting a search result already opens its detail sheet. Skip the
  // intermediate catalogue layout and measure the dock just once.
  replace('function Qh(a){if(!Je||!Yt)xe?Ul(a):Yt||zo(!0,null,a);mi.open("all")}',
    'function Qh(a){if(!Je)xe?Ul(a):Yt||zo(!0,null,a);mi.open("all")}');
  replace('xe&&u==="all"?Ul():lt&&ks(!1),Qn=x,Yi(a,','xe&&u==="all"?Ul(null,true):lt&&ks(!1),Qn=x,Yi(a,');
  replace('function Ul(a){if(So?.stop(),lt)','function Ul(a,selecting=false){if(So?.stop(),lt)');
  replace('if(Yt||zo(!0,null,a),!Yt)return;u&&vt.matches','if(Yt||zo(!0,null,a,selecting),!Yt)return;u&&vt.matches');
  replace('fullMap:u,list:W&&!H?hh():null,top:f.scrollTop','fullMap:u,list:!u&&W&&!H?hh():null,top:u?0:f.scrollTop');
  replace('function zo(a,u,x){if(!(!pn||Yt===a))','function zo(a,u,x,selecting=false){if(!(!pn||Yt===a))');
  replace('to(W?!!Pt:!vt.matches||!!Pt),!D.value','selecting||to(W?!!Pt:!vt.matches||!!Pt),!D.value');
  replace('Lo(!1),so(!1),to(!0),f.removeAttribute("data-spot-peek")','Lo(!1),so(!1),selecting||to(!0),f.removeAttribute("data-spot-peek")');
  replace('Er(),Dn()}function ks(a=!0)','Er(),selecting||Dn()}function ks(a=!0)');
  // A directory result goes straight from map to detail. During that one
  // transition don't build an invisible nearby list, read its scroll position,
  // or measure the intermediate viewport. Yi and Bu already flush the final UI.
  replace('l(),Oa(),K&&(zn=W||H||!x','l(selecting),Oa(),K&&(zn=W||H||!x');
  replace('enter(){q0=document.documentElement.dataset.lighting||"day",fr(!1),dr(!1),',
    'enter(selecting){q0=document.documentElement.dataset.lighting||"day",fr(!1),dr(!1,selecting),');
  replace('function dr(e){uo.close(Ot.matches),Qp(),bo=null,In<0&&(In=0),lr.close(e),ms()}',
    'function dr(e,defer){uo.close(Ot.matches),Qp(),bo=null,In<0&&(In=0),lr.close(e),defer||ms()}');
  replace('function fa(){if(!Yt)return;let a=Number(z.value)','function fa(skip){if(!Yt)return;let a=Number(z.value)');
  replace('s(V,mo?"":$),Dn()}function Xh','s(V,mo?"":$),skip===true||Dn()}function Xh');
  replace('fa(),As(),Ch(),h(mn(),ko()),Gu&&','fa(selecting),selecting?queueMicrotask(()=>{if(Yt&&!ln)As()}):As(),Ch(),selecting||h(mn(),ko()),Gu&&');
  // The gallery can still measure on an actual pull. Avoid toggling the compact
  // and expanded sheets twice, in the middle of a flight to a search result.
  // Put the current cover in the card in the same update that reveals it.
  // The old 650 ms timer exposed a blank card (or the previous location)
  // even for an already decoded local illustration. Preserve the pull flag
  // so the carousel can still defer layout until the drag ends.
  replace('if(yr===V){!he&&u.length&&Gn.activate();',
    `const shown=Gn.getState();
     if(yr===V&&shown.name===a?.name&&shown.photos.length===u.length&&
        u.every((photo,index)=>photo.src===shown.photos[index].src)){
       !he&&u.length&&Gn.activate();`);
  replace('yr=V,u.length&&setTimeout(()=>{Ie?.spot?.id===a.id&&(Gn.show(a.name,u,he),window.dispatchEvent(new CustomEvent("wl:spot-rendered",{detail:{spotId:a.id,name:a.name,photos:u}})))},650)',
    `yr=V;
     if(u.length){
       Gn.show(a.name,u,he);
       window.dispatchEvent(new CustomEvent("wl:spot-rendered",{detail:{spotId:a.id,name:a.name,photos:u}}))
     }`);
  replace('function U1(a){clearTimeout(Ah),','function U1(a){clearTimeout(Ah);if(lt)return;');
  replace('We=he?f.getBoundingClientRect().height:0,Te=W&&An&&!J','We=he&&!u?f.getBoundingClientRect().height:0,Te=W&&An&&!J');
  replace('he&&od(!0,We),he&&W&&U1(a)','We&&od(!0,We),he&&W&&U1(a)');
  // Only the pointer drag supplies a height while data-sheet-moving removes
  // the normal limit. During a scripted transition keep the final layout
  // from frame one. The sheet is bottom anchored, so an expanding sheet
  // starts BELOW its final position. Never translate by the full height gap.
  replace('wr=a,f.setAttribute("data-sheet-moving","");let H=Math.max(-72,Math.min(72,u-x))',
    'wr=a;let H=Math.max(-10,Math.min(10,x-u))');
  // A night deep link used to change the camera while the daylight capture
  // was still visible. Match the initial projection in either light mode.
  replace('e===0)document.documentElement.dataset.lighting==="night"?Hn(new Oe(-1.46,5.9,2.68)',
    'e===0)window.__ready&&document.documentElement.dataset.lighting==="night"?Hn(new Oe(-1.46,5.9,2.68)');
  // Pins activate on pointerup. After a sheet opens under the finger, a
  // WebView can send a second, synthetic click to its new photo instead.
  // Suppress only the compatibility mouse events for these handled buttons.
  replace('function ts(e){if(!e)return;let t=new WeakMap,n=',
    `function ts(e){if(!e)return;
    if(window.PointerEvent)e.addEventListener('touchend',event=>{
      if(event.cancelable&&!event.touches.length&&t.has(event.target.closest?.('button')))event.preventDefault();
    },{passive:false,capture:true});
    let t=new WeakMap,n=`);
  replace('fe.color&&ue.style.setProperty("--trail-color",fe.color)',
    'fe.color&&(ue.classList.add("wl-trail-color"),ue.style.setProperty("--trail-color",fe.color))');
  // Insert the ordinary place anchors while their container is still
  // hidden. Appending a new child on each camera step invalidates the
  // :has() selectors on the entire stage and body. Hidden anchors have
  // no layout boxes. Keep optional dining and trip markers lazy.
  replace('l.className="wl-pin-anchor",l.append(s)),be("#labels").appendChild(l||s);',
    'l.className="wl-pin-anchor",l.style.display="none",l.append(s),quRoot.appendChild(l));');
  // The label projection and hit testing use qo, including labels outside the
  // viewport. Defer the remaining choices until first use.
  for (const attach of ['append(o)','appendChild(n)']) {
    replace(',be("#labels").'+attach+';',';');
  }
  replace('be("#labels").appendChild(i);','');
  replace('r.className="map-label trip-pin",',
    'r.className=o.length===1&&o[0]==="✓"?"map-label trip-pin wl-picked":"map-label trip-pin",');
  // The price stamp has a transparent 44px touch target. Reserve the
  // whole target and space the visible prices before doing hit testing.
  // Keep a selected restaurant and trip planning independent of the cap.
  replace('v=0,M=nn[In]?.id;for(let j=0;j<A.length;j++){let S=A[j],',
    `v=0,M=nn[In]?.id;
     const wlDining=r&&!i&&h==="map"&&Ot.matches;
     const wlLimit=D>=6.5?(e<360?4:5):D>4.1?(e<360?6:8):Infinity;
     let wlShown=0;
     for(let j=0;j<A.length;j++){let S=A[j],`);
  replace('let we=mt&&O&&!O.dining;',
    'const price=wlDining&&O?.dining&&S.i!==In;if(price&&wlShown>=wlLimit){Xs(S,true);continue}let we=mt&&O&&!O.dining;');
  replace('Ae=ur&&D>8.5&&S.i!==In&&X','Ae=price&&D>4.1||ur&&D>8.5&&S.i!==In&&X');
  replace('if((m||j.routeId||j.tripStop)&&nr)', 'if((m||wlDining||j.routeId||j.tripStop)&&nr)');
  replace('we-(i?44:30)<Ee.bottom', 'we-(i||wlDining?44:30)<Ee.bottom');
  replace('if(Math.abs(Ee)<(i?45:26))','if(Math.abs(Ee)<(i||wlDining?46:26))');
  replace('let jt=ft?we||i||S.el.dataset.diningPrice?22:13:Qe;',
    'if(price&&ft)me=Ee+5.5;let jt=price&&ft?24:ft?we||i||S.el.dataset.diningPrice?22:13:Qe;');
  replace('De=se&&!Be;if(!S.waterLink', 'De=se&&!Be;if(price&&!De){Xs(S,true);continue}if(price)wlShown++;if(!S.waterLink');
  // A route entry (e.g. the south end of Su Causeway) may be far from
  // the site's name. Fit the 22px stamp against the same cached rectangles
  // as the labels. Don't measure DOM geometry on a moving frame.
  replace('}xu.length=v}function Kb(e,t,n)', '}visibleLabels=R;xu.length=v}function Kb(e,t,n)');
  replace('function Mb(){if(!rr.length)return;', `
    let visibleLabels=0;
    function stampLift(x,y){
      next: for (const lift of [15,45,69,-32]) {
        const bottom=y-lift, top=bottom-22;
        if (top<6 || bottom>Np-4) continue;
        for (let k=0;k<nr;k++) {
          const box=E1[k];
          if (x+Op.left+14>box.left && x+Op.left-14<box.right &&
              bottom+Op.top+3>box.top && top+Op.top-3<box.bottom) continue next;
        }
        for (let k=0;k<visibleLabels;k++) {
          const tag=$0[k];
          if (Math.abs(x-tag.x)<tag.clearance+13 &&
              bottom+2>tag.y-30 && top-2<tag.y) continue next;
        }
        return lift;
      }
      return 45;
    }
    function Mb(){if(!rr.length)return;`);
  replace('n.style.left=r+"px",n.style.top=(mt?c-15:c)+"px"}}function Hn(',
    `n.style.left=r+"px";
      let lift=mt?15:0;
      if (mt && !n.hidden && n.classList.contains('wl-picked')) {
        lift=stampLift(r,c);
        if (lift!==n._lift) {
          n._lift=lift;
          n.style.setProperty('--wl-stem',Math.max(0,lift-43)+'px');
          n.classList.toggle('wl-pin-near',lift===15);
          n.classList.toggle('wl-pin-down',lift<0);
        }
      }
      n.style.top=(c-lift)+"px";
    }}function Hn(`);

  replace('function Xs(e,t){e._hidden!==t&&(',
    'function Xs(e,t){if(!t&&e._hidden!==false){const pin=e.anchor||e.el;if(!pin.parentNode)quRoot.appendChild(pin)}e._hidden!==t&&(');
  replace('qu=ts(be("#labels"))','quRoot=be("#labels"),qu=ts(quRoot)');
  // aria-current, screen and size changes often describe the same update.
  // Let ResizeObserver take the measurement after layout, collapsing the
  // MutationObserver fallback into a single read on the next painted frame.
  replace('L.addEventListener("pointerdown",Me=>{if(Me.button&&Me.button!==0)return;let tt=Me.target.closest(Y)',
    `let thumbFrame=0,resetThumb=false;
    function measureThumb(){
      if(thumbFrame)cancelAnimationFrame(thumbFrame);
      thumbFrame=0;
      const instant=resetThumb;
      resetThumb=false;
      if(!Ke)Wt({instant});
    }
    function queueThumb(instant){
      resetThumb ||= instant;
      if(!thumbFrame)thumbFrame=requestAnimationFrame(()=>{thumbFrame=requestAnimationFrame(measureThumb)});
    }
    L.addEventListener("pointerdown",Me=>{if(Me.button&&Me.button!==0)return;let tt=Me.target.closest(Y)`);
  replace('requestAnimationFrame(()=>Wt({instant:tt}))','queueThumb(tt)');
  replace('Ke||requestAnimationFrame(()=>Wt({instant:!0}))}).observe(s,','Ke||queueThumb(true)}).observe(s,');
  // The fold handle moves between the nav and open sheets. Its return
  // changes each segment's width without resizing the nav itself.
  replace(',new ResizeObserver(()=>{Ke||Wt({instant:!0})}).observe(L),requestAnimationFrame(()=>Wt({instant:!0}))',
    `;const segmentSize=new ResizeObserver(()=>{
        // A new result can make both chip rows visible mid-layout. Write
        // the highlight after all resize notifications in this frame.
        resetThumb=true;
        if(thumbFrame)cancelAnimationFrame(thumbFrame);
        thumbFrame=requestAnimationFrame(measureThumb);
      });
      segmentSize.observe(L);
      if(Z==="nav")for(const button of L.querySelectorAll(Y))segmentSize.observe(button);
      queueThumb(true)`);
  // A segmented control may change or hide its own hit area on pointerup.
  // Cancel the matching touchend so its compatibility click cannot land on
  // an unrelated button which just appeared at the same screen coordinates.
  replace('L.addEventListener("pointerup",dn),L.addEventListener("pointercancel",dn),',
    `let handledTouch = false;
    L.addEventListener('touchstart',()=>{handledTouch=false},{passive:true});
    L.addEventListener('touchend',event=>{
      if(handledTouch && event.cancelable && !event.touches.length)event.preventDefault();
      handledTouch=false;
    },{passive:false});
    L.addEventListener("pointerup",dn),L.addEventListener("pointercancel",dn),`);
  replace('tt?(ge=performance.now()+260,Wt({instant:!1})):Me?.type==="pointerup"&&Me.pointerType==="touch"&&(Me.preventDefault(),',
    'tt?(handledTouch=Me?.pointerType==="touch",ge=performance.now()+260,Wt({instant:!1})):Me?.type==="pointerup"&&Me.pointerType==="touch"&&(handledTouch=true,Me.preventDefault(),');
  // A changed dialog or sheet triggers both observers. Avoid measuring its
  // intermediate layout or moving the fold handle inside a resize notification.
  replace('let j=new ResizeObserver(R),S=new MutationObserver(R);',
    'let tabFrame;const measureTab=()=>{if(tabFrame)cancelAnimationFrame(tabFrame);tabFrame=0;R()};'+
    'const queueTab=()=>{if(!tabFrame)tabFrame=requestAnimationFrame(()=>{tabFrame=requestAnimationFrame(measureTab)})};'+
    'let j=new ResizeObserver(queueTab),S=new MutationObserver(queueTab);');
  // A result click changes button styles. Read the saved directory scroll
  // position from the native scrolling event, before the sheet changes.
  replace('let Qe=!1;m.addEventListener("scroll",()=>{Qe||',
    'let savedTop=0,Qe=!1;m.addEventListener("scroll",()=>{if(!l.open)return;savedTop=m.scrollTop;Qe||');
  replace('p=De,z=m.scrollTop,ke=void 0,l.close()','p=De,z=savedTop,ke=void 0,l.close()');
  replace('if(z)m.scrollTop=0},back(se=p,Be)','savedTop=0;if(z)m.scrollTop=0},back(se=p,Be)');
  replace('me(!0,se),m.scrollTop=z;let De=f.get(se)','me(!0,se),m.scrollTop=savedTop=z;let De=f.get(se)');
  // Reserve the fold button when the first layout queue drains, before
  // measuring the selected segment and fading the opaque loader.
  replace('let O=k.find(ke=>ke.open);if(b=O||y.find(U),!b||!t("loader").hidden)',
    'let O=k.find(ke=>ke.open);if(b=O||y.find(U),!b)');
  // Avoid synchronous reflow to restart feedback that is already running.
  replace('L.classList.remove("is-wl-reacting"),L.offsetWidth,L.classList.add("is-wl-reacting")',
    'L.classList.add("is-wl-reacting")');
  replace('Y.classList.remove("wl-btn-pop"),Y.offsetWidth,Y.classList.add("wl-btn-pop")',
    'Y.classList.add("wl-btn-pop")');
  // Both framing and point focus use this unobstructed rectangle. Detect a
  // right hand detail sheet from layout, so rotation or folding restores it.
  replace('function ih(e,t,n){if(!mt||!us||!Ot.matches||e.hidden',
    `function ih(e,t,n){
      if (mt && Ot.matches && !e.hidden && ot.contains(e) &&
          (e.dataset.mode==="place" || e.dataset.mode==="route") && e.offsetLeft>t*.36) {
        return {left:18,right:e.offsetLeft-18,top:94,bottom:n-14};
      }
      if(!mt||!us||!Ot.matches||e.hidden`);
  // Portrait framing has a constant 50% / 34% target. Reuse the size from
  // the stage ResizeObserver while the directory is closing. If the visual
  // viewport changes (keyboard, rotation, dock), zl will size it again before
  // paint. Avoid forcing layout of the sheet from its own click handler.
  replace('function Bu(){if(!mt)return zl();',
    'function Bu(){if(!mt)return zl();if(Je&&window.__ready&&At.active&&Ot.matches&&!yb.matches&&Fp&&Np){hs=false;ms();return}');
  replace('function ms(){if(At.active){let i=ot.clientWidth,r=ot.clientHeight;',
    'function ms(){if(Je&&At.active&&Ot.matches&&!yb.matches&&Fp&&Np){'+
    'ot.style.setProperty("--map-focus-x",Fp*.5+"px");ot.style.setProperty("--map-focus-y",Np*.34+"px");'+
    'it.setViewOffset(Fp,Np,0,Np*.16,Fp,Np);return}if(At.active){let i=ot.clientWidth,r=ot.clientHeight;');
  // Begin a selected spot's flight on a rendered frame. Time spent applying
  // the panel layout should not eat the first part of the animation.
  replace('focusTimer=setTimeout(()=>m(Ie.spot.coordinates,1,Ie.spot.id),500)',
    'focusTimer=setTimeout(()=>{if(Ie?.spot)m(Ie.spot.coordinates,1,Ie.spot.id)},W&&lt&&u?70:500)');
  replace('Jt.start+=Math.max(0,e-Math.max(Jt.start,hu))',
    'Jt.start+=Math.max(0,e-Math.max(Jt.start,hu)),Jt.lastFrame!=null&&(Jt.lastFrame=e)');
  replace('let s=yt.clamp((e-Jt.start)/Jt.duration,0,1);',
    'if(Jt.lastFrame==null)Jt.start=e;else Jt.start+=Math.max(0,e-Math.max(Jt.lastFrame,Jt.start)-70);'+
    'Jt.lastFrame=e;let s=yt.clamp((e-Jt.start)/Jt.duration,0,1);');
  // Enter 湖畔 with the actual camera interpolation. Opening the wide lens
  // on the first landscape frame used to reveal the rectangular DEM edges.
  // S1 still respects the portrait aspect ratio and the current viewport.
  replace('n=ot.dataset.view==="sky"?76:39','n=ot.dataset.view==="sky"?(wlFlight?.lens??76):39');
  replace('function B1(){Ra(0),hr("sky"),Hn(new Oe(1.13,.123,-.38),new Oe(-1.25,.545,-.21))}',`
    var wlFlight;
    function wlLakesideFrame(progress) {
      const haze=wlFlight.haze;
      if(progress>=1 || wlFlight!==Jt || ot.dataset.view!=="sky"){
        wlFlight=null;
        haze.removeAttribute("data-wl-glide");
        haze.style.removeProperty("--wl-veil");
        S1();
        return;
      }
      const lens=yt.smoothstep(progress,.24,.93);
      wlFlight.lens=39+37*lens;
      S1();
      if(progress>.61) haze.style.setProperty("--wl-veil",1-yt.smoothstep(progress,.61,.98));
    }
    function B1(){
      const approach=ot.dataset.view!=="sky"&&!Cu.matches;
      Ra(0); hr("sky");
      Hn(new Oe(1.13,.123,-.38),new Oe(-1.25,.545,-.21));
      const haze=document.getElementById("wl-ink-hills");
      if(approach && Jt && haze){
        wlFlight=Jt;
        wlFlight.haze=haze;
        haze.setAttribute("data-wl-glide","");
        wlLakesideFrame(0);
      }
    }`);
  replace('if(Jt.focus){let l=Jt.split;', 'if(wlFlight)wlLakesideFrame(s);if(Jt.focus){let l=Jt.split;');
  replace('function Fu(e){if(Ce.update()', 'function Fu(e){if(wlFlight&&wlFlight!==Jt)wlLakesideFrame(1);if(Ce.update()');
  // Rasterize text at whole CSS pixels. The shared position cache takes
  // half-pixel units. Keep the same projection and touch hit testing.
  replace('let pt=Math.round(Se*2),fe=Math.round((we&&ft?Ee:W?Ee+10:me)*2);',
    'let pt=2*Math.round(Se),fe=2*Math.round(we&&ft?Ee:W?Ee+10:me);');
  replace('return Qe("day"),{rayEnvironment:B','return Qe("day"),{mobileNight:d,rayEnvironment:B');
  replace('R0=mt?Hd():null,j0=mt?Hd(!0):null','R0=null,j0=null');
  replace('N2(r,l,d,h,m,g,b,s);','');
  replace('ea=Hf(Qt,Ot.matches)','ea=null');
  // This entry is only mounted in the v3 phone shell. Specialize immutable
  // profile flags, leaving live viewport media queries for rotation intact.
  replace('us=document.body.classList.contains("atlas-checkin"),ur=document.body.classList.contains("westlake-v2"),mt=document.body.classList.contains("westlake-v3")',
    'us=true,ur=true,mt=true');
  replace('Je=mt&&(Ot.matches||$p)','Je=true');
  // The mobile profile already bypasses the desktop screen-space effects.
  // Keep its original direct draw and frame counters without those shaders.
  const direct=between('function M0(e,t,n=!0){','let i=e.extensions.has("EXT_color_buffer_float")');
  assert(direct.endsWith('}}}'));
  replace(between('function M0(e,t,n=!0){','function T0({frameEntrance:'),
    direct.replace('function M0(e,t,n=!0){','function M0(e){').replace('if(!n){',''));
  replace('Ma=M0(Qt,Ot.matches,!Je)','Ma=M0(Qt)');
  replace('function Cl(e,t){Co&&','function Cl(e,t){window.wlMapProgress?.(_0(e));Co&&');
  replace(between('  const sections=[document.querySelector("header")','  Cl(97,"正在呈现全景");'),`
  const sections=[document.querySelector("header"),document.querySelector("main")];
  await Hb();sizeMapForEntry();
  `);
  replace('await na()}async function zb(){','}async function zb(){');
  // The mobile entry registers its offline cache after the first full draw.
  replace('navigator.serviceWorker?.register("./westlake-ui-worker.js").catch(()=>{})','void 0');
  // Yield to a paint between the two full-size frames. The second frame
  // need not queue a timer after its animation callback as well.
  replace('Fu(performance.now());await na();\n  Fu(performance.now());await zb();',
    'Fu(performance.now());Qt.getContext().flush();await new Promise(requestAnimationFrame);\n  Fu(performance.now());await zb();');
  // The fence follows the second visible-size draw. Do not poll a busy GPU
  // synchronously or expose a partly presented canvas on a slow device.
  replace(between('async function zb(){','async function Db(e=!1)'),`
    function sizeMapForEntry(){
      if(!Fp||!Np||hs||ot.clientWidth!==Fp||ot.clientHeight!==Np||window.wlLayoutQueue)zl();
      if(!wlBufferReady&&Fp&&Np){
        const uaText=navigator.userAgent;
        if(/AppleWebKit/.test(uaText)&&!/(Chrome|Chromium|Edg|Android)/.test(uaText)){
          const ratio=ua();
          const side=Math.min(Math.floor(1280/ratio),Math.max(Fp,Np,innerWidth,innerHeight));
          Qt.setDrawingBufferSize(side,side,ratio);
          Ln.style.objectFit='cover';
          wlCrop={};
          fitMap(Fp,Np);
        }else Qt.setDrawingBufferSize(Fp,Np,ua());
        wlBufferReady=true;
      }
      if(window.wlLayoutQueue){
        const queue=window.wlLayoutQueue; delete window.wlLayoutQueue;
        for(const update of queue)update({instant:true});
      }
    }
    async function zb(){
      const gl=Qt.getContext(), fence=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      if(gl.isContextLost())throw Error('WebGL context lost');
      if(!fence)return na();
      try{
        gl.flush();
        // Only poll after the next paint. This also guarantees a painted
        // second frame on fast devices without a redundant wait after it.
        let state;
        do{
          await na();
          state=gl.clientWaitSync(fence,0,0);
          if(gl.isContextLost())throw Error('WebGL context lost');
          // Some WebViews expose fences but cannot wait on them. Finish only
          // in this exceptional case, never as part of the usual draw loop.
          if(state===gl.WAIT_FAILED){
            gl.finish();
            if(gl.isContextLost())throw Error('Map frame not submitted');
          }
        }while(state===gl.TIMEOUT_EXPIRED);
      }finally{gl.deleteSync(fence)}
    }
  `);
  replace('await zb();\n  await na();',`await zb();
    if(!Qt.debug.checkShaderErrors){
      Qt.debug.checkShaderErrors=true;
      const gl=Qt.getContext();
      for(const p of Qt.info.programs){
        if(!gl.getProgramParameter(p.program,gl.LINK_STATUS)){
          throw Error(gl.getProgramInfoLog(p.program)||'Unable to link map shaders');
        }
      }
    }`);
  replace('kt.update(e,it,rt,Ce.target),','kt.update(e,it,rt,Ce.target),updateMobile(e),');
  // One continuous ground mesh replaces the separate terrain rim.
  replace(between('un&&yn&&(un.visible=','li.expandByScalar(.035)'),'');
  replace('jb();\n\nvar nearbyPhotoObserver','jb().catch(window.wlLoadFailed);\n\nvar nearbyPhotoObserver');
  replace('on&&(yu=setTimeout(()=>{if(Ti&&!Ji)window.wlGuide?.fail()},6e4));','');
  replace('()=>window.wlGuide?.fail()','()=>window.wlLoadFailed(Error("WebGL context lost"))');
  // A webview may reject replaceState even on its own public URL.
  for(const initial of ['new URLSearchParams(location.search).get("view")','new URLSearchParams(window.location.search),x=c0','let R=new URLSearchParams(location.search),p=R.get("focus")']){
    replace(initial,initial.replace(/(?:window\.)?location\.search/,'window.wlInitialSearch??location.search'));
  }
  replace('Choose land or a path inside the map area.','请在地图内选择陆地或步道。');
  replace('This is water. Choose a shore or bridge.','这里是水面，请选择岸边或桥面。');
  replace(escaped('点地图选起点。用键盘时可平移地图，再按回车确认。'),'轻点地图，或把准星移到起点后确认。');
  replace(escaped('无法定位，可以选择附近地标。'),'无法定位，请搜索地名或在地图选点。');
  // The mobile document is also the WeChat scan target. Switching tabs
  // must stay in memory, even if the host blocks or intercepts history.
  replace(between('function Jh(a){','function zo(a,u,x){'),'function Jh(){}');
  replace('history.pushState(null,"",be("#nearby-full-map").href),','');
  replace('window.history.replaceState({},"",G.toString()),','');
  // Keep all touch changes in the phone build. The desktop entry uses
  // the unchanged camera and shareable URL behavior.
  const tactile=read('mobile/feedback.js');
  for(const ms of [5,6]){
    replace('try{window.Capacitor?.Plugins?.Haptics?.impact?.({style:"LIGHT"})}catch{}try{navigator.vibrate?.('+ms+')}catch{}',
      'wlFeedback("tick");');
  }
  // Only a position accepted by the walking network gets a confirmation.
  replace('if(hi=V,oi=null,fi(!1,!vt.matches)', 'wlFeedback("confirm");if(hi=V,oi=null,fi(!1,!vt.matches)');
  replace('Nl();function Zp(){',tactile+'\n'+read('mobile/touch-map.js')+'\nNl();function Zp(){');
  replace('}function hr(e){let t=e==="sky"',';wlDragMode(e,t,o)}function hr(e){let t=e==="sky"');
  const planner='function Jh(){}';
  replace(planner,read('mobile/origin-edit.js')+'\n'+planner);
  replace('Hh(),Gh(),en.setAttribute','Hh(),Gh(),wlOriginEdit.sync(),en.setAttribute');
  replace('Cn=a,e.toggleAttribute("data-origin-picking",a)','Cn=a,wlOriginEdit.picking(a),e.toggleAttribute("data-origin-picking",a)');
  replace('En=a,f.toggleAttribute("data-settings-open",a)','En=a,a||wlOriginEdit.finish(u),f.toggleAttribute("data-settings-open",a)');
  replace('function Ms(a,u=!1){let x=', 'function Ms(a,u=!1){if(!a)wlOriginEdit.release();let x=');
  replace('oe?.addEventListener("click",()=>{Yo=null,Cn&&fi(!1)',
    'oe?.addEventListener("click",()=>{if(wlOriginEdit.apply())return;Yo=null,Cn&&fi(!1)');
  replace('let Lt=K&&Pt&&(eo()?', 'let Lt=K&&Pt&&!wlOriginEdit.holds()&&(eo()?');
  replace('pe=lt?Ys(wn,null,u,x,Wn):wn&&',
    'pe=Ge&&wlOriginEdit.holds()&&!(Ft&&xt)?wlOriginEdit.resolve(Ge,u,x):lt?Ys(wn,null,u,x,Wn):wn&&');
  // Use the same season painter in both the Worker and the local fallback.
  // No extra network/module work should compete with the first drag.
  const seasonWorker=read('atlas-season-worker-VDGS52CL.js').trim();
  const workerMain=seasonWorker.replace(/^import\{a as l\}from"\.\/map-UPEJCTU7\.js";/,'');
  assert.notEqual(workerMain,seasonWorker,'Season worker entry changed');
  replace(between('let A=document.querySelector(\'meta[name="atlas-season-worker"]\')','g.onerror=f=>{f.preventDefault(),U()}'),
    'const url=URL.createObjectURL(new Blob(["const l=",Ef.toString(),";",'+JSON.stringify(workerMain)+'],{type:"text/javascript"}));'+
    'try{g=new Worker(url)}finally{URL.revokeObjectURL(url)}');
  const scratch='.mobile-entry.js';
  const license='/*! '+read('THREE-LICENSE.txt').trim()+' */\n';
  // The in-document bundle runs before the binary terrain arrives. Keep the
  // external fallback self-contained in case the document was cut short.
  // The first verified packet contains the shared Three.js module. Use the
  // exports selected by Bun, keeping unused functionality out of the packet.
  // Both the map and its landmark builders must use the same class instances.
  const engine='./map-YJTIW2MX.js';
  const compile=(stream,external=[])=>execFileSync('bun',['build',scratch,'--target=browser','--minify',
      '--define','__WL_STREAM__:'+stream,'--external=./map-YNIOCOAB.js','--external=./map-KI4WTU4X.js',...external],
      {encoding:'utf8',maxBuffer:3*1024*1024}).replace(/\r\n/g,'\n').replace(/[ \t]+$/gm,'');
  function bundle(stream){
    const raw=compile(stream,stream?['--external='+engine]:[]);
    return license+'window.wlModuleStarted=true;\n'+raw+'\n/* wl-mobile-end */\n';
  }
  let inline,library;
  fs.writeFileSync(scratch,app);
  try{
    inline=bundle(true);
    assert(inline.includes('window.wlElevation')&&!inline.includes(terrain.toString('base64')));
    fs.writeFileSync('app-mobile-v3.js',bundle(false));
    const exports=new Set(),imports=[];
    inline=inline.replace(/import\{([^}]+)\}from["']\.\/map-YJTIW2MX\.js["'];?/g,(_,list)=>{
      const bindings=list.split(',').map(spec=>{
        const [name,alias]=spec.trim().split(/\s+as\s+/);
        assert(/^[\w$]+$/.test(name)&&(!alias||/^[\w$]+$/.test(alias)));
        exports.add(name);
        return alias?name+':'+alias:name;
      });
      imports.push(...bindings);return '';
    });
    assert(exports.size>40&&exports.has('Ja')&&!inline.includes(engine),'Unexpected mobile Three.js imports');
    inline='const {'+imports.join(',')+'}=window.wlThree;\n'+inline;
    fs.writeFileSync(scratch,'import * as THREE from "'+engine+'";\nimport {prepareBase} from "./mobile/prepare.js";\n'+earlyWaterfront+'\nwindow.wlThree={prepareBase:(r,h)=>prepareBase(r,h,buildWaterfront),'+
      [...exports].map(key=>key+':THREE.'+key).join(',')+'};');
    library=license+execFileSync('bun',['mobile/build-renderer.mjs'],{
      encoding:'utf8',maxBuffer:3*1024*1024
    }).replace(/\r\n/g,'\n').replace(/[ \t]+$/gm,'');
    assert(library.includes('.initMapBuffers='),'Missing renderer buffer preparation');
  }finally{fs.unlinkSync(scratch)}
  let html=read('checkin.html');
  // Keep the phone interface on the original request path, including the
  // small ink illustration, without an extra connection or late restyle.
  for(const [open,close,source] of [
    ['<img class="wl-boot-img" alt="" decoding="sync" fetchpriority="high" />','</div>','mobile/ink-fold.svg'],
    ['<div id="wl-ink-hills" aria-hidden="true">','</div>','mobile/ink-hills.svg']
  ]){
    const begin=html.indexOf(open),end=html.indexOf(close,begin);
    assert(begin>=0&&end>begin&&begin===html.lastIndexOf(open),'Missing or repeated slot '+open);
    html=html.slice(0,begin+open.length)+'\n'+read(source).trim()+'\n'+html.slice(end);
  }
  const location=original.match(/ri=\[120\.\d+,30\.\d+\]/)?.[0];
  assert(location,'Missing West Lake coordinates');
  const sun='const Fi=Math.PI/180,'+location+';'+between('function Ug(','function si(')+between('function Za(','function $o(');
  const preflight=read('mobile/scene-time.js').replace('/* WL_SOLAR_MODEL */',()=>sun);
  html=await require('./embed.cjs')(html,inline,terrain,library,preflight);
  fs.writeFileSync('checkin.html',html);
}
build().catch(error=>{console.error(error);process.exitCode=1});

// Run from westlake-3d with Node and Bun installed. Keep the Antigravity UI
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
  let app=original;
  const replace=(from,to)=>{
    assert(app.includes(from),'Missing hook '+from.slice(0,70));
    app=app.replace(from,()=>to);
  };
  const causes=(await import('../map-ZM2ANRP6.js')).T;
  const trailIds=new Set([...between('var Dy="https://','function Qf(').matchAll(/Mn\("(\d+)"/g)].map(m=>m[1]));
  const roads=JSON.parse(read('westlake.json')).roads.filter(road=>causes.has(road.id)||trailIds.has(road.id))
    .map(({id,walk,kind,nodes,c})=>trailIds.has(id)?{id,walk,kind,nodes,c}:{id,c});
  for(const id of [...causes,...trailIds]) assert(roads.some(r=>r.id===id),'Missing path '+id);
  const shore='async function addShoreFeatures(){const e={roads:'+JSON.stringify(roads)+'},B=Pg(e.roads,dt),ke=null;'+
    between('let pt=mt?[]:null,fe=_g(','let[ne,de]=dt(nn[6].c)').replace('t||kt.populateRoads(e.roads,Va,dt,cn,co,e.bbox);','')+
    between('let qe=Bg({project:dt','Object.assign(ei.userData,{bbox:e.bbox')+
    'return Ve}';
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
  replace('function U1(a){clearTimeout(Ah),','function U1(a){clearTimeout(Ah);if(lt)return;');
  replace('We=he?f.getBoundingClientRect().height:0,Te=W&&An&&!J','We=he&&!u?f.getBoundingClientRect().height:0,Te=W&&An&&!J');
  replace('he&&od(!0,We),he&&W&&U1(a)','We&&od(!0,We),he&&W&&U1(a)');
  // A night deep link used to change the camera while the daylight capture
  // was still visible. Match the initial projection in either light mode.
  replace('e===0)document.documentElement.dataset.lighting==="night"?Hn(new Oe(-1.46,5.9,2.68)',
    'e===0)window.__ready&&document.documentElement.dataset.lighting==="night"?Hn(new Oe(-1.46,5.9,2.68)');
  // Rasterize text at whole CSS pixels. The shared position cache takes
  // half-pixel units. Keep the same projection and touch hit testing.
  replace('let pt=Math.round(Se*2),fe=Math.round((we&&ft?Ee:W?Ee+10:me)*2);',
    'let pt=2*Math.round(Se),fe=2*Math.round(we&&ft?Ee:W?Ee+10:me);');
  replace('return Qe("day"),{rayEnvironment:B','return Qe("day"),{mobileNight:d,rayEnvironment:B');
  replace('R0=mt?Hd():null,j0=mt?Hd(!0):null','R0=null,j0=null');
  replace('N2(r,l,d,h,m,g,b,s);','');
  replace('ea=Hf(Qt,Ot.matches)','ea=null');
  replace('function Cl(e,t){Co&&','function Cl(e,t){window.wlMapProgress?.(_0(e));Co&&');
  replace(between('  const sections=[document.querySelector("header")','  Cl(97,"正在呈现全景");'),`
  const sections=[document.querySelector("header"),document.querySelector("main")];
  await Hb();zl();
  if(window.wlLayoutQueue){
    const queue=window.wlLayoutQueue; delete window.wlLayoutQueue;
    for(const update of queue)update({instant:true});
  }
  `);
  replace('await na()}async function zb(){','}async function zb(){');
  // The mobile entry registers its offline cache after the first full draw.
  replace('navigator.serviceWorker?.register("./westlake-ui-worker.js").catch(()=>{})','void 0');
  // The fence follows the second visible-size draw. Do not poll a busy GPU
  // synchronously or expose a partly presented canvas on a slow device.
  replace(between('async function zb(){','async function Db(e=!1)'),`
    async function zb(){
      const gl=Qt.getContext(), fence=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      if(!fence)return;
      try{
        gl.flush();
        while(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
          if(gl.isContextLost())throw Error('WebGL context lost');
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
      }finally{gl.deleteSync(fence)}
    }
  `);
  replace('kt.update(e,it,rt,Ce.target),','kt.update(e,it,rt,Ce.target),updateMobile(e),');
  // One continuous ground mesh replaces the separate terrain rim.
  replace(between('un&&yn&&(un.visible=','li.expandByScalar(.035)'),'');
  replace('jb();\n\nvar nearbyPhotoObserver','jb().catch(window.wlLoadFailed);\n\nvar nearbyPhotoObserver');
  replace('on&&(yu=setTimeout(()=>{if(Ti&&!Ji)window.wlGuide?.fail()},6e4));','');
  replace('()=>window.wlGuide?.fail()','()=>window.wlLoadFailed(Error("WebGL context lost"))');
  const scratch='.mobile-entry.js';
  fs.writeFileSync(scratch,app);
  try{
    execFileSync('bun',['build',scratch,'--target=browser','--minify','--external=./map-YNIOCOAB.js','--external=./map-KI4WTU4X.js','--outfile=app-mobile-v3.js'],{stdio:'inherit'});
  }finally{fs.unlinkSync(scratch)}
  const output='app-mobile-v3.js';
  const license='/*! '+read('THREE-LICENSE.txt').trim()+' */\n';
  fs.writeFileSync(output,license+'window.wlModuleStarted=true;\n'+read(output).replace(/[ \t]+$/gm,'')+'\n/* wl-mobile-end */\n');
  let html=read('checkin.html');
  const tag='<script id="wl-map-assets">';
  assert(html.includes(tag));
  html=html.slice(0,html.indexOf(tag)+tag.length)+'\n'+read('mobile/boot.js').trim()+'\n'+html.slice(html.indexOf('</script>',html.indexOf(tag)));
  // Keep the phone interface on the original request path, including the
  // small ink illustration, without an extra connection or late restyle.
  for(const [open,close,source] of [
    ['<style id="wl-mobile-lakeside">','</style>','mobile/interface.css'],
    ['<div id="wl-ink-hills" aria-hidden="true">','</div>','mobile/ink-hills.svg'],
    ['<script id="wl-mobile-lakeside-actions">','</script>','mobile/interface.js']
  ]){
    const begin=html.indexOf(open),end=html.indexOf(close,begin);
    assert(begin>=0&&end>begin&&begin===html.lastIndexOf(open),'Missing or repeated slot '+open);
    html=html.slice(0,begin+open.length)+'\n'+read(source).trim()+'\n'+html.slice(end);
  }
  fs.writeFileSync('checkin.html',html);
}
build().catch(error=>{console.error(error);process.exitCode=1});

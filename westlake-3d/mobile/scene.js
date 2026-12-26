// Included in the app module by compile.cjs. Reuse the atlas camera, lighting,
// landmark builders, trails, layer controls, picking and full trip planner.
import { createCity } from './mobile/city.js';
import { createGround } from './mobile/ground.js';
import { createSites } from './mobile/sites.js';
const classes = {BufferGeometry:_n, BufferAttribute:Sn, Texture:Em, ShaderMaterial:Fo,
  Mesh:Nn, InstancedBufferGeometry:Vm, InstancedBufferAttribute:cc};
let surface, district;
// A common shader for the many styles of stone, timber and roof in the
// detailed bridge and pagoda meshes. Keep vertex colors and solar direction.
function simplifyMaterials(group) {
  const cache=new Map();
  group.traverse(mesh=>{
    const base=mesh.material;
    if (!base?.isMeshStandardMaterial || mesh.isInstancedMesh) return;
    if(!cache.has(base)) {
      const material=new Fo({
        name:base.name, side:base.side, vertexColors:base.vertexColors,
        uniforms:{
          tint:{value:base.color},night:kt.mobileNight,snow:kt.snowAmount,
          sun:{value:kt.rayEnvironment.direction}
        },
        vertexShader:`
          uniform vec3 tint,sun;
          uniform float night,snow;
          varying vec3 pigment;
          void main(){
            vec3 rgb=tint;
            #ifdef USE_COLOR
              rgb*=color;
            #endif
            vec3 n=normalize(mat3(modelMatrix)*normal);
            float light=.69+.38*max(0.,dot(n,sun))+.09*n.y;
            vec3 day=pow(rgb,vec3(.4545))*light;
            day=mix(day,vec3(.9,.93,.96),max(0.,n.y)*.84*snow);
            vec3 lantern=vec3(1.,.64,.28)*step(.45,rgb.r)*max(.0,1.-n.y);
            pigment=mix(day,day*.30+lantern*.55,night);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
        fragmentShader:'varying vec3 pigment; void main(){gl_FragColor=vec4(pigment,1.);}'
      });
      cache.set(base,material);
    }
    mesh.material=cache.get(base);
  });
}
function updateMobile(time) {
  if (!district) return;
  const sunY = kt.rayEnvironment?.direction?.y ?? 0.5;
  const night = kt.mobileNight.value;
  const wm = document.documentElement.dataset.weatherMood || 'auto';
  const rawDusk = Math.max(0, 1 - Math.abs(sunY - 0.14) / 0.19) * (1 - night * 0.85);
  const dusk = wm === 'sunset' ? Math.max(rawDusk, 0.9 * (1 - night * 0.7)) : rawDusk;
  const fog = wm === 'fog' ? (1 - night * 0.85) : 0;
  const env = {night, dusk, fog, season:document.documentElement.dataset.season,
    snow:kt.snowAmount.value, time:time*.001};
  surface.update(env);
  district.update(env);
}

async function localSurvey(){
  const texture=new Image();
  const decoded=new Promise((resolve,reject)=>{
    texture.onload=resolve;
    texture.onerror=()=>reject(Error('Terrain mask unavailable'));
  });
  if(__WL_STREAM__){
    const mask=await window.wlSurvey;
    window.wlSurvey=null;
    if(typeof mask==='string')texture.src=mask;
    else{
      // Only an interrupted transfer uses the separate binary recovery file.
      const bytes=new Uint8Array(mask);
      let text='';
      for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));
      texture.src='data:image/webp;base64,'+btoa(text);
    }
    await decoded;
  }else{
    texture.src='data:image/webp;base64,__MASK_B64__';
    await decoded;
  }
  return texture;
}
async function localGround() {
  let bytes;
  if(__WL_STREAM__){
    const [height,raw]=await window.wlElevation;
    window.wlElevation=null;
    if(raw)return height;
    bytes=new Uint8Array(height);
  }else{
    const source=atob('__HEIGHT_B64__');
    bytes=new Uint8Array(source.length);
    for(let i=0;i<bytes.length;i++)bytes[i]=source.charCodeAt(i);
  }
  // Restore the lossless height residuals without a second allocation.
  const n=new DataView(bytes.buffer).getFloat32(0,true);
  for(let i=0;i<n*n;i++){
    const p=52+i, a=i%n?bytes[p-1]:0, b=i>=n?bytes[p-n]:0, c=i%n&&i>=n?bytes[p-n-1]:0;
    const predictor=Math.max(Math.min(a,b),Math.min(Math.max(a,b),a+b-c));
    bytes[p]=predictor+((bytes[p]>>1)^-(bytes[p]&1));
  }
  return bytes.buffer;
}

async function jb() {
  const e=Ot.matches, y={bbox:[120.108,30.215,120.176,30.281]};
  const D = key => Object.hasOwn(A,key) ? Tb(key,A[key]) :
    Object.hasOwn(Ri,key) ? (oh(Ri[key]),true) :
    Object.hasOwn(Go,key) ? (v1(nn.find(item=>item.id===key).c, Go[key]),true) : false;
  Cl(58,'正在绘制湖岸');
  if(window.wlRouteWorker && window.wlHasAsset('mobile/route-v2.bin')) k1().catch(()=>{});
  const survey=localSurvey();
  survey.catch(()=>{});
  const height=await localGround();
  const groups = {terrain:rt.Terrain, water:rt.Water, roads:rt.Roads,
    buildings:rt.Buildings, trees:rt.Trees};
  surface=await createGround(classes,groups,height);
  cn=surface.height; co=surface.inWater;
  un=surface.mesh;
  un.name='DSM_Terrain_1_8x';
  un.sampleHeight=cn;
  un.groundVisibility=(x,z)=>x>=surface.bounds[0]&&z>=surface.bounds[1]&&x<=surface.bounds[2]&&z<=surface.bounds[3]?1:0;
  un.userData.bounds=[120.004,30.153,120.278,30.38];
  yn=[-4.577,-5.144,4.577,5.144];
  ds.visible=false;
  be('#map-context-credits').hidden=false;
  Cl(66,'正在点亮湖畔');
  const waterfront=await addShoreFeatures();
  simplifyMaterials(ei);
  // Warm up the actual draw lists alongside route planning and sheet layout.
  Qt.compileAsync?.(Bo,it).catch(()=>{});
  Qs=[]; Ro=true;
  ci();
  /* ATLAS_CAMERA */
  // A non-null link.sheet is not proof the theme was applied.
  await window.wlRequireLayout?.();
  for(const el of document.querySelectorAll('header,main')) el.inert=true;
  document.body.setAttribute("data-map-warming","");
  document.body.removeAttribute("data-map-loading");
  Gp?.ready();O1?.ready();
  // Db sizes the populated view once after the stylesheet and plan settle.
  // Measuring here too forces a second synchronous layout of the whole UI.
  Cl(74,'正在绘制街区');
  const instances=await window.wlCity;
  if(!instances)throw Error('Missing buildings');
  district=createCity(classes,groups,instances,surface);
  // Warm up the populated scene and DOM while the last resources are in
  // flight. The loader covers both the GPU upload and the validation draws.
  const canWarm=!At.active&&!R.has('trip')&&!R.has('focus');
  if(canWarm){
    let timer;
    const waiting=new Promise(resolve=>{timer=setTimeout(()=>resolve(true),40)});
    const warm=await Promise.race([survey.then(()=>false),waiting]).finally(()=>clearTimeout(timer));
    if(warm&&!document.hidden&&!Qt.getContext().isContextLost()){
      sizeMapForEntry();
      Fu(performance.now());
    }
  }
  Cl(85,'正在绘制湖岸');
  const texture=surface.setSurvey(await survey);
  if(canWarm&&!document.hidden)Qt.initTexture(texture);
  Cl(93,'正在绘制地标');
  const sites=await window.wlSites;
  if(!sites)throw Error('Missing landmarks');
  window.wlSites=null;
  const temples=createSites(classes,rt.Landmarks,sites,surface);
  lo(temples,new Fo({
    side:vi, vertexColors:true, uniforms:{night:kt.mobileNight},
    vertexShader:`
      attribute float landmarkGlow;
      varying vec3 pigment;
      uniform float night;
      void main(){
        pigment=mix(color,color*.28+vec3(1.,.71,.34)*landmarkGlow,night);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:'varying vec3 pigment; void main(){gl_FragColor=vec4(pigment,1.);}'
  }),'Garden_and_Temple_Sites',rt.Landmarks);
  window.wlCity=null;
  Object.assign(ei.userData,{bbox:y.bbox,treeCount:district.groveCrowns,
    buildingCount:district.buildings,roadSegments:surface.roads,waterfront});
  window.__model=ei;
  window.__stats={trees:district.groveCrowns, groveCrowns:district.groveCrowns,
    buildings:district.buildings,sites:temples.userData.sites,roads:surface.roads,waterfront,
    get routeWorker(){return x1},trails:ss.map(({route,geometry})=>({id:route.id,
      name:route.name,meters:Math.round(geometry.length),start:route.legs[0].coordinates[0]}))};
  Cl(95,'正在连接步道');
  await Promise.all([At.initialPlan, R.has('trip')?s1(R):null]);
  for(const g of Object.values(rt)) if(g instanceof Pu) g.finishPlacement();
  Pa=false; Rp=true;
  ci();Ba(ua());
  await Db(true);
}

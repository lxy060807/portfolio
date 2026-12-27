// Included in the app module by compile.cjs. Reuse the atlas camera, lighting,
// landmark builders, trails, layer controls, picking and full trip planner.
import {stoneShader,landmarkShader} from './mobile/shaders.js';
import { prepareCity } from './mobile/city.js';
import { createGround,decodeElevation } from './mobile/ground.js';
const prepareBase=__WL_STREAM__?window.wlThree.prepareBase:null;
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
        ...stoneShader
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
      // Native bitmap decoding avoids a base64 copy and a synchronous
      // image decode on the first WebGL texture upload. Older embedded
      // browsers can still use the same verified WebP through <img>.
      if(window.createImageBitmap){
        try{return await createImageBitmap(new Blob([mask],{type:'image/webp'}))}
        catch{/* Fall through to the regular browser decoder. */}
      }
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
function localGround() {
  const source=atob('__HEIGHT_B64__');
  const bytes=new Uint8Array(source.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=source.charCodeAt(i);
  return decodeElevation(bytes);
}

// Link only the map's actual batches. The full scene also holds hidden
// desktop effects, which should not compete with the first mobile draw.
function warmMapLayer(layer){
  Qt.compileAsync?.(layer,it,Bo).then(()=>{
    if(window.__ready||Qt.getContext().isContextLost())return;
    const seen=new Set();
    layer.traverseVisible(mesh=>{
      if(!mesh.material?.isShaderMaterial)return;
      const program=Qt.properties.get(mesh.material).currentProgram;
      if(!program?.program||seen.has(program)||!program.isReady?.())return;
      seen.add(program);
      // Discover the uniform bindings and check the linked program while
      // more map data arrives. The regular draw is the fallback.
      program.getUniforms();
    });
  }).catch(()=>{});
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
  const base=__WL_STREAM__?await (Qt.wlBase||prepareBase(Qt,window.wlElevation)):null;
  delete Qt.wlBase;
  window.wlElevation=null;
  // Let the browser parse any waiting interface packets between starting
  // the module and building the detailed waterfront geometry.
  if(__WL_STREAM__)await new Promise(done=>setTimeout(done,0));
  const meshStart=performance.now();
  const groups = {terrain:rt.Terrain, water:rt.Water, roads:rt.Roads,
    buildings:rt.Buildings, trees:rt.Trees};
  if(__WL_STREAM__){
    base.attach(groups);
    surface=base.surface;
  }else{
    surface=await createGround(classes,groups,localGround());
  }
  // Start the actual upload before the final UI measurement. The remaining
  // city section can continue transferring while the browser decodes WebP.
  const surveyReady=survey.then(image=>{
    const texture=surface.setSurvey(image);
    if(!document.hidden)Qt.initTexture(texture);
  });
  surveyReady.catch(()=>{});
  const fillCity=__WL_STREAM__?base.fillCity:prepareCity(classes,groups);
  if(!__WL_STREAM__)warmMapLayer(ei);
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
  const waterfront=await addShoreFeatures(base?.waterfront);
  // Time geometry only, after elevation is ready. Downloads never determine
  // render density. Keep the exact same layer, texture and instance data.
  if(performance.now()-meshStart+(base?.geometryTime||0)>380)wlLowBudget=true;
  simplifyMaterials(ei);
  warmMapLayer(ei);
  // Upload finished terrain and bridge attributes while the street and
  // tree instances are in flight. No draw or presentation takes place.
  if(__WL_STREAM__&&!document.hidden)Qt.initMapBuffers?.(ei);
  Qt.getContext().flush();
  // Geometry depends on elevation and the verified city packet only.
  const blocks=window.wlCity.then(instances=>{
    if(!instances)throw Error('Missing buildings');
    return fillCity(instances,surface);
  });
  // Link the landmark shader before the final texture upload as well.
  const landmarks=window.wlSites.then(sites=>{
    if(!sites)throw Error('Missing landmarks');
    window.wlSites=null;
    const temples=createSites(classes,rt.Landmarks,sites,surface);
    const mesh=lo(temples,new Fo({
      side:vi, vertexColors:true, uniforms:{night:kt.mobileNight},
      ...landmarkShader
    }),'Garden_and_Temple_Sites',rt.Landmarks);
    warmMapLayer(mesh);
    if(__WL_STREAM__&&!document.hidden)Qt.initMapBuffers?.(mesh);
    return temples;
  });
  landmarks.catch(()=>{});
  blocks.catch(()=>{});
  Qs=[]; Ro=true;
  ci();
  /* ATLAS_CAMERA */
  // A non-null link.sheet is not proof the theme was applied.
  await window.wlRequireLayout?.();
  for(const el of document.querySelectorAll('header,main')) el.inert=true;
  document.body.setAttribute("data-map-warming","");
  document.body.removeAttribute("data-map-loading");
  Gp?.ready();O1?.ready();
  // In the ordinary map view the initial camera and panel layout are
  // settled. Prepare the full-size drawing buffer now. Db checks the live
  // viewport again before drawing (including rotations during download).
  if(__WL_STREAM__&&!At.initialPlan&&!R.has('trip')&&!document.hidden)sizeMapForEntry();
  Cl(74,'正在绘制街区');
  district=await blocks;
  Cl(85,'正在绘制湖岸');
  await surveyReady;
  Cl(93,'正在绘制地标');
  const temples=await landmarks;
  base?.releasePrograms?.();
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
  ci();
  await Db(true);
}

// This module ships with the mobile renderer. Compile the actual terrain,
// building and tree programs while the UI and street data are in flight.
import { $ as Scene, Y as Camera, Z as Group, Aa as HemisphereLight, Ba as DirectionalLight,
  _ as Fog, c as shadowMapType, g as toneMapping, x as colorSpace, S as BufferGeometry, O as BufferAttribute, E as Texture,
  W as ShaderMaterial, T as Mesh, Ca as InstancedBufferGeometry, ba as InstancedBufferAttribute
} from '../map-YJTIW2MX.js';
import {createGround,decodeElevation} from './ground.js';
import {prepareCity} from './city.js';
import {stoneShader,landmarkShader} from './shaders.js';
import {e as DoubleSide} from '../map-YJTIW2MX.js';

const classes={BufferGeometry,BufferAttribute,Texture,ShaderMaterial,Mesh,
  InstancedBufferGeometry,InstancedBufferAttribute};

export async function prepareBase(renderer,elevation,buildWaterfront) {
  const [bytes,raw]=await elevation;
  const start=performance.now();
  const groups={terrain:new Group(),buildings:new Group(),trees:new Group()};
  const surface=await createGround(classes,groups,raw?bytes:decodeElevation(new Uint8Array(bytes)));
  const fillCity=prepareCity(classes,groups);
  const geometryTime=performance.now()-start;
  // Mirror the atlas lighting and output flags so the renderer can reuse
  // the same programs. No partial scene is ever drawn.
  let releasePrograms;
  if(renderer?.compileAsync){
    try{
      // Check LINK_STATUS once after the startup fence. Reading both
      // driver logs for every program serializes otherwise parallel links.
      renderer.debug.checkShaderErrors=false;
      renderer.atlasFrameUniforms=true;
      renderer.outputColorSpace=colorSpace;
      renderer.toneMapping=toneMapping;
      renderer.toneMappingExposure=1.15;
      // Both parameters are included in the shader program key, even
      // when a particular material does not sample the sun shadow map.
      renderer.shadowMap.type=shadowMapType;
      const scene=new Scene(), camera=new Camera(39,1,.008,80);
      scene.fog=new Fog(15199977,10,26);
      const sun=new DirectionalLight(16774879,3.1);
      sun.castShadow=true;
      scene.add(new HemisphereLight(16055295,7439463,2.5),sun,new DirectionalLight(14018290,1));
      const batch=new Group();
      batch.add(groups.terrain,groups.buildings,groups.trees);
      const materials=[];
      batch.traverseVisible(obj=>{if(obj.material)materials.push(obj.material)});
      // Compile the shared bridge, pagoda and landmark shader variants
      // alongside the ground, before their individual meshes are built.
      // This detached group is only linked, never sent to render().
      const variants=[new ShaderMaterial({...landmarkShader,side:DoubleSide,vertexColors:true})];
      for(const side of [0,DoubleSide])for(const vertexColors of [false,true]){
        variants.push(new ShaderMaterial({...stoneShader,side,vertexColors}));
      }
      const sample=new Mesh(new BufferGeometry(),variants);
      batch.add(sample);
      materials.push(...variants);
      const linked=renderer.compileAsync(batch,camera,scene).then(()=>{
        if(window.__ready||renderer.getContext().isContextLost())return;
        for(const material of materials){
          const program=renderer.properties.get(material).currentProgram;
          if(program?.program&&program.isReady?.())program.getUniforms();
        }
      }).catch(()=>{});
      // The asynchronous linker polls material state until completion.
      // Dispose only after both it and the real meshes have taken references.
      releasePrograms=()=>linked.then(()=>{
        sample.geometry.dispose();
        for(const material of variants)material.dispose();
      });
      renderer.getContext().flush();
    }catch{/* The populated scene still compiles on its first normal draw. */}
  }
  // Send shader work to the GPU before computing the bridge meshes.
  const bridgeStart=performance.now();
  const waterfront=buildWaterfront(surface.height);
  return {surface,fillCity,waterfront,geometryTime:geometryTime+performance.now()-bridgeStart,releasePrograms,attach(target){
    for(const key of ['terrain','buildings','trees'])target[key].add(...groups[key].children.slice());
    // The layer toggles used by the ground shader belong to the real scene.
    Object.assign(groups,target);
  }};
}

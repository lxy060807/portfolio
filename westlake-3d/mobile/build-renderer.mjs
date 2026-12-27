// Streaming mobile renderer only. Keep the original Three.js module and the
// standalone recovery bundle untouched. The renderer already owns both the
// attribute buffers and their disposal listeners. Use those exact caches for
// the static meshes so the first render can reuse the uploads.
import assert from 'node:assert/strict';

let applied=0;
const build=await Bun.build({
  entrypoints:['./.mobile-entry.js'], target:'browser', minify:true,
  define:{__WL_STREAM__:'true'},
  external:['./map-YNIOCOAB.js','./map-KI4WTU4X.js'],
  plugins:[{
    name:'mobile-buffer-preparation',
    setup(builder){
      builder.onLoad({filter:/[\\/]map-YJTIW2MX\.js$/},async ({path})=>{
        const code=await Bun.file(path).text();
        // These names are specific to the checked-in r180 renderer.
        const marker='this.initTexture=function(M)';
        assert(code.includes('Pt=new qd(v),Re=new Rm(v,Pt),Dt=new zm(v,Pt,ot,Re)')&&
          code.split(marker).length===2,'Update the map renderer hook');
        applied++;
        const prepare=[
          'this.initMapBuffers=function(root){',
          '  Re.reset();',
          '  root.traverseVisible(function(mesh){',
          '    const g=mesh.geometry;',
          '    if(!mesh.isMesh||mesh.isInstancedMesh||!g?.attributes.position||g.isInstancedBufferGeometry)return;',
          '    Dt.get(mesh,g);',
          '    Dt.update(g);',
          '    if(g.index)Pt.update(g.index,v.ELEMENT_ARRAY_BUFFER);',
          '    if(mesh.frustumCulled&&!g.boundingSphere)g.computeBoundingSphere();',
          '  });',
          '  v.bindBuffer(v.ELEMENT_ARRAY_BUFFER,null);',
          '  v.flush();',
          '},'
        ].join('\n');
        return {contents:code.replace(marker,prepare+marker),loader:'js'};
      });
    }
  }]
});
assert(build.success&&applied===1&&build.outputs.length===1,'Mobile renderer was not bundled');
await Bun.write(Bun.stdout,build.outputs[0]);

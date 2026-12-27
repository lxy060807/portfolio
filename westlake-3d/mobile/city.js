// Two instanced draws cover the entire skyline and the groves. No model
// downloads, scene graph growth or deferred mesh replacement after entry.
// Start linking the real materials while the verified instance packet is in flight.
export function prepareCity(T, groups) {
  const leaf=new Float32Array([.22,.43,.27]);
  const uniforms={night:{value:0},snow:{value:0},leaf:{value:leaf}};
  function draw(group,name,vertices,indices,vertex,extra=false) {
    const geometry=new T.InstancedBufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(vertices),3));
    geometry.setIndex(indices);
    geometry.instanceCount=0;
    const material=new T.ShaderMaterial({
      uniforms,
      vertexShader:`
        attribute vec4 place;
        uniform float night,snow;
        varying vec3 pigment;
        varying vec3 wall;
        ${extra?'attribute vec4 shape;':'uniform vec3 leaf;'}
        void main(){
          vec3 local;
          float seed=fract(dot(place.xz,vec2(29.41,13.79)));
          wall=vec3(0.);
          ${vertex}
          vec4 eye=modelViewMatrix*vec4(place.xyz+local,1.);
          pigment=mix(pigment,mix(vec3(.856,.914,.891),vec3(.07,.129,.155),night),
                      .68*smoothstep(9.5,24.,-eye.z));
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`
        varying vec3 pigment;
        varying vec3 wall;
        uniform float night;
        void main(){
          vec3 color=pigment;
          ${extra?`
            vec2 cell=abs(fract(wall.xy)-.5);
            float near=1.-smoothstep(.36,1.25,fwidth(wall.y));
            float windows=1.-smoothstep(.20,.33,max(cell.x,cell.y));
            float lit=step(.45,fract(dot(floor(wall.xy),vec2(.143,.217))+wall.z));
            color*=1.-windows*near*.28*step(.001,wall.z);
            color+=night*vec3(1.,.827,.55)*step(.5,wall.z)*mix(.39,windows*lit,near);
          `:''}
          gl_FragColor=vec4(color,1.);
        }`
    });
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;
    mesh.frustumCulled=false;
    group.add(mesh);
    return geometry;
  }

  // Facade codes 0..3, roof code 4, ridge code 5. The same model produces
  // flat roofs on high-rises and hipped tile roofs on low buildings.
  const corners=[[-1,1],[1,1],[1,-1],[-1,-1]], verts=[], indices=[];
  for(let face=0;face<4;face++){
    const [a,b]=corners[face], [c,d]=corners[(face+1)%4], k=face*4;
    verts.push(a,face*2,b, c,face*2,d, c,face*2+1,d, a,face*2+1,b);
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  for (const [x,z] of corners) verts.push(x,8,z);
  verts.push(-.64,9,0,.64,9,0);
  indices.push(16,17,21,16,21,20,17,18,21,18,19,20,18,20,21,19,16,20);
  const town=draw(groups.buildings,'Westlake_City',verts,indices,`
    float face=floor(position.y*.5);
    bool roof=face>3.5;
    float h=place.w;
    float pitch=h<.014?min(.003,min(h*.28,shape.y*.48)):0.;
    float level=roof?1.:mod(position.y,2.);
    mat2 rot=mat2(shape.z,shape.w,-shape.w,shape.z);
    local.xz=rot*(position.xz*shape.xy);
    local.y=mix(-.003-shape.x*.19,h-pitch,level)+step(8.5,position.y)*pitch;
    if (roof) {
      vec3 tile=pitch>0.?vec3(.438,.53,.51):vec3(.808,.825,.793);
      vec3 skyline=vec3(.13,.17,.19)+vec3(.36,.25,.14)*step(.66,seed)*smoothstep(.02,.075,h);
      pigment=mix(mix(tile,vec3(.92,.94,.94),snow),skyline,night)*(.86+.2*seed);
    } else {
      vec2 normal=face<.5?vec2(0.,1.):(face<1.5?vec2(1.,0.):(face<2.5?vec2(0.,-1.):vec2(-1.,0.)));
      float sun=.8+dot(rot*normal,vec2(-.15,.09));
      pigment=mix(vec3(.95,.94,.89)*sun,vec3(.097,.13,.16),night)*(.72+.28*level);
      float span=mod(face,2.)<.5?local.x*shape.z+local.z*shape.w:local.z*shape.z-local.x*shape.w;
      wall=vec3(span*285.,(local.y-h)*303.,.01+.99*seed);
    }
  `,true);

  const foliage=[0,1.83,0, 0,-.24,0], faces=[];
  for(let k=0;k<4;k++) {
    const a=-k*Math.PI/2, j=k+2, m=(k+1)%4+2;
    foliage.push(Math.cos(a),.55,Math.sin(a));
    faces.push(0,j,m,1,m,j);
  }
  const groves=draw(groups.trees,'Westlake_Groves',foliage,faces,`
    local=position*place.w;
    float tone=.73+.16*position.y-.092*position.x+.234*seed;
    vec3 tint=mix(leaf,vec3(.80,.87,.89),snow*step(.54,position.y)*.8);
    pigment=mix(tint,vec3(.064,.108,.112),night)*tone;
  `);
  return function fillCity(data,ground){
    const header = new DataView(data);
    const count = header.getUint32(0,true), maxTrees = header.getUint32(4,true);
    const grid = header.getUint16(8,true), side = header.getUint16(10,true);
    const local = header.getUint32(12,true);
    if (!count || !grid || data.byteLength!==16+9*count+grid*grid) throw Error('西湖建筑数据不完整');
    const coords = new Int16Array(data,16,count*3);
    const dims = new Uint8Array(data,16+6*count);
    const place = new Float32Array(count*4), shape = new Float32Array(count*4);
    const span=v=>(v>190?190+(v-190)*4:v)*.0005;
    let north=0;
    for (let i=0;i<count;i++) {
      north+=coords[count+i];
      const x=coords[i]*.0005, z=north*.0005;
      const w=span(dims[i]), d=span(dims[count+i]);
      const angle=dims[count*2+i]*Math.PI/256;
      const off=4*i;
      place[off]=x;
      place[off+1]=ground.height(x,z);
      place[off+2]=z;
      place[off+3]=coords[count*2+i]*.0005;
      shape[off]=w;
      shape[off+1]=d;
      shape[off+2]=Math.cos(angle);
      shape[off+3]=Math.sin(angle);
    }
    let trees=0;
    const canopy = new Float32Array(maxTrees*4);
    for (let i=0;i<grid*grid;i++) {
      const sub=dims[count*3+i]-1;
      if (sub<0) continue;
      const x=(i%grid-grid*.5+((sub&3)+.5)*.25)*side*.001;
      const z=(Math.floor(i/grid)-grid*.5+((sub>>2)+.5)*.25)*side*.001;
      if (ground.inWater(x,z)) continue;
      const off=4*trees++;
      canopy[off]=x;
      canopy[off+1]=ground.height(x,z);
      canopy[off+2]=z;
      canopy[off+3]=.006+(i*253%997)*.000006;
    }
    town.setAttribute('place',new T.InstancedBufferAttribute(place,4));
    town.setAttribute('shape',new T.InstancedBufferAttribute(shape,4));
    town.instanceCount=count;
    groves.setAttribute('place',new T.InstancedBufferAttribute(canopy,4));
    groves.instanceCount=trees;
    const colors={spring:[.326,.571,.446],summer:[.214,.461,.377],autumn:[.624,.446,.26],winter:[.329,.465,.435]};
    return {
      buildings:count, localBuildings:local, groveCrowns:trees,
      update({night=0,season='summer',snow=0}){
        uniforms.night.value=night;
        uniforms.snow.value=snow;
        leaf.set(colors[season]||colors.summer);
      }
    };
  };
}

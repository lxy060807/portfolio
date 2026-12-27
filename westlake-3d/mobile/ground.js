// A continuous DEM mesh with a higher sampling rate at the lake. The atlas has
// the same breakpoints as the geometry, so the far river and roads meet the city.
const vertexShader = `
attribute float hill;
varying vec2 tc;
varying vec4 relief;
void main() {
  vec4 mv = modelViewMatrix * vec4(position,1.);
  gl_Position = projectionMatrix * mv;
  tc = uv;
  relief = vec4(hill,position.y,-mv.z, max(abs(uv.x-.5),abs(uv.y-.5)));
}`;
const fragmentShader = `
uniform sampler2D survey;
uniform vec4 mood;
uniform vec3 leaves;
uniform vec3 waterTone;
uniform vec3 mistTint;
uniform vec2 veilRange;
uniform vec2 layers;
varying vec2 tc;
varying vec4 relief;
void main() {
  float value = texture2D(survey,tc).r;
  float night = mood.x, snow = mood.y, t = mood.z, dusk = mood.w;
  float h = smoothstep(.035,.21,relief.y);
  float woods = max(1.-smoothstep(.39,.56,value),h*.78);
  float water = (1.-smoothstep(.135,.32,value))*layers.x;
  float road = smoothstep(.62,.78,value)*layers.y;
  vec3 mist = mix(mistTint,vec3(.07,.129,.155),night);
  vec3 soil = mix(vec3(.802,.812,.765),leaves,woods);
  soil = mix(soil,vec3(.886,.91,.92),snow*(.94-.18*woods));
  soil = mix(soil, soil*vec3(1.06,.95,.84), dusk*.35*(1.-snow*.5));
  soil = mix(soil,mix(vec3(.117,.165,.186),vec3(.073,.128,.139),woods),night)*mix(1.,relief.x,.78);
  vec3 path = mix(vec3(.978,.944,.852),vec3(.84,.635,.375),night);
  vec3 color = mix(soil,path,road*(.78-.32*night));
  if (water>0.) {
    // Multi-scale directional ripples + subtle sunlit/moonlit glint band.
    float w1 = sin(1080.*tc.y + 135.*tc.x + t*.85 + sin(420.*tc.x + 760.*tc.y - t*.9));
    float w2 = sin(1860.*tc.x - 920.*tc.y + t*1.15);
    float shimmer = w1*.65 + w2*.35;
    float glint = pow(max(0., .5 + .5*w1*w2), 6.) * (.22 + .35*dusk + .14*night);
    vec3 lake = mix(waterTone*.78, waterTone*1.28, smoothstep(.19,.8,1.-tc.y));
    lake += vec3(.14,.14,.15)*snow;
    lake = mix(lake, vec3(.28,.33,.43) + vec3(.42,.22,.08)*smoothstep(.15,.78,1.-tc.x), dusk*.58);
    lake = mix(lake, vec3(.028,.086,.138), night);
    // Shallow jade rim by day and gentle amber shoreline reflection by night.
    float rim = smoothstep(.045,.22,value);
    lake += (1. - night) * vec3(.085,.108,.085) * rim;
    lake += night * vec3(.22,.145,.06) * rim * .55;
    lake += mix(vec3(.92,.97,.98), vec3(1.,.78,.52), max(dusk, night*.65)) * glint * .16;
    color = mix(color, lake*(1.+.03*shimmer), water);
  }
  float veil = max(.68*smoothstep(veilRange.x,veilRange.y,relief.z),smoothstep(.455,.5,relief.w));
  gl_FragColor = vec4(mix(color,mist,veil),1.);
}`;
const seasons = {
  spring: [.487,.678,.542], summer: [.322,.572,.487],
  autumn: [.732,.595,.387], winter: [.484,.572,.55]
};
const waterSeasons = {
  spring: [.19,.47,.48], summer: [.14,.44,.49],
  autumn: [.21,.42,.47], winter: [.24,.45,.54]
};
function axes(n,side,edge,lo,a,b,hi) {
  const axis=new Float32Array(n), uv=new Float32Array(n);
  const end=n-1-side;
  for(let i=0;i<n;i++) {
    const t=(i-side)/(end-side);
    axis[i]=i<side ? lo+(a-lo)*i/side : i>end ? hi-(hi-b)*(n-1-i)/side : a+(b-a)*t;
    uv[i]=i<side ? edge*i/side : i>end ? 1-edge*(n-1-i)/side : edge+(1-2*edge)*t;
  }
  const index = v => Math.min(n-1.0001,Math.max(0,
    v<a ? side*(v-lo)/(a-lo) : v>b ? end+side*(v-b)/(hi-b) : side+(end-side)*(v-a)/(b-a)));
  return {axis,uv,index};
}
export function decodeElevation(bytes){
  // Restore the lossless height residuals without a second allocation.
  const n=new DataView(bytes.buffer).getFloat32(0,true);
  for(let i=0;i<n*n;i++){
    const p=52+i, a=i%n?bytes[p-1]:0, b=i>=n?bytes[p-n]:0, c=i%n&&i>=n?bytes[p-n-1]:0;
    const predictor=Math.max(Math.min(a,b),Math.min(Math.max(a,b),a+b-c));
    bytes[p]=predictor+((bytes[p]>>1)^-(bytes[p]&1));
  }
  return bytes.buffer;
}

export async function createGround(T,groups,data) {
  const header=new Float32Array(data,0,13);
  const [n,side,edge,c,x0,z0,x1,z1,left,top,right,bottom,roads]=header;
  if(n<3||n>255||data.byteLength!==52+n*n+c*c/8) throw Error('Invalid West Lake terrain');
  const m=n*n, field=new Uint8Array(data,52,m), wet=new Uint8Array(data,52+m);
  const x=axes(n,side,edge,x0,left,right,x1), z=axes(n,side,edge,z0,top,bottom,z1);
  const positions=new Float32Array(m*3), coords=new Float32Array(m*2), shade=new Float32Array(m);
  const triangles=new Uint16Array((n-1)*(n-1)*6);
  let k=0;
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const p=j*n+i;
    positions[p*3]=x.axis[i];
    positions[p*3+1]=field[p] ? .024+(field[p]-1)*(field[p]-1)*.000018 : .0203;
    positions[p*3+2]=z.axis[j];
    coords[p*2]=x.uv[i];
    coords[p*2+1]=z.uv[j];
    if(j===n-1||i===n-1) continue;
    triangles[k++]=p;triangles[k++]=p+n;triangles[k++]=p+1;
    triangles[k++]=p+1;triangles[k++]=p+n;triangles[k++]=p+n+1;
  }
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const p=j*n+i;
    if(!i||!j||i===n-1||j===n-1) {shade[p]=1;continue;}
    const a=(positions[3*p+4]-positions[3*p-2])/(x.axis[i+1]-x.axis[i-1]);
    const b=(positions[3*(p+n)+1]-positions[3*(p-n)+1])/(z.axis[j+1]-z.axis[j-1]);
    shade[p]=Math.min(1.16,Math.max(.56,.56+.44*(1.+a+.66*b)/Math.sqrt(1+a*a+b*b)));
  }
  function height(px,pz) {
    const u=x.index(px),v=z.index(pz),i=u|0,j=v|0,p=(j*n+i)*3+1,a=u-i,b=v-j;
    // Match the exact two triangles used for each cell, including steep slopes.
    return a+b<=1 ? (1-a-b)*positions[p]+a*positions[p+3]+b*positions[p+n*3] :
      (a+b-1)*positions[p+n*3+3]+(1-b)*positions[p+3]+(1-a)*positions[p+n*3];
  }
  function inWater(px,pz) {
    if(px<left||px>=right||pz<top||pz>=bottom) return height(px,pz)<.022;
    const i=((px-left)*c/(right-left))|0,j=((pz-top)*c/(bottom-top))|0,p=j*c+i;
    return !!(wet[p>>3]&(1<<(p&7)));
  }
  const map = new T.Texture();
  map.flipY=false;
  function setSurvey(image) {
    if(!(image?.naturalWidth??image?.width)) throw Error('Missing terrain texture');
    map.image=image;
    map.needsUpdate=true;
    return map;
  }
  const uniforms = {
    survey:{value:map},mood:{value:[0,0,0,0]},leaves:{value:seasons.summer},
    waterTone:{value:[.14,.44,.49]},mistTint:{value:[.856,.914,.891]},veilRange:{value:[9.5,24.]},layers:{value:[1,1]}
  };
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.BufferAttribute(coords,2));
  geometry.setAttribute('hill',new T.BufferAttribute(shade,1));
  geometry.setIndex(new T.BufferAttribute(triangles,1));
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms}));
  mesh.name='WestLake_Continuous_Terrain';
  mesh.userData.bounds=[x0,z0,x1,z1];
  mesh.frustumCulled=false;
  groups.terrain.add(mesh);
  let prevKey='';
  function update({night=0,dusk=0,fog=0,season='summer',snow=0,time=0}) {
    const mood=uniforms.mood.value, layers=uniforms.layers.value;
    mood[0]=night; mood[1]=snow; mood[2]=time; mood[3]=dusk;
    layers[0]=groups.water.visible?1:0; layers[1]=groups.roads.visible?1:0;
    const key=season+'|'+((night*100)|0)+'|'+((dusk*100)|0)+'|'+((fog*100)|0);
    if(key===prevKey)return;
    prevKey=key;
    const wt=uniforms.waterTone.value, mt=uniforms.mistTint.value, vr=uniforms.veilRange.value;
    const baseW=waterSeasons[season]||waterSeasons.summer;
    uniforms.leaves.value=seasons[season]||seasons.summer;
    const fw=fog*.42*(1-night);
    wt[0]=baseW[0]+(.66-baseW[0])*fw; wt[1]=baseW[1]+(.76-baseW[1])*fw; wt[2]=baseW[2]+(.77-baseW[2])*fw;
    const dMix=dusk*.52, fMix=fog*.72;
    const mr=.856+(.93-.856)*dMix, mg=.914+(.82-.914)*dMix, mb=.891+(.72-.891)*dMix;
    mt[0]=mr+(.885-mr)*fMix; mt[1]=mg+(.935-mg)*fMix; mt[2]=mb+(.928-mb)*fMix;
    vr[0]=9.5-5.2*fog; vr[1]=24.-8.5*fog;
  }
  return {mesh,setSurvey,bounds:mesh.userData.bounds,roads,height,inWater,update};
}

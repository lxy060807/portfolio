// Hubin, Hangzhou. Local metres east/south from the centre of the crossing.
// Footprints and street alignment from the atlas' OpenStreetMap extract.
// Elevations, storefronts and the evening colour treatment are illustrative.
const X=1.67837664,Z=-.93085784;
const vs=`
attribute vec3 paint;
attribute vec3 panel;
varying vec3 ink;
varying vec3 p;
uniform float snow,autumn,spring;
void main(){
  p=panel;
  ink=paint;
  if (panel.z==5.) {
    vec3 gold=vec3(1.16,.61,.16)*paint.g;
    ink=mix(ink,gold,autumn);
    ink+=spring*vec3(.06,.09,.025);
    ink=mix(ink,vec3(.72,.8,.8),snow*.81);
  }
  if (panel.z==5.||panel.z==9.) {
    // Stable foliage grain at street scale, independent of the camera.
    p.xy=(position.xz-vec2(1.67838,-.93086)+position.y*vec2(.62,-.46))*1000.;
  }
  if (panel.z==4.) ink=mix(ink,vec3(.89,.92,.925),snow*.84);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fs=`
varying vec3 ink;
varying vec3 p;
uniform float night;
uniform sampler2D plaques;
float edge(float a,float d,float w){
  return 1.-smoothstep(a-w,a+w,d);
}
float stripe(float d,float period,float halfWidth,float aa){
  return edge(halfWidth,abs(fract(d/period+.5)-.5)*period,aa)*(1.-smoothstep(period*.28,period*.8,aa));
}
void main(){
  // A constant varying can drift by an ulp after perspective division.
  float k=floor(p.z+.5);
  vec3 day=ink;
  vec3 dark=day*vec3(.21,.235,.31);
  vec2 uv=p.xy;
  vec2 dd=fwidth(uv);
  if(k==1.||k==2.){
    // Recessed glass bays. The upper windows and the shopfronts use different rhythms.
    vec2 q=fract(uv);
    vec2 f=abs(q-.5);
    float glass=edge(.471,f.x,.015+dd.x*.54)*edge(.422,f.y,.02+dd.y*.54);
    float hash=fract(dot(floor(uv),vec2(.137,.361)));
    float detail=1.-smoothstep(.38,1.2,max(dd.x,dd.y));
    float val=.59+.24*q.y+.33*hash;
    day=mix(day*1.28,day*val,mix(.72,glass,detail));
    day+=vec3(.065,.078,.08)*smoothstep(.43,.95,q.y)*detail;
    day*=1.-.22*detail*stripe(uv.x,.5,.017,dd.x);
    vec3 warm=mix(vec3(.98,.57,.28),vec3(1.,.91,.73),hash);
    float lit=k==1.?(.08+.70*step(.61,hash)):(.46+.5*hash);
    dark=mix(dark,dark*.48+lit*warm*mix(.75,glass,detail)*(.78+.22*q.y),.98);
    dark+=vec3(.11,.083,.05)*stripe(uv.y,1.,.02,dd.y);
  }else if(k==3.){
    // One continuous, original sunset motif follows the curved corner display.
    float x=uv.x, y=uv.y;
    vec3 image=mix(vec3(1.,.46,.23),vec3(.99,.83,.67),smoothstep(.14,.94,y));
    image=mix(image,vec3(1.,.98,.8),edge(.155,length((uv-vec2(.64,.58))*vec2(1.88,1.)),.028));
    float ridge=.28+.084*sin(x*7.)+.039*cos(x*16.);
    image=mix(image,vec3(.18,.46,.52),edge(ridge,y,.018));
    image=mix(image,vec3(.05,.21,.27),edge(.16+.052*cos(x*10.),y,.015));
    day=image*.9;dark=image;
  }else if(k==6.){
    // The western leg is pedestrian. Match both diagonal crossings and the central diamonds.
    float x=uv.x-.028*uv.y,z=uv.y+.034*uv.x;
    float aa=clamp(max(dd.x,dd.y)*.56,.032,2.);
    float a=abs(x),b=abs(z);
    float asphalt=max(edge(10.,a,aa),step(-17.,x)*edge(8.2,b,aa));
    asphalt=max(asphalt,edge(1.,length(vec2(a/23.,b/17.)),aa*.06));
    float grout=max(stripe(x,3.,.022,aa),stripe(z,2.,.025,aa));
    vec3 paving=mix(vec3(.70,.68,.626),vec3(.748,.725,.673),step(.5,fract(x*.0625)));
    paving*=1.-.22*grout;
    vec3 road=vec3(.265,.286,.30);
    float center=stripe(a,3.45,.075,aa)*step(18.,b)*step(.44,fract(z/5.))*step(a,9.5);
    center=max(center,stripe(z,3.5,.065,aa)*step(25.,x)*step(.4,fract(x/5.))*step(b,8.));
    road+=vec3(.4)*center;
    if((a<.23&&b>17.)||(b<.2&&x>25.))road+=vec3(.51,.37,.12);
    float crosswalk=0.;
    if(a<22.&&b<14.){
      float along=.848*a+.53*b,across=.848*b-.53*a;
      crosswalk=edge(2.65,abs(across),aa)*stripe(along,1.18,.34,aa);
      float square=(a+b)*.707;
      if(square<3.35)crosswalk=stripe(square,1.08,.21,aa);
    }
    if(b>10.5&&b<15.8&&a<20.)crosswalk=stripe(x,1.22,.36,aa);
    if(a>17.&&a<22.6&&b<11.)crosswalk=stripe(z,1.14,.33,aa);
    if((abs(b-17.)<.23&&a<10.)||(abs(x-24.)<.21&&b<8.))crosswalk=1.;
    day=mix(mix(paving,road,asphalt),vec3(.964,.94,.845),.9*crosswalk);
    float lane=exp(-.13*abs(a-11.))*pow(.5+.5*cos(z*.385),3.);
    float square=exp(-.11*abs(b-12.))*(.42+.58*pow(.5+.5*cos(x*.44),3.));
    float pool=max(lane,square);
    float band=smoothstep(10.,14.,b)*step(x,-24.);
    float shade=max(band,smoothstep(9.,14.,a)*step(20.,b));
    float shadeTree=edge(4.3,length(vec2(a-10.,mod(z+5.,12.)-6.)),1.6)*step(20.,b);
    float shadeMall=smoothstep(-6.,5.,z)*step(-104.,x)*step(x,-22.);
    day*=1.-.21*shade-.22*shadeTree-.13*shadeMall;
    dark=day*vec3(.365,.343,.398)+vec3(.46,.243,.105)*pool+vec3(.058,.035,.059);
    // Glints from the screen and the brighter galleries fall across the plaza.
    dark+=vec3(.204,.102,.087)*crosswalk;
    dark+=vec3(.036,.039,.05)*smoothstep(.09,.95,cos(2.35*x+z*.105))*asphalt;
    dark+=vec3(.253,.078,.035)*exp(-.045*length(vec2(x-19.,z+19.)));
    dark+=vec3(.36,.24,.125)*exp(-.38*abs(b-11.))*step(x,-23.);
    float bank=uv.x+316.7-.608*uv.y;
    float avenue=z-2.7;
    float apron=(1.-smoothstep(12.,17.,abs(avenue)))*(1.-smoothstep(-35.,-21.,x));
    float stoneLane=max(stripe(avenue-2.,6.,.075,aa),.6*stripe(x,6.,.112,aa));
    float inlay=stripe(avenue-2.,12.,.29,aa)*(.45+.55*stripe(x,3.,.41,aa));
    float rim=stripe(abs(avenue)-12.,28.,.32,aa);
    day*=1.-apron*(.082*stoneLane+.135*inlay+.18*rim);
    float curb=max(stripe(x+9.,8.,.042,aa),stripe(z+1.,4.,.042,aa));
    float plaza=1.-smoothstep(20.,41.,abs(avenue));
    float march=smoothstep(8.,18.,bank)*(1.-smoothstep(47.,53.,bank))*(1.-plaza);
    if(bank<74.){
      vec3 prevDay=day,prevNight=dark;
      float path=max(edge(3.,abs(bank-25.),aa),stripe(uv.y+.58*uv.x,43.,2.32,aa));
      vec3 grass=mix(vec3(.279,.424,.204),vec3(.562,.663,.412),.56+.24*sin(bank*1.6)+.13*sin(z*4.));
      float cycle=edge(4.84,abs(bank-59.),aa)*(1.-.67*plaza);
      vec3 flag=mix(vec3(.747,.706,.629),vec3(.582,.582,.553),stripe(bank-2.,6.,.121,aa));
      day=mix(flag*(1.-.15*grout-.096*curb),grass,march*(1.-path));
      day=mix(day,vec3(.356,.385,.38),cycle);
      dark=day*vec3(.283,.307,.374);
      dark+=vec3(.59,.33,.13)*exp(-.25*abs(bank-6.))*pow(.5+.5*cos((uv.y+2.)*.43),2.);
      dark+=vec3(.42,.18,.09)*exp(-.17*abs(bank-53.))*pow(.5+.5*cos(uv.y*.43),2.);
      float blend=smoothstep(64.,74.,bank);
      day=mix(day,prevDay,blend);
      dark=mix(dark,prevNight,blend);
    }
    // Contact shade at the shopfronts. Project tree crowns along the
    // promenade to make the ground plane read clearly from a low angle.
    if(x< -27.){
      float line=abs(avenue)-14.;
      float shade=exp(-.4*abs(line-3.));
      float crowns=length(vec2(mod(x-1.,12.)-6.,line));
      float leafShade=edge(4.3,crowns,.85)*step(x,-147.);
      day*=1.-.22*shade-.215*leafShade;
      dark+=vec3(.26,.124,.055)*exp(-.43*abs(line));
    }
    if(bank<56.){
      float crown=length(vec2(mod(uv.y+6.,11.)-5.5,mod(bank-5.,17.)-8.5));
      day*=1.-.29*edge(4.9,crown,.91)*(1.-plaza);
    }
    // Keep the facade feet legible against the pale granite.
    if(uv.x< -12.&&uv.x> -246.){
      float clearTop=uv.x< -140.?12.1:uv.x< -109.?65.:uv.x< -79.?17.6:uv.x< -46.?11.15:18.;
      float clearBottom=uv.x< -133.?28.:uv.x< -107.?65.:23.3;
      float contact=min(abs(uv.y+clearTop),abs(uv.y-clearBottom));
      day*=1.-.29*exp(-.68*contact);
      dark+=vec3(.33,.175,.069)*exp(-.43*contact)*(.66+.34*cos(uv.x*1.43));
    }
    // Fade the three connecting streets gradually into the atlas road mask.
    float fade=max(smoothstep(89.,119.,x),smoothstep(125.,148.,abs(uv.y)));
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    if(fade>noise)discard;
  }else if(k==10.){
    // Limestone window reveals, recessed bands and alternating curtains.
    vec2 q=fract(uv),r=abs(q-.5);
    float seed=fract(dot(floor(uv),vec2(.414,.779)));
    float bay=edge(.378,r.x,.008+dd.x*.47)*edge(.355,r.y,.006+dd.y*.49);
    float mullion=stripe(q.x-.5,1.,.013,dd.x);
    float lightwell=smoothstep(.15,.57,q.y);
    vec3 stone=ink*(.96+.04*seed-.19*smoothstep(.36,.5,r.y));
    vec3 glass=mix(vec3(.19,.265,.312),vec3(.39,.48,.5),seed);
    glass*=.76+.32*lightwell-.29*mullion;
    glass+=vec3(.21,.16,.102)*smoothstep(.19,.26,q.x)*step(.74,seed);
    glass+=vec3(.39,.33,.25)*stripe(uv.y-.21,1.,.026,dd.y);
    day=mix(stone,glass,bay);
    dark=mix(stone*.28,mix(vec3(.056,.075,.092),vec3(.99,.724,.414),
       (.06+.92*step(.53,seed))*(.97-.47*mullion-.2*lightwell)),bay);
  }else if(k==11.){
    // Street shops behind alternating canopy shadows and brass stiles.
    vec2 f=fract(uv);
    float seed=fract(dot(floor(uv),vec2(.637,.377)));
    float frame=max(stripe(uv.x,1.,.03,dd.x),stripe(uv.y,1.,.051,dd.y));
    float inner=stripe(uv.x,.5,.012,dd.x);
    float pane=edge(.354,abs(f.x-.5),dd.x+.01)*edge(.31,abs(f.y-.47),dd.y+.01);
    float fascia=max(step(.82,f.y),1.-step(.08,f.y));
    vec3 window=mix(vec3(.125,.19,.21),vec3(.39,.51,.52),f.y);
    vec3 amber=mix(vec3(.97,.58,.33),vec3(1.,.91,.68),seed);
    vec3 fabric=mix(vec3(.45,.21,.13),vec3(.81,.718,.53),seed);
    window+=.58*pane*step(.5,seed)*fabric;
    day=mix(window,ink*.52,fascia);
    day=mix(day,vec3(.134,.149,.151),max(frame,.58*inner));
    dark=mix(amber*(.2+.72*pane),vec3(.115,.092,.071),max(frame,fascia));
    dark+=amber*.6*stripe(uv.y-.826,1.,.018,dd.y);
    dark*=1.-.49*inner;
  }else if(k==12.){
    float rib=stripe(uv.y,.52,.085,dd.y);
    day=ink*(.78+.24*rib+.06*sin(uv.x*5.93));
    dark=day*.33;
  }else if(k==13.){
    // Irregular reflected skyline behind two scales of curtain-wall ribs.
    vec2 q=fract(uv);
    float seed=fract(dot(floor(uv),vec2(.239,.361)));
    float tower=.26+.19*sin(floor(uv.x*.39)*7.4);
    float horizon=smoothstep(tower-.08,tower+.055,uv.y*.102);
    float rib=max(stripe(uv.x,1.,.029,dd.x),stripe(uv.y,1.,.024,dd.y));
    float reflection=.47+.14*sin(uv.x*.78+uv.y*.36)+.13*cos(uv.x*2.7);
    day=ink*(.49+horizon*.51+reflection*.36+seed*.18);
    day+=vec3(.137,.096,.077)*step(.65,seed)*smoothstep(.35,.84,q.y);
    day*=1.-.35*rib-.16*stripe(uv.x,.5,.014,dd.x);
    dark=mix(ink*.245,vec3(.99,.745,.454)*(.38+.44*q.y),step(.65,seed));
    dark=dark*(1.-.61*rib)+vec3(.18,.117,.064)*stripe(uv.y,1.,.023,dd.y);
  }else if(k==14.){
    float m=fract(sin(dot(floor(uv*8.),vec2(18.71,24.31)))*345.22);
    day=ink*(.87+.2*m);
    dark=ink*(.18+.11*m);
  }else if(k>=16.&&k<=19.){
    vec2 strip=vec2(uv.x,1.-(k-16.+.98-.96*uv.y)*.25);
    day=texture2D(plaques,strip).rgb;
    dark=day*(k==18.?.66:1.08);
  }else if(k==7.){
    dark=ink*1.33;
  }else if(k==8.){
    dark=ink*.48+vec3(.24,.116,.11);
  }else if(k==5.||k==9.){
    float leaf=fract(52.982*fract(dot(floor(uv*3.7),vec2(.06711,.00584))));
    float canopyNoise=sin(uv.x*3.14+uv.y)*cos(uv.y*3.88);
    float flecks=(leaf-.49)*.35+.124*canopyNoise;
    day=ink*(1.+flecks*(1.-smoothstep(.3,1.1,max(dd.x,dd.y))));
    dark=day*vec3(.245,.282,.26);
  }
  gl_FragColor=vec4(mix(day,dark,night),1.);
}`;

// Keep one indexed batch per layer. UVs measure facade bays or street metres.
function batch(){
  let lift=0;
  const points=[],paint=[],panels=[],indices=[];
  function face(corners,color,kind=0,span=1,levels=1,start=0){
    const n=points.length/3;
    let r=((color>>>16)&255)/255,g=((color>>>8)&255)/255,b=(color&255)/255;
    const [a,c]=corners;
    const dx=c[0]-a[0],dz=c[2]-a[2];
    const shade=kind===3||kind===7||kind===6?1:kind===4?.99: .84+.14*(dx-.6*dz)/(Math.hypot(dx,dz)||1);
    for(let i=0;i<corners.length;i++){
      const v=corners[i];
      points.push(X+.001*v[0],.001*(v[1]+lift),Z+.001*v[2]);
      paint.push(r*shade,g*shade,b*shade);
      if(kind===6)panels.push(v[0],v[2],kind);
      else panels.push(start+(i===1||i===2?span:0),i>=2?levels:0,kind);
      if(i>=2)indices.push(n,n+i-1,n+i);
    }
  }
  function finish(name,kit,material){
    const geo=new kit.Geometry();
    for(const [attr,a] of [['position',points],['paint',paint],['panel',panels]])
      geo.setAttribute(attr,new kit.Attribute(new Float32Array(a),3));
    geo.setIndex(indices);
    geo.computeBoundingSphere();
    const mesh=new kit.Mesh(geo,material);
    mesh.name=name;mesh.matrixAutoUpdate=false;
    return mesh;
  }
  return {face,finish,lift:y=>{lift=y}};
}

const TAU=Math.PI*2;
function round(x,z,w,d,r=0){
  if(!r)return [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
  const points=[];
  for(let q=0;q<4;q++)for(let j=0;j<=5;j++){
    const a=(q+j/5)*TAU/4;
    points.push([x+(q===0||q===3?1:-1)*(w/2-r)+r*Math.cos(a),z+(q<2?1:-1)*(d/2-r)+r*Math.sin(a)]);
  }
  return points;
}
function circle(x,z,r,n=12){
  return Array.from({length:n},(_,i)=>[x+r*Math.cos(TAU*i/n),z+r*Math.sin(TAU*i/n)]);
}
function solid(b,ring,lo,hi,wall,roof=0,kind=0,floors=1,bay=3.3){
  const top=ring.map(([x,z])=>[x,hi,z]);
  let u=0;
  for(let j=0;j<ring.length;j++){
    const k=(j+1)%ring.length,a=top[j],c=top[k];
    const len=Math.hypot(c[0]-a[0],c[2]-a[2])/bay;
    b.face([[a[0],lo,a[2]],[c[0],lo,c[2]],c,a],wall,kind,len,floors,u);
    u+=len;
  }
  if(roof)b.face(top,roof,4);
}
function box(b,x,z,w,d,lo,hi,wall,roof=wall,kind=0,floors=1){
  solid(b,round(x,z,w,d),lo,hi,wall,roof,kind,floors);
}

// Local canvas atlas for the bridge banner and the three street signs.
// Reuse the renderer's texture class, without fetching signage or fonts.
function signs(layers){
  const sample=layers.Terrain.getObjectByName('DSM_Terrain_1_8x')?.material.uniforms?.survey?.value
    ||layers.Roads.getObjectByName('OSM_Secondary_Road_Network')?.material.map;
  if(!sample)return null;
  const el=document.createElement('canvas');
  el.width=512;el.height=384;
  const ctx=el.getContext('2d');
  if(!ctx)return null;
  ctx.textBaseline='middle';ctx.textAlign='center';
  const list=[['我 爱 杭 州','#fff3e8','#b42e22',71],['银 泰    in77','#403839','#fff2dc',57],
    ['GRAND  HYATT','#b8997c','#38231c',46],['湖 滨','#343f40','#fce3b2',49]];
  list.forEach(([label,base,text,size],i)=>{
    ctx.fillStyle=base;ctx.fillRect(0,i*96,512,96);
    ctx.fillStyle=text;ctx.font='600 '+size+'px "Songti SC","STSong","SimSun",serif';
    ctx.fillText(label,256,i*96+50,455);
  });
  const map=new sample.constructor(el);
  map.needsUpdate=true;
  return map;
}

function architecture(b,letters){
  function plaque(x,z,x1,z1,y,h,index){
    if(letters)b.face([[x,y,z],[x1,y,z1],[x1,h,z1],[x,h,z]],0xffffff,16+index);
  }
  const pearl=0xe9dfcb,limestone=0xe0d1bc,zinc=0x798082,slate=0x404d54,bronze=0xb09171,
    glass=0x496577,shop=0x36505c,light=0xffcc82,green=0x7f9b58;
  function plinth(ring,base,top){
    solid(b,ring,base-11,base,0x6e6863);
    solid(b,ring,base,top,shop,0,2,1,2.7);
  }
  function roof(x,z,w,d,top,seed){
    box(b,x,z,w,d,top,top+.65,0x9e9886,green);
    box(b,x-w*.16,z,w*.43,d*.82,top+.65,top+.94,0xacb684,0x91a769);
    for(let j=0;j<seed;j++){
      const a=x+w*.34,c=z+(j-(seed-1)/2)*3.6;
      box(b,a,c,4.7,2.9,top+.65,top+2.13,zinc,0xc0c6be);
      box(b,a,c,3.9,2.3,top+2.13,top+2.35,slate,0x6f7775);
    }
  }
  // D block. Curved limestone upper floor, shadow gap, tall display windows.
  function planters(x,z,w,d,y){
    for(let i=0;i<3;i++){
      const cx=x+i*w;
      box(b,cx,z,w*.9,d,y,y+.5,0x948874,0x658247);
      box(b,cx,z,w*.79,d*.82,y+.5,y+1.05,0x446537,0x668957);
    }
  }
  b.lift(-2.16);
  const D=round(-67,46,81,45,8);
  plinth(D,34,42);
  solid(b,D,42,56,pearl,0x938f83,8);
  solid(b,round(-67,46,81.6,45.6,8.3),55.1,55.55,light,0,7);
  solid(b,round(-67,46,81.7,45.7,8.35),56,57.35,limestone,pearl);
  for(let i=0;i<6;i++){
    const x=-96+i*9.6;
    box(b,x,23.36,8.4,.54,35,51.2,slate,bronze,2,2);
    box(b,x,23,8.9,.5,50.9,51.29,bronze);
  }
  box(b,-26.38,49,.65,18,39,52.2,glass,bronze,2,2);
  roof(-68,46,69,33,57.35,5);
  planters(-87,27,14,3.5,57.35);
  for(let k=0;k<5;k++)box(b,-26.61,39+k*4.5,.73,.46,38,53,bronze,bronze,8);
  // Recessed display bays below the long stone fascia and verdant roof.
  for(const x of [-93,-67,-42]){
    box(b,x,23.2,17.8,.82,35.7,52.8,0x313a40,bronze);
    box(b,x,22.69,16.61,.24,36.25,52.2,0x577485,bronze,11,2);
    for(let j=0;j<5;j++)box(b,x-8.32+j*4.16,22.42,.29,.39,36.1,52.48,0x393b39);
    box(b,x,22.39,17.3,.31,40.6,40.95,0x302b28);
    box(b,x,22.3,17.63,.13,52.31,52.64,0xeed8a9,bronze,7);
  }
  plaque(-25.29,52,-25.29,38,52.51,55.04,1);
  for(const z of [37,54]){
    box(b,-26.3,z,1,12,35,51.15,0x263a43);
    box(b,-25.66,z,.4,11.1,35.5,50.41,glass,glass,11,2);
    for(let i=-2;i<=2;i++)box(b,-25.39,z+2.63*i,.36,.2,35.35,51.26,0x423835);
  }
  box(b,-93,64,19.4,2.08,57,58.5,0xb7af9f);
  box(b,-89,51,9,16,57.8,60.26,0x827f71,0xc4bdb0);
  for(let j=0;j<4;j++)box(b,-89,45+j*3.45,7.5,2.82,60.26,60.68,slate,0x545d62);
  // A block. A folded double curtain wall beside the limestone portal.
  b.lift(-5);
  const A=[[-213,29],[-139,27],[-130,35],[-127,133],[-170,134],[-226,45]];
  plinth(A,33.35,41.3);
  solid(b,A,41.3,47.8,0x938777,0x6b706a,11,2,3.4);
  roof(-153,97,37,54,47.8,7);
  for(let j=0;j<2;j++){
    const x=-164+j*20,z=43+j*2;
    const ring=round(x,z,20.55,34.4,1.15);
    solid(b,ring,33.1,38,glass,0,11,1,3.3);
    solid(b,ring,38,70+j*1.8,0x47657b,0x73838c,13,9,2.02);
    solid(b,ring,70+j*1.8,70.6+j*1.8,slate,0x43505a);
    const y=70.61+j*1.8;
    box(b,x,z,17.6,31.5,y,y+.12,0x556169,0x857f78);
    for(let k=-4;k<=4;k++)box(b,x+k*2.08,z-17.24,.124,.23,37,y,0x334857);
    for(let k=-1;k<=1;k++){
      box(b,x+4.04*k,45,3.46,12.3,y+.12,y+.82,0x677077,0x9ba1a4);
      box(b,x+4.04*k,45,3,11.1,y+.82,y+.98,0x808c89,0x6a7576);
    }
    for(const s of [-1,1]){
      box(b,x+s*9.91,z,.34,32,y,y+.62,slate);
      box(b,x,z+s*16.91,18.7,.3,y,y+.62,slate);
    }
  }
  for(let j=0;j<16;j++)
    box(b,-133.72,29.5+j*2.04,.21,.14,38.1,71.8,0x394955);
  // Recessed two-storey portal with separate stone jambs and canopy.
  box(b,-152,23.3,15,8.8,44.6,54.6,pearl);
  for(const s of [-1,1])box(b,-152+6.36*s,23.3,2.29,8.8,31,44.65,pearl);
  box(b,-152,20.7,10.5,1.15,32.27,44.66,shop,slate,11,2);
  box(b,-152,19.31,10.7,2.5,39,39.5,light,bronze,7);
  box(b,-152,18.81,11.12,.25,46.3,46.6,bronze);
  for(let j=0;j<5;j++)box(b,-156.84+j*2.42,19.9,.15,.26,32.8,44.65,bronze);
  // Turn the glazed bays around both portal returns. Narrow bronze
  // fins stand proud of the display glass beneath a stepped stone cap.
  for(const s of [-1,1]){
    const x=-152+s*7.5;
    box(b,x+s*.08,23.44,.19,6.9,34.97,50.76,shop,bronze,11,2);
    for(let j=0;j<6;j++)box(b,x+s*.21,20.12+1.32*j,.31,.13,34.66,51.12,bronze);
    for(const y of [35.08,42.68,50.74]){
      box(b,x+s*.25,23.4,.45,7.11,y,y+.32,slate,bronze);
      box(b,x+s*.43,23.4,.14,7.08,y+.02,y+.11,light,bronze,7);
    }
    for(let j=0;j<6;j++)box(b,x-s*.48,18.81+1.55*j,.14,.46,54.6,55.23,pearl);
  }
  box(b,-152,23.3,15.45,9.3,53.97,54.27,bronze,limestone,8);
  box(b,-152,23.3,14.47,8.31,54.6,54.86,slate,zinc);
  box(b,-152,23.3,12.47,6.3,54.87,55,slate,green);
  // Two-sided exhibition bridge, with a continuous floor and a shaded soffit.
  box(b,-119,39,29,8,45.5,52.5,slate,zinc,13,1);
  for(const z of [34.78,43.22]){
    box(b,-119,z,28.6,.46,45.7,52.32,light,pearl,7);
    for(let i=0;i<5;i++)box(b,-131+6*i,z,.16,.59,45.6,52.46,bronze);
  }
  plaque(-105.44,34.39,-132.56,34.39,45.69,52.39,0);
  plaque(-132.56,43.61,-105.44,43.61,45.69,52.39,0);
  plaque(-145.35,18.58,-158.65,18.58,47.5,50.61,3);
  box(b,-119,39,29.2,8.6,45.25,45.7,0x363f41);
  b.face([[-133.6,45.25,34.7],[-104.4,45.25,34.7],[-104.4,45.25,43.3],[-133.6,45.25,43.3]],0x564337);
  // Long grey pitched roofs and skylights at the waterfront end.
  b.lift(0);
  const tile=0x465053;
  function pitch(x,z,w,d,y,h){
    for(const side of [-1,1]){
      const e=z+side*d*.5;
      b.face([[x-w/2,y,e],[x+w/2,y,e],[x+w/2-3,y+h,z],[x-w/2+3,y+h,z]],tile,12,w,d/2);
      box(b,x,e,w+.21,.62,y-.45,y+.05,0x68665d,0x969288);
      box(b,x,e,w,.38,y-.65,y-.45,light,bronze,7);
      const a=x+side*w/2;
      b.face([[a,y,z-d/2],[a,y,z+d/2],[a-side*3,y+h,z]],0x586268,12,d,h);
    }
    box(b,x,z,w-5.5,.68,y+h-.17,y+h+.32,0x74716b);
  }
  box(b,-212,40.6,73,22.3,17,27.6,0x847665);
  box(b,-212,40.6,73,22.3,27.6,38.2,0x466371,bronze,11,2);
  box(b,-212,40.6,73.6,22.7,38.2,39.95,limestone);
  for(let i=0;i<13;i++){
    const x=-247+i*5.87;
    box(b,x,29.08,.47,.57,25.6,39,0xa09382);
    box(b,x,28.75,.39,.19,28.1,38,0x3f4a4d);
  }
  pitch(-211.9,40.6,75.6,25.6,39.92,4.72);
  for(let i=0;i<6;i++){
    const x=-234+i*11;
    b.face([[x,40.96,30.45],[x+7,40.96,30.45],[x+7,44.2,39.3],[x,44.2,39.3]],0x7f9eab,13,4,2);
  }
  pitch(-187.8,71,51.8,20.4,42.8,4.7);
  pitch(-163,108,38,19.3,42.8,4.32);
  // Lower return follows the diagonal of Hubin Road.
  const rake=[[-248,51],[-213,51],[-176,122],[-201,135]];
  solid(b,rake,17,26.24,0x78634c);
  solid(b,rake,26.24,40.15,shop,limestone,11,2,4.9);
  const ridge=[[-232,44,51],[-189,44,129]];
  b.face([[-248,40.2,51],[-201,40.2,135],ridge[1],ridge[0]],tile,12,92,13);
  b.face([[-213,40.2,51],[-176,40.2,122],ridge[1],ridge[0]],0x686e69,12,92,13);
  b.face([[-176,40.2,122],[-201,40.2,135],ridge[1]],tile,12,24,12);
  for(let i=0;i<14;i++){
    const u=i/13;
    box(b,-248+u*47,51+84*u,.63,.63,23.5,40.1,0xbfb3a0);
  }
  b.lift(-6.9);
  // C1. Terraced podium with a faceted skylight above the circular atrium.
  const C=[[26,43],[50,15],[84,12],[90,125],[28,129]];
  plinth(C,39,47);
  solid(b,C,47,63,0x758689,zinc,1,4,3);
  for(const y of [47,51,55,59,63])solid(b,C,y,y+.75,pearl,y===63?limestone:0,8);
  // Layered fascia, recessed kiosks and the ribbed glass rotunda.
  box(b,72,15,22,3.2,43,58,glass,slate,2,3);
  box(b,72,13.18,22,.55,52,52.48,light,pearl,7);
  const tower=circle(40,40,15,24);
  solid(b,tower,34,63.8,0x354957,pearl,1,6,3.8);
  for(let y=43;y<64;y+=5)solid(b,circle(40,40,15.35,24),y,y+.63,light,0,7);
  const dome=circle(40,40,12,18);
  for(let i=0;i<18;i++){
    const [x,z]=dome[i],[a,d]=dome[(i+1)%18];
    b.face([[x,64,z],[a,64,d],[40,70.5,40]],i%2?0x7594a7:0x94abb1,8);
    b.face([[x,64.1,z],[x+(a-x)*.07,64.1,z+(d-z)*.07],[40,70.8,40]],slate);
  }
  roof(59,87,45,60,63.75,5);
  for(let k=0;k<7;k++){
    box(b,67+k*2.5,12.84,.4,.74,43,61,bronze);
    box(b,67+k*2.5,12.42,.16,.2,43.8,61,light,light,7);
  }
  planters(55,21,9,3.5,63.76);
  box(b,67,34,29,21,63.83,64.55,bronze,0x849a58);
  box(b,70,35,14,12,64.55,66.1,zinc,0x95a9ad);
  for(let i=0;i<7;i++)box(b,64+i*2,35,.19,12.4,66.1,66.41,slate);
  b.lift(-10.16);
  // North-east corner. Radius and curved LED ribbon wrap the same frontage.
  const NE=round(51,-77,70,124,17);
  plinth(NE,42,49);
  solid(b,NE,49,76,0x4f6168,0x818a86,1,6,2.4);
  for(const y of [49,64.8,75.8])
    solid(b,round(51,-77,70.7,124.7,17.35),y,y+.72,0xffcf86,y>75?pearl:0,7);
  roof(51,-71,55,96,76.52,8);
  box(b,57,-89,34,40,77.25,81,bronze,0x947463,1);
  // Rooftop terrace and a gridded crown above the display.
  planters(41,-24,11,5.5,76.53);
  for(let i=0;i<7;i++){
    box(b,41+i*5,-15,.27,.8,65,76,bronze,bronze,8);
    box(b,41+i*5,-15,.13,.88,66.4,75.75,light,light,7);
  }
  for(let i=0;i<9;i++)box(b,15.84,-35-i*9,.53,.41,46,76,bronze);
  box(b,58,-44,33,20,77.3,79,0x796e62,0x51744a);
  for(let i=0;i<10;i++)box(b,43+i*3.4,-48,.28,11,79,81,0x966544);
  const screen=[[48,-14]];
  for(let i=0;i<=14;i++){
    const a=Math.PI*(.5+.5*i/14);
    screen.push([33+18*Math.cos(a),-32+18*Math.sin(a)]);
  }
  screen.push([15,-48]);
  let u=0;
  for(let i=1;i<screen.length;i++){
    const [x,z]=screen[i-1],[a,d]=screen[i],len=Math.hypot(a-x,d-z)/59.25;
    for(const [y,t,kind] of [[45.7,46.4,7],[46.4,64,3],[64,64.6,7]])
      b.face([[x,y,z],[a,y,d],[a,t,d],[x,t,z]],kind===7?light:pearl,kind,len,1,u);
    u+=len;
  }
  // Pale vertical veil around the curved display and a planted roof deck.
  for(let j=0;j<19;j++){
    const x=34+j*2.77;
    box(b,x,-14.69,.18,.72,48,75.94,0x909694,0xe9cb97);
    if(j%3===0)box(b,x,-14.29,.16,.18,65.66,75.75,0xffdb9e,bronze,7);
  }
  for(let j=0;j<14;j++){
    const t=Math.PI*(.5+.5*j/13);
    box(b,33+17.38*Math.cos(t),-32+17.38*Math.sin(t),.25,.25,65,75.89,0xb9b4a8);
  }
  for(let j=0;j<7;j++){
    const z=-44-j*12;
    box(b,15.65,z,.86,11.3,42.1,48.8,shop,glass,11,1);
    box(b,15.03,z,.65,11.2,48.55,49,0xffb974,bronze,7);
  }
  box(b,43,-38,24,2,77,78.7,0x67754d,0x738759);
  for(let j=0;j<12;j++){
    const x=39+3.22*j,z=-19.6-(j%3)*.43;
    box(b,x,z,2.94,1.88,76.69,78,0x915c42,0x42582e);
    solid(b,circle(x,z,1.03,5),78,78.85+(.5+.48*Math.cos(j)),0x4d6c42,0x688951,5);
  }
  b.lift(-2.16);
  // Low north-west pavilions, light box, internal tile roofs.
  function store(x,z,w,d,base,top,color){
    const ring=round(x,z,w,d);
    plinth(ring,base,base+5.3);
    solid(b,ring,base+5.3,top,color,zinc,8);
    for(const y of [base+5.3,top-.73])solid(b,round(x,z,w+.54,d+.54),y,y+.5,light,0,7);
    roof(x,z,w-5,d-5,top,2);
  }
  store(-34,-30,23,22,34,50,0xba9383);
  plaque(-45,-18.18,-23,-18.18,45.1,48.77,1);
  box(b,-34,-18.84,20,.48,40,48.4,0x816965,slate,1,2);
  store(-94,-29,25,22,34,49,limestone);
  box(b,-63,-26,34,29,30,47.6,0xb7c9c3,pearl,2,1);
  for(let j=-5;j<=5;j++)box(b,-63+j*3.08,-11.36,.22,.45,31,47.5,0xc8ccc0);
  for(let j=0;j<6;j++){
    const x=-76.25+5.22*j;
    box(b,x,-11.27,4.71,.51,33.4,44.82,0x527381,bronze,11,2);
    box(b,x,-10.86,4.86,.39,44.65,45.27,0x5a5446,bronze);
  }
  box(b,-63,-11.6,35,.8,47.2,47.8,0xfde8c5,pearl,7);
  for(const [x,z,w,d,h] of [[-95,-54,23,19,49],[-36,-56,41,19,51],[-35,-110,18,88,51],[-78,-115,52,80,45]]){
    box(b,x,z,w,d,26,h,0xbeac96,0x656666,1,4);
    for(let i=0;i<Math.floor(d/13);i++){
      const k=z-d/2+7+13*i;
      b.face([[x-w/2,h,k-6],[x+w/2,h,k-6],[x+w/2-2,h+3,k],[x-w/2+2,h+3,k]],0x526068,4);
      b.face([[x-w/2+2,h+3,k],[x+w/2-2,h+3,k],[x+w/2,h,k+6],[x-w/2,h,k+6]],0x465059,4);
    }
  }
  b.lift(0);
  // in88. The parallel wings run around a narrow, open service court.
  const stone=0xd7b49a,trim=0xf3d7bc;
  function hotelWing(x,z,w,d,base,cap){
    const plan=round(x,z,w,d);
    solid(b,plan,base-11,base,0x705c4c);
    solid(b,plan,base,base+6.5,shop,0,11,1,4.3);
    solid(b,plan,base+6.5,cap,stone,0x998d7e,10,6,3.75);
    box(b,x,z,w+.56,d+.56,cap,cap+.74,trim,0xc3b8a6);
    box(b,x,z,w-2,d-2,cap+.74,cap+1.06,0x716556,0x8c9975);
    box(b,x,z,w+.83,d+.77,base+6.19,base+6.95,bronze,trim,8);
    box(b,x,z,w+.91,d+.85,base+6.04,base+6.22,light,light,7);
  }
  hotelWing(-156.6,-80.5,25.2,136,29.35,60.8);
  hotelWing(-183,-24.3,28,23.6,29.35,60.8);
  hotelWing(-186,-136.5,34,24,29.35,60.8);
  for(let j=0;j<15;j++){
    const z=-19-j*8.8;
    box(b,-143.97,z,.69,.43,28.1,36.1,limestone);
    box(b,-144,z,.74,.32,36,61.4,0xcaa685,trim,8);
  }
  roof(-156,-78,17.2,89,62,7);
  for(let i=0;i<6;i++)box(b,-155,-61-i*7,6,5,62.4,64,0x777870,0x979a94);
  for(let i=0;i<9;i++){
    const x=-194.5+i*5.91;
    box(b,x,-12.25,.55,1.17,26.7,36,0xd2bfa6,pearl);
    box(b,x,-12.13,.32,.47,36,60.9,0xf3d7c1);
    box(b,x,-11.78,4.98,1.87,34,34.25,bronze,0x7e7163);
  }
  box(b,-171,-12.2,53,.6,34.26,35.34,0x352e28);
  box(b,-171,-11.84,52,.14,35.11,35.25,0xffd394,light,7);
  planters(-189,-16,6,2.7,61.79);
  // Stepped arc of the waterfront hotel. Build bay by bay so its
  // concave court stays open to the water, including from overhead.
  const outer=[[-306,-128],[-289,-136],[-263,-144],[-242,-141],[-225,-134],[-211,-124],
    [-201,-112],[-196,-99],[-192,-83],[-192,-62],[-197,-48],[-206,-35],[-216,-22],[-234,-9]];
  const inner=[[-294,-109],[-278,-116],[-262,-121],[-248,-119],[-238,-113],[-230,-106],
    [-225,-99],[-221,-91],[-218,-82],[-218,-68],[-222,-58],[-229,-49],[-237,-39],[-247,-30]];
  const hy=26.15,top=55.1;
  for(let i=1;i<outer.length;i++){
    const a=outer[i-1],c=outer[i],m=inner[i],n=inner[i-1];
    const strip=[a,c,m,n];
    b.face(strip.map(([x,z])=>[x,top,z]),0xa19988,4);
    for(const [p,q] of [[a,c],[m,n],...(i===1?[[n,a]]:[])]){
      const len=Math.hypot(p[0]-q[0],p[1]-q[1]);
      const bays=Math.max(2,Math.round(len/3.87));
      const band=(lo,hi,paint,kind=0,rows=1)=>b.face([[p[0],lo,p[1]],[q[0],lo,q[1]],
        [q[0],hi,q[1]],[p[0],hi,p[1]]],paint,kind,bays,rows);
      band(17,hy,0x876e59);
      band(hy,hy+6.45,0x354954,11);
      band(hy+6.45,top-.82,0xe7c3a6,10,5);
      band(top-.82,top,0xe4c9a6,8);
      const dx=(q[0]-p[0])/len,dz=(q[1]-p[1])/len;
      const lip=[[p[0]+dz*.77,p[1]-dx*.77],[q[0]+dz*.77,q[1]-dx*.77],q,p];
      for(const level of [hy+6.13,top]){
        b.face(lip.map(([x,z])=>[x,level+.18,z]),0xf9debf);
        b.face([[lip[0][0],level-.09,lip[0][1]],[lip[1][0],level-.09,lip[1][1]],
          [lip[1][0],level+.18,lip[1][1]],[lip[0][0],level+.18,lip[0][1]]],light,7);
      }
      for(let j=0;j<bays;j++){
        const x=p[0]+dx*j*len/bays,z=p[1]+dz*j*len/bays;
        box(b,x,z,.56,.56,hy+5.9,top,stone,trim,8);
        if(!(j%2))box(b,x,z,.75,.75,23,hy+6.2,0xb79a80);
      }
    }
    const u=(a[0]+c[0]+m[0]+n[0])*.25,v=(a[1]+c[1]+m[1]+n[1])*.25;
    if(i<6||i>11)box(b,u,v,6.1,4,top,top+.81,slate,0x879675);
    else{
      box(b,u,v,6.8,7.4,top,top+1.88,0xb3a48b,0xaba493);
      for(let j=0;j<2;j++)box(b,u-1.54+j*3,v,2.6,5,top+1.88,top+2.09,0x6b7069,0x818682);
    }
  }
  // Two-storey circular restaurant and its glazed skylight.
  const cx=-259.6,cz=-77;
  const podium=circle(cx,cz,19.7,32);
  solid(b,podium,17,25.7,0x74685a);
  solid(b,podium,25.7,32.9,0x49808a,0x947863,13,2,2.8);
  for(const y of [29.4,32.85])solid(b,circle(cx,cz,20.13,32),y,y+.48,trim,y>32?0x908c81:0,8);
  solid(b,circle(cx,cz,13.2,28),33.33,34.34,0x758485,0x86a2af,13);
  for(let i=0;i<24;i++){
    const a=i*TAU/24,dx=Math.cos(a),dz=Math.sin(a);
    b.face([[cx,34.4,cz],[cx+dx*13,34.4,cz+dz*13],[cx+dx*13-dz*.32,34.4,cz+dz*13+dx*.32]],slate);
    box(b,cx+19.71*dx,cz+19.71*dz,.32,.32,24.4,33.07,pearl);
  }
  // Colonnaded connection into the court, and the lower lakeside terrace.
  box(b,-230,-83,24,12,23,32.6,glass,limestone,13,2);
  box(b,-260,-110,19,32,23.5,32.5,bronze,limestone,11,1);
  box(b,-247,-112,10,21,22,34.5,stone,limestone,10,2);
  const balcony=[[-287,-91],[-282,-95],[-277,-64],[-263,-54],[-254,-49],[-257,-43],[-280,-54]];
  solid(b,balcony,18,25.62,0x887564);
  for(const [i,j,k] of [[0,1,2],[0,2,6],[2,5,6],[2,3,5],[3,4,5]])
    b.face([i,j,k].map(n=>[balcony[n][0],25.62,balcony[n][1]]),0xbcab94);
  // Masonry end block overlooking the pedestrian avenue.
  const wall=(y,h,col,k,n)=>b.face([[-247,y,-30],[-234,y,-9],[-234,h,-9],[-247,h,-30]],col,k,5,n);
  wall(20,31.8,0x3c5356,11,1);
  wall(31.8,55.1,0xdcb390,10,5);
  for(let j=0;j<=5;j++)box(b,-247+2.6*j,-30+4.2*j,.87,.87,24.6,55.45,stone,trim,8);
  for(let j=0;j<6;j++){
    const y=31.8+j*4.6;
    b.face([[-247.4,y,-29.8],[-234.4,y,-8.8],[-234.4,y+.28,-8.8],[-247.4,y+.28,-29.8]],trim,8);
  }
  solid(b,[[-247,-30],[-234,-9],[-216,-22],[-237,-39]],55.08,55.81,stone,trim);
  plaque(-248.16,-29.32,-235.16,-8.32,31.54,34.11,2);
  box(b,-232,-26,12,10,55.8,57.25,bronze,0x84936f);

}

// East shore from the lake mesh, south-positive in the local street grid.
// Keep the water at its existing datum and use one continuous grade for
// the promenade, plinths, feet and tyres. Round out the change of slope.
const bank=[[-414,-170],[-393,-126],[-349,-54],[-313,5],[-297,33],[-289,45],[-253,100],[-229,136],[-189,203]];
function shore(z){
  let i=1;
  while(i<bank.length-1&&z>bank[i][1])i++;
  const a=bank[i-1],b=bank[i];
  return a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]);
}
function floorAt(x,z){
  const d=x-shore(z);
  return 22.84+.045*(d>=220?200:d>180?200-(220-d)**2/80:Math.max(d,0));
}
function weight(x,z){
  const u=Math.max(0,Math.min(1,(208-x)/82,(232-Math.abs(z))/76));
  return u*u*(3-2*u);
}

// Upload only the touched span. The phone freezes buffer bindings after
// first paint, so release them for just the draw that applies this edit.
function editPositions(mesh,attribute,edit){
  if(!attribute)return;
  const g=mesh.geometry;
  let first=attribute.count,last=-1;
  for(let i=0;i<attribute.count;i++){
    const x=(attribute.getX(i)-X)*1000,z=(attribute.getZ(i)-Z)*1000;
    if(x< -460||x>208||Math.abs(z)>=232||x<shore(z))continue;
    if(edit(attribute,i,x,z,attribute.getY(i)*1000)){
      first=Math.min(first,i);last=i;
    }
  }
  if(last<first)return;
  attribute.addUpdateRange?.(first*attribute.itemSize,(last-first+1)*attribute.itemSize);
  attribute.needsUpdate=true;
  if(g.atlasStaticBuffers){
    g.atlasStaticBuffers=false;
    const after=mesh.onAfterRender;
    mesh.onAfterRender=function(...args){
      g.atlasStaticBuffers=true;
      mesh.onAfterRender=after;
      after?.apply(this,args);
    };
  }
}

function gradeStreets(layers){
  const terrain=layers.Terrain.getObjectByName('DSM_Terrain_1_8x');
  const settle=(attr,i,x,z,y,offset)=>{
    const t=weight(x,z);
    const h=floorAt(x,z)-offset;
    attr.setY(i,(y+t*(h-y))*.001);
    return true;
  };
  if(terrain)editPositions(terrain,terrain.geometry.attributes.position,(a,i,x,z,y)=>{
    if(y<=20.31&&x-shore(z)<14)return false;
    const hill=terrain.geometry.attributes.hill;
    if(hill)hill.setX(i,hill.getX(i)*(1-weight(x,z))+weight(x,z));
    return settle(a,i,x,z,y,.64);
  });
  if(terrain?.geometry.attributes.hill)terrain.geometry.attributes.hill.needsUpdate=true;
  // Desktop streets have a raised mesh separate from the DEM.
  for(const m of layers.Roads.children){
    if(/^OSM_.*Road_Network$/.test(m.name))
      editPositions(m,m.geometry.attributes.position,(a,i,x,z,y)=>settle(a,i,x,z,y,.35));
  }
  const city=layers.Buildings.getObjectByName('Westlake_City');
  if(city)editPositions(city,city.geometry.attributes.place,(a,i,x,z,y)=>settle(a,i,x,z,y,.6));
  // Retain the original roof elevations beyond the custom blocks. Extend
  // old wall footings down to meet the grading along the outer perimeter.
  else layers.Buildings.traverse(m=>{
    if(!/^Mapped_(Building|Curtain)_Walls$/.test(m.name))return;
    const g=m.geometry,p=g.attributes.position,idx=g.index?.array;
    const feet=new Set();
    for(let i=0;i<(idx?.length??p.count);i+=3){
      const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2;
      if(p.getX(a)<X-.48||p.getX(a)>X+.22||Math.abs(p.getZ(a)-Z)>.25)continue;
      const mid=(Math.max(p.getY(a),p.getY(b),p.getY(c))+Math.min(p.getY(a),p.getY(b),p.getY(c)))*.5;
      if(p.getY(a)<mid)feet.add(a);
      if(p.getY(b)<mid)feet.add(b);
      if(p.getY(c)<mid)feet.add(c);
    }
    editPositions(m,p,(a,i,x,z,y)=>feet.has(i)&&y>floorAt(x,z)-1.6&&settle(a,i,x,z,y,1.6));
  });
  layers.Trees.traverse(m=>{
    // Desktop trees have separate crown and trunk transforms. Remove
    // both where the local avenue planting replaces the atlas instances.
    const im=m.instanceMatrix;
    if(im&&/^(Canopy_|Woodland_)/.test(m.name)){
      let touched=false;
      for(let i=0;i<im.count;i++){
        const p=i*16,x=(im.array[p+12]-X)*1000,z=(im.array[p+14]-Z)*1000;
        if(x< -454||x>116||Math.abs(z)>156||x<shore(z)-4)continue;
        im.array.fill(0,p,p+15);im.array[p+15]=1;touched=true;
      }
      if(touched)im.needsUpdate=true;
    }
    const a=m.geometry?.attributes;
    if(!a)return;
    // Far foliage uses the atlas' packed quarter-metre coordinates.
    const g=a.grove;
    if(g){
      let touched=false;
      for(let i=0;i<g.count;i++){
        const x=(g.getX(i)-32768)*.25-X*1000,z=(g.getZ(i)-32768)*.25-Z*1000;
        if(x< -454||x>116||Math.abs(z)>156||x<shore(z)-4)continue;
        g.setW(i,0);touched=true;
      }
      if(touched)g.needsUpdate=true;
    }
    editPositions(m,a.place,(p,i,x,z,y)=>{
      if(x-shore(z)<84&&Math.abs(z)<164){p.setW(i,0);return true}
      return settle(p,i,x,z,y,.65);
    });
  });
}

function street(b,trees,ground){
  let seed=65413;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  // One continuous paved surface from the hotel to the mall and the
  // stone embankment. All neighbouring strips share their edge vertices.
  const rows=[-156,-149,-144,-126,-54,5,33,45,100,136,148];
  function at(x,z){return [x,ground(x,z)+.54,z]}
  function row(z){
    const x=shore(z)+.68;
    const a=[at(x,z)];
    for(let j=1;j<=68;j++)a.push(at(x+(120-x)*j/68,z));
    return a;
  }
  let previous=row(rows[0]);
  function curb(p,q,depth){
    b.face([p,q,[q[0],depth,q[2]],[p[0],depth,p[2]]],0x86796a);
  }
  for(let k=1;k<rows.length;k++){
    const start=rows[k-1],range=rows[k]-start,n=Math.ceil(range/5);
    for(let j=1;j<=n;j++){
      const next=row(start+range*j/n);
      for(let i=1;i<next.length;i++){
        b.face([previous[i-1],previous[i],next[i],next[i-1]],0xbeb6ac,6);
        if(k===1&&j===1)curb(previous[i-1],previous[i],18);
        if(k===rows.length-1&&j===n)curb(next[i-1],next[i],18);
      }
      curb(previous[0],next[0],19.5);
      curb(previous[68],next[68],18);
      previous=next;
    }
  }
  // Pavement lighting, planted beds and the double line of plane trees.
  function tree(x,z,h=8,r=3.6,evergreen=false){
    const y=ground(x,z);
    const crown=evergreen?0x487657:[0x619155,0x8aa650,0x649745,0x568758][Math.floor(rand()*4)];
    solid(trees,circle(x,z,.21,4),y-.6,y+h*.71,0x624834);
    for(let j=0;j<3;j++){
      const a=j*2.094+rand()*.42,rad=r*(.68+.24*rand());
      const u=x+r*.42*Math.cos(a),v=z+r*.42*Math.sin(a),mid=y+h*(.61+.23*rand());
      const ring=[];
      for(let i=0;i<6;i++){
        const t=i*TAU/6,radius=rad*(.85+.25*rand());
        const dx=radius*Math.cos(t),dz=radius*Math.sin(t);
        ring.push([[u+dx,mid-.36*rad,v+dz],
          [u+dx*.86,mid+rad*(.36+.31*rand()),v+dz*.86]]);
      }
      for(let i=0;i<6;i++){
        const [p,q]=ring[i],[c,d]=ring[(i+1)%6];
        trees.face([p,c,d,q],crown,evergreen?9:5);
        trees.face([q,d,[u,mid+rad*.92,v]],crown+0x111006,evergreen?9:5);
        trees.face([c,p,[u,mid-rad*.96,v]],0x36593b,evergreen?9:5);
      }
    }
  }
  function lamp(x,z){
    const y=ground(x,z);
    box(b,x,z,.38,.38,y+.41,y+.93,0x495453);
    box(b,x,z,.16,.16,y,y+4.7,0x425259);
    box(b,x,z,.38,.38,y+4.5,y+5.35,0xffd789,0xffcf78,7);
    box(b,x,z,.56,.56,y+5.35,y+5.49,0x304348);
  }
  for(let i=0;i<25;i++){
    let z=-146+12*i;
    if(Math.abs(z)>23)for(const side of [-1,1]){
      const x=side*13.7+z*.028;
      tree(x,z,7+rand()*2,2.9+rand());if(i%2)lamp(x-side*2.6,z+4);
    }
  }
  // Along Pinghai Road, preserve the gap at the pedestrian crossing.
  for(let i=0;i<19;i++){
    const x=-249+i*12;
    if(Math.abs(x+118)<11)continue;
    for(const side of [-1,1]){
      const z=4.6-x*.034+side*13;
      if(x< -174||x> -105&&side===1)tree(x,z,8.3+rand()*2,3.2+rand()*.8);
      if(x< -174||x> -104)lamp(x-4.7,z-side*2.52);
    }
  }
  for(let j=0;j<12;j++){
    const x=29+6*j;tree(x,rand()>.5?11:-11.5,7,2.7);
  }
  for(let i=0;i<8;i++)lamp(29+i*10,-10);
  // Two rows of plane trees and a woodland belt follow the survey,
  // leaving an open view and level access across the central plaza.
  for(let j=0;j<28;j++){
    const z=-147+j*10.56;
    if(Math.abs(z-11)<24)continue;
    for(const offset of [13,32,47]){
      const x=shore(z)+offset+rand()*1.8;
      if(Math.abs(z-30)<8&&offset===13)continue;
      tree(x,z+rand()*1.9,8.5+rand()*5,4.4+rand()*1.3,rand()<.19);
    }
  }
  for(let i=0;i<20;i++){
    const z=-146+14.62*i,x=shore(z);
    lamp(x+6,z);
    if(Math.abs(z-10)>23)lamp(x+52,z);
  }
  // Stone coping, bronze railing, discrete bollards and timber seating.
  function beam(x,z,xx,zz,lo,hi,color,thick=.12){
    const length=Math.hypot(xx-x,zz-z);
    const dx=(z-zz)*thick/length,dz=(xx-x)*thick/length;
    const h=floorAt(x,z),k=floorAt(xx,zz);
    b.face([[x,h+lo,z],[xx,k+lo,zz],[xx,k+hi,zz],[x,h+hi,z]],color);
    b.face([[x,h+hi,z],[xx,k+hi,zz],[xx+dx,k+hi,zz+dz],[x+dx,h+hi,z+dz]],color);
  }
  for(let j=0;j<72;j++){
    const z=-150+j*4.08,a=shore(z)+1.76,c=shore(z+4.08)+1.76;
    box(b,a,z,.23,.23,22.7,24.13,0x635d53,0xbdac8d);
    beam(a,z,c,z+4.08,.96,1.06,0x9f8157,.19);
    beam(a,z,c,z+4.08,.46,.55,0x535756);
    beam(a-.24,z,c-.24,z+4.08,.02,.23,0xd4c6b4,1);
    if(j%5===0){
      const x=a+7.3;
      box(b,x,z,1.04,3.15,22.85,floorAt(x,z)+.51,0x776b5b,0x946748);
      box(b,x+.46,z,.16,3.21,23.5,floorAt(x,z)+.94,0x835b3e);
    }
  }
  for(let j=0;j<12;j++){
    const z=-3+j*2.56,x=shore(z)+60;
    const y=floorAt(x,z);
    box(b,x,z,.28,.28,y-.13,y+.92,0x454d4a,0xac8968);
    box(b,x,z,.31,.31,y+.68,y+.82,0xffdfa6,0xffdfa6,7);
  }
  // Small waterside pavilion on the surveyed footprint.
  const cabin=[[-284,27.6],[-278,24.2],[-272,34.3],[-277.8,37.7]];
  solid(b,cabin,20.3,27.68,0x6e553d,0x434240,11,1,2.1);
  const eaves=cabin.map(([x,z])=>[-278+(x+278)*1.2,27.65,31+(z-31)*1.2]);
  for(let j=0;j<4;j++){
    b.face([eaves[j],eaves[(j+1)%4],[-278,29.85,31]],0x424d51,12,9,3);
    const [x,z]=cabin[j];
    box(b,x,z,.31,.31,23.1,27.75,0x523e31);
  }

}

// Hubin pedestrian scramble. Local street metres use exactly the same axes
// as the crosswalk material. One instance stream each for people and cars.
const trafficVertex=`
attribute vec4 pose;      // world centre and stride / brake
attribute vec4 facing;    // forward xy, size and lamp/coat variation
attribute vec3 tint;
attribute vec3 paint;
attribute vec3 panel;     // stride weight, body colour mask, illumination
uniform float night;
varying vec3 colour;
void main(){
  vec3 v=position;
  v.z+=panel.x*pose.w;
  if(panel.x!=0.) v.y+=max(0.,panel.x*pose.w)*.3;
  vec2 dir=facing.xy;
  v.xz=dir*v.z+vec2(-dir.y,dir.x)*v.x;
  vec3 base=paint*mix(vec3(1.),tint,panel.y);
  colour=base*mix(vec3(1.),vec3(.61,.49,.46),night);
  if(panel.z>0.) {
    float intensity=panel.z==2.?.5+pose.w*.64:.72+night*.5;
    colour=paint*intensity;
  }
  if(panel.z<0.) colour=base*(.66+.34*facing.w);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(pose.xyz+.001*facing.z*v,1.);
}`;
const trafficFragment=`
varying vec3 colour;
void main(){gl_FragColor=vec4(colour,1.);}
`;

function actors(kit,material,name,agents,build){
  const geo=new kit.Instances(),points=[],ink=[],panels=[],indices=[];
  // A compact tapered section with a differently shaded cap. Signed stride
  // weights swing opposite arms/legs without animating scene graph nodes.
  function part(x,z,lo,hi,w,d,topW,topD,paint,mask=0,light=0,swing=0,shift=0){
    const ring=(h,a,b,c)=>[[x-a,h,c-b],[x+a,h,c-b],[x+a,h,c+b],[x-a,h,c+b]];
    const lower=ring(lo,w/2,d/2,z),upper=ring(hi,topW/2,topD/2,z+shift);
    function side(vertices,shade,move){
      const i=points.length/3;
      for(let j=0;j<4;j++){
        points.push(...vertices[j]);
        ink.push((paint>>16&255)*shade/255,(paint>>8&255)*shade/255,(paint&255)*shade/255);
        panels.push(j<2?move:0,mask,light);
      }
      indices.push(i,i+1,i+2,i,i+2,i+3);
    }
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      side([lower[i],lower[j],upper[j],upper[i]],light>0?1:[.74,.87,.84,.68][i],swing);
    }
    side(upper,1,0);
  }
  build(part);
  for(const [k,arr] of [['position',points],['paint',ink],['panel',panels]])
    geo.setAttribute(k,new kit.Attribute(new Float32Array(arr),3));
  geo.setIndex(indices);
  geo.instanceCount=agents.length;
  const pose=new kit.PerInstance(new Float32Array(4*agents.length),4);
  const facing=new kit.PerInstance(new Float32Array(4*agents.length),4);
  const tint=new kit.PerInstance(new Float32Array(3*agents.length),3);
  for(let i=0;i<agents.length;i++){
    const c=agents[i].color;
    tint.setXYZ(i,(c>>16)/255,(c>>8&255)/255,(c&255)/255);
  }
  pose.setUsage(35048);facing.setUsage(35048); // DYNAMIC_DRAW
  geo.setAttribute('pose',pose);
  geo.setAttribute('facing',facing);
  geo.setAttribute('tint',tint);
  geo.computeBoundingSphere();
  geo.boundingSphere.center.set(X-.145,.04,Z);
  geo.boundingSphere.radius=.32;
  const mesh=new kit.Mesh(geo,material);
  mesh.name=name;
  mesh.matrixAutoUpdate=false;
  return {mesh,pose,facing};
}

function pedestrian(part){
  for(const sign of [-1,1]){
    part(.102*sign,0,.016,.78,.13,.17,.174,.21,0x293444,0,0,sign);
    part(.236*sign,0,.755,1.35,.104,.14,.144,.2,0xffffff,1,0,-.72*sign);
  }
  part(0,0,.69,1.425,.425,.30,.46,.31,0xffffff,1);
  part(0,.032,1.424,1.68,.273,.26,.302,.3,0xefaf84,0,-1);
  part(0,.006,1.641,1.77,.322,.32,.23,.23,0x392827);
}
function taxi(part){
  part(0,0,.055,.32,1.81,4.39,1.9,4.62,0x1d2b35);
  part(0,0,.29,.925,1.9,4.62,1.85,4.44,0xffffff,1);
  part(0,-.13,.922,1.47,1.82,3.28,1.54,1.98,0x364c60,0,0,0,-.16);
  part(0,-.29,1.466,1.54,1.58,2,1.47,1.92,0xffffff,1);
  for(const s of [-1,1]){
    part(s*.626,2.26,.54,.756,.51,.13,.48,.14,0xfff3cf,0,1);
    part(s*.626,-2.26,.53,.796,.55,.13,.5,.14,0xff3520,0,2);
    part(s*.836,-.19,.92,1.49,.17,.138,.105,.12,0xb5c7c9);
  }
}

// Choreographed, slightly accelerated cycle, not a live signal schedule.
// Separate the crossing, north/south through traffic and two turns from
// the east. Leave clearance after the last person and the last vehicle.
const cycle=54,through=28,turn=41.4;
function traffic(kit,ground,night){
  const people=[],cars=[];
  let seed=4958;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const coats=[0x354453,0xb44a38,0xffdfb5,0x39638d,0x97432b,0x273142,0x345352,0xe9d5b8,0x444052,0xf7f1e6,0xe7ab48];
  const fleet=[0x24aba0,0x47617a,0xe2e7e8,0x3fbcad,0xfffaf0,0x304358,0x33b5aa,0xc0c8d1];
  function person(path){
    people.push({...path,color:coats[Math.floor(rand()*coats.length)],size:.88+.21*rand(),tone:rand(),phase:TAU*rand()});
  }
  // Three neighbouring waiting areas wrap around each corner, keeping
  // people clear of the traffic lanes even when a queue is full.
  function corner(x,z,i,diagonal,across){
    let a,b;
    if(diagonal){a=18.56+(i%6)*.88;b=12.49+Math.floor(i/6)*.98}
    else if(across){a=23.58+Math.floor(i/4)*.87;b=9.16+(i%4)*.86}
    else{a=13.26+(i%5)*1.08;b=16.46+Math.floor(i/5)*.99}
    return [Math.sign(x)*(a+rand()*.45),Math.sign(z)*(b+rand()*.47)];
  }
  // Opposing sides use opposite halves of the same zebra crossing. Queue
  // in short rows on the pavement, then fan out on reaching the far side.
  function crossing(x,z,xx,zz,count,diagonal){
    for(const sign of [1,-1]){
      const len=Math.hypot(xx-x,zz-z),dx=sign*(xx-x)/len,dz=sign*(zz-z)/len;
      for(let i=0;i<count;i++){
        const line=Math.floor(i/4),lane=.32+(i%4)*.57+rand()*.12;
        const wait=rand()*1.35+line*(diagonal?1.42:1.87)+rand()*.6;
        const offset=(line*.72+rand()*.26);
        const x1=(sign>0?x:xx)-dx*offset,z1=(sign>0?z:zz)-dz*offset;
        const x2=(sign>0?xx:x)+dx*offset,z2=(sign>0?zz:z)+dz*offset;
        const start=corner(x1,z1,i,diagonal,!dz),end=corner(x2,z2,i,diagonal,!dz);
        person({x1,z1,x2,z2,start,end,dx,dz,lane,wait,length:len+2*offset,
          span:Math.min(26.9-wait,(diagonal?17.5:len>40?16.8:11.2)+rand()*3.4+line*.16)});
      }
    }
  }
  for(const s of [-1,1]){
    crossing(-22,-s*13.75,22,s*13.75,24,true);
    crossing(-22,s*13.12,22,s*13.12,12,false);
    crossing(s*19.78,-15.2,s*19.78,12.9,10,false);
  }
  for(let i=0;i<82;i++){
    person({walk:true,z:-3.1+rand()*13.6,t:rand()*432,speed:.98+.58*rand()});
  }
  for(let i=0;i<37;i++){
    person({quay:true,offset:2.32+rand()*2.7,t:rand()*516,speed:.72+.61*rand()});
  }
  for(const sign of [-1,1])for(let lane=0;lane<3;lane++){
    for(let i=0;i<6;i++){
      cars.push({sign,lane:1.73+lane*3.29,offset:lane*.32+rand()*.21,rank:i,
        speed:9.9-lane*.38,color:fleet[Math.floor(rand()*8)],size:.91+rand()*.094});
    }
  }
  for(const sign of [-1,1])for(let i=0;i<5;i++){
    cars.push({turn:true,sign,offset:sign>0?.26:0,rank:i,speed:sign>0?8.7:7.85,
      color:fleet[Math.floor(rand()*8)],size:.93+rand()*.075});
  }
  const mat=new kit.Material({name:'Hubin_Motion',side:2,uniforms:{night},vertexShader:trafficVertex,fragmentShader:trafficFragment});
  const walkers=actors(kit,mat,'Hubin_Walkers',people,pedestrian);
  const vehicles=actors(kit,mat,'Hubin_Traffic',cars,taxi);
  const place=(group,i,x,z,dx,dz,size,phase,tone,bob=0)=>{
    const u=(x+.028*z)/1.000952,v=(z-.034*x)/1.000952;
    group.pose.setXYZW(i,X+.001*u,.001*(ground(u,v)+.592+bob),Z+.001*v,phase);
    group.facing.setXYZW(i,dx+.028*dz,dz-.034*dx,size,tone);
  };
  // Distance for a start from rest under constant acceleration, followed
  // by cruising. Reversing it brings cars smoothly into the queue.
  function advance(t){
    return t<=0?0:t<3.3?t*t/6.6:t-1.65;
  }
  function simulate(clock){
    const t=clock%cycle,returning=clock%(2*cycle)>=cycle;
    for(let i=0;i<people.length;i++){
      const a=people[i];
      let x,z,dx,dz,travel,speed;
      if(a.quay){
        const at=(a.t+clock*a.speed)%516,sign=at<258?1:-1;
        z=-129+Math.min(at,516-at);
        // The quay follows world coordinates. Convert to street axes
        // before place() rotates the crowd back onto the model.
        const east=shore(z)+a.offset;
        x=east-.028*z;
        z+=.034*east;
        dx=sign*.521;dz=sign*.854;
        travel=at;speed=1;
      }else if(a.walk){
        const at=(a.t+clock*a.speed)%432;
        x=-27-Math.min(at,432-at);
        z=a.z;
        dx=at<216?-1:1;dz=0;
        travel=at;speed=1;
      }else{
        const u=Math.max(0,Math.min(a.span,t-a.wait));
        // Ease the first and last half step, keep an even walking pace.
        const d=u<.6?u*u/1.2:u>a.span-.6?a.span-.6-(a.span-u)**2/1.2:u-.3;
        const f=d/(a.span-.6);
        travel=a.length*f;
        speed=Math.min(1,u/.6,(a.span-u)/.6);
        const side=a.lane+.15*Math.sin(travel*.71+a.phase)*speed;
        x=a.x1+(a.x2-a.x1)*(returning?1-f:f)-a.dz*side;
        z=a.z1+(a.z2-a.z1)*(returning?1-f:f)+a.dx*side;
        const edge=Math.max(0,1-Math.min(travel,a.length-travel)/6);
        const curb=(f<.5)!==returning?a.start:a.end;
        x+=(curb[0]-x)*edge*edge;
        z+=(curb[1]-z)*edge*edge;
        dx=returning?-a.dx:a.dx;
        dz=returning?-a.dz:a.dz;
      }
      const stride=Math.sin(travel*4.11+a.phase)*speed;
      place(walkers,i,x,z,dx,dz,a.size,stride*.248,a.tone,.045*Math.abs(stride));
    }
    for(let i=0;i<cars.length;i++){
      const a=cars[i],s=a.sign;
      // Recycle at the street fringes. Arrivals and releases propagate
      // from the front of the queue instead of moving a row as one unit.
      const end=(a.turn?16.6:17.8)+a.rank*1.18;
      const local=(t-(a.turn?turn:through)-a.offset+2*cycle-end)%cycle+end-cycle;
      const early=a.turn?31.1:24.7-(a.lane-1.7)*.52;
      const depart=local-a.rank*.46,arrive=-local-early+a.rank*.86;
      const distance=a.speed*(advance(depart)-advance(arrive))-a.rank*7.3;
      let x,z,dx,dz;
      if(!a.turn){
        x=s*a.lane;z=s*(20.4-distance);dx=0;dz=-s;
      }else{
        // Two tangent quarter turns onto separate halves of Yan'an Road.
        const inZ=s>0?-1.82:-5.32,outX=s>0?-5.04:8.29,r=s>0?21:11.6;
        const arc=distance-(27.6-outX-r);
        const theta=Math.max(0,Math.min(Math.PI*.5,arc/r));
        dx=-Math.cos(theta);dz=s*Math.sin(theta);
        x=outX+r*(1-Math.sin(theta))-Math.min(0,arc);
        z=inZ+s*(r*(1-Math.cos(theta))+Math.max(0,arc-r*Math.PI*.5));
      }
      const visible=Math.max(0,Math.min(1,(113-x)/21,(131-Math.abs(z))/25,(end-local)*.62,(local+cycle-end)*.62));
      const brake=Math.max(0,1-Math.max(0,depart,arrive)*.72);
      if(visible)place(vehicles,i,x,z,dx,dz,a.size*visible,brake,1);
      else vehicles.facing.setZ(i,0);
    }
    walkers.pose.needsUpdate=walkers.facing.needsUpdate=true;
    vehicles.pose.needsUpdate=vehicles.facing.needsUpdate=true;
  }
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const center=kit.camera.position.clone();
  function inView(offset){
    center.set(X+offset,.035,Z).project(kit.camera);
    return Math.abs(center.z)<=1&&Math.abs(center.x)<=1.55&&Math.abs(center.y)<=1.55;
  }
  let time=6.15,last=0,slow=0;
  simulate(time);
  function update(){
    const cam=kit.camera,pos=cam.position,roads=kit.layers.Roads;
    const distance=(pos.x-X)**2+(pos.y-.04)**2+(pos.z-Z)**2;
    const near=distance<.78**2;
    if(vehicles.mesh.visible!==near)vehicles.mesh.visible=walkers.mesh.visible=near;
    if(!near||motion.matches||document.hidden||!roads.visible){
      window.wlHubinFps=0;last=0;return;
    }
    if(!inView(0)&&!inView(-.155)&&!inView(-.30)){
      window.wlHubinFps=0;last=0;return;
    }
    const now=performance.now(),gap=now-last;
    // Share the atlas clock. No extra animation loop, DOM updates or
    // catch-up after a hidden tab. Keep the normal input frame budget.
    if(last&&gap>0&&gap<420){
      time+=Math.min(gap,150)*.00131;
      simulate(time);
      if(gap>90&&window.wlHubinFps>8)slow++;
      else if(gap<68)slow=Math.max(0,slow-1);
    }
    last=now;
    window.wlHubinFps=slow>6?8:distance<.36**2?20:12;
  }
  return {walkers:walkers.mesh,vehicles:vehicles.mesh,update};
}

// The phone atlas represents city blocks by oriented boxes. The desktop
// atlas merges the actual footprints. Remove only the overlapping shells,
// including the underground Longxiangqiao station mistakenly above grade.
function replaceBlocks(layers){
  const district=layers.Buildings.getObjectByName('Westlake_City');
  if(district){
    const g=district.geometry;
    const place=g.attributes.place,shape=g.attributes.shape;
    const centers=[[-278,31],[-79,-116],[-42,-101],[-235,-90],[-173,-81],[52,-79],[-259,-77],[6,-64],
      [-95,-54],[-35,-31],[-93,-29],[-63,-26],[-79,0],[-67,46],[56,71],[-177,81]];
    let min=Infinity,max=-1;
    for(let i=0;i<g.instanceCount;i++){
      const x=(place.getX(i)-X)*1000,z=(place.getZ(i)-Z)*1000;
      if(x< -270||x>65||z< -130||z>90)continue;
      if(!centers.some(([a,b])=>Math.abs(a-x)<1&&Math.abs(b-z)<1))continue;
      shape.setXY(i,0,0);min=Math.min(min,i);max=Math.max(max,i);
    }
    if(max>=min){
      shape.addUpdateRange?.(min*4,(max-min+1)*4);
      // The atlas renderer freezes VAOs after the initial upload. Unfreeze
      // this one batch for a single draw to upload the affected range.
      if(g.atlasStaticBuffers){
        g.atlasStaticBuffers=false;
        const after=district.onAfterRender;
        district.onAfterRender=function(...args){
          g.atlasStaticBuffers=true;
          district.onAfterRender=after;
          after?.apply(this,args);
        };
      }
      shape.needsUpdate=true;
    }
    return;
  }
  function inside(x,z,major){
    if(major)return z<135&&x> -232&&x<96;
    return (x> -287&&x< -269&&z>21&&z<41)
      ||(x> -112&&x< -17&&z> -169&&z< -6)
      ||(x> -209&&x< -134&&z> -157&&z< -6)
      ||(x> -310&&x< -185&&z> -151&&z< -5)
      ||(x>12&&x<89&&z> -144&&z< -11)
      ||(x> -27&&x<39&&z> -123&&z< -7)
      ||(x>32&&x<61&&Math.abs(z)<24)
      ||(x> -97&&x< -61&&Math.abs(z)<5);
  }
  for(const layer of [layers.Buildings,layers.Landmarks]){
    layer.traverse(mesh=>{
      const major=mesh.name.startsWith('Major_hubin-in77_');
      if(!major&&!/^(Mapped_(Building|Curtain)_Walls|Roofs_)/.test(mesh.name))return;
      const geo=mesh.geometry,pos=geo.attributes.position;
      const bounds=geo.boundingBox;
      if(bounds&&(bounds.max.x<X-.32||bounds.min.x>X+.1||bounds.min.z>Z+.14||bounds.max.z<Z-.17))return;
      const index=geo.index?.array,count=index?.length||pos.count;
      const keep=[];
      for(let i=0;i<count;i+=3){
        const a=index?index[i]:i,c=index?index[i+1]:i+1,d=index?index[i+2]:i+2;
        const x=((pos.getX(a)+pos.getX(c)+pos.getX(d))/3-X)*1000;
        const z=((pos.getZ(a)+pos.getZ(c)+pos.getZ(d))/3-Z)*1000;
        if(!inside(x,z,major))keep.push(a,c,d);
      }
      if(keep.length<count)geo.setIndex(keep);
    });
  }
}

export function install(kit){
  const {camera,layers,sky,fly,focus}=kit;
  const ground=(x,z)=>floorAt(x,z)-.54;
  const b=batch(),road=batch(),trees=batch();
  const letters=signs(layers);
  architecture(b,letters);
  street(road,trees,ground);
  const uniforms={plaques:{value:letters},night:{value:0},snow:sky.snowAmount,autumn:{value:0},spring:{value:0}};
  const material=new kit.Material({name:'Hubin_Street',side:2,uniforms,vertexShader:vs,fragmentShader:fs});
  const motion=traffic(kit,ground,uniforms.night);
  const additions=[[layers.Buildings,b.finish('Hubin_Galleries',kit,material)],
    [layers.Roads,road.finish('Hubin_Promenade',kit,material)],
    [layers.Roads,motion.walkers],[layers.Roads,motion.vehicles],
    [layers.Trees,trees.finish('Hubin_Plane_Trees',kit,material)]];
  replaceBlocks(layers);
  gradeStreets(layers);
  for(const [layer,mesh] of additions)layer.add(mesh);
  // Keep far-bank photo labels out of the explicit street preview. A pan,
  // zoom, reset or view change returns the ordinary guide immediately.
  if(focus){
    const labels=document.querySelector('#labels .wg-pins');
    if(labels){
      const prior=labels.style.visibility;
      labels.style.visibility='hidden';
      const restore=()=>{
        labels.style.visibility=prior;
        for(const key of ['pointerdown','wheel','keydown'])removeEventListener(key,restore,true);
      };
      for(const key of ['pointerdown','wheel','keydown'])addEventListener(key,restore,{capture:true,passive:true});
    }
    const vec=(x,y,z)=>camera.position.clone().set(X+x*.001,y*.001,Z+z*.001);
    const opt=new URLSearchParams(location.search);
    if(opt.get('shore')==='1')
      fly(vec(-440,80,-36),vec(-222,37,-35),1300);
    else if(opt.get('shore')==='2')
      fly(vec(-104,61,-40),vec(-129,43,34),1300);
    else if(opt.get('shore')==='3')
      fly(vec(-75,58,7),vec(-244,31,9),1300);
    else if(opt.get('crossing')==='1')
      fly(vec(62,114,8),vec(-3,39,0),1300);
    else fly(vec(113,112,15),vec(-16,40,-4),1300);
  }
  function update(){
    motion.update();
    const {season,lighting}=document.documentElement.dataset;
    uniforms.night.value=sky.mobileNight?.value??(lighting==='night'?1:Math.max(0,Math.min(1,-sky.rayEnvironment.direction.y*7)));
    uniforms.autumn.value=season==='autumn'?1:0;
    uniforms.spring.value=season==='spring'?1:0;
  }
  update();
  return update;
}

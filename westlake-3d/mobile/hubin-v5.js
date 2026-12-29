// Hubin, Hangzhou. Local metres east/south from the centre of the crossing.
// Footprints and street alignment from the atlas' OpenStreetMap extract.
// Elevations, storefronts and the evening colour treatment are illustrative.
const X=1.67837664,Z=-.93085784;
const vs=`
attribute vec3 paint;
attribute vec3 panel;
varying vec3 ink;
varying vec3 p;
uniform float snow;
void main(){
  p=panel;
  ink=paint;
  if (panel.z==4.) ink=mix(ink,vec3(.89,.92,.925),snow*.84);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fs=`
varying vec3 ink;
varying vec3 p;
uniform float night;
uniform sampler2D plaques,planting;
uniform float treeLayer,autumn;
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
    // The slabs are laid perpendicular to the shopfronts on Pinghai Rd.
    // At the lake, a separate running bond follows the actual quay tangent.
    float bank=ink.r;
    float promenade=uv.y*.854+uv.x*.521;
    float avenue=z-4.6;
    float q=abs(avenue);
    float plaza=1.-smoothstep(15.,28.,q);
    float align=1.-step(53.,bank);
    vec2 stone=mix(vec2(avenue,x),vec2(bank*.854,promenade),align);
    // Do not warp the joints between the two alignments.
    float row=floor(stone.y/.78);
    float col=stone.x+mod(row,2.)*.79;
    float variation=fract(52.982*fract(dot(vec2(floor(col/1.58),row),vec2(.06711,.00584))));
    vec3 speck=fract(floor(uv.xyx*15.13)*vec3(.1031,.103,.0973));
    speck+=dot(speck,speck.yzx+33.33);
    float grain=fract((speck.x+speck.y)*speck.z);
    float grout=max(stripe(col,1.58,.016,aa),stripe(stone.y,.78,.018,aa));
    float detail=1.-smoothstep(.26,1.15,aa);
    vec3 paving=vec3(.701,.681,.638)+(variation-.5)*detail*vec3(.089,.087,.081);
    paving+=(grain-.5)*.084*(1.-smoothstep(.041,.21,aa));
    paving*=1.-.136*grout;
    if(x< -24.&&bank>60.){
      float crossBand=stripe(x,6.24,.365,aa);
      float kerb=edge(.31,abs(q-10.78),aa);
      float trim=edge(.079,abs(q-10.26),aa);
      float inlay=stripe(avenue,3.16,.067,aa);
      float field=1.-smoothstep(10.9,12.1,q);
      paving*=1.-.111*crossBand*field-.115*inlay*field-.34*kerb-.21*trim;
      paving+=.062*edge(.16,abs(q-11.4),aa);
    }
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
    float shadeMall=smoothstep(-6.,5.,z)*step(-104.,x)*step(x,-22.);
    day*=1.-.21*shade-.13*shadeMall;
    dark=day*vec3(.365,.343,.398)+vec3(.46,.243,.105)*pool+vec3(.058,.035,.059);
    // Glints from the screen and the brighter galleries fall across the plaza.
    dark+=vec3(.204,.102,.087)*crosswalk;
    dark+=vec3(.036,.039,.05)*smoothstep(.09,.95,cos(2.35*x+z*.105))*asphalt;
    dark+=vec3(.253,.078,.035)*exp(-.045*length(vec2(x-19.,z+19.)));
    dark+=vec3(.36,.24,.125)*exp(-.38*abs(b-11.))*step(x,-23.);
    if(bank<73.){
      vec3 prevDay=day,prevNight=dark;
      float path=max(edge(2.47,abs(bank-24.3),aa),stripe(uv.y+.58*uv.x,43.,2.12,aa));
      vec2 sides=vec2(abs(bank-30.7)-20.9,21.9-q)+3.15;
      float garden=min(0.,max(sides.x,sides.y))+length(max(sides,0.))-3.15;
      float beds=edge(.0,garden,aa);
      vec3 grass=mix(vec3(.264,.344,.142),vec3(.461,.545,.258),.5+.16*sin(bank*1.6)+.31*grain+.092*cos(z*.65));
      grass=mix(grass,vec3(.525,.493,.228),autumn*.36);
      float cycle=edge(4.42,abs(bank-58.69),aa)*(1.-plaza);
      float edging=edge(.19,abs(garden-.15),aa)*(1.-path);
      float band=max(edge(.27,abs(bank-6.65),aa),edge(.19,abs(bank-2.47),aa));
      vec3 flag=paving*(1.-.29*band-.11*stripe(promenade,6.24,.3,aa));
      day=mix(flag,grass,beds*(1.-path));
      day=mix(day,vec3(.341,.354,.345),cycle);
      day*=1.-.42*edging;
      dark=day*vec3(.283,.307,.374);
      dark+=vec3(.59,.33,.13)*exp(-.25*abs(bank-6.))*pow(.5+.5*cos((uv.y+2.)*.43),2.);
      dark+=vec3(.42,.18,.09)*exp(-.17*abs(bank-53.))*pow(.5+.5*cos(uv.y*.43),2.);
      float blend=smoothstep(64.,73.,bank);
      day=mix(day,prevDay,blend);
      dark=mix(dark,prevNight,blend);
    }
    // Ground colour and shade follow each stem, including at the corners.
    vec3 garden=texture2D(planting,(uv+vec2(432.,160.))*vec2(1.36/768.,1.4/448.)).rgb*treeLayer;
    float root=smoothstep(.43,.91,garden.b);
    day=mix(day,mix(vec3(.231,.242,.122),vec3(.318,.367,.188),grain),root);
    day*=1.-(.37+grain*.087)*garden.r-.284*garden.g;
    dark*=1.-.29*garden.g-.15*root;
    if(x< -27.){
      float line=q-13.;
      day*=1.-.18*exp(-.4*abs(line-3.));
      dark+=vec3(.26,.124,.055)*exp(-.43*abs(line));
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
  }else if(k==20.){
    float z=uv.x+.65*mod(floor(uv.y),2.);
    float mortar=max(stripe(z,1.53,.022,dd.x),stripe(uv.y,1.,.045,dd.y));
    float tone=fract(dot(floor(vec2(z/1.53,uv.y)),vec2(.453,.279)));
    day=vec3(.449,.416,.361)*(.74+.23*tone-.39*mortar)*(.64+.36*smoothstep(.6,4.,uv.y));
    dark=day*vec3(.23,.259,.349);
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
  }
  gl_FragColor=vec4(mix(day,dark,night),1.);
}`;

// Keep one indexed batch per layer. UVs measure facade bays or street metres.
function batch(view){
  let lift=0;
  const points=[],paint=[],panels=[],indices=[];
  function face(corners,color,kind=0,span=1,levels=1,start=0){
    view?.wall(corners,color,kind,span,levels,lift);
    const n=points.length/3;
    let r=((color>>>16)&255)/255,g=((color>>>8)&255)/255,b=(color&255)/255;
    const [a,c]=corners;
    const dx=c[0]-a[0],dz=c[2]-a[2];
    const shade=kind===3||kind===7||kind===6?1:kind===4?.99: .84+.14*(dx-.6*dz)/(Math.hypot(dx,dz)||1);
    for(let i=0;i<corners.length;i++){
      const v=corners[i];
      points.push(X+.001*v[0],.001*(v[1]+lift),Z+.001*v[2]);
      paint.push(kind===6?v[0]-shore(v[2]):r*shade,g*shade,b*shade);
      if(kind===20)panels.push(v[2]*1.17,(v[1]-19.5)*2.18,kind);
      else if(kind===6)panels.push(v[0],v[2],kind);
      else panels.push(start+(i===1||i===2?span:0),i>=2?levels:0,kind);
      if(i>=2)indices.push(n,n+i-1,n+i);
    }
  }
  function spray(x,y,z,r,h,color,kind){
    const n=points.length/3;
    const red=(color>>>16)/255,g=((color>>>8)&255)/255,b=(color&255)/255;
    for(let i=0;i<4;i++){
      points.push(X+x*.001,y*.001,Z+z*.001);
      paint.push(red,g,b);
      panels.push(i===1||i===2?r:-r,i>1?h:-h,kind);
    }
    indices.push(n,n+1,n+2,n,n+2,n+3);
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
  return {face,spray,finish,lift:y=>{lift=y}};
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
  // The phone survey's broad filtered land texel can leave a band of
  // ochre outside the stone wall. Sample the lake side of that texel
  // exclusively at the quay, feathering back to the unmodified survey.
  const attrs=terrain?.geometry.attributes;
  if(attrs?.hill&&attrs.uv){
    const {position:p,uv}=attrs;
    let first=uv.count,last=-1;
    for(let i=p.count-1;i>0;i--){
      if(Math.abs(p.getZ(i)-Z)>.23||p.getX(i)<X-.56||p.getX(i)>X-.09)continue;
      const z=(p.getZ(i)-Z)*1000,d=Math.abs((p.getX(i)-X)*1000-shore(z));
      const blend=Math.min(1,(138-d)/94,(211-Math.abs(z))/83);
      const dx=p.getX(i)-p.getX(i-1);
      if(blend<=0||dx<=0)continue;
      uv.setX(i,uv.getX(i)-.021*blend*(uv.getX(i)-uv.getX(i-1))/dx);
      first=i;last=Math.max(last,i);
    }
    if(last>=first){
      uv.addUpdateRange?.(first*2,2*(last-first+1));
      uv.needsUpdate=true;
    }
  }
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

// One small atlas per visit. Project a handful of leaf sprays from real
// fork ends instead of carrying individual leaves or a mesh per plant.
// Red stores filtered light, green stores coverage. Keep alpha opaque
// so the canvas premultiplication round-trip cannot darken edge texels.
function surfaceMap(width,height){
  const el=document.createElement('canvas');
  el.width=width;el.height=height;
  const ctx=el.getContext('2d');
  const frame=ctx.createImageData(width,height),pixels=frame.data;
  for(let i=3;i<pixels.length;i+=4)pixels[i]=255;
  return {pixels,finish(Texture){
    ctx.putImageData(frame,0,0);
    const map=new Texture(el);
    map.flipY=false;map.needsUpdate=true;
    return map;
  }};
}

// Hubin water, in metres. Reuse the existing shoreline and depth buffer.
// No reflected render target, scene copy or second clock.
const waterLevel=20.3;
const bankSlope=.61, unit=1/Math.hypot(1,bankSlope);
function across(x,z){return ((x+316)-bankSlope*z)*unit}
function along(x,z){return (bankSlope*(x+316)+z)*unit}

// Periodic slope field. Three differently advected, anisotropic samples share
// this mipmapped tile. Keep the footprint small at grazing angles.
function capillaries(Texture){
  const n=128,field=surfaceMap(n,n),bytes=field.pixels;
  let seed=89747;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>16)/65536-.5;
  const h=new Float32Array(n*n);
  // Scatter short, tapered wave trains rather than a grid of long sines.
  // Each packet wraps at the edge and has its own phase and small yaw.
  for(let i=0;i<245;i++){
    const cx=Math.floor((noise()+.5)*n),cy=Math.floor((noise()+.5)*n);
    const r=5+Math.round((noise()+.5)*10),s=4+Math.round((noise()+.5)*5);
    const yaw=noise()*1.13,f=.63+(.5+noise())*.61,amp=.45/f,phase=noise()*TAU;
    for(let y=-s;y<=s;y++)for(let x=-r;x<=r;x++){
      const w=1-(x*x/(r*r)+y*y/(s*s));
      if(w>0)h[((cy+y)&127)*n+((cx+x)&127)]+=w*w*amp*Math.sin(phase+(y+x*yaw)*f+x*x*.008);
    }
  }
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
    bytes[i*4]=128+244*(h[y*n+((x+1)&127)]-h[y*n+((x+127)&127)]);
    bytes[i*4+1]=128+138*(h[x+n*((y+1)&127)]-h[x+n*((y+127)&127)]);
    bytes[i*4+2]=128+124*h[i];
  }
  const map=field.finish(Texture);
  map.wrapS=map.wrapT=1000; // RepeatWrapping
  return map;
}

// Project the actual branch sprays, lamps and west-facing building bays onto
// parallel elevations. Separate depth bands keep their parallax when orbiting.
// 512 m of frontage at two texels per metre, built once during the visit.
function bankAtlas(){
  const width=1024,field=surfaceMap(width,256),data=field.pixels;
  const walls=[];
  function wall(p,color,kind,span,levels,lift){
    if(p.length!==4||kind===4)return;
    const [a,b,c]=p;
    if(a[0]>-103||c[1]-a[1]<.25||a[1]!==b[1]||b[2]!==c[2])return;
    const s0=along(a[0],a[2]),s1=along(b[0],b[2]);
    const d=(across(a[0],a[2])+across(b[0],b[2]))*.5;
    if(d<12||d>201||Math.abs(s0-s1)<.73)return;
    walls.push({left:Math.min(s0,s1),right:Math.max(s0,s1),
      bottom:a[1]+lift-waterLevel,top:c[1]+lift-waterLevel,
      d,color,kind,bays:Math.max(1,Math.round(span)),levels});
  }
  function leaf(x,y,z,r,h,color){
    const d=across(x,z);
    if(d>48)return;
    const band=d<19?0:1;
    const u=512+along(x,z)*2,v=(y-waterLevel)*2;
    const bright=(color>>8&255)*.64+(band?107:79)+23*Math.sin(x*5+z*7);
    const lo=Math.max(0,Math.floor(u-2*r)),hi=Math.min(width-1,Math.ceil(u+2*r));
    for(let j=Math.max(0,Math.floor(v-2*h));j<Math.min(64,v+2*h);j++){
      const q=(j-v)/(2*h),offset=j*width*4+band;
      for(let i=lo;i<=hi;i++){
        const t=(i-u)/(2*r),f=t*t+q*q;
        if(f>.81+((i*137+j*97)%61)*.0059)continue;
        const idx=offset+i*4;
        data[idx]=Math.max(data[idx],bright+q*55-f*76+((i*13+j*23)%51));
      }
    }
  }
  // Keep trunks in the same channels as their canopies. Small variations
  // in coverage break up the edges before texture filtering.
  function stem(x,y,z,h){
    const d=across(x,z);
    if(d>48)return;
    const i=Math.round(width*.5+2*along(x,z)),band=d<19?0:1;
    if(i<0||i>=width)return;
    for(let j=Math.round((y-waterLevel)*2);j<(y+h*.72-waterLevel)*2;j++){
      const k=(j*width+i)*4+band;
      data[k]=Math.max(128,data[k]);
    }
  }
  function lamp(x,y,z){
    if(across(x,z)>10)return;
    const u=512+2*along(x,z),v=(y-waterLevel)*2;
    for(let j=1;j<48;j++)for(let i=Math.floor(u)-5;i<=u+5;i++){
      const dx=i-u,dy=j-v;
      data[(j*width+i)*4+2]=255/(1+dx*dx+dy*dy*.085);
    }
  }
  function finish(Texture){
    // Packed façade pigment, glass and window/roof light. The nearest wall
    // occludes more distant bays. Two rows separate the hotel and shops.
    walls.sort((a,b)=>b.d-a.d);
    for(const {left,right,bottom,top,d,color,kind,bays,levels} of walls){
      const band=d<103?64:160;
      const glass=[1,2,10,11,13].includes(kind);
      const x0=512+2*left,x1=512+2*right;
      const y0=bottom*2,y1=top*2;
      for(let j=Math.max(0,Math.floor(y0));j<Math.min(94,y1);j++){
        const level=(j-y0)*levels/(y1-y0);
        for(let i=Math.max(0,Math.floor(x0));i<Math.min(width,x1);i++){
          const cell=(i-x0)*bays/(x1-x0),idx=((band+j)*width+i)*4;
          const pane=glass&&cell%1>.17&&level%1>.2;
          data[idx]=pane?78:Math.max(71,(color>>8)&255);
          data[idx+1]=pane?220:kind===10?21:75;
          data[idx+2]=kind===7?251:pane?((Math.floor(cell)*13+Math.floor(level)*17)%7<3?192:42):18;
        }
      }
    }
    return field.finish(Texture);
  }
  return {wall,leaf,stem,lamp,finish};
}

const waterVS=`
varying vec2 pool;
varying vec3 toEye;
#ifdef MOBILE_SURVEY
varying vec2 surveyUV;
#endif
void main(){
  pool=(position.xz-vec2(${X-.316},${Z}))*1000.;
  toEye=cameraPosition-position;
  #ifdef MOBILE_SURVEY
  surveyUV=uv;
  #endif
  vec4 mv=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mv;
}`;
const waterFS=`
uniform sampler2D waves,bankView;
uniform vec3 sun;
uniform float rippleTime,night,autumn,snow,treeLayer,cityLayer,roads,dusk,fog,fade;
varying vec2 pool;
varying vec3 toEye;
#ifdef MOBILE_SURVEY
uniform sampler2D survey;
varying vec2 surveyUV;
#endif
const vec2 inland=vec2(${unit},${-unit*bankSlope});
const vec2 tangent=vec2(-inland.y,inland.x);
vec3 elevation(vec2 hit,float base,float height,float lod){
  float h=clamp(hit.y,0.,height);
  vec2 uv=vec2(.5+hit.x/512.,(base+2.*h)/256.);
  vec3 s=textureLod(bankView,uv,lod).rgb;
  return s*(1.-smoothstep(height-2.,height,h))*(1.-smoothstep(197.,225.,abs(hit.x)));
}
vec3 windowLight(vec3 texel){
  vec3 paint=mix(vec3(1.08,.96,.82),vec3(.66,1.,1.28),texel.g)*texel.r;
  return mix(paint,vec3(.058,.105,.14)+vec3(1.32,.89,.42)*texel.b,night);
}
void main(){
  float depth=-pool.x+.61*pool.y;
  float outer=1.-smoothstep(310.,1160.,depth);
  float extent=154.+clamp(depth*.99,0.,520.);
  float edgeFade=1.-smoothstep(140.,140.+extent,abs(pool.y));
  if(depth< -25.||outer*edgeFade<.001)discard;
  float shoreMask=1.;
  #ifdef MOBILE_SURVEY
  shoreMask=1.-smoothstep(.09,.235,texture2D(survey,surveyUV).r);
  #endif
  if(shoreMask<.01)discard;
  float t=rippleTime;
  vec3 eye=normalize(toEye);

  vec2 p=pool;
  // Wind crests run obliquely along the embankment. Short wavelets travel
  // across them and gradually filter out towards the far shore.
  vec2 uv=vec2(.018*p.x+.071*p.y,.134*p.x-.039*p.y);
  vec3 c=texture2D(waves,vec2(.018*p.y-.012*p.x,.027*p.x+.011*p.y)+vec2(.002,-.009)*t).xyz-.5;
  vec3 a=texture2D(waves,uv+vec2(.004,-.031)*t+.018*c.zx).xyz-.5;
  vec3 b=texture2D(waves,vec2(.129*p.y-.061*p.x,.242*p.x+.187*p.y)+vec2(-.011,-.065)*t+.02*c.yz).xyz-.5;
  vec2 slope=vec2(a.y+.57*b.y+c.y*.44,.69*a.x-.42*a.y+.52*b.y+b.x*.54+c.x*.36);
  vec3 N=normalize(vec3(slope.x*.099,1.,slope.y*.092));
  vec3 ray=reflect(-eye,N);
  float lean=dot(ray.xz,inland);
  float s=dot(p,tangent),d=-dot(p,inland);
  vec2 stepRay=vec2(dot(ray.xz,tangent),ray.y)/max(.085,lean);
  float r=clamp(ray.y,0.,1.);
  float grazing=1.-smoothstep(.05,.65,r);
  vec3 sky=mix(vec3(.477,.626,.725),vec3(.736,.789,.834),grazing);
  sky=mix(sky,vec3(1.,.68,.466),dusk);
  sky=mix(sky,vec3(.055,.131,.205)+.032*grazing,night);
  vec3 deep=mix(vec3(.127,.291,.29),vec3(.208,.369,.394),snow);
  deep=mix(deep,vec3(.336,.305,.312),dusk);
  deep=mix(deep,vec3(.018,.069,.099),night);
  vec3 reflected=sky;
  float glow=0.;
  float nearSide=(1.-smoothstep(95.,205.,depth))*smoothstep(.08,.39,lean);
  if(nearSide>0.&&d*stepRay.y<31.){
    // Cast the perturbed reflection ray through the trees to the glazing.
    // Use bounded LOD so ripples never mix unrelated rows in the atlas.
    vec2 edge=vec2(s,0.)+stepRay*d;
    nearSide*=1.-.78*smoothstep(125.,184.,abs(edge.x));
    vec3 front=elevation(edge+stepRay*11.,0.,29.,.37);
    vec3 back=elevation(edge+stepRay*32.,0.,29.,.74);
    vec3 glass=vec3(0.);
    if(cityLayer>0.&&edge.y+stepRay.y*73.<46.){
      vec3 hotel=elevation(edge+stepRay*73.,64.,46.,1.14);
      vec3 plaza=elevation(edge+stepRay*141.,160.,46.,1.35);
      glass=mix(plaza,hotel,smoothstep(.04,.32,hotel.r));
    }
    vec3 block=mix(sky,windowLight(glass),smoothstep(.025,.27,glass.r));
    vec3 green=mix(vec3(.219,.361,.187),vec3(.791,.454,.108),autumn);
    vec3 foliage=mix(green*back.g,vec3(.161,.35,.201)*front.r,smoothstep(.08,.36,front.r));
    float leaves=smoothstep(.017,.47,max(front.r,back.g))*treeLayer;
    foliage*=.89+(.25*c.z+.22*a.z+.16*b.z);
    vec3 trees=mix(foliage,vec3(.49,.56,.58),snow*.57)*mix(1.,.22,night);
    vec3 shoreColor=mix(block,trees,leaves);
    float verge=1.-smoothstep(2.3,5.5,edge.y);
    shoreColor=mix(shoreColor,vec3(.157,.231,.197)*(1.-night*.76),verge*.53*treeLayer);
    float footing=1.-smoothstep(1.55,3.2,edge.y);
    shoreColor=mix(shoreColor,mix(vec3(.29,.31,.257),vec3(.041,.071,.08),night),footing*roads);
    reflected=mix(sky,shoreColor,nearSide);
    vec2 post=edge+stepRay*6.;
    float lamp=elevation(post,0.,29.,.22).b;
    float shaft=smoothstep(.27,.68,lamp)*(1.-smoothstep(6.,8.,post.y));
    reflected=mix(reflected,vec3(.142,.192,.215),shaft*nearSide*roads*.68);
    glow=night*nearSide*(lamp*1.9*roads+glass.b*.36*(1.-leaves));
  }
  float shine=1.-clamp(dot(eye,N),0.,1.);
  float reflectance=.14+.39*shine*shine+.28*shine*shine*shine*shine;
  // A small amount of light scattered by the lake softens the horizon.
  vec3 water=mix(deep,reflected,reflectance);
  water=mix(water,mix(vec3(.296,.405,.452),vec3(.035,.08,.125),night),
            .13*smoothstep(.02,.15,length(toEye))*(1.-dusk));
  float textureLight=(a.z*.052+b.z*.046+c.z*.073+dot(slope,eye.xz)*.11)*(.4+.60*shine);
  water+=vec3(.89,1.,1.05)*textureLight*(1.-night*.66);
  float contact=1.-smoothstep(0.,9.,depth);
  water*=1.-(.24*contact+.17*(1.-smoothstep(0.,1.25,depth)))*roads;
  // Small moving highlights grouped around the reflected sun, no glitter
  // on the lee side or during the night.
  vec3 halfDir=normalize(eye+sun);
  vec2 delta=halfDir.xz-N.xz;
  float beam=dot(delta,delta);
  vec3 gold=mix(vec3(1.,.971,.84),vec3(1.,.62,.276),dusk);
  float sparkle=.34*exp2(-beam*100.)+1.26*exp2(-beam*855.);
  float facets=smoothstep(.2,.61,-dot(slope,eye.xz)+b.z*.12);
  water+=vec3(.30,.348,.36)*facets*(1.-night)*(.31+shine*.39);
  water+=gold*sparkle*(1.-night)*smoothstep(.005,.13,sun.y);
  water+=vec3(1.,.679,.287)*glow;
  water=mix(water,vec3(.61,.738,.765),fog*.7);
  gl_FragColor=vec4(water,fade*outer*edgeFade*shoreMask);
}`;

async function lakeside(kit,common,atlas,Texture){
  const {camera,sky,layers}=kit;
  // Follow the exact triangles of the two renderers. Phones carry the
  // lake mask on the DEM. Desktop has a separate water surface.
  const pond=layers.Water.getObjectByName('WestLake_Water_System');
  const base=pond||layers.Terrain.getObjectByName('DSM_Terrain_1_8x');
  const source=base.geometry, pos=source.attributes.position;
  const survey=base.material.uniforms?.survey;
  const indices=[],index=source.index.array;
  // The phone elevation is a regular grid. Cull complete rows before
  // examining any cells. All buffers except this index list are shared.
  const n=Math.sqrt(pos.count),stride=6*(n-1);
  if(survey&&Number.isInteger(n)&&index.length===stride*(n-1)){
    for(let j=0;j<n-1;j++){
      const z=pos.getZ(j*n)-Z;
      if(Math.abs(z)>.75)continue;
      for(let i=0;i<n-1;i++){
        const d=z*bankSlope-(pos.getX(i)-X+.316);
        if(d< -.22||d>1.32)continue;
        const k=j*stride+i*6;
        indices.push(index[k],index[k+1],index[k+2],index[k+3],index[k+4],index[k+5]);
      }
    }
  }
  const geometry=new kit.Geometry();
  geometry.setAttribute('position',pos);
  if(survey)geometry.setAttribute('uv',source.attributes.uv);
  geometry.setIndex(indices.length?indices:source.index);
  const bankView=atlas.finish(Texture);
  await pause();
  const u={waves:{value:capillaries(Texture)},bankView:{value:bankView},
    night:common.night,treeLayer:common.treeLayer,cityLayer:{value:1},roads:{value:1},
    sun:{value:sky.rayEnvironment.direction},snow:common.snow,autumn:common.autumn,
    fade:{value:1},rippleTime:{value:0},dusk:{value:0},fog:{value:0}};
  if(survey)u.survey=survey;
  const material=new kit.Material({name:'Hubin_Reflection',uniforms:u,
    defines:survey?{MOBILE_SURVEY:1}:{},polygonOffset:true,polygonOffsetFactor:-.45,polygonOffsetUnits:-4,
    transparent:true,depthWrite:false,vertexShader:waterVS,fragmentShader:waterFS});
  const mesh=new kit.Mesh(geometry,material);
  mesh.name='Hubin_Ripples';mesh.matrixAutoUpdate=false;
  // Only the east-bank indices are used. Do not re-scan the entire DEM
  // to find bounds for this patch when entering view for the first time.
  mesh.frustumCulled=false;
  if(pond)mesh.matrix.copy(pond.matrix);
  mesh.raycast=()=>{};
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let last=0;
  function update(){
    const pos=camera.position;
    const range=(pos.x-X+.316)**2+(pos.z-Z)**2+(pos.y-.02)**2;
    mesh.visible=range<.97&&layers.Water.visible&&base.visible;
    if(!mesh.visible){last=0;return}
    const strength=Math.min(1,(.97-range)*2);
    u.fade.value=strength*strength*(3-2*strength);
    u.cityLayer.value=layers.Buildings.visible?1:0;
    u.roads.value=layers.Roads.visible?1:0;
    const mood=document.documentElement.dataset.weatherMood;
    const sunY=u.sun.value.y;
    u.dusk.value=Math.max(mood==='sunset'?.9:0,1-Math.abs(sunY-.14)/.19)*(1-u.night.value*.85);
    u.fog.value=mood==='fog'?1-u.night.value*.85:0;
    if(motion.matches||document.hidden){last=0;return}
    const now=performance.now();
    if(last)u.rippleTime.value+=Math.min(now-last,150)*.001;
    last=now;
  }
  return {mesh,update};
}

function leafMap(Texture){
  const atlas=surfaceMap(256,256),data=atlas.pixels;
  let seed=314763;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Irregular branching masses, with sunlit tips above recessed boughs.
  for(let n=0;n<4;n++){
    const left=(n%2)*128,base=(n>>1)*128;
    for(let j=0;j<51;j++){
      const theta=j*2.4+rng()*.37,dist=(38+6*Math.cos(n+3*theta))*Math.sqrt(rng());
      const x=64+dist*Math.cos(theta),y=63+dist*Math.sin(theta);
      const ambient=77+(.79*(64-y)-.38*(x-64))+rng()*52;
      for(let k=0;k<11;k++){
        const a=rng()*TAU,r=rng()*11;
        const cx=x+r*Math.cos(a),cy=y+r*Math.sin(a),rad=1.8+rng()*5.15;
        const brightness=ambient+25*(1-r/11)+rng()*42;
        for(let dy=-Math.ceil(rad);dy<=rad;dy++)for(let dx=-Math.ceil(rad);dx<=rad;dx++){
          const zone=(dx*dx+dy*dy)/(rad*rad);
          if(zone>1.25||zone>.49+rng()*.86)continue;
          const offset=4*(left+Math.round(cx+dx)+256*(base+Math.round(cy+dy)));
          data[offset]=brightness-(dx*.62+dy)*4+rng()*96-zone*49;
          data[offset+1]=rng()>.045?255:48;
          if(data[offset+1]<255)data[offset]=data[offset]*.19;
        }
      }
    }
  }
  return atlas.finish(Texture);
}

const branchVS=`
attribute vec3 paint;
attribute vec3 panel;
uniform float snow,autumn,spring;
varying vec3 tone;
varying vec3 card;
void main(){
  vec4 pos=modelViewMatrix*vec4(position,1.);
  tone=paint;card=panel.z<0.?panel:vec3(0.);
  if(panel.z>0.){
    float id=fract(dot(position.xz,vec2(432.73,577.12)));
    vec2 uv=step(vec2(0.),panel.xy*vec2(1.,-1.));
    if(id>.5)uv.x=1.-uv.x;
    card.xy=(uv+vec2(mod(floor(id*8.),2.),mod(floor(id*4.),2.)))*.5;
    card.z=1.;
    // The clumps are attached in world space at several depths. Flatten
    // the tall sprays into their plan footprint for overhead views.
    float top=abs(viewMatrix[1].z);
    vec2 size=panel.xy;
    size.y=mix(size.y,sign(size.y)*abs(size.x),top*top);
    pos.xy+=size*.001;
    if(panel.z==5.||panel.z==15.){
      vec3 amber=mix(vec3(.577,.278,.111),vec3(.81,.553,.20),id);
      if(panel.z==15.)amber=mix(vec3(.613,.551,.091),vec3(.906,.61,.109),id);
      tone=mix(paint,amber*(.52+paint.g*.76),autumn*.97);
      tone+=spring*vec3(.034,.104,.012);
    }
    tone=mix(tone,vec3(.778,.824,.836),snow*(panel.z==9.?.32:.66));
    tone*=.88+.17*id;
    tone=mix(tone,vec3(dot(tone,vec3(.24,.66,.1))),.125);
  }
  gl_Position=projectionMatrix*pos;
}`;
const branchFS=`
uniform sampler2D sprays;
uniform float night;
varying vec3 tone;
varying vec3 card;
void main(){
  vec3 rgb=tone;
  if(card.z<-.5){
    vec2 d=abs(card.xy-.5);
    float edge=step(.43,max(d.x,d.y));
    float ribs=.5+.5*cos(card.x*69.115)*(1.-smoothstep(.011,.09,fwidth(card.x)));
    rgb=mix(vec3(.284,.253,.194)+ribs*.15,vec3(.55,.493,.425),edge);
  }
  if(card.z>.5){
    vec2 leaf=texture2D(sprays,card.xy).rg;
    // Subdivide the edges only where a spray spans many screen pixels.
    float near=1.-smoothstep(.003,.011,max(fwidth(card.x),fwidth(card.y)));
    float lace=fract(52.982*fract(dot(floor(card.xy*390.),vec2(.06711,.00584))));
    if(leaf.g<.33+near*.43*lace)discard;
    float sun=min(1.,leaf.r/max(.51,leaf.g));
    rgb*=(.28+1.04*sun*sun)*(1.+near*.35*(lace-.5));
    rgb+=vec3(.065,.056,.022)*smoothstep(.79,1.,sun);
  }
  rgb=mix(rgb,rgb*vec3(.275,.256,.281)+vec3(.018,.012,.012),night);
  gl_FragColor=vec4(rgb,1.);
}`;

// A soft footprint for each individual plant, baked once in street space.
// R = canopy shade, G = contact shadow, B = planting pockets in the paving.
function shadowMap(){
  const atlas=surfaceMap(768,448),data=atlas.pixels;
  function stain(x,z,rx,rz,strength,channel=0){
    const u=(x+432)*1.36,v=(z+160)*1.4;
    rx*=1.36;rz*=1.4;
    const l=Math.max(0,Math.floor(u-rx)),r=Math.min(767,Math.ceil(u+rx));
    const b=Math.max(0,Math.floor(v-rz)),t=Math.min(447,Math.ceil(v+rz));
    for(let row=b;row<=t;row++)for(let col=l;col<=r;col++){
      const f=1-((col-u)/rx)**2-((row-v)/rz)**2;
      if(f<=0)continue;
      const p=(row*768+col)*4+channel;
      data[p]+=(255-data[p])*Math.min(1,f*strength);
    }
  }
  return {stain,finish:atlas.finish};
}

// The simplified phone atlas otherwise leaves solid pyramids directly
// behind the new bank. Reuse its exact placements, layer and live season
// uniforms. Two staggered sprays cost four triangles per distant grove,
// half the old octahedron, with no extra render pass or map packet.
function softenBackground(kit,sprays){
  const mesh=kit.layers.Trees.getObjectByName('Westlake_Groves');
  const place=mesh?.geometry?.attributes?.place;
  if(!place||!mesh.material.uniforms?.leaf)return;
  const geometry=new kit.Instances();
  geometry.setAttribute('place',place);
  geometry.setAttribute('position',new kit.Attribute(new Float32Array([
    -1,-1,0, 1,-1,0, 1,1,0, -1,1,0,
    -1,-1,1, 1,-1,1, 1,1,1, -1,1,1
  ]),3));
  geometry.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  geometry.instanceCount=mesh.geometry.instanceCount;
  const material=new kit.Material({
    name:'Hubin_Background_Groves',side:2,
    uniforms:{...mesh.material.uniforms,sprays},
    vertexShader:`
      attribute vec4 place;
      uniform vec3 leaf;
      uniform float snow,night;
      varying vec3 tone;
      varying vec3 card;
      void main(){
        float j=position.z;
        float seed=fract(dot(place.xz,vec2(29.41,13.79)));
        float height=mix(.52,.87,j);
        vec3 center=place.xyz+place.w*vec3((j-.5)*.86,height,(seed-.5)*(j*2.-1.));
        vec4 eye=modelViewMatrix*vec4(center,1.);
        float scale=mix(.86,1.,seed);
        eye.xy+=position.xy*place.w*vec2(.96,.94)*scale;
        vec2 tile=vec2(mod(floor(seed*8.)+j,2.),floor(seed*2.));
        card=vec3((position.xy*vec2(.5,-.5)+.5+tile)*.5,1.);
        vec3 evergreen=vec3(.222,.352,.204);
        vec3 foliage=mix(leaf,evergreen,step(.68,seed));
        tone=mix(foliage,vec3(.763,.80,.75),snow*.62)*(.84+.32*seed+.07*j);
        tone=mix(tone,vec3(.77,.85,.86),.6*smoothstep(9.,24.,-eye.z));
        gl_Position=projectionMatrix*eye;
      }`,fragmentShader:branchFS
  });
  mesh.geometry=geometry;
  mesh.material=material;
}

async function street(b,trees,ground,stain,view){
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
  function curb(p,q,depth,kind=0){
    b.face([p,q,[q[0],depth,q[2]],[p[0],depth,p[2]]],0x86796a,kind);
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
      curb(previous[0],next[0],19.5,20);
      curb(previous[68],next[68],18);
      previous=next;
    }
  }
  await pause();
  // Tapered wood and split branches carry the sprays. All trunks, ground
  // cover and leaf clusters still share the original single tree draw.
  const colors=[
    [0x598048,0x799346,0x667b35,0x547340,0x8b9b48], // large plane trees
    [0x375e39,0x315935,0x446331,0x4e6e34,0x395b39], // waterside evergreens
    [0x8ea53c,0x7d9b3c,0x659035,0x91aa45,0x779343]  // narrower avenue
  ];
  function branch(x,y,z,u,v,w,r,tip){
    const dx=u-x,dy=v-y,dz=w-z;
    const span=Math.sqrt(dx*dx+dy*dy+dz*dz);
    const proj=Math.hypot(dx,dz)||1;
    const ax=dz/proj,az=-dx/proj;
    const bx=-az*dy/span,by=(az*dx-ax*dz)/span,bz=ax*dy/span;
    const foot=[],end=[];
    for(let i=0;i<3;i++){
      const c=Math.cos(i*TAU/3),s=Math.sin(i*TAU/3);
      const a=ax*c+bx*s,b=by*s,d=az*c+bz*s;
      foot.push([x+r*a,y+r*b,z+r*d]);end.push([u+tip*a,v+tip*b,w+tip*d]);
    }
    for(let i=0;i<3;i++){
      const j=(i+1)%3;
      trees.face([foot[i],foot[j],end[j],end[i]],i===0?0x655140:0x493e30);
    }
  }
  function tree(x,z,h,r,type=0){
    const y=ground(x,z)+.54,turn=rand()*TAU;
    const color=colors[type][Math.floor(rand()*5)],kind=[5,9,15][type];
    view.stem(x,y,z,h);
    const x0=x+.28*Math.cos(turn),z0=z+.33*Math.sin(turn);
    const fork=y+h*(type===1?.29:.38),trunk=type===2?.155:.25;
    branch(x,y-.57,z,x0,fork,z0,trunk*1.34,trunk*.82);
    branch(x0,fork-.09,z0,x+.47,y+h*.87,z+.37,trunk*.85,.052);
    stain(x,z,r*.92,r*.94,.72,1);
    if(x< -258)stain(x,z,1.82,1.71,1.68,2);
    else{
      // Flush metal grilles in the shopping street, cut to the grade.
      const corner=(u,v,h)=>[x+u,floorAt(x+u,z+v)+h,z+v];
      const r=1.13;
      trees.face([corner(-r,-r,.04),corner(r,-r,.04),corner(r,r,.04),corner(-r,r,.04)],0x736450,-1);
    }
    for(let j=0;j<6;j++){
      const a=turn+j*2.4+.39*rand(),extent=r*(.43+rand()*.34);
      const u=x0+extent*Math.cos(a),w=z0+extent*Math.sin(a);
      const band=type===2?.535+.063*j:.55+.049*j;
      const v=y+h*(band+.096*rand());
      const rad=r*(.57+rand()*.28);
      branch(x0,fork-.08,z0,u,v,w,trunk*.62,.045);
      trees.spray(u,v,w,rad,rad*(type===2?1.51:1.03),color,kind);
      view.leaf(u,v,w,rad,rad,color);
      // A thinner outer fringe breaks both the silhouette and the shade.
      const dx=.47*rad*Math.sin(a),dz=.47*rad*Math.cos(a);
      trees.spray(u+dx,v-.23*rad,w+dz,rad*.69,rad*.72,color,kind);
      stain(u+(v-y)*.84,w+(v-y)*.46,rad*1.45,rad*1.24,.54);
    }
    trees.spray(x+.48,y+h*.885,z+.24,r*.78,r*(type===2?1.13:.78),color,kind);
    view.leaf(x+.48,y+h*.885,z+.24,r*.78,r*.78,color);
    stain(x+h*.54,z+h*.32,r*1.28,r*1.26,.58);
  }
  function shrub(x,z,rad,color){
    const y=ground(x,z)+.54;
    stain(x,z,rad*1.55,rad*1.47,.86,1);
    if(x< -184)view.leaf(x,y+rad*.38,z,rad,rad*.67,color);
    stain(x,z,rad*1.32,rad*1.25,1.56,2);
    for(let j=0;j<(rad<1.46?2:3);j++){
      const a=rand()*TAU;
      trees.spray(x+.39*rad*Math.cos(a),y+rad*(.33+rand()*.29),z+.38*rad*Math.sin(a),
        rad*(.69+.28*rand()),rad*(.48+.28*rand()),color,9);
    }
  }
  function lamp(x,z){
    const y=ground(x,z);
    view.lamp(x,y+4.94,z);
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
      if(x< -174||x> -105&&side===1)tree(x,z,8.3+rand()*4.1,2.77+rand()*.91,2);
      if(x< -174||x> -104)lamp(x-4.7,z-side*2.52);
    }
  }
  for(let j=0;j<12;j++){
    const x=29+6*j;tree(x,rand()>.5?11:-11.5,7,2.7);
  }
  for(let i=0;i<8;i++)lamp(29+i*10,-10);
  // The bank in the reference has a deep green lower edge, taller
  // deciduous rows behind it and much narrower crowns in the avenue.
  // Leave the opening to the water and the two cross paths unobstructed.
  for(let row=0;row<3;row++){
    const distance=[12,31,45][row],interval=[8.4,10.8,10.2][row];
    for(let t=-143+row*2;t<144;t+=interval){
      const z=t+rand()*2.75;
      if(Math.abs(z-11)<(row===0?21:25))continue;
      const path=(z+.58*(shore(z)+distance+1.5))/43;
      if(Math.abs(path-Math.round(path))<.055)continue;
      const x=shore(z)+distance+rand()*3.1;
      // The grey roof follows the southern diagonal. Keep its eaves clear.
      if(z>28&&x>shore(z)+26||z>34&&z<53&&x>shore(z)+17)continue;
      if(z< -54&&z> -105&&x> -286)continue;
      if(!row)tree(x,z,8.4+rand()*4.4,4.25+rand()*1.48,1);
      else tree(x,z,12.8+rand()*5.9,5.45+rand()*1.97,rand()<.12?1:0);
    }
  }
  // Groups of shrubs, low tea hedges and grasses. Keep the rail walk,
  // seats, the lamps and the central viewing axis free of vegetation.
  for(const dist of [11.8,17.8,30,41.5,48.7]){
    for(let z=-144;z<140;z+=1.28+rand()*1.85){
      const x=shore(z)+dist+.88*Math.sin(z*.19)+rand()*.69;
      if(Math.abs(z-11)<24+rand()*7||z>28&&dist>23||z< -54&&z> -105&&x> -286)continue;
      if(Math.abs((z+.58*x)/43-Math.round((z+.58*x)/43))<.084)continue;
      const m=Math.sin(.087*z+dist);
      shrub(x,z,(dist<13?1.05:1.29)*(.73+rand()*.83),
        m>.45?0x748739:m<-.59?0x485a2a:0x446b38);
    }
  }
  // Low border in the narrow strip between the roofline and the cycle path.
  for(let z=48;z<138;z+=1.85){
    const x=shore(z)+31.2+Math.sin(z*.23);
    if(Math.abs((z+.58*x)/43-Math.round((z+.58*x)/43))<.09)continue;
    shrub(x,z,.97+rand()*.9,rand()<.25?0x807437:0x527538);
    if(Math.sin(z*.23)>.33)shrub(x+3.45,z,1.32,0x415639);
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
      // Timber seating runs parallel to the rail, outside the through path.
      const x=a+6.87;
      const plank=(u,d,h,t,color)=>beam(x-.8+u,z-1.34,x+.8+u,z+1.34,h,h+t,color,d);
      for(const side of [-1,1]){
        const z1=z+side*1.09,x1=x+side*.65,y=floorAt(x1,z1);
        box(b,x1,z1,.42,.47,y-.11,y+.47,0x52514a);
      }
      for(let i=0;i<4;i++)plank(-.32+.218*i,.152,.46,.075,0x9f714b);
      for(let i=0;i<3;i++)plank(.497,.096,.615+.151*i,.125,0x946345);
      for(const side of [-1,1]){
        const zz=z+side*1.18,xx=x+side*.7+.46,y=floorAt(xx,zz);
        box(b,xx,zz,.076,.09,y+.32,y+1.02,0x574634);
      }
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
  function inView(offset,z=0){
    center.set(X+offset,.033,Z+z).project(kit.camera);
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
    // At foot level the whole frame can fall between two sample points.
    // Keep the rail walkers active when the viewer is beside the path.
    const z=(pos.z-Z)*1000;
    const byWater=Math.abs(z)<155&&Math.abs((pos.x-X)*1000-shore(z))<60;
    if(!byWater&&!inView(0)&&!inView(-.155)&&!inView(-.30)&&!inView(-.362,-.08)&&!inView(-.248,.1)){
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
      if(x< -288||x>65||z< -130||z>90)continue;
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

// Keep the existing scene live while we build off-scene. Each expensive
// stage yields for input before we install the complete block atomically.
const pause=()=>globalThis.scheduler?.yield?.()||new Promise(resolve=>setTimeout(resolve,0));
export async function install(kit){
  const {camera,layers,sky,fly,focus}=kit;
  const ground=(x,z)=>floorAt(x,z)-.54;
  const initial=focus?kit.controls.target.clone():null;
  const view=bankAtlas();
  const b=batch(view),road=batch(),trees=batch();
  const letters=signs(layers);
  await pause();
  architecture(b,letters);
  await pause();
  const shade=shadowMap();
  await street(road,trees,ground,shade.stain,view);
  await pause();
  const Texture=letters?.constructor||layers.Terrain.getObjectByName('DSM_Terrain_1_8x')?.material.uniforms?.survey?.value?.constructor;
  if(!Texture)throw Error('No texture class in the atlas renderer');
  const uniforms={plaques:{value:letters},planting:{value:shade.finish(Texture)},treeLayer:{value:1},
    night:{value:0},snow:sky.snowAmount,autumn:{value:0},spring:{value:0}};
  const material=new kit.Material({name:'Hubin_Street',side:2,uniforms,vertexShader:vs,fragmentShader:fs});
  const leaves=new kit.Material({name:'Hubin_Planting',side:2,vertexShader:branchVS,fragmentShader:branchFS,
    uniforms:{sprays:{value:leafMap(Texture)},night:uniforms.night,snow:uniforms.snow,
      autumn:uniforms.autumn,spring:uniforms.spring}});
  await pause();
  const water=await lakeside(kit,uniforms,view,Texture);
  await pause();
  const motion=traffic(kit,ground,uniforms.night);
  const additions=[[layers.Buildings,b.finish('Hubin_Galleries',kit,material)],
    [layers.Roads,road.finish('Hubin_Promenade',kit,material)],
    [layers.Water,water.mesh],
    [layers.Roads,motion.walkers],[layers.Roads,motion.vehicles],
    [layers.Trees,trees.finish('Hubin_Plane_Trees',kit,leaves)]];
  await pause();
  replaceBlocks(layers);
  gradeStreets(layers);
  softenBackground(kit,leaves.uniforms.sprays);
  for(const [layer,mesh] of additions)layer.add(mesh);
  // Keep far-bank photo labels out of the explicit street preview. A pan,
  // zoom, reset or view change returns the ordinary guide immediately.
  if(focus&&initial.distanceToSquared(kit.controls.target)<.001){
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
    if(opt.get('foliage')==='autumn')
      document.querySelector('[data-wl-season-quick="autumn"]')?.click();
    if(['7','8','9'].includes(opt.get('shore')))kit.controls.minDistance=Math.min(kit.controls.minDistance,.05);
    if(opt.get('shore')==='7')
      fly(vec(-415,30,35),vec(-364,21,17),1300);
    else if(opt.get('shore')==='8')
      fly(vec(-423,30,-65),vec(-380,21,-32),1300);
    else if(opt.get('shore')==='9')
      fly(vec(-421,31,-71),vec(-369,23,-63),1300);
    else if(opt.get('shore')==='4')
      fly(vec(-389,62,-54),vec(-306,31,-44),1300);
    else if(opt.get('shore')==='5')
      fly(vec(-278,33,17),vec(-225,28,7),1300);
    else if(opt.get('shore')==='6')
      fly(vec(-368,43,-49),vec(-323,29,-90),1300);
    else if(opt.get('shore')==='1')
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
    uniforms.treeLayer.value=layers.Trees.visible?1:0;
    const {season,lighting}=document.documentElement.dataset;
    uniforms.night.value=sky.mobileNight?.value??(lighting==='night'?1:Math.max(0,Math.min(1,-sky.rayEnvironment.direction.y*7)));
    uniforms.autumn.value=season==='autumn'?1:0;
    uniforms.spring.value=season==='spring'?1:0;
    water.update();
  }
  update();
  return update;
}

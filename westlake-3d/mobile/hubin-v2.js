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
    ink=mix(ink,vec3(.72,.8,.8),snow*.43);
  }
  if (panel.z==4.) ink=mix(ink,vec3(.89,.92,.925),snow*.84);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fs=`
varying vec3 ink;
varying vec3 p;
uniform float night;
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
    // Fade the three connecting streets gradually into the atlas road mask.
    float fade=max(smoothstep(88.,116.,x),smoothstep(103.,141.,b));
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    if(fade>noise)discard;
  }else if(k==7.){
    dark=ink*1.33;
  }else if(k==8.){
    dark=ink*.48+vec3(.24,.116,.11);
  }else if(k==9.){
    dark=ink*vec3(.29,.27,.22);
  }
  gl_FragColor=vec4(mix(day,dark,night),1.);
}`;

// Keep one indexed batch per layer. UVs measure facade bays or street metres.
function batch(){
  const points=[],paint=[],panels=[],indices=[];
  function face(corners,color,kind=0,span=1,levels=1,start=0){
    const n=points.length/3;
    let r=((color>>>16)&255)/255,g=((color>>>8)&255)/255,b=(color&255)/255;
    const [a,c]=corners;
    const dx=c[0]-a[0],dz=c[2]-a[2];
    const shade=kind===3||kind===7||kind===6?1:kind===4?.99: .84+.14*(dx-.6*dz)/(Math.hypot(dx,dz)||1);
    for(let i=0;i<corners.length;i++){
      const v=corners[i];
      points.push(X+.001*v[0],.001*v[1],Z+.001*v[2]);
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
  return {face,finish};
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
function architecture(b){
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
  // A block. Raised paired glass volumes with inset stone portal, and the
  // elevated crossing spanning the north-south pedestrian lane.
  const A=[[-219,40],[-209,28],[-136,26],[-128,132],[-169,132]];
  plinth(A,35,42);
  solid(b,A,42,55.5,0x735f50,slate,1,3,4);
  roof(-160,70,42,68,55.5,6);
  for(let j=0;j<2;j++){
    const x=-164+j*20;
    const ring=round(x,44+j*2,20.25,35,1.25);
    solid(b,ring,36,71+j*1.4,0x536c77,zinc,1,9,2.2);
    solid(b,ring,71+j*1.4,71.6+j*1.4,slate,0xb3b6ae);
    for(let k=-4;k<=4;k++)box(b,x+k*2.1,26.4+j*2,.2,.45,36,71,0x44505b);
  }
  box(b,-152,24,15,9,36,54.6,pearl);
  box(b,-152,19.35,10,.7,35.8,47,shop,slate,2,2);
  box(b,-152,18.64,11,2.6,42.6,43,light,bronze,7);
  box(b,-119,39,28,8,45.5,52,glass,zinc,1);
  box(b,-119,34.72,28,.6,46,51.6,0xffdeb3,0xeeeae2,7);
  box(b,-119,34.39,20,.26,47.79,48.1,0x9b4932);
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
  // Low north-west pavilions, light box, internal tile roofs.
  function store(x,z,w,d,base,top,color){
    const ring=round(x,z,w,d);
    plinth(ring,base,base+5.3);
    solid(b,ring,base+5.3,top,color,zinc,8);
    for(const y of [base+5.3,top-.73])solid(b,round(x,z,w+.54,d+.54),y,y+.5,light,0,7);
    roof(x,z,w-5,d-5,top,2);
  }
  store(-34,-30,23,22,34,50,0xba9383);
  box(b,-34,-18.84,20,.48,40,48.4,0x816965,slate,1,2);
  store(-94,-29,25,22,34,49,limestone);
  box(b,-63,-26,34,29,30,47.6,0xb7c9c3,pearl,2,1);
  for(let j=-5;j<=5;j++)box(b,-63+j*3.08,-11.36,.22,.45,31,47.5,0xc8ccc0);
  box(b,-63,-11.6,35,.8,47.2,47.8,0xfde8c5,pearl,7);
  for(const [x,z,w,d,h] of [[-95,-54,23,19,49],[-36,-56,41,19,51],[-35,-110,18,88,51],[-78,-115,52,80,45]]){
    box(b,x,z,w,d,26,h,0xbeac96,0x656666,1,4);
    for(let i=0;i<Math.floor(d/13);i++){
      const k=z-d/2+7+13*i;
      b.face([[x-w/2,h,k-6],[x+w/2,h,k-6],[x+w/2-2,h+3,k],[x-w/2+2,h+3,k]],0x526068,4);
      b.face([[x-w/2+2,h+3,k],[x+w/2-2,h+3,k],[x+w/2,h,k+6],[x-w/2,h,k+6]],0x465059,4);
    }
  }
  // Long hotel frontage and the curved block towards the lake.
  const hotel=round(-168,-82,52,134,3);
  plinth(hotel,40,47);
  solid(b,hotel,47,73,0xbe9f89,0x8c847b,1,7,4.3);
  for(let j=0;j<8;j++)solid(b,hotel,47+j*3.75,47.44+j*3.75,0xcdad98,0,8);
  for(let i=0;i<17;i++){
    box(b,-141.74,-24-i*7.35,.75,.72,45,73,0xb8856c);
    box(b,-141.95,-24-i*7.35,.65,1.8,42,47,limestone);
  }
  box(b,-168,-14.71,48,.56,48,48.77,light,bronze,7);
  roof(-168,-82,45,118,73.69,5);
  const arc=[[-304,-126],[-265,-144],[-228,-134],[-203,-115],[-192,-75],[-205,-35],[-233,-10],[-254,-40],[-276,-80]];
  solid(b,arc,21,66,0xbca996,0xb9b7af,1,8,3.6);
  for(const y of [43,58,66])solid(b,arc,y,y+.63,pearl,0,8);
  solid(b,circle(-252,-85,20,20),66,67,zinc,glass,1);
}
function street(b,trees,ground){
  let seed=65413;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function terrace(x1,x2,z1,z2,type=6){
    const dx=Math.ceil((x2-x1)/4),dz=Math.ceil((z2-z1)/4);
    function point(i,j){
      let x=x1+(x2-x1)*i/dx,z=z1+(z2-z1)*j/dz;
      return [x,ground(x,z)+.54,z];
    }
    for(let i=0;i<dx;i++)for(let j=0;j<dz;j++){
      b.face([point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],0xc0b5a1,type);
    }
  }
  terrace(-23,24,-150,142);
  terrace(24,118,-13.5,12);
  terrace(-109,-23,-13,24);
  terrace(-196,-109,-10,25);
  terrace(-284,-196,-5,20);
  terrace(-136,-109,-119,-10);
  terrace(-128,-109,25,120);
  // Pavement lighting, planted beds and the double line of plane trees.
  function tree(x,z,h=8,r=3.6,evergreen=false){
    const y=ground(x,z);
    const crown=evergreen?0x487657:[0x619155,0x8aa650,0x649745,0x568758][Math.floor(rand()*4)];
    solid(trees,circle(x,z,.21,4),y-.6,y+h*.71,0x624834);
    for(let j=0;j<3;j++){
      const a=j*2.094+rand()*.42,rad=r*(.68+.24*rand());
      const u=x+r*.42*Math.cos(a),v=z+r*.42*Math.sin(a),mid=y+h*(.61+.23*rand());
      const ring=circle(u,v,rad,6).map(([xx,zz])=>[xx,mid+(rand()-.5)*rad*.56,zz]);
      for(let i=0;i<6;i++){
        const m=ring[i],n=ring[(i+1)%6];
        trees.face([m,n,[u,mid+rad*(.98+rand()*.17),v]],crown,evergreen?9:5);
        trees.face([n,m,[u,mid-rad*.87,v]],0x3a6846,evergreen?9:5);
      }
    }
  }
  function lamp(x,z){
    const y=ground(x,z);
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
    if(i<20){
      const x=-280+i*12;
      if(Math.abs(x+118)>10){
        if(x< -164||x> -103)tree(x,17-x*.028,7+rand()*2.4,3+rand());
        if(x< -155)tree(x,-4-x*.028,7.8,3.5);
        lamp(x,13-x*.028);lamp(x,-6.5-x*.028);
      }
    }
  }
  for(let j=0;j<15;j++){
    const x=29+6*j;tree(x,rand()>.5?11:-11.5,7,2.7);
  }
  for(let i=0;i<37;i++){
    const z=-174+i*9.6;
    if(Math.abs(z-9)>9){
      const x=-270+z*.124;
      tree(x,z,11+rand()*3,5+rand());
      tree(x+14,z+1,11+rand()*3,5);
      tree(x-14,z,8+rand()*2,4.6,true);
      if(i%2)lamp(x-6,z);
    }
  }
  for(let i=0;i<8;i++)lamp(29+i*10,-10);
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
  geo.boundingSphere.center.set(X-.06,.04,Z);
  geo.boundingSphere.radius=.25;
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
      if(a.walk){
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
    center.set(X,.04,Z).project(cam);
    if(center.z>1||center.z< -1||
        Math.abs(center.x)>1.55||Math.abs(center.y)>1.55){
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
    const centers=[[-79,-116],[-42,-101],[-235,-90],[-173,-81],[52,-79],[-259,-77],[6,-64],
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
    return (x> -112&&x< -17&&z> -169&&z< -6)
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
  const {camera,controls,layers,height,sky,fly,focus}=kit;
  const ground=(x,z)=>height(X+x*.001,Z+z*.001)*1000;
  const b=batch(),road=batch(),trees=batch();
  architecture(b);
  // Desktop has a separate raised road mesh. Follow its surface.
  const surface=sky.mobileNight?ground:(x,z)=>ground(x,z)+1.32;
  street(road,trees,surface);
  const uniforms={night:{value:0},snow:sky.snowAmount,autumn:{value:0},spring:{value:0}};
  const material=new kit.Material({name:'Hubin_Street',side:2,uniforms,vertexShader:vs,fragmentShader:fs});
  const motion=traffic(kit,surface,uniforms.night);
  const additions=[[layers.Buildings,b.finish('Hubin_Galleries',kit,material)],
    [layers.Roads,road.finish('Hubin_Promenade',kit,material)],
    [layers.Roads,motion.walkers],[layers.Roads,motion.vehicles],
    [layers.Trees,trees.finish('Hubin_Plane_Trees',kit,material)]];
  replaceBlocks(layers);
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
    if(new URLSearchParams(location.search).get('crossing')==='1')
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

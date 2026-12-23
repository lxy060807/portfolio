// Build the single, continuous mobile terrain from the three DEM extents.
// The WebP is an unlabelled material mask (water, vegetation, streets), not a map image.
// Run with Node + sharp from this directory.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const json = name => JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', name+'.json')));
const core = json('westlake'), ring = json('westlake-context-8236bad539'), far = json('westlake-horizon-ad3324f765');
const clamp = (x,lo,hi) => Math.max(lo, Math.min(hi,x));
const R = 217, side = 20, W = 1472, edge = 96, C = 384;
const ext = far.bounds, near = ring.bbox;
const [x0,y0,x1,y1] = ext;
const [left,bottom,right,top] = near;
const project = ([a,b,c,d]) => [(a-120.142)*96.16,(30.248-d)*111.32,(c-120.142)*96.16,(30.248-b)*111.32];
const mapAxis = (v,a,b,c,d,w,e) => v<b ? e*(v-a)/(b-a) :
  v>c ? w-e+e*(v-c)/(d-c) : e+(w-2*e)*(v-b)/(c-b);
const tex = ([x,y]) => [mapAxis(x,x0,left,right,x1,W,edge),mapAxis(-y,-y1,-top,-bottom,-y0,W,edge)];

const grid = (i,a,b,c,d) => i<side ? a+(b-a)*i/side : i>R-1-side ?
  d-(d-c)*(R-1-i)/side : b+(c-b)*(i-side)/(R-1-2*side);
const unpack = encoded => {
  const p = ext.slice(0,2).map(n=>Math.round(n*1e6)), list=[];
  let v=0, shift=0, axis=0;
  for (const byte of Buffer.from(encoded,'base64')) {
    v|=(byte&127)<<shift;
    if (byte&128) {shift+=7; continue;}
    p[axis]+=(v>>>1)^-(v&1);
    if(axis) list.push([p[0]/1e6,p[1]/1e6]);
    axis^=1; v=shift=0;
  }
  return list;
};
function sample(data,cols,rows,[a,b,c,d],x,y) {
  const i=clamp((x-a)/(c-a)*(cols-1),0,cols-1.00001), j=clamp((d-y)/(d-b)*(rows-1),0,rows-1.00001);
  const k=Math.floor(i)+Math.floor(j)*cols, u=i%1, v=j%1;
  return (1-v)*((1-u)*data[k]+u*data[k+1])+v*((1-u)*data[k+cols]+u*data[k+cols+1]);
}
const N=ring.grid+ring.padding*2, elevations=[];
let offset=0;
for(let j=0;j<N;j++) for(let i=0;i<N;i++){
  const u=i-ring.padding, v=j-ring.padding;
  elevations.push(u<0||v<0||u>=core.size||v>=core.size ? ring.elevationDm[offset++]/10 : core.elev[u+v*core.size]);
}
function height(x,y) {
  const w=clamp(Math.min(x-left,right-x,y-bottom,top-y)*380,0,1);
  let local=4*sample(elevations,N,N,near,x,y);
  for(const [a,b] of [[.0004,0],[-.0004,0],[0,.0004],[0,-.0004]]) local+=sample(elevations,N,N,near,x+a,y+b);
  return (1-w)*sample(far.elevations,far.columns,far.rows,ext,x,y)+w*local/8;
}
const line = list => 'M'+list.map(p=>tex(p).map(q=>Math.round(q*10)/10).join(',')).join(' ');
const layer = (d,style) => '<path d="'+d+'" '+style+'/>';
const polygon = (rings,color) => layer(rings.map(poly=>line(poly)+'Z').join(''),'fill="'+color+'" fill-rule="evenodd"');
const roads = [...ring.roads,...core.roads].filter(x=>!x.tunnel);
const major = /primary|secondary|trunk|motorway/;
const distant = far.roads.map(a=>({kind:a[0], c:unpack(a[2])}));
const highway = (features,width,color) => layer(features.map(a=>line(a.c)).join(''),'fill="none" stroke="'+color+'" stroke-width="'+width+'"');
const svg = content => Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+W+'">'+content+'</svg>');
const water = far.water.map(body=>polygon(body.map(unpack),'#080808')).join('')+
  polygon(core.water.map(r=>r.c),'#080808') + polygon(ring.water.map(r=>r.c),'#080808');
const terrain = '<rect width="100%" height="100%" fill="#989898"/>'+layer(
  [...ring.woodland,...core.green].map(p=>line(p)+'Z').join(''),'fill="#606060"');
const streets = highway(distant,.8,'#bcbcbc')+
  highway(roads.filter(r=>!major.test(r.kind)),1,'#bcbcbc')+
  highway(roads.filter(r=>major.test(r.kind)),2.4,'#d0d0d0')+
  highway(roads.filter(r=>/苏堤|白堤|杨公堤/.test(r.name)||r.bridge),3.4,'#ffffff');
async function generate(){
  const mask = await sharp(svg(terrain+water)).greyscale().raw().toBuffer();
  const wet = (u,v) => mask[clamp(Math.round(v),0,W-1)*W+clamp(Math.round(u),0,W-1)]<52;
  const header = Float32Array.of(R,side,edge/W,C,...project(ext),...project(near),roads.length+distant.length);
  const field = Buffer.alloc(R*R);
  for(let j=0;j<R;j++) for(let i=0;i<R;i++) {
    const x=grid(i,x0,left,right,x1), y=grid(j,y1,top,bottom,y0);
    const h=height(x,y);
    field[i+j*R] = wet(...tex([x,y])) ? 0 : 1+Math.round(10*Math.sqrt(Math.max(0,h-7.5)));
  }
  const lake = Buffer.alloc(C*C/8);
  for(let j=0;j<C;j++) for(let i=0;i<C;i++){
    if(wet(edge+(W-2*edge)*(i+.5)/C,edge+(W-2*edge)*(j+.5)/C)) lake[(i+j*C)>>3]|=1<<(i&7);
  }
  const bin = Buffer.concat([Buffer.from(header.buffer),field,lake]);
  fs.writeFileSync(path.join(__dirname,'ground-v1.bin'),bin);
  const webp = await sharp(svg(terrain+water+streets)).webp({quality:24,effort:6}).toBuffer();
  fs.writeFileSync(path.join(__dirname,'ground-v1.webp'),webp);
  console.log('DEM gzip',require('node:zlib').gzipSync(bin).length,'mask',webp.length);
}
generate().catch(error=>{console.error(error);process.exitCode=1;});

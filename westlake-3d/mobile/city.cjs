// Rebuild with node mobile/city.cjs from westlake-3d. All units here are metres.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const read = file => JSON.parse(fs.readFileSync(file));
const heights = read('building-height-estimates-7d752a9403.json');
const packets = [];
const project = ([lon,lat]) => [(lon - 120.142) * 96160, (30.248 - lat) * 111320];

// Fit the minimum-area oriented rectangle to each outline, shrinking irregular
// footprints by their occupancy to prevent filling adjacent streets. Retain
// source heights and the original satellite or short-side fallback.
function building(ring, metres, distant = false) {
  const p = ring.map(project);
  let best = Infinity, area = 0, box;
  for (let i=1; i<p.length; i++) {
    const [a,b] = p[i-1], [u,v] = p[i];
    area += (a*v - b*u)*.5;
    const size = Math.hypot(u-a,v-b);
    if (!size) continue;
    const c=(u-a)/size, s=(v-b)/size;
    let left=Infinity, right=-Infinity, top=Infinity, bottom=-Infinity;
    for (const [x,z] of p) {
      const X=c*x+s*z, Z=c*z-s*x;
      left=Math.min(left,X); right=Math.max(right,X);
      top=Math.min(top,Z); bottom=Math.max(bottom,Z);
    }
    const w=right-left, d=bottom-top;
    if (w*d >= best) continue;
    best=w*d;
    const x=(left+right)*.5, z=(top+bottom)*.5;
    box={ x:c*x-s*z, z:s*x+c*z, a:Math.atan2(s,c)+(w<d?Math.PI/2:0), w:Math.max(w,d), d:Math.min(w,d) };
  }
  if (!box || best<=0) return;
  const {x,z,a,w,d}=box;
  const factor=Math.max(.45,Math.min(1,Math.sqrt(Math.abs(area)/best)));
  const span=t=>Math.max(1,Math.min(255,Math.round(t<=190?t:190+(t-190)/4)));
  const height=metres || (distant ? Math.min(27,Math.max(6,Math.hypot(w,d)*.18)) : Math.min(12.5,3.2 + d*.19));
  packets.push([Math.round(x*2), Math.round(z*2), span(w*factor), span(d*factor),
    Math.round(a*256/Math.PI)&255, Math.max(1,Math.min(700,Math.round(height*2)))]);
}

for (const [key,file] of [['core','building-footprints.json'], ['context','context-building-footprints-e787047efe.json']]) {
  const {buildings} = read(file);
  const profile = heights[key].halfMetres;
  assert.equal(buildings.length,profile.length);
  buildings.forEach(({c,h,levels},i) => building(c,h||levels*3||profile[i]*.5));
}
const localCount=packets.length;
const horizon=read('westlake-horizon-ad3324f765.json');
for (const encoded of horizon.buildings) {
  const coords=horizon.bounds.slice(0,2).map(n=>Math.round(n*1e6));
  const ring=[];
  let axis=0, code=0, bits=0;
  for (const byte of Buffer.from(encoded,'base64')) {
    code|=(byte&127)<<bits;
    if (byte&128) { bits+=7; continue; }
    coords[axis]+=(code>>>1)^-(code&1);
    if (axis) ring.push([coords[0]/1e6,coords[1]/1e6]);
    axis^=1;
    code=bits=0;
  }
  building(ring,0,true);
}

// Keep one real crown from every occupied 30 m square. The nibble-like
// local offsets preserve shoreline and island placement to within 4 metres.
const n=352, side=30, cells=Buffer.alloc(n*n), radii=Buffer.alloc(n*n);
for (const file of ['groves-v1.bin','groves-rim.bin']) {
  const src=fs.readFileSync('nature/'+file);
  let at=24;
  for (let k=0;k<src.readUInt32LE(16);k++) {
    const count=src.readUInt32LE(at);
    at+=28;
    for (let j=0;j<count;j++,at+=8) {
      const x=(src.readUInt16LE(at)-32768)*.25/side+n/2;
      const z=(src.readUInt16LE(at+4)-32768)*.25/side+n/2;
      assert(x>=0&&x<n&&z>=0&&z<n);
      const index=Math.floor(z)*n+Math.floor(x);
      const r=src.readUInt16LE(at+6)&63;
      if (r<=radii[index]) continue;
      radii[index]=r;
      cells[index]=1+((x*4)&3)+4*((z*4)&3);
    }
  }
  assert.equal(at,src.length);
}
const crowns=cells.reduce((s,v)=>s+(v>0),0);

// Sort by northing, delta encode half-metre coordinates. Store each field
// in a separate column so HTTP compression sees repeated sizes and headings.
packets.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
const count=packets.length;
const header=Buffer.alloc(16), body=Buffer.alloc(count*9);
header.writeUInt32LE(count);
header.writeUInt32LE(crowns,4);
header.writeUInt16LE(n,8);
header.writeUInt16LE(side,10);
header.writeUInt32LE(localCount,12);
let prev=0;
packets.forEach(([x,z,w,d,yaw,h],i)=>{
  body.writeInt16LE(x,i*2);
  body.writeUInt16LE((z-prev)&65535,(count+i)*2); prev=z;
  body.writeUInt16LE(h,(2*count+i)*2);
  body[count*6+i]=w; body[count*7+i]=d; body[count*8+i]=yaw;
});
const data=Buffer.concat([header,body,cells]);
const zipped=b=>require('node:zlib').gzipSync(b).length;
console.log({count,localCount,crowns,city:zipped(body),forest:zipped(cells),gzip:zipped(data)});
fs.writeFileSync('mobile/city-v1.bin',data);

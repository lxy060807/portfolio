// Collapse sub-pixel details in the original custom West Lake meshes at build
// time. Run from westlake-3d with node mobile/sites.cjs (Node 24+).
const fs = require('node:fs');
const zlib = require('node:zlib');
const m = require('../map-ZM2ANRP6.js');
const roads = JSON.parse(fs.readFileSync('westlake.json')).roads;
const locations = {...m.w,...m.u};
const level = () => .024;
const models = {
  ...m.F(m.b,level,roads), ...m.E(m.b,level,{}), ...m.D(roads,m.b,level)
};
const palette = new Map(), blocks = [];
const u8 = v => Math.min(255, Math.max(0, Math.round(v)));
function tint(g,i) {
  const c = g.attributes.color.array;
  const rgb = [0,1,2].map(j=>u8(255*Math.pow(c[i*3+j],1/2.2)) & 248);
  const glow = u8(g.attributes.landmarkGlow.array[i]*64);
  const key = [...rgb,glow].join();
  if (!palette.has(key)) palette.set(key,palette.size);
  return palette.get(key);
}
function cluster(g,step) {
  const positions = g.attributes.position.array, map = new Map();
  const refs=[], vertices=[], faces=[], seen=new Set();
  for (let i=0;i<positions.length;i+=3) {
    const x=positions[i]*1000, y=positions[i+1]*1000, z=positions[i+2]*1000;
    // Keep finer vertical resolution to preserve distinct eaves and storeys.
    const cell=Math.round(x/step)+1024*(Math.round(z/step)+1024*Math.round(1.44*y/step));
    let id=map.get(cell);
    if (id===undefined) {
      map.set(cell,id=vertices.length);
      vertices.push([0,0,0,0]);
    }
    const p=vertices[id];
    p[0]+=x; p[1]+=y; p[2]+=z; p[3]++;
    refs.push(id);
  }
  if (vertices.length>255) return;
  const indices=g.index.array;
  for(let i=0;i<indices.length;i+=3) {
    const ia=indices[i], a=refs[ia], b=refs[indices[i+1]], c=refs[indices[i+2]];
    if (a===b || b===c || c===a) continue;
    const tri=[a,b,c].sort((x,y)=>x-y);
    const key=tri[0]+256*tri[1]+65536*tri[2];
    if(seen.has(key)) continue;
    seen.add(key);
    faces.push([a,b,c,tint(g,ia)]);
  }
  return {vertices:vertices.map(([x,y,z,n])=>[x/n,y/n,z/n]), faces};
}
let triangles=0;
for(const [name,g] of Object.entries(models)) {
  const site=locations[name], [x,z]=m.b(site.c);
  const limit=name.includes('pagoda')?240:name.includes('temple')?118:87;
  let result;
  for(let step=.10;step<80;step*=1.07){
    result=cluster(g,step);
    if(result && result.vertices.length<=limit) break;
  }
  const {vertices,faces}=result;
  if(!faces.length||vertices.length>255) throw Error(name);
  const box=Buffer.alloc(24);
  box.writeFloatLE(x); box.writeFloatLE(z,4);
  box.writeUInt16LE(faces.length,8);
  box[10]=vertices.length; box[11]=site.water?1:0;
  const coords=[];
  for(let axis=0;axis<3;axis++) {
    const col=vertices.map(v=>v[axis]);
    const lo=Math.floor(100*Math.min(...col));
    const range=Math.ceil(100*Math.max(...col))-lo||1;
    box.writeInt16LE(lo,12+axis*4); box.writeUInt16LE(range,14+axis*4);
    for (const v of col) coords.push(u8((100*v-lo)*255/range));
  }
  blocks.push(box,Buffer.from(coords),Buffer.from([0,1,2,3].flatMap(k=>faces.map((f,i)=>k===3?f[k]:(f[k]-(k?f[0]:i?faces[i-1][0]:0))&255))));
  triangles+=faces.length;
}
if(palette.size>255) throw Error('Too many tints '+palette.size);
const header=Buffer.alloc(8);
header.writeUInt32LE(triangles);
header[4]=palette.size;
header[5]=Object.keys(models).length;
const data=Buffer.concat([header,Buffer.from([...palette.keys()].flatMap(v=>v.split(',').map(Number))),...blocks]);
console.log({triangles,colors:palette.size,bytes:data.length,gzip:zlib.gzipSync(data).length});
fs.writeFileSync('mobile/sites-v1.bin',data);

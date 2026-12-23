// Run with Node + sharp from the deployed westlake-3d directory.
// This is a build step only. No CDN, package runtime or service worker is required.
const fs = require('node:fs');
const sharp = require('sharp');
const assert = require('node:assert/strict');
const read = name => fs.readFileSync(name);
const json = name => JSON.parse(read(name));
const write = (name, data) => fs.writeFileSync('mobile/' + name, data);

// Preserve exact footprints including courtyards and the original order for height profiles.
// Only the IDs used by landmark substitutions need to be sent to the renderer.
const scripts = ['app-YZ7OMR73.js','map-ZM2ANRP6.js','atlas-city-worker-ZG73EHYC.js']
  .map(s=>read(s).toString()).join('\n');
const ids = new Set(scripts.match(/[a-f0-9-]{36}/gi));
function packCity(name) {
  const {buildings} = json(name);
  const extras = {}, bytes = [];
  const put = n => {
    let v = (n << 1) ^ (n >> 31);
    while (v >= 128) { bytes.push((v & 127) | 128); v >>>= 7; }
    bytes.push(v);
  };
  let x=1201400000, y=302400000;
  buildings.forEach(({c,holes,h,levels,name,id},i) => {
    if (name || h || levels || ids.has(id) || holes?.length) {
      extras[i] = [h || 0, levels || 0, name || '', ids.has(id) ? id : '', holes];
    }
    assert.deepEqual(c[0], c.at(-1));
    put(c.length-1);
    for (const [lon,lat] of c.slice(0,-1)) {
      const a=Math.round(lon*1e7), b=Math.round(lat*1e7);
      assert.equal(a/1e7,lon);
      assert.equal(b/1e7,lat);
      put(a-x); put(b-y);
      x=a; y=b;
    }
  });
  const meta=Buffer.from(JSON.stringify([buildings.length,extras]));
  const size=Buffer.alloc(4);
  size.writeUInt32LE(meta.length);
  return Buffer.concat([size,meta,Buffer.from(bytes)]);
}

function archive(name, entries) {
  const data = Object.values(entries);
  const index = Buffer.from(JSON.stringify(Object.entries(entries).map(([k,v])=>[k,v.length])));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(index.length);
  const output = Buffer.concat([size,index,...data]);
  console.log(name,output.length);
  write(name,output);
}

// On small screens keep the strongest crown in each small group of instances.
// Keep every tile, all foreground tree meshes, the canopy mask and terrain shading.
function groves(name, stride) {
  const input = read('nature/'+name);
  const header = Buffer.from(input.subarray(0,24)), blocks = [header];
  let pos=24,count=0;
  for(let i=0;i<header.readUInt32LE(16);i++){
    const size=input.readUInt32LE(pos);
    const block=Buffer.alloc(28+Math.ceil(size/stride)*8);
    input.copy(block,0,pos,pos+28);
    block.writeUInt32LE(Math.ceil(size/stride));
    pos+=28;
    for(let j=0;j<size;j+=stride){
      let best=j, radius=0;
      for(let k=j;k<Math.min(j+stride,size);k++){
        const r=input.readUInt16LE(pos+k*8+6)&63;
        if (r>radius){best=k;radius=r}
      }
      const start=28+8*(j/stride);
      input.copy(block,start,pos+best*8,pos+best*8+8);
      const packed=block.readUInt16LE(start+6);
      block.writeUInt16LE((packed&~63)|Math.min(63,Math.round((packed&63)*1.28)),start+6);
      count++;
    }
    pos+=8*size;
    blocks.push(block);
  }
  assert.equal(input.length,pos);
  header.writeUInt32LE(count,20);
  return Buffer.concat(blocks);
}

async function build(){
  archive('districts-v1.bin',{
    'building-footprints.json':packCity('building-footprints.json'),
    'context-building-footprints-e787047efe.json':packCity('context-building-footprints-e787047efe.json')
  });
  const layers=json('checkin-layers-v1.json');
  delete layers['context-building-footprints-e787047efe.json'];
  delete layers['checkin-map-detail-a919c0bf41.json'];
  write('land-v1.json',JSON.stringify(layers));
  const surfaces={};
  for(const key of ['woodland-floor-mobile-v1','weathered-rock-mobile-v1','ground-relief-v1',
    'green-canopy-mobile-v1','canopy-relief-v1','woodland-bark-v1']){
    surfaces[key+'.webp']=await sharp(read('nature/'+key+'.webp')).resize(256).webp({quality:69}).toBuffer();
  }
  archive('canopy-v1.bin',{
    'groves-v1.bin':groves('groves-v1.bin',5),
    'groves-rim.bin':groves('groves-rim.bin',7),
    'groves-mobile-v1.png':await sharp(read('nature/groves-mobile-v1.png')).resize(512).webp({quality:84}).toBuffer(),
    'crowns-v1.png':await sharp(read('nature/crowns-v1.png')).webp({quality:78,alphaQuality:85}).toBuffer(),
    ...surfaces
  });
  for (const src of ['westlake-boot-mobile','westlake-boot-map-mobile']){
    write(src+'.webp',await sharp('launch/'+src+'.webp').resize(640).webp({quality:68}).toBuffer());
  }
  // Keep the recovery path inline: even if all other requests fail it still works.
  const map=await require('./guide.cjs')();
  const source=name=>read('mobile/'+name+'.js').toString().replace(/\r\n/g,'\n').trim();
  let html=read('checkin.html').toString().replace(/\r\n/g,'\n');
  function inline(id,body){
    const start=html.indexOf('<script id="'+id+'"');
    const end=html.indexOf('</script>',start);
    assert(start!==-1&&end>start&&!body.includes('</script>'));
    html=html.slice(0,html.indexOf('>',start)+1)+body+html.slice(end);
  }
  inline('wl-guide-data',JSON.stringify(map).replaceAll('<','\\u003c'));
  inline('wl-map-assets','\n'+source('boot')+'\n');
  inline('wl-offline-guide','\n'+source('guide').replace('/* INLINE_MAP */',
    "JSON.parse(document.getElementById('wl-guide-data').textContent)")+'\n');
  fs.writeFileSync('checkin.html',html);
  for(const file of ['app-YZ7OMR73.js','atlas-city-worker-ZG73EHYC.js']){
    const js=read(file).toString().replace(/\r\n/g,'\n');
    const start=js.lastIndexOf('// Read the binary footprints');
    assert(start>0);
    fs.writeFileSync(file,js.slice(0,start)+source('districts')+'\n');
  }
}
build().catch(e=>{console.error(e);process.exitCode=1});

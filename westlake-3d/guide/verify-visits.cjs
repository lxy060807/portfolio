// Run with Node 22+. No map, network, current month or device clock needed.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=file=>fs.readFileSync(require('node:path').join(__dirname,file),'utf8');
const sandbox=vm.createContext({window:{},Date:class extends Date{
  // Hangzhou has already crossed into January, even on a UTC device.
  static now(){return Date.parse('2026-12-31T16:30:00Z')}
}});
vm.runInContext(read('library.js').replace('/* GUIDE_CATALOG */ null',()=>read('catalog.json')),sandbox);
vm.runInContext(read('visits.js'),sandbox);
const book=sandbox.window.wlPhotoGuide,v=book.visits;
const photos=book.places.flatMap(p=>p.items.map(item=>({item,p})));
const byN=n=>photos.find(x=>x.item.n===n).item;
const fits=(n,date)=>v.contains(v.of(byN(n)),date);
const tally={};
assert.equal(v.current(),0);
assert.equal(v.localTip(null),null);
assert.equal(v.localTip(23),null);
assert.equal(v.localTip(30),null);
assert.match(v.localTip(24).title,/满觉陇/);
assert.match(v.localTip(29).url,/^https:/);
assert(v.words(byN(71)).includes('雨中荷花')&&v.words(byN(13)).includes('雨后竹林'));
assert.equal(v.label(0),'1月上旬');
assert.equal(v.label(35),'12月下旬');
assert.equal(v.valid(null),false);
assert.equal(photos.length,new Set(photos.map(x=>x.item.n)).size);
const swatches=JSON.parse(read('scene-index-v1.json'));
assert.equal(Object.keys(swatches).length,photos.length);
for(const {item} of photos){
  const before=JSON.stringify(item);
  const info=v.of(item);
  tally[info.kind]=(tally[info.kind]||0)+1;
  assert.equal(Buffer.from(swatches[item.n],'base64').length,78);
  assert(info.span&&info.tip&&info.caption,'Missing text for '+item.n);
  assert(!info.caption.includes('undefined'));
  assert.equal(info.kind==='unknown',item.bucket==='unknown');
  if(info.kind==='seasonal')assert.match(info.url,/^https:\/\//);
  if(item.weather==='雪景')assert.equal(info.kind,'weather');
  if(item.weather&&info.kind!=='unknown')assert.ok(info.condition);
  assert(!v.contains(info,null)&&!v.contains(info,-1)&&!v.contains(info,36));
  for(let i=0;i<36;i++){
    assert.ok(v.compare(item,i));
    if(info.kind==='unknown')assert(!v.contains(info,i),'Unverified month on '+item.n);
    if(info.kind==='weather')assert.equal(v.contains(info,i),i>=33||i<6);
  }
  assert.equal(JSON.stringify(item),before,'Timing must never change photo metadata');
}
for(let i=0;i<36;i++){
  const rows=photos.filter(x=>v.contains(v.of(x.item),i)).sort((a,b)=>v.order(a,b,i));
  assert(rows.length>0&&rows.some(x=>x.p.id&&!x.item.aerial),v.label(i)+' has no eligible pins');
  for(let j=1;j<rows.length;j++)assert(v.group(rows[j-1].item)<=v.group(rows[j].item));
  const sample=({item})=>item.n;
  const leader=({4:116,7:63,8:23,10:62,14:67,19:68,32:94})[i];
  if(leader)assert.equal(sample(rows[0]),leader,v.label(i)+' order');
}
assert(!fits(71,10)&&fits(62,10));
assert.match(v.compare(byN(71),10),/还早/);
assert(!fits(10,10)&&fits(10,14));
assert(fits(67,14)&&!fits(71,14));
assert(!fits(71,16)&&fits(71,17)&&fits(71,22)&&!fits(71,23));
assert(fits(116,4)&&!fits(23,4)&&!fits(62,4));
assert(!fits(94,29)&&fits(94,33));
assert.equal(v.of(byN(72)).condition,'园区喷雾');
assert.equal(v.of(byN(71)).condition,'小雨');
assert(!v.contains(v.of(byN(29)),10));
assert.equal(photos.filter(x=>x.item.bucket==='unknown').length,8);
console.log(photos.length+' photos × 36 periods; year boundary, seasons, weather and source metadata passed',tally);

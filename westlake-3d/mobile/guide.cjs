// Draw the offline map from this project's survey, building footprints and OSM roads.
// The entire interactive guide travels in checkin.html, before any 3D dependencies.
const sharp = require('sharp');
const fs = require('node:fs');
const json = key => JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'..',key+'.json')));
const main = json('westlake'), rim=json('westlake-context'), far=json('westlake-horizon-ad3324f765');
const spots = json('checkin-spots-01c535c2b0').features;
const W=1632, H=1888, left=120.054, top=30.302, scale=12000, dy=scale*111.32/96.16;
const xy = ([x,y])=>[Math.round((x-left)*scale),Math.round((top-y)*dy)];
const pts = list => 'M'+list.map(p=>xy(p).join(',')).join(' ');
const color = (v,lo,hi)=>Math.min(hi,Math.max(lo,v));
function sample(grid,columns,rows,[a,b,c,d],x,y){
  const i = color((x-a)/(c-a)*(columns-1),0,columns-1.001);
  const j = color((d-y)/(d-b)*(rows-1),0,rows-1.001);
  const k = Math.floor(i) + Math.floor(j)*columns, u=i%1, v=j%1;
  return (1-v)*((1-u)*grid[k]+u*grid[k+1])+v*((1-u)*grid[k+columns]+u*grid[k+columns+1]);
}
const size=rim.grid+rim.padding*2;
const elev=[];
let offset=0;
for(let j=0;j<size;j++) for(let i=0;i<size;i++){
  const u=i-rim.padding,v=j-rim.padding;
  elev.push(u<0||v<0||u>=main.size||v>=main.size?rim.elevationDm[offset++]/10:main.elev[u+v*main.size]);
}
function ground(x,y){
  const [a,b,c,d]=rim.bbox;
  const t=color(Math.min(x-a,c-x,y-b,d-y)*600,0,1);
  return (1-t)*sample(far.elevations,far.columns,far.rows,far.bounds,x,y)+t*sample(elev,size,size,rim.bbox,x,y);
}
function relief(){
  const rgb=Buffer.alloc(W*H*3), heights=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)heights[y*W+x]=ground(left+x/scale,top-y/dy);
  for(let i=0;i<W*H;i++){
    const h=heights[i], shade=color(((heights[i+W+1]||h)-(heights[i-W-1]||h))*1.8,-40,38);
    const green=color((h-7)/78,0,1);
    [235-75*green,235-40*green,216-45*green].forEach((v,k)=>rgb[i*3+k]=color(v+shade,0,255));
  }
  return rgb;
}
function decode(encoded) {
  const p=far.bounds.slice(0,2).map(n=>Math.round(n*1e6)), list=[];
  let v=0,shift=0,axis=0;
  for(const byte of Buffer.from(encoded,'base64')){
    v|=(byte&127)<<shift;
    if(byte&128){shift+=7;continue}
    p[axis]+=(v>>>1)^-(v&1);
    if(axis)list.push([p[0]/1e6,p[1]/1e6]);
    axis^=1; v=shift=0;
  }
  return list;
}
async function makeMap(){
  const layers=[];
  const path=(data,style)=>layers.push('<path d="'+data+'" '+style+'/>');
  const roads=[...main.roads,...rim.roads];
  path([...main.green,...rim.woodland].map(c=>pts(c)+'Z').join(''),'fill="#96be90" opacity=".65"');
  for(const file of ['building-footprints','context-building-footprints-e787047efe'])
    path(json(file).buildings.map(b=>pts(b.c)+'Z').join(''),'fill="#c5c7b9"');
  for(const body of far.water)
    path(body.map(r=>pts(decode(r))+'Z').join(''),'fill="url(#lake)" fill-rule="evenodd"');
  path(main.water.map(r=>pts(r.c)+'Z').join(''),'fill="url(#lake)" fill-rule="evenodd"');
  path(far.roads.map(r=>pts(decode(r[2]))).join(''),'stroke="#fffdf5" stroke-width="2.1" opacity=".83"');
  path(roads.map(r=>pts(r.c)).join(''),'stroke="#fffef1" stroke-width="1.3" opacity=".85"');
  path(roads.filter(r=>/primary|secondary|tertiary|trunk/.test(r.kind)).map(r=>pts(r.c)).join(''),'stroke="#fffdfa" stroke-width="2.9"');
  path(roads.filter(r=>/苏堤|白堤|杨公堤/.test(r.name)).map(r=>pts(r.c)).join(''),'stroke="#fbebc0" stroke-width="3.5"');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" fill="none" width="'+W+'" height="'+H+'"><defs><linearGradient id="lake" gradientUnits="userSpaceOnUse" x1="940" y1="520" x2="1120" y2="1100"><stop stop-color="#82bcba"/><stop offset="1" stop-color="#468988"/></linearGradient></defs>'+layers.join('')+'</svg>';
  const map = await sharp(relief(),{raw:{width:W,height:H,channels:3}}).composite([{input:Buffer.from(svg)}]).png().toBuffer().then(buf=>sharp(buf).resize(1190).webp({quality:39}).toBuffer());
  const labels={'broken-bridge':'断桥','leifeng-pagoda':'雷峰塔','liulang-park':'柳浪闻莺',
    'three-pools-stone-towers':'三潭印月','sudi-spring':'苏堤春晓','gushan-park':'孤山',
    'quyuan-stela':'曲院风荷','huagang-fish-pool':'花港观鱼','yue-temple':'岳王庙','jingci-temple':'净慈寺',
    'pinghu-platform':'平湖秋月','fanghuai-pavilion':'太子湾'};
  const data=spots.map(({id,geometry,properties:p})=>[p.name,...geometry.coordinates,labels[id]||''])
    .sort((a,b)=>Number(b[3]==='雷峰塔')-Number(a[3]==='雷峰塔') || Number(!!b[3])-Number(!!a[3]));
  if(data.some(p=>{const [x,y]=xy(p.slice(1));return x<0||y<0||x>=W||y>=H}))throw Error('Guide extent');
  return {map:'data:image/webp;base64,'+map.toString('base64'),data,W,H,left,top,scale,dy};
}
module.exports=makeMap;

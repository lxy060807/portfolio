// Loaded only after the user selects a picture. Pixel data, file name and
// matches stay in this tab. This compares colours and framing, not GPS or dates.
const width=144;
export function sceneBounds(rgba,w,h){
  const bars=[];
  let flat=0,extreme=0,blocks=0;
  for(let y=0;y<h;y++){
    let blank=0,same=0,tint=0;
    for(let x=0;x<w;x++){
      const p=4*(w*y+x),r=rgba[p],g=rgba[p+1],b=rgba[p+2],light=r+g+b;
      if(light>494&&Math.max(r,g,b)-Math.min(r,g,b)>42)tint++;
      if(light<27||light>720)blank++;
      if(x&&Math.abs(r-rgba[p-4])+Math.abs(g-rgba[p-3])+Math.abs(b-rgba[p-2])<10)same++;
    }
    bars.push({ui:blank>w*.59,blank,same,tint});
  }
  let top=0,end=h;
  // Social screenshots often have a black status bar and a white comments
  // sheet. Only trim continuous near-black/white edges, never assume a crop.
  if(h>1.12*w){
    const edge=(index,step)=>{
      let scene=0;
      for(let i=index;i>=0&&i<h;i+=step){
        scene=bars[i].ui?0:scene+1;
        if(scene===6)return i-5*step;
      }
      return index;
    };
    const a=edge(0,1),b=edge(h-1,-1)+1;
    if(a>h*.03)top=a;
    if(h-b>h*.03)end=b;
  }
  if(end-top<w*.14)return null;
  for(let y=top;y<end;y++){
    flat+=bars[y].same;
    extreme+=bars[y].blank;
    blocks+=bars[y].tint;
  }
  const n=w*(end-top);
  // Maps, text and flat illustrations are not reliable landscape queries.
  if(flat/n>.95||extreme/n>.74||(flat/n>.51&&blocks/n>.57&&(top>0||end<h)))return null;
  return {top,end};
}

// Hellinger histograms keep small patches of colour (e.g. blossoms)
// visible. A coarse spatial grid distinguishes water from a bright sky.
export function features(rgba,w,h,bounds={top:0,end:h}){
  const {top,end}=bounds;
  const hue=new Float32Array(12),tone=new Float32Array(8),sat=new Float32Array(5);
  const edges=new Float32Array(5);
  const grid=new Float32Array(48),counts=new Float32Array(16);
  for(let y=top;y<end;y++){
    for(let x=0;x<w;x++){
      const p=(y*w+x)*4,r=rgba[p],g=rgba[p+1],b=rgba[p+2];
      const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;
      const luma=(r+2*g+b)/4;
      const chroma=Math.min(1,d/58);
      if(d){
        const angle=hi===r?(g-b)/d:hi===g?(b-r)/d+2:(r-g)/d+4;
        const pos=(12+angle*2)%12,left=Math.floor(pos);
        hue[left]+=chroma*(1-pos+left);
        hue[(left+1)%12]+=chroma*(pos-left);
      }
      if(x){
        const edge=Math.abs(r-rgba[p-4])+Math.abs(g-rgba[p-3])+Math.abs(b-rgba[p-2]);
        edges[edge<10?0:edge<22?1:edge<45?2:edge<100?3:4]++;
      }
      tone[luma>>5]++;
      sat[Math.min(4,Math.floor(d/20))]++;
      const i=Math.floor((y-top)*4/(end-top))*4+Math.floor(x*4/w);
      grid[3*i]+=luma;
      grid[3*i+1]+=(r-g)/2+128;
      grid[3*i+2]+=(b-g)/2+128;
      counts[i]++;
    }
  }
  const hist=[...hue,...tone,...sat,...edges].map(t=>255*Math.sqrt(t/(w*(end-top))));
  return Uint8Array.from([...hist,...grid.map((s,i)=>s/counts[Math.floor(i/3)])],Math.round);
}
export function findScenes(vector,index){
  const scores=[];
  const hueNorm=v=>Math.max(82,Math.hypot(...v.slice(0,12)));
  const norm=hueNorm(vector);
  // Very leafy, shaded frames should favour groves rather than close-ups
  // of a single green leaf. Square the stored histogram to undo the root.
  const share=(lo,hi)=>vector.slice(lo,hi).reduce((s,v)=>s+(v/255)**2,0);
  const leafy=share(3,6)>.26&&share(12,16)>.56&&share(28,30)>.17;
  const groves=[8,10,13,29,34,39,41,77,80];
  for(const [id,code] of Object.entries(index)){
    const ref=atob(code);
    if(ref.length!==vector.length)continue;
    const refNorm=hueNorm(Array.from(ref.slice(0,12),c=>c.charCodeAt(0)));
    let dist=0;
    for(let i=0;i<vector.length;i++){
      if(i<12)dist+=36500*(ref.charCodeAt(i)/refNorm-vector[i]/norm)**2;
      const weight=i<12 ? .75 : i<20 ? .50 : i<25 ? .19 : i<30 ? .68 : (i-30)%3===0 ? .075 : .40;
      dist+=(ref.charCodeAt(i)-vector[i])**2*weight;
    }
    const n=Number(id);
    if(leafy&&groves.includes(n))dist*=.53;
    scores.push({n,dist:Math.sqrt(dist)/255});
  }
  return scores.sort((a,b)=>a.dist-b.dist);
}
let indexPromise;
export async function fromFile(file,referenceIds){
  if(file.type&&!file.type.startsWith('image/'))throw Error('format');
  const url=URL.createObjectURL(file);
  const image=new Image();
  let sample;
  try{
    await new Promise((ok,bad)=>{
      image.onload=ok;image.onerror=()=>bad(Error('format'));image.src=url;
    });
    const h=Math.min(432,Math.max(40,Math.round(width*image.naturalHeight/image.naturalWidth)));
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=h;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(image,0,0,width,h);
    const data=ctx.getImageData(0,0,width,h).data;
    const bounds=sceneBounds(data,width,h);
    if(!bounds)return [];
    sample=features(data,width,h,bounds);
  }finally{
    URL.revokeObjectURL(url);image.removeAttribute('src');
  }
  if(!indexPromise){
    indexPromise=fetch(new URL('scene-index-v1.json',import.meta.url)).then(r=>{
      if(!r.ok)throw Error('index');
      return r.json();
    }).catch(e=>{indexPromise=null;throw e});
  }
  const matches=findScenes(sample,await indexPromise);
  // Keep the closest match first. Within a narrow visual tie, prefer
  // pictures with documented viewing periods over unknown ones.
  const best=matches[0]?.dist;
  if(best<.13)return [matches[0].n];
  const candidates=matches.filter(x=>x.dist<.81&&x.dist<=best+.28);
  const score=x=>x.dist-(referenceIds.has(x.n) ? .07 : 0);
  if(candidates.length<2)return candidates.map(x=>x.n);
  return [candidates[0],...candidates.slice(1).sort((a,b)=>score(a)-score(b))].slice(0,8).map(x=>x.n);
}

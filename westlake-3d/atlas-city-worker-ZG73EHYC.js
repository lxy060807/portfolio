import{$ as Y,C as D,D as G,E as I,F as M,G as V,I as q,L as F,N as T,O as K,T as j,V as L,W as Q,Y as U,Z as X,a as v,aa as Z,b as c,ba as _,ca as $,da as ee,f as w,fa as re,g as C,h as z,ha as oe,ia as se,j as E,ja as S,l as H,qa as te,ra as ne,ua as ie,x as J,xa as O,y as N,ya as ce}from"./map-ZM2ANRP6.js";import"./map-YJTIW2MX.js";var ae=e=>(b,x,y)=>{for(let a of e)if((b-a.x)**2+(x-a.z)**2<y**2)return!0;return!1};self.onmessage=({data:e})=>{de(e).catch(b=>self.postMessage({buildError:String(b)}))};async function de(e){let{source:b,profile:x,n:y,bounds:a,waterBodies:k,excludedPoints:fe}=e,o=[];if(e.routeSource){let r=q(ce(JSON.parse(e.routeSource)),o);self.postMessage(r,o);return}let u=C(k);if(e.roads){let r=ae(e.bridges),{smooth:t,terrain:f}=await U(e,u,r),i=z(t,y,a);o.push(t.buffer);let m=Y({terrainAt:i,project:c,nearBridge:r,inWater:u,causewayWays:j,bounds:a}),n=O({roads:e.secondary,green:[],woodland:[]}).roads,p={terrain:f,...D(),...G(n,c,i),...!e.deferSites&&M(c,i,n),water:k.length?_(k).deleteAttribute("uv"):null,banks:X(k,i,a),primary:m.geometry(e.roads),secondary:m.geometry(n)},g=S(p,o);for(let d of["terrain","banks","primary","secondary"]){let h=p[d];if(!h||(d==="primary"||d==="secondary")&&h.index.count<=1e5)continue;let pe=g[d].tileEnds=E(h);o.push(pe.buffer)}let B=Q(e.roads.concat(n),j,c,i,u,e.bbox,o);self.postMessage({smooth:t,meshes:g,streets:m.pack(o),lights:B},o);return}let l=z(e.smooth,y,a),{buildings:A}=readDistricts(b),P=L(),R=(r,t,f,i,m,n)=>P.addFacade(r,t,f,i,m,n,w),{replaced:W,packed:me}=ie(A,c,l,o,R,e.batchLandmarks),s=T(A,{project:c,terrainAt:l,inWater:u,onFacade:R,excludedPoints:fe,heights:F(A,x),skip:r=>r.name==="\u57CE\u968D\u9601"||r.id==="259943dd-dfb1-4787-b014-3625a103bd9f"||W.has(r)||J.has(r.id)});if(s.landmarks=[...W],e.planting){let{treeConfig:r,streetData:t,bridges:f}=e.planting,i=await te(r,{terrainAt:l,inWater:u,streets:Z(t),nearBridge:ae(f),majorFootprints:s.landmarks.map(m=>v(m.c.map(c))),insideBuilding:K(s.grid,s.placements,s.outlines)});s.trees=ne(i,o)}if(s.architecture=me,s.windows=P.finish(o),e.exterior){let r=readDistricts(e.exterior.source).buildings;if(r?.length){let t=L(a);s.exterior=T(r,{project:c,terrainAt:l,inWater:u,excludedPoints:[],peripheral:!0,skip:N,onFacade:(f,i,m,n,p,g)=>t.addFacade(f,i,m,n,p,g,w),heights:F(r,e.exterior.profile)}),s.exterior.windows=t.finish(o)}}for(let r of[s,s.exterior])if(r){o.push(r.placements.buffer,r.outlines.buffer,r.grid.entries.buffer,r.grid.offsets.buffer);for(let t of r.meshes)for(let f of Object.values(t))ArrayBuffer.isView(f)&&o.push(f.buffer)}if(e.horizon){let r=$(e.horizon.data,c),t=oe(e.horizon.data,e.edge,c,w,r),f=re(t.sampling).terrainAt,i=(n,p)=>n<a[0]||n>a[2]||p<a[1]||p>a[3]?f(n,p):l(n,p);s.ridgePlantings={};let m=I(c,i,s.ridgePlantings);if(e.siteRoads){let n=O({roads:e.siteRoads,green:[],woodland:[]}).roads,p=Object.assign(M(c,l,n),m),{geometry:g,spans:B,ends:d,bounds:h}=H(V(p,c,i,!0));s.scenicBatch={meshes:S({sites:g},o),spans:B,ends:d,bounds:h},o.push(d.buffer,h.buffer)}else s.ridges=S(m,o);s.horizon=se(t,o),s.horizon.mask=ee(r,o)}self.postMessage(s,o)}

// Read the binary footprints directly in the city worker. JSON is the legacy fallback.
function readDistricts(source) {
  if(typeof source==='string')return JSON.parse(source);
  const bytes=new Uint8Array(source);
  const length=new DataView(source).getUint32(0,true);
  const [count,extra]=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+length)));
  let cursor=length+4, x=1201400000, y=302400000;
  function next(){
    let n=0,k=0,b;
    do{
      if(cursor>=bytes.length||k>28)throw Error('Invalid city record');
      b=bytes[cursor++];n|=(b&127)<<k;k+=7;
    }while(b&128);
    return (n>>>1)^-(n&1);
  }
  const buildings=new Array(count);
  for(let i=0;i<count;i++){
    const n=next();
    if(n<3||n>bytes.length-cursor)throw Error('Invalid footprint');
    const c=new Array(n+1);
    for(let j=0;j<n;j++)c[j]=[(x+=next())/1e7,(y+=next())/1e7];
    c[n]=c[0].slice();
    const row=extra[i];
    buildings[i]={c,h:row?.[0]||0,levels:row?.[1]||0,name:row?.[2]||'',id:row?.[3]||'',holes:row?.[4]||[]};
  }
  if(cursor!==bytes.length)throw Error('Incorrect city size');
  return {buildings};
}

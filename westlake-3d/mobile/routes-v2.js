// Binary road network for the mobile 3D view. See route.cjs for the encoder.
function unpackRoads(source) {
  const bytes = new Uint8Array(source);
  const length = new DataView(source).getUint32(0, true);
  const [version, sourceName, date, count, wayCount, names, types, step, bias] =
    JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + length)));
  if (version !== 2 || !(count > 0 && count < 1e6 && wayCount > 0 && wayCount < 1e6)) {
    throw new Error('Invalid mobile road data');
  }
  let pos = 4 + length;
  function uint() {
    let n = 0, shift = 0, b;
    do {
      if (pos >= bytes.length || shift > 28) throw new Error('Invalid route varint');
      b = bytes[pos++];
      n |= (b & 127) << shift;
      shift += 7;
    } while (b & 128);
    return n >>> 0;
  }
  function signed() {
    const value = uint();
    return (value >>> 1) ^ -(value & 1);
  }

  let x = 0, y = 0;
  const vertices = new Array(count);
  for (let i = 0; i < count; i++) {
    x += signed();
    vertices[i] = [(1200000000 + x * step) / 1e7, 0, 0];
  }
  for (let i = 0; i < count; i++) {
    y += signed();
    vertices[i][1] = (300000000 + y * step) / 1e7;
  }
  for (let i = 0, n = uint(), index = 0; i < n; i++) {
    index += uint();
    const v = vertices[index];
    v[0] = (Math.round(v[0] * 1e7) + signed()) / 1e7;
    v[1] = (Math.round(v[1] * 1e7) + signed()) / 1e7;
  }
  for (let i = 0, n = uint(), index = 0; i < n; i++) {
    index += uint();
    vertices[index][2] = uint();
  }

  let id = 0, total = 0;
  const roads = new Array(wayCount);
  for (let i = 0; i < wayCount; i++) roads[i] = [id += uint(), '', '', 0, null];
  for (const road of roads) road[1] = names[uint()];
  for (const road of roads) road[2] = types[uint()];
  for (const road of roads) road[3] = uint();
  for (const road of roads) {
    const n = uint();
    total += n;
    if (total > bytes.length * 8) throw new Error('Invalid route length');
    road[4] = new Array(n);
  }
  const mask = pos;
  pos += Math.ceil(total / 8);
  let cursor = 0, next = 0;
  for (const road of roads) {
    const nodes = road[4];
    for (let i = 0; i < nodes.length; i++, cursor++) {
      const exception = bytes[mask + (cursor >>> 3)] & (1 << (cursor & 7));
      const index = exception ? next - uint() + bias : next;
      if (index < 0 || index >= count) throw new Error('Invalid route index');
      nodes[i] = index;
      if (index >= next) next = index + 1;
    }
  }
  if (pos !== bytes.length) throw new Error('Invalid route payload length');
  return {source: sourceName, date, vertices, roads};
}

// BEGIN shared graph builder (generated from routes-v1.js)
var S=(t,e)=>Math.hypot((t[0]-e[0])*96160,(t[1]-e[1])*111320),z=(t,e)=>t||({steps:"台阶",footway:"人行步道",path:"景区步道",pedestrian:"步行道",cycleway:"自行车道",service:"支路"}[e]??"连接道路");function B(t){let e=t.length,n=t.every((i)=>typeof i[0]==="number")?new Float64Array(e):Array(e),s=new Uint32Array(e),o=new Uint32Array(e),r=new Map;function l(i){if(!r.has(i))r.set(i,r.size);return r.get(i)}for(let i=0;i<e;i++){let[h,u,a]=t[i];n[i]=h,s[i]=l(z(u,a)),o[i]=l(a)}return{ids:n,names:s,kinds:o,words:[...r.keys()]}}class F{constructor(t,e){this.roads=e,this.offset=new Uint32Array(t+1)}allocate(){let t=this.offset;for(let n=1;n<t.length;n++)t[n]+=t[n-1];let e=t[t.length-1];this.from=new Uint32Array(e),this.to=new Uint32Array(e),this.roadId=new Uint32Array(e),this.distance=new Float64Array(e),this.cost=new Float64Array(e),this.cursor=t.slice()}add(t,e,n,s,o){let r=this.cursor[t]++;this.from[r]=t,this.to[r]=e,this.roadId[r]=n,this.distance[r]=s,this.cost[r]=s*o}has(t){return this.offset[t]!==this.offset[t+1]}road(t){let e=this.roads,n=this.roadId[t],s=e.cache??=new Map,o=s.get(n);if(!o)o={id:e.ids[n],name:e.words[e.names[n]],kind:e.words[e.kinds[n]]},s.set(n,o);return o}path(t,e,n,s=[]){s.length=0;while(n!==e){let o=t[n];s.push(o),n=this.from[o]}return s.reverse()}edges(t,e=!1){let n=e?this.to:this.from,s=e?this.from:this.to;return t.map((o)=>({from:n[o],to:s[o],road:this.road(o),distance:this.distance[o]}))}}function N({vertices:t,roads:e}){let n=B(e),s=()=>new F(t.length,n),o=s(),r=s(),l=s(),i=s(),h=[o,r,l,i];function u(a,c,f,d,p,g,w,m){if(!m)a.offset[f+1]++,c.offset[d+1]++;else a.add(f,d,p,g,w),c.add(d,f,p,g,w)}for(let a of[!1,!0]){if(a)for(let c of h)c.allocate();for(let c=0;c<e.length;c++){let[,,f,d,p]=e[c],g=f==="steps"?1.55:1,w=["primary","primary_link","secondary","secondary_link"].includes(f)?1.22:1;for(let m=1;m<p.length;m++){let y=p[m-1],k=p[m],M=S(t[y],t[k]);if(M<0.01)continue;let A=t[y][2]|t[k][2];if(!(A&1)){if(d&1)u(o,r,y,k,c,M,g,a);if(d&2)u(o,r,k,y,c,M,g,a)}if(!(A&2)){if(d&4)u(l,i,y,k,c,M,w,a);if(d&8)u(l,i,k,y,c,M,w,a)}}}}for(let a of h)a.cursor=null;return{walk:o,walkBack:r,bike:l,bikeBack:i}}function x(t,e){let n=t.offset.length-1,s=new Uint8Array(n),o=new Uint32Array(n),r=[t,e],l=[];for(let i=0;i<n;i++){if(s[i]||!t.has(i)&&!e.has(i))continue;o[0]=i,s[i]=1;let h=1;for(let u=0;u<h;u++){let a=o[u];for(let c=0;c<r.length;c++){let f=r[c];for(let d=f.offset[a];d<f.offset[a+1];d++){let p=f.to[d];if(s[p])continue;s[p]=1,o[h++]=p}}}if(h>l.length)l=o.slice(0,h)}return l}var I=0.002;function R(t,{walk:e,walkBack:n,bike:s,bikeBack:o}){let r=t.length/3,l=new Uint8Array(r),i=x(s,o);for(let c=0;c<i.length;c++)l[i[c]]=1;let h=x(e,n),u=new Map,a=new Uint32Array(r);for(let c=h.length-1;c>=0;c--){let f=h[c],d=Math.floor(t[f*3]/I),p=Math.floor(t[f*3+1]/I),g=d<<16^p;a[f]=u.get(g)??0,u.set(g,f+1)}return{usableBike:l,footGrid:u,next:a}}function U(t,e){let n=new Float64Array(t.vertices.length*3);for(let r=0;r<t.vertices.length;r++)n.set(t.vertices[r],r*3);let s=N(t),o=R(n,s);if(e){e.push(n.buffer);for(let r of[o,s.walk.roads,...Object.values(s)])for(let l of Object.values(r))if(ArrayBuffer.isView(l))e.push(l.buffer)}return{coordinates:n,graphs:s,access:o}}
// END shared graph builder

export function buildRoute({routeSource}, transfers) {
  return U(unpackRoads(routeSource), transfers);
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = ({data}) => {
    try {
      const transfers = [];
      const graph = buildRoute(data, transfers);
      self.postMessage(graph, transfers);
    } catch (error) {
      self.postMessage({buildError: String(error)});
    }
  };
}

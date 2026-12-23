// The caller shares the main landmarks' material. Bake shading once, keeping
// one non-indexed triangle batch and a separate night-light attribute.
export function createSites(T, group, buffer, ground) {
  const input=new DataView(buffer), bytes=new Uint8Array(buffer);
  const triangles=input.getUint32(0,true), total=bytes[5];
  if(!triangles || triangles>65535 || !total) throw Error('地标数据不完整');
  const position=new Float32Array(triangles*9), glow=new Float32Array(triangles*3);
  const colors=new Float32Array(position.length), points=new Float32Array(256*3);
  let offset=8+4*bytes[4], cursor=0;
  for(let site=0;site<total;site++){
    const x=input.getFloat32(offset,true), z=input.getFloat32(offset+4,true);
    const y=bytes[offset+11] ? .0203 : ground.height(x,z);
    const count=input.getUint16(offset+8,true), n=bytes[offset+10];
    for(let k=0;k<3;k++){
      const base=[x,y,z][k]+input.getInt16(offset+12+4*k,true)*.00001;
      const step=input.getUint16(offset+14+4*k,true)*.00001/255;
      for(let j=0;j<n;j++) points[3*j+k]=base+step*bytes[offset+24+n*k+j];
    }
    offset+=24+n*3;
    let previous=0;
    for(let i=0;i<count;i++){
      const a=previous=(previous+bytes[offset+i])&255;
      const b=(a+bytes[offset+count+i])&255;
      const c=(a+bytes[offset+count*2+i])&255;
      const color=8+bytes[offset+count*3+i]*4;
      const u=b*3, v=c*3, w=a*3;
      const dx=points[u]-points[w],dy=points[u+1]-points[w+1],dz=points[u+2]-points[w+2];
      const ex=points[v]-points[w],ey=points[v+1]-points[w+1],ez=points[v+2]-points[w+2];
      const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex;
      const mag=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
      const shade=(.84+(-.16*nx+.22*ny+.10*nz)/mag)/255;
      for(let j=0;j<3;j++){
        const start=j===0?w:j===1?u:v;
        glow[cursor/3]=bytes[color+3]/64;
        for(let k=0;k<3;k++){
          position[cursor]=points[start+k];
          colors[cursor++]=bytes[color+k]*shade;
        }
      }
    }
    offset+=4*count;
  }
  if(offset!==buffer.byteLength || cursor!==position.length) throw Error('地标数据不完整');
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(position,3));
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  geometry.setAttribute('landmarkGlow',new T.BufferAttribute(glow,1));
  geometry.userData.sites=total;
  return geometry;
}

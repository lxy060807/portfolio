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

// Offline only. After replacing a catalogue photo run with Node 22+ and
// sharp available. The live app fetches only these tiny colour descriptors.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
(async()=>{
  const {features}=await import('./similar.js');
  const index={};
  for(const {n} of require('./catalog.json').photos){
    const image=path.resolve(__dirname,'../photos/guide-v1',String(n).padStart(2,'0')+'-t.webp');
    const {data,info}=await sharp(image).resize({width:144}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    index[n]=Buffer.from(features(data,info.width,info.height)).toString('base64');
  }
  fs.writeFileSync(path.join(__dirname,'scene-index-v1.json'),JSON.stringify(index)+'\n');
})().catch(error=>{console.error(error);process.exitCode=1});

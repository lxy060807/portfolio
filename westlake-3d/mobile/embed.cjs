// Inline the loader, theme, elevation and landmarks. Deliver the mobile
// renderer, city and surface in parallel. Retain separate recovery files.
// Build with Node >= 22.15 (zstdCompressSync) and Bun.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const zlib=require('node:zlib');
const path=require('node:path');
const decoder=require('fzstd');
const {minify}=require('terser');
const {transform}=require('lightningcss');
const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const js=s=>'<script>\n'+s+'\n</script>\n';

function slot(html,open,close,text) {
  const start=html.indexOf(open),end=html.indexOf(close,start+open.length);
  assert(start>=0&&end>start&&start===html.lastIndexOf(open),'Invalid slot '+open);
  return html.slice(0,start+open.length)+text+html.slice(end);
}
async function embed(html,source,height,library) {
  // UMD must not attach to a host WebView's own AMD / CommonJS loader.
  const dist=path.dirname(path.dirname(require.resolve('fzstd')));
  const codec='/*! fzstd v0.1.1\n'+read(path.join(dist,'LICENSE')).trim()+'\n*/\n'+read(path.join(dist,'umd/index.js'));
  // While the HTML shell is still downloading, a verified alternate
  // transfer can already decode the map and install the final theme.
  const decoderSlot='<script id="wl-pack-codec">';
  if(!html.includes(decoderSlot)){
    const banner='<script id="wl-loader-tone-preflight">';
    assert(html.includes(banner));
    html=html.replace(banner,decoderSlot+'</script>\n'+banner);
  }
  const setup='(function(module,exports,define){\n'+codec+'\nwindow.wlDecoder=module.exports.decompress;\n})({exports:{}},{});';
  html=slot(html,decoderSlot,'</script>','\n'+setup+'\n');
  const warm='<script>window.wlPrepareGraphics?.();</script>';
  const canvas=/<canvas id="scene"[^>]*><\/canvas>/;
  assert(canvas.test(html),'Missing scene canvas');
  if(!html.includes(warm))html=html.replace(canvas,s=>s+'\n'+warm);
  let stream=js('window.wlShellReady?.();');
  const mask=file=>fs.readFileSync('mobile/'+file);
  const poster='data:image/webp;base64,'+mask('westlake-boot-map-mobile.webp').toString('base64');
  async function inlineScript(id,src){
    const code=await minify(src,{ecma:2020,compress:{passes:2},format:{comments:/^!/}});
    assert(!/<\/script/i.test(code.code));
    html=slot(html,'<script id="'+id+'">','</script>','\n'+code.code+'\n');
  }
  await inlineScript('wl-shore-animation',read('mobile/shore.js').replace('__WL_POSTER__',JSON.stringify(poster)));
  // A classic inline script does not have import.meta. Preserve the worker
  // and optional module base of checkin.html, including under /portfolio/.
  assert(!source.includes('</script')&&source.trimEnd().endsWith('/* wl-mobile-end */'));
  const lib=await minify(library,{module:true,compress:{passes:2},format:{comments:/^!/}});
  const engine='(function(){\n"use strict";\n'+lib.code+'\n})();\n';
  const compact=await minify(source,{
    module:true,compress:{passes:2},format:{comments:/^!/}
  });
  const code='(function(){\n"use strict";try{\n'+compact.code.replaceAll('import.meta.url','document.baseURI')+
    '\n}catch(error){window.wlLoadFailed(error)}})();\n';
  function styles(filename){
    const result=transform({filename,code:Buffer.from(read(filename)),
      minify:true,targets:{chrome:90<<16,safari:15<<16|4<<8,ios_saf:15<<16|4<<8}});
    assert(!result.warnings.length,'Unexpected CSS warnings: '+filename);
    return result.code;
  }
  html=slot(html,'<style id="wl-mobile-lakeside">','</style>',styles('mobile/interface.css').toString());
  const theme=styles('checkin-layout-v1.css');
  // Transpose the three Int16 columns for compression. Buildings keep
  // their exact positions, dimensions, and order. The fallback is untouched.
  const scenery=mask('scenery-v3.bin');
  const count=scenery.readUInt32LE(8);
  assert(count>0&&16+9*count<=scenery.readUInt32LE(0));
  const planar=Buffer.from(scenery);
  for(let offset=24;offset<24+6*count;offset+=2*count){
    for(let i=0;i<count;i++){
      planar[offset+i]=scenery[offset+2*i];
      planar[offset+count+i]=scenery[offset+2*i+1];
    }
  }
  const items=[
    ['layout',theme],
    ['height',height],
    ['engine',Buffer.from(engine)],
    ['app',Buffer.from(code)],
    // Put landmarks at the end of the HTML. The renderer can prepare
    // the terrain and street buffers while this last section arrives.
    ['city',planar.subarray(8,8+scenery.readUInt32LE(0))],
    ['surface',mask('ground-v1.webp')],
    ['sites',planar.subarray(8+scenery.readUInt32LE(0))]
  ].map(([name,data])=>{
    // WebP is already compressed. Store the original, unmodified bytes.
    const raw=name==='surface';
    const compressed=raw?data:zlib.zstdCompressSync(data,{params:{[zlib.constants.ZSTD_c_compressionLevel]:19}});
    if(!raw)assert.deepEqual(Buffer.from(decoder.decompress(compressed)),data,'Invalid embedded '+name);
    return {name,compressed,bytes:data.length,crc:zlib.crc32(compressed)};
  });
  // The decoder verifies and uses each section while the rest arrives.
  const crypto=require('node:crypto');
  const groups=Object.entries({map:['engine','app','city','surface'],land:['layout','height','sites']}).map(([name,keys])=>{
    const members=items.filter(item=>keys.includes(item.name));
    assert.equal(members.length,keys.length);
    const data=Buffer.concat(members.map(({compressed})=>compressed));
    const hash=crypto.createHash('sha256').update(data).digest();
    const file='wl-'+name+'-'+hash.toString('hex').slice(0,16)+'.bin';
    fs.writeFileSync('mobile/'+file,data);
    return [file,members.map(({name,compressed,bytes,crc})=>[
      name,compressed.length,bytes,crypto.createHash('sha256').update(compressed).digest('base64'),crc
    ])];
  });
  // Only pin files already available at this exact revision.
  // A 160–230 ms first byte can still precede a 10+ second map transfer.
  // Keep the inline and parser-time mobile decisions in sync.
  const appRttMs='120';
  const pinned='wl-map-24518024281002c5.bin|wl-land-8a87cd1191292ca5.bin';
  const revision=groups.map(item=>item[0]).join('|')===pinned?'a0fd410efa435cef44712b178ae63f8da66a79de':'';
  const early='<script id="wl-early-map">';
  if(!html.includes(early)){
    const at='<script id="wl-map-assets">';
    assert(html.includes(at));
    html=html.replace(at,early+'</script>\n'+at);
  }
  await inlineScript('wl-early-map',read('mobile/early.js')
    .replace('__WL_APP_RTT__',appRttMs).replace('__WL_REVISION__',revision).replace('__WL_FILE__',groups[0][0]));
  const relay=read('mobile/delivery.js').replace('__WL_APP_RTT__',appRttMs).replace('__WL_REVISION__',revision);
  const boot=read('mobile/boot.js')
    .replace('/* WL_DELIVERY */',()=>relay)
    .replace('__WL_GROUPS__',JSON.stringify(groups));
  await inlineScript('wl-map-assets',boot);
  for(const {name,compressed,bytes,crc} of items){
    if(name==='layout'||name==='height'||name==='sites'){
      stream+=js('window.wlInline?.("'+name+'","'+compressed.toString('base64')+'",'+bytes+','+crc+');');
    }
  }
  stream+=js('window.wlEndTransfer?.();');
  console.log('Embedded',items.map(x=>x.name+' '+x.compressed.length).join(', '),'bytes');
  return slot(html,'<!-- wl-stream -->','<!-- /wl-stream -->','\n'+stream);
}
module.exports=embed;

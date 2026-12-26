// One ordered HTML response for phones. The public showcase URL is fixed.
// The HTML parser can paint the loader, apply the layout and start WebGL
// while the district mesh data is still in flight. Keep the normal module,
// stylesheet and data files available as independent recovery paths.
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
async function embed(html,source,height) {
  // UMD must not attach to a host WebView's own AMD / CommonJS loader.
  const dist=path.dirname(path.dirname(require.resolve('fzstd')));
  const codec='/*! fzstd v0.1.1\n'+read(path.join(dist,'LICENSE')).trim()+'\n*/\n'+read(path.join(dist,'umd/index.js'));
  let stream=js('(function(module,exports,define){\n'+codec+'\nwindow.wlDecoder=module.exports.decompress;\n})({exports:{}},{});');
  const mask=file=>fs.readFileSync('mobile/'+file);
  const poster='data:image/webp;base64,'+mask('westlake-boot-map-mobile.webp').toString('base64');
  async function inlineScript(id,src){
    const code=await minify(src,{ecma:2020,compress:{passes:2},format:{comments:/^!/}});
    assert(!/<\/script/i.test(code.code));
    html=slot(html,'<script id="'+id+'">','</script>','\n'+code.code+'\n');
  }
  await inlineScript('wl-map-assets',read('mobile/boot.js'));
  await inlineScript('wl-shore-animation',read('mobile/shore.js').replace('__WL_POSTER__',JSON.stringify(poster)));
  // A classic inline script does not have import.meta. Preserve the worker
  // and optional module base of checkin.html, including under /portfolio/.
  assert(!source.includes('</script')&&source.trimEnd().endsWith('/* wl-mobile-end */'));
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
    ['app',Buffer.from(code)],
    ['height',height],
    // The last, small landmarks packet lets the browser upload the
    // material mask and city buffers while the response finishes.
    ['city',planar.subarray(8,8+scenery.readUInt32LE(0))],
    ['surface',mask('ground-v1.webp')],
    ['sites',planar.subarray(8+scenery.readUInt32LE(0))]
  ].map(([name,data])=>{
    // WebP is already compressed. Keep its original base64 intact so the
    // terrain can go to the image decoder without creating a blob URL.
    const raw=name==='surface';
    const compressed=raw?data:zlib.zstdCompressSync(data,{params:{[zlib.constants.ZSTD_c_compressionLevel]:19}});
    if(!raw)assert.deepEqual(Buffer.from(decoder.decompress(compressed)),data,'Invalid embedded '+name);
    return {name,compressed,bytes:data.length,crc:zlib.crc32(compressed)};
  });
  const total=items.reduce((n,part)=>n+part.compressed.length,0);
  const step=24*1024;
  let done=0;
  for(const {name,compressed,bytes,crc} of items){
    for(let i=0;i<compressed.length;i+=step){
      const piece=compressed.subarray(i,i+step);
      const last=i+piece.length===compressed.length;
      done+=piece.length;
      const progress=Math.round(8+68*done/total);
      stream+='<script type="application/octet-stream">'+piece.toString('base64')+'</script>\n';
      stream+=js('window.wlReceive?.("'+name+'",'+progress+(last?','+bytes+','+crc:'')+');');
    }
  }
  stream+=js('window.wlEndTransfer?.();');
  console.log('Embedded',items.map(x=>x.name+' '+x.compressed.length).join(', '),'bytes');
  return slot(html,'<!-- wl-stream -->','<!-- /wl-stream -->','\n'+stream);
}
module.exports=embed;

// Deliver the interface and 3D scene on independent streams. Start the
// elevation before executing the app. Keep individual local repair files.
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
async function embed(html,source,height,library,preflight) {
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
  const setup='(function(module,exports,define){\n'+codec+'\nwindow.wlDecoder=module.exports.decompress;window.wlCodecReady?.();\n})({exports:{}},{});';
  html=slot(html,decoderSlot,'</script>','\n'+setup+'\n');
  const warm='<script>window.wlPrepareGraphics?.();</script>';
  const canvas=/<canvas id="scene"[^>]*><\/canvas>/;
  assert(canvas.test(html),'Missing scene canvas');
  if(!html.includes(warm))html=html.replace(canvas,s=>s+'\n'+warm);
  let stream='';
  const desktopStyle='<script>window.wlPrepareDesktopStyle?.();</script>';
  if(!html.includes(desktopStyle)){
    const style='<style id="wl-atlas-layout"></style>';
    assert(html.includes(style));
    html=html.replace(style,style+desktopStyle);
  }
  const mask=file=>fs.readFileSync('mobile/'+file);
  const poster='data:image/webp;base64,'+mask('westlake-boot-map-mobile.webp').toString('base64');
  async function inlineScript(id,src){
    const code=await minify(src,{ecma:2020,compress:{passes:2},format:{comments:/^!/}});
    assert(!/<\/script/i.test(code.code));
    html=slot(html,'<script id="'+id+'">','</script>','\n'+code.code+'\n');
  }
  await inlineScript('wl-loader-tone-preflight',preflight);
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
    let css=read(filename);
    if(filename==='mobile/interface.css'){
      for(const [file,mime] of [['silk/mist.webp','image/webp'],['silk/title.woff2','font/woff2']]){
        const url='url("'+file+'")';
        assert(css.split(url).length===2,'Missing mobile artwork: '+file);
        css=css.replace(url,'url("data:'+mime+';base64,'+mask(file).toString('base64')+'")');
      }
    }
    if(filename==='mobile/controls.css'){
      const ripples=read('mobile/lake-ripples.svg').trim();
      assert(css.includes('url("lake-ripples.svg")') && !/<(?:script|image|foreignObject)\b/i.test(ripples));
      css=css.replace('url("lake-ripples.svg")','url("data:image/svg+xml,'+encodeURIComponent(ripples)+'")');
    }
    if(filename==='checkin-layout-v1.css'){
      // A [style] selector on a trail swatch also makes the browser
      // recheck every moving pin's inline translate on every frame.
      const swatch='button[style]::before';
      assert(css.split(swatch).length===3);
      css=css.replaceAll(swatch,'button.wl-trail-color::before');
    }
    const result=transform({filename,code:Buffer.from(css),
      minify:true,targets:{chrome:90<<16,safari:15<<16|4<<8,ios_saf:15<<16|4<<8}});
    assert(!result.warnings.length,'Unexpected CSS warnings: '+filename);
    return result.code;
  }
  // Style the loading scene without waiting on the map controls. Their
  // stylesheet is part of the controls template on both delivery paths.
  html=slot(html,'<style id="wl-mobile-intro">','</style>',styles('mobile/intro.css').toString());
  assert(html.indexOf('<style id="wl-mobile-lakeside">')>html.indexOf('<template id="wl-view-controls">'));
  const controlsStyle=Buffer.concat([
    ...['interface','scene-panel','controls','sheets','studio','journey','wayfinding'].map(name=>styles('mobile/'+name+'.css')),
    styles('guide/gallery.css'),styles('guide/visits.css'),styles('guide/pins.css'),styles('mobile/feedback.css')
  ]);
  html=slot(html,'<style id="wl-mobile-lakeside">','</style>',controlsStyle.toString());
  // Bundle the small illustration into the controls. Both repair and
  // direct paths get the same dial without a separate image request.
  const painting=read('mobile/scene-panorama.svg').trim().replace(/>\s+</g,'><');
  const dialSource=read('mobile/scene-panel.js');
  // Inline each local painting once, shared by the sheet, tool menu and postcards.
  // Use the same content-addressed view for the initial and repair paths.
  const prints = {};
  for(const name of ['now','sunrise','noon','sunset','spring','summer','autumn','winter',
      'day','night','rain','snow','perspective','top','sky','baoshi','shore']){
    const data=mask('silk/'+name+'.webp');
    assert(data.toString('ascii',8,12)==='WEBP','Invalid miniature: '+name);
    prints[name]='data:image/webp;base64,'+data.toString('base64');
  }
  const ink=read('mobile/scene-windows.js');
  const colors='/* WL_SILK */';
  assert(ink.split(colors).length===2,'Missing silk paintings');
  const windows='/* WL_WINDOWS */';
  assert(dialSource.split(windows).length===2,'Missing illustrated scene controls');
  const dial=dialSource.replace(windows,()=>ink.replace(colors,()=>JSON.stringify(prints)));
  const marker='/* WL_PANORAMA */';
  assert(dial.split(marker).length===2&&!/[`$]/.test(painting),'Invalid scene illustration');
  const drawings=JSON.parse(read('mobile/control-symbols.json'));
  assert(Object.values(drawings).every(svg=>svg.startsWith('<svg ')&&!/<(?:script|image|foreignObject)\b|\bhref=|\bon\w+=/i.test(svg)));
  const controlArt=read('mobile/control-art.js').replace('/* WL_SYMBOLS */',()=>JSON.stringify(drawings));
  // Inline only the searchable metadata and the reader. Photographs remain on demand.
  const catalogue=JSON.parse(read('guide/catalog.json'));

  const atlas=JSON.parse(read('checkin-spots-01c535c2b0.json'));
  require('../guide/validate.cjs')(catalogue,structuredClone(atlas));
  // Reuse the canonical locations without fetching the trip network for map pins.
  const positions=new Map(atlas.features.map(f=>[f.id,f.geometry.coordinates]));
  for(const place of catalogue.places)if(place.id&&place.point)positions.set(place.id,place.point);
  const unique=new Set();
  for(const place of catalogue.places){
    if(!place.id||unique.has(place.id))continue;
    unique.add(place.id);
    const xy=positions.get(place.id);
    assert(xy?.length>=2&&xy.slice(0,2).every(Number.isFinite),'Missing photo anchor '+place.title);
    place.mapAnchor=xy.slice(0,2);
  }
  const photoLibrary=read('guide/library.js').replace('/* GUIDE_CATALOG */ null',()=>JSON.stringify(catalogue));
  await inlineScript('wl-mobile-lakeside-actions',[photoLibrary,read('guide/visits.js'),read('guide/gallery.js'),read('guide/pins.js'),read('mobile/interface.js'),controlArt,
    dial.replace(marker,()=>painting),read('mobile/journey.js')].join('\n'));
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
  // Keep ordinary HTML as the authoritative source and a complete fallback.
  // Only the two fragments below may also arrive in the slow-page repair.
  const presenter='<script id="wl-present-view">';
  const intro='<script id="wl-loader-3d-data"';
  const introTag='<template id="wl-view-intro">',controlsTag='<template id="wl-view-controls">';
  const templateEnd=key=>'</template><script>window.wlPresentView("'+key+'")</script>';
  if(!html.includes(presenter)){
    const start=html.indexOf(intro),middle=html.indexOf('<header>',start),end=html.indexOf('<!-- wl-stream -->',middle);
    const module=html.slice(middle,end).match(/<script type="module">[^]*?<\/script>/g);
    assert(start>0&&middle>start&&end>middle&&module?.length===1,'Missing page section');
    html=html.slice(0,start)+presenter+'</script>\n'+introTag+html.slice(start,middle)+templateEnd('intro')+
      '\n'+controlsTag+html.slice(middle,end).replace(module[0],'')+templateEnd('controls')+'\n'+module[0]+'\n'+html.slice(end);
  }
  await inlineScript('wl-present-view',read('mobile/present.js'));
  function fragment(tag,name){
    const begin=html.indexOf(tag)+tag.length,end=html.indexOf(templateEnd(name),begin);
    assert(begin>=tag.length&&end>begin,'Missing view template: '+name);
    return Buffer.from(html.slice(begin,end));
  }
  const items=[
    ['intro',fragment(introTag,'intro')],
    ['controls',fragment(controlsTag,'controls')],
    ['layout',theme],
    ['height',height],
    ['engine',Buffer.from(engine)],
    ['app',Buffer.from(code)],
    // Decode and upload the survey while the final instance data arrives.
    ['surface',mask('ground-v1.webp')],
    ['city',planar.subarray(8,8+scenery.readUInt32LE(0))],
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
  // The scene never waits for elevation at the end of an HTML transfer.
  // Each verified section can be used while subsequent ones download.
  const groups=Object.entries({
    map:['engine','height','layout','app','sites','surface','city'],land:['layout'],
    view:['intro','controls']
  }).map(([name,keys])=>{
    const members=keys.map(key=>items.find(item=>item.name===key));
    assert(members.every(Boolean),'Unknown mobile section');
    assert.equal(members.length,keys.length);
    const data=Buffer.concat(members.map(({compressed})=>compressed));
    const hash=crypto.createHash('sha256').update(data).digest();
    const file='wl-'+name+'-'+hash.toString('hex').slice(0,16)+'.bin';
    fs.writeFileSync('mobile/'+file,data);
    return [file,members.map(({name,compressed,bytes,crc})=>[
      name,compressed.length,bytes,crypto.createHash('sha256').update(compressed).digest('base64'),crc
    ])];
  });
  // Balance the two embedded transfers. The app and renderer start on
  // separate connections, leaving geometry and texture data at the tail
  // so their transfer can overlap with initializing the map.
  const split=[['engine','height','layout','sites','surface'],['app','city']];
  assert.deepEqual(split.flat().sort(),groups[0][1].map(x=>x[0]).sort());
  function publishPart(name,keys){
    const data=Buffer.concat(keys.map(key=>items.find(x=>x.name===key).compressed));
    const id=crypto.createHash('sha256').update(data).digest('hex').slice(0,16);
    const file='wl-'+name+'-'+id+'.bin';
    fs.writeFileSync('mobile/'+file,data);
    return file;
  }
  const client=publishPart('core',split[0]),districts=publishPart('district',split[1]);
  // Only pin files already available at this exact revision.
  // A 160–230 ms first byte can still precede a 10+ second map transfer.
  // Keep the inline and parser-time mobile decisions in sync.
  const appRttMs='120';
  // Keep the two requests available when a 1 Mbps link is rounded down.
  // Lower estimates and explicit data saver still get the single stream.
  const splitMbps='0.85';
  const pinned='wl-map-9e705fe16614a408.bin|wl-land-53d01b06265a8258.bin|wl-view-79c0f764f0c3ce8f.bin|wl-core-f7db45f441b00c30.bin|wl-district-b6dad948cc6e0927.bin';
  const revision=[...groups.map(item=>item[0]),client,districts].join('|')===pinned?'6082607a3609e0861f59cf93869106e20ea426a4':'';
  const early='<script id="wl-early-map">';
  if(!html.includes(early)){
    const at='<script id="wl-map-assets">';
    assert(html.includes(at));
    html=html.replace(at,early+'</script>\n'+at);
  }
  await inlineScript('wl-early-map',read('mobile/early.js')
    .replace('__WL_SPLIT_MBPS__',splitMbps)
    .replace('__WL_APP_RTT__',appRttMs).replace('__WL_REVISION__',revision).replace('__WL_FILE__',groups[0][0])
    .replace('__WL_CLIENT__',client).replace('__WL_DISTRICTS__',districts));
  const points=mask('nearby-v3.bin');
  const digest=crypto.createHash('sha256').update(points).digest('base64');
  const pointsPin=digest==='rAX1VFjGVm0D5TraqtBBIQTuDrakMePcyD6TNTACA9U='?'2765d20a29cb9046d3792015182febccac514581':'';
  // Activation removes older caches. The archive must land in the same
  // cache as the offline HTML, even when a previous worker is still active.
  const cacheName=read('westlake-ui-worker.js').match(/const cacheName='(westlake-ui-map-\d+)'/)?.[1];
  assert(cacheName,'Missing West Lake cache name');
  const relay=read('mobile/delivery.js')
    .replace('__WL_CACHE_NAME__',cacheName)
    .replace('__WL_SPLIT_MBPS__',splitMbps)
    .replace('__WL_APP_RTT__',appRttMs).replace('__WL_REVISION__',revision)
    .replace('__WL_CLIENT__',client).replace('__WL_DISTRICTS__',districts)
    .replace('__WL_SPLIT__',JSON.stringify(split))
    .replace('__WL_DIRECTORY__',JSON.stringify([pointsPin,points.length,digest]));
  const boot=read('mobile/boot.js')
    .replace('/* WL_DELIVERY */',()=>relay)
    .replace('__WL_GROUPS__',JSON.stringify(groups));
  await inlineScript('wl-map-assets',boot);
  assert(html.includes(cacheName)&&!html.includes('__WL_CACHE_NAME__'),'Offline map cache mismatch');
  stream+=js('window.wlEndTransfer?.();');
  console.log('Embedded',items.map(x=>x.name+' '+x.compressed.length).join(', '),'bytes');
  return slot(html,'<!-- wl-stream -->','<!-- /wl-stream -->','\n'+stream);
}
module.exports=embed;

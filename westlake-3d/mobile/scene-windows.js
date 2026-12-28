// One set of silk miniatures for the map, the scene controls and the studio.
// Frame and pigment live in a single coordinate system, at any display density.
function lakeWindows(){
  const prints=/* WL_SILK */;
  const paint=(content,box)=>'<svg aria-hidden="true" focusable="false" viewBox="'+box+'" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'+content+'</svg>';
  const tint=(d,fill,alpha=1)=>'<path d="'+d+'" fill="'+fill+'" opacity="'+alpha+'"/>';
  const line=(d,color,w=1,alpha=1)=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" opacity="'+alpha+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  const disc=(cx,cy,r,fill,opacity=1)=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fill+'" opacity="'+opacity+'"/>';
  const leaf=(key,x=0,y=0,w=120,h=80) => '<image width="'+w+'" height="'+h+'" x="'+x+'" y="'+y+'" preserveAspectRatio="none" href="'+prints[key]+'"/>';
  const paints = new Map();
  const src = (key, box = '0 0 120 80') => {
    const id=key+box;
    if (!paints.has(id)) {
      const view=paint(key==='shore'?leaf(key,-82,0,240,80):leaf(key),box).replace('xMidYMid meet','xMidYMid slice');
      paints.set(id,'data:image/svg+xml,'+encodeURIComponent(view));
    }
    return paints.get(id);
  };
  const image=(key,box)=>'url("'+src(key,box)+'")';
  // Only whitelisted built-in scenes can be requested as covers.
  const covers = new Map([
    ['mist-ink','shore'],['sunset-amber','sunset'],['autumn-maple','autumn'],
    ['winter-snow','winter'],['blue-hour','night'],['spring-jade','spring']
  ]);
  window.wlLakeCover=theme=>src(covers.get(theme)||'shore');
  // Custom properties live on the small region that consumes each painting.
  // Nothing in the animated map hierarchy inherits a large data URI.
  const page=document.getElementById('westlake-scenes');
  page.style.setProperty('--hl-shore','url("'+prints.shore+'")');
  for (const item of document.querySelectorAll('#westlake-season-dock [data-wl-season-quick]')) {
    item.style.setProperty('--wl-paint', image(item.dataset.wlSeasonQuick, '9 4 102 72'));
  }
  // Only prepare the larger images the first time a sheet opens.
  function onOpen(id, draw) {
    const dialog = document.getElementById(id);
    if (!dialog) return;
    const observer = new MutationObserver(() => {
      if (dialog.open) {
        observer.disconnect();
        draw(dialog);
      }
    });
    observer.observe(dialog, {attributes:true, attributeFilter:['open']});
  }
  onOpen('westlake-more-dialog', menu => {
    const scenes = {trip:'sky', 'baoshi-trails':'baoshi', directory:'noon', immersive:'night'};
    for (const [id, key] of Object.entries(scenes)) {
      menu.querySelector('[data-wl-more="'+id+'"]')?.style.setProperty('--wl-paint', image(key));
    }
  });
  onOpen('wl-spot-studio', studio => {
    for (const key of ['spring','summer','autumn','winter','sunrise','noon','day','sunset','night','mist']) {
      studio.style.setProperty('--wl-' + key, image(key==='mist'?'now':key));
    }
  });


  // Scale the painting inside the clipping path, including the brass details.
  const frame=(key,box,edge,art,detail,back='')=>paint(back+
    '<defs><clipPath id="hl-cut-'+key+'">'+tint(edge,'#fff')+'</clipPath></defs>'+
    '<g clip-path="url(#hl-cut-'+key+')">'+art+'</g>'+detail,box);
  const brass='#906e46', pearl='#fff2d1', wood='#755333';
  const silk=(key,month)=>{
    const edge='M42 2a34 34 0 1 1 0 68a34 34 0 1 1 0-68Z';
    const stamp=key==='month'?disc(42,36,20,'#fff7dc',.93)+
      '<text x="42" y="44" text-anchor="middle" fill="#1a453e" style="font:500 26px Georgia,serif">'+month+'</text>':'';
    return frame(key,'0 0 84 90',edge,leaf(key==='month'?'now':key,-10,1,104,70)+stamp,
      line(edge,brass,1.4)+line('M42 4a32 32 0 1 1 0 64a32 32 0 1 1 0-64Z',pearl,1,.81)+
      tint('M36 68Q42 70 48 68L45 74H39Z',wood)+line('M38 70H46M40 73H44','#d8b47a',1.3),
      line('M42 68V86',wood,4)+line('M41.4 71V86','#ebc891',1.45)+
      line('M44 82Q53 80 51 85L51 88',brass,1.3)+disc(51,85,2.4,'#aa4c38'));
  };
  // The weather series uses the four lobes of a garden's begonia window.
  const weather=(key)=>{
    const edge='M34 11C23 8 10 18 12 29C-2 35-2 57 12 63C10 74 23 84 34 81C41 95 65 95 72 81C83 84 96 74 94 63C108 57 108 35 94 29C96 18 83 8 72 11C65-3 41-3 34 11Z';
    const art=key==='day'?leaf(key,-39,1,146,111):
        key==='night'?leaf(key,-21,0,150,108):leaf(key,-16,0,140,94);
    return frame(key,'0 0 106 92',edge,art,line(edge,brass,1.65)+
      '<g transform="translate(2.4 2.2) scale(.955)">'+line(edge,pearl,1.3,.85)+'</g>');
  };
  const scroll=(key)=>{
    const edge='M15 6H105Q105 13 116 13V67Q105 67 105 74H15Q15 67 4 67V13Q15 13 15 6Z';
    return frame(key,'0 0 120 80',edge,leaf(key),line(edge,brass,1.25)+
      line('M17 8H103Q104 14 114 15V65Q104 66 103 72H17Q16 66 6 65V15Q16 14 17 8Z',pearl,1.12,.9));
  };
  // Bamboo ribs meet at a single pin, below the painted silk arc.
  const edge='M1 32A75 75 0 0 1 119 32L77 66Q60 54 43 66Z';
  const tip=(slot,r)=>{
    const a=(slot-7)*7.3*Math.PI/180;
    return (60+r*Math.sin(a)).toFixed(1)+' '+(79-r*Math.cos(a)).toFixed(1);
  };
  const rays=Array.from({length:15},(_,i)=>'M60 79L'+tip(i,26)).join('');
  const ribs=line(rays,wood,2.25)+line(rays,'#eac58c',.82);
  const pleat=offset=>Array.from({length:14},(_,i)=>
    'M60 79L'+tip(i+offset,79)+' '+tip(i+offset+.46,79)+'Z').join('');
  const folds=tint(pleat(0),pearl,.13)+tint(pleat(.5),'#362211',.075);
  const fan=(key,imageKey)=>frame(key,'0 0 120 84',edge,leaf(imageKey,0,1,120,key==='now'?72:76)+folds,
    line(edge,brass,1.1,.9)+line('M3 32A73 73 0 0 1 117 32M42 63Q60 50 78 63',pearl,1.2,.84)+
    line('M60 79L1 32M60 79L119 32',wood,2.5)+line('M60 78L2 32M60 78L118 32','#e4bd77',.88)+
    disc(60,79,4,wood)+disc(60,79,2.85,'#e4b366')+disc(60,79,1.22,pearl),ribs);
  return (key,minute,month,rise,set)=>{
    if(['perspective','top','sky'].includes(key))return scroll(key);
    if(['month','spring','summer','autumn','winter'].includes(key))return silk(key,month);
    if(['day','night','rain','snow'].includes(key))return weather(key);
    const now=minute<rise||minute>set?'night':minute<rise+80?'sunrise':minute>set-80?'sunset':'now';
    return fan(key,key==='now'?now:key);
  };
}

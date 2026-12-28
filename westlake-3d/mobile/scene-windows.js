// Each window is a tiny illustration at the size of the control, not a map
// capture. Paint a row on first use only. No extra fonts or image transfers.
function lakeWindows(){
  const paint=(content,box)=>'<svg aria-hidden="true" focusable="false" viewBox="'+box+'" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'+content+'</svg>';
  const tint=(d,fill,alpha=1)=>'<path d="'+d+'" fill="'+fill+'" opacity="'+alpha+'"/>';
  const line=(d,color,w=1,alpha=1)=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" opacity="'+alpha+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  const disc=(cx,cy,r,fill,opacity=1)=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fill+'" opacity="'+opacity+'"/>';
  const at=(x,y,s,d,rot=0)=>'<g transform="translate('+x+' '+y+') rotate('+rot+') scale('+s+')">'+d+'</g>';
  const stops=(id,start,air,end)=>'<defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+start+'"/><stop offset=".58" stop-color="'+air+'"/><stop offset="1" stop-color="'+end+'"/></linearGradient></defs>'+tint('M0 0H120V84H0Z','url(#'+id+')');
  const paper='#fff7da',snow='#fbfffb';
  const colors={
    now:['#7db8bc','#fff4d5','#79afa1','#377f78','#113f42'],
    sunrise:['#efaf72','#ffeab8','#e7a36f','#c85b3c','#783934'],
    noon:['#7fbcc8','#f6f7d6','#8bbcb0','#247a82','#214753'],
    sunset:['#806278','#f7bc83','#b96051','#964050','#422839'],
    night:['#111b49','#406999','#10405e','#172d5a','#07192e'],
    mist:['#658b91','#eef3e5','#9fb9b5','#527b78','#153e45'],
    rain:['#668c9a','#e8efe5','#72a1a7','#53808a','#213f50'],
    snow:['#82a8cc','#eef7ff','#accbdb','#5786a9','#25455c'],
    spring:['#f1b6b4','#fff1d8','#e6aca4','#b05155','#542d39'],
    summer:['#8ecfc4','#f0f5cf','#4aaf95','#20806e','#034f4c'],
    autumn:['#e5a959','#fff0bb','#d68f53','#aa482a','#772726'],
    winter:['#8daec8','#fafafa','#91b5c8','#466f91','#244a62']
  };
  const peaks=(hills,ink)=>tint('M-2 35Q10 37 20 31L29 27 42 34Q53 39 60 36L72 29 79 31 95 22 108 29 123 24V52H-2Z',hills,.25)+
    tint('M-1 24L9 28 24 41 38 38 52 44 72 35 80 38 104 31 121 43V54H-1Z',hills,.5)+
    tint('M-1 36L20 42 27 41 54 50 65 48 84 44 94 40 103 42 121 34V53H-1Z',hills,.73)+
    tint('M-1 44Q21 45 39 51L64 53H-1ZM121 40Q108 42 99 47L94 46Q83 52 69 53H121Z',ink,.6);
  const ripples=()=>line('M5 59h14m12 0h13m29 1h18m3 2h14M15 72h23m6-5h11m4 10h19m16-4h19M58 55h10',snow,1.2,.68);
  const birds=(x,y,ink,s=1)=>at(x,y,s,line('M0 4q5 0 7 4 2-6 8-6M14 0q3 0 4 2 2-3 5-3',ink,1.6));
  const reflection=(x,c)=>at(x,55,1,tint('M-8 0H10L4 2H-11ZM-5 4H13L7 6H-9ZM-12 9H9L2 11H-14ZM-3 14H8L5 16H-6ZM-9 19H3L-6 21Z',c,.85));
  const skiff=(x,y,s,c,hood)=>at(x,y,s,
    tint('M-28-5Q-7-2 28-6L20 0H-19ZM-12-6Q-11-17-3-16L9-15Q15-15 17-6Z',c)+
    tint('M-4-6Q-5-13-10-13Q-9-17 5-16Q11-16 12-6Z',hood)+
    line('M-5-15Q0-14 1-6M2-15Q7-14 7-7',c,1.5,.76)+
    disc(-18,-14,2.6,c)+tint('M-22-6L-20-12L-17-13L-14-6Z',c)+line('M-16-12L-31 2M-17 4h29m-7 3H-6',c,1.45));
  const willow=(x,y,s,c)=>at(x,y,s,
    tint('M-2-1L65-1Q55 5 45 5Q26 4 17 16L1 33Z',c)+
    line('M-2 17Q30-6 63 2M18 10Q29 22 15 41M32 5Q40 10 32 32M44 4Q50 10 50 23M9 9Q16 19 5 38',c,1.35)+
    tint('M20 11Q32 17 22 26ZM21 22Q13 22 16 34ZM19 29Q22 38 13 47ZM34 8Q28 15 35 22ZM36 15Q44 20 32 32ZM46 6Q58 14 50 25ZM47 10Q41 11 44 20ZM10 18Q19 28 6 37ZM58 2Q70 4 64 13Z',c));
  const bridge=(x,y,s,c,cold=false)=>at(x,y,s,
    tint('M-62 2V-3Q-41-3-25-13Q0-29 25-13Q41-3 62-3V2H16A16 15 0 0 0-16 2Z',c)+
    tint('M-33 3H-16Q-13 15 1 17Q-13 17-33 3ZM33 3H16Q15 15 1 17Q13 17 33 3Z',c,.38)+
    line('M-55-8Q-44-8-25-18Q0-34 25-18Q44-8 55-8M-41-6v-6m13 0v-6m14 2v-9M0-20v-8m14 12v-9m14 13v-6m13 12v-6',c,1.7)+
    (cold?line('M-61-4Q-43-4-25-14Q0-30 25-14Q42-4 61-4',snow,4):''));
  const tower=(x,y,s,c,lit=false)=>at(x,y,s,
    tint('M-9 0L-6-15-4-43H4L6-15 9 0Z',c)+
    [0,1,2,3,4].map(i=>at(0,-11-i*8,1-i*.095,tint('M-16 0Q-5-1-2-9H2Q5-1 16 0Q4 6-16 0',c)+
      (lit?line('M-5 4h2m2 0h2m2 0h2','#ffcd72',2):''))).join('')+
    line('M0-45V-57',c,2.2)+disc(0,-53,1.8,c));
  const pavilion=(x,y,s,c)=>at(x,y,s,
    tint('M-26-15Q-10-15 0-30Q9-15 26-15L17-11H-17ZM-20-1H20L24 2H-25Z',c)+
    line('M-14-12V0m8 0v-12m11 0V0m9 0v-12M-16-5H16M0-25v-7',c,2));
  const bank=(c,lit)=>tint('M1 55Q26 53 58 53L66 50 71 51Q74 46 80 45L85 47Q86 42 91 44L104 42 110 48 124 40V56Z',c)+
    (lit?line('M73 54h2m4 0h1m4 0h2m4 0h4m5 0h1m6-1h4','#ffbc51',2):'');
  const weather=(cold)=>Array.from({length:cold?27:25},(_,i)=>{
    const x=(i*43+6)%117,y=(i*i*2+13*i+8)%75;
    return cold?disc(x,y,1.1+(i%4)*.31,snow,.93):line('M'+x+' '+y+'l-4 11',snow,1.15,.68);
  }).join('');
  const plum=c=>{
    const petal='#ce4c59';
    const flower=(x,y,s,rot,shade)=>at(x,y,s,[0,72,144,216,288].map(a=>at(0,0,1,tint('M0 2C-12-3-10-16-2-14L0-11 3-14C12-15 11-3 0 2Z',shade),a)).join('')+
      disc(0,0,4,'#a4332c')+disc(1,-1,2,'#ffe39b')+line('M-6-3l3 1m7 1 3-2M0 4v2M-2-4l1-3','#fba990',1.7),rot);
    return tint('M0 84V66L26 49 48 39 61 19 54 38 71 35 87 25 100 23 91 27 73 38 58 43 42 48ZM26 57L34 28 31 16 37 29 34 46Z',c)+
      line('M6 71Q52 55 68 55L76 48M35 31L47 21 52 12M49 46L40 32M67 37L71 22 80 14M81 31L92 32',c,1.7)+
      line('M18 50Q40 38 54 36L70 33M76 30L88 23','#763d46',2)+
      flower(37,31,.78,10,petal)+flower(56,43,1.06,23,petal)+flower(80,27,.81,5,'#ef7a91')+
      flower(29,55,.65,8,'#fff0e4')+flower(63,19,.51,22,petal)+flower(78,51,.52,0,petal)+
      disc(97,24,3.8,petal)+disc(44,15,3.2,petal)+disc(91,41,2.4,petal)+disc(58,65,2,petal);
  };
  const lotus=c=>
    tint('M-5 68Q20 42 46 62L26 63 48 66Q26 78-5 76ZM65 73Q74 54 120 54V75Q106 68 95 66L105 77Q76 79 65 73Z',c)+
    tint('M4 77Q32 64 63 71Q52 86 23 85H5Z','#348368')+
    line('M54 72Q62 62 58 48M85 66Q89 58 84 38',c,2)+
    tint('M60 54C41 56 34 46 30 33Q42 34 48 39L41 24Q51 25 58 34L66 18 70 32Q77 26 83 27L76 38 86 36Q80 53 60 54ZM84 46Q74 40 86 23Q95 40 84 46Z','#cf4671')+
    tint('M59 53Q40 52 38 40Q47 40 55 48Q44 35 46 30Q56 34 60 46Q62 37 76 32Q73 40 65 48L80 40Q74 51 59 53Z','#ffc4c8')+
    tint('M60 47Q53 41 61 25Q71 35 60 47Z','#fa7399')+
    line('M43 74h26m-18 5h12m23-43v-6',paper,1.7);
  const maple=c=>{
    const leaf=(x,y,s,r,color)=>at(x,y,s,tint('M0 4L-13 12-10 6-21 3-12 0-20-11-6-6-1-23 5-6 17-13 12-2 21-2 11 5 14 10Z',color)+line('M1 12L-1-15M0 2L12-6M0 1L-12-6','#ffd68b',1.1,.8),r);
    return tint('M120 0V10L94 14 74 26 60 49 65 30 40 21 64 23 82 11 86 0Z',c)+
      line('M101 6Q96 24 79 43M66 26L43 38M69 24L53 11M95 14L110 24',c,2)+
      leaf(69,42,1.05,190,'#ba3022')+leaf(49,31,.86,238,'#ed6a26')+leaf(90,47,.66,161,'#db4921')+
      leaf(74,17,.8,126,'#cf441f')+leaf(36,54,.38,-10,'#ca371c');
  };
  const snowyPavilion=c=>{
    const pine=(x,y,s)=>at(x,y,s,tint('M0-34L-7-20H-4L-11-10H-6L-15 0H15L6-10H11L4-20H7Z',c)+
      tint('M0-34L-5-24 0-26 5-24ZM-7-15L-2-22-3-18 4-19 7-15ZM-10-5L-4-12-6-7 3-9 10-5Z',snow));
    return tint('M0 51Q68 42 128 56V60Q77 69 36 66L0 61Z',c)+
      tint('M-3 49Q13 44 35 47L68 51 80 46 121 48V57Q86 54 61 62L39 56 0 55Z','#ecfaff')+
      pine(25,53,.96)+pine(31,56,.68)+pine(92,52,1.18)+pine(103,55,.9)+
      tint('M46 52V37H74V53Z','#aa3025')+
      line('M51 43h5m7 0h5M51 47h5m7 0h5','#ffc777',2.25)+
      at(60,52,1.02,tint('M-27-16Q-11-17 0-33Q10-17 27-16L18-12H-18ZM-20-1H20L24 3H-25Z',c)+
        line('M-15-13V0m14 0v-13m16 0V0M0-27v-10',c,2.8)+line('M-26-18Q-8-21 0-32Q12-20 26-18',snow,3.5))+
      line('M44 62h21m-7 4h16m-24 4h13','#a65650',1.9,.64)+weather(true);
  };
  // The two projections share the causeway and the marker.
  const projection=(flat,ink)=>{
    const water='M38 25Q47 17 54 22L62 20 80 22Q91 30 89 41Q74 44 68 53L61 66Q53 63 51 56L43 57 42 62 29 58 32 50 25 48 28 42 35 41 29 37Z';
    const chart=tint('M-8-22H137V112H-8Z','#a3bfab')+
      tint('M-6 63Q43 77 54 61L65 63 71 46 87 33Q91 16 70 12Q86 2 127-4V111H-7Z','#edd3a3')+
      line('M16 14L45 52 66 68 102 73M47 86L114 9M-4 71Q28 53 48 3M54 4L74 14 90 23 122 58M96-9L120 14M87 46L120 68M67 86L123 17M69-1Q90 15 113 1M12 64C0 51 33 42 21 20',paper,2.6)+
      tint(water,'#298183')+line('M50 18L34 61M49 23L65 29 83 21',paper,2.15)+
      tint('M53 39l7 1 1 5-6 1-4-2ZM35 33l8-8-2 9Z','#c4d3a3')+
      tint('M-8 77L31 74 78 82Q99 83 104 61L105 47 115 37 112-7H132V100H-7Z','#65acaf');
    const pin=(x,y)=>at(x,y,1,tint('M0 0C-4-8-10-10-10-17A10 10 0 0 1 10-17C10-10 4-8 0 0','#d34b2d')+disc(0,-17,4.3,'#ffedcf'));
    if(flat)return chart+pin(71,43)+line('M51 50L70 46M43 46L39 53M70 47L65 56','#92e0d3',1.3);
    const block=(x,y,h)=>at(x,y,1,
      tint('M-4 0L-4-'+h+'l4-2 4 2v'+h+'L0 2Z','#719599')+
      tint('M-4 0L-4-'+h+'l4 2V2Z','#f5dfb1')+
      tint('M-4-'+h+'l4-2 4 2-4 2Z','#ffffdf'));
    return '<g transform="matrix(1.19 .16 -.63 .87 21 0)">'+chart+'</g>'+
      tint('M-5 45L15 18 20 25 31 10 47 29 53 21 64 35 35 43 21 54Z','#60956c')+
      tint('M7 37L15 18 27 40 35 37 31 10 48 35 35 44 23 52Z','#275e53')+
      tint('M24 21L31 10 38 18 34 17 31 22 29 18ZM47 29L53 21 57 27 53 25Z','#cee0b8')+
      block(88,36,15)+block(95,38,23)+block(102,39,14)+block(83,42,10)+block(92,45,16)+block(100,48,10)+
      tint('M44 44Q59 35 69 42L75 49 62 50Z','#3e7152')+tower(60,44,.49,ink)+
      line('M12 61L34 59 62 67 72 66 92 59M72 49l8 3',snow,1.6);
  };
  const mood=key=>({
    day:'noon',month:'now',sky:'now',perspective:'now',top:'now'
  })[key]||key;
  function scene(key,now,month){
    const [sky,air,lake,hills,ink]=colors[key==='now'?now:mood(key)];
    const night=key==='night'||key==='now'&&now==='night';
    const id='wl-wash-'+key;
    let result=stops(id,sky,air,lake);
    if(key==='top'||key==='perspective')return result+projection(key==='top',ink);
    const [x,y,r,color]={
      sunrise:[51,38,15,'#f17c3f'],sunset:[46,34,17,'#ffdf81'],
      noon:[53,26,9,paper],now:[74,29,10.5,night?paper:'#f09a50'],
      night:[52,28,14,'#fff9cb'],sky:[76,23,11,'#fca04d'],day:[57,27,12,'#f1a14d']
    }[key]||[];
    if(r)result+=disc(x,y,r+5,color,.18)+disc(x,y,r,color);
    if(night)result+=line('M25 17h4m-2-2v4m67 12h5m-2-2v4m-58-23h3m-1-1v2',snow,1.2,.8);
    result+=peaks(hills,ink)+ripples();
    if(r)result+=reflection(x,night?'#ffdb73':color);
    switch(key){
      case 'now':
        return result+willow(0,0,.89,ink)+birds(44,21,ink,.63)+skiff(59,60,.84,ink,'#dd9650');
      case 'mist':
        return result+tower(89,49,.45,ink)+tint('M0 32Q39 49 121 33V52Q38 60 0 45Z','#f8fbef',.48)+
          willow(0,0,.72,ink)+birds(47,27,ink,.6)+skiff(60,61,.92,ink,'#bf754e');
      case 'sunrise':
        return result+birds(71,23,ink,.74)+tint('M0 38Q23 39 35 50L45 53H0Z',ink)+
          tint('M51 60L82 57 78 62H60ZM71 56L72 31 75 56Z',ink)+tint('M70 56H55Q65 47 70 32Z',paper);
      case 'noon':
        return result+birds(70,25,ink,.74)+bridge(61,53,.84,ink)+willow(0,0,.76,ink);
      case 'sunset':
        return result+bank(ink,false)+tower(84,48,.52,ink)+birds(23,28,ink,.61);
      case 'month':
        return result+disc(63,31,18,paper,.94)+willow(6,-4,.83,ink)+tower(87,49,.44,ink)+
          '<text x="63" y="38" fill="'+ink+'" text-anchor="middle" style="font:600 23px Georgia,serif">'+month+'</text>'+
          skiff(57,60,.55,ink,'#c9844d');
      case 'spring':return result+plum(ink);
      case 'summer':return result+lotus(ink);
      case 'autumn':return result+maple(ink);
      case 'winter':return result+snowyPavilion(ink);
      case 'day':
        return result+birds(31,25,ink,.66)+bank(ink,false)+pavilion(83,48,.82,ink)+skiff(45,61,.52,ink,'#af5533');
      case 'night':
        return result+bank(ink,true)+tower(85,49,.53,ink,true)+skiff(49,63,.47,ink,'#e9a43e');
      case 'rain':
        return result+willow(0,0,1,ink)+line('M66 60V41',ink,2.1)+
          tint('M43 43Q49 31 66 29Q82 31 90 43L85 42 78 45 71 43 66 44 61 43 53 45 48 42Z','#d94d2f')+
          line('M52 42Q56 32 65 30L76 43M66 27V30','#8d3224',1.3)+
          skiff(64,63,.85,ink,'#ba8062')+weather(false);
      case 'snow':return result+bridge(60,54,.85,ink,true)+weather(true);
      case 'sky':return result+willow(0,0,1.16,ink)+tower(100,51,.42,ink)+skiff(61,64,1.08,ink,'#e5a04e');
    }
    return result;
  }
  const paints = new Map();
  const src = (key, box = '0 0 120 81') => {
    const id = key + box;
    if (!paints.has(id)) {
      const view = paint(scene(key, 'now', 1), box).replace('xMidYMid meet', 'xMidYMid slice');
      paints.set(id, 'data:image/svg+xml,' + encodeURIComponent(view));
    }
    return paints.get(id);
  };
  const image = (key, box) => 'url("' + src(key, box) + '")';
  // Only the six built-in scene names can become image URLs. Personal fields
  // are rendered as text, separately from the illustration.
  const covers = new Map([
    ['mist-ink','mist'],['sunset-amber','sunset'],['autumn-maple','autumn'],
    ['winter-snow','winter'],['blue-hour','night'],['spring-jade','spring']
  ]);
  window.wlLakeCover = theme => src(covers.get(theme) || 'mist');
  // The small frames and the fan panel share one set of drawings.
  for (const item of document.querySelectorAll('#westlake-season-dock [data-wl-season-quick]')) {
    item.style.setProperty('--wl-paint', image(item.dataset.wlSeasonQuick, '10 1 100 70'));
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
    const prints = {trip:'now', 'baoshi-trails':'sunset', directory:'noon', immersive:'night'};
    for (const [id, key] of Object.entries(prints)) {
      menu.querySelector('[data-wl-more="'+id+'"]')?.style.setProperty('--wl-paint', image(key));
    }
  });
  onOpen('wl-spot-studio', studio => {
    for (const key of ['spring','summer','autumn','winter','sunrise','noon','day','sunset','night','mist']) {
      studio.style.setProperty('--wl-' + key, image(key));
    }
  });

  // One illustration per button. Frames use local coordinates so the art and
  // its rim stay together at narrow widths and when switching orientation.
  const frame=(key,box,edge,art,detail,back='')=>paint(back+
    '<defs><clipPath id="hl-cut-'+key+'">'+tint(edge,'#fff')+'</clipPath></defs>'+
    '<g clip-path="url(#hl-cut-'+key+')">'+art+'</g>'+detail,box);
  const silk=(key,art)=>{
    const edge='M41.5 3a34 34 0 1 1 0 68a34 34 0 1 1 0-68Z';
    return frame(key,'0 0 84 87',edge,at(-15,-1,.95,art),
      line('M41.5 69V84','#906439',4)+line('M41 71V84','#e9c48a',1.6)+
      line(edge,'#97754b',1.4)+line('M41.5 5a32 32 0 1 1 0 64a32 32 0 1 1 0-64Z','#fff3ce',1,.76)+
      tint('M37 69Q42 68 46 69L44 75H39Z','#976838')+line('M39 71H44M40 74H43','#f9dfaa',1));
  };
  const scroll=(key,art)=>{
    const edge='M14 4H106Q106 12 116 12V68Q106 68 106 76H14Q14 68 4 68V12Q14 12 14 4Z';
    return frame(key,'0 0 120 80',edge,art,line(edge,'#957041',1.5)+
      line('M16 6H104Q105 13 114 14V66Q105 67 104 74H16Q15 67 6 66V14Q15 13 16 6Z','#fff5d5',1,.96));
  };
  // The paper is an annular sector. Folds fan out from the brass pivot,
  // with the bamboo showing through below the painted arc.
  const edge='M1 32A75 75 0 0 1 119 32L77 66Q60 53 43 66Z';
  // Join like strokes so opening both sets of fans adds only four paths
  // per fold pattern, even on devices rendering SVG on the CPU.
  const tip=(slot,r)=>{
    const a=(slot-6)*8.5*Math.PI/180;
    return (60+r*Math.sin(a)).toFixed(1)+' '+(79-r*Math.cos(a)).toFixed(1);
  };
  const rays=Array.from({length:13},(_,i)=>'M60 79L'+tip(i,28)).join('');
  const ribs=line(rays,'#936131',2.5)+line(rays,'#eac58c',.88);
  const pleat=offset=>Array.from({length:12},(_,i)=>
    'M60 79L'+tip(i+offset,79)+' '+tip(i+offset+.5,79)+'Z').join('');
  const folds=tint(pleat(0),'#fff4ce',.117)+tint(pleat(.5),'#452909',.069);
  const fan=(key,art)=>frame(key,'0 0 120 84',edge,at(0,-6,1,art)+folds,
    line(edge,'#84592d',1.15,.84)+line('M3 32A73 73 0 0 1 117 32','#ffeabd',1.3,.95)+
    line('M60 79L1 32M60 79L119 32','#81532b',2.5)+
    line('M60 78L2 32M60 78L118 32','#ecc581',1.1)+
    disc(60,79,4.3,'#774b2a')+disc(60,79,3,'#e4b366')+disc(60,79,1.3,'#ffefd5'),ribs);
  const framed=(key,now,month)=>{
    const art=scene(key,now,month);
    if(['perspective','top','sky'].includes(key))return scroll(key,art);
    if(['month','spring','summer','autumn','winter'].includes(key))return silk(key,art);
    return fan(key,art);
  };
  return (key,minute,month,rise,set)=>{
    const now=minute<rise||minute>set?'night':minute<rise+80?'sunrise':minute>set-80?'sunset':'now';
    return framed(key,now,month);
  };
}

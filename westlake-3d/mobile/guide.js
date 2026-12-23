// Runs from the document itself, including when module downloads or WebGL fail.
// Never marks the WebGL scene as ready. A user already exploring stays in control.
(function startGuide({map,data,W,H,left,top,scale,dy}){
  const host = document.createElement('div');
  const picture = new Image();
  picture.src=map;
  if (picture.decode) picture.decode().catch(()=>{});
  host.id = 'lake-guide';
  const root = host.attachShadow({mode:'open'});
  const $ = key => root.getElementById(key);
  let active=false, used=false, ready=false, failed=false, initTimer;
  let selected, zoom=1, cx=0, cy=0, frame, width, height, base, dragging;
  const pointers=new Map();
  const pin = ([title,x,y,label])=>({title,x:(x-left)*scale,y:(top-y)*dy,label,lon:x,lat:y});
  const points=data.map(pin);
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function center(){
    zoom=1;cx=(120.141-left)*scale;cy=(top-30.2455)*dy;
    selected=null; render();
  }
  function render(){
    if(!active||frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      width=host.clientWidth; height=host.clientHeight;
      base=Math.min(width/485,height/624)*zoom;
      cx=clamp(cx,0,W);cy=clamp(cy,0,H);
      const x=width/2-cx*base, y=height*.48-cy*base;
      $('map').style.transform='translate3d('+x+'px,'+y+'px,0) scale('+base+')';
      const rects=[];
      const list = selected ? [selected].concat(points) : points;
      const buttons=document.createDocumentFragment();
      for(const p of list){
        if(!p.label&&p!==selected&&zoom<1.35)continue;
        const u=Math.round(x+p.x*base),v=Math.round(y+p.y*base);
        if(u<9||v<104||u>width-9||v>height-(selected?144:98))continue;
        const text=(p.label||p.title.split(' · ')[0]).slice(0,8);
        const w=14+text.length*12;
        const l=clamp(u,8+w/2,width-8-w/2);
        if(rects.some(r=>Math.abs(r.x-l)<(w+r.w)/2+7&&Math.abs(r.y-v)<43))continue;
        rects.push({x:l,y:v,w});
        const button=document.createElement('button');
        button.className=p===selected?'marker chosen':'marker';
        button.textContent=text;
        button.style.cssText='left:'+l+'px;top:'+v+'px;--pin:'+(u-l)+'px';
        button.onclick=()=>select(p);
        buttons.appendChild(button);
      }
      $('pins').replaceChildren(buttons);
      $('card').hidden=!selected;
      if(selected){
        $('title').textContent=selected.title;
        $('coords').textContent=selected.lat.toFixed(5)+'° N  ·  '+selected.lon.toFixed(5)+'° E';
      }
    });
  }
  function select(p){
    used=true;selected=p;cx=p.x;cy=p.y;zoom=Math.max(1.7,zoom);
    $('results').hidden=true;$('search').blur();$('search').value='';
    render();
  }
  function search(){
    const q=$('search').value.trim().toLowerCase(), el=$('results');
    el.replaceChildren();el.hidden=false;
    const items=points.filter(p=>q?p.title.toLowerCase().includes(q):p.label);
    for(const p of items){
      const button=document.createElement('button');
      button.textContent=p.title;
      button.onclick=()=>select(p);el.appendChild(button);
    }
    if(!items.length)el.textContent='未找到这个地点，试试其他名称';
  }
  function point(){
    const [a,b]=pointers.values();
    return b ? [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])] : a;
  }
  function controls(){
    const panel=$('panel');
    panel.onpointerdown=e=>{
      used=true;
      if(!e.target.closest('#bar')){$('results').hidden=true;$('search').blur()}
    };
    const canvas=$('pane');
    canvas.onpointerdown=e=>{
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,[e.clientX,e.clientY]);
      dragging=point();
    };
    canvas.onpointermove=e=>{
      if(!pointers.has(e.pointerId))return;
      pointers.set(e.pointerId,[e.clientX,e.clientY]);
      const a=point(),before=zoom;
      if(a[2]&&dragging[2])zoom=clamp(zoom*a[2]/dragging[2],.65,8);
      const k=Math.min(width/485,height/624)*before;
      cx+=(dragging[0]-width/2-(a[0]-width/2)*before/zoom)/k;
      cy+=(dragging[1]-height*.48-(a[1]-height*.48)*before/zoom)/k;
      dragging=a;render();
    };
    canvas.onpointerup=canvas.onpointercancel=e=>{pointers.delete(e.pointerId);dragging=point()};
    $('in').onclick=()=>{zoom=Math.min(zoom*1.5,8);render()};
    $('out').onclick=()=>{zoom=Math.max(zoom/1.5,.65);render()};
    $('reset').onclick=center;
    $('search').onfocus=()=>{used=true;search()};
    $('search').oninput=search;
    $('search').onkeydown=e=>{if(e.key==='Enter')$('results').firstElementChild?.click()};
    $('close').onclick=()=>{selected=null;render()};
    $('copy').onclick=async()=>{
      if(!selected)return;
      const value=selected.lat.toFixed(6)+', '+selected.lon.toFixed(6);
      try{
        await navigator.clipboard.writeText(value);
        $('copy').textContent='已复制';
        setTimeout(()=>$('copy').textContent='复制坐标',1600);
      }catch{window.prompt('复制地点坐标',value)}
    };
    $('mode').onclick=()=>{
      if(ready)close();
      else if(failed)location.reload();
    };
    window.addEventListener('resize',render);
  }
  function close(){
    active=false;
    window.removeEventListener('resize',render);
    host.remove();
    document.documentElement.removeAttribute('data-guide');
    document.querySelectorAll('[data-guide-inert]').forEach(el=>{
      el.inert=false; el.removeAttribute('data-guide-inert');
    });
  }
  function status(){
    $('mode').disabled=!ready&&!failed;
    $('mode').textContent=ready?'进入 3D':failed?'重试 3D':'3D 加载中';
    $('reason').textContent=ready?'三维地图已就绪':failed?'3D 暂不可用，可继续使用导览图':'正在准备完整三维地图';
  }
  function open(error){
    if(ready&&!active)return;
    if(error)failed=true;
    if(!active){
      active=true;
      window.wlStopLoader?.();
      document.documentElement.dataset.guide='active';
      for(const el of document.querySelectorAll('body > header, body > main')){
        if(!el.inert){el.inert=true;el.dataset.guideInert=''}
      }
      host.style.cssText='position:fixed!important;inset:0!important;z-index:2147483646!important;display:block!important;visibility:visible!important;pointer-events:auto!important;opacity:1!important;overflow:hidden!important;background:#e5ecdc!important';
      root.innerHTML=`
      <style>
        *{box-sizing:border-box}
        #panel{position:absolute;inset:0;color:#163f38;font:14px system-ui,"PingFang SC",sans-serif;overflow:hidden;isolation:isolate}
        button,input{font:inherit;color:inherit;appearance:none;border:0;background:transparent}
        button{cursor:pointer;min-width:42px;min-height:42px}
        button:active{opacity:.73}
        [hidden]{display:none!important}
        #pane,#pins{position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none}
        #map{max-width:none;display:block;transform-origin:0 0;pointer-events:none}
        #pins{pointer-events:none}
        .marker{min-width:auto;min-height:0;position:absolute;transform:translate(-50%,-145%);font-size:12px;font-weight:600;line-height:24px;white-space:nowrap;padding:0 7px;background:#fffef3ed;border-radius:9px;pointer-events:auto;box-shadow:0 2px 9px #142e3020}
        .marker:after{content:"";position:absolute;top:calc(100% + 6px);left:calc(50% + var(--pin) - 5px);width:7px;height:7px;border:2px solid #fff;border-radius:50%;background:#216858;box-shadow:0 1px 5px #1234}
        .chosen,.chosen:after{background:#ac442a;color:white}
        #bar,#card,#tools,#mode{position:absolute;border-radius:18px;background:#fffdf5f7;box-shadow:0 4px 20px #18382b22}
        #bar{top:calc(12px + env(safe-area-inset-top));left:13px;right:13px;z-index:3;padding:5px 14px}
        .row{display:flex;gap:12px;align-items:center}
        b{font:600 18px "Songti SC","SimSun",serif;white-space:nowrap;letter-spacing:.08em}
        b:before{content:"湖";font:14px serif;background:#ab482d;color:#fff;border-radius:6px;padding:3px;margin-right:7px}
        #search{width:100%;min-width:0;flex:1;padding:0 0 0 12px;height:40px;background:linear-gradient(#20463624,#20463624) left/1px 18px no-repeat}
        #results{max-height:49vh;overflow:auto;overscroll-behavior:contain}
        #results button{display:block;width:100%;min-height:46px;border-top:1px solid #2e513519;text-align:left}
        #tools{right:14px;bottom:calc(151px + env(safe-area-inset-bottom));display:grid;font-size:21px}
        #reset{font-size:13px}
        #card{z-index:1;bottom:calc(78px + env(safe-area-inset-bottom));left:13px;right:13px;padding:14px 12px 14px 16px;gap:4px}
        #card>div{flex:1;min-width:0}
        #coords{font-size:11px;opacity:.85;display:block;margin-top:5px}
        #title{font-weight:600;font-size:16px}
        #copy,#mode{background:#174c43;color:white;font-size:13px;border-radius:14px;padding:0 12px}
        #mode{right:13px;bottom:calc(22px + env(safe-area-inset-bottom));z-index:2}
        #foot{position:absolute;inset:auto 0 0;background:linear-gradient(transparent,#f7f5e9ed 45%);padding:45px 14px calc(8px + env(safe-area-inset-bottom));font-size:12px;pointer-events:none}
        #reason{margin:3px 0 8px;color:#365349}
        small{font-size:10px}
      </style>
      <div id="panel">
        <div id="pane"><img id="map" alt="西湖导览图" draggable="false"></div><div id="pins"></div>
        <div id="bar"><div class="row"><b>西湖光景</b><input id="search" type="search" aria-label="搜索景点" placeholder="搜索景点或机位" autocomplete="off"></div><div id="results" hidden></div></div>
        <div id="tools"><button id="in" aria-label="放大">＋</button><button id="out" aria-label="缩小">−</button><button id="reset">全湖</button></div>
        <div id="card" class="row" hidden><div><div id="title"></div><span id="coords"></span></div><button id="copy">复制坐标</button><button id="close" aria-label="关闭">×</button></div>
        <button id="mode" disabled></button>
        <div id="foot"><strong>西湖导览图</strong><div id="reason" role="status"></div><small>© OpenStreetMap · Overture · Copernicus DEM</small></div>
      </div>`;
      picture.id='map';picture.alt='西湖导览图';picture.draggable=false;
      picture.width=W;picture.height=H;
      $('map').replaceWith(picture);
      document.body.appendChild(host);
      controls();center();
    }
    status();
  }
  window.wlGuide = {
    fail(){clearTimeout(initTimer);ready=false;open(true)},
    ready(){
      clearTimeout(initTimer);ready=true;
      if(active){status();if(!used)close()}
    }
  };
  function check(){
    if(ready||window.__ready)return;
    // Avoid flashing a second map over a renderer already presenting its final frame.
    const progress=document.getElementById('checkin-progress')?.value || 0;
    const delay=(progress>=85?7400:4400)-performance.now();
    if(delay>10)initTimer=setTimeout(check,delay);
    else open(false);
  }
  initTimer=setTimeout(check,Math.max(0,4400-performance.now()));
  if(window.wlNo3D)window.wlGuide.fail();
})(/* INLINE_MAP */);

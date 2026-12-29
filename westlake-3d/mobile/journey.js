// On phones keep the lake in sight. The map still owns the selected place,
// transport, filters and routing. These controls only disclose more options.
(() => {
  const id = key => document.getElementById(key);
  const dock = id('lightscape-dock');
  if (!dock || id('wl-scope')) return;
  const phone = matchMedia('(max-width:959px)');
  const fields = id('lightscape-settings-fields');
  const search = id('lightscape-search-submit');
  const settings = fields.querySelector('.checkin-settings-scroll');
  const explore = id('lightscape-explore');
  const feed = id('checkin-results-scroll');
  const feature = id('westlake-feature');
  const refine = id('lightscape-refine-settings');
  const way = id('lightscape-route-detail');
  const less = id('westlake-route-min');
  const edit = id('lightscape-edit-route');
  const more = id('lightscape-more');
  const spot = way.closest('article');
  function illustrate(button, source){
    if (!button || button.querySelector('svg.wl-cut')) return;
    const stamp = id(source)?.querySelector('svg.wl-cut');
    if (!stamp) return;
    button.classList.add('wl-painted');
    button.prepend(stamp.cloneNode(true));
  }
  const disclosure = (key, label, controls) => {
    const b = document.createElement('button');
    b.id = key;
    b.type = 'button';
    b.setAttribute('aria-expanded','false');
    b.setAttribute('aria-controls',controls);
    illustrate(b,'lightscape-refine-settings');
    b.append(document.createElement('span'));
    b.lastElementChild.textContent = label;
    return b;
  };
  const scope = disclosure('wl-scope','','lightscape-distance lightscape-transport lightscape-more');
  search.before(scope);
  const choices = disclosure('wl-choose-view','筛选','lightscape-range-control lightscape-refine-settings westlake-quick-chips westlake-mood-chips');
  const list = id('lightscape-explore-list');
  list.before(choices);
  const wayName = document.createElement('div');
  wayName.id = 'wl-way-name';
  wayName.innerHTML = '<strong></strong><span><button type="button" id="wl-route-origin" aria-controls="lightscape-settings-fields"></button><em></em></span>';
  id('lightscape-route').after(wayName);
  // Keep the original labels on desktop and when a button reports a live
  // action (for example "取消选点" or "正在定位").
  const labels = [
    ['#lightscape-search-submit','查找打卡点','找机位'],
    ['#lightscape-locate span','用我的位置','我的位置'],
    ['#lightscape-origin-search-open span','搜地名','搜索地名或地标'],
    ['#lightscape-refine-settings span','筛选','出行设置']
  ];
  function captions(){
    for(const [selector,full,short] of labels){
      const el = dock.querySelector(selector);
      if(el && el.textContent===(phone.matches?full:short)) el.textContent=phone.matches?short:full;
    }
  }
  const read = key => id(key)?.textContent.trim() || '';
  const set = (el,value) => {
    if (el && el.textContent !== value) el.textContent = value;
  };
  function summary(){
    const range = read('lightscape-distance-value') || id('lightscape-distance-slider').value+' 公里';
    const transport = document.querySelector('#westlake-modes [aria-pressed=true]')?.textContent.trim()
      || id('lightscape-mode-select').selectedOptions[0]?.textContent || '自动';
    const brief = range+' · '+transport.replace('自动推荐','自动');
    set(scope.querySelector('span'),brief);
    scope.setAttribute('aria-label',brief+'，调整范围、出行方式和更多条件');
  }
  function showScope(open) {
    fields.toggleAttribute('data-wl-advanced',open);
    scope.setAttribute('aria-expanded',String(open));
    if (!open) {
      more.open = false;
      settings.scrollTop = 0;
    }
    summary();
  }
  function showChoices(open) {
    explore.toggleAttribute('data-wl-filter',open);
    dock.toggleAttribute('data-wl-filter',open);
    choices.setAttribute('aria-expanded',String(open));
    set(choices.lastElementChild,open?'收起':'筛选');
    feed.scrollTop = 0;
  }
  // Keep named viewpoints (such as "放怀亭"); only the generic photo
  // category is superfluous beside a picture. The map retains the full name.
  const placeName = value => value.trim().replace(/\s*·\s*花景$/,'');
  // The review button shows the updated stop count. Keep the native
  // confirmation available to screen readers and show route errors in full.
  const feedback = id('lightscape-action-status');
  function syncFeedback(){
    feedback.toggleAttribute('data-wl-saved',feedback.textContent.trim() === '已加入行程。');
  }
  new MutationObserver(syncFeedback).observe(feedback,{childList:true,characterData:true,subtree:true});
  syncFeedback();
  function routeTitle(){
    if (!phone.matches || !dock.hasAttribute('data-route-open')) return;
    const title = read('lightscape-spot-title') || spot.dataset.wlHeading || read('lightscape-route-arrival');
    set(wayName.firstElementChild,placeName(title));
    const from = read('lightscape-route-start');
    const mode = read('lightscape-route-approach').split(' · ')[0];
    const label = /^(步行|骑行|骑行＋步行|乘船|徒步)$/.test(mode) ? mode : '';
    const detail = from ? '起点  '+from : '更改起点';
    wayName.lastElementChild.firstElementChild.setAttribute('aria-label','更改起点，当前为'+from);
    set(wayName.lastElementChild.firstElementChild,detail);
    set(wayName.lastElementChild.lastElementChild,label);
    wayName.title = title+' '+detail;
    const folded = dock.hasAttribute('data-westlake-route-min');
    less.setAttribute('aria-expanded',String(!folded));
    set(less,folded?'路线详情':'收起详情');
  }
  function spotCaption(){
    const title = id('westlake-spot-window').querySelector('strong');
    const words = read('lightscape-spot-title');
    if (title && words) title.dataset.name = placeName(words);
    const row = id('lightscape-spot-time');
    const line = row.querySelector('span')?.textContent || '';
    const info = line.match(/·\s*(.+?\d+\s*分钟)$/);
    if (info) row.dataset.summary=info[1];
    else delete row.dataset.summary;
  }
  function photoLabel(){
    const caption = feature.querySelector('strong');
    const info = feature.querySelector('span > span');
    if (!caption || !info) return;
    const brief = placeName(caption.textContent);
    const time = info.textContent.trim().match(/(?:^|·\s*)([^·]*?\d+\s*分)(?:钟)?$/);
    if (brief !== caption.textContent) caption.dataset.brief=brief;
    else delete caption.dataset.brief;
    if (time) info.dataset.brief = time[1].replace(/\s*([0-9]+)\s*分$/, ' 约 $1 分钟').replace(/约\s*约/,'约');
    else delete info.dataset.brief;
  }
  let routeShown = false;
  function adapt() {
    captions();
    if (!phone.matches) {
      if (routeShown) {
        dock.removeAttribute('data-westlake-route-min');
        less.setAttribute('aria-expanded','true');
        set(less,'收起分段');
        routeShown = false;
      }
      return;
    }
    if (dock.hasAttribute('data-settings-open')) {
      illustrate(id('lightscape-locate'),'lightscape-recenter');
      illustrate(id('lightscape-origin-pick'),'wl-studio-pick-map');
      illustrate(id('lightscape-origin-search-open'),'westlake-search-pill');
      summary();
      const shore = id('westlake-scenes').style.getPropertyValue('--hl-shore');
      if (shore && !fields.style.getPropertyValue('--wl-journal')) fields.style.setProperty('--wl-journal',shore);
    } else if (fields.hasAttribute('data-wl-advanced')) showScope(false);
    if (dock.hasAttribute('data-westlake-results-min') && dock.hasAttribute('data-wl-filter')) showChoices(false);
    const routing = dock.hasAttribute('data-route-open');
    if (routing && !routeShown) {
      dock.setAttribute('data-westlake-route-min','');
      spot.scrollTop=0;
    }
    routeShown = routing;
    if (routing) routeTitle();
  }
  scope.addEventListener('click',()=>showScope(!fields.hasAttribute('data-wl-advanced')));
  choices.addEventListener('click',()=>{
    if (dock.hasAttribute('data-westlake-results-min')) id('lightscape-grip').click();
    showChoices(!explore.hasAttribute('data-wl-filter'));
  });
  for (const b of [refine,edit]) b.addEventListener('click',()=>{
    if (phone.matches) showScope(true);
  },true);
  dock.addEventListener('keydown',e=>{
    if (!phone.matches || e.key!=='Escape' || e.defaultPrevented || e.target.closest('dialog,[aria-expanded="true"][aria-haspopup=listbox]')) return;
    if (dock.hasAttribute('data-settings-open') && fields.hasAttribute('data-wl-advanced')) {
      showScope(false); scope.focus();
    } else if (dock.hasAttribute('data-wl-filter') && dock.hasAttribute('data-spot-collapsed') && !dock.hasAttribute('data-settings-open')) {
      showChoices(false); choices.focus();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  });
  // Watch only the property owners. Moving pins never trigger UI work.
  new MutationObserver(adapt).observe(dock,{attributes:true,attributeFilter:['data-route-open','data-westlake-route-min','data-settings-open','data-westlake-results-min']});
  const update = new MutationObserver(summary);
  update.observe(id('lightscape-distance-value'),{childList:true,characterData:true,subtree:true});
  update.observe(id('westlake-modes'),{attributes:true,attributeFilter:['aria-pressed'],subtree:true});
  const route = new MutationObserver(routeTitle);
  for (const key of ['lightscape-spot-title','lightscape-route-start','lightscape-route-approach']) {
    route.observe(id(key),{childList:true,characterData:true,subtree:true});
  }
  const caption = new MutationObserver(spotCaption);
  for (const key of ['lightscape-spot-time','lightscape-spot-title','westlake-spot-window']) {
    caption.observe(id(key),{childList:true,characterData:true,subtree:true});
  }
  new MutationObserver(photoLabel).observe(feature,{childList:true,characterData:true,subtree:true});
  if (phone.addEventListener) phone.addEventListener('change',adapt);
  else phone.addListener(adapt);
  // In the notebook the cover and the actual advice are primary.
  // Optional tags stay on their original buttons; the header mirrors selection.
  function notebook(){
    for(const key of ['wl-studio-vibes','wl-studio-crowd']){
      const group = id(key);
      if (!group || id(key+'-toggle')) continue;
      const heading = group.previousElementSibling;
      const label = heading.querySelector('label')?.firstChild.textContent.trim();
      if (!label) continue;
      const open = document.createElement('button');
      open.type='button';
      open.className='wl-tag-fold';
      open.id=key+'-toggle';
      open.setAttribute('aria-expanded','false');
      open.setAttribute('aria-controls',key);
      open.innerHTML='<strong></strong><span></span>';
      open.firstElementChild.textContent=label;
      heading.before(open);
      heading.classList.add('wl-tag-label');
      const update = () => {
        const picked = Array.from(group.querySelectorAll('[aria-pressed=true]'),b=>b.textContent.trim());
        const terms=picked.join('、');
        set(open.lastElementChild,terms || '选填');
        open.setAttribute('aria-label',label+'，'+(terms || '可多选'));
      };
      open.addEventListener('click',()=>{
        const expand = open.getAttribute('aria-expanded') !== 'true';
        open.setAttribute('aria-expanded',String(expand));
        if (expand) requestAnimationFrame(()=>group.scrollIntoView({block:'nearest'}));
      });
      new MutationObserver(update).observe(group,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
      update();
    }
  }
  if (id('wl-spot-studio')) notebook();
  else document.addEventListener('DOMContentLoaded',notebook,{once:true});
  dock.setAttribute('data-wl-journey','');
  adapt();
  photoLabel();
  spotCaption();
})();

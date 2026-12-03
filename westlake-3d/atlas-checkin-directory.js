import { distanceKm, periods } from './atlas-checkin-timing.js?v=20261203-lightscape';

export function createCheckinDirectory(load, select, context) {
  const $ = key => document.getElementById('checkin-directory' + (key ? '-' + key : ''));
  const dialog = $(''), query = $('query'), area = $('area'), rows = $('results');
  const radius = $('radius'), period = $('period');
  const filters = [query, area, radius, period];
  const scopeButtons = [...dialog.querySelectorAll('[data-checkin-scope]')];
  let dataset, request, scope = 'all', lastResult, lastScroll = 0;

  function setScope(value) {
    scope = value;
    for (const button of scopeButtons) button.setAttribute('aria-pressed', String(button.dataset.checkinScope === scope));
    $('title').textContent = scope === 'reachable' ? '附近打卡' : '西湖景点目录';
  }

  function render(preservePosition = false) {
    if (!dataset) return;
    const scrollTop = preservePosition ? rows.scrollTop : 0;
    const focusedResult = document.activeElement?.dataset.checkinId;
    const terms = query.value.trim().toLocaleLowerCase('zh-CN').split(/[\s、，,]+/).filter(Boolean);
    const { origin, originName, budget, planFor, ready } = context();
    const reachable = scope === 'reachable';
    const selectedRadius = Number(radius.value);
    $('origin').textContent = reachable ? '起点 · ' + originName : '';
    $('origin').hidden = !reachable;
    $('clear').hidden = !filters.some(control => control.value.trim());
    const extraFilterCount = Number(Boolean(period.value)) + Number(Boolean(radius.value));
    $('extra-label').textContent = '时段和距离' + (extraFilterCount ? ' · 已选 ' + extraFilterCount + ' 项' : '');
    const matches = dataset.flatMap(feature => {
      const p = feature.properties;
      if (area.value && p.zone !== area.value) return [];
      const km = distanceKm(origin, feature.geometry.coordinates);
      if (selectedRadius && km > selectedRadius) return [];
      const plan = planFor(feature.id);
      const walk = plan?.walk && ['walk','hike'].includes(p.arrivalMode) ? plan.walk : null;
      if (reachable && !walk) return [];
      const slot = plan?.timing?.period;
      if (period.value && slot !== period.value) return [];
      const haystack = [p.name,p.zone,p.area,p.category,periods[slot],...p.subjects,...(p.aliases ?? [])].join(' ').toLocaleLowerCase('zh-CN');
      return terms.every(term => haystack.includes(term) || (term.startsWith('看') && term.length > 1 && haystack.includes(term.slice(1))))
        ? [{ feature, walk, slot, km }] : [];
    });
    const exact = query.value.trim();
    const nameMatch = entry => Number(Boolean(exact) && entry.feature.properties.name === exact);
    matches.sort((a,b) => nameMatch(b) - nameMatch(a) || (reachable ? a.walk.minutes - b.walk.minutes : 0));
    $('status').textContent = matches.length
      ? matches.length + ' 处' + (reachable ? ' · ' + budget + ' 分钟内可步行抵达' : '景点与机位')
      : reachable && !ready ? '正在计算步行范围，可以先看全部点位。'
        : reachable ? '当前范围内没有符合条件的机位。试试放宽筛选或查看全部点位。'
          : '没有找到相关点位。试试景点简称，或放宽筛选。';
    let nextFocus;
    rows.replaceChildren(...matches.map(({ feature, walk, slot, km }) => {
      const p = feature.properties;
      const row = document.createElement('li'), button = document.createElement('button');
      const text = document.createElement('strong'), caption = document.createElement('small');
      const glyph = document.createElement('span');
      text.textContent = p.name;
      const access = walk ? '步行约 ' + walk.minutes + ' 分钟'
        : p.arrivalMode === 'boat_then_walk' ? '需乘船'
          : p.arrivalMode === 'view_only' ? '岸上远观'
            : selectedRadius ? '直线 ' + km.toFixed(1) + ' 公里' : '';
      caption.textContent = [access,periods[slot],p.zone,p.subjects.slice(0,2).join('、')].filter(Boolean).join(' · ');
      button.type = 'button';
      button.dataset.checkinId = feature.id;
      if (feature.id === focusedResult) nextFocus = button;
      glyph.setAttribute('aria-hidden', 'true');
      button.append(text, caption, glyph);
      button.addEventListener('click', () => {
        lastResult = feature.id;
        lastScroll = rows.scrollTop;
        dialog.close();
        select(feature.id);
      });
      row.append(button);
      return row;
    }));
    rows.scrollTop = scrollTop;
    if (nextFocus) nextFocus.focus({ preventScroll:true });
    else if (focusedResult) query.focus({ preventScroll:true });
  }

  function fetchDirectory() {
    if (dataset) { render(); return; }
    $('retry').hidden = true;
    $('status').textContent = '正在读取地图点位…';
    request ??= load().then(collection => {
      dataset = collection.features;
      const zones = [...new Set(dataset.map(feature => feature.properties.zone).filter(Boolean))];
      for (const zone of zones) area.add(new Option(zone,zone));
      render();
    }).catch(() => {
      request = null;
      $('status').textContent = '点位读取失败，可以重试。';
      $('retry').hidden = false;
    });
  }

  query.addEventListener('input', () => render());
  area.addEventListener('change', () => render());
  radius.addEventListener('change', () => render());
  period.addEventListener('change', () => render());
  $('clear').addEventListener('click', () => {
    for (const control of filters) control.value = '';
    render();
    if (matchMedia('(pointer: coarse)').matches) scopeButtons.find(button => button.dataset.checkinScope === scope)?.focus();
    else query.focus();
  });
  for (const button of scopeButtons) button.addEventListener('click', () => { setScope(button.dataset.checkinScope); render(); });
  $('retry').addEventListener('click', fetchDirectory);
  $('close').addEventListener('click', () => dialog.close());
  return {
    open(defaultScope) {
      setScope(defaultScope);
      if (!dialog.open) dialog.showModal();
      if (!matchMedia('(pointer: coarse)').matches) query.focus();
      fetchDirectory();
    },
    back() {
      if (!lastResult) return;
      if (!dialog.open) dialog.showModal();
      render();
      rows.scrollTop = lastScroll;
      const button = [...rows.querySelectorAll('button')].find(item => item.dataset.checkinId === lastResult);
      if (button) button.focus({ preventScroll:true });
      else query.focus();
    },
    refresh() { if (dialog.open) render(true); }
  };
}

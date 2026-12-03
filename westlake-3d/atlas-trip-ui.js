import { createTripNetwork, tripStops } from './atlas-trip-network.js?v=20261203-lightscape';

export const tripColors = { walk: '#0b796c', bike: '#aa491f' };
const modeNames = { walk: '步行', bike: '骑行' };
const amount = distance => distance >= 1000 ? (distance / 1000).toFixed(1) + ' 公里' : Math.round(distance) + ' 米';
const duration = minutes => minutes < 60 ? minutes + ' 分钟'
  : Math.floor(minutes / 60) + ' 小时' + (minutes % 60 ? ' ' + minutes % 60 + ' 分钟' : '');

export function createTripPlanner(places, loadNetwork, draw, fit, showMapStops, updateDraft) {
  const form = document.querySelector('#trip-form');
  const title = document.querySelector('#trip-title');
  const planButton = document.querySelector('#trip-plan');
  const emptyHint = document.querySelector('#trip-empty-hint');
  const preferences = document.querySelector('#trip-preferences');
  const compact = matchMedia('(max-width: 760px)');
  preferences.open = !compact.matches;
  compact.addEventListener('change', event => { preferences.open = !event.matches; });
  const start = form.elements.start, finish = form.elements.finish;
  const status = document.querySelector('#trip-status');
  const details = document.querySelector('#trip-result');
  const summary = document.querySelector('#trip-summary');
  const parts = document.querySelector('#trip-parts');
  const fitButton = document.querySelector('#trip-fit');
  const waypoints = document.querySelector('#trip-waypoints');
  const addWaypointButton = document.querySelector('#trip-add');
  const picker = document.querySelector('#trip-map-picker');
  const mapButton = document.querySelector('#trip-map-open');
  const mapHint = document.querySelector('#trip-map-hint');
  const roleButtons = [...picker.querySelectorAll('[data-trip-role]')];
  const clearButtons = [...form.closest('#trip-panel').querySelectorAll('[data-trip-clear]')];
  const undoClear = document.querySelector('#trip-undo-clear');
  const alternate = document.querySelector('#trip-alternate');
  const modeKey = document.querySelector('#trip-mode-key');
  const visitAdd = document.querySelector('#trip-visit-add');
  const first = form.elements.firstStop;
  const firstSetting = document.querySelector('#trip-first-setting');
  const visitList = document.querySelector('#trip-visit-list');
  const mapPlan = document.querySelector('#trip-map-plan');
  const suggestedOrder = document.querySelector('#trip-visit-order');
  const mealSettings = document.querySelector('#trip-meal-duration');
  const mealSection = document.querySelector('#trip-meals');
  modeKey.style.setProperty('--trip-walk', tripColors.walk);
  modeKey.style.setProperty('--trip-bike', tripColors.bike);
  const roleNames = { start:'起点', via:'途经点', finish:'终点' };
  const stops = new Map(tripStops(places).map(place => [place.id, place]));
  const optionLabel = stop => stop.name + (stop.water ? '（湖中）' : stop.dining ? ' · ¥' + stop.dining.price + '/人' : '');
  function addStopOptions(select) {
    for (const stop of stops.values()) select.add(new Option(optionLabel(stop), stop.id));
  }
  addStopOptions(start);
  addStopOptions(finish);
  const chosenPlaces = new Set();
  for (const stop of stops.values()) if (!stop.water) visitAdd.add(new Option(optionLabel(stop), stop.id));
  let network, request = 0, pickRole = null, clearedRoute = null;
  const isVisit = () => form.elements.order.value === 'visit';

  function updateWaypoints() {
    const rows = Array.from(waypoints.children);
    waypoints.hidden = !rows.length;
    for (const [i,row] of rows.entries()) {
      const name = '途经 ' + (i + 1);
      row.querySelector('label span').textContent = name;
      const buttons = row.querySelectorAll('button');
      for (const [j, action] of ['上移','下移','删除'].entries()) buttons[j].setAttribute('aria-label', action + name);
      buttons[0].disabled = i === 0;
      buttons[1].disabled = i === rows.length - 1;
    }
  }

  function addWaypoint(value = '') {
    const row = document.createElement('li');
    const label = document.createElement('label');
    label.className = 'trip-stop-field';
    const field = document.createElement('select');
    field.required = true;
    field.add(new Option('选途经景点', ''));
    addStopOptions(field);
    label.append(document.createElement('span'),field);
    const tools = document.createElement('div');
    tools.className = 'trip-waypoint-tools';
    for (const [glyph, action] of [['↑','up'],['↓','down'],['×','remove']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = glyph;
      button.dataset.action = action;
      tools.append(button);
    }
    row.append(label,tools);
    waypoints.append(row);
    field.value = value;
    return field;
  }

  addWaypointButton.addEventListener('click', () => {
    const field = addWaypoint();
    updateWaypoints();
    reset();
    field.focus();
  });

  waypoints.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const row = button.closest('li');
    const previous = row.previousElementSibling, next = row.nextElementSibling;
    let focus = row.querySelector('select');
    if (button.dataset.action === 'remove') {
      focus = (next ?? previous)?.querySelector('select') ?? addWaypointButton;
      row.remove();
    } else if (button.dataset.action === 'up' && previous) {
      waypoints.insertBefore(row, previous);
    } else if (button.dataset.action === 'down' && next) {
      waypoints.insertBefore(next, row);
    }
    reset();
    updateWaypoints();
    focus.focus();
  });
  function itineraryFields() {
    return [start, ...waypoints.querySelectorAll('select'), finish];
  }

  function draftPoints() {
    if (isVisit()) return [...chosenPlaces].map(id => ({ stop:stops.get(id), mark:'✓' }));
    const fields = itineraryFields();
    return fields.flatMap((field, index) => {
      const stop = stops.get(field.value);
      return stop ? [{ stop, mark:field === start ? '起' : field === finish ? '终' : String(index) }] : [];
    });
  }

  function reset(showDraft = true) {
    request++;
    form.hidden = Boolean(pickRole);
    details.hidden = true;
    title.textContent = '行程';
    status.textContent = '';
    clearedRoute = null;
    undoClear.hidden = true;
    const canClear = isVisit() ? chosenPlaces.size > 0 : Boolean(start.value || finish.value || waypoints.children.length);
    for (const button of clearButtons) button.disabled = !canClear;
    mapPlan.disabled = chosenPlaces.size < 2;
    const draft = draftPoints();
    planButton.disabled = isVisit() ? chosenPlaces.size < 2 : itineraryFields().some(field => !field.value);
    emptyHint.hidden = chosenPlaces.size >= 2;
    mealSettings.hidden = !draft.some(point => point.stop.dining);
    updateDraft(draft.length, false);
    draw(null, showDraft ? draft : []);
  }

  function setPickRole(role, chosen = '') {
    pickRole = role;
    picker.hidden = !role;
    picker.closest('#atlas-details').classList.toggle('trip-picking', Boolean(role));
    for (const button of roleButtons) button.setAttribute('aria-pressed', String(button.dataset.tripRole === role));
    document.querySelector('#trip-map-auto').hidden = role !== 'visit';
    document.querySelector('#trip-map-manual').hidden = role === 'visit';
    mapHint.textContent = role === 'visit' ? chosen + '已选 ' + chosenPlaces.size + ' 个 · 点景点可选中或移除'
      : role ? chosen + '点击地图上的景点选择' + roleNames[role] + '。' : '';
    showMapStops(Boolean(role), draftPoints(), role === 'visit');
    reset();
  }

  mapButton.addEventListener('click', () => {
    setPickRole(isVisit() ? 'visit' : !start.value ? 'start' : !finish.value ? 'finish' : 'via');
    const focus = pickRole === 'visit' ? document.querySelector('#trip-map-back')
      : roleButtons.find(button => button.dataset.tripRole === pickRole);
    focus.focus();
  });
  for (const button of roleButtons) button.addEventListener('click', () => setPickRole(button.dataset.tripRole));
  function exitPicker() {
    setPickRole(null);
    mapButton.focus({preventScroll:true});
  }
  document.querySelector('#trip-map-done').addEventListener('click', exitPicker);
  document.querySelector('#trip-map-back').addEventListener('click', exitPicker);
  mapPlan.addEventListener('click', () => {
    setPickRole(null);
    form.requestSubmit();
  });

  function renderVisitList() {
    const firstId = first.value;
    first.options.length = 1;
    visitList.replaceChildren();
    for (const id of chosenPlaces) {
      first.add(new Option(stops.get(id).name, id));
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.removeStop = id;
      button.textContent = stops.get(id).name + ' ×';
      button.setAttribute('aria-label', '移除' + stops.get(id).name);
      li.append(button);
      visitList.append(li);
    }
    for (const option of visitAdd.options) option.disabled = chosenPlaces.has(option.value);
    visitAdd.value = '';
    visitList.hidden = !chosenPlaces.size;
    firstSetting.hidden = !isVisit() || chosenPlaces.size < 2;
    if (chosenPlaces.has(firstId)) first.value = firstId;
  }
  visitList.addEventListener('click', event => {
    const button = event.target.closest('[data-remove-stop]');
    if (!button) return;
    chosenPlaces.delete(button.dataset.removeStop);
    renderVisitList();
    reset();
    visitAdd.focus({preventScroll:true});
  });

  function setOrderedFields(values) {
    start.value = values[0] ?? '';
    finish.value = values.length > 1 ? values.at(-1) : '';
    waypoints.replaceChildren();
    for (const value of values.slice(1,-1)) addWaypoint(value);
    updateWaypoints();
  }

  function updateOrderMode() {
    form.dataset.order = isVisit() ? 'visit' : 'ordered';
    document.querySelector('#trip-visit').hidden = !isVisit();
    document.querySelector('#trip-ordered').hidden = isVisit();
    firstSetting.hidden = !isVisit() || chosenPlaces.size < 2;
    for (const field of itineraryFields()) field.disabled = isVisit();
  }
  updateOrderMode();

  function clearRoute() {
    const snapshot = {
      values: itineraryFields().map(field => field.value),
      places: [...chosenPlaces],
      firstId: first.value,
      planned: !details.hidden
    };
    setOrderedFields([]);
    chosenPlaces.clear();
    renderVisitList();
    parts.replaceChildren();
    setPickRole(null);
    clearedRoute = snapshot;
    undoClear.hidden = false;
    status.textContent = '已清除路线和全部站点。';
    undoClear.focus();
  }
  for (const button of clearButtons) button.addEventListener('click', clearRoute);
  undoClear.addEventListener('click', () => {
    const {values, places, planned, firstId} = clearedRoute;
    setOrderedFields(values);
    for (const id of places) chosenPlaces.add(id);
    renderVisitList();
    first.value = firstId;
    updateOrderMode();
    reset();
    if (planned) form.requestSubmit();
    else {
      status.textContent = '已恢复站点。';
      mapButton.focus({preventScroll:true});
    }
  });

  function formatLeg(leg, index, count) {
    const li = document.createElement('li');
    const mode = document.createElement('strong');
    mode.textContent = modeNames[leg.mode] + ' · ' + amount(leg.distance) + ' · 约 ' + Math.max(1,Math.round(leg.minutes)) + ' 分钟';
    li.style.setProperty('--trip-leg', tripColors[leg.mode]);
    const roads = [];
    for (const edge of leg.edges) {
      if (roads.at(-1)?.name !== edge.road.name) roads.push({name:edge.road.name,distance:0});
      roads.at(-1).distance += edge.distance;
    }
    const description = document.createElement('span');
    const stairs = leg.edges.some(edge => edge.road.kind === 'steps') ? ' · 含台阶' : '';
    description.textContent = roads.slice(0,5).map(road=>road.name).join(' → ') + (roads.length > 5 ? ' 等' : '') + stairs;
    if (count > 1) li.append(mode);
    li.append(description);
    if (count > 1 && leg.mode === 'walk') {
      const access = document.createElement('small');
      access.textContent = index === 0 ? '先步行到可骑行道路' : '在允许停放处停车后步行';
      li.append(access);
    }
    if (roads.length > 5) {
      const expand = document.createElement('details');
      const label = document.createElement('summary');
      const list = document.createElement('ol');
      label.textContent = '查看全部路段';
      for (const road of roads) {
        const step = document.createElement('li');
        step.textContent = road.name + ' · ' + amount(road.distance);
        list.append(step);
      }
      expand.append(label,list);
      li.append(expand);
    }
    return li;
  }

  function formatSegment(segment, index) {
    const row = document.createElement('li');
    const disclosure = document.createElement('details');
    const heading = document.createElement('summary');
    const caption = document.createElement('strong');
    const metrics = document.createElement('span');
    caption.textContent = (index + 1) + '. ' + segment.from.name + ' → ' + segment.to.name;
    const modes = ['bike','walk'].filter(mode=>segment.legs.some(leg=>leg.mode===mode)).map(mode=>modeNames[mode]);
    const distance = segment.legs.reduce((sum, leg)=>sum + leg.distance, 0);
    metrics.textContent = segment.legs.length
      ? modes.join('＋') + ' · ' + amount(distance) + ' · 约 ' + Math.max(1, Math.round(segment.minutes)) + ' 分钟'
      : '同一道路接入点';
    heading.append(caption,metrics);
    disclosure.append(heading);
    if (segment.legs.length) {
      const list = document.createElement('ul');
      list.className = 'trip-segment-legs';
      for (const [i,leg] of segment.legs.entries()) list.append(formatLeg(leg,i,segment.legs.length));
      disclosure.append(list);
    }
    row.append(disclosure);
    return row;
  }

  function showMeals(path) {
    const list = document.querySelector('#trip-meal-stops');
    list.replaceChildren();
    let totalPrice = 0;
    for (const [index, {stop}] of path.entries()) {
      const dining = stop.dining;
      if (!dining) continue;
      totalPrice += dining.price;
      const item = document.createElement('li');
      const name = document.createElement('strong');
      const facts = document.createElement('span');
      const menu = document.createElement('a');
      name.textContent = '第 ' + (index + 1) + ' 站 · ' + stop.name;
      facts.textContent = '约 ¥' + dining.price + '/人 · ' + dining.rating.toFixed(1) + '/5 · ' + dining.hours;
      menu.textContent = '查看携程菜单与评价';
      menu.href = stop.source;
      menu.target = '_blank';
      menu.rel = 'noreferrer';
      item.append(name, facts, menu);
      list.append(item);
    }
    const count = list.childElementCount;
    mealSection.hidden = !count;
    document.querySelector('#trip-meal-summary').textContent = count
      ? '参考餐费约 ¥' + totalPrice + '/人 · 另预留 ' + (count * Number(form.elements.mealMinutes.value)) + ' 分钟用餐'
      : '';
  }

  function show(result) {
    const total = result.legs.reduce((sum, leg) => sum + leg.distance, 0);
    const minutes = result.segments.reduce((sum, segment) => sum + segment.minutes, 0);
    const transferMinutes = result.segments.reduce((sum, segment) => sum + segment.transferMinutes, 0);
    const modes = ['bike','walk'].filter(mode=>result.legs.some(leg=>leg.mode===mode)).map(mode=>modeNames[mode]);
    const chosenMode = form.elements.mode.value;
    const hasCycling = modes.includes('骑行');
    form.hidden = true;
    details.hidden = false;
    title.textContent = '游览行程';
    const path = result.routePoints;
    const meals = path.filter(({stop}) => stop.dining).length;
    const travel = Math.max(0, Math.round(minutes));
    const visits = (path.length - meals) * Number(form.elements.visitMinutes.value);
    const mealTime = meals * Number(form.elements.mealMinutes.value);
    const count = path.length - 2;
    document.querySelector('#trip-endpoints').textContent = isVisit() ? '推荐游览顺序 · ' + path.length + ' 站'
      : path[0].stop.name + ' → ' + path.at(-1).stop.name + (count ? ' · 途经 ' + count + ' 站' : '');
    suggestedOrder.hidden = !isVisit();
    suggestedOrder.replaceChildren();
    if (isVisit()) for (const {stop} of path) {
      const item = document.createElement('li');
      item.textContent = stop.dining ? stop.name + ' · 用餐' : stop.name;
      suggestedOrder.append(item);
    }
    showMeals(path);
    document.querySelector('#trip-total-time').textContent = '全程预计 ' + duration(travel + visits + mealTime);
    summary.textContent = (chosenMode === 'auto' ? '自动推荐 · ' : '') + modes.join('＋')
      + ' · ' + amount(total) + ' · 约 ' + Math.max(1, Math.round(minutes)) + ' 分钟';
    document.querySelector('#trip-travel-time').textContent = duration(travel);
    document.querySelector('#trip-visit-time').textContent = duration(visits);
    document.querySelector('#trip-meal-time').textContent = duration(mealTime);
    updateDraft(path.length, true);
    alternate.dataset.mode = chosenMode === 'bike' || (chosenMode === 'auto' && hasCycling) ? 'walk' : 'bike';
    alternate.textContent = alternate.dataset.mode === 'walk' ? '改步行' : '改骑行';
    modeKey.hidden = modes.length < 2;
    const modeNote = document.querySelector('#trip-mode-note');
    modeNote.textContent = transferMinutes ? '已计入约 ' + transferMinutes + ' 分钟取车和停车时间。'
      : chosenMode === 'bike' && !hasCycling ? '这些路段均按步行规划。' : '';
    modeNote.hidden = !modeNote.textContent;
    status.textContent = '';
    parts.replaceChildren();
    parts.classList.toggle('trip-segments', count > 0);
    if (count) {
      for (const [i,segment] of result.segments.entries()) parts.append(formatSegment(segment,i));
    } else {
      for (const [i,leg] of result.legs.entries()) parts.append(formatLeg(leg,i,result.legs.length));
    }
    document.querySelector('#trip-connection').hidden = result.gap < 25;
    draw(result);
    details.closest('#atlas-details').scrollTop = 0;
    summary.setAttribute('tabindex','-1');
    summary.focus({preventScroll:true});
  }

  form.addEventListener('change', event => {
    if (event.target === visitAdd && visitAdd.value) {
      chosenPlaces.add(visitAdd.value);
      renderVisitList();
    }
    if (event.target.name === 'order') {
      if (isVisit()) {
        chosenPlaces.clear();
        for (const field of itineraryFields()) if (field.value) chosenPlaces.add(field.value);
        renderVisitList();
      } else {
        setOrderedFields([...chosenPlaces]);
      }
      updateOrderMode();
    }
    reset();
  });
  document.querySelector('#trip-swap').addEventListener('click', () => {
    const fields = itineraryFields(), values = fields.map(field=>field.value).reverse();
    fields.forEach((field,i)=>{field.value = values[i];});
    reset();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    reset();
    if (isVisit() && chosenPlaces.size < 2) {
      status.textContent = '请至少选择两个想去的景点。';
      return;
    }
    const current = request;
    status.textContent = '正在规划路线…';
    try {
      network ??= loadNetwork().then(createTripNetwork).catch(error => {
        network = null;
        throw error;
      });
      const graph = await network;
      if (request !== current) return;
      const mode = form.elements.mode.value;
      const result = isVisit() ? await graph.planVisit([...chosenPlaces].map(id => stops.get(id)), mode, () => request === current, first.value)
        : graph.planItinerary(itineraryFields().map(field => stops.get(field.value)), mode);
      if (request !== current) return;
      if (result.error) status.textContent = result.error;
      else show(result);
    } catch {
      if (request === current) status.textContent = '道路数据暂时无法加载，请重新点「规划路线」。';
    }
  });
  fitButton.addEventListener('click', fit);
  document.querySelector('#trip-edit').addEventListener('click', () => {
    reset();
    (isVisit() ? mapButton : start).focus({preventScroll:true});
  });
  alternate.addEventListener('click', () => {
    form.elements.mode.value = alternate.dataset.mode;
    form.requestSubmit();
  });
  function toggleVisitStop(place) {
    const removed = chosenPlaces.delete(place);
    if (!removed) chosenPlaces.add(place);
    renderVisitList();
    return removed;
  }
  return {
    open(place, append = false) {
      if (!place && (!details.hidden || clearedRoute)) return;
      if (stops.has(place)) {
        if (isVisit()) {
          if (chosenPlaces.has(place)) return;
          chosenPlaces.add(place);
          renderVisitList();
        } else if (stops.get(place).dining && start.value && finish.value) {
          if (!itineraryFields().some(field => field.value === place)) {
            const empty = [...waypoints.querySelectorAll('select')].find(field => !field.value);
            if (empty) empty.value = place;
            else {
              addWaypoint(place);
              updateWaypoints();
            }
          }
        } else if (append && !start.value) start.value = place;
        else {
          if (append && finish.value) {
            addWaypoint(finish.value);
            updateWaypoints();
          }
          finish.value = place;
        }
      }
      reset();
    },
    close(keepRoute = false) {
      if (pickRole) setPickRole(null);
      if (keepRoute) request++;
      else reset(false);
    },
    has(place) { return draftPoints().some(({stop}) => stop.id === place); },
    count() { return draftPoints().length; },
    toggleStop(place) {
      if (!isVisit() || !stops.has(place) || stops.get(place).water) return;
      toggleVisitStop(place);
      reset();
    },
    submit() { if (!planButton.disabled) form.requestSubmit(); },
    pick(place) {
      if (!pickRole || !stops.has(place)) return;
      const stop = stops.get(place);
      if (stop.water) {
        mapHint.textContent = stop.name + '位于湖中，需要乘船。请选择可步行或骑行到达的景点。';
        return;
      }
      const role = pickRole;
      if (role === 'visit') {
        const removed = toggleVisitStop(place);
        setPickRole(role, (removed ? '已移除' : '已选') + '「' + stop.name + '」。');
        return;
      }
      if (role === 'via') {
        const empty = [...waypoints.querySelectorAll('select')].find(field => !field.value);
        if (empty) empty.value = place;
        else {
          addWaypoint(place);
          updateWaypoints();
        }
      } else {
        (role === 'start' ? start : finish).value = place;
      }
      setPickRole(role === 'start' ? 'via' : role, '已选' + roleNames[role] + '「' + stop.name + '」。');
    },
  };
}

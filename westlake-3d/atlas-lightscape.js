import * as THREE from 'three';
import { createTripNetwork } from './atlas-trip-network.js?v=20261203-lightscape';
import { hangzhouClock, solarPosition, solarTimes, timeLabel } from './atlas-checkin-timing.js?v=20261203-lightscape';
import { arrivalClock, chooseLightscape, inspectLightscape, lakeCenter, lightscapeDestinations, shootingStatus } from './atlas-lightscape-plan.js?v=20261203-lightscape';
import { photosForCheckin } from './atlas-photos.js?v=20261203-lightscape';
import { createPlaceGallery } from './atlas-gallery.js?v=20261203-lightscape';
import { createCheckinDirectory } from './atlas-checkin-directory.js?v=20261203-lightscape';

const origins = {
  south:[120.1443406, 30.2311307], north:[120.13366, 30.25467],
  west:[120.1397001, 30.2309416], east:[120.157497, 30.253111],
  'broken-bridge':[120.1470303,30.2609008], 'changqiao-xiying':[120.1501051,30.2356583],
  'guozhuang-garden':[120.1275924,30.245895]
};
const forecastURL = 'https://api.open-meteo.com/v1/forecast?latitude=30.248&longitude=120.142&hourly=precipitation_probability,cloud_cover&timezone=Asia%2FShanghai&forecast_days=7';

function routeCoverage(scene) {
  const palette = { sweep:{ value:0 }, mint:{ value:new THREE.Color('#2f9277') }, edge:{ value:new THREE.Color('#e8bf71') } };
  const ink = new THREE.ShaderMaterial({
    depthWrite:false, transparent:true, uniforms:palette,
    vertexShader:`
      attribute float minute;
      varying float cost;
      void main() {
        cost = minute;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader:`
      uniform float sweep;
      uniform vec3 mint;
      uniform vec3 edge;
      varying float cost;
      void main() {
        if(cost > sweep) discard;
        float nearFront = (1.0 - smoothstep(.15, 1.9, sweep - cost));
        gl_FragColor = vec4(mix(mint, edge, nearFront), .64 + .3 * nearFront);
        #include <colorspace_fragment>
      }`
  });
  const coverage = new THREE.LineSegments(new THREE.BufferGeometry(), ink);
  coverage.renderOrder = 3;
  const routeInk = new THREE.MeshBasicMaterial({ color:0xd9a560, depthWrite:false, toneMapped:false });
  const path = new THREE.Mesh(new THREE.BufferGeometry(), routeInk);
  path.renderOrder = 5;
  const group = new THREE.Group();
  group.name = 'Lightscape_Walking_Range';
  group.add(coverage, path);
  group.visible = false;
  scene.add(group);
  return { palette, coverage, path, group };
}

export function createLightscape({ stage, scene, camera, project, heightAt, load, light, enter, exit, frame, zoomView }) {
  const $ = key => document.getElementById('lightscape-' + key);
  const clock = $('time'), exactClock = $('clock'), date = $('date'), popup = $('dock'), origin = $('origin');
  const pickButton = $('origin-pick');
  const photoCard = $('photo');
  const gallery = createPlaceGallery(photoCard, { compact: true });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const display = routeCoverage(scene);
  const point = new THREE.Vector3();
  let active = false, bounds, loadRequest, network, spots, reach, recommendation, sweep = null, forecast, forecastJob;
  let budget = 30, island = false, routeOpen = false, locate, routeKey = '', viewUpdate = 0;
  let originPicking = false, mapOrigin;
  let triggers = null, originPoint = null, targetPoint = null, lastReach = null;
  let inspectedId = null, collectionRequest, networkFailed = false, lastDate, photoSpot;
  function loadCollection() {
    collectionRequest ??= load('checkin-spots.json').then(collection => {
      spots = lightscapeDestinations(collection.features);
      return collection;
    }).catch(error => {
      collectionRequest = null;
      throw error;
    });
    return collectionRequest;
  }

  const directory = createCheckinDirectory(loadCollection, id => {
    inspectedId = id;
    setRoute(false);
    updateRecommendation();
    if (recommendation?.spot) frame(recommendation.spot.coordinates, 15, true);
    $('spot-title').focus({ preventScroll:true });
  }, () => ({
    origin:currentOrigin(), originName:origin.selectedOptions[0]?.textContent, budget, ready:Boolean(network) || networkFailed,
    planFor(id) {
      const spot = spots?.find(item => item.id === id);
      return date.value && inspectLightscape(spot, reach, date.value, Number(clock.value), forecast);
    }
  }));

  function surface(coordinates, clearance = .016) {
    const [x,z] = project(coordinates);
    return [x, Math.max(.023, heightAt(x,z)) + clearance, z];
  }

  function swapGeometry(object, geometry) {
    object.geometry.dispose();
    object.geometry = geometry;
    object.visible = Boolean(geometry.getAttribute('position')?.count);
  }

  function drawReach(animate, from) {
    const positions = [], costs = [];
    for (const segment of reach?.segments ?? []) {
      positions.push(...surface(segment.from), ...surface(segment.to));
      costs.push(segment.startMinute, segment.endMinute);
    }
    const geometry = new THREE.BufferGeometry();
    if (positions.length) {
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('minute', new THREE.Float32BufferAttribute(costs, 1));
    }
    swapGeometry(display.coverage, geometry);
    sweep = animate && !reduced.matches && positions.length ? { start:performance.now(), from } : null;
    display.palette.sweep.value = sweep === null ? budget + 3 : from;
    $('map-caption').textContent = sweep === null ? '步行可达 · ' + budget + ' 分钟' : '沿步道展开 · ' + budget + ' 分钟';
  }

  function drawRoute(walk) {
    const geometry = new THREE.BufferGeometry();
    if (walk) {
      const positions = [];
      const points = walk.coordinates.map(coordinate => surface(coordinate, .038));
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        const dx = b[0] - a[0], dz = b[2] - a[2], offset = .010 / Math.hypot(dx,dz);
        if (!Number.isFinite(offset)) continue;
        const transform = (point, side) => [point[0] - dz * offset * side, point[1], point[2] + dx * offset * side];
        const aLeft = transform(a, 1), aRight = transform(a, -1), bLeft = transform(b, 1), bRight = transform(b, -1);
        positions.push(...aLeft, ...bLeft, ...aRight, ...aRight, ...bLeft, ...bRight);
      }
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    }
    swapGeometry(display.path, geometry);
  }

  function feedback(text, announcementOnly = false) {
    const status = $('feedback');
    status.textContent = text;
    status.hidden = !text;
    status.toggleAttribute('data-announcement-only', announcementOnly);
  }

  function updateForecast() {
    if (forecastJob) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);
    forecastJob = fetch(forecastURL, { signal:controller.signal }).then(response => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json();
    }).then(data => {
      if (data.hourly?.time?.length) forecast = data.hourly;
      if (active && spots) updateRecommendation();
    }).catch(() => { forecastJob = null; }).finally(() => clearTimeout(timeout));
  }

  function setRoute(show) {
    routeOpen = show;
    popup.toggleAttribute('data-route-open', show);
    if (!show) setRouteEditing(false);
    $('route').setAttribute('aria-expanded', String(show));
    $('route').textContent = show ? '收起路线' : '看步行路线';
    $('route-detail').hidden = !show;
    $('route-key').hidden = !show;
    $('edit-route').hidden = !show;
    drawRoute(show ? recommendation?.walk : null);
  }

  function setRouteEditing(editing) {
    popup.toggleAttribute('data-route-editing', editing);
    $('edit-route').setAttribute('aria-expanded', String(editing));
    $('edit-route').textContent = editing ? '收起设置' : '调整出发';
  }

  function updateRecommendation() {
    const dateKey = date.value;
    if (!dateKey || !spots) return;
    const minute = Number(clock.value);
    const manual = inspectedId && spots.find(spot => spot.id === inspectedId);
    const next = manual ? inspectLightscape(manual, reach, dateKey, minute, forecast)
      : chooseLightscape(spots, reach, { date:dateKey, minute, budget, forecast, island });
    if (recommendation?.spot?.id !== next?.spot?.id) setRoute(false);
    recommendation = next;
    const spot = next?.spot;
    if (photoSpot !== spot?.id) {
      photoSpot = spot?.id;
      const images = photosForCheckin(spot?.image);
      photoCard.hidden = images.length === 0;
      if (images.length) gallery.show(spot.name, images);
    }
    targetPoint = spot ? surface(spot.coordinates, .035) : null;
    const type = next?.type;
    const catalogue = type === 'catalogue' && spot.feature.properties;
    $('type').textContent = catalogue ? [catalogue.zone,catalogue.category].filter(Boolean).join(' · ')
      : type === 'window' ? spot.purpose : type === 'shore' ? '附近可达' : type === 'boat' ? '上岛 · 需乘船' : '';
    $('spot-title').textContent = spot?.name ?? (reach ? '这段时间没有合适的机位' : '起点附近缺少步行数据');
    $('route').hidden = !next?.walk;
    $('evidence').hidden = !next?.source;
    if (next?.source) {
      $('evidence').href = next.source;
      $('evidence').textContent = catalogue ? '位置来源' : type === 'boat' ? '船班参考' : '取景参考';
    }
    $('recommend').hidden = !catalogue;
    $('back-to-results').hidden = !catalogue;
    $('later').hidden = !next?.later;
    if (next?.later) $('later').textContent = (next.later.date === dateKey ? '' : '次日 ') + timeLabel(next.later.minute) + ' 出发';
    const arrival = next?.walk ? '步行约 ' + next.walk.minutes + ' 分钟 · ' + arrivalClock(next.arrive) + ' 到' : '';
    const window = next?.timing ? timeLabel(next.timing.from) + '–' + timeLabel(next.timing.to) : '';
    const weather = next?.timing?.weather || '该时段暂无天气预报';
    const weatherNotes = next?.timing ? [next.timing.seasonal, weather].filter(Boolean).join(' · ') : '';
    $('weather').textContent = weatherNotes;
    $('weather').hidden = !weatherNotes;
    if (catalogue) {
      const guidance = { boat_then_walk:'乘船到访，班次以现场为准', view_only:'湖上地标，可从岸边远观' };
      $('spot-time').textContent = guidance[catalogue.arrivalMode] ?? (arrival || '当前时间预算内未找到步行路线');
      const match = shootingStatus(next, minute, budget);
      $('condition').textContent = window ? [window + ' 宜拍',match].filter(Boolean).join(' · ') : catalogue.subjects.join(' · ');
    } else if (type === 'window') {
      $('spot-time').textContent = arrival + ' · ' + window + ' 宜拍';
      $('condition').textContent = next.wait > 0 ? '到达后等约 ' + next.wait + ' 分钟' : '';
    } else if (type === 'shore') {
      $('spot-time').textContent = arrival;
      $('condition').textContent = '可拍湖岸日常光景';
      $('weather').hidden = true;
    } else if (type === 'boat') {
      $('spot-time').textContent = next.walk
        ? '约 ' + next.walk.minutes + ' 分钟走到苏堤南口'
        : '当前步行范围未到苏堤南口';
      $('condition').textContent = '岛上建议 ' + window + ' · 船班和等候另计';
    } else {
      $('spot-time').textContent = '';
      $('condition').textContent = next?.later ? '可浏览稍后的光线窗口。' : '试试改出发时间、增加可用时间，或换一个起点。';
    }
    if (next?.walk) {
      $('route-detail').textContent = type === 'boat' || (catalogue && spot.id === 'santan-pavilion')
        ? '沿图中线路走到苏堤南口，再到花港码头确认上岛班次。登岛后到我心相印亭南侧，' + next.facing + '。'
        : catalogue ? [next.facing, '路线止于最近的步行接入点。'].filter(Boolean).join(' ')
          : '到' + spot.area + '，' + next.facing + '。路线止于最近的步行接入点。';
    }
    if (routeOpen && !next?.walk) setRoute(false);
  }

  function setOriginPicking(picking, restoreFocus = false) {
    originPicking = picking;
    stage.toggleAttribute('data-origin-picking', picking);
    popup.toggleAttribute('data-origin-picking', picking);
    $('origin-crosshair').hidden = !picking;
    pickButton.setAttribute('aria-pressed', String(picking));
    pickButton.textContent = picking ? '取消选点' : '地图选点';
    if (picking) {
      feedback('点地图选起点。用键盘时可平移地图，再按回车确认。');
      stage.querySelector('canvas').focus({ preventScroll:true });
    } else {
      feedback('');
      if (restoreFocus) pickButton.focus({ preventScroll:true });
    }
  }

  function currentOrigin() {
    if (origin.value === 'location') return locate;
    if (origin.value === 'map') return mapOrigin;
    return origins[origin.value];
  }

  function redraw(animate = true) {
    if (!network) return;
    const here = currentOrigin();
    originPoint = surface(here, .031);
    const destinations = spots.filter(spot => spot.routeAnchor).map(spot => ({ id:spot.id, coordinates:spot.routeAnchor }));
    const unchangedOrigin = lastReach?.location === here.join(',');
    const from = unchangedOrigin ? Math.min(lastReach.budget, display.palette.sweep.value) : 0;
    const expanding = !unchangedOrigin || budget > lastReach.budget;
    routeKey = origin.value + ':' + budget;
    reach = network.walkingReach(here, budget, destinations);
    drawReach(animate && expanding, from);
    lastReach = { location:here.join(','), budget };
    updateRecommendation();
    if (routeOpen) drawRoute(recommendation.walk);
    directory.refresh();
  }

  function updateTime() {
    if (!active) return;
    const minute = Number(clock.value);
    const label = timeLabel(minute);
    if (exactClock.value !== label) exactClock.value = label;
    clock.setAttribute('aria-valuetext', '杭州时间 ' + label);
    if (!date.value) return;
    lastDate = date.value;
    const { sunrise, sunset } = solarTimes(date.value, lakeCenter);
    const phase = minute < sunrise - 25 || minute > sunset + 28 ? '夜晚'
      : minute < sunrise + 35 ? '清晨' : minute >= sunset - 55 ? '傍晚' : '白天';
    $('sunrise').textContent = '日出 ' + timeLabel(sunrise);
    $('sunset').textContent = '日落 ' + timeLabel(sunset);
    clock.parentElement.style.setProperty('--rise', (sunrise / 1439 * 100) + '%');
    clock.parentElement.style.setProperty('--set', (sunset / 1439 * 100) + '%');
    $('sky-label').textContent = '杭州时间 · ' + phase + '光照模拟';
    light(solarPosition(date.value, minute, lakeCenter));
    updateRecommendation();
  }

  function timeChange() {
    if (!viewUpdate) viewUpdate = requestAnimationFrame(() => { viewUpdate = 0; updateTime(); });
  }

  function setMoment(key) {
    if (!date.value) return;
    const { sunrise, sunset } = solarTimes(date.value, lakeCenter);
    island = key === 'island';
    if (island) inspectedId = null;
    $('moments').querySelector('[data-moment=island]').setAttribute('aria-pressed', String(island));
    clock.value = key === 'dawn' ? sunrise - 16 : key === 'sunset' ? sunset - 52 : 550;
    updateTime();
  }

  function loadPlan() {
    $('retry').hidden = true;
    if (network) {
      redraw();
      return;
    }
    $('spot-title').textContent = '正在读取西湖路网';
    networkFailed = false;
    loadRequest ??= Promise.all([load('trip-network.json'), loadCollection()])
      .then(([roads]) => {
        network = createTripNetwork(roads);
        pickButton.disabled = false;
      }).catch(() => {
        loadRequest = null;
        networkFailed = true;
        directory.refresh();
        if (active) {
          $('spot-title').textContent = '西湖路网暂时未加载';
          $('condition').textContent = '光照仍可查看，重试后会恢复步行推荐。';
          $('retry').hidden = false;
        }
      });
    loadRequest.then(() => {
      if (active && network) {
        redraw();
        updateForecast();
      }
    });
  }

  function setActive(show, demo) {
    if (!bounds || active === show) return;
    active = show;
    document.body.classList.toggle('lightscape-mode', show);
    $('open').setAttribute('aria-expanded', String(show));
    document.getElementById('nearby-open').setAttribute('aria-expanded', String(show));
    for (const id of ['heading','markers','dock','map-key','map-controls']) $(id).hidden = !show;
    display.group.visible = show;
    if (show) {
      triggers = document.activeElement;
      enter();
      if (!date.value) {
        const local = hangzhouClock();
        date.value = local.date;
        clock.value = local.minute;
      }
      if (demo === 'sunset') setMoment('sunset');
      updateTime();
      loadPlan();
      updateForecast();
      frame(currentOrigin(), budget);
      if (triggers !== document.body) $('title').focus({ preventScroll:true });
    } else {
      if (originPicking) setOriginPicking(false);
      setRoute(false);
      exit();
      (triggers?.isConnected && triggers !== document.body ? triggers : $('open')).focus({ preventScroll:true });
    }
  }

  $('open').addEventListener('click', () => setActive(!active));
  document.getElementById('nearby-open').addEventListener('click', () => {
    setActive(true);
    directory.open('reachable');
  });
  $('close').addEventListener('click', () => setActive(false));
  $('zoom-in').addEventListener('click', () => zoomView(.78));
  $('zoom-out').addEventListener('click', () => zoomView(1.28));
  $('recenter').addEventListener('click', () => frame(currentOrigin(), budget, true));
  $('directory').addEventListener('click', () => directory.open('all'));
  $('back-to-results').addEventListener('click', directory.back);
  $('recommend').addEventListener('click', () => {
    inspectedId = null;
    updateRecommendation();
    frame(currentOrigin(), budget);
    $('spot-title').focus({ preventScroll:true });
  });
  $('nearby').addEventListener('click', () => directory.open('reachable'));
  pickButton.addEventListener('click', () => setOriginPicking(!originPicking, originPicking));
  $('retry').addEventListener('click', loadPlan);
  $('now').addEventListener('click', () => {
    const local = hangzhouClock();
    date.value = local.date;
    clock.value = local.minute;
    island = false;
    $('moments').querySelector('[data-moment=island]').setAttribute('aria-pressed', 'false');
    updateTime();
  });
  $('moments').addEventListener('click', event => {
    const key = event.target.closest('[data-moment]')?.dataset.moment;
    if (key) setMoment(key);
  });
  $('budget').addEventListener('click', event => {
    const button = event.target.closest('[data-budget]');
    if (!button) return;
    budget = Number(button.dataset.budget);
    for (const choice of $('budget').children) choice.setAttribute('aria-pressed', String(choice === button));
    if (routeKey !== origin.value + ':' + budget) {
      redraw();
      frame(currentOrigin(), budget);
    }
  });
  origin.addEventListener('change', () => {
    if (originPicking) setOriginPicking(false);
    feedback('');
    redraw();
    frame(currentOrigin(), budget);
  });
  date.addEventListener('change', () => {
    if (!date.value || !date.validity.valid) {
      date.value = lastDate || hangzhouClock().date;
      feedback('请输入有效日期。已保留上一日期。');
    } else {
      feedback('');
    }
    updateTime();
  });
  clock.addEventListener('input', timeChange);
  exactClock.addEventListener('input', () => {
    const value = exactClock.valueAsNumber;
    if (Number.isFinite(value)) {
      clock.value = Math.floor(value / 60000);
      timeChange();
    }
  });
  exactClock.addEventListener('blur', () => {
    if (!exactClock.value) exactClock.value = timeLabel(Number(clock.value));
  });
  $('route').addEventListener('click', () => setRoute(!routeOpen));
  $('edit-route').addEventListener('click', () => {
    const editing = !popup.hasAttribute('data-route-editing');
    setRouteEditing(editing);
    if (editing) origin.focus();
  });
  $('later').addEventListener('click', () => {
    if (!recommendation?.later) return;
    date.value = recommendation.later.date;
    clock.value = recommendation.later.minute;
    updateTime();
    clock.focus({ preventScroll:true });
  });
  $('locate').addEventListener('click', () => {
    if (originPicking) setOriginPicking(false);
    if (!navigator.geolocation) return feedback('定位不可用，可以选择附近地标。');
    $('locate').disabled = true;
    feedback('正在读取位置…');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      $('locate').disabled = false;
      if (!active) return;
      const [x,y] = [coords.longitude, coords.latitude];
      if (x < bounds[0] || x > bounds[2] || y < bounds[1] || y > bounds[3]) {
        return feedback('当前位置在西湖导览范围外，请选择西湖地标。');
      }
      locate = [x,y];
      if (!origin.querySelector('[value=location]')) origin.add(new Option('当前位置', 'location'));
      origin.value = 'location';
      origin.dispatchEvent(new Event('change'));
    }, () => {
      $('locate').disabled = false;
      if (active) feedback('无法定位，可以选择附近地标。');
    }, { timeout:6500, maximumAge:30000 });
  });
  document.addEventListener('keydown', event => {
    if (!active || event.key !== 'Escape' || document.querySelector('dialog[open], .pswp')) return;
    if (originPicking) {
      event.preventDefault();
      setOriginPicking(false, true);
    } else if (routeOpen) {
      setRoute(false);
      $('route').focus({ preventScroll:true });
    } else if (inspectedId) {
      directory.back();
    } else {
      setActive(false);
    }
  });

  return {
    get active() { return active; },
    get pickingOrigin() { return originPicking; },
    originMarkerAt(x, y) {
      const spot = recommendation?.spot;
      const markers = [['origin-marker', currentOrigin()]];
      if (spot && ['walk','hike'].includes(spot.feature.properties.arrivalMode)) {
        markers.push(['destination-marker', spot.coordinates]);
      }
      let best = null, gap = 13;
      for (const [key, coordinates] of markers) {
        const marker = $(key);
        if (marker.hidden) continue;
        const rect = marker.getBoundingClientRect();
        const distance = Math.hypot(x - rect.left - rect.width / 2, y - rect.top - rect.height / 2);
        if (distance > gap) continue;
        best = coordinates;
        gap = distance;
      }
      return best;
    },
    rejectOrigin(message) { if (originPicking) feedback(message); },
    pickOrigin(coordinates, options) {
      if (!originPicking) return;
      const snapped = network.snapWalkingOrigin(coordinates, options);
      if (!snapped) return feedback('附近未找到步行路网。请点更靠近步道的位置。');
      mapOrigin = snapped;
      if (!origin.querySelector('[value=map]')) origin.add(new Option('地图选定点', 'map'));
      setOriginPicking(false, true);
      origin.value = 'map';
      redraw();
      feedback('已选中附近步道作为出发点。', true);
    },
    init(bbox) {
      bounds = bbox;
      $('open').disabled = false;
      document.getElementById('nearby-open').disabled = false;
      const params = new URLSearchParams(window.location.search);
      const nearbyEntry = params.get('nearby') === '1';
      if (nearbyEntry || params.get('lightscape') === '1') setActive(true, params.get('at'));
      if (nearbyEntry) directory.open('reachable');
    },
    update(now) {
      if (!active) return;
      if (originPicking) $('origin-crosshair').style.setProperty('--origin-pick-y', popup.offsetTop / 2 + 'px');
      if (sweep !== null) {
      const progress = reduced.matches ? 1 : Math.max(0, Math.min(1, (now - sweep.start) / 850));
      display.palette.sweep.value = THREE.MathUtils.lerp(sweep.from, budget + 3, 1 - (1 - progress) ** 1.5);
        if (progress === 1) {
          sweep = null;
          $('map-caption').textContent = '步行可达 · ' + budget + ' 分钟';
        }
      }
      camera.updateMatrixWorld();
      const w = stage.clientWidth, h = stage.clientHeight;
      for (const [name, coordinates] of [['origin-marker',originPoint], ['destination-marker',targetPoint]]) {
        const marker = $(name);
        if (coordinates) point.fromArray(coordinates).project(camera);
        marker.hidden = !coordinates || Math.abs(point.x) > 1 || Math.abs(point.y) > 1 || point.z > 1;
        if (!marker.hidden) {
          marker.style.left = (1 + point.x) * w / 2 + 'px';
          marker.style.top = (1 - point.y) * h / 2 + 'px';
        }
      }
    }
  };
}

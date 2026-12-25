/* West Lake Multi-Weather & Multi-Season Contrast Module (v44)
 * Deferred load after window.__ready — 0 bytes on initial 3D cold-start.
 * Powers:
 *   1. Nearby Contrast Entry Pill + Hero/List multi-weather contrast micro-badges
 *   2. Spot Detail inline Moment Pills + 60fps Split-Curtain drag comparator
 *   3. Full「西湖同机位 · 四季气象反差」Showcase Dialog with live 3D scene sync
 */
(() => {
  if (window.__wlContrastLoaded) return;
  window.__wlContrastLoaded = true;

  const SEASON_META = {
    spring: { icon: '🌸', short: '春', label: '春日' },
    summer: { icon: '🌿', short: '夏', label: '盛夏' },
    autumn: { icon: '🍁', short: '秋', label: '深秋' },
    winter: { icon: '❄', short: '冬', label: '寒冬' }
  };
  const MOOD_META = {
    snow: { icon: '❄', short: '雪', label: '雪景' },
    fog: { icon: '🌫', short: '雾', label: '晨雾' },
    sunset: { icon: '🌅', short: '霞', label: '日落' },
    night: { icon: '🌙', short: '夜', label: '夜色' }
  };
  const TIME_META = {
    dawn: { icon: '🌫', short: '晨', label: '清晨' },
    sunset: { icon: '🌅', short: '霞', label: '日落' },
    night: { icon: '🌙', short: '夜', label: '夜色' },
    day: { icon: '☀', short: '晴', label: '日间' }
  };

  // Curated flagship real-West-Lake contrast stories (photos resolved dynamically from live engine)
  const CURATED_STORIES = [
    {
      id: 'broken-bridge',
      badge: '雪 ⇄ 夏 · 雾 ⇄ 霞',
      categories: ['snow', 'fog', 'sunset', 'season'],
      story: '同一座断桥：冬雪封堤呈极简水墨留白，盛夏残荷映日则成翠绿油画，晨雾与日落更是判若两境。',
      preferredLeft: ['duanqiao-snow', 'duanqiao-fog'],
      preferredRight: ['duanqiao-lotus6k', 'broken-sunset', 'broken-autumn']
    },
    {
      id: 'leifeng-pagoda',
      badge: '雪 ⇄ 晴 · 昼 ⇄ 夜',
      categories: ['snow', 'night', 'season'],
      story: '大雪覆塔如宋画独峙南屏，晴日苍翠恢弘，入夜琉璃灯火点亮整片湖面倒影。',
      preferredLeft: ['leifeng-winter', 'leifeng-night'],
      preferredRight: ['leifeng-sunlit', 'leifeng-night']
    },
    {
      id: 'jixian-lakeside',
      badge: '雾 ⇄ 霞 · 昼 ⇄ 夜',
      categories: ['fog', 'sunset', 'night'],
      story: '晨雾里孤亭隐入青灰湖色，黄昏逆光飞檐燃起满湖赤金，夜色亮灯后水波流光。',
      preferredLeft: ['jixian-dawn-mist', 'jixian-night'],
      preferredRight: ['jixian-golden-eaves', 'jixian-night']
    },
    {
      id: 'pinghu-platform',
      badge: '春樱 ⇄ 蓝调 · 霞',
      categories: ['season', 'night', 'sunset'],
      story: '白日满树春樱垂水清雅，暮色蓝调时刻则化作粉紫霞光与月色平湖。',
      preferredLeft: ['maojiabu-spring-sakura', 'pinghu-golden-sunset'],
      preferredRight: ['pinghu-twilight', 'pinghu-golden-sunset']
    },
    {
      id: 'sudi-spring',
      badge: '水墨雾 ⇄ 夕照 · 秋',
      categories: ['fog', 'sunset', 'season'],
      story: '烟雨寒晨的苏堤只余淡墨桥影，落日余晖里摇橹画舫破开满湖碎金。',
      preferredLeft: ['sudi-ink-mist'],
      preferredRight: ['sudi-golden-boat', 'sudi-autumn']
    },
    {
      id: 'three-pools-stone-towers',
      badge: '飞雪 ⇄ 星芒落日',
      categories: ['snow', 'sunset'],
      story: '冬雪裹素的小瀛洲碑亭静谧如禅，晴日黄昏石塔逆光迸发金色星芒。',
      preferredLeft: ['santan-snow-stele'],
      preferredRight: ['santan-sunset-star']
    },
    {
      id: 'baochu-pagoda',
      badge: '雪山 ⇄ 夜塔镜影',
      categories: ['snow', 'night'],
      story: '宝石山落雪银峰立湖，入夜暖光塔身倒映成漆黑如镜的北岸湖面。',
      preferredLeft: ['baochu-winter'],
      preferredRight: ['baochu-night-mirror']
    },
    {
      id: 'liulang-park',
      badge: '春柳 ⇄ 雾秋 ⇄ 冬杉',
      categories: ['season', 'fog', 'snow'],
      story: '春日垂柳翠幕轻扬，深秋晨雾红叶水岸朦胧，寒冬疏林水杉映出极简静影。',
      preferredLeft: ['liulang-2025', 'liulang-mist-autumn'],
      preferredRight: ['liulang-winter-cedar', 'liulang-mist-autumn']
    },
    {
      id: 'taiziwan-tulips',
      badge: '春樱花海 ⇄ 深秋溪潭',
      categories: ['season'],
      story: '四月郁金香与樱花织就彩色花海，十一月溪草疏影与清潭则归于萧疏空灵。',
      preferredLeft: ['taiziwan-flowers'],
      preferredRight: ['taiziwan-autumn-stream']
    },
    {
      id: 'gushan-park',
      badge: '雪景 ⇄ 橘海 ⇄ 夜望',
      categories: ['snow', 'sunset', 'night'],
      story: '同处孤山湖岸：雪后素白静谧，冬晚橘海铺满平湖，入夜远城灯火低回。',
      preferredLeft: ['gushan-winter'],
      preferredRight: ['gushan-winter-sunset', 'gushan-night']
    },
    {
      id: 'changqiao-bridge',
      badge: '烟雨塔影 ⇄ 黄金落日',
      categories: ['fog', 'sunset'],
      story: '烟雨里雷峰塔若隐若现如宣纸晕染，晴晚落日则把长桥湖面燃成琥珀丝绸。',
      preferredLeft: ['changqiao-mist-pagoda'],
      preferredRight: ['changqiao-pier-sunset']
    },
    {
      id: 'nine-creeks',
      badge: '盛夏绿谷 ⇄ 红枫烟树',
      categories: ['season', 'fog'],
      story: '夏木成荫溪水清冽，深秋红枫夹岸在晨雾中升起一层氤氲山气。',
      preferredLeft: ['nine-creeks'],
      preferredRight: ['jiuxi-mist-maple']
    },
    {
      id: 'bai-causeway-west',
      badge: '夏日荷风 ⇄ 夜柳流金',
      categories: ['season', 'night'],
      story: '白昼白堤荷风十里翠影连天，入夜湖灯映柳化作金色长廊。',
      preferredLeft: ['baidi-lotus6k'],
      preferredRight: ['baidi-night']
    },
    {
      id: 'jingci-temple',
      badge: '春阴黄墙 ⇄ 金秋暖殿',
      categories: ['season', 'sunset'],
      story: '春阴黄墙清寂素雅，深秋晴日暖阳下重檐鎏金大殿耀目生辉。',
      preferredLeft: ['jingci-2025-hall'],
      preferredRight: ['jingci-autumn-gold']
    },
    {
      id: 'chenghuang-pavilion',
      badge: '暮色云霞 ⇄ 金檐夜色',
      categories: ['sunset', 'night'],
      story: '黄昏暮云俯瞰湖山天际，华灯初上后飞檐流光点亮吴山之巅。',
      preferredLeft: ['chenghuang-dusk'],
      preferredRight: ['chenghuang-night']
    },
    {
      id: 'xixi-wetland',
      badge: '春岸蓝花 ⇄ 夏荫古桥',
      categories: ['season'],
      story: '春日蓝花水岸轻盈明媚，盛夏浓荫古木将石拱桥裹入清凉绿穹。',
      preferredLeft: ['xixi-spring'],
      preferredRight: ['xixi-summer-bridge']
    }
  ];

  const getBridge = () => window.__wlContrastBridge || null;

  function photoBadge(photo) {
    const mood = photo.moodTag && photo.moodTag !== 'auto' ? photo.moodTag : '';
    const season = photo.seasonTag || '';
    const time = photo.timeSlot || 'day';
    let icon = '☀';
    let short = '晴';
    if (mood && MOOD_META[mood]) {
      icon = MOOD_META[mood].icon;
      short = MOOD_META[mood].short;
    } else if (time !== 'day' && TIME_META[time]) {
      icon = TIME_META[time].icon;
      short = TIME_META[time].short;
    } else if (season && SEASON_META[season]) {
      icon = SEASON_META[season].icon;
      short = SEASON_META[season].short;
    }
    const cleanTag = photo.contextTag && !/^日间实拍$|^实拍$/.test(photo.contextTag) ? photo.contextTag : '';
    const label = cleanTag
      || (season && SEASON_META[season]?.label)
      || (mood && MOOD_META[mood]?.label)
      || (time !== 'day' && TIME_META[time]?.label)
      || (photo.year ? `${photo.year}实景` : '晴日实景');
    return { icon, short, label, mood, season, time };
  }

  function contrastScore(a, b) {
    if (!a || !b || a.key === b.key) return -1;
    let score = 10;
    const am = a.moodTag && a.moodTag !== 'auto' ? a.moodTag : '';
    const bm = b.moodTag && b.moodTag !== 'auto' ? b.moodTag : '';
    const as = a.seasonTag || '';
    const bs = b.seasonTag || '';
    const at = a.timeSlot || 'day';
    const bt = b.timeSlot || 'day';

    const pair = new Set([am || as || at, bm || bs || bt]);
    const isSnowA = am === 'snow' || as === 'winter';
    const isSnowB = bm === 'snow' || bs === 'winter';
    const isLushA = as === 'summer' || as === 'spring';
    const isLushB = bs === 'summer' || bs === 'spring';
    if ((isSnowA && isLushB) || (isSnowB && isLushA)) score += 90;
    else if ((isSnowA && bm === 'sunset') || (isSnowB && am === 'sunset')) score += 82;

    const isNightA = am === 'night' || at === 'night';
    const isNightB = bm === 'night' || bt === 'night';
    if (isNightA !== isNightB) score += (at === 'day' || bt === 'day') ? 85 : 68;

    const isFogA = am === 'fog' || at === 'dawn';
    const isFogB = bm === 'fog' || bt === 'dawn';
    const isSunsetA = am === 'sunset' || at === 'sunset';
    const isSunsetB = bm === 'sunset' || bt === 'sunset';
    if ((isFogA && isSunsetB) || (isFogB && isSunsetA)) score += 84;
    else if (isFogA !== isFogB) score += 62;

    if (as && bs && as !== bs) {
      if ((as === 'spring' && bs === 'autumn') || (as === 'autumn' && bs === 'spring')) score += 78;
      else score += 55;
    }
    if (am !== bm) score += 28;
    if (at !== bt) score += 22;
    if (pair.size >= 2) score += 6;
    return score;
  }

  function pickStarkestPair(photos, preferredLeft, preferredRight) {
    if (!photos || photos.length < 2) return [0, 0];
    if (preferredLeft && preferredRight) {
      const li = photos.findIndex(p => preferredLeft.includes(p.key));
      const ri = photos.findIndex((p, i) => i !== li && preferredRight.includes(p.key));
      if (li >= 0 && ri >= 0) return [li, ri];
    }
    let best = [0, 1], bestScore = -1;
    for (let i = 0; i < photos.length; i++) {
      for (let j = i + 1; j < photos.length; j++) {
        const sc = contrastScore(photos[i], photos[j]);
        if (sc > bestScore) {
          bestScore = sc;
          best = [i, j];
        }
      }
    }
    // Order cooler/earlier/snow/fog on left, warmer/summer/sunset/night on right for visual rhythm
    const [a, b] = best;
    const rankLeft = p => (p.moodTag === 'snow' || p.seasonTag === 'winter' ? 0 : p.moodTag === 'fog' || p.timeSlot === 'dawn' ? 1 : p.seasonTag === 'spring' ? 2 : 3);
    return rankLeft(photos[a]) <= rankLeft(photos[b]) ? [a, b] : [b, a];
  }

  function summarizeSpotContrast(photos) {
    if (!photos || photos.length < 2) return null;
    const seen = new Set();
    const icons = [];
    const shorts = [];
    for (const p of photos) {
      const b = photoBadge(p);
      const sig = `${b.mood}|${b.season}|${b.time}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      if (!icons.includes(b.icon)) icons.push(b.icon);
      if (!shorts.includes(b.short)) shorts.push(b.short);
    }
    if (seen.size < 2) return null;
    return {
      count: seen.size,
      total: photos.length,
      iconText: icons.slice(0, 4).join(' '),
      shortText: shorts.slice(0, 4).join('·')
    };
  }

  // ===== Reusable 60fps Split-Curtain Widget =====
  function createSplitCurtain(container, options = {}) {
    const root = document.createElement('div');
    root.className = 'wl-curtain';
    root.style.setProperty('--wl-split', '50%');

    const imgAfter = document.createElement('img');
    imgAfter.className = 'wl-curtain-img wl-curtain-after';
    imgAfter.alt = '';
    imgAfter.draggable = false;

    const imgBefore = document.createElement('img');
    imgBefore.className = 'wl-curtain-img wl-curtain-before';
    imgBefore.alt = '';
    imgBefore.draggable = false;

    const divider = document.createElement('div');
    divider.className = 'wl-curtain-divider';
    divider.setAttribute('aria-hidden', 'true');

    const knob = document.createElement('button');
    knob.type = 'button';
    knob.className = 'wl-curtain-knob';
    knob.setAttribute('role', 'slider');
    knob.setAttribute('aria-label', '左右拖动对比不同季节与天气实拍');
    knob.setAttribute('aria-valuemin', '6');
    knob.setAttribute('aria-valuemax', '94');
    knob.setAttribute('aria-valuenow', '50');
    knob.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 7-5 5 5 5M15 7l5 5-5 5"/></svg>';

    const leftTag = document.createElement('button');
    leftTag.type = 'button';
    leftTag.className = 'wl-curtain-tag wl-curtain-tag--left';

    const rightTag = document.createElement('button');
    rightTag.type = 'button';
    rightTag.className = 'wl-curtain-tag wl-curtain-tag--right';

    const tip = document.createElement('span');
    tip.className = 'wl-curtain-bottom-tip';
    tip.textContent = '◂ 左右拖动拉幕对比 ▸';

    root.append(imgAfter, imgBefore, divider, knob, leftTag, rightTag, tip);
    container.replaceChildren(root);

    let pct = 50;
    let dragging = false;
    let animId = 0;

    function setSplit(nextPct) {
      pct = Math.max(6, Math.min(94, nextPct));
      root.style.setProperty('--wl-split', pct.toFixed(2) + '%');
      knob.setAttribute('aria-valuenow', String(Math.round(pct)));
    }

    function updateFromClientX(clientX) {
      const rect = root.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = ((clientX - rect.left) / rect.width) * 100;
      setSplit(ratio);
      if (tip.style.opacity !== '0') {
        tip.style.transition = 'opacity 260ms ease';
        tip.style.opacity = '0';
      }
    }

    function stopDemo() {
      if (animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      }
    }

    root.addEventListener('pointerdown', e => {
      if (e.target.closest('.wl-curtain-tag')) return;
      stopDemo();
      dragging = true;
      root.setPointerCapture?.(e.pointerId);
      updateFromClientX(e.clientX);
    });
    root.addEventListener('pointermove', e => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });
    const endDrag = e => {
      if (!dragging) return;
      dragging = false;
      try { root.releasePointerCapture?.(e.pointerId); } catch {}
    };
    root.addEventListener('pointerup', endDrag);
    root.addEventListener('pointercancel', endDrag);

    knob.addEventListener('keydown', e => {
      stopDemo();
      if (e.key === 'ArrowLeft') { e.preventDefault(); setSplit(pct - 6); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setSplit(pct + 6); }
    });

    leftTag.addEventListener('click', e => {
      e.stopPropagation();
      options.onCycleLeft?.();
    });
    rightTag.addEventListener('click', e => {
      e.stopPropagation();
      options.onCycleRight?.();
    });

    function setPhotos(leftPhoto, rightPhoto, canCycle) {
      if (!leftPhoto || !rightPhoto) return;
      const lb = photoBadge(leftPhoto);
      const rb = photoBadge(rightPhoto);
      imgBefore.src = leftPhoto.src || leftPhoto.thumb;
      imgBefore.style.objectPosition = leftPhoto.position || 'center';
      imgBefore.alt = leftPhoto.alt || leftPhoto.caption || '';

      imgAfter.src = rightPhoto.src || rightPhoto.thumb;
      imgAfter.style.objectPosition = rightPhoto.position || 'center';
      imgAfter.alt = rightPhoto.alt || rightPhoto.caption || '';

      const cycleHint = canCycle ? '<span class="wl-curtain-tag-hint"> ↻</span>' : '';
      const lYear = leftPhoto.year ? ` ${leftPhoto.year}` : '';
      const rYear = rightPhoto.year ? ` ${rightPhoto.year}` : '';
      leftTag.innerHTML = `<span>${lb.icon} ${lb.label}${lYear}</span>${cycleHint}`;
      leftTag.title = canCycle ? '点击切换左侧对比实拍' : leftPhoto.caption || '';
      rightTag.innerHTML = `<span>${rb.icon} ${rb.label}${rYear}</span>${cycleHint}`;
      rightTag.title = canCycle ? '点击切换右侧对比实拍' : rightPhoto.caption || '';
    }

    function playIntroSweep() {
      stopDemo();
      tip.style.opacity = '1';
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setSplit(50);
        return;
      }
      const start = performance.now();
      const duration = 920;
      function frame(now) {
        const t = Math.min(1, (now - start) / duration);
        // Smooth gentle sway 50 -> 36 -> 64 -> 50
        const sway = Math.sin(t * Math.PI * 2) * (1 - t * 0.45) * 16;
        setSplit(50 - sway);
        if (t < 1) animId = requestAnimationFrame(frame);
        else { setSplit(50); animId = 0; }
      }
      animId = requestAnimationFrame(frame);
    }

    return { root, setPhotos, setSplit, playIntroSweep, stopDemo };
  }

  // ===== 1. Nearby Entry Pill & Card Contrast Badges =====
  let entryBtn = null;
  const compactQuery = matchMedia('(max-width: 959px)');
  function ensureNearbyEntry() {
    const explore = document.getElementById('lightscape-explore');
    const feature = document.getElementById('westlake-feature');
    const moods = document.getElementById('westlake-mood-chips');
    if (!explore || !feature) return;
    if (!entryBtn) {
      entryBtn = document.createElement('button');
      entryBtn.type = 'button';
      entryBtn.id = 'wl-contrast-entry';
      entryBtn.className = 'wl-contrast-entry';
      entryBtn.setAttribute('aria-haspopup', 'dialog');
      entryBtn.setAttribute('aria-controls', 'wl-contrast-showcase');
      entryBtn.innerHTML = `
        <span class="wl-contrast-entry-left">
          <span class="wl-contrast-seal">⇄ 景候反差</span>
          <span class="wl-contrast-entry-copy">同机位四季 · 雪/雾/霞/夜拉幕对比</span>
        </span>
        <span class="wl-contrast-entry-meta"></span>
      `;
      entryBtn.addEventListener('click', () => openShowcaseDialog());
      if (compactQuery.addEventListener) compactQuery.addEventListener('change', ensureNearbyEntry);
    }
    const items = resolveShowcaseItems();
    const meta = entryBtn.querySelector('.wl-contrast-entry-meta');
    if (meta) meta.textContent = `${items.length || 16}处 →`;

    if (compactQuery.matches && moods && moods.parentElement) {
      if (moods.nextElementSibling !== entryBtn) {
        moods.insertAdjacentElement('afterend', entryBtn);
      }
    } else if (entryBtn.parentElement !== feature.parentElement || entryBtn.nextElementSibling !== feature) {
      feature.insertAdjacentElement('beforebegin', entryBtn);
    }
  }

  function decorateNearbyCards() {
    const bridge = getBridge();
    if (!bridge) return;
    ensureNearbyEntry();

    // Decorate #westlake-feature hero card (use <em>, NOT <span>, so #westlake-feature > span layout rules never touch it!)
    const feature = document.getElementById('westlake-feature');
    if (feature && !feature.hidden && feature.dataset.spot) {
      const info = bridge.getSpotInfo(feature.dataset.spot);
      const summary = summarizeSpotContrast(info?.photos);
      let badge = feature.querySelector('.wl-hero-contrast-badge');
      if (summary) {
        if (!badge) {
          badge = document.createElement('em');
          badge.className = 'wl-hero-contrast-badge';
          feature.append(badge);
        }
        badge.textContent = `⇄ ${summary.count}景候 · ${summary.iconText}`;
      } else {
        badge?.remove();
      }
    }

    // Decorate #lightscape-explore-options cards
    const options = document.getElementById('lightscape-explore-options');
    if (!options) return;
    for (const btn of options.querySelectorAll('.lightscape-explore-option[data-explore-id]')) {
      const copy = btn.querySelector('.checkin-result-copy');
      if (!copy) continue;
      const oldTag = copy.querySelector('.wl-opt-contrast-tag');
      const info = bridge.getSpotInfo(btn.dataset.exploreId);
      const summary = summarizeSpotContrast(info?.photos);
      if (summary) {
        const tag = oldTag || document.createElement('span');
        tag.className = 'wl-opt-contrast-tag';
        tag.textContent = `⇄ ${summary.count}景候 · ${summary.shortText}`;
        if (!oldTag) copy.append(tag);
      } else {
        oldTag?.remove();
      }
    }
  }

  // ===== 2. Spot Detail Inline Moment Pills + Split-Curtain Comparator =====
  let inlineBar = null;
  let inlineActions = null;
  let inlineCurtainLayer = null;
  let inlineCurtain = null;
  let inlineState = {
    spotId: '',
    photos: [],
    activeIndex: 0,
    comparing: false,
    leftIdx: 0,
    rightIdx: 1
  };

  function ensureInlineNodes() {
    const figure = document.getElementById('lightscape-photo');
    if (!figure) return null;
    const stage = figure.querySelector('.gallery-stage');
    if (!stage) return null;

    if (!inlineCurtainLayer) {
      inlineCurtainLayer = document.createElement('div');
      inlineCurtainLayer.className = 'wl-inline-curtain-layer';
      inlineCurtainLayer.hidden = true;
      stage.append(inlineCurtainLayer);
      inlineCurtain = createSplitCurtain(inlineCurtainLayer, {
        onCycleLeft: () => cycleInlineSide('left'),
        onCycleRight: () => cycleInlineSide('right')
      });
    }
    if (!inlineBar) {
      inlineBar = document.createElement('div');
      inlineBar.id = 'wl-inline-contrast-bar';
      inlineBar.className = 'wl-inline-contrast-bar';
      inlineBar.hidden = true;
      stage.insertAdjacentElement('afterend', inlineBar);
    }
    if (!inlineActions) {
      inlineActions = document.createElement('div');
      inlineActions.id = 'wl-inline-curtain-actions';
      inlineActions.className = 'wl-inline-curtain-actions';
      inlineActions.hidden = true;
      inlineBar.insertAdjacentElement('afterend', inlineActions);
    }
    return { figure, stage };
  }

  function cycleInlineSide(side) {
    const n = inlineState.photos.length;
    if (n < 3) {
      const tmp = inlineState.leftIdx;
      inlineState.leftIdx = inlineState.rightIdx;
      inlineState.rightIdx = tmp;
    } else if (side === 'left') {
      let next = (inlineState.leftIdx + 1) % n;
      if (next === inlineState.rightIdx) next = (next + 1) % n;
      inlineState.leftIdx = next;
    } else {
      let next = (inlineState.rightIdx + 1) % n;
      if (next === inlineState.leftIdx) next = (next + 1) % n;
      inlineState.rightIdx = next;
    }
    renderInlineCurtain();
  }

  function renderInlineCurtain() {
    if (!inlineCurtainLayer || !inlineCurtain) return;
    const active = inlineState.comparing && inlineState.photos.length >= 2;
    inlineCurtainLayer.hidden = !active;
    if (inlineActions) inlineActions.hidden = !active;
    if (!active) return;

    const leftPhoto = inlineState.photos[inlineState.leftIdx];
    const rightPhoto = inlineState.photos[inlineState.rightIdx];
    inlineCurtain.setPhotos(leftPhoto, rightPhoto, inlineState.photos.length >= 2);
    if (inlineActions) {
      const lb = photoBadge(leftPhoto), rb = photoBadge(rightPhoto);
      inlineActions.innerHTML = '';
      const hint = document.createElement('span');
      hint.className = 'wl-inline-pair-hint';
      hint.textContent = `对比：${lb.icon}${lb.label} ⇄ ${rb.icon}${rb.label}（点顶角可换图）`;
      const wallBtn = document.createElement('button');
      wallBtn.type = 'button';
      wallBtn.className = 'wl-inline-wall-btn';
      wallBtn.textContent = '全屏反差墙 ↗';
      wallBtn.addEventListener('click', () => openShowcaseDialog(inlineState.spotId));
      inlineActions.append(hint, wallBtn);
    }
  }

  function renderInlineMomentBar() {
    if (!ensureInlineNodes()) return;
    const photos = inlineState.photos;
    if (!photos || photos.length < 2) {
      inlineBar.hidden = true;
      inlineCurtainLayer.hidden = true;
      inlineActions.hidden = true;
      inlineState.comparing = false;
      return;
    }

    inlineBar.hidden = false;
    inlineBar.innerHTML = '';

    const rail = document.createElement('div');
    rail.className = 'wl-moment-rail';
    rail.setAttribute('role', 'group');
    rail.setAttribute('aria-label', '同机位不同季候实拍切换');

    photos.forEach((photo, idx) => {
      const b = photoBadge(photo);
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'wl-moment-pill';
      pill.dataset.photoIndex = String(idx);
      const isSelected = !inlineState.comparing && idx === inlineState.activeIndex;
      pill.setAttribute('aria-pressed', String(isSelected));
      pill.textContent = `${b.icon} ${b.label}`;
      pill.title = photo.caption || '';
      pill.addEventListener('click', () => {
        inlineState.comparing = false;
        inlineState.activeIndex = idx;
        getBridge()?.selectGalleryIndex?.(idx);
        renderInlineCurtain();
        syncInlinePillStates();
      });
      rail.append(pill);
    });

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = 'wl-inline-curtain-toggle';
    toggle.className = 'wl-curtain-toggle';
    toggle.setAttribute('aria-pressed', String(inlineState.comparing));
    toggle.textContent = inlineState.comparing ? '退出对比' : '⇄ 拉幕对比';
    toggle.addEventListener('click', () => {
      inlineState.comparing = !inlineState.comparing;
      if (inlineState.comparing) {
        const curated = CURATED_STORIES.find(c => c.id === inlineState.spotId);
        const [l, r] = pickStarkestPair(inlineState.photos, curated?.preferredLeft, curated?.preferredRight);
        inlineState.leftIdx = l;
        inlineState.rightIdx = r;
        renderInlineCurtain();
        inlineCurtain.playIntroSweep();
      } else {
        renderInlineCurtain();
      }
      syncInlinePillStates();
    });

    inlineBar.append(rail, toggle);
    renderInlineCurtain();
  }

  function syncInlinePillStates() {
    if (!inlineBar) return;
    for (const pill of inlineBar.querySelectorAll('.wl-moment-pill')) {
      const idx = Number(pill.dataset.photoIndex);
      const active = !inlineState.comparing && idx === inlineState.activeIndex;
      pill.setAttribute('aria-pressed', String(active));
      if (active) {
        pill.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
      }
    }
    const toggle = inlineBar.querySelector('.wl-curtain-toggle');
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(inlineState.comparing));
      toggle.textContent = inlineState.comparing ? '退出对比' : '⇄ 拉幕对比';
    }
  }

  function syncSpotDetail(spotId, photos) {
    const valid = (photos || []).filter(p => p && p.src);
    if (inlineState.spotId !== spotId) {
      inlineState.comparing = false;
      inlineState.activeIndex = 0;
    }
    inlineState.spotId = spotId || '';
    inlineState.photos = valid;
    renderInlineMomentBar();
  }

  function decorateMobilePeek(detail) {
    const win = document.getElementById('westlake-spot-window');
    if (!win || win.hidden || !detail?.peek) return;
    const summary = summarizeSpotContrast(detail.photos);
    const small = win.querySelector('small');
    if (!small || !summary) return;
    const base = (small.textContent || '').replace(/\s*·\s*⇄\s*\d+景候.*$/, '');
    small.textContent = `${base} · ⇄ ${summary.count}景候可对比`;
  }

  // ===== 3. Full「西湖同机位 · 四季气象反差墙」Dialog =====
  let dialogEl = null;
  let dialogCurtain = null;
  let dialogState = {
    category: 'all',
    items: [],
    currentId: '',
    leftIdx: 0,
    rightIdx: 1
  };

  function resolveShowcaseItems() {
    const bridge = getBridge();
    if (!bridge) return [];
    const out = [];
    const seen = new Set();

    for (const curated of CURATED_STORIES) {
      const info = bridge.getSpotInfo(curated.id);
      if (!info || !info.photos || info.photos.length < 2) continue;
      seen.add(curated.id);
      const [l, r] = pickStarkestPair(info.photos, curated.preferredLeft, curated.preferredRight);
      out.push({
        id: info.id,
        name: info.name,
        zone: info.zone,
        badge: curated.badge,
        story: curated.story,
        categories: curated.categories,
        photos: info.photos,
        defaultLeft: l,
        defaultRight: r
      });
    }

    // Also include any other multi-contrast spot dynamically discovered
    for (const extra of bridge.getContrastSpots()) {
      if (seen.has(extra.id) || extra.distinct < 2) continue;
      const summary = summarizeSpotContrast(extra.photos);
      if (!summary) continue;
      const [l, r] = pickStarkestPair(extra.photos);
      const cats = [];
      for (const p of extra.photos) {
        if (p.moodTag === 'snow' || p.seasonTag === 'winter') cats.push('snow');
        if (p.moodTag === 'fog' || p.timeSlot === 'dawn') cats.push('fog');
        if (p.moodTag === 'sunset' || p.timeSlot === 'sunset') cats.push('sunset');
        if (p.moodTag === 'night' || p.timeSlot === 'night') cats.push('night');
      }
      if (!cats.length) cats.push('season');
      out.push({
        id: extra.id,
        name: extra.name,
        zone: extra.zone,
        badge: summary.shortText,
        story: `同一机位呈现 ${summary.count} 种不同季节与气象实拍风貌，拖动拉幕直观感受光影反差。`,
        categories: [...new Set(cats)],
        photos: extra.photos,
        defaultLeft: l,
        defaultRight: r
      });
    }
    return out;
  }

  function ensureDialog() {
    if (dialogEl) return dialogEl;
    dialogEl = document.createElement('dialog');
    dialogEl.id = 'wl-contrast-showcase';
    dialogEl.className = 'wl-contrast-dialog';
    dialogEl.setAttribute('aria-labelledby', 'wl-cd-title');
    dialogEl.innerHTML = `
      <div class="wl-cd-shell">
        <div class="wl-cd-header">
          <div class="wl-cd-title-wrap">
            <span class="wl-contrast-seal">景候反差</span>
            <h2 id="wl-cd-title">西湖同机位 · 四季气象实拍对比</h2>
          </div>
          <button type="button" class="wl-cd-close" aria-label="关闭景候对比墙">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
          </button>
        </div>
        <div class="wl-cd-filters" role="group" aria-label="按气象和季节筛选反差机位">
          <button type="button" class="wl-cd-filter-btn" data-cd-cat="all" aria-pressed="true">✨ 全部精选</button>
          <button type="button" class="wl-cd-filter-btn" data-cd-cat="snow" aria-pressed="false">❄ 雪景反差</button>
          <button type="button" class="wl-cd-filter-btn" data-cd-cat="fog" aria-pressed="false">🌫 晨雾水墨</button>
          <button type="button" class="wl-cd-filter-btn" data-cd-cat="sunset" aria-pressed="false">🌅 日落晚霞</button>
          <button type="button" class="wl-cd-filter-btn" data-cd-cat="night" aria-pressed="false">🌙 蓝调夜色</button>
          <button type="button" class="wl-cd-filter-btn" data-cd-cat="season" aria-pressed="false">🌸 四季花叶</button>
        </div>
        <div class="wl-cd-body">
          <div class="wl-cd-stage-wrap" id="wl-cd-stage"></div>
          <div class="wl-cd-pairs" id="wl-cd-pairs" role="group" aria-label="切换本机位对比组合"></div>
          <div class="wl-cd-info-row">
            <div class="wl-cd-caption">
              <div class="wl-cd-spot-head">
                <strong id="wl-cd-spot-name"></strong>
                <span id="wl-cd-spot-zone"></span>
              </div>
              <p class="wl-cd-story" id="wl-cd-story"></p>
            </div>
            <div class="wl-cd-actions">
              <button type="button" class="wl-cd-btn" id="wl-cd-sync-scene">同步地图季候</button>
              <button type="button" class="wl-cd-btn wl-cd-btn--primary" id="wl-cd-goto-spot">📍 去地图看机位 →</button>
            </div>
          </div>
          <div class="wl-cd-strip" id="wl-cd-strip" role="group" aria-label="选择反差地标"></div>
        </div>
      </div>
    `;
    document.body.append(dialogEl);

    dialogCurtain = createSplitCurtain(dialogEl.querySelector('#wl-cd-stage'), {
      onCycleLeft: () => cycleDialogSide('left'),
      onCycleRight: () => cycleDialogSide('right')
    });

    dialogEl.querySelector('.wl-cd-close').addEventListener('click', () => dialogEl.close());
    dialogEl.addEventListener('click', e => {
      if (e.target === dialogEl) dialogEl.close();
    });

    for (const btn of dialogEl.querySelectorAll('.wl-cd-filter-btn')) {
      btn.addEventListener('click', () => {
        dialogState.category = btn.dataset.cdCat || 'all';
        renderDialogContent(true);
      });
    }

    dialogEl.querySelector('#wl-cd-goto-spot').addEventListener('click', () => {
      const id = dialogState.currentId;
      dialogEl.close();
      if (id) getBridge()?.openSpot?.(id);
    });

    dialogEl.querySelector('#wl-cd-sync-scene').addEventListener('click', () => {
      const item = dialogState.items.find(x => x.id === dialogState.currentId);
      const leftPhoto = item?.photos?.[dialogState.leftIdx];
      const bridge = getBridge();
      if (!leftPhoto || !bridge) return;
      if (leftPhoto.seasonTag) bridge.setSeason?.(leftPhoto.seasonTag);
      if (leftPhoto.moodTag && leftPhoto.moodTag !== 'auto') bridge.setMood?.(leftPhoto.moodTag);
      else bridge.setMood?.('auto');
      dialogEl.close();
      bridge.openSpot?.(item.id);
    });

    return dialogEl;
  }

  function cycleDialogSide(side) {
    const item = dialogState.items.find(x => x.id === dialogState.currentId);
    if (!item || item.photos.length < 2) return;
    const n = item.photos.length;
    if (n === 2) {
      [dialogState.leftIdx, dialogState.rightIdx] = [dialogState.rightIdx, dialogState.leftIdx];
    } else if (side === 'left') {
      let next = (dialogState.leftIdx + 1) % n;
      if (next === dialogState.rightIdx) next = (next + 1) % n;
      dialogState.leftIdx = next;
    } else {
      let next = (dialogState.rightIdx + 1) % n;
      if (next === dialogState.leftIdx) next = (next + 1) % n;
      dialogState.rightIdx = next;
    }
    renderActiveDialogItem(false);
  }

  function renderActiveDialogItem(playSweep) {
    const item = dialogState.items.find(x => x.id === dialogState.currentId);
    if (!item || !dialogEl) return;

    const leftPhoto = item.photos[dialogState.leftIdx] || item.photos[0];
    const rightPhoto = item.photos[dialogState.rightIdx] || item.photos[1];
    dialogCurtain.setPhotos(leftPhoto, rightPhoto, item.photos.length >= 2);
    if (playSweep) dialogCurtain.playIntroSweep();

    dialogEl.querySelector('#wl-cd-spot-name').textContent = item.name;
    dialogEl.querySelector('#wl-cd-spot-zone').textContent = `${item.zone} · 共 ${item.photos.length} 张不同景候实拍`;
    dialogEl.querySelector('#wl-cd-story').textContent = item.story;

    const lb = photoBadge(leftPhoto);
    const syncBtn = dialogEl.querySelector('#wl-cd-sync-scene');
    syncBtn.textContent = `切换地图为「${lb.icon}${lb.label}」`;

    // Render quick pair-preset buttons when spot has 3+ photos
    const pairsHost = dialogEl.querySelector('#wl-cd-pairs');
    pairsHost.innerHTML = '';
    if (item.photos.length >= 3) {
      const pairs = [];
      for (let i = 0; i < item.photos.length; i++) {
        for (let j = i + 1; j < item.photos.length; j++) {
          pairs.push({ i, j, score: contrastScore(item.photos[i], item.photos[j]) });
        }
      }
      pairs.sort((a, b) => b.score - a.score);
      const topPairs = pairs.slice(0, 5);
      for (const p of topPairs) {
        const a = photoBadge(item.photos[p.i]);
        const b = photoBadge(item.photos[p.j]);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wl-cd-pair-btn';
        const isCur = (dialogState.leftIdx === p.i && dialogState.rightIdx === p.j) || (dialogState.leftIdx === p.j && dialogState.rightIdx === p.i);
        btn.setAttribute('aria-pressed', String(isCur));
        btn.textContent = `${a.icon}${a.label} ⇄ ${b.icon}${b.label}`;
        btn.addEventListener('click', () => {
          dialogState.leftIdx = p.i;
          dialogState.rightIdx = p.j;
          renderActiveDialogItem(true);
        });
        pairsHost.append(btn);
      }
      pairsHost.hidden = false;
    } else {
      pairsHost.hidden = true;
    }

    // Highlight active landmark card
    for (const card of dialogEl.querySelectorAll('.wl-cd-card')) {
      const on = card.dataset.spotId === item.id;
      card.setAttribute('aria-pressed', String(on));
      if (on) card.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }
  }

  function renderDialogContent(resetIfFiltered) {
    if (!dialogEl) return;
    for (const btn of dialogEl.querySelectorAll('.wl-cd-filter-btn')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.cdCat === dialogState.category));
    }

    const filtered = dialogState.category === 'all'
      ? dialogState.items
      : dialogState.items.filter(x => x.categories.includes(dialogState.category));
    const list = filtered.length ? filtered : dialogState.items;

    if (resetIfFiltered || !list.some(x => x.id === dialogState.currentId)) {
      const first = list[0];
      if (first) {
        dialogState.currentId = first.id;
        dialogState.leftIdx = first.defaultLeft;
        dialogState.rightIdx = first.defaultRight;
      }
    }

    const strip = dialogEl.querySelector('#wl-cd-strip');
    strip.innerHTML = '';
    for (const item of list) {
      const lp = item.photos[item.defaultLeft] || item.photos[0];
      const rp = item.photos[item.defaultRight] || item.photos[1];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'wl-cd-card';
      card.dataset.spotId = item.id;
      card.setAttribute('aria-pressed', String(item.id === dialogState.currentId));
      card.innerHTML = `
        <div class="wl-cd-card-split">
          <img src="${lp.thumb || lp.src}" alt="" loading="lazy" decoding="async" style="object-position:${lp.position || 'center'}">
          <img src="${rp.thumb || rp.src}" alt="" loading="lazy" decoding="async" style="object-position:${rp.position || 'center'}">
        </div>
        <div class="wl-cd-card-meta">
          <strong>${item.name}</strong>
          <small>${item.badge}</small>
        </div>
      `;
      card.addEventListener('click', () => {
        dialogState.currentId = item.id;
        dialogState.leftIdx = item.defaultLeft;
        dialogState.rightIdx = item.defaultRight;
        renderActiveDialogItem(true);
      });
      strip.append(card);
    }

    renderActiveDialogItem(true);
  }

  function openShowcaseDialog(preferredSpotId) {
    const items = resolveShowcaseItems();
    if (!items.length) return;
    ensureDialog();
    dialogState.items = items;
    dialogState.category = 'all';
    const match = preferredSpotId && items.find(x => x.id === preferredSpotId);
    const target = match || items[0];
    dialogState.currentId = target.id;
    dialogState.leftIdx = target.defaultLeft;
    dialogState.rightIdx = target.defaultRight;
    renderDialogContent(false);
    if (!dialogEl.open) dialogEl.showModal();
  }

  // ===== 4. Wire Events & Initial Hydrate =====
  window.addEventListener('wl:nearby-rendered', () => {
    decorateNearbyCards();
  });

  window.addEventListener('wl:spot-rendered', e => {
    const d = e.detail;
    if (d?.spotId) syncSpotDetail(d.spotId, d.photos);
  });

  window.addEventListener('wl:spot-peek', e => {
    decorateMobilePeek(e.detail);
  });

  const photoFig = document.getElementById('lightscape-photo');
  photoFig?.addEventListener('wl:gallery-update', e => {
    const d = e.detail;
    if (!d) return;
    inlineState.activeIndex = d.index ?? 0;
    if (Array.isArray(d.photos) && d.photos.length && d.photos.length !== inlineState.photos.length) {
      const active = getBridge()?.getActiveSpot?.();
      inlineState.spotId = active?.id || inlineState.spotId;
      inlineState.photos = d.photos;
      renderInlineMomentBar();
    } else {
      syncInlinePillStates();
    }
  });

  // Expose helper for debugging / direct opening
  window.wlContrast = {
    openShowcase: openShowcaseDialog,
    refresh: () => {
      decorateNearbyCards();
      const active = getBridge()?.getActiveSpot?.();
      if (active?.photos?.length) syncSpotDetail(active.id, active.photos);
    }
  };

  // Hydrate immediately if Nearby or a Spot is already rendered before deferred script loaded
  function hydrate() {
    decorateNearbyCards();
    const active = getBridge()?.getActiveSpot?.();
    const fig = document.getElementById('lightscape-photo');
    if (active?.photos?.length && fig && !fig.hidden) {
      syncSpotDetail(active.id, active.photos);
    }
  }
  hydrate();
  setTimeout(hydrate, 450);
})();

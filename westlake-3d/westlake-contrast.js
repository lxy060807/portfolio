/* West Lake Multi-Weather & Multi-Season Contrast Module (v45)
 * Deferred load via afterEntry() — 0 bytes on initial 3D cold-start.
 * Powers:
 *   1. Nearby Dual-Action Bar: 34-Landmark Contrast Wall + Live「双图预览」Split-Preview Mode
 *   2. Spot Detail Inline Moment Pills + 60fps Split-Curtain Drag Comparator
 *   3. Spot Detail「同机位 · 四季气象对比矩阵」(2x2 visual lighting/atmosphere guide cards)
 *   4. Full「西湖同机位 · 四季气象反差墙」Showcase Dialog with live 3D map weather/season sync
 */
(() => {
  if (window.__wlContrastLoaded) return;
  window.__wlContrastLoaded = true;

  const SEASON_META = {
    spring: { icon: '🌸', short: '春', label: '春日', tip: '春日花信 · 嫩绿繁花明媚通透' },
    summer: { icon: '🌿', short: '夏', label: '盛夏', tip: '盛夏浓荫 · 碧水翠荷层次饱满' },
    autumn: { icon: '🍁', short: '秋', label: '深秋', tip: '深秋暖阳 · 红枫金叶质感温润' },
    winter: { icon: '❄', short: '冬', label: '寒冬', tip: '寒冬疏影 · 清冷留白极具宋韵' }
  };
  const MOOD_META = {
    snow: { icon: '❄', short: '雪', label: '雪景', tip: '雪后初霁 · 素白水墨极简大片' },
    fog: { icon: '🌫', short: '雾', label: '晨雾', tip: '清晨薄雾 · 青灰烟雨仙气留白' },
    sunset: { icon: '🌅', short: '霞', label: '日落', tip: '日落前20分 · 暖金余晖逆光剪影' },
    night: { icon: '🌙', short: '夜', label: '夜色', tip: '蓝调入夜 · 飞檐灯火倒映流金' }
  };
  const TIME_META = {
    dawn: { icon: '🌫', short: '晨', label: '清晨', tip: '清晨柔光 · 游人稀少水面如镜' },
    sunset: { icon: '🌅', short: '霞', label: '日落', tip: '黄金暮色 · 逆光拉丝湖面鎏金' },
    night: { icon: '🌙', short: '夜', label: '夜色', tip: '夜色蓝调 · 暖光建筑点亮湖岸' },
    day: { icon: '☀', short: '晴', label: '日间', tip: '晴日顺光 · 视野开阔色彩明朗' }
  };

  // 20 Curated flagship real-West-Lake contrast stories (photos resolved dynamically from live engine)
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
    },
    {
      id: 'huagang-fish-pool',
      badge: '水墨晨雾 ⇄ 晴秋红枫',
      categories: ['fog', 'season'],
      story: '冬晨薄雾里的花港池桥静如淡墨长卷，晴秋红鱼碧水则满园明艳。',
      preferredLeft: ['huagang-mist-bridge'],
      preferredRight: []
    },
    {
      id: 'yudai-bridge',
      badge: '烟雨曲院 ⇄ 夏荷晴虹',
      categories: ['fog', 'season'],
      story: '细雨迷蒙中石桥如虹卧于西里湖，盛夏晴光下碧荷映桥清新通透。',
      preferredLeft: [],
      preferredRight: []
    },
    {
      id: 'fanghe-pavilion',
      badge: '雪梅孤山 ⇄ 晴岸翠色',
      categories: ['snow', 'season'],
      story: '冬雪初霁的放鹤亭古意清绝，晴日绿荫绕亭尽显孤山雅韵。',
      preferredLeft: [],
      preferredRight: []
    },
    {
      id: 'wuguitan',
      badge: '烟波秘境 ⇄ 彩林倒影',
      categories: ['fog', 'season'],
      story: '西湖深处的静水秘境：晨雾似宣纸晕开，晴秋彩林与廊桥倒映如画。',
      preferredLeft: [],
      preferredRight: []
    }
  ];

  const getBridge = () => window.__wlContrastBridge || null;

  function photoBadge(photo) {
    if (photo.guide) {
      const season = photo.seasonTag;
      const meta = SEASON_META[season];
      return { icon: meta?.icon || '◇', short: meta?.short || (photo.seasons?.length ? '梅' : '景'),
        label: photo.contextTag, mood: photo.moodTag, season, time: '', tip: photo.caption };
    }
    const mood = photo.moodTag && photo.moodTag !== 'auto' ? photo.moodTag : '';
    const season = photo.seasonTag || '';
    const time = photo.timeSlot || 'day';
    let icon = '☀';
    let short = '晴';
    let tip = TIME_META.day.tip;
    if (mood && MOOD_META[mood]) {
      icon = MOOD_META[mood].icon;
      short = MOOD_META[mood].short;
      tip = MOOD_META[mood].tip;
    } else if (time !== 'day' && TIME_META[time]) {
      icon = TIME_META[time].icon;
      short = TIME_META[time].short;
      tip = TIME_META[time].tip;
    } else if (season && SEASON_META[season]) {
      icon = SEASON_META[season].icon;
      short = SEASON_META[season].short;
      tip = SEASON_META[season].tip;
    }
    const cleanTag = photo.contextTag && !/^日间实拍$|^实拍$/.test(photo.contextTag) ? photo.contextTag : '';
    const label = cleanTag
      || (season && SEASON_META[season]?.label)
      || (mood && MOOD_META[mood]?.label)
      || (time !== 'day' && TIME_META[time]?.label)
      || (photo.year ? `${photo.year}实景` : '晴日实景');
    return { icon, short, label, mood, season, time, tip };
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
    if (preferredLeft?.length && preferredRight?.length) {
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
    const [a, b] = best;
    const rankLeft = p => (p.moodTag === 'snow' || p.seasonTag === 'winter' ? 0 : p.moodTag === 'fog' || p.timeSlot === 'dawn' ? 1 : p.seasonTag === 'spring' ? 2 : 3);
    return rankLeft(photos[a]) <= rankLeft(photos[b]) ? [a, b] : [b, a];
  }

  function pickBestPartner(photos, baseIndex = 0) {
    if (!photos || photos.length < 2) return -1;
    const base = photos[baseIndex];
    let bestIdx = baseIndex === 0 ? 1 : 0, bestScore = -1;
    for (let i = 0; i < photos.length; i++) {
      if (i === baseIndex) continue;
      const sc = contrastScore(base, photos[i]);
      if (sc > bestScore) {
        bestScore = sc;
        bestIdx = i;
      }
    }
    return bestIdx;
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

  // Pick up to 4 most-distinct weather/season photos for the Spot Matrix
  function pickDistinctMatrixPhotos(photos, maxCount = 4) {
    if (!photos || photos.length < 2) return [];
    const out = [];
    const usedSigs = new Set();
    for (let i = 0; i < photos.length; i++) {
      const p = photos[i];
      const b = photoBadge(p);
      const sig = `${b.mood}|${b.season}|${b.time}`;
      if (usedSigs.has(sig)) continue;
      usedSigs.add(sig);
      out.push({ photo: p, index: i, badge: b });
      if (out.length >= maxCount) break;
    }
    return out.length >= 2 ? out : [];
  }

  // ===== Reusable 60fps Split-Curtain Widget (Progressive Instant-Paint + Optical Drag State) =====
  function createSplitCurtain(container, options = {}) {
    const root = document.createElement('div');
    root.className = 'wl-curtain';
    root.style.setProperty('--wl-split', '50%');

    const imgAfter = document.createElement('img');
    imgAfter.className = 'wl-curtain-img wl-curtain-after';
    imgAfter.alt = '';
    imgAfter.draggable = false;
    imgAfter.decoding = 'async';
    imgAfter.fetchPriority = 'high';

    const imgBefore = document.createElement('img');
    imgBefore.className = 'wl-curtain-img wl-curtain-before';
    imgBefore.alt = '';
    imgBefore.draggable = false;
    imgBefore.decoding = 'async';
    imgBefore.fetchPriority = 'high';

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
    tip.textContent = '左右拖动对照';

    root.append(imgAfter, imgBefore, divider, knob, leftTag, rightTag, tip);
    container.replaceChildren(root);

    let pct = 50;
    let dragging = false;
    let animId = 0;
    let loadToken = 0;

    function loadProgressive(imgEl, photo, fallbackPhoto) {
      const token = loadToken;
      const thumbUrl = photo?.thumb || '';
      const fullUrl = photo?.src || thumbUrl;
      const backupUrl = thumbUrl || fallbackPhoto?.thumb || fallbackPhoto?.src || '';

      imgEl.style.objectPosition = photo?.position || 'center';
      imgEl.alt = photo?.alt || photo?.caption || '';

      const immediateUrl = thumbUrl || fullUrl;
      if (immediateUrl && imgEl.getAttribute('src') !== immediateUrl) {
        imgEl.classList.add('wl-img-loading');
        imgEl.onload = () => {
          if (loadToken === token) imgEl.classList.remove('wl-img-loading');
        };
        imgEl.onerror = () => {
          if (loadToken !== token) return;
          if (backupUrl && imgEl.getAttribute('src') !== backupUrl) {
            imgEl.onerror = null;
            imgEl.src = backupUrl;
          }
          imgEl.classList.remove('wl-img-loading');
        };
        imgEl.src = immediateUrl;
        if (imgEl.complete && imgEl.naturalWidth > 0) {
          imgEl.classList.remove('wl-img-loading');
        }
      }

      if (fullUrl && fullUrl !== immediateUrl) {
        const hiRes = new Image();
        hiRes.decoding = 'async';
        hiRes.onload = () => {
          if (loadToken !== token) return;
          imgEl.src = fullUrl;
          imgEl.classList.remove('wl-img-loading');
        };
        hiRes.src = fullUrl;
      }
    }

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
      if (animId) { cancelAnimationFrame(animId); animId = 0; }
    }

    root.addEventListener('pointerdown', e => {
      if (e.target.closest('.wl-curtain-tag')) return;
      stopDemo();
      dragging = true;
      root.dataset.dragging = '1';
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
      delete root.dataset.dragging;
      try { root.releasePointerCapture?.(e.pointerId); } catch {}
    };
    root.addEventListener('pointerup', endDrag);
    root.addEventListener('pointercancel', endDrag);

    knob.addEventListener('keydown', e => {
      stopDemo();
      if (e.key === 'ArrowLeft') { e.preventDefault(); setSplit(pct - 6); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setSplit(pct + 6); }
    });

    leftTag.addEventListener('click', e => { e.stopPropagation(); options.onCycleLeft?.(); });
    rightTag.addEventListener('click', e => { e.stopPropagation(); options.onCycleRight?.(); });

    function setPhotos(leftPhoto, rightPhoto, canCycle) {
      if (!leftPhoto || !rightPhoto) return;
      loadToken++;
      const lb = photoBadge(leftPhoto);
      const rb = photoBadge(rightPhoto);
      loadProgressive(imgBefore, leftPhoto, rightPhoto);
      loadProgressive(imgAfter, rightPhoto, leftPhoto);

      const cycleHint = canCycle ? '<span class="wl-curtain-tag-hint"> ↻</span>' : '';
      const lYear = leftPhoto.year ? ` ${leftPhoto.year}` : '';
      const rYear = rightPhoto.year ? ` ${rightPhoto.year}` : '';
      leftTag.innerHTML = `<span>${lb.label}${lYear}</span>${cycleHint}`;
      leftTag.title = canCycle ? '点击切换左侧对比实拍' : leftPhoto.caption || '';
      rightTag.innerHTML = `<span>${rb.label}${rYear}</span>${cycleHint}`;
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
      const duration = 900;
      function frame(now) {
        const t = Math.min(1, (now - start) / duration);
        const sway = Math.sin(t * Math.PI * 2) * (1 - t * 0.45) * 16;
        setSplit(50 - sway);
        if (t < 1) animId = requestAnimationFrame(frame);
        else { setSplit(50); animId = 0; }
      }
      animId = requestAnimationFrame(frame);
    }

    return { root, setPhotos, setSplit, playIntroSweep, stopDemo };
  }

  // ===== 1. Nearby Dual-Action Bar & Live Split-Preview Mode =====
  let barWrap = null;
  let entryBtn = null;
  let splitToggleBtn = null;
  let splitPreviewMode = false;
  const compactQuery = matchMedia('(max-width: 959px)');

  function dynamicEntryLabel() {
    const ctx = getBridge()?.getContext?.() || {};
    const mood = ctx.mood || 'auto';
    if (mood === 'snow') return '雪景 ⇄ 夏荷/夜色对比';
    if (mood === 'fog') return '晨雾 ⇄ 日落/晴秋对比';
    if (mood === 'sunset') return '日落 ⇄ 雪景/晨雾对比';
    if (mood === 'night') return '夜色 ⇄ 白昼/雪景对比';
    return '同机位四季 · 气象反差';
  }

  let cachedShowcaseCount = 0;
  function ensureNearbyBar() {
    const explore = document.getElementById('lightscape-explore');
    const feature = document.getElementById('westlake-feature');
    const moods = document.getElementById('westlake-mood-chips');
    if (!explore || !feature || feature.hidden) return;

    if (!barWrap) {
      barWrap = document.createElement('div');
      barWrap.id = 'wl-contrast-bar';
      barWrap.className = 'wl-contrast-bar';

      entryBtn = document.createElement('button');
      entryBtn.type = 'button';
      entryBtn.id = 'wl-contrast-entry';
      entryBtn.className = 'wl-contrast-entry';
      entryBtn.setAttribute('aria-haspopup', 'dialog');
      entryBtn.setAttribute('aria-controls', 'wl-contrast-showcase');
      entryBtn.innerHTML = `
        <span class="wl-contrast-entry-left">
          <span class="wl-contrast-seal">四季对照</span>
          <span class="wl-contrast-entry-copy"></span>
        </span>
        <span class="wl-contrast-entry-meta"></span>
      `;
      entryBtn.addEventListener('click', () => openShowcaseDialog());

      splitToggleBtn = document.createElement('button');
      splitToggleBtn.type = 'button';
      splitToggleBtn.id = 'wl-split-preview-toggle';
      splitToggleBtn.className = 'wl-split-toggle';
      splitToggleBtn.setAttribute('aria-pressed', 'false');
      splitToggleBtn.textContent = '◧ 双图预览';
      splitToggleBtn.title = '在附近列表中直接双图并排对比当季与反差季候实拍';
      splitToggleBtn.addEventListener('click', () => {
        splitPreviewMode = !splitPreviewMode;
        splitToggleBtn.setAttribute('aria-pressed', String(splitPreviewMode));
        document.body.dataset.wlSplitPreview = splitPreviewMode ? 'on' : 'off';
        decorateNearbyCards();
        if (compactQuery.matches) {
          const sc = document.getElementById('checkin-results-scroll');
          if (sc && sc.scrollTop > 0) sc.scrollTop = 0;
        }
      });

      barWrap.append(entryBtn, splitToggleBtn);
      if (compactQuery.addEventListener) compactQuery.addEventListener('change', ensureNearbyBar);
    }

    if (!cachedShowcaseCount) {
      const items = resolveShowcaseItems();
      if (items.length) cachedShowcaseCount = items.length;
    }
    const copy = entryBtn.querySelector('.wl-contrast-entry-copy');
    if (copy) copy.textContent = dynamicEntryLabel();
    const meta = entryBtn.querySelector('.wl-contrast-entry-meta');
    if (meta) meta.textContent = `${cachedShowcaseCount || 34}处 →`;

    if (compactQuery.matches && moods && moods.parentElement) {
      if (moods.nextElementSibling !== barWrap) {
        moods.insertAdjacentElement('afterend', barWrap);
      }
    } else if (barWrap.parentElement !== feature.parentElement || barWrap.nextElementSibling !== feature) {
      feature.insertAdjacentElement('beforebegin', barWrap);
    }
  }

  function decorateNearbyCards() {
    const bridge = getBridge();
    const feature = document.getElementById('westlake-feature');
    if (!bridge || !feature || feature.hidden) return;
    ensureNearbyBar();

    // Decorate #westlake-feature hero card (use <em> and <i>, NEVER <span>!)
    if (feature.dataset.spot) {
      const info = bridge.getSpotInfo(feature.dataset.spot);
      const photos = info?.photos || [];
      const summary = summarizeSpotContrast(photos);
      let badge = feature.querySelector('em.wl-hero-contrast-badge');
      let splitLayer = feature.querySelector('i.wl-hero-split-layer');

      if (summary) {
        if (!badge) {
          badge = document.createElement('em');
          badge.className = 'wl-hero-contrast-badge';
          feature.append(badge);
        }
        const partnerIdx = pickBestPartner(photos, 0);
        const curBadge = photoBadge(photos[0]);
        const altBadge = partnerIdx > 0 ? photoBadge(photos[partnerIdx]) : null;

        if (splitPreviewMode && altBadge) {
          badge.textContent = `${curBadge.label} · ${altBadge.label}`;
          if (!splitLayer) {
            splitLayer = document.createElement('i');
            splitLayer.className = 'wl-hero-split-layer';
            splitLayer.setAttribute('aria-hidden', 'true');
            feature.prepend(splitLayer);
          }
          const leftSrc = photos[0].src || photos[0].thumb;
          const rightSrc = photos[partnerIdx].src || photos[partnerIdx].thumb;
          splitLayer.innerHTML = `<img src="${leftSrc}" alt="" decoding="async" style="object-position:${photos[0].position || 'center'}"><img src="${rightSrc}" alt="" decoding="async" style="object-position:${photos[partnerIdx].position || 'center'}">`;
          feature.setAttribute('data-wl-split-hero', '1');
        } else {
          badge.textContent = `${summary.count} 种光景`;
          splitLayer?.remove();
          feature.removeAttribute('data-wl-split-hero');
        }
      } else {
        badge?.remove();
        splitLayer?.remove();
        feature.removeAttribute('data-wl-split-hero');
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
      const photos = info?.photos || [];
      const summary = summarizeSpotContrast(photos);

      const singleThumb = btn.querySelector(':scope > img.checkin-result-thumb');
      const splitThumb = btn.querySelector(':scope > .wl-opt-split-wrap');

      if (summary) {
        const partnerIdx = pickBestPartner(photos, 0);
        const curB = photoBadge(photos[0]);
        const altB = partnerIdx > 0 ? photoBadge(photos[partnerIdx]) : null;

        const tag = oldTag || document.createElement('span');
        tag.className = 'wl-opt-contrast-tag';
        tag.textContent = splitPreviewMode && altB
          ? `${curB.label} · ${altB.label}`
          : `${summary.count} 景 · ${summary.shortText}`;
        if (!oldTag) copy.append(tag);

        if (splitPreviewMode && altB && singleThumb) {
          singleThumb.hidden = true;
          const wrap = splitThumb || document.createElement('span');
          wrap.className = 'wl-opt-split-wrap';
          wrap.setAttribute('aria-hidden', 'true');
          const lSrc = photos[0].thumb || photos[0].src;
          const rSrc = photos[partnerIdx].thumb || photos[partnerIdx].src;
          wrap.innerHTML = `<img src="${lSrc}" alt="" loading="lazy" decoding="async" style="object-position:${photos[0].position || 'center'}"><img src="${rSrc}" alt="" loading="lazy" decoding="async" style="object-position:${photos[partnerIdx].position || 'center'}">`;
          if (!splitThumb) btn.prepend(wrap);
        } else {
          if (singleThumb) singleThumb.hidden = false;
          splitThumb?.remove();
        }
      } else {
        oldTag?.remove();
        if (singleThumb) singleThumb.hidden = false;
        splitThumb?.remove();
      }
    }
  }

  // ===== 2. Spot Detail Inline Moment Pills + Split-Curtain + Season×Weather Matrix =====
  let inlineBar = null;
  let inlineActions = null;
  let inlineCurtainLayer = null;
  let inlineCurtain = null;
  let spotMatrixEl = null;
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
    if (!spotMatrixEl) {
      spotMatrixEl = document.createElement('section');
      spotMatrixEl.id = 'wl-spot-matrix';
      spotMatrixEl.className = 'wl-spot-matrix';
      spotMatrixEl.setAttribute('aria-label', '同机位四季与气象实拍对比');
      spotMatrixEl.hidden = true;
      figure.append(spotMatrixEl);
    }
    return { figure, stage };
  }

  function cycleInlineSide(side) {
    const n = inlineState.photos.length;
    if (n < 3) {
      [inlineState.leftIdx, inlineState.rightIdx] = [inlineState.rightIdx, inlineState.leftIdx];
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
    syncMatrixActiveStates();
  }

  function activateInlineCurtain(leftIdx, rightIdx) {
    inlineState.comparing = true;
    inlineState.leftIdx = leftIdx;
    inlineState.rightIdx = rightIdx;
    renderInlineCurtain();
    inlineCurtain.playIntroSweep();
    syncInlinePillStates();
    syncMatrixActiveStates();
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
      hint.textContent = `${lb.label} 与 ${rb.label} · 点上方标签换图`;
      const wallBtn = document.createElement('button');
      wallBtn.type = 'button';
      wallBtn.className = 'wl-inline-wall-btn';
      wallBtn.textContent = '全屏反差墙 ↗';
      wallBtn.addEventListener('click', () => openShowcaseDialog(inlineState.spotId));
      inlineActions.append(hint, wallBtn);
    }
  }

  function renderSpotMatrix() {
    if (!spotMatrixEl) return;
    const tiles = pickDistinctMatrixPhotos(inlineState.photos, 4);
    if (tiles.length < 2) {
      spotMatrixEl.hidden = true;
      return;
    }
    spotMatrixEl.hidden = false;
    spotMatrixEl.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'wl-matrix-head';
    head.innerHTML = `<span class="wl-matrix-title">同机位实拍 <span class="wl-matrix-count">${tiles.length} 景</span></span>`;

    const cta = document.createElement('button');
    cta.type = 'button';
    cta.className = 'wl-matrix-cta';
    cta.textContent = inlineState.comparing ? '对照中' : '一键对照';
    cta.addEventListener('click', () => {
      const curated = CURATED_STORIES.find(c => c.id === inlineState.spotId);
      const [l, r] = pickStarkestPair(inlineState.photos, curated?.preferredLeft, curated?.preferredRight);
      activateInlineCurtain(l, r);
      document.getElementById('lightscape-photo')?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    });
    head.append(cta);

    const grid = document.createElement('div');
    grid.className = 'wl-matrix-grid';
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', '选择同机位季节或天气实拍');

    for (const { photo, index, badge } of tiles) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wl-matrix-tile';
      btn.dataset.photoIndex = String(index);
      const isSelected = inlineState.comparing
        ? (index === inlineState.leftIdx || index === inlineState.rightIdx)
        : index === inlineState.activeIndex;
      btn.setAttribute('aria-pressed', String(isSelected));
      const yr = photo.year ? ` · ${photo.year}` : '';
      btn.innerHTML = `
        <div class="wl-matrix-thumb">
          <img src="${photo.thumb || photo.src}" alt="" loading="eager" decoding="async" style="object-position:${photo.position || 'center'}">
          <span class="wl-matrix-chip">${badge.short}${yr}</span>
        </div>
        <div class="wl-matrix-copy">
          <strong>${badge.label}</strong>
          <small>${badge.tip}</small>
        </div>
      `;
      const mImg = btn.querySelector('.wl-matrix-thumb img');
      if (mImg && photo.src && photo.thumb && photo.src !== photo.thumb) {
        mImg.addEventListener('error', () => { mImg.src = photo.src; }, { once: true });
      }
      btn.addEventListener('click', () => {
        if (inlineState.comparing) {
          if (index !== inlineState.leftIdx) {
            inlineState.rightIdx = index;
          } else {
            inlineState.leftIdx = inlineState.rightIdx;
            inlineState.rightIdx = index;
          }
          renderInlineCurtain();
          syncMatrixActiveStates();
        } else {
          inlineState.activeIndex = index;
          getBridge()?.selectGalleryIndex?.(index);
          syncInlinePillStates();
          syncMatrixActiveStates();
        }
        document.getElementById('lightscape-photo')?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
      });
      grid.append(btn);
    }

    spotMatrixEl.append(head, grid);
  }

  function syncMatrixActiveStates() {
    if (!spotMatrixEl || spotMatrixEl.hidden) return;
    for (const tile of spotMatrixEl.querySelectorAll('.wl-matrix-tile')) {
      const idx = Number(tile.dataset.photoIndex);
      const on = inlineState.comparing
        ? (idx === inlineState.leftIdx || idx === inlineState.rightIdx)
        : idx === inlineState.activeIndex;
      tile.setAttribute('aria-pressed', String(on));
    }
    const cta = spotMatrixEl.querySelector('.wl-matrix-cta');
    if (cta) cta.textContent = inlineState.comparing ? '对照中' : '一键对照';
  }

  function renderInlineMomentBar() {
    if (!ensureInlineNodes()) return;
    const photos = inlineState.photos;
    if (!photos || photos.length < 2) {
      inlineBar.hidden = true;
      inlineCurtainLayer.hidden = true;
      inlineActions.hidden = true;
      spotMatrixEl.hidden = true;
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
      pill.textContent = b.label;
      pill.title = photo.caption || '';
      pill.addEventListener('click', () => {
        inlineState.comparing = false;
        inlineState.activeIndex = idx;
        getBridge()?.selectGalleryIndex?.(idx);
        renderInlineCurtain();
        syncInlinePillStates();
        syncMatrixActiveStates();
      });
      rail.append(pill);
    });

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = 'wl-inline-curtain-toggle';
    toggle.className = 'wl-curtain-toggle';
    toggle.setAttribute('aria-pressed', String(inlineState.comparing));
    toggle.textContent = inlineState.comparing ? '退出对比' : '滑动对照';
    toggle.addEventListener('click', () => {
      if (!inlineState.comparing) {
        const curated = CURATED_STORIES.find(c => c.id === inlineState.spotId);
        const [l, r] = pickStarkestPair(inlineState.photos, curated?.preferredLeft, curated?.preferredRight);
        activateInlineCurtain(l, r);
      } else {
        inlineState.comparing = false;
        renderInlineCurtain();
        syncInlinePillStates();
        syncMatrixActiveStates();
      }
    });

    inlineBar.append(rail, toggle);
    renderInlineCurtain();
    renderSpotMatrix();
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
      toggle.textContent = inlineState.comparing ? '退出对比' : '滑动对照';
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
    const base = (small.textContent || '').replace(/\s*·\s*\d+\s*景可对照$/, '');
    small.textContent = `${base} · ${summary.count} 景可对照`;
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
        photos: info.photos,
        defaultLeft: l,
        defaultRight: r
      });
    }

    for (const extra of bridge.getContrastSpots()) {
      if (seen.has(extra.id) || extra.distinct < 2) continue;
      const summary = summarizeSpotContrast(extra.photos);
      if (!summary) continue;
      const [l, r] = pickStarkestPair(extra.photos);
      out.push({
        id: extra.id,
        name: extra.name,
        zone: extra.zone,
        badge: summary.shortText,
        story: `这里收录了 ${summary.count} 种光景，轻点照片上方标签可换图。`,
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
            <span class="wl-contrast-seal">西湖</span>
            <h2 id="wl-cd-title">同机位光景对照</h2>
          </div>
          <button type="button" class="wl-cd-close" aria-label="关闭景候对比墙">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
          </button>
        </div>
        <div class="wl-cd-filters" role="group" aria-label="按气象和季节筛选反差机位">
          <button type="button" class="wl-cd-filter-btn" data-cd-cat="all" aria-pressed="true">精选</button>
          <button type="button" class="wl-cd-filter-btn" data-cd-cat="snow" aria-pressed="false">雪景</button>
          <button type="button" class="wl-cd-filter-btn" data-cd-cat="fog" aria-pressed="false">晨雾</button>
          <button type="button" class="wl-cd-filter-btn" data-cd-cat="sunset" aria-pressed="false">落霞</button>
          <button type="button" class="wl-cd-filter-btn" data-cd-cat="night" aria-pressed="false">夜景</button>
          <button type="button" class="wl-cd-filter-btn" data-cd-cat="season" aria-pressed="false">四季</button>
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
              <button type="button" class="wl-cd-btn wl-cd-btn--primary" id="wl-cd-goto-spot">查看机位</button>
            </div>
          </div>
          <div class="wl-cd-strip" id="wl-cd-strip" role="group" aria-label="选择反差地标"></div>
        </div>
      </div>
    `;
    if (typeof window.wlLakeCover === 'function') {
      const tiles = { all:'autumn-maple', snow:'winter-snow', fog:'mist-ink', sunset:'sunset-amber', night:'blue-hour', season:'spring-jade' };
      for (const filter of dialogEl.querySelectorAll('[data-cd-cat]')) {
        const url = window.wlLakeCover(tiles[filter.dataset.cdCat]);
        filter.style.setProperty('--wl-medallion', 'url("' + url + '")');
      }
    }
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

  // The left photo powers “预览” on the map. A filter must choose that
  // photo too, even if the first picture of a matching place is unrelated.
  function photoPairs(photos, category) {
    const matches = photo => {
      if (category === 'all') return true;
      if (category === 'season') return !!SEASON_META[photo.seasonTag];
      return photo.moodTag === category || photo.timeSlot === category;
    };
    const pairs = [];
    for (let i = 0; i < photos.length; i++) {
      for (let j = i + 1; j < photos.length; j++) {
        const a = photos[i], b = photos[j];
        const left = matches(a), right = matches(b);
        if (!left && !right) continue;
        if (category === 'season' && (!left || !right || a.seasonTag === b.seasonTag)) continue;
        const score = contrastScore(a, b);
        if (score >= 0) pairs.push({ i:left ? i : j, j:left ? j : i, score });
      }
    }
    return pairs.sort((a, b) => b.score - a.score);
  }

  function forCategory(item) {
    if (dialogState.category === 'all') return item;
    const pair = photoPairs(item.photos, dialogState.category)[0];
    if (!pair) return null;
    const a = photoBadge(item.photos[pair.i]), b = photoBadge(item.photos[pair.j]);
    const label = x => dialogState.category === 'season' ? SEASON_META[x.season].short : x.short;
    return { ...item, defaultLeft:pair.i, defaultRight:pair.j, badge:label(a) + ' · ' + label(b) };
  }

  function renderActiveDialogItem(playSweep) {
    const item = dialogState.items.find(x => x.id === dialogState.currentId);
    if (!item || !dialogEl) return;

    const leftPhoto = item.photos[dialogState.leftIdx] || item.photos[0];
    const rightPhoto = item.photos[dialogState.rightIdx] || item.photos[1];
    dialogCurtain.setPhotos(leftPhoto, rightPhoto, item.photos.length >= 2);
    if (playSweep) dialogCurtain.playIntroSweep();

    dialogEl.querySelector('#wl-cd-spot-name').textContent = item.name;
    dialogEl.querySelector('#wl-cd-spot-zone').textContent = `${item.zone} · ${item.photos.length} 张实拍`;
    dialogEl.querySelector('#wl-cd-story').textContent = item.story;

    const lb = photoBadge(leftPhoto);
    const syncBtn = dialogEl.querySelector('#wl-cd-sync-scene');
    syncBtn.textContent = `预览${lb.label}`;

    const pairsHost = dialogEl.querySelector('#wl-cd-pairs');
    const pairFocused = pairsHost.contains(document.activeElement);
    pairsHost.innerHTML = '';
    if (item.photos.length >= 3) {
      const pairs = photoPairs(item.photos, dialogState.category);
      // Keep the visible pair in the strip, including the default and user-chosen pairs.
      const matches = p => (dialogState.leftIdx === p.i && dialogState.rightIdx === p.j) ||
        (dialogState.leftIdx === p.j && dialogState.rightIdx === p.i);
      const topPairs = pairs.slice(0, 5);
      const active = pairs.find(matches);
      if (active && !topPairs.includes(active)) topPairs.unshift(active);
      for (const p of topPairs) {
        const a = photoBadge(item.photos[p.i]);
        const b = photoBadge(item.photos[p.j]);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wl-cd-pair-btn';
        const isCur = matches(p);
        btn.setAttribute('aria-pressed', String(isCur));
        btn.textContent = `${a.label} · ${b.label}`;
        btn.addEventListener('click', () => {
          dialogState.leftIdx = p.i;
          dialogState.rightIdx = p.j;
          renderActiveDialogItem(true);
        });
        pairsHost.append(btn);
      }
      pairsHost.hidden = false;
      if (pairFocused) pairsHost.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    } else {
      pairsHost.hidden = true;
    }

    for (const card of dialogEl.querySelectorAll('.wl-cd-card')) {
      const on = card.dataset.spotId === item.id;
      card.setAttribute('aria-pressed', String(on));
    }
    // Keep each selected tile visible without scrolling the photo off a short screen.
    requestAnimationFrame(() => {
      if (!dialogEl.open) return;
      for (const row of [pairsHost, dialogEl.querySelector('#wl-cd-strip')]) {
        const current = row.querySelector('[aria-pressed="true"]');
        if (row.hidden || !current) continue;
        const box = row.getBoundingClientRect(), item = current.getBoundingClientRect();
        if (item.left < box.left || item.right > box.right) {
          row.scrollLeft += (item.right + item.left - box.left - box.right) / 2;
        }
      }
    });
  }

  function renderDialogContent(resetIfFiltered) {
    if (!dialogEl) return;
    for (const btn of dialogEl.querySelectorAll('.wl-cd-filter-btn')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.cdCat === dialogState.category));
    }

    const list = dialogState.items.map(forCategory).filter(Boolean);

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
    strip.scrollLeft = 0;
    list.forEach((item, idx) => {
      const lp = item.photos[item.defaultLeft] || item.photos[0];
      const rp = item.photos[item.defaultRight] || item.photos[1];
      const eager = idx < 3;
      const loadAttr = eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'wl-cd-card';
      card.dataset.spotId = item.id;
      card.setAttribute('aria-pressed', String(item.id === dialogState.currentId));
      card.innerHTML = `
        <div class="wl-cd-card-split">
          <img src="${lp.thumb || lp.src}" alt="" ${loadAttr} decoding="async" style="object-position:${lp.position || 'center'}">
          <img src="${rp.thumb || rp.src}" alt="" ${loadAttr} decoding="async" style="object-position:${rp.position || 'center'}">
        </div>
        <div class="wl-cd-card-meta">
          <strong>${item.name}</strong>
          <small>${item.badge}</small>
        </div>
      `;
      const [imL, imR] = card.querySelectorAll('.wl-cd-card-split img');
      if (imL && lp.src && lp.thumb && lp.src !== lp.thumb) {
        imL.addEventListener('error', () => { imL.src = lp.src; }, { once: true });
      }
      if (imR && rp.src && rp.thumb && rp.src !== rp.thumb) {
        imR.addEventListener('error', () => { imR.src = rp.src; }, { once: true });
      }
      card.addEventListener('click', () => {
        dialogState.currentId = item.id;
        dialogState.leftIdx = item.defaultLeft;
        dialogState.rightIdx = item.defaultRight;
        renderActiveDialogItem(true);
      });
      strip.append(card);
    });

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
    dialogEl.querySelector('.wl-cd-body').scrollTop = 0;
  }

  // ===== 4. Live 3D Sidebar Edition Cover Season × Day/Night Sync + Eager Directory Thumbs (v50) =====
  const EDITION_COVERS = {
    night: {
      src: './photos/checkin-v33-leifeng-night-thumb.jpg',
      pos: 'center 46%',
      title: '西湖 · 雷峰夜影',
      sub: '湖山灯火 · 实拍取景'
    },
    spring: {
      src: './photos/checkin-v36-maojiabu-spring-sakura-thumb.webp',
      pos: 'center 52%',
      title: '西湖 · 春樱烟柳',
      sub: '春日花信 · 实拍取景'
    },
    summer: {
      src: './photos/checkin-match-jindai-lotus-thumb.webp',
      pos: 'center 54%',
      title: '西湖 · 荷风十里',
      sub: '盛夏翠荷 · 实拍取景'
    },
    autumn: {
      src: './photos/checkin-v35-jiuxi-mist-maple-thumb.webp',
      pos: 'center 50%',
      title: '西湖 · 九溪秋枫',
      sub: '深秋红枫 · 实拍取景'
    },
    winter: {
      src: './photos/checkin-v33-leifeng-winter-thumb.jpg',
      pos: 'center 48%',
      title: '西湖 · 南屏飞雪',
      sub: '寒冬素白 · 实拍取景'
    }
  };

  let lastCoverKey = '';
  let coverSwapSeq = 0;

  function resolveCoverKey() {
    const isNight = document.body?.dataset?.uiTheme === 'dark'
      || document.documentElement?.dataset?.lighting === 'night';
    if (isNight) return 'night';
    const season = document.body?.dataset?.season
      || document.body?.dataset?.scene
      || document.documentElement?.dataset?.season
      || 'winter';
    return EDITION_COVERS[season] ? season : 'winter';
  }

  function syncEditionCover() {
    const coverBtn = document.querySelector('aside#map-guide .edition-cover');
    if (!coverBtn) return;
    const key = resolveCoverKey();
    if (key === lastCoverKey && coverBtn.dataset.wlCoverKey === key) return;
    const spec = EDITION_COVERS[key];
    if (!spec) return;
    lastCoverKey = key;
    coverBtn.dataset.wlCoverKey = key;

    const img = coverBtn.querySelector('img');
    const titleEl = coverBtn.querySelector('.edition-cover-caption strong');
    const subEl = coverBtn.querySelector('.edition-cover-caption span');

    if (titleEl) titleEl.textContent = spec.title;
    if (subEl) subEl.textContent = spec.sub;
    if (!img) return;

    const seq = ++coverSwapSeq;
    const applyCover = () => {
      if (seq !== coverSwapSeq) return;
      img.loading = 'eager';
      img.fetchPriority = 'high';
      img.style.objectPosition = spec.pos;
      img.src = spec.src;
      coverBtn.classList.remove('wl-cover-swapping');
    };

    if (img.getAttribute('src') === spec.src) {
      img.style.objectPosition = spec.pos;
      return;
    }

    coverBtn.classList.add('wl-cover-swapping');
    const pre = new Image();
    pre.decoding = 'async';
    pre.onload = applyCover;
    pre.onerror = applyCover;
    pre.src = spec.src;
  }

  function setupEditionCoverObserver() {
    syncEditionCover();
    const obs = new MutationObserver(() => syncEditionCover());
    const attrFilter = ['data-season', 'data-scene', 'data-ui-theme', 'data-lighting'];
    if (document.body) obs.observe(document.body, { attributes: true, attributeFilter: attrFilter });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: attrFilter });
  }

  function boostDirectoryThumbs() {
    const dlg = document.getElementById('checkin-directory');
    const list = document.getElementById('checkin-directory-results');
    if (!dlg || !list) return;
    const hydrateVisible = () => {
      if (!dlg.open) return;
      const imgs = list.querySelectorAll('img.checkin-list-cover[data-thumb]');
      let count = 0;
      for (const im of imgs) {
        if (count >= 12) break;
        if (im.dataset.thumb && im.getAttribute('src') !== im.dataset.thumb) {
          im.loading = 'eager';
          im.fetchPriority = 'high';
          im.src = im.dataset.thumb;
        }
        count++;
      }
    };
    const listObs = new MutationObserver(hydrateVisible);
    listObs.observe(list, { childList: true, subtree: true });
    const dlgObs = new MutationObserver(() => { if (dlg.open) requestAnimationFrame(hydrateVisible); });
    dlgObs.observe(dlg, { attributes: true, attributeFilter: ['open'] });
    hydrateVisible();
  }

  // ===== 5. Wire Events & Initial Hydrate =====
  window.addEventListener('wl:nearby-rendered', () => {
    decorateNearbyCards();
    syncEditionCover();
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
      syncMatrixActiveStates();
    }
  });

  window.wlContrast = {
    openShowcase: openShowcaseDialog,
    syncEditionCover,
    toggleSplitPreview: on => {
      splitPreviewMode = typeof on === 'boolean' ? on : !splitPreviewMode;
      splitToggleBtn?.setAttribute('aria-pressed', String(splitPreviewMode));
      document.body.dataset.wlSplitPreview = splitPreviewMode ? 'on' : 'off';
      decorateNearbyCards();
    },
    refresh: () => {
      decorateNearbyCards();
      syncEditionCover();
      const active = getBridge()?.getActiveSpot?.();
      if (active?.photos?.length) syncSpotDetail(active.id, active.photos);
    }
  };

  function hydrate() {
    setupEditionCoverObserver();
    boostDirectoryThumbs();
    const feat = document.getElementById('westlake-feature');
    if (feat && !feat.hidden) decorateNearbyCards();
    const active = getBridge()?.getActiveSpot?.();
    const fig = document.getElementById('lightscape-photo');
    if (active?.photos?.length && fig && !fig.hidden) {
      syncSpotDetail(active.id, active.photos);
    }
  }
  hydrate();
})();

(() => {
  const loader = document.getElementById('loader');
  const progress = document.getElementById('checkin-progress');
  let cv = loader?.querySelector('.wl-night-loader-canvas');
  const bootImg = loader?.querySelector('.wl-boot-img');
  const title = document.getElementById('wl-loader-title');
  const subtitle = document.getElementById('wl-loader-subtitle');
  const dataEl = document.getElementById('wl-loader-3d-data');
  if (!loader || !progress || !cv || !dataEl || window.__westlakeNightLoaderSync) return;
  window.__westlakeNightLoaderSync = true;

  const loaderTone = document.documentElement.dataset.loaderTone || 'night';
  if (loaderTone !== 'night') {
    if (title) title.textContent = loaderTone === 'dusk' ? '暮色西湖' : '西湖光景';
    if (subtitle) subtitle.textContent = loaderTone === 'dusk' ? '晚霞沿湖岸缓缓铺开' : '日光沿湖岸缓缓铺开';
  }

  const DATA = JSON.parse(dataEl.textContent || '{}');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const urlParams = new URLSearchParams(window.wlInitialSearch??location.search);
  const isMapView = urlParams.get('view') === 'map' || urlParams.has('trip') || urlParams.has('focus');
  const DESKTOP_CAP     = { src: 'launch/westlake-boot-desktop.webp',     w: 1600, h: 1000, fov: 60, cam: [1.795, 5.124, 4.767], tgt: [0.146, 0.055, 1.408] };
  const MOBILE_CAP      = { src: 'mobile/westlake-boot-mobile.webp',      w: 960,  h: 1440, fov: 96, cam: [2.023, 5.825, 5.232], tgt: [0.146, 0.055, 1.408] };
  const MAP_DESKTOP_CAP = { src: 'launch/westlake-boot-map-desktop.webp', w: 1600, h: 1000, fov: 64, cam: [5.7,   6.8,   8.3],   tgt: [-0.12, 0.05,  0.2] };
  const MAP_MOBILE_CAP  = { src: __WL_POSTER__,  w: 960,  h: 1440, fov: 96, cam: [4.35,  9.5,   6.25],  tgt: [-0.12, 0.05,  0.2] };
  const NEARBY_ORIGINS = {
    south: [120.1443406, 30.2311307],
    north: [120.13366, 30.25467],
    west: [120.1397001, 30.2309416],
    east: [120.157497, 30.253111],
    'broken-bridge': [120.1470303, 30.2609008],
    'changqiao-xiying': [120.1501051, 30.2356583],
    'guozhuang-garden': [120.1275924, 30.245895]
  };
  let activeCap = null;
  let backdropLoaded = false;

  // Read saved session (westlake-lightscape-plan-guided) or URL plan params at millisecond 0
  // so Nearby mode locks onto ANY saved origin (including 地图选定点) and range (1-5 km)!
  function predictNearbyCamera(isCompact) {
    let coords = NEARBY_ORIGINS.south;
    let rangeKm = 2;
    try {
      const p = new URLSearchParams(window.wlInitialSearch??location.search);
      if (p.get('plan') === '1') {
        const s = p.get('start');
        const pt = p.get('point')?.split(',').map(Number);
        if (s === 'map' && pt?.length === 2 && Number.isFinite(pt[0]) && Number.isFinite(pt[1])) coords = pt;
        else if (s && NEARBY_ORIGINS[s]) coords = NEARBY_ORIGINS[s];
        const km = Number(p.get('km'));
        if ([1, 2, 3, 4, 5].includes(km)) rangeKm = km;
      } else {
        const raw = localStorage.getItem('westlake-lightscape-plan-guided');
        const saved = raw ? JSON.parse(raw) : null;
        if (saved && typeof saved === 'object') {
          const validDate = typeof saved.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.date);
          const validMin = Number.isInteger(saved.minute) && saved.minute >= 0 && saved.minute <= 1439;
          const sc = Array.isArray(saved.coordinates) && saved.coordinates.length === 2
            && Number.isFinite(saved.coordinates[0]) && Number.isFinite(saved.coordinates[1])
            && saved.coordinates[0] >= 120.004 && saved.coordinates[0] <= 120.278 && saved.coordinates[1] >= 30.153 && saved.coordinates[1] <= 30.38
            ? saved.coordinates : null;
          if (validDate && validMin) {
            if ((saved.origin === 'map' || saved.origin === 'location') && sc) coords = sc;
            else if (saved.origin && NEARBY_ORIGINS[saved.origin]) coords = NEARBY_ORIGINS[saved.origin];
            if ([1, 2, 3, 4, 5].includes(saved.range)) rangeKm = saved.range;
          } else if ((saved.origin === 'map' || saved.origin === 'location') && sc) {
            coords = sc;
            if ([1, 2, 3, 4, 5].includes(saved.range)) rangeKm = saved.range;
          } else if (saved.origin && NEARBY_ORIGINS[saved.origin]) {
            // atlas-checkin-start.js also applies saved.origin to <select> even without full session fields
            coords = NEARBY_ORIGINS[saved.origin];
            if ([1, 2, 3, 4, 5].includes(saved.range)) rangeKm = saved.range;
          } else if ([1, 2, 3, 4, 5].includes(saved.range)) {
            rangeKm = saved.range;
          }
        }
      }
    } catch {}
    const x = (coords[0] - 120.142) * 96.16;
    const z = -(coords[1] - 30.248) * 111.32;
    const tgt = [x * 0.65, 0.055, z * 0.75];
    const minutes = rangeKm * 1000 / 70;
    const dist = isCompact ? 6.4 + minutes * 0.027 : 5.3 + minutes * 0.035;
    const dLen = Math.hypot(0.27, 0.83, 0.55);
    const cam = [tgt[0] + (0.27 / dLen) * dist, tgt[1] + (0.83 / dLen) * dist, tgt[2] + (0.55 / dLen) * dist];
    return { cam, tgt };
  }

  // Exact 4-point 2D planar homography solver (maps bootImg pixels -> exact live 3D West Lake plane pixels!)
  function solveHomography(srcPts, dstPts) {
    const A = [];
    const b = [];
    for (let i = 0; i < 4; i++) {
      const [u, v] = srcPts[i], [x, y] = dstPts[i];
      A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); b.push(x);
      A.push([0, 0, 0, u, v, 1, -u * y, -v * y]); b.push(y);
    }
    const n = 8;
    for (let col = 0; col < n; col++) {
      let piv = col;
      for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
      if (Math.abs(A[piv][col]) < 1e-10) return null;
      [A[col], A[piv]] = [A[piv], A[col]];
      [b[col], b[piv]] = [b[piv], b[col]];
      const diag = A[col][col];
      for (let c = col; c < n; c++) A[col][c] /= diag;
      b[col] /= diag;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const f = A[r][col];
        for (let c = col; c < n; c++) A[r][c] -= f * A[col][c];
        b[r] -= f * b[col];
      }
    }
    return b; // [h0..h7], h8 = 1
  }

  function applyH(H, u, v) {
    const w = H[6] * u + H[7] * v + 1;
    if (Math.abs(w) < 1e-6) return null;
    return [(H[0] * u + H[1] * v + H[2]) / w, (H[3] * u + H[4] * v + H[5]) / w];
  }

  // Test whether the transformed quad of cap covers the entire viewport [0..cvW] x [0..cvH]
  function quadCoversViewport(H, capW, capH, cvW, cvH) {
    const corners = [applyH(H, 0, 0), applyH(H, capW, 0), applyH(H, capW, capH), applyH(H, 0, capH)];
    if (corners.some(c => !c)) return false;
    const pts = [[0, 0], [cvW, 0], [cvW, cvH], [0, cvH]];
    for (const [px, py] of pts) {
      let sign = 0;
      for (let i = 0; i < 4; i++) {
        const a = corners[i], b = corners[(i + 1) % 4];
        const cr = (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]);
        if (Math.abs(cr) < 1e-4) continue;
        const s = cr > 0 ? 1 : -1;
        if (!sign) sign = s;
        else if (sign !== s) return false;
      }
    }
    return true;
  }

  const ensureBootImg = (cap) => {
    if (!bootImg || activeCap === cap) return;
    activeCap = cap;
    backdropLoaded = false;
    bootImg.classList.remove('is-loaded');
    bootImg.onload = () => { backdropLoaded = true; bootImg.classList.add('is-loaded'); };
    bootImg.src = cap.src;
    if (bootImg.complete && bootImg.naturalWidth > 0) {
      backdropLoaded = true;
      bootImg.classList.add('is-loaded');
    }
  };

  // Exact Three.js PerspectiveCamera + updateFieldOfView + setViewOffset projection
  let vpW = 0, vpH = 0, dpr = 1;
  let projKey = '';
  let lakeScreen = null;   // { pts: [[x,y]...], cum: [...], total: number }
  let lakeCenterScreen = [0, 0];
  let roadsScreen = [];    // [{ tier, delay, dur, shoreDist, pts: [[x,y]...], cum: [...], total: number }]
  let lanternsScreen = []; // [{ x, y, delay, size, distFade, phase }]

  function computeView() {
    const stage = document.getElementById('stage');
    const isLoading = document.body.hasAttribute('data-map-loading');
    const cvW = Math.round(innerWidth);
    const cvH = Math.round(innerHeight);
    const isCompact = cvW < 960;

    let stageW = cvW, stageH = cvH, sLeft = 0, sTop = 0, fx = cvW * 0.5, fy = cvH * 0.5;
    if (isMapView) {
      if (!isLoading && stage?.clientWidth && stage?.clientHeight) {
        const rect = stage.getBoundingClientRect();
        stageW = Math.round(stage.clientWidth);
        stageH = Math.round(stage.clientHeight);
        sLeft = rect.left || 0;
        sTop = rect.top || 0;
      } else if (!isCompact) {
        // Desktop 3D Explore: #stage sits left of --checkin-panel-width: clamp(264px, 25vw, 320px)
        const cs = getComputedStyle(loader);
        const panelW = parseFloat(cs.scrollPaddingRight) || Math.min(320, Math.max(264, cvW * 0.25));
        stageW = Math.max(300, Math.round(cvW - panelW));
        stageH = cvH;
      } else {
        // Mobile 3D Explore: #stage height = 100dvh - var(--wl-nav-reserve) (60px + safe-area-inset-bottom)
        const cs = getComputedStyle(loader);
        const navReserve = parseFloat(cs.scrollPaddingBottom) || 60;
        stageW = cvW;
        stageH = Math.max(300, Math.round(cvH - navReserve));
      }
      fx = sLeft + stageW * 0.5;
      fy = sTop + stageH * 0.5;
    } else {
      // Default Nearby mode: during data-map-loading #stage is temporarily shrunken by header & dock is display:none.
      // Lock to final full-viewport geometry from frame 0 so West Lake stays 0.0px stationary!
      stageW = Math.round((!isLoading && stage?.clientWidth) ? stage.clientWidth : cvW);
      stageH = Math.round((!isLoading && stage?.clientHeight) ? stage.clientHeight : cvH);
      const rect = !isLoading ? stage?.getBoundingClientRect?.() : null;
      sLeft = rect?.left || 0;
      sTop = rect?.top || 0;
      const rawFx = !isLoading ? parseFloat(stage?.style?.getPropertyValue?.('--map-focus-x')) : NaN;
      const rawFy = !isLoading ? parseFloat(stage?.style?.getPropertyValue?.('--map-focus-y')) : NaN;
      // Exact millisecond-0 match to app.js updateInspectionFraming() (desktop left dock = 24+370 = 394px, focusY = 0.45h; mobile focusY = 0.34h)
      fx = (Number.isFinite(rawFx) ? rawFx : (isCompact ? stageW * 0.5 : (394 + stageW) * 0.5)) + sLeft;
      fy = (Number.isFinite(rawFy) ? rawFy : (isCompact ? stageH * 0.34 : stageH * 0.45)) + sTop;
    }

    const minHFov = 44 * Math.PI / 180;
    const fovRad = Math.max(39 * Math.PI / 180, 2 * Math.atan(Math.tan(minHFov / 2) / (stageW / Math.max(1, stageH))));

    // Predict exact millisecond-0 camera (honoring saved origin/range in localStorage!)
    const primaryCap = isMapView
      ? (isCompact ? MAP_MOBILE_CAP : MAP_DESKTOP_CAP)
      : (isCompact ? MOBILE_CAP : DESKTOP_CAP);
    const fallbackCap = isCompact ? MAP_MOBILE_CAP : MAP_DESKTOP_CAP;
    const predicted = isMapView ? { cam: primaryCap.cam, tgt: primaryCap.tgt } : predictNearbyCamera(isCompact);
    let cam = predicted.cam, tgt = predicted.tgt;
    let liveReady = false;

    // Once 3D scene has finished streaming & landed its camera (spreadStartedAt > 0), lock directly to live diagnostics!
    try {
      const diag = window.__sceneDiagnostics?.();
      if (diag?.ready && Array.isArray(diag.camera) && Array.isArray(diag.target) && !diag.performance?.streaming) {
        const dPred = Math.hypot(diag.camera[0] - predicted.cam[0], diag.camera[1] - predicted.cam[1], diag.camera[2] - predicted.cam[2]);
        if (dPred < 0.03 || spreadStartedAt > 0) {
          cam = diag.camera;
          tgt = diag.target;
          liveReady = true;
        }
      }
    } catch {}

    const view = { cvW, cvH, stageW, stageH, sLeft, sTop, fx, fy, fovRad, cam, tgt, liveReady };

    // Position the static night backdrop via EXACT planar homography on West Lake plane y = 0.02!
    // Guarantees 0.00px West Lake alignment for ANY saved origin (including 地图选定点) and ANY range 1-5km!
    if (bootImg) {
      const liveProj = makeProjector(view);
      const planePts = [[-1.0, 0.02, -1.0], [1.2, 0.02, -1.0], [1.2, 0.02, 1.2], [-1.0, 0.02, 1.2]];
      const dstPts = planePts.map(p => liveProj(p[0], p[1], p[2]));
      const buildH = (cap) => {
        const capProj = makeProjector({
          stageW: cap.w, stageH: cap.h, fx: cap.w * 0.5, fy: cap.h * 0.5,
          fovRad: cap.fov * Math.PI / 180, cam: cap.cam, tgt: cap.tgt
        });
        const srcPts = planePts.map(p => capProj(p[0], p[1], p[2]));
        if (srcPts.some(p => !p) || dstPts.some(p => !p)) return null;
        return solveHomography(srcPts, dstPts);
      };

      const dSame = Math.hypot(cam[0] - primaryCap.cam[0], cam[1] - primaryCap.cam[1], cam[2] - primaryCap.cam[2])
                  + Math.hypot(tgt[0] - primaryCap.tgt[0], tgt[1] - primaryCap.tgt[1], tgt[2] - primaryCap.tgt[2]);

      let chosenCap = primaryCap;
      let chosenH = null;
      if (dSame > 0.005) {
        const hPrimary = buildH(primaryCap);
        if (hPrimary && quadCoversViewport(hPrimary, primaryCap.w, primaryCap.h, cvW, cvH)) {
          chosenCap = primaryCap;
          chosenH = hPrimary;
        } else {
          const hFallback = buildH(fallbackCap);
          if (hFallback) {
            chosenCap = fallbackCap;
            chosenH = hFallback;
          } else {
            chosenCap = primaryCap;
            chosenH = hPrimary;
          }
        }
      }

      ensureBootImg(chosenCap);
      if (chosenH) {
        bootImg.style.width = chosenCap.w + 'px';
        bootImg.style.height = chosenCap.h + 'px';
        bootImg.style.left = '0px';
        bootImg.style.top = '0px';
        bootImg.style.transform = 'matrix3d(' + chosenH[0].toFixed(6) + ',' + chosenH[3].toFixed(6) + ',0,' + chosenH[6].toFixed(8) + ','
          + chosenH[1].toFixed(6) + ',' + chosenH[4].toFixed(6) + ',0,' + chosenH[7].toFixed(8) + ',0,0,1,0,'
          + chosenH[2].toFixed(3) + ',' + chosenH[5].toFixed(3) + ',0,1)';
      } else {
        // Canonical pinhole fast-path (exact uniform scale + translation, 0.00px!)
        const scale = (stageH * Math.tan(chosenCap.fov * Math.PI / 360)) / (chosenCap.h * Math.tan(fovRad / 2));
        const wPx = chosenCap.w * scale;
        const hPx = chosenCap.h * scale;
        bootImg.style.width = wPx.toFixed(2) + 'px';
        bootImg.style.height = hPx.toFixed(2) + 'px';
        bootImg.style.left = '0px';
        bootImg.style.top = '0px';
        bootImg.style.transform = 'translate(' + (fx - wPx * 0.5).toFixed(2) + 'px, ' + (fy - hPx * 0.5).toFixed(2) + 'px)';
      }
    }

    return view;
  }

  function makeProjector(v) {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
    const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
    const zAxis = norm(sub(v.cam, v.tgt));
    const xAxis = norm(cross([0, 1, 0], zAxis));
    const yAxis = cross(zAxis, xAxis);
    const top = Math.tan(v.fovRad / 2);
    const aspect = v.stageW / Math.max(1, v.stageH);
    const halfW = v.stageW * 0.5, halfH = v.stageH * 0.5;
    return (x, y, z) => {
      const rx = x - v.cam[0], ry = y - v.cam[1], rz = z - v.cam[2];
      const depth = -(rx*zAxis[0] + ry*zAxis[1] + rz*zAxis[2]);
      if (depth < 0.08) return null;
      const vx = rx*xAxis[0] + ry*xAxis[1] + rz*xAxis[2];
      const vy = rx*yAxis[0] + ry*yAxis[1] + rz*yAxis[2];
      return [
        (vx / (depth * top * aspect)) * halfW + v.fx,
        -(vy / (depth * top)) * halfH + v.fy
      ];
    };
  }

  // Smooth Catmull-Rom subdivision for silky fluid splines on Canvas
  function subdivideSpline(pts, closed, stepsPerSeg) {
    const n = pts.length;
    if (n < 2) return pts;
    const at = i => closed ? pts[(i % n + n) % n] : pts[clamp(i, 0, n - 1)];
    const out = [];
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      const count = i === segs - 1 ? stepsPerSeg : stepsPerSeg;
      for (let s = 0; s < count; s++) {
        const t = s / stepsPerSeg, t2 = t * t, t3 = t2 * t;
        const x = 0.5 * ((2*p1[0]) + (-p0[0] + p2[0])*t + (2*p0[0] - 5*p1[0] + 4*p2[0] - p3[0])*t2 + (-p0[0] + 3*p1[0] - 3*p2[0] + p3[0])*t3);
        const y = 0.5 * ((2*p1[1]) + (-p0[1] + p2[1])*t + (2*p0[1] - 5*p1[1] + 4*p2[1] - p3[1])*t2 + (-p0[1] + 3*p1[1] - 3*p2[1] + p3[1])*t3);
        out.push([x, y]);
      }
    }
    out.push(closed ? [out[0][0], out[0][1]] : pts[n - 1]);
    return out;
  }

  function buildArcLengths(pts) {
    const cum = new Float32Array(pts.length);
    for (let i = 1; i < pts.length; i++) {
      cum[i] = cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    return { pts, cum, total: cum[pts.length - 1] || 1 };
  }

  let cachedProjection;
  function syncProjection() {
    if (projKey && cachedProjection) return cachedProjection;
    const v = cachedProjection = computeView();
    const key = [v.cvW, v.cvH, v.stageW, v.stageH, v.fx.toFixed(1), v.fy.toFixed(1), v.cam[0].toFixed(3), v.cam[1].toFixed(3), v.cam[2].toFixed(3), v.tgt[0].toFixed(3), v.tgt[2].toFixed(3)].join('|');
    if (key === projKey && lakeScreen) return v;
    projKey = key;

    const newDpr = Math.min(2, devicePixelRatio || 1);
    if (vpW !== v.cvW || vpH !== v.cvH || dpr !== newDpr) {
      vpW = v.cvW; vpH = v.cvH; dpr = newDpr;

    }

    const proj = makeProjector(v);
    const lc = proj(DATA.lakeCenter[0], 0.02, DATA.lakeCenter[1]);
    lakeCenterScreen = lc || [v.fx, v.fy];

    // 1. Clean OUTER West Lake shoreline ONLY (zero lines inside lake!)
    const rawLake = [];
    for (let i = 0; i < DATA.lake.length; i += 2) {
      const p = proj(DATA.lake[i], 0.022, DATA.lake[i + 1]);
      if (p) rawLake.push(p);
    }
    lakeScreen = buildArcLengths(subdivideSpline(rawLake, true, 4));

    // 2. Hangzhou 3D roads projected live across full viewport
    const pad = 160;
    const roadFalloff = isMapView ? 5.2 : 4.0;
    roadsScreen = [];
    for (let i = 0; i < DATA.roads.length; i++) {
      const [tier, delay, dur, shoreDist, flat] = DATA.roads[i];
      const raw = [];
      let anyVisible = false;
      for (let j = 0; j < flat.length; j += 2) {
        const p = proj(flat[j], 0.03, flat[j + 1]);
        if (!p) continue;
        raw.push(p);
        if (p[0] >= -pad && p[0] <= v.cvW + pad && p[1] >= -pad && p[1] <= v.cvH + pad) anyVisible = true;
      }
      if (!anyVisible || raw.length < 2) continue;
      const smooth = raw.length >= 3 ? subdivideSpline(raw, false, 3) : raw;
      const arc = buildArcLengths(smooth);
      if (arc.total < 6) continue;
      const distFade = Math.exp(-Math.pow(shoreDist / roadFalloff, 1.42));
      roadsScreen.push({ tier, delay, dur, shoreDist, distFade, pts: arc.pts, cum: arc.cum, total: arc.total });
    }

    // 3. Soft roadside city lantern sparkles
    const lanternFalloff = isMapView ? 5.4 : 4.2;
    lanternsScreen = [];
    for (let i = 0; i < DATA.lanterns.length; i++) {
      const [lx, lz, lDelay, sz] = DATA.lanterns[i];
      const p = proj(lx, 0.04, lz);
      if (!p || p[0] < -40 || p[0] > v.cvW + 40 || p[1] < -40 || p[1] > v.cvH + 40) continue;
      const ds = Math.hypot(lx - DATA.lakeCenter[0], lz - DATA.lakeCenter[1]);
      lanternsScreen.push({
        x: p[0], y: p[1], delay: lDelay, size: sz,
        distFade: Math.exp(-Math.pow(Math.max(0, ds - 0.8) / lanternFalloff, 1.45)),
        phase: i * 1.73
      });
    }
    return v;
  }

  // Extract a smooth sub-polyline between fractional arc-length [f0, f1] (0..1)
  let shownPct = 0, spreadStartedAt = 0, meltTriggered = false;

  // All the canvas drawing lives in one place. A dedicated animation clock
  // keeps tracing the shore while WebGL links programs on the page thread.
  function renderShoreline(canvas, initial, report) {
    const ctx = canvas.getContext('2d', {alpha:true});
    const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
    const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
    const easeOutQuart = t => 1 - Math.pow(1 - t, 4);

    // Pre-rendered ultra-soft radial warm-gold glow sprite (fast 60fps additive bokeh & pulse heads)
    const glowSprite = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(96, 96) : document.createElement('canvas');
    glowSprite.width = glowSprite.height = 96;
    const gctx = glowSprite.getContext('2d');
    const gg = gctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    gg.addColorStop(0, 'rgba(255,251,235,1)');
    gg.addColorStop(0.18, 'rgba(255,226,154,0.74)');
    gg.addColorStop(0.45, 'rgba(255,168,58,0.22)');
    gg.addColorStop(0.76, 'rgba(255,134,24,0.05)');
    gg.addColorStop(1, 'rgba(255,120,16,0)');
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, 96, 96);

    // Exact capture profiles matching app.js initial 3D camera across BOTH entry modes + ANY saved origin/range!
    function samplePointAt(arc, frac) {
      const d = clamp(frac, 0, 1) * arc.total;
      const cum = arc.cum, pts = arc.pts;
      let lo = 0, hi = cum.length - 1;
      while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (cum[mid] <= d) lo = mid; else hi = mid; }
      const seg = (cum[hi] - cum[lo]) || 1;
      const t = clamp((d - cum[lo]) / seg, 0, 1);
      return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t, lo, hi];
    }

    function traceSubPath(arc, f0, f1) {
      if (f1 <= f0 + 0.0005) return null;
      const pStart = samplePointAt(arc, f0);
      const pEnd = samplePointAt(arc, f1);
      ctx.beginPath();
      ctx.moveTo(pStart[0], pStart[1]);
      const pts = arc.pts;
      for (let i = pStart[3]; i <= pEnd[2]; i++) {
        if (i > pStart[2] && i < pts.length) ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.lineTo(pEnd[0], pEnd[1]);
      return { start: pStart, end: pEnd };
    }
    let state = initial, target = 0, shownPct = 0, spreadStartedAt = 0, tail;
    const bootAt = performance.now();
    let last = bootAt, lastReport = last, stageAt = last, stopped = false;
    function update(message) {
      if (message.stop) { stopped = true; return; }
      if (message.state) {
        state = message.state;
        canvas.width = Math.round(state.vpW * state.dpr);
        canvas.height = Math.round(state.vpH * state.dpr);
      }
      if (message.from > shownPct) shownPct = message.from;
      if (message.value > target && !spreadStartedAt) {
        target = Math.min(98, message.value);
        stageAt = performance.now();
      }
      if (message.finish) {
        // The worker may have kept drawing while the main thread was
        // uploading geometry. Finish from the current arc, not its last
        // (possibly delayed) progress notification.
        const remaining = clamp((100 - shownPct) * 7, 32, 490);
        tail = {start:performance.now(),from:shownPct,ms:Math.min(remaining,message.finish)};
      }
      if (message.complete) {
        tail = null;
        target = shownPct = 100;
        spreadStartedAt = performance.now();
      }
    }
    function draw(now) {
      if (stopped) return;
      const {vpW,vpH,dpr,lakeScreen,lakeCenterScreen,roadsScreen,lanternsScreen,isMapView,reduced} = state;
      const dt = clamp(now - last,0,80);
      last = now;
      const advance = 1 - Math.exp(-Math.max(0,now - stageAt)/1100);
      // A module preload exposes no byte counters. Smooth the approach to the
      // first draw milestone, never reaching it until the renderer reports in.
      const downloading = vpW < 960 && target < 58;
      const next = downloading
        ? Math.max(target, 57 * (1 - Math.exp(-Math.max(0,now - bootAt) / 2700)))
        : Math.max(target,Math.min(98.5,target + advance * (target < 80 ? 8 : 2) + (target < 80 ? 5 * (1 - Math.exp(-(now - stageAt)/6000)) : 0)));
      if (tail) {
        const phase = clamp((now - tail.start) / tail.ms, 0, 1);
        shownPct = phase === 1 ? 100 : tail.from + (100 - tail.from) * phase;
      } else if (!spreadStartedAt) {
        // Once the survey is uploaded and the final two frames are being
        // prepared, use their actual draw time to cover the last stretch.
        // Leave the join open until the GPU fence releases the full map.
        const drawing = vpW < 960 && target >= 93;
        const goal = drawing && target >= 97 ? 99.3 : next;
        const limit = drawing ? .066 : .037;
        const smooth = 1 - Math.exp(-dt / (drawing ? 88 : 215));
        shownPct = reduced ? target : Math.max(shownPct, Math.min(shownPct + dt * limit, shownPct + (goal - shownPct) * smooth));
      }
      if ((tail && shownPct === 100) || now - lastReport > 100) { report(shownPct); lastReport = now; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vpW, vpH);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const spreadT = spreadStartedAt ? (now - spreadStartedAt) / 440 : 0;
      // Graceful overall wave exhale synchronized with backdrop melt (t = 0.88s -> 1.68s)
      const waveExhale = spreadT <= 0.88 ? 1 : clamp(1 - (spreadT - 0.88) / 0.80, 0, 1);

      // ---------------------------------------------------------
      // A. Soft radial atmospheric city warmth (spreadT > 0)
      // ---------------------------------------------------------
      if (spreadT > 0 && !reduced) {
        const washProg = easeOutCubic(clamp(spreadT / 1.35, 0, 1));
        const washR = (0.18 + 0.92 * washProg) * Math.max(vpW, vpH);
        const washEnv = Math.sin(clamp(spreadT / 1.55, 0, 1) * Math.PI * 0.88) * waveExhale;
        if (washEnv > 0.005) {
          const wg = ctx.createRadialGradient(lakeCenterScreen[0], lakeCenterScreen[1], 0, lakeCenterScreen[0], lakeCenterScreen[1], washR);
          wg.addColorStop(0, `rgba(255,214,126,${(0.11 * washEnv).toFixed(3)})`);
          wg.addColorStop(0.38, `rgba(255,168,54,${(0.065 * washEnv).toFixed(3)})`);
          wg.addColorStop(0.74, `rgba(255,140,28,${(0.018 * washEnv).toFixed(3)})`);
          wg.addColorStop(1, 'rgba(255,130,20,0)');
          ctx.fillStyle = wg;
          ctx.fillRect(0, 0, vpW, vpH);
        }
      }

      // ---------------------------------------------------------
      // B. Organic Flowing Hangzhou Road Lights (NO rigid sticks!)
      // ---------------------------------------------------------
      if (spreadT > 0 && waveExhale > 0.01) {
        const widthScale = clamp(vpW / 1280, 0.72, 1.15);
        for (let i = 0; i < roadsScreen.length; i++) {
          const r = roadsScreen[i];
          const dt = spreadT - r.delay;
          if (dt <= 0) continue;
          const lin = dt / r.dur;
          const headFrac = reduced ? 1 : easeOutQuart(clamp(lin, 0, 1));
          const atten = r.distFade * waveExhale;
          if (atten < 0.01) continue;

          // 1) Whisper-soft residual streetlamp glow left behind the wave (delicate & atmospheric!)
          const resAlpha = (r.tier === 1 ? 0.30 : r.tier === 2 ? 0.19 : 0.12) * atten;
          const haloAlpha = (r.tier === 1 ? 0.085 : r.tier === 2 ? 0.054 : 0.032) * atten;
          if (resAlpha > 0.008) {
            traceSubPath(r, 0, headFrac);
            ctx.strokeStyle = `rgba(255,164,52,${haloAlpha.toFixed(3)})`;
            ctx.lineWidth = (r.tier === 1 ? 5.6 : r.tier === 2 ? 3.8 : 2.8) * widthScale;
            ctx.stroke();

            ctx.strokeStyle = `rgba(255,224,152,${resAlpha.toFixed(3)})`;
            ctx.lineWidth = (r.tier === 1 ? 1.22 : r.tier === 2 ? 0.90 : 0.68) * widthScale;
            ctx.stroke();
          }

          // 2) Flowing Golden Comet Pulse gliding smoothly along the curved avenue!
          if (!reduced && lin < 1.54) {
            const tailLin = clamp(lin - 0.44, 0, 1);
            const tailFrac = easeOutQuart(tailLin);
            const pulseFade = lin <= 0.88 ? 1 : clamp(1 - (lin - 0.88) / 0.66, 0, 1);
            const pa = pulseFade * (0.48 + 0.52 * r.distFade) * waveExhale;
            if (pa > 0.015 && headFrac > tailFrac + 0.003) {
              const seg = traceSubPath(r, tailFrac, headFrac);
              if (seg) {
                const lg = ctx.createLinearGradient(seg.start[0], seg.start[1], seg.end[0], seg.end[1]);
                lg.addColorStop(0, 'rgba(255,168,54,0)');
                lg.addColorStop(0.52, `rgba(255,212,114,${(0.54 * pa).toFixed(3)})`);
                lg.addColorStop(1, `rgba(255,250,224,${(0.90 * pa).toFixed(3)})`);
                ctx.strokeStyle = lg;
                ctx.lineWidth = (r.tier === 1 ? 2.3 : r.tier === 2 ? 1.65 : 1.22) * widthScale;
                ctx.stroke();

                // Soft luminous sprite right at the gliding pulse head
                if (lin < 1.12) {
                  const headGlow = (r.tier === 1 ? 19 : r.tier === 2 ? 14 : 10.5) * widthScale;
                  ctx.globalAlpha = clamp(0.64 * pa, 0, 0.78);
                  ctx.drawImage(glowSprite, seg.end[0] - headGlow * 0.5, seg.end[1] - headGlow * 0.5, headGlow, headGlow);
                  ctx.globalAlpha = 1;
                }
              }
            }
          }
        }

        // 3) Organic Roadside Lantern Bokeh Sparkles (万家灯火微芒)
        for (let i = 0; i < lanternsScreen.length; i++) {
          const l = lanternsScreen[i];
          const age = spreadT - l.delay;
          if (age <= 0) continue;
          const bloom = easeOutCubic(clamp(age / 0.38, 0, 1));
          const shimmer = 0.82 + 0.18 * Math.sin(spreadT * 5.2 + l.phase);
          const la = 0.42 * bloom * shimmer * l.distFade * waveExhale;
          if (la < 0.015) continue;
          const rad = (6.5 + 5.5 * l.size) * (0.65 + 0.35 * bloom);
          ctx.globalAlpha = clamp(la, 0, 0.65);
          ctx.drawImage(glowSprite, l.x - rad * 0.5, l.y - rad * 0.5, rad, rad);
        }
        ctx.globalAlpha = 1;
      }

      // ---------------------------------------------------------
      // C. Silky Outer West Lake Shoreline ONLY (ZERO lake interior lines!)
      // ---------------------------------------------------------
      if (lakeScreen && shownPct > 0.3) {
        const shoreFrac = clamp(shownPct / 100, 0, 1);
        const shoreScale = isMapView ? 0.78 : 1.0;
        // Soften gently during spread so the lake gracefully releases energy into the city
        const shoreBreath = spreadT > 0 ? (1 - 0.35 * easeOutCubic(clamp(spreadT / 1.0, 0, 1))) * waveExhale : 1;
        const shoreSurge = spreadT > 0 ? 1 + 0.35 * Math.sin(clamp(spreadT / 0.65, 0, 1) * Math.PI) : 1;
        if (shoreBreath > 0.01) {
          const seg = traceSubPath(lakeScreen, 0, shoreFrac);
          // Layer 1: Wide amber lake-water reflection glow
          ctx.strokeStyle = `rgba(255,168,52,${(0.14 * shoreBreath * shoreSurge).toFixed(3)})`;
          ctx.lineWidth = 11.5 * shoreScale * shoreSurge;
          ctx.stroke();

          // Layer 2: Soft warm golden body
          ctx.strokeStyle = `rgba(255,216,124,${(0.60 * shoreBreath).toFixed(3)})`;
          ctx.lineWidth = 3.2 * shoreScale;
          ctx.stroke();

          // Layer 3: Silky ivory-gold luminous filament
          ctx.strokeStyle = `rgba(255,248,224,${(0.90 * shoreBreath).toFixed(3)})`;
          ctx.lineWidth = 1.25 * shoreScale;
          ctx.stroke();

          // Soft warm origin ember at Duanqiao NE
          const oPt = lakeScreen.pts[0];
          const oRad = 18 * shoreScale * shoreBreath;
          ctx.globalAlpha = clamp(0.68 * shoreBreath, 0, 0.8);
          ctx.drawImage(glowSprite, oPt[0] - oRad * 0.5, oPt[1] - oRad * 0.5, oRad, oRad);

          // Gliding leading spark head along West Lake shoreline
          if (seg && shoreFrac > 0.01 && shoreFrac < 0.992 && !spreadStartedAt) {
            const hRad = 24 * shoreScale;
            ctx.globalAlpha = 0.94;
            ctx.drawImage(glowSprite, seg.end[0] - hRad * 0.5, seg.end[1] - hRad * 0.5, hRad, hRad);
          }
          ctx.globalAlpha = 1;
        }
      }
      requestAnimationFrame(draw);
    }
    update({state:initial});
    requestAnimationFrame(draw);
    return update;
  }

  window.__westlakeIgniteRoads = () => {
    if (spreadStartedAt) return spreadStartedAt;
    spreadStartedAt = performance.now();
    shownPct = 100;
    send({complete:true});
    loader.dataset.roadsSpreadAt = String(Math.round(spreadStartedAt));
    loader.classList.add('wl-boot-complete', 'wl-roads-spread');
    if (subtitle) subtitle.textContent = loaderTone === 'night' ? '灯火沿长街漫染杭城' : '光影沿长街漫染杭城';
    return spreadStartedAt;
  };
  window.__westlakeMeltBackdrop = () => {
    if (meltTriggered) return;
    meltTriggered = true;
    loader.classList.add('wl-backdrop-melt');
  };
  window.__westlakeLoaderMeta = () => ({
    mode: isMapView ? 'map' : 'nearby',
    lakeCenterScreen,
    lakePts: lakeScreen?.pts?.length || 0,
    roadsCount: roadsScreen.length,
    lanternsCount: lanternsScreen.length,
    shownPct,
    spreadStartedAt,
    meltTriggered,
    backdropSrc: activeCap?.src || ''
  });

  function projection() {
    syncProjection();
    return {vpW,vpH,dpr,lakeScreen,lakeCenterScreen,roadsScreen,lanternsScreen,isMapView,reduced};
  }
  let worker, send, stopped = false;
  let endRing;
  function report(value) {
    if (!spreadStartedAt) shownPct = Math.max(shownPct, value);
    if (value === 100) endRing?.();
  }
  // Complete the remaining arc only when the full scene has been drawn.
  // No extra lap or minimum dwell for a slow connection. A suspended worker
  // must never hold the live map hostage.
  window.wlFinishShore = () => {
    if (reduced || stopped || vpW >= 960 || shownPct >= 99) return;
    const finish = clamp((100 - shownPct) * 7, 32, 490);
    return new Promise(resolve => {
      const timer = setTimeout(() => endRing?.(), finish + 110);
      endRing = () => { clearTimeout(timer); endRing = null; resolve(); };
      send({finish});
    });
  };
  function fallback() {
    if (stopped) return;
    worker?.terminate();
    worker = null;
    const copy = cv.cloneNode(false);
    cv.replaceWith(copy);
    cv = copy;
    send = renderShoreline(cv, projection(), report);
    send({value:progress.value, from:shownPct, complete:!!spreadStartedAt});
  }
  function startDrawing() {
    if (!cv.transferControlToOffscreen || !window.Worker || reduced) return fallback();
    const code = 'self.onmessage = ({data}) => { const update = (' + renderShoreline.toString() +
      ')(data.canvas, data.state, value => postMessage(value)); self.onmessage = e => update(e.data); }';
    let url;
    try {
      url = URL.createObjectURL(new Blob([code], {type:'text/javascript'}));
      worker = new Worker(url);
      worker.onerror = fallback;
      worker.onmessage = e => report(e.data);
      const canvas = cv.transferControlToOffscreen();
      worker.postMessage({canvas,state:projection()},[canvas]);
      send = message => worker.postMessage(message);
    } catch { fallback(); }
    finally { if (url) URL.revokeObjectURL(url); }
  }
  startDrawing();
  const resize = () => { projKey = ''; send({state:projection()}); };
  addEventListener('resize',resize,{passive:true});
  window.wlMapProgress = value => send({value});
  window.wlStopLoader = () => {
    if (stopped) return;
    stopped = true;
    endRing?.();
    window.wlFinishShore = null;
    removeEventListener('resize',resize);
    if (worker) worker.terminate();
    else send({stop:true});
    window.wlMapProgress = window.wlStopLoader = null;
  };
})();

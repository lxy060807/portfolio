/* West Lake Mobile Native Bridge (Capacitor 6)
 * - Domestic store compliant first-launch privacy consent gate (blocks GPS before consent)
 * - Native Geolocation bridge (@capacitor/geolocation)
 * - Native Haptics engine (@capacitor/haptics) for season switches, sliding pills & slider detents
 * - Native Share (@capacitor/share), StatusBar theme sync, SplashScreen & Android Back button
 */
(() => {
  const CONSENT_KEY = 'westlake_privacy_consent_v1'; // 'accepted' | 'browse_only'
  const cap = window.Capacitor || null;
  const isNative = Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  const plugins = cap?.Plugins || {};

  let consentState = null;
  try {
    consentState = localStorage.getItem(CONSENT_KEY);
  } catch {}

  const isAccepted = () => consentState === 'accepted';

  function showToast(msg) {
    let el = document.getElementById('wl-native-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'wl-native-toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('is-show'), 2100);
  }

  /* 1. Native Haptics Helper (gracefully no-ops on desktop web) */
  const haptics = {
    light() {
      if (!isNative || !plugins.Haptics) return;
      plugins.Haptics.impact({ style: 'LIGHT' }).catch(() => {});
    },
    medium() {
      if (!isNative || !plugins.Haptics) return;
      plugins.Haptics.impact({ style: 'MEDIUM' }).catch(() => {});
    },
    tick() {
      if (!isNative || !plugins.Haptics) return;
      if (typeof plugins.Haptics.selectionChanged === 'function') {
        plugins.Haptics.selectionChanged().catch(() => {});
      } else {
        plugins.Haptics.impact({ style: 'LIGHT' }).catch(() => {});
      }
    }
  };

  /* 2. Privacy-Gated Native Geolocation Bridge */
  const rawGeo = navigator.geolocation;
  function createPermError(msg) {
    return { code: 1, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3, message: msg };
  }

  async function nativeGetCurrentPosition(success, error, options = {}) {
    if (!isAccepted()) {
      openPrivacyModal(() => {
        if (isAccepted()) nativeGetCurrentPosition(success, error, options);
        else error?.(createPermError('未同意隐私政策，暂不获取位置'));
      });
      return;
    }
    if (isNative && plugins.Geolocation) {
      try {
        const perm = await plugins.Geolocation.checkPermissions();
        if (perm?.location !== 'granted' && perm?.coarseLocation !== 'granted') {
          const req = await plugins.Geolocation.requestPermissions({ permissions: ['location', 'coarseLocation'] });
          if (req?.location !== 'granted' && req?.coarseLocation !== 'granted') {
            error?.(createPermError('定位权限未开启'));
            return;
          }
        }
        const pos = await plugins.Geolocation.getCurrentPosition({
          enableHighAccuracy: Boolean(options.enableHighAccuracy ?? true),
          timeout: Number(options.timeout || 10000),
          maximumAge: Number(options.maximumAge || 15000)
        });
        haptics.medium();
        success?.({
          coords: {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy ?? 25,
            altitude: pos.coords.altitude ?? null,
            altitudeAccuracy: pos.coords.altitudeAccuracy ?? null,
            heading: pos.coords.heading ?? null,
            speed: pos.coords.speed ?? null
          },
          timestamp: pos.timestamp || Date.now()
        });
        return;
      } catch (err) {
        error?.(createPermError(err?.message || '无法获取当前位置'));
        return;
      }
    }
    if (rawGeo && typeof rawGeo.getCurrentPosition === 'function') {
      rawGeo.getCurrentPosition(success, error, options);
    } else {
      error?.(createPermError('当前设备不支持定位'));
    }
  }

  try {
    const bridgedGeo = {
      getCurrentPosition(success, error, options) {
        nativeGetCurrentPosition(success, error, options);
      },
      watchPosition(success, error, options) {
        if (!isAccepted()) {
          error?.(createPermError('未同意隐私政策'));
          return -1;
        }
        if (rawGeo && typeof rawGeo.watchPosition === 'function') {
          return rawGeo.watchPosition(success, error, options);
        }
        return -1;
      },
      clearWatch(id) {
        rawGeo?.clearWatch?.(id);
      }
    };
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      get() { return bridgedGeo; }
    });
  } catch {}

  /* 3. Native Share Bridge */
  if (isNative && plugins.Share) {
    try {
      const origShare = navigator.share?.bind(navigator);
      navigator.share = async (data = {}) => {
        try {
          await plugins.Share.share({
            title: data.title || '西湖光景',
            text: data.text || '',
            url: data.url || '',
            dialogTitle: '分享西湖光景'
          });
        } catch (err) {
          if (origShare) return origShare(data);
          throw err;
        }
      };
    } catch {}
  }

  /* 4. First-Launch Domestic Store Privacy Consent Modal */
  let pendingConsentCallback = null;
  function ensurePrivacyModal() {
    let gate = document.getElementById('wl-privacy-gate');
    if (gate) return gate;
    gate = document.createElement('div');
    gate.id = 'wl-privacy-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'wl-privacy-title');
    gate.innerHTML = `
      <div class="wl-privacy-card">
        <div class="wl-privacy-head">
          <span class="wl-privacy-badge" aria-hidden="true">
            <svg viewBox="0 0 36 36"><circle cx="18" cy="14.5" r="5.5"/><path d="M5 22.5h26M9.5 27.5h17"/></svg>
          </span>
          <div>
            <h2 id="wl-privacy-title">欢迎使用西湖光景</h2>
            <p>用户协议与隐私保护提示</p>
          </div>
        </div>
        <div class="wl-privacy-body">
          <p>我们严格遵守国家个人信息保护相关法规，在您同意前<strong>不会获取定位或任何设备权限</strong>：</p>
          <ul>
            <li><strong>位置权限（可选）</strong>：仅在您点击“用我的位置”时于本地计算附近机位距离与路线，绝不上传云端。</li>
            <li><strong>纯本地离线</strong>：三维地图与实拍资源均内置本地，无第三方广告与统计追踪 SDK。</li>
            <li><strong>随时可撤回</strong>：您可随时在“更多 → 隐私与协议”查看完整条款或撤回授权。</li>
          </ul>
          <p>请阅读 <a href="./privacy.html" target="_blank" rel="noopener">《用户协议与隐私政策》</a> 后选择：</p>
        </div>
        <div class="wl-privacy-actions">
          <button id="wl-privacy-browse" type="button">仅浏览不定位</button>
          <button id="wl-privacy-accept" type="button">同意并继续</button>
        </div>
      </div>
    `;
    document.body.appendChild(gate);

    const closeWith = (state) => {
      consentState = state;
      try { localStorage.setItem(CONSENT_KEY, state); } catch {}
      gate.hidden = true;
      haptics.light();
      if (state === 'browse_only') showToast('已进入仅浏览模式，可随时在“更多”中开启定位授权');
      const cb = pendingConsentCallback;
      pendingConsentCallback = null;
      cb?.();
    };
    gate.querySelector('#wl-privacy-accept').addEventListener('click', () => closeWith('accepted'));
    gate.querySelector('#wl-privacy-browse').addEventListener('click', () => closeWith('browse_only'));
    return gate;
  }

  function openPrivacyModal(onDone) {
    pendingConsentCallback = onDone || null;
    const gate = ensurePrivacyModal();
    gate.hidden = false;
  }

  /* 5. Wire Haptics, StatusBar Sync, More-Menu Privacy Link, SplashScreen & Back Button */
  function initBridge() {
    // Show first-launch privacy gate if user hasn't chosen yet
    if (!consentState) {
      openPrivacyModal();
    }

    // Add "隐私与协议" link inside More dialog for Huawei/Xiaomi/App Store compliance
    const moreLinks = document.querySelector('#westlake-more-dialog .wl-more-links');
    if (moreLinks && !moreLinks.querySelector('[data-wl-privacy-open]')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.wlPrivacyOpen = '1';
      btn.textContent = '隐私与协议设置';
      btn.addEventListener('click', () => {
        document.getElementById('westlake-more-dialog')?.close?.();
        openPrivacyModal();
      });
      moreLinks.prepend(btn);
    }

    // Native Haptics hooks on tactile UI controls
    document.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('button');
      if (!btn || btn.disabled) return;
      if (btn.matches('#lightscape-navigate, #lightscape-search-submit, #lightscape-open, #westlake-immersive-lake')) {
        haptics.medium();
      } else if (btn.matches('[data-wl-season-quick], #westlake-nav button, [data-wl-chip], .westlake-pin-cluster, #westlake-time-pill, #westlake-origin-pill')) {
        haptics.light();
      }
    }, { passive: true });

    // Range slider discrete detent tick haptics
    let lastRangeTick = '';
    document.addEventListener('input', (e) => {
      const inp = e.target;
      if (!inp || inp.type !== 'range') return;
      const key = inp.id + ':' + (inp.id === 'westlake-solar-time' ? Math.floor(Number(inp.value) / 60) : inp.value);
      if (key !== lastRangeTick) {
        lastRangeTick = key;
        haptics.tick();
      }
    }, { passive: true });

    // Sync Native StatusBar light/dark style with West Lake day/night theme
    if (isNative && plugins.StatusBar) {
      const syncStatusBar = () => {
        const dark = document.body.dataset.uiTheme === 'dark';
        // In Capacitor StatusBar: Style.Dark = white icons (for dark bg), Style.Light = dark icons (for light bg)
        plugins.StatusBar.setStyle({ style: dark ? 'DARK' : 'LIGHT' }).catch(() => {});
      };
      syncStatusBar();
      new MutationObserver(syncStatusBar).observe(document.body, {
        attributes: true,
        attributeFilter: ['data-ui-theme']
      });
    }

    // Hide Native SplashScreen as soon as 3D map signals ready (or fallback 2.8s)
    if (isNative && plugins.SplashScreen) {
      const hideSplash = () => plugins.SplashScreen.hide({ fadeOutDuration: 260 }).catch(() => {});
      const poll = setInterval(() => {
        if (window.__ready) {
          clearInterval(poll);
          hideSplash();
        }
      }, 120);
      setTimeout(() => { clearInterval(poll); hideSplash(); }, 2800);
    }

    // Android Hardware Back Button Handling
    if (isNative && plugins.App) {
      let lastBackAt = 0;
      plugins.App.addListener('backButton', () => {
        const openDialog = document.querySelector('dialog[open]');
        if (openDialog) { openDialog.close(); return; }
        const scenes = document.getElementById('westlake-scenes');
        if (scenes && !scenes.hidden) {
          document.getElementById('westlake-scenes-close')?.click();
          return;
        }
        const dock = document.getElementById('lightscape-dock');
        if (dock && !dock.hidden && !dock.hasAttribute('data-spot-collapsed')) {
          document.getElementById('lightscape-back-to-results')?.click();
          return;
        }
        const now = Date.now();
        if (now - lastBackAt < 2000) {
          plugins.App.exitApp();
        } else {
          lastBackAt = now;
          showToast('再按一次返回键退出西湖光景');
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBridge, { once: true });
  } else {
    initBridge();
  }

  window.__westlakeNative = { isNative, isAccepted, openPrivacyModal, haptics };
})();

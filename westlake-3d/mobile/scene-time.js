// Reuse the atlas solar model so the loader, weather selection and first
// map frame agree, even on the showcase link inside a Chinese WebView.
(() => {
  const params = new URLSearchParams(window.wlInitialSearch ?? location.search);
  const scene = params.get('scene') || '';
  const explicit = (params.get('lighting') || (/^\d+$/.test(scene) ? '' : scene)).toLowerCase();
  const beijing = new Date(Date.now() + 8 * 3600000);
  const hour = beijing.getUTCHours();
  let night = explicit === 'night' || explicit === 'rain';
  if (!explicit && params.get('view') === 'map' && innerWidth < 960 &&
      !['focus','trip','at'].some(key => params.has(key))) {
    /* WL_SOLAR_MODEL */
    const sun = Za(beijing.toISOString().slice(0,10), hour * 60 + beijing.getUTCMinutes(), ri);
    window.wlOpeningSun = sun;
    night = sun.elevation < -.105;
  } else if (!explicit && params.get('nearby') === '1') {
    night = hour < 6 || hour >= 19;
  }
  document.documentElement.dataset.loaderTone = night ? 'night' : 'day';
})();

// All controls retain the original DOM nodes, gesture handlers and accessible names.
// Adapted IconPark and Phosphor strokes are local assets. See ARTWORK.txt.
(() => {
  const byId = id => document.getElementById(id);
  const stage = byId('stage');
  if (!stage) return;
  const plates = /* WL_SYMBOLS */;
  const tips = byId('wl-studio-crowd');
  function apply(button, drawing) {
    if (!button || button.classList.contains('wl-painted')) return;
    button.classList.add('wl-painted');
    button.insertAdjacentHTML('beforeend', drawing);
  }
  const suggestionArt = [];
  for (const [selector, drawing] of Object.entries(plates)) {
    if (selector.startsWith('[data-crowd=')) suggestionArt.push([selector,drawing]);
    else apply(document.querySelector(selector), drawing);
  }
  if (tips) {
    const decorate = () => {
      for (const [selector,drawing] of suggestionArt) apply(tips.querySelector(selector),drawing);
    };
    new MutationObserver(decorate).observe(tips,{childList:true});
    decorate();
  }

  // Only inspect actual drawer state. A moving map makes many unrelated style updates.
  const detail = byId('atlas-details');
  const draft = byId('mobile-draft');
  function sync() {
    const mode = detail && !detail.hidden ? detail.dataset.mode : '';
    if (mode) stage.dataset.wlSheet = mode;
    else delete stage.dataset.wlSheet;
    stage.toggleAttribute('data-wl-draft', !!draft && !draft.hidden);
  }
  const observer = new MutationObserver(sync);
  for (const area of [detail, draft]) {
    if (area) observer.observe(area, {attributes:true, attributeFilter:['hidden','data-mode']});
  }
  sync();

  const title = byId('lightscape-spot-title');
  const article = title?.closest('article');
  if (article) {
    const name = () => { article.dataset.wlHeading = title.textContent.trim(); };
    new MutationObserver(name).observe(title, {childList:true, characterData:true, subtree:true});
    name();
  }
})();

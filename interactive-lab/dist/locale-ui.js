import {LANGUAGE_KEY, locale, readLanguage, t, translateDocument} from './i18n.js';

const ROUTE_SWITCH_KEY = 'phonetic-route-switch-ts';
const embedded = new URLSearchParams(location.search).has('embed');

document.documentElement.lang = locale;
translateDocument(document.documentElement);

if (embedded) {
  document.documentElement.dataset.routeReady = 'true';
} else {
  const mountTime = performance.now();
  let switchTs = 0;
  try {
    switchTs = Number(sessionStorage.getItem(ROUTE_SWITCH_KEY) || 0);
    sessionStorage.removeItem(ROUTE_SWITCH_KEY);
  } catch { /* storage restricted */ }
  const fromRouteSwitch = switchTs > 0 && (Date.now() - switchTs) < 5000;

  const loader = document.createElement('div');
  loader.id = 'global-route-loader';
  loader.className = 'route-loader is-active';
  loader.setAttribute('aria-hidden', 'true');
  loader.innerHTML = `
    <div class="route-loader-bar"><i></i></div>
    <div class="route-loader-pill">
      <span class="route-loader-spinner"></span>
      <span class="route-loader-text">${t('页面加载中…')}</span>
    </div>
  `;
  document.body.classList.add('has-route-loader');
  document.body.append(loader);

  let safetyTimer = 0;
  let finishTimer = 0;

  const hideRouteLoader = (immediate = false) => {
    clearTimeout(safetyTimer);
    clearTimeout(finishTimer);
    document.documentElement.dataset.routeReady = 'true';
    if (immediate) {
      loader.classList.remove('is-active', 'is-finishing');
      return;
    }
    loader.classList.add('is-finishing');
    requestAnimationFrame(() => {
      loader.classList.remove('is-active');
    });
  };

  const showRouteLoader = () => {
    clearTimeout(safetyTimer);
    clearTimeout(finishTimer);
    try { sessionStorage.setItem(ROUTE_SWITCH_KEY, String(Date.now())); } catch { /* ignore */ }
    delete document.documentElement.dataset.routeReady;
    loader.classList.remove('is-finishing');
    // Restart progress bar animation cleanly on repeated clicks
    const bar = loader.querySelector('.route-loader-bar i');
    if (bar) {
      bar.style.animation = 'none';
      void bar.offsetWidth;
      bar.style.animation = '';
    }
    loader.classList.add('is-active');
    safetyTimer = setTimeout(() => hideRouteLoader(), 4000);
  };

  window.showRouteLoader = showRouteLoader;
  window.hideRouteLoader = hideRouteLoader;

  const settleIncomingRoute = () => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const minVisibleMs = (fromRouteSwitch && !reducedMotion) ? 180 : 0;
    const remaining = Math.max(0, minVisibleMs - (performance.now() - mountTime));
    finishTimer = setTimeout(() => {
      requestAnimationFrame(() => hideRouteLoader(reducedMotion));
    }, remaining);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', settleIncomingRoute, {once: true});
  } else {
    settleIncomingRoute();
  }

  window.addEventListener('pageshow', e => {
    if (e.persisted) hideRouteLoader(true);
  });

  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest?.('a[href]');
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
    const rawHref = link.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) return;
    let url;
    try { url = new URL(link.href, location.href); } catch { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return;
    showRouteLoader();
  });

  const label = document.createElement('label');
  label.className = 'language-switch';
  const caption = document.createElement('span');
  caption.textContent = t('界面语言');
  const select = document.createElement('select');
  select.id = 'language-select';
  select.setAttribute('aria-label', t('界面语言'));
  for (const [value, text] of [['auto', t('跟随浏览器')], ['zh-CN', '简体中文'], ['en', 'English']]) {
    const option = document.createElement('option');
    option.value = value; option.textContent = text; select.append(option);
  }
  try { select.value = readLanguage(localStorage); } catch { select.value = 'auto'; }
  const requested = new URLSearchParams(location.search).get('ui-lang');
  if (['auto', 'en', 'zh-CN'].includes(requested)) select.value = requested;
  if (!select.value) select.value = 'auto';
  let previous = select.value;
  select.onchange = () => {
    if (!window.dispatchEvent(new Event('beforelanguagechange', {cancelable:true}))) { select.value = previous; return; }
    const url = new URL(location.href);
    url.searchParams.delete('ui-lang');
    try { localStorage.setItem(LANGUAGE_KEY, select.value); }
    catch {
      // With storage blocked, keep the selected language for this page reload.
      url.searchParams.set('ui-lang', select.value);
    }
    previous = select.value;
    showRouteLoader();
    if (url.href === location.href) location.reload();
    else location.replace(url.href);
  };
  label.append(caption, select);
  document.querySelector('body > header')?.append(label);
}

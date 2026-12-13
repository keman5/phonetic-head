import {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import './shell.css';
import {LANGUAGE_KEY, locale, readLanguage, t} from '../lib/i18n.js';
import {readProgress} from '../lib/journey.js';
import {getStudyPlan} from '../lib/study-plan.js';
import {
  LEARNED_IPA_KEY, LEARNED_WORDS_KEY, readIdSet, readStarterPrefs, writeStarterPrefs,
} from '../lib/age-routes.js';

const ICONS = {
  courses: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  starter: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h6M9 11h4"/>',
  lab: '<path d="M12 2 3 7l9 5 9-5-9-5Z"/><path d="m3 17 9 5 9-5"/><path d="m3 12 9 5 9-5"/>',
  speech: '<rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8"/>',
  profile: '<path d="M12 20V10M18 20V4M6 20v-4"/>',
};

const DESTINATIONS = [
  ['courses', '闯关', './index.html'],
  ['starter', '词库', './starter.html'],
  ['lab', '3D口型', './lab.html'],
  ['speech', '跟读', './practice.html'],
  ['profile', '档案', './parents.html'],
];

export function currentDestination(pathname = location.pathname) {
  const page = pathname.split('/').pop();
  if (page === 'starter.html') return 'starter';
  if (page === 'lab.html') return 'lab';
  if (page === 'practice.html') return 'speech';
  if (page === 'parents.html') return 'profile';
  return 'courses';
}

export function computeAppXP() {
  try {
    const progress = readProgress();
    const plan = getStudyPlan(progress);
    const ipaCount = readIdSet(LEARNED_IPA_KEY).size;
    const wordCount = readIdSet(LEARNED_WORDS_KEY).size;
    const quests = JSON.parse(localStorage.getItem('phonetic-quests-v1') || '[]');
    const questCount = Array.isArray(quests) ? quests.length : 0;
    const xp = questCount * 20 + plan.completedCount * 30 + ipaCount * 10 + wordCount * 5;
    return {streak: plan.streak, xp};
  } catch {
    return {streak: 0, xp: 0};
  }
}

const ROUTE_SWITCH_KEY = 'phonetic-route-switch-ts';
const SCROLL_KEY = 'phonetic-scroll-restore';
export const embedded = new URLSearchParams(location.search).has('embed');

function LanguageSwitch() {
  const requested = new URLSearchParams(location.search).get('ui-lang');
  const initial = ['auto', 'en', 'zh-CN'].includes(requested)
    ? requested
    : (() => { try { return readLanguage(localStorage) || 'auto'; } catch { return 'auto'; } })();
  const [value, setValue] = useState(initial);
  const onChange = e => {
    const next = e.target.value;
    if (!window.dispatchEvent(new Event('beforelanguagechange', {cancelable: true}))) return;
    setValue(next);
    const url = new URL(location.href);
    url.searchParams.delete('ui-lang');
    try { localStorage.setItem(LANGUAGE_KEY, next); }
    catch { url.searchParams.set('ui-lang', next); }
    try {
      sessionStorage.setItem(ROUTE_SWITCH_KEY, String(Date.now()));
      sessionStorage.setItem(SCROLL_KEY, JSON.stringify({path: location.pathname + location.search, y: scrollY}));
    } catch { /* ignore */ }
    if (url.href === location.href) location.reload();
    else location.replace(url.href);
  };
  return (
    <label className="language-switch">
      <span>{t('界面语言')}</span>
      <select id="language-select" aria-label={t('界面语言')} value={value} onChange={onChange}>
        <option value="auto">{t('跟随浏览器')}</option>
        <option value="zh-CN">简体中文</option>
        <option value="en">English</option>
      </select>
    </label>
  );
}

function Hud() {
  const [stats, setStats] = useState(computeAppXP);
  const [prefs, setPrefs] = useState(() => readStarterPrefs());
  useEffect(() => {
    const refresh = () => { setStats(computeAppXP()); setPrefs(readStarterPrefs()); };
    window.addEventListener('app-progress-updated', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('app-prefs-changed', refresh);
    return () => {
      window.removeEventListener('app-progress-updated', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('app-prefs-changed', refresh);
    };
  }, []);
  const toggleAccent = () => {
    const next = writeStarterPrefs({...prefs, accent: prefs.accent === 'us' ? 'gb' : 'us'});
    setPrefs(next);
    window.dispatchEvent(new CustomEvent('app-prefs-changed', {detail: next}));
  };
  return (
    <div className="app-hud-stats">
      <a className="hud-pill hud-streak" href="./parents.html" title={t('连续学习天数')}>
        <span className="hud-flame" aria-hidden="true">🔥</span><b>{stats.streak}</b>
      </a>
      <a className="hud-pill hud-xp" href="./starter.html" title={t('学习经验值 XP')}>
        <span className="hud-star" aria-hidden="true">★</span><b>{stats.xp} XP</b>
      </a>
      <button type="button" className="hud-pill hud-accent-btn" id="global-accent-toggle"
        title={t('切换英音 / 美音')} onClick={toggleAccent}>
        {prefs.accent === 'us' ? t('美音 US') : t('英音 UK')}
      </button>
    </div>
  );
}

function RouteLoader() {
  const [state, setState] = useState('active');
  useEffect(() => {
    document.documentElement.lang = locale;
    // React renders after bundle load, so native scroll restoration can clamp
    // to 0 before content height exists; restore the pre-reload position.
    try {
      const saved = JSON.parse(sessionStorage.getItem(SCROLL_KEY) || 'null');
      sessionStorage.removeItem(SCROLL_KEY);
      if (saved && saved.path === location.pathname + location.search && saved.y > 0) {
        let tries = 0;
        const restore = () => {
          scrollTo(0, saved.y);
          if (scrollY < saved.y && ++tries < 20) setTimeout(restore, 100);
        };
        requestAnimationFrame(restore);
      }
    } catch { /* storage restricted */ }
    let switchTs = 0;
    try {
      switchTs = Number(sessionStorage.getItem(ROUTE_SWITCH_KEY) || 0);
      sessionStorage.removeItem(ROUTE_SWITCH_KEY);
    } catch { /* storage restricted */ }
    const fromSwitch = switchTs > 0 && (Date.now() - switchTs) < 5000;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => {
      document.documentElement.dataset.routeReady = 'true';
      setState(reduced ? 'done' : 'finishing');
      if (!reduced) setTimeout(() => setState('done'), 350);
    }, fromSwitch && !reduced ? 180 : 0);
    const safety = setTimeout(() => {
      document.documentElement.dataset.routeReady = 'true';
      setState('done');
    }, 4000);
    const onClick = e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest?.('a[href]');
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      const raw = link.getAttribute('href') || '';
      if (!raw || raw.startsWith('#') || raw.startsWith('javascript:')) return;
      let url;
      try { url = new URL(link.href, location.href); } catch { return; }
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search && url.hash) return;
      try {
      sessionStorage.setItem(ROUTE_SWITCH_KEY, String(Date.now()));
      sessionStorage.setItem(SCROLL_KEY, JSON.stringify({path: location.pathname + location.search, y: scrollY}));
    } catch { /* ignore */ }
      delete document.documentElement.dataset.routeReady;
      setState('active');
    };
    document.addEventListener('click', onClick);
    return () => { clearTimeout(timer); clearTimeout(safety); document.removeEventListener('click', onClick); };
  }, []);
  if (embedded) return null;
  return (
    <div id="global-route-loader"
      className={`route-loader${state !== 'done' ? ' is-active' : ''}${state === 'finishing' ? ' is-finishing' : ''}`}
      aria-hidden="true">
      <div className="route-loader-bar"><i /></div>
      <div className="route-loader-pill">
        <span className="route-loader-spinner" />
        <span className="route-loader-text">{t('页面加载中…')}</span>
      </div>
    </div>
  );
}

function Nav() {
  const current = currentDestination();
  return (
    <nav className="site-navigation" aria-label={t('学习导航')}>
      {DESTINATIONS.map(([id, label, href]) => (
        <a key={id} href={href} data-destination={id}
          className={id === 'lab' ? 'nav-3d-spotlight' : undefined}
          aria-current={id === current ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
            dangerouslySetInnerHTML={{__html: ICONS[id]}} />
          <span>{t(label)}</span>
        </a>
      ))}
    </nav>
  );
}

// variant: 'standard' (own header+nav), 'engine' (page renders its own
// header; Shell adds nav and portals HUD+language into that header),
// 'admin' (own header; language switch portaled in, no nav/HUD).
export default function Shell({subtitle = '英语启蒙 PRO', headerClass = 'school-header', variant = 'standard', children}) {
  const [headerEl, setHeaderEl] = useState(null);
  useEffect(() => {
    document.documentElement.lang = locale;
    if (embedded) {
      document.body.classList.remove('has-app-shell', 'has-mobile-tabbar');
      document.documentElement.dataset.routeReady = 'true';
    }
    if (variant !== 'standard') {
      setHeaderEl(document.querySelector('#root > header, body > header'));
    }
  }, [variant]);
  if (embedded) return <>{children}</>;
  if (variant === 'engine' || variant === 'admin') {
    return (
      <>
        {children}
        {variant === 'engine' && <Nav />}
        {headerEl && createPortal(
          variant === 'engine'
            ? <><Hud /><LanguageSwitch /></>
            : <LanguageSwitch />,
          headerEl,
        )}
        <RouteLoader />
      </>
    );
  }
  return (
    <>
      <header className={headerClass}>
        <a className="brand" href="./index.html">
          <span className="brand-logo" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="24" height="24" fill="none">
              <path d="M5.5 12.2a8.8 8.8 0 0 1 15.2-6A8.8 8.8 0 0 1 14.3 24h-3.8l-3.7 3c-.5.4-1.3 0-1.3-.7v-4.2a8.7 8.7 0 0 1 0-9.9Z" fill="#fff" />
              <path d="M10.4 15.2v-2.4M13.8 17.5v-7M17.2 15.6v-3.2" stroke="#1d5bd6" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M24.4 10.4a6.6 6.6 0 0 1 0 9.2M27.6 7.8a10.4 10.4 0 0 1 0 14.4" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".92" />
            </svg>
          </span>
          <span className="brand-copy"><strong>{t('发音探索')}</strong><small>{t(subtitle)}</small></span>
        </a>
        <Hud />
        <LanguageSwitch />
      </header>
      <Nav />
      {children}
      <RouteLoader />
    </>
  );
}

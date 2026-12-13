import {t} from './i18n.js';
import {readProgress} from './journey.js';
import {getStudyPlan} from './study-plan.js';
import {
  LEARNED_IPA_KEY,
  LEARNED_WORDS_KEY,
  readStarterPrefs,
  writeStarterPrefs,
  readIdSet,
} from './age-routes.js';

const ICONS = {
  courses: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  starter: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h6M9 11h4"/></svg>',
  lab: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 3 7l9 5 9-5-9-5Z"/><path d="m3 17 9 5 9-5"/><path d="m3 12 9 5 9-5"/></svg>',
  speech: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8"/></svg>',
  profile: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V10M18 20V4M6 20v-4"/></svg>',
};

const destinations = [
  ['courses', t('闯关'), './index.html'],
  ['starter', t('词库'), './starter.html'],
  ['lab', t('3D口型'), './lab.html'],
  ['speech', t('跟读'), './practice.html'],
  ['profile', t('档案'), './parents.html'],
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
    return {streak: plan.streak, xp, ipaCount, wordCount, questCount, completedCourses: plan.completedCount};
  } catch {
    return {streak: 0, xp: 0, ipaCount: 0, wordCount: 0, questCount: 0, completedCourses: 0};
  }
}

const embedded = new URLSearchParams(location.search).has('embed');
const navigation = document.querySelector('.site-navigation');

if (navigation) {
  if (embedded) {
    document.body.classList.remove('has-app-shell', 'has-mobile-tabbar');
  } else {
    // Move out of <header> so backdrop-filter does not trap position:fixed sidebar / bottom tab bar!
    const parentHeader = navigation.closest('header');
    if (parentHeader && !document.querySelector('.chapter-rail')) {
      document.body.classList.add('has-app-shell');
      parentHeader.after(navigation);
    } else if (parentHeader) {
      document.body.classList.add('has-mobile-tabbar');
      parentHeader.after(navigation);
    }
  }
  navigation.replaceChildren(...destinations.map(([id, label, href]) => {
    const link = document.createElement('a');
    link.href = href;
    link.dataset.destination = id;
    if (id === 'lab') link.classList.add('nav-3d-spotlight');
    link.innerHTML = `${ICONS[id]}<span>${label}</span>`;
    return link;
  }));

  const updateCurrent = () => {
    const current = currentDestination();
    for (const link of navigation.children) {
      if (link.dataset.destination === current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  };
  navigation.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const targetLink = e.target.closest?.('a[data-destination]');
    if (!targetLink) return;
    for (const link of navigation.children) {
      if (link === targetLink) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  });
  updateCurrent();
  window.addEventListener('popstate', updateCurrent);
  window.addEventListener('pageshow', updateCurrent);
}

// Mount persistent top HUD stats bar (Streak + XP + Accent toggle)
const header = document.querySelector('body > header');
if (header && !embedded && !header.classList.contains('admin-header')) {
  const hud = document.createElement('div');
  hud.className = 'app-hud-stats';
  const renderHud = () => {
    const {streak, xp} = computeAppXP();
    const prefs = readStarterPrefs();
    hud.innerHTML = `
      <a class="hud-pill hud-streak" href="./parents.html" title="${t('连续学习天数')}">
        <span class="hud-flame" aria-hidden="true">🔥</span><b>${streak}</b>
      </a>
      <a class="hud-pill hud-xp" href="./starter.html" title="${t('学习经验值 XP')}">
        <span class="hud-star" aria-hidden="true">★</span><b>${xp} XP</b>
      </a>
      <button type="button" class="hud-pill hud-accent-btn" id="global-accent-toggle" title="${t('切换英音 / 美音')}">
        ${prefs.accent === 'us' ? t('美音 US') : t('英音 UK')}
      </button>
    `;
    hud.querySelector('#global-accent-toggle').onclick = () => {
      const next = writeStarterPrefs({...prefs, accent: prefs.accent === 'us' ? 'gb' : 'us'});
      window.dispatchEvent(new CustomEvent('app-prefs-changed', {detail: next}));
      renderHud();
    };
  };
  renderHud();
  window.addEventListener('app-progress-updated', renderHud);
  window.addEventListener('storage', renderHud);
  const langSwitch = header.querySelector('.language-switch');
  if (langSwitch) header.insertBefore(hud, langSwitch);
  else header.append(hud);
}

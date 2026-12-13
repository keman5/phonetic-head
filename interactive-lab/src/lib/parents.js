import {t} from './i18n.js';
import {LESSON_SERIES} from './curriculum.js';
import {readProgress} from './journey.js';
import {getStudyPlan} from './study-plan.js';
import {
  AGE_ROUTES,
  LEARNED_IPA_KEY,
  LEARNED_WORDS_KEY,
  getAgeRoute,
  readAgeTrackId,
  readIdSet,
} from './age-routes.js';
import {STARTER_WORDS} from './starter-data.js';
import {escapeHTML as html} from './html.js';

const progress = readProgress();
const plan = getStudyPlan(progress);
const activeRoute = getAgeRoute(readAgeTrackId());
const learnedIpa = readIdSet(LEARNED_IPA_KEY);
const learnedWords = readIdSet(LEARNED_WORDS_KEY);

const ipaPct = Math.round((learnedIpa.size / 44) * 100);
const wordPct = Math.round((learnedWords.size / STARTER_WORDS.length) * 100);
const coursePct = Math.round((plan.completedCount / LESSON_SERIES.length) * 100);

const summary = document.getElementById('parent-progress-summary');
summary.innerHTML = `
  <article class="kpi-card">
    <p class="eyebrow">${t('当前推荐路线')}</p>
    <div class="kpi-value">${html(activeRoute.label)}</div>
    <p class="kpi-sub">${t('每天建议 {0} 分钟：{1}', activeRoute.dailyMinutes, activeRoute.summary)}</p>
  </article>
  <article class="kpi-card">
    <p class="eyebrow">${t('已学会音标')}</p>
    <div class="kpi-value">${learnedIpa.size} / 44</div>
    <p class="kpi-sub">${t('覆盖单元音、双元音与清浊辅音')}</p>
    <div class="kpi-bar" aria-hidden="true"><i style="width:${ipaPct}%"></i></div>
  </article>
  <article class="kpi-card">
    <p class="eyebrow">${t('已认读单词')}</p>
    <div class="kpi-value">${learnedWords.size} / ${STARTER_WORDS.length}</div>
    <p class="kpi-sub">${t('含 60 基础核心词与 10 大主题拓展词')}</p>
    <div class="kpi-bar" aria-hidden="true"><i style="width:${wordPct}%"></i></div>
  </article>
  <article class="kpi-card">
    <p class="eyebrow">${t('3D 课程与打卡')}</p>
    <div class="kpi-value">${plan.completedCount} / ${LESSON_SERIES.length}</div>
    <p class="kpi-sub">${t('已完成 {0} / {1} 节 3D 情景课程，连续打卡 {2} 天。', plan.completedCount, LESSON_SERIES.length, plan.streak)}</p>
    <div class="kpi-bar" aria-hidden="true"><i style="width:${coursePct}%"></i></div>
  </article>
`;

const tbody = document.getElementById('route-table-body');
const questsDone = (() => {
  try { return JSON.parse(localStorage.getItem('phonetic-quests-v1') || '[]').length; }
  catch { return 0; }
})();
const badgeHost = document.getElementById('parent-badges');
if (badgeHost) {
  const badges = [
    [questsDone >= 1 || plan.completedCount >= 1, '🌟', t('初试啼声'), t('完成首个互动闯关或课堂')],
    [learnedIpa.size >= 7, '👄', t('短元音达人'), t('掌握至少 7 个核心音标')],
    [learnedIpa.size >= 44, '👑', t('44 音标大师'), t('点亮全部 44 个英语音标')],
    [learnedWords.size >= 60, '📚', t('核心 60 词通关'), t('认读 60 个入门高频词')],
    [learnedWords.size >= 300, '🏆', t('300+ 词汇王冠'), t('达成二三年级 300+ 词目标')],
  ];
  badgeHost.innerHTML = badges.map(([unlocked, icon, name, desc]) => `
    <article class="kpi-card" style="opacity:${unlocked ? 1 : .55}">
      <div class="kpi-value">${icon} ${html(name)}</div>
      <p class="kpi-sub">${html(desc)} · <strong>${unlocked ? t('已点亮') : t('待解锁')}</strong></p>
    </article>
  `).join('');
}
tbody.innerHTML = AGE_ROUTES.map(route => `
  <tr>
    <td><strong>${html(route.label)}</strong><br><small>${html(route.subtitle)}</small></td>
    <td><strong>${route.dailyMinutes} ${t('分钟')}</strong></td>
    <td>${html(route.summary)}</td>
    <td>${route.weeks.map(w => html(w.title)).join('<br>')}</td>
    <td>${html(route.milestone)}</td>
  </tr>
`).join('');

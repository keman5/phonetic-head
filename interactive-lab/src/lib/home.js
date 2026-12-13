import {t, htmlT, locale} from './i18n.js';
import {LESSON_SERIES, LESSONS} from './curriculum.js';
import {PHONEMES} from './phonemes.js';
import {SCENES, CHAPTERS, readProgress} from './journey.js';
import {getStudyPlan, readStudyPlan, recordCompletion, localDateKey} from './study-plan.js';
import {
  AGE_ROUTES,
  LEARNED_IPA_KEY,
  LEARNED_WORDS_KEY,
  getAgeRoute,
  readAgeTrackId,
  writeAgeTrackId,
  readDailyChecklist,
  toggleDailyTask,
  readStarterPrefs,
  readIdSet,
  writeIdSet,
} from './age-routes.js';
import {STARTER_WORDS} from './starter-data.js';
import {
  buildUnitsForAge,
  buildQuestSteps,
  readCompletedQuests,
  markQuestCompleted,
} from './quest-engine.js';
import {escapeHTML as html} from './html.js';

const $ = id => document.getElementById(id);
const legacy = new URLSearchParams(location.search).get('lesson');
if (LESSONS[legacy]) location.replace('./learn.html?course=' + LESSONS[legacy].seriesId);

let progress = readProgress();
let plan = getStudyPlan(progress);
let study = readStudyPlan();
let completedQuests = readCompletedQuests();
let selectedAgeId = readAgeTrackId();
let prefs = readStarterPrefs();
window.addEventListener('app-prefs-changed', e => { prefs = e.detail; });

const current = LESSON_SERIES.find(s => progress[s.id] && progress[s.id].done.length < 7);
const todaySeries = LESSON_SERIES.find(s => s.id === (current?.id || plan.newCourseId || plan.reviewCourseIds[0])) || LESSON_SERIES[0];
const sentence = LESSONS[todaySeries.lessonIds[3]];

$('continue').href = './learn.html?course=' + todaySeries.id + (plan.allComplete ? '#step-5' : '');
$('continue').textContent = current
  ? t('继续：') + CHAPTERS[progress[current.id].step] + ' →'
  : plan.allComplete ? t('开始今天的复习 →') : t('开始今天的小课 →');

function refreshDailyPanel() {
  progress = readProgress();
  plan = getStudyPlan(progress);
  study = readStudyPlan();
  $('today-date').textContent = new Date().toLocaleDateString(locale, {month: 'long', day: 'numeric', weekday: 'long'});
  $('streak').textContent = plan.streak + t(' 天');
  $('checkin-state').textContent = plan.checkedIn ? t('今天已完成学习 ✓') : t('完成任意一关或情景课，即可点亮今日打卡');
  $('overall').textContent = plan.completedCount + ' / ' + plan.totalCourses + t(' 课已完成');

  const daily = $('daily-tasks');
  daily.replaceChildren();
  const task = (series, label, description, hash = '') => {
    const a = document.createElement('a');
    a.className = 'daily-task';
    a.href = './learn.html?course=' + series.id + hash;
    a.innerHTML = `<span class="daily-icon" aria-hidden="true">${SCENES[series.id].icon}</span><div><small>${html(label)}</small><h3>${html(SCENES[series.id].place)}</h3><p>${html(description)}</p></div><span aria-hidden="true">↗</span>`;
    daily.append(a);
  };
  if (!plan.allComplete) task(todaySeries, t('今日推荐 3D 剧场'), sentence.text);
  for (const id of plan.reviewCourseIds.slice(0, 2)) {
    task(LESSON_SERIES.find(s => s.id === id), t('复习一下，更容易记住'), t('听完整句，再自己说一遍。'), '#step-5');
  }
  if (plan.allComplete && !plan.reviewCourseIds.length) {
    task(todaySeries, t('全部基础课已学完'), t('今天自由选择一课，再说得自然一点。'), '#step-5');
  }
}

// ============================================================================
// Layer-0 Live 3D Mouth Stage (Instant Embedded 3D Head on Home Screen)
// ============================================================================
const frame3d = $('home-3d-frame');
const host3d = $('home-3d-host');
let currentDockSound = 'ipa:i';
let pending3dPlay = null;

function player3d() {
  try { return frame3d?.contentWindow?.teachingPlayer || null; }
  catch { return null; }
}

const DOCK_CHIPS = [
  ['ipa:i', '/iː/ see'],
  ['ipa:ae', '/æ/ cat'],
  ['ipa:theta', '/θ/ thin'],
  ['ipa:sh', '/ʃ/ ship'],
  ['ipa:r', '/r/ red'],
  ['letter:A', 'A /eɪ/'],
  ['lesson:dog-word', 'dog'],
  ['lesson:cat-word', 'cat'],
];

function updateDockLabel(key) {
  currentDockSound = key;
  const found = DOCK_CHIPS.find(([k]) => k === key);
  if (found) $('dock-sound-label').textContent = found[1];
  else if (key.startsWith('ipa:') && PHONEMES[key.slice(4)]) {
    const p = PHONEMES[key.slice(4)];
    $('dock-sound-label').textContent = `/${p.ipa}/ ${p.word}`;
  } else if (key.startsWith('letter:')) {
    $('dock-sound-label').textContent = key.slice(7);
  } else if (key.startsWith('lesson:') && LESSONS[key.slice(7)]) {
    $('dock-sound-label').textContent = LESSONS[key.slice(7)].text;
  }
  document.querySelectorAll('#dock-sound-chips button').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.sound === key));
  });
}

function trigger3dSound(key, {slow = false, autoPlay = true} = {}) {
  updateDockLabel(key);
  const p = player3d();
  if (p?.ready) {
    p.selectSound(key);
    if (autoPlay) p.play(slow, slow ? 0.55 : 1);
  } else {
    pending3dPlay = {key, slow, autoPlay};
  }
}

if (frame3d) {
  frame3d.src = `./lab.html?embed=1&ui-lang=${encodeURIComponent(locale)}`;
  frame3d.addEventListener('load', () => {
    const win = frame3d.contentWindow;
    const onReady = () => {
      if (pending3dPlay) {
        const job = pending3dPlay;
        pending3dPlay = null;
        trigger3dSound(job.key, job);
      }
    };
    try {
      if (player3d()?.ready) onReady();
      else win?.addEventListener('teaching-model-ready', onReady, {once: true});
    } catch { /* An aborted iframe navigation can become a cross-origin error page. */ }
  });
}

$('dock-sound-chips').innerHTML = DOCK_CHIPS.map(([key, label], idx) =>
  `<button type="button" data-sound="${key}" aria-pressed="${idx === 0}">${html(label)}</button>`
).join('');
$('dock-sound-chips').onclick = e => {
  const btn = e.target.closest('[data-sound]');
  if (btn) trigger3dSound(btn.dataset.sound, {slow: false, autoPlay: true});
};
$('dock-play-normal').onclick = () => trigger3dSound(currentDockSound, {slow: false, autoPlay: true});
$('dock-play-slow').onclick = () => {
  player3d()?.setViewMode('cutaway');
  $('dock-view-cutaway').setAttribute('aria-pressed', 'true');
  $('dock-view-front').setAttribute('aria-pressed', 'false');
  trigger3dSound(currentDockSound, {slow: true, autoPlay: true});
};
$('dock-view-cutaway').onclick = () => {
  player3d()?.setViewMode('cutaway');
  $('dock-view-cutaway').setAttribute('aria-pressed', 'true');
  $('dock-view-front').setAttribute('aria-pressed', 'false');
};
$('dock-view-front').onclick = () => {
  player3d()?.setViewMode('front');
  $('dock-view-cutaway').setAttribute('aria-pressed', 'false');
  $('dock-view-front').setAttribute('aria-pressed', 'true');
};

// ============================================================================
// Audio Helpers & Chime Feedback for Interactive Quest Runner
// ============================================================================
let activeAudio = null;
function stopAudio() {
  if (activeAudio) { activeAudio.pause(); activeAudio = null; }
  window.speechSynthesis?.cancel();
}
function playLocalWav(relPath) {
  stopAudio();
  const audio = new Audio(relPath);
  audio.preservesPitch = true;
  audio.playbackRate = prefs.speed === 'slow' ? 0.72 : 1;
  activeAudio = audio;
  audio.play().catch(() => {});
}
function playPhonemeAudio(pid) {
  const folder = prefs.accent === 'us' ? 'us' : 'female';
  playLocalWav(`./assets/audio/${folder}/ipa-${pid}.wav`);
}
function playLetterAudio(letter) {
  const folder = prefs.accent === 'us' ? 'us' : 'female';
  playLocalWav(`./assets/audio/${folder}/letter-${letter}.wav`);
}
function speakWord(text, slowOverride = false) {
  stopAudio();
  if (!('speechSynthesis' in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = prefs.accent === 'us' ? 'en-US' : 'en-GB';
  utter.rate = (slowOverride || prefs.speed === 'slow') ? 0.68 : 0.95;
  window.speechSynthesis.speak(utter);
}
function playChime(ok = true) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = ok ? [523.25, 659.25] : [311.13, 261.63];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.08, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(g).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.19);
    });
    setTimeout(() => ctx.close().catch(() => {}), 500);
  } catch { /* ignore */ }
}

// ============================================================================
// Duolingo Winding Skill Path (2 Units per Row) & Age Roadmap
// ============================================================================
const OFFSETS = [0, -26, 0, 26];

function renderAgePathAndTasks() {
  const route = getAgeRoute(selectedAgeId);
  $('roadmap-daily-meta').textContent = t('推荐每天 {0} 分钟 · {1}', route.dailyMinutes, route.summary);

  $('age-pills').replaceChildren(...AGE_ROUTES.map(item => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = item.label;
    btn.setAttribute('aria-pressed', String(item.id === route.id));
    btn.onclick = () => {
      selectedAgeId = item.id;
      writeAgeTrackId(item.id);
      renderAgePathAndTasks();
    };
    return btn;
  }));

  // Render 4 Units (2 per row on desktop/tablet) with Winding Stepping-Stone Path
  const units = buildUnitsForAge(route.id);
  const allNodes = units.flatMap(u => u.nodes);
  const firstUnfinished = allNodes.find(n => !completedQuests.has(n.id)) || allNodes[0];

  const pathEl = $('unit-path');
  pathEl.innerHTML = units.map(unit => {
    const unitDone = unit.nodes.filter(n => completedQuests.has(n.id)).length;
    return `
      <section class="duo-unit" style="--unit-color:${unit.color}">
        <header class="duo-unit-banner">
          <div class="duo-unit-top">
            <div class="duo-unit-heading">
              <h3 title="${html(unit.title)}">${html(unit.title)}</h3>
              <span class="duo-unit-kicker">${unitDone}/${unit.nodes.length}</span>
            </div>
            <a class="duo-unit-guide-btn" href="./starter.html?tab=${route.id === '2-3' ? 'songs' : route.id === '4-5' ? 'letters' : 'phonemes'}">${t('词库速查 ↗')}</a>
          </div>
          <p title="${html(unit.detail)}">${html(unit.detail)}</p>
        </header>
        <div class="duo-stepping-stones">
          ${unit.nodes.map((node, idx) => {
            const done = completedQuests.has(node.id);
            const isNext = node.id === firstUnfinished.id;
            const offset = OFFSETS[idx % OFFSETS.length];
            const compactIcon = [...node.icon].length >= 4;
            return `
              <div class="duo-node-row ${offset > 0 ? 'is-shifted-right' : ''}" style="--node-offset:${offset}px">
                ${isNext ? `<div class="duo-start-callout" aria-hidden="true">${t('开始 START')}</div>` : ''}
                <button type="button"
                  class="duo-node-btn ${done ? 'is-done' : ''} ${isNext ? 'is-current' : ''} ${node.type === 'boss' ? 'is-boss' : ''}"
                  data-quest-id="${html(node.id)}"
                  aria-label="${html(node.label)} ${done ? t('已通关') : t('点击开始闯关')}">
                  <span class="duo-node-icon ${compactIcon && !done ? 'is-text-icon' : ''}" aria-hidden="true">${done ? '✓' : html(node.icon)}</span>
                </button>
                <span class="duo-node-caption">${html(node.label)}</span>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }).join('');

  const nodeMap = new Map(allNodes.map(n => [n.id, n]));
  pathEl.querySelectorAll('[data-quest-id]').forEach(btn => {
    const node = nodeMap.get(btn.dataset.questId);
    btn.onmouseenter = () => { if (node?.sound) updateDockLabel(node.sound); };
    btn.onclick = () => openQuest(node);
  });

  // Render Today's 3 Tasks Card
  const checked = new Set(readDailyChecklist(plan.date, route.id));
  const doneCount = route.todayTasks.filter(item => checked.has(item.id)).length;
  $('age-route-card').innerHTML = `
    <div class="roadmap-top-row">
      <div class="roadmap-badge">${html(route.label)} · ${html(route.subtitle)} · ${t('每天 {0} 分钟', route.dailyMinutes)}</div>
      <span class="roadmap-progress-pill">${t('今日完成')} ${doneCount} / 3</span>
    </div>
    <p class="roadmap-split">${html(route.timeSplit)}</p>
    <div class="roadmap-meter" aria-hidden="true"><i style="width:${Math.round((doneCount / 3) * 100)}%"></i></div>
    <h3>${t('今天的 3 件任务')}</h3>
    <div class="roadmap-checklist">
      ${route.todayTasks.map(item => `
        <div class="roadmap-task-row ${checked.has(item.id) ? 'is-checked' : ''}">
          <label>
            <input type="checkbox" data-task-id="${html(item.id)}" ${checked.has(item.id) ? 'checked' : ''}>
            <span>${html(item.label)}</span>
          </label>
          <a href="${html(item.href)}">${t('去练习 ↗')}</a>
        </div>
      `).join('')}
    </div>
    <p class="roadmap-milestone"><strong>${t('阶段检验标准')}：</strong>${html(route.milestone)}</p>
  `;
  $('age-route-card').querySelectorAll('[data-task-id]').forEach(box => {
    box.onchange = () => {
      toggleDailyTask(plan.date, route.id, box.dataset.taskId, box.checked);
      renderAgePathAndTasks();
    };
  });
}

// ============================================================================
// Duolingo Interactive 5-Step Quest Runner (#quest-modal)
// ============================================================================
const modal = $('quest-modal');
const slot3d = $('quest-3d-slot');
let questState = null;

function syncHostToSlot() {
  if (!host3d || slot3d.hidden) return;
  const r = slot3d.getBoundingClientRect();
  document.body.classList.add('quest-3d-active');
  Object.assign(host3d.style, {
    position: 'fixed',
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    zIndex: '96',
    margin: '0',
  });
}

function return3dToDock() {
  document.body.classList.remove('quest-3d-active');
  if (host3d) {
    host3d.removeAttribute('style');
  }
  slot3d.hidden = true;
}

window.addEventListener('resize', syncHostToSlot);
document.querySelector('.quest-body')?.addEventListener('scroll', syncHostToSlot);

function closeQuest() {
  stopAudio();
  player3d()?.pause();
  return3dToDock();
  modal.hidden = true;
  document.body.style.overflow = '';
  questState = null;
}

$('quest-close').onclick = closeQuest;
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !modal.hidden) closeQuest();
});

function openQuest(node) {
  const steps = buildQuestSteps(node);
  questState = {node, steps, index: 0, combo: 0, correctCount: 0, phase: 'answering', selected: null, assembled: [], matched: new Set()};
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  renderQuestStep();
}

function renderQuestStep() {
  if (!questState) return;
  const {node, steps, index, combo} = questState;
  questState.phase = 'answering';
  questState.selected = null;
  questState.assembled = [];
  questState.matched = new Set();

  $('quest-progress-fill').style.width = `${Math.round((index / steps.length) * 100)}%`;
  $('quest-combo').textContent = `🔥 ${combo}`;
  $('quest-unit-tag').textContent = `UNIT 0${node.unitIndex} · ${node.label} (${index + 1}/${steps.length})`;
  $('quest-footer').dataset.state = 'neutral';
  $('quest-feedback').textContent = '';

  const actionBtn = $('quest-action');
  const stage = $('quest-interactive');
  const step = steps[index];
  $('quest-prompt').textContent = step.prompt;

  if (step.kind === 'observe3d') {
    slot3d.hidden = false;
    syncHostToSlot();
    requestAnimationFrame(syncHostToSlot);
    trigger3dSound(step.soundKey, {slow: false, autoPlay: true});
    stage.innerHTML = `
      <div class="quest-3d-caption">
        <div class="quest-target-badge">
          <strong>${html(step.symbol)}</strong>
          <span>${html(step.exampleWord)} · ${html(step.exampleMeaning)}</span>
        </div>
        <p>${html(step.tip)}</p>
        <div class="quest-3d-mini-btns">
          <button type="button" id="q3d-normal">▶ ${t('1× 正常示范')}</button>
          <button type="button" id="q3d-slow">🐢 ${t('0.55× 慢放看舌头')}</button>
          <button type="button" id="q3d-front">${t('正面看嘴唇')}</button>
          <button type="button" id="q3d-cutaway">${t('剖面看舌位')}</button>
        </div>
      </div>
    `;
    $('q3d-normal').onclick = () => trigger3dSound(step.soundKey, {slow: false, autoPlay: true});
    $('q3d-slow').onclick = () => { player3d()?.setViewMode('cutaway'); trigger3dSound(step.soundKey, {slow: true, autoPlay: true}); };
    $('q3d-front').onclick = () => player3d()?.setViewMode('front');
    $('q3d-cutaway').onclick = () => player3d()?.setViewMode('cutaway');
    actionBtn.disabled = false;
    actionBtn.textContent = t('我看清并跟读啦 →');
  } else {
    return3dToDock();
    actionBtn.disabled = true;
    actionBtn.textContent = t('检查答案');

    if (step.kind === 'listen_letter' || step.kind === 'listen_word') {
      const playPrompt = (slow = false) => step.kind === 'listen_letter'
        ? playLetterAudio(step.letter)
        : speakWord(step.word, slow);
      stage.innerHTML = `
        <div class="quest-speaker-row">
          <button type="button" class="quest-speaker-big" id="q-speaker">🔊 ${t('点击听发音')}</button>
          <button type="button" class="quest-speaker-slow" id="q-speaker-slow">🐢 ${t('慢速')}</button>
        </div>
        <div class="quest-options-grid">
          ${step.options.map(opt => `
            <button type="button" class="quest-option-card" data-opt="${html(opt.id)}">
              <strong>${html(opt.main)}</strong>
              <small>${html(opt.sub)}</small>
            </button>
          `).join('')}
        </div>
      `;
      $('q-speaker').onclick = () => playPrompt(false);
      $('q-speaker-slow').onclick = () => playPrompt(true);
      playPrompt(false);
      stage.querySelectorAll('[data-opt]').forEach(btn => {
        btn.onclick = () => {
          if (questState.phase !== 'answering') return;
          questState.selected = btn.dataset.opt;
          stage.querySelectorAll('[data-opt]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
          actionBtn.disabled = false;
        };
      });
    } else if (step.kind === 'word_blocks') {
      speakWord(step.targetWord);
      const redrawBlocks = () => {
        const usedIndices = new Set(questState.assembled.map(x => x.idx));
        stage.innerHTML = `
          <div class="quest-word-Meaning">
            <button type="button" class="quest-speaker-slow" id="q-block-hear">🔊 ${html(step.meaning)}</button>
          </div>
          <div class="quest-answer-tray" id="q-tray">
            ${questState.assembled.length
              ? questState.assembled.map((item, pos) => `<button type="button" class="quest-tile in-tray" data-remove="${pos}">${html(item.ch)}</button>`).join('')
              : `<span class="tray-placeholder">${t('点击下方字母积木拼出单词')}</span>`}
          </div>
          <div class="quest-tile-bank">
            ${step.tiles.map((ch, idx) => `
              <button type="button" class="quest-tile" data-tile-idx="${idx}" ${usedIndices.has(idx) ? 'disabled' : ''}>${html(ch)}</button>
            `).join('')}
          </div>
        `;
        $('q-block-hear').onclick = () => speakWord(step.targetWord);
        stage.querySelectorAll('[data-tile-idx]').forEach(btn => {
          btn.onclick = () => {
            if (questState.phase !== 'answering') return;
            const idx = Number(btn.dataset.tileIdx);
            questState.assembled.push({idx, ch: step.tiles[idx]});
            actionBtn.disabled = questState.assembled.length === 0;
            redrawBlocks();
          };
        });
        stage.querySelectorAll('[data-remove]').forEach(btn => {
          btn.onclick = () => {
            if (questState.phase !== 'answering') return;
            questState.assembled.splice(Number(btn.dataset.remove), 1);
            actionBtn.disabled = questState.assembled.length === 0;
            redrawBlocks();
          };
        });
      };
      redrawBlocks();
    } else if (step.kind === 'pair_match') {
      let leftPick = null, rightPick = null;
      stage.innerHTML = `
        <div class="quest-pair-columns">
          <div class="pair-col" id="pair-left">
            ${step.left.map(item => `<button type="button" class="quest-pair-btn" data-left="${html(item.id)}">${html(item.text)}</button>`).join('')}
          </div>
          <div class="pair-col" id="pair-right">
            ${step.right.map(item => `<button type="button" class="quest-pair-btn" data-right="${html(item.id)}">${html(item.text)}</button>`).join('')}
          </div>
        </div>
      `;
      const tryPair = () => {
        if (!leftPick || !rightPick) return;
        if (leftPick.dataset.left === rightPick.dataset.right) {
          leftPick.classList.add('is-matched');
          rightPick.classList.add('is-matched');
          leftPick.disabled = true;
          rightPick.disabled = true;
          questState.matched.add(leftPick.dataset.left);
          playChime(true);
          leftPick = null;
          rightPick = null;
          if (questState.matched.size === step.left.length) {
            questState.phase = 'checked';
            questState.combo++;
            questState.correctCount++;
            $('quest-combo').textContent = `🔥 ${questState.combo}`;
            $('quest-footer').dataset.state = 'correct';
            $('quest-feedback').textContent = t('✓ 配对全部正确！反应超快！');
            actionBtn.disabled = false;
            actionBtn.textContent = t('继续 →');
          }
        } else {
          const l = leftPick, r = rightPick;
          leftPick = null; rightPick = null;
          l.classList.add('is-wrong'); r.classList.add('is-wrong');
          playChime(false);
          setTimeout(() => {
            l.classList.remove('is-wrong'); r.classList.remove('is-wrong');
            l.removeAttribute('aria-pressed'); r.removeAttribute('aria-pressed');
          }, 420);
        }
      };
      stage.querySelectorAll('[data-left]').forEach(btn => {
        btn.onclick = () => {
          const item = step.left.find(x => x.id === btn.dataset.left);
          if (item) speakWord(item.speak);
          stage.querySelectorAll('[data-left]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
          leftPick = btn;
          tryPair();
        };
      });
      stage.querySelectorAll('[data-right]').forEach(btn => {
        btn.onclick = () => {
          stage.querySelectorAll('[data-right]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
          rightPick = btn;
          tryPair();
        };
      });
      actionBtn.textContent = t('完成全部配对后继续');
    } else if (step.kind === 'ipa_radar') {
      playPhonemeAudio(step.phonemeId);
      stage.innerHTML = `
        <div class="quest-speaker-row">
          <button type="button" class="quest-speaker-big" id="q-ipa-play">▶ /${html(step.ipa)}/ ${t('听目标音标')}</button>
        </div>
        <div class="quest-options-grid">
          ${step.options.map(opt => `
            <button type="button" class="quest-option-card" data-opt="${html(opt.id)}" data-word="${html(opt.word)}">
              <strong>${html(opt.main)}</strong>
              <small>${html(opt.sub)}</small>
            </button>
          `).join('')}
        </div>
      `;
      $('q-ipa-play').onclick = () => playPhonemeAudio(step.phonemeId);
      stage.querySelectorAll('[data-opt]').forEach(btn => {
        btn.onclick = () => {
          if (questState.phase !== 'answering') return;
          speakWord(btn.dataset.word);
          questState.selected = btn.dataset.opt;
          stage.querySelectorAll('[data-opt]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
          actionBtn.disabled = false;
        };
      });
    }
  }
}

function finishQuestCelebration() {
  return3dToDock();
  const {node, steps, correctCount} = questState;
  questState.phase = 'finished';
  $('quest-progress-fill').style.width = '100%';

  // Persist Quest Completion + Learned IPA + Learned Words + Daily Streak Check-in!
  completedQuests = markQuestCompleted(node.id);
  const learnedIpa = readIdSet(LEARNED_IPA_KEY);
  (node.phonemes || []).forEach(pid => { if (PHONEMES[pid]) learnedIpa.add(pid); });
  writeIdSet(LEARNED_IPA_KEY, learnedIpa);

  const learnedWords = readIdSet(LEARNED_WORDS_KEY);
  (node.words || []).forEach(wText => {
    const found = STARTER_WORDS.find(w => w.word.toLowerCase() === wText.toLowerCase());
    if (found) learnedWords.add(found.id);
  });
  writeIdSet(LEARNED_WORDS_KEY, learnedWords);

  recordCompletion(node.courseId || todaySeries.id);
  window.dispatchEvent(new Event('app-progress-updated'));
  playChime(true);

  const accuracy = Math.round((Math.max(1, correctCount) / steps.length) * 100);
  $('quest-prompt').textContent = t('闯关成功！太棒了！');
  $('quest-interactive').innerHTML = `
    <div class="quest-celebration">
      <div class="celebration-trophy" aria-hidden="true">🏆</div>
      <div class="celebration-stats">
        <div class="cel-stat"><span>${t('获得经验')}</span><b>+20 XP</b></div>
        <div class="cel-stat"><span>${t('本关准确率')}</span><b>${accuracy}%</b></div>
        <div class="cel-stat"><span>${t('解锁词汇/音标')}</span><b>+${(node.words?.length || 0) + (node.phonemes?.length || 0)}</b></div>
      </div>
      ${node.courseId ? `<a class="secondary-action" href="./learn.html?course=${html(node.courseId)}">${t('进入本关完整 3D 情景剧场 ↗')}</a>` : ''}
    </div>
  `;
  $('quest-footer').dataset.state = 'correct';
  $('quest-feedback').textContent = t('✓ 今日学习打卡已自动记录！');
  $('quest-action').disabled = false;
  $('quest-action').textContent = t('收下奖励，返回地图 →');

  refreshDailyPanel();
  renderAgePathAndTasks();
  calendar();
}

$('quest-action').onclick = () => {
  if (!questState) return;
  const {steps, index, phase} = questState;
  const step = steps[index];

  if (phase === 'finished') {
    closeQuest();
    return;
  }

  if (step.kind === 'observe3d') {
    questState.combo++;
    questState.correctCount++;
    if (index + 1 < steps.length) {
      questState.index++;
      renderQuestStep();
    } else {
      finishQuestCelebration();
    }
    return;
  }

  if (phase === 'answering') {
    let ok = false;
    let rightHint = '';
    if (step.kind === 'listen_letter' || step.kind === 'listen_word' || step.kind === 'ipa_radar') {
      ok = questState.selected === step.answer;
      const ansOpt = step.options.find(o => o.id === step.answer);
      rightHint = ansOpt ? ansOpt.main : step.answer;
    } else if (step.kind === 'word_blocks') {
      const built = questState.assembled.map(x => x.ch).join('');
      ok = built.toLowerCase() === step.answer.toLowerCase();
      rightHint = step.targetWord;
    }
    questState.phase = 'checked';
    if (ok) {
      questState.combo++;
      questState.correctCount++;
      playChime(true);
      $('quest-footer').dataset.state = 'correct';
      $('quest-feedback').textContent = t('✓ 太棒了！回答正确！');
    } else {
      questState.combo = 0;
      playChime(false);
      $('quest-footer').dataset.state = 'wrong';
      $('quest-feedback').textContent = t('正确答案：{0}', rightHint);
    }
    $('quest-combo').textContent = `🔥 ${questState.combo}`;
    $('quest-action').textContent = index + 1 < steps.length ? t('继续 →') : t('完成闯关 →');
    return;
  }

  if (phase === 'checked') {
    if (index + 1 < steps.length) {
      questState.index++;
      renderQuestStep();
    } else {
      finishQuestCelebration();
    }
  }
};

// ============================================================================
// 10 Story Theater Courses & Calendar
// ============================================================================
let filter = 'all';
function renderCards() {
  const query = $('course-search').value.trim().toLowerCase();
  $('course-grid').replaceChildren();
  for (const [index, series] of LESSON_SERIES.entries()) {
    const saved = progress[series.id], count = saved?.done.length || 0;
    if (filter === 'new' && count === 7 || filter === 'done' && count !== 7) continue;
    if (query && !`${series.title} ${SCENES[series.id].place} ${LESSONS[series.lessonIds[3]].text}`.toLowerCase().includes(query)) continue;
    const card = document.createElement('a');
    card.className = 'course-card';
    card.href = './learn.html?course=' + series.id;
    card.innerHTML = htmlT`<div class="card-art art-${series.id}"><span class="card-letter" aria-hidden="true">${series.letter}${series.letter.toLowerCase()}</span><span class="card-object" aria-hidden="true">${SCENES[series.id].icon}</span><small>${t('课次')} ${String(index + 1).padStart(2, '0')}</small></div><div class="card-body"><span class="eyebrow">/${html(series.soundIpa)}/ · ${html(LESSONS[series.lessonIds[1]].text)}</span><h3>${html(SCENES[series.id].place)}</h3><p lang="en">${html(LESSONS[series.lessonIds[3]].text)}</p><progress max="7" value="${count}" aria-label="${html(series.title)}学习进度"></progress><div class="card-meta"><span>${count === 7 ? t('已完成 · 可以复习') : count ? t("{0} / 7 个任务", count) : t('5–8 分钟 · 7 个任务')}</span><b>${count === 7 ? t('再练一次') : count ? t('继续学习') : t('开始学习')} ↗</b></div></div>`;
    $('course-grid').append(card);
  }
  $('search-empty').hidden = !!$('course-grid').children.length;
}
$('course-search').oninput = renderCards;
for (const button of document.querySelectorAll('[data-filter]')) button.onclick = () => {
  filter = button.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  renderCards();
};

let month = new Date();
month.setDate(1);
month.setHours(12, 0, 0, 0);
function calendar() {
  $('calendar-month').textContent = month.toLocaleDateString(locale, {year: 'numeric', month: 'long'});
  const grid = $('calendar-days');
  grid.replaceChildren();
  const offset = (month.getDay() + 6) % 7;
  for (let i = 0; i < offset; i++) grid.append(document.createElement('span'));
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  for (let day = 1; day <= last; day++) {
    const date = new Date(month.getFullYear(), month.getMonth(), day, 12), key = localDateKey(date), done = study.days[key]?.length > 0;
    const el = document.createElement('span');
    el.className = 'calendar-day';
    el.textContent = day;
    if (done) el.dataset.done = 'true';
    if (key === plan.date) el.setAttribute('aria-current', 'date');
    el.setAttribute('aria-label', key + (done ? t(' 已学习') : t(' 未记录学习')));
    el.title = el.getAttribute('aria-label');
    grid.append(el);
  }
}
$('calendar-prev').onclick = () => { month.setMonth(month.getMonth() - 1); calendar(); };
$('calendar-next').onclick = () => { month.setMonth(month.getMonth() + 1); calendar(); };

refreshDailyPanel();
renderAgePathAndTasks();
renderCards();
calendar();

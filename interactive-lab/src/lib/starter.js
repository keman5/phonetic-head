import {t, locale} from './i18n.js';
import {PHONEMES, CATEGORIES} from './phonemes.js';
import {lessonFor} from './teaching.js';
import {guideNotes, guideContrasts} from './phoneme-guide.js';
import {renderTraining} from './training.js';
import {loadMastery, masterySummary, phonemeStatus, isDue} from './mastery.js';
import {
  SEVEN_SHORT_VOWELS,
  LEARNED_IPA_KEY,
  LEARNED_WORDS_KEY,
  GAME_STATS_KEY,
  readStarterPrefs,
  writeStarterPrefs,
  readIdSet,
  writeIdSet,
} from './age-routes.js';
import {
  STARTER_LETTERS,
  PHONICS_GROUPS,
  WORD_THEMES,
  STARTER_WORDS,
  STARTER_SONGS,
} from './starter-data.js';
import {escapeHTML as html} from './html.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);

let prefs = readStarterPrefs();
let learnedIpa = readIdSet(LEARNED_IPA_KEY);
let learnedWords = readIdSet(LEARNED_WORDS_KEY);
let gameStats = (() => {
  try { return JSON.parse(localStorage.getItem(GAME_STATS_KEY) || '{}'); }
  catch { return {}; }
})();

const TAB_IDS = ['letters', 'phonemes', 'phonics', 'words', 'songs', 'games', 'training'];
let activeTab = TAB_IDS.includes(params.get('tab')) ? params.get('tab') : 'letters';
let phonemeFilter = params.get('focus') === 'short7' ? 'short7' : 'all';
let wordTheme = WORD_THEMES.some(item => item.id === params.get('theme')) ? params.get('theme') : 'all';
let wordTier = 'all';
let wordMastery = 'all';
let wordQuery = '';
let activeSongId = STARTER_SONGS[0].id;
let activeGameId = ['tap-box', 'bubbles', 'memory', 'find-letter', 'pick-word', 'ipa-hunt'].includes(params.get('game'))
  ? params.get('game')
  : 'tap-box';

let activeAudio = null;
let playingButton = null;
let songCtx = null;
let songTimer = null;
let drawerSoundKey = 'ipa:i';
let drawerViewMode = 'cutaway';
let pendingDrawerJob = null;

function starter3dPlayer() {
  try { return $('starter-3d-frame')?.contentWindow?.teachingPlayer || null; }
  catch { return null; }
}

function open3dDrawer(soundKey, labelText, cueText = '') {
  stopPlayback();
  drawerSoundKey = soundKey;
  const drawer = $('starter-3d-drawer');
  if (!drawer) return;
  drawer.hidden = false;
  $('drawer-3d-title').textContent = labelText;
  $('drawer-3d-cue').textContent = cueText;
  $('drawer-3d-full').href = `./lab.html?sound=${encodeURIComponent(soundKey)}`;

  const frame = $('starter-3d-frame');
  const run = (slow = false) => {
    const p = starter3dPlayer();
    if (p?.ready) {
      p.selectSound(soundKey);
      p.play(slow, slow ? 0.55 : 1);
    } else {
      pendingDrawerJob = {soundKey, slow};
    }
  };
  if (!frame.getAttribute('src')) {
    pendingDrawerJob = {soundKey, slow: false};
    frame.src = `./lab.html?embed=1&ui-lang=${encodeURIComponent(locale)}`;
    frame.addEventListener('load', () => {
      const win = frame.contentWindow;
      const onReady = () => {
        if (pendingDrawerJob) {
          const job = pendingDrawerJob;
          pendingDrawerJob = null;
          const p = starter3dPlayer();
          p?.selectSound(job.soundKey);
          p?.play(job.slow, job.slow ? 0.55 : 1);
        }
      };
      try {
        if (starter3dPlayer()?.ready) onReady();
        else win?.addEventListener('teaching-model-ready', onReady, {once: true});
      } catch { /* Ignore aborted cross-origin error frames. */ }
    }, {once: true});
  } else {
    run(false);
  }
}

$('drawer-3d-close')?.addEventListener('click', () => {
  starter3dPlayer()?.pause();
  $('starter-3d-drawer').hidden = true;
});
$('drawer-play-normal')?.addEventListener('click', () => {
  const p = starter3dPlayer();
  if (p?.ready) { p.selectSound(drawerSoundKey); p.play(false, 1); }
});
$('drawer-play-slow')?.addEventListener('click', () => {
  const p = starter3dPlayer();
  if (p?.ready) { drawerViewMode = 'cutaway'; p.setViewMode('cutaway'); p.selectSound(drawerSoundKey); p.play(true, 0.55); }
});
$('drawer-toggle-view')?.addEventListener('click', () => {
  drawerViewMode = drawerViewMode === 'cutaway' ? 'front' : 'cutaway';
  starter3dPlayer()?.setViewMode(drawerViewMode);
});

// 8-direction edge/corner drag resizing + header drag move for #starter-3d-drawer
(() => {
  const drawer = $('starter-3d-drawer');
  if (!drawer) return;
  const MIN_W = 320;
  const MIN_H = 300;
  const PAD = 8;

  function clampDrawerBounds() {
    if (drawer.hidden || !drawer.style.left) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxW = Math.max(MIN_W, vw - PAD * 2);
    const maxH = Math.max(MIN_H, vh - PAD * 2);
    const rect = drawer.getBoundingClientRect();
    const w = Math.min(Math.max(rect.width, MIN_W), maxW);
    const h = Math.min(Math.max(rect.height, MIN_H), maxH);
    const l = Math.min(Math.max(rect.left, PAD), Math.max(PAD, vw - PAD - w));
    const t = Math.min(Math.max(rect.top, PAD), Math.max(PAD, vh - PAD - h));
    drawer.style.width = `${Math.round(w)}px`;
    drawer.style.height = `${Math.round(h)}px`;
    drawer.style.left = `${Math.round(l)}px`;
    drawer.style.top = `${Math.round(t)}px`;
    drawer.style.right = 'auto';
    drawer.style.bottom = 'auto';
  }

  drawer.querySelectorAll('.drawer-resize-handle').forEach(handle => {
    handle.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      const dir = handle.dataset.resize || '';
      const startX = e.clientX;
      const startY = e.clientY;
      const rect = drawer.getBoundingClientRect();
      const startL = rect.left;
      const startT = rect.top;
      const startW = rect.width;
      const startH = rect.height;
      const startR = rect.right;
      const startB = rect.bottom;

      drawer.style.left = `${Math.round(startL)}px`;
      drawer.style.top = `${Math.round(startT)}px`;
      drawer.style.width = `${Math.round(startW)}px`;
      drawer.style.height = `${Math.round(startH)}px`;
      drawer.style.right = 'auto';
      drawer.style.bottom = 'auto';
      // Freeze the embedded 3D iframe's layout size during drag so WebGL does not reallocate on every move.
      const frame = $('starter-3d-frame');
      if (frame) {
        const fRect = frame.getBoundingClientRect();
        frame.style.width = `${Math.round(fRect.width)}px`;
        frame.style.height = `${Math.round(fRect.height)}px`;
      }
      drawer.classList.add('is-resizing');
      handle.setPointerCapture?.(e.pointerId);

      const onMove = ev => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        let nextL = startL;
        let nextT = startT;
        let nextW = startW;
        let nextH = startH;

        if (dir.includes('e')) {
          nextW = Math.min(Math.max(startW + dx, MIN_W), vw - PAD - startL);
        }
        if (dir.includes('w')) {
          const maxW = startR - PAD;
          nextW = Math.min(Math.max(startW - dx, MIN_W), maxW);
          nextL = startR - nextW;
        }
        if (dir.includes('s')) {
          nextH = Math.min(Math.max(startH + dy, MIN_H), vh - PAD - startT);
        }
        if (dir.includes('n')) {
          const maxH = startB - PAD;
          nextH = Math.min(Math.max(startH - dy, MIN_H), maxH);
          nextT = startB - nextH;
        }

        drawer.style.left = `${Math.round(nextL)}px`;
        drawer.style.top = `${Math.round(nextT)}px`;
        drawer.style.width = `${Math.round(nextW)}px`;
        drawer.style.height = `${Math.round(nextH)}px`;
      };

      const onUp = ev => {
        drawer.classList.remove('is-resizing');
        if (frame) {
          frame.style.width = '';
          frame.style.height = '';
        }
        handle.releasePointerCapture?.(ev.pointerId);
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        handle.removeEventListener('pointercancel', onUp);
      };

      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
      handle.addEventListener('pointercancel', onUp);
    });
  });

  const head = drawer.querySelector('.drawer-3d-head');
  head?.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button, a')) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const rect = drawer.getBoundingClientRect();
    drawer.style.left = `${Math.round(rect.left)}px`;
    drawer.style.top = `${Math.round(rect.top)}px`;
    drawer.style.width = `${Math.round(rect.width)}px`;
    drawer.style.height = `${Math.round(rect.height)}px`;
    drawer.style.right = 'auto';
    drawer.style.bottom = 'auto';
    drawer.classList.add('is-dragging');
    head.setPointerCapture?.(e.pointerId);

    const onMove = ev => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const nextL = Math.min(Math.max(rect.left + ev.clientX - startX, PAD), Math.max(PAD, vw - PAD - rect.width));
      const nextT = Math.min(Math.max(rect.top + ev.clientY - startY, PAD), Math.max(PAD, vh - PAD - rect.height));
      drawer.style.left = `${Math.round(nextL)}px`;
      drawer.style.top = `${Math.round(nextT)}px`;
    };

    const onUp = ev => {
      drawer.classList.remove('is-dragging');
      head.releasePointerCapture?.(ev.pointerId);
      head.removeEventListener('pointermove', onMove);
      head.removeEventListener('pointerup', onUp);
      head.removeEventListener('pointercancel', onUp);
    };

    head.addEventListener('pointermove', onMove);
    head.addEventListener('pointerup', onUp);
    head.addEventListener('pointercancel', onUp);
  });

  window.addEventListener('resize', clampDrawerBounds);
})();

function clearPlayingButton() {
  if (playingButton) {
    playingButton.removeAttribute('data-playing');
    playingButton = null;
  }
}

function markPlayingButton(button) {
  clearPlayingButton();
  if (button) {
    playingButton = button;
    button.setAttribute('data-playing', 'true');
  }
}

function stopPlayback() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  window.speechSynthesis?.cancel();
  clearPlayingButton();
}

function stopSong() {
  if (songTimer) {
    clearInterval(songTimer);
    songTimer = null;
  }
  if (songCtx) {
    songCtx.close().catch(() => {});
    songCtx = null;
  }
  document.querySelectorAll('.lyric-line.active').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.beat-dots i.on').forEach(el => el.classList.remove('on'));
}

function playLocalAudio(url, button) {
  stopPlayback();
  markPlayingButton(button);
  const audio = new Audio(url);
  audio.preservesPitch = true;
  audio.playbackRate = prefs.speed === 'slow' ? 0.72 : 1;
  audio.onended = () => { if (activeAudio === audio) clearPlayingButton(); };
  audio.onerror = () => { if (activeAudio === audio) clearPlayingButton(); };
  activeAudio = audio;
  return audio.play().catch(() => clearPlayingButton());
}

function playPhoneme(id, button) {
  const folder = prefs.accent === 'us' ? 'us' : 'female';
  return playLocalAudio(`./assets/audio/${folder}/ipa-${id}.wav`, button);
}

function playLetter(letter, button) {
  const folder = prefs.accent === 'us' ? 'us' : 'female';
  return playLocalAudio(`./assets/audio/${folder}/letter-${letter}.wav`, button);
}

function speakText(text, button) {
  stopPlayback();
  if (!('speechSynthesis' in window)) return;
  markPlayingButton(button);
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = prefs.accent === 'us' ? 'en-US' : 'en-GB';
  utter.rate = prefs.speed === 'slow' ? 0.68 : 0.95;
  utter.onend = clearPlayingButton;
  utter.onerror = clearPlayingButton;
  window.speechSynthesis.speak(utter);
}

function updateStats() {
  const playedGames = Object.keys(gameStats).length;
  window.dispatchEvent(new Event('app-progress-updated'));
  const ipaPct = Math.round((learnedIpa.size / 44) * 100);
  const wordPct = Math.round((learnedWords.size / STARTER_WORDS.length) * 100);
  const gamePct = Math.round((playedGames / 6) * 100);
  const mastery = masterySummary(loadMastery());
  const masteryPct = Math.round((mastery.mastered / 44) * 100);
  $('starter-stats').innerHTML = `
    <div class="stat-mini">
      <span>${t('已学会音标')}</span>
      <b>${learnedIpa.size} / 44</b>
      <div class="stat-bar" aria-hidden="true"><i style="width:${ipaPct}%"></i></div>
    </div>
    <div class="stat-mini">
      <span>${t('已认读单词')}</span>
      <b>${learnedWords.size} / ${STARTER_WORDS.length}</b>
      <div class="stat-bar" aria-hidden="true"><i style="width:${wordPct}%"></i></div>
    </div>
    <div class="stat-mini">
      <span>${t('听辨掌握')}</span>
      <b>${mastery.mastered} / 44</b>
      <div class="stat-bar" aria-hidden="true"><i style="width:${masteryPct}%"></i></div>
      <small class="stat-note">${t('弱音 {0} · 今日到期 {1}', mastery.weak.length, mastery.due.length)}</small>
    </div>
    <div class="stat-mini">
      <span>${t('游戏闯关')}</span>
      <b>${playedGames} / 6</b>
      <div class="stat-bar" aria-hidden="true"><i style="width:${gamePct}%"></i></div>
    </div>
  `;
}

function syncPrefsUI() {
  $('accent-gb').setAttribute('aria-pressed', String(prefs.accent === 'gb'));
  $('accent-us').setAttribute('aria-pressed', String(prefs.accent === 'us'));
  $('speed-normal').setAttribute('aria-pressed', String(prefs.speed === 'normal'));
  $('speed-slow').setAttribute('aria-pressed', String(prefs.speed === 'slow'));
}

$('accent-gb').onclick = () => { prefs = writeStarterPrefs({...prefs, accent: 'gb'}); syncPrefsUI(); };
$('accent-us').onclick = () => { prefs = writeStarterPrefs({...prefs, accent: 'us'}); syncPrefsUI(); };
$('speed-normal').onclick = () => { prefs = writeStarterPrefs({...prefs, speed: 'normal'}); syncPrefsUI(); };
$('speed-slow').onclick = () => { prefs = writeStarterPrefs({...prefs, speed: 'slow'}); syncPrefsUI(); };

function renderLetters() {
  const panel = $('panel-letters');
  panel.innerHTML = `
    <div class="panel-header">
      <div>
        <h2>${t('26 个英文字母')}</h2>
        <p>${t('点一下听字母名称和开头代表词；也可以打开 3D 模型看口型。')}</p>
      </div>
      <span class="panel-count-badge">A – Z · 26</span>
    </div>
    <div class="starter-grid">
      ${STARTER_LETTERS.map(item => `
        <article class="starter-card">
          <div class="card-top">
            <span class="card-symbol">${html(item.letter)}${html(item.letter.toLowerCase())}</span>
            <span class="card-emoji-chip" aria-hidden="true">${item.emoji}</span>
          </div>
          <div class="card-ipa">/${html(item.nameIpa)}/ · ${html(item.word)} /${html(item.wordIpa)}/</div>
          <p class="card-desc">${html(item.meaning)}</p>
          <div class="card-actions">
            <button type="button" class="play-btn" data-letter="${html(item.letter)}">▶ ${t('字母音')}</button>
            <button type="button" data-word="${html(item.word)}">${html(item.word)}</button>
            <button type="button" data-open-3d="letter:${html(item.letter)}" data-label="${html(item.letter)} /${html(item.nameIpa)}/" data-cue="${html(item.word)} · ${html(item.meaning)}">${t('3D 口型')}</button>
          </div>
        </article>
      `).join('')}
    </div>
  `;
  panel.querySelectorAll('[data-letter]').forEach(btn => {
    btn.onclick = () => playLetter(btn.dataset.letter, btn);
  });
  panel.querySelectorAll('[data-word]').forEach(btn => {
    btn.onclick = () => speakText(btn.dataset.word, btn);
  });
  panel.querySelectorAll('[data-open-3d]').forEach(btn => {
    btn.onclick = () => open3dDrawer(btn.getAttribute('data-open-3d'), btn.dataset.label, btn.dataset.cue);
  });
}

function renderPhonemes() {
  const panel = $('panel-phonemes');
  const all = Object.values(PHONEMES);
  const mastery = loadMastery();
  const now = Date.now();
  const filtered = all.filter(item => {
    if (phonemeFilter === 'vowels') return item.category === 'vowel';
    if (phonemeFilter === 'diphthongs') return item.category === 'diphthong';
    if (phonemeFilter === 'consonants') return !['vowel', 'diphthong'].includes(item.category);
    if (phonemeFilter === 'short7') return SEVEN_SHORT_VOWELS.includes(item.id);
    if (phonemeFilter === 'done') return learnedIpa.has(item.id);
    if (phonemeFilter === 'todo') return !learnedIpa.has(item.id);
    if (phonemeFilter === 'weak') return phonemeStatus(mastery, item.id, now) === 'weak';
    if (phonemeFilter === 'due') return isDue(mastery, item.id, now);
    return true;
  });

  panel.innerHTML = `
    <div class="panel-header">
      <div>
        <h2>${t('44 个英语音标')}</h2>
        <p>${t('每个音标支持独立发音、清浊音说明、口型提示与「已学会」打卡。')}</p>
      </div>
      <span class="panel-count-badge">${filtered.length} / 44</span>
    </div>
    <div class="panel-controls" role="group" aria-label="${t('音标筛选')}">
      <div class="pill-toggle">
        <button type="button" data-pfilter="all" aria-pressed="${phonemeFilter === 'all'}">${t('全部 44 个')}</button>
        <button type="button" data-pfilter="vowels" aria-pressed="${phonemeFilter === 'vowels'}">${t('单元音 12')}</button>
        <button type="button" data-pfilter="diphthongs" aria-pressed="${phonemeFilter === 'diphthongs'}">${t('双元音 8')}</button>
        <button type="button" data-pfilter="consonants" aria-pressed="${phonemeFilter === 'consonants'}">${t('辅音 24')}</button>
        <button type="button" data-pfilter="short7" aria-pressed="${phonemeFilter === 'short7'}">${t('7 个短元音 (6–7岁)')}</button>
        <button type="button" data-pfilter="todo" aria-pressed="${phonemeFilter === 'todo'}">${t('待学习')}</button>
        <button type="button" data-pfilter="done" aria-pressed="${phonemeFilter === 'done'}">${t('已学会')}</button>
        <button type="button" data-pfilter="weak" aria-pressed="${phonemeFilter === 'weak'}">${t('弱音')}</button>
        <button type="button" data-pfilter="due" aria-pressed="${phonemeFilter === 'due'}">${t('今日到期')}</button>
      </div>
    </div>
    <details class="guide-notes">
      <summary>${t('英式发音说明与术语')}</summary>
      ${guideNotes().map(note => `<div><h3>${html(note.title)}</h3><p>${html(note.text)}</p></div>`).join('')}
    </details>
    <div class="starter-grid wide">
      ${filtered.map(item => {
        const cue = lessonFor(item.id);
        const done = learnedIpa.has(item.id);
        const isShort7 = SEVEN_SHORT_VOWELS.includes(item.id);
        const isConsonant = !['vowel', 'diphthong'].includes(item.category);
        const status = phonemeStatus(mastery, item.id, now);
        const masteryBadge = status === 'untested' ? ''
          : `<span class="card-badge mastery is-${status}">${t({weak: '弱音', learning: '复习中', mastered: '听辨已掌握'}[status])}${isDue(mastery, item.id, now) ? ' · ' + t('今日到期') : ''}</span>`;
        const voiceBadge = isConsonant
          ? (cue.voiced ? `<span class="card-badge voiced">${t('浊音 · 声带振动')}</span>` : `<span class="card-badge voiceless">${t('清音 · 轻送气')}</span>`)
          : `<span class="card-badge">${html(CATEGORIES[item.category])}</span>`;
        return `
          <article class="starter-card ${done ? 'is-done' : ''} ${isShort7 ? 'is-short7' : ''}">
            <div class="card-top">
              <span class="card-symbol">/${html(item.ipa)}/</span>
              ${voiceBadge}
            </div>
            ${masteryBadge ? `<div class="card-mastery">${masteryBadge}</div>` : ''}
            <div class="card-ipa">${t('例词')}：${html(item.word)}${isShort7 ? ' · ' + t('入门短元音') : ''}</div>
            <p class="card-desc">${html(cue.mouth)}；${html(cue.tongue)}。</p>
            <details class="card-guide">
              <summary>${t('发音详解（英式）')}</summary>
              <p class="guide-examples">${html(cue.guide.examples)}</p>
              <dl>${cue.guide.sections.map(section => `<div><dt>${html(section.label)}</dt><dd>${html(section.text)}</dd></div>`).join('')}</dl>
            </details>
            <div class="card-actions">
              <button type="button" class="play-btn" data-ipa="${html(item.id)}">▶ ${t('听单音')}</button>
              <button type="button" data-word="${html(item.word)}">${html(item.word)}</button>
              <button type="button" class="done-btn" data-toggle-ipa="${html(item.id)}" aria-pressed="${done}">${done ? t('✓ 已学会') : t('标为已学会')}</button>
              <button type="button" data-open-3d="ipa:${html(item.id)}" data-label="/${html(item.ipa)}/ ${html(item.word)}" data-cue="${html(cue.mouth)}；${html(cue.tongue)}">${t('3D 口型')}</button>
            </div>
          </article>
        `;
      }).join('')}
    </div>
    <details class="guide-notes guide-contrasts">
      <summary>${t('最容易混的音对比')}</summary>
      <dl>${guideContrasts().map(row => `<div><dt>${html(row.pair)}</dt><dd>${html(row.note)}<br><span>${html(row.words)}</span></dd></div>`).join('')}</dl>
    </details>
  `;

  panel.querySelectorAll('[data-pfilter]').forEach(btn => {
    btn.onclick = () => { phonemeFilter = btn.dataset.pfilter; renderPhonemes(); };
  });
  panel.querySelectorAll('[data-ipa]').forEach(btn => {
    btn.onclick = () => playPhoneme(btn.dataset.ipa, btn);
  });
  panel.querySelectorAll('[data-word]').forEach(btn => {
    btn.onclick = () => speakText(btn.dataset.word, btn);
  });
  panel.querySelectorAll('[data-open-3d]').forEach(btn => {
    btn.onclick = () => open3dDrawer(btn.getAttribute('data-open-3d'), btn.dataset.label, btn.dataset.cue);
  });
  panel.querySelectorAll('[data-toggle-ipa]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.toggleIpa;
      if (learnedIpa.has(id)) learnedIpa.delete(id);
      else learnedIpa.add(id);
      writeIdSet(LEARNED_IPA_KEY, learnedIpa);
      updateStats();
      renderPhonemes();
    };
  });
}

function renderPhonics() {
  const panel = $('panel-phonics');
  panel.innerHTML = `
    <div class="panel-header">
      <div>
        <h2>${t('5 组自然拼读规则')}</h2>
        <p>${t('从短元音、魔法 e 到字母组合，点击规则听核心音，点击例词听拼读示范。')}</p>
      </div>
    </div>
    ${PHONICS_GROUPS.map(group => `
      <section class="phonics-group">
        <h3>${html(group.title)}</h3>
        <p>${html(group.summary)}</p>
        <div class="phonics-rules">
          ${group.rules.map(rule => `
            <div class="phonics-rule">
              <div class="phonics-rule-head">
                <strong>${html(rule.pattern)}</strong>
                <button type="button" class="card-badge" data-ipa="${html(rule.phonemeId)}">▶ /${html(PHONEMES[rule.phonemeId].ipa)}/</button>
              </div>
              <p class="card-desc">${html(rule.tip)}</p>
              <div class="example-chips">
                ${rule.examples.map(([word, ipa, meaning]) => `
                  <button type="button" data-word="${html(word)}">
                    <strong>${html(word)}</strong> <small>/${html(ipa)}/ ${html(t(meaning))}</small>
                  </button>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    `).join('')}
  `;
  panel.querySelectorAll('[data-ipa]').forEach(btn => {
    btn.onclick = () => playPhoneme(btn.dataset.ipa, btn);
  });
  panel.querySelectorAll('[data-word]').forEach(btn => {
    btn.onclick = () => speakText(btn.dataset.word, btn);
  });
}

function renderWords() {
  const panel = $('panel-words');
  const query = wordQuery.trim().toLowerCase();
  const filtered = STARTER_WORDS.filter(item => {
    if (wordTheme !== 'all' && item.theme !== wordTheme) return false;
    if (wordTier === 'core60' && item.tier !== 'core60') return false;
    if (wordMastery === 'done' && !learnedWords.has(item.id)) return false;
    if (wordMastery === 'todo' && learnedWords.has(item.id)) return false;
    if (query && !`${item.word} ${item.meaning} ${item.ipa}`.toLowerCase().includes(query)) return false;
    return true;
  });

  panel.innerHTML = `
    <div class="panel-header">
      <div>
        <h2>${t('分级主题单词库（共 {0} 词）', STARTER_WORDS.length)}</h2>
        <p>${t('涵盖 10 大生活与校园主题，从入门 60 核心词进阶至 300+ 高频词目标。')}</p>
      </div>
      <span class="panel-count-badge">${t('当前显示 {0} 词', filtered.length)}</span>
    </div>
    <div class="panel-controls">
      <select id="word-theme-select" aria-label="${t('选择单词主题')}">
        <option value="all">${t('全部主题 ({0} 词)', STARTER_WORDS.length)}</option>
        ${WORD_THEMES.map(theme => `<option value="${theme.id}" ${wordTheme === theme.id ? 'selected' : ''}>${html(theme.label)}</option>`).join('')}
      </select>
      <div class="pill-toggle" role="group" aria-label="${t('词汇级别')}">
        <button type="button" data-tier="all" aria-pressed="${wordTier === 'all'}">${t('全部 326 词')}</button>
        <button type="button" data-tier="core60" aria-pressed="${wordTier === 'core60'}">${t('基础 60 词')}</button>
      </div>
      <div class="pill-toggle" role="group" aria-label="${t('掌握状态')}">
        <button type="button" data-wmastery="all" aria-pressed="${wordMastery === 'all'}">${t('全部状态')}</button>
        <button type="button" data-wmastery="todo" aria-pressed="${wordMastery === 'todo'}">${t('待学习')}</button>
        <button type="button" data-wmastery="done" aria-pressed="${wordMastery === 'done'}">${t('已认读')}</button>
      </div>
      <input id="word-search" type="search" value="${html(wordQuery)}" placeholder="${t('搜索英文或中文词义')}" aria-label="${t('搜索单词')}">
    </div>
    <div class="starter-grid">
      ${filtered.map(item => {
        const done = learnedWords.has(item.id);
        return `
          <article class="starter-card ${done ? 'is-done' : ''}">
            <div class="card-top">
              <span class="card-symbol">${html(item.word)}</span>
              <span class="card-emoji-chip" aria-hidden="true">${item.emoji}</span>
            </div>
            <div class="card-ipa">/${html(item.ipa)}/</div>
            <p class="card-desc">${html(item.meaning)}</p>
            <div class="card-actions">
              <button type="button" class="play-btn" data-word="${html(item.word)}">▶ ${t('朗读')}</button>
              <button type="button" class="done-btn" data-toggle-word="${html(item.id)}" aria-pressed="${done}">${done ? t('✓ 已认读') : t('已认读')}</button>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;

  $('word-theme-select').onchange = e => { wordTheme = e.target.value; renderWords(); };
  $('word-search').oninput = e => {
    wordQuery = e.target.value;
    const caret = e.target.selectionStart;
    renderWords();
    const input = $('word-search');
    input.focus();
    input.setSelectionRange(caret, caret);
  };
  panel.querySelectorAll('[data-tier]').forEach(btn => {
    btn.onclick = () => { wordTier = btn.dataset.tier; renderWords(); };
  });
  panel.querySelectorAll('[data-wmastery]').forEach(btn => {
    btn.onclick = () => { wordMastery = btn.dataset.wmastery; renderWords(); };
  });
  panel.querySelectorAll('[data-word]').forEach(btn => {
    btn.onclick = () => speakText(btn.dataset.word, btn);
  });
  panel.querySelectorAll('[data-toggle-word]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.toggleWord;
      if (learnedWords.has(id)) learnedWords.delete(id);
      else learnedWords.add(id);
      writeIdSet(LEARNED_WORDS_KEY, learnedWords);
      updateStats();
      renderWords();
    };
  });
}

function playSongAccompaniment(song) {
  stopSong();
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  songCtx = new AudioContext();
  songCtx.resume().catch(() => {});
  const beatMs = Math.round((60 / song.bpm) * 1000);
  let step = 0;
  const playBeat = () => {
    if (!songCtx) return;
    const freq = song.notes[step % song.notes.length];
    const osc = songCtx.createOscillator();
    const gain = songCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const now = songCtx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + beatMs / 1000 * 0.9);
    osc.connect(gain).connect(songCtx.destination);
    osc.start(now);
    osc.stop(now + beatMs / 1000);
    const beatIdx = step % 4;
    document.querySelectorAll('.beat-dots i').forEach((dot, idx) => dot.classList.toggle('on', idx === beatIdx));
    const lineIndex = Math.floor((step % (song.lines.length * 2)) / 2);
    document.querySelectorAll('.lyric-line').forEach((el, idx) => {
      el.classList.toggle('active', idx === lineIndex);
    });
    step++;
  };
  playBeat();
  songTimer = setInterval(playBeat, beatMs);
}

function renderSongs() {
  const panel = $('panel-songs');
  const song = STARTER_SONGS.find(s => s.id === activeSongId) || STARTER_SONGS[0];
  panel.innerHTML = `
    <div class="panel-header">
      <div>
        <h2>${t('7 首原创启蒙短歌')}</h2>
        <p>${t('可播放温和旋律伴奏，也可逐句点击跟读歌词；想练音准可以前往「唱歌练习」。')}</p>
      </div>
    </div>
    <div class="songs-layout">
      <div class="song-list" role="group" aria-label="${t('选择短歌')}">
        ${STARTER_SONGS.map((s, idx) => `
          <button type="button" data-song="${s.id}" aria-pressed="${s.id === song.id}">
            <span>0${idx + 1} · ${html(s.title)}</span>
            <small class="song-bpm">${s.bpm} BPM</small>
          </button>
        `).join('')}
      </div>
      <div class="song-stage">
        <div class="song-stage-head">
          <div>
            <h3>${html(song.title)}</h3>
            <p class="card-desc">${html(song.ageTip)}</p>
          </div>
          <div class="beat-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        </div>
        <div class="song-controls">
          <button type="button" class="primary" id="song-play-music">♫ ${t('播放伴奏')}</button>
          <button type="button" id="song-stop-music">■ ${t('停止伴奏')}</button>
          <button type="button" id="song-read-all">${t('朗读全曲歌词')}</button>
          <a class="text-link" href="./practice.html?mode=sing">${t('去唱歌练习哼唱 ↗')}</a>
        </div>
        <div>
          ${song.lines.map(line => `
            <div class="lyric-line">
              <div>
                <strong lang="en">${html(line.en)}</strong>
                ${locale === 'en' ? '' : `<small>${html(line.zh)}</small>`}
              </div>
              <button type="button" data-lyric="${html(line.en)}">▶ ${t('跟读这句')}</button>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
  panel.querySelectorAll('[data-song]').forEach(btn => {
    btn.onclick = () => { stopSong(); activeSongId = btn.dataset.song; renderSongs(); };
  });
  $('song-play-music').onclick = () => playSongAccompaniment(song);
  $('song-stop-music').onclick = () => stopSong();
  $('song-read-all').onclick = e => speakText(song.lines.map(l => l.en).join('. '), e.currentTarget);
  panel.querySelectorAll('[data-lyric]').forEach(btn => {
    btn.onclick = () => speakText(btn.dataset.lyric, btn);
  });
}

function markGameComplete(gameId) {
  gameStats[gameId] = (gameStats[gameId] || 0) + 1;
  try { localStorage.setItem(GAME_STATS_KEY, JSON.stringify(gameStats)); } catch { /* ignore */ }
  updateStats();
}

function sampleItems(list, count) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

function renderGames() {
  const panel = $('panel-games');
  const games = [
    ['tap-box', t('01 · 点点小盒子')],
    ['bubbles', t('02 · 泡泡游戏')],
    ['memory', t('03 · 翻牌配对')],
    ['find-letter', t('04 · 听音找字母')],
    ['pick-word', t('05 · 听音选词')],
    ['ipa-hunt', t('06 · 音标找词')],
  ];
  panel.innerHTML = `
    <div class="panel-header">
      <div>
        <h2>${t('6 款互动启蒙小游戏')}</h2>
        <p>${t('边听边玩巩固字母、单词与音标，每完成一局自动点亮徽章。')}</p>
      </div>
    </div>
    <div class="game-selector" role="group" aria-label="${t('选择游戏')}">
      ${games.map(([id, label]) => `<button type="button" data-game="${id}" aria-pressed="${id === activeGameId}">${html(label)}</button>`).join('')}
    </div>
    <div class="game-arena" id="game-arena"></div>
  `;
  panel.querySelectorAll('[data-game]').forEach(btn => {
    btn.onclick = () => { activeGameId = btn.dataset.game; renderGames(); };
  });

  const arena = $('game-arena');
  if (activeGameId === 'tap-box') {
    const items = sampleItems(STARTER_WORDS.filter(w => w.tier === 'core60'), 8);
    let opened = 0;
    arena.innerHTML = `
      <div class="game-top">
        <strong>${t('点开小盒子，听一听里面藏着什么！')}</strong>
        <div><button type="button" class="play-btn" id="game-reset">${t('换一批盒子')}</button></div>
      </div>
      <div class="game-board">
        ${items.map((w, idx) => `<button type="button" class="game-tile" data-box="${idx}"><span>?</span><small>${t('点我打开')}</small></button>`).join('')}
      </div>
      <p class="game-feedback" id="game-feedback"></p>
    `;
    arena.querySelectorAll('[data-box]').forEach(btn => {
      btn.onclick = () => {
        const w = items[Number(btn.dataset.box)];
        if (!btn.classList.contains('matched')) {
          btn.classList.add('matched');
          opened++;
          if (opened === items.length) {
            markGameComplete('tap-box');
            $('game-feedback').textContent = t('太棒了！所有盒子都打开啦！');
          } else {
            $('game-feedback').textContent = `${w.word} · ${w.meaning}`;
          }
        }
        btn.innerHTML = `<span>${w.emoji} ${html(w.word)}</span><small>${html(w.meaning)}</small>`;
        speakText(w.word);
      };
    });
    $('game-reset').onclick = renderGames;
  } else if (activeGameId === 'bubbles') {
    const pool = sampleItems(STARTER_WORDS.filter(w => w.tier === 'core60'), 6);
    let target = pool[Math.floor(Math.random() * pool.length)];
    const popped = new Set();
    const ask = () => {
      const remaining = pool.filter(w => !popped.has(w.id));
      if (!remaining.length) {
        markGameComplete('bubbles');
        $('game-feedback').textContent = t('全部泡泡都被你戳破啦！');
        return;
      }
      target = remaining[Math.floor(Math.random() * remaining.length)];
      speakText(target.word);
    };
    arena.innerHTML = `
      <div class="game-top">
        <strong>${t('听声音，点破对应的泡泡！')}</strong>
        <div>
          <button type="button" class="play-btn" id="bubble-hear">▶ ${t('再听一次')}</button>
          <button type="button" id="game-reset">${t('重新开始')}</button>
        </div>
      </div>
      <div class="game-board">
        ${pool.map(w => `<button type="button" class="game-tile bubble" data-bubble="${html(w.id)}"><span>${w.emoji}</span><strong>${html(w.word)}</strong></button>`).join('')}
      </div>
      <p class="game-feedback" id="game-feedback">${t('点击「再听一次」开始听音戳泡泡。')}</p>
    `;
    $('bubble-hear').onclick = e => speakText(target.word, e.currentTarget);
    $('game-reset').onclick = renderGames;
    arena.querySelectorAll('[data-bubble]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.bubble;
        if (popped.has(id)) return;
        if (id === target.id) {
          popped.add(id);
          btn.classList.add('matched');
          btn.textContent = '✓';
          $('game-feedback').textContent = t('答对了！{0}（{1}）', target.word, target.meaning);
          setTimeout(ask, 500);
        } else {
          btn.classList.add('wrong');
          setTimeout(() => btn.classList.remove('wrong'), 450);
          $('game-feedback').textContent = t('再仔细听一听哦！');
        }
      };
    });
  } else if (activeGameId === 'memory') {
    const pairs = sampleItems(STARTER_WORDS.filter(w => w.tier === 'core60'), 4);
    const cards = sampleItems(pairs.flatMap(w => [
      {pairId: w.id, label: w.word, speak: w.word},
      {pairId: w.id, label: `${w.emoji} ${w.meaning}`, speak: w.word},
    ]), 8);
    let first = null, matchedCount = 0;
    arena.innerHTML = `
      <div class="game-top">
        <strong>${t('翻牌配对：把英文单词和中文意思配成一对！')}</strong>
        <div><button type="button" id="game-reset">${t('换一组牌')}</button></div>
      </div>
      <div class="game-board">
        ${cards.map((c, idx) => `<button type="button" class="game-tile" data-card="${idx}">?</button>`).join('')}
      </div>
      <p class="game-feedback" id="game-feedback"></p>
    `;
    $('game-reset').onclick = renderGames;
    arena.querySelectorAll('[data-card]').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.card);
        if (btn.classList.contains('matched') || first === btn) return;
        const card = cards[idx];
        btn.textContent = card.label;
        speakText(card.speak);
        if (!first) { first = btn; return; }
        const firstCard = cards[Number(first.dataset.card)];
        if (firstCard.pairId === card.pairId) {
          first.classList.add('matched');
          btn.classList.add('matched');
          first = null;
          matchedCount++;
          if (matchedCount === pairs.length) {
            markGameComplete('memory');
            $('game-feedback').textContent = t('太厉害了！全部配对成功！');
          } else {
            $('game-feedback').textContent = t('配对成功！继续找下一对。');
          }
        } else {
          const prev = first;
          first = null;
          setTimeout(() => { prev.textContent = '?'; btn.textContent = '?'; }, 650);
          $('game-feedback').textContent = t('还差一点，再试一次！');
        }
      };
    });
  } else if (activeGameId === 'find-letter') {
    const choices = sampleItems(STARTER_LETTERS, 6);
    const target = choices[Math.floor(Math.random() * choices.length)];
    arena.innerHTML = `
      <div class="game-top">
        <strong>${t('听音找字母：听到哪个字母就点哪个！')}</strong>
        <div>
          <button type="button" class="play-btn" id="hear-letter">▶ ${t('播放字母音')}</button>
          <button type="button" id="game-reset">${t('下一题')}</button>
        </div>
      </div>
      <div class="game-board">
        ${choices.map(c => `<button type="button" class="game-tile" data-choice="${c.letter}">${c.letter}${c.letter.toLowerCase()}</button>`).join('')}
      </div>
      <p class="game-feedback" id="game-feedback">${t('点击「播放字母音」听题。')}</p>
    `;
    $('hear-letter').onclick = e => playLetter(target.letter, e.currentTarget);
    $('game-reset').onclick = renderGames;
    arena.querySelectorAll('[data-choice]').forEach(btn => {
      btn.onclick = () => {
        if (btn.dataset.choice === target.letter) {
          btn.classList.add('matched');
          markGameComplete('find-letter');
          $('game-feedback').textContent = t('答对了！就是字母 {0}（{1}）！', target.letter, target.word);
        } else {
          btn.classList.add('wrong');
          setTimeout(() => btn.classList.remove('wrong'), 450);
          $('game-feedback').textContent = t('不是这个哦，再听一遍字母发音！');
        }
      };
    });
  } else if (activeGameId === 'pick-word') {
    const choices = sampleItems(STARTER_WORDS, 4);
    const target = choices[Math.floor(Math.random() * choices.length)];
    arena.innerHTML = `
      <div class="game-top">
        <strong>${t('听音选词：听单词读音，选出正确卡片！')}</strong>
        <div>
          <button type="button" class="play-btn" id="hear-word">▶ ${t('听单词')}</button>
          <button type="button" id="game-reset">${t('下一题')}</button>
        </div>
      </div>
      <div class="game-board">
        ${choices.map(c => `<button type="button" class="game-tile" data-word-choice="${html(c.id)}"><strong>${html(c.word)}</strong><small>/${html(c.ipa)}/</small></button>`).join('')}
      </div>
      <p class="game-feedback" id="game-feedback">${t('点击「听单词」听题。')}</p>
    `;
    $('hear-word').onclick = e => speakText(target.word, e.currentTarget);
    $('game-reset').onclick = renderGames;
    arena.querySelectorAll('[data-word-choice]').forEach(btn => {
      btn.onclick = () => {
        if (btn.dataset.wordChoice === target.id) {
          btn.classList.add('matched');
          markGameComplete('pick-word');
          $('game-feedback').textContent = t('太棒了！{0} 的意思是「{1}」。', target.word, target.meaning);
        } else {
          btn.classList.add('wrong');
          setTimeout(() => btn.classList.remove('wrong'), 450);
          $('game-feedback').textContent = t('再试一次，可切换到慢速 0.7× 听清哦。');
        }
      };
    });
  } else if (activeGameId === 'ipa-hunt') {
    const targetIds = ['ae', 'sh', 'ch', 'theta', 'i', 'ei', 'ai', 'o', 'uh'];
    const targetPid = targetIds[Math.floor(Math.random() * targetIds.length)];
    const matching = STARTER_WORDS.filter(w => w.phonemes.includes(targetPid));
    const nonMatching = STARTER_WORDS.filter(w => !w.phonemes.includes(targetPid));
    const answer = matching[Math.floor(Math.random() * matching.length)];
    const distractors = sampleItems(nonMatching, 3);
    const choices = sampleItems([answer, ...distractors], 4);
    const ipa = PHONEMES[targetPid].ipa;
    arena.innerHTML = `
      <div class="game-top">
        <strong>${t('音标找词：哪个单词里含有音标 /{0}/ ？', ipa)}</strong>
        <div>
          <button type="button" class="play-btn" id="hear-target-ipa">▶ ${t('听音标 /{0}/', ipa)}</button>
          <button type="button" id="game-reset">${t('下一题')}</button>
        </div>
      </div>
      <div class="game-board">
        ${choices.map(c => `<button type="button" class="game-tile" data-hunt="${html(c.id)}"><span>${c.emoji}</span><strong>${html(c.word)}</strong><small>${html(c.meaning)}</small></button>`).join('')}
      </div>
      <p class="game-feedback" id="game-feedback">${t('先听目标音标，再找出包含这个音的单词！')}</p>
    `;
    $('hear-target-ipa').onclick = e => playPhoneme(targetPid, e.currentTarget);
    $('game-reset').onclick = renderGames;
    arena.querySelectorAll('[data-hunt]').forEach(btn => {
      btn.onclick = () => {
        const picked = choices.find(c => c.id === btn.dataset.hunt);
        speakText(picked.word);
        if (picked.phonemes.includes(targetPid)) {
          btn.classList.add('matched');
          markGameComplete('ipa-hunt');
          $('game-feedback').textContent = t('找对啦！{0} / {1} / 含有 /{2}/。', picked.word, picked.ipa, ipa);
        } else {
          btn.classList.add('wrong');
          setTimeout(() => btn.classList.remove('wrong'), 450);
          $('game-feedback').textContent = t('{0}（/{1}/）不含这个音标，再找找看！', picked.word, picked.ipa);
        }
      };
    });
  }
}

const renderers = {
  letters: renderLetters,
  phonemes: renderPhonemes,
  phonics: renderPhonics,
  words: renderWords,
  songs: renderSongs,
  games: renderGames,
  training: () => renderTraining($('panel-training'), {playPhoneme, speakText, onMasteryChange: updateStats}),
};

function selectTab(tab, focusTab = false) {
  stopPlayback();
  stopSong();
  activeTab = tab;
  document.querySelectorAll('.starter-tabs button').forEach(btn => {
    const selected = btn.dataset.tab === tab;
    btn.setAttribute('aria-selected', String(selected));
    btn.tabIndex = selected ? 0 : -1;
    if (selected && focusTab) btn.focus();
    const panel = $('panel-' + btn.dataset.tab);
    panel.hidden = !selected;
  });
  renderers[tab]();
}

const tabButtons = [...document.querySelectorAll('.starter-tabs button')];
tabButtons.forEach((btn, idx) => {
  btn.onclick = () => selectTab(btn.dataset.tab);
  btn.onkeydown = e => {
    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + 1) % tabButtons.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + tabButtons.length) % tabButtons.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabButtons.length - 1;
    if (next >= 0) {
      e.preventDefault();
      selectTab(tabButtons[next].dataset.tab, true);
    }
  };
});

window.addEventListener('keydown', e => {
  if (e.key === '/' && activeTab === 'words' && document.activeElement?.tagName !== 'INPUT') {
    e.preventDefault();
    $('word-search')?.focus();
  }
});

window.addEventListener('pagehide', () => { stopPlayback(); stopSong(); });

syncPrefsUI();
updateStats();
selectTab(activeTab);

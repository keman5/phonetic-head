import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {t, locale} from '../lib/i18n.js';
import {LESSON_SERIES, LESSONS} from '../lib/curriculum.js';
import {PHONEMES} from '../lib/phonemes.js';
import {SCENES, CHAPTERS, readProgress} from '../lib/journey.js';
import {getStudyPlan, readStudyPlan, recordCompletion, localDateKey} from '../lib/study-plan.js';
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
} from '../lib/age-routes.js';
import {STARTER_WORDS} from '../lib/starter-data.js';
import {
  buildUnitsForAge,
  buildQuestSteps,
  readCompletedQuests,
  markQuestCompleted,
} from '../lib/quest-engine.js';
import {playPhonemeAudio, playLetterAudio, speakWord, stopAudio} from '../shared/audio.js';

const OFFSETS = [0, -26, 0, 26];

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

function dockLabelFor(key) {
  const found = DOCK_CHIPS.find(([k]) => k === key);
  if (found) return found[1];
  if (key.startsWith('ipa:') && PHONEMES[key.slice(4)]) {
    const p = PHONEMES[key.slice(4)];
    return `/${p.ipa}/ ${p.word}`;
  }
  if (key.startsWith('letter:')) return key.slice(7);
  if (key.startsWith('lesson:') && LESSONS[key.slice(7)]) return LESSONS[key.slice(7)].text;
  return key;
}

export default function Home() {
  const [prefs, setPrefs] = useState(() => readStarterPrefs());
  const [progress, setProgress] = useState(() => readProgress());
  const [plan, setPlan] = useState(() => getStudyPlan(readProgress()));
  const [study, setStudy] = useState(() => readStudyPlan());
  const [completedQuests, setCompletedQuests] = useState(() => readCompletedQuests());
  const [selectedAgeId, setSelectedAgeId] = useState(() => readAgeTrackId());
  const [dockSound, setDockSound] = useState('ipa:i');
  const [dockView, setDockView] = useState('cutaway');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState(() => {
    const d = new Date();
    d.setDate(1);
    d.setHours(12, 0, 0, 0);
    return d;
  });
  const [checklistTick, setChecklistTick] = useState(0);
  const [quest, setQuest] = useState(null);

  const frameRef = useRef(null);
  const hostRef = useRef(null);
  const slotRef = useRef(null);
  const questBodyRef = useRef(null);
  const pending3dRef = useRef(null);
  const questRunRef = useRef(0);
  const stepPlayedRef = useRef('');

  // Legacy ?lesson= deep links jump straight into the classroom.
  useEffect(() => {
    const legacy = new URLSearchParams(location.search).get('lesson');
    if (LESSONS[legacy]) location.replace('./learn.html?course=' + LESSONS[legacy].seriesId);
  }, []);

  useEffect(() => {
    const onPrefs = e => setPrefs(e.detail);
    window.addEventListener('app-prefs-changed', onPrefs);
    return () => window.removeEventListener('app-prefs-changed', onPrefs);
  }, []);

  const current = LESSON_SERIES.find(s => progress[s.id] && progress[s.id].done.length < 7);
  const todaySeries = LESSON_SERIES.find(
    s => s.id === (current?.id || plan.newCourseId || plan.reviewCourseIds[0]),
  ) || LESSON_SERIES[0];
  const sentence = LESSONS[todaySeries.lessonIds[3]];

  const refreshDailyPanel = useCallback(() => {
    const nextProgress = readProgress();
    setProgress(nextProgress);
    setPlan(getStudyPlan(nextProgress));
    setStudy(readStudyPlan());
  }, []);

  // --- Layer-0 live 3D dock -------------------------------------------------
  const player3d = useCallback(() => {
    try { return frameRef.current?.contentWindow?.teachingPlayer || null; }
    catch { return null; }
  }, []);

  const trigger3dSound = useCallback((key, {slow = false, autoPlay = true} = {}) => {
    setDockSound(key);
    const p = player3d();
    if (p?.ready) {
      p.selectSound(key);
      if (autoPlay) p.play(slow, slow ? 0.55 : 1);
    } else {
      pending3dRef.current = {key, slow, autoPlay};
    }
  }, [player3d]);

  const onFrameLoad = useCallback(() => {
    const win = frameRef.current?.contentWindow;
    const onReady = () => {
      if (pending3dRef.current) {
        const job = pending3dRef.current;
        pending3dRef.current = null;
        trigger3dSound(job.key, job);
      }
    };
    try {
      if (player3d()?.ready) onReady();
      else win?.addEventListener('teaching-model-ready', onReady, {once: true});
    } catch { /* An aborted iframe navigation can become a cross-origin error page. */ }
  }, [player3d, trigger3dSound]);

  const setViewMode = useCallback(mode => {
    player3d()?.setViewMode(mode);
    setDockView(mode);
  }, [player3d]);

  // --- Quest 3D slot syncing ------------------------------------------------
  const questStep = quest ? quest.steps[quest.index] : null;
  const show3dSlot = !!quest && quest.phase !== 'finished' && questStep?.kind === 'observe3d';

  const syncHostToSlot = useCallback(() => {
    const host = hostRef.current, slot = slotRef.current;
    if (!host || !slot || slot.hidden) return;
    const r = slot.getBoundingClientRect();
    document.body.classList.add('quest-3d-active');
    Object.assign(host.style, {
      position: 'fixed',
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
      zIndex: '96',
      margin: '0',
    });
  }, []);

  const return3dToDock = useCallback(() => {
    document.body.classList.remove('quest-3d-active');
    hostRef.current?.removeAttribute('style');
  }, []);

  useEffect(() => {
    if (show3dSlot) {
      syncHostToSlot();
      const raf = requestAnimationFrame(syncHostToSlot);
      return () => cancelAnimationFrame(raf);
    }
    return3dToDock();
  }, [show3dSlot, quest?.index, syncHostToSlot, return3dToDock]);

  useEffect(() => {
    if (!quest) return undefined;
    window.addEventListener('resize', syncHostToSlot);
    const body = questBodyRef.current;
    body?.addEventListener('scroll', syncHostToSlot);
    return () => {
      window.removeEventListener('resize', syncHostToSlot);
      body?.removeEventListener('scroll', syncHostToSlot);
    };
  }, [quest, syncHostToSlot]);

  const closeQuest = useCallback(() => {
    stopAudio();
    player3d()?.pause();
    return3dToDock();
    document.body.style.overflow = '';
    setQuest(null);
  }, [player3d, return3dToDock]);

  useEffect(() => {
    if (!quest) return undefined;
    const onKey = e => { if (e.key === 'Escape') closeQuest(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quest, closeQuest]);

  const openQuest = useCallback(node => {
    const steps = buildQuestSteps(node);
    questRunRef.current += 1;
    stepPlayedRef.current = '';
    document.body.style.overflow = 'hidden';
    setQuest({
      node, steps, index: 0, combo: 0, correctCount: 0,
      phase: 'answering', selected: null, assembled: [],
      matched: new Set(), leftPick: null, rightPick: null, wrongPair: null,
      feedback: '', footerState: 'neutral',
    });
  }, []);

  // Auto-play each step's prompt once, mirroring renderQuestStep().
  useEffect(() => {
    if (!quest || quest.phase === 'finished') return;
    const key = `${questRunRef.current}:${quest.index}`;
    if (stepPlayedRef.current === key) return;
    stepPlayedRef.current = key;
    const step = quest.steps[quest.index];
    if (step.kind === 'observe3d') trigger3dSound(step.soundKey, {slow: false, autoPlay: true});
    else if (step.kind === 'listen_letter') playLetterAudio(step.letter, prefs);
    else if (step.kind === 'listen_word') speakWord(step.word, prefs);
    else if (step.kind === 'word_blocks') speakWord(step.targetWord, prefs);
    else if (step.kind === 'ipa_radar') playPhonemeAudio(step.phonemeId, prefs);
    // prefs intentionally read at step entry only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quest?.index, quest?.phase === 'finished', trigger3dSound]);

  const finishQuestCelebration = useCallback(state => {
    return3dToDock();
    const {node} = state;
    setCompletedQuests(markQuestCompleted(node.id));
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
    refreshDailyPanel();
    setQuest({
      ...state, phase: 'finished', footerState: 'correct',
      feedback: t('✓ 今日学习打卡已自动记录！'),
    });
  }, [return3dToDock, refreshDailyPanel, todaySeries.id]);

  const advanceQuest = useCallback(state => {
    if (state.index + 1 < state.steps.length) {
      setQuest({
        ...state, index: state.index + 1, phase: 'answering', selected: null,
        assembled: [], matched: new Set(), leftPick: null, rightPick: null,
        wrongPair: null, feedback: '', footerState: 'neutral',
      });
    } else {
      finishQuestCelebration(state);
    }
  }, [finishQuestCelebration]);

  const onQuestAction = () => {
    if (!quest) return;
    const {steps, index, phase} = quest;
    const step = steps[index];
    if (phase === 'finished') { closeQuest(); return; }
    if (step.kind === 'observe3d') {
      advanceQuest({...quest, combo: quest.combo + 1, correctCount: quest.correctCount + 1});
      return;
    }
    if (phase === 'answering') {
      let ok = false;
      let rightHint = '';
      if (step.kind === 'listen_letter' || step.kind === 'listen_word' || step.kind === 'ipa_radar') {
        ok = quest.selected === step.answer;
        const ansOpt = step.options.find(o => o.id === step.answer);
        rightHint = ansOpt ? ansOpt.main : step.answer;
      } else if (step.kind === 'word_blocks') {
        const built = quest.assembled.map(x => x.ch).join('');
        ok = built.toLowerCase() === step.answer.toLowerCase();
        rightHint = step.targetWord;
      }
      playChime(ok);
      setQuest({
        ...quest,
        phase: 'checked',
        combo: ok ? quest.combo + 1 : 0,
        correctCount: ok ? quest.correctCount + 1 : quest.correctCount,
        footerState: ok ? 'correct' : 'wrong',
        feedback: ok ? t('✓ 太棒了！回答正确！') : t('正确答案：{0}', rightHint),
      });
      return;
    }
    if (phase === 'checked') advanceQuest(quest);
  };

  const tryPair = (leftId, rightId) => {
    if (!leftId || !rightId) return;
    const step = questStep;
    if (leftId === rightId) {
      const matched = new Set(quest.matched);
      matched.add(leftId);
      playChime(true);
      const allDone = matched.size === step.left.length;
      setQuest({
        ...quest, matched, leftPick: null, rightPick: null,
        ...(allDone ? {
          phase: 'checked', combo: quest.combo + 1, correctCount: quest.correctCount + 1,
          footerState: 'correct', feedback: t('✓ 配对全部正确！反应超快！'),
        } : {}),
      });
    } else {
      playChime(false);
      setQuest({...quest, leftPick: null, rightPick: null, wrongPair: [leftId, rightId]});
      setTimeout(() => {
        setQuest(prev => (prev ? {...prev, wrongPair: null} : prev));
      }, 420);
    }
  };

  // --- Derived page data ------------------------------------------------------
  const route = getAgeRoute(selectedAgeId);
  const units = useMemo(() => buildUnitsForAge(route.id), [route.id]);
  const allNodes = units.flatMap(u => u.nodes);
  const firstUnfinished = allNodes.find(n => !completedQuests.has(n.id)) || allNodes[0];

  const checked = useMemo(
    () => new Set(readDailyChecklist(plan.date, route.id)),
    // checklistTick forces a re-read after toggling.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plan.date, route.id, checklistTick],
  );
  const doneCount = route.todayTasks.filter(item => checked.has(item.id)).length;

  const dailyTasks = [];
  if (!plan.allComplete) {
    dailyTasks.push({series: todaySeries, label: t('今日推荐 3D 剧场'), description: sentence.text, hash: ''});
  }
  for (const id of plan.reviewCourseIds.slice(0, 2)) {
    dailyTasks.push({
      series: LESSON_SERIES.find(s => s.id === id),
      label: t('复习一下，更容易记住'),
      description: t('听完整句，再自己说一遍。'),
      hash: '#step-5',
    });
  }
  if (plan.allComplete && !plan.reviewCourseIds.length) {
    dailyTasks.push({
      series: todaySeries, label: t('全部基础课已学完'),
      description: t('今天自由选择一课，再说得自然一点。'), hash: '#step-5',
    });
  }

  const courseCards = LESSON_SERIES.map((series, index) => ({series, index}))
    .filter(({series}) => {
      const count = progress[series.id]?.done.length || 0;
      if (filter === 'new' && count === 7) return false;
      if (filter === 'done' && count !== 7) return false;
      const q = query.trim().toLowerCase();
      if (q && !`${series.title} ${SCENES[series.id].place} ${LESSONS[series.lessonIds[3]].text}`.toLowerCase().includes(q)) return false;
      return true;
    });

  const calendarCells = useMemo(() => {
    const cells = [];
    const offset = (month.getDay() + 6) % 7;
    for (let i = 0; i < offset; i++) cells.push(null);
    const last = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    for (let day = 1; day <= last; day++) {
      const date = new Date(month.getFullYear(), month.getMonth(), day, 12);
      const key = localDateKey(date);
      cells.push({day, key, done: study.days[key]?.length > 0});
    }
    return cells;
  }, [month, study]);

  const shiftMonth = delta => setMonth(prev => {
    const next = new Date(prev);
    next.setMonth(next.getMonth() + delta);
    return next;
  });

  // --- Quest step rendering ---------------------------------------------------
  const renderQuestStep = () => {
    if (!quest) return null;
    if (quest.phase === 'finished') {
      const {node, steps, correctCount} = quest;
      const accuracy = Math.round((Math.max(1, correctCount) / steps.length) * 100);
      return (
        <div className="quest-celebration">
          <div className="celebration-trophy" aria-hidden="true">🏆</div>
          <div className="celebration-stats">
            <div className="cel-stat"><span>{t('获得经验')}</span><b>+20 XP</b></div>
            <div className="cel-stat"><span>{t('本关准确率')}</span><b>{accuracy}%</b></div>
            <div className="cel-stat">
              <span>{t('解锁词汇/音标')}</span>
              <b>+{(node.words?.length || 0) + (node.phonemes?.length || 0)}</b>
            </div>
          </div>
          {node.courseId && (
            <a className="secondary-action" href={`./learn.html?course=${node.courseId}`}>
              {t('进入本关完整 3D 情景剧场 ↗')}
            </a>
          )}
        </div>
      );
    }
    const step = questStep;
    if (step.kind === 'observe3d') {
      return (
        <div className="quest-3d-caption">
          <div className="quest-target-badge">
            <strong>{step.symbol}</strong>
            {step.exampleWord && <span>{step.exampleWord}{step.exampleMeaning && ` · ${step.exampleMeaning}`}</span>}
          </div>
          {step.tip && <p>{step.tip}</p>}
          <div className="quest-3d-mini-btns">
            <button type="button" id="q3d-normal"
              onClick={() => trigger3dSound(step.soundKey, {slow: false, autoPlay: true})}>
              ▶ {t('1× 正常示范')}
            </button>
            <button type="button" id="q3d-slow"
              onClick={() => { setViewMode('cutaway'); trigger3dSound(step.soundKey, {slow: true, autoPlay: true}); }}>
              🐢 {t('0.55× 慢放看舌头')}
            </button>
            <button type="button" id="q3d-front" onClick={() => setViewMode('front')}>
              {t('正面看嘴唇')}
            </button>
            <button type="button" id="q3d-cutaway" onClick={() => setViewMode('cutaway')}>
              {t('剖面看舌位')}
            </button>
          </div>
          {step.guides.map(({id, ipa, guide}, index) => (
            <details className="quest-phoneme-guide" key={id} open={index === 0}>
              <summary>{t('发音详解（英式）')} /{ipa}/</summary>
              <dl>
                {guide.sections.map(({label, text}) => (
                  <div key={label}><dt>{label}</dt><dd>{text}</dd></div>
                ))}
              </dl>
            </details>
          ))}
        </div>
      );
    }
    if (step.kind === 'listen_letter' || step.kind === 'listen_word') {
      const playPrompt = (slow = false) => step.kind === 'listen_letter'
        ? playLetterAudio(step.letter, prefs)
        : speakWord(step.word, slow ? {...prefs, speed: 'slow'} : prefs);
      return (
        <>
          <div className="quest-speaker-row">
            <button type="button" className="quest-speaker-big" id="q-speaker"
              onClick={() => playPrompt(false)}>🔊 {t('点击听发音')}</button>
            <button type="button" className="quest-speaker-slow" id="q-speaker-slow"
              onClick={() => playPrompt(true)}>🐢 {t('慢速')}</button>
          </div>
          <div className="quest-options-grid">
            {step.options.map(opt => (
              <button key={opt.id} type="button" className="quest-option-card" data-opt={opt.id}
                aria-pressed={quest.selected === opt.id}
                onClick={() => {
                  if (quest.phase !== 'answering') return;
                  setQuest({...quest, selected: opt.id});
                }}>
                <strong>{opt.main}</strong>
                <small>{opt.sub}</small>
              </button>
            ))}
          </div>
        </>
      );
    }
    if (step.kind === 'word_blocks') {
      const usedIndices = new Set(quest.assembled.map(x => x.idx));
      return (
        <>
          <div className="quest-word-Meaning">
            <button type="button" className="quest-speaker-slow" id="q-block-hear"
              onClick={() => speakWord(step.targetWord, prefs)}>🔊 {step.meaning}</button>
          </div>
          <div className="quest-answer-tray" id="q-tray">
            {quest.assembled.length
              ? quest.assembled.map((item, pos) => (
                <button key={pos} type="button" className="quest-tile in-tray" data-remove={pos}
                  onClick={() => {
                    if (quest.phase !== 'answering') return;
                    setQuest({...quest, assembled: quest.assembled.filter((_, i) => i !== pos)});
                  }}>{item.ch}</button>
              ))
              : <span className="tray-placeholder">{t('点击下方字母积木拼出单词')}</span>}
          </div>
          <div className="quest-tile-bank">
            {step.tiles.map((ch, idx) => (
              <button key={idx} type="button" className="quest-tile" data-tile-idx={idx}
                disabled={usedIndices.has(idx)}
                onClick={() => {
                  if (quest.phase !== 'answering') return;
                  setQuest({...quest, assembled: [...quest.assembled, {idx, ch: step.tiles[idx]}]});
                }}>{ch}</button>
            ))}
          </div>
        </>
      );
    }
    if (step.kind === 'pair_match') {
      const pairClass = (id, pick) => [
        'quest-pair-btn',
        quest.matched.has(id) ? 'is-matched' : '',
        quest.wrongPair?.includes(id) ? 'is-wrong' : '',
      ].join(' ').trim();
      return (
        <div className="quest-pair-columns">
          <div className="pair-col" id="pair-left">
            {step.left.map(item => (
              <button key={item.id} type="button" className={pairClass(item.id)}
                data-left={item.id} disabled={quest.matched.has(item.id)}
                aria-pressed={quest.leftPick === item.id}
                onClick={() => {
                  speakWord(item.speak, prefs);
                  setQuest({...quest, leftPick: item.id});
                  tryPair(item.id, quest.rightPick);
                }}>{item.text}</button>
            ))}
          </div>
          <div className="pair-col" id="pair-right">
            {step.right.map(item => (
              <button key={item.id} type="button" className={pairClass(item.id)}
                data-right={item.id} disabled={quest.matched.has(item.id)}
                aria-pressed={quest.rightPick === item.id}
                onClick={() => {
                  setQuest({...quest, rightPick: item.id});
                  tryPair(quest.leftPick, item.id);
                }}>{item.text}</button>
            ))}
          </div>
        </div>
      );
    }
    if (step.kind === 'ipa_radar') {
      return (
        <>
          <div className="quest-speaker-row">
            <button type="button" className="quest-speaker-big" id="q-ipa-play"
              onClick={() => playPhonemeAudio(step.phonemeId, prefs)}>
              ▶ /{step.ipa}/ {t('听目标音标')}
            </button>
          </div>
          <div className="quest-options-grid">
            {step.options.map(opt => (
              <button key={opt.id} type="button" className="quest-option-card"
                data-opt={opt.id} data-word={opt.word}
                aria-pressed={quest.selected === opt.id}
                onClick={() => {
                  if (quest.phase !== 'answering') return;
                  speakWord(opt.word, prefs);
                  setQuest({...quest, selected: opt.id});
                }}>
                <strong>{opt.main}</strong>
                <small>{opt.sub}</small>
              </button>
            ))}
          </div>
        </>
      );
    }
    return null;
  };

  const questAction = (() => {
    if (!quest) return {label: t('检查答案'), disabled: false};
    if (quest.phase === 'finished') return {label: t('收下奖励，返回地图 →'), disabled: false};
    if (questStep.kind === 'observe3d') return {label: t('我看清并跟读啦 →'), disabled: false};
    if (quest.phase === 'checked') {
      return {
        label: quest.index + 1 < quest.steps.length ? t('继续 →') : t('完成闯关 →'),
        disabled: false,
      };
    }
    if (questStep.kind === 'pair_match') return {label: t('完成全部配对后继续'), disabled: true};
    const ready = questStep.kind === 'word_blocks'
      ? quest.assembled.length > 0
      : quest.selected !== null;
    return {label: t('检查答案'), disabled: !ready};
  })();

  return (
    <>
      <main className="home app-home">
        <section id="age-roadmap" className="track-header-card" aria-labelledby="roadmap-title">
          <div className="track-header-top">
            <div>
              <p className="eyebrow">{t('按年龄智能匹配闯关树')}</p>
              <h1 id="roadmap-title">{t('我的英语闯关路径')}</h1>
              <p id="roadmap-daily-meta" className="track-sub">
                {t('推荐每天 {0} 分钟 · {1}', route.dailyMinutes, route.summary)}
              </p>
            </div>
            <div className="track-cta-group">
              <a id="continue" className="primary tactile-btn"
                href={'./learn.html?course=' + todaySeries.id + (plan.allComplete ? '#step-5' : '')}>
                {current
                  ? t('继续：') + CHAPTERS[progress[current.id].step] + ' →'
                  : plan.allComplete ? t('开始今天的复习 →') : t('开始今天的小课 →')}
              </a>
            </div>
          </div>
          <div id="age-pills" className="filter-pills age-pills" role="group" aria-label={t('选择孩子年龄段')}>
            {AGE_ROUTES.map(item => (
              <button key={item.id} type="button" aria-pressed={item.id === route.id}
                onClick={() => { setSelectedAgeId(item.id); writeAgeTrackId(item.id); }}>
                {item.label}
              </button>
            ))}
          </div>
        </section>

        <div className="duolingo-workspace">
          <div className="skill-path-column">
            <div id="unit-path" className="unit-path" aria-label={t('单元闯关地图')}>
              {units.map(unit => {
                const unitDone = unit.nodes.filter(n => completedQuests.has(n.id)).length;
                return (
                  <section key={unit.unitIndex} className="duo-unit"
                    style={{'--unit-color': unit.color}}>
                    <header className="duo-unit-banner">
                      <div className="duo-unit-top">
                        <div className="duo-unit-heading">
                          <h3 title={unit.title}>{unit.title}</h3>
                          <span className="duo-unit-kicker">{unitDone}/{unit.nodes.length}</span>
                        </div>
                        <a className="duo-unit-guide-btn"
                          href={`./starter.html?tab=${route.id === '2-3' ? 'songs' : route.id === '4-5' ? 'letters' : 'phonemes'}`}>
                          {t('词库速查 ↗')}
                        </a>
                      </div>
                      <p title={unit.detail}>{unit.detail}</p>
                    </header>
                    <div className="duo-stepping-stones">
                      {unit.nodes.map((node, idx) => {
                        const done = completedQuests.has(node.id);
                        const isNext = node.id === firstUnfinished.id;
                        const offset = OFFSETS[idx % OFFSETS.length];
                        const compactIcon = [...node.icon].length >= 4;
                        return (
                          <div key={node.id}
                            className={`duo-node-row ${offset > 0 ? 'is-shifted-right' : ''}`}
                            style={{'--node-offset': `${offset}px`}}>
                            {isNext && (
                              <div className="duo-start-callout" aria-hidden="true">{t('开始 START')}</div>
                            )}
                            <button type="button"
                              className={`duo-node-btn ${done ? 'is-done' : ''} ${isNext ? 'is-current' : ''} ${node.type === 'boss' ? 'is-boss' : ''}`}
                              data-quest-id={node.id}
                              aria-label={`${node.label} ${done ? t('已通关') : t('点击开始闯关')}`}
                              onMouseEnter={() => { if (node.sound) setDockSound(node.sound); }}
                              onClick={() => openQuest(node)}>
                              <span className={`duo-node-icon ${compactIcon && !done ? 'is-text-icon' : ''}`}
                                aria-hidden="true">{done ? '✓' : node.icon}</span>
                            </button>
                            <span className="duo-node-caption">{node.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>

            <section className="age-route-card" id="age-route-card" aria-label={t('今日三件任务')}>
              <div className="roadmap-top-row">
                <div className="roadmap-badge">
                  {route.label} · {route.subtitle} · {t('每天 {0} 分钟', route.dailyMinutes)}
                </div>
                <span className="roadmap-progress-pill">{t('今日完成')} {doneCount} / 3</span>
              </div>
              <p className="roadmap-split">{route.timeSplit}</p>
              <div className="roadmap-meter" aria-hidden="true">
                <i style={{width: `${Math.round((doneCount / 3) * 100)}%`}}></i>
              </div>
              <h3>{t('今天的 3 件任务')}</h3>
              <div className="roadmap-checklist">
                {route.todayTasks.map(item => (
                  <div key={item.id}
                    className={`roadmap-task-row ${checked.has(item.id) ? 'is-checked' : ''}`}>
                    <label>
                      <input type="checkbox" data-task-id={item.id}
                        checked={checked.has(item.id)}
                        onChange={e => {
                          toggleDailyTask(plan.date, route.id, item.id, e.target.checked);
                          setChecklistTick(tick => tick + 1);
                        }} />
                      <span>{item.label}</span>
                    </label>
                    <a href={item.href}>{t('去练习 ↗')}</a>
                  </div>
                ))}
              </div>
              <p className="roadmap-milestone">
                <strong>{t('阶段检验标准')}：</strong>{route.milestone}
              </p>
            </section>

            <section className="course-section" id="courses">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">{t('3D 情景微剧场')}</p>
                  <h2>{t('从声音到整句（10 课跟读）')}</h2>
                </div>
                <span id="overall">{plan.completedCount} / {plan.totalCourses}{t(' 课已完成')}</span>
              </div>
              <div className="library-tools">
                <div className="filter-pills" role="group" aria-label={t('课程筛选')}>
                  <button type="button" data-filter="all" aria-pressed={filter === 'all'}
                    onClick={() => setFilter('all')}>{t('全部课程')}</button>
                  <button type="button" data-filter="new" aria-pressed={filter === 'new'}
                    onClick={() => setFilter('new')}>{t('待学习')}</button>
                  <button type="button" data-filter="done" aria-pressed={filter === 'done'}
                    onClick={() => setFilter('done')}>{t('已完成')}</button>
                </div>
                <label className="course-search">
                  <span>{t('查找课程')}</span>
                  <input id="course-search" type="search" placeholder={t('动物、单词或主题')}
                    autoComplete="off" value={query} onChange={e => setQuery(e.target.value)} />
                </label>
              </div>
              <p id="search-empty" hidden={courseCards.length > 0} role="status">
                {t('还没有符合条件的课程，试试其他关键词。')}
              </p>
              <div id="course-grid" className="course-grid">
                {courseCards.map(({series, index}) => {
                  const count = progress[series.id]?.done.length || 0;
                  return (
                    <a key={series.id} className="course-card" href={'./learn.html?course=' + series.id}>
                      <div className={`card-art art-${series.id}`}>
                        <span className="card-letter" aria-hidden="true">
                          {series.letter}{series.letter.toLowerCase()}
                        </span>
                        <span className="card-object" aria-hidden="true">{SCENES[series.id].icon}</span>
                        <small>{t('课次')} {String(index + 1).padStart(2, '0')}</small>
                      </div>
                      <div className="card-body">
                        <span className="eyebrow">
                          /{series.soundIpa}/ · {LESSONS[series.lessonIds[1]].text}
                        </span>
                        <h3>{SCENES[series.id].place}</h3>
                        <p lang="en">{LESSONS[series.lessonIds[3]].text}</p>
                        <progress max="7" value={count}
                          aria-label={t('{0}学习进度', series.title)}></progress>
                        <div className="card-meta">
                          <span>
                            {count === 7 ? t('已完成 · 可以复习')
                              : count ? t('{0} / 7 个任务', count)
                              : t('5–8 分钟 · 7 个任务')}
                          </span>
                          <b>{count === 7 ? t('再练一次') : count ? t('继续学习') : t('开始学习')} ↗</b>
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="studio-side-rail" aria-label={t('实时三维口型与每日打卡')}>
            <section className="live-3d-card" id="home-3d-dock">
              <div className="live-3d-header">
                <div>
                  <span className="live-dot"></span>
                  <strong>{t('3D 口型透视台')}</strong>
                  <small id="dock-sound-label">{dockLabelFor(dockSound)}</small>
                </div>
                <div className="live-3d-views">
                  <button type="button" id="dock-view-cutaway" aria-pressed={dockView === 'cutaway'}
                    onClick={() => setViewMode('cutaway')}>{t('剖面看舌位')}</button>
                  <button type="button" id="dock-view-front" aria-pressed={dockView === 'front'}
                    onClick={() => setViewMode('front')}>{t('正面看嘴型')}</button>
                </div>
              </div>
              <div id="home-3d-host" className="live-3d-stage-wrap" ref={hostRef}>
                <iframe id="home-3d-frame" title={t('实时三维发音口型模型')} allow="autoplay"
                  ref={frameRef} onLoad={onFrameLoad}
                  src={`./lab.html?embed=1&ui-lang=${encodeURIComponent(locale)}`}></iframe>
              </div>
              <div className="live-3d-chips" id="dock-sound-chips" role="group"
                aria-label={t('一键试看发音口型')}>
                {DOCK_CHIPS.map(([key, label]) => (
                  <button key={key} type="button" data-sound={key}
                    aria-pressed={dockSound === key}
                    onClick={() => trigger3dSound(key, {slow: false, autoPlay: true})}>
                    {label}
                  </button>
                ))}
              </div>
              <div className="live-3d-controls">
                <button type="button" id="dock-play-normal" className="primary tactile-btn"
                  onClick={() => trigger3dSound(dockSound, {slow: false, autoPlay: true})}>
                  {t('▶ 示范发音')}
                </button>
                <button type="button" id="dock-play-slow" className="secondary-action"
                  onClick={() => {
                    setViewMode('cutaway');
                    trigger3dSound(dockSound, {slow: true, autoPlay: true});
                  }}>
                  {t('0.55× 慢放看舌头')}
                </button>
                <a className="dock-expand-link" href="./lab.html" title={t('全屏打开 3D 口型台')}>
                  {t('全屏 ↗')}
                </a>
              </div>
            </section>

            <section id="daily-path" className="daily-side-card" aria-labelledby="daily-title">
              <div className="daily-side-head">
                <div>
                  <p id="today-date" className="eyebrow">
                    {new Date().toLocaleDateString(locale, {month: 'long', day: 'numeric', weekday: 'long'})}
                  </p>
                  <h2 id="daily-title">{t('每日打卡')}</h2>
                </div>
                <strong id="streak" className="streak-badge">{plan.streak}{t(' 天')}</strong>
              </div>
              <p id="checkin-state" className="checkin-note">
                {plan.checkedIn ? t('今天已完成学习 ✓') : t('完成任意一关或情景课，即可点亮今日打卡')}
              </p>
              <div id="daily-tasks" className="compact-daily-tasks">
                {dailyTasks.map((task, i) => (
                  <a key={i} className="daily-task"
                    href={'./learn.html?course=' + task.series.id + task.hash}>
                    <span className="daily-icon" aria-hidden="true">{SCENES[task.series.id].icon}</span>
                    <div>
                      <small>{task.label}</small>
                      <h3>{SCENES[task.series.id].place}</h3>
                      <p>{task.description}</p>
                    </div>
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
              <details className="compact-calendar">
                <summary>{t('查看学习日历')}</summary>
                <div className="calendar-navigation">
                  <button id="calendar-prev" type="button" aria-label={t('上个月')}
                    onClick={() => shiftMonth(-1)}>‹</button>
                  <b id="calendar-month">
                    {month.toLocaleDateString(locale, {year: 'numeric', month: 'long'})}
                  </b>
                  <button id="calendar-next" type="button" aria-label={t('下个月')}
                    onClick={() => shiftMonth(1)}>›</button>
                </div>
                <div className="calendar-week" aria-hidden="true">
                  <span>{t('一')}</span><span>{t('二')}</span><span>{t('三')}</span>
                  <span>{t('四')}</span><span>{t('五')}</span><span>{t('六')}</span>
                  <span>{t('日')}</span>
                </div>
                <div id="calendar-days" className="calendar-days">
                  {calendarCells.map((cell, i) => cell === null
                    ? <span key={`blank-${i}`}></span>
                    : (
                      <span key={cell.key} className="calendar-day"
                        data-done={cell.done ? 'true' : undefined}
                        aria-current={cell.key === plan.date ? 'date' : undefined}
                        aria-label={cell.key + (cell.done ? t(' 已学习') : t(' 未记录学习'))}
                        title={cell.key + (cell.done ? t(' 已学习') : t(' 未记录学习'))}>
                        {cell.day}
                      </span>
                    ))}
                </div>
              </details>
            </section>
          </aside>
        </div>
      </main>

      <div id="quest-modal" className="quest-modal" role="dialog" aria-modal="true"
        aria-labelledby="quest-prompt" hidden={!quest}>
        <div className="quest-shell">
          <header className="quest-topbar">
            <button type="button" id="quest-close" className="quest-close-btn"
              aria-label={t('退出闯关')} onClick={closeQuest}>✕</button>
            <div className="quest-progress-track" aria-hidden="true">
              <i id="quest-progress-fill"
                style={{
                  width: quest
                    ? `${quest.phase === 'finished' ? 100 : Math.round((quest.index / quest.steps.length) * 100)}%`
                    : '0%',
                }}></i>
            </div>
            <span id="quest-combo" className="quest-combo-pill">🔥 {quest?.combo || 0}</span>
          </header>
          <div className="quest-body" ref={questBodyRef}>
            <p id="quest-unit-tag" className="eyebrow">
              {quest && `UNIT 0${quest.node.unitIndex} · ${quest.node.label} (${quest.index + 1}/${quest.steps.length})`}
            </p>
            <h2 id="quest-prompt" className="quest-prompt">
              {quest && (quest.phase === 'finished' ? t('闯关成功！太棒了！') : questStep.prompt)}
            </h2>
            <div id="quest-3d-slot" className="quest-3d-slot" hidden={!show3dSlot} ref={slotRef}></div>
            <div id="quest-interactive" className="quest-interactive">{renderQuestStep()}</div>
          </div>
          <footer id="quest-footer" className="quest-footer"
            data-state={quest?.footerState || 'neutral'}>
            <div id="quest-feedback" className="quest-feedback">{quest?.feedback || ''}</div>
            <button type="button" id="quest-action" className="primary tactile-btn quest-action-btn"
              disabled={questAction.disabled} onClick={onQuestAction}>
              {questAction.label}
            </button>
          </footer>
        </div>
      </div>

      <footer className="school-footer">
        <span>{t('听见声音 · 看清舌位 · 闯关开口')}</span>
        <span>
          {t('记录仅保存在本机浏览器 ·')} <a href="./parents.html">{t('家长指南与音频说明')}</a>
          {' · '}<a href="./admin.html">{t('课程管理')}</a>
        </span>
      </footer>
    </>
  );
}

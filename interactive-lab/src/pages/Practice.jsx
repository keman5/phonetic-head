import {useCallback, useEffect, useRef, useState} from 'react';
import {t, locale} from '../lib/i18n.js';
import {LESSON_SERIES, LESSONS, LESSON_STAGES} from '../lib/curriculum.js';
import {SCENES} from '../lib/journey.js';
import {mountVoicePractice} from '../lib/voice-practice.js';
import {mountAICoach} from '../lib/ai-coach.js';

const params = new URLSearchParams(location.search);
const sing = params.get('mode') === 'sing';

export default function Practice() {
  const [seriesId, setSeriesId] = useState(
    () => (LESSON_SERIES.find(item => item.id === params.get('course')) || LESSON_SERIES[0]).id,
  );
  const [stage, setStage] = useState(3);
  const [pitchResult, setPitchResult] = useState('');

  const series = LESSON_SERIES.find(item => item.id === seriesId) || LESSON_SERIES[0];
  const lesson = sing
    ? {id: 'sing-a3', text: t('轻轻哼一个音'), hint: t('放松肩膀，舒适地轻哼，不需要用力。'), stage: 'sing', exampleURL: null}
    : LESSONS[series.lessonIds[stage]];

  const recorderRef = useRef(null);
  const coachRef = useRef(null);
  const voiceRef = useRef(null);
  const coachApiRef = useRef(null);
  const blobRef = useRef(null);
  const noteContextRef = useRef(null);
  const coachStartingRef = useRef(false);
  // The imperative voice/coach modules call getLesson() outside React's
  // render cycle, so keep the current selection in a ref they can read.
  const selectionRef = useRef({series, stage});
  selectionRef.current = {series, stage};

  const getLesson = useCallback(() => {
    if (sing) {
      return {id: 'sing-a3', text: t('轻轻哼一个音'), hint: t('放松肩膀，舒适地轻哼，不需要用力。'), stage: 'sing', exampleURL: null};
    }
    const current = selectionRef.current;
    return LESSONS[current.series.lessonIds[current.stage]];
  }, []);

  const stopNote = useCallback(() => {
    noteContextRef.current?.close();
    noteContextRef.current = null;
  }, []);

  useEffect(() => {
    const voice = mountVoicePractice(recorderRef.current, {
      getLesson,
      onBeforeAudio: () => {
        stopNote();
        if (!coachStartingRef.current) coachApiRef.current?.stop();
        window.speechSynthesis?.cancel();
      },
      onActivity: event => {
        if (event.type === 'deleted') {
          blobRef.current = null;
          if (event.reason === 'user') coachApiRef.current?.stop();
          coachApiRef.current?.recorded(event);
          return;
        }
        if (event.type === 'error') {
          coachApiRef.current?.recorded(event);
          return;
        }
        if (event.type !== 'recorded') return;
        blobRef.current = event.blob;
        coachApiRef.current?.recorded(event);
        if (sing) {
          const hz = event.analysis.pitchHz;
          if (!hz) {
            setPitchResult(t('这次没有检测到稳定的音高。可以在安静环境里轻哼 2–3 秒再试。'));
          } else {
            const cents = Math.round(1200 * Math.log2(hz / 220));
            setPitchResult(
              t('检测音高约 {0} Hz。', Math.round(hz)) +
              (Math.abs(cents) <= 35
                ? t('已经很接近参考音了，试着保持这个轻松的声音。')
                : cents > 0
                  ? t('比参考音高一些。再听一次，试着轻轻往低一点找。')
                  : t('比参考音低一些。再听一次，试着轻轻往高一点找。')),
            );
          }
        }
      },
    });
    voiceRef.current = voice;

    let coach = null;
    if (!sing) {
      const intro = recorderRef.current.querySelector('.voice-practice>p');
      if (intro) intro.textContent = t('录音默认仅在本页处理。主动发送或开启连续语音后，会交给已配置的 AI 服务处理。');
      coach = mountAICoach(coachRef.current, {
        getLesson,
        getRecording: () => blobRef.current,
        startRecording: options => {
          coachStartingRef.current = true;
          try { return voice.start(options); } finally { coachStartingRef.current = false; }
        },
        stopRecording: () => voice.stop(),
      });
      coachApiRef.current = coach;
      // Match the original initial render(): reset the coach and sync the URL.
      coach.reset();
      history.replaceState(null, '', `?course=${selectionRef.current.series.id}`);
    } else {
      const heading = recorderRef.current.querySelector('h3');
      if (heading) heading.textContent = t('轻轻哼给自己听');
      document.title = t('唱歌小探索 · 发音探索');
    }

    const onPageHide = () => {
      voice.stop();
      coach?.stop();
      blobRef.current = null;
      stopNote();
    };
    const onVisibility = () => { if (document.hidden) stopNote(); };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibility);
      blobRef.current = null;
      stopNote();
      coach?.dispose();
      coachApiRef.current = null;
      voice.dispose();
      voiceRef.current = null;
    };
  }, [getLesson, stopNote]);

  // Switching course/stage stops playback, clears the recording and coach,
  // and reflects the course in the URL (initial mount handled above).
  const firstSelectionRef = useRef(true);
  useEffect(() => {
    if (firstSelectionRef.current) {
      firstSelectionRef.current = false;
      return;
    }
    voiceRef.current?.stop();
    blobRef.current = null;
    coachApiRef.current?.reset();
    setPitchResult('');
    if (!sing) history.replaceState(null, '', `?course=${seriesId}`);
  }, [seriesId, stage]);

  const playNote = async () => {
    voiceRef.current?.stop();
    stopNote();
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      setPitchResult(t('此浏览器暂不支持参考音播放。'));
      return;
    }
    const context = new AudioContext();
    noteContextRef.current = context;
    await context.resume();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 220;
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(0.12, context.currentTime + 0.05);
    gain.gain.setValueAtTime(0.12, context.currentTime + 1.7);
    gain.gain.linearRampToValueAtTime(0, context.currentTime + 2);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 2);
  };

  const scene = SCENES[series.id];
  const icon = sing ? '♫' : scene.icon;

  return (
    <main className="practice-page">
      <div className="filter-pills" style={{marginBottom: 20}} role="group" aria-label={t('切换练习模式')}>
        <a className="secondary-action" href="./practice.html">{t('口语跟读')}</a>
        <a className="secondary-action" href="./practice.html?mode=sing">{t('音高轻哼')}</a>
        <a className="secondary-action" href="./starter.html?tab=songs">{t('7 首儿歌伴奏 ↗')}</a>
      </div>
      <p className="eyebrow">{t('听一听，试一试，再听一遍。')}</p>
      <h1 id="practice-title">{sing ? t('用一个音，认识自己的声音。') : t('开口，就是进步的开始。')}</h1>
      <p id="practice-intro" className="instruction">
        {sing
          ? t('从轻轻哼唱开始，练习听音和模仿。今天不追求高音，只找到一个舒服、接近参考的声音。')
          : t('听一句，自己说一句，再把两个声音放在一起听。不用追求一次完美，每次找到一个小进步。')}
      </p>
      <div id="practice-topics" className="practice-topics" role="group" aria-label={t('选择练习动物')} hidden={sing}>
        {LESSON_SERIES.map(item => (
          <button
            type="button"
            key={item.id}
            aria-pressed={item.id === seriesId}
            onClick={() => setSeriesId(item.id)}
          >
            {item.title}
          </button>
        ))}
      </div>
      <div className="practice-layout">
        <section className="practice-main">
          <div id="practice-context" className="practice-context">
            {icon.startsWith('<')
              ? <span aria-hidden="true" dangerouslySetInnerHTML={{__html: icon}} />
              : <span aria-hidden="true">{icon}</span>}
            <div>
              <p>{sing ? t('声音与节奏入门') : scene.place}</p>
              <h2 lang={sing ? locale : 'en-GB'}>{lesson.text}</h2>
              <p>{lesson.translation || t('听见自己的声音')}</p>
            </div>
          </div>
          <div id="practice-stages" className="filter-pills" role="group" aria-label={t('选择练习阶段')} hidden={sing}>
            {LESSON_STAGES.map((item, index) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={index === stage}
                onClick={() => setStage(index)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div id="sing-reference" className="sing-reference" hidden={!sing}>
            <strong>A3 · 220 Hz</strong>
            <p>{t('先听一个音，用舒适的“嗯”轻轻跟唱 2–3 秒。不必喊，也不必憋气；不舒服就休息。')}</p>
            <button id="play-note" type="button" onClick={playNote}>{t('♫ 听参考音')}</button>
            <p>{t('这是音高入门练习，不是完整歌曲教学。')}</p>
          </div>
          <div id="practice-recorder" ref={recorderRef}></div>
          <p id="pitch-result" className="pitch-result" role="status">{pitchResult}</p>
          <p className="practice-info">
            {sing
              ? t('先听参考音，再轻哼回听。录音只保存在当前页面，离开即清除。没有麦克风时也可以听音练习。')
              : t('删除或离开页面会清除本地录音，不能撤回已发送给 AI 的数据。不开启在线教练时，全部录音对比都在本地进行。')}
          </p>
        </section>
        <aside id="ai-coach" className="coach-panel" ref={coachRef} hidden={sing}></aside>
        <aside id="sing-guide" className="coach-panel" hidden={!sing}>
          <h2>{t('今天只练一个音')}</h2>
          <p>{t('01 听参考音，先在心里跟一遍。')}</p>
          <p>{t('02 保持放松，用舒适音量轻哼。')}</p>
          <p>{t('03 回听自己，感受音的高低和稳定。')}</p>
          <p>{t('音高结果只用于观察。麦克风、环境噪声和不同声区都可能影响检测；不会评价你的嗓音好坏。')}</p>
          <a className="primary" href="./practice.html">{t('回到英语练习 →')}</a>
        </aside>
      </div>
    </main>
  );
}

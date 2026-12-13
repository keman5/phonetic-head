import {useEffect, useMemo, useRef, useState} from 'react';
import {t} from '../lib/i18n.js';
import {PHONEMES} from '../lib/phonemes.js';
import {guideFor} from '../lib/phoneme-guide.js';
import {
  buildDiagnosis, buildPairRound, buildReview, isDue, loadMastery, masterySummary,
  phonemeStatus, recordAnswer, saveMastery,
} from '../lib/mastery.js';

const MODES = {
  diagnosis: {title: '听辨诊断', build: () => buildDiagnosis(16)},
  review: {title: '今日复习 · 错音本', build: state => buildReview(state, 12)},
  pairs: {title: '最小对立对闯关', build: state => buildPairRound(state, 10, 'weak')},
};

function pitfall(id) {
  const sections = guideFor(id).sections;
  return sections[sections.length - 1]?.text || '';
}

export default function Training({playPhoneme, speakText, onMasteryChange}) {
  const [mastery, setMastery] = useState(() => loadMastery());
  const [session, setSession] = useState(null); // {mode, queue, index, correct, answered, picked, retried:Set}
  const [finished, setFinished] = useState(null); // {mode, correct, total}
  const summary = useMemo(() => masterySummary(mastery), [mastery]);
  const now = Date.now();

  const persist = next => {
    saveMastery(next);
    setMastery({...next});
    onMasteryChange?.();
  };

  const start = mode => {
    const queue = MODES[mode].build(mastery);
    setFinished(null);
    setSession({mode, queue, index: 0, correct: 0, picked: null, retried: new Set(), total0: queue.length});
  };

  const question = session?.queue[session.index];

  // Autoplay each new question once.
  const playedFor = useRef(null);
  useEffect(() => {
    if (!question || playedFor.current === question) return;
    playedFor.current = question;
    const timer = setTimeout(() => {
      if (question.kind === 'pair') speakText(question.promptWord);
      else playPhoneme(question.targetId);
    }, 250);
    return () => clearTimeout(timer);
  }, [question, playPhoneme, speakText]);

  if (finished) {
    const weak = summary.weak;
    return (
      <section id="panel-training" className="starter-panel" role="tabpanel">
        <div className="panel-header">
          <div>
            <h2>{t(MODES[finished.mode].title)} · {t('完成')}</h2>
            <p>{t('答对 {0} / {1} 题。', finished.correct, finished.total)}
              {weak.length ? t('弱音已经记进错音本，按间隔回来复习。') : t('暂时没有弱音，继续保持。')}</p>
          </div>
          <span className="panel-count-badge">{t('已掌握 {0} / 44', summary.mastered)}</span>
        </div>
        {weak.length > 0 && (
          <p className="training-note">{t('当前弱音')}：
            {weak.map(id => (
              <button key={id} type="button" className="weak-chip" onClick={e => playPhoneme(id, e.currentTarget)}>
                /{PHONEMES[id].ipa}/ {PHONEMES[id].word}
              </button>
            ))}
          </p>
        )}
        <div className="quiz-actions is-result">
          {(weak.length > 0 || summary.due.length > 0) && (
            <button type="button" className="play-btn" onClick={() => start('review')}>{t('马上复习错音')}</button>
          )}
          <button type="button" onClick={() => start(finished.mode)}>{t('再来一轮')}</button>
          <button type="button" id="quiz-home" onClick={() => setFinished(null)}>{t('回到听辨训练')}</button>
        </div>
      </section>
    );
  }

  if (session && question) {
    const answered = session.picked !== null;
    const correct = answered && session.picked === question.answerIndex;
    const target = PHONEMES[question.targetId];
    const pick = idx => {
      if (answered) return;
      const ok = idx === question.answerIndex;
      const isRetry = session.retried.has(question) && session.index >= session.total0;
      if (!isRetry) {
        const next = loadMastery();
        recordAnswer(next, question.targetId, question.choices[idx].id, ok);
        persist(next);
      }
      setSession(s => ({
        ...s,
        picked: idx,
        correct: s.correct + (ok && !isRetry ? 1 : 0),
        queue: (!ok && s.mode !== 'diagnosis' && !s.retried.has(question))
          ? [...s.queue, question] : s.queue,
        retried: (!ok && s.mode !== 'diagnosis') ? new Set(s.retried).add(question) : s.retried,
      }));
    };
    const next = () => {
      if (session.index + 1 >= session.queue.length) {
        const total = session.total0 ?? session.queue.length;
        if (session.mode === 'diagnosis') {
          const state = loadMastery();
          state.diagnosis = {at: Date.now(), total, correct: session.correct};
          persist(state);
        }
        setFinished({mode: session.mode, correct: session.correct, total});
        setSession(null);
      } else {
        setSession(s => ({...s, index: s.index + 1, picked: null,
          total0: s.total0 ?? s.queue.length}));
      }
    };
    return (
      <section id="panel-training" className="starter-panel" role="tabpanel">
        <div className="panel-header">
          <div>
            <h2>{t(MODES[session.mode].title)}</h2>
            <p>{question.kind === 'pair' ? t('听一遍，点你听到的词。') : t('听单音，选出这个音标。')}</p>
          </div>
          <span className="panel-count-badge">
            {Math.min(session.index + 1, session.total0 ?? session.queue.length)} / {session.total0 ?? session.queue.length} · ✓ {session.correct}
          </span>
        </div>
        <div className="quiz-progress" aria-hidden="true">
          <i style={{width: `${(session.index / session.queue.length) * 100}%`}} />
        </div>
        <div className="quiz-arena">
          <button type="button" className="quiz-play" id="quiz-play"
            onClick={e => question.kind === 'pair'
              ? speakText(question.promptWord, e.currentTarget)
              : playPhoneme(question.targetId, e.currentTarget)}>
            🔊 {t('听一听')}
          </button>
          <div className={`quiz-choices is-${question.kind}`}>
            {question.choices.map((choice, idx) => (
              <button key={choice.id + idx} type="button" disabled={answered}
                className={`quiz-choice${answered && idx === question.answerIndex ? ' is-correct' : ''}${answered && idx === session.picked && !correct ? ' is-wrong' : ''}`}
                onClick={() => pick(idx)}>
                {question.kind === 'pair' ? (
                  <>
                    <span className="quiz-emoji" aria-hidden="true">{choice.emoji}</span>
                    <b>{choice.word}</b>
                    {answered && <small className="quiz-reveal">/{choice.ipa}/ · {choice.meaning}</small>}
                  </>
                ) : (
                  <>
                    <b>/{choice.ipa}/</b>
                    <small>{choice.word}</small>
                  </>
                )}
              </button>
            ))}
          </div>
          <p className="quiz-feedback" id="quiz-feedback" role="status">
            {answered && (
              correct
                ? `${t('答对啦！')} ${t('你听到的是')} /${target.ipa}/ · ${target.word}`
                : `${t('差一点。')} ${t('你听到的是')} /${target.ipa}/ · ${target.word} · ${pitfall(question.targetId)}`
            )}
          </p>
          <div className="quiz-actions">
            <button type="button" id="quiz-quit" onClick={() => setSession(null)}>{t('结束本轮')}</button>
            {answered && (
              <button type="button" className="play-btn" id="quiz-next" onClick={next}>
                {session.index + 1 >= session.queue.length ? t('看结果') : t('下一题')}
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  const diagnosis = mastery.diagnosis;
  return (
    <section id="panel-training" className="starter-panel" role="tabpanel">
      <div className="panel-header">
        <div>
          <h2>{t('听辨训练')}</h2>
          <p>{t('先诊断出听不清的音，再按间隔复习错音，最后用最小对立对把耳朵练准。')}</p>
        </div>
        <span className="panel-count-badge">{t('已测 {0} / 44', summary.tested)}</span>
      </div>
      <div className="training-modes">
        <article className="starter-card training-mode">
          <h3>🩺 {t('听辨诊断')}</h3>
          <p className="training-note">{t('16 道题：听单词选词、听单音选音标，约 2 分钟测出弱音。')}</p>
          {diagnosis && <p className="training-note">{t('上次诊断：答对 {0} / {1}', diagnosis.correct, diagnosis.total)}</p>}
          <button type="button" className="training-start" data-mode="diagnosis" onClick={() => start('diagnosis')}>
            {t('开始诊断')}
          </button>
        </article>
        <article className="starter-card training-mode">
          <h3>📒 {t('今日复习 · 错音本')}</h3>
          <p className="training-note">{t('到期的音先复习，答错的音自动回错音本；连续答对，间隔从 10 分钟拉长到 30 天。')}</p>
          <p className="training-note">{t('今日到期 {0} 个 · 弱音 {1} 个', summary.due.length, summary.weak.length)}</p>
          <button type="button" className="training-start" data-mode="review" onClick={() => start('review')}>
            {t('复习 {0} 题', 12)}
          </button>
        </article>
        <article className="starter-card training-mode">
          <h3>👂 {t('最小对立对闯关')}</h3>
          <p className="training-note">{t('ship 还是 sheep？听一遍，点你听到的词，一轮 10 题。')}</p>
          <p className="training-note">{t('优先练弱音和到期音')}</p>
          <button type="button" className="training-start" data-mode="pairs" onClick={() => start('pairs')}>
            {t('开始闯关')}
          </button>
        </article>
      </div>
      <section className="weak-map" aria-label={t('弱音地图')}>
        <div className="weak-map-head">
          <h3>{t('弱音地图')}</h3>
          <p className="training-legend">
            <span><i className="dot is-weak" />{t('弱音')}</span>
            <span><i className="dot is-learning" />{t('复习中')}</span>
            <span><i className="dot is-mastered" />{t('已掌握')}</span>
            <span><i className="dot is-untested" />{t('未测')}</span>
            <span>{t('点音标听单音')}</span>
          </p>
        </div>
        <div className="weak-grid">
          {Object.values(PHONEMES).map(item => {
            const status = phonemeStatus(mastery, item.id, now);
            return (
              <button key={item.id} type="button"
                className={`weak-cell is-${status}${isDue(mastery, item.id, now) ? ' is-due' : ''}`}
                title={isDue(mastery, item.id, now) ? t('今日到期') : undefined}
                onClick={e => playPhoneme(item.id, e.currentTarget)}>
                <b>/{item.ipa}/</b>
                <small>{item.word}</small>
              </button>
            );
          })}
        </div>
        {summary.weak.length > 0 && (
          <p className="training-note" style={{marginTop: 12}}>{t('当前弱音')}：
            {summary.weak.map(id => (
              <button key={id} type="button" className="weak-chip" onClick={e => playPhoneme(id, e.currentTarget)}>
                /{PHONEMES[id].ipa}/ {PHONEMES[id].word}
              </button>
            ))}
          </p>
        )}
      </section>
    </section>
  );
}

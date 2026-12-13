import {useMemo, useState} from 'react';
import {t} from '../lib/i18n.js';
import {PHONEMES} from '../lib/phonemes.js';
import {STARTER_LETTERS, STARTER_WORDS} from '../lib/starter-data.js';

const GAMES = [
  ['tap-box', '01 · 点点小盒子'],
  ['bubbles', '02 · 泡泡游戏'],
  ['memory', '03 · 翻牌配对'],
  ['find-letter', '04 · 听音找字母'],
  ['pick-word', '05 · 听音选词'],
  ['ipa-hunt', '06 · 音标找词'],
];

function sample(list, count) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}
const pickOne = list => list[Math.floor(Math.random() * list.length)];
const core60 = () => STARTER_WORDS.filter(w => w.tier === 'core60');

function useRound(build) {
  const [round, setRound] = useState(0);
  const data = useMemo(build, [round]); // eslint-disable-line react-hooks/exhaustive-deps
  return [data, () => setRound(r => r + 1), round];
}

function TapBox({speakText, onComplete}) {
  const [items, reset] = useRound(() => sample(core60(), 8));
  const [opened, setOpened] = useState(new Set());
  const [feedback, setFeedback] = useState('');
  const open = (w, idx) => {
    speakText(w.word);
    if (opened.has(idx)) return;
    const next = new Set(opened).add(idx);
    setOpened(next);
    if (next.size === items.length) { onComplete('tap-box'); setFeedback(t('太棒了！所有盒子都打开啦！')); }
    else setFeedback(`${w.word} · ${w.meaning}`);
  };
  return (
    <>
      <div className="game-top">
        <strong>{t('点开小盒子，听一听里面藏着什么！')}</strong>
        <div><button type="button" className="play-btn" id="game-reset" onClick={() => { setOpened(new Set()); setFeedback(''); reset(); }}>{t('换一批盒子')}</button></div>
      </div>
      <div className="game-board">
        {items.map((w, idx) => (
          <button key={idx} type="button" data-box={idx}
            className={`game-tile${opened.has(idx) ? ' matched' : ''}`} onClick={() => open(w, idx)}>
            {opened.has(idx)
              ? <><span>{w.emoji} {w.word}</span><small>{w.meaning}</small></>
              : <><span>?</span><small>{t('点我打开')}</small></>}
          </button>
        ))}
      </div>
      <p className="game-feedback" id="game-feedback">{feedback}</p>
    </>
  );
}

function Bubbles({speakText, onComplete}) {
  const [pool, reset] = useRound(() => sample(core60(), 6));
  const [target, setTarget] = useState(() => pickOne(pool));
  const [popped, setPopped] = useState(new Set());
  const [wrong, setWrong] = useState(null);
  const [feedback, setFeedback] = useState(() => t('点击「再听一次」开始听音戳泡泡。'));
  const ask = poppedSet => {
    const remaining = pool.filter(w => !poppedSet.has(w.id));
    if (!remaining.length) { onComplete('bubbles'); setFeedback(t('全部泡泡都被你戳破啦！')); return; }
    const next = pickOne(remaining);
    setTarget(next);
    speakText(next.word);
  };
  const click = w => {
    if (popped.has(w.id)) return;
    if (w.id === target.id) {
      const next = new Set(popped).add(w.id);
      setPopped(next);
      setFeedback(t('答对了！{0}（{1}）', target.word, target.meaning));
      setTimeout(() => ask(next), 500);
    } else {
      setWrong(w.id);
      setTimeout(() => setWrong(null), 450);
      setFeedback(t('再仔细听一听哦！'));
    }
  };
  return (
    <>
      <div className="game-top">
        <strong>{t('听声音，点破对应的泡泡！')}</strong>
        <div>
          <button type="button" className="play-btn" id="bubble-hear" onClick={e => speakText(target.word, e.currentTarget)}>▶ {t('再听一次')}</button>
          <button type="button" id="game-reset" onClick={() => { setPopped(new Set()); reset(); }}>{t('重新开始')}</button>
        </div>
      </div>
      <div className="game-board">
        {pool.map(w => (
          <button key={w.id} type="button" data-bubble={w.id}
            className={`game-tile bubble${popped.has(w.id) ? ' matched' : ''}${wrong === w.id ? ' wrong' : ''}`}
            onClick={() => click(w)}>
            {popped.has(w.id) ? '✓' : <><span>{w.emoji}</span><strong>{w.word}</strong></>}
          </button>
        ))}
      </div>
      <p className="game-feedback" id="game-feedback">{feedback}</p>
    </>
  );
}

function Memory({speakText, onComplete}) {
  const [cards, reset] = useRound(() => {
    const pairs = sample(core60(), 4);
    return sample(pairs.flatMap(w => [
      {pairId: w.id, label: w.word, speak: w.word},
      {pairId: w.id, label: `${w.emoji} ${w.meaning}`, speak: w.word},
    ]), 8);
  });
  const [faceUp, setFaceUp] = useState(new Set());
  const [matched, setMatched] = useState(new Set());
  const [first, setFirst] = useState(null);
  const [feedback, setFeedback] = useState('');
  const click = idx => {
    if (matched.has(idx) || first === idx) return;
    const card = cards[idx];
    speakText(card.speak);
    setFaceUp(s => new Set(s).add(idx));
    if (first === null) { setFirst(idx); return; }
    if (cards[first].pairId === card.pairId) {
      const next = new Set(matched).add(first).add(idx);
      setMatched(next);
      setFirst(null);
      if (next.size === cards.length) { onComplete('memory'); setFeedback(t('太厉害了！全部配对成功！')); }
      else setFeedback(t('配对成功！继续找下一对。'));
    } else {
      const prev = first;
      setFirst(null);
      setFeedback(t('还差一点，再试一次！'));
      setTimeout(() => setFaceUp(s => { const n = new Set(s); n.delete(prev); n.delete(idx); return n; }), 650);
    }
  };
  return (
    <>
      <div className="game-top">
        <strong>{t('翻牌配对：把英文单词和中文意思配成一对！')}</strong>
        <div><button type="button" id="game-reset" onClick={() => { setFaceUp(new Set()); setMatched(new Set()); setFirst(null); setFeedback(''); reset(); }}>{t('换一组牌')}</button></div>
      </div>
      <div className="game-board">
        {cards.map((c, idx) => (
          <button key={idx} type="button" data-card={idx}
            className={`game-tile${matched.has(idx) ? ' matched' : ''}`} onClick={() => click(idx)}>
            {faceUp.has(idx) || matched.has(idx) ? c.label : '?'}
          </button>
        ))}
      </div>
      <p className="game-feedback" id="game-feedback">{feedback}</p>
    </>
  );
}

function FindLetter({playLetter, onComplete}) {
  const [data, reset] = useRound(() => {
    const choices = sample(STARTER_LETTERS, 6);
    return {choices, target: pickOne(choices)};
  });
  const [state, setState] = useState({});
  const [feedback, setFeedback] = useState(() => t('点击「播放字母音」听题。'));
  const click = c => {
    if (c.letter === data.target.letter) {
      setState({[c.letter]: 'matched'});
      onComplete('find-letter');
      setFeedback(t('答对了！就是字母 {0}（{1}）！', data.target.letter, data.target.word));
    } else {
      setState(s => ({...s, [c.letter]: 'wrong'}));
      setTimeout(() => setState(s => ({...s, [c.letter]: undefined})), 450);
      setFeedback(t('不是这个哦，再听一遍字母发音！'));
    }
  };
  return (
    <>
      <div className="game-top">
        <strong>{t('听音找字母：听到哪个字母就点哪个！')}</strong>
        <div>
          <button type="button" className="play-btn" id="hear-letter" onClick={e => playLetter(data.target.letter, e.currentTarget)}>▶ {t('播放字母音')}</button>
          <button type="button" id="game-reset" onClick={() => { setState({}); reset(); }}>{t('下一题')}</button>
        </div>
      </div>
      <div className="game-board">
        {data.choices.map(c => (
          <button key={c.letter} type="button" data-choice={c.letter}
            className={`game-tile${state[c.letter] ? ' ' + state[c.letter] : ''}`} onClick={() => click(c)}>
            {c.letter}{c.letter.toLowerCase()}
          </button>
        ))}
      </div>
      <p className="game-feedback" id="game-feedback">{feedback}</p>
    </>
  );
}

function PickWord({speakText, onComplete}) {
  const [data, reset] = useRound(() => {
    const choices = sample(STARTER_WORDS, 4);
    return {choices, target: pickOne(choices)};
  });
  const [state, setState] = useState({});
  const [feedback, setFeedback] = useState(() => t('点击「听单词」听题。'));
  const click = c => {
    if (c.id === data.target.id) {
      setState({[c.id]: 'matched'});
      onComplete('pick-word');
      setFeedback(t('太棒了！{0} 的意思是「{1}」。', data.target.word, data.target.meaning));
    } else {
      setState(s => ({...s, [c.id]: 'wrong'}));
      setTimeout(() => setState(s => ({...s, [c.id]: undefined})), 450);
      setFeedback(t('再试一次，可切换到慢速 0.7× 听清哦。'));
    }
  };
  return (
    <>
      <div className="game-top">
        <strong>{t('听音选词：听单词读音，选出正确卡片！')}</strong>
        <div>
          <button type="button" className="play-btn" id="hear-word" onClick={e => speakText(data.target.word, e.currentTarget)}>▶ {t('听单词')}</button>
          <button type="button" id="game-reset" onClick={() => { setState({}); reset(); }}>{t('下一题')}</button>
        </div>
      </div>
      <div className="game-board">
        {data.choices.map(c => (
          <button key={c.id} type="button" data-word-choice={c.id}
            className={`game-tile${state[c.id] ? ' ' + state[c.id] : ''}`} onClick={() => click(c)}>
            <strong>{c.word}</strong><small>/{c.ipa}/</small>
          </button>
        ))}
      </div>
      <p className="game-feedback" id="game-feedback">{feedback}</p>
    </>
  );
}

function IpaHunt({playPhoneme, speakText, onComplete}) {
  const [data, reset] = useRound(() => {
    const targetIds = ['ae', 'sh', 'ch', 'theta', 'i', 'ei', 'ai', 'o', 'uh'];
    const targetPid = pickOne(targetIds);
    const matching = STARTER_WORDS.filter(w => w.phonemes.includes(targetPid));
    const nonMatching = STARTER_WORDS.filter(w => !w.phonemes.includes(targetPid));
    const answer = pickOne(matching);
    return {targetPid, choices: sample([answer, ...sample(nonMatching, 3)], 4)};
  });
  const [state, setState] = useState({});
  const [feedback, setFeedback] = useState(() => t('先听目标音标，再找出包含这个音的单词！'));
  const ipa = PHONEMES[data.targetPid].ipa;
  const click = picked => {
    speakText(picked.word);
    if (picked.phonemes.includes(data.targetPid)) {
      setState({[picked.id]: 'matched'});
      onComplete('ipa-hunt');
      setFeedback(t('找对啦！{0} / {1} / 含有 /{2}/。', picked.word, picked.ipa, ipa));
    } else {
      setState(s => ({...s, [picked.id]: 'wrong'}));
      setTimeout(() => setState(s => ({...s, [picked.id]: undefined})), 450);
      setFeedback(t('{0}（/{1}/）不含这个音标，再找找看！', picked.word, picked.ipa));
    }
  };
  return (
    <>
      <div className="game-top">
        <strong>{t('音标找词：哪个单词里含有音标 /{0}/ ？', ipa)}</strong>
        <div>
          <button type="button" className="play-btn" id="hear-target-ipa" onClick={e => playPhoneme(data.targetPid, e.currentTarget)}>▶ {t('听音标 /{0}/', ipa)}</button>
          <button type="button" id="game-reset" onClick={() => { setState({}); reset(); }}>{t('下一题')}</button>
        </div>
      </div>
      <div className="game-board">
        {data.choices.map(c => (
          <button key={c.id} type="button" data-hunt={c.id}
            className={`game-tile${state[c.id] ? ' ' + state[c.id] : ''}`} onClick={() => click(c)}>
            <span>{c.emoji}</span><strong>{c.word}</strong><small>{c.meaning}</small>
          </button>
        ))}
      </div>
      <p className="game-feedback" id="game-feedback">{feedback}</p>
    </>
  );
}

export default function Games({playPhoneme, playLetter, speakText, onComplete}) {
  const params = new URLSearchParams(location.search);
  const [active, setActive] = useState(() =>
    GAMES.some(([id]) => id === params.get('game')) ? params.get('game') : 'tap-box');
  return (
    <section id="panel-games" className="starter-panel" role="tabpanel">
      <div className="panel-header">
        <div>
          <h2>{t('6 款互动启蒙小游戏')}</h2>
          <p>{t('边听边玩巩固字母、单词与音标，每完成一局自动点亮徽章。')}</p>
        </div>
      </div>
      <div className="game-selector" role="group" aria-label={t('选择游戏')}>
        {GAMES.map(([id, label]) => (
          <button key={id} type="button" data-game={id} aria-pressed={id === active}
            onClick={() => setActive(id)}>{t(label)}</button>
        ))}
      </div>
      <div className="game-arena" id="game-arena">
        {active === 'tap-box' && <TapBox speakText={speakText} onComplete={onComplete} />}
        {active === 'bubbles' && <Bubbles speakText={speakText} onComplete={onComplete} />}
        {active === 'memory' && <Memory speakText={speakText} onComplete={onComplete} />}
        {active === 'find-letter' && <FindLetter playLetter={playLetter} onComplete={onComplete} />}
        {active === 'pick-word' && <PickWord speakText={speakText} onComplete={onComplete} />}
        {active === 'ipa-hunt' && <IpaHunt playPhoneme={playPhoneme} speakText={speakText} onComplete={onComplete} />}
      </div>
    </section>
  );
}

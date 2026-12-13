import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {locale, t} from '../lib/i18n.js';
import {CATEGORIES, PHONEMES} from '../lib/phonemes.js';
import {lessonFor} from '../lib/teaching.js';
import {guideContrasts, guideNotes} from '../lib/phoneme-guide.js';
import {isDue, loadMastery, masterySummary, phonemeStatus} from '../lib/mastery.js';
import {
  GAME_STATS_KEY, LEARNED_IPA_KEY, LEARNED_WORDS_KEY, SEVEN_SHORT_VOWELS,
  readIdSet, readStarterPrefs, writeIdSet, writeStarterPrefs,
} from '../lib/age-routes.js';
import {
  PHONICS_GROUPS, STARTER_LETTERS, STARTER_SONGS, STARTER_WORDS, WORD_THEMES,
} from '../lib/starter-data.js';
import {playLetterAudio, playPhonemeAudio, speakWord, stopAudio} from '../shared/audio.js';
import Drawer3D from '../components/Drawer3D.jsx';
import Games from '../components/Games.jsx';
import Training from '../components/Training.jsx';

const TABS = [
  ['letters', '26 字母', 'A–Z'],
  ['phonemes', '44 音标', 'IPA'],
  ['phonics', '5 组拼读', '规则'],
  ['words', '320+ 单词', '10 主题'],
  ['songs', '7 首短歌', '伴奏'],
  ['games', '6 款游戏', '闯关'],
  ['training', '听辨训练', '诊断·复习'],
];

function PanelHeader({title, sub, badge}) {
  return (
    <div className="panel-header">
      <div><h2>{title}</h2><p>{sub}</p></div>
      {badge && <span className="panel-count-badge">{badge}</span>}
    </div>
  );
}

export default function Starter() {
  const params = useMemo(() => new URLSearchParams(location.search), []);
  const [tab, setTab] = useState(() =>
    TABS.some(([id]) => id === params.get('tab')) ? params.get('tab') : 'letters');
  const [prefs, setPrefs] = useState(() => readStarterPrefs());
  const [learnedIpa, setLearnedIpa] = useState(() => readIdSet(LEARNED_IPA_KEY));
  const [learnedWords, setLearnedWords] = useState(() => readIdSet(LEARNED_WORDS_KEY));
  const [gameStats, setGameStats] = useState(() => {
    try { return JSON.parse(localStorage.getItem(GAME_STATS_KEY) || '{}'); } catch { return {}; }
  });
  const [masteryVersion, setMasteryVersion] = useState(0);
  const [drawer, setDrawer] = useState(null);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  useEffect(() => {
    const onPrefs = e => setPrefs(e.detail || readStarterPrefs());
    window.addEventListener('app-prefs-changed', onPrefs);
    const onHide = () => stopAudio();
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('app-prefs-changed', onPrefs);
      window.removeEventListener('pagehide', onHide);
    };
  }, []);

  const playPhoneme = useCallback((id, btn) => playPhonemeAudio(id, prefsRef.current, btn), []);
  const playLetter = useCallback((letter, btn) => playLetterAudio(letter, prefsRef.current, btn), []);
  const speakText = useCallback((text, btn) => speakWord(text, prefsRef.current, btn), []);
  const open3d = useCallback((soundKey, label, cue = '') => setDrawer({soundKey, label, cue, at: Date.now()}), []);

  const setPref = patch => {
    const next = writeStarterPrefs({...prefsRef.current, ...patch});
    setPrefs(next);
    window.dispatchEvent(new CustomEvent('app-prefs-changed', {detail: next}));
  };

  const toggleIpa = id => {
    const next = new Set(learnedIpa);
    if (next.has(id)) next.delete(id); else next.add(id);
    writeIdSet(LEARNED_IPA_KEY, next);
    setLearnedIpa(next);
    window.dispatchEvent(new Event('app-progress-updated'));
  };
  const toggleWord = id => {
    const next = new Set(learnedWords);
    if (next.has(id)) next.delete(id); else next.add(id);
    writeIdSet(LEARNED_WORDS_KEY, next);
    setLearnedWords(next);
    window.dispatchEvent(new Event('app-progress-updated'));
  };
  const markGameComplete = gameId => {
    const next = {...gameStats, [gameId]: (gameStats[gameId] || 0) + 1};
    try { localStorage.setItem(GAME_STATS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    setGameStats(next);
    window.dispatchEvent(new Event('app-progress-updated'));
  };

  const mastery = useMemo(() => masterySummary(loadMastery()), [masteryVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const stats = [
    [t('已学会音标'), `${learnedIpa.size} / 44`, Math.round(learnedIpa.size / 44 * 100), null],
    [t('已认读单词'), `${learnedWords.size} / ${STARTER_WORDS.length}`,
      Math.round(learnedWords.size / STARTER_WORDS.length * 100), null],
    [t('听辨掌握'), `${mastery.mastered} / 44`, Math.round(mastery.mastered / 44 * 100),
      t('弱音 {0} · 今日到期 {1}', mastery.weak.length, mastery.due.length)],
    [t('游戏闯关'), `${Object.keys(gameStats).length} / 6`,
      Math.round(Object.keys(gameStats).length / 6 * 100), null],
  ];

  const selectTab = (id, focus = false) => {
    stopAudio();
    setTab(id);
    if (focus) requestAnimationFrame(() =>
      document.querySelector(`.starter-tabs [data-tab="${id}"]`)?.focus());
  };
  const onTabKey = (e, idx) => {
    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = TABS.length - 1;
    if (next >= 0) { e.preventDefault(); selectTab(TABS[next][0], true); }
  };

  return (
    <>
      <main className="starter-page">
        <section className="starter-hero">
          <div className="starter-hero-copy">
            <p className="eyebrow">{t('系统英语启蒙 · 字母 · 音标 · 拼读 · 词汇 · 儿歌 · 游戏')}</p>
            <h1>{t('听清每一个音，认读 300+ 高频词。')}</h1>
            <p className="starter-sub">{t('支持英式/美式切换、慢速跟读与本机学习记录。音标和单词可随时联动 3D 口型模型。')}</p>
          </div>
          <div className="starter-toolbar" aria-label={t('发音与进度设置')}>
            <div className="starter-prefs-row">
              <div className="pref-group">
                <span>{t('口音选择')}</span>
                <div className="pill-toggle" role="group" aria-label={t('口音切换')}>
                  <button type="button" id="accent-gb" data-accent="gb" aria-pressed={prefs.accent === 'gb'}
                    onClick={() => setPref({accent: 'gb'})}>{t('英式')}</button>
                  <button type="button" id="accent-us" data-accent="us" aria-pressed={prefs.accent === 'us'}
                    onClick={() => setPref({accent: 'us'})}>{t('美式')}</button>
                </div>
              </div>
              <div className="pref-group">
                <span>{t('示范语速')}</span>
                <div className="pill-toggle" role="group" aria-label={t('语速切换')}>
                  <button type="button" id="speed-normal" data-speed="normal" aria-pressed={prefs.speed === 'normal'}
                    onClick={() => setPref({speed: 'normal'})}>{t('标准 1×')}</button>
                  <button type="button" id="speed-slow" data-speed="slow" aria-pressed={prefs.speed === 'slow'}
                    onClick={() => setPref({speed: 'slow'})}>{t('慢速 0.7×')}</button>
                </div>
              </div>
            </div>
            <div className="progress-summary" id="starter-stats" aria-live="polite">
              {stats.map(([label, value, pct, note]) => (
                <div className="stat-mini" key={label}>
                  <span>{label}</span>
                  <b>{value}</b>
                  <div className="stat-bar" aria-hidden="true"><i style={{width: `${pct}%`}} /></div>
                  {note && <small className="stat-note">{note}</small>}
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="starter-notice" id="audio-engine-note" role="status">
          <span className="notice-dot" aria-hidden="true" />
          <span>{t('单音和字母使用本地离线语音（英式：词典单音 + Kokoro；美式：Kokoro 美式女声）；320+ 单词与拼读例词优先使用浏览器语音引擎朗读。')}</span>
        </div>

        <nav className="starter-tabs" role="tablist" aria-label={t('启蒙学习模块')}>
          {TABS.map(([id, label, small], idx) => (
            <button key={id} type="button" role="tab" data-tab={id}
              aria-selected={tab === id} tabIndex={tab === id ? 0 : -1}
              onClick={() => selectTab(id)} onKeyDown={e => onTabKey(e, idx)}>
              <span>{t(label)}</span><small>{t(small)}</small>
            </button>
          ))}
        </nav>

        {tab === 'letters' && (
          <Letters playLetter={playLetter} speakText={speakText} open3d={open3d} />
        )}
        {tab === 'phonemes' && (
          <Phonemes params={params} learnedIpa={learnedIpa} toggleIpa={toggleIpa}
            playPhoneme={playPhoneme} speakText={speakText} open3d={open3d}
            masteryVersion={masteryVersion} />
        )}
        {tab === 'phonics' && <Phonics playPhoneme={playPhoneme} speakText={speakText} />}
        {tab === 'words' && (
          <Words params={params} learnedWords={learnedWords} toggleWord={toggleWord} speakText={speakText} />
        )}
        {tab === 'songs' && <Songs speakText={speakText} />}
        {tab === 'games' && (
          <Games playPhoneme={playPhoneme} playLetter={playLetter} speakText={speakText}
            onComplete={markGameComplete} />
        )}
        {tab === 'training' && (
          <Training playPhoneme={playPhoneme} speakText={speakText}
            onMasteryChange={() => setMasteryVersion(v => v + 1)} />
        )}
      </main>

      <Drawer3D request={drawer} onClose={() => setDrawer(null)} />

      <footer className="school-footer">
        <span><a href="./index.html">{t('← 返回年龄路线与课程')}</a> · <a href="./parents.html">{t('家长与教师指南 ↗')}</a></span>
        <span>{t('进度仅保存在当前设备浏览器')} · <a href="./lab.html">{t('打开 3D 教师实验室 ↗')}</a></span>
      </footer>
    </>
  );
}

function Letters({playLetter, speakText, open3d}) {
  return (
    <section id="panel-letters" className="starter-panel" role="tabpanel">
      <PanelHeader title={t('26 个英文字母')}
        sub={t('点一下听字母名称和开头代表词；也可以打开 3D 模型看口型。')} badge="A – Z · 26" />
      <div className="starter-grid">
        {STARTER_LETTERS.map(item => (
          <article className="starter-card" key={item.letter}>
            <div className="card-top">
              <span className="card-symbol">{item.letter}{item.letter.toLowerCase()}</span>
              <span className="card-emoji-chip" aria-hidden="true">{item.emoji}</span>
            </div>
            <div className="card-ipa">/{item.nameIpa}/ · {item.word} /{item.wordIpa}/</div>
            <p className="card-desc">{item.meaning}</p>
            <div className="card-actions">
              <button type="button" className="play-btn" data-letter={item.letter}
                onClick={e => playLetter(item.letter, e.currentTarget)}>▶ {t('字母音')}</button>
              <button type="button" data-word={item.word}
                onClick={e => speakText(item.word, e.currentTarget)}>{item.word}</button>
              <button type="button" data-open-3d={`letter:${item.letter}`}
                onClick={() => open3d(`letter:${item.letter}`,
                  `${item.letter} /${item.nameIpa}/`, `${item.word} · ${item.meaning}`)}>
                {t('3D 口型')}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

const PHONEME_FILTERS = [
  ['all', '全部 44 个'], ['vowels', '单元音 12'], ['diphthongs', '双元音 8'],
  ['consonants', '辅音 24'], ['short7', '7 个短元音 (6–7岁)'], ['todo', '待学习'],
  ['done', '已学会'], ['weak', '弱音'], ['due', '今日到期'],
];

function Phonemes({params, learnedIpa, toggleIpa, playPhoneme, speakText, open3d, masteryVersion}) {
  const [filter, setFilter] = useState(() => params.get('focus') === 'short7' ? 'short7' : 'all');
  const mastery = useMemo(() => loadMastery(), [masteryVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const now = Date.now();
  const filtered = Object.values(PHONEMES).filter(item => {
    if (filter === 'vowels') return item.category === 'vowel';
    if (filter === 'diphthongs') return item.category === 'diphthong';
    if (filter === 'consonants') return !['vowel', 'diphthong'].includes(item.category);
    if (filter === 'short7') return SEVEN_SHORT_VOWELS.includes(item.id);
    if (filter === 'done') return learnedIpa.has(item.id);
    if (filter === 'todo') return !learnedIpa.has(item.id);
    if (filter === 'weak') return phonemeStatus(mastery, item.id, now) === 'weak';
    if (filter === 'due') return isDue(mastery, item.id, now);
    return true;
  });
  return (
    <section id="panel-phonemes" className="starter-panel" role="tabpanel">
      <PanelHeader title={t('44 个英语音标')}
        sub={t('每个音标支持独立发音、清浊音说明、口型提示与「已学会」打卡。')}
        badge={`${filtered.length} / 44`} />
      <div className="panel-controls" role="group" aria-label={t('音标筛选')}>
        <div className="pill-toggle">
          {PHONEME_FILTERS.map(([id, label]) => (
            <button key={id} type="button" data-pfilter={id} aria-pressed={filter === id}
              onClick={() => setFilter(id)}>{t(label)}</button>
          ))}
        </div>
      </div>
      <details className="guide-notes">
        <summary>{t('英式发音说明与术语')}</summary>
        {guideNotes().map(note => (
          <div key={note.title}><h3>{note.title}</h3><p>{note.text}</p></div>
        ))}
      </details>
      <div className="starter-grid wide">
        {filtered.map(item => {
          const cue = lessonFor(item.id);
          const done = learnedIpa.has(item.id);
          const isShort7 = SEVEN_SHORT_VOWELS.includes(item.id);
          const isConsonant = !['vowel', 'diphthong'].includes(item.category);
          const status = phonemeStatus(mastery, item.id, now);
          return (
            <article key={item.id}
              className={`starter-card${done ? ' is-done' : ''}${isShort7 ? ' is-short7' : ''}`}>
              <div className="card-top">
                <span className="card-symbol">/{item.ipa}/</span>
                {isConsonant
                  ? (cue.voiced
                    ? <span className="card-badge voiced">{t('浊音 · 声带振动')}</span>
                    : <span className="card-badge voiceless">{t('清音 · 轻送气')}</span>)
                  : <span className="card-badge">{CATEGORIES[item.category]}</span>}
              </div>
              {status !== 'untested' && (
                <div className="card-mastery">
                  <span className={`card-badge mastery is-${status}`}>
                    {t({weak: '弱音', learning: '复习中', mastered: '听辨已掌握'}[status])}
                    {isDue(mastery, item.id, now) ? ` · ${t('今日到期')}` : ''}
                  </span>
                </div>
              )}
              <div className="card-ipa">{t('例词')}：{item.word}{isShort7 ? ` · ${t('入门短元音')}` : ''}</div>
              <p className="card-desc">{cue.mouth}；{cue.tongue}。</p>
              <details className="card-guide">
                <summary>{t('发音详解（英式）')}</summary>
                <p className="guide-examples">{cue.guide.examples}</p>
                <dl>
                  {cue.guide.sections.map(section => (
                    <div key={section.label}><dt>{section.label}</dt><dd>{section.text}</dd></div>
                  ))}
                </dl>
              </details>
              <div className="card-actions">
                <button type="button" className="play-btn" data-ipa={item.id}
                  onClick={e => playPhoneme(item.id, e.currentTarget)}>▶ {t('听单音')}</button>
                <button type="button" data-word={item.word}
                  onClick={e => speakText(item.word, e.currentTarget)}>{item.word}</button>
                <button type="button" className="done-btn" data-toggle-ipa={item.id} aria-pressed={done}
                  onClick={() => toggleIpa(item.id)}>{done ? t('✓ 已学会') : t('标为已学会')}</button>
                <button type="button" data-open-3d={`ipa:${item.id}`}
                  onClick={() => open3d(`ipa:${item.id}`, `/${item.ipa}/ ${item.word}`,
                    `${cue.mouth}；${cue.tongue}`)}>
                  {t('3D 口型')}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <details className="guide-notes guide-contrasts">
        <summary>{t('最容易混的音对比')}</summary>
        <dl>
          {guideContrasts().map(row => (
            <div key={row.pair}><dt>{row.pair}</dt><dd>{row.note}<br /><span>{row.words}</span></dd></div>
          ))}
        </dl>
      </details>
    </section>
  );
}

function Phonics({playPhoneme, speakText}) {
  return (
    <section id="panel-phonics" className="starter-panel" role="tabpanel">
      <PanelHeader title={t('5 组自然拼读规则')}
        sub={t('从短元音、魔法 e 到字母组合，点击规则听核心音，点击例词听拼读示范。')} />
      {PHONICS_GROUPS.map(group => (
        <section className="phonics-group" key={group.title}>
          <h3>{group.title}</h3>
          <p>{group.summary}</p>
          <div className="phonics-rules">
            {group.rules.map(rule => (
              <div className="phonics-rule" key={rule.pattern}>
                <div className="phonics-rule-head">
                  <strong>{rule.pattern}</strong>
                  <button type="button" className="card-badge" data-ipa={rule.phonemeId}
                    onClick={e => playPhoneme(rule.phonemeId, e.currentTarget)}>
                    ▶ /{PHONEMES[rule.phonemeId].ipa}/
                  </button>
                </div>
                <p className="card-desc">{rule.tip}</p>
                <div className="example-chips">
                  {rule.examples.map(([word, ipa, meaning]) => (
                    <button key={word} type="button" data-word={word}
                      onClick={e => speakText(word, e.currentTarget)}>
                      <strong>{word}</strong> <small>/{ipa}/ {t(meaning)}</small>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}

function Words({params, learnedWords, toggleWord, speakText}) {
  const [theme, setTheme] = useState(() =>
    WORD_THEMES.some(item => item.id === params.get('theme')) ? params.get('theme') : 'all');
  const [tier, setTier] = useState('all');
  const [masteryFilter, setMasteryFilter] = useState('all');
  const [query, setQuery] = useState('');
  const searchRef = useRef(null);

  useEffect(() => {
    const onKey = e => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = STARTER_WORDS.filter(item => {
    if (theme !== 'all' && item.theme !== theme) return false;
    if (tier === 'core60' && item.tier !== 'core60') return false;
    if (masteryFilter === 'done' && !learnedWords.has(item.id)) return false;
    if (masteryFilter === 'todo' && learnedWords.has(item.id)) return false;
    if (q && !`${item.word} ${item.meaning} ${item.ipa}`.toLowerCase().includes(q)) return false;
    return true;
  });
  return (
    <section id="panel-words" className="starter-panel" role="tabpanel">
      <PanelHeader title={t('分级主题单词库（共 {0} 词）', STARTER_WORDS.length)}
        sub={t('涵盖 10 大生活与校园主题，从入门 60 核心词进阶至 300+ 高频词目标。')}
        badge={t('当前显示 {0} 词', filtered.length)} />
      <div className="panel-controls">
        <select id="word-theme-select" aria-label={t('选择单词主题')} value={theme}
          onChange={e => setTheme(e.target.value)}>
          <option value="all">{t('全部主题 ({0} 词)', STARTER_WORDS.length)}</option>
          {WORD_THEMES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
        <div className="pill-toggle" role="group" aria-label={t('词汇级别')}>
          <button type="button" data-tier="all" aria-pressed={tier === 'all'}
            onClick={() => setTier('all')}>{t('全部 326 词')}</button>
          <button type="button" data-tier="core60" aria-pressed={tier === 'core60'}
            onClick={() => setTier('core60')}>{t('基础 60 词')}</button>
        </div>
        <div className="pill-toggle" role="group" aria-label={t('掌握状态')}>
          {[['all', '全部状态'], ['todo', '待学习'], ['done', '已认读']].map(([id, label]) => (
            <button key={id} type="button" data-wmastery={id} aria-pressed={masteryFilter === id}
              onClick={() => setMasteryFilter(id)}>{t(label)}</button>
          ))}
        </div>
        <input id="word-search" type="search" ref={searchRef} value={query}
          placeholder={t('搜索英文或中文词义')} aria-label={t('搜索单词')}
          onChange={e => setQuery(e.target.value)} />
      </div>
      <div className="starter-grid">
        {filtered.map(item => {
          const done = learnedWords.has(item.id);
          return (
            <article key={item.id} className={`starter-card${done ? ' is-done' : ''}`}>
              <div className="card-top">
                <span className="card-symbol">{item.word}</span>
                <span className="card-emoji-chip" aria-hidden="true">{item.emoji}</span>
              </div>
              <div className="card-ipa">/{item.ipa}/</div>
              <p className="card-desc">{item.meaning}</p>
              <div className="card-actions">
                <button type="button" className="play-btn" data-word={item.word}
                  onClick={e => speakText(item.word, e.currentTarget)}>▶ {t('朗读')}</button>
                <button type="button" className="done-btn" data-toggle-word={item.id} aria-pressed={done}
                  onClick={() => toggleWord(item.id)}>{done ? t('✓ 已认读') : t('已认读')}</button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Songs({speakText}) {
  const [activeId, setActiveId] = useState(STARTER_SONGS[0].id);
  const [beat, setBeat] = useState(-1);
  const [line, setLine] = useState(-1);
  const songRef = useRef({ctx: null, timer: null});
  const song = STARTER_SONGS.find(s => s.id === activeId) || STARTER_SONGS[0];

  const stopSong = useCallback(() => {
    const state = songRef.current;
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
    if (state.ctx) { state.ctx.close().catch(() => {}); state.ctx = null; }
    setBeat(-1);
    setLine(-1);
  }, []);

  useEffect(() => () => stopSong(), [stopSong]);

  const playAccompaniment = () => {
    stopSong();
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    songRef.current.ctx = ctx;
    ctx.resume().catch(() => {});
    const beatMs = Math.round((60 / song.bpm) * 1000);
    let step = 0;
    const playBeat = () => {
      if (songRef.current.ctx !== ctx) return;
      const freq = song.notes[step % song.notes.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + beatMs / 1000 * 0.9);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + beatMs / 1000);
      setBeat(step % 4);
      setLine(Math.floor((step % (song.lines.length * 2)) / 2));
      step++;
    };
    playBeat();
    songRef.current.timer = setInterval(playBeat, beatMs);
  };

  return (
    <section id="panel-songs" className="starter-panel" role="tabpanel">
      <PanelHeader title={t('7 首原创启蒙短歌')}
        sub={t('可播放温和旋律伴奏，也可逐句点击跟读歌词；想练音准可以前往「唱歌练习」。')} />
      <div className="songs-layout">
        <div className="song-list" role="group" aria-label={t('选择短歌')}>
          {STARTER_SONGS.map((s, idx) => (
            <button key={s.id} type="button" data-song={s.id} aria-pressed={s.id === song.id}
              onClick={() => { stopSong(); setActiveId(s.id); }}>
              <span>0{idx + 1} · {s.title}</span>
              <small className="song-bpm">{s.bpm} BPM</small>
            </button>
          ))}
        </div>
        <div className="song-stage">
          <div className="song-stage-head">
            <div>
              <h3>{song.title}</h3>
              <p className="card-desc">{song.ageTip}</p>
            </div>
            <div className="beat-dots" aria-hidden="true">
              {[0, 1, 2, 3].map(i => <i key={i} className={beat === i ? 'on' : undefined} />)}
            </div>
          </div>
          <div className="song-controls">
            <button type="button" className="primary" id="song-play-music" onClick={playAccompaniment}>
              ♫ {t('播放伴奏')}
            </button>
            <button type="button" id="song-stop-music" onClick={stopSong}>■ {t('停止伴奏')}</button>
            <button type="button" id="song-read-all"
              onClick={e => speakText(song.lines.map(l => l.en).join('. '), e.currentTarget)}>
              {t('朗读全曲歌词')}
            </button>
            <a className="text-link" href="./practice.html?mode=sing">{t('去唱歌练习哼唱 ↗')}</a>
          </div>
          <div>
            {song.lines.map((item, idx) => (
              <div key={idx} className={`lyric-line${line === idx ? ' active' : ''}`}>
                <div>
                  <strong lang="en">{item.en}</strong>
                  {locale !== 'en' && <small>{item.zh}</small>}
                </div>
                <button type="button" data-lyric={item.en}
                  onClick={e => speakText(item.en, e.currentTarget)}>▶ {t('跟读这句')}</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

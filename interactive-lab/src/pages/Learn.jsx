import {useEffect} from 'react';
import {t} from '../lib/i18n.js';

// React shell for the curriculum classroom. The static structure below is a
// faithful port of dist/learn.html (every id/class/attribute preserved);
// dist/learn.js is a side-effect-only engine with no exports that queries
// these nodes at module top level, so it is imported once after mount.
let booted = false;

function BrandLogo() {
  return (
    <span className="brand-logo" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="24" height="24" fill="none">
        <path d="M5.5 12.2a8.8 8.8 0 0 1 15.2-6A8.8 8.8 0 0 1 14.3 24h-3.8l-3.7 3c-.5.4-1.3 0-1.3-.7v-4.2a8.7 8.7 0 0 1 0-9.9Z" fill="#fff" />
        <path d="M10.4 15.2v-2.4M13.8 17.5v-7M17.2 15.6v-3.2" stroke="#1d5bd6" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M24.4 10.4a6.6 6.6 0 0 1 0 9.2M27.6 7.8a10.4 10.4 0 0 1 0 14.4" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".92" />
      </svg>
    </span>
  );
}

export default function Learn() {
  useEffect(() => {
    if (booted) return;
    booted = true;
    import('../lib/learn.js').catch(error => {
      booted = false;
      console.error('Failed to boot the classroom engine.', error);
    });
  }, []);

  return (
    <>
      {/* Distinct lesson header (back link + #lesson-name filled by the
          engine), so it is rendered here instead of the shared Shell header.
          The empty .site-navigation keeps parity with learn.html for the
          shared navigation/HUD/language layer. */}
      <header className="school-header">
        <div className="lesson-identity">
          <BrandLogo />
          <a href="./index.html">{t('← 我的课程')}</a>
          <strong id="lesson-name"></strong>
        </div>
      </header>

      <main className="classroom">
        <aside className="chapter-rail">
          <p className="eyebrow">{t('本课学习路线')}</p>
          <nav id="chapters" aria-label={t('课程章节')}></nav>
          <p className="rail-note">{t('不着急。每次只做一件事，')}<br />{t('想再听一遍就再听一遍。')}</p>
        </aside>

        <section className="lesson-screen" aria-labelledby="screen-title">
          <div className="screen-heading">
            <p id="step-label" className="eyebrow"></p>
            <span id="task-badge">{t('一个小任务')}</span>
          </div>
          <h1 id="screen-title" tabIndex={-1}></h1>
          <p id="instruction" className="instruction"></p>

          <div className="player-surface">
            <div className="player-heading">
              <span><i className="live-dot"></i> {t('示范课堂')}</span>
              <span>{t('听一听，再跟着说')}</span>
            </div>
            <div id="learning-modes" className="learning-modes" role="group" aria-label={t('学习模式')}>
              <button id="model-mode" disabled type="button" aria-pressed="true">{t('3D 模型')}</button>
              <button id="text-mode" disabled type="button" aria-pressed="false">{t('图文与声音')}</button>
            </div>
            <div id="scene" className="story-scene">
              <span id="scene-icon" aria-hidden="true"></span>
              <p id="scene-copy"></p>
            </div>
            <div id="model-panel" hidden>
              <iframe id="model-frame" title={t('可以旋转观察的三维发音示范')} allow="autoplay"></iframe>
            </div>
            <div id="reading" className="reading">
              <p id="reading-text" lang="en-GB"></p>
              <p id="reading-meaning"></p>
            </div>
            <div id="media-controls" className="media-controls">
              <button id="demo" disabled type="button" className="primary">{t('听老师示范')}</button>
              <button id="pause" type="button" disabled>{t('暂停')}</button>
              <label>
                {t('回看进度')}
                <input id="scrub" type="range" min="0" max="1000" defaultValue="0" aria-label={t('本节示范进度')} />
              </label>
              <div className="demo-speed" role="group" aria-label={t('示范语速')}>
                <label htmlFor="demo-rate">
                  {t('示范语速')} <output id="demo-rate-value" htmlFor="demo-rate">1×</output>
                </label>
                <input id="demo-rate" type="range" min="0.5" max="1.5" step="0.05" defaultValue="1" aria-describedby="demo-rate-help" />
                <div className="demo-rate-presets">
                  <button type="button" data-demo-rate="0.5">0.5×</button>
                  <button type="button" data-demo-rate="0.65">0.65×</button>
                  <button type="button" data-demo-rate="0.85">0.85×</button>
                  <button type="button" data-demo-rate="1">1×</button>
                  <button type="button" data-demo-rate="1.25">1.25×</button>
                  <button type="button" data-demo-rate="1.5">1.5×</button>
                </div>
                <small id="demo-rate-help">{t('慢一点听清，熟悉后加速 · 播放中也能调整')}</small>
              </div>
            </div>
          </div>

          <p id="teacher-tip" className="teacher-tip"></p>
          <div id="answers" className="answers" hidden></div>

          <fieldset id="reflection" hidden aria-describedby="reflection-help">
            <legend>{t('最后一步 · 完成自查')}</legend>
            <p id="reflection-progress" role="status" aria-live="polite"></p>
            <label>
              <input type="checkbox" />
              <span>
                <strong>{t('01　自己说一遍')}</strong>
                <small>{t('我已经尝试独立说出完整一句，不要求一次说准。')}</small>
              </span>
            </label>
            <label>
              <input type="checkbox" />
              <span>
                <strong>{t('02　对照听一听')}</strong>
                <small>{t('我比较了示范，找到了想再练的地方。')}</small>
              </span>
            </label>
            <div className="reflection-footer">
              <p id="reflection-help"></p>
              <button id="review-listen" type="button">{t('再听示范 / 看句子')}</button>
            </div>
          </fieldset>

          <section id="voice-practice" hidden></section>
          <p id="voice-coach-link" hidden>
            <a className="text-link" href="./practice.html">{t('想自由说一说？打开语音教练 ↗')}</a>
          </p>
          <div id="review" className="review" hidden></div>
          <p id="feedback" className="feedback" role="status" aria-live="polite"></p>
          <p id="storage-warning" hidden>{t('本次浏览器无法保存进度，请先完成当前课程；刷新后可能需要重新开始。')}</p>

          <nav className="lesson-navigation" aria-label={t('学习步骤')}>
            <button id="previous" type="button">{t('← 上一步')}</button>
            <button id="next" className="primary" type="button" disabled>{t('完成当前任务后继续')}</button>
            <a id="finish" className="primary" href="./index.html" hidden>{t('回到我的课程 →')}</a>
          </nav>
        </section>
      </main>
    </>
  );
}

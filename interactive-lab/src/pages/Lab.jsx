import {useEffect} from 'react';
import {t} from '../lib/i18n.js';

// React shell for the teacher 3D lab. The static structure below is a
// faithful port of dist/lab.html (every id/class/attribute preserved);
// dist/app.js is a side-effect-only Three.js engine with no exports that
// queries these nodes at module top level (and defines the <lab-select>
// custom element via dist/dropdown.js), so it is imported once after mount.
// Embed mode (?embed=1, used by the starter/home 3D drawers): the engine
// reads the query itself, and dist/embed.css keys off
// html[data-embedded="true"], which the original page set with an inline
// head script — set it here before importing the engine.
let booted = false;

export default function Lab() {
  useEffect(() => {
    if (new URLSearchParams(location.search).has('embed')) {
      document.documentElement.dataset.embedded = 'true';
    }
    if (booted) return;
    booted = true;
    import('../lib/app.js').catch(error => {
      booted = false;
      console.error('Failed to boot the 3D lab engine.', error);
    });
  }, []);

  return (
    <>
      {/* Distinct app-header identity （教师实验室）, so it is rendered here
          instead of the shared Shell header. The empty .site-navigation
          keeps parity with lab.html for the shared navigation/HUD/language
          layer; embed.css hides the header entirely in embed mode. */}
      <header className="app-header">
        <div className="identity">
          <span className="logo" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="24" height="24" fill="none">
              <path d="M5.5 12.2a8.8 8.8 0 0 1 15.2-6A8.8 8.8 0 0 1 14.3 24h-3.8l-3.7 3c-.5.4-1.3 0-1.3-.7v-4.2a8.7 8.7 0 0 1 0-9.9Z" fill="#fff" />
              <path d="M10.4 15.2v-2.4M13.8 17.5v-7M17.2 15.6v-3.2" stroke="#1d5bd6" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M24.4 10.4a6.6 6.6 0 0 1 0 9.2M27.6 7.8a10.4 10.4 0 0 1 0 14.4" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".92" />
            </svg>
          </span>
          <div>
            <strong>{t('发音探索')}</strong>
            <small>{t('教师实验室')}</small>
          </div>
        </div>
      </header>

      <main>
        <aside className="lessons" aria-label={t('发音选择')}>
          <details id="sound-library" open>
            <summary className="library-heading">
              <span><span className="section-index" aria-hidden="true">01</span>{t('声音图书馆')}</span>
              <span className="library-hint">{t('选择发音')} <i aria-hidden="true"></i></span>
            </summary>
            <div className="library-body">
              <p className="eyebrow">{t('音标与字母')}</p>
              <section id="curriculum-series" className="curriculum-series" aria-label={t('选择英语教学系列')} hidden>
                <label htmlFor="course-series">{t('选择教学系列')}</label>
                <lab-select id="course-series" aria-label={t('选择教学系列')}></lab-select>
                <p id="course-sound-note"></p>
              </section>
              <details className="lesson-note" open>
                <summary>{t('这个音怎么发？')}</summary>
                <p id="sound-copy"></p>
                <p className="tip" id="sound-tip"></p>
              </details>
              <details className="lesson-note sound-guide">
                <summary>{t('发音详解（英式）')}</summary>
                <p className="guide-examples" id="guide-examples"></p>
                <dl id="guide-sections"></dl>
              </details>
            </div>
          </details>
          <p className="library-footnote">{t('从一个声音开始，')}<br />{t('发现嘴巴里的小秘密。')}</p>
        </aside>

        <section className="workspace" aria-label={t('三维模型和播放控制')}>
          <section id="curriculum-card" className="curriculum-card" aria-label={t('从声音到句子')} hidden>
            <div className="curriculum-heading">
              <div>
                <p className="coach-kicker">{t('从一个声音，说到一句话')}</p>
                <h2 id="course-title">{t('英语阶梯练习')}</h2>
              </div>
              <span id="course-progress"></span>
            </div>
            <div id="course-stages" className="course-stages" role="tablist" aria-label={t('教学阶段')}></div>
            <div id="course-lesson" role="tabpanel" tabIndex={0}>
              <p id="course-text" className="course-text" lang="en-GB"></p>
              <p id="course-ipa" className="course-ipa" lang="en-GB"></p>
              <p id="course-translation" className="course-translation"></p>
              <p id="course-hint" className="course-hint"></p>
            </div>
            <div className="course-navigation">
              <button id="course-previous" type="button">{t('← 上一步')}</button>
              <button id="course-listen" type="button">{t('听示范并跟读')}</button>
              <button id="course-next" type="button">{t('下一步 →')}</button>
            </div>
            <p id="course-status" className="course-status" role="status" aria-live="polite">
              {t('先听一遍，再跟着读；可以随时切换教学阶段。')}
            </p>
          </section>

          <div className="workspace-heading">
            <div className="current-sound">
              <p id="sound-title"></p>
              <div className="sound-display">
                <h1 id="lesson-symbol">/iː/</h1>
                <span id="lesson-word">see</span>
                <span className="sound-tag">{t('发音探索')}</span>
              </div>
            </div>
            <div className="lab-instant-actions">
              <button type="button" id="quick-play-normal" className="primary">{t('▶ 正常示范')}</button>
              <button type="button" id="quick-play-slow" className="secondary-action">{t('0.55× 慢动作透视')}</button>
            </div>
            <div className="palette-toolbar">
              <span><i aria-hidden="true"></i> {t('儿童友好视图')}</span>
            </div>
          </div>

          <div id="lab-quick-strip" className="lab-quick-strip" aria-label={t('高频音标一键切换')}></div>

          <div className="attention-controls" aria-label={t('选择观察重点')}>
            <span>{t('这次看哪里？')}</span>
            <button type="button" data-attention="lips" aria-pressed="false">{t('嘴唇')}</button>
            <button type="button" data-attention="tongue" aria-pressed="false">{t('舌头')}</button>
            <button type="button" data-attention="air" aria-pressed="false">{t('气息')}</button>
            <label><input id="reduce-motion" type="checkbox" /> {t('减少动效')}</label>
          </div>

          <div className="stage" id="stage">
            <div id="viewer" aria-label={t('可旋转和缩放的三维舌与腭')} tabIndex={0}></div>
            <div className="stage-top">
              <div className="view-buttons" aria-label={t('观察视角')}>
                <button data-view="oblique" className="chosen">{t('斜视')}</button>
                <button data-view="front">{t('正面')}</button>
                <button data-view="right">{t('右侧')}</button>
                <button data-view="left">{t('左侧')}</button>
              </div>
              <button id="reset-view" className="quiet">{t('重置视角')}</button>
            </div>
            <div id="load-state" role="status">
              <span className="spinner"></span>
              <b>{t('正在加载教学模型')}</b>
              <span id="load-detail">{t('准备口型、舌位与气流…')}</span>
              <button id="retry" hidden>{t('重新加载')}</button>
            </div>
            <div className="organ-pin" id="organ-pin" hidden></div>
            <div id="attention-halo" hidden aria-hidden="true"></div>
            <div className="stage-bottom">
              <span>{t('拖动旋转 · 滚轮缩放 · 方向键转动')}</span>
              <span id="air-status">{t('气流待启动')}</span>
            </div>
            <div className="phase-chip"><i></i><span id="phase-label">{t('准备动作')}</span></div>
            <div className="voice-meter" id="voice-meter">
              <div aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
              <span id="voice-meter-label">{t('声音准备好啦')}</span>
            </div>
          </div>

          <div className="transport">
            <div className="transport-heading">
              <span className="section-index" aria-hidden="true">02</span>
              <h2>{t('听一听，看一看')}</h2>
              <span>{t('让口型慢下来')}</span>
            </div>
            <div className="steps" id="steps"></div>
            <div className="scrub">
              <input id="timeline" type="range" min="0" max="1000" step="1" defaultValue="0" aria-label={t('发音动作进度')} />
              <output id="time-label">{t('0.0 / 6.0 秒')}</output>
            </div>
            <div className="play-row">
              <button id="play" className="primary" disabled>{t('▶ 播放发音')}</button>
              <button id="restart" className="quiet" disabled>{t('从头开始')}</button>
              <div className="speed">
                <label htmlFor="speed">{t('速度')}</label>
                <span className="speed-bound">0.2</span>
                <input id="speed" type="range" min="0.2" max="3" step="0.01" defaultValue="1" aria-label={t('播放速度')} aria-valuetext={t('1.00 倍')} />
                <span className="speed-bound">3</span>
                <output id="speed-value" htmlFor="speed">1.00 ×</output>
              </div>
              <label><input id="loop" type="checkbox" /> {t('循环')}</label>
              <label><input id="air-toggle" type="checkbox" defaultChecked /> {t('气流')}</label>
            </div>
            <div className="audio-toolbar">
              <label htmlFor="voice">{t('示范声音')}</label>
              <lab-select id="voice" aria-label={t('示范声音')}>
                <option value="female">{t('女声 · 英式')}</option>
                <option value="male">{t('男声 · 英式')}</option>
              </lab-select>
              <label><input id="sound-toggle" type="checkbox" defaultChecked /> {t('声音')}</label>
              <span id="audio-status" role="status">{t('本地示范音')}</span>
            </div>
          </div>

          <section className="anatomy-reference" aria-label={t('模型颜色与部位说明')}>
            <div className="anatomy-reference-heading">
              <strong>{t('认识嘴巴里的小帮手')}</strong>
              <span>{t('颜色帮助认部位，不是真实器官颜色')}</span>
            </div>
            <div id="anatomy-key" className="anatomy-key"></div>
            <p id="part-description" role="status">
              {t('先找嘴巴的顶棚：前面是硬腭，后面是会动的软腭。点一个名称，一次认识一个部位。')}
            </p>
            <div id="part-activity" className="part-activity" hidden>
              <p id="part-try"></p>
              <button id="part-demo" type="button">{t('看看这个动作')}</button>
              <button id="part-compare" type="button" hidden>{t('对比动作')}</button>
            </div>
            <p className="anatomy-note">{t('浅蓝底色是空气经过的空间；蓝色小点和箭头表示气流方向，不是器官。')}</p>
            <div id="vocal-card" className="vocal-card" data-voiced="true">
              <svg viewBox="0 0 160 88" role="img" aria-label={t('声带开合放大示意，不按比例')}>
                <path className="fold fold-left" d="M78 12 Q38 23 48 64 Q58 82 78 67 Q64 43 78 12Z" />
                <path className="fold fold-right" d="M82 12 Q122 23 112 64 Q102 82 82 67 Q96 43 82 12Z" />
              </svg>
              <div>
                <strong>{t('声带开合 · 放大示意')}</strong>
                <p id="vocal-state">{t('这个音：声带振动')}</p>
                <small>{t('位于喉部，不按比例；振动已放慢，不代表真实频率。')}</small>
              </div>
              <button id="zoom-voice" type="button">{t('定位声带 ↗')}</button>
            </div>
          </section>

          <section className="learning-dock" id="learning-dock" aria-label={t('三步发音小探索')}>
            <div className="attention-story">
              <span className="sound-buddy" aria-hidden="true"><i></i><i></i><b></b></span>
              <div>
                <strong id="attention-title">{t('找到粉色的舌头')}</strong>
                <p id="attention-copy">{t('选一个声音，一起发现嘴巴里的小秘密。')}</p>
              </div>
            </div>
            <div className="practice-track">
              <div className="exploration-stars" aria-hidden="true">
                <span data-practice-star="watch">☆</span>
                <span data-practice-star="listen">☆</span>
                <span data-practice-star="try">☆</span>
              </div>
              <span id="practice-progress">{t('0 / 3 个小任务')}</span>
              <button type="button" id="practice-next" disabled>{t('开始小探索 →')}</button>
            </div>
            <p id="practice-message" role="status" aria-live="polite">{t('先看动作，再听声音，最后自己试一试。')}</p>
            <small className="practice-disclaimer">{t('星星记录练习过程，不代表发音评分。')}</small>
          </section>

          <section id="voice-practice" className="lab-voice-practice" aria-label={t('语音练习')}></section>
        </section>

        <aside className="controls" aria-label={t('学习与模型设置')}>
          <div className="inspector-tabs" role="tablist" aria-label={t('学习面板')}>
            <button id="tab-practice" type="button" role="tab" aria-selected="true" aria-controls="panel-practice">{t('跟着练')}</button>
            <button id="tab-model" type="button" role="tab" aria-selected="false" aria-controls="panel-model" tabIndex={-1}>{t('探索模型')}</button>
          </div>

          <section id="panel-practice" role="tabpanel" aria-labelledby="tab-practice" tabIndex={0}>
            <div className="lesson-coach" aria-label={t('发音练习卡')}>
              <p className="coach-kicker">{t('一步一步，找到发音的感觉')}</p>
              <h2 className="coach-heading">{t('准备好一起练习了吗？')}</h2>
              <div className="coach-actions">
                <button id="watch-demo" disabled><span>01</span>{t('慢速跟读')}<span aria-hidden="true">↗</span></button>
                <button id="listen-demo" disabled><span>02</span>{t('听示范音')}<span aria-hidden="true">↗</span></button>
                <button id="try-demo" disabled><span>03</span>{t('我来试试')}<span aria-hidden="true">↗</span></button>
              </div>
              <h3 className="cue-heading">{t('三个发音小提示')}</h3>
              <dl className="lesson-cues">
                <div><dt>{t('嘴唇')}</dt><dd id="cue-mouth"></dd></div>
                <div><dt>{t('舌头')}</dt><dd id="cue-tongue"></dd></div>
                <div><dt>{t('气息')}</dt><dd id="cue-air"></dd></div>
              </dl>
              <div id="voice-cue" className="voice-cue">{t('声带会振动')}</div>
              <p id="cue-reminder" className="cue-reminder"></p>
              <button id="contrast-sound" className="contrast-button">{t('比一比')}</button>
              <details id="practice-checks" open>
                <summary>{t('我的练习小清单')}</summary>
                <p>{t('对着镜子或请老师帮忙；这里只做自查，不会自动判断发音。')}</p>
                <label><input type="checkbox" /> {t('嘴唇和舌头放对了')}</label>
                <label><input type="checkbox" /> {t('气息轻松，没有用力挤')}</label>
                <label><input type="checkbox" /> {t('和示范音对照，再试一次')}</label>
              </details>
            </div>
          </section>

          <section id="panel-model" role="tabpanel" aria-labelledby="tab-model" tabIndex={0} hidden>
            <div className="panel-heading">
              <h2>{t('观察发音部位')}</h2>
              <button id="reset-opacity" className="link-button">{t('还原')}</button>
            </div>
            <p className="help" id="display-mode">{t('儿童简化模型')}</p>
            <div className="presets">
              <button data-preset="cutaway" className="chosen">{t('看里面')}</button>
              <button data-preset="xray">{t('透视看')}</button>
              <button data-preset="surface">{t('看嘴型')}</button>
            </div>
            <div className="teaching-legend" aria-label={t('颜色说明')}>
              <span><i style={{background: '#f1bd91'}}></i>{t('硬腭 · 前面')}</span>
              <span><i style={{background: '#ae95e8'}}></i>{t('软腭 · 后面')}</span>
              <span><i style={{background: '#f47791'}}></i>{t('舌头')}</span>
              <span><i style={{background: '#64cabc'}}></i>{t('气管')}</span>
              <span><i style={{background: '#24a8c8'}}></i>{t('箭头 = 气流')}</span>
            </div>
            <div className="opacity-heading">
              <strong>{t('左右透明度')}</strong>
              <span>{t('外表与内部同步')}</span>
            </div>
            <div className="side-control">
              <label htmlFor="left-alpha">
                {t('模型左侧')} <output id="left-value">0%</output>
              </label>
              <input id="left-alpha" type="range" min="0" max="100" defaultValue="0" />
              <label htmlFor="right-alpha">
                {t('模型右侧')} <output id="right-value">100%</output>
              </label>
              <input id="right-alpha" type="range" min="0" max="100" defaultValue="100" />
              <button id="swap-sides" className="swap">{t('⇄ 交换左右透明度')}</button>
            </div>
            <details id="teacher-tools" open>
              <summary>{t('教师工具 · 结构与透明度')}</summary>
              <label className="detail-toggle">
                <input id="anatomy-details" type="checkbox" /> {t('显示原始解剖细节（含牙根）')}
              </label>
              <p className="help">
                {t('仅教师对照时开启。默认隐藏骨骼、牙根和非必要肌肉；左右以模型自身为准，100% 为完全隐藏。')}
              </p>
              <div className="layers">
                <h3>{t('各层透明度')}</h3>
                <div id="layer-controls"></div>
              </div>
            </details>
            <div className="muscles-panel">
              <h3><span id="focus-heading">{t('观察肌肉配合')}</span> <small>{t('点击高亮')}</small></h3>
              <div id="focus-list"></div>
              <button id="clear-focus" className="link-button">{t('取消高亮')}</button>
            </div>
            <div className="selection" id="selection">
              <strong>{t('选择器官查看动作')}</strong>
              <p>{t('点击模型或上方列表，查看当前音中的运动。')}</p>
            </div>
          </section>
        </aside>
      </main>

      <footer>
        <div>
          {t('解剖底模：')}
          <a href="https://github.com/LluisV/Z-Anatomy-Sample" target="_blank" rel="noreferrer">Z-Anatomy</a>
          {' · '}
          <a href="./assets/ATTRIBUTION.md">CC BY-SA 4.0</a>
        </div>
        <span>{t('口型与气流为教学示意，需教师校准。')}</span>
      </footer>
    </>
  );
}

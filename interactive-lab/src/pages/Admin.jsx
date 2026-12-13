import {useEffect} from 'react';
import {t} from '../lib/i18n.js';

// React shell for the course CMS. The static structure below is a faithful
// port of dist/admin.html (every id/class/attribute preserved); dist/admin.js
// is a side-effect-only engine with no exports that queries these nodes at
// module top level and immediately runs a top-level awaited session check,
// so it is imported once after mount. Note: the engine dereferences
// #language-select (in run()) and listens for 'beforelanguagechange' — the
// shared Shell language switch must render that select on this page too,
// as locale-ui.js appended it to the header on the original page.
let booted = false;

export default function Admin() {
  useEffect(() => {
    if (booted) return;
    booted = true;
    import('../lib/admin.js').catch(error => {
      booted = false;
      console.error('Failed to boot the admin engine.', error);
    });
  }, []);

  return (
    <>
      {/* Distinct admin-header (no site navigation on the original page),
          so it is rendered here instead of the shared Shell header. */}
      <header className="admin-header">
        <a className="brand" href="./index.html">
          <span className="brand-logo" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="24" height="24" fill="none">
              <path d="M5.5 12.2a8.8 8.8 0 0 1 15.2-6A8.8 8.8 0 0 1 14.3 24h-3.8l-3.7 3c-.5.4-1.3 0-1.3-.7v-4.2a8.7 8.7 0 0 1 0-9.9Z" fill="#fff" />
              <path d="M10.4 15.2v-2.4M13.8 17.5v-7M17.2 15.6v-3.2" stroke="#1d5bd6" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M24.4 10.4a6.6 6.6 0 0 1 0 9.2M27.6 7.8a10.4 10.4 0 0 1 0 14.4" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".92" />
            </svg>
          </span>
          <span className="brand-copy">
            <strong>{t('发音探索')}</strong>
            <small>{t('课程管理')}</small>
          </span>
        </a>
        <div id="account" hidden>
          <span>{t('admin · 管理员')}</span>
          <button id="logout" type="button">{t('退出登录')}</button>
        </div>
      </header>

      <main>
        <p id="status" role="status" aria-live="polite"></p>

        <section id="login-panel" className="auth-card" hidden>
          <p className="eyebrow">{t('教学工作室')}</p>
          <h1>{t('把每一课，准备得更好。')}</h1>
          <p>{t('编辑课程、试听声音，准备好后再发布给学生。')}</p>
          <form id="login-form">
            <label>
              {t('管理员账号')}
              <input id="username" defaultValue="admin" autoComplete="username" required />
            </label>
            <label>
              {t('密码')}
              <input id="login-password" type="password" autoComplete="current-password" required />
            </label>
            <button className="primary" type="submit">{t('登录管理端')}</button>
          </form>
          <a href="./index.html">{t('返回课堂 →')}</a>
        </section>

        <section id="password-panel" className="auth-card" hidden>
          <p className="eyebrow">{t('账户')}</p>
          <h1>{t('设置管理密码')}</h1>
          <p id="password-note">{t('首次登录需要先修改默认密码，再管理课程和语音服务。')}</p>
          <form id="password-form">
            <label>
              {t('当前密码')}
              <input id="current-password" type="password" autoComplete="current-password" required />
            </label>
            <label>
              {t('新密码')}
              <input id="new-password" type="password" autoComplete="new-password" minLength="10" maxLength="128" required />
            </label>
            <label>
              {t('确认新密码')}
              <input id="confirm-password" type="password" autoComplete="new-password" minLength="10" maxLength="128" required />
            </label>
            <p className="help">{t('至少 10 个字符。修改后，所有已登录会话会退出。')}</p>
            <button className="primary" type="submit">{t('保存密码并重新登录')}</button>
            <button id="cancel-password" type="button" hidden>{t('返回课程')}</button>
          </form>
        </section>

        <section id="workspace" hidden>
          <div className="workspace-heading">
            <div>
              <p className="eyebrow">{t('教学工作室')}</p>
              <h1>{t('课程与声音')}</h1>
              <p>{t('先保存、再试听，最后发布。')}</p>
            </div>
            <div className="tabs" aria-label={t('管理内容')}>
              <button id="tab-courses" type="button" aria-pressed="true">{t('课程管理')}</button>
              <button id="tab-settings" type="button" aria-pressed="false">{t('语音服务')}</button>
              <button id="change-password" type="button">{t('修改密码')}</button>
            </div>
          </div>

          <div id="courses-panel" className="course-layout">
            <aside>
              <div className="aside-heading">
                <h2>{t('全部课程')}</h2>
                <span id="course-count"></span>
              </div>
              <label className="search-label">
                {t('查找课程')}
                <input id="course-search" type="search" placeholder={t('课程名称或编号')} />
              </label>
              <div id="course-list" className="course-list"></div>
              <details className="new-course">
                <summary>{t('＋ 复制为新课程')}</summary>
                <form id="new-course-form">
                  <p className="help">{t('复制当前课程作为起点，修改内容并配齐语音后发布。')}</p>
                  <label>
                    {t('新课程编号')}
                    <input id="new-course-id" placeholder={t('例如 morning-greeting')} pattern="[a-z][a-z0-9-]{0,63}" required />
                  </label>
                  <button type="submit">{t('创建草稿')}</button>
                </form>
              </details>
            </aside>

            <section className="editor" aria-label={t('课程编辑')}>
              <div className="editor-heading">
                <div>
                  <span id="publish-state" className="badge"></span>
                  <h2 id="editor-title"></h2>
                  <p id="editor-meta" className="help"></p>
                </div>
                <a id="student-preview" target="_blank" rel="noopener">{t('查看课堂 ↗')}</a>
              </div>

              <form id="course-form">
                <fieldset>
                  <legend>{t('课程信息')}</legend>
                  <div className="form-grid">
                    <label className="wide">
                      {t('课程名称')}
                      <input id="course-title" maxLength="100" required />
                    </label>
                    <label>
                      {t('字母')}
                      <select id="course-letter"></select>
                    </label>
                    <label>
                      {t('重点音')}
                      <select id="course-sound"></select>
                    </label>
                    <label className="wide">
                      {t('字母与发音提示')}
                      <textarea id="course-contrast" rows="2" maxLength="1000" required></textarea>
                    </label>
                  </div>
                </fieldset>

                <details className="scene-editor">
                  <summary>{t('情境与听音选择题')}</summary>
                  <div className="form-grid">
                    <label className="wide">
                      {t('情境标题')}
                      <input id="scene-place" maxLength="100" required />
                    </label>
                    <label className="wide">
                      {t('情境问题')}
                      <textarea id="scene-question" rows="2" maxLength="600" required></textarea>
                    </label>
                    <label className="wide">
                      {t('拓展练习')}
                      <textarea id="scene-transfer" rows="2" maxLength="600" required></textarea>
                    </label>
                    <label className="wide">
                      {t('三个选项（每行一个）')}
                      <textarea id="scene-choices" rows="3" required></textarea>
                    </label>
                    <label className="wide">
                      {t('正确答案')}
                      <input id="scene-answer" maxLength="200" required />
                    </label>
                  </div>
                </details>

                <div id="stage-tabs" className="stage-tabs" role="group" aria-label={t('课程阶段')}></div>

                <fieldset>
                  <legend id="stage-heading">{t('学习内容')}</legend>
                  <div className="form-grid">
                    <label className="wide">
                      {t('英文内容')}
                      <textarea id="lesson-text" rows="2" maxLength="600" required lang="en"></textarea>
                    </label>
                    <label className="wide">
                      {t('中文含义')}
                      <input id="lesson-translation" maxLength="600" required />
                    </label>
                    <label className="wide">
                      {t('国际音标')}
                      <input id="lesson-ipa" maxLength="600" />
                    </label>
                    <label className="wide">
                      {t('跟读提示')}
                      <textarea id="lesson-hint" rows="2" maxLength="1000" required></textarea>
                    </label>
                  </div>
                  <details>
                    <summary>{t('口型教学音素')}</summary>
                    <p className="help">
                      {t('每个英文单词对应一行，以空格分隔音素编号。修改英文后会清空旧映射；留空时提供听读练习。自动时间轴是教学示意，不能用于判断发音准确性。')}
                    </p>
                    <textarea id="lesson-phonemes" rows="5" aria-label={t('逐词音素编号')} spellCheck="false"></textarea>
                    <p id="phoneme-guide" className="phoneme-guide"></p>
                  </details>
                </fieldset>

                <fieldset className="audio-panel">
                  <legend>{t('示范语音')}</legend>
                  <div className="form-grid">
                    <label>
                      {t('声音')}
                      <select id="audio-voice">
                        <option value="female">{t('女声')}</option>
                        <option value="male">{t('男声')}</option>
                      </select>
                    </label>
                    <label>
                      {t('音频来源')}
                      <select id="audio-source">
                        <option value="builtin">{t('内置示范音')}</option>
                        <option value="upload">{t('上传录音')}</option>
                        <option value="elevenlabs">ElevenLabs</option>
                        <option value="azure">Azure Neural TTS</option>
                      </select>
                    </label>
                    <label id="audio-mode-label" className="wide">
                      {t('播放方式')}
                      <select id="audio-mode">
                        <option value="saved">{t('预先生成并保存')}</option>
                        <option value="dynamic">{t('首次播放生成，之后复用缓存')}</option>
                      </select>
                    </label>
                  </div>
                  <p id="audio-state" className="help"></p>
                  <audio id="audio-preview" controls preload="none" aria-label={t('当前语音试听')}></audio>
                  <div className="audio-actions">
                    <button id="generate-audio" type="button">{t('生成并保存语音')}</button>
                    <label className="upload-button">
                      {t('上传 WAV / MP3')}
                      <input id="upload-audio" type="file" accept=".wav,.mp3,audio/wav,audio/mpeg" />
                    </label>
                  </div>
                  <p className="help">
                    {t('男女声分别配置。单音请保留内置示范或上传审核过的录音；每段最多 120 秒、20 MB。生成和上传会先保存当前草稿。')}
                  </p>
                </fieldset>

                <div className="publish-actions">
                  <button type="submit">{t('保存草稿')}</button>
                  <button id="publish" className="primary" type="button">{t('发布到课堂')}</button>
                  <button id="unpublish" className="quiet-danger" type="button">{t('下架课程')}</button>
                </div>
              </form>
            </section>
          </div>

          <section id="settings-panel" className="settings-panel" hidden>
            <form id="settings-form">
              <div className="settings-heading">
                <h2>{t('语音服务配置')}</h2>
                <p>{t('密钥只保存在服务端。留空保留现有密钥；保存配置后，可在课程中选择音频来源。')}</p>
              </div>

              <fieldset>
                <legend>ElevenLabs</legend>
                <p id="eleven-status" className="help"></p>
                <label>
                  {t('API 密钥')}
                  <input id="eleven-key" type="password" autoComplete="new-password" placeholder={t('留空保留当前密钥')} />
                </label>
                <label className="check">
                  <input id="eleven-clear" type="checkbox" />
                  {t('清除已保存密钥')}
                </label>
                <div className="form-grid">
                  <label className="wide">
                    {t('模型 ID')}
                    <input id="eleven-model" required placeholder="eleven_multilingual_v2" />
                  </label>
                  <label>
                    {t('女声 Voice ID')}
                    <input id="eleven-female" placeholder={t('从 ElevenLabs 复制音色 ID')} />
                  </label>
                  <label>
                    {t('男声 Voice ID')}
                    <input id="eleven-male" placeholder={t('从 ElevenLabs 复制音色 ID')} />
                  </label>
                </div>
                <p className="help">
                  <a href="https://elevenlabs.io/app/voice-library" target="_blank" rel="noopener noreferrer">{t('查找音色 ↗')}</a>
                  {t('· 发布商业课程需使用具备相应授权的套餐和声音。')}
                </p>
              </fieldset>

              <fieldset>
                <legend>Azure Neural TTS</legend>
                <p id="azure-status" className="help"></p>
                <label>
                  {t('Speech API 密钥')}
                  <input id="azure-key" type="password" autoComplete="new-password" placeholder={t('留空保留当前密钥')} />
                </label>
                <label className="check">
                  <input id="azure-clear" type="checkbox" />
                  {t('清除已保存密钥')}
                </label>
                <div className="form-grid">
                  <label className="wide">
                    {t('资源地区')}
                    <input id="azure-region" required placeholder="eastus" />
                  </label>
                  <label>
                    {t('女声音色')}
                    <input id="azure-female" placeholder="en-GB-SoniaNeural" />
                  </label>
                  <label>
                    {t('男声音色')}
                    <input id="azure-male" placeholder="en-GB-RyanNeural" />
                  </label>
                </div>
                <p className="help">
                  {t('地区必须与 Speech 资源一致。可使用 F0 免费层支持的标准神经声音；具体额度以 Azure 账户为准。')}
                </p>
              </fieldset>

              <fieldset>
                <legend>{t('生成额度')}</legend>
                <label>
                  {t('每日最多生成字符数')}
                  <input id="daily-limit" type="number" min="0" max="1000000" step="1" required />
                </label>
                <p id="usage" className="help"></p>
                <p className="help">
                  {t('按 UTC 日期统计，包括后台生成和课堂动态生成；0 表示暂停新增生成。已保存的音频仍可播放。失败请求也占用本地额度，第三方账单以其实际计费为准。')}
                </p>
              </fieldset>

              <button type="submit" className="primary">{t('保存语音配置')}</button>
            </form>
          </section>
        </section>
      </main>
    </>
  );
}

import {useMemo} from 'react';
import {t} from '../lib/i18n.js';
import {LESSON_SERIES} from '../lib/curriculum.js';
import {readProgress} from '../lib/journey.js';
import {getStudyPlan} from '../lib/study-plan.js';
import {
  AGE_ROUTES,
  LEARNED_IPA_KEY,
  LEARNED_WORDS_KEY,
  getAgeRoute,
  readAgeTrackId,
  readIdSet,
} from '../lib/age-routes.js';
import {STARTER_WORDS} from '../lib/starter-data.js';

function KpiBar({pct}) {
  return (
    <div className="kpi-bar" aria-hidden="true">
      <i style={{width: `${pct}%`}}></i>
    </div>
  );
}

export default function Parents() {
  const data = useMemo(() => {
    const progress = readProgress();
    const plan = getStudyPlan(progress);
    const activeRoute = getAgeRoute(readAgeTrackId());
    const learnedIpa = readIdSet(LEARNED_IPA_KEY);
    const learnedWords = readIdSet(LEARNED_WORDS_KEY);
    let questsDone = 0;
    try {
      const quests = JSON.parse(localStorage.getItem('phonetic-quests-v1') || '[]');
      questsDone = Array.isArray(quests) ? quests.length : 0;
    } catch { /* storage unavailable */ }
    return {plan, activeRoute, learnedIpa, learnedWords, questsDone};
  }, []);
  const {plan, activeRoute, learnedIpa, learnedWords, questsDone} = data;

  const ipaPct = Math.round((learnedIpa.size / 44) * 100);
  const wordPct = Math.round((learnedWords.size / STARTER_WORDS.length) * 100);
  const coursePct = Math.round((plan.completedCount / LESSON_SERIES.length) * 100);

  const badges = [
    [questsDone >= 1 || plan.completedCount >= 1, '🌟', t('初试啼声'), t('完成首个互动闯关或课堂')],
    [learnedIpa.size >= 7, '👄', t('短元音达人'), t('掌握至少 7 个核心音标')],
    [learnedIpa.size >= 44, '👑', t('44 音标大师'), t('点亮全部 44 个英语音标')],
    [learnedWords.size >= 60, '📚', t('核心 60 词通关'), t('认读 60 个入门高频词')],
    [learnedWords.size >= 300, '🏆', t('300+ 词汇王冠'), t('达成二三年级 300+ 词目标')],
  ];

  return (
    <>
      <main className="parents-page">
        <section className="section-heading">
          <div>
            <p className="eyebrow">{t('家长与教师参考')}</p>
            <h1>{t('科学启蒙路线、学习数据与音频说明')}</h1>
          </div>
          <a className="secondary-action" href="./starter.html">{t('进入启蒙乐园 ↗')}</a>
        </section>

        <div id="parent-progress-summary" className="parents-kpi-grid">
          <article className="kpi-card">
            <p className="eyebrow">{t('当前推荐路线')}</p>
            <div className="kpi-value">{activeRoute.label}</div>
            <p className="kpi-sub">{t('每天建议 {0} 分钟：{1}', activeRoute.dailyMinutes, activeRoute.summary)}</p>
          </article>
          <article className="kpi-card">
            <p className="eyebrow">{t('已学会音标')}</p>
            <div className="kpi-value">{learnedIpa.size} / 44</div>
            <p className="kpi-sub">{t('覆盖单元音、双元音与清浊辅音')}</p>
            <KpiBar pct={ipaPct} />
          </article>
          <article className="kpi-card">
            <p className="eyebrow">{t('已认读单词')}</p>
            <div className="kpi-value">{learnedWords.size} / {STARTER_WORDS.length}</div>
            <p className="kpi-sub">{t('含 60 基础核心词与 10 大主题拓展词')}</p>
            <KpiBar pct={wordPct} />
          </article>
          <article className="kpi-card">
            <p className="eyebrow">{t('3D 课程与打卡')}</p>
            <div className="kpi-value">{plan.completedCount} / {LESSON_SERIES.length}</div>
            <p className="kpi-sub">{t('已完成 {0} / {1} 节 3D 情景课程，连续打卡 {2} 天。', plan.completedCount, LESSON_SERIES.length, plan.streak)}</p>
            <KpiBar pct={coursePct} />
          </article>
        </div>

        <div id="parent-badges" className="parents-kpi-grid">
          {badges.map(([unlocked, icon, name, desc]) => (
            <article className="kpi-card" key={name} style={{opacity: unlocked ? 1 : 0.55}}>
              <div className="kpi-value">{icon} {name}</div>
              <p className="kpi-sub">{desc} · <strong>{unlocked ? t('已点亮') : t('待解锁')}</strong></p>
            </article>
          ))}
        </div>

        <section className="section-heading">
          <div>
            <p className="eyebrow">{t('五档分龄规划')}</p>
            <h2>{t('2 岁到 10 岁以上对照表')}</h2>
          </div>
        </section>
        <div className="route-table-wrap">
          <table className="route-table">
            <thead>
              <tr>
                <th>{t('年龄段')}</th>
                <th>{t('每天时长')}</th>
                <th>{t('核心路线')}</th>
                <th>{t('4 周重点安排')}</th>
                <th>{t('阶段检验标准')}</th>
              </tr>
            </thead>
            <tbody id="route-table-body">
              {AGE_ROUTES.map(route => (
                <tr key={route.id}>
                  <td><strong>{route.label}</strong><br /><small>{route.subtitle}</small></td>
                  <td><strong>{route.dailyMinutes} {t('分钟')}</strong></td>
                  <td>{route.summary}</td>
                  <td>
                    {route.weeks.map((week, index) => (
                      <span key={week.week}>
                        {index > 0 && <br />}
                        {week.title}
                      </span>
                    ))}
                  </td>
                  <td>{route.milestone}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="parents-grid">
          <article className="parent-card">
            <p className="eyebrow">{t('发音音源')}</p>
            <h3>{t('发音音频现状与局限')}</h3>
            <ul>
              <li>{t('内置 44 个英式单音为词典隔离录音，26 个英式字母与 10 组情景课程使用 Kokoro v1.0 英式神经网络语音（bf_emma / bm_george）。')}</li>
              <li>{t('启蒙乐园中的美式单音与美式字母由 Kokoro 美式女声（af_bella）本地合成；爆破音与破擦音单念时可能带轻微轻元音，摩擦音较长，属于合成语音正常特性，建议家长和教师先试听确认。')}</li>
              <li>{t('326 个扩展词与拼读例词优先调用设备浏览器自带语音引擎，不同系统与浏览器的音色和口音会有差异。')}</li>
            </ul>
          </article>
          <article className="parent-card">
            <p className="eyebrow">{t('合规与署名')}</p>
            <h3>{t('公开授权音频与法务提醒')}</h3>
            <ul>
              <li><strong>{t('维基共享资源（Wikimedia Commons）')}</strong>{t('：部分单音为 CC BY-SA 3.0，使用或剪辑需按同协议署名发布；为通用 IPA（缺英语双元音），录音人不统一，需逐文件核对授权。')}</li>
              <li><strong>UCLA Phonetics Lab Archive</strong>{t('：仅限非商业用途。')}</li>
              <li><strong>{t('IPA 官方手册音频')}</strong>{t('：仅允许个人学习使用，不可直接随公开商业产品分发。')}</li>
              <li><strong>{t('Kokoro 语音模型')}</strong>{t('：模型权重为 Apache 2.0，推理封装代码为 MIT；对外公开或商业发布前，建议再核对许可证原文与音频分发条款。')}</li>
            </ul>
          </article>
          <article className="parent-card">
            <p className="eyebrow">{t('隐私与教学法')}</p>
            <h3>{t('隐私与陪伴建议')}</h3>
            <ul>
              <li>{t('所有课程完成记录、已学会音标、已认读 326 词和每日打卡仅保存在当前设备的浏览器（localStorage），不上传服务器。')}</li>
              <li>{t('「已完成」或「已学会」用于激励孩子记录练习过程，不代表自动发音评分。')}</li>
              <li>{t('2–5 岁重点在于磨耳朵与建立兴趣，切勿过早强迫记忆音标符号；6–7 岁可在第 4 周用 3D 口型温和引入 7 个短元音。')}</li>
            </ul>
          </article>
        </div>
      </main>

      <footer className="school-footer">
        <span><a href="./index.html">{t('← 返回首页课程')}</a> · <a href="./starter.html">{t('前往英语启蒙乐园 ↗')}</a></span>
        <span>{t('教学辅助资料 ·')} <a href="./admin.html">{t('课程后台管理')}</a></span>
      </footer>
    </>
  );
}

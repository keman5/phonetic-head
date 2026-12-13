import {t} from './i18n.js';
import {PHONEMES} from './phonemes.js';
import {escapeHTML as html} from './html.js';
import {guideFor} from './phoneme-guide.js';
import {
 loadMastery,saveMastery,recordAnswer,phonemeStatus,isDue,masterySummary,
 buildDiagnosis,buildReview,buildPairRound,
} from './mastery.js';

// Diagnosis, spaced review and minimal-pair rounds share one quiz surface;
// only the question source and the end-of-session summary differ.
const STATUS_LABEL={untested:()=>t('未测'),weak:()=>t('弱音'),learning:()=>t('复习中'),mastered:()=>t('已掌握')};
const MODE_TITLE={diagnosis:()=>t('听辨诊断'),review:()=>t('今日复习 · 错音本'),pairs:()=>t('最小对立对闯关')};

export function renderTraining(panel,ctx){
 let mastery=loadMastery();
 let session=null;

 const summary=()=>masterySummary(mastery);
 const weakChips=ids=>ids.map(id=>`<button type="button" class="weak-chip" data-hear="${id}">/${html(PHONEMES[id].ipa)}/ ${html(PHONEMES[id].word)}</button>`).join('');

 function renderHome(){
  session=null;
  const now=Date.now(),sum=summary();
  const reviewCount=Math.min(12,new Set([...sum.due,...sum.weak]).size||12);
  panel.innerHTML=`
   <div class="panel-header">
    <div><h2>${t('听辨训练')}</h2>
    <p>${t('先诊断出听不清的音，再按间隔复习错音，最后用最小对立对把耳朵练准。')}</p></div>
    <span class="panel-count-badge">${t('已测 {0} / 44',sum.tested)}</span>
   </div>
   <div class="training-modes">
    <article class="starter-card training-mode">
     <h3>🩺 ${t('听辨诊断')}</h3>
     <p class="card-desc">${t('16 道题：听单词选词、听单音选音标，约 2 分钟测出弱音。')}</p>
     ${mastery.diagnosis?`<p class="training-note">${t('上次诊断：答对 {0} / {1}',mastery.diagnosis.correct,mastery.diagnosis.total)}</p>`:''}
     <button type="button" class="play-btn training-start" data-mode="diagnosis">${t('开始诊断')}</button>
    </article>
    <article class="starter-card training-mode">
     <h3>📒 ${t('今日复习 · 错音本')}</h3>
     <p class="card-desc">${t('到期的音先复习，答错的音自动回错音本；连续答对，间隔从 10 分钟拉长到 30 天。')}</p>
     <p class="training-note">${t('今日到期 {0} 个 · 弱音 {1} 个',sum.due.length,sum.weak.length)}</p>
     <button type="button" class="play-btn training-start" data-mode="review">${t('复习 {0} 题',reviewCount)}</button>
    </article>
    <article class="starter-card training-mode">
     <h3>👂 ${t('最小对立对闯关')}</h3>
     <p class="card-desc">${t('ship 还是 sheep？听一遍，点你听到的词，一轮 10 题。')}</p>
     <p class="training-note">${t('优先练弱音和到期音')}</p>
     <button type="button" class="play-btn training-start" data-mode="pairs">${t('开始闯关')}</button>
    </article>
   </div>
   <section class="weak-map" aria-label="${t('弱音地图')}">
    <div class="weak-map-head"><h3>${t('弱音地图')}</h3>
     <p class="training-legend">
      <span><i class="dot is-weak"></i>${t('弱音')}</span>
      <span><i class="dot is-learning"></i>${t('复习中')}</span>
      <span><i class="dot is-mastered"></i>${t('已掌握')}</span>
      <span><i class="dot is-untested"></i>${t('未测')}</span>
      <span>${t('点音标听单音')}</span>
     </p></div>
    <div class="weak-grid">
     ${Object.values(PHONEMES).map(p=>{
       const status=phonemeStatus(mastery,p.id,now);
       const due=isDue(mastery,p.id,now);
       return `<button type="button" class="weak-cell is-${status}${due?' is-due':''}" data-hear="${p.id}" title="${html(p.word)} · ${STATUS_LABEL[status]()}${due?' · '+t('今日到期'):''}"><b>/${html(p.ipa)}/</b><small>${html(p.word)}</small></button>`;
     }).join('')}
    </div>
    ${sum.weak.length?`<p class="training-note">${t('当前弱音：')} ${weakChips(sum.weak)}</p>`:''}
   </section>`;
  panel.querySelectorAll('.training-start').forEach(btn=>btn.onclick=()=>start(btn.dataset.mode));
  panel.querySelectorAll('[data-hear]').forEach(btn=>btn.onclick=()=>ctx.playPhoneme(btn.dataset.hear,btn));
 }

 function start(mode){
  mastery=loadMastery();
  const questions=mode==='diagnosis'?buildDiagnosis()
   :mode==='review'?buildReview(mastery)
   :buildPairRound(mastery,10,'weak');
  if(!questions.length){renderHome();return;}
  session={mode,questions,index:0,correct:0,answered:false,retried:new Set()};
  renderQuestion(true);
 }

 function playPrompt(btn){
  const question=session.questions[session.index];
  if(question.kind==='pair')ctx.speakText(question.promptWord,btn);
  else ctx.playPhoneme(question.targetId,btn);
 }

 function renderQuestion(autoplay=false){
  const question=session.questions[session.index];
  session.answered=false;
  const isPair=question.kind==='pair';
  panel.innerHTML=`
   <div class="panel-header">
    <div><h2>${MODE_TITLE[session.mode]()}</h2>
    <p>${isPair?t('听一遍，点你听到的词。'):t('听单音，选出这个音标。')}</p></div>
    <span class="panel-count-badge">${session.index+1} / ${session.questions.length} · ✓ ${session.correct}</span>
   </div>
   <div class="quiz-progress" aria-hidden="true"><i style="width:${Math.round(session.index/session.questions.length*100)}%"></i></div>
   <div class="quiz-arena">
    <button type="button" class="quiz-play" id="quiz-play">🔊 ${t('听一听')}</button>
    <div class="quiz-choices ${isPair?'is-pair':'is-identify'}">
     ${question.choices.map((choice,index)=>isPair
       ?`<button type="button" class="quiz-choice" data-choice="${index}"><span class="quiz-emoji" aria-hidden="true">${choice.emoji}</span><b>${html(choice.word)}</b><small class="quiz-reveal" hidden>/${html(choice.ipa)}/ · ${html(choice.meaning)}</small></button>`
       :`<button type="button" class="quiz-choice" data-choice="${index}"><b>/${html(choice.ipa)}/</b><small class="quiz-reveal" hidden>${html(choice.word)}</small></button>`).join('')}
    </div>
    <div class="quiz-feedback" id="quiz-feedback" role="status"></div>
    <div class="quiz-actions">
     <button type="button" id="quiz-quit">${t('结束本轮')}</button>
     <button type="button" id="quiz-next" class="play-btn" hidden>${session.index+1>=session.questions.length?t('看结果'):t('下一题')}</button>
    </div>
   </div>`;
  panel.querySelector('#quiz-play').onclick=e=>playPrompt(e.currentTarget);
  panel.querySelector('#quiz-quit').onclick=renderHome;
  panel.querySelector('#quiz-next').onclick=()=>{
   session.index++;
   if(session.index>=session.questions.length)renderResult();
   else renderQuestion(true);
  };
  panel.querySelectorAll('[data-choice]').forEach(btn=>btn.onclick=()=>answer(Number(btn.dataset.choice),btn));
  if(autoplay)playPrompt(panel.querySelector('#quiz-play'));
 }

 function answer(choiceIndex,btn){
  if(session.answered)return;
  session.answered=true;
  const question=session.questions[session.index];
  const chosen=question.choices[choiceIndex];
  const correct=choiceIndex===question.answerIndex;
  if(correct)session.correct++;
  // Only the first attempt at each question counts toward mastery; a wrong
  // answer re-queues the question once later in the round as pure practice.
  if(!question.retry){
   recordAnswer(mastery,question.targetId,chosen.id,correct);
   saveMastery(mastery);
   ctx.onMasteryChange?.();
   if(!correct&&session.mode!=='diagnosis'&&!session.retried.has(question)){
    session.retried.add(question);
    const again={...question,retry:true};
    session.questions.splice(Math.min(session.questions.length,session.index+3),0,again);
   }
  }
  panel.querySelectorAll('[data-choice]').forEach((el,index)=>{
   el.disabled=true;
   el.querySelector('.quiz-reveal').hidden=false;
   if(index===question.answerIndex)el.classList.add('is-correct');
   else if(index===choiceIndex)el.classList.add('is-wrong');
  });
  const target=PHONEMES[question.targetId];
  const pitfall=guideFor(question.targetId)?.sections.at(-1)?.text||'';
  const heard=question.kind==='pair'
   ?`${question.promptWord} /${question.choices[question.answerIndex].ipa}/`
   :`/${target.ipa}/ · ${target.word}`;
  panel.querySelector('#quiz-feedback').innerHTML=
   `<b>${correct?t('答对啦！'):t('差一点。')}</b> ${t('你听到的是')} <b>${html(heard)}</b>${correct?'':` · ${html(pitfall)}`}`;
  const next=panel.querySelector('#quiz-next');
  next.hidden=false;next.focus();
 }

 function renderResult(){
  const total=session.questions.filter(q=>!q.retry).length;
  const mode=session.mode,correct=session.correct;
  if(mode==='diagnosis'){
   mastery.diagnosis={at:Date.now(),total,correct};
   saveMastery(mastery);
  }
  const sum=summary();
  session=null;
  panel.innerHTML=`
   <div class="panel-header">
    <div><h2>${MODE_TITLE[mode]()} · ${t('完成')}</h2>
    <p>${t('答对 {0} / {1} 题。',correct,total)}${sum.weak.length?t('弱音已经记进错音本，按间隔回来复习。'):t('暂时没有弱音，继续保持。')}</p></div>
    <span class="panel-count-badge">${t('已掌握 {0} / 44',sum.mastered)}</span>
   </div>
   ${sum.weak.length?`<section class="weak-map"><h3>${t('当前弱音')}</h3><p class="training-note">${weakChips(sum.weak)}</p></section>`:''}
   <div class="quiz-actions is-result">
    ${sum.weak.length||sum.due.length?`<button type="button" class="play-btn" data-mode="review">${t('马上复习错音')}</button>`:''}
    <button type="button" data-mode="${mode}">${t('再来一轮')}</button>
    <button type="button" id="quiz-home">${t('回到听辨训练')}</button>
   </div>`;
  panel.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>start(btn.dataset.mode));
  panel.querySelector('#quiz-home').onclick=renderHome;
  panel.querySelectorAll('[data-hear]').forEach(btn=>btn.onclick=()=>ctx.playPhoneme(btn.dataset.hear,btn));
  ctx.onMasteryChange?.();
 }

 renderHome();
}

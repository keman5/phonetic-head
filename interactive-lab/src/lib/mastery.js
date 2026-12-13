import {locale} from './i18n.js';
import {PHONEMES} from './phonemes.js';
import {CONTRASTS} from './teaching.js';

// Listening diagnosis, per-phoneme spaced review and minimal-pair training
// share one mastery record: every answer updates the target phoneme (and, on
// a miss, the phoneme it was confused with), and the schedule below decides
// when that phoneme is due again.
export const MASTERY_KEY='phonetic-mastery-v1';
export const REVIEW_INTERVALS_MS=[10*60e3,86400e3,3*86400e3,7*86400e3,14*86400e3,30*86400e3];

// Minimal pairs for the confusions learners actually make. Words are read by
// the same speech engine as the word cards; emoji and meaning let younger
// learners answer by picture instead of spelling.
const pair=(a,b,wordA,ipaA,emojiA,zhA,enA,wordB,ipaB,emojiB,zhB,enB)=>({
 a,b,words:[{id:a,word:wordA,ipa:ipaA,emoji:emojiA,zh:zhA,en:enA},{id:b,word:wordB,ipa:ipaB,emoji:emojiB,zh:zhB,en:enB}],
});
export const MINIMAL_PAIRS=[
 pair('i','ih','sheep','ʃiːp','🐑','绵羊','sheep','ship','ʃɪp','🚢','船','ship'),
 pair('e','ae','pen','pen','🖊️','钢笔','pen','pan','pæn','🍳','平底锅','frying pan'),
 pair('ae','uh','cap','kæp','🧢','帽子','cap','cup','kʌp','☕','杯子','cup'),
 pair('uh','ah','cut','kʌt','✂️','剪','cut','cart','kɑːt','🛒','手推车','cart'),
 pair('o','aw','cot','kɒt','🛏️','婴儿床','cot','caught','kɔːt','🧤','抓住','caught'),
 pair('uu','u','full','fʊl','🥛','满的','full','fool','fuːl','🤡','傻瓜','fool'),
 pair('er','aw','bird','bɜːd','🐦','鸟','bird','board','bɔːd','🪧','板子','board'),
 pair('ei','ai','late','leɪt','🕐','迟到','late','light','laɪt','💡','灯光','light'),
 pair('au','ou','now','naʊ','⏰','现在','now','know','nəʊ','🧠','知道','know'),
 pair('ia','ea','ear','ɪə','👂','耳朵','ear','air','eə','💨','空气','air'),
 pair('oi','ai','boy','bɔɪ','👦','男孩','boy','by','baɪ','👋','在旁边','by'),
 pair('p','b','pig','pɪɡ','🐷','猪','pig','big','bɪɡ','🐘','大的','big'),
 pair('t','d','ten','ten','🔟','十','ten','den','den','🦁','兽穴','den'),
 pair('k','g','coat','kəʊt','🧥','外套','coat','goat','ɡəʊt','🐐','山羊','goat'),
 pair('f','v','fan','fæn','🪭','扇子','fan','van','væn','🚐','厢式货车','van'),
 pair('v','w','vest','vest','🦺','背心','vest','west','west','🧭','西边','west'),
 pair('b','v','berry','ˈberi','🍓','浆果','berry','very','ˈveri','⭐','非常','very'),
 pair('theta','s','think','θɪŋk','💭','想','think','sink','sɪŋk','🚰','水槽','sink'),
 pair('dh','z','breathe','briːð','🌬️','呼吸','breathe','breeze','briːz','🍃','微风','breeze'),
 pair('theta','f','three','θriː','3️⃣','三','three','free','friː','🕊️','自由的','free'),
 pair('s','sh','sea','siː','🌊','大海','sea','she','ʃiː','👧','她','she'),
 pair('sh','ch','ship','ʃɪp','🚢','船','ship','chip','tʃɪp','🍟','薯条','chip'),
 pair('ch','jh','cheap','tʃiːp','💰','便宜的','cheap','jeep','dʒiːp','🚙','吉普车','jeep'),
 pair('t','ch','tin','tɪn','🥫','罐头','tin','chin','tʃɪn','😀','下巴','chin'),
 pair('j','jh','yet','jet','⏳','还','yet','jet','dʒet','✈️','喷气机','jet'),
 pair('l','r','light','laɪt','💡','灯光','light','right','raɪt','➡️','右边','right'),
 pair('n','ng','thin','θɪn','📏','瘦的','thin','thing','θɪŋ','📦','东西','thing'),
 pair('n','l','night','naɪt','🌙','夜晚','night','light','laɪt','💡','灯光','light'),
 pair('m','n','team','tiːm','⚽','队伍','team','teen','tiːn','🧑','青少年','teenager'),
 pair('s','z','rice','raɪs','🍚','米饭','rice','rise','raɪz','🌅','上升','rise'),
 pair('h','ae','hat','hæt','🎩','帽子','hat','at','æt','📍','在','at'),
];

export function emptyMastery(){return {version:1,phonemes:{},diagnosis:null};}
function cleanRecord(raw){
 if(!raw||typeof raw!=='object')return null;
 const num=value=>Number.isFinite(value)&&value>=0?value:0;
 return {seen:num(raw.seen),correct:num(raw.correct),wrong:num(raw.wrong),streak:num(raw.streak),
  level:Math.min(REVIEW_INTERVALS_MS.length-1,Math.floor(num(raw.level))),due:num(raw.due),last:num(raw.last)};
}
export function loadMastery(storage){
 try{
  const raw=JSON.parse((storage||localStorage).getItem(MASTERY_KEY)||'null');
  if(!raw||typeof raw!=='object')return emptyMastery();
  const phonemes={};
  for(const [id,record] of Object.entries(raw.phonemes||{})){
   const clean=PHONEMES[id]?cleanRecord(record):null;
   if(clean&&clean.seen>0)phonemes[id]=clean;
  }
  const diagnosis=raw.diagnosis&&Number.isFinite(raw.diagnosis.at)
   ?{at:raw.diagnosis.at,total:raw.diagnosis.total||0,correct:raw.diagnosis.correct||0}:null;
  return {version:1,phonemes,diagnosis};
 }catch{return emptyMastery();}
}
export function saveMastery(state,storage){
 try{(storage||localStorage).setItem(MASTERY_KEY,JSON.stringify(state));return true;}catch{return false;}
}

function recordOne(state,id,correct,now){
 const record=state.phonemes[id]||(state.phonemes[id]={seen:0,correct:0,wrong:0,streak:0,level:0,due:0,last:0});
 record.seen++;record.last=now;
 if(correct){
  record.correct++;record.streak++;
  record.level=Math.min(REVIEW_INTERVALS_MS.length-1,record.level+1);
 }else{
  record.wrong++;record.streak=0;
  record.level=Math.max(0,record.level-1);
 }
 record.due=now+REVIEW_INTERVALS_MS[record.level];
 return record;
}
// A miss counts against both the target and the phoneme it was confused
// with, so the pair comes back in review from either side.
export function recordAnswer(state,targetId,chosenId,correct,now=Date.now()){
 if(!PHONEMES[targetId])return state;
 recordOne(state,targetId,correct,now);
 if(!correct&&chosenId&&chosenId!==targetId&&PHONEMES[chosenId])recordOne(state,chosenId,false,now);
 return state;
}

export function phonemeStatus(state,id,now=Date.now()){
 const record=state.phonemes[id];
 if(!record||!record.seen)return 'untested';
 if(record.level>=4&&record.correct/record.seen>=.7)return 'mastered';
 if(record.level<3&&record.correct/record.seen<.7)return 'weak';
 return 'learning';
}
export function isDue(state,id,now=Date.now()){
 const record=state.phonemes[id];
 return Boolean(record&&record.seen&&record.due<=now);
}
export function masterySummary(state,now=Date.now()){
 const ids=Object.keys(PHONEMES);
 const weak=ids.filter(id=>phonemeStatus(state,id,now)==='weak');
 const due=ids.filter(id=>isDue(state,id,now));
 return {
  tested:ids.filter(id=>state.phonemes[id]?.seen).length,
  weak,due,
  mastered:ids.filter(id=>phonemeStatus(state,id,now)==='mastered').length,
  total:ids.length,
 };
}

const shuffle=(list,rng)=>{const out=[...list];for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;};
function pairQuestion(pairItem,rng,focusId){
 const side=focusId?(pairItem.words[0].id===focusId?0:1):(rng()<.5?0:1);
 const target=pairItem.words[side],other=pairItem.words[1-side];
 const choices=shuffle(pairItem.words,rng).map(word=>({...word,meaning:locale==='en'?word.en:word.zh}));
 return {kind:'pair',targetId:target.id,confusedId:other.id,promptWord:target.word,choices,
  answerIndex:choices.findIndex(choice=>choice.id===target.id)};
}
function identifyQuestion(targetId,rng){
 const contrast=CONTRASTS[targetId];
 const pool=Object.keys(PHONEMES).filter(id=>id!==targetId&&id!==contrast);
 const distractors=[contrast,...shuffle(pool,rng).slice(0,2)].filter(Boolean);
 const choices=shuffle([targetId,...distractors],rng).map(id=>({id,ipa:PHONEMES[id].ipa,word:PHONEMES[id].word}));
 return {kind:'identify',targetId,confusedId:contrast||null,promptWord:null,choices,
  answerIndex:choices.findIndex(choice=>choice.id===targetId)};
}
export function pairsFor(id){return MINIMAL_PAIRS.filter(item=>item.a===id||item.b===id);}

// Diagnosis: mostly minimal pairs (the ear test that matters), plus single
// sounds for phonemes no pair covers, so every result feeds the weak map.
export function buildDiagnosis(count=16,rng=Math.random){
 const pairCount=Math.max(1,count-4);
 const questions=shuffle(MINIMAL_PAIRS,rng).slice(0,pairCount).map(item=>pairQuestion(item,rng));
 const covered=new Set(MINIMAL_PAIRS.flatMap(item=>[item.a,item.b]));
 const uncovered=Object.keys(PHONEMES).filter(id=>!covered.has(id));
 const singles=shuffle([...uncovered,...Object.keys(PHONEMES)],rng)
  .filter((id,index,list)=>list.indexOf(id)===index).slice(0,count-questions.length);
 return shuffle([...questions,...singles.map(id=>identifyQuestion(id,rng))],rng);
}

// Review: due phonemes first, then weak, then untested; each becomes a pair
// question when a pair exists, otherwise a single-sound identification.
export function buildReview(state,count=12,now=Date.now(),rng=Math.random){
 const summary=masterySummary(state,now);
 const ranked=[...summary.due,...summary.weak.filter(id=>!summary.due.includes(id)),
  ...Object.keys(PHONEMES).filter(id=>phonemeStatus(state,id,now)==='untested')];
 const questions=[];
 for(const id of ranked){
  if(questions.length>=count)break;
  const pairs=pairsFor(id);
  questions.push(pairs.length?pairQuestion(pairs[Math.floor(rng()*pairs.length)],rng,id):identifyQuestion(id,rng));
 }
 return questions;
}

// Free minimal-pair rounds; focus 'weak' restricts to pairs touching a weak
// or due phoneme, falling back to all pairs when there is nothing weak yet.
export function buildPairRound(state,count=10,focus='all',now=Date.now(),rng=Math.random){
 let pool=MINIMAL_PAIRS;
 if(focus==='weak'){
  const summary=masterySummary(state,now);
  const hot=new Set([...summary.weak,...summary.due]);
  const filtered=MINIMAL_PAIRS.filter(item=>hot.has(item.a)||hot.has(item.b));
  if(filtered.length)pool=filtered;
 }
 return shuffle(pool,rng).slice(0,Math.min(count,pool.length)).map(item=>pairQuestion(item,rng));
}

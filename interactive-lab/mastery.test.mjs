import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PHONEMES} from './src/lib/phonemes.js';
import {
 MINIMAL_PAIRS,emptyMastery,loadMastery,saveMastery,recordAnswer,
 phonemeStatus,isDue,masterySummary,buildDiagnosis,buildReview,buildPairRound,REVIEW_INTERVALS_MS,
} from './src/lib/mastery.js';

const seeded=seed=>{let s=seed;return()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648;};};

test('minimal pairs reference real phonemes with distinct words and meanings',()=>{
 assert(MINIMAL_PAIRS.length>=24);
 for(const item of MINIMAL_PAIRS){
  assert(PHONEMES[item.a]&&PHONEMES[item.b]&&item.a!==item.b,item.a+'/'+item.b);
  assert.equal(item.words.length,2);
  assert.notEqual(item.words[0].word,item.words[1].word);
  for(const word of item.words){
   assert(word.ipa&&word.emoji&&word.zh&&word.en,word.word);
   assert(!/\p{Script=Han}/u.test(word.en),word.word);
  }
 }
});

test('answers schedule spaced review; misses also count against the confused phoneme',()=>{
 const state=emptyMastery(),now=1_000_000;
 recordAnswer(state,'i','ih',false,now);
 assert.equal(phonemeStatus(state,'i',now),'weak');
 assert.equal(phonemeStatus(state,'ih',now),'weak');
 assert(isDue(state,'i',now+REVIEW_INTERVALS_MS[0]));
 assert(!isDue(state,'i',now+1));
 for(let i=0;i<5;i++)recordAnswer(state,'i','i',true,now+i);
 assert.equal(phonemeStatus(state,'i',now),'mastered');
 assert.equal(state.phonemes.i.due,now+4+REVIEW_INTERVALS_MS.at(-1));
 const summary=masterySummary(state,now);
 assert.equal(summary.tested,2);assert.deepEqual(summary.weak,['ih']);assert.equal(summary.mastered,1);
});

test('diagnosis, review and pair rounds build answerable questions',()=>{
 const diagnosis=buildDiagnosis(16,seeded(7));
 assert.equal(diagnosis.length,16);
 for(const q of diagnosis){
  assert(PHONEMES[q.targetId]);
  assert(q.choices.length>=2);
  assert.equal(q.choices[q.answerIndex].id,q.targetId);
  if(q.kind==='pair')assert(q.promptWord);
 }
 const state=emptyMastery(),now=Date.now();
 recordAnswer(state,'sh','ch',false,now-86400e3);
 const review=buildReview(state,12,now,seeded(3));
 assert(review.length>=2);
 assert(['sh','ch'].includes(review[0].targetId),'due/weak phonemes lead the review');
 const weakRound=buildPairRound(state,10,'weak',now,seeded(5));
 assert(weakRound.every(q=>['sh','ch'].includes(q.targetId)||['sh','ch'].includes(q.confusedId)));
 const round=buildPairRound(emptyMastery(),10,'all',now,seeded(5));
 assert.equal(round.length,10);
 assert(round.every(q=>q.kind==='pair'));
});

test('mastery persists through storage and ignores corrupt records',()=>{
 const store=new Map();
 const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const state=emptyMastery();
 recordAnswer(state,'theta','s',false,1234);
 state.diagnosis={at:2000,total:16,correct:11};
 assert(saveMastery(state,storage));
 const loaded=loadMastery(storage);
 assert.equal(loaded.phonemes.theta.wrong,1);
 assert.equal(loaded.diagnosis.correct,11);
 store.set('phonetic-mastery-v1',JSON.stringify({phonemes:{nope:{seen:3},i:{seen:'x'}},diagnosis:{at:'soon'}}));
 const cleaned=loadMastery(storage);
 assert.deepEqual(Object.keys(cleaned.phonemes),[]);
 assert.equal(cleaned.diagnosis,null);
 store.set('phonetic-mastery-v1','{broken');
 assert.deepEqual(loadMastery(storage),emptyMastery());
});

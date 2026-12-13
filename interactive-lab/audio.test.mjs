import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {SOUNDS} from './src/lib/motion.js';
import {PHONEMES} from './src/lib/phonemes.js';

const root=new URL('./public/assets/audio/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',root)));
function wave(path){
 const b=readFileSync(new URL(path,root));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WAVE');
 let format,data;
 for(let at=12;at+8<=b.length;){const n=b.readUInt32LE(at+4),chunk=b.subarray(at+8,at+8+n),id=b.toString('ascii',at,at+4);if(id==='fmt ')format=chunk;if(id==='data')data=chunk;at+=8+n+(n%2);}
 assert(format&&data);assert.equal(format.readUInt16LE(0),1);assert.equal(format.readUInt16LE(2),1);assert.equal(format.readUInt16LE(14),16);
 return {b,data,rate:format.readUInt32LE(4),duration:data.length/2/format.readUInt32LE(4)};
}
test('both voices contain audible PCM for every supported sound, with accurate durations',()=>{
 assert.equal(Object.keys(SOUNDS).length,71);assert(!SOUNDS.p);
 for(const [voice,v] of Object.entries(manifest.voices)){
  assert.deepEqual(Object.keys(v.entries).sort(),Object.keys(SOUNDS).map(s=>s.replace(':','-')).sort());
  const files=readdirSync(new URL(voice+'/',root)).filter(name=>name.startsWith('ipa-')&&name.endsWith('.wav'));
  assert.deepEqual(files.sort(),Object.keys(PHONEMES).map(id=>'ipa-'+id+'.wav').sort());
  for(const [key,e] of Object.entries(v.entries)){
   const w=wave(voice+'/'+key+'.wav');assert.equal(w.rate,manifest.sampleRate);assert(Math.abs(w.duration-e.duration)<1e-6);
   assert.equal(createHash('sha256').update(w.b).digest('hex'),e.sha256);
   let energy=0,active=0;for(let i=0;i<w.data.length;i+=2){const n=w.data.readInt16LE(i);energy+=n*n;if(Math.abs(n)>40)active++;}
   assert(active>100&&energy>1e6,voice+'/'+key+' must contain sound');
  }
 }
});
test('all 44 dictionary recordings are shared across voices',()=>{
 const {female,male}=manifest.voices;
 for(const {id,ipa} of Object.values(PHONEMES)){
  const key='ipa-'+id;
  const a=female.entries[key],b=male.entries[key];
  assert.equal(a.sourceFile,ipa+'_isolation.mp3');
  assert.match(a.sourceSha256,/^[0-9a-f]{64}$/);
  assert.deepEqual(a,b,key);
 }
});
test('alphabet intervals correspond exactly to the individual letter recordings',()=>{
 for(const [voice,v] of Object.entries(manifest.voices)){
  const alphabet=wave(voice+'/alphabet.wav');const segments=v.entries.alphabet.segments;
  assert.equal(segments.map(s=>s.letter).join(''),'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  for(const s of segments){const w=wave(voice+'/letter-'+s.letter+'.wav');assert(Math.abs(s.end-s.start-w.duration)<1e-6);const at=Math.round(s.start*alphabet.rate)*2;assert.deepEqual(alphabet.data.subarray(at,at+w.data.length),w.data);}
 }
});
test('letter recordings use British neural voices without clipping',()=>{
 for(const [voice,voiceId] of [['female','bf_emma'],['male','bm_george']]){
  for(const [key,entry] of Object.entries(manifest.voices[voice].entries).filter(([key])=>key.startsWith('letter-'))){
   assert.match(entry.engine,/Kokoro/);assert.equal(entry.engineVoice,voiceId);
   const {data,duration}=wave(voice+'/'+key+'.wav');
   assert(duration>.3&&duration<4,key+' should be one short letter name');
   for(let at=0;at<data.length;at+=2)assert(Math.abs(data.readInt16LE(at))<32000,key+' clips');
  }
 }
});
test('long and short vowels use distinct recordings with accurate active durations',()=>{
 function activeDuration(w){
  let first=-1,last=0;
  for(let at=0;at<w.data.length;at+=2)if(Math.abs(w.data.readInt16LE(at))>40){if(first<0)first=at/2;last=at/2;}
  return (last-first+1)/w.rate;
 }
 for(const [voice,{entries}] of Object.entries(manifest.voices)){
  for(const [long,short] of [['i','ih'],['u','uu']]){
   const a=entries['ipa-'+long],b=entries['ipa-'+short];
   assert.notEqual(a.sha256,b.sha256);
   const longDuration=activeDuration(wave(voice+'/ipa-'+long+'.wav'));
   const shortDuration=activeDuration(wave(voice+'/ipa-'+short+'.wav'));
   assert(longDuration>shortDuration,voice+' '+long+'/'+short);
   assert(Math.abs(a.activeDuration-longDuration)<1e-6);
   assert(Math.abs(b.activeDuration-shortDuration)<1e-6);
  }
 }
});

test('isolated phonemes have audible peaks with headroom',()=>{
 for(const [voice,{entries}] of Object.entries(manifest.voices)){
  for(const key of Object.keys(entries).filter(key=>key.startsWith('ipa-'))){
   const {data}=wave(voice+'/'+key+'.wav');
   let peak=0;
   for(let at=0;at<data.length;at+=2)peak=Math.max(peak,Math.abs(data.readInt16LE(at)));
   assert(peak>=16384,voice+'/'+key+' is too quiet');
   assert(peak<32000,voice+'/'+key+' clips');
  }
 }
});

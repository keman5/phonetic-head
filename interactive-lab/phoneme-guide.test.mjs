import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PHONEMES} from './src/lib/phonemes.js';
import {PHONEME_GUIDE,guideFor,guideNotes,guideContrasts} from './src/lib/phoneme-guide.js';
import {lessonFor} from './src/lib/teaching.js';

test('detailed British guide covers exactly the 44 phonemes, vowels in four notes and consonants in three',()=>{
 assert.deepEqual(Object.keys(PHONEME_GUIDE).sort(),Object.keys(PHONEMES).sort());
 for(const p of Object.values(PHONEMES)){
  const guide=PHONEME_GUIDE[p.id];
  const vowel=['vowel','diphthong'].includes(p.category);
  assert.equal(guide.zh.length,vowel?4:3,p.id+' zh sections');
  assert.equal(guide.en.length,guide.zh.length,p.id+' en sections');
  assert.match(guide.examples,/\/.+\//,p.id+' examples carry IPA');
  for(const text of [...guide.zh,...guide.en]){
   assert(text.length>=5,p.id+' note too short: '+text);
  }
  for(const text of guide.en)assert(!/\p{Script=Han}/u.test(text),p.id+' untranslated: '+text);
  const localized=guideFor(p.id);
  assert.equal(localized.sections.length,guide.zh.length,p.id);
  for(const section of localized.sections)assert(section.label&&section.text,p.id);
  assert.equal(lessonFor(p.id).guide.examples,guide.examples,p.id+' lesson guide');
 }
 assert.equal(guideFor('missing'),null);
});

test('guide notes frame the accent and contrasts name the confusable pairs',()=>{
 const notes=guideNotes();
 assert.equal(notes.length,5);
 for(const note of notes)assert(note.title&&note.text.length>=20,note.title);
 assert.match(notes[0].title+notes[0].text,/RP|英式|British/);
 const contrasts=guideContrasts();
 assert.equal(contrasts.length,17);
 for(const row of contrasts){
  assert.match(row.pair,/\/.+\//,row.pair);
  assert(row.note.length>=8&&row.words.includes('/'),row.pair);
 }
});

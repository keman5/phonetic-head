import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {LETTERS, PHONEMES} from './src/lib/phonemes.js';
import {LESSONS} from './src/lib/curriculum.js';
import {
  AGE_ROUTES,
  SEVEN_SHORT_VOWELS,
  getAgeRoute,
  readAgeTrackId,
  writeAgeTrackId,
  readDailyChecklist,
  toggleDailyTask,
  readStarterPrefs,
  writeStarterPrefs,
} from './src/lib/age-routes.js';
import {
  STARTER_LETTERS,
  PHONICS_GROUPS,
  WORD_THEMES,
  STARTER_WORDS,
  STARTER_SONGS,
} from './src/lib/starter-data.js';
import {
  buildUnitsForAge,
  buildQuestSteps,
  readCompletedQuests,
  markQuestCompleted,
} from './src/lib/quest-engine.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: key => map.has(key) ? map.get(key) : null,
    setItem: (key, value) => map.set(key, String(value)),
  };
}

test('five age routes include 4 weeks, 3 daily tasks, milestones and valid short vowels', () => {
  assert.deepEqual(AGE_ROUTES.map(r => r.id), ['2-3', '4-5', '6-7', '8-9', '10+']);
  assert.equal(SEVEN_SHORT_VOWELS.length, 7);
  for (const id of SEVEN_SHORT_VOWELS) assert(PHONEMES[id], `Unknown short vowel: ${id}`);
  for (const route of AGE_ROUTES) {
    assert(route.dailyMinutes >= 10 && route.dailyMinutes <= 30);
    assert.equal(route.weeks.length, 4, route.id);
    assert.equal(route.todayTasks.length, 3, route.id);
    assert(route.milestone.length > 10, route.id);
  }
  assert.equal(getAgeRoute('2-3').teachPhonemes, false);
  assert.equal(getAgeRoute('4-5').teachPhonemes, false);
  assert.equal(getAgeRoute('6-7').teachPhonemes, 'short-vowels');
  assert.equal(getAgeRoute('8-9').teachPhonemes, 'full');
  assert.equal(getAgeRoute('10+').teachPhonemes, 'accelerated');
});

test('starter dataset includes 26 letters, 5 phonics groups, 300+ unique words and 7 songs', () => {
  assert.equal(STARTER_LETTERS.length, 26);
  assert.equal(STARTER_LETTERS.map(l => l.letter).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  assert.equal(PHONICS_GROUPS.length, 5);
  assert.equal(WORD_THEMES.length, 10);
  assert(STARTER_WORDS.length >= 300, `Expected >= 300 words, got ${STARTER_WORDS.length}`);
  assert.equal(new Set(STARTER_WORDS.map(w => w.id)).size, STARTER_WORDS.length);
  assert.equal(STARTER_WORDS.filter(w => w.tier === 'core60').length, 60);
  for (const word of STARTER_WORDS) {
    assert(word.phonemes.length >= 1, word.id);
    for (const pid of word.phonemes) assert(PHONEMES[pid], `Word ${word.id} unknown phoneme ${pid}`);
  }
  assert.equal(STARTER_SONGS.length, 7);
  for (const song of STARTER_SONGS) {
    assert(song.lines.length >= 4, song.id);
    assert(song.notes.length >= 4, song.id);
  }
});

test('age route, daily checklist and starter preferences persist cleanly in storage', () => {
  const storage = memoryStorage();
  assert.equal(readAgeTrackId(storage), '8-9');
  assert.equal(writeAgeTrackId('6-7', storage), true);
  assert.equal(readAgeTrackId(storage), '6-7');
  assert.equal(writeAgeTrackId('invalid', storage), false);

  toggleDailyTask('2026-12-04', '6-7', 'phonics', true, storage);
  toggleDailyTask('2026-12-04', '6-7', 'words', true, storage);
  assert.deepEqual(readDailyChecklist('2026-12-04', '6-7', storage), ['phonics', 'words']);
  toggleDailyTask('2026-12-04', '6-7', 'phonics', false, storage);
  assert.deepEqual(readDailyChecklist('2026-12-04', '6-7', storage), ['words']);

  assert.deepEqual(readStarterPrefs(storage), {accent: 'gb', speed: 'normal'});
  writeStarterPrefs({accent: 'us', speed: 'slow'}, storage);
  assert.deepEqual(readStarterPrefs(storage), {accent: 'us', speed: 'slow'});
});

test('Duolingo-style quest engine builds 4 units (16 nodes) and 5 interactive steps per age track', () => {
  const storage = memoryStorage();
  for (const route of AGE_ROUTES) {
    const units = buildUnitsForAge(route.id);
    assert.equal(units.length, 4, route.id);
    const nodes = units.flatMap(u => u.nodes);
    assert.equal(nodes.length, 16, route.id);
    const steps = buildQuestSteps(nodes[0]);
    assert.equal(steps.length, 5, nodes[0].id);
    assert.equal(steps[0].kind, 'observe3d');
    assert(['listen_letter', 'listen_word'].includes(steps[1].kind));
    assert.equal(steps[2].kind, 'word_blocks');
    assert.equal(steps[3].kind, 'pair_match');
    assert.equal(steps[4].kind, 'ipa_radar');
  }
  markQuestCompleted('8-9-u1-n1', storage);
  assert(readCompletedQuests(storage).has('8-9-u1-n1'));
});

test('quest articulation guides describe the sounds played by the 3D demonstration', () => {
  for (const route of AGE_ROUTES) {
    for (const {nodes} of buildUnitsForAge(route.id)) {
      for (const node of nodes) {
        const [step] = buildQuestSteps(node);
        const [type, id] = step.soundKey.split(':');
        const guideIds = step.guides.map(guide => guide.id);
        assert(step.guides.every(({guide}) => guide.sections.length >= 3), node.id);
        if (type === 'ipa') assert.deepEqual(guideIds, [id], node.id);
        if (type === 'letter') assert.deepEqual(guideIds, [...new Set(LETTERS[id].sequence)], node.id);
        if (type === 'lesson') {
          assert(LESSONS[id].sequence.includes(guideIds[0]), node.id);
          assert.equal(step.tip, LESSONS[id].hint, node.id);
        }
      }
    }
  }
});

test('US Kokoro audio directory provides audible WAVs for all 44 phonemes and 26 letters', () => {
  const root = new URL('./public/assets/audio/us/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', root), 'utf8'));
  assert.equal(manifest.accent, 'en-US');
  const expectedKeys = [
    ...Object.keys(PHONEMES).map(id => `ipa-${id}`),
    ...STARTER_LETTERS.map(item => `letter-${item.letter}`),
  ];
  assert.deepEqual(Object.keys(manifest.entries).sort(), expectedKeys.sort());
  for (const [key, entry] of Object.entries(manifest.entries)) {
    const buf = readFileSync(new URL(`${key}.wav`, root));
    assert.equal(createHash('sha256').update(buf).digest('hex'), entry.sha256, key);
    assert(entry.duration > 0.2, key);
  }
});

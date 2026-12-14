import {t} from './i18n.js';
import {LETTERS, PHONEMES} from './phonemes.js';
import {LESSONS} from './curriculum.js';
import {lessonFor} from './teaching.js';
import {AGE_ROUTES, getAgeRoute} from './age-routes.js';
import {STARTER_LETTERS, STARTER_WORDS} from './starter-data.js';

export const QUEST_PROGRESS_KEY = 'phonetic-quests-v1';

export function readCompletedQuests(storage) {
  try {
    const raw = JSON.parse((storage || localStorage).getItem(QUEST_PROGRESS_KEY) || '[]');
    return new Set(Array.isArray(raw) ? raw.filter(x => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export function markQuestCompleted(questId, storage) {
  const set = readCompletedQuests(storage);
  set.add(questId);
  try {
    (storage || localStorage).setItem(QUEST_PROGRESS_KEY, JSON.stringify([...set]));
  } catch { /* ignore */ }
  return set;
}

const UNIT_COLORS = ['#1d5bd6', '#0d9488', '#7c3aed', '#ea580c'];

// Build 4 Duolingo-style Units (4 nodes per unit = 16 nodes) tailored to the selected age track.
export function buildUnitsForAge(ageId) {
  const route = getAgeRoute(ageId);
  const presets = {
    '2-3': [
      [
        {type: 'model3d', icon: '🐶', label: t('动物声音'), sound: 'lesson:dog-word', phonemes: ['d', 'o', 'g'], words: ['dog', 'cat', 'duck', 'bird']},
        {type: 'listen', icon: '🎵', label: t('拍手听词'), sound: 'lesson:cat-word', phonemes: ['k', 'ae', 't'], words: ['cat', 'fish', 'pig', 'dog']},
        {type: 'match', icon: '🃏', label: t('萌宠配对'), sound: 'lesson:fish-word', phonemes: ['f', 'ih', 'sh'], words: ['fish', 'rabbit', 'bird', 'duck']},
        {type: 'boss', icon: '🏆', label: t('小宝箱'), sound: 'lesson:dog-sentence', phonemes: ['d', 'k', 'f'], words: ['dog', 'cat', 'fish', 'panda'], courseId: 'dog'},
      ],
      [
        {type: 'model3d', icon: '🎨', label: t('认识颜色'), sound: 'ipa:r', phonemes: ['r', 'e', 'd'], words: ['red', 'blue', 'yellow', 'green']},
        {type: 'listen', icon: '🫧', label: t('听音辨色'), sound: 'ipa:b', phonemes: ['b', 'l', 'u'], words: ['blue', 'white', 'black', 'pink']},
        {type: 'match', icon: '🌈', label: t('彩虹连线'), sound: 'ipa:g', phonemes: ['g', 'r', 'i'], words: ['red', 'green', 'orange', 'purple']},
        {type: 'boss', icon: '🏆', label: t('颜色宝箱'), sound: 'lesson:duck-sentence', phonemes: ['j', 'd', 'uh'], words: ['yellow', 'brown', 'red', 'blue'], courseId: 'duck'},
      ],
      [
        {type: 'model3d', icon: '🥛', label: t('美味食物'), sound: 'lesson:milk-word', phonemes: ['m', 'ih', 'l'], words: ['milk', 'apple', 'egg', 'cake']},
        {type: 'listen', icon: '🍎', label: t('点餐听音'), sound: 'ipa:ae', phonemes: ['ae', 'p', 'l'], words: ['apple', 'banana', 'water', 'bread']},
        {type: 'match', icon: '🍰', label: t('野餐配对'), sound: 'ipa:k', phonemes: ['k', 'ei', 'k'], words: ['cake', 'tea', 'juice', 'rice']},
        {type: 'boss', icon: '🏆', label: t('美食宝箱'), sound: 'lesson:milk-sentence', phonemes: ['m', 'ai', 'k'], words: ['milk', 'apple', 'cake', 'water'], courseId: 'milk'},
      ],
      [
        {type: 'model3d', icon: '👨‍👩‍👧', label: t('我的家人'), sound: 'ipa:m', phonemes: ['m', 'd', 'b'], words: ['mom', 'dad', 'baby', 'friend']},
        {type: 'listen', icon: '🔢', label: t('数字跳跳'), sound: 'ipa:w', phonemes: ['w', 't', 'f'], words: ['one', 'two', 'three', 'four']},
        {type: 'match', icon: '🌟', label: t('开心大联欢'), sound: 'ipa:h', phonemes: ['h', 's', 'p'], words: ['five', 'six', 'mom', 'dad']},
        {type: 'boss', icon: '👑', label: t('满星奖杯'), sound: 'lesson:panda-sentence', phonemes: ['p', 'ae', 'n'], words: ['panda', 'rabbit', 'milk', 'red'], courseId: 'panda'},
      ],
    ],
    '4-5': [
      [
        {type: 'model3d', icon: 'Aa', label: t('字母 A–D'), sound: 'letter:A', phonemes: ['ae', 'b', 'k', 'd'], words: ['apple', 'ball', 'cat', 'dog'], letters: ['A', 'B', 'C', 'D']},
        {type: 'spell', icon: '🧩', label: t('开头词 A–G'), sound: 'letter:E', phonemes: ['e', 'f', 'g'], words: ['egg', 'fish', 'goat', 'dog'], letters: ['E', 'F', 'G', 'C']},
        {type: 'match', icon: '🔤', label: t('字母配对'), sound: 'lesson:cat-word', phonemes: ['k', 'd', 'f'], words: ['apple', 'cat', 'dog', 'fish']},
        {type: 'boss', icon: '🏆', label: t('A–G 宝箱'), sound: 'lesson:cat-sentence', phonemes: ['k', 'ae', 't'], words: ['cat', 'dog', 'fish', 'egg'], courseId: 'cat'},
      ],
      [
        {type: 'model3d', icon: 'Hh', label: t('字母 H–K'), sound: 'letter:H', phonemes: ['h', 'ih', 'jh', 'k'], words: ['hat', 'jam', 'kite', 'milk'], letters: ['H', 'I', 'J', 'K']},
        {type: 'listen', icon: '🦁', label: t('字母 L–N'), sound: 'letter:L', phonemes: ['l', 'm', 'n'], words: ['lion', 'milk', 'nose', 'map'], letters: ['L', 'M', 'N', 'H']},
        {type: 'match', icon: '🃏', label: t('H–N 连连看'), sound: 'lesson:lion-word', phonemes: ['l', 'ai', 'm'], words: ['hat', 'kite', 'lion', 'milk']},
        {type: 'boss', icon: '🏆', label: t('H–N 宝箱'), sound: 'lesson:lion-sentence', phonemes: ['l', 'm', 'h'], words: ['lion', 'milk', 'hat', 'jam'], courseId: 'lion'},
      ],
      [
        {type: 'model3d', icon: 'Pp', label: t('字母 O–R'), sound: 'letter:P', phonemes: ['o', 'p', 'r'], words: ['orange', 'panda', 'queen', 'rabbit'], letters: ['O', 'P', 'Q', 'R']},
        {type: 'spell', icon: '☀️', label: t('字母 S–T'), sound: 'letter:S', phonemes: ['s', 't', 'p'], words: ['sun', 'tiger', 'star', 'ten'], letters: ['S', 'T', 'P', 'R']},
        {type: 'match', icon: '🎒', label: t('学校与颜色'), sound: 'ipa:s', phonemes: ['s', 'b', 'p'], words: ['book', 'pen', 'bag', 'sun']},
        {type: 'boss', icon: '🏆', label: t('O–T 宝箱'), sound: 'lesson:rabbit-sentence', phonemes: ['r', 'p', 's'], words: ['rabbit', 'panda', 'sun', 'tiger'], courseId: 'rabbit'},
      ],
      [
        {type: 'model3d', icon: 'Zz', label: t('字母 U–Z'), sound: 'letter:Z', phonemes: ['uh', 'v', 'w', 'z'], words: ['van', 'water', 'yellow', 'zebra'], letters: ['U', 'V', 'W', 'Z']},
        {type: 'listen', icon: '🎯', label: t('听音找字母'), sound: 'letter:W', phonemes: ['w', 'j', 'z'], words: ['box', 'yellow', 'zebra', 'water'], letters: ['X', 'Y', 'Z', 'W']},
        {type: 'match', icon: '🚀', label: t('全字母冲刺'), sound: 'ipa:z', phonemes: ['z', 'w', 'v'], words: ['water', 'yellow', 'zebra', 'van']},
        {type: 'boss', icon: '👑', label: t('字母王冠'), sound: 'lesson:bird-sentence', phonemes: ['b', 'er', 'd'], words: ['bird', 'horse', 'zebra', 'apple'], courseId: 'bird'},
      ],
    ],
    '6-7': [
      [
        {type: 'model3d', icon: '/d/', label: t('爆破字母音'), sound: 'ipa:d', phonemes: ['p', 'b', 't', 'd'], words: ['dog', 'pen', 'bed', 'ten']},
        {type: 'listen', icon: '/f/', label: t('摩擦与鼻音'), sound: 'ipa:f', phonemes: ['f', 's', 'm', 'n'], words: ['fish', 'sun', 'milk', 'nose']},
        {type: 'spell', icon: '🧩', label: t('CVC 拼词台'), sound: 'ipa:ae', phonemes: ['k', 'ae', 't'], words: ['cat', 'bag', 'hat', 'map']},
        {type: 'boss', icon: '🏆', label: t('字母音宝箱'), sound: 'lesson:fish-sentence', phonemes: ['f', 'ih', 'sh'], words: ['fish', 'dog', 'cat', 'milk'], courseId: 'fish'},
      ],
      [
        {type: 'model3d', icon: 'a_e', label: t('魔法 e 变音'), sound: 'ipa:ei', phonemes: ['ei', 'ai', 'ou', 'u'], words: ['cake', 'kite', 'home', 'cute']},
        {type: 'spell', icon: 'sh', label: t('双字母组合'), sound: 'ipa:sh', phonemes: ['sh', 'ch', 'theta', 'dh'], words: ['ship', 'chair', 'three', 'this']},
        {type: 'match', icon: '🚂', label: t('辅音小火车'), sound: 'ipa:l', phonemes: ['b', 'l', 'r', 's'], words: ['black', 'blue', 'brown', 'star']},
        {type: 'boss', icon: '🏆', label: t('拼读宝箱'), sound: 'lesson:horse-sentence', phonemes: ['h', 'aw', 's'], words: ['cake', 'kite', 'ship', 'horse'], courseId: 'horse'},
      ],
      [
        {type: 'listen', icon: '📚', label: t('校园与食物'), sound: 'ipa:uu', phonemes: ['b', 'uu', 'k'], words: ['book', 'ruler', 'bread', 'juice']},
        {type: 'match', icon: '🌤️', label: t('自然与身体'), sound: 'ipa:au', phonemes: ['m', 'au', 'theta'], words: ['mouth', 'hand', 'rain', 'snow']},
        {type: 'spell', icon: '⚡', label: t('动作高频词'), sound: 'ipa:ai', phonemes: ['l', 'ai', 'k'], words: ['like', 'play', 'read', 'sing']},
        {type: 'boss', icon: '🏆', label: t('百词宝箱'), sound: 'lesson:rabbit-sentence', phonemes: ['r', 'ae', 'b'], words: ['rabbit', 'teacher', 'happy', 'park'], courseId: 'rabbit'},
      ],
      [
        {type: 'model3d', icon: '/æ/', label: t('前短元音'), sound: 'ipa:ae', phonemes: ['ih', 'e', 'ae'], words: ['sit', 'bed', 'cat', 'pig']},
        {type: 'model3d', icon: '/ɒ/', label: t('中后短元音'), sound: 'ipa:o', phonemes: ['o', 'uh', 'uu', 'schwa'], words: ['hot', 'cup', 'book', 'panda']},
        {type: 'hunt', icon: '🔍', label: t('短元音雷达'), sound: 'ipa:uh', phonemes: ['ih', 'e', 'ae', 'o', 'uh'], words: ['duck', 'sun', 'box', 'pen']},
        {type: 'boss', icon: '👑', label: t('短元音王冠'), sound: 'lesson:duck-sentence', phonemes: ['ih', 'ae', 'o', 'uh'], words: ['duck', 'cat', 'dog', 'book'], courseId: 'duck'},
      ],
    ],
  };

  // 8-9 and 10+ share the comprehensive 44-IPA + 5-Phonics + 326-Words mastery tree (10+ is accelerated)
  const fullTrack = [
    [
      {type: 'model3d', icon: '/iː/', label: t('12 单元音透视'), sound: 'ipa:i', phonemes: ['i', 'ih', 'e', 'ae', 'ah', 'er'], words: ['see', 'sit', 'bed', 'cat']},
      {type: 'model3d', icon: '/aɪ/', label: t('8 双元音滑动'), sound: 'ipa:ai', phonemes: ['ei', 'ai', 'oi', 'au', 'ou'], words: ['day', 'kite', 'boy', 'home']},
      {type: 'model3d', icon: '/θ/', label: t('清浊辅音配对'), sound: 'ipa:theta', phonemes: ['p', 'b', 'theta', 'dh', 'sh', 'ch'], words: ['three', 'this', 'ship', 'chair']},
      {type: 'boss', icon: '🏆', label: t('44 音标通关测'), sound: 'ipa:ng', phonemes: ['ae', 'theta', 'sh', 'ng', 'r'], words: ['sing', 'three', 'black', 'bird'], courseId: 'bird'},
    ],
    [
      {type: 'spell', icon: 'CVC', label: t('短元音与魔法 e'), sound: 'ipa:ei', phonemes: ['ae', 'ei', 'ih', 'ai'], words: ['cat', 'cake', 'kite', 'home']},
      {type: 'hunt', icon: 'sh/th', label: t('字母组合精练'), sound: 'ipa:ch', phonemes: ['sh', 'ch', 'theta', 'ng'], words: ['lunch', 'fish', 'math', 'king']},
      {type: 'match', icon: 'ee/ar', label: t('辅音连缀与 r 音'), sound: 'ipa:ah', phonemes: ['ah', 'aw', 'i', 'ou'], words: ['park', 'horse', 'tree', 'snow']},
      {type: 'boss', icon: '🏆', label: t('拼读迁移宝箱'), sound: 'lesson:horse-sentence', phonemes: ['aw', 'au', 'ei'], words: ['brown', 'horse', 'train', 'spoon'], courseId: 'horse'},
    ],
    [
      {type: 'match', icon: '🏫', label: t('校园与家庭词'), sound: 'ipa:u', phonemes: ['u', 'er', 'e'], words: ['school', 'teacher', 'library', 'family']},
      {type: 'listen', icon: '🌍', label: t('自然与身体词'), sound: 'ipa:ia', phonemes: ['ia', 'au', 'ou'], words: ['mouth', 'tongue', 'summer', 'winter']},
      {type: 'spell', icon: '🚀', label: t('居家与核心动词'), sound: 'ipa:jh', phonemes: ['jh', 'uh', 'ai'], words: ['jump', 'write', 'listen', 'plane']},
      {type: 'boss', icon: '🏆', label: t('300+ 词汇宝箱'), sound: 'lesson:panda-sentence', phonemes: ['j', 'u', 'ae'], words: ['panda', 'elephant', 'breakfast', 'science'], courseId: 'panda'},
    ],
    [
      {type: 'hunt', icon: '🔍', label: t('易混音标盲测'), sound: 'ipa:dh', phonemes: ['i', 'ih', 'e', 'ae', 'theta', 'dh'], words: ['sheep', 'ship', 'bed', 'bad']},
      {type: 'model3d', icon: '🗣️', label: t('3D 整句连读'), sound: 'lesson:dog-sentence', phonemes: ['dh', 'ih', 'd', 'o'], words: ['this', 'dog', 'cold', 'milk'], courseId: 'dog'},
      {type: 'match', icon: '⚡', label: t('全主题极速挑战'), sound: 'ipa:r', phonemes: ['r', 'l', 'w', 'v'], words: ['river', 'window', 'doctor', 'butterfly']},
      {type: 'boss', icon: '👑', label: t('毕业总检验王冠'), sound: 'lesson:lion-sentence', phonemes: ['ai', 'sh', 'ch', 'theta'], words: ['lion', 'English', 'children', 'thank'], courseId: 'lion'},
    ],
  ];

  const matrix = presets[route.id] || fullTrack;
  return route.weeks.map((week, uIdx) => ({
    unitIndex: uIdx + 1,
    color: UNIT_COLORS[uIdx % UNIT_COLORS.length],
    title: week.title,
    detail: week.detail,
    nodes: matrix[uIdx].map((node, nIdx) => ({
      ...node,
      id: `${route.id}-u${uIdx + 1}-n${nIdx + 1}`,
      unitIndex: uIdx + 1,
      nodeIndex: nIdx + 1,
    })),
  }));
}

function findWord(wordText) {
  return STARTER_WORDS.find(w => w.word.toLowerCase() === wordText.toLowerCase()) || STARTER_WORDS[0];
}

function pickDistractors(targetWord, count = 3) {
  const pool = STARTER_WORDS.filter(w => w.id !== targetWord.id);
  const out = [];
  let seed = targetWord.word.charCodeAt(0) + targetWord.word.length * 7;
  while (out.length < count && pool.length) {
    const idx = seed % pool.length;
    if (!out.includes(pool[idx])) out.push(pool[idx]);
    seed += 13;
  }
  return out;
}

function deterministicShuffle(items, salt = 3) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = (i * 7 + salt) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Build 5 interactive Duolingo-style steps for any path node!
export function buildQuestSteps(node) {
  const words = (node.words || ['dog', 'cat', 'fish', 'milk']).map(findWord);
  const primaryPid = (node.phonemes && PHONEMES[node.phonemes[0]]) ? node.phonemes[0] : words[0].phonemes[0];
  const steps = [];

  // Step 1: Live 3D Mouth Observation & Imitation
  const soundKey = node.sound || `ipa:${primaryPid}`;
  const [soundType, soundId] = soundKey.split(':');
  const letter = soundType === 'letter' ? LETTERS[soundId] : null;
  const lesson = soundType === 'lesson' ? LESSONS[soundId] : null;
  const focusId = lesson?.sequence.includes(primaryPid) ? primaryPid : lesson?.sequence[0];
  const phonemeId = soundType === 'ipa' && PHONEMES[soundId] ? soundId : primaryPid;
  const guideIds = letter?.sequence || [focusId || phonemeId];
  const guides = [...new Set(guideIds)].map(id => lessonFor(id));
  const cue = guides[0];
  const example = words.find(word => word.phonemes.includes(cue.id));
  steps.push({
    kind: 'observe3d',
    prompt: t('先看 3D 口型与舌位，跟读一次目标声音'),
    soundKey,
    symbol: letter ? `${letter.id} /${letter.ipa}/` : `/${cue.ipa}/`,
    exampleWord: lesson?.text || (letter ? '' : example?.word || cue.guide.examples),
    exampleMeaning: lesson?.translation || (letter ? '' : example?.meaning),
    tip: lesson?.hint,
    guides,
  });

  // Step 2: Listen & Pick Word (or Letter)
  if (node.letters?.length) {
    const targetLetter = STARTER_LETTERS.find(l => l.letter === node.letters[0]) || STARTER_LETTERS[0];
    const others = STARTER_LETTERS.filter(l => l.letter !== targetLetter.letter).slice(0, 3);
    steps.push({
      kind: 'listen_letter',
      prompt: t('点喇叭听字母发音，选出正确的字母卡'),
      letter: targetLetter.letter,
      answer: targetLetter.letter,
      options: deterministicShuffle([targetLetter, ...others], targetLetter.letter.charCodeAt(0)).map(l => ({
        id: l.letter,
        main: `${l.letter}${l.letter.toLowerCase()}`,
        sub: `${l.emoji} ${l.word}`,
      })),
    });
  } else {
    const target = words[0];
    const options = deterministicShuffle([target, ...pickDistractors(target, 3)], 5);
    steps.push({
      kind: 'listen_word',
      prompt: t('听发音，选出你听到的单词'),
      word: target.word,
      answer: target.id,
      options: options.map(w => ({
        id: w.id,
        main: `${w.emoji} ${w.word}`,
        sub: `/${w.ipa}/ · ${w.meaning}`,
      })),
    });
  }

  // Step 3: Tap-to-Assemble Sound/Letter Blocks
  const spellTarget = words[1] || words[0];
  const letters = spellTarget.word.replace(/\s+/g, '').split('');
  const extraChars = ['a', 'e', 's', 't', 'm', 'p'].filter(c => !letters.includes(c)).slice(0, 2);
  steps.push({
    kind: 'word_blocks',
    prompt: t('按顺序点击字母积木，拼出对应的单词'),
    targetWord: spellTarget.word,
    meaning: `${spellTarget.emoji} ${spellTarget.meaning} · /${spellTarget.ipa}/`,
    answer: letters.join(''),
    tiles: deterministicShuffle([...letters, ...extraChars], spellTarget.word.length),
  });

  // Step 4: Duolingo 2-Column Tap-to-Match Pairs
  const pairWords = words.slice(0, 4);
  steps.push({
    kind: 'pair_match',
    prompt: t('点击左右两列，把英文和对应的中文意思配成一对'),
    left: deterministicShuffle(pairWords.map(w => ({id: w.id, text: w.word, speak: w.word})), 2),
    right: deterministicShuffle(pairWords.map(w => ({id: w.id, text: `${w.emoji} ${w.meaning}`, speak: w.word})), 9),
  });

  // Step 5: IPA Sound Radar / Boss Quiz
  const huntPid = (node.phonemes && PHONEMES[node.phonemes.at(-1)]) ? node.phonemes.at(-1) : primaryPid;
  const matching = STARTER_WORDS.find(w => w.phonemes.includes(huntPid)) || words[0];
  const nonMatching = STARTER_WORDS.filter(w => !w.phonemes.includes(huntPid)).slice(0, 3);
  steps.push({
    kind: 'ipa_radar',
    prompt: t('听目标音素 /{0}/，找出包含这个发音的单词', PHONEMES[huntPid].ipa),
    phonemeId: huntPid,
    ipa: PHONEMES[huntPid].ipa,
    answer: matching.id,
    options: deterministicShuffle([matching, ...nonMatching], 11).map(w => ({
      id: w.id,
      word: w.word,
      main: `${w.emoji} ${w.word}`,
      sub: w.meaning,
    })),
  });

  return steps;
}

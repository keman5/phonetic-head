import {t} from './i18n.js';

export const AGE_TRACK_KEY = 'phonetic-age-track-v1';
export const DAILY_TASKS_KEY = 'phonetic-daily-checklist-v1';
export const STARTER_PREFS_KEY = 'phonetic-starter-prefs-v1';
export const LEARNED_IPA_KEY = 'phonetic-learned-ipa-v1';
export const LEARNED_WORDS_KEY = 'phonetic-learned-words-v1';
export const GAME_STATS_KEY = 'phonetic-games-v1';

// The 7 short vowels introduced last in the 6-7 age track.
export const SEVEN_SHORT_VOWELS = ['ih', 'e', 'ae', 'o', 'uh', 'uu', 'schwa'];

export const AGE_ROUTES = [
  {
    id: '2-3',
    label: t('2–3 岁'),
    subtitle: t('启蒙磨耳朵'),
    dailyMinutes: 10,
    summary: t('听、玩、跟着唱，不教音标'),
    teachPhonemes: false,
    timeSplit: t('儿歌跟唱 4 分钟 · 互动游戏 4 分钟 · 趣味听词 2 分钟'),
    milestone: t('能跟着旋律哼唱或做动作，听到常见动物、颜色词有反应，保持对英语的好奇与喜爱即可，不考核音标和拼写。'),
    weeks: [
      {week: 1, title: t('第 1 周 · 韵律磨耳朵'), detail: t('听动物与问候短歌，玩点点小盒子，建立英语声音语感。')},
      {week: 2, title: t('第 2 周 · 颜色与数字'), detail: t('跟着彩虹歌和数字歌拍手，玩泡泡游戏听辨简单词。')},
      {week: 3, title: t('第 3 周 · 生活高频词'), detail: t('结合食物、家人主题词卡点读，用日常物品互动指认。')},
      {week: 4, title: t('第 4 周 · 快乐回顾周'), detail: t('自由点播最喜欢的 7 首短歌与游戏，亲子一起边听边玩。')},
    ],
    todayTasks: [
      {id: 'sing', label: t('听唱 1 首英文短歌并跟着拍手'), href: './starter.html?tab=songs'},
      {id: 'play', label: t('玩 3 分钟「点点小盒子」或「泡泡游戏」'), href: './starter.html?tab=games'},
      {id: 'listen', label: t('点读 5 个动物或颜色词（不教音标）'), href: './starter.html?tab=words&theme=animals'},
    ],
  },
  {
    id: '4-5',
    label: t('4–5 岁'),
    subtitle: t('字母与开头词'),
    dailyMinutes: 15,
    summary: t('认字母，听字母和开头的词'),
    teachPhonemes: false,
    timeSplit: t('认读字母 5 分钟 · 开头词与 3D 观察 5 分钟 · 听音找字母 5 分钟'),
    milestone: t('看到 26 个字母能叫出大部分名称，听到字母能联想到至少 1 个常见开头词。'),
    weeks: [
      {week: 1, title: t('第 1 周 · 字母 A–G'), detail: t('点读 A–G 字母名与开头词（apple, ball, cat, dog...），联动 3D 课堂看小故事。')},
      {week: 2, title: t('第 2 周 · 字母 H–N'), detail: t('认识 H–N 与对应词，配合翻牌配对巩固字形记忆。')},
      {week: 3, title: t('第 3 周 · 字母 O–T'), detail: t('学习 O–T 字母名，结合食物与学校词汇听音辨词。')},
      {week: 4, title: t('第 4 周 · 字母 U–Z 与总复习'), detail: t('完成 26 个字母通关，通过「听音找字母」检验识别速度。')},
    ],
    todayTasks: [
      {id: 'letters', label: t('点听 4 个字母的名称和开头单词'), href: './starter.html?tab=letters'},
      {id: 'course', label: t('在 3D 课堂完成 1 节动物单词小课'), href: './learn.html?course=dog'},
      {id: 'game', label: t('玩 1 局「听音找字母」或「翻牌配对」'), href: './starter.html?tab=games&game=find-letter'},
    ],
  },
  {
    id: '6-7',
    label: t('6–7 岁'),
    subtitle: t('字母音与初识短元音'),
    dailyMinutes: 20,
    summary: t('字母音，简单拼读，最后初识 7 个短元音音标'),
    teachPhonemes: 'short-vowels',
    timeSplit: t('字母音与拼读 8 分钟 · 主题词跟读 7 分钟 · 短元音/游戏 5 分钟'),
    milestone: t('能区分字母名和词中字母音，能拼读简单 CVC 单词，并在第 4 周初识 7 个短元音音标（/ɪ/ /e/ /æ/ /ɒ/ /ʌ/ /ʊ/ /ə/）。'),
    weeks: [
      {week: 1, title: t('第 1 周 · 字母音入门'), detail: t('通过 3D 课堂区分字母名称与词中发音，建立音形对应。')},
      {week: 2, title: t('第 2 周 · 简单拼读规则'), detail: t('学习短元音家族、魔法 e 与常见字母组合（sh/ch/th）。')},
      {week: 3, title: t('第 3 周 · 主题高频词扩充'), detail: t('结合动物、颜色、数字、食物等主题，慢速拼读 120+ 常用词。')},
      {week: 4, title: t('第 4 周 · 初识 7 个短元音音标'), detail: t('借助 3D 口型初识 7 个短元音音标，并用听音选词检验。')},
    ],
    todayTasks: [
      {id: 'phonics', label: t('练习 1 组简单自然拼读规则'), href: './starter.html?tab=phonics'},
      {id: 'words', label: t('慢速拼读 10 个主题高频词'), href: './starter.html?tab=words'},
      {id: 'vowels', label: t('初识 2 个短元音音标并看 3D 口型'), href: './starter.html?tab=phonemes&focus=short7'},
    ],
  },
  {
    id: '8-9',
    label: t('8–9 岁'),
    subtitle: t('二三年级系统突破'),
    dailyMinutes: 30,
    summary: t('音标，拼读，高频词'),
    teachPhonemes: 'full',
    timeSplit: t('音标精练 10 分钟 · 拼读与词汇 12 分钟 · 检验与跟读 8 分钟'),
    milestone: t('第 1 周末能不看资料读出全部 44 个音标；第 4 周末认读并会用 300 个以上高频词。'),
    weeks: [
      {week: 1, title: t('第 1 周 · 44 个音标全通关'), detail: t('每天学 6–8 个音标，结合清浊音对比与 3D 舌位口型，周末不看资料全读出。')},
      {week: 2, title: t('第 2 周 · 5 组拼读规则'), detail: t('系统掌握短元音、魔法 e、sh/ch/th、辅音连缀与长元音拼读。')},
      {week: 3, title: t('第 3 周 · 300+ 高频词突破'), detail: t('分 10 大生活与校园主题认读 320 词，中英/英美口音切换跟读。')},
      {week: 4, title: t('第 4 周 · 综合复习与检验'), detail: t('用「音标找词」「听音选词」与「语音教练」验证 300+ 词输出能力。')},
    ],
    todayTasks: [
      {id: 'ipa', label: t('精练 8 个音标（清浊对比 + 标记已学会）'), href: './starter.html?tab=phonemes'},
      {id: 'words', label: t('认读 15 个主题高频词并听例句'), href: './starter.html?tab=words'},
      {id: 'quiz', label: t('完成 1 轮「音标找词」或「听音选词」'), href: './starter.html?tab=games&game=ipa-hunt'},
    ],
  },
  {
    id: '10+',
    label: t('10 岁以上'),
    subtitle: t('4 天音标加速营'),
    dailyMinutes: 30,
    summary: t('同上加速，音标压缩到 4 天'),
    teachPhonemes: 'accelerated',
    timeSplit: t('音标/拼读 10 分钟 · 批量词汇扩展 12 分钟 · 盲测与语音教练 8 分钟'),
    milestone: t('第 1 周前 4 天读准全部 44 个音标，第 4 周末熟练认读并能在句子中运用 300 个以上高频词。'),
    weeks: [
      {week: 1, title: t('第 1 周 · 4 天音标加速 + 拼读'), detail: t('前 4 天每天 11 个音标速通，第 5–7 天完成 5 组自然拼读规则迁移。')},
      {week: 2, title: t('第 2 周 · 160 核心高频词'), detail: t('结合音标拆分快速认读前 160 个核心主题词并跟读例句。')},
      {week: 3, title: t('第 3 周 · 进阶 160 词与连读'), detail: t('完成全部 320+ 词库拓展，在 3D 课堂与慢速模式强化连读语感。')},
      {week: 4, title: t('第 4 周 · 盲测过关与开口表达'), detail: t('音标找词全关自测 + 语音教练整句录音对比。')},
    ],
    todayTasks: [
      {id: 'ipa-fast', label: t('按 4 天加速表完成 11 个音标盲测'), href: './starter.html?tab=phonemes'},
      {id: 'words-fast', label: t('批量认读 20 个高频词（切换英/美口音对照）'), href: './starter.html?tab=words'},
      {id: 'coach', label: t('用「音标找词」或「语音教练」自测 1 次'), href: './practice.html'},
    ],
  },
];

export function getAgeRoute(id) {
  return AGE_ROUTES.find(route => route.id === id) || AGE_ROUTES[3];
}

export function readAgeTrackId(storage) {
  try {
    const target = storage || localStorage;
    const saved = target.getItem(AGE_TRACK_KEY);
    if (AGE_ROUTES.some(route => route.id === saved)) return saved;
  } catch { /* ignore */ }
  return '8-9';
}

export function writeAgeTrackId(id, storage) {
  if (!AGE_ROUTES.some(route => route.id === id)) return false;
  try {
    (storage || localStorage).setItem(AGE_TRACK_KEY, id);
    return true;
  } catch { return false; }
}

export function readDailyChecklist(dateKey, routeId, storage) {
  try {
    const raw = JSON.parse((storage || localStorage).getItem(DAILY_TASKS_KEY) || '{}');
    const list = raw?.[`${dateKey}:${routeId}`];
    return Array.isArray(list) ? list.filter(id => typeof id === 'string') : [];
  } catch { return []; }
}

export function toggleDailyTask(dateKey, routeId, taskId, done, storage) {
  try {
    const target = storage || localStorage;
    const raw = JSON.parse(target.getItem(DAILY_TASKS_KEY) || '{}');
    const key = `${dateKey}:${routeId}`;
    const current = new Set(Array.isArray(raw[key]) ? raw[key] : []);
    if (done) current.add(taskId);
    else current.delete(taskId);
    raw[key] = [...current];
    target.setItem(DAILY_TASKS_KEY, JSON.stringify(raw));
    return raw[key];
  } catch { return []; }
}

export function readStarterPrefs(storage) {
  try {
    const raw = JSON.parse((storage || localStorage).getItem(STARTER_PREFS_KEY) || '{}');
    return {
      accent: raw.accent === 'us' ? 'us' : 'gb',
      speed: raw.speed === 'slow' ? 'slow' : 'normal',
    };
  } catch {
    return {accent: 'gb', speed: 'normal'};
  }
}

export function writeStarterPrefs(prefs, storage) {
  try {
    const next = {
      accent: prefs.accent === 'us' ? 'us' : 'gb',
      speed: prefs.speed === 'slow' ? 'slow' : 'normal',
    };
    (storage || localStorage).setItem(STARTER_PREFS_KEY, JSON.stringify(next));
    return next;
  } catch { return {accent: 'gb', speed: 'normal'}; }
}

export function readIdSet(key, storage) {
  try {
    const list = JSON.parse((storage || localStorage).getItem(key) || '[]');
    return new Set(Array.isArray(list) ? list.filter(item => typeof item === 'string') : []);
  } catch { return new Set(); }
}

export function writeIdSet(key, set, storage) {
  try {
    (storage || localStorage).setItem(key, JSON.stringify([...set]));
    return true;
  } catch { return false; }
}

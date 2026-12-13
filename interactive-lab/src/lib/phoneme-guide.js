import {locale} from './i18n.js';

// Detailed British (RP) articulation guide for the 44 teaching phonemes,
// organised from the supplied pronunciation guide. Vowels carry four notes
// (lips/opening, tongue, voice/airflow, pitfalls); consonants carry three
// (mouth/tongue, airflow/voice, pitfalls). Chinese and English are kept side
// by side so the two versions cannot drift apart.
const VOWEL_LABELS={zh:['唇形和开口','舌位','声带和气流','易错和对比'],en:['Lips & opening','Tongue','Voice & airflow','Watch out']};
const CONSONANT_LABELS={zh:['口型和舌位','气流和声带','易错和对比'],en:['Mouth & tongue','Airflow & voice','Watch out']};
const entry=(examples,zh,en)=>({examples,zh,en});

export const PHONEME_GUIDE={
 // Short vowels: short and light, stop as soon as the sound is made.
 ih:entry('sit /sɪt/ · big /bɪɡ/',
  ['双唇自然放松，略微展开，不用力；开口比 /iː/ 稍大。','舌前部抬起，但比 /iː/ 低一点、靠后一点，接近半高；舌肌放松。','声带振动，气流顺畅，没有摩擦；时长很短。','容易读成汉语的“衣”或 /iː/。对比 ship /ʃɪp/ 和 sheep /ʃiːp/、sit 和 seat。'],
  ['Lips relaxed and slightly spread, no effort; the mouth opens a little wider than for /iː/.','Front of the tongue raised, but lower and slightly further back than /iː/, near half-high; tongue relaxed.','Voiced, airflow smooth with no friction; very short.','Easy to turn into /iː/. Compare ship /ʃɪp/ with sheep /ʃiːp/, sit with seat.']),
 e:entry('bed /bed/ · pen /pen/',
  ['嘴角略向两侧展开，开口中等，比 /ɪ/ 大一些。','舌前部在半高偏低的位置，舌尖轻抵下齿背。','声带振动，短促，音质清楚。','容易发成 /æ/，或拉长的汉语“诶”。对比 bed 和 bad /bæd/。'],
  ['Corners of the mouth spread slightly; medium opening, wider than /ɪ/.','Front of the tongue half-high and a little low; tip lightly against the lower teeth.','Voiced, short and clear.','Easy to turn into /æ/ or a drawn-out vowel. Compare bed with bad /bæd/.']),
 ae:entry('cat /kæt/ · hat /hæt/',
  ['嘴巴张得较大，下颌明显下降，嘴角向两侧略拉开，不圆唇。','舌前部放得很低，舌尖抵住下齿背。','声带振动，音比 /e/ 更饱满、更开。','容易读成 /e/ 或 /ʌ/。对比 bad 和 bed、hat 和 hut /hʌt/。'],
  ['Mouth opens wide, jaw drops clearly, corners pulled slightly sideways; lips unrounded.','Front of the tongue very low; tip against the lower teeth.','Voiced, fuller and more open than /e/.','Easy to turn into /e/ or /ʌ/. Compare bad with bed, hat with hut /hʌt/.']),
 uh:entry('cup /kʌp/ · bus /bʌs/',
  ['双唇自然放松，不圆，开口中等。','舌身居中，略微抬起，不前伸也不后缩。','声带振动，像一个很短、很有力的“啊”。','容易拉长成 /ɑː/。对比 cut /kʌt/ 和 cart /kɑːt/、cup 和 cap /kæp/。'],
  ['Lips naturally relaxed, unrounded; medium opening.','Tongue central and slightly raised, neither pushed forward nor pulled back.','Voiced, like a very short, firm “uh”.','Easy to stretch into /ɑː/. Compare cut /kʌt/ with cart /kɑːt/, cup with cap /kæp/.']),
 o:entry('hot /hɒt/ · dog /dɒɡ/',
  ['双唇略圆并微微前突，开口较大。','舌位低而偏后，舌后部略微放低。','声带振动，短促。','容易读成长的 /ɔː/，或美式的 /ɑ/。对比 cot /kɒt/ 和 caught /kɔːt/、hot 和 hut。'],
  ['Lips slightly rounded and pushed a little forward; fairly wide opening.','Tongue low and towards the back, back of the tongue lowered slightly.','Voiced and short.','Easy to lengthen into /ɔː/, or use the American /ɑ/. Compare cot /kɒt/ with caught /kɔːt/, hot with hut.']),
 uu:entry('book /bʊk/ · good /ɡʊd/',
  ['双唇略圆，比较放松，不要像 /uː/ 那样撮紧；开口小。','舌后部抬起，但比 /uː/ 低、靠前；舌肌放松。','声带振动，短促。','容易读成汉语的“乌”或 /uː/。对比 pull /pʊl/ 和 pool /puːl/、full /fʊl/ 和 fool /fuːl/。'],
  ['Lips slightly rounded and relaxed, not pursed tight like /uː/; small opening.','Back of the tongue raised, but lower and further forward than /uː/; tongue relaxed.','Voiced and short.','Easy to turn into /uː/. Compare pull /pʊl/ with pool /puːl/, full /fʊl/ with fool /fuːl/.']),
 schwa:entry('about /əˈbaʊt/ · teacher /ˈtiːtʃə/',
  ['双唇完全放松，开口中等偏小，下颌自然。','舌平放在口腔中央，不前不后、不高不低。','声带振动，极短极轻，只出现在不重读的音节里。','容易把每个字母都读成清晰的元音。about 的第一个 a 和 teacher 的 er 都读 /ə/。'],
  ['Lips completely relaxed; opening medium-small, jaw natural.','Tongue flat in the centre of the mouth, neither front nor back, high nor low.','Voiced, extremely short and light; only in unstressed syllables.','Easy to give every letter a full vowel. The first a in about and the er in teacher are both /ə/.']),
 // Long vowels: held steady, about twice a short vowel; the tongue is tenser too, not just longer.
 i:entry('see /siː/ · tea /tiː/',
  ['双唇向两侧展开，呈扁平形，不圆唇；嘴角可略带微笑，但不要过度用力。开口很小，上下齿之间只留窄缝。','舌尖轻抵下齿背，舌前部向硬腭抬高，接近硬腭但不产生摩擦。','声带持续振动，气流从舌面和硬腭之间的通道顺畅通过；保持稳定并拉长，不要中途放松。','不要发成汉语“衣”的短促版，也不要撮嘴。对比 sheep /ʃiːp/ 和 ship /ʃɪp/、seat 和 sit。'],
  ['Lips spread flat to the sides, unrounded; a slight smile is fine but do not force it. Small opening, just a narrow gap between the teeth.','Tip lightly against the lower teeth; front of the tongue raised towards the hard palate, close but without friction.','Voiced throughout, air passing smoothly between tongue and palate; keep it steady and long, do not relax midway.','Do not shorten it or purse the lips. Compare sheep /ʃiːp/ with ship /ʃɪp/, seat with sit.']),
 ah:entry('car /kɑː/ · father /ˈfɑːðə/',
  ['双唇自然放松，不圆，开口很大，接近全开。','舌身放得很低，舌位偏后，舌尖离开下齿，舌后部略低。','声带振动，拉长，音色饱满。','容易读成 /æ/ 或 /ʌ/。英式里 car 的 r 不发音。对比 cart /kɑːt/ 和 cut /kʌt/。'],
  ['Lips relaxed and unrounded; mouth opens very wide, almost fully.','Tongue very low and towards the back; tip away from the lower teeth, back of the tongue slightly lowered.','Voiced, long and full.','Easy to turn into /æ/ or /ʌ/. In British English the r in car is silent. Compare cart /kɑːt/ with cut /kʌt/.']),
 aw:entry('door /dɔː/ · water /ˈwɔːtə/',
  ['双唇明显收圆并向前微突，开口中等。','舌后部抬到半高，比 /ɒ/ 更高、更靠后。','声带振动，拉长，舌肌较紧。','容易读得太短，变成 /ɒ/。英式里 door 的 r 不发音。对比 caught /kɔːt/ 和 cot /kɒt/。'],
  ['Lips clearly rounded and pushed slightly forward; medium opening.','Back of the tongue raised to half-high, higher and further back than /ɒ/.','Voiced, long, tongue fairly tense.','Easy to shorten into /ɒ/. In British English the r in door is silent. Compare caught /kɔːt/ with cot /kɒt/.']),
 u:entry('blue /bluː/ · food /fuːd/',
  ['双唇收得很圆并向前撮，开口很小。','舌后部高高抬起，接近软腭，舌向后缩，舌尖离开下齿。','声带振动，拉长，舌肌紧张。','容易读得太短，变成 /ʊ/；撮嘴要到位。对比 pool /puːl/ 和 pull /pʊl/、fool /fuːl/ 和 full /fʊl/。'],
  ['Lips tightly rounded and pushed forward; very small opening.','Back of the tongue raised high towards the soft palate, tongue pulled back, tip away from the lower teeth.','Voiced, long, tongue tense.','Easy to shorten into /ʊ/; make the rounding count. Compare pool /puːl/ with pull /pʊl/, fool /fuːl/ with full /fʊl/.']),
 er:entry('bird /bɜːd/ · girl /ɡɜːl/',
  ['双唇自然，略微展开，不圆唇，开口中等偏小。','舌身平放在口腔中央，中部略抬，舌尖不卷。','声带振动，拉长，音色稳定。','英式里不卷舌，不要带美式的 r 色彩；也不要圆唇读成 /ɔː/。对比 bird /bɜːd/ 和 bored /bɔːd/。'],
  ['Lips natural, slightly spread, unrounded; opening medium-small.','Tongue flat in the centre of the mouth, middle slightly raised, tip not curled.','Voiced, long and steady.','British /ɜː/ has no r-colouring; do not curl the tongue, and do not round the lips into /ɔː/. Compare bird /bɜːd/ with bored /bɔːd/.']),
 // Diphthongs: one continuous glide; the first part is longer and clearer, the second short and light.
 ei:entry('cake /keɪk/ · day /deɪ/',
  ['从中等展开的口型开始，滑动时嘴角略向两侧收，开口逐渐变小。','从 /e/ 的位置出发，舌前部向 /ɪ/ 的位置抬高。','声带持续振动，起点较长，终点又短又轻。','不要发成单元音的汉语“诶”，也不要滑到 /iː/ 那么高。例词 name /neɪm/、rain /reɪn/。'],
  ['Start with a medium spread mouth; as you glide the corners draw in slightly and the opening narrows.','Start at /e/ and raise the front of the tongue towards /ɪ/.','Voiced throughout; the start is longer, the end short and light.','Do not make it a single steady vowel, and do not glide as high as /iː/. Also name /neɪm/, rain /reɪn/.']),
 ai:entry('bike /baɪk/ · time /taɪm/',
  ['起点开口大，嘴角自然，滑动时开口逐渐合拢。','从低位的“啊”出发，舌向前、向上抬向 /ɪ/。','声带持续振动，前重后轻。','终点不要滑过头，变成 /iː/。例词 my /maɪ/、five /faɪv/。'],
  ['Start with a wide opening and natural corners; the mouth gradually closes as you glide.','Start from a low open vowel; tongue moves forward and up towards /ɪ/.','Voiced throughout, stronger at the start, lighter at the end.','Do not overshoot the end into /iː/. Also my /maɪ/, five /faɪv/.']),
 oi:entry('boy /bɔɪ/ · coin /kɔɪn/',
  ['起点双唇收圆，滑动时圆唇逐渐变成展唇。','从后半高的 /ɔː/ 位置出发，舌向前向上移到 /ɪ/，移动的距离是所有双元音里最大的。','声带持续振动，前面略长，后面轻。','口型要真的从圆变展，别停在圆唇上。例词 toy /tɔɪ/、enjoy /ɪnˈdʒɔɪ/。'],
  ['Start with rounded lips; the rounding gradually gives way to spread lips.','Start at back half-high /ɔː/ and move the tongue forward and up to /ɪ/ — the longest glide of any diphthong.','Voiced throughout, slightly longer at the front, light at the end.','The lips really must change from round to spread; do not stay rounded. Also toy /tɔɪ/, enjoy /ɪnˈdʒɔɪ/.']),
 au:entry('cow /kaʊ/ · house /haʊs/',
  ['起点开口大，不圆唇，滑动时双唇逐渐收圆，开口变小。','从低位的“啊”出发，向后、向上抬向 /ʊ/ 的位置。','声带持续振动，前重后轻。','终点只到 /ʊ/ 的位置，不要滑成 /uː/，也不要把起点发成 /ɒ/。例词 now /naʊ/、out /aʊt/。'],
  ['Start wide open and unrounded; lips gradually round and the opening narrows.','Start from a low open vowel and raise the tongue back and up towards /ʊ/.','Voiced throughout, stronger at the start, lighter at the end.','End at /ʊ/, not /uː/, and do not start from /ɒ/. Also now /naʊ/, out /aʊt/.']),
 ou:entry('go /ɡəʊ/ · home /həʊm/',
  ['起点双唇自然放松，开口中等偏小，滑动时双唇逐渐收圆。','从口腔中央的 /ə/ 位置出发，舌向后、向上抬向 /ʊ/。','声带持续振动，起点较长，终点轻。','英式的起点偏中央，比美式的 /oʊ/ 更靠前，不要一开始就把嘴圆成“欧”。例词 phone /fəʊn/、no /nəʊ/。'],
  ['Start with relaxed lips and a medium-small opening; lips gradually round as you glide.','Start from central /ə/ and raise the tongue back and up towards /ʊ/.','Voiced throughout; longer at the start, light at the end.','The British start is central, further forward than American /oʊ/; do not round the lips from the very beginning. Also phone /fəʊn/, no /nəʊ/.']),
 ia:entry('ear /ɪə/ · here /hɪə/',
  ['从略展开的口型开始，滑动时放松成自然口型，开口略变大。','从前高的 /ɪ/ 位置出发，舌略向下、向中央移动，停在 /ə/。','声带持续振动，前面长，后面短而轻。','英式里 r 不发音，不要加卷舌；只有 r 后面跟着元音时才发，如 hearing /ˈhɪərɪŋ/。'],
  ['Start slightly spread; relax into a natural mouth shape, opening a little wider.','Start at front-high /ɪ/ and move the tongue slightly down and towards the centre, ending at /ə/.','Voiced throughout, longer at the front, short and light at the end.','The r is silent in British English; do not add a curl. It is only sounded before a vowel, as in hearing /ˈhɪərɪŋ/.']),
 ea:entry('chair /tʃeə/ · hair /heə/',
  ['从中等展开的口型开始，滑动时放松成自然口型。','从前半高的 /e/ 位置出发，舌向中央的 /ə/ 移动。','声带持续振动，前面长，后面短而轻。','不要加卷舌。现代英式口语里常把它读成一个长的单元音 /ɛː/。例词 there /ðeə/、care /keə/。'],
  ['Start with a medium spread mouth; relax into a natural shape as you glide.','Start at front half-high /e/ and move the tongue towards central /ə/.','Voiced throughout, longer at the front, short and light at the end.','Do not add an r-curl. In modern British speech it is often a long single vowel /ɛː/. Also there /ðeə/, care /keə/.']),
 ua:entry('poor /pʊə/ · tour /tʊə/',
  ['从略圆的口型开始，滑动时放松成自然口型。','从后高的 /ʊ/ 位置出发，舌向中央的 /ə/ 移动。','声带持续振动，前面长，后面短而轻。','这个音用得少，现代英式里很多词已经读成 /ɔː/，如 sure /ʃɔː/、poor /pɔː/；不要加卷舌。'],
  ['Start slightly rounded; relax into a natural mouth shape as you glide.','Start at back-high /ʊ/ and move the tongue towards central /ə/.','Voiced throughout, longer at the front, short and light at the end.','Now uncommon: many words use /ɔː/ in modern British English, e.g. sure /ʃɔː/, poor /pɔː/. Do not add an r-curl.']),
 // Plosives: block the air completely, let it build up, then release suddenly.
 // Voiceless /p t k/ are aspirated at the start of a stressed syllable; voiced /b d ɡ/ are not.
 p:entry('pig /pɪɡ/ · pen /pen/',
  ['双唇紧闭，舌头放松，预先摆成后面元音的位置。','气流在口内积聚，双唇突然打开，词首送出一小口气。清音，声带不振动。','不送气会听起来像 /b/。把手心放在嘴前对比 pig 和 big /bɪɡ/、pay /peɪ/ 和 bay /beɪ/。'],
  ['Lips pressed shut; tongue relaxed, already shaped for the following vowel.','Air builds up in the mouth, then the lips burst open with a small puff at the start of a word. Voiceless: vocal cords still.','Without the puff it sounds like /b/. Hold a palm in front of your mouth and compare pig with big /bɪɡ/, pay /peɪ/ with bay /beɪ/.']),
 b:entry('bag /bæɡ/ · bed /bed/',
  ['双唇紧闭，口型和 /p/ 一样。','双唇打开时气流较弱，不送气。浊音，声带振动（词首的振动常很弱）。','词尾的 b 只需闭唇，不要再加一个元音。对比 bat /bæt/ 和 pat /pæt/。'],
  ['Lips pressed shut, same shape as /p/.','Weaker release, no puff of air. Voiced: vocal cords vibrate (often only faintly at the start of a word).','At the end of a word just close the lips; do not add a vowel. Compare bat /bæt/ with pat /pæt/.']),
 t:entry('tea /tiː/ · ten /ten/',
  ['舌尖抵住上齿齿龈（上齿后面的凸起处），封住气流；位置比汉语的 t 更靠后。','舌尖突然离开，气流冲出，词首送气。清音，声带不振动。','词尾的 t 不要加一个“特”的元音。对比 tie /taɪ/ 和 die /daɪ/。'],
  ['Tongue tip pressed against the alveolar ridge (the bump behind the upper teeth), sealing the air; further back than a Chinese t.','Tip releases suddenly and air rushes out, with aspiration at the start of a word. Voiceless.','Do not add a vowel after a final t. Compare tie /taɪ/ with die /daɪ/.']),
 d:entry('dog /dɒɡ/ · dad /dæd/',
  ['舌位和 /t/ 一样，舌尖抵住上齿龈。','舌尖离开时气流较弱，不送气。浊音，声带振动。','词尾的 d 不要加一个“的”的元音。对比 dime /daɪm/ 和 time /taɪm/。'],
  ['Same tongue position as /t/: tip against the alveolar ridge.','Weaker release, no aspiration. Voiced: vocal cords vibrate.','Do not add a vowel after a final d. Compare dime /daɪm/ with time /taɪm/.']),
 k:entry('kite /kaɪt/ · cat /kæt/',
  ['舌后部抬起，抵住软腭（口腔后上部），封住气流；唇形随后面的元音变化。','舌后部突然离开，气流冲出，词首送气。清音，声带不振动。','词尾的 k 不要加元音。对比 coat /kəʊt/ 和 goat /ɡəʊt/。'],
  ['Back of the tongue raised to the soft palate, sealing the air; lips take the shape of the following vowel.','Back of the tongue releases suddenly and air rushes out, aspirated at the start of a word. Voiceless.','Do not add a vowel after a final k. Compare coat /kəʊt/ with goat /ɡəʊt/.']),
 g:entry('game /ɡeɪm/ · bag /bæɡ/',
  ['舌位和 /k/ 一样，舌后部抵住软腭。','舌后部离开时气流较弱，不送气。浊音，声带振动。','容易读成 /k/。对比 goat 和 coat、bag 和 back /bæk/。'],
  ['Same tongue position as /k/: back of the tongue against the soft palate.','Weaker release, no aspiration. Voiced: vocal cords vibrate.','Easy to turn into /k/. Compare goat with coat, bag with back /bæk/.']),
 // Fricatives: air squeezes through a narrow gap and can be held; pairs share the mouth shape.
 f:entry('fish /fɪʃ/ · fan /fæn/',
  ['上齿轻触下唇内侧，舌头放松。','气流从上齿和下唇的缝隙里挤出，发出摩擦声。清音，声带不振动。','不要用双唇吹气，也不要读成 /h/。对比 fan 和 van /væn/、fine /faɪn/ 和 vine /vaɪn/。'],
  ['Upper teeth lightly touching the inside of the lower lip; tongue relaxed.','Air squeezes through the gap between teeth and lip with audible friction. Voiceless.','Do not blow with both lips, and do not turn it into /h/. Compare fan with van /væn/, fine /faɪn/ with vine /vaɪn/.']),
 v:entry('van /væn/ · very /ˈveri/',
  ['口型和 /f/ 一样，上齿轻触下唇内侧。','声带振动，下唇会有轻微的麻麻的振动感。浊音。','容易发成 /w/（双唇圆）或不振动声带发成 /f/。对比 vine 和 wine /waɪn/、van 和 fan。'],
  ['Same shape as /f/: upper teeth lightly on the inside of the lower lip.','Vocal cords vibrate; the lower lip tingles slightly. Voiced.','Easy to turn into /w/ (rounded lips) or, without voicing, /f/. Compare vine with wine /waɪn/, van with fan.']),
 theta:entry('think /θɪŋk/ · three /θriː/',
  ['舌尖轻放在上下齿之间，或轻触上齿背；不要用力咬，也不要缩回去。','气流从舌尖和上齿之间的缝隙里挤出。清音，声带不振动。','容易发成 /s/ 或 /f/。对比 think 和 sink /sɪŋk/、three 和 free /friː/。'],
  ['Tongue tip lightly between the teeth, or touching the back of the upper teeth; do not bite hard or pull it back.','Air squeezes through the gap between tongue tip and upper teeth. Voiceless.','Easy to turn into /s/ or /f/. Compare think with sink /sɪŋk/, three with free /friː/.']),
 dh:entry('this /ðɪs/ · mother /ˈmʌðə/',
  ['口型和 /θ/ 一样，舌尖轻放在上下齿之间。','声带振动，气流较弱，舌尖会有轻微的麻麻的振动感。浊音。','容易发成 /z/ 或 /d/。对比 they /ðeɪ/ 和 day /deɪ/、breathe /briːð/ 和 breeze /briːz/。'],
  ['Same shape as /θ/: tongue tip lightly between the teeth.','Vocal cords vibrate with weaker airflow; the tongue tip tingles slightly. Voiced.','Easy to turn into /z/ or /d/. Compare they /ðeɪ/ with day /deɪ/, breathe /briːð/ with breeze /briːz/.']),
 s:entry('sun /sʌn/ · bus /bʌs/',
  ['嘴角展开，齿关几乎合拢；舌尖靠近上齿龈但不接触，或抵住下齿背。','气流从舌面中线的细缝里挤出，发“丝”声。清音，声带不振动。','舌尖伸出去会变成 /θ/，圆唇会变成 /ʃ/。对比 sip /sɪp/ 和 ship /ʃɪp/、sink 和 think。'],
  ['Corners spread, teeth almost closed; tongue tip near the alveolar ridge without touching, or against the lower teeth.','Air squeezes through a fine groove along the centre of the tongue, making a hiss. Voiceless.','Tip poking out becomes /θ/; rounded lips become /ʃ/. Compare sip /sɪp/ with ship /ʃɪp/, sink with think.']),
 z:entry('zoo /zuː/ · dogs /dɒɡz/',
  ['口型和 /s/ 一样。','声带振动，像小蜜蜂“嗡”。浊音。名词复数词尾的 -s 在浊音后面读 /z/。','容易不振动声带读成 /s/。对比 zoo 和 Sue /suː/、rise /raɪz/ 和 rice /raɪs/。'],
  ['Same mouth shape as /s/.','Vocal cords vibrate, like a bee buzzing. Voiced. Plural -s is /z/ after a voiced sound.','Easy to lose the voicing and say /s/. Compare zoo with Sue /suː/, rise /raɪz/ with rice /raɪs/.']),
 sh:entry('ship /ʃɪp/ · she /ʃiː/',
  ['双唇向前略圆突；舌前部抬向硬腭前部，舌尖靠近上齿龈后面但不接触。','气流挤出，发“嘘”声。清音，声带不振动。','不圆唇会变成 /s/，也不要读成汉语的“西”“希”。对比 she 和 see /siː/、sheep 和 cheap /tʃiːp/。'],
  ['Lips pushed slightly forward and rounded; front of the tongue raised towards the front of the hard palate, tip near but not touching behind the ridge.','Air squeezes out with a “sh” hush. Voiceless.','Unrounded lips become /s/. Compare she with see /siː/, sheep with cheap /tʃiːp/.']),
 zh:entry('vision /ˈvɪʒn/ · measure /ˈmeʒə/',
  ['口型和 /ʃ/ 一样，双唇前突，舌前部抬向硬腭。','声带振动，气流挤出。浊音。很少出现在词首，多在词中或词尾，如 pleasure /ˈpleʒə/。','不要在前面加一个堵塞再放开的动作，否则会变成 /dʒ/。'],
  ['Same shape as /ʃ/: lips pushed forward, front of the tongue raised towards the palate.','Vocal cords vibrate as air squeezes out. Voiced. Rare at the start of a word; mostly medial or final, e.g. pleasure /ˈpleʒə/.','Do not add a block-and-release before it, or it becomes /dʒ/.']),
 h:entry('hat /hæt/ · hello /həˈləʊ/',
  ['口型预先摆成后面元音的位置，舌头不抬高。','声门张开，气流直接从口腔出去，摩擦很轻，像哈气。清音。','英语的 /h/ 是喉音，不像汉语“喝”那样把舌根抬向软腭。对比 hat 和 at /æt/、heart /hɑːt/ 和 art /ɑːt/。有些词的 h 不发音，如 hour /ˈaʊə/、honest /ˈɒnɪst/。'],
  ['Mouth pre-shaped for the following vowel; tongue not raised.','Glottis open, air flows straight out with very light friction, like a sigh. Voiceless.','English /h/ comes from the throat; do not raise the back of the tongue. Compare hat with at /æt/, heart /hɑːt/ with art /ɑːt/. The h is silent in hour /ˈaʊə/ and honest /ˈɒnɪst/.']),
 // Affricates: a plosive block released into friction in one continuous movement.
 ch:entry('chair /tʃeə/ · lunch /lʌntʃ/',
  ['双唇略圆突；舌尖抵住上齿龈后部，先像 /t/ 那样封住气流。','舌尖缓缓放开，直接滑成 /ʃ/ 的摩擦，是一个连贯动作。清音，声带不振动。','没有先堵住会变成 /ʃ/，分成两个音 /t/ 和 /ʃ/ 会变硬。对比 chair 和 share /ʃeə/、cheap /tʃiːp/ 和 sheep、watch /wɒtʃ/ 和 wash /wɒʃ/。'],
  ['Lips slightly rounded and pushed forward; tongue tip against the back of the alveolar ridge, first sealing the air like /t/.','Tip releases slowly, sliding straight into /ʃ/ friction in one continuous movement. Voiceless.','Without the initial block it becomes /ʃ/; splitting it into /t/ + /ʃ/ sounds harsh. Compare chair with share /ʃeə/, cheap /tʃiːp/ with sheep, watch /wɒtʃ/ with wash /wɒʃ/.']),
 jh:entry('jump /dʒʌmp/ · jam /dʒæm/',
  ['舌位和 /tʃ/ 一样，双唇略圆突，舌尖抵住上齿龈后部。','先堵后放，滑成 /ʒ/ 的摩擦。浊音，声带振动。','容易不振动声带读成 /tʃ/。对比 jeep /dʒiːp/ 和 cheap、joke /dʒəʊk/ 和 choke /tʃəʊk/。'],
  ['Same tongue position as /tʃ/: lips slightly rounded, tip against the back of the alveolar ridge.','Block then release, sliding into /ʒ/ friction. Voiced: vocal cords vibrate.','Easy to lose the voicing and say /tʃ/. Compare jeep /dʒiːp/ with cheap, joke /dʒəʊk/ with choke /tʃəʊk/.']),
 // Nasals: mouth blocked, soft palate lowered, all sound and air through the nose; all voiced.
 m:entry('moon /muːn/ · man /mæn/',
  ['双唇闭合，舌头放松，预先摆成后面元音的位置。','软腭下降，声带振动，气流全部从鼻腔出去。把手指轻放在鼻翼上能感到振动。','词尾的 /m/ 要把嘴唇闭拢，否则会变成 /n/。对比 team /tiːm/ 和 teen /tiːn/、rum /rʌm/ 和 run /rʌn/。'],
  ['Lips closed; tongue relaxed, pre-shaped for the following vowel.','Soft palate lowered, vocal cords vibrating, all air through the nose. Rest a finger on the side of your nose to feel it buzz.','Close the lips for a final /m/ or it becomes /n/. Compare team /tiːm/ with teen /tiːn/, rum /rʌm/ with run /rʌn/.']),
 n:entry('nose /nəʊz/ · sun /sʌn/',
  ['舌尖抵住上齿龈，和 /t/ /d/ 的位置一样，口腔被堵住。','软腭下降，声带振动，气流从鼻腔出去。','容易和 /l/ 混，也容易和 /ŋ/ 混。对比 night /naɪt/ 和 light /laɪt/、sin /sɪn/ 和 sing /sɪŋ/。'],
  ['Tongue tip against the alveolar ridge, same place as /t/ and /d/; mouth blocked.','Soft palate lowered, vocal cords vibrating, air out through the nose.','Easy to confuse with /l/ or /ŋ/. Compare night /naɪt/ with light /laɪt/, sin /sɪn/ with sing /sɪŋ/.']),
 ng:entry('sing /sɪŋ/ · long /lɒŋ/',
  ['舌后部抬起抵住软腭，和 /k/ /ɡ/ 的位置一样，口腔被堵住。','软腭下降，声带振动，气流从鼻腔出去。只出现在词中和词尾，不出现在词首。','常见的 -ng 结尾不发 /ɡ/，sing 是 /sɪŋ/ 不是 /sɪŋɡ/，但 finger /ˈfɪŋɡə/ 要发 /ɡ/。也不要读成 /n/，对比 thing /θɪŋ/ 和 thin /θɪn/。'],
  ['Back of the tongue raised to the soft palate, same place as /k/ and /ɡ/; mouth blocked.','Soft palate lowered, vocal cords vibrating, air out through the nose. Only medial or final, never word-initial.','Final -ng has no /ɡ/: sing is /sɪŋ/, not /sɪŋɡ/ — but finger /ˈfɪŋɡə/ does have /ɡ/. Do not turn it into /n/: compare thing /θɪŋ/ with thin /θɪn/.']),
 // Approximants: voiced, airflow unblocked, no real friction; /w j/ glide quickly into the vowel.
 l:entry('lion /ˈlaɪən/ · light /laɪt/',
  ['舌尖抵住上齿龈，舌头两侧留出空隙。词首的 /l/ 舌面较平，词尾的 /l/（如 ball）舌后部会向软腭抬起，舌尖仍然抵住齿龈。','声带振动，气流从舌头两侧通过。','词尾的 /l/ 舌尖没有抵住齿龈，会变成“哦”（cool 读成“酷哦”）。也容易和 /n/、/r/ 混。对比 light 和 night、light 和 right /raɪt/。'],
  ['Tongue tip against the alveolar ridge with gaps at both sides. Initial /l/ has a flatter tongue; final /l/ (as in ball) raises the back of the tongue towards the soft palate while the tip stays on the ridge.','Voiced; air passes around both sides of the tongue.','If the tip leaves the ridge in final /l/, it turns into a vowel-like sound. Also easy to confuse with /n/ and /r/. Compare light with night, light with right /raɪt/.']),
 r:entry('red /red/ · run /rʌn/',
  ['双唇略圆并向前突；舌尖向上向后卷起，靠近上齿龈后部，但不要碰到硬腭，也不要卷得太高。','声带振动，气流从舌尖和上腭之间的空隙通过。英式里 /r/ 只出现在元音前面（red、around、very），元音后面不发（car、bird）。','只圆唇不卷舌会变成 /w/，舌尖抵住齿龈会变成 /l/。对比 right 和 light、red 和 led /led/、read /riːd/ 和 lead /liːd/。'],
  ['Lips slightly rounded and pushed forward; tongue tip curled up and back towards behind the ridge, without touching the palate or curling too high.','Voiced; air passes through the gap between tongue tip and palate. In British English /r/ only occurs before a vowel (red, around, very), never after one (car, bird).','Rounded lips without the curl become /w/; tip touching the ridge becomes /l/. Compare right with light, red with led /led/, read /riːd/ with lead /liːd/.']),
 w:entry('water /ˈwɔːtə/ · wind /wɪnd/',
  ['双唇收圆并向前突出，像 /uː/ 的口型；舌后部同时抬向软腭。','声带振动，没有摩擦；双唇迅速放开，滑向后面的元音。','上齿咬下唇会变成 /v/。圆唇要到位，再滑向元音。对比 wine /waɪn/ 和 vine /vaɪn/、west /west/ 和 vest /vest/。'],
  ['Lips rounded and pushed forward, like /uː/; back of the tongue raised towards the soft palate at the same time.','Voiced, no friction; lips release quickly and glide into the following vowel.','Teeth on the lower lip make it /v/. Round fully, then glide. Compare wine /waɪn/ with vine /vaɪn/, west /west/ with vest /vest/.']),
 j:entry('yes /jes/ · you /juː/',
  ['双唇展开，舌前部抬向硬腭，位置和 /iː/ 的起点相近。','声带振动，没有摩擦；像一个很短的“衣”，立刻滑向后面的元音。','容易发成 /dʒ/（多了一个堵塞和摩擦），或者把 /iː/ 拉得太长。对比 yet /jet/ 和 jet /dʒet/。'],
  ['Lips spread; front of the tongue raised towards the hard palate, close to the starting position of /iː/.','Voiced, no friction; like a very short “ee” that immediately glides into the following vowel.','Easy to turn into /dʒ/ (an extra block and friction) or to stretch it into /iː/. Compare yet /jet/ with jet /dʒet/.']),
};

export function guideFor(id){
 const guide=PHONEME_GUIDE[id];if(!guide)return null;
 const lang=locale==='en'?'en':'zh';
 const labels=guide.zh.length===4?VOWEL_LABELS[lang]:CONSONANT_LABELS[lang];
 return {examples:guide.examples,sections:guide[lang].map((text,index)=>({label:labels[index],text}))};
}

// Reading notes that frame the whole guide: accent, terminology and group behaviour.
const NOTES=[
 {zh:['英式标准发音（RP）','20 个元音（7 个短元音、5 个长元音、8 个双元音）和 24 个辅音。美式在少数音上不同：没有 /ɒ/，/əʊ/ 读 /oʊ/，/r/ 在元音后也发音。'],
  en:['British standard pronunciation (RP)','20 vowels (7 short, 5 long, 8 diphthongs) and 24 consonants. American English differs on a few sounds: no /ɒ/, /əʊ/ becomes /oʊ/, and /r/ is sounded after vowels too.']},
 {zh:['术语','舌位的“高”和“低”对应嘴张开的程度，“前”和“后”指舌头隆起的位置。“圆唇”是双唇收圆前突，“展唇”是嘴角向两侧拉开。“紧”和“松”指舌肌的紧张程度。“清音”声带不振动，“浊音”声带振动，把手轻放在喉咙上就能感觉到。'],
  en:['Terminology','Tongue “high” and “low” match how far the mouth opens; “front” and “back” say where the tongue bunches. “Rounded” lips are circled and pushed forward; “spread” lips pull the corners sideways. “Tense” and “lax” describe tongue-muscle tension. Voiceless sounds keep the vocal cords still, voiced sounds vibrate them — rest a hand on your throat to feel it.']},
 {zh:['短元音 · 长元音 · 双元音','短元音发得短而轻，发完立刻停止，不要拖长。长元音保持稳定，时长约为短元音两倍；音标里的 ː 是“拉长”的记号，但长元音不只是拉长，舌肌也更紧张。双元音从一个元音位置连续滑向另一个，中间不停顿：前一个音长而清楚，后一个短而轻，只是滑向的方向，不必真的到达终点。'],
  en:['Short · long · diphthongs','Short vowels are brief and light: stop as soon as the sound is made, do not stretch them. Long vowels stay steady for about twice as long; ː means “lengthen”, but the tongue is tenser too, not just longer. Diphthongs glide continuously from one vowel position to another without pausing: the first part is longer and clearer, the second short and light — just the direction of the glide, no need to fully arrive.']},
 {zh:['爆破音 · 摩擦音 · 破擦音 · 鼻音 · 近音','爆破音先完全堵住气流、让气流积聚，再突然放开；清音 /p t k/ 在词首重读时送气，浊音 /b d ɡ/ 不送气。摩擦音气流从窄缝挤出，可以持续拉长，清浊成对的音口型相同。破擦音是先堵后放再加摩擦，一口气连续完成。鼻音口腔堵住、软腭下降，声音和气流全部从鼻腔出去，都是浊音。/l r w j/ 都是浊音，气流不被堵住、没有明显摩擦，/w j/ 是半元音，要快速滑向后面的元音。'],
  en:['Plosives · fricatives · affricates · nasals · approximants','Plosives block the air completely, let it build up, then release suddenly; voiceless /p t k/ are aspirated at the start of a stressed syllable, voiced /b d ɡ/ are not. Fricatives squeeze air through a narrow gap and can be held; voicing pairs share the mouth shape. Affricates block, release, then add friction in one continuous movement. Nasals block the mouth and lower the soft palate so all sound and air leave through the nose; all are voiced. /l r w j/ are voiced with unblocked airflow and no real friction; /w j/ are semi-vowels that glide quickly into the next vowel.']},
 {zh:['说明','内容依据通行的英式发音语音学描述整理，不同词典和教材对个别音的细节略有差异，以你使用的词典为准。点每张卡上的“听单音”可以听这个音的单独发音。'],
  en:['Note','Compiled from standard descriptions of British pronunciation; dictionaries and textbooks differ slightly on individual sounds, so follow the dictionary you use. Tap “Hear the sound” on any card to hear the sound on its own.']},
];
export function guideNotes(){
 const lang=locale==='en'?'en':'zh';
 return NOTES.map(note=>({title:note[lang][0],text:note[lang][1]}));
}

// The pairs learners mix up most, with the one difference that matters.
const CONTRASTS=[
 ['/iː/ — /ɪ/','/iː/ 嘴角拉开、舌位高且长；/ɪ/ 放松、短促、舌位略低','/iː/ corners spread, tongue high and long; /ɪ/ relaxed, short, tongue slightly lower','sheep /ʃiːp/ — ship /ʃɪp/'],
 ['/e/ — /æ/','/e/ 嘴半开；/æ/ 嘴张得更大，舌头压低','/e/ mouth half open; /æ/ mouth wider, tongue pressed low','bed /bed/ — bad /bæd/'],
 ['/ʌ/ — /ɑː/','/ʌ/ 短，嘴微张；/ɑː/ 长，嘴张大，舌位靠后','/ʌ/ short, mouth slightly open; /ɑː/ long, mouth wide, tongue back','cup /kʌp/ — carp /kɑːp/'],
 ['/ɒ/ — /ɔː/','/ɒ/ 短，嘴微圆；/ɔː/ 长，圆唇更紧，舌位更高','/ɒ/ short, lips slightly rounded; /ɔː/ long, rounding tighter, tongue higher','cot /kɒt/ — caught /kɔːt/'],
 ['/ʊ/ — /uː/','/ʊ/ 短，唇放松；/uː/ 长，圆唇前突','/ʊ/ short, lips relaxed; /uː/ long, lips rounded and pushed forward','full /fʊl/ — fool /fuːl/'],
 ['/ɜː/ — /ɔː/','/ɜː/ 唇自然放松；/ɔː/ 要圆唇','/ɜː/ lips naturally relaxed; /ɔː/ lips rounded','bird /bɜːd/ — board /bɔːd/'],
 ['/p t k/ — /b d ɡ/','清音声带不振动，开头送气；浊音声带振动','Voiceless: cords still, aspirated at the start; voiced: cords vibrate','pen /pen/ — ben /ben/ · tie /taɪ/ — die /daɪ/ · back /bæk/ — bag /bæɡ/'],
 ['/f/ — /v/','都是上齿咬下唇；/f/ 声带不振动，/v/ 振动','Both upper teeth on lower lip; /f/ voiceless, /v/ voiced','fine /faɪn/ — vine /vaɪn/'],
 ['/v/ — /w/','/v/ 上齿咬下唇；/w/ 圆唇，牙齿不碰唇','/v/ teeth on lip; /w/ rounded lips, teeth never touch the lip','vest /vest/ — west /west/'],
 ['/θ/ — /s/','/θ/ 舌尖放在上下齿之间；/s/ 舌尖在齿后','/θ/ tongue tip between the teeth; /s/ tip behind the teeth','think /θɪŋk/ — sink /sɪŋk/'],
 ['/ð/ — /z/','/ð/ 舌尖放在齿间并振动声带；/z/ 舌尖不出齿','/ð/ tip between the teeth with voicing; /z/ tip stays behind the teeth','breathe /briːð/ — breeze /briːz/'],
 ['/s/ — /ʃ/','/s/ 嘴角拉开；/ʃ/ 嘴唇略圆并前突','/s/ corners spread; /ʃ/ lips slightly rounded and pushed forward','sea /siː/ — she /ʃiː/'],
 ['/ʃ/ — /tʃ/','/ʃ/ 持续摩擦；/tʃ/ 先堵住再爆出','/ʃ/ continuous friction; /tʃ/ block first, then burst out','ship /ʃɪp/ — chip /tʃɪp/'],
 ['/tʃ/ — /dʒ/','/tʃ/ 声带不振动；/dʒ/ 声带振动','/tʃ/ voiceless; /dʒ/ voiced','cheap /tʃiːp/ — jeep /dʒiːp/'],
 ['/l/ — /r/','/l/ 舌尖抵上齿龈；/r/ 舌尖卷起，不碰上腭','/l/ tip on the alveolar ridge; /r/ tip curled, not touching the palate','light /laɪt/ — right /raɪt/'],
 ['/n/ — /ŋ/','/n/ 舌尖抵上齿龈；/ŋ/ 舌后部抵软腭','/n/ tip on the ridge; /ŋ/ back of tongue on the soft palate','sin /sɪn/ — sing /sɪŋ/'],
 ['/n/ — /l/','/n/ 气流从鼻腔出；/l/ 气流从舌两侧出','/n/ air through the nose; /l/ air around both sides of the tongue','night /naɪt/ — light /laɪt/'],
];
export function guideContrasts(){
 const lang=locale==='en'?2:1;
 return CONTRASTS.map(row=>({pair:row[0],note:row[lang],words:row[3]}));
}

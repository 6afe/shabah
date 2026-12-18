'use strict';

/**
 * shabah (شبه — "resemblance") — Arabic name matching across scripts.
 *
 * Saudi/Gulf data is full of the same person written three ways:
 * محمد / Mohammed / Muhammad, عبد الرحمن / Abdulrahman / Abd al-Rahman,
 * الشهري / Alshehri / Al-Shehri. Generic fuzzy matching fails both ways:
 * it misses those, and it happily merges محمد with محمود (same consonant
 * skeleton, different people).
 *
 * shabah combines a curated dictionary of common Saudi/Gulf given and
 * family names with their usual Latin spellings, Arabic normalization,
 * consonant skeletons, and an explainable score with reasons — so a
 * human reviews only the genuinely uncertain pairs.
 *
 * It matches names only. Same name ≠ same person; combine with DOB,
 * phone or ID for real entity resolution.
 */

// [canonical Arabic, ...usual Latin spellings]
const NAME_TABLE = [
  ['محمد', 'mohammed', 'muhammad', 'mohamed', 'mohammad', 'mohamad', 'muhammed', 'mohd'],
  ['أحمد', 'ahmed', 'ahmad'],
  ['محمود', 'mahmoud', 'mahmud'],
  ['خالد', 'khaled', 'khalid'],
  ['عبدالله', 'abdullah', 'abdallah', 'abdulla'],
  ['عبدالرحمن', 'abdulrahman', 'abdurrahman', 'abdulrahman', 'abdelrahman'],
  ['عبدالعزيز', 'abdulaziz', 'abdelaziz', 'abdulaziz'],
  ['عبدالملك', 'abdulmalik', 'abdulmalek'],
  ['عبدالمجيد', 'abdulmajeed', 'abdulmajid'],
  ['عبداللطيف', 'abdullatif', 'abdulatif'],
  ['سارة', 'sarah', 'sara'],
  ['فاطمة', 'fatima', 'fatimah', 'fatma'],
  ['مريم', 'maryam', 'mariam'],
  ['نورة', 'noura', 'nora', 'nourah'],
  ['سعود', 'saud'],
  ['فيصل', 'faisal', 'faysal'],
  ['تركي', 'turki'],
  ['بندر', 'bandar'],
  ['سلطان', 'sultan'],
  ['نايف', 'naif', 'nayef', 'naif'],
  ['ماجد', 'majed', 'majid'],
  ['ريان', 'rayan'],
  ['يوسف', 'youssef', 'yusuf', 'yousef', 'yousif'],
  ['إبراهيم', 'ibrahim', 'ebrahim'],
  ['عمر', 'omar', 'umar'],
  ['علي', 'ali'],
  ['حسن', 'hassan', 'hasan'],
  ['حسين', 'hussein', 'hussain', 'husain', 'husein'],
  ['عثمان', 'othman', 'osman', 'uthman'],
  ['سلمان', 'salman'],
  ['طلال', 'talal'],
  ['فهد', 'fahd', 'fahad'],
  ['مشعل', 'mishaal', 'meshal', 'mishal'],
  ['هيفاء', 'haifa', 'hayfa', 'haifaa'],
  ['لطيفة', 'latifa', 'lateefa'],
  ['منيرة', 'munira', 'muneera'],
  ['الجوهرة', 'aljawhara', 'jawhara'],
  ['شيخة', 'sheikha', 'shaikha'],
  ['حصة', 'hessa', 'hissa'],
  ['دلال', 'dalal'],
  ['ريم', 'reem', 'rim'],
  ['لمى', 'lama'],
  ['هيا', 'haya'],
  ['أمل', 'amal'],
  ['هند', 'hind'],
  ['عبير', 'abeer', 'abir'],
  ['أسماء', 'asma', 'asmaa'],
  ['خديجة', 'khadija', 'khadeeja'],
  ['عائشة', 'aisha', 'ayesha'],
  ['زينب', 'zainab', 'zaynab'],
  ['حليمة', 'halima', 'haleema'],
  ['سعد', 'saad'],
  ['راشد', 'rashid', 'rashed'],
  ['حمد', 'hamad'],
  ['ناصر', 'nasser', 'naser', 'nasir'],
  ['وليد', 'walid', 'waleed'],
  ['زياد', 'ziad', 'ziyad'],
  ['طارق', 'tariq', 'tarek'],
  ['سامي', 'sami'],
  ['رامي', 'rami'],
  ['كريم', 'karim', 'kareem'],
  ['ياسر', 'yasser', 'yaser'],
  ['عمرو', 'amr'],
  ['بدر', 'badr'],
  ['أنس', 'anas'],
  ['بلال', 'bilal'],
  ['حمزة', 'hamza', 'hamzah'],
  ['زيد', 'zaid', 'zayd'],
  ['سيف', 'saif'],
  ['ليث', 'laith'],
  ['غيث', 'ghaith'],
  ['عبدالسلام', 'abdulsalam', 'abdussalam'],
  ['عبدالحكيم', 'abdulhakim'],
  ['عبدالكريم', 'abdulkarim', 'abdulkareem'],
  ['عبدالوهاب', 'abdulwahab'],
  ['عبدالرزاق', 'abdulrazzaq', 'abdulrazak'],
  ['عبدالقادر', 'abdulqader', 'abdulkader'],
  ['منصور', 'mansour', 'mansur'],
  ['سليمان', 'sulaiman', 'suleiman', 'soliman'],
  ['إسماعيل', 'ismail', 'ismael'],
  ['يحيى', 'yahya', 'yehia'],
  ['زكريا', 'zakaria', 'zakariya'],
  ['أيوب', 'ayoub', 'ayub'],
  ['هارون', 'haroon', 'harun'],
  ['موسى', 'musa', 'mousa'],
  ['عيسى', 'issa', 'eisa'],
  ['داود', 'dawood', 'dawud'],
  ['صالح', 'saleh', 'salih'],
  ['عادل', 'adel', 'adil'],
  ['جمال', 'jamal'],
  ['كمال', 'kamal'],
  ['نبيل', 'nabil', 'nabeel'],
  ['هشام', 'hisham', 'hesham'],
  ['وائل', 'wael', 'wail'],
  ['باسم', 'basem', 'basim'],
  ['حاتم', 'hatem', 'hatim'],
  ['رائد', 'raed', 'raid'],
  ['فارس', 'fares', 'faris'],
  ['سالم', 'salem', 'salim'],
  ['غانم', 'ghanem', 'ghanim'],
  ['حازم', 'hazem', 'hazim'],
  ['أكرم', 'akram'],
  ['أسامة', 'osama', 'usama'],
  ['هيثم', 'haitham', 'haytham'],
  ['معاذ', 'muath', 'moaz', 'muaz'],
  ['براء', 'baraa', 'bara'],
  ['قصي', 'qusai', 'qusay'],
  ['لؤي', 'luai', 'loay'],
  ['عدنان', 'adnan'],
  ['مروان', 'marwan'],
  ['صفوان', 'safwan'],
  ['رضوان', 'radwan', 'ridwan'],
  ['شاكر', 'shaker', 'shakir'],
  ['نزار', 'nizar'],
  ['بشير', 'bashir', 'basheer'],
  ['منذر', 'munther', 'munthir'],
  ['ثامر', 'thamer', 'thamir'],
  ['ضيف', 'daif'],
  ['متعب', 'mutaib', 'miteb'],
  ['نواف', 'nawaf'],
  ['راكان', 'rakan'],
  ['عزام', 'azzam'],
  ['فياض', 'fayyad'],
  ['حياة', 'hayat'],
  ['أروى', 'arwa'],
  ['دانة', 'dana'],
  ['جود', 'joud', 'jood'],
  ['لينا', 'lina', 'leena'],
  ['رنا', 'rana'],
  ['دينا', 'dina', 'deena'],
  ['هبة', 'hiba', 'heba'],
  ['رشا', 'rasha'],
  ['سمر', 'samar'],
  ['نادية', 'nadia', 'nadya'],
  ['سمية', 'sumaya', 'somaya'],
  ['آية', 'aya'],
  ['إيمان', 'iman', 'eman'],
  ['أماني', 'amani'],
  ['تهاني', 'tahani'],
  ['أفنان', 'afnan'],
  ['رغد', 'raghad'],
  ['شهد', 'shahad'],
  ['وعد', 'waad'],
  ['عهود', 'uhud', 'ouhoud'],
  ['خلود', 'kholoud', 'khulud'],
  ['أثير', 'atheir', 'athir'],
  ['سديم', 'sadeem', 'sadim'],
  ['وتين', 'wateen'],
  ['لجين', 'lujain'],
  ['ابو', 'abu', 'abou', 'aboo'],
  ['ام', 'umm', 'oum'],
  ['بكر', 'bakr', 'bakar'],
  ['رياض', 'riyadh', 'riyad'],
  ['فواز', 'fawaz'],
  ['مساعد', 'musaed', 'mosaed', 'musaid'],
  ['سطام', 'sattam', 'settam'],
  ['مهند', 'muhannad', 'mohanad'],
  ['مازن', 'mazen', 'mazin'],
  ['عبدالإله', 'abdulilah', 'abdelilah', 'abdulelah'],
  ['عبدالمحسن', 'abdulmohsen', 'abdulmuhsin'],
  ['عبدالهادي', 'abdulhadi'],
  ['عبدالباسط', 'abdulbasit', 'abdelbasset'],
  ['غادة', 'ghada', 'ghadah'],
  ['هدى', 'huda', 'hoda'],
  ['منال', 'manal'],
  ['نجلاء', 'najla', 'najlaa'],
  ['ريما', 'rima', 'reema'],
  ['ملاك', 'malak'],
  // family names (الـ form canonical; bare form also indexed)
  ['الشهري', 'alshehri', 'alshahri', 'shehri', 'shahri'],
  ['القحطاني', 'alqahtani', 'qahtani'],
  ['العتيبي', 'alotaibi', 'otaibi', 'alutaybi'],
  ['الدوسري', 'aldossari', 'dossari', 'aldosari'],
  ['الغامدي', 'alghamdi', 'ghamdi'],
  ['الشمري', 'alshammari', 'shammari'],
  ['الحربي', 'alharbi', 'harbi'],
  ['المطيري', 'almutairi', 'mutairi'],
  ['الزهراني', 'alzahrani', 'zahrani'],
  ['السبيعي', 'alsubaie', 'subaie', 'alsubai'],
  ['العنزي', 'alanazi', 'anazi'],
  ['الرشيدي', 'alrashidi', 'rashidi'],
  ['الخالدي', 'alkhaldi', 'khaldi'],
  ['العمري', 'alamri', 'amri'],
  ['الشريف', 'alsharif', 'sharif'],
  ['الهاشمي', 'alhashimi', 'hashimi'],
  ['المالكي', 'almalki', 'malki'],
  ['الثقفي', 'althaqafi', 'thaqafi'],
  ['القرني', 'alqarni', 'qarni'],
  ['الأسمري', 'alasmari', 'asmari'],
  ['الفيفي', 'alfaifi', 'faifi'],
  ['الحازمي', 'alhazmi', 'hazmi'],
  ['السلمي', 'alsulami', 'sulami'],
  ['الجهني', 'aljuhani', 'juhani'],
  ['البلوي', 'albalawi', 'balawi'],
  ['الرويلي', 'alruwaili', 'ruwaili'],
  ['الحسيني', 'alhusseini', 'husseini'],
  ['النجار', 'alnajjar', 'najjar'],
  ['الحداد', 'alhaddad', 'haddad'],
  ['الخياط', 'alkhayyat', 'khayyat'],
  ['العطار', 'alattar', 'attar'],
  ['العجمي', 'alajmi', 'ajmi'],
  ['الشهراني', 'alshahrani', 'shahrani'],
  ['البقمي', 'albaqami', 'baqami'],
  ['السديري', 'alsudairi', 'sudairi'],
  ['التميمي', 'altamimi', 'tamimi'],
  ['العوفي', 'alawfi', 'awfi'],
  ['الغنام', 'alghannam', 'ghannam'],
  ['الزامل', 'alzamil', 'zamil'],
  ['العثيمين', 'alothaimeen', 'othaimeen'],
  ['الراجحي', 'alrajhi', 'rajhi'],
  ['الجابري', 'aljaberi', 'jaberi'],
  ['الكعبي', 'alkaabi', 'kaabi'],
  ['المري', 'almarri', 'marri'],
  ['الهاجري', 'alhajri', 'hajri'],
  ['اليامي', 'alyami', 'yami'],
];

function normalizeArabic(str) {
  return str
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '') // harakat + tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ء/g, '');
}

function normalizeLatin(str) {
  return str
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[''`]/g, '');
}

const isArabicToken = (t) => /[\u0600-\u06FF]/.test(t);

// Build lookup: normalized token -> canonical Arabic
const LOOKUP = new Map();
for (const [canonical, ...variants] of NAME_TABLE) {
  LOOKUP.set(normalizeArabic(canonical), canonical);
  // bare family name without ال
  if (canonical.startsWith('ال')) LOOKUP.set(normalizeArabic(canonical.slice(2)), canonical);
  for (const v of variants) LOOKUP.set(v, canonical);
}
const KNOWN_NAMES = [...new Set(NAME_TABLE.map(([c]) => c))];

/** Particles meaning "son/daughter of": ignored when matching (bin Salman = Salman's son). */
const PARTICLES = new Set(['bin', 'ben', 'ibn', 'bint', 'binti', 'بن', 'ابن', 'بنت', 'ابنه']);

/** Split a full name into comparable tokens, merging عبد + الX and dropping standalone ال/al. */
function tokenize(name) {
  const raw = String(name).trim().split(/[\s\-_.]+/).filter(Boolean);
  const tokens = [];
  for (let i = 0; i < raw.length; i++) {
    const t = raw[i];
    const norm = isArabicToken(t) ? normalizeArabic(t) : normalizeLatin(t);
    if (norm === 'ال' || norm === 'al' || norm === 'el') continue;
    // عبد الرحمن -> عبدالرحمن ; abd al rahman / abdul rahman -> abdulrahman
    if ((norm === 'عبد' || norm === 'abd' || norm === 'abdel' || norm === 'abdul') && i + 1 < raw.length) {
      let next = raw[i + 1];
      let nextNorm = isArabicToken(next) ? normalizeArabic(next) : normalizeLatin(next);
      if ((nextNorm === 'ال' || nextNorm === 'al' || nextNorm === 'el') && i + 2 < raw.length) {
        i++;
        next = raw[i + 1];
        nextNorm = isArabicToken(next) ? normalizeArabic(next) : normalizeLatin(next);
      }
      if (isArabicToken(t)) tokens.push('عبد' + nextNorm);
      else tokens.push('abdul' + nextNorm.replace(/^(al|el)/, ''));
      i++;
      continue;
    }
    tokens.push(norm);
  }
  return tokens;
}

/** Canonical form of a full name: known tokens become their Arabic canonical. */
function canonicalName(name) {
  return tokenize(name).map((t) => LOOKUP.get(t) || t).join(' ');
}

const ARABIC_TO_LATIN = {
  'ا': '', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh',
  'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's',
  'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': '', 'غ': 'gh', 'ف': 'f', 'ق': 'q',
  'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w', 'ي': 'y',
};
// Skeleton symbols for Arabic letters whose Latin form is a digraph, so a
// letter pair like ك+ه is never mistaken for "kh". ق joins k like Latin q.
const ARABIC_SYMBOL = { 'ث': '0', 'ذ': '1', 'غ': '2', 'خ': 'x', 'ش': 'c', 'ق': 'k' };

/**
 * Consonant skeleton of one name token, script-independent:
 * Mohammed -> mhmd, محمد -> mhmd, محمود -> mhmd (which is exactly why
 * the dictionary check matters: same skeleton, different people).
 * A leading Arabic ال / Latin al is the article and is ignored.
 */
function consonantSkeleton(token) {
  let s = String(token);
  if (isArabicToken(s)) {
    s = normalizeArabic(s);
    if (/^ال.{3,}/.test(s)) s = s.slice(2); // الزامل -> زامل (keep الله, الف)
    s = [...s].map((ch) => ARABIC_SYMBOL[ch] ?? ARABIC_TO_LATIN[ch] ?? '').join('')
      .replace(/[aeiou]/g, '').replace(/(.)\1+/g, '$1');
    return s;
  }
  s = normalizeLatin(s)
    .replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/c(?=[aou])/g, 'k')
    .replace(/q/g, 'k')
    .replace(/^(al|el)(?=.{3})/, '');
  // drop vowels, collapse doubles
  s = s.replace(/[aeiou]/g, '');
  s = s.replace(/(.)\1+/g, '$1');
  // digraphs to single symbols for cross-script comparison
  s = s.replace(/kh/g, 'x').replace(/sh/g, 'c').replace(/th/g, '0')
    .replace(/dh/g, '1').replace(/gh/g, '2').replace(/ch/g, 'c');
  return s;
}

/**
 * Looser skeleton for the fallback only: Arabic و/ي are often long vowels
 * (كريم = Kareem) and a final ه/h is just the ah/ة ending, so drop medial
 * w/y and a trailing h on both sides before comparing.
 */
function looseSkeleton(sk) {
  return sk.replace(/(?<=.)[wy]/g, '').replace(/(?<=.)h$/, '').replace(/(.)\1+/g, '$1');
}

/**
 * First-letter key for initials like "M." — script-independent. Latin vowels
 * keep their class (a / i,e / o,u) so "A." never matches Omar; an Arabic
 * alef/ayn start ('*') can be any vowel.
 */
function initialKey(token) {
  if (isArabicToken(token)) {
    const m = ARABIC_TO_LATIN[normalizeArabic(token)[0]];
    return m === undefined || m === '' ? '*' : m[0];
  }
  const c = normalizeLatin(token)[0] || '';
  if (c === 'a') return 'a';
  if (c === 'e' || c === 'i') return 'i';
  if (c === 'o' || c === 'u') return 'u';
  return c === 'q' ? 'k' : c;
}

function sameInitial(a, b) {
  const x = initialKey(a);
  const y = initialKey(b);
  const isVowel = (k) => k === 'a' || k === 'i' || k === 'u';
  return x === y || (x === '*' && isVowel(y)) || (y === '*' && isVowel(x));
}

function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1, dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

// Token pairs repeat a lot in real lists (everyone is محمد/الشهري), so memoize.
const PAIR_CACHE = new Map();
const PAIR_CACHE_MAX = 200000;

function tokenSimilarity(a, b) {
  if (a > b) [a, b] = [b, a]; // symmetric: one cache entry, one stable reason text
  const key = a + '\0' + b;
  let hit = PAIR_CACHE.get(key);
  if (!hit) {
    hit = tokenSimilarityUncached(a, b);
    if (PAIR_CACHE.size >= PAIR_CACHE_MAX) PAIR_CACHE.clear();
    PAIR_CACHE.set(key, hit);
  }
  return hit;
}

/** Similarity of two single tokens: {score, reason} */
function tokenSimilarityUncached(a, b) {
  const canonA = LOOKUP.get(a);
  const canonB = LOOKUP.get(b);
  if (canonA && canonB) {
    if (canonA === canonB) return { score: 1, reason: `known name ${canonA}` };
    return { score: 0.05, reason: `different known names (${canonA} vs ${canonB})` };
  }
  if (a === b) return { score: 1, reason: 'identical' };
  // An initial ("M." / "م") against a full token: same first letter, never certain.
  if (a.length === 1 || b.length === 1) {
    if (a.length === 1 && b.length === 1) return { score: 0, reason: 'different' };
    return sameInitial(a, b)
      ? { score: 0.7, reason: 'initial matches first letter' }
      : { score: 0, reason: 'different initial' };
  }
  const skA = consonantSkeleton(a);
  const skB = consonantSkeleton(b);
  if (skA && skA === skB) {
    // One side known, skeleton matches: likely same, but Arabic spelling
    // is ambiguous, so cap below certainty.
    return { score: canonA || canonB ? 0.9 : 0.85, reason: `same consonant skeleton (${skA})` };
  }
  const lA = looseSkeleton(skA);
  if (lA && lA === looseSkeleton(skB) && !(canonA || canonB)) {
    return { score: 0.8, reason: `same skeleton ignoring w/y/final h (${lA})` };
  }
  const dist = editDistance(skA, skB);
  const maxLen = Math.max(skA.length, skB.length, 1);
  const score = Math.max(0, 1 - dist / maxLen) * 0.8;
  return { score, reason: score > 0.4 ? 'similar spelling' : 'different' };
}

/** Tokenize once; drops bin/ibn/بن particles (kept only if they are the whole name). */
function prepare(name) {
  const all = tokenize(name);
  const core = all.filter((t) => !PARTICLES.has(t));
  return core.length ? core : all;
}

function matchPrepared(tokensA, tokensB) {
  if (!tokensA.length || !tokensB.length) {
    return { score: 0, verdict: 'no', reasons: ['empty name'] };
  }
  // Greedy best alignment (order-insensitive), walking the shorter name so a
  // missing middle name never steals a match from a real token.
  const swap = tokensA.length > tokensB.length;
  const [short, long] = swap ? [tokensB, tokensA] : [tokensA, tokensB];
  const used = new Set();
  const reasons = [];
  let total = 0;
  let allStrong = true;
  for (const ta of short) {
    let best = { score: 0, reason: 'unmatched', index: -1 };
    long.forEach((tb, i) => {
      if (used.has(i)) return;
      const sim = tokenSimilarity(ta, tb);
      if (sim.score > best.score) best = { ...sim, index: i };
    });
    if (best.index >= 0) used.add(best.index);
    total += best.score;
    if (best.score < 0.9) allStrong = false;
    reasons.push(`${ta} ~ ${best.index >= 0 ? long[best.index] : '∅'}: ${best.reason}`);
  }
  let score = total / long.length;
  if (long.length > short.length && short.length >= 2 && allStrong) {
    // Same people often drop middle/given names: every token of the shorter
    // name is in the longer one. Review it ("close"), never auto-merge.
    score = Math.max(score, 0.6 + 0.3 * (short.length / long.length));
    score = Math.min(score, 0.89);
    reasons.push(`extra tokens in the longer name (${long.length - short.length}): review`);
  }
  score = Math.round(score * 1000) / 1000;
  const verdict = score >= 0.9 ? 'match' : score >= 0.65 ? 'close' : 'no';
  return { score, verdict, reasons };
}

/**
 * Match two full names.
 * Returns { score (0..1), verdict: 'match'|'close'|'no', reasons: [...] }
 */
function matchNames(a, b) {
  return matchPrepared(prepare(a), prepare(b));
}

function nameSimilarity(a, b) {
  return matchNames(a, b).score;
}

/**
 * Rank candidates against a query name, best first.
 * options: { threshold=0.65, limit, key } — key is a property name or
 * function when candidates are objects. Returns
 * [{ index, name, score, verdict, reasons }] for candidates at/above threshold.
 */
function findMatches(query, candidates, options = {}) {
  const threshold = options.threshold ?? 0.65;
  const getName = typeof options.key === 'function' ? options.key
    : options.key ? (c) => c[options.key] : (c) => c;
  const q = prepare(query);
  const out = [];
  candidates.forEach((candidate, index) => {
    const name = getName(candidate);
    if (name == null) return;
    const r = matchPrepared(q, prepare(name));
    if (r.score >= threshold) out.push({ index, name: String(name), ...r });
  });
  out.sort((x, y) => y.score - x.score || x.index - y.index);
  return options.limit ? out.slice(0, options.limit) : out;
}

/**
 * Group likely duplicates in a list of names.
 * options: { threshold=0.9 } — pairs at/above threshold are grouped.
 * Returns [{ names: [...], indices: [...] }] for groups of 2+.
 */
function dedupeNames(names, options = {}) {
  const threshold = options.threshold ?? 0.9;
  const prepared = names.map(prepare);
  const parent = names.map((_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      if (find(i) !== find(j) && matchPrepared(prepared[i], prepared[j]).score >= threshold) {
        parent[find(i)] = find(j);
      }
    }
  }
  const groups = new Map();
  names.forEach((name, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(i);
  });
  return [...groups.values()]
    .filter((indices) => indices.length > 1)
    .map((indices) => ({ indices, names: indices.map((i) => names[i]) }));
}

module.exports = {
  matchNames, nameSimilarity, canonicalName, consonantSkeleton, dedupeNames, findMatches, KNOWN_NAMES,
};
module.exports.default = matchNames;

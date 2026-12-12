// 한 사람의 겉모습(피부, 머리색, 옷 색, 안경)을 정하는 공통 규칙. 플레이어 아바타와 거리 시민(NPC)이 같은 규칙을 쓴다.
// 거리 시민은 이 결과를 인스턴스 색으로 그리고(public/npc/npc.js), 시민에 깃들면 같은 결과를 아바타 꾸미기로 옮긴다(toAvatar).
// 그래서 길에서 본 사람과 깃든 뒤 내 몸의 색이 같다. 브라우저 밖(node)에서도 불러 시험한다. 순수 함수, 의존 없음.
//
// 근거(모두 분포는 모형 추정이며 개인을 뜻하지 않는다):
// - 피부: 서울 20~50대 여성 543명 얼굴 측정 L* 60.7/63.9/66.7(어두움/보통/밝음 3분위), a* 9.8~12.6, b* 17.5~18.1
//   (Jung et al. 2017, Biomedical Dermatology 1:2). 남성은 L*를 2 낮게, a*를 1 높게 둔 추정. 나이 들면 b*가 조금 오른다(추정).
// - 흰머리: 45~65세 74%가 흰머리가 있고 평균 비율 27%, 50세에 절반 넘게 센 사람은 6~23%, 아시아인은 덜하다(Panhard et al. 2012,
//   Br J Dermatol). 염색해서 감추는 사람이 많아 보이는 흰머리 비율은 낮게 잡은 추정.
// - 안경: 20~30대 한국인 73.8%가 시력 교정(Kim 2007, 한국안광학회지 12(4)). 렌즈를 끼는 사람을 빼고 길에서 보이는 안경 비율은 추정.
// - 옷 색: 계절별 거리 옷 색 비율은 관찰에 기댄 추정(겨울은 검정, 회색, 남색 겉옷이 많다). 살색과 헷갈리는 살구, 연베이지 윗옷은 뺐다
//   (낮은 다각형 몸에서 맨살처럼 보였다). 옷 색은 피부색과 CIE76 거리 18 이상이어야 한다(시험 tests/avatar-look.mjs).
export const SRC = 'Jung 2017 Biomed Dermatol 1:2; Panhard 2012 Br J Dermatol; Kim 2007 J Korean Ophthalmic Opt Soc 12(4); clothing colors estimated';

// 문자열 → 32비트 해시(같은 사람은 늘 같은 모습)
export const hashOf = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// 해시에서 서로 다른 0~1 난수를 여러 개 뽑는다
const rng = h => () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = r => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const pickW = (r, list) => { let s = 0; for (const x of list) s += x[1]; let q = r() * s; for (const x of list) if ((q -= x[1]) <= 0) return x[0]; return list[list.length - 1][0]; };

// CIELAB(D65) → sRGB hex
export function labHex(L, a, b) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200, inv = t => t ** 3 > .008856 ? t ** 3 : (t - 16 / 116) / 7.787;
  const X = .95047 * inv(fx), Y = inv(fy), Z = 1.08883 * inv(fz);
  const lin = [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z];
  return '#' + lin.map(c => { c = Math.max(0, Math.min(1, c)); c = c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055; return Math.round(c * 255).toString(16).padStart(2, '0'); }).join('');
}

// 피부: 성별, 나이에 따른 평균에서 사람마다 L* SD 2.9(세 분위를 합친 폭), a* SD 1.6, b* SD 1.2
export function skinOf(r, sex, age) {
  const m = sex === 'm', old = Math.max(0, (age - 40) / 40);
  const L = 63.7 - (m ? 2 : 0) - old * 1.5 + gauss(r) * 2.9, a = 11.1 + (m ? 1 : 0) + gauss(r) * 1.6, b = 17.8 + old * 1.2 + gauss(r) * 1.2;
  return labHex(Math.max(54, Math.min(72, L)), Math.max(6, Math.min(16, a)), Math.max(13, Math.min(23, b)));
}

// 머리색: [색, 이름]
export const HAIR = { black: '#17130f', dark: '#2b1f17', brown: '#5a3d2a', light: '#8a6a4e', salt: '#5f5b57', gray: '#9b9893', white: '#cfccc6' };
export function hairOf(r, sex, age) {
  const f = sex === 'f';
  // 보이는 흰머리(염색 안 한 사람) 비율 추정: 40대 8%, 50대 22%, 60대 45%, 70대 이상 70%
  const g = age >= 70 ? .7 : age >= 60 ? .45 : age >= 50 ? .22 : age >= 40 ? .08 : 0;
  if (r() < g) return age >= 72 && r() < .5 ? HAIR.white : age >= 58 ? HAIR.gray : HAIR.salt;
  // 갈색 계열 염색 비율 추정: 20~30대 여성 40%, 남성 12%, 40~50대 여성 30%
  const dye = age < 13 ? 0 : f ? (age < 40 ? .4 : age < 60 ? .3 : .15) : (age < 40 ? .12 : .04);
  if (r() < dye) return r() < .25 ? HAIR.light : HAIR.brown;
  return r() < .3 ? HAIR.dark : HAIR.black;
}

// 길에서 보이는 안경 비율(렌즈 사용 뺀 추정). 아이 25%, 10대 50%, 20~30대 45%, 40~50대 40%, 60대 이상 30%
export const glassesRate = age => age < 13 ? .25 : age < 20 ? .5 : age < 40 ? .45 : age < 60 ? .4 : .3;

// 옷 색 [hex, 비율]. w 겨울(11~3월), s 여름(6~8월), m 봄가을
const TOP = {
  w: [['#1b1b1d', 34], ['#3a3d42', 14], ['#1f2a44', 12], ['#6b4f36', 10], ['#ecebe6', 9], ['#4a4b3a', 6], ['#6b2f33', 4], ['#7b8794', 6], ['#5a4030', 5]],
  m: [['#1b1b1d', 20], ['#f2f1ec', 16], ['#7b8794', 10], ['#1f2a44', 10], ['#8a8f7c', 12], ['#8fb3d9', 8], ['#4f6b45', 6], ['#b25d4c', 5], ['#d9dde3', 7], ['#5b2a86', 2]],
  s: [['#f4f4f0', 30], ['#1b1b1d', 18], ['#9fc0e2', 12], ['#c7c2b4', 10], ['#7b8794', 9], ['#f0d6dd', 6], ['#c8d9b8', 6], ['#2f4f7a', 6], ['#e9b44c', 3]],
};
const BOT = [['#1d2b44', 26], ['#1b1b1d', 30], ['#55595f', 14], ['#3e5f86', 12], ['#6f6a52', 10], ['#e8e4dc', 4], ['#4a4b3a', 4]];
// 정장: 남색, 짙은 회색, 검정, 회색
const SUIT = [['#1c2537', 40], ['#2e3035', 28], ['#141416', 20], ['#5a5e66', 12]];
export const seasonOf = mo => (mo >= 11 || mo <= 3) ? 'w' : (mo >= 6 && mo <= 8) ? 's' : 'm';

/**
 * 시민 한 명의 겉모습. c: { uuid, age, sex('남자'|'여자'|'m'|'f'), occupation? }, o: { month, formal }
 * formal(정장 차림 체형)이면 위아래를 같은 정장색으로 맞춘다.
 */
export function citizenLook(c, o = {}) {
  const h = hashOf(c?.uuid ?? c?.id ?? 'x'), r = rng(h), age = +c?.age || 35, sex = /^(f|여)/.test(String(c?.sex || '')) ? 'f' : 'm';
  const mo = o.month || (new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1), sea = seasonOf(mo);
  const skin = skinOf(r, sex, age), hair = hairOf(r, sex, age);
  const formal = !!o.formal, suit = formal ? pickW(r, SUIT) : null;
  const top = formal ? suit : pickW(r, TOP[sea]), bottom = formal ? suit : pickW(r, BOT);
  const glasses = r() < glassesRate(age) ? (r() < .55 ? 'square' : 'round') : null;
  return { sex, age, skin, hair, top, bottom, glasses, formal };
}

/** 겉모습 → 아바타 꾸미기 값(colors, acc). base 프로필에 덮어쓴다 */
export function toAvatar(lk, base = {}) {
  const acc = { ...(base.acc || {}) };
  if (lk.glasses) acc.glasses = [lk.glasses, lk.age >= 50 ? '#6b5a4a' : '#1d1d1d']; else delete acc.glasses;
  return { ...base, body: lk.sex, colors: { ...(base.colors || {}), skin: lk.skin, hair: lk.hair, top: lk.top, bottom: lk.bottom }, acc };
}

// 셰이더용: sRGB hex → 선형 RGB 8비트씩 한 float(0~2^24, float32로 정확히 담긴다)
export function packLin(hex) {
  const n = parseInt(String(hex).slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; v = v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return Math.round(v * 255); });
  return Math.max(1, c[0] * 65536 + c[1] * 256 + c[2]);
}

// 거리 시민 체형(public/models/citizens/manifest.json quaterniusSourceParts)과 같은 아바타 부품. 깃들면 길에서 보던 그 옷을 그대로 입는다
export const ARCH = {
  'kr-office-m': ['m', 'm-suit-head', 'm-suit-top', 'm-suit-legs', 'm-suit-feet'],
  'kr-office-f': ['f', 'f-suit-head', 'f-suit-top', 'f-suit-legs', 'f-suit-feet'],
  'kr-youth-m': ['m', 'm-casualhoodie-head', 'm-casualhoodie-top', 'm-casual2-legs', 'm-casualhoodie-feet'],
  'kr-youth-f': ['f', 'f-casual-head', 'f-casual-top', 'f-casual-legs', 'f-casual-feet'],
  'kr-worker': ['m', 'm-suit-head', 'm-worker-top', 'm-worker-legs', 'm-worker-feet'],
  'kr-child-boy': ['m', 'm-casualhoodie-head', 'm-casualhoodie-top', 'm-casual2-legs', 'm-casualhoodie-feet'],
  'kr-child-girl': ['f', 'f-casual-head', 'f-casual-top', 'f-formal-legs', 'f-casual-feet'],
  'kr-senior-m': ['m', 'm-suit-head', 'm-worker-top', 'm-casual2-legs', 'm-farmer-feet'],
  'kr-senior-f': ['f', 'f-casual-head', 'f-casual-top', 'f-suit-legs', 'f-casual-feet'],
};
const AGE_OF = { child: 9, youth: 26, office: 40, senior: 71, worker: 46 };
/** 시민 n(없으면 해시 hs0)의 체형 arch에 맞는 겉모습. 성별은 체형을 따른다(길에서 보이는 몸과 늘 같게) */
export function archLook(n, arch, hs0 = 0) {
  const k = String(arch || '').replace('kr-', ''), b = k.split('-')[0], f = /-f$|girl/.test(k);
  return citizenLook({ uuid: n?.uuid || 'h' + hs0, age: n?.age ?? AGE_OF[b] ?? 35, sex: f ? 'f' : 'm' }, { formal: b === 'office' });
}
/** 시민 → 아바타 꾸미기 값: 같은 부품, 같은 색, 같은 안경 */
export function archAvatar(n, arch, extra = {}) {
  const P = ARCH[arch] || ARCH['kr-youth-m'], L = archLook(n, arch);
  return toAvatar(L, { body: P[0], head: P[1], top: P[2], legs: P[3], feet: P[4], face: hashOf(n?.uuid) % 3, mouth: 1, ...extra });
}

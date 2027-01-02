// 플레이어가 맡을 수 있는 근무(번들 밖, DOM 없음, tests/player-duty.mjs): 무엇을 타고, 어떤 직업의 시민과 맞고, 무엇으로 신고가 정해지나.
// 표 하나가 근무 하나다. 새 직업은 여기에 줄을 더하고 module이 돌려주는 create(c, D)를 만든다(public/jobs/duty.js 머리글).
//   car     출근하면 몰 차(app-ext/fleet.js id). 없으면 걸어서 일한다
//   livery  그 차의 도색(응급헬기)
//   post    소속으로 보일 거점 종류(traffic-ext/dispatch.js nearest)
//   calls   true면 근무 중에만 무작위 신고가 들어온다. 운전하는 일은 노선이나 손님이 일감이라 신고가 없다
//   job     시민의 직업 이름과 맞춰 보는 식: 깃든 시민의 직업으로 일할 때 쓴다
export const ROLES = {
  police: { icon: '🚓', name: '경찰관', car: 'police_ev', post: ['police', 'box'], calls: true, job: /경찰/, module: () => import('./police.js') },
  amb: { icon: '🚑', name: '119 구급대원', car: 'ambulance', post: ['fire'], job: /구급|응급\s*구조/, module: () => import('./rescue.js') },
  fire: { icon: '🚒', name: '소방관', car: 'firetruck', post: ['fire'], job: /소방(관|공무원|대원|사)/, module: () => import('./rescue.js') },
  doctor: { icon: '🩺', name: '응급실 의사', post: ['hospital'], job: /(^|[^수한])의사|전문의/, module: () => import('./doctor.js') },
  bus: { icon: '🚌', name: '버스 기사', car: 'shuttle', job: /버스.*(기사|운전)/, module: () => import('./bus.js') },
  metro: { icon: '🚇', name: '지하철 기관사', job: /기관사|(지하철|전동차|철도).*운전/, module: () => import('./metro.js') },
  ktx: { icon: '🚄', name: 'KTX 기관사', job: /(고속철|고속열차|KTX).*(기관사|기장|운전)/i, module: () => import('./metro.js') },
  pilot: { icon: '✈️', name: '여객기 기장', job: /기장|조종사|파일럿/, module: () => import('./pilot.js') },
  air: { icon: '🚁', name: '응급헬기 기장', car: 'heli', livery: 'medic', post: ['hospital'], calls: true, job: /(헬기|헬리콥터|회전익).*(기장|조종)/, module: () => import('./air.js') },
  snow: { icon: '❄️', name: '제설 작업자', car: 'snowplow', job: /제설/, module: () => import('./snow.js') },
  sanitation: { icon: '♻️', name: '환경미화원', car: 'truck_1t', livery: 'sanitation', job: /환경\s*미화|쓰레기\s*수거|청소차\s*기사/, module: () => import('./sanitation.js') },
  tow: { icon: '🛻', name: '견인차 기사', car: 'truck_1t', calls: true, job: /견인|레커|긴급\s*출동/, module: () => import('./tow.js') },
  fish: { icon: '🎣', name: '어부', job: /어부|어업|어선|선원/, module: () => import('./fish.js') },
  football: { icon: '⚽', name: '프로축구 선수', job: /축구\s*선수/, module: () => import('./football.js') },
  baseball: { icon: '⚾', name: '프로야구 선수', job: /야구\s*선수/, module: () => import('./baseball.js') },
  aquaculture: { icon: '🦪', name: '양식장 작업자', job: /양식장|양식업|수산업/, module: () => import('./aquaculture.js') },
};
/** 시민의 직업 이름에 맞는 근무. 없으면 null */
export const roleOf = occupation => ['ktx', 'air', ...Object.keys(ROLES)].find(k => ROLES[k].job.test(occupation || '')) || null; // 좁은 이름부터 본다

// ---- 신고 ----
// 같은 때, 같은 동네의 같은 근무에게는 같은 신고가 뜬다. 함께하기에서 서로 맞추지 않아도 같은 자리로 모인다.
export const SLOT = 75;        // 신고 한 칸(초, 추정): 실제보다 훨씬 잦다
export const CELL = 700;       // 동네 한 칸(m)
export const BUSY = .8;        // 한 칸에 신고가 있을 확률(추정)
export function rng(text) {
  let h = 2166136261; for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
/** 지금 이 자리의 신고 한 건: { id, slot, due, x, z, roll } */
export function callAt(role, x, z, ms) {
  const slot = Math.floor(ms / 1000 / SLOT), i = Math.floor(x / CELL), j = Math.floor(z / CELL), roll = rng([role, i, j, slot].join());
  const due = roll() < BUSY, id = Math.floor(roll() * 36 ** 6).toString(36).padStart(6, '0');
  return { id, slot, due, x: (i + .1 + .8 * roll()) * CELL, z: (j + .1 + .8 * roll()) * CELL, roll };
}
/** 무게에 따라 하나 고르기: [[값, 무게], ...] */
export function choose(list, u) { let s = u * list.reduce((n, x) => n + x[1], 0); for (const [v, w] of list) if ((s -= w) < 0) return v; return list.at(-1)[0]; }

// 함께하기: 걷는 동안 내 근무를 친구에게 알리는 짧은 표시(online/univ-online.js의 mw 뒤 글자). 근무 한 글자, 상태 한 글자, 신고 id
const LETTER = { police: 'p', amb: 'a', fire: 'f', doctor: 'd', bus: 'b', metro: 'm', pilot: 'j', ktx: 'k', air: 'h', snow: 'w', sanitation: 'g', aquaculture: 'q', tow: 't', fish: 's', baseball: 'y', football: 'l' };
export const packDuty = (role, state, id = '') => LETTER[role] ? 'dt' + LETTER[role] + state + id : '';
export function readDuty(text) {
  const m = /^dt([a-z])([012])([0-9a-z]{6})?$/.exec(text || ''), role = m && Object.keys(LETTER).find(k => LETTER[k] === m[1]);
  return role ? { role, state: +m[2], id: m[3] || '' } : null;
}

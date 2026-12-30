// 예비군 훈련장 사람들의 옷 (번들 밖 모듈): 모든 부분(접수, 심폐소생술, 마일즈, 바깥)이 이 옷을 쓴다.
// 위장 무늬는 people/props.js의 'camo'로, 옷감 색을 네 단계로 나눈 일반적인 그림이다. 실제 군의 무늬, 계급장, 부대 표지, 이름표를 본뜨지 않았다.
// 조교의 붉은 모자는 널리 알려진 모습을 따랐고, 색과 나머지 옷차림은 추정이다.
//
// Clothes of everybody at the training grounds. A generic camouflage cloth without real badges.
//   crew.add({ dress: reservist })            a man or woman of 21 to 29 (estimate), cap on or off
//   crew.add({ dress: staff })                the instructors and helpers: the same cloth with a dark red cap
//   st.costume = PLAYER                       the player keeps face and hair (people/player.js). putOn() and takeOff() do it without touching a duty uniform or hanbok
const CLOTH = '#5d6350', CAP = '#4a4f3f', RED = '#7a1f22', BOOTS = '#191a1b';
export const outfit = (cap = null) => ({ wear: ['tee #3d4138', `cargo ${CLOTH}`, `jacket-field ${CLOTH}`], pattern: { cargo: 'camo', 'jacket-field': 'camo' }, shoes: `work-boots ${BOOTS}`, props: cap ? [`cap ${cap}`] : [] });
const plain = (look, id, age, woman) => {
  const p = look.archAvatar({ uuid: id, age }, woman ? 'kr-office-f' : 'kr-office-m'); delete p.trim; delete p.outer; p.acc = {};
  if (woman) p.hair = 'f-lowpony'; return p;
};
export function reservist(look, id) {
  const h = look.hashOf('reserve:' + id) >>> 0, age = 21 + h % 9; // 대부분 남성, 지원 예비군 여성은 드물다 (비율 추정)
  return { profile: plain(look, id, age, h % 17 === 3), opts: { id, age, gear: { outfit: outfit((h >>> 5) % 5 < 3 ? CAP : null) } } };
}
export function staff(look, id) {
  const h = look.hashOf('staff:' + id) >>> 0, age = 21 + h % 14;
  return { profile: plain(look, id, age, h % 9 === 4), opts: { id, age, gear: { outfit: outfit(RED) } } };
}
export const PLAYER = { id: 'reserve', dress(p) { delete p.trim; if (p.acc) for (const k of ['hat', 'back']) delete p.acc[k]; return { gear: { outfit: outfit(CAP) } }; } };
/** 다른 옷(근무복, 한복)을 빌려 입고 있으면 그대로 둔다. 돌려주는 값: 지금 이 옷을 입었나 */
export function putOn(st = globalThis.__game?.st) { if (st && !st.costume) { st.costume = PLAYER; return true; } return false; }
export function takeOff(st = globalThis.__game?.st) { if (st?.costume === PLAYER) st.costume = null; }
/** 방문을 여는 동안: 갈아입은 몸이 준비될 때까지 잠깐 기다린다 */
export async function dressed(g = globalThis.__game, limit = 2500) {
  const on = () => { let yes = false; g.getPerson?.()?.traverse?.(o => { if (o.userData?.look?.wear?.some?.(w => w.name === 'jacket-field')) yes = true; }); return yes; };
  for (const t = performance.now(); performance.now() - t < limit && !on();) await new Promise(ok => setTimeout(ok, 50));
}

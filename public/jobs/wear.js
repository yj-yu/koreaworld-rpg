// 근무복(번들 밖): 플레이어의 얼굴과 머리는 그대로 두고 옷만 바꾼다(people/player.js의 st.costume.dress). 색과 모양은 추정이며 실제 회사나 기관의 표지를 본뜨지 않았다.
// 경찰복은 npc/citizen-double.js policeWear를 쓴다.
function base(p, look, { top, bottom, shoes = '#17181b' }, suit = true) {
  const m = p.body === 'm'; delete p.trim; if (p.acc) for (const k of ['hat', 'back']) delete p.acc[k];
  Object.assign(p, m ? { top: 'm-worker-top', legs: suit ? 'm-suit-legs' : 'm-worker-legs', feet: suit ? 'm-suit-feet' : 'm-worker-feet' } : { top: 'f-worker-top', legs: suit ? 'f-suit-legs' : 'f-worker-legs', feet: suit ? 'f-suit-feet' : 'f-worker-feet' });
  p.colors = { ...p.colors, top, bottom, shoes }; return m ? 'LightBrown' : 'White';
}
/** 119 구급대원: 짙은 남색 근무복과 주황 조끼 */
export function medic(p, look) {
  const cloth = '#161d2b', shirt = '#1b2537', key = base(p, look, { top: shirt, bottom: cloth }, false);
  return { gear: { gloves: '#3d6ea5', chest: ['name', 'radio', 'rescue', ['belt', '#141518']], sleeve: shirt, dye: { top: { [key]: shirt, Worker_Vest: '#d2480f', Worker_Yellow: '#dfe5e8' }, legs: { Brown: cloth, Brown_02: cloth, Brown2: '#11161f' } } } };
}
/** 소방관: 황갈색 방화복, 안전모, 공기호흡기 */
export function firefighter(p, look) {
  const cloth = '#a48c62', key = base(p, look, { top: cloth, bottom: cloth, shoes: '#1a1a1c' }, false);
  return { gear: { hat: ['fire', '#d8c224'], sleeve: cloth, chest: ['bands', 'tank'], wear: ['jacket-work *'], boots: 'winter-boots', dye: { top: { [key]: cloth, Worker_Vest: cloth, Worker_Yellow: '#c3da2a' }, legs: { Brown: cloth, Brown_02: cloth, Brown2: '#5f4f2e' }, feet: { Brown: '#1a1a1c', Brown2: '#101012' } } } };
}
/** 응급실 의사: 수술복 위에 흰 가운 */
export function doctor(p) {
  const m = p.body === 'm'; delete p.trim; if (p.acc) for (const k of ['hat', 'back']) delete p.acc[k];
  Object.assign(p, { top: m ? 'm-adventurer-top' : 'f-adventurer-top', legs: m ? 'm-suit-legs' : 'f-suit-legs', feet: m ? 'm-casualhoodie-feet' : 'f-casual-feet' }); p.colors = { ...p.colors, top: '#3d6f78', bottom: '#2f565e', shoes: '#e9ebe8' };
  return { gear: { wear: ['scrubs *', 'lab-coat #f3f4f0'], chest: ['name'], dye: { top: { a: '#3d6f78' }, legs: { a: '#2f565e' }, feet: { a: '#e9ebe8' } } } };
}
/** 버스 기사, 기관사, 기장: 셔츠와 조끼, 정장 바지. hat이 있으면 근무모 */
export const crew = ({ shirt, vest, slacks = '#1b2029', hat = null }) => (p, look) => {
  const key = base(p, look, { top: shirt, bottom: slacks });
  return { gear: { ...(hat && { hat: ['duty', hat] }), chest: ['name', ['belt', '#141518']], sleeve: shirt, dye: { top: { [key]: shirt, Worker_Vest: vest, Worker_Yellow: vest }, legs: { Suit: slacks, Black: slacks }, feet: { Skin: '#17181b' } } } };
};
/** 현장 작업복: 견인차 기사, 어부. boots: 장화 */
export const works = ({ cloth, vest, line = '#dfe5e8', hat = null, gloves = '#5a4a34', boots = false }) => (p, look) => {
  const key = base(p, look, { top: cloth, bottom: cloth, shoes: '#1d1a18' }, false);
  return { gear: { ...(hat && { hat }), gloves, ...(boots && { boots: 'winter-boots' }), chest: ['name', ['belt', '#141518']], sleeve: cloth, dye: { top: { [key]: cloth, Worker_Vest: vest, Worker_Yellow: line }, legs: { Brown: cloth, Brown_02: cloth, Brown2: '#1d2128' }, feet: { Brown: '#1d1a18', Brown2: '#101012' } } } };
};

// Stamp booths of the national cycle routes. Which centres exist and on which route: bike.go.kr (인증센터 안내, 인증수첩 안내); only those at a dam, weir or
//   barrage of this folder and those whose booth already stands in the game (public/models/heroes/bike-*) are here. The stamps are kept in the save of the player
//   beside the other visits, one record for all booths. ESTIMATED: the exact spot of a booth beside its weir and the size of the booth.
import { tint } from '../nature/kit.js';
import { GLASS } from './palette.js';

/** [id, name, route, latitude and longitude of a booth that already stands] */
export const CENTRES = [
  ['jeongseojin', '아라서해갑문', '아라자전거길', 37.55689, 126.604587],
  ['ipo', '이포보', '남한강자전거길'], ['yeoju', '여주보', '남한강자전거길'], ['gangcheon', '강천보', '남한강자전거길'],
  ['chungju', '충주댐', '한강종주자전거길'], ['tangeumdae', '충주 탄금대', '남한강자전거길', 36.989312, 127.903374],
  ['andong', '안동댐', '낙동강자전거길'], ['sangpunggyo', '상주 상풍교', '낙동강자전거길', 36.4972412, 128.2657973], ['sangju', '상주보', '낙동강자전거길'],
  ['nakdan', '낙단보', '낙동강자전거길'], ['gumi', '구미보', '낙동강자전거길'], ['chilgok', '칠곡보', '낙동강자전거길'],
  ['gangjeong', '강정고령보', '낙동강자전거길', 35.841991, 128.462635], ['dalseong', '달성보', '낙동강자전거길'], ['hapchang', '합천창녕보', '낙동강자전거길'],
  ['haman', '창녕함안보', '낙동강자전거길', 35.377306, 128.5513567], ['nakdong', '낙동강 하굿둑', '낙동강자전거길', 35.108703, 128.948121],
  ['daecheong', '대청댐', '금강자전거길'], ['sejong', '세종보', '금강자전거길'], ['gongju', '공주보', '금강자전거길'], ['baekje', '백제보', '금강자전거길'], ['geum', '금강 하굿둑', '금강자전거길'],
  ['seungchon', '승촌보', '영산강자전거길'], ['juksan', '죽산보', '영산강자전거길'], ['yeongsan', '영산강 하굿둑', '영산강자전거길'],
  ['yongduam', '제주 용두암', '제주환상자전거길', 33.51581, 126.51208],
];
export const centreOf = id => CENTRES.find(c => c[0] === id) || null;

/** The record of all booths in the save of the player */
export function records() {
  const save = globalThis.__god ||= { s: {}, sv() {} };
  save.s.visit ||= {};
  return save.s.visit['bike-route'] ||= {};
}

/** Puts today's stamp for a centre into the record: { first, route, of, all, total } */
export function press(kept, id, day) {
  const got = kept.stamps ||= {};
  const first = !got[id];
  got[id] ||= day;
  const [, , route] = centreOf(id);
  const same = CENTRES.filter(c => c[2] === route);
  return { first, route: same.filter(c => got[c[0]]).length, of: same.length, all: CENTRES.filter(c => got[c[0]]).length, total: CENTRES.length };
}

/** The red booth: a steel frame with glass, a desk inside for the stamp */
export function booth(S) {
  const RED = [.74, .13, .1];
  S.box(0, -.4, 0, 1.5, .5, 1.5, [.6, .59, .56]);
  for (const a of [-.55, .55]) for (const b of [-.55, .55]) S.box(a, .1, b, .1, 2.3, .1, RED);
  S.box(0, 2.4, 0, 1.3, .32, 1.3, RED, { bottom: true, top: tint(RED, .8) }).box(0, .1, -.55, 1, .9, .06, RED);
  for (const e of [-.55, .55]) S.box(e, .1, 0, .06, .9, 1, RED).box(e, 1, 0, .03, 1.4, 1, tint(GLASS, 2.6));
  S.box(0, .98, -.3, 1, .06, .45, [.8, .78, .72]).bar([0, 1.04, -.3], [0, 1.16, -.3], .04, .03, 6, [.25, .16, .1]);
  return S;
}

/** Prompt of a booth. at: its place in the world */
export function offerStamp(K, id, at, x, z, out) {
  const far = Math.hypot(x - at.x, z - at.z);
  const reach = 2.6;
  if (far > reach) return;
  // Walk up to a dam's booth and the stamp takes precedence over the jump
  // back to the sign. Keep the roadside water game and the board unchanged.
  const { st } = K.G(), trip = st.activityTrip;
  const quick = !!trip && trip.id === K.place.id && trip.close();
  const has = records().stamps?.[id];
  out.push({
    kind: 'visit', x: at.x, z: at.z, d: far, r: reach, quick, low: -2, icon: '🚲', label: K.L(has ? '자전거길 도장 보기' : '자전거길 인증 도장 찍기'),
    run() {
      if (!K.onFoot() || quick && !trip.close() || Math.hypot(st.pos.x - at.x, st.pos.z - at.z) > reach) return;
      const day = K.kst().toISOString().slice(0, 10);
      const { first, route, of, all, total } = press(records(), id, day);
      K.save();
      const [, name, road] = centreOf(id);
      if (!first) return K.say('{name} 도장은 {day}에 찍었어요. {road} {n}/{m}', { name: K.L(name), day: records().stamps[id], road: K.L(road), n: route, m: of });
      K.fun();
      K.reward(route === of ? 120 : 30);
      K.say(route === of ? '{name} 도장을 찍었어요. {road}에서 갈 수 있는 곳을 모두 돌았어요' : '{name} 도장을 찍었어요. {road} {n}/{m}, 모두 {a}/{t}', { name: K.L(name), road: K.L(road), n: route, m: of, a: all, t: total });
    },
  });
}

/** A visit for a booth that stands away from the works of this folder */
export const booths = id => ({
  create(K) {
    const [, , , lat, lon] = centreOf(id);
    const [x, z] = K.xz(lat, lon);
    return { near(px, pz, out) { if (K.onFoot()) offerStamp(K, id, { x, z }, px, pz, out); } };
  },
});

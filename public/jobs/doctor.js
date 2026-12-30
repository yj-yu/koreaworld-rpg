// 응급실 의사 근무(번들 밖, jobs/duty.js가 부른다): 가까운 응급의료기관으로 가서 들어오는 환자를 진찰하고 처치를 고른다.
// 방과 사람은 치료받을 때의 응급실(life/er-build.js, stay-room.js)과 같다. 증상과 처치는 널리 알려진 응급처치를 놀이에 맞게 줄인 것으로 의학 조언이 아니다.
// 환자가 들어오는 빠르기와 치료 시간, 보수는 추정이다(실제로는 몇 시간씩 걸린다).
import { buildEr, BEDS, BED_Y, DOOR, DESK, TRIAGE, HUB } from '../life/er-build.js';
import { WEAR, rankOf } from '../life/er-room.js';
import { openStay } from '../life/stay-room.js';
import { card } from '../life/carried.js';
import { doctor } from './wear.js';
import { rng } from './roles.js';
import { worth, SEC } from './pay.js';

const { PI, hypot, min } = Math, G = () => globalThis.__game;
export const LATE = .4, EVERY = 9, FULL = 3; // 처치를 다시 고른 진료가 받는 몫, 다음 환자까지(초), 한꺼번에 누워 있는 환자
// [호소, 살펴본 결과, [알맞은 처치, 아닌 것, 아닌 것]]. 첫 처치가 맞고, 보일 때는 순서를 섞는다
export const CASES = [
  ['넘어진 뒤로 손목이 붓고 아파요', '엑스레이에 금이 간 뼈가 보입니다', ['부목으로 고정하기', '손목을 주물러 풀기', '바로 움직이게 하기']],
  ['식은땀이 나고 어지러워요', '혈당이 48 mg/dL로 낮습니다', ['포도당 놓기', '인슐린 놓기', '굶고 지켜보기']],
  ['땅콩을 먹고 숨이 차고 두드러기가 났어요', '혈압이 떨어지고 숨소리가 쌕쌕거립니다', ['에피네프린 주사하기', '연고만 바르기', '물을 많이 마시게 하기']],
  ['가슴이 짓눌리듯 아파요', '심전도에 심근경색 변화가 보입니다', ['심장 시술팀 부르기', '소화제 주기', '걸어 보게 하기']],
  ['갑자기 한쪽 팔에 힘이 빠졌어요', '말이 어눌하고 얼굴 한쪽이 처졌습니다', ['뇌 CT와 뇌졸중팀 부르기', '재우고 내일 보기', '팔 운동시키기']],
  ['칼에 손을 깊이 베였어요', '상처가 벌어져 피가 계속 납니다', ['씻고 꿰매기', '밴드만 붙이기', '깁스하기']],
  ['오른쪽 아랫배가 점점 더 아파요', '열이 나고, 눌렀다 떼면 더 아파합니다', ['외과 부르기', '변비약 주기', '배를 세게 문지르기']],
  ['천식이 있는데 숨쉬기 힘들어요', '숨을 내쉴 때 쌕쌕 소리가 납니다', ['기관지 확장제 들이마시게 하기', '수면제 주기', '똑바로 눕히기']],
  ['끓는 물에 팔을 데었어요', '살갗이 붉고 물집이 잡혔습니다', ['시원한 물로 식히고 덮기', '얼음을 바로 대기', '물집을 모두 터뜨리기']],
  ['밤새 토하고 설사했어요', '입이 마르고 맥박이 빠릅니다', ['수액 놓기', '물도 못 마시게 하기', '설사가 나는 약 주기']],
  ['코피가 20분째 멈추지 않아요', '코 앞쪽에서 피가 흐릅니다', ['고개를 숙이고 콧방울 누르기', '고개를 뒤로 젖히기', '코를 세게 풀게 하기']],
  ['땡볕에서 일하다 정신이 흐릿해요', '체온이 40.6도이고 살갗이 뜨겁습니다', ['몸을 빠르게 식히기', '담요로 감싸기', '커피 마시게 하기']],
  ['찬물에 빠진 뒤로 계속 떨려요', '체온이 33도로 낮습니다', ['젖은 옷을 벗기고 따뜻하게 덮기', '팔다리를 세게 문지르기', '술을 마시게 하기']],
  ['넘어지면서 어깨가 빠진 것 같아요', '엑스레이에 어깨뼈가 관절에서 벗어나 있습니다', ['통증을 줄이고 제자리에 맞추기', '팔을 크게 돌리게 하기', '파스만 붙이기']],
  ['개에게 종아리를 물렸어요', '이빨 자국이 깊고 지저분합니다', ['씻어 내고 파상풍 주사 놓기', '씻지 않고 꽉 봉하기', '얼음만 대고 보내기']],
  ['갑자기 가슴이 찌르듯 아프고 숨이 차요', '엑스레이에 한쪽 폐가 쪼그라들어 있습니다', ['가슴에 관을 넣어 공기 빼기', '기침약 주기', '풍선을 불게 하기']],
  ['옆구리가 끊어질 듯 아파요', 'CT에 요관을 막은 작은 돌이 보입니다', ['진통제 놓고 비뇨의학과 부르기', '허리 주무르기', '소변을 참게 하기']],
  ['눈에 세제가 튀었어요', '눈이 빨갛고 눈물이 계속 납니다', ['흐르는 물로 오래 씻기', '눈을 비비게 하기', '안대만 붙이기']],
];
const lying = b => ({ x: b.x - b.head * .04, z: b.z, y: BED_Y - .05, yaw: -b.head * PI / 2 });
const plain = (look, id, age) => { const f = look.hashOf(id) & 256, p = look.archAvatar({ uuid: id, age }, 'kr-' + (age >= 65 ? 'senior' : age >= 34 ? 'office' : 'youth') + (f ? '-f' : '-m')); delete p.outer; if (p.trim === 'puffer') delete p.trim; return { profile: p, opts: { id, age } }; };

export function create(c, D) {
  const { st } = c, tr = s => globalThis.__i18n?.tr?.(s) ?? s, esc = s => tr(s).replace(/[&<>]/g, x => `&#${x.charCodeAt(0)};`);
  const bag = []; // 섞어 둔 증상: 다 나올 때까지 같은 것이 되풀이되지 않는다
  let base = null, look = 0, told = '', shown = '', S = null, busy = false, over = false, P = [], next = 2, serial = 0, A = null, el = null; const roll = rng('er' + Date.now());
  function ask(key, o) { if (key === shown) return; shown = key; o ? card.show(o) : card.hide(); }
  const spot = () => { const r = G()?.streamer?.nearestRoad?.(base.x, base.z, 120); if (!r) return [base.x, base.z]; const dx = base.x - r.x, dz = base.z - r.z, d = hypot(dx, dz) || 1, k = min(d, 5); return [r.x + dx / d * k, r.z + dz / d * k]; };
  async function go() { for (let i = 0; i < 2; i++) { const [x, z] = spot(); if (i && hypot(x - st.pos.x, z - st.pos.z) < 8) break; await G().teleport(x, z); await G().streamer?.ensureInitial?.(x, z); } } // 길은 가까이 가야 받는다: 받고 나서 병원 앞 길가로 옮긴다
  async function enter() {
    if (busy || S || st.mode !== 'walk') return; busy = true; ask('', null);
    const R = buildEr(G().THREE, { full: [0, 1, 2, 4, 5, 6], name: base.name, rank: rankOf(base.grade) }), s = await openStay({ kind: 'er', name: base.name, site: base, room: R, hemi: 3.1, sun: .9, start: { x: DOOR[0], z: DOOR[1] - .3, yaw: PI }, lights: [], ready: setup, onGone: () => { reset(); } }).catch(e => { console.warn('[doctor]', e); return null; });
    busy = false; if (!s) return R.dispose(); if (over) s.close();
  }
  function reset() { S = null; P = []; A = null; el?.remove(); el = null; }
  const put = (id, dress, x, z, yaw) => { const [wx, wz] = S.at(x, z); return S.crew.add({ id, dress, x: wx, z: wz, y: S.y, yaw }); };
  const fix = (m, q) => { const [x, z] = S.at(q.x, q.z); m.hold = { x, z, y: S.y + q.y, yaw: q.yaw, v: 0 }; };
  async function setup(s) {
    S = s; P = []; next = 2; D.here();
    const staff = [put('duty-nur-a', WEAR.nurse, HUB.x + 1.75, HUB.z - .6, PI / 2), put('duty-clk', WEAR.desk, DESK.x + .62, DESK.z + .68, PI), put('duty-tri', WEAR.nurse, TRIAGE.x - .1, TRIAGE.z + .75, PI)];
    S.dist = 3.2; S.tick = dt => { staff[0].act('counter', { arg: { height: 1.06 } }); staff[1].act('type', { arg: { height: 1 } }); staff[2].act('type', { arg: { height: .74 } }); tick(dt); };
  }
  function admit() {
    const used = P.map(p => p.k), free = [1, 5, 0, 4, 2, 6].filter(k => !used.includes(k)); if (!free.length) return;
    const k = free[0], b = BEDS[k], id = `duty-pt-${++serial}`, age = 22 + (roll() * 60 | 0); if (!bag.length) bag.push(...CASES.map((_, i) => [roll(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1])); const n = bag.pop();
    const m = put(id, l => plain(l, id, age), b.x - b.head * .04, b.z, 0); fix(m, lying(b)); P.push({ k, b, m, n, wrong: 0, t: 0 });
  }
  const side = p => [p.b.x - p.b.head * .42, p.b.z + .84]; // 침대 곁에 서는 자리
  function treat(p) {
    A = { p, phase: 'look', t: 0, got: null }; const [x, z] = side(p); ask('', null);
    st.camYaw = Math.atan2(-p.b.head, -.2); st.camPitch = .34; // 침대 발치에서 환자와 의사를 함께 본다
    S.pose = () => ({ x, z, y: 0, yaw: PI, doing: { do: A?.phase === 'ask' ? 'think' : 'prep', still: true, arg: { height: .74 } } });
  }
  function choose() {
    const p = A.p, [say, find, opts] = CASES[p.n], order = [0, 1, 2].sort((a, b) => (a * 5 + serial + p.wrong) % 3 - (b * 5 + serial + p.wrong) % 3); A.phase = 'ask'; A.t = 0; const a = A;
    import('../god/visit.js').then(v => v.sideCard(`<div class="k">${esc('“' + say + '”')}</div><p class="t">${esc(find)}</p>`, order.map(i => ({ t: tr(opts[i]) })), i => { a.got = order[i]; }, tr('더 살펴보기'))).then(e => { A === a ? el = e : e.remove(); }, () => { a.got = 0; });
  }
  function tick(dt) {
    if ((next -= dt) <= 0) { next = EVERY; if (P.filter(p => !p.gone).length < FULL) admit(); }
    for (const p of [...P]) { p.t += dt; if (p.gone) { if (p.t > 2.5 && p.m.go(...S.at(DOOR[0], DOOR[1] - .4), { speed: 1.3, near: .5 }) || p.t > 30) { p.m.remove(); P.splice(P.indexOf(p), 1); } } else p.m.act('on_stretcher'); }
    if (A) {
      A.t += dt; const p = A.p; if (A.phase === 'look' && A.t > 1.8) choose();
      else if (A.phase === 'ask' && A.got == null && (A.t > 21 || el?.isConnected === false)) { el?.remove(); el = null; A = null; S.pose = null; } // '더 살펴보기'를 누르면 바로 물러선다
      else if (A.phase === 'ask' && A.got != null) { el = null; if (A.got) { p.wrong++; D.say('간호사: 선생님, 그 처치는 맞지 않는 것 같아요'); A.phase = 'look'; A.t = 0; } else { A.phase = 'cure'; A.t = 0; } A.got = null; }
      else if (A.phase === 'cure' && A.t > 3) { A = null; S.pose = null; p.gone = true; p.t = 0; const [x, z] = [p.b.x - p.b.head * .3, p.b.z + 1.05], w = S.at(x, z); p.m.hold = null; p.m.act(null); p.m.x = w[0]; p.m.z = w[1]; p.m.y = S.y; D.done({ base: Math.round(worth('doctor', SEC.doctor()) * (p.wrong ? LATE : 1) / 100) * 100, xp: p.wrong ? 90 : 170, text: `🩺 ${CASES[p.n][2][0]}: 진료 완료` }); }
      return S.offer(A?.phase === 'cure' ? { title: CASES[p.n][2][0], line: '치료하고 있습니다' } : A?.phase === 'look' ? { title: CASES[p.n][0], line: '환자를 진찰하고 있습니다' } : null);
    }
    const p = P.find(p => !p.gone && S.near(...side(p), 1.25)); if (p) return S.offer({ title: CASES[p.n][0], line: `${rankOf(base.grade)} 환자`, button: '진찰하기', run: () => treat(p) });
    if (S.near(DOOR[0], DOOR[1], 1.3)) return S.offer({ title: base.name, button: '밖으로 나가기', run: () => { const s = S; reset(); s.close(); } });
    const n = P.filter(p => !p.gone).length; S.offer({ title: n ? `환자 ${n}명이 기다리고 있습니다` : '환자를 기다리는 중', line: n ? '침대 곁으로 가세요' : '' });
  }
  function rest() {
    if (S) return { name: base.name, line: `진료 ${D.count}명` };
    if (!base) return { name: '응급실 의사', line: '근처에 응급의료기관이 없습니다' };
    const [x, z] = spot(), d = hypot(x - D.me().x, z - D.me().z); return { name: base.name, line: '응급실로 출근하세요', x, z, acts: d > 250 ? [['go', '바로 가기', go]] : [] };
  }
  return {
    wear: doctor, rest, get room() { return S; }, get patients() { return P; }, get cure() { return A; }, holding: () => !!A,
    step(dt) {
      if (!S && (look -= dt) <= 0) { look = 2; base = c.dispatch.nearest?.('hospital', D.me().x, D.me().z, 60000) || null; }
      if (!S && !busy && base) { const [x, z] = spot(), by = st.mode === 'walk' && !st.stay && hypot(x - st.pos.x, z - st.pos.z) < 14; ask(by ? 'in' : '', by ? { title: base.name, button: '응급실로 출근하기', onPress: enter } : null); }
      const m = rest(), s = [m.name, m.line, m.x | 0, m.acts?.length].join('|'); if (s !== told) { told = s; D.show(m); }
    },
    stop() { over = true; const s = S; reset(); s?.close(); shown = ''; card.hide(); },
  };
}

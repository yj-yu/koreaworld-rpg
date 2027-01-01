// 실제로 일어난 일에서 성격 읽기 (docs/research/PLAYER-B5.md 2.5절). 길에서 만난 사람, 버스의 자리, 내가 폐를 끼친 사람 앞에서
//   플레이어가 고른 말과 행동만 상황판단 문항처럼 남긴다. 아무것도 묻지 않고, 못 보고 지나간 일은 세지 않는다.
// 기록: window.__god.s.b.sjt에 ['ev.이름', 고른 번호]. 번호는 저장된 기록이 가리키므로 순서를 바꾸지 말고 끝에만 더한다.
// 열쇠(b5)는 연구자 판단이고 실증 검증 전이다 (+1 그 특성 쪽, -1 반대쪽, 0.5 약하게).
export const MOMENTS = {
  seat: ['버스에서 어르신이 앞에 섰을 때', [['자리를 양보했다', { A: 1 }], ['못 본 척했다', { A: -1 }], ['사정을 말하고 앉아 있었다', { E: .5 }]]],
  wallet: ['떨어진 지갑을 주웠을 때', [['주인을 찾아 나섰다', { A: 1, C: .5 }], ['현금만 가졌다', { A: -1, C: -1 }], ['경찰서에 맡겼다', { C: 1 }]]],
  hide: ['지갑 주인이 물었을 때', [['사실대로 말했다', { A: 1, C: .5 }], ['못 봤다고 했다', { A: -1, C: -.5 }]]],
  reward: ['사례금을 내밀었을 때', [['고맙게 받았다', { A: -.5 }], ['괜찮다고 했다', { A: .5 }]]],
  way: ['누가 길을 물었을 때', [['방향을 알려 줬다', { A: .5 }], ['같이 걸어가 줬다', { A: 1, E: 1 }], ['바쁘다고 했다', { A: -1 }]]],
  food: ['맛있는 집을 물었을 때', [['늘 가는 집을 말했다', { O: -1 }], ['안 가 본 새 집을 말했다', { O: 1 }]]],
  photo: ['같이 찍자고 했을 때', [['같이 찍었다', { E: 1 }], ['손사래를 쳤다', { E: -1 }]]],
  child: ['길 잃은 아이를 봤을 때', [['손잡고 엄마를 찾았다', { A: 1, E: .5 }], ['112에 알리고 곁을 지켰다', { A: .5, C: 1 }], ['그냥 갔다', { A: -1 }]]],
  shaken: ['도둑을 잡은 뒤 괜찮냐고 물었을 때', [['아직 떨린다고 했다', { N: 1 }], ['아무렇지 않다고 했다', { N: -1 }]]],
  sorry: ['내가 폐를 끼친 사람이 따졌을 때', [['사과하고 물어 줬다', { A: 1, C: 1 }], ['당황해서 말을 더듬었다', { N: 1 }], ['내가 아니라고 했다', { A: -1, C: -1 }]]],
};
const ID = 'ev.';
/** 저장된 장면 번호가 실제 사건이면 선택지들의 열쇠, 아니면 null */
export const momentKeys = id => String(id).startsWith(ID) ? MOMENTS[String(id).slice(ID.length)]?.[1].map(c => c[1]) || null : null;
/** 최근에 읽은 일: [상황, 고른 것, 열쇠], 새것부터 */
export const recent = (sjt = [], n = 5) => sjt.filter(([id, i]) => momentKeys(id)?.[i]).slice(-n).reverse().map(([id, i]) => { const [t, c] = MOMENTS[id.slice(ID.length)]; return [t, ...c[i]]; });

const U = p => new URL(p, document.baseURI).href;
/** 고른 것 하나를 남긴다. b5: 그 선택의 열쇠 */
export function note(sid, i, rtMs, b5) {
  const g = window.__god; if (!g || g.s.q === 0) return false;
  const a = (g.s.b ||= {}).sjt ||= []; a.push([sid, i]); if (a.length > 400) a.shift(); g.sv();
  // koop.psych.v2: 반응시간(ms)과 피험자 내 조건을 함께 기록
  const v = Object.values(b5 || {}).filter(x => typeof x === 'number'), choiceScore = v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
  import(U('god/psych-v2.js')).then(m => m.recordVignetteResponse({ sid, choice: i, rtMs, choiceScore })).catch(() => {});
  // 3, 10, 25, 50번째에 성향 리포트 알림을 작게 (public/god/me.js). 그 일이 끝난 뒤에
  if ([3, 10, 25, 50].includes(a.length)) { const show = () => window.__game?.street?.now ? setTimeout(show, 4000) : import(U('god/me.js')).then(m => m.peek()).catch(() => {}); setTimeout(show, 6500); }
  return true;
}
/** 실제 사건에서 고른 것. rtMs: 선택지가 보인 뒤 걸린 시간 (행동으로 답했으면 null) */
export function record(k, i, rtMs = null) { const c = MOMENTS[k]?.[1][i]; return !!c && note(ID + k, i, rtMs, c[1]); }

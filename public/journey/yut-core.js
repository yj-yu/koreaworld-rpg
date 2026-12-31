import { createPlanner, opponent } from './yut-rematch.js';
// 윷놀이 (DOM 없음, three 없음, node 테스트 가능): 지방 도시 명소,공원에서 낮에 동네 어르신과 한 판(말 둘씩 빠른 판)
// 윷가락 4개, 저마다 평평한 쪽이 위로 FLAT_P(0.6, 둥근 등 쪽보다 잘 엎어짐: 놀이용 추정). 평평한 쪽 수 1 도, 2 개, 3 걸, 4 윷, 0 모.
//   표시한 가락 하나만 평평하면 빽도(뒤로 한 칸). 윷,모,잡기는 한 번 더. 던진 결과는 모아 두고 하나씩 말에 씀
// 판(29 자리): 바깥 O0(참먹이) ~ O19 시계 반대 방향, 모서리 O5(모), O10(뒷모), O15(찌모). 대각선 둘: 모 - 방(C) - 찌모(A1, A2, C, E1, E2, O15),
//   뒷모 - 방 - 참먹이(D1, D2, C, B1, B2, O0). 모,뒷모에 선 말은 다음에 대각선으로, 방에 선 말은 다음에 참먹이 쪽(B)으로, 방을 지나가는 말은 곧장(A 에서 오면 E).
//   참먹이(O0)에 닿거나 지나면 남(집집마다 규칙이 달라 쉬운 쪽).
//   같은 편 말이 한 자리면 업고(같이 감), 남의 말 자리에 서면 잡음(집으로)
// 저장 saved.yut = { cities: { 도시: { w: 이긴 판, p: 한 판, t: 처음 이긴 시각 또는 0 } }, games: 판 수 }
export const FLAT_P = 0.6, PIECES = 2, YUT_XP = 15, YUT_R = 150, NAMES = { '-1': '빽도', 1: '도', 2: '개', 3: '걸', 4: '윷', 5: '모' };
// 화면 글(결과 이름 + 칸 수: 영어는 윷가락 이름의 뜻인 짐승, 도 돼지 개 개 걸 양 윷 소 모 말)
export const LABEL = { '-1': '빽도(뒤로 1칸)', 1: '도(1칸)', 2: '개(2칸)', 3: '걸(3칸)', 4: '윷(4칸)', 5: '모(5칸)' };
export const NODES = [...Array(20)].map((_, i) => 'O' + i).concat(['A1', 'A2', 'C', 'B1', 'B2', 'D1', 'D2', 'E1', 'E2']);
// 앞 칸: 그 자리에서 이번 이동을 시작했을 때 첫 걸음(first)과 지나가는 중의 다음(next)
const NEXT = Object.fromEntries(NODES.map(n => [n, n[0] === 'O' ? 'O' + ((+n.slice(1) + 1) % 20) : null]));
Object.assign(NEXT, { A1: 'A2', A2: 'C', C: 'B1', B1: 'B2', B2: 'O0', D1: 'D2', D2: 'C', E1: 'E2', E2: 'O15' });
const FIRST = { O5: 'A1', O10: 'D1', C: 'B1' };

// 던지기: rnd() 4번 -> { n, name, flats }
export function throwSticks(rnd = Math.random) {
  const f = [0, 1, 2, 3].map(() => rnd() < FLAT_P);
  const k = f.filter(Boolean).length, n = k === 0 ? 5 : k === 1 && f[0] ? -1 : k;
  return { n, name: NAMES[n], flats: f };
}
// 확률(놀이 설명,검사용)
export function odds(p = FLAT_P) {
  const q = 1 - p, C = [1, 4, 6, 4, 1], P = k => C[k] * p ** k * q ** (4 - k);
  return { '-1': p * q ** 3, 1: P(1) - p * q ** 3, 2: P(2), 3: P(3), 4: P(4), 5: P(0) };
}

// 말 자리: null = 아직 안 나감, 'OUT' = 남, 그밖 NODES. prev = 지난 자리(빽도용)
// 한 말을 n 칸 옮긴 결과 자리(잡기,업기 판단은 game 에서). 지나간 길도 돌려줌
export function stepPath(pos, n, prev = null) {
  if (n === -1) {
    if (pos === null || pos === 'OUT') return null;
    if (prev) return { to: prev, path: [prev] };
    // 지난 자리를 모르면 바깥 한 칸 뒤(O0 은 O19)
    if (pos[0] === 'O') return { to: 'O' + ((+pos.slice(1) + 19) % 20), path: [] };
    const back = { A1: 'O5', A2: 'A1', C: 'A2', B1: 'C', B2: 'B1', D1: 'O10', D2: 'D1', E1: 'C', E2: 'E1' }[pos];
    return { to: back || 'O0', path: [] };
  }
  let at = pos === null ? 'O0' : pos, came = null;
  const path = [];
  for (let i = 0; i < n; i++) {
    const nx = i === 0 && FIRST[at] ? FIRST[at] : at === 'C' && came === 'A2' ? 'E1' : NEXT[at];
    came = at;
    // 참먹이에 닿거나 지나면 남(처음 나가는 말이 O0 에서 출발하는 것은 제외)
    if (nx === 'O0') return { to: 'OUT', path: [...path, 'O0'] };
    path.push(nx); at = nx;
  }
  // 빽도로 참먹이에 선 말은 다음에 앞으로 가면 남
  if (pos === 'O0' && n > 0) return { to: 'OUT', path };
  return { to: at, path };
}

let planner;
export function createYut(saved) {
  if (!saved.yut || typeof saved.yut !== 'object' || Array.isArray(saved.yut)) saved.yut = {};
  const S = saved.yut;
  if (!S.cities || typeof S.cities !== 'object' || Array.isArray(S.cities)) S.cities = {};
  for (const k of Object.keys(S.cities)) {
    const c = S.cities[k];
    if (!c || typeof c !== 'object') { delete S.cities[k]; continue; }
    for (const f of ['w', 'p']) if (!Number.isInteger(c[f]) || c[f] < 0) c[f] = 0;
    if (!Number.isFinite(c.t)) c.t = 0;
    if (c.w > c.p) c.p = c.w;
  }
  if (!Number.isInteger(S.games) || S.games < 0) S.games = 0;

  // 한 판: side 0 = 나, 1 = 어르신
  function newGame(city, rnd = Math.random) {
    const g = { city, rnd, turn: 0, pieces: [[null, null], [null, null]].map(a => a.slice(0, PIECES).map(() => ({ pos: null, prev: null }))), queue: [], canThrow: true, winner: -1, log: [] };
    S.games++;
    return g;
  }
  const others = (g, s, pos) => g.pieces[s].filter(p => p.pos === pos && pos !== null && pos !== 'OUT');
  // 이 결과로 이 말을 옮길 수 있나(빽도는 판 위 말만)
  const legal = (g, s, i, n) => { const p = g.pieces[s][i]; if (p.pos === 'OUT') return false; if (n === -1) return p.pos !== null; return true; };
  // 같은 자리 안 나간 말은 하나만 고르면 됨(말 둘 다 집이면 같음)
  function choices(g, s = g.turn) {
    const out = [];
    g.queue.forEach((n, qi) => {
      const seen = new Set();
      g.pieces[s].forEach((p, i) => { const key = String(p.pos); if (!legal(g, s, i, n) || seen.has(key)) return; seen.add(key); out.push({ qi, i, n, ...stepPath(p.pos, n, p.prev) }); });
    });
    return out;
  }
  function throwOnce(g) {
    if (g.winner >= 0 || !g.canThrow) return null;
    const t = throwSticks(g.rnd);
    g.queue.push(t.n); g.canThrow = t.n >= 4;
    g.log.push({ s: g.turn, t: t.name });
    // 빽도인데 판 위 말이 없으면 버림
    if (!g.canThrow && !choices(g).length) { g.queue = []; endTurn(g); return { ...t, lost: true }; }
    return t;
  }
  function endTurn(g) { g.turn = 1 - g.turn; g.queue = []; g.canThrow = true; }
  // 옮기기: 결과 qi 를 말 i 에. 돌려줌 { caught, stacked, out, again, win }
  function applyMove(g, qi, i) {
    if (g.winner >= 0 || g.canThrow && !g.queue.length) return null;
    const s = g.turn, n = g.queue[qi], p = g.pieces[s][i];
    if (n === undefined || !p || !legal(g, s, i, n)) return null;
    const r = stepPath(p.pos, n, p.prev);
    const group = p.pos === null ? [p] : others(g, s, p.pos);
    const from = p.pos;
    g.queue.splice(qi, 1);
    for (const q of group) { q.prev = n === -1 ? null : r.path.length > 1 ? r.path[r.path.length - 2] : from; q.pos = r.to; if (r.to === 'OUT') q.prev = null; }
    const ev = { from, to: r.to, n, name: NAMES[n], moved: group.length, caught: 0, stacked: 0, again: false, win: false };
    if (r.to !== 'OUT') {
      ev.stacked = others(g, s, r.to).length - group.length;
      const foes = g.pieces[1 - s].filter(q => q.pos === r.to);
      if (foes.length) { for (const q of foes) { q.pos = null; q.prev = null; } ev.caught = foes.length; g.canThrow = true; ev.again = true; }
    }
    if (g.pieces[s].every(q => q.pos === 'OUT')) {
      g.winner = s; ev.win = true;
      return ev;
    }
    // 쓸 결과가 없고 더 던질 수 없으면 차례 넘김
    if (!g.canThrow && (!g.queue.length || !choices(g).length)) endTurn(g);
    return ev;
  }
  // The planner shares the complete movement rules. Only committing
  // a move in the live game may change the player's city record.
  function move(g, qi, i) {
    const ev = applyMove(g, qi, i);
    if (ev?.win) {
      const c = S.cities[g.city] ||= { w: 0, p: 0, t: 0 };
      c.p++;
      if (g.turn === 0) { c.w++; if (!c.t) { c.t = Date.now(); ev.goal = { first: true, city: g.city, n: Object.values(S.cities).filter(v => v.t).length }; } }
    }
    return ev;
  }
  // 어르신 수: 잡기 > 나기 > 지름길 모서리,방 > 업기 > 가장 멀리, 상대 말 1 ~ 3 칸 앞에 서는 것은 조금 피함
  const dist = pos => { if (pos === null) return 0; if (pos === 'OUT') return 30; const r = stepPath(pos, 30); return 30 - (r.path.indexOf('O0') + 1 || 30); };
  function aiPick(g) {
    const s = g.turn, cs = choices(g, s);
    if (!cs.length || g.winner >= 0) return null;
    const style = s === 1 && opponent(g.city, S.cities[g.city]?.w);
    if (style) {
      planner ||= createPlanner(stepPath, odds());
      return planner(g, style, cs, choices, applyMove);
    }
    let best = null, bs = -Infinity;
    for (const c of cs) {
      let v = dist(c.to) - dist(g.pieces[s][c.i].pos);
      if (c.to !== 'OUT' && g.pieces[1 - s].some(q => q.pos === c.to)) v += 20;
      if (c.to === 'OUT') v += 12;
      if (c.to === 'O5' || c.to === 'O10' || c.to === 'C') v += 4;
      if (c.to !== 'OUT' && g.pieces[s].some((q, j) => j !== c.i && q.pos === c.to)) v += 3;
      if (c.to !== 'OUT' && g.pieces[1 - s].some(q => q.pos !== null && q.pos !== 'OUT' && [1, 2, 3].some(k => stepPath(q.pos, k, q.prev).to === c.to))) v -= 3;
      if (v > bs) { bs = v; best = c; }
    }
    return best;
  }
  // 어르신 차례를 끝까지(던지고 옮기기를 되풀이). 돌려줌 사건 목록
  function aiTurn(g, maxSteps = 60) {
    const evs = [];
    for (let k = 0; k < maxSteps && g.turn === 1 && g.winner < 0; k++) {
      if (g.canThrow) { const t = throwOnce(g); if (t) evs.push({ type: 'throw', ...t }); continue; }
      const c = aiPick(g); if (!c) { endTurn(g); break; }
      evs.push({ type: 'move', ...move(g, c.qi, c.i) });
    }
    return evs;
  }
  function forfeit(g) { if (g.winner >= 0) return; g.winner = 1; const c = S.cities[g.city] ||= { w: 0, p: 0, t: 0 }; c.p++; }
  return { newGame, throwOnce, move, choices, aiPick, aiTurn, forfeit, saved: S };
}

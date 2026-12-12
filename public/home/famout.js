// 집 밖의 가족 (번들 밖 모듈): 깃든 몸의 가족이 출근, 등교하러 집을 나서고 저녁에 돌아오는 길을 거리에서 실제로 걷는다.
//   집 안 가족(home.js)과 같은 규칙(body.js famHours, famPerson)을 써서 '집에 없는 시간'과 '길 위에 있는 시간'이 맞물린다.
//   - 언제: 집에 있는 시간대(life-ui.json home.famHome)의 끝에 집을 나서고, 시작에 맞춰 돌아온다. 사람마다 +-12분 (body.js famHours, 집 안과 같은 값).
//   - 어디로: 어른은 집에서 가까운 지하철역 출구, 아이는 가까운 학교 쪽 (1.5km 안에 없으면 역 쪽). 길은 nav.js 칸 길 찾기.
//   - 보이는 만큼만: 집에서 200m까지만 걷고 그 너머는 그리지 않는다 (게임 시계 1시간 = 90초라 끝까지 걸으면 시간이 맞지 않는다, 단순화).
//   - 플레이어가 집 300m 안에 있을 때만 계산하고, 길 위에 사람이 있을 때만 프레임마다 움직인다. 거리 시민과 같은 메시에 그린다(npc.js guests).
//   - 마주치면(3m) 한마디와 함께 친구 욕구가 조금 찬다(길마다 한 번).
const D = document, U = p => new URL(p, D.baseURI).href;
const { hypot, min, max, atan2, floor } = Math;
const SEE = 300, WALK = 200;
let started = false;

export function start(G = window.__game) {
  if (started) return; started = true;
  const BP = import(U('god/body.js')), NAVP = import(U('nav/nav.js'));
  const LUP = fetch(U('data/life-ui.json')).then(r => r.json()).catch(() => null);
  const STP = fetch(U('data/subway-stations.json')).then(r => r.json()).catch(() => null);
  const SZP = fetch(U('data/school-zones.json')).then(r => r.json()).catch(() => null);
  const npc = () => (typeof G.npc === 'function' ? G.npc() : G.npc);
  const tr = s => window.__i18n?.tr?.(s) ?? s;
  let B, LU, ST, SZ, body = null, mine = [], raf = 0, hello = new Set();

  // 이 몸의 집과 가족 길 (몸이 바뀌면 다시)
  async function setup(n) {
    /* 몸 저장(phone.v1)은 깃드는 순간 비동기로 바뀌므로 읽지 않고, 그 시민의 자료에서 바로 (body.js seedOf와 같은 집, 같은 가족) */
    const O = G.manifest?.origin, hm = n.anchors?.home; if (!O || !hm) return { n, none: 1 };
    const xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], [hx, hz] = xz(hm.lat, hm.lon), home = { x: hx, z: hz };
    const fam = B.familyOf(n).slice(0, 3);
    const exits = [];
    for (const s of ST?.stations || []) for (const e of s.exits || []) { const [x, z] = xz(e[0], e[1]); exits.push([x, z]); }
    const near = (L, r) => { let b = null, bd = r; for (const p of L) { const d = hypot(p[0] - home.x, p[1] - home.z); if (d < bd) { bd = d; b = p; } } return b; };
    const ex = near(exits, 3000), sc = near((SZ || []).map(a => [a[0], a[1]]), 1500);
    const way = {};
    for (const kind of ['adult', 'kid']) {
      const T = kind === 'kid' && sc || ex || [home.x + 150, home.z]; const d = hypot(T[0] - home.x, T[1] - home.z) || 1, k = min(1, (WALK + 30) / d);
      const tx = home.x + (T[0] - home.x) * k, tz = home.z + (T[1] - home.z) * k;
      try { const N = await NAVP, r = await N.plan(G, home.x, home.z, tx, tz, { budget: 3 }); way[kind] = cut(r.pts); } catch { way[kind] = cut([[home.x, home.z], [tx, tz]]); }
    }
    const people = fam.map((m, i) => {
      const P = B.famPerson(n, m.k, i), w = B.famHours(n, m.k, LU?.home?.famHome, i);
      return { m, i, P, w, way: way[P.kid || P.age < 19 ? 'kid' : 'adult'] };
    }).filter(p => p.w.length && p.way);
    return { n, home, people };
  }
  // 길을 집에서 WALK m까지 자르고 누적 거리를 단다
  function cut(pts) {
    const out = [[pts[0][0], pts[0][1], 0]];
    for (let i = 1; i < pts.length; i++) {
      const a = out[out.length - 1], b = pts[i], d = hypot(b[0] - a[0], b[1] - a[1]);
      if (a[2] + d >= WALK) { const t = (WALK - a[2]) / d; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, WALK]); break; }
      out.push([b[0], b[1], a[2] + d]);
    }
    return out.length > 1 ? out : null;
  }
  const at = (way, s) => { for (let i = 1; i < way.length; i++) if (s <= way[i][2] || i === way.length - 1) { const a = way[i - 1], b = way[i], t = max(0, min(1, (s - a[2]) / ((b[2] - a[2]) || 1))); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, atan2(b[0] - a[0], b[1] - a[1])]; } return null; };

  // 지금 시각 h에 길 위에 있는 가족: 나서는 길(집에 있는 시간대 끝), 돌아오는 길(시작 전에 출발해 시작에 문 앞)
  function onWay(p, h) {
    const v = p.P.kid ? 1.1 : 1.3, L = p.way[p.way.length - 1][2], dur = L / v / 90; // 게임 시간(시)
    for (const [a, b] of p.w) {
      if (b < 24) { const s0 = b, dh = (h - s0 + 24) % 24; if (dh < dur) return { s: dh * 90 * v, out: 1, v }; }
      if (a > 0) { const s0 = a - dur, dh = (h - s0 + 24) % 24; if (dh < dur) return { s: L - dh * 90 * v, out: 0, v }; }
    }
    return null;
  }
  function frame() {
    raf = 0;
    const N = npc(), n = N?.life?.n, h = N?.simH, p0 = G.st?.pos;
    if (!body || body.none || !n || n.uuid !== body.n?.uuid || h == null || !p0 || G.home?.room) return clear();
    const hm = body.home; if (!hm || hypot(p0.x - hm.x, p0.z - hm.z) > SEE) return clear();
    const list = [];
    for (const p of body.people) {
      const o = onWay(p, h); if (!o) continue;
      const q = p.q ||= { id: body.n.uuid + ':out:' + p.m.k + p.i, ...p.P, x: 0, y: 0, z: 0, yaw: 0, mode: 'walk', p: 0 };
      const c = at(p.way, o.s); if (!c) continue;
      q.x = c[0]; q.z = c[1]; q.y = G.heightAt?.(c[0], c[1]) ?? p0.y; q.yaw = o.out ? c[2] : c[2] + Math.PI; q.p = (o.s * .75) % 1; q.mode = 'walk';
      list.push(q);
      const key = q.id + (o.out ? 'o' : 'b') + floor(h);
      if (!hello.has(key) && hypot(p0.x - q.x, p0.z - q.z) < 3) { hello.add(key); say(p, o.out); }
    }
    if (list.length || mine.length) { const NP = npc(); if (NP) NP.guests = list; mine = list; }
    if (list.length) raf = requestAnimationFrame(frame);
  }
  function clear() { if (mine.length) { const NP = npc(); if (NP && !G.home?.room) NP.guests = []; mine = []; } }
  function say(p, out) {
    const young = /^(ch|gc|sb)$/.test(p.m.k), T = LU?.home?.famOut; if (!T) return;
    const line = tr(T[(out ? 'go' : 'back') + (young ? 'Y' : '')]);
    G.toast?.(`👪 ${tr(p.m.l)}: ${line}`);
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'talk', icon: '👪', n: tr(p.m.l) } }));
  }
  // 1초마다: 몸이 바뀌었는지, 집 가까이인지, 길 위에 누가 있는지
  Promise.all([BP, LUP, STP, SZP]).then(([b, lu, st, sz]) => {
    B = b; LU = lu; ST = st; SZ = sz; let busy = false;
    setInterval(() => {
      if (D.hidden || busy) return;
      const n = npc()?.life?.n;
      if (!n) { body = null; return clear(); }
      if (body?.n?.uuid !== n.uuid) { busy = true; hello.clear(); setup(n).then(x => { body = x; }, () => { body = null; }).finally(() => { busy = false; }); return; }
      if (!raf) frame();
    }, 1000);
  });
}

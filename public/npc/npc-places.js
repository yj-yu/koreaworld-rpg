// NPC 장소별 일상 (번들 밖 모듈, src/npc/index.js가 준비 뒤 한 번 불러옴. 실패하면 기존 군중 그대로)
//   mul: 출퇴근 시간 지하철역 주변, 등하교 시간 학교 주변 청크의 보행 인파 배율
//   ar : 새로 나오는 군중의 모습 (학교 앞 아이, 학생 / 역 앞 직장인 / 공원 어르신), 확률은 places.json k
//   seat, free: 쉬는 시민이 앉을 근처 빈 벤치 고르기, 비우기 (한 벤치 한 명)
//   ex : 걷지 않고 서 있는 사람 (노점, 라면 가판 뒤 상인 / 벤치 앞에서 이야기하는 어르신 2~3명 / 홍대, 신촌 거리 공연자와 관객)
// 데이터: public/data/npc/places.json (scripts/bake-npc-places.mjs). 시간대 규칙은 추정이다.
const { hypot, floor, PI, sin, cos, atan2 } = Math;
const inW = (h, ws) => ws.some(([a, b]) => h >= a && h < b);
const hs = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };

export async function create({ getJ, toX, toZ, scene, ar }) {
  const P = await getJ('data/npc/places.json'), K = P.k, G = 300, grid = new Map();
  const put = (x, z, v) => { const k = floor(x / G) + ',' + floor(z / G); (grid.get(k) || grid.set(k, []).get(k)).push(v); };
  for (const [la, lo] of P.st) put(toX(lo), toZ(la), [toX(lo), toZ(la), -1]);
  for (const [la, lo, l] of P.sc) put(toX(lo), toZ(la), [toX(lo), toZ(la), l]);
  // (x, z)에서 r 안의 가장 가까운 역(t=-1) 또는 학교(t=0~2) 중 조건 f를 만족하는 것
  const near = (x, z, r, f) => {
    let best = null, bd = r;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of grid.get(floor(x / G + i) + ',' + floor(z / G + j)) || []) {
      const d = hypot(p[0] - x, p[1] - z); if (d < bd && f(p)) { bd = d; best = p; }
    }
    return best;
  };
  const rush = (h, we) => !we && inW(h, K.rush), sch = (h, we) => p => !we && p[2] >= 0 && inW(h, K.school[p[2]]);
  const inst = (name, px, pz, r, cb) => {
    const m = scene.getObjectByName(name), e = m?.visible && m.instanceMatrix.array;
    for (let i = 0; e && i < m.count; i++) { const o = i * 16; if (hypot(e[o + 12] - px, e[o + 14] - pz) < r) cb(e, o, i); }
  };
  const seats = new Map();
  return {
    seat(a) {
      if (!P.sbAct.includes(a.activity)) return 0;
      let best = 0, bd = P.sbR; const now = performance.now() / 1e3;
      for (const [nm, ox, oz] of P.bn) inst(nm, a.x, a.z, bd, (e, o, i) => {
        const x = e[o + 12] + e[o] * ox + e[o + 8] * oz, z = e[o + 14] + e[o + 2] * ox + e[o + 10] * oz, d = hypot(x - a.x, z - a.z), k = nm + i;
        if (d < bd && !(seats.get(k) > now)) { bd = d; best = { k, x, z, y: e[o + 13], yaw: atan2(e[o + 8], e[o + 10]) }; }
      });
      if (best) seats.set(best.k, now + 60);
      return best;
    },
    free: k => seats.delete(k),
    mul(x, z, h, we) {
      return (rush(h, we) && near(x, z, K.stR, p => p[2] < 0) ? K.stMul : 1) * (near(x, z, K.scR, sch(h, we)) ? K.scMul : 1);
    },
    ar(x, z, h, we, seed, zone) {
      const u = (seed >>> 5) % 1000 / 1000, g = seed & 1, s = near(x, z, K.scR * .7, sch(h, we));
      if (s && u < K.scAr) return ar[s[2] ? 2 + g : 5 + g];
      if (rush(h, we) && u < K.stAr && near(x, z, K.stR * .6, p => p[2] < 0)) return ar[g];
      if (zone === 'park' && inW(h, K.park) && u < K.parkAr) return ar[7 + g];
      return null;
    },
    ex(px, pz, h, rain, we) {
      const out = [];
      // 거리 공연: 저녁(주말은 오후부터), 비 오지 않을 때. 공연자는 손짓(wv), 관객은 반원으로 서서 보고 일부는 휴대폰으로 찍는다.
      if (!rain && inW(h, we ? K.buskWe : K.busk)) for (const [la, lo, yw] of P.bk) {
        const bx = toX(lo), bz = toZ(la); if (hypot(bx - px, bz - pz) > 160) continue;
        const id = 'bk:' + la; out.push({ i: id, a: ar[2 + (hs(id) & 1)], x: bx, z: bz, y: yw, ac: 'social_chat', wv: 1e9 });
        for (let k = 0; k < K.buskN; k++) {
          const q = hs(id + k), a = yw + (k / (K.buskN - 1) - .5) * 2.3, r = 3.4 + (q % 9) * .12, x = bx + sin(a) * r, z = bz + cos(a) * r;
          out.push({ i: id + ':' + k, a: ar[[0, 1, 2, 3, 3, 2, 5, 7][q % 8]], x, z, y: atan2(bx - x, bz - z), ac: 'social_chat', ph: q % 3 === 0 });
        }
      }
      if (h >= K.vend[0] && h < K.vend[1]) for (const [nm, ox, oz, dy] of P.vd) inst(nm, px, pz, K.vendR, (e, o, i) => {
        const id = 'vd:' + nm + i, q = hs(id), yaw = atan2(e[o + 8], e[o + 10]) + dy;
        out.push({ i: id, a: ar[[4, 8, 7, 1][q % 4]], x: e[o + 12] + e[o] * ox + e[o + 8] * oz, z: e[o + 14] + e[o + 2] * ox + e[o + 10] * oz, y: yaw, ac: 'work_focus', ph: 0 });
      });
      if (!rain && inW(h, [K.circle])) for (const [nm] of P.bn) inst(nm, px, pz, K.circleR, (e, o, i) => {
        const id = 'cc:' + nm + i, q = hs(id); if (q % 3) return;
        const fx = e[o + 8], fz = e[o + 10], n = 2 + (q >> 3) % 2, cx = e[o + 12] + fx * 2.3, cz = e[o + 14] + fz * 2.3;
        for (let k = 0; k < n; k++) {
          const a = (q % 628) / 100 + k * 2 * PI / n, x = cx + sin(a) * .8, z = cz + cos(a) * .8;
          out.push({ i: id + ':' + k, a: ar[7 + ((q >> k) & 1)], x, z, y: atan2(cx - x, cz - z), ac: 'social_chat', ph: 0 });
        }
      });
      return out;
    },
  };
}

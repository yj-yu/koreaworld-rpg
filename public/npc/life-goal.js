// 일과 목표를 끝낼 수 있는 자리로 (13차 비평: 식사, 장보기, 수다 목표가 집이나 랜드마크라 도착해도 끝낼 수 없었다. 10시간 동안 0/3).
//   식사, 카페, 장보기: 그 일과 자리(집, 일터, 여가 자리) 400 m 안(없으면 1 km, 그래도 없으면 지금 자리 둘레)에서
//   그 종류의 실제 가게 가운데 지금 연 가장 가까운 곳. 가게 자료는 E 가게 안내와 같은 간판 자료
//   (signs.js signInfo, 아직 간판이 없는 청크는 streamer.shopsAt), 종류 나누기는 city-interact.json shop 정규식 (city-interact.js shopNear와 같은 규칙).
//   간판이 붙은 1, 2층 가게(E로 들어갈 수 있음)를 먼저 고르고, 간판 앞 1.5 m를 목표로 둔다. 장보기는 집을 목표로 두지 않는다.
//   거리만 보는 단순화이며 실제 단골, 가격 비교는 넣지 않았다 (추정).
import { isOpenAt, kindOf, tradeList, shopClockId, signClockId } from '../lib/shop-hours.js';
import { gameDay } from '../lib/game-day.js';
import { shopTiles } from './shop-tiles.js';

const CS = 500, hyp = Math.hypot;
// 일과마다 가게 종류: 앞 묶음을 먼저, 없으면 뒤 묶음 (city-interact.js 구매 영수증이 npc-ui.js meetsPlan을 채우는 종류)
export const SHOP_KINDS = {
  lunch_local: [['food', 'noodle', 'meat', 'snack', 'chicken', 'burger'], ['conv', 'bakery']],
  cafe_break: [['cafe']],
  errand_shop: [['mart', 'grocer', 'butcher', 'side'], ['conv', 'bakery', 'flower', 'book']],
  social_chat: [['cafe']],
};
export { kindOf };
// 후보 가운데 고르기 (순수 함수, node 시험): 종류 묶음 순서 > 간판(E로 들어감) > 거리
// 14차 비평: 이름은 마트, 카페여도 그 일을 할 수 없는 곳 ('신용전기.마트'가 장보기, 프린트 카페가 카페 쉬기)
export const NOT_FOR = {
  errand_shop: /협동조합|조합$|협회|전기|전자|철물|공구|조명|인테리어|컴퓨터|휴대폰|핸드폰|통신|가구|건재|자재|타일|약국|안경|세탁|부동산|문구|화장품|의류|애견|펫|자동차|부품|중고|도매|사무|인쇄/,
  cafe_break: /PC|피씨|스포애니|헬스|피트니스|게임|보드|만화|스터디|프린트|인쇄|키즈|애견|고양이|룸|노래|공방|갤러리|사주|타로/i,
};
NOT_FOR.social_chat = NOT_FOR.cafe_break;
NOT_FOR.lunch_local = /협회|조합|연합회|사무소|사무실|연구소|재단|법인|학원|교회|성당|센터$|협동/;
export function pickShop(list, act, ax, az, R, open = () => true) {
  for (const kinds of SHOP_KINDS[act] || []) { const s = pickKind(list, act, kinds, ax, az, R, open); if (s) return s; }
  return null;
}
export function pickKind(list, act, kinds, ax, az, R, open = () => true) {
  const no = NOT_FOR[act];
  let best = null, bs = Infinity;
  for (const s of list) {
    if (!kinds.includes(s.k) || no?.test(s.name)) continue;
    const d = hyp((s.x ?? s.sx) - ax, (s.z ?? s.sz) - az);
    if (d > R || !open(s)) continue;
    const sc = d + (s.sign ? 0 : 60);
    if (sc < bs) { bs = sc; best = s; }
  }
  return best;
}
// 15차 비평: 목표가 두 가게 사이를 오갔다 (20번 중 16번 움직임, 9번은 A, B, A, B).
//   간판 없는 가게를 고르면 그 청크 간판이 실릴 때 다시 골랐고, 청크가 시야 밖으로 나가면 그 가게가 다시 후보가 됐다.
//   그래서 (1) 한 번 만든 청크 간판은 시야 밖으로 나가도 기억하고(최근 64 청크), (2) 간판이 곧 실릴 청크(플레이어 640 m 안)가 있으면
//   기다렸다가 간판 가게에서 고르고, (3) 한 일과 칸에서 고른 목표는 끝까지 지키며, 간판 없는 목표는 간판이 실리면
//   60 m 안 같은 이름 간판으로만 다듬고, 없으면 그 가게를 칸의 제외 목록에 넣어 다시 고르지 않는다 (track).
export const shopId = shopClockId;

export function createLifeGoals(g, ci) {
  const re = tradeList(ci), raw = shopTiles(g, 96), kc = new Map();
  const kind = (name, cat) => { const key = cat + name; let k = kc.get(key); if (k === undefined) { k = kindOf(re, ci.notFood, name, cat); if (kc.size > 5000) kc.clear(); kc.set(key, k); } return k; };
  const ck = (x, z) => Math.floor(x / CS) + ',' + Math.floor(z / CS);
  // 만든 청크 간판 기억 (청크 키 -> signInfo 행들). 간판 메시마다 가장 많은 간판이 든 청크로 묶는다
  const signs = new Map(), done = new Map(), mk = new WeakMap();
  const lru = (m, k, v, cap) => { m.delete(k); m.set(k, v); while (m.size > cap) m.delete(m.keys().next().value); };
  function harvest() {
    for (const grp of g.streamer?.root?.children || []) for (const o of grp.children) {
      const a = o.userData.signInfo; if (!a?.length) continue;
      let key = mk.get(o);
      if (key == null) {
        const n = new Map(); for (let i = 0; i < a.length; i += 7) { const k = ck(a[i][0], a[i][1]); n.set(k, (n.get(k) || 0) + 1); }
        let bc = 0; for (const [k, c] of n) if (c > bc) { bc = c; key = k; }
        mk.set(o, key);
      }
      if (signs.get(key) !== a) lru(signs, key, a, 64);
    }
  }
  // 청크 간판 상태: 2 만듦(기억 포함, 간판이 없는 청크도), 1 곧 만듦(플레이어 640 m 안), 0 아직 (다가가야 만듦)
  function state(tx, tz, px, pz) {
    const key = tx + ',' + tz;
    if (signs.has(key) || done.has(key)) return 2;
    const v = g.streamer?.signState?.(tx, tz) || 0;
    if (v === 2) { lru(done, key, 1, 600); return 2; }
    // 아직 안 실린 청크도 플레이어 450 m 안(저사양 가까운 청크 반경 520 m 안)이면 곧 실리고 간판을 만든다
    const dc = Number.isFinite(px) ? hyp((tx + .5) * CS - px, (tz + .5) * CS - pz) : 0;
    return v === 1 && dc <= 640 || v === 0 && Number.isFinite(px) && dc <= 450 ? 1 : 0;
  }
  const signRow = s => { const n = hyp(s[5], s[6]) || 1; return { name: s[3], clockId: signClockId(s), k: kind(s[3], s[4]), cat: s[4], sx: s[0], sz: s[1], nx: s[5] / n, nz: s[6] / n, sy: s[2], sign: 1 }; };
  function eachSign(x, z, R, f) {
    for (let tx = Math.floor((x - R) / CS) - 1; tx <= Math.floor((x + R) / CS) + 1; tx++) for (let tz = Math.floor((z - R) / CS) - 1; tz <= Math.floor((z + R) / CS) + 1; tz++)
      for (const s of signs.get(tx + ',' + tz) || []) if (hyp(s[0] - x, s[1] - z) <= R) f(s);
  }
  // 반경 R 안의 가게 목록, 가게 목록을 받는 중인지(wait), 곧 간판이 실릴 청크가 있는지(soon)
  // 14차 비평: 간판 없는 가게(청크 가게 목록에만 있음)를 목표로 두면 E로 들어갈 수 없다.
  //   간판을 만든 청크의 가게는 간판으로만 (간판이 없으면 지하상가나 저사양 간판 상한으로 E로 들어갈 수 없는 가게)
  function near(x, z, R, px, pz) {
    harvest();
    const out = [], seen = [];
    let wait = false, soon = false;
    eachSign(x, z, R + 60, s => { seen.push(s); if (s[7] <= 1 && hyp(s[0] - x, s[1] - z) <= R) out.push(signRow(s)); });
    for (let tx = Math.floor((x - R) / CS); tx <= Math.floor((x + R) / CS); tx++) for (let tz = Math.floor((z - R) / CS); tz <= Math.floor((z + R) / CS); tz++) {
      const v = state(tx, tz, px, pz);
      if (v === 2) continue;
      if (v === 1) soon = true;
      const { rows } = raw(tx, tz);
      if (!rows) { wait = true; continue; }
      for (const r of rows) {
        const name = r[4], cat = r[3];
        if (typeof name !== 'string' || hyp(r[0] - x, r[1] - z) > R) continue;
        // 같은 이름 간판이 둘레(300 m)에 있으면 그 간판 쪽 (가게 목록과 간판 자리가 수십 m 어긋나기도 함), 다른 간판 45 m 안이면 이미 간판을 만든 자리
        if (seen.some(s => hyp(s[0] - r[0], s[1] - r[1]) < (s[3] === name ? 300 : 45))) continue;
        out.push({ name, k: kind(name, cat), cat, x: r[0], z: r[1] });
      }
    }
    return { out, wait, soon };
  }
  // 14차 비평: 서는 자리는 간판 앞 보도. 간판 방향이 건물 안쪽을 가리키면(목표가 벽 안이라 순간이동이 몇 m 밀어냄) 반대쪽으로
  const inBldg = (x, z) => { const r = g.coll?.roofAt?.(x, z, Infinity), h = g.heightAt?.(x, z); return Number.isFinite(r) && Number.isFinite(h) && r > h + 2; };
  function stand(s) {
    if (!s.sign || s.x != null) return s;
    let d = 1.2;
    if (inBldg(s.sx + s.nx * 1.2, s.sz + s.nz * 1.2) && !inBldg(s.sx - s.nx * 1.2, s.sz - s.nz * 1.2)) d = -1.2;
    return Object.assign(s, { x: s.sx + s.nx * d, z: s.sz + s.nz * d });
  }
  const openAt = h => s => isOpenAt(s.k, h, ci, undefined, shopId(s));
  // act의 가게 목표. 돌려줌: 가게 { name, k, x, z, sign } | null(둘레에 없음) | undefined(자료나 간판을 기다리는 중)
  //   o.rej: 이 칸에서 뺀 가게(shopId), o.late: 30초 넘게 기다렸으면(느린 기기) 간판을 더 기다리지 않는다
  function shop(act, ax, az, h, px, pz, o = {}) {
    if (!SHOP_KINDS[act]) return null;
    const op = openAt(h), ok = s => !o.rej?.has(shopId(s)) && op(s), C = [[ax, az, 400], [ax, az, 1000]], got = [];
    if (Number.isFinite(px)) C.push([px, pz, 1000]);
    for (const [x, z, R] of C) got.push(near(x, z, R, px, pz));
    // 종류 묶음 순서 > 간판 > 일과 자리 400 m, 1 km, 지금 자리 1 km. 고른 반경 안(앞 반경 포함)에 곧 실릴 간판이나 받는 중인 목록이 있으면 기다린다
    // 16차 비평: 간판을 기다리는 '근처 가게 찾는 중'이 깃들 때마다 17 ~ 30초 걸렸다. 가게 목록(곧 실릴 간판 청크 포함)에서
    //   바로 고르고(간판 가게에 60 m 덤), 간판이 실리면 track이 60 m 안에서만 다듬는다. 목록을 받는 중일 때만 기다린다
    const hold = i => !o.late && got.slice(0, i + 1).some(r => r.wait), soon = !o.late && got.some(r => r.soon);
    for (const sign of soon ? [2] : [1, 0]) for (const kinds of SHOP_KINDS[act]) for (let i = 0; i < C.length; i++) {
      const s = pickKind(sign > 1 ? got[i].out : got[i].out.filter(s => !s.sign === !sign), act, kinds, C[i][0], C[i][1], C[i][2], ok);
      if (s) return hold(i) ? undefined : stand(s);
    }
    return got.some(r => r.wait) ? undefined : null;
  }
  return {
    shop,
    // 한 일과 칸의 목표를 지킨다. st: 칸마다 새 객체 { t0 }. 돌려줌: 가게 | null (st.none: 둘레에 없음)
    track(st, act, ax, az, h, px, pz) {
      const now = Date.now();
      st.t0 ??= now; st.rej ||= new Set();
      let s = st.s;
      // A streamed-out sign can stay the goal, but a closed shop cannot.
      // Check the date too, even when the clock still shows the same hour.
      const day = gameDay(now), minute = Math.floor(h * 60);
      if (st.day !== day || st.minute !== minute) {
        st.day = day; st.minute = minute;
        if (s ? !openAt(h)(s) : st.none) {
          st.s = s = null; st.none = false; st.t = -Infinity;
        }
      }
      if (s?.sign || s?.held || now - (st.t || 0) < 800) return s || null;
      st.t = now;
      if (s) {
        harvest();
        // 간판이 실리기 전에 가게 앞(15 m)까지 왔으면 그 자리에서 E로 들어간다 (city-interact.js): 그 뒤로는 바꾸지 않는다
        if (hyp(s.x - px, s.z - pz) < 15 && state(Math.floor(s.x / CS), Math.floor(s.z / CS), px, pz) !== 2) { s.held = 1; return s; }
        if (state(Math.floor(s.x / CS), Math.floor(s.z / CS), px, pz) !== 2) return s;
        // 간판이 실렸다: 60 m 안 같은 이름 간판으로 다듬고, 없으면 60 m 안 같은 종류 묶음의 연 간판 가게로 한 번만 옮긴다.
        //   그것도 없으면 목록 자리를 지킨다 (E는 목록 자리에서 받는다, city-interact.js). 16차: 목표는 한 번, 60 m 안에서만 움직인다
        const op = openAt(h);
        let b = null, bd = 60;
        eachSign(s.x, s.z, 60, r => {
          const d = hyp(r[0] - s.x, r[1] - s.z);
          if (r[3] !== s.name || r[7] > 1 || d >= bd) return;
          const candidate = signRow(r);
          if (!st.rej.has(shopId(candidate)) && op(candidate)) { bd = d; b = r; }
        });
        if (!b) {
          const grp = (SHOP_KINDS[act] || []).find(k => k.includes(s.k)) || [s.k], no = NOT_FOR[act];
          bd = 60; eachSign(s.x, s.z, 60, r => { const d = hyp(r[0] - s.x, r[1] - s.z); if (r[7] > 1 || d >= bd) return; const c = signRow(r); if (grp.includes(c.k) && !no?.test(c.name) && !st.rej.has(shopId(c)) && op(c)) { bd = d; b = r; } });
        }
        if (b) return st.s = stand(signRow(b));
        s.held = 1; return s;
      }
      const r = shop(act, ax, az, h, px, pz, { rej: st.rej, late: now - st.t0 > 30000 });
      if (r !== undefined) { st.s = r; st.none = r === null; }
      return st.s || null;
    },
  };
}

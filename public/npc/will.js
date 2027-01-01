import { homeMealSlot, hourSeconds, onlineHour, walkHours } from './daily-life.js';
// 시민의 의지 (번들 밖 모듈, npc-life.js가 자동 생활에서 쓴다)
//   무엇을 할지: 효용 기반 욕구 AI(needs-based utility AI, Mark 2009)에 하루 계획(routines.json, Generative Agents식 계획)과
//   성격 5요인(psyche.js b5 z점수)을 얹는다. 몇 초마다 할 일 후보에 점수를 매겨 가장 높은 것을 고르고,
//   지금 하는 일에는 덤(관성)을 줘서 이리저리 바꾸지 않는다.
//   후보: 계획(출근, 점심, 산책, 장보기...), 욕구 다섯 가지(배고픔, 에너지, 재미, 친구, 청결), 둘러보기(새 길), 머무르기.
//   성격: 성실성(C)은 계획 무게, 외향성(E)은 사람 만나기, 개방성(O)은 둘러보기와 재미, 신경성(N)은 집과 쉬기 쪽.
//   돈: 월급날(25일, 쉬는 날이면 앞당김)까지 남은 날로 지갑을 나눈 하루 몫과 견줘 값을 본다. 성실할수록 아낀다. 지갑이 얇으면 싼 곳(편의점)으로.
//   시간: 문 닫은 가게는 고르지 않는다(city-interact.json open). 다음 의무(출근, 일)까지 남은 시간 안에 오가며 마칠 수 없는 곳은 거의 안 고른다.
//   하루 다양성: 오늘 이미 간 종류(밥집, 카페...)는 다시 덜 고르고(개방성이 클수록 더), 사람마다 종류 취향이 다르다
//   (해시 + 성격: 외향은 노래방, PC방, 개방은 책방, 영화관, 사진관, 신경성은 늘 가던 편의점).
//   수치는 놀이 규칙이며 실측이 아니다 (추정). 문구: public/data/npc/life.json will
import { cinemaWon } from '../lib/cinema-fare.js';
import { gameDay, gameNow } from '../lib/game-day.js';
import { isOpenAt, shopClockId, signClockId, subKind } from '../lib/shop-hours.js';
import { isMeal, mealBoard, mealPrice } from '../lib/meal-options.js';
import { REGIONS } from '../lib/kr-life-economy.js';
import { daysToPay } from '../lib/kr-holidays.js';
import { shopTiles } from './shop-tiles.js';
import { SHOP_KINDS } from './life-goal.js';
const { hypot, min, max, abs } = Math;
const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const jit = (id, k) => (h32(id + k) % 1000) / 1000;
const NEEDS = ['hun', 'ene', 'fun', 'soc', 'hyg'];
// 욕구별로 채울 수 있는 가게 종류(간판 분류 city-interact.json shop)와 활동 효과(life.json acts)
const FOR = {
  hun: { kinds: ['food', 'snack', 'noodle', 'burger', 'bakery', 'meat', 'chicken', 'conv'], fx: 'eat' },
  ene: { kinds: ['cafe'], fx: 'boost' },
  fun: { kinds: ['kara', 'pc', 'cinema', 'book', 'photo'], fx: null },
  hyg: { kinds: ['bath'], fx: 'wash' },
};
// 계획 활동이 도착 뒤 무엇을 하는지
const groceries = SHOP_KINDS.errand_shop[0];
const PLAN_DO = {
  lunch_local: { need: 'hun' }, cafe_break: { need: 'ene' }, errand_shop: { kinds: SHOP_KINDS.errand_shop.flat() },
  exercise_run: { stroll: 1, fx: 'fit' }, hike: { stroll: 1, fx: 'fit' }, park_leisure: { stroll: 1 }, dog_walk: { stroll: 1 },
  social_chat: { talk: 1 }, work_focus: { stay: 1 }, home_rest: { stay: 1, home: 1 }, commute_transit: { stay: 1 },
};
// 활동에 맞는 메뉴만 고른다. PC방의 컵라면은 게임이 아니고, 얼음컵과 생수는 한 끼가 아니다.
const ACTION = { pc: 'game', kara: 'song', cinema: 'fade', book: 'read', photo: 'flash', flower: 'gift', conv: 'eat', bakery: 'eat' };
const MEAL_BY = Object.fromEntries(Object.values(REGIONS).filter(r => r.id !== 'national' && r.id !== 'gangnam').map(r => [r.label, r.mealIdx / REGIONS.seoul.mealIdx]));
const OBLIG = /work|commute/;
const OUTDOOR = /exercise_run|hike|park_leisure|dog_walk|night_fountain/; // 도착한 뒤에도 그 둘레를 걷는 일과 (npc-life.js OUTING)
const pointKey = (x, z) => (x | 0) + ',' + (z | 0);
// 같은 목적지를 두 이유(일과와 욕구)로 골라도 걷던 길을 다시 시작하지 않는다.
export function goalKey(q) {
  if (q.do?.shop) return 'shop:' + q.do.shop.key;
  if (q.do?.talk?.npc) return 'talk:' + q.do.talk.npc.uuid;
  if (q.do?.meet) return 'meet:' + q.do.meet;
  return q.t ? 'place:' + pointKey(q.t.x, q.t.z) + ':' + (q.do?.fx || (q.do?.stroll ? 'stroll' : 'stay')) : q.k;
}

// 자동생활만 쓰는 보행 페이스. 체력은 장기 욕구(ene)와 짧은 달리기 뒤 회복하는 여력으로 나눈다.
// 남은 시간은 게임 시각을 실제 초로 바꿔 경로 길이와 비교한다. 안전과 탈진은 최소 유지 시간보다 우선한다.
export function createPace(g, secondsPerHour) {
  let running = false, held = 0, effort = 0, burst = null, clear = 0;
  const change = next => { if (running !== next) { running = next; held = 0; } return running; };
  function crowded(actors, c, fx, fz) {
    const p = g.st.pos;
    for (const a of actors) {
      if (a.ab || a.npc === c.n || Math.abs((a.y ?? p.y) - p.y) > 2) continue;
      const dx = a.x - p.x, dz = a.z - p.z, ahead = dx * fx + dz * fz;
      if (ahead >= 0 && ahead < 5 && Math.abs(dx * fz - dz * fx) < 1.35) return true;
    }
    return false;
  }
  return (dt, c, task, route, actors) => {
    const st = g.st, energy = g.life?.state?.n?.ene ?? 65, weather = g.weather?.mode;
    const wet = c.rain || weather === 'rain', harsh = wet || weather === 'wind' || weather === 'haze';
    held += dt;
    effort = max(0, effort + dt * (running ? (harsh ? 1.45 : 1) : -.65));
    const act = c.b[2], exercise = act === 'exercise_run' && !!task?.q.plan;
    const rush = task?.ph === 'go' && task.q.plan && OBLIG.test(act);
    // 긴 장보기나 식사 동선에서 한 번만 짧게 뛴다. 한 번에 6초는 게임 내 추정값.
    const errand = task?.ph === 'go' && task.q.plan && task.q.do?.shop &&
      (act === 'lunch_local' || act === 'errand_shop') && !harsh && energy >= 60 &&
      c.n?.age >= 16 && c.n.age < 60 && route?.pavement && (st.walkMul || 1) <= 1;
    if (!errand || !route?.canRun) clear = 0;
    if (!(exercise || rush || errand) || c.sleeping || !route?.canRun || route.remaining < 5 ||
        st.bike || st.onGround === false || weather === 'snow' || g.weather?.icy || (g.weather?.snowCover ?? 0) >= 1 || (st.pos?.y ?? -1) >= (g.weather?.snowLine?.() ?? 9e3) || exercise && wet || energy < 25 ||
        effort >= 6 + energy * .18) return change(false);
    // 눈 오는 날, 언 길(weather.icy), 3 cm 넘게 쌓인 눈길(snowCover 1)에서는 뛰지 않는다(거리 시민 streetPace와 같은 기준)
    //   겨울 높은 산 눈 덮인 높이(weather.snowLine, 평년 추정) 위 산길도
    // 1초 앞의 보행 통로를 살핀다. 뒤쪽 사람이나 다른 층의 사람 때문에 속도를 바꾸지 않는다.
    const fx = -Math.sin(st.camYaw), fz = -Math.cos(st.camYaw);
    const crowd = g.npc?.crowd;
    if (crowded(actors, c, fx, fz) || crowd && crowded(crowd, c, fx, fz)) { clear = 0; return change(false); }
    if (errand) {
      if (burst === task) return change(running && held < 6 && route.remaining > 12);
      clear += dt;
      if (clear < 2 || held < 1.5 || effort > 2 || route.remaining < 85) return change(false);
      burst = task;
      clear = 0;
      return change(true);
    }
    const walk = route.remaining / (1.4 * (st.walkMul || 1));
    const slack = (c.b[1] - c.h) * hourSeconds(secondsPerHour) - walk;
    const limit = harsh ? -8 : 4;
    if (running) return change(held < 3 || (energy >= (harsh ? 40 : 30) && (exercise || slack < limit + 14)));
    return change(held >= 1.5 && route.remaining >= 17 && effort < 3 + energy * .09 &&
      energy >= (harsh ? 55 : 40) && (exercise || slack < limit));
  };
}

export async function createWill({ g, n, ci, b5 = [0, 0, 0, 0, 0], active = () => [], affinity, secondsPerHour = 3600 }) {
  const [O, C, E, , N] = b5, uuid = n.uuid, seen = new Map(); // 오늘 들른 가게 (x,z 키 -> 게임 시각)
  let cur = null, lastH = -1, lastDay, scale = secondsPerHour, hoursPerMetre;
  const kc = new Map(), previous = new Map(); // 오늘 간 가게 종류 횟수와 업종별 마지막 주문
  const resetToday = h => {
    const day = gameDay();
    if (lastDay !== day || h < lastH - 12) { seen.clear(); kc.clear(); }
    lastDay = day; lastH = h;
  };
  const aff = k => (jit(uuid, 'k' + k) - .5) * .5 + (k === 'kara' || k === 'pc' ? .2 * E : 0) + (k === 'book' || k === 'cinema' || k === 'photo' ? .2 * O : 0) + (k === 'conv' ? .1 * N : 0);
  // 다음 월급날(lib/kr-holidays.js payDay: 25일, 쉬는 날이면 그 전 평일)까지 남은 날 (한국 날짜). 하루 몫 = 지갑 / 남은 날
  // 보도 우회(추정 15%)를 반영하고 입구 반경은 걷는 거리에서 뺀다.
  const speed = () => g.st?.bike ? 6.5 : 1.4 * (g.st?.walkMul || 1);
  const walkH = (d, r = 4.5) => max(0, d - r) * 1.15 * hoursPerMetre;
  const blocked = new Map();
  const unavailable = key => (blocked.get(key) || 0) > performance.now();
  const failed = q => {
    blocked.set(goalKey(q), performance.now() + 30000);
    if (blocked.size > 64) blocked.delete(blocked.keys().next().value);
    cur = null;
  };
  const STAYH = { food: .6, noodle: .5, meat: .9, chicken: .8, burger: .4, snack: .35, bakery: .25, conv: .15, cafe: .5, kara: 1.2, pc: 1.2, cinema: 2, book: .6, photo: .4, bath: 1, flower: .2 };
  // 장보기는 빵집과 같은 15분으로 추정한다. 식재료는 점심 한 끼로 세지 않는다.
  for (const k of groceries) STAYH[k] = STAYH.bakery;
  const visitHours = (k, d) => walkH(d) + STAYH[k] + walkH(d, 18);
  const mayReturn = (key, h) => !unavailable('shop:' + key) && (!seen.has(key) || h - seen.get(key) >= .5);
  // 간판으로 가게 찾기 (wish.js와 같은 규칙: 1층 간판만, 간판 이름으로 종류를 나눈다)
  // 간판 글씨는 가까운 청크에만 만들어지므로, 청크의 가게 목록(streamer.shopsAt: 간판과 같은 실제 가게 자료)도 미리 받아 둔다.
  //   목록에는 층 높이가 없어 위층 가게도 들어 있다: 그 건물 입구까지 가는 것으로 친다 (단순화)
  const raw = shopTiles(g, 64), labels = new WeakMap(), CS = 500, CELL = 64;
  // 후보가 될 수 있는 청크만 처음 살필 때 64m 칸으로 나눈다. 이름과 영업시간은 가까운 칸부터 확인한다.
  function cells(rows) {
    const byCell = new Map();
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]; if (!row) continue;
      const x = Math.floor(row[0] / CELL) * CELL, z = Math.floor(row[1] / CELL) * CELL, id = x + ',' + z;
      if (!byCell.has(id)) byCell.set(id, { x, z, ids: [] });
      byCell.get(id).ids.push(i);
    }
    return [...byCell.values()];
  }
  function nearby(p, tb) {
    // 가장 빠른 편의점(.15시간)도 왕복할 수 없는 거리는 뺀다. 2.3 = 보도 우회 1.15 x 왕복.
    const R = min(650, 18 + max(0, tb - STAYH.conv) / hoursPerMetre / 2.3);
    const bands = Array.from({ length: 1 + Math.floor(R / CELL) }, () => ({ shops: [], tiles: [], parts: [] }));
    const range = (x, z, span) => {
      const d = hypot(max(0, x - p.x, p.x - x - span), max(0, z - p.z, p.z - z - span));
      return d > R ? -1 : Math.floor(d / CELL);
    };
    let seq = 0;
    const had = new Set(), upper = new Map();
    function add(row, sign, rank) {
      const x = row[0], z = row[1], dx = x - p.x, dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      // 같은 상호의 원래 점은 간판을 붙인 외벽에서 16m 안일 수 있다.
      // 위층 간판은 실내로 직접 들어갈 수 있지만 노상 자동 주문은 받지 않는다.
      if (sign && row[7] > 1) {
        if (d2 <= (R+16)**2) {
          const key = row[3], list = upper.get(key);
          if (list) list.push(row); else upper.set(key,[row]);
        }
        return;
      }
      if (d2 > R * R) return;
      const name = row[sign ? 3 : 4], cat = row[sign ? 4 : 3];
      if (typeof name !== 'string') return;
      if (!sign && upper.get(name)?.some(s => (x-s[0])**2+(z-s[1])**2 <= 256)) return;
      const key = name + (x >> 3) + ',' + (z >> 3);
      if (had.has(key)) return;
      had.add(key);
      const d = hypot(dx, dz);
      bands[Math.floor(d / CELL)].shops.push({ row, sign, rank, x, z, d, name, cat });
    }
    for (const grp of g.streamer?.root?.children || []) for (const o of grp.children) for (const sg of o.userData.signInfo || []) add(sg, true, seq++);
    for (let tx = Math.floor((p.x - R) / CS); tx <= Math.floor((p.x + R) / CS); tx++) {
      for (let tz = Math.floor((p.z - R) / CS); tz <= Math.floor((p.z + R) / CS); tz++) {
        // 청크 결정 후 좌표를 반올림하므로 경계를 1m 늘린다.
        const i = range(tx * CS - 1, tz * CS - 1, CS + 2);
        if (i < 0) continue;
        const chunk = raw(tx, tz);
        if (!chunk.rows?.length) continue;
        bands[i].tiles.push({ chunk, seq });
        seq += chunk.rows.length;
      }
    }
    function expand(i) {
      const band = bands[i];
      for (const { chunk, seq } of band.tiles) {
        const grid = chunk.grid ||= cells(chunk.rows);
        for (const { x, z, ids } of grid) {
          const j = range(x, z, CELL);
          if (j >= 0) bands[max(i, j)].parts.push({ rows: chunk.rows, ids, seq });
        }
      }
      for (const { rows, ids, seq } of band.parts) for (const id of ids) add(rows[id], false, seq + id);
      band.tiles.length = band.parts.length = 0;
      return band.shops;
    }
    return { length: bands.length, expand };
  }
  function classify(s, p) {
    const { row, x, z, name, cat } = s;
    if (s.sign && row[2] - (g.heightAt?.(x, z) ?? p.y) > 7) return s.k = 'info';
    let label = labels.get(row);
    if (!label || label.name !== name || label.cat !== cat) {
      let hit = ci.re.find(([, re]) => !re || re.test(name));
      if (cat === 0 && ci.notFood?.includes(hit?.[0])) hit = ci.re.at(-1);
      const k = hit && (hit[1] || cat === 0 ? hit[0] : 'info');
      const board = mealBoard(ci, k, name);
      // 끼니에는 디저트와 업종이 불분명한 가게보다 식사 메뉴가 보이는 집을 조금 더 선호한다.
      const unsure = k === 'food' && board && board === ci.board.food && !/식당|밥상|밥집|백반|정식|한식|비빔밥|찌개/.test(name);
      const penalty = /와플|핫도그/.test(name) ? .3 : unsure ? .14 : 0;
      label = { name, cat, k, icon: hit?.[2] || '🏬', board, penalty, taste: jit(uuid, name) * .6 };
      labels.set(row, label);
    }
    s.k = label.k || 'info'; s.icon = label.icon; s.label = label;
    return s.k;
  }
  // 청소년보호법 (만 19세 미만, city-interact.json minor): 술집은 안 가고, PC방, 노래방은 22시부터 9시까지 못 들어간다 (가게 카드와 같은 규칙)
  const young = +n.age >= 0 && +n.age < 19, MN = ci?.minor || { nightKinds: ['pc', 'kara'], night: [22, 9] };
  const barred = (k, t) => young && (k === 'pub' || MN.nightKinds?.includes(k) && ((t %= 24) >= MN.night[0] || t < MN.night[1]));
  const hoursKey = s => s.sign && s.row ? signClockId(s.row) : shopClockId(s);
  const openAt = (k, h, id) => !barred(k, h) && isOpenAt(k, h, ci, undefined, id);
  const open = (s, h) => openAt(s.k, h, hoursKey(s));
  function canVisit(s, h) {
    const id = hoursKey(s);
    if (!openAt(s.k, h, id)) return false;
    const now = gameNow();
    const arrival = h + walkH(s.d), finish = arrival + STAYH[s.k] - 1e-6;
    const ok = t => !barred(s.k, t) && isOpenAt(s.k, t % 24, ci, now + Math.floor(t / 24) * 864e5, id);
    return ok(arrival) && ok(finish);
  }
  // 가게 카드의 대표 메뉴, 시도별 물가, 나이와 요일, 시각에 따른 영화 관람료. 날씨와 단골 취향은 추정이다.
  function priceOf(k, fx, { won = Infinity, h = 12, day = Infinity, ratio = 1, rain } = {}, board = ci?.board?.[k]) {
    const meal = ci?.meal?.[k];
    const menu = board || ci?.menu?.[k] || (meal ? [[...meal, 'eat']] : []);
    const shopping = !fx && groceries.includes(k);
    const want = fx || (shopping && 'eat') || ACTION[k] || (board || meal ? 'eat' : menu[0]?.[2]), local = board || ci?.svcRegion?.kinds?.includes(k);
    const wx = g.weather, t = wx?.feelsC ?? wx?.liveData?.tempC;
    const hotMeal = rain || wx?.mode === 'rain' || wx?.mode === 'snow' || t < 8;
    let best = null, score = -Infinity;
    for (const [name, base, action] of menu) {
      const effect = board ? 'eat' : action;
      if (effect !== want || ci.season?.[name] || want === 'eat' && !shopping && !isMeal(k,name)) continue;
      let price = base;
      if (k === 'cinema') price = cinemaWon(name, { age: n.age, h }) ?? base;
      if (local) price = mealPrice(price, ratio);
      if (!(price >= 0 && price <= won)) continue;
      const comfort = hotMeal && /라면|찌개|칼국수|수제비|어묵|만둣국|국밥|라멘|우동|쌀국수|짬뽕/.test(name) || !hotMeal && t >= 28 && /냉면|쫄면/.test(name);
      const sc = jit(uuid, name) + (comfort ? 1 : 0) - price / max(4000, day * .5) - (previous.get(k) === name ? 1.5 : 0);
      if (sc > score) { score = sc; best = [name, price, effect]; }
    }
    return best;
  }
  // 백반 값이 없어도 만두는 살 수 있다. 거리 탐색 상한에는 업종 안에서 가장 싼 전문 메뉴까지 반영한다.
  const floor = {};
  for (const k of Object.keys(ci?.board || {})) if (Array.isArray(ci.specialties?.[k])) {
    for (const group of ci.specialties[k]) for (const [, price] of group.items) floor[k] = min(floor[k] ?? Infinity, price);
  }
  // 같은 순간 동네 간판은 한 번씩, 주문은 서로 다른 메뉴판마다 한 번씩만 살핀다.
  function pickShop(m, F, meal) {
    const { day, h, tb, p, area } = m;
    const base = new Map(), fresh = .25 * (1 + O * .5);
    const cost = max(0, .45 + .12 * C) / max(4000, day * .5);
    const order = (k, board) => {
      const key = board || k;
      if (!m.orders.has(key)) m.orders.set(key, priceOf(k, F.fx, m, board));
      return m.orders.get(key);
    };
    let best, item, bs = -Infinity, upper = -Infinity;
    for (const k of F.kinds) {
      if (STAYH[k] > tb) continue;
      const price = min(order(k, ci.board?.[k])?.[1] ?? Infinity, floor[k] == null ? Infinity : mealPrice(floor[k], m.ratio));
      if (price > m.won) continue;
      const value = aff(k)
        - (kc.get(k) || 0) * .3 * (1 + .4 * O)
        - (meal && (k === 'conv' || k === 'snack') && day > 9000 ? .35 : 0);
      base.set(k, value);
      upper = max(upper, value - price * cost + max(fresh, -.8) + .6);
    }
    if (!base.size) return null;
    const target = cur?.do?.shop;
    const keep = target && base.has(target.k) ? hypot(target.x - p.x, target.z - p.z) : -1;
    const tests = ci.re.filter(([k, re]) => re && base.has(k));
    // 바깥 가게에 취향 최대점(.6)과 첫 방문 점수를 다 줘도 이길 수 없으면 멈춘다.
    // 걷고 있는 목적지까지는 꼭 살핀다. 동점은 원래 간판 순서로 정한다.
    search: for (let i = 0; i < area.length; i++) {
      if (i * CELL > keep && upper - i * CELL / 140 < bs) break;
      for (const s of area.expand(i)) {
        if (target?.name !== s.name && upper - s.d / 140 < bs) continue;
        if (!s.k) {
          if (!(s.cat === 0 && base.has('food')) && !tests.some(([, re]) => re.test(s.name))) continue;
          classify(s, p);
        }
        const k = s.k; if (!base.has(k)) continue;
        const need = visitHours(k, s.d);
        if (need > tb) continue;
        const key = pointKey(s.x, s.z), last = seen.get(key);
        if (!mayReturn(key, h)) continue;
        if (k === 'photo' && subKind(k, ci, s.name) === 'studio') continue;
        const pr = order(k, s.label.board); if (!pr) continue;
        const pinned = target?.key === key && target.name === s.name && target.k === k;
        const sc = base.get(k) - pr[1] * cost - s.d / 140 + (last == null ? fresh : -.8) + s.label.taste
          - (need > tb * .7 ? .3 : 0) - (meal ? s.label.penalty : 0);
        if (!pinned && (sc < bs || sc === bs && s.rank > best.rank)) continue;
        if (!(s.allowed ??= canVisit(s, h))) continue;
        best = s; bs = sc; item = pr;
        if (pinned) break search;
      }
    }
    if (!best) return null;
    const { x, z, d, k, name, icon } = best;
    const s = best.sign && best.row;
    const shop = { x, z, d, k, name, icon, clockId: hoursKey(best), key: pointKey(x, z), item };
    if (s && Math.abs(hypot(s[5],s[6])-1)<.01) shop.front = {x:s[5],z:s[6],y:s[2]};
    return shop;
  }
  const talked = new Map(); // 방금 이야기한 사람은 10분 동안 다시 고르지 않는다
  function citizen(p) {
    let best = null, score = Infinity;
    const now = performance.now();
    for (const a of active() || []) {
      const id = a?.npc?.uuid;
      if (!id || id === uuid || a.ab || unavailable('talk:' + id) || +a.npc.age < 14 || now - (talked.get(id) ?? -1e9) < 6e5) continue;
      const d = hypot(a.x - p.x, a.z - p.z);
      // 비슷한 거리에서만 친한 사람을 먼저 고른다. 실제 대화 가능 거리는 active 쪽에서 거른다.
      const cost = d - min(.65, max(0, affinity?.get(id) || 0) * 4);
      if (d < 70 && cost < score) { score = cost; best = a; }
    }
    return best;
  }

  /**
   * 할 일 고르기. c: npc-ui lifeStep 문맥 { b(계획 행), an(앵커), tx, tz, d, h, done }, s: { need{}, won, home:{x,z}|null, p:{x,z} }
   * 돌려줌: { k(종류), u(점수), why(이유 문구 키), t:{x,z,r}, do(도착 뒤 할 일) } 또는 null
   */
  function choose(c, s) {
    scale = hourSeconds(secondsPerHour); // 후보 가게마다 시간을 다시 묻지 않는다.
    // lifeHour uses distance on foot and elapsed time while staying in the shop.
    hoursPerMetre = c.travel === 'walk' && onlineHour() == null ? walkHours(1) : 1 / speed() / scale;
    const { b, h } = c, p = s.p, act = b[2], obA = OBLIG.test(act), ob = obA && !c.done, late = max(0, min(1, (h - b[0]) / max(.25, b[1] - b[0]))), cand = [];
    resetToday(h);
    if (c.sleeping) {
      const sleep = { k: 'stay', u: 1, why: 'stay', t: { x: c.tx, z: c.tz, r: 25 }, do: { stay: 1 }, plan: 1 };
      return unavailable(goalKey(sleep)) ? null : sleep;
    }
    // 다음 의무(출근, 일)까지 남은 시간: 그 안에 다녀올 수 있는 곳만 (지금 의무 중이면 의무가 끝날 때까지는 따지지 않는다)
    let tb = Infinity;
    if (!obA) for (const r of c.n?.plan || []) { const dh = (r[0] - h + 24) % 24; if (OBLIG.test(r[2]) && dh > 0 && dh < tb) tb = dh; }
    // 일과를 마친 뒤 같은 끼니를 다시 사지 않는다. 다음 의무 전에는 대화, 산책 시간도 남겨야 한다.
    const free = min(tb, b[1] - h);
    let market, lastFor, lastMeal, lastPick, guaranteed = -Infinity, gs = null;
    const mk = () => {
      if (!market) {
        const O = g.traffic?.regional && g.manifest?.origin;
        const sido = O && g.streamer?.korea?.detectRegion?.(O.lat - p.z / O.kz, O.lon + p.x / O.kx)?.sido;
        market = { p, orders: new Map(), day: s.won / daysToPay(), won: s.won, h, tb: free, rain: c.rain, ratio: MEAL_BY[sido] ?? 1 };
      }
      return market;
    };
    // 15차 비평: '일과 따라가기'가 HUD 목표와 다른 가게로 걸어갔다 (390초 동안 936 -> 1,000 m).
    //   HUD가 보이는 목표 가게(npc-ui.js goalFor, life-goal.js)가 있으면 그 가게로 간다. 값을 못 내면 평소처럼 고른다
    const goalShop = F => {
      const a = c.an;
      if (!a?.shop || !ci || !Number.isFinite(s.won) || s.won < 0) return null;
      const x = a.sx ?? c.tx, z = a.sz ?? c.tz, k = a.shop, name = a.label, m = mk();
      // HUD 목표도 같은 상점이다. 휴무, 도착과 마감, 복귀 시간, 실패한 길과 최근 구매를 다시 확인한다.
      const d = hypot(x - p.x, z - p.z), key = pointKey(x, z);
      if (!F.kinds.includes(k) || !(visitHours(k, d) <= free) || !mayReturn(key, h) ||
          !canVisit({ x, z, d, k, name, clockId: a.clockId }, h)) return null;
      const item = priceOf(k, F.fx, m, mealBoard(ci, k, name) || ci.board?.[k]);
      if (!item?.[2]) return null;
      const shop = { x, z, d, k, name, clockId: a.clockId, icon: ci.re.find(([kk]) => kk === k)?.[2] || '🏬', key, item };
      const f = a.front; if (f && Math.abs(hypot(f.x, f.z) - 1) < .01) shop.front = f;
      return shop;
    };
    const pick = (F, meal) => {
      if (!ci || !Number.isFinite(s.won) || s.won < 0 || free < STAYH.conv) return null;
      mk().area ||= nearby(p, free);
      // 점심 계획을 따를 때와 허기를 달랠 때 같은 조건이면 동네를 다시 찾지 않는다.
      if (lastFor === F && lastMeal === meal) return lastPick;
      lastFor = F; lastMeal = meal;
      return lastPick = pickShop(market, F, meal);
    };
    // 1) 계획: 성실할수록 지키고, 시간이 지날수록 급하다. 의무(일, 출근)는 더 무겁다
    const homeFood = homeMealSlot(b);
    const pd = homeFood ? PLAN_DO.home_rest : PLAN_DO[act] || { stay: 1 };
    if (!c.done) {
      const u = (ob ? .78 : .5) * (1 + .15 * C) + .25 * late;
      // 점심, 커피, 장보기는 앵커 자체가 아니라 그 근처에서 문 연 가게를 골라 간다
      //   (지금 있는 곳 둘레에서 찾는다: 점심 먹으러 멀리 있는 일터 동네까지 지하철을 타지 않는다)
      const F = pd.need ? FOR[pd.need] : pd.kinds ? { kinds: pd.kinds, fx: pd.fx } : null;
      gs = F && goalShop(F);
      const sh = gs || F && pick(F, act === 'lunch_local');
      const peer = pd.talk && citizen(p), ag = pd.talk && c.an?.talk && c.an.ag;
      if (peer) cand.push({ k: 'plan', u, why: 'plan', t: { ag: peer, get x() { return peer.x; }, get z() { return peer.z; }, r: 2.2 }, do: { talk: peer }, plan: 1 });
      // 수다: HUD가 가리키는 사람에게 걸어가거나(곁에 가면 위의 대화로), 사람이 없으면 HUD의 '사람을 만날 곳'(카페)에서 기다린다
      else if (ag) cand.push({ k: 'plan', u: u + .3, why: 'plan', t: { x: ag.x, z: ag.z, r: 2 }, do: { meet: ag.npc?.uuid, stay: 1 }, plan: 1 });
      else if (pd.talk && c.an?.shop) cand.push({ k: 'plan', u: u + .3, why: 'plan', t: { x: c.tx, z: c.tz, r: 6 }, do: { stay: 1 }, plan: 1 });
      else if (sh) {
        guaranteed = u + (gs ? .3 : 0);
        cand.push({ k: 'plan', u: u + (gs ? .3 : 0), why: 'plan', t: { x: sh.x, z: sh.z, r: 4.5 }, do: { shop: sh, fin: 1 }, plan: 1 });
      }
      else if (!pd.talk && !F) cand.push({ k: 'plan', u, why: ob ? 'oblig' : 'plan', t: { x: c.tx, z: c.tz, r: 18 }, do: pd, plan: 1 });
    }
    // 2) 욕구: 모자랄수록 급해진다 (제곱). 의무 시간에는 아주 급할 때만
    for (const k of NEEDS) {
      const v = s.need?.[k]; if (v == null) continue;
      // 집밥은 이 판단 직후 도착 처리로 먹는다. 같은 칸에 허기를 이유로 가게 주문까지 시작하지 않는다.
      if (k === 'hun' && homeFood && (c.done || c.d <= (c.an?.r || 45))) continue;
      if (c.done && pd.need === k && v >= 15 || gs && pd.need === k) continue; // HUD 목표 가게가 같은 욕구를 채운다
      const x = (100 - v) / 100, w = k === 'hun' ? 1 : k === 'ene' ? .8 : k === 'soc' ? .6 * (1 + .3 * E - .1 * N) : k === 'fun' ? .55 * (1 + .25 * O) : .5;
      let u = w * x * x * 1.6 + (k === 'hun' && !c.done && act === 'lunch_local' ? .3 : 0);
      if (obA && v > 15) u *= .4; // 일하는 시간에는 아주 급할 때만 자리를 뜬다
      else if (act === 'home_rest' && c.done && v > 15 && k !== 'hyg' && k !== 'ene') u *= .4; // 16차: 집에서 쉬는 칸도 급할 때만 집을 나선다 (씻기, 쉬기는 집 안)
      if (u < .12) continue;
      if (k === 'soc') { const a = citizen(p); if (a) cand.push({ k, u, why: k, t: { ag: a, get x() { return a.x; }, get z() { return a.z; }, r: 2.2 }, do: { talk: a } }); continue; }
      if (k === 'hyg' || (k === 'ene' && N > .3)) { const hm = s.home; if (hm && hypot(hm.x - p.x, hm.z - p.z) < 400) { cand.push({ k, u: u * (k === 'ene' ? 1 : 1.05), why: k + 'H', t: { x: hm.x, z: hm.z, r: 12 }, do: { fx: k === 'hyg' ? 'wash' : 'heal', home: 1 } }); continue; } }
      // 이미 가능한 선택을 관성(.15)을 받아도 앞설 수 없는 욕구에는 동네를 다시 살피지 않는다.
      const F = FOR[k]; if (!F || u + .15 < guaranteed) continue;
      const sh = pick(F, k === 'hun' && (h >= 11 && h < 14 || h >= 17.5 && h < 20.5));
      if (sh) {
        const score = u - sh.d / 2000;
        guaranteed = max(guaranteed, score);
        cand.push({ k, u: score, why: k, t: { x: sh.x, z: sh.z, r: 4.5 }, do: { shop: sh } });
      }
      else if (k === 'fun' && act !== 'home_rest') cand.push({ k, u: u * .7, why: 'funW', t: null, do: { stroll: 1 } });
    }
    // 3) 둘러보기: 마음이 열린 사람일수록, 심심할수록. 4) 머무르기: 계획한 곳에 와 있으면 그 일을 한다
    // 16차 비평: 집에서 쉬는 칸에 둘러보기로 집을 떠났다 (Follow 중 26 m). 쉬는 칸에는 둘러보기, 심심풀이 산책을 넣지 않는다
    if (!obA && tb >= .5 && act !== 'home_rest') cand.push({ k: 'explore', u: .16 + .08 * O + .12 * (1 - (s.need?.fun ?? 70) / 100) + jit(uuid, 'x' + (h | 0)) * .06, why: 'explore', t: null, do: { stroll: 1, far: 1 } });
    if (c.done) cand.push({ k: 'stay', u: (obA ? .75 : .34) + .1 * C - .05 * O, why: 'stay', t: { x: c.tx, z: c.tz, r: OUTDOOR.test(act) ? 110 : 25 }, do: { stay: 1 } });
    // 같은 종류가 아니라 같은 목적지에만 관성을 준다. 이미 도착이 불가능하면 다른 후보를 고른다.
    let best = null;
    for (const q of cand) {
      const key = goalKey(q);
      if (unavailable(key)) continue;
      if (q.do.talk || q.do.home && q.do.fx) {
        const d = hypot(q.t.x - p.x, q.t.z - p.z);
        // 대화와 집에서의 행동은 실제 초로 진행된다. 시계가 바뀌어도 최대 소요 시간을 확보한다.
        if (walkH(d, q.t.r) + (q.do.talk ? 30 : 15) / scale + walkH(d, 18) > free + 1e-9) continue;
      }
      if (q.do.stroll && tb < .5) continue;
      if (cur && key === goalKey(cur)) q.u += .15;
      // 식사 계획과 배고픔 해소가 같은 방문이면 한 번의 결제로 둘 다 끝난다.
      if (!c.done && ((q.do.shop && (q.k === (homeFood ? 'hun' : pd.need) || pd.kinds?.includes(q.do.shop.k))) || (pd.talk && q.do.talk))) q.plan = 1;
      if (!best || q.u > best.u) best = q;
    }
    return best;
  }
  return {
    choose, failed, pace: createPace(g, secondsPerHour),
    open,
    visitSeconds: k => STAYH[k] * hourSeconds(secondsPerHour),
    same: (a, b) => goalKey(a) === goalKey(b) && a.do?.shop?.name === b.do?.shop?.name,
    set cur(q) { cur = q; }, get cur() { return cur; },
    seen: (key, h, k, item) => { resetToday(h); seen.set(key, h); if (k) kc.set(k, (kc.get(k) || 0) + 1); if (item) previous.set(k, item[0]); },
    talked: u => u && talked.set(u, performance.now()),
    priceOf,
  };
}

// Daytime shop-front clutter on Seoul pavements: the untidy layer that makes a shopping street look used. In front of real shops
//   (streamer.shopsAt, the same POIs as the shop signs):
//   - standing A-frame boards (입간판): a café chalkboard, a lunch menu, a pub board, a sale board, a salon price list, a phone shop
//     board, a property office board or a plain OPEN board, picked from the shop's name and category. Out during opening hours.
//   - parcel boxes (택배 상자) stacked by the door of shops in the working day.
//   - plastic drink crates stacked by restaurants.
//   - shared electric scooters (공유 킥보드) left near the kerb, a few of them knocked over.
//   Which shop has what, the rates, the hours, the menus and prices are estimates (hash per shop), not survey data. All text is made up
//   and generic: no brand, logo or phone number; scooters and crates carry no operator or maker mark.
//   - rubbish bags: the white printed bag every district sells for general waste, a clear bag of recycling, a small yellow food waste bag
//     (Gangdong-gu lists general bags white up to 75 L, food bags yellow, 10 L and less for homes:
//     https://gangdong.go.kr/web/newportal/contents/gdp_005_004_010_002). Print layout and ink are estimates, no district name.
//   Where: the pavement point nearest the shop (collider sidewalk, outside buildings) and, for boards and scooters, a step further toward
//   the road. Solid, and they fall over or slide when somebody walks or drives into them: interact/knock.js.
//   Drawing: one multi-draw call (+1 within R m, R_LOW on phone low tier). Each thing draws only the triangles of its own shape, and
//   only while the camera or the sun's shadow box can see it (prop-levels.js). The colour carries (part, tint, board design). One
//   1024 x 1024 board atlas.
//   Delivery motorbikes are the parked scooter model the shop fronts and riders use, in one more mesh with its three levels of detail.
//   The things of households in villa lanes (bags at gates in the evening, pots, a bicycle) are drawn here too: house-goods.js.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js), it follows the player and the game clock by itself.
import { restCanvas } from '../lib/canvas-rest.js';
import { sendInStrips } from '../lib/strip-upload.js';
import { bikeKey, dressScooter, scooterStub, sharedPaint, takenBikes } from '../props/parked-scooter.js';
import { wearProp } from '../app-ext/prop-wear.js';
import { streetLit } from '../app-ext/prop-wear.js';
import { keepClear } from '../app-ext/keep-clear.js';
import { createLevelPage } from '../app-ext/prop-levels.js';
import { LAST, allAtOnce, createHouseGoods, goodsSteps, R as HOME } from './house-goods.js';
import { districtIndex } from './ground-boxes.js';
import { keyOf, THINGS } from '../interact/knock.js';
const R = 170, R_LOW = 90, MAX = 1400, PARTS = 8;
const forceLow = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
export const PART = { board: 0, parcels: 1, crates: 2, scooter: 3, bags: 4, moto: 5, xbanner: 6, standpipe: 7, lightbox: 8 };
// Delivery motorbikes: paint by tint (white, dark red, black, blue; no fleet or brand livery), and room beside each other. They stand
// across the pavement, 1.05 m from the kerb to the middle, so that both wheels are on it.
const OUT = 1.5; // metres from the wall: shops keep their boards and boxes by the door (estimate)
const MOTO = { max: 160, paint: [[.7, .68, .64], [.36, .03, .02], [.035, .035, .04], [.025, .07, .2]], beside: .85 };
// Boards, banners, parcels, crates, light boxes and bags: half their size, kept off subway stairs and guide strips (keep-clear.js).
const LOOSE = { 0: .3, 1: .35, 2: .3, 4: .45, 6: .25, 8: .25 };
export const BANNERS = 5;
export const DESIGNS = 8;

export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// board design from the shop name and category (0 food, 1 shop, other trades): 0 café chalkboard, 1 lunch menu, 2 pub, 3 sale,
//   4 salon, 5 phone shop, 6 property office, 7 OPEN
export function designOf(cat, name = '', r = 0) {
  const n = String(name);
  if (/카페|커피|coffee|cafe|베이커리|제과|빵|디저트/i.test(n)) return 0;
  if (/치킨|호프|맥주|포차|주점|이자카야|펍|pub|bar\b/i.test(n)) return 2;
  if (/미용|헤어|hair|네일|nail|살롱/i.test(n)) return 4;
  if (/부동산|공인중개|중개/.test(n)) return 6;
  if (/폰|모바일|텔레콤|통신|mobile/i.test(n)) return 5;
  if (cat === 0) return r < .7 ? 1 : 7;
  if (cat === 1) return r < .5 ? 3 : 7;
  return 7;
}

// what stands by one boulevard tree at hour h, where no shop point covers the pavement (shop data misses many ground floors):
//   [part, along, out, yaw, tint, design, tipped, from] with along on the kerb line and out from the tree toward the wall (from 3)
//   or the kerb (from 1); shares are estimates
export function treeClutterOf(seed, h) {
  const r = k => hash(seed, 700 + k), out = [], night = h >= 19 || h < 7, day = h >= 9.5 && h < 21;
  // Allow the .47 m front of the heap the same kerb space as a shop's bags.
  if (r(1) < (night ? .3 : .14)) out.push([PART.bags, (r(2) - .5) * 1.6, -.55, (r(3) - .5) * .6, Math.floor(r(4) * 4), 0, 0, 1]);
  if (h >= 8 && h < 23 && r(5) < .2) out.push([PART.moto, 2.2 + r(6) * 2, -1.05, Math.PI / 2 + (r(7) - .5) * .3, Math.floor(r(8) * 4), 0, 0, 1]);
  if (day && r(9) < .15) out.push([PART.xbanner, (r(10) - .5) * 4, -.5, (r(11) - .5) * .4, 0, Math.floor(r(12) * BANNERS), 0, 3]);
  if (r(13) < .35) out.push([PART.standpipe, (r(14) - .5) * 6, 0, 0, 0, 0, 0, 2]);
  return out;
}

// busy shop frontage (3+ shop points within 50 m): slots every 3 m along the wall line near an anchor, each with at most one item,
//   [part, slot, out from the wall, yaw, tint, design, 0, 4]; about 1.7 items per 9 slots by day (shares are estimates)
export const FRONT_SLOTS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
export function frontageOf(seed, h) {
  const out = [], night = h >= 19 || h < 7, day = h >= 9.5 && h < 21.5, eve = h >= 10.5 && h < 24.5;
  for (const k of FRONT_SLOTS) {
    const r = j => hash(seed, 900 + k * 13 + j), q = r(0);
    let it = null;
    if (eve && q < .07) it = [PART.lightbox, .55, (r(1) - .5) * .3, 0, Math.floor(r(2) * DESIGNS)];
    else if (day && q < .12) it = [PART.board, .7, Math.PI / 2 + (r(1) - .5) * .4, 0, Math.floor(r(2) * DESIGNS)];
    else if (day && q < .16) it = [PART.xbanner, .45, (r(1) - .5) * .4, 0, Math.floor(r(2) * BANNERS)];
    else if (q < (night ? .26 : .19)) it = [PART.bags, .45, (r(1) - .5) * .8, Math.floor(r(2) * 4), 0];
    else if (h >= 8 && h < 23 && q < .23) it = [PART.moto, 1.1, Math.PI / 2 + (r(1) - .5) * .3, Math.floor(r(2) * 4), 0];
    else if (day && q < .25) it = [PART.parcels, .35, (r(1) - .5) * .5, 0, 0];
    else if (q < .27) it = [PART.crates, .3, (r(1) - .5) * .4, Math.floor(r(2) * 4), 0];
    else if (q < .31) it = [PART.standpipe, 0, 0, 0, 0];
    if (it) out.push([it[0], k, it[1], it[2], it[3], it[4], 0, 4]);
  }
  return out;
}

// X-banner design: 0 skin clinic, 1 academy, 2 gym, 3 new menu, 4 new arrivals
export function bannerOf(cat, name = '', r = 0) {
  const n = String(name);
  if (/피부|의원|클리닉|치과|한의원|병원/.test(n)) return 0;
  if (/학원|교습|수학|영어|아카데미/.test(n)) return 1;
  if (/헬스|피트니스|필라테스|요가|PT|짐\b/i.test(n)) return 2;
  if (cat === 0) return 3;
  return r < .5 ? 4 : 1;
}

// what stands in front of one shop at hour h (0..24): list of [part, dx, dz, yaw, tint, design, tipped]
//   local frame: z from the shop toward the road, x along the pavement
export function clutterOf(cat, name, seed, h) {
  const r = k => hash(seed, 300 + k), out = [];
  const food = cat === 0, d = designOf(cat, name, r(1));
  const pBoard = food ? .55 : cat === 1 ? .35 : .18, open = food ? h >= 10.5 && h < 23 : h >= 10 && h < 21.5;
  if (r(2) < pBoard && open) out.push([PART.board, (r(3) - .5) * 1.2, .6, r(4) < .7 ? Math.PI / 2 : 0, 0, d, 0]);
  if (!food && cat <= 2 && r(5) < .2 && h >= 9 && h < 17.5) out.push([PART.parcels, 1.1 + r(6) * .4, .3, (r(7) - .5) * .4, 0, 0, 0]);
  if (food && r(8) < .22 && (h >= 7 || h < 2)) out.push([PART.crates, -1.1 - r(9) * .4, .3, (r(10) - .5) * .3, Math.floor(r(11) * 4), 0, 0]);
  if (r(12) < .1) {
    const n = r(13) < .35 ? 2 : 1;
    for (let i = 0; i < n; i++) out.push([PART.scooter, (r(14) - .5) * 3 + i * .5, 2.6 + r(15) * .4, (r(16 + i) - .5) * 1.2, Math.floor(r(18 + i) * 4), 0, r(20 + i) < .12 ? 1 : 0]);
  }
  // items with kerb 1 measure dz back from the kerb, not out from the shop
  // rubbish bags (종량제 봉투) and flattened boxes put out at the kerb: shops set them out from evening for night collection, and a few
  //   commercial piles stand through the day (shares and hours are estimates)
  const night = h >= 19 || h < 7;
  if (r(30) < (night ? (food ? .45 : .3) : .08)) out.push([PART.bags, (r(31) - .5) * 2.4, .55, (r(32) - .5) * .6, Math.floor(r(33) * 4), 0, 0, 1]);
  // delivery motorbikes parked on the pavement by restaurants, more at meal times; along the kerb
  const meal = (h >= 11 && h < 14) || (h >= 17 && h < 22);
  if (food && open && r(34) < (meal ? .35 : .12)) {
    const n = r(35) < .3 ? 2 : 1;
    for (let i = 0; i < n; i++) out.push([PART.moto, (r(36) - .5) * 2 + i * .95, 1.05, Math.PI / 2 + (r(37 + i) - .5) * .35, Math.floor(r(39 + i) * 4), 0, 0, 1]);
  }
  // X-banner stands by the door of clinics, academies, gyms, shops and some restaurants
  if (r(41) < (food ? .15 : .3) && h >= 9.5 && h < 21) out.push([PART.xbanner, (r(42) < .5 ? -1 : 1) * (.9 + r(43) * .5), .45, (r(44) - .5) * .5, 0, bannerOf(cat, name, r(45)), 0]);
  // LED light-box standing sign (LED 입간판) by the door: square column on a water-filled base, lit after dark, most common at
  //   restaurants, pubs and salons; taken in at closing (share estimate)
  const late = food ? h >= 10.5 && h < 24.5 : h >= 9.5 && h < 22;
  if (late && r(48) < (food ? .38 : .22)) out.push([PART.lightbox, (r(49) < .5 ? -1 : 1) * (1.4 + r(50) * .6), .5, (r(51) - .5) * .3, 0, d, 0]);
  // fire brigade inlet (연결송수구) on the building wall at about one shop in four (roughly one per building, estimate)
  if (r(46) < .25) out.push([PART.standpipe, (r(47) - .5) * 2, 0, 0, 0, 0, 0, 2]);
  return out;
}

// a menu photo of a Korean dish seen from above in a w x w box: 0 kimchi stew in an earthen pot, 1 spicy stir-fried pork on a plate,
//   2 soybean paste stew in an earthen pot. Drawn, not photographed: shapes, broth gradients and pieces with highlights.
export function drawDish(g, k, x, y, w) {
  const R = (cx, cy, r, c0, c1) => { const gr = g.createRadialGradient(cx - r * .3, cy - r * .3, r * .1, cx, cy, r); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); };
  const rnd = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(7 + k * 101);
  g.save(); g.beginPath(); g.rect(x, y, w, w); g.clip();
  // wooden table
  g.fillStyle = '#6b4a2e'; g.fillRect(x, y, w, w); g.fillStyle = 'rgba(40,24,12,.35)'; for (let i = 0; i < 7; i++) g.fillRect(x, y + i * w / 7 + 3, w, 2);
  const cx = x + w / 2, cy = y + w / 2, r = w * .44;
  if (k === 1) {
    R(cx, cy, r, '#fbfaf6', '#cfcac0'); R(cx, cy, r * .8, '#f4f1ea', '#e2ddd2');
    // pork slices in red chili sauce with onion and green onion
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = rnd() * r * .62; g.save(); g.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d); g.rotate(rnd() * 3); g.fillStyle = ['#8f2a12', '#a8361a', '#7a2410'][i % 3]; g.fillRect(-8, -5, 16, 10); g.fillStyle = 'rgba(255,190,150,.35)'; g.fillRect(-6, -4, 7, 2); g.restore(); }
    for (let i = 0; i < 10; i++) { g.strokeStyle = 'rgba(245,235,215,.9)'; g.lineWidth = 2; g.beginPath(); const a = rnd() * 6.28, d = rnd() * r * .55; g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 6, rnd() * 3, rnd() * 3 + 2); g.stroke(); }
    for (let i = 0; i < 14; i++) { g.fillStyle = '#3f8f2a'; const a = rnd() * 6.28, d = rnd() * r * .6; g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 4, 3); }
    g.fillStyle = '#e9e0c8'; for (let i = 0; i < 20; i++) { const a = rnd() * 6.28, d = rnd() * r * .5; g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2, 2); }
  } else {
    // earthen pot (ttukbaegi): dark glazed rim, broth inside
    R(cx, cy, r, '#4a3426', '#1c120c'); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r * .93, 3.6, 4.6); g.stroke();
    R(cx, cy, r * .8, k === 0 ? '#e0522a' : '#b3802f', k === 0 ? '#9c2a12' : '#6e4a18');
    // tofu cubes, then kimchi or courgette and pepper, green onion, a sheen of oil
    for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, d = rnd() * r * .5; g.fillStyle = '#f2ead6'; g.fillRect(cx + Math.cos(a) * d - 7, cy + Math.sin(a) * d - 7, 14, 14); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(cx + Math.cos(a) * d - 7, cy + Math.sin(a) * d + 5, 14, 2); }
    for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = rnd() * r * .6; g.save(); g.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d); g.rotate(rnd() * 3); g.fillStyle = k === 0 ? '#c8401e' : '#9bbf5a'; g.fillRect(-9, -4, 18, 8); g.restore(); }
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 3 ? '#4a9a2e' : '#d8e8a8'; const a = rnd() * 6.28, d = rnd() * r * .65; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2.5, 0, 6.3); g.fill(); }
    g.fillStyle = 'rgba(255,220,160,.25)'; g.beginPath(); g.ellipse(cx - r * .25, cy - r * .3, r * .3, r * .1, -.5, 0, 6.3); g.fill();
  }
  g.restore();
}

// ---- X-banner row under the boards: BANNERS cells of 204 x 612 px, a 0.6 x 1.8 m poster each ----
export const ATLAS_H = 1024 + 612 + 128;
// ---- last row: the print of a rubbish bag, white and yellow, 256 x 128 px ----
export const BAG_Y = 1636;
function* bannerSteps(g) {
  const T = (s, px, wt, col, x, y, w = 190) => { g.fillStyle = col; g.font = `${wt} ${px}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, w); };
  for (let k = 0; k < BANNERS; k++) {
    yield;
    g.save(); g.translate(k * 204, 1024);
    const bg = ['#f7f3f5', '#0d3b7a', '#141414', '#fff6e8', '#ffffff'][k];
    g.fillStyle = bg; g.fillRect(0, 0, 204, 612);
    if (k === 0) {
      const gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, '#f3c6d3'); gr.addColorStop(1, '#f7f3f5'); g.fillStyle = gr; g.fillRect(0, 0, 204, 300);
      T('겨울 피부관리', 26, '800', '#8a2c4f', 102, 70); T('레이저 토닝', 34, '900', '#5a1730', 102, 130); T('이벤트', 44, '900', '#d63a6e', 102, 200);
      ['기미 잡티', '모공 탄력', '여드름 흉터'].forEach((a, i) => { g.fillStyle = '#ffffff'; g.fillRect(22, 252 + i * 58, 160, 46); g.fillStyle = '#d63a6e'; g.fillRect(22, 252 + i * 58, 6, 46); T(a, 25, '800', '#5a1730', 106, 276 + i * 58, 140); });
      T('진료시간', 22, '700', '#5a1730', 102, 470); T('평일 10:00 ~ 19:00', 20, '600', '#444', 102, 505); T('토 10:00 ~ 15:00', 20, '600', '#444', 102, 535);
    } else if (k === 1) {
      T('겨울방학', 34, '900', '#ffffff', 102, 70); T('특강', 64, '900', '#ffd23f', 102, 150);
      g.fillStyle = '#ffffff'; g.fillRect(16, 210, 172, 4);
      ['중등 수학', '고등 수학', '영어 내신', '소수정예'].forEach((a, i) => { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(20, 240 + i * 62, 164, 50); T(a, 28, '800', '#ffffff', 102, 265 + i * 62); });
      T('상담 환영', 30, '900', '#ffd23f', 102, 540);
    } else if (k === 2) {
      g.fillStyle = '#e8312a'; g.fillRect(0, 0, 204, 140); T('PT', 72, '900', '#ffffff', 102, 75);
      T('신규 오픈', 34, '900', '#ffffff', 102, 200); T('1:1 맞춤', 28, '800', '#e8312a', 102, 255);
      g.fillStyle = '#2b2b2b'; g.fillRect(40, 300, 124, 14); g.fillRect(30, 285, 16, 44); g.fillRect(158, 285, 16, 44);
      T('3개월 등록', 28, '800', '#ffffff', 102, 400); T('혜택', 40, '900', '#ffd23f', 102, 450); T('24시간 운영', 24, '700', '#bbbbbb', 102, 540);
    } else if (k === 3) {
      g.fillStyle = '#c0392b'; g.fillRect(0, 0, 204, 120); T('신메뉴', 52, '900', '#ffffff', 102, 62);
      drawDish(g, 1, 22, 140, 160);
      T('직화 제육 정식', 26, '900', '#3b2414', 102, 340); T('11,000원', 34, '900', '#c0392b', 102, 390);
      T('점심 11:00 ~ 15:00', 20, '700', '#5a4030', 102, 460); T('포장 가능', 24, '800', '#3b2414', 102, 520);
    } else {
      T('NEW', 60, '900', '#111111', 102, 90); T('신상품 입고', 30, '900', '#111111', 102, 160);
      g.fillStyle = '#e94e1b'; g.fillRect(0, 210, 204, 120); T('겨울 시즌', 30, '900', '#ffffff', 102, 250); T('최대 30%', 36, '900', '#ffffff', 102, 300);
      T('매장에서 확인하세요', 20, '700', '#333333', 102, 420);
    }
    const gr = g.createLinearGradient(0, 480, 0, 612); gr.addColorStop(0, 'rgba(120,110,95,0)'); gr.addColorStop(1, 'rgba(120,110,95,.3)'); g.fillStyle = gr; g.fillRect(0, 480, 204, 132);
    g.restore();
  }
}

export function drawBagPrint(g, food) {
  const ink = food ? '#a8281c' : '#1a5a80', T = (t, px, y, w = 220) => { g.font = `900 ${px}px sans-serif`; g.fillText(t, 128, y, w); };
  g.fillStyle = food ? '#e2c04a' : '#dcddd8'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  T(food ? '음식물 쓰레기' : '종량제봉투', 38, 30);
  T(food ? '가정용' : '일반용', 24, 66, 90);
  g.fillRect(24, 50, 208, 3); g.fillRect(34, 84, 188, 4); g.fillRect(34, 96, 188, 4); g.fillRect(34, 108, 130, 4);
}

// ---- board atlas: DESIGNS cells (4 x 2) of 256 x 512 px, a 0.6 x 1.0 m panel each ----
function* boardSteps(cv) { // a cell at a time: the first Korean letters of a size cost several ms
  cv.width = 1024; cv.height = ATLAS_H; const g = cv.getContext('2d'); if (!g) return false;
  yield* bannerSteps(g);
  for (const food of [0, 1]) { g.save(); g.translate(food * 256, BAG_Y); drawBagPrint(g, food); g.restore(); }
  const T = (s, px, wt, col, x, y, w = 220, al = 'center') => { g.fillStyle = col; g.font = `${wt} ${px}px sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y, w); };
  for (let k = 0; k < DESIGNS; k++) {
    yield;
    g.save(); g.translate((k % 4) * 256, Math.floor(k / 4) * 512);
    const bg = ['#1d2b24', '#f4f0e6', '#141414', '#ffffff', '#f2ece4', '#0f4fa8', '#ffffff', '#20262e'][k];
    g.fillStyle = bg; g.fillRect(0, 0, 256, 512);
    if (k === 0) { // café chalkboard: chalk lettering and a smudged wipe
      g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 9; i++) g.fillRect(10 + i * 26, 20 + (i * 37) % 200, 60, 140);
      T("TODAY'S", 26, '700', '#f2efe6', 128, 60); T('오늘의 커피', 34, '800', '#f6e7a1', 128, 104);
      const m = [['아메리카노', '3,000'], ['카페라떼', '3,800'], ['바닐라라떼', '4,300'], ['자몽에이드', '4,500']];
      m.forEach(([a, b], i) => { T(a, 24, '600', '#f2efe6', 24, 170 + i * 46, 140, 'left'); T(b, 24, '600', '#f2efe6', 232, 170 + i * 46, 80, 'right'); });
      g.strokeStyle = '#f2efe6'; g.lineWidth = 3; g.beginPath(); g.arc(128, 410, 34, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(108, 400); g.quadraticCurveTo(128, 370, 148, 400); g.stroke();
    } else if (k === 1) { // lunch menu with dish photos
      g.fillStyle = '#b3261e'; g.fillRect(0, 0, 256, 70); T('점심 특선', 38, '900', '#ffffff', 128, 37);
      const dish = [['김치찌개', '9,000', 0], ['제육볶음', '10,000', 1], ['된장찌개', '9,000', 2]];
      dish.forEach(([a, b, k], i) => {
        const y = 84 + i * 136; drawDish(g, k, 12, y, 116);
        T(a, 30, '900', '#222222', 192, y + 40, 116); T(b + '원', 28, '800', '#b3261e', 192, y + 82, 116);
      });
    } else if (k === 2) { // pub board
      T('생맥주', 52, '900', '#ffd23f', 128, 90); T('치킨 + 맥주', 32, '800', '#ffffff', 128, 170);
      g.fillStyle = '#ffd23f'; g.fillRect(48, 220, 160, 4);
      T('500cc 4,500', 30, '700', '#ffffff', 128, 270); T('안주 전메뉴', 28, '700', '#ff8a3d', 128, 330); T('새벽 2시까지', 26, '600', '#bbbbbb', 128, 420);
    } else if (k === 3) { // sale
      g.fillStyle = '#d6201f'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#ffffff'; g.fillRect(14, 14, 228, 484); g.fillStyle = '#d6201f'; g.fillRect(24, 24, 208, 464);
      T('SALE', 70, '900', '#ffffff', 128, 140); T('최대', 34, '800', '#ffe14d', 128, 230); T('50%', 84, '900', '#ffe14d', 128, 310); T('전품목 할인', 30, '800', '#ffffff', 128, 410);
    } else if (k === 4) { // salon
      T('HAIR', 52, '900', '#3b2f2a', 128, 70); g.fillStyle = '#3b2f2a'; g.fillRect(40, 108, 176, 3);
      [['커트', '18,000'], ['펌', '60,000~'], ['염색', '50,000~'], ['클리닉', '30,000']].forEach(([a, b], i) => { T(a, 28, '700', '#3b2f2a', 28, 160 + i * 64, 100, 'left'); T(b, 26, '600', '#7a5c4e', 232, 160 + i * 64, 120, 'right'); });
      T('예약 우선', 26, '700', '#a0522d', 128, 450);
    } else if (k === 5) { // phone shop
      T('휴대폰', 54, '900', '#ffffff', 128, 90); T('최저가', 54, '900', '#ffe14d', 128, 160);
      g.fillStyle = '#ffffff'; g.fillRect(86, 200, 84, 150); g.fillStyle = '#1b1b1b'; g.fillRect(92, 210, 72, 128);
      T('번호이동', 30, '800', '#ffffff', 128, 400); T('기기변경 상담', 26, '700', '#cfe0ff', 128, 450);
    } else if (k === 6) { // property office
      g.fillStyle = '#1f6f43'; g.fillRect(0, 0, 256, 80); T('매물 안내', 40, '900', '#ffffff', 128, 42);
      ['원룸', '투룸', '오피스텔', '상가 임대'].forEach((a, i) => { g.fillStyle = '#e8f1ea'; g.fillRect(20, 108 + i * 78, 216, 62); T(a, 30, '800', '#1f6f43', 128, 139 + i * 78); });
      T('방문 상담', 26, '700', '#444444', 128, 460);
    } else { // OPEN
      T('OPEN', 66, '900', '#4ee38a', 128, 190); T('영업중', 46, '900', '#ffffff', 128, 290); g.strokeStyle = '#4ee38a'; g.lineWidth = 5; g.strokeRect(30, 120, 196, 220);
    }
    // wear: dust at the bottom edge, a faint sheen band, worn corners
    const gr = g.createLinearGradient(0, 380, 0, 512); gr.addColorStop(0, 'rgba(120,110,95,0)'); gr.addColorStop(1, 'rgba(120,110,95,.35)'); g.fillStyle = gr; g.fillRect(0, 380, 256, 132);
    g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, 0, 256, 512);
    g.restore();
  }
  return true;
}

// ---- geometry: four shapes, each vertex tagged with its part; colour sentinels: cyan = board atlas face, magenta = instance tint ----
const CY = [0, 1, 1], MG = [1, 0, 1];
// Shared e-scooter, x ahead, standing on its side stand: 1.2 m long, bar at 1.18 m, 8.5 inch tyres (class sizes, estimates). Painted
// deck, neck, stem and rear mudguard in the operator's colour (no marks), a blank number plate. fine: up close; else a third of the triangles.
function kickScooter(THREE, add, fine) {
  const { sin, cos, PI, sign, abs } = Math, rub = [.045, .045, .05], dark = [.10, .10, .11], metal = [.5, .5, .52], R = .11;
  // closed rings of points joined into one body; the ends are closed flat
  const loft = (rgb, rings, caps = true) => {
    const n = rings[0].length, p = rings.flat(2), t = [], ring = i => i * n;
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, a = ring(i) + j, b = ring(i) + k, c = a + n, d = b + n; t.push(a, b, c, b, d, c); }
    if (caps) for (const [r, back] of [[rings[0], 0], [rings.at(-1), 1]]) { const o = p.length / 3; p.push(...r.flat()); for (let j = 1; j + 1 < n; j++) back ? t.push(o, o + j, o + j + 1) : t.push(o, o + j + 1, o + j); }
    let v = 0; for (let i = 0; i < t.length; i += 3) { const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); }
    if (v < 0) for (let i = 0; i < t.length; i += 3) [t[i], t[i + 1]] = [t[i + 1], t[i]];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(t); add(g, rgb);
  };
  // a bar along [x, y, z, half width, half depth], its section round (e = 1) or boxy; it runs in the plane of the wheels unless `across`
  const bar = (rgb, path, n, e = 1, across = false) => loft(rgb, path.map(([x, y, z, w, d = w], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = across ? [1, 0] : [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    return Array.from({ length: n }, (_, j) => { const f = 2 * PI * (j + .5) / n, q = c => sign(c) * abs(c) ** e, s = q(cos(f)) * w, o = q(sin(f)) * d; return across ? [x + s, y + o, z] : [x + u[0] * o, y + u[1] * o, z + s]; });
  }));
  // a mudguard: a thin curved strip around a wheel from angle a to b (0 ahead, 90 degrees up)
  const guard = (rgb, x, a, b, r, w) => { const n = fine ? 9 : 4; loft(rgb, Array.from({ length: n + 1 }, (_, i) => { const f = (a + (b - a) * i / n) * PI / 180; return [[-w, -.016], [-w * .75, .001], [w * .75, .001], [w, -.016], [w * .72, -.004], [-w * .72, -.004]].map(([z, o]) => [x + (r + o) * cos(f), R + (r + o) * sin(f), z]); })); };
  const X = y => .47 - .14 * (y - R), at = (y, w, d) => [X(y), y, 0, w, d];          // the steering axis leans back 8 degrees
  for (const x of [-.46, .46]) {
    const turned = (rgb, rows, n) => loft(rgb, rows.map(([z, r]) => Array.from({ length: n }, (_, j) => [x + r * cos(2 * PI * (j + .5) / n), R + r * sin(2 * PI * (j + .5) / n) * (r === R ? 1 / cos(PI / n) : 1), z])));
    if (fine) { turned(rub, [[-.021, .078], [-.024, .096], [-.013, R], [.013, R], [.024, .096], [.021, .078]], 16); turned(metal, [[-.030, .030], [-.026, .060], [-.0215, .080], [.0215, .080], [.026, .060], [.030, .030]], 12); turned(dark, [[-.040, .012], [.040, .012]], 6); }
    else { turned(rub, [[-.024, .104], [.024, .104]], 8); turned(metal, [[-.026, .070], [.026, .070]], 6); }
  }
  // deck: rounded tray that climbs to the head tube in one piece, grip mat, belly plate
  bar(MG, fine ? [[-.385, .128, 0, .050, .018], [-.355, .122, 0, .080, .028], [-.30, .120, 0, .088, .031], [.20, .120, 0, .088, .031], [.265, .130, 0, .076, .031], [.315, .165, 0, .050, .028], [.36, .225, 0, .036, .026], [.405, .272, 0, .030, .026], [.445, .288, 0, .028, .026]] : [[-.38, .122, 0, .080, .028], [.24, .122, 0, .085, .031], [.36, .225, 0, .036, .026], [.445, .288, 0, .028, .026]], fine ? 8 : 4, .55);
  bar([.07, .07, .075], [[-.335, .1500, 0, .060, .004], [-.305, .1505, 0, .072, .004], [.190, .1505, 0, .072, .004], [.235, .1535, 0, .055, .004]], 4, .1);
  if (fine) bar(dark, [[-.30, .088, 0, .066, .010], [.21, .088, 0, .066, .010]], 4, .5);
  // fork, head joint, stem, light
  for (const s of [-1, 1]) bar(MG, [[.462, .092, s * .037, .007, .016], [X(.225), .225, s * .037, .008, .018]], fine ? 6 : 4, .6);
  bar(MG, [at(.212, .044, .024), at(.245, .038, .028)], fine ? 8 : 4, .6);
  bar(dark, [at(.245, .034, .034), at(.345, .034, .034)], fine ? 10 : 5);
  bar(MG, [at(.345, .029, .031), at(.50, .025, .027), at(1.155, .021, .023)], fine ? 10 : 5);
  guard(dark, .46, 38, 128, .124, .034); guard(MG, -.46, 48, 158, .126, .040);
  const box = (rgb, [w, h, d], [x, y, z], lean = 0) => { const p = (a, b, c) => [x + a * w / 2 * cos(lean) - b * h / 2 * sin(lean), y + a * w / 2 * sin(lean) + b * h / 2 * cos(lean), z + c * d / 2]; loft(rgb, [-1, 1].map(b => [p(-1, b, -1), p(1, b, -1), p(1, b, 1), p(-1, b, 1)])); };
  box([.55, .03, .03], [.012, .022, .046], [-.46 - .128 * cos(.42), R + .128 * sin(.42), 0], .3);
  box([.88, .88, .85], [.004, .10, .085], [X(.90) + .0245, .90, 0], .14);          // blank number plate
  box(dark, [.030, .046, .042], [X(1.07) + .030, 1.07, 0], .14); box([.95, .95, .85], [.006, .032, .032], [X(1.07) + .047, 1.07, 0], .14);
  // handlebar with grips, display, brake lever, throttle and bell
  const Y = 1.165, x = X(Y), rod = fine ? 8 : 4; bar(dark, [[x - .022, Y, -.235, .0115], [x, Y, -.10, .0125], [x, Y, .10, .0125], [x - .022, Y, .235, .0115]], rod, 1, true);
  for (const s of [-1, 1]) bar(rub, [[x - .006, Y, s * .135, .0165], [x - .022, Y, s * .245, .0165], [x - .023, Y, s * .254, .012]], rod, 1, true);
  bar(dark, [[x, Y - .004, -.072, .030, .016], [x, Y, -.055, .042, .024], [x, Y, .055, .042, .024], [x, Y - .004, .072, .030, .016]], fine ? 8 : 4, .6, true);
  if (fine) {
    box([.03, .05, .07], [.052, .003, .080], [x - .006, Y + .0245, 0]);
    bar(metal, [[x + .014, Y - .004, .120, .006], [x + .040, Y - .010, .150, .005], [x + .030, Y - .012, .230, .005]], 5, 1, true);
    box(dark, [.030, .020, .018], [x - .026, Y - .006, -.118]); bar(metal, [[x + .004, Y + .012, .098, .013], [x + .004, Y + .034, .098, .013]], 8);
  }
  bar(dark, [[-.075, .098, .070, .009], [-.115, .010, .165, .007], [-.120, .006, .190, .007]], fine ? 5 : 3, 1, true);
}

// Shaped a piece a frame: all of it in one go held a frame for 30 ms.
function* clutterGeometry(THREE) {
  const P = [], N = [], U = [], C = [], A = [];
  const add = (geo, part, rgb, f, smooth) => {
    // smooth: shape and shade the indexed geometry first (soft bags), then split it
    if (smooth && geo.index) { f(geo); geo.computeVertexNormals(); f = null; }
    const g = geo.index ? geo.toNonIndexed() : geo; if (f) f(g); if (!smooth) g.computeVertexNormals();
    const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv?.array;
    for (let i = 0; i < p.length / 3; i++) { P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); N.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]); U.push(u ? u[i * 2] : 0, u ? u[i * 2 + 1] : 0); C.push(...rgb); A.push(part); }
    if (g !== geo) g.dispose(); geo.dispose();
  };
  const box = (w, h, d, x, y, z, part, rgb, rx = 0, ry = 0, rz = 0) => add(new THREE.BoxGeometry(w, h, d), part, rgb, g => { if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); });
  const cyl = (r0, r1, h, seg, x, y, z, part, rgb, rx = 0, rz = 0) => add(new THREE.CylinderGeometry(r0, r1, h, seg), part, rgb, g => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); });
  // 0 A-frame board: two 0.6 x 1.0 m panels hinged at the top (1.0 m), feet 0.44 m apart, aluminium frame
  const al = [.55, .56, .58], tilt = .22;
  for (const s of [-1, 1]) {
    const rx = -s * tilt, zc = s * .11; // tops meet at z 0, feet at z +-0.22
    box(.6, 1.0, .02, 0, .52, zc, 0, CY, rx);
    for (const x of [-.31, .31]) box(.025, 1.04, .03, x, .52, zc, 0, al, rx);
    box(.64, .03, .03, 0, 1.03, zc - s * .11, 0, al, rx);
    box(.64, .03, .03, 0, .03, zc + s * .11, 0, al, rx);
  }
  box(.66, .04, .05, 0, 1.06, 0, 0, [.3, .31, .33]);
  yield;
  // 1 parcel boxes: three cartons of different sizes, tape and a white waybill
  const kraft = [.58, .43, .27], kraft2 = [.64, .49, .31], tape = [.72, .64, .46], bill = [.93, .93, .9];
  box(.55, .4, .4, 0, .2, 0, 1, kraft); box(.56, .012, .06, 0, .401, 0, 1, tape); box(.14, .1, .005, .1, .25, .2025, 1, bill);
  box(.4, .3, .32, .04, .55, -.02, 1, kraft2, 0, .25); box(.07, .006, .33, .04, .703, -.02, 1, tape, 0, .25);
  box(.32, .22, .25, .55, .11, .05, 1, kraft, 0, -.3); box(.1, .07, .005, .55, .12, .178, 1, bill, 0, -.3);
  yield;
  // 2 drink crates: a stack of three open-top crates and one beside it, empty green bottles in the top one
  for (const [x, y] of [[0, 0], [0, .3], [0, .6], [.47, 0]]) {
    box(.42, .28, .33, x, y + .14, 0, 2, MG);
    box(.36, .02, .27, x, y + .275, 0, 2, [.06, .06, .06]);
    for (const s of [-1, 1]) box(.12, .04, .005, x, y + .22, s * .167, 2, [.04, .04, .04]);
  }
  for (let i = 0; i < 6; i++) { const bx = -.12 + (i % 3) * .12, bz = -.07 + Math.floor(i / 3) * .14; cyl(.028, .028, .16, 8, bx, .84, bz, 2, [.1, .3, .15]); cyl(.012, .022, .08, 8, bx, .96, bz, 2, [.1, .3, .15]); } // empty bottles, necks above the rim
  yield;
  kickScooter(THREE, (geo, rgb) => add(geo, 3, rgb, () => {}, true), true);
  yield;
  // 4 rubbish bags: a heap of tied bags (one on top) and a flattened carton bundle tied with string; bag colour per instance
  const sph = (r, sx, sy, sz, x, y, z, part, rgb) => add(new THREE.SphereGeometry(r, 14, 10), part, rgb, g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .14 * Math.sin(p.getX(i) * 31 + p.getY(i) * 17) * Math.cos(p.getZ(i) * 23) + .07 * Math.sin(p.getZ(i) * 53 + p.getX(i) * 11), sag = p.getY(i) < 0 ? 1.12 : 1; p.setXYZ(i, p.getX(i) * sx * k * sag, p.getY(i) * sy * k * (p.getY(i) < 0 ? .7 : 1), p.getZ(i) * sz * k * sag); } g.translate(x, y, z); }, true);
  // uv.x carries the number of the bag (0 printed, 1 clear, 2 small food bag, 3 printed on top); v = 0 keeps the print off the knots
  [[.22, 0, .135, 0], [.2, .38, .12, .08], [.13, .2, .08, .33], [.21, .1, .445, -.06]].forEach(([r, x, y, z], id) => {
    const from = U.length; sph(r, 1, .85, .9, x, y, z, 4, MG);
    for (let i = from; i < U.length; i += 2) U[i] = id + .01 + U[i] * .98;
    const tie = U.length; for (const s of [-1, 1]) cyl(.008, .03, .1, 5, x + s * .03, y + r * .8 + .03, z, 4, MG, 0, s * .5);
    for (let i = tie; i < U.length; i += 2) { U[i] = id + .5; U[i + 1] = 0; }
  });
  box(.52, .16, .4, -.58, .08, 0, 4, [.55, .41, .26]); box(.53, .008, .02, -.58, .161, .08, 4, [.8, .78, .7]); box(.53, .008, .02, -.58, .161, -.08, 4, [.8, .78, .7]);
  // 5 delivery motorbikes are a model of their own, see MOTO
  yield;
  // 6 X-banner stand: 0.6 x 1.8 m poster (yellow sentinel, banner atlas row) on a crossed rod frame with a weighted foot
  box(.6, 1.8, .006, 0, 1.0, 0, 6, [1, 1, 0]);
  box(.62, 1.82, .004, 0, 1.0, -.006, 6, [.9, .9, .9]);
  for (const s of [-1, 1]) box(.012, 1.95, .012, 0, 1.0, -.05, 6, [.18, .18, .2], 0, 0, s * .31);
  box(.03, .1, .03, 0, .05, -.08, 6, [.18, .18, .2]); box(.34, .04, .24, 0, .02, -.1, 6, [.12, .12, .13]);
  yield;
  // 7 fire brigade inlet on a wall (local z out of the wall, y 0 at the pavement): stainless plate, red frame, two capped brass inlets
  box(.56, .4, .04, 0, .7, .02, 7, [.42, .42, .44]); box(.6, .44, .02, 0, .7, .005, 7, [.3, .03, .02]);
  for (const x of [-.13, .13]) { cyl(.05, .05, .14, 12, x, .66, .1, 7, [.4, .3, .1], Math.PI / 2); cyl(.058, .058, .04, 12, x, .66, .18, 7, [.46, .34, .12], Math.PI / 2); }
  box(.4, .09, .012, 0, 1.0, .045, 7, [.5, .05, .04]);
  yield;
  // 8 LED light-box standing sign: 0.42 m square column 1.15 m tall with the board atlas on all four faces, frame, base and cap
  box(.5, .22, .5, 0, .11, 0, 8, [.12, .12, .13]); box(.4, 1.12, .4, 0, .78, 0, 8, [.9, .9, .9]);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; box(.38, 1.06, .004, Math.sin(a) * .202, .78, Math.cos(a) * .202, 8, CY, 0, a); }
  for (const [x, z] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) box(.025, 1.14, .025, x, .78, z, 8, [.55, .56, .58]);
  box(.44, .04, .44, 0, 1.36, 0, 8, [.55, .56, .58]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.userData.part = A;
  return g;
}

// One geometry per part, cut from the merged triangle list.
function* clutterPartsSteps(THREE) {
  const g = yield* clutterGeometry(THREE), part = g.userData.part, out = [];
  for (let p = 0; p <= PARTS; p++) {
    yield;
    const own = new THREE.BufferGeometry(), at = [];
    part.forEach((k, i) => { if (k === p) at.push(i); });
    for (const name in g.attributes) {
      const { array, itemSize: n } = g.attributes[name], a = new Float32Array(at.length * n);
      at.forEach((i, j) => { for (let c = 0; c < n; c++) a[j * n + c] = array[i * n + c]; });
      own.setAttribute(name, new THREE.BufferAttribute(a, n));
    }
    out[p] = own;
  }
  g.dispose();
  return out;
}

export const clutterParts = THREE => allAtOnce(clutterPartsSteps(THREE));

// The scooter from some way off, for the level page.
export function farScooter(THREE) {
  const P = [], N = [], C = [];
  kickScooter(THREE, (geo, rgb) => { geo.computeVertexNormals(); const g = geo.toNonIndexed(), p = g.attributes.position.array; P.push(...p); N.push(...g.attributes.normal.array); for (let i = 0; i < p.length; i += 3) C.push(...rgb); g.dispose(); geo.dispose(); }, false);
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', new Float32Array(P.length / 3 * 2), 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  return g;
}

const uScN = { value: 0 };
export function clutterMaterial(THREE, atlas) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uScA = { value: atlas }; s.uniforms.uScN = uScN;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vScI,vScP;varying vec2 vScU;')
      // int(gl_DrawID): the WebGPU port takes the bare form for a mesh that places its own vertices (facade-patch.js "loose").
      .replace('#include <color_vertex>', 'vColor=vec4(0.);\n#ifdef USE_BATCHING_COLOR\nvColor=getBatchingColor(getIndirectIndex(int(gl_DrawID)));\n#elif defined(USE_INSTANCING_COLOR)\nvColor=vec4(instanceColor,1.);\n#endif\nvScI=vColor.rgb;vColor=vec4(color.rgb,1.);vScU=uv;vScP=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uScA;uniform float uScN;varying vec3 vScI,vScP;varying vec2 vScU;float scH(vec3 p){return fract(sin(dot(floor(p),vec3(12.9898,78.233,37.719)))*43758.5453);}')
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec3 vc=vColor.rgb;float pt=floor(vScI.r*${PARTS}.+.5),scr=0.,k9=floor(vScI.g*8.+.5);
if(vc.r<.02&&vc.g>.98&&vc.b>.98){float d=floor(vScI.b*${DESIGNS}.+.5);diffuseColor.rgb=texture2D(uScA,vec2((mod(d,4.)+vScU.x)/4.,1.-(floor(d/4.)+1.-vScU.y)*512./${ATLAS_H}.)).rgb;scr=1.;}
else if(vc.r>.98&&vc.g>.98&&vc.b<.02){float d=floor(vScI.b*${DESIGNS}.+.5);diffuseColor.rgb=texture2D(uScA,vec2((d+vScU.x)*204./1024.,(128.+vScU.y*612.)/${ATLAS_H}.)).rgb;scr=1.;}
else if(vc.r>.98&&vc.g<.02&&vc.b>.98){float k=floor(vScI.g*8.+.5);
 vec3 c=pt>2.5?(k<.5?vec3(.42,.72,.08):k<1.5?vec3(.18,.62,.52):k<2.5?vec3(.86,.4,.06):vec3(.86,.86,.84)):(k<.5?vec3(.08,.38,.16):k<1.5?vec3(.82,.64,.06):k<2.5?vec3(.64,.08,.06):vec3(.08,.24,.56));
 diffuseColor.rgb=c;}
if(pt>1.5&&pt<2.5&&vc.r>.98&&vc.b>.98){float sl=step(.55,fract(vScP.y*14.+.2))*step(abs(fract(vScP.x*7.)-.5),.38)*step(.04,mod(vScP.y,.3));diffuseColor.rgb*=1.-.75*sl;}
if(pt>17.5&&vc.r>.98&&vc.b>.98)diffuseColor.rgb=k9<.5?vec3(.05,.08,.17):k9<1.5?vec3(.2,.03,.025):k9<2.5?vec3(.5,.5,.48):vec3(.03,.05,.045);
if((pt>3.5&&pt<4.5||pt>8.5&&pt<10.5)&&vc.r>.98&&vc.b>.98){
 // the instance tint turns the heap into another one: which of its bags are clear
 float id=floor(vScU.x),k=floor(vScI.g*8.+.5),food=step(1.5,id)*step(id,2.5),clear=(1.-food)*step(.5,mod(id+k,2.));
 vec2 q=vec2((fract(vScU.x)-.09)/.32,(vScU.y-.3)/.36);
 vec3 c=mix(vec3(.72,.73,.69),vec3(.76,.53,.07),food);
 vec2 e=step(abs(q-.5),vec2(.485));
 // explicit gradients: fract() jumps between the bags
 vec2 at=clamp(q,vec2(.02),vec2(.98)),s=vec2(256./1024.,128./${ATLAS_H}.),dx=dFdx(vScU)/vec2(.32,.36)*s,dy=dFdy(vScU)/vec2(.32,.36)*s;
 vec3 pr=textureGrad(uScA,vec2(food*.25+at.x*.25,at.y*s.y),dx,dy).rgb;
 c=mix(c,pr,e.x*e.y);
 // clear film: bottles, cans and packs pressed against the inside, paler where the film stands off them
 vec3 g=vScP*vec3(13.,9.,13.)+.35*sin(vScP.yzx*31.);float h=scH(g),v=scH(g+57.);
 vec3 it=h<.3?vec3(.56,.64,.68):h<.45?vec3(.13,.29,.5):h<.58?vec3(.14,.34,.18):h<.76?vec3(.7,.7,.67):h<.86?vec3(.45,.14,.09):vec3(.36,.27,.16);
 vec3 cell=abs(fract(g)-.5);float rim=smoothstep(.3,.5,max(cell.x,max(cell.y,cell.z)));
 c=mix(c,mix(it*(.75+.4*v),vec3(.52,.57,.6),.38+.4*rim),clear);
 diffuseColor.rgb=c;}
// lit from inside: light letters shine, a white film glows without washing out its print, a dark film lets a little through (by eye)
if(pt>7.5&&scr>.5)totalEmissiveRadiance+=(diffuseColor.rgb*mix(4.6,2.,dot(diffuseColor.rgb,vec3(.2,.7,.1)))+vec3(.004))*uScN;
diffuseColor.rgb*=.88+.14*scH(vScP*37.)*(1.-scr*.7);
diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,.12,vScP.y));}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=vColor.r<.02&&vColor.g>.98?.35:vColor.r>.98&&vColor.g>.98&&vColor.b<.02?.5:(abs(floor(vScI.r*${PARTS}.+.5)-4.)<.5||abs(floor(vScI.r*${PARTS}.+.5)-9.5)<1.)&&vColor.r>.98?.3:roughnessFactor;`);
  };
  m.customProgramCacheKey = () => 'street-clutter-v8';
  return streetLit(m); // or the crates and boards are black at night
}

// Ground radius at any yaw, in PART order. A fallen scooter also needs room for its stem.
const radius = [.41, .75, .71, .63, .87, 1.05, .32, .31, .36], fallen = 1.3;

// Ground-floor shops can be entered while their glass is loading. Some
// walls never get a leaf. Watch only boards within reach of this paving
// pass and its next 50 m cell edge, even on a same-size tile swap.
export function nearbyShopSigns(streamer, extra, px, pz, previous) {
  const signs = [];
  function take(list, street) {
    for (const s of list || []) {
      if (s[7] !== 1 && !(street && s[7] == null)) continue;
      if ((s[0] - px) ** 2 + (s[1] - pz) ** 2 > (R + 60) ** 2 || !(s[5] || s[6])) continue;
      signs.push(s);
    }
  }
  for (const group of streamer.root?.children || []) for (const mesh of group.children || []) {
    if (mesh.userData?.signInfo) take(mesh.userData.signInfo);
  }
  take(extra, true);
  return previous?.length === signs.length && signs.every((s, i) => s === previous[i]) ? previous : signs;
}

// The customer stands .74 m out, then steps back to 1.12 m to pull the
// door (interact/doorway.js). Leave the whole .95 m opening and body free.
// The furthest corner plus even a fallen scooter is within 3 m.
export function shopSpace(doors, signs) {
  const cells = new Map(), cell = x => Math.floor(x / 8);
  function add(d) {
    for (let i = cell(d.x - 3); i <= cell(d.x + 3); i++) for (let j = cell(d.z - 3); j <= cell(d.z + 3); j++) {
      const key = i * 65536 + j, row = cells.get(key);
      if (row) row.push(d); else cells.set(key, [d]);
    }
  }
  for (const d of doors || []) add(d);
  for (const s of signs || []) add({ x: s[0], z: s[1], head: s.entryY ?? s[2], nx: s[5], nz: s[6] });
  return (x, z, y, part, tipped) => {
    const row = cells.get(cell(x) * 65536 + cell(z));
    if (!row) return true;
    const r = tipped ? fallen : radius[part];
    for (const d of row) {
      // A board records its lower edge, not the pavement elevation.
      if (d.head == null ? Math.abs(y - d.y) > .8 : d.head - y < .5 || d.head - y > 4.2) continue;
      const dx = x - d.x, dz = z - d.z;
      const side = Math.max(0, Math.abs(dx * d.nz - dz * d.nx) - .5);
      const depth = dx * d.nx + dz * d.nz;
      const end = Math.max(0, -depth, depth - 1.4);
      if (side * side + end * end < r * r) return false;
    }
    return true;
  };
}

// The tied cardboard and the bags share one off-centre collision box.
// Its origin may be on the pavement with a rotated corner in a traffic lane.
export function bagsFit(coll, x, z, y, yaw) {
  const [left, right, back, front] = THINGS[PART.bags];
  return offRoad(coll, x, z, y, Math.cos(yaw), Math.sin(yaw), left, right, back, front);
}

function offRoad(coll, x, z, y, c, s, left, right, back, front) {
  if (!coll.inTrafficLane) return true;
  for (const a of [left, right]) for (const b of [back, front]) {
    if (coll.inTrafficLane(x + c * a + s * b, z - s * a + c * b, y)) return false;
  }
  return true;
}

// A crossing pad counts as walkable even when both wheels are in a
// traffic lane. Use the same level and the final axis as park(): it
// turns local +z a quarter turn either way, so the wheels lie along x.
export function motorbikeFits(coll, clear, x, z, y, yaw, blocked) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const lane = coll.inTrafficLane ? coll.inTrafficLane(x, z, y) : coll.kindAt?.(x, z) === 1;
  if (lane || clear.tactile(x, z, .3)) return false;
  for (let k = -1; k <= 1; k += 2) {
    const a = x + c * k * .65, b = z - s * k * .65;
    if (blocked(coll, a, b, .4, y) || clear.stairs(a, b, .4) || clear.tactile(a, b, .33)) return false;
    const ex = x + c * k * .98, ez = z - s * k * .98;
    if (coll.inTrafficLane ? coll.inTrafficLane(ex, ez, y) : coll.kindAt?.(ex, ez) === 1) return false;
  }
  // The handlebar can still clip an oblique lane at a corner. The
  // collision box is symmetric under the two possible parking turns.
  const [left, right, back, front] = THINGS[PART.moto];
  return offRoad(coll, x, z, y, -s, c, left, right, back, front);
}

// Three overlapping discs cover the wheels and the handlebar. When lying on
// local +z, the stem's height becomes its reach across the pavement.
export function scooterFits(coll, clear, x, z, y, yaw, tipped) {
  const [left, right, back, front, height] = THINGS[PART.scooter], c = Math.cos(yaw), s = Math.sin(yaw);
  if (clear.stairs(x, z, tipped ? fallen : radius[PART.scooter])) return false;
  if (!offRoad(coll, x, z, y, c, s, left, right, tipped ? -.04 : back, tipped ? height + .04 : front)) return false;
  for (let j = 0; j < (tipped ? 3 : 1); j++) {
    const b = tipped ? height * (j + .5) / 3 : 0;
    for (let i = 0; i < 3; i++) {
      const a = left + (right - left) * (i + .5) / 3;
      if (clear.tactile(x + c * a + s * b, z - s * a + c * b, .34)) return false;
    }
  }
  return true;
}

// The same entrance circles as the shop windows. Index the actual door, which can be
// across a tile seam from both its building and the tree that suggested a placement.
export function porchTest(roofParts) {
  const cells = new Map(), cell = n => Math.floor(n / 32);
  for (const tile of Object.values(roofParts || {})) for (const { porch } of Object.values(tile)) {
    if (!porch) continue;
    const [x, z, r] = porch, d = r + fallen;
    for (let i = cell(x - d); i <= cell(x + d); i++) for (let j = cell(z - d); j <= cell(z + d); j++) {
      const key = i * 65536 + j;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(porch);
    }
  }
  return (x, z, part, tipped) => {
    const near = cells.get(cell(x) * 65536 + cell(z));
    if (!near) return false;
    const reach = tipped ? fallen : radius[part];
    for (const [a, b, r] of near) if ((x - a) ** 2 + (z - b) ** 2 < (r + reach) ** 2) return true;
    return false;
  };
}

// Keep the roof footprint and space to turn at the foot of the sign clear.
// Both the metro and regional layers return new arrays when entrances move.
// Precompute only the nearby rectangles, without reading distant height tiles.
export function entranceSpace(px, pz, range, seoul, regional) {
  const near = [];
  for (const list of [seoul, regional]) {
    if (!list) continue;
    for (const m of list) {
      if (Math.abs(m.x-px) > range+24 || Math.abs(m.z-pz) > range+24) continue;
      const scale = Math.hypot(m.mx-m.x, m.mz-m.z) / 2.6 || 1;
      near.push({ m, c: Math.cos(m.yaw), s: Math.sin(m.yaw), half: 2*scale, end: 3.05*scale });
    }
  }
  return (x, z, y, part, tipped) => {
    const r = tipped ? fallen : Math.max(radius[part], part === PART.moto ? 1.15 : part === PART.scooter ? .85 : .48);
    for (const { m, c, s, half, end } of near) {
      const dx = x-m.x, dz = z-m.z;
      if (Math.abs(dx*c-dz*s) > half+r) continue;
      const along = dx*s+dz*c;
      if (along >= -end-1.8-r && along <= end+r && Math.abs(y-m.y) < 3.4) return false;
    }
    return true;
  };
}

export function createStreetClutter({ THREE }, scene) {
  let atDoor;
  const G = () => globalThis.__game, shops = new Map(), sets = new Map(), spots = new Map(), o3 = new THREE.Object3D(), col = new THREE.Color();
  let key = '', dead = 0, page = null, kinds = null, material = null, atlas = null, shown = 0, moto = null, dress = null, bikes = 0;
  const rows = Array.from({ length: LAST + 1 }, () => ({ at: [], color: [] }));
  let making = null, clear = null;
  const keep = coll => (clear ||= keepClear(scene, coll));
  const setup = function* () {
    const cv = document.createElement('canvas');
    if (yield* boardSteps(cv)) { atlas = restCanvas(new THREE.CanvasTexture(cv)); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; }
    // The atlas (1024 x 1764) goes to the card in bands over a few frames while the parts are made: whole, on the first frame that
    // draws the boards, it held a phone frame for 10 to 17 ms. The boards show once it is all there.
    let sent = !atlas;
    if (atlas) sendInStrips(atlas, { renderer: G()?.renderer }).then(() => { sent = true; });
    material = clutterMaterial(THREE, atlas);
    // One source per part. They only hold the matrices and colours of their part for the page and are never drawn.
    const holder = new THREE.Group();
    yield;
    const parts = yield* clutterPartsSteps(THREE);
    yield;
    const homes = yield* goodsSteps(THREE), far = [];
    homes.forEach(g => { far[parts.length] = g.far; parts.push(g.std); });
    far[PART.scooter] = farScooter(THREE);
    yield;
    if (dead) { [...parts, ...far].forEach(g => g?.dispose()); material.dispose(); atlas?.dispose(); return; }
    kinds = parts.map(g => {
      const m = new THREE.InstancedMesh(g, material, 1);
      m.setColorAt(0, col.setRGB(0, 0, 0)); m.count = 0; holder.add(m);
      return m;
    });
    page = createLevelPage({ THREE, scene, material, name: 'street-clutter', cap: MAX, own: true, sources: kinds.map((mesh, k) => ({ mesh, far: far[k] })) });
    page.mesh.castShadow = page.mesh.receiveShadow = true;
    page.show(false);
    const m = sharedPaint(THREE, scene, wearProp); // the cafe tables on the pavement (cafe-terraces.js) share it, and with it the draw call
    moto = new THREE.InstancedMesh(scooterStub(THREE), m, MOTO.max);
    moto.name = 'street-clutter-motorbikes'; moto.count = 0; moto.frustumCulled = false; moto.castShadow = true; moto.receiveShadow = true;
    moto.setColorAt(0, col.setRGB(1, 1, 1)); scene.add(moto);
    dress = dressScooter(THREE, scene, moto);
    for (let i = 0; i < 600 && !sent && !dead && globalThis.__koopWork; i++) yield; // not when made in one go
  };
  // Things that somebody has knocked over (interact/knock.js) stay where they fell: the new layout takes their place from there.
  const clutter = scene.userData.clutter = { kinds: null, version: 0, moved: new Map(), mesh: part => part === PART.moto ? moto : clutter.kinds?.[part] };
  const fallen = (part, i) => { const o = clutter.moved.size && clutter.moved.get(keyOf(part, o3.position.x, o3.position.z)); if (!o?.m) return null; o.i = i; o.v = clutter.version + 1; return o.m; };
  const put = (part, tint, design) => {
    o3.updateMatrix();
    rows[part].at.push(...(fallen(part, rows[part].at.length / 16) || o3.matrix.elements));
    rows[part].color.push(part / PARTS, tint / 8, design / DESIGNS);
  };
  const publish = n => {
    rows.forEach((r, k) => {
      const m = kinds[k];
      const Buffer = m.instanceMatrix.constructor;
      m.instanceMatrix = new Buffer(new Float32Array(r.at), 16);
      m.instanceColor = new Buffer(new Float32Array(r.color), 3);
      m.count = r.at.length / 16;
    });
    shown = n;
    page.sync(); page.show(true); clutter.kinds = kinds; clutter.version++;
  };
  const hourNow = () => { const g = G(), o = +g?.hour; if (o >= 0) return o % 24; const c = g?.clockH?.(); return Number.isFinite(c) ? c : 12; };
  const chunkShops = (tx, tz) => {
    const k = tx + ',' + tz;
    if (!shops.has(k)) { if (shops.size > 63) shops.delete(shops.keys().next().value); shops.set(k, null); Promise.resolve(G()?.streamer?.shopsAt?.(tx, tz)).then(a => { shops.set(k, a || []); key = ''; }, () => shops.set(k, [])); }
    return shops.get(k);
  };
  // push() moves the point it is given; nobody here wants the answer, so one point serves all of the thousands of questions.
  const spot = { x: 0, z: 0 }, blocked = (coll, x, z, r, y) => { spot.x = x; spot.z = z; return coll.push?.(spot, r, y); };
  const isPave = (coll, x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 && coll.kindAt?.(x, z) === 2 && !blocked(coll, x, z, .4, y) ? y : null; };
  // open ground before a door: paved or not, no carriageway, level with the pavement next to it
  const isYard = (coll, x, z, level) => { const w = coll.sidewalkAt(x, z), y = w > -1e8 ? w : G().heightAt(x, z); return coll.kindAt?.(x, z) !== 1 && Math.abs(y - level) < .3 && !blocked(coll, x, z, .4, y) ? y : null; };
  // pavement spot for a shop: [x, y, z, ux, uz] with (ux, uz) the unit step from the shop toward the road, cached per shop
  const spotOf = (coll, x, z, seed) => {
    if (spots.has(seed)) return spots.get(seed);
    let at = null;
    search: for (const r of [1.5, 3, 4.5, 6, 8, 10, 12, 14, 16]) for (let a = 0, n = Math.ceil(r * 2.2); a < n; a++) {
      const px = x + Math.cos(a / n * 6.2832) * r, pz = z + Math.sin(a / n * 6.2832) * r, y = isPave(coll, px, pz);
      if (y == null) continue;
      const l = Math.hypot(px - x, pz - z) || 1, ux = (px - x) / l, uz = (pz - z) / l;
      // kerb: pavement ends within 9 m toward the road (distance from the spot), and the wall: first pavement point from the shop
      let kerb = null, wall = null;
      for (let d = .25; d <= 9; d += .25) if (isPave(coll, px + ux * d, pz + uz * d) == null) { kerb = d - .1; break; }
      for (let d = 0; d <= l; d += .1) { const wx = x + ux * d, wz = z + uz * d; if (coll.sidewalkAt(wx, wz) > -1e8 && !blocked(coll, wx, wz, .05, y)) { wall = [wx, wz]; break; } }
      // Paved shopping streets have no carriageway behind the edge: things of the kerb stand by the wall there, not in the middle of the walkers.
      if (kerb != null && wall && ![.3, .6, 1].some(e => coll.kindAt(px + ux * (kerb + e), pz + uz * (kerb + e)) === 1)) kerb = -1;
      // The paving of a lane often starts metres before the wall. The shop keeps its board by its door there, not in the middle of the lane.
      let door = null;
      for (let d = 0; wall && d <= l; d += .1) { const wx = x + ux * d, wz = z + uz * d; if (blocked(coll, wx, wz, .05, y)) continue; if (Math.hypot(wall[0] - wx, wall[1] - wz) > .8) door = [wx, wz]; break; }
      at = [px, y, pz, ux, uz, kerb, wall, door]; break search;
    }
    spots.set(seed, at);
    return at;
  };
  // the model looks along z, half of them face the shop
  const park = (x, y, z, yaw, tint) => {
    if (bikes >= MOTO.max || takenBikes(scene).has(bikeKey(x, z))) return;
    o3.position.set(x, y, z); o3.rotation.order = 'YXZ'; o3.rotation.set(0, yaw + (hash(Math.round(x * 10), Math.round(z * 10)) < .5 ? Math.PI / 2 : -Math.PI / 2), 0);
    o3.updateMatrix(); const m = fallen(PART.moto, bikes); if (m) o3.matrix.fromArray(m); moto.setMatrixAt(bikes, o3.matrix); moto.setColorAt(bikes++, col.setRGB(...MOTO.paint[tint & 3]));
  };
  // households of the villa lanes
  const homes = createHouseGoods(scene, { stairs: (x, z, r) => !!clear?.stairs(x, z, r), blocked });
  let guAt = null;
  fetch(new URL('data/seoul-district-boundaries.json', document.baseURI)).then(r => r.json()).then(j => { guAt = districtIndex(j); key = ''; }, () => {});
  const guOf = (x, z) => guAt?.(37.5665 - z / 110950, 126.978 + x / 88237) || '';
  // The same shops are laid out again on every step of the street: remember their things for this quarter of an hour.
  let setsAt = null;
  const KERB = 'kerb'; // trees and lamp posts instead of a shop
  const thingsOf = (cat, name, seed, h) => {
    const q = Math.round(h * 4), k = cat + '|' + name;
    if (setsAt !== q || sets.size > 8000) { sets.clear(); setsAt = q; }
    let e = sets.get(seed);
    if (e?.k !== k) sets.set(seed, e = { k, items: cat === KERB ? [...treeClutterOf(seed, h), ...frontageOf(seed, h)] : clutterOf(cat, name, seed, h) });
    return e.items;
  };
  // Things already placed, in 1.25 m cells: the widest gap asked is 1.19 m, so the 3 by 3 cells around a point hold every thing that can be too
  // close (the same answer as testing the whole list, which grew to 1400 and was tested for each new thing).
  // Trunks and lamp posts are taken from the start (POST): a folding sign stood round a tree.
  const POST = -1, UC = 1.25, ukey = (i, j) => i * 65536 + j;
  const take = (used, x, z, part) => { const k = ukey(Math.floor(x / UC), Math.floor(z / UC)), l = used.get(k); if (l) l.push(x, z, part); else used.set(k, [x, z, part]); };
  const crowded = (used, x, z, part) => {
    const i0 = Math.floor(x / UC), j0 = Math.floor(z / UC);
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
      const l = used.get(ukey(i, j));
      if (l) for (let n = 0; n < l.length; n += 3) if ((l[n] - x) ** 2 + (l[n + 1] - z) ** 2 < (l[n + 2] === POST ? .36 : part !== PART.moto ? .8 : l[n + 2] === part ? MOTO.beside ** 2 : 1.4)) return true;
    }
    return false;
  };
  // Is anything placed within 0.89 m, or a trunk or lamp post within .6 m (the 3 by 3 cells hold all of it)
  const near08 = (used, x, z) => {
    const i0 = Math.floor(x / UC), j0 = Math.floor(z / UC);
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
      const l = used.get(ukey(i, j));
      if (l) for (let n = 0; n < l.length; n += 3) if ((l[n] - x) ** 2 + (l[n + 1] - z) ** 2 < (l[n + 2] === POST ? .36 : .8)) return true;
    }
    return false;
  };
  let metro, local, cell, exitClear, landings, shopClear, boards, signRev, commits, extra;
  const fitsStreet = (coll, x, z, y, part, tipped, yaw) => exitClear(x, z, y, part, tipped)
    && shopClear(x, z, y, part, tipped) && (part !== PART.bags || bagsFit(coll, x, z, y, yaw));
  function rebuild(px, pz, h) {
    const g = G(), coll = g?.streamer?.collider;
    if (!coll?.sidewalkAt) return false;
    atDoor ||= porchTest(g.manifest?.roofParts);
    const RR = forceLow || g.mobile?.lowSpecActive ? R_LOW : R, t0 = performance.now(), used = new Map();
    for (const list of [g.streamer?.boulevardTrees, g.streetlights?.lamps]) for (const t of list || []) if ((t.x - px) ** 2 + (t.z - pz) ** 2 < (RR + 20) ** 2) take(used, t.x, t.z, POST);
    for (const r of rows) r.at.length = r.color.length = 0;
    let n = 0, cold = false; bikes = 0;
    const tx0 = Math.floor((px - RR) / 500), tx1 = Math.floor((px + RR) / 500), tz0 = Math.floor((pz - RR) / 500), tz1 = Math.floor((pz + RR) / 500);
    for (let tx = tx0; tx <= tx1; tx++) for (let tz = tz0; tz <= tz1; tz++) {
      for (const s of chunkShops(tx, tz) || []) {
        const [x, z, , cat, name] = s;
        if ((x - px) ** 2 + (z - pz) ** 2 > RR * RR || cat > 5) continue;
        const seed = Math.round(x * 10) * 7919 + Math.round(z * 10), items = thingsOf(cat, name, seed, h);
        if (!items.length) continue;
        if (!spots.has(seed)) {
          // slice the pavement searches (about 4 ms per tick) and warm collider cells on demand
          if (performance.now() - t0 > 4 || (coll.warmAt && coll.warmAt(x, z, .3) === false)) { cold = true; continue; }
        }
        const at = spotOf(coll, x, z, seed);
        if (!at) continue;
        const [ax, ay, az, ux, uz, kerb, wall, yard] = at, vx = -uz, vz = ux, base = Math.atan2(ux, uz);
        for (const [part, dx, dz0, yaw, tint, design, tipped, from] of items) {
          if (n >= MAX) break;
          if ((from === 1 && kerb == null) || (from === 2 && !wall)) continue;
          // kerb items: dz back from the kerb, but never nearer the shop than the spot; wall items: on the wall face
          //   nothing stands farther than OUT from the wall unless it belongs to the kerb
          const face = wall ? (wall[0] - ax) * ux + (wall[1] - az) * uz : 0;
          const dz = from === 1 ? (kerb < 0 ? face + (part === PART.moto ? 1.2 : .55) : Math.max(0, kerb - dz0)) : from === 2 || !wall ? dz0 : Math.min(dz0, face + OUT);
          const door = yard && (!from || from === 1 && kerb < 0), off = from ? part === PART.moto ? 1.2 : .55 : Math.min(Math.max(.5, dz0), OUT);
          let wx = door ? yard[0] + vx * dx + ux * off : (from === 2 ? wall[0] : ax) + vx * dx + ux * dz, wz = door ? yard[1] + vz * dx + uz * off : (from === 2 ? wall[1] : az) + vz * dx + uz * dz;
          if (LOOSE[part]) { const d = keep(coll).back(wx, wz, ux, uz, LOOSE[part], from ? 0 : .75); if (d === null) continue; wx -= ux * d; wz -= uz * d; }
          let y = from === 2 ? coll.sidewalkAt(wx, wz) : door ? isYard(coll, wx, wz, ay) : isPave(coll, wx, wz);
          if (part === PART.scooter && y != null && !scooterFits(coll, keep(coll), wx, wz, y, base + yaw, tipped)) {
            // A second chance along a real kerb, still subject to the door and crowd checks below.
            if (!(kerb > 0)) continue;
            const d = kerb - (tipped ? 1.45 : .8);
            wx = ax + vx * dx + ux * d; wz = az + vz * dx + uz * d;
            y = isPave(coll, wx, wz);
            if (y == null || !scooterFits(coll, keep(coll), wx, wz, y, base + yaw, tipped)) continue;
          }
          if (atDoor(wx, wz, part, tipped)) continue;
          if (from === 2 && (y <= -1e8 || Math.abs(ay - y) > .4)) continue;
          // boards keep 1 m of pavement toward the road (they stand by the door, not on the kerb)
          if (part === PART.board && (door ? isYard(coll, wx + ux, wz + uz, ay) : isPave(coll, wx + ux, wz + uz)) == null) continue;
          if (y == null || !fitsStreet(coll, wx, wz, y, part, tipped, base + yaw) || (from !== 2 && crowded(used, wx, wz, part))) continue;
          if (part !== PART.scooter && !LOOSE[part] && keep(coll).stairs(wx, wz, .4)) continue; // vehicles, and fire inlets on the glass of an exit
          if (part === PART.moto && !motorbikeFits(coll, keep(coll), wx, wz, y, base + yaw, blocked)) continue;
          if (from !== 2) take(used, wx, wz, part);
          if (part === PART.moto) { park(wx, y, wz, base + yaw, tint); continue; }
          // local x is the scooter's length: a knocked-over one lies on its side (roll about local x, applied before the yaw)
          o3.position.set(wx, y - .005 + (tipped ? .08 : 0), wz); o3.rotation.order = 'YXZ'; o3.rotation.set(tipped ? Math.PI / 2 - .12 : 0, base + yaw, 0);
          put(part, tint, design); n++;
        }
      }
    }
    // the kerb layer by boulevard trees: road side found across the tree's road direction, the wall straight back from it
    // anchors: boulevard trees and streetlight posts (both stand on the kerb strip of the bigger streets, every 8 to 30 m)
    for (const [list, lamp] of [[g.streamer?.boulevardTrees, 0], [g.streetlights?.lamps, 104729]]) for (const t of list || []) {
      if (n >= MAX || (t.x - px) ** 2 + (t.z - pz) ** 2 > RR * RR || !lamp && t.k === 2 || !Number.isFinite(t.y)) continue;
      const seed = Math.round(t.x * 10) * 7919 + Math.round(t.z * 10) + lamp, items = thingsOf(KERB, '', seed, h);
      if (!items.length) continue;
      const tk = 'T' + seed;
      if (!spots.has(tk)) {
        if (performance.now() - t0 > 4 || (coll.warmAt && coll.warmAt(t.x, t.z, 4) === false)) { cold = true; continue; }
        // nearest carriageway in 16 directions within 3.5 m: that way is the road
        let at = null;
        for (let d = .3; d <= 3.5 && !at; d += .1) for (let k = 0; k < 16; k++) {
          const a = k * Math.PI / 8, ux = Math.cos(a), uz = Math.sin(a), x = t.x + ux * d, z = t.z + uz * d;
          if (coll.kindAt(x, z) === 1 && coll.sidewalkAt(x, z, 2) <= -1e8) { at = { ux, uz, kerb: d - .1 }; break; }
        }
        if (at) {
          // wall: walk back from the tree away from the road to the first building (the paving by the wall is often plaza, not
          //   collider pavement); none within 16 m, or a road on the way, means no wall items
          for (let d = 1; d <= 16; d += .2) { const x = t.x - at.ux * d, z = t.z - at.uz * d; if (coll.kindAt(x, z) === 1 && coll.sidewalkAt(x, z, 2) <= -1e8) break; if (blocked(coll, x, z, .05, t.y)) { at.wall = d - .12; break; } }
          // busy frontage: wall distance at each 3 m slot along the street
          let shopsN = 0;
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of chunkShops(Math.floor(t.x / 500) + a, Math.floor(t.z / 500) + b) || []) if ((q[0] - t.x) ** 2 + (q[1] - t.z) ** 2 < 2500 && q[3] <= 5) shopsN++;
          if (shopsN >= 3) {
            const vx = -at.uz, vz = at.ux;
            at.slots = FRONT_SLOTS.map(k => {
              for (let d = .5; d <= 16; d += .25) { const x = t.x + vx * k * 3 - at.ux * d, z = t.z + vz * k * 3 - at.uz * d; if (coll.kindAt(x, z) === 1 && coll.sidewalkAt(x, z, 2) <= -1e8) return null; if (blocked(coll, x, z, .05, t.y)) return d - .1; }
              return null;
            });
          }
        }
        spots.set(tk, at);
      }
      const at = spots.get(tk);
      if (!at) continue;
      const { ux, uz } = at, vx = -uz, vz = ux, base = Math.atan2(ux, uz);
      for (const [part, al, o, yaw, tint, design, tipped, from] of items) {
        if (n >= MAX) break;
        if ((from === 2 || from === 3) && at.wall == null) continue;
        const sw4 = from === 4 ? at.slots?.[FRONT_SLOTS.indexOf(al)] : 0;
        if (from === 4 && sw4 == null) continue;
        // from 1: near the kerb (o back from it); 2: on the wall face, facing the road; 3: 0.5 m in front of the wall;
        //   4: frontage slot al (3 m steps), o out from that slot's wall (0 = on it)
        const back = from === 1 ? -(at.kerb + o) : from === 2 ? at.wall : from === 3 ? at.wall - .5 : sw4 - o;
        const wx = t.x - ux * back + vx * (from === 4 ? al * 3 : al), wz = t.z - uz * back + vz * (from === 4 ? al * 3 : al);
        if (!LOOSE[part] && keep(coll).stairs(wx, wz, .4)) continue;
        if (LOOSE[part] && keep(coll).back(wx, wz, ux, uz, LOOSE[part], 0) === null) continue;
        if (atDoor(wx, wz, part, tipped)) continue;
        const onWall = from === 2 || (from === 4 && part === PART.standpipe);
        // the tree strip and the paving by the wall are often not 'pavement' kind in the collider: accept any non-road, building-free
        //   ground near the tree's height
        const sw = coll.sidewalkAt(wx, wz), road = coll.kindAt(wx, wz) === 1 && coll.sidewalkAt(wx, wz, 2) <= -1e8;
        // The anchor can be sixteen metres uphill from the sign.
        const y = sw > -1e8 ? sw : g.heightAt(wx, wz);
        if (Math.abs(y - t.y) > .4 || road || !fitsStreet(coll, wx, wz, y, part, tipped, base + yaw) || (!onWall && blocked(coll, wx, wz, .35, y))) continue;
        if (!onWall && crowded(used, wx, wz, part)) continue;
        if (part === PART.moto && !motorbikeFits(coll, keep(coll), wx, wz, y, base + yaw, blocked)) continue;
        if (!onWall) take(used, wx, wz, part);
        if (part === PART.moto) { park(wx, y, wz, base + yaw, tint); continue; }
        o3.position.set(wx, y - .005, wz); o3.rotation.order = 'YXZ'; o3.rotation.set(0, base + yaw, 0);
        put(part, tint, design); n++;
      }
    }
    keep(coll);
    const near = [];
    for (let tx = tx0; tx <= tx1; tx++) for (let tz = tz0; tz <= tz1; tz++) for (const s of chunkShops(tx, tz) || []) if (s[3] <= 5 && Math.abs(s[0] - px) < HOME + 30 && Math.abs(s[1] - pz) < HOME + 30) near.push(s);
    if (!homes.place({ coll, px, pz, h, dayNo: Math.floor((Date.now() + 9 * 36e5) / 864e5), gu: guOf(px, pz), low: RR === R_LOW, shops: near, segs: g.streamer.roadSegsAround?.(px, pz, HOME + 30, 6) || [], end: Math.max(t0 + 4, performance.now() + 1),
      taken: (x, z) => near08(used, x, z),
      put(part, tint, x, y, z, yaw, s) {
        if (n >= MAX) return;
        o3.position.set(x, y - .005, z); o3.rotation.order = 'YXZ'; o3.rotation.set(0, yaw, 0); o3.scale.set(s, s, s);
        put(part, tint, 0); o3.scale.set(1, 1, 1); n++;
      } })) cold = true;
    publish(n); scene.userData.clutterRows = rows;
    moto.count = bikes; moto.instanceMatrix.needsUpdate = moto.instanceColor.needsUpdate = true; moto.boundingSphere = null; if (bikes) moto.computeBoundingSphere();
    return !cold;
  }
  let later = 0, wait = 60, tried = '', known = 0; // the one retry on its way while the ground is still coming in
  const run = () => {
    if (dead) return;
    const g = G(), P = g?.st?.pos;
    { const h = hourNow(), glow = g?.streetlights?.glow; uScN.value = Number.isFinite(glow) ? Math.min(1, glow) : h >= 18 || h < 6.5 ? 1 : h >= 17.5 ? (h - 17.5) * 2 : 0; } // light boxes go on with the street lamps
    if (!P || !g.streamer?.shopsAt) return;
    const tile = Math.round(P.x / 50) + ',' + Math.round(P.z / 50);
    const prior = boards;
    if (tile !== cell || signRev !== g.streamer.signRev || commits !== g.streamer.committedCount || extra !== globalThis.__floorSigns?.shops) {
      signRev = g.streamer.signRev;
      commits = g.streamer.committedCount;
      extra = globalThis.__floorSigns?.shops;
      boards = nearbyShopSigns(g.streamer, extra, Math.round(P.x / 50) * 50, Math.round(P.z / 50) * 50, prior);
    }
    if (!shopClear || landings !== scene.userData.shopLandings || boards !== prior) {
      landings = scene.userData.shopLandings;
      shopClear = shopSpace(landings, boards);
      key = tried = '';
    }
    const seoul = scene.userData.mxSeoul?.(), regional = scene.userData.mx;
    if (tile !== cell || metro !== seoul || local !== regional) {
      cell = tile; metro = seoul; local = regional;
      const exits = entranceSpace(P.x, P.z, R + 50, metro, local);
      exitClear = (x, z, ...a) => !globalThis.__marketFloor?.(x, z, 0) && exits(x, z, ...a);
      key = tried = '';
    }
    const turn = scene.userData.marketFloorTurn || 0; // a market has come or gone (markets/floor.js)
    const h = hourNow(), k = Math.round(P.x / 50) + ',' + Math.round(P.z / 50) + ',' + Math.round(h * 4) + ',' + turn + ',' + (g.streamer.committedCount >> 3) + ',' + (g.streamer.collider?.propObstacles?.length || 0) + ',' + (clear?.version || 0) + ',' + homes.version; // hydrants, poles, subway exits and guide tiles arrive later
    if (k === key || globalThis.__koopRush) return;
    if (later && tried === k) return;
    if (tried !== k) wait = 60; tried = k;
    if (!page) { // painted and shaped once, a piece a frame
      const steps = making ? null : setup(), work = globalThis.__koopWork;
      if (steps && work) making = work.run(steps).then(run, e => console.warn('street-clutter', e));
      else if (steps) while (!steps.next().done);
      if (!page) return;
    }
    key = k;
    // Not all places found yet: go on soon, or less and less often while nothing new comes in. One timer only: every call of the clock
    // below used to start another chain of retries, a hundred rebuilds a second after a while in a place with one cell missing.
    clearTimeout(later); later = 0;
    if (rebuild(P.x, P.z, h)) return;
    wait = spots.size !== known ? 60 : Math.min(4000, wait * 1.5); known = spots.size; key = '';
    later = setTimeout(() => { later = 0; run(); }, wait);
  };
  const tick = setInterval(run, 1000);
  return {
    get count() { return shown + bikes; }, get motorbikes() { return bikes; },
    dispose() { dead = 1; delete scene.userData.clutter; clearInterval(tick); clearTimeout(later); homes.dispose(); page?.dispose(); kinds?.forEach(m => m.geometry.dispose()); material?.dispose(); if (moto) { dress.dispose(); moto.removeFromParent(); moto.geometry.dispose(); moto.material.dispose(); } atlas?.dispose(); },
  };
}

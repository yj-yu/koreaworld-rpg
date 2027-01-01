// Wall signs of dense shopping streets, Myeongdong and Hongdae (STYLES holds what differs): stacks of box signs standing out from the walls, wide names on the bands between floors,
//   film posters on upper walls and lit display posters behind blank street level glass. Used by myeongdong-street.js.
//   Hongdae style: fewer and smaller boxes, more little hanging boards, neon letters and painted boards, live clubs, pubs, vintage wear.
//   Who: real tenants inside the building's own outline (streamer.shopsAt). Names are data, branch endings are left off.
//   Clinics, salons and offices already have boxes from floor-signs.js on their main wall and are only repeated on other walls.
//   Shop fronts without a known tenant get a plain trade word (money exchange, souvenirs, cosmetics): made up, no shop name.
//   Estimates: a tenant's floor, sign sizes, shapes and colours, the number of signs, and where posters hang. The posters are original art
//   (drawn below) and do not belong to the tenant.
import { atOnce, parts } from '../lib/paint-turns.js';
import { hash, inside, isTenant } from './floor-signs.js';

export const FLOOR = 3.6, GROUND = 4.2, TOP_Y = 23;
const GAP = .12;
const SKIP = /약국|동물|약방|은행|상사|무역|용역|산업|시청|식품|흥업|유로텔레콤|트레이딩|그룹|퍼레이션|인터내|엔터테인|의류공장|가판|판매대|노점|사무소|법률|법무|세무|주차|학원|교회|성당|지하|캠퍼스|유니버시티|지점\d|이앤엠|엘엔피|퓨쳐|전자담배/;
const KINDS = [
  ['cafe', /커피|카페|찻집|빙수|디저트|도넛|던킨|파이|로스터|베이커|쟈뎅|망고/], ['pub', /호프|맥주|포차|주점|펍/], ['hair', /헤어|미용|네일|속눈썹|에스테|피어싱|반지/],
  ['optic', /안경|렌즈|옵티컬/], ['money', /환전/], ['song', /노래|코인|PC방|피씨방|씨지브이|CGV/i], ['care', /의원|치과|한의원|병원/], ['stay', /호텔|스테이|호스텔/],
  ['beauty', /스킨|코스메|뷰티|화장|이니스|에뛰드|홀리카|토니모리|네이처|리퍼블릭|아리따움|올리브영|에스쁘아|더샘|클리오|러쉬|메이크|코스마일|AHC|머드/],
  ['wear', /가방|구두|슈즈|스포츠|웨어|패션|스타일|양말|모자|빈티지|금강|휠라|스파오|무신사|스탠다드|스케쳐스|아디다스|컬럼비아|마트GS/],
];
const WORD = { cafe: '카페', pub: '호프', hair: '헤어 네일', optic: '안경 렌즈', money: '환전', song: '', care: '', stay: '', beauty: '화장품', wear: '', food: '', shop: '', photo: '즉석사진', club: '라이브' };
// Board, letters.
const PAL = {
  food: [['#c8201c', '#fff6e0'], ['#f6c51d', '#7a1510'], ['#fbf7ec', '#c8201c'], ['#e4631a', '#fff8ea'], ['#1d1a18', '#f2c45a'], ['#8d1b17', '#ffe9b8'], ['#fbf7ec', '#2a2320']],
  cafe: [['#3a251a', '#f3e4c8'], ['#f7f1e4', '#4a2e1f'], ['#1f4a37', '#f6efdc'], ['#f7f1e4', '#1f4a37']],
  pub: [['#1a1a1c', '#ffd23f'], ['#f2b21a', '#2a1a10'], ['#a11f1a', '#fff2cf']],
  hair: [['#f8f6f3', '#8a3d74'], ['#2a2730', '#f4dfe9'], ['#7c3b8e', '#fdf7ff'], ['#f8f6f3', '#22242a']],
  optic: [['#1357b4', '#fdfdfa'], ['#fdfdfa', '#1357b4'], ['#e9f4f6', '#0d6f78']],
  money: [['#f7cf1f', '#14338c'], ['#14338c', '#ffe25a']],
  song: [['#5a1fa0', '#ffe14d'], ['#e0218a', '#fff6fb'], ['#15151c', '#4ee3e0']],
  care: [['#f8f8f4', '#1b4f9c'], ['#1c5fb8', '#fbf8f2'], ['#f8f8f4', '#0d7a5f']],
  stay: [['#23303f', '#f6e7bd'], ['#f7f5ef', '#23303f']],
  beauty: [['#fbfbf8', '#1e1e20'], ['#f39cb8', '#fffafc'], ['#fbfbf8', '#d8386f'], ['#2f7a4a', '#fbfdf6'], ['#7fcab8', '#ffffff'], ['#fbfbf8', '#2f7a4a'], ['#e0457b', '#fffafc'], ['#c9b2e4', '#2f2150']],
  wear: [['#141416', '#fafaf8'], ['#fafaf8', '#141416'], ['#fafaf8', '#17346e'], ['#b51f24', '#fdfaf6']],
  photo: [['#fafaf8', '#1b1b1d'], ['#f6d6e2', '#8c2a55'], ['#20242c', '#fafaf8']], club: [['#101014', '#ff5a7a'], ['#101014', '#f2f2ee'], ['#5a1410', '#ffd9a0']],
  shop: [['#fafaf8', '#1b1b1d'], ['#1b1b1d', '#fafaf8'], ['#d92f35', '#fffaf4'], ['#fafaf8', '#c8245c'], ['#1a5fb0', '#fafaf8'], ['#f2c230', '#2a2320'], ['#1f8a5a', '#fafaf4']],
};

// Trade words seen all over the area, for fronts whose tenant is not in the data.
export const TRADE = [['환전 両替', 'money'], ['화장품 할인', 'beauty'], ['기념품', 'shop'], ['양말 잡화', 'wear'], ['마스크팩', 'beauty'], ['커피 전문', 'cafe'], ['가방 모자', 'wear'], ['선물 김', 'food'], ['안경 렌즈', 'optic']];

// What makes the areas differ. cut: area names dropped from branch names, skip: more names without a wall sign, kinds: tried first,
//   fill: trade words also on upper floors, pair: wall length for a column at both ends, most: boxes in a column, size: of the boxes, small: spots of little boards along the wall and the wall length each needs,
//   band: share of a floor band with names, film: one wall in so many has a printed film, neon and paint: shares of 10 names.
export const STYLES = {
  myeongdong: { cut: ['명동'], skip: null, kinds: [], trade: TRADE, fill: true, pair: 5, most: 6, size: 1, small: [[.24, 5], [.72, 10]], band: .45, film: 3, films: null, neon: 0, paint: 0 },
  hongdae: {
    cut: ['홍대', '서교', '합정', '상수', '연남'],
    skip: /컴퍼니|커뮤니티|디자인|기획|빌딩|부동산|코퍼레이션|파트너|솔루션|플랜|에듀|연습실|하우징|스테이|건설|엔터|프로덕션|미디어|크리에이|푸드$|테크|시스템|네트웍|글로벌|파크플러스|고시|원룸|이엔티|씨앤|앤씨|커머스/,
    kinds: [['photo', /포토|네컷|사진|인생샷/], ['club', /라이브|클럽|공연|소극장|재즈|댄스|롤러코스터|엘피|LP/], ['pub', /펍|호프|맥주|포차|주점|이자카야|칵테일|와인|비어|막걸리|야키토리|사케|술/], ['song', /노래|코인|게임|오락|PC방|피씨방|만화|방탈출|보드/], ['wear', /빈티지|구제|옷|의류|웨어|스토어|클로젯|스니커/]],
    trade: [['커피', 'cafe'], ['빈티지 의류', 'wear'], ['코인노래방', 'song'], ['생맥주', 'pub'], ['즉석사진', 'photo'], ['헤어', 'hair'], ['소품샵', 'shop'], ['피어싱', 'hair'], ['라이브 펍', 'club'], ['타코야끼', 'food']],
    fill: false, pair: 9, most: 2, size: .88, small: [[.22, 4], [.74, 9]], band: .34, film: 7, films: [4, 5], neon: 4, paint: 3,
  },
};
// Sharosu-gil: small eating places with modest boards, no film posters (photographs: muted, few bright colours, some signs on a painted board).
STYLES.sharosu = { ...STYLES.hongdae, cut: ['서울대', '샤로수', '관악', '낙성대', '봉천'], trade: [['커피', 'cafe'], ['생맥주', 'pub'], ['파스타', 'food'], ['이자카야', 'pub'], ['헤어', 'hair'], ['꽃집', 'shop'], ['디저트', 'cafe'], ['사진관', 'photo'], ['네일', 'beauty'], ['국수', 'food']], pair: 9, small: [[.24, 5]], films: null, film: 0, neon: 3, paint: 4 };
const NEON = ['#ff4f6d', '#ffd9a0', '#58e6ff', '#ff8a3c', '#f6f3ea', '#b88cff', '#7dffb0', '#ffe45e'];
const PAINT = [['#23352f', '#efe6d0'], ['#e9dfc8', '#3a2b20'], ['#7c2f22', '#f3e6cf'], ['#26364a', '#efe9dc'], ['#d3a13a', '#2a2118'], ['#6b4a2e', '#f4e8d2'], ['#efece4', '#1f2a44'], ['#5d6b4e', '#f3efe2']];

// What a wall sign would show for a place name, or '' when the place would not hang one.
export function label(name, style = STYLES.myeongdong) {
  let n = String(name || '').replace(/\(.*?\)|㈜/g, '').replace(/\s+/g, ' ').trim();
  if (SKIP.test(n) || style.skip?.test(n)) return '';
  n = n.replace(/\s*코리아$/, '');
  for (const word of style.cut) { const cut = n.indexOf(word); if (cut >= 2) n = n.slice(0, cut).trim(); }
  n = n.replace(/(직영|점|주|\d+가)$/, m => (n.length - m.length >= 2 && m !== '점' ? '' : m)).replace(/[０-９]/g, '').trim();
  return n.length >= 2 && [...n].length <= 9 ? n : '';
}
export const kindOf = (name, cat, style = STYLES.myeongdong) => style.kinds.find(([, re]) => re.test(name))?.[0] || KINDS.find(([, re]) => re.test(name))?.[0] || (cat === 0 ? 'food' : 'shop');

// One row per sign name of a building: [label, kind, already on the main wall]
export function tenants(shops, style = STYLES.myeongdong) {
  const out = [], had = new Set();
  for (const s of shops) {
    const t = label(s[4], style);
    if (!t || [...had].some(q => q.startsWith(t) || t.startsWith(q))) continue;
    had.add(t); out.push([t, kindOf(s[4], s[3], style), isTenant(s)]);
  }
  return out.sort((a, b) => hash(a[0]) - hash(b[0]));
}

// Two lines for a square board: at a space, between scripts, or in the middle. Short words and Latin words stay whole.
export function halves(name, long) {
  const c = [...name], at = name.indexOf(' ');
  if (at > 0) return [name.slice(0, at), name.slice(at + 1)];
  const turn = c.findIndex((q, i) => i && /[A-Za-z0-9]/.test(q) !== /[A-Za-z0-9]/.test(c[i - 1]));
  if (turn > 1 && c.length > 4 && c.length - turn > 1) return [c.slice(0, turn).join(''), c.slice(turn).join('')];
  if (c.length <= long || /^[A-Za-z0-9&'. ]+$/.test(name)) return [name];
  const m = Math.ceil(c.length / 2);
  return [c.slice(0, m).join(''), c.slice(m).join('')];
}

// Shape of a box sign: width, height and form for one name.
export function shape(name, kind, salt = 0) {
  const n = [...name].length, r = hash(name + salt) % 12;
  if (n <= 5 && r < 4) return [.8, Math.max(1.7, n * .56 + .5), 'tall'];
  if (n <= 4 && r === 4 && (kind === 'cafe' || kind === 'beauty' || kind === 'food')) return [1.15, 1.15, 'disc'];
  if (r < 8) return [1.35, .7, 'wide'];
  return [1.2, 1.15, 'box'];
}

// All signs of one wall. len and height in metres, list from tenants(), taken [t0, t1, y0, y1] of things already on the wall.
//   glass: true when the street level is a plain glass wall. front: true when it has a shop front with an empty name band,
//   low: names that already have a sign there, trade: fill gaps with trade words. open(t): false where a neighbour stands in front.
//   bands: middle heights of the solid wall between the windows from the second floor up, where they are known.
//   Returns { t, y, w, h, form, name, kind } with y the bottom edge above base; form box, tall, wide, disc, small, flat, film, window.
export function wallPlan(len, height, list, taken, { open = () => true, glass = false, front = false, low = [], trade = false, seed = 0, style = STYLES.myeongdong, bands = [] } = {}) {
  const out = [], top = Math.min(TOP_Y, height - .9), TRADE = style.trade;
  const look = name => { const r = hash(name + 'look') % 10; return r < style.neon ? 'neon' : r < style.neon + style.paint ? 'paint' : ''; };
  const free = (t0, t1, y0, y1, g = GAP) => !taken.some(o => t0 < o[1] + g && t1 > o[0] - g && y0 < o[3] + g && y1 > o[2] - g);
  const add = (t, y, w, h, form, name = '', kind = 'shop', half = .16) => {
    if (t - half < .12 || t + half > len - .12 || y + h > top || !free(t - half, t + half, y, y + h)) return false;
    taken.push([t - half, t + half, y, y + h]);
    const how = name && look(name);
    out.push(how ? { t, y, w, h, form, name, kind, look: how } : { t, y, w, h, form, name, kind });
    return true;
  };
  // Name boards on the empty bands over the shop windows, one per 4.5 m bay.
  if (front && len > 3.4) {
    const bays = Math.max(1, Math.round(len / 4.5)), left = list.filter(([n]) => !low.some(q => q.includes(n)));
    if (trade) for (let k = 0; left.length < bays && k < 3; k++) if (hash(seed + 't' + k) % 4) left.push(TRADE[(seed + k * 4) % TRADE.length]);
    for (let i = 0; i < bays && left.length; i++) {
      const t = len * (i + .5) / bays, [name, kind] = left[0], w = Math.min(len / bays - .5, [...name].length * .62 + .7);
      if (w > 1.2 && open(t) && add(t, 3.24, w, .74, 'flat', name, kind, w / 2)) left.shift();
    }
  }
  if (!list.length && trade && front && height > 6.5 && style.fill) list = [0, 5].slice(0, 1 + seed % 2).map(k => TRADE[(seed + k) % TRADE.length]);
  if (list.length && height > 6.5) {
    // Columns at the corners, a third one in the middle of long walls.
    const ends = hash('c' + seed) & 1 ? [.42, len - .42] : [len - .42, .42], cols = len > style.pair ? ends : ends.slice(0, 1);
    if (len > 17) cols.push(len * (.42 + (seed % 5) * .04));
    cols.forEach((t0, c) => {
      const names = c ? [...list].reverse() : list, most = Math.min(style.most, names.length === 1 ? 1 : names.length);
      let y = GROUND + .35 + (hash(seed + 'y' + c) % 4) * .12;
      for (let i = 0; i < most; i++) {
        const [name, kind] = names[i], [w0, h0, form] = shape(name, kind, c), w = w0 * style.size, h = h0 * style.size;
        // Step up past signs, vents and pipes that are already there.
        let done = false;
        for (let k = 0; k < 14 && !done; k++) {
          for (const dt of [0, .5, 1]) {
            const t = t0 < len / 2 ? t0 + dt : t0 - dt;
            if (open(t) && add(t, y, w, h, form, name, kind)) { done = true; break; }
          }
          y += done ? h + .14 : .35;
        }
      }
    });
    // Small boards just over head height, one or two per wall.
    for (const [k, [f, need]] of style.small.entries()) {
      const n = list[(k + seed) % list.length];
      if (len > need && open(len * f)) add(len * f, 2.75, .62, .56, 'small', n[0], n[1]);
    }
    // Wide names on the bands between floors: two thirds of the names, up to 45 % of each band.
    const wide = list.filter(([n], i) => list.length < 3 || (hash(n) + i) % 3);
    for (let f = 2, i = 0; f <= 6 && i < wide.length; f++) {
      if (bands.length && !bands[f - 2]) break;
      const y = bands.length ? bands[f - 2] - .41 : GROUND + (f - 1) * FLOOR - .5;
      let used = 0;
      for (const at of [.32, .68, .5]) {
        if (i >= wide.length) break;
        const [name, kind] = wide[i], w = Math.min(6, len * .5, [...name].length * .66 + .6);
        if (used + w > len * style.band + 1.2 || w < 1.5 || !open(len * at)) continue;
        if (add(len * at, y, w, .82, 'flat', name, kind, w / 2)) { used += w; i++; }
      }
    }
  }
  // A printed film over a few window bays, on about one wall in three.
  if (list.length && len > 7 && height > 12 && hash('f' + seed) % style.film === 0) {
    const w = Math.min(3.6, len * .34);
    for (const at of [.5, .3, .7]) if (open(len * at) && add(len * at, GROUND + FLOOR * .35, w, Math.min(6.4, w * 1.9), 'film', '', list[0][1], w / 2)) { if (style.films) out.at(-1).cell = style.films[seed % style.films.length]; break; }
  }
  // Posters behind plain street level glass, leaving some panes clear.
  if (glass && len > 3) {
    const n = Math.floor((len - .8) / 2.1), step = (len - .8) / Math.max(1, n);
    for (let i = 0; i < n; i++) {
      if (hash(seed + 'w' + i) % 7 < 2) continue;
      const t = .4 + step * (i + .5), w = Math.min(1.5, step - .35);
      if (open(t)) add(t, .5, w, 2.5, 'window', '', '', w / 2);
    }
  }
  return out;
}

// ---- geometry: the shop sign layout (position, normal, uv, color, aSgEm) plus aArt = (u, v, code) for posters and screens ----
export const ART = { none: 0, poster: 16, screen: 32 };
export const CELLS = 8;
export const buffers = () => ({ pos: [], nor: [], uv: [], col: [], em: [], art: [], idx: [] });
export const FIELDS = ['pos', 'nor', 'uv', 'col', 'em', 'art'];

export function signWriter(THREE, atlas) {
  const color = new THREE.Color(), white = [0, 0], cell = [0, 0, 0, 0], known = new Map();
  atlas.solidUv(white);
  const rgb = hex => { let c = known.get(hex); if (!c) { color.set(hex); known.set(hex, c = [color.r, color.g, color.b]); } return c; };
  // Flat rectangle facing (nx, nz), d in front of (x, z), from x0 to x1 to the right as the viewer sees it.
  function quad(B, x, z, nx, nz, d, x0, x1, y0, y1, uv, col, em, art) {
    const o = B.pos.length / 3;
    for (let k = 0; k < 4; k++) {
      const right = k === 1 || k === 2, a = right ? x1 : x0;
      B.pos.push(x + nx * d + nz * a, k < 2 ? y0 : y1, z + nz * d - nx * a);
      B.nor.push(nx, 0, nz); B.col.push(col[0], col[1], col[2]); B.em.push(em);
      if (uv.length === 4) B.uv.push(right ? uv[2] : uv[0], k < 2 ? uv[3] : uv[1]); else B.uv.push(uv[0], uv[1]);
      if (art) B.art.push(right ? art[1] : art[0], k < 2 ? art[2] : art[3], art[4]); else B.art.push(0, 0, 0);
    }
    B.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  function cap(B, x, z, nx, nz, hw, d0, d1, y, up, col) {
    const o = B.pos.length / 3;
    for (const [a, d] of up ? [[-hw, d1], [hw, d1], [hw, d0], [-hw, d0]] : [[-hw, d0], [hw, d0], [hw, d1], [-hw, d1]]) {
      B.pos.push(x + nx * d + nz * a, y, z + nz * d - nx * a);
      B.nor.push(0, up ? 1 : -1, 0); B.col.push(col[0], col[1], col[2]); B.em.push(0); B.uv.push(white[0], white[1]); B.art.push(0, 0, 0);
    }
    B.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  function text(B, x, z, nx, nz, d, str, w, y, h, col, em = 0) {
    const slots = [...str].map(c => [c, atlas.glyph(c)]), adv = slots.reduce((s, [, g]) => s + atlas.adv(g), 0);
    if (!(adv > 0)) return;
    const squeeze = Math.min(1, Math.max(.7, w / (adv * h))), size = Math.min(h, w / (adv * squeeze)), q = size / .78;
    let pen = -adv * size * squeeze / 2;
    for (const [c, g] of slots) {
      const a = atlas.adv(g) * size * squeeze, m = pen + a / 2;
      pen += a;
      if (!g || c === ' ') continue;
      atlas.uv(g, cell);
      quad(B, x, z, nx, nz, d, m - q * squeeze / 2, m + q * squeeze / 2, y - q / 2, y + q / 2, cell, col, em || (col[0] + col[1] + col[2] > 1.2 ? 1.45 : .45));
    }
  }
  // Poster or screen: the part of the 1:2 art cell that fits the w x h panel.
  function art(B, x, z, nx, nz, d, w, y0, h, code, tint = [1, 1, 1], t = 0) {
    const k = w / h / .5, cu = Math.min(1, k) / 2, cv = Math.min(1, 1 / k) / 2;
    quad(B, x, z, nx, nz, d, t - w / 2, t + w / 2, y0, y0 + h, white, tint, 0, [.5 - cu, .5 + cu, .5 - cv, .5 + cv, code]);
  }
  // Closed box around a panel: the four thin sides.
  function rim(B, x, z, nx, nz, hw, d0, d1, y0, y1, col) {
    cap(B, x, z, nx, nz, hw, d0, d1, y1, true, col); cap(B, x, z, nx, nz, hw, d0, d1, y0, false, col);
    for (const e of [-1, 1]) {
      const m = (d0 + d1) / 2, ex = x + nz * hw * e + nx * m, ez = z - nx * hw * e + nz * m;
      quad(B, ex, ez, nz * e, -nx * e, 0, -(d1 - d0) / 2, (d1 - d0) / 2, y0, y1, white, col, 0);
    }
  }
  function disc(B, x, z, nx, nz, d, r, y, col, em) {
    const o = B.pos.length / 3, N = 20;
    for (let k = 0; k <= N; k++) {
      const a = k ? Math.cos(k / N * 6.2832) * r : 0, b = k ? Math.sin(k / N * 6.2832) * r : 0;
      B.pos.push(x + nx * d + nz * a, y + b, z + nz * d - nx * a); B.nor.push(nx, 0, nz); B.col.push(col[0], col[1], col[2]); B.em.push(em); B.uv.push(white[0], white[1]); B.art.push(0, 0, 0);
      if (k) B.idx.push(o, o + k, o + (k % N) + 1);
    }
  }
  // Thin lit frame, as a bent glass tube.
  function tube(B, x, z, nx, nz, d, hw, y0, y1, col) {
    const w = .022;
    for (const y of [y0, y1]) quad(B, x, z, nx, nz, d, -hw - w / 2, hw + w / 2, y - w / 2, y + w / 2, white, col, 1.7);
    for (const e of [-1, 1]) quad(B, x, z, nx, nz, d, hw * e - w / 2, hw * e + w / 2, y0, y1, white, col, 1.7);
  }
  function hoop(B, x, z, nx, nz, T, r, y, col) {
    const N = 20, at = k => [Math.cos(k / N * 6.2832), Math.sin(k / N * 6.2832)];
    for (let k = 0; k < N; k++) {
      const o = B.pos.length / 3;
      for (const [j, d] of [[k, T], [k, -T], [k + 1, -T], [k + 1, T]]) {
        const [a, b] = at(j);
        B.pos.push(x + nx * d + nz * a * r, y + b * r, z + nz * d - nx * a * r); B.nor.push(nz * a, b, -nx * a); B.col.push(col[0], col[1], col[2]); B.em.push(0); B.uv.push(white[0], white[1]); B.art.push(0, 0, 0);
      }
      B.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }

  // wall: { ax, az, rx, rz, nx, nz }. base: ground height. off: metres from the outline to the drawn wall.
  function sign(B, wall, base, off, s) {
    const h1 = hash(s.name + s.kind), neon = s.look === 'neon', matt = s.look === 'paint', pal = neon ? [['#131216', NEON[h1 % NEON.length]]] : matt ? PAINT : PAL[s.kind] || PAL.shop;
    // Neon: a dark board with lit letters and a lit tube round the edge. Painted: a board that gives no light, letters only as bright as paint.
    const [bg, ink] = pal[h1 % pal.length], board = rgb(bg), face = rgb(ink), lit = neon ? .1 : matt ? .06 : .95, pen = neon ? 1.7 : matt ? .1 : 0;
    const edge = h1 & 16 ? rgb('#c9ccce') : rgb('#3b3f44'), word = WORD[s.kind] || '', y0 = base + s.y, y1 = y0 + s.h, ym = (y0 + y1) / 2;
    const x = wall.ax + wall.rx * s.t + wall.nx * off, z = wall.az + wall.rz * s.t + wall.nz * off, { nx, nz } = wall;
    if (s.form === 'film' || s.form === 'window') {
      const code = ART.poster + (s.cell ?? hash(s.t.toFixed(1) + base.toFixed(1)) % 5 + 3), hw = s.w / 2, d = s.form === 'film' ? .1 : .07;
      art(B, x, z, nx, nz, d + .012, s.w - .1, y0 + .05, s.h - .1, code, [[1, 1, 1], [1, .93, .96], [.92, .97, 1], [1, .97, .88]][h1 % 4]);
      const fr = rgb(s.form === 'film' ? '#d9dadb' : '#17181a');
      quad(B, x, z, nx, nz, d, -hw, hw, y0, y1, white, fr, 0);
      return rim(B, x, z, nx, nz, hw, -.02, d, y0, y1, fr);
    }
    if (s.form === 'flat') {
      const hw = s.w / 2;
      if (h1 & 32 && !matt) { // single letters on two rails
        for (const f of [.24, .76]) quad(B, x, z, nx, nz, .07, -hw, hw, y0 + s.h * f - .02, y0 + s.h * f + .02, white, rgb('#4a4e53'), 0);
        return text(B, x, z, nx, nz, .16, s.name, s.w * .96, ym, s.h * .74, neon ? face : rgb(h1 & 64 ? '#fbfaf5' : bg === '#fbfbf8' || bg === '#fafaf8' ? '#fbfaf5' : bg), 1.3);
      }
      quad(B, x, z, nx, nz, .2, -hw, hw, y0, y1, white, board, lit);
      if (neon) tube(B, x, z, nx, nz, .225, hw - .07, y0 + .07, y1 - .07, face);
      rim(B, x, z, nx, nz, hw, -.04, .2, y0, y1, edge);
      return text(B, x, z, nx, nz, .235, s.name, s.w * .9, ym, s.h * .6, face, pen);
    }
    // Box standing out from the wall on two arms, written on both sides.
    const reach = s.form === 'small' ? .16 : .24, cx = x + nx * (reach + s.w / 2), cz = z + nz * (reach + s.w / 2), T = s.form === 'small' ? .06 : .1;
    const own = [...s.name], two = halves(s.name, s.form === 'box' ? 3 : 5);
    for (const e of [-1, 1]) {
      const fx = wall.rx * e, fz = wall.rz * e;
      for (const y of s.h > .8 ? [y0 + .16, y1 - .2] : [ym - .02]) quad(B, x + nx * reach / 2, z + nz * reach / 2, fx, fz, .025, -reach / 2 - .02, reach / 2 + .02, y, y + .045, white, rgb('#5b5f63'), 0);
      if (s.form === 'disc') {
        disc(B, cx, cz, fx, fz, T, s.w / 2, ym, board, lit);
        if (neon) { disc(B, cx, cz, fx, fz, T + .006, s.w * .46, ym, face, 1.5); disc(B, cx, cz, fx, fz, T + .012, s.w * .43, ym, board, lit); }
        if (own.length > 2) { const m = Math.ceil(own.length / 2); text(B, cx, cz, fx, fz, T + .02, own.slice(0, m).join(''), s.w * .66, ym + .19, .32, face, pen); text(B, cx, cz, fx, fz, T + .02, own.slice(m).join(''), s.w * .66, ym - .19, .32, face, pen); }
        else text(B, cx, cz, fx, fz, T + .02, s.name, s.w * .7, ym, .4, face, pen);
        continue;
      }
      quad(B, cx, cz, fx, fz, T, -s.w / 2, s.w / 2, y0, y1, white, board, lit);
      if (neon) tube(B, cx, cz, fx, fz, T + .01, s.w / 2 - .045, y0 + .045, y1 - .045, face);
      const W = s.w * .88, d = T + .02;
      if (s.form === 'tall') {
        const room = s.h - (word ? .52 : .24), step = Math.min(W * .84, room / own.length), y = y1 - .12 - (room - step * own.length) / 2;
        own.forEach((ch, i) => text(B, cx, cz, fx, fz, d, ch, W, y - step * (i + .5), step * .92, face, pen));
        if (word) { quad(B, cx, cz, fx, fz, d, -s.w / 2, s.w / 2, y0, y0 + .3, white, face, matt ? .06 : .8); text(B, cx, cz, fx, fz, d + .012, word, W, y0 + .15, .2, board); }
      } else if (two.length > 1) {
        text(B, cx, cz, fx, fz, d, two[0], W, y0 + s.h * .7, s.h * .36, face, pen);
        text(B, cx, cz, fx, fz, d, two[1], W, y0 + s.h * .3, s.h * .36, face, pen);
      } else if (word && s.form === 'box') {
        text(B, cx, cz, fx, fz, d, s.name, W, y0 + s.h * .64, s.h * .42, face, pen);
        quad(B, cx, cz, fx, fz, d, -s.w / 2, s.w / 2, y0, y0 + s.h * .28, white, face, matt ? .06 : .8); text(B, cx, cz, fx, fz, d + .012, word, W, y0 + s.h * .14, s.h * .19, board);
      } else text(B, cx, cz, fx, fz, d, s.name, W, ym, s.h * .56, face, pen);
    }
    if (s.form === 'disc') return hoop(B, cx, cz, wall.rx, wall.rz, T, s.w / 2, ym, edge);
    quad(B, cx, cz, nx, nz, s.w / 2, -T, T, y0, y1, white, edge, 0);
    quad(B, cx, cz, -nx, -nz, s.w / 2, -T, T, y0, y1, white, edge, 0);
    cap(B, cx, cz, nx, nz, T, -s.w / 2, s.w / 2, y1, true, edge); cap(B, cx, cz, nx, nz, T, -s.w / 2, s.w / 2, y0, false, edge);
  }
  return { quad, cap, rim, text, art, sign, rgb, white };
}

// ---- art atlas: 8 cells (4 x 2) of 256 x 512 px, original drawings. 0 weather, 1 street map, 2 festival, 3 serum, 4 sale, 5 coat,
//   6 lip colours, 7 cream. The middle three quarters of each cell hold the text, since tall screens crop the sides. ----
//   extra(g, cell): draws over some cells for another area.
export const drawArt = (...a) => atOnce(artSteps(...a));
/** the same picture in steps for ../lib/paint-turns.js; extra may answer a generator */
export function* artSteps(cv, lines = [], extra) {
  cv.width = cv.height = 1024;
  const g = cv.getContext('2d');
  if (!g) return false;
  const T = (s, px, col, x, y, w = 184, wt = 800) => { g.fillStyle = col; g.font = `${wt} ${px}px "Noto Sans KR","Noto Sans CJK KR",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, w); };
  const lin = (x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
  const rad = (x, y, r, a, b) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  const R = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const E = (x, y, a, b, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 6.2832); g.fill(); };
  const glow = (x, y, r, c) => { g.fillStyle = rad(x, y, r, c, 'rgba(255,255,255,0)'); g.fillRect(x - r, y - r, r * 2, r * 2); };
  const cell = function* (k, bg, draw) { g.save(); g.translate((k % 4) * 256, (k >> 2) * 512); g.beginPath(); g.rect(0, 0, 256, 512); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, 256, 512); yield* parts(draw()); g.restore(); yield; };
  const cloud = (x, y, s, c) => { E(x, y, 34 * s, 20 * s, c); E(x - 26 * s, y + 8 * s, 24 * s, 15 * s, c); E(x + 28 * s, y + 8 * s, 26 * s, 15 * s, c); };
  yield* cell(0, lin(0, 0, 0, 512, '#0f4aa8', '#3b8fe0', '#a9dcf5'), function* () {
    yield; glow(150, 150, 130, 'rgba(255,236,150,.9)'); E(150, 150, 44, 44, '#ffdf5a'); cloud(96, 190, 1.35, '#ffffff'); cloud(188, 226, .8, 'rgba(255,255,255,.75)');
    yield; T('명동 날씨', 36, '#ffffff', 128, 52); yield; T('MYEONGDONG', 17, '#d8ecff', 128, 84);
    yield; R(34, 290, 188, 76, 12, 'rgba(8,40,96,.45)'); yield; T('미세먼지', 24, '#ffffff', 128, 312);
    yield; g.fillStyle = lin(48, 0, 208, 0, '#2f8bff', '#37c871', '#ffc531', '#f0463c'); g.beginPath(); g.roundRect(48, 336, 160, 12, 6); g.fill(); E(92, 342, 9, 9, '#ffffff');
    yield; for (let i = 0; i < 4; i++) { const x = 52 + i * 51; R(x - 21, 392, 42, 78, 8, 'rgba(255,255,255,.28)'); yield; T(['아침', '낮', '저녁', '밤'][i], 16, '#0c3a78', x, 408, 40); if (i < 2) E(x, 440, 12, 12, '#ffdf5a'); else cloud(x, 438, .42, i === 3 ? '#dfe9f5' : '#ffffff'); }
  });
  yield* cell(1, '#cfdcd4', function* () {
    yield; // The real street lines (Overture Maps), about 1 px per metre.
    yield; const X = x => 128 + (x - 540) * .82, Y = z => 268 + (z - 440) * .95;
    yield; g.lineCap = g.lineJoin = 'round';
    yield; for (const [w, c] of [[15, '#8fa39b'], [10, '#fffdf2']]) for (const [, ...p] of lines) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(X(p[i]), Y(p[i + 1])); g.stroke(); }
    yield; g.fillStyle = '#c3332e'; g.fillRect(0, 0, 256, 74); yield; T('명동 안내도', 34, '#ffffff', 128, 30); yield; T('TOURIST MAP', 16, '#ffe1da', 128, 58);
    yield; for (const [s, x, z, c] of [['예술극장', 548, 280, '#8a4b1c'], ['명동역', 606, 622, '#1f7fc4'], ['명동8나길', 500, 574, '#3a4a48'], ['명동길', 520, 312, '#3a4a48']]) { const w = s.length * 17 + 12; R(X(x) - w / 2, Y(z) - 12, w, 24, 6, c); yield; T(s, 15, '#ffffff', X(x), Y(z) + 1, w - 6, 700); }
    yield; g.fillStyle = '#12313c'; g.fillRect(0, 462, 256, 50); for (let i = 0; i < 4; i++) { E(58 + i * 47, 487, 15, 15, ['#e49031', '#38a169', '#4a90d9', '#d0588f'][i]); yield; T(['식', '숙', '교', '환'][i], 17, '#ffffff', 58 + i * 47, 488, 24); }
  });
  yield* cell(2, lin(0, 0, 0, 512, '#140b3a', '#4a1a78', '#d2467e', '#ffb067'), function* () {
    yield; for (const [x, y, r, c] of [[80, 120, 62, '#ffd76a'], [178, 86, 48, '#7de3ff'], [158, 178, 40, '#ff8fc2']]) for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832; g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .35, y + Math.sin(a) * r * .35); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); E(x + Math.cos(a) * r, y + Math.sin(a) * r, 2.6, 2.6, '#ffffff'); }
    yield; T('명동', 62, '#ffffff', 128, 268); yield; T('빛 거리', 44, '#ffe99a', 128, 322); yield; T('LIGHT FESTIVAL', 18, '#ffffff', 128, 358);
    yield; g.fillStyle = '#1a0f34'; for (let i = 0; i < 12; i++) { const h = 40 + (i * 37 % 60); g.fillRect(i * 22, 512 - h, 21, h); }
    yield; g.fillStyle = '#ffcf70'; for (let i = 0; i < 60; i++) g.fillRect((i * 53) % 254, 512 - 8 - (i * 31) % 62, 4, 5);
    yield; for (let i = 0; i < 6; i++) { const x = 20 + i * 44, y = 410 + Math.sin(i * 1.2) * 8; glow(x, y, 26, 'rgba(255,200,110,.8)'); E(x, y, 11, 14, i & 1 ? '#ff6f52' : '#ffd05c'); }
  });
  const bottle = (x, y, w, h, c0, c1, c2) => { E(x, y + h, w * .72, 10, 'rgba(90,40,40,.22)'); R(x - w / 2, y, w, h, w * .22, lin(x - w / 2, 0, x + w / 2, 0, c1, c0, c0, c2)); R(x - w * .2, y - h * .3, w * .4, h * .32, 5, lin(x - w * .2, 0, x + w * .2, 0, '#e8d3a0', '#fff6da', '#b98f4a')); R(x - w * .36, y + 14, w * .1, h - 34, 5, 'rgba(255,255,255,.75)'); };
  yield* cell(3, lin(0, 0, 256, 512, '#ffe9df', '#ffc9b8', '#f79f93'), function* () {
    yield; glow(128, 250, 170, 'rgba(255,255,255,.95)'); E(128, 404, 108, 26, '#fbe3d8'); R(20, 404, 216, 60, 0, '#f3c0b0'); E(128, 404, 108, 22, '#fff3ec');
    yield; bottle(128, 238, 78, 160, '#ffd8a8', '#e79a5e', '#c97a44'); yield; T('GLOW', 20, '#8a4524', 128, 308, 64); yield; T('SERUM', 15, '#8a4524', 128, 330, 64);
    yield; for (const [x, y, r] of [[50, 210, 13], [206, 240, 17], [212, 330, 9], [44, 330, 10], [66, 270, 6]]) { E(x, y, r, r, 'rgba(255,190,120,.55)'); E(x - r * .3, y - r * .35, r * .3, r * .22, '#ffffff'); }
    yield; T('광채 세럼', 42, '#7c2f22', 128, 72); yield; T('GLOW SERUM', 19, '#a5503e', 128, 112); yield; T('촉촉하게', 24, '#7c2f22', 128, 482);
  });
  yield* cell(4, '#e3203a', function* () {
    yield; g.fillStyle = '#c4122c'; for (let i = -6; i < 10; i++) { g.save(); g.translate(i * 52, 0); g.transform(1, 0, -.5, 1, 128, 0); g.fillRect(0, 0, 24, 512); g.restore(); }
    yield; E(128, 236, 104, 104, '#ffe23f'); yield; T('SALE', 72, '#ffffff', 128, 78, 200, 900); yield; T('최대', 36, '#c4122c', 128, 186); yield; T('50%', 84, '#c4122c', 128, 252, 176, 900);
    yield; T('전 품목', 40, '#ffffff', 128, 392); yield; T('면세 가능', 30, '#ffe23f', 128, 440); yield; T('TAX FREE', 22, '#ffffff', 128, 480);
  });
  yield* cell(5, lin(0, 0, 0, 512, '#d9dcd8', '#eef0ec', '#b9beb8'), function* () {
    yield; E(132, 440, 92, 14, 'rgba(40,40,40,.18)'); g.strokeStyle = '#4b4e50'; g.lineWidth = 4; g.beginPath(); g.arc(128, 122, 11, 2.6, 7.6); g.stroke(); g.beginPath(); g.moveTo(66, 164); g.lineTo(128, 134); g.lineTo(190, 164); g.stroke();
    yield; const p = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };
    yield; p([[70, 160], [44, 350], [68, 356], [88, 230]], '#8d5f38'); p([[186, 160], [212, 350], [188, 356], [168, 230]], '#7a4f2d');
    yield; p([[96, 146], [68, 162], [80, 260], [66, 432], [190, 432], [176, 260], [188, 162], [160, 146], [128, 178]], lin(66, 0, 190, 0, '#8d5f38', '#b98653', '#a87645', '#7a4f2d'));
    yield; p([[96, 146], [128, 262], [128, 178]], '#c99a66'); p([[160, 146], [128, 262], [128, 178]], '#9a6b3e'); p([[108, 150], [128, 224], [148, 150]], '#f2eee6');
    yield; g.strokeStyle = 'rgba(60,34,14,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(128, 262); g.lineTo(128, 432); g.stroke(); R(74, 272, 108, 13, 2, '#6b431f'); R(118, 268, 20, 21, 3, '#d9b36a'); for (const y of [310, 350]) for (const x of [114, 142]) E(x, y, 4, 4, '#3f2712');
    yield; T('NEW', 44, '#23262a', 128, 50, 184, 900); yield; T('SEASON', 25, '#23262a', 128, 88); yield; T('겨울 신상', 34, '#23262a', 128, 478);
  });
  yield* cell(6, lin(0, 0, 256, 512, '#ff6fa3', '#e02f77', '#9c1254'), function* () {
    yield; glow(70, 150, 150, 'rgba(255,200,225,.8)'); ['#b3123a', '#e2415c', '#f2788a', '#8b1a46', '#d9552f'].forEach((c, i) => { const x = 48 + i * 40, y = 262 + (i & 1 ? 20 : 0); R(x - 15, y + 58, 30, 120, 3, lin(x - 15, 0, x + 15, 0, '#2a1420', '#7a5566', '#2a1420', '#160a10')); R(x - 13, y + 34, 26, 28, 2, lin(x - 13, 0, x + 13, 0, '#b98f4a', '#fff0c4', '#a87a35')); g.fillStyle = lin(x - 10, 0, x + 10, 0, c, '#ffb0b8', c); g.beginPath(); g.moveTo(x - 10, y + 36); g.lineTo(x - 10, y - 8); g.quadraticCurveTo(x - 6, y - 30, x + 10, y - 26); g.lineTo(x + 10, y + 36); g.fill(); });
    yield; T('매트 틴트', 44, '#ffffff', 128, 80); yield; T('MATTE TINT', 20, '#ffe1ec', 128, 122); yield; T('5 COLORS', 22, '#ffffff', 128, 162);
  });
  yield* cell(7, lin(0, 0, 0, 512, '#d6f2e4', '#9fdcc3', '#4fae8e'), function* () {
    yield; for (const [x, y, a, s] of [[30, 250, -.6, 1.2], [226, 232, .6, 1.3], [48, 330, -1.1, 1], [214, 326, 1.1, 1]]) { E(x, y, 20 * s, 58 * s, '#2f8a66', a); E(x + 4, y, 6 * s, 50 * s, '#57b38d', a); }
    yield; E(128, 410, 96, 20, 'rgba(12,70,50,.25)'); R(58, 300, 140, 104, 24, lin(58, 0, 198, 0, '#cfe8de', '#ffffff', '#f4fbf8', '#a9cfc0')); R(50, 262, 156, 46, 10, lin(50, 0, 206, 0, '#2d7d5d', '#6cc7a2', '#2d7d5d', '#1c5a42')); yield; T('CICA', 32, '#2d7d5d', 128, 344, 110); yield; T('CREAM', 17, '#2d7d5d', 128, 374, 110);
    yield; T('수분 크림', 44, '#0f4a36', 128, 80); yield; T('CALMING CREAM', 18, '#1d6b50', 128, 120); E(196, 190, 38, 38, '#ffdf3f'); yield; T('1+1', 32, '#c22b2b', 196, 191, 64, 900); yield; T('진정 보습', 30, '#ffffff', 128, 468);
  });
  yield* parts(extra?.(g, cell));
  return true;
}

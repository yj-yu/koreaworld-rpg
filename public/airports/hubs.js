// Floor plans of the four terminals of Incheon and Gimpo that can be walked from the road to the gate. Pure data, no three.
// Outlines, wings and gate bridges are measured on satellite photographs (Esri World Imagery, viewed December 2026). The order of
// counters, departure halls and gate numbers follows the airports' own guides. Storey heights, furniture and the exact place of
// each gate number are estimates. The metre frame is the terminal's: d along the frontage, k towards the road (layout.js).
export const GROUND = .12, UPPER = 7.4, MIDDLE = 3.7;
const { sin, cos, atan2, hypot, abs, max, min, PI, sqrt, round } = Math;
const deg = PI / 180;

// ---- frames: s runs along +d and t towards the apron, on a straight line or on an arc ----
export function straight(d, k, turn = 0) {
  const c = cos(turn), n = sin(turn);
  return { turn, to: (s, t) => [d + s * c + t * n, k + s * n - t * c], from: (x, y) => [(x - d) * c + (y - k) * n, (x - d) * n - (y - k) * c], at(s, t) { const p = this.to(s, t); return straight(p[0], p[1], turn); } };
}
export function arc(d, k, R) {
  return { R, to: (s, t) => { const a = s / R; return [d + (R + t) * sin(a), k - (R + t) * cos(a)]; }, from: (x, y) => [R * atan2(x - d, k - y), hypot(x - d, y - k) - R],
    at(s, t) { const p = this.to(s, t); return straight(p[0], p[1], s / R); } };
}
export const between = (a, b) => straight(a[0], a[1], atan2(b[1] - a[1], b[0] - a[0]));

// ---- areas: one storey each. A band lies in a frame, a disc rounds a joint or a pier head ----
const band = (name, f, s0, s1, t0, t1, y, o = {}) => ({ name, f, s0, s1, t0, t1, y, holes: [], ...o });
const disc = (name, d, k, r, y, o = {}) => ({ name, d, k, r, y, holes: [], ...o });
/** Signed gap to the edge of an area: negative inside. */
export function gap(z, d, k) {
  if (z.r) return hypot(d - z.d, k - z.k) - z.r;
  const [s, t] = z.f.from(d, k);
  return max(z.s0 - s, s - z.s1, z.t0 - t, t - z.t1);
}
const inHole = (z, d, k, pad) => z.holes.some(h => { const [s, t] = h.f.from(d, k); return s > h.s0 - pad && s < h.s1 + pad && t > h.t0 - pad && t < h.t1 + pad; });
export const within = (z, d, k, pad = 0) => gap(z, d, k) <= -pad && !(z.holes.length && inHole(z, d, k, pad));
export function level(z, d, k) {
  if (!z.rise) return z.y;
  const t = z.f.from(d, k)[1];
  return z.y + z.rise * max(0, min(1, t / z.run));
}

const RUN = sqrt(3); // escalators climb at 30 degrees
/** An escalator pair in frame f, whose foot is at t = 0. Cuts its well out of the upper areas. */
function escalator(plan, f, y0, y1, upper, kind) {
  const run = (y1 - y0) * RUN, z = band(kind, f, -1.9, 1.9, -1.4, run + 1.6, y0, { rise: y1 - y0, run, escalator: true });
  for (const a of upper) a.holes.push({ f, s0: -2.1, s1: 2.1, t0: -.4, t1: run + .1 });
  plan.zones.push(z); plan.escalators.push(z);
  return z;
}
/** Departure hall: boarding pass check, trays and scanners and, on international routes, passport gates. 37 m deep. */
export const DEPTH = 37;
function clearance(plan, f, no, lanes, passports, name) {
  const half = lanes * 2.7 + 1.5;
  plan.zones.push(band('clear', f, -half, half, -1.6, DEPTH + 1.6, UPPER, { clear: true, tall: 4.2 }));
  plan.clear.push({ f, no, lanes, half, passports, name });
}

/** Gate positions as seen from above become a door in the nearest outside wall, facing the apron. */
function doors(plan, list) {
  const air = plan.zones.filter(z => z.air);
  plan.gates = list.map(([no, d, k]) => {
    let best = null;
    for (const z of air) {
      const tries = [];
      if (z.r) { const l = hypot(d - z.d, k - z.k); tries.push([(d - z.d) / l, (k - z.k) / l, z.d + (d - z.d) / l * z.r, z.k + (k - z.k) / l * z.r]); }
      else {
        const [s, t] = z.f.from(d, k), a = max(z.s0 + 4, min(z.s1 - 4, s));
        for (const [e, side] of [[z.t0, -1], [z.t1, 1]]) { const f = z.f.at(a, e), p = f.to(0, 0), q = f.to(0, side); tries.push([q[0] - p[0], q[1] - p[1], p[0], p[1]]); }
        if (z.head) for (const [e, side] of [[z.s0, -1], [z.s1, 1]]) { const f = z.f.at(e, max(z.t0 + 4, min(z.t1 - 4, t))), p = f.to(0, 0), q = f.to(side, 0); tries.push([q[0] - p[0], q[1] - p[1], p[0], p[1]]); }
      }
      for (const [nd, nk, wd, wk] of tries) {
        if (air.some(o => o !== z && gap(o, wd + nd * .5, wk + nk * .5) < 2.5)) continue;
        const far = hypot(d - wd, k - wk);
        if (!best || far < best.far) best = { far, nd, nk, d: wd, k: wk };
      }
    }
    return { no, ...best };
  });
}

const base = o => ({ zones: [], escalators: [], clear: [], counters: [], walkways: [], shops: [], belts: [], apron: [], ...o });
const letters = 'ABCDEFGHJKLMNPQR'; // no counter I, as at Incheon

/** The ground floor behind the road doors: a lobby with the way up, and the baggage hall that arriving passengers leave through it. */
function ground(plan, f, half, deep) {
  plan.door = f;
  plan.zones.push(band('lobby', f, -half, half, -.6, 30, GROUND, { tall: MIDDLE - .7, wall: 'front' }));
  plan.zones.push(band('customs', f, -half + 6, -half + 12, 29, 34, GROUND, { tall: 2.9, plain: true }));
  plan.zones.push(band('baggage', f, -half, half, 33, deep + 6, GROUND, { tall: MIDDLE - .7 }));
  plan.exit = { f, s: -half + 9, t: 31.5 };
  for (let i = 0, n = plan.belts.count || 3; i < n; i++) plan.belts.push({ f, s: (i - (n - 1) / 2) * 24 + 5, t: 52, no: i + 1 });
}

function incheon1() {
  const plan = base({ name: '인천공항 제1여객터미널', en: 'Incheon Airport Terminal 1', passports: true, stone: true, period: 45 });
  const C = [10, 583], hall = arc(...C, 474), pier = arc(...C, 570), door = arc(...C, 437).at(-21.2, 0);
  const land = band('checkin', hall, -330, 330, -36, 36, UPPER, { tall: 8.6, wall: 'front' });
  const air = band('air', pier, -497, 497, -28, 28, UPPER, { air: true, tall: 6.4 });
  plan.zones.push(land, air);
  for (const end of [-1, 1]) { const p = pier.to(end * 497, 0); plan.zones.push(disc('air', ...p, 28, UPPER, { air: true, tall: 6.4 })); }
  for (const [a, b] of [[[199, 40], [293, -279]], [[-179, 40], [-271, -279]]]) {
    const f = between(a, b), L = hypot(b[0] - a[0], b[1] - a[1]);
    plan.zones.push(band('air', f, 0, L, -24, 24, UPPER, { air: true, tall: 6.4 }), disc('air', ...b, 36, UPPER, { air: true, tall: 6.4 }));
    for (const s of [70, 160]) plan.walkways.push({ f, s0: s, s1: s + 62 });
  }
  for (const s of [-420, -330, 250, 340]) plan.walkways.push({ f: pier.at(s + 30, 3), s0: -30, s1: 30 });
  ground(plan, door, 44, 100);
  escalator(plan, door.at(-6, 11), GROUND, UPPER, [land], 'up');
  escalator(plan, door.at(12, 100), GROUND, UPPER, [air], 'arrivals');
  // Counters A in the east to N in the west. Halls 1 and 6 exist but stay shut.
  [...'ABCDEFGHJKLMN'].forEach((letter, i) => plan.counters.push({ letter, f: hall.at((6 - i) * 46, -15), length: 34 }));
  for (const [no, s] of [[2, 175], [3, 70], [4, -85], [5, -185]]) clearance(plan, hall.at(s, 35), no, 5, true);
  plan.shops = [[-45, '면세점', 'Duty Free', 28], [38, '면세점', 'Duty Free', 28], [-150, '카페', 'Cafe', 16], [135, '카페', 'Cafe', 16], [-275, '면세점', 'Duty Free', 24], [285, '면세점', 'Duty Free', 24], [-385, '식당', 'Food Court', 22], [400, '식당', 'Food Court', 22]]
    .map(([s, ko, en, w]) => ({ f: pier.at(s * 570 / 542, -27.6), ko, en, w }));
  plan.stores = [[-255, '편의점', 'Convenience Store', 14], [240, '약국', 'Pharmacy', 12], [-23, '환전', 'Currency Exchange', 12], [115, '카페', 'Cafe', 14], [-135, '서점', 'Books', 12]].map(([s, ko, en, w]) => ({ f: hall.at(s, 35.6), ko, en, w, back: true }));
  // Taxi lanes, ends of the lanes on the airport's taxiway, and the paving they run over, all in the terminal's frame.
  plan.apron = [[-110, -300], [120, -300], [-110, -180], [120, -180], [-110, -455], [120, -455], [-400, -455], [420, -455], [-420, -260], [440, -260], [-440, -120], [450, -120], [-540, 20], [560, 40], [-590, 160], [600, 160], [-590, 290], [600, 290], [-470, 350], [490, 350], [-400, 340], [410, 340]];
  plan.kerb = 110;
  plan.exits = [[-882, -455], [-882, 20]]; plan.square = true; plan.keep = [-370, -10, 370, 900];
  plan.paving = [[-900, -500, 670, -40], [340, -60, 670, 60], [380, 0, 670, 400], [-670, -60, -290, 60], [-670, 0, -380, 400], [-900, -30, -640, 50]];
  doors(plan, [[1, 1560, 1115], [2, 1605, 1125], [3, 1650, 1105], [5, 1685, 1055], [6, 1670, 995], [7, 1600, 920], [8, 1525, 840], [9, 1435, 780], [12, 1300, 600], [14, 1345, 490], [15, 1395, 385],
    [16, 1440, 270], [17, 1460, 212], [18, 1425, 165], [19, 1375, 150], [20, 1325, 130], [21, 1295, 170], [22, 1270, 220], [23, 1240, 330], [24, 1215, 440], [26, 1055, 620], [27, 955, 610], [28, 850, 610],
    [29, 630, 550], [30, 595, 440], [31, 570, 330], [32, 540, 220], [33, 515, 165], [34, 470, 130], [35, 415, 130], [36, 385, 180], [37, 370, 215], [38, 385, 270], [39, 425, 380], [40, 470, 490],
    [42, 455, 730], [43, 370, 780], [45, 290, 850], [46, 205, 910], [47, 150, 1005], [48, 130, 1060], [49, 160, 1110], [50, 215, 1120]].map(([n, x, y]) => [n, x / 1.6 - 560, y / 1.6 - 420]));
  return plan;
}

function incheon2() {
  const plan = base({ name: '인천공항 제2여객터미널', en: 'Incheon Airport Terminal 2', passports: true, wood: true, period: 45 });
  const C = [-5, 1597], hall = arc(...C, 1440), door = arc(...C, 1400).at(0, 0);
  const land = band('checkin', hall, -238, 238, -40, 40, UPPER, { tall: 10.5, wall: 'front' });
  const mall = band('mall', arc(...C, 1538), -200, 200, -27, 27, UPPER, { air: true, tall: 7 });
  plan.zones.push(land, mall);
  const o = { air: true, tall: 6.4 };
  const run = (pts, w) => pts.slice(1).forEach((b, i) => {
    const a = pts[i], f = between(a, b);
    plan.zones.push(band('air', f, 0, hypot(b[0] - a[0], b[1] - a[1]), -w, w, UPPER, o));
    if (i) plan.zones.push(disc('air', ...a, w, UPPER, o));
  });
  run([[-408, -330], [-403, -213], [-383, -127], [-340, -60], [-273, -17], [-187, 3], [-7, 13], [173, 3], [260, -20], [333, -67], [370, -133], [390, -213], [400, -323]], 24);
  for (const [w, f] of [[-1, between([-340, -50], [-353, 110])], [1, between([347, -44], [347, 110])]]) {
    plan.zones.push(band('air', f, 0, 160, -26, 26, UPPER, o));
    const b = w < 0 ? [[-353, 110], [-353, 520], [-345, 628]] : [[347, 110], [352, 520], [345, 628]];
    run(b, 26);
    plan.zones.push(disc('air', ...b[0], 26, UPPER, o), disc('air', ...b[2], 50, UPPER, o));
    for (const s of [40, 130, 250, 330]) plan.walkways.push({ f: between(b[0], b[1]), s0: s, s1: s + 62 });
  }
  plan.zones.push(disc('air', -408, -330, 37, UPPER, o), disc('air', 400, -323, 37, UPPER, o));
  for (const [a, b] of [[[-187, 3], [-7, 13]], [[-7, 13], [173, 3]]]) plan.walkways.push({ f: between(a, b), s0: 60, s1: 122 });
  ground(plan, door, 44, 114);
  escalator(plan, door.at(-6, 11), GROUND, UPPER, [land], 'up');
  escalator(plan, door.at(12, 114), GROUND, UPPER, [mall], 'arrivals');
  // West is +d here, so counter A stands at that end.
  [...'ABCDEFGHJKLM'].forEach((letter, i) => plan.counters.push({ letter, f: hall.at((5.5 - i) * 39, -6), length: 40 }));
  clearance(plan, hall.at(98, 39), 1, 7, true); clearance(plan, hall.at(-98, 39), 2, 7, true);
  plan.shops = [[60, '면세점', 'Duty Free', 28], [-60, '면세점', 'Duty Free', 28], [150, '식당', 'Food Court', 24], [-150, '식당', 'Food Court', 24], [28, '카페', 'Cafe', 14], [-30, '서점', 'Books', 14]].map(([s, ko, en, w]) => ({ f: arc(...C, 1512).at(s * .98, .4), ko, en, w }));
  plan.stores = [[0, '환전', 'Currency Exchange', 14], [175, '편의점', 'Convenience Store', 14], [-175, '약국', 'Pharmacy', 12], [30, '카페', 'Cafe', 14]].map(([s, ko, en, w]) => ({ f: hall.at(s, 39.6), ko, en, w, back: true }));
  plan.apron = [[-180, -130], [0, -130], [180, -130], [-240, -250], [240, -250], [-250, -470], [240, -470], [0, -470], [-560, -470], [560, -470], [-540, -240], [530, -240], [-500, -110], [490, -110], [-495, 60], [490, 60], [-495, 300], [490, 300], [-495, 530], [490, 530], [-510, 680], [500, 680], [-430, 770], [420, 770]];
  plan.eaves = true; plan.street = -18.5; plan.half = 238; plan.front = arc(...C, 1400); // clearance.js moves the kerb road clear of this front
  plan.exits = [[-866, -470], [-866, 60], [-866, 300], [-866, 530]]; plan.square = true; plan.keep = [-420, 0, 420, 900];
  plan.paving = [[-880, -520, 620, -25], [400, -40, 620, 830], [-620, -40, -400, 830], [-880, 40, -600, 80], [-880, 280, -600, 320], [-880, 510, -600, 550]];
  const west = [[208, 1390, 1690], [209, 1380, 1600], [210, 1370, 1475], [211, 1370, 1390], [212, 1350, 1290], [213, 1335, 1170], [225, 1350, 1050], [226, 1345, 905], [227, 1310, 750], [228, 1350, 605], [230, 1390, 485], [231, 1430, 340],
    [232, 1460, 250], [233, 1460, 185], [234, 1425, 150], [235, 1380, 140], [236, 1330, 160], [237, 1310, 200], [238, 1300, 265], [239, 1305, 350], [242, 1290, 450], [245, 1210, 600]];
  const rest = [[246, 1075, 660], [248, 935, 665], [249, 825, 660], [251, 715, 660], [252, 610, 665], [254, 480, 660], [256, 300, 545], [257, 235, 355], [258, 250, 255], [260, 260, 190], [261, 235, 150], [262, 185, 135], [263, 140, 150],
    [264, 95, 180], [266, 95, 245], [267, 125, 380], [268, 145, 480], [270, 185, 600], [272, 215, 745], [273, 200, 920], [274, 205, 1045], [275, 205, 1160], [276, 195, 1280], [277, 195, 1380], [278, 190, 1475], [279, 180, 1565], [280, 160, 1640], [290, 150, 1685], [291, 180, 1755]];
  doors(plan, [...west, ...rest].map(([n, x, y]) => [n, x / 1.5 - 520, y / 1.5 - 480]));
  return plan;
}

function gimpo() {
  const plan = base({ name: '김포공항 국내선', en: 'Gimpo Airport Domestic', passports: false, marble: true, period: 60 });
  const door = straight(17, 28), o = { air: true, tall: 6.2 };
  const land = band('checkin', door, -92, 92, 0, 60, MIDDLE, { tall: 3.2, wall: 'front' });
  const third = band('upper', door, -92, 92, 0, 35.5, UPPER, { tall: 6.2, wall: 'front' });
  const block = band('air', straight(22, -45), -47, 47, -1, 67, UPPER, o);
  plan.zones.push(land, third, block, band('air', straight(-10, -73), -295, 295, -12, 12, UPPER, { ...o, head: true }));
  ground(plan, door, 44, 61);
  escalator(plan, door.at(-6, 10), GROUND, MIDDLE, [land], 'up');
  escalator(plan, door.at(8, 12), MIDDLE, UPPER, [third], 'up2');
  escalator(plan, straight(-14, -33), GROUND, UPPER, [block], 'arrivals');
  plan.kerb = 110;
  plan.exits = [-300, -150, 0, 150, 300].map(d => [d, -550]); plan.paving = [[-380, -570, 440, -60]];
  // One long line of counters against the back wall.
  for (let i = 0; i < 8; i++) plan.counters.push({ letter: letters[i], f: door.at((3.5 - i) * 21, 51), line: 18 });
  clearance(plan, door.at(8, 35), 0, 7, false, '국내선 출발');
  for (const s of [-250, -165, 95, 185]) plan.walkways.push({ f: straight(-10, -73), s0: s, s1: s + 58 });
  plan.shops = [[-70, '카페', 'Cafe', 14], [110, '편의점', 'Convenience Store', 14], [-200, '카페', 'Cafe', 12]].map(([d, ko, en, w]) => ({ f: straight(d, -61.4), ko, en, w }));
  plan.stores = [[-70, '식당', 'Food Court', 20], [-45, '카페', 'Cafe', 12], [60, '약국', 'Pharmacy', 10], [78, '서점', 'Books', 10]].map(([s, ko, en, w]) => ({ f: door.at(s, 35.1), ko, en, w, back: true }));
  doors(plan, [[1, -282], [3, -238], [4, -197], [6, -137], [8, -68], [10, -14, 1], [11, 27, 1], [14, 66, 1], [16, 135], [17, 208], [18, 250], [20, 330, 2]].map(([n, d, c]) => [n, d, c === 2 ? -73 : c ? -125 : -100]));
  return plan;
}

function gimpoIntl() {
  const plan = base({ name: '김포공항 국제선', en: 'Gimpo Airport International', passports: true, period: 60 });
  const door = straight(3, 81), o = { air: true, tall: 4.6 };
  const land = band('checkin', door, -78, 78, 0, 74, MIDDLE, { tall: 3.2, wall: 'front' });
  const third = band('upper', door, -60, 76, 20, 60.5, UPPER, { tall: 6.2 });
  const hall = band('air', straight(5, -14), -95, 95, 0, 29, UPPER, o);
  plan.zones.push(land, third, hall, band('air', straight(2.5, -9.5), -302, 302, -1, 11, UPPER, { ...o, head: true }));
  plan.belts.count = 2; plan.exits = [[-923, -128]]; plan.paving = [[-370, -200, 330, -60]];
  ground(plan, door, 34, 86);
  escalator(plan, door.at(-6, 11), GROUND, MIDDLE, [land], 'up');
  escalator(plan, door.at(8, 32), MIDDLE, UPPER, [third], 'up2');
  escalator(plan, straight(-24, -5), GROUND, UPPER, [hall], 'arrivals');
  for (let i = 0; i < 6; i++) plan.counters.push({ letter: letters[i], f: door.at((2.5 - i) * 22, 62), line: 19 });
  clearance(plan, door.at(14, 59.5), 0, 5, true, '국제선 출발');
  plan.shops = [[-62, '면세점', 'Duty Free', 24], [58, '면세점', 'Duty Free', 24], [82, '카페', 'Cafe', 12]].map(([d, ko, en, w]) => ({ f: straight(d, -14.4), ko, en, w }));
  plan.stores = [[-40, '카페', 'Cafe', 14], [-22, '환전', 'Currency Exchange', 10], [52, '식당', 'Food Court', 18]].map(([s, ko, en, w]) => ({ f: door.at(s, 60.1), ko, en, w, back: true }));
  doors(plan, [[34, -148, -60], [35, -25, -80], [36, 48, -80], [37, 89, -80], [38, 172, -60], [39, 240, -60]]);
  return plan;
}

const makers = { ICNT1: incheon1, ICNT2: incheon2, GMPGMP: gimpo, GMPINTL: gimpoIntl }, made = {};
export const hubKey = (code, label) => makers[code + label] && code + label;
/** The plan of a terminal (field code and label), or undefined for a terminal with the ordinary gate hall. */
export function hubPlan(code, label) {
  const key = code + label;
  return made[key] ||= makers[key]?.();
}

/** The counter that takes a flight, by its number. */
export const letterOf = (plan, no) => plan.counters[(no * 7 + (no >> 3)) % plan.counters.length].letter;

const WALL = 18.5; // the gate frame of boarding.js puts the outside wall here
/** The frame boarding.js, service.js and stands.js use for one gate: a small terminal whose door is that gate. */
export function gateFrame(t, g) {
  const ad = -g.nk, ak = g.nd, od = g.d - g.nd * WALL, ok = g.k - g.nk * WALL;
  const u = ad * t.u - ak * t.v, v = ad * t.v + ak * t.u;
  return { x: t.x + od * t.u - ok * t.v, z: t.z + od * t.v + ok * t.u, u, v, w: 0, door: 0, label: t.label, id: null, core: 0, end: 0,
    ry: atan2(-v, u), hub: t, gate: g.no, deck: UPPER, runway: t.runway, link: t.link, ramp: t.ramp, entry: t.entry };
}

// ---- taxi routes from each gate round the piers to the terminal's apron exit ----
function clearLine(plan, a, b, room) {
  const L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(L / 12));
  // A straight band's gap or a disc's distance changes by at most
  // half the segment length from its midpoint. On an arc only the
  // radial coordinate has this bound. Keep sampling all close calls.
  const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, limit = room + L / 2 + 1e-6;
  for (const z of plan.zones) {
    if (!z.air) continue;
    if (z.f?.R) {
      const t = z.f.from(x, y)[1];
      if (max(z.t0 - t, t - z.t1) > limit) continue;
    } else if (gap(z, x, y) > limit) continue;
    for (let i = 0; i <= n; i++) {
      if (gap(z, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) < room) return false;
    }
  }
  const q = plan.keep;
  if (q) for (let i = 1; i <= n; i++) {
    const d = a[0] + (b[0] - a[0]) * i / n, k = a[1] + (b[1] - a[1]) * i / n;
    if (d > q[0] && d < q[2] && k > q[1] && k < q[3]) return false;
  }
  return true;
}
/**
 * Points in the terminal's frame from the pushback point to the taxiway, by the shortest clear way over the plan's apron points.
 * after(p) is what is still to be driven beyond an exit.
 */
export function taxiVia(plan, from, after) {
  const all = [from, ...plan.apron, ...plan.exits], first = all.length - plan.exits.length, best = all.map(() => Infinity), prev = [], done = new Set();
  best[0] = 0;
  for (;;) {
    let i = -1;
    all.forEach((_, j) => { if (!done.has(j) && best[j] < Infinity && (i < 0 || best[j] < best[i])) i = j; });
    if (i < 0) break;
    done.add(i);
    if (i < first) all.forEach((p, j) => {
      const L = hypot(p[0] - all[i][0], p[1] - all[i][1]);
      if (done.has(j) || best[i] + L >= best[j] || plan.square && j >= first && abs(p[1] - all[i][1]) > 1 || !clearLine(plan, all[i], p, 30)) return;
      best[j] = best[i] + L; prev[j] = i;
    });
  }
  let end = first; for (let j = first; j < all.length; j++) if (best[j] + after(all[j]) < best[end] + after(all[end])) end = j;
  const way = []; for (let i = end; i > 0 && i != null; i = prev[i]) way.unshift(all[i]);
  return way;
}

/** Level ground under the arrival level, in the terminal's frame: [d, k, d, k, width]. */
export function hubFloor(plan) {
  const out = [];
  for (const z of plan.zones) if (z.y === GROUND && z.f && !z.escalator && !z.door) {
    const n = Math.max(1, Math.ceil((z.s1 - z.s0) / 45)), mid = (z.t0 + z.t1) / 2;
    for (let i = 0; i < n; i++) out.push([...z.f.to(z.s0 + (z.s1 - z.s0) * i / n, mid), ...z.f.to(z.s0 + (z.s1 - z.s0) * (i + 1) / n, mid), z.t1 - z.t0 + 2]);
  }
  return out;
}

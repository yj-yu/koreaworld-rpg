// Bank branch: a lobby with cash machines behind glass by the door, a number ticket machine, sofas facing a line of five windows
// (one quick window to stand at, four to sit at) and the office behind. Usual layout of a Seoul branch, not of a bank or a real one.
import { createKit } from '../room-kit.js';
import * as A from '../room-goods.js';
import * as P from '../room-parts.js';
const { PI, sin, cos, floor } = Math;

export function bank({ THREE, name, fit, variant, opt }) {
  const W = 11, D = 11, H = 3, low = opt.low, main = ['#23597f', '#2c665c', '#84452f'][variant], soft = ['#6a7986', '#6d807a', '#86705f'][variant], wood = ['#c7a67c', '#b98f63', '#cdb08a'][variant], m = variant === 1 ? -1 : 1;
  const K = createKit(THREE, { W, D, H, low, seed: fit.seed, hour: opt.hour, floor: ['porcelain', '#d2cec5'], wall: ['paint', '#ebe9e3'], ceil: ['acoustic', '#eceae5'], level: 1.02, bounce: .7 });
  const { rnd } = K, solid = [], seats = [], spots = [], cast = [], at = (x, z, yaw = 0, up) => P.local(K, m * x, z, m * yaw, up), go = { seats, solid };
  const NAME = [0, 2, 3, .6], AUTO = [3, 2, 3, .4], ATM = [6, 2, 1, 1], DESK = [7, 2, 1, 1], SIGN = i => [i, 3, 1, .5], NUM = i => [i, 3.5, 1, .5], RATES = [5, 3, 2, 1], TICKET = [7, 3, 1, 1], POSTER = i => [i, 4, 1, 1.5], BANNER = [4, 4, 1, 2], LEAF = i => [5 + (i % 4) * .5, 4 + (i >> 2) * .5, .5, .5], KEYS = [7, 4, 1, 1], FORM = i => [5 + i, 5, 1, 1], CLOCK = [7, 5, 1, 1], PLATE = i => [i % 4, 6 + (i >> 2) * .45, 1, .42], HEAD = [4, 6, 1, .45], TICK = [0, 7.4, 4, .5], NOTE = [6, 6, 1, 1], CASH = [7, 6, 1, 1];
  K.front({ dw: 1.9, dh: 2.35, sill: .02, head: 2.65, frame: '#5b6166' }); P.skirting(K, '#a39d92');

  // ---- ceiling
  for (const x of [-3.9, -1.3, 1.3, 3.9]) for (const z of [-4.3, -.7, 1.1, 2.9, 4.6]) P.panelLight(K, x, z, 1.2, .3, '#fffdf8', 1);
  for (const [x, z] of [[-2.6, .2], [2.6, .2], [0, 3.7]]) P.cooler(K, x, z); P.ceilingBits(K, [[-1.3, 2], [2.6, 2.4], [-3.9, 3.8], [1.3, -4.9]]);
  for (let i = 0; i < 9; i++) P.downlight(K, -4.8 + i * 1.2, -2.35);

  // ---- the windows: desk, glass wings between them, signs with the number being served
  const zf = -2.5, zb = -3.35, win = [-4.4, -2.2, 0, 2.2, 4.4], service = ['빠른 창구', '예금', '예금', '대출', '외환'];
  win.forEach((x, i) => {
    const L = at(x, (zf + zb) / 2), quick = !i, h = quick ? 1.05 : .76, d = zf - zb;
    L.box(0, h - .02, 0, 2.18, .045, d + (quick ? 0 : .1), quick ? '#efede8' : wood, quick ? 'stone' : 'lacquer'); L.box(0, h / 2 - .02, d / 2 - .05, 2.18, h - .04, .05, i % 2 ? '#f0eee9' : '#e8e5de', 'plastic'); L.box(0, .05, d / 2 - .03, 2.18, .1, .06, '#6f7478', 'plastic', { cast: false });
    L.box(0, h * .62, d / 2 - .018, 2.18, .05, .02, main, 'plastic', { cast: false }); for (const s of [-1, 1]) L.box(s * .98, h / 2, -.06, .05, h - .06, d - .1, '#e3e0d8', 'plastic');
    if (!quick) { L.box(-.72, .36, -.2, .42, .66, .5, '#dfe1e0', 'plastic'); for (let q = 0; q < 3; q++) L.box(-.72, .15 + q * .21, -.455, .38, .19, .012, '#d2d5d5', 'plastic', { cast: false }); }
    // milky glass between two customers
    const s = x < 4 ? 1.1 : 0; if (s) { L.box(s, h + .27, .02, .012, .5, d + .1, '#dfe9ea', 'gloss', { cast: false }); L.box(s, h + .53, .02, .03, .02, d + .12, P.CHROME, 'chrome', { cast: false }); }
    // clerk's side
    P.monitor(L, .52, h, -.1, DESK, { ry: PI - .5, w: .5, h: .3 }); P.keyboard(L, .3, h, -.27, PI - .2); P.phone(L, -.62, h, -.24, PI + .2); P.papers(L, -.3, h, -.24, { n: 4, cell: FORM(i % 2) });
    L.box(-.86, h + .05, -.18, .24, .1, .33, '#cfd4d6', 'plastic', { cast: false }); L.box(-.86, h + .11, -.18, .22, .02, .3, '#f7f5ee', 'paper', { cast: false, ry: .04 });
    if (i === 1 || quick) { L.box(-.1, h + .11, -.3, .26, .2, .22, '#e6e8e8', 'plastic', { cast: false }); L.box(-.1, h + .2, -.24, .2, .06, .12, '#33383c', 'plastic', { cast: false }); L.print(-.1, h + .1, -.189, .17, .08, CASH); }
    // customer's side: sign pad, name plate, pen on its stand, leaflets
    L.box(.16, h + .03, .24, .2, .02, .15, '#2a2d31', 'plastic', { rx: .35, cast: false }); L.print(.16, h + .043, .243, .17, .11, PLATE(6), { rx: -PI / 2 + .35, col: '#cfe3ea' }); P.pens(L, -.08, h, .3, '#7d848a'); P.sanitizer(L, .84, h, .28);
    L.sheet((u, v) => [-.55 + (u - .5) * .24, h + v * .1, .3 - v * .05], 1, 1, '#ffffff', 'gloss', { cell: PLATE(i) }); L.box(-.55, h + .05, .235, .24, .1, .006, '#e9eef0', 'gloss', { rx: .45, cast: false, bevel: 0 }); L.box(-.84, h + .1, .26, .15, .2, .05, '#ffffff', 'paper', { cell: LEAF(i + 2), rx: -.2, bevel: 0, cast: false });
    // sign above
    L.box(0, 2.46, .3, 1.5, .34, .05, '#f4f3ef', 'plastic', { cast: false }); L.print(-.36, 2.46, .327, .68, .3, SIGN(i), { lit: true, col: '#d6d6d6' }); L.print(.37, 2.46, .327, .7, .3, NUM(i), { lit: true });
    if (!quick) { P.taskChair(L, 0, -.86, { col: '#3f4852', ry: 0 }); cast.push({ x: m * x, z: zb - .47, yaw: 0, m: 'sit', y0: 0, top: main, role: 'staff' }); clientChair(at(x + .05, zf + .52, PI)); }
    else cast.push({ x: m * x, z: zb - .42, yaw: 0, m: 'staff', y0: 0, top: main, role: 'staff' });
  });
  function clientChair(L) { const c = soft; L.box(0, .405, 0, .48, .09, .47, c, 'leather', { bevel: .028 }); L.sheet((u, v) => [(u - .5) * (.48 - v * .05), .47 + v * .4, -.21 - sin(u * PI) * .05 - v * .09], 5, 3, c, 'leather', { both: true }); for (const s of [-1, 1]) L.tube([[s * .22, .38, .2], [s * .24, .02, .22], [s * .24, .02, -.2], [s * .2, .5, -.25]], .012, P.CHROME, 'chrome', 6); const [x, z] = L.P(0, 0); seats.push([x, z, PI, .45]); solid.push(L.area(-.22, -.24, .22, .2)); }
  solid.push([-W / 2, zb - .05, W / 2, zf + .05]); K.box(0, 2.82, zf - .08, W, .36, .42, wood, 'wood2'); K.box(0, 2.645, zf + .115, W, .02, .04, main, 'plastic', { cast: false }); K.glow(0, 2.632, zf - .1, W - .4, .012, .06, '#fff3df', 1.4);

  // ---- the office wall: name, cabinets, copier, door, notices
  const bz = -D / 2; K.box(0, 1.75, bz + .02, 5.2, 2.4, .04, wood, 'wood2', { cast: false }); K.box(0, 2.1, bz + .05, 3.9, .74, .03, '#f6f5f1', 'plastic', { cast: false }); K.print(0, 2.1, bz + .068, 3.7, .7, 0, NAME, { lit: true, col: '#dadada' });
  for (let i = 0; i < 8; i++) { const x = -3.15 + i * .9; if (Math.abs(x - m * 4.4) < .7) continue; const L = P.local(K, x, bz + .24); L.box(0, .55, 0, .88, 1.1, .44, '#d9dcdc', 'plastic'); for (let r = 0; r < 3; r++) { L.box(0, .2 + r * .35, .222, .85, .33, .012, '#cfd3d4', 'plastic', { cast: false }); L.box(0, .3 + r * .35, .234, .16, .014, .012, P.CHROME, 'chrome', { cast: false }); }
    if (i % 3 === 0) P.binders(L, -.05, 1.1, 0, 9 + i % 4); else if (i % 3 === 1) { P.papers(L, -.2, 1.1, 0, { n: 7 }); L.box(.2, 1.21, 0, .3, .22, .28, '#b98f60', 'paper', { ry: .1 }); } else P.binders(L, .1, 1.1, 0, 7); }
  const cp = at(-3.0 - .95, bz + .45); cp.box(0, .3, 0, .62, .6, .6, '#d9dcdd', 'plastic'); cp.box(0, .82, 0, .64, .42, .62, '#eef0f0', 'plastic'); cp.box(0, 1.08, -.03, .62, .09, .54, '#4a4f54', 'plastic'); cp.box(.12, .62, .3, .4, .02, .22, '#c9cdd0', 'plastic', { cast: false }); cp.glow(.2, 1.045, .31, .14, .05, .01, '#8fd0ea'); for (let r = 0; r < 3; r++) cp.box(0, .13 + r * .17, .304, .56, .15, .012, '#c9cdcf', 'plastic', { cast: false });
  P.door(at(4.75, bz + .02), { col: '#d8d9d6', tag: 'plastic', sideSign: PLATE(5) }); P.clock(at(-3.6, bz + .02), 0, 2.25, CLOCK);

  // ---- cash machine lobby behind glass
  const ax = -W / 2, wall = at(ax + .32, 3.05, PI / 2), len = 3.5; wall.box(0, 2.18, 0, len, .5, .64, main, 'plastic'); wall.print(0, 2.19, .325, len, .46, AUTO, { lit: true, col: '#cfcfcf' }); wall.glow(0, 1.92, .22, len - .1, .02, .06, '#f6fbff', 3);
  for (let k = 0; k < 3; k++) {
    const a = (k - 1) * 1.12, L = at(ax + .32, 3.05 - a, PI / 2);
    L.box(0, .4, .02, .84, .8, .6, '#dfe2e3', 'plastic'); L.box(0, .1, .33, .8, .16, .02, '#5a6065', 'plastic', { cast: false }); L.box(0, 1.4, -.12, .84, 1.06, .36, '#cfd4d6', 'plastic'); L.box(0, .84, .2, .84, .07, .34, '#e9ebea', 'plastic', { rx: .22 });
    L.box(0, 1.36, .075, .56, .46, .05, '#1b1d20', 'gloss', { rx: -.16, cast: false }); L.print(0, 1.36, .103, .5, .39, ATM, { rx: -.16, lit: true, col: '#d9e2e8' }); L.print(-.2, .892, .235, .2, .19, KEYS, { rx: -PI / 2 + .22 }); L.box(.17, .885, .24, .32, .02, .14, '#33383c', 'plastic', { rx: .22, cast: false }); L.box(.17, .895, .24, .28, .012, .1, '#777d82', 'plastic', { rx: .22, cast: false });
    for (const [p, y, c] of [[.33, 1.2, '#4fd38a'], [.33, 1.32, '#f0c04a']]) { L.box(p, y, .068, .1, .05, .03, '#2b2e32', 'plastic', { cast: false }); L.glow(p, y, .085, .07, .012, .004, c); } L.box(0, 1.76, .07, .5, .2, .02, '#f7f6f1', 'plastic', { cast: false }); L.print(0, 1.76, .082, .48, .18, PLATE(7)); K.cyl(...(p => [p[0], 1.88, p[1]])(L.P(.3, .06)), .018, .02, '#15171a', 'gloss', { seg: 8 });
    L.box(-.35, 1.35, .07, .06, .22, .05, '#2b2e32', 'plastic', { cast: false }); L.box(.56, 1.2, .3, .02, 1.3, .62, '#e6edee', 'gloss', { cast: false }); if (!k) L.box(-.56, 1.2, .3, .02, 1.3, .62, '#e6edee', 'gloss', { cast: false }); L.box(.05, .012, .72, .5, .004, .34, main, 'plastic', { cast: false, bevel: 0 });
    const [x, z] = L.P(0, 1.0); spots.push([x, z, 'atm', '🏧']);
  }
  for (const s of [-1, 1]) wall.box(s * (len / 2 + .02), 1.2, 0, .06, 2.4, .66, '#eceae4', 'plastic'); solid.push(wall.area(-len / 2 - .06, -.33, len / 2 + .06, .4));
  const gx = -2.25, g1 = at(gx, 2.15, PI / 2), g2 = at((ax + gx) / 2, .95); P.glassWall(g1, 2.4, 2.4, { frost: 1.0 }); P.glassWall(g2, gx - ax, 2.4, { frost: 1.0, n: 3 }); solid.push(g1.area(-1.2, -.04, 1.2, .04), g2.area(-(gx - ax) / 2, -.04, (gx - ax) / 2, .04));
  { const b = at(ax + .28, .5, PI / 2); P.plant(b, 0, 0, { h: 1.7, kind: 0 }); solid.push(b.area(-.2, -.2, .2, .2)); const c = at(-2.9, 5.18, PI); c.box(0, .42, 0, .4, .84, .3, '#d7dadb', 'plastic'); c.box(0, .87, 0, .42, .05, .32, '#3a3e42', 'plastic', { cast: false }); solid.push(c.area(-.22, -.18, .22, .18)); }

  // ---- waiting sofas, ticket machine
  for (const z of [.45, 2.1]) { P.sofa(at(2.1, z, PI), 5, { ...go, col: soft, pitch: .62 }); }
  const t = at(1.85, 4.2); P.ticketMachine(t, TICKET, main, HEAD); solid.push(t.area(-.23, -.22, .23, .22)); { const [x, z] = t.P(0, .66); spots.push([x, z > 4.9 ? 4.85 : z, 'ticket', '🎫']); }

  // ---- right wall: form desk, leaflets, water, rates
  const rx = W / 2, form = at(rx - .3, 1.75, -PI / 2); form.box(0, .5, 0, 1.7, .96, .5, '#ebe8e1', 'plastic'); form.box(0, 1.0, .03, 1.78, .04, .6, wood, 'lacquer'); form.box(0, 1.13, -.2, 1.74, .24, .1, wood, 'wood2');
  for (let i = 0; i < 6; i++) { form.box(-.7 + i * .28, 1.14, -.12, .22, .2, .06, i % 2 ? '#f7f5ee' : '#e6eef0', 'paper', { cell: FORM(i % 2), rx: -.15, bevel: 0, cast: false }); form.box(-.7 + i * .28, .5, .254, .26, .86, .008, '#dfdcd3', 'plastic', { cast: false }); }
  for (const a of [-.45, .45]) { P.papers(form, a, 1.02, .1, { n: 1, cell: FORM(0), ry: .05 }); P.pens(form, a + .24, 1.02, .06); form.box(a - .24, 1.035, .08, .1, .025, .15, '#3a3f44', 'plastic', { ry: .2, cast: false }); form.cyl(a + .32, 1.035, .18, .035, .024, '#a8322a', 'plastic', { seg: 12 }); } solid.push(form.area(-.89, -.3, .89, .34));
  const rk = at(rx - .2, -.15, -PI / 2); P.rackStand(rk, 1.0, 4, Array.from({ length: 8 }, (_, i) => LEAF(i)), { per: 4 }); solid.push(rk.area(-.5, -.2, .5, .2));
  const wd = at(rx - .24, -1.25, -PI / 2); P.purifier(wd); solid.push(wd.area(-.24, -.2, .24, .24)); { const b = at(rx - .34, 3.35, 0); P.plant(b, 0, 0, { h: 1.9, kind: 2, r: .2 }); solid.push(b.area(-.22, -.22, .22, .22)); const c = at(rx - .32, 4.95, 0); P.plant(c, 0, 0, { h: 1.15, kind: 1, pot: '#4c5257' }); solid.push(c.area(-.2, -.2, .2, .2)); }
  const rw = at(rx, .55, -PI / 2); P.tv(rw, 0, 2.05, 1.5, RATES); P.framed(rw, -1.45, 1.75, .62, .93, POSTER(0)); P.framed(rw, -2.3, 1.75, .62, .93, POSTER(1));
  const lw = at(-rx, -.9, PI / 2); P.framed(lw, -.35, 1.6, .62, .93, POSTER(2)); P.framed(lw, .45, 1.6, .62, .93, POSTER(3)); P.framed(at(-rx, -4.3, PI / 2), 0, 1.6, .7, .7, NOTE);
  { const b = at(-1.55, .55); b.box(0, .02, 0, .6, .03, .22, '#8b9196', 'plastic', { cast: false }); b.print(0, .98, .0, .6, 1.8, BANNER, { rx: 0 }); b.box(0, .98, -.008, .61, 1.82, .008, '#e4e6e6', 'plastic', { cast: false, bevel: 0 }); b.box(0, 1.89, 0, .62, .025, .03, P.CHROME, 'chrome', { cast: false }); solid.push(b.area(-.32, -.12, .32, .12)); }
  // the running notice under the signs
  K.box(m * 1.1, 2.8, zf + .15, 5.6, .24, .05, '#101214', 'plastic', { cast: false }); K.print(m * 1.1, 2.8, zf + .177, 5.5, .2, 0, TICK, { lit: true });

  const counter = [m * win[0], zf + .5];
  const art = (g8, r) => {
    g8(...NAME, P.nameSign(name, '#f6f5f1', main)); g8(...AUTO, P.nameSign('365 자동화 코너', main)); g8(...DESK, P.deskScreen(main, r));
    g8(...ATM, (g, w, h) => { g.fillStyle = '#eaf2f6'; g.fillRect(0, 0, w, h); g.fillStyle = main; g.fillRect(0, 0, w, h * .2); A.words(g, '거래를 선택하세요', w / 2, h * .11, w * .86, h * .1, '#fff'); ['예금 출금', '입금', '계좌 이체', '잔액 조회', '통장 정리', '공과금'].forEach((t, i) => { const x = w * (.05 + (i % 2) * .47), y = h * (.26 + floor(i / 2) * .24); g.fillStyle = i ? '#fff' : '#ffd76a'; g.fillRect(x, y, w * .43, h * .19); g.fillStyle = main; g.fillRect(x, y, 3, h * .19); A.words(g, t, x + w * .22, y + h * .1, w * .36, h * .09, '#22323c'); }); });
    service.forEach((t, i) => { g8(...SIGN(i), (g, w, h) => { g.fillStyle = i ? '#f4f3ef' : main; g.fillRect(0, 0, w, h); g.fillStyle = i ? main : '#fff'; g.beginPath(); g.arc(w * .2, h * .5, h * .34, 0, 7); g.fill(); A.words(g, String(i + 1), w * .2, h * .53, 40, h * .5, i ? '#fff' : main); A.words(g, t, w * .66, h * .53, w * .56, h * .42, i ? '#24303a' : '#fff'); }); g8(...NUM(i), P.led(String([1042, 217, 218, 305, 411][i]), i % 2 ? '#ff5b3a' : '#ff7a2e')); });
    g8(...RATES, (g, w, h) => { g.fillStyle = '#0f2233'; g.fillRect(0, 0, w, h); g.fillStyle = main; g.fillRect(0, 0, w, h * .18); A.words(g, '오늘의 환율 (예시)', w * .5, h * .1, w * .5, h * .12, '#fff'); [['미국 USD', '1,412.5', '1,380.2'], ['일본 JPY 100', '938.4', '917.1'], ['유로 EUR', '1,528.7', '1,493.0'], ['중국 CNY', '196.3', '188.9'], ['영국 GBP', '1,802.6', '1,761.4']].forEach((q, i) => { const y = h * (.27 + i * .155); g.fillStyle = i % 2 ? '#142b3f' : '#183349'; g.fillRect(0, y - h * .075, w, h * .15); A.words(g, q[0], w * .2, y, w * .34, h * .085, '#e9f1f5'); A.words(g, q[1], w * .56, y, w * .24, h * .095, '#ff8a6a'); A.words(g, q[2], w * .84, y, w * .24, h * .095, '#7cc4f4'); }); });
    g8(...TICKET, (g, w, h) => { g.fillStyle = '#eef4f6'; g.fillRect(0, 0, w, h); A.words(g, '번호표를 뽑으세요', w / 2, h * .12, w * .9, h * .1, '#22323c'); [['빠른 창구', '#d9853a'], ['예금, 적금', main], ['대출, 외환', '#51606b']].forEach(([t, c], i) => { g.fillStyle = c; g.fillRect(w * .08, h * (.24 + i * .24), w * .84, h * .2); A.words(g, t, w * .5, h * (.345 + i * .24), w * .7, h * .11, '#fff'); }); });
    const coins = (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) { g.fillStyle = j % 2 ? '#e8b63f' : '#f3cd63'; g.beginPath(); g.ellipse(w * (.22 + i * .18), h * (.72 - j * .06), w * .08, h * .025, 0, 0, 7); g.fill(); } g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(w * .16, h * .6); g.lineTo(w * .84, h * .32); g.stroke(); };
    const house = (g, w, h) => { g.fillStyle = '#fff7e8'; g.fillRect(w * .28, h * .48, w * .44, h * .26); g.fillStyle = '#c25a3c'; g.beginPath(); g.moveTo(w * .2, h * .5); g.lineTo(w * .5, h * .3); g.lineTo(w * .8, h * .5); g.fill(); g.fillStyle = '#6fa5c4'; g.fillRect(w * .36, h * .55, w * .1, h * .08); g.fillRect(w * .55, h * .55, w * .1, h * .19); };
    const card = (g, w, h) => { g.save(); g.translate(w * .5, h * .52); g.rotate(-.18); g.fillStyle = '#fbfbf9'; g.fillRect(-w * .32, -h * .13, w * .64, h * .26); g.fillStyle = '#e0b64c'; g.fillRect(-w * .24, -h * .05, w * .1, h * .05); g.fillStyle = '#8a969e'; g.fillRect(-w * .24, h * .04, w * .4, h * .015); g.restore(); };
    [['목돈 마련 적금', '매달 조금씩, 만기에 한 번에', [main, soft], coins], ['내 집 마련 대출', '창구에서 상담하세요', ['#3b6f8f', '#a9cbd8'], house], ['청년 우대 통장', '만 19세부터 34세까지', ['#5a4a86', '#b7a3d6'], coins], ['체크카드', '교통, 간편 결제', ['#2d7a5e', '#9fd0b0'], card]].forEach(([a, b, c, f], i) => g8(...POSTER(i), A.poster(a, b, c, '#ffffff', f)));
    g8(...BANNER, A.poster('보이스피싱 주의', '의심되면 끊고 112', ['#b63a2c', '#7a1f1a'], '#fff2c8', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(w * .3, h * .3, w * .4, h * .34); g.fillStyle = '#2a2d31'; g.fillRect(w * .34, h * .33, w * .32, h * .24); A.words(g, '!', w / 2, h * .45, 60, h * .2, '#ffcf3a'); ['돈을 보내라고 하면', '안전계좌로 옮기라면', '앱을 깔라고 하면'].forEach((t, i) => A.words(g, t, w / 2, h * (.7 + i * .05), w * .86, h * .035, '#fff', { weight: 600 })); }));
    for (let i = 0; i < 8; i++) g8(...LEAF(i), (g, w, h) => { const c = [main, '#d98f3a', '#4f8f74', '#7a5a9a', '#c2523c', '#3f7ea6', '#8a9a3c', '#54606a'][i]; g.fillStyle = i % 2 ? '#fbfaf5' : c; g.fillRect(0, 0, w, h); g.fillStyle = i % 2 ? c : '#fff'; g.fillRect(0, h * .55, w, h * .2); A.words(g, ['예금', '대출', '연금', '펀드', '카드', '외환', '보험', '청약'][i], w / 2, h * .26, w * .8, h * .26, i % 2 ? c : '#fff'); });
    g8(...KEYS, (g, w, h) => { g.fillStyle = '#4b5157'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const x = i % 4, y = floor(i / 4); g.fillStyle = x === 3 ? ['#c8412f', '#e0b03a', '#3f9a5a', '#8b9196'][y] : '#dfe3e5'; g.fillRect(w * (.07 + x * .23), h * (.07 + y * .23), w * .18, h * .18); if (x < 3) A.words(g, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''][y * 3 + x], w * (.16 + x * .23), h * (.17 + y * .23), 30, h * .13, '#23282c'); } });
    g8(...FORM(0), P.formArt('입출금 신청서')); g8(...FORM(1), P.formArt('거래 신청서')); g8(...CLOCK, P.clockArt);
    ['어서 오세요', '상담 창구', '예금 창구', '대출 상담', '외환 상담'].forEach((t, i) => g8(...PLATE(i), P.plate(t, '#f8f8f5', main))); g8(...PLATE(5), P.plate('관계자 외 출입금지', '#f1f1ee', '#a8322a')); g8(...PLATE(6), P.plate('여기에 서명', '#dbe9ee')); g8(...PLATE(7), P.plate('카드나 통장을 넣으세요', '#fff7df', '#5a3a1c', '비밀번호는 가리고 누르세요'));
    g8(...HEAD, P.nameSign('번호표', main)); g8(...TICK, (g, w, h) => { g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, w, h); g.scale(.3, 1); A.words(g, '모르는 사람이 송금을 부탁하면 직원에게 알려 주세요     영업시간 9:00~16:00', w / .6, h * .53, w * 3.2, h * .66, '#ffa23a'); });
    g8(...NOTE, P.formArt('영업 시간 안내')); g8(...CASH, (g, w, h) => { g.fillStyle = '#22262a'; g.fillRect(0, 0, w, h); A.words(g, '100', w / 2, h * .5, w * .8, h * .6, '#5ff0a0'); });
  };
  return { kit: K, art, W, D, H, solid, seats, spots, cast, counter, c1: main };
}

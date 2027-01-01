import { windowShop } from './shop-window.js';

// Samsung Big Mart, Jaesong market merchant feature (Daangn i99aj28w6bvq).
// The seasonal display stays in place. Measurements, price and hours estimated.
export const site = {
  id: 'market-jaesong', x: 189457.4, z: 264095.5, yaw: -178 * Math.PI / 180,
  sheets: ['shop', 'bigmart', 'raw'],
  hours: [8, 22],
  build(p, open) {
    // The lane rises about 34 cm between the door and the front crates.
    // Keep each stand level, but let its feet follow the slope independently.
    const rise = (x,f) => p.next(x,f).y - p.y;
    const overhead = rise(0,2.1);
    const plinth = [rise(-2.83,2), rise(.91,2), rise(3.64,2)];
    const top = x => plinth[x < 0 ? 0 : x < 2 ? 1 : 2];
    const lift = ([x,y,z]) => [x,y+overhead,z];
    const face = (a,b,c,d,color,lit) => p.face(lift(a),lift(b),lift(c),lift(d),color,lit);
    const sign = (text,x,y,...args) => p.sign(text,x,y+overhead,...args);
    function wall(x,y,f,w,h,...args) {
      const base = y === 0 ? Math.min(rise(x-w/2,f),rise(x+w/2,f)) - .08 : y + overhead;
      p.box(x,base,f,w,y+h+overhead-base,...args);
    }
    const box = (x,y,...args) => p.box(x,y+top(x),...args);
    const iron = 0x423b38, blue = 0x135792, steel = 0x99948c;
    wall(0, 0, .23, 10, 4.24, .41, 0xc9bcb0);
    for (let i = -4; i <= 4; i++) wall(i * 1.08, 2.85, .444, .013, 1.38, .018, steel);
    wall(0, 4.23, .44, 10, .046, .1, iron);
    wall(0, 3.53, .53, 9.68, .25, .16, 0x0085bd);
    for (const [i, ch] of ['삼', '성', '빅', '마', '트'].entries()) {
      const a = (i - 2) * .65;
      wall(a, 3.37, .62, .55, .56, .2, blue);
      sign(ch, a, 3.65, .76, .54, .54, '#29548b', '#ffffff', { face: 8 });
    }
    for (const a of [-3.58,-3.05,-2.52,2.34,2.91,3.48]) {
      const rim = (j, r) => [a + r * Math.cos(j * Math.PI / 8), 3.65 + r * Math.sin(j * Math.PI / 8), .71];
      for (let j = 0; j < 16; j++) {
        face(rim(j,.19), rim(j,.213), rim(j+1,.213), rim(j+1,.19), 0xe7f2fc);
        face(rim(j,.19), rim(j+1,.19), rim(j+1,0), rim(j,0), 0x07669b);
      }
      // White line icons on enamel discs.
      const ink = 0xf0f7ff;
      if (a === -3.58 || a === 3.48) {
        for (const d of [-1,1]) face([a-.1,3.65,.72],[a,3.65+d*.07,.72],[a+.1,3.65,.72],[a,3.65+d*.052,.72],ink);
        wall(a-.05,3.64,.73,.02,.02,.01,ink);
        wall(a+.105,3.61,.73,.025,.08,.01,ink);
      } else {
        const w = a === -2.52 || a === 2.34 ? .08 : .155;
        for (const d of [-1,1]) {
          wall(a+d*w/2,3.57,.73,.014,.16,.01,ink);
          wall(a,3.65+d*.08,.73,w,.014,.01,ink);
        }
        wall(a,3.67,.73,w,.015,.01,ink);
        if (w < .1) wall(a,3.73,.73,.043,.04,.01,ink);
      }
    }
    sign('신선한 상품 친절한 마음', 0, 3.22, .56, 2.38, .22, '#c9bcb0', '#006080');
    for (let i = -5; i < 5; i++) {
      face([i,2.32,2.16],[i+1,2.32,2.16],[i+1,2.88,.5],[i,2.88,.5], i % 2 ? 0xd8565a : 0xe56767, .21);
      wall(i, 2.26, 2.16, .036, .1, .09, iron);
    }
    for (let i = 0; i < 5; i++) {
      const y = 2.36+i*.107, f = 2.06-i*.317;
      wall(0, y, f, 9.99, .012, .023, 0xeb8b85);
    }
    for (let i=0; i<14; i++) {
      const x = -4.76+i*.73;
      wall(x,4.25,.48,.018,.115,.052,iron);
      wall(x,4.36,.62,.026,.024,.34,iron);
      wall(x,4.33,.78,.19,.052,.09,steel);
    }
    wall(0, 2.21, 2.15, 10, .125, .065, 0xa52632);
    wall(0, 2.32, 2.15, 10, .032, .082, steel);
    for (const a of [-4.8,-.72,2.48,4.8]) wall(a, 0, 2.11, .038, 2.33, .04, iron);
    p.solid(0, .35, 9.96, .29, 2.55 + overhead);
    p.next(.91, .67).shop('fruit', '삼성빅마트', 'fruit', 'fruit', { bag: ['귤 한 봉지', 5000] }, 1.3);
    if (!open) {
      wall(0, 0, .475, 9.8, 2.8, .065, steel, { cell: 'shutter' });
      return;
    }
    for (const a of [-3.32, 0, 3.32]) {
      wall(a, 0, .49, 3.29, 2.74, .09, iron, { cell: a > 0 ? 'mart-fridge' : 'mart-cases', lit: .19 });
      wall(a, 2.09, .59, 2.14, .034, .12, 0xfff7d9, { lit: .85 });
    }
    // Dark central doorway and the glass cooler behind the vegetables.
    wall(.51, 0, .55, 2.46, 2.4, .03, iron, { cell: 'mart-entry', lit: .24 });
    for (const a of [-.74,1.78,2.51,3.29,4.07,4.85]) wall(a, 0, .6, .044, 2.5, .085, iron);
    sign('해남 절임 배추 예약 판매', .91, 2.09, 2.24, 2.8, .36, '#fff1da', '#9c222d', { face: 8 });
    sign('20kg (7~9포기)   택배 3~4일 소요', .91, 1.84, 2.24, 2.8, .17, '#ffecbd', '#392624');
    // Raised pallets, a narrow island and two tiers of produce at the right.
    for (const [a,w] of [[-2.83,3.77],[.91,1.24],[3.64,2.15]]) {
      for (const x of [a - w / 2 + .1, a, a + w / 2 - .1]) {
        const base = rise(x,1.42) - .04;
        p.box(x, base, 1.74, .08, top(a)+.26-base, .64, iron);
      }
      box(a, .21, 1.76, w, .08, .77, 0x535656);
      p.solid(a, 1.76, w, .77, 1+top(a));
    }
    for (let i = 0; i < 6; i++) box(-4.31 + .04 * (i%2), .29 + i * .11, 1.8, .63, .115, .58, 0xece1ca, { cell: 'mart-sack' });
    const cartons = [0x31825c,0xf1ddab,0xb8d393,0xf8f1de,0xe3ac49,0x9d563d];
    for (let i = 0; i < 6; i++) {
      const a = -3.66 + i * .49;
      for (let j = 0; j < [5,4,3,3,4,5][i]; j++) {
        box(a, .29 + j * .208, 1.76, .47, .205, .58, cartons[(i+j)%6], { cell: 'pack-' + (i+j)%6 });
        box(a, .31 + j * .208, 2.06, .46, .069, .013, cartons[i]);
      }
      box(a, .41 + i%2 * .17, 2.09, .27, .26, .02, 0xffffee, { cell: 'card' + (1+i%4) });
    }
    for (let j = 0; j < 3; j++) {
      box(-2.14, .97+j*.27, 1.54, .98, .27, .36, 0x72969b, { cell: 'mart-water' });
    }
    for (let i=0; i<4; i++) {
      box(-3.82 + i*.85, .135, 2.14, .28, .3, .02, iron, { cell: 'card' + (i+1) });
    }
    // Cloth wrapped display with a row of jars and a few bags in front.
    box(.91, .38, 1.52, 1.04, .53, .38, 0xb96353);
    for (let i=0;i<3;i++) {
      const x = .57+i*.34;
      box(x, .91, 1.52, .31, .19, .29, 0xa64f1d);
      box(x, 1.1, 1.52, .28, .03, .26, 0x542b1e);
      box(x, .96, 1.676, .14, .07, .01, 0xe5ad5a);
    }
    box(.91,.59,1.73,.42,.25,.016,0xffffff,{ cell: 'card3' });
    for (let i=0;i<5;i++) box(.39+i*.26,.01,2.25,.23,.21,.25,iron,{ cell: 'bags' });
    p.solid(.91,2.25,1.27,.25,.22+top(.91));
    function crate(a, y, f, name, w) {
      box(a, y, f, w, .16, .5, 0x9b4324, { cell: 'crate' });
      p.tray(name, a, top(a) + y + .16, f, w - .04, .46);
    }
    for (const [i, item] of ['apple','onion','tangerine'].entries()) {
      crate(.51 + i * .4, .29, 1.91, item, .39);
      crate(2.95 + i * .69, .29, 1.91, item, .68);
      crate(2.95 + i * .69, .79, 1.52, ['cabbage','lettuce','scallion'][i], .68);
      box(2.95 + i * .69, .53, 1.49, .65, .27, .48, iron);
    }
    // Bagged groceries in the wire trolley at the end of the case stack.
    for (const a of [-1.04,-.78]) box(a, .01, 2.29, .051, .11, .11, iron);
    box(-.91, .12, 2.29, .34, .035, .34, steel);
    box(-.91, .16, 2.29, .28, .4, .29, 0xe8d7bd, { cell: 'bags' });
    for (let i = 0; i < 7; i++) {
      box(-1.08 + i*.056, .14, 2.46, .012, .34, .016, iron);
      box(-.91, .14 + i*.053, 2.46, .35, .012, .016, iron);
    }
    for (const a of [-1.08,-.74]) box(a, .13, 2.12, .018, .74, .018, steel);
    box(-.91, .87, 2.12, .36, .036, .036, iron);
    p.solid(-.91, 2.29, .34, .34, .52+top(-.91));
    p.next(-2.85, 2.68).guest(0, 0, Math.PI);
  },
};
export const create = K => windowShop(K, site, 10, 4.24);

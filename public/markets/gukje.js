// A section of the covered east-west aisle. The block numbers come from
// the directional board. Their precise position along the street is estimated.
import { lane } from './port-lane.js';
const green = 0x47745c, ivory = 0xf0eddb, frame = 0xbac8ce;
const fabric = [0x952436, 0xe58749, 0x3c3547, 0xb64380, 0x493783, 0x165895, 0xd62535, 0xffb038];
function bags({ box }, bay) {
  // Shoulder bags hanging by long leather straps above the shelves.
  box(0, 2.18, 1.12, 2.88, .04, .04, 0x332927);
  for (let i = 0; i < 6; i++) {
    const a = (i - 2.5) * .465, y = 1.58 + .055 * ((i + bay) % 3);
    const c = [0x522a1e, 0x272333, 0x8e573a, 0x171721][(i + bay) % 4];
    for (const side of [-1, 1]) box(a + side * .107, y, 1.12, .022, 2.2 - y, .018, c);
    box(a, y, 1.12, .39, .28, .16, c);
    box(a, y + .06, 1.21, .34, .16, .03, c);
    box(a, y + .11, 1.23, .038, .026, .015, 0xba9860);
  }
  for (let row = 0; row < 3; row++) {
    const f = 1.21 - row * .12, h = .47 + row * .38;
    box(0, h - .05, f, 2.78, .05, .34, 0x453c33);
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * .39, c = [0x352425, 0x151722, 0x7b4a2f, 0xb82539, 0x1a1a1c, 0x8a735e][(i + row * 2 + bay) % 6];
      box(a, h, f, .33, .25, .21, c);
      box(a, h + .11, f + .11, .3, .11, .02, c);
      box(a, h + .11, f + .13, .045, .036, .015, 0xd9ab64);
      for (const s of [-1, 1]) box(a + s * .075, h + .25, f, .02, .085, .02, c);
      box(a, h + .33, f, .17, .02, .02, c);
    }
  }
}
function parasols(p, bay) {
  const { box, face } = p.next(0, -.22);
  box(0, 2.16, 1.16, 2.8, .045, .045, frame);
  for (let i = 0; i < 8; i++) {
    const a = (i - 3.5) * .34, c = fabric[(i + 3 * bay) % 8], y = 2.02 - (i % 3) * .06;
    box(a, y, 1.16, .018, 2.17 - y, .025, 0x352926);
    // Pleats fan out from a ferrule to a scalloped rim.
    const ring = (j, r, dy) => {
      const t = j * Math.PI / 4;
      return [a + Math.cos(t) * r, y + dy, 1.16 + Math.sin(t) * r];
    };
    for (let j = 0; j < 8; j++) {
      const A = ring(j, .012, -.53), B = ring(j + 1, .012, -.53);
      const C = ring(j + 1, .155, j % 2 ? 0 : -.04), D = ring(j, .155, j % 2 ? -.04 : 0);
      face(A,D,C,B,c, j % 2 ? .16 : .03);
    }
    box(a, y + .02, 1.16, .095, .025, .025, 0x242027);
    box(a, y - .035, 1.16, .02, .055, .02, 0x242027);
    box(a, y - .59, 1.17, .016, .07, .016, 0x241f22);
  }
  box(0, 0, 1.05, 2.8, .47, .72, ivory);
  box(0, .36, 1.42, 2.8, .065, .026, 0x3567a1);
  for (let j = 0; j < 3; j++) box((j - 1) * .9, .04, 1.42, .84, .3, .025, 0xe3e5e1);
  for (let i = 0; i < 21; i++) {
    const a = (i - 10) * .13;
    box(a, .47, 1.15, .105, .42 + (i % 4) * .04, .13, fabric[(i * 3) % 8]);
    box(a, .88 + (i % 4) * .04, 1.15, .056, .1, .06, 0x34343b);
  }
  for (const a of [-1.39, 0, 1.39]) box(a, .47, 1.32, .034, .66, .04, frame);
  for (const y of [.53, .65, .77, 1.12]) box(0, y, 1.33, 2.8, .018, .025, frame);
}
function booth(p, left, i, open) {
  const { box, sign, face } = p, tint = left ? 0x13875e : 0x235fb4;
  box(0, 0, .24, 3, 5.9, .1, ivory);
  box(0, 3.41, .32, 2.74, 1.79, .05, 0x86a7b3);
  for (const a of [-1.4, 0, 1.4]) box(a, 3.4, .38, .06, 1.86, .05, green);
  box(0, 4.26, .39, 2.84, .05, .04, green);
  sign((left ? ['가방', '포가방백화점', '여행가방'] : ['양산', '협립양산 대흥우산', '우산'])[i],
    0, 3, .47, 2.96, .62, left ? '#81526e' : '#dd5636', '#fffdf4');
  face([-1.5,2.37,1.55],[1.5,2.37,1.55],[1.5,2.69,.36],[-1.5,2.69,.36],tint);
  face([-1.5,2.69,.36],[1.5,2.69,.36],[1.5,2.37,1.55],[-1.5,2.37,1.55],tint);
  box(0, 2.25, 1.52, 3, .12, .08, tint);
  for (const a of [-1.42, 1.42]) {
    box(a, 2.21, .94, .04, .05, 1.19, frame);
    box(a, 2.24, .45, .05, .42, .055, frame);
  }
  box(0, 2.26, 1.53, 3, .024, .09, ivory);
  const trade = left ? 'handbag' : 'umbrella';
  p.shop(trade + i, left ? '가방' : '양산', trade, 'goods',
    { bag: left ? ['손가방', 15000] : ['접이식 우산', 8000] }, 3);
  if (open) {
    box(0, 0, .31, 2.96, 2.65, .05, 0x27252a, { cell: left ? 'back-clothes' : 'back-goods' });
    box(0, 2.27, .91, 1.65, .04, .05, ivory, { lit: 1 });
    if (left) bags(p, i); else parasols(p, i);
    p.solid(0, left ? 1.12 : .9, 2.76, .52, 1.1);
  } else {
    box(0, 0, .94, 2.96, 2.31, .06, frame, { cell: 'shutter' });
    p.solid(0, .94, 2.88, .08, 2.31);
  }
}
export const site = {
  id: 'market-gukje', x: 180894, z: 273367.08, yaw: -Math.PI / 2 - .013,
  sheets: ['shop', 'backs', 'backs2'], hours: [9, 19],
  build(p, open) {
    const { box, sign, face } = p;
    for (let i = 0; i < 3; i++) {
      booth(p.next(-4.22, 3 - 3 * i, Math.PI / 2), true, i, open);
      booth(p.next(4.03, 3 - 3 * i, -Math.PI / 2), false, i, open);
    }
    // Twin pitched skylight and its exposed underside, with a green truss every bay.
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 4; i++) {
        const a = s * i, y = 6.52 - i * .235;
        box(a, y, 0, .066, .09, 9.12, green);
        if (i === 4) continue;
        const b = a + s, v = y - .235;
        const A = [a,y+.05,-4.5], B = [b,v+.05,-4.5], C = [b,v+.05,4.5], D = [a,y+.05,4.5];
        face(A,B,C,D,0xe1f0e8,.65);
        face(D,C,B,A,0xe1f0e8,.65);
      }
      for (const f of [-4.45,-2.25,0,2.25,4.45]) {
        const A = [0,6.37,f], B = [4*s,5.43,f], C = [4*s,5.56,f], D = [0,6.5,f];
        face(A,B,C,D,green); face(D,C,B,A,green);
        box(3.85*s, 3.25, f, .11, 2.28, .12, green);
      }
    }
    for (const s of [-1,1]) {
      box(3.29*s, 3.25, 1.93, .11, 2.58, .12, green);
      box(1.95*s, 5.08, 1.93, .045, 1, .045, green);
      box(2.84*s, 3.47, -3.85, .09, 2.51, .09, green);
      box(3.37*s, 3.74, -3.85, 1.1, .14, .23, ivory);
      const a = 3.3*s;
      const A = [0,4.12,1.93], B = [a,4.12,1.93], C = [a,4.92,1.93], D = [0,5.48,1.93];
      face(A,B,C,D,0x32695e); face(D,C,B,A,0x32695e);
    }
    for (const [i,t] of [...'국제시장'].entries())
      sign(t, (i-1.5)*1.25, i === 0 || i === 3 ? 4.67 : 4.9, 1.95, .74, .52, '', '#ffffff', { kind: 'letters' });
    sign('← 5공구    A    4공구 →', 0, 4.28, 1.96, 3.65, .32, '#b5da69', '#1e5589');
    sign('주단포목    한복    생활한복    이불', 0, 3.79, -3.85, 5.9, .65, '#f7cf4d', '#352c27');
    box(0, 3.43, -3.85, 6.84, .12, .41, 0xac9e80);
    for (let i = 0; i < 6; i++) {
      box(-2.42 + i * .965, 4.14, -3.85, .949, .14, .1, fabric[(i+4)%8]);
    }
    if (open) { p.guest(-2, -1.1, -Math.PI / 2); p.guest(2.15, 1.2, Math.PI / 2); }
  },
};
export const create = K => lane(K, site);

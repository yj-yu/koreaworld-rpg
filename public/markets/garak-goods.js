// The goods of Garak Market (가락시장): cartons on pallets, nets of onions and cabbages, heaps on the stands, forklifts, carts, cold cases, lamps, number plates.
//   Every piece is a box, straight or narrowing to the top, and all of them are ONE instanced draw. Pictures are 96 px layers painted here; they repeat
//   every carton, so a pallet of forty cartons is one box. Only what is near enough to be seen is sent to the graphics card (choose()).
//   No picture shows a real brand or a photo: the drawings are plain leaves, fruits and words for the kind of goods (추정).
const { sin, cos, PI, min, max, hypot, floor, round } = Math, S = 128, Q = 96;   // drawn on a sheet of 128 units, kept at 96 px: 1.6 MB with mipmaps
export const L = Object.fromEntries('plain lettuce apples carton pallet onions cabbage cabnet redonion tomato cucumber melon tangerine redapple greens radish crate foam fish shells meat dried wheel panel lid curtain board digits signs potato garlic slats rainbow marble tape'.split(' ').map((k, i) => [k, i]));
const N = Object.keys(L).length;
const lin = h => [h >> 16, h >> 8, h].map(v => { v = (v & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const FONT = 'px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

/** paints the layers, giving the frame back after each one (slices in garak.js) */
export function* pictures(THREE) {
  const data = new Uint8Array(Q * Q * 4 * N), c = document.createElement('canvas'); c.width = c.height = Q; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(Q / S, Q / S);
  let s = 11; const r = (a = 1, b = 0) => b + (a - b) * ((s = s * 16807 % 2147483647) / 2147483647);
  const wash = q => { x.globalAlpha = 1; x.fillStyle = q; x.fillRect(0, 0, S, S); }, put = i => data.set(x.getImageData(0, 0, Q, Q).data, i * Q * Q * 4);
  const text = (t, X, Y, h, q, w = 800) => { x.font = `${w} ${h}${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = q; x.fillText(t, X, Y); };
  // round fruits with a light and a dark side; they wrap at the edges so that the picture repeats
  const balls = (bg, n, R, inks, more) => { wash(bg); const P = Array.from({ length: n }, () => [r(S), r(S), R * r(1.12, .88), inks[floor(r(inks.length))]]); for (const [X, Y, q, k] of P) for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) { const u = X + a, v = Y + b; if (u < -R * 2 || v < -R * 2 || u > S + R * 2 || v > S + R * 2) continue; const g = x.createRadialGradient(u - q * .35, v - q * .4, q * .1, u, v, q); g.addColorStop(0, k[0]); g.addColorStop(.55, k[1]); g.addColorStop(1, k[2]); x.fillStyle = g; x.beginPath(); x.arc(u, v, q, 0, 7); x.fill(); more?.(u, v, q); } };
  const strokes = (n, w, l, inks, dir = null) => { for (let i = 0; i < n; i++) { const X = r(S), Y = r(S), a = dir == null ? r(7) : dir + r(.5, -.5), q = inks[floor(r(inks.length))], t = r(6, -6); for (const p of [-S, 0, S]) for (const o of [-S, 0, S]) { x.strokeStyle = q; x.lineWidth = w * r(1.2, .7); x.beginPath(); x.moveTo(X + p, Y + o); x.quadraticCurveTo(X + p + cos(a) * l / 2 + t, Y + o + sin(a) * l / 2 + t, X + p + cos(a) * l, Y + o + sin(a) * l); x.stroke(); } } };
  const net = (q, step, w) => { x.strokeStyle = q; x.lineWidth = w; for (let i = -S; i < S * 2; i += step) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + S, S); x.moveTo(i, 0); x.lineTo(i - S, S); x.stroke(); } };
  const carton = (bg, edge, ink, word, art) => { wash(bg); for (let i = 0; i < 40; i++) { x.globalAlpha = .05; x.fillStyle = i & 1 ? '#000' : '#fff'; x.fillRect(0, r(S), S, r(5)); } x.globalAlpha = 1; art?.(); if (word) text(word, 64, 92, 24, ink); x.fillStyle = 'rgba(20,15,10,.55)'; x.beginPath(); x.ellipse(64, 26, 13, 5, 0, 0, 7); x.fill(); x.strokeStyle = edge; x.lineWidth = 4; x.strokeRect(0, 0, S, S); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, 116, S, 12); };
  const leaf = (X, Y, a, l, q) => { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = q; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .5, -l * .5, 0, -l); x.quadraticCurveTo(-l * .5, -l * .5, 0, 0); x.fill(); x.restore(); };
  const one = (i, f) => { f(); put(i); };
  yield one(L.plain, () => wash('#fff'));
  yield one(L.lettuce, () => carton('#eef0ea', '#a9ada5', '#1f6b36', '쌈채소', () => { for (let i = -2; i < 3; i++) leaf(64 + i * 5, 72, i * .5, 34, i & 1 ? '#3f9a4d' : '#6bb865'); x.fillStyle = '#2f8a45'; x.fillRect(0, 108, S, 8); }));
  yield one(L.apples, () => carton('#d8b98c', '#8c6c45', '#a8231f', '사과', () => { for (const [a, b] of [[48, 56], [72, 52], [60, 66]]) { x.fillStyle = '#c23a2c'; x.beginPath(); x.arc(a, b, 13, 0, 7); x.fill(); } }));
  yield one(L.carton, () => carton('#c69f6e', '#7f603b', '#5b3b1c', '농산물', () => { x.fillStyle = 'rgba(235,220,180,.6)'; x.fillRect(56, 0, 16, S); }));
  yield one(L.pallet, () => { x.clearRect(0, 0, S, S); x.fillStyle = '#e9e4da'; x.fillRect(0, 0, S, 24); x.fillRect(0, 104, S, 24); x.fillStyle = '#b3a99a'; for (const a of [0, 53, 106]) x.fillRect(a, 24, 22, 80); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 24, S, 5); strokes(18, 1, 40, ['rgba(60,40,20,.5)'], 0); x.globalCompositeOperation = 'destination-out'; x.fillRect(22, 29, 31, 75); x.fillRect(75, 29, 31, 75); x.fillStyle = '#000'; x.fillRect(22, 29, 31, 75); x.fillRect(75, 29, 31, 75); x.globalCompositeOperation = 'source-over'; });
  yield one(L.onions, () => balls('#5b3a1c', 34, 15, [['#f1c98a', '#c98a3e', '#7a4a1c'], ['#e8b873', '#b87a34', '#6a3e18']]));
  yield one(L.cabbage, () => balls('#2e4a22', 13, 27, [['#e4edc4', '#a9c77e', '#567f3c'], ['#dbe8b4', '#98bd70', '#4b7535']], (u, v, q) => { x.strokeStyle = 'rgba(238,245,215,.75)'; x.lineWidth = 1.6; for (const a of [-.9, 0, .9]) { x.beginPath(); x.moveTo(u, v + q * .8); x.quadraticCurveTo(u + a * q * .6, v, u + a * q * .8, v - q * .6); x.stroke(); } }));
  yield one(L.cabnet, () => { balls('#28431f', 13, 27, [['#dfe9bd', '#9dbf74', '#4b7537']]); net('rgba(20,120,70,.8)', 8, 1.3); });
  yield one(L.redonion, () => { balls('#3a0d10', 34, 15, [['#e8a35c', '#b5662b', '#5b2412'], ['#dd9450', '#a65a26', '#54200f']]); net('rgba(158,44,40,.7)', 6, 1.3); });
  yield one(L.tomato, () => balls('#5a1008', 26, 17, [['#ff9a80', '#d8301c', '#7d140a']], (u, v, q) => { for (let a = 0; a < 5; a++) leaf(u, v, a * 1.256, q * .5, '#3c7a2c'); }));
  yield one(L.cucumber, () => { wash('#1c3a16'); strokes(46, 9, 46, ['#3f7a2e', '#2f6424', '#5b9340', '#4c8636'], 0); strokes(20, 1.5, 40, ['#a5c97e'], 0); });
  yield one(L.melon, () => balls('#16240f', 7, 38, [['#6fa552', '#2f6b2b', '#143a16']], (u, v, q) => { x.strokeStyle = 'rgba(12,36,14,.85)'; x.lineWidth = 4; for (const a of [-.7, -.25, .25, .7]) { x.beginPath(); x.moveTo(u, v - q * .95); x.quadraticCurveTo(u + a * q * 1.5, v, u, v + q * .95); x.stroke(); } }));
  yield one(L.tangerine, () => balls('#7a3a06', 30, 16, [['#ffd08a', '#f0922a', '#a5520c']], (u, v) => { x.fillStyle = '#4d7a2c'; x.fillRect(u - 2, v - 2, 4, 4); }));
  yield one(L.redapple, () => balls('#4a0e0a', 26, 17, [['#ffb59a', '#c9302a', '#6a0f0e'], ['#ffd59a', '#d4553a', '#74160e']], (u, v) => { x.fillStyle = '#4a2f18'; x.fillRect(u - 1, v - 6, 2, 7); }));
  yield one(L.greens, () => { wash('#1d3a16'); strokes(150, 5, 30, ['#3f8a36', '#57a548', '#2d6a28', '#76bb58', '#95cf72']); strokes(40, 1.4, 24, ['#d8ecc0']); });
  yield one(L.radish, () => { wash('#5c6151'); x.lineCap = 'round'; for (let i = 0; i < 20; i++) { const X = r(S), Y = r(S), a = r(.35, -.35), l = r(46, 34), f = i & 1 ? 1 : -1; for (const p of [-S, 0, S]) for (const o of [-S, 0, S]) { const at = (k, w, q, d = 0) => { x.strokeStyle = q; x.lineWidth = w; x.beginPath(); x.moveTo(X + p, Y + o + d); x.lineTo(X + p + cos(a) * l * k * f, Y + o + d + sin(a) * l * k * f); x.stroke(); }; at(1, 21, '#8d927f'); at(1, 18, '#dcdccf'); at(.96, 9, '#f6f5ec', -3); at(.12, 17, '#b9cc96'); at(.02, 11, '#7f9f55'); } } x.lineCap = 'butt'; net('rgba(235,240,235,.55)', 9, 1); });
  yield one(L.crate, () => { wash('#4a4a4a'); x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, S, 17); x.fillRect(0, 106, S, 16); for (const y of [44, 74]) x.fillRect(0, y, S, 9); for (let a = 2; a < S; a += 15.7) x.fillRect(a, 0, 6, 118); x.fillRect(0, 0, 9, 122); x.fillRect(119, 0, 9, 122); x.fillStyle = '#fff'; x.fillRect(0, 0, S, 7); x.fillStyle = '#e6e6e6'; x.fillRect(38, 17, 52, 22); x.fillStyle = '#161616'; x.beginPath(); x.roundRect(45, 21, 38, 12, 6); x.fill(); x.fillStyle = '#1c1c1c'; x.fillRect(0, 122, S, 6); });
  yield one(L.foam, () => { wash('#f2f4f3'); for (let i = 0; i < 260; i++) { x.fillStyle = i & 1 ? '#e2e6e5' : '#fff'; x.fillRect(r(S), r(S), 3, 3); } x.fillStyle = '#c4cac9'; x.fillRect(0, 30, S, 3); x.fillStyle = '#d5dad8'; x.fillRect(0, 118, S, 10); x.fillRect(0, 0, 4, S); text('수산물', 64, 78, 22, '#2b5f94'); });
  yield one(L.fish, () => { wash('#b9cbd4'); for (let i = 0; i < 200; i++) { x.fillStyle = i % 3 ? '#dbe6eb' : '#93aab6'; x.fillRect(r(S), r(S), 5, 4); } for (let i = 0; i < 4; i++) { const X = 4 + (i & 1) * 9, Y = 16 + i * 31, g = x.createLinearGradient(0, Y - 13, 0, Y + 13); g.addColorStop(0, '#16293b'); g.addColorStop(.42, '#5d7c90'); g.addColorStop(.62, '#c3d0d6'); g.addColorStop(1, '#e8eef0'); x.fillStyle = g; x.beginPath(); x.ellipse(X + 48, Y, 47, 13, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(X + 88, Y); x.lineTo(X + 112, Y - 12); x.lineTo(X + 106, Y); x.lineTo(X + 112, Y + 12); x.fill(); x.fillStyle = '#f3f3ee'; x.beginPath(); x.arc(X + 11, Y - 3, 4, 0, 7); x.fill(); x.fillStyle = '#0c0f12'; x.beginPath(); x.arc(X + 11, Y - 3, 2.4, 0, 7); x.fill(); x.strokeStyle = 'rgba(15,30,45,.6)'; x.lineWidth = 2; x.beginPath(); x.arc(X + 14, Y, 11, -1, 1); x.stroke(); } });
  yield one(L.shells, () => balls('#2c2a26', 52, 11, [['#e5dcc8', '#a3927a', '#4d4234'], ['#cfd0cc', '#83857f', '#393b38'], ['#f0c9a4', '#c07f55', '#5b3220']], (u, v, q) => { x.strokeStyle = 'rgba(40,30,20,.4)'; x.lineWidth = 1; for (const a of [.35, .6, .85]) { x.beginPath(); x.arc(u, v + q * .8, q * a * 1.5, 3.7, 5.7); x.stroke(); } }));
  yield one(L.meat, () => { wash('#f3eceb'); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const X = 4 + i * 42, Y = 3 + j * 32; x.fillStyle = '#b3202c'; x.beginPath(); x.roundRect(X, Y, 37, 26, 7); x.fill(); x.save(); x.clip(); strokes(26, 1.4, 12, ['#f0b6b0', '#d6656a', '#f7dcd6']); x.fillStyle = '#f1d9d0'; x.fillRect(X, Y, 37, 4); x.restore(); } });
  yield one(L.dried, () => { wash('#6d5232'); strokes(260, 3, 12, ['#d9c08e', '#b08e58', '#efe0b8', '#8d6c3e', '#c9cdcb']); });
  yield one(L.wheel, () => { x.clearRect(0, 0, S, S); for (const [q, R] of [['#141414', 62], ['#2a2a2a', 50], ['#c9a23a', 32], ['#8a6c1f', 12]]) { x.fillStyle = q; x.beginPath(); x.arc(64, 64, R, 0, 7); x.fill(); } });
  yield one(L.panel, () => { wash('#fff'); x.fillStyle = '#d2d2d2'; x.fillRect(0, 96, S, 32); x.fillStyle = '#2c2c2c'; for (let y = 24; y < 70; y += 11) x.fillRect(24, y, 80, 5); x.strokeStyle = '#9a9a9a'; x.lineWidth = 3; x.strokeRect(3, 3, 122, 122); });
  yield one(L.lid, () => { wash('#fff'); x.fillStyle = '#e3d8bf'; x.fillRect(54, 0, 20, S); x.fillStyle = '#8d8778'; x.fillRect(0, 62, S, 3); x.strokeStyle = '#a39c8b'; x.lineWidth = 5; x.strokeRect(0, 0, S, S); });
  yield one(L.curtain, () => { for (let a = 0; a < 8; a++) { x.fillStyle = ['#5fa588', '#4b9074', '#70b397', '#559b7e'][a % 4]; x.fillRect(a * 16, 0, 16, S); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(a * 16 + 3, 0, 3, S); } });
  yield one(L.board, () => wash('#071018'));
  yield one(L.digits, () => { wash('#fff'); x.clearRect(0, 0, S, S); for (let i = 0; i < 10; i++) text(String(i), 16 + i % 4 * 32, 17 + floor(i / 4) * 32, 31, '#1f2a2e'); });
  yield one(L.signs, () => { [['#8c1c2c', '축산'], ['#175a8c', '수산'], ['#6b4b1e', '건어물'], ['#1f6b42', '채소']].forEach(([q, t], i) => { x.fillStyle = q; x.fillRect(0, i * 32, S, 32); text(t, 64, i * 32 + 17, 27, '#fff'); }); });
  yield one(L.potato, () => balls('#3d2c18', 34, 15, [['#e2c48e', '#b08a50', '#5f4524'], ['#d6b47a', '#a07a44', '#54391c']]));
  yield one(L.garlic, () => { balls('#6b5a44', 44, 12, [['#fffaf0', '#e3d6c4', '#96836e'], ['#f7e8ea', '#d8bfc4', '#8a6f74']]); net('rgba(210,60,40,.55)', 9, 1.2); });
  yield one(L.slats, () => { x.clearRect(0, 0, S, S); for (let a = 0; a < 6; a++) { x.fillStyle = ['#efe9de', '#d9cfbf', '#e6dccb', '#cdbfa9'][a % 4]; x.fillRect(0, a * 21.33 + 2, S, 16); } strokes(24, 1, 50, ['rgba(70,45,20,.45)'], 0); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; for (let a = 0; a < 6; a++) x.fillRect(0, a * 21.33 + 18, S, 5.4); x.globalCompositeOperation = 'source-over'; });
  yield one(L.rainbow, () => ['#e0483c', '#ef8f2f', '#f2d23c', '#52ad54', '#2f86c9', '#5a4fa8', '#d85c9b', '#f4f1e6'].forEach((q, i) => { x.fillStyle = q; x.fillRect(i * 16, 0, 16, S); }));
  yield one(L.marble, () => { wash('#d9d0cd'); strokes(60, 6, 30, ['#c9b7b2', '#e4d6d0', '#b9a19b'], .5); strokes(60, 1.6, 26, ['#fff6f0', '#fffaf5', '#f3ddd4'], .6); strokes(16, 5, 46, ['#fff4ea'], .4); });
  yield one(L.tape, () => { wash('#fff'); x.fillStyle = 'rgba(0,0,0,.42)'; x.fillRect(0, 62, S, 3); x.fillRect(0, 0, S, 3); x.fillRect(0, 0, 3, S); x.fillStyle = 'rgba(190,150,90,.5)'; x.fillRect(0, 52, S, 22); x.fillStyle = 'rgba(0,0,0,.42)'; x.fillRect(0, 62, S, 2); x.fillStyle = '#c8372c'; x.fillRect(88, 0, 5, S); });
  const t = new THREE.DataTexture(data, Q, Q);   // the bundle has no DataArrayTexture; the renderer goes by these marks (as app-ext/block-draw.js)
  Object.assign(t, { isDataTexture: false, isDataArrayTexture: true, layerUpdates: new Set(), addLayerUpdate(i) { this.layerUpdates.add(i); }, clearLayerUpdates() { this.layerUpdates.clear(); }, wrapR: 1001, flipY: false, unpackAlignment: 4 }); t.image = { data, width: Q, height: Q, depth: N }; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; let sent = false; t.onUpdate = () => { sent = true; };
  return { map: t, /** writes on the price board: lines of words */ board(lines) { wash('#071018'); lines.forEach(([t, q, h], i) => text(t, 64, 18 + i * 31, h || 21, q)); put(L.board); if (sent) t.addLayerUpdate(L.board); t.needsUpdate = true; } };
}

/** The list of boxes. at() sets a frame, box() stands a box on it. All in the plan's metres; y over the yard. */
export function heap(ground, world, south) {
  const R = []; let F = [0, 0, 0, 0, -1], room = 0;
  const H = {
    list: R, trays: [],
    /** a heap of real shapes on the frame (garak-fresh.js): name of the cell, its foot at x, y, z */
    tray(name, x, y, z, w, d, more) { const a = F[2], X = F[0] + x * cos(a) + z * sin(a), Z = F[1] - x * sin(a) + z * cos(a), [wx, wz] = world(X, Z); H.trays.push({ name, x: wx, y: ground(X) + F[3] + y, z: wz, yaw: south + a, w, d, ...more }); return H; },
    /** s, t of the plan, turn (0: front to the south), y over the yard, mover: number of the vehicle it rides on (then s, t are its own metres) */
    at(s, t, turn = 0, y = 0, mover = -1) { F = [s, t, turn, y, mover]; return H; },
    /** what follows stands in a lit room (4) or not (0) */
    room(k) { room = k; return H; },
    /** x right, z to the front, y up. side, top: pictures; m, h: metres of one picture across and up; taper: size of the top; glow: 1 lamp, 2 lit case, 3 board, 4 in a room that is lit all day, 5 the ceiling of the big hall */
    box(col, x, y, z, w, h, d, { side = L.plain, top = side, m = 1, mh = m, taper = 1, glow = 0, turn = 0, cell = -1, made = null } = {}) {
      const a = F[2], X = F[4] < 0 ? F[0] + x * cos(a) + z * sin(a) : x, Z = F[4] < 0 ? F[1] - x * sin(a) + z * cos(a) : z, c = lin(col); let P;
      if (F[4] < 0) { const [wx, wz] = world(X, Z); P = [wx, ground(X) + F[3] + y, wz, south + a + turn]; } else P = [X, F[3] + y, Z, turn];
      R.push({ P, S: [w, h, d, taper], C: [...c, side + 64 * top], D: [m, mh, F[4], (glow || room) + (cell + 1) * 8], size: max(w, h, d), s: X, t: Z, made, ang: a + turn }); return H;
    },
  };
  return H;
}

const VERT = `attribute vec4 iP,iS,iC,iD; varying vec3 vCol; varying vec3 vUvl; varying float vGlow; varying float vLow; varying vec3 vAt; uniform vec4 uMove[MV];`;
const BEGIN = `float nTap=mix(1.,iS.w,position.y); vec3 q=vec3(position.x*iS.x*nTap,position.y*iS.y,position.z*iS.z*nTap); float a0=iP.w;
vec3 transformed=vec3(cos(a0)*q.x+sin(a0)*q.z,q.y,-sin(a0)*q.x+cos(a0)*q.z)+iP.xyz; if(iD.z>-.5){vec4 M=uMove[int(iD.z+.5)];float c=cos(M.w),s=sin(M.w);transformed=vec3(c*transformed.x+s*transformed.z,transformed.y,-s*transformed.x+c*transformed.z)+M.xyz;}
bool up=abs(normal.y)>.5; float lenU=abs(normal.x)>.5?iS.z:iS.x,lenV=up?iS.z:iS.y; float g=mod(iD.w,8.),cell=floor(iD.w/8.)-1.;
float nu=max(1.,floor(lenU/iD.x+.5)),nv=max(1.,floor(lenV/(up?iD.x:iD.y)+.5)); float ly=up?floor(iC.w/64.):mod(iC.w,64.);
vec2 u2=uv*vec2(nu,nv); if(cell>-.5){if(ly==${L.signs}.)u2=vec2(uv.x,1.-(cell+1.-uv.y)/4.);else u2=vec2((mod(cell,4.)+uv.x)/4.,1.-(floor(cell/4.)+1.-uv.y)/4.);}
vUvl=vec3(u2.x,1.-u2.y,ly); vCol=iC.rgb; vGlow=g; vLow=up?1.:position.y*iS.y; vAt=transformed;`;
const NORMAL = `vec3 on=normal; if(iS.w<.99&&abs(on.y)<.5)on=normalize(vec3(on.x,(abs(on.x)>.5?iS.x:iS.z)*(1.-iS.w)*.5/iS.y,on.z)); float na=iP.w+(iD.z>-.5?uMove[int(iD.z+.5)].w:0.); vec3 objectNormal=vec3(cos(na)*on.x+sin(na)*on.z,on.y,-sin(na)*on.x+cos(na)*on.z);`;

/** one mesh for the whole list. choose(x, z): sends what can be seen from there; U.uMove: x, y, z, yaw of every vehicle, from the mesh's origin */
export function stock(K, list, map, origin, movers) {
  const hard = layer(K, map, origin, movers, 7600, false), soft = layer(K, map, origin, movers, 2600, true), U = hard.U; soft.share(U);
  return pieces(list, origin, hard, soft);
}

/** one instanced draw: boxes, or bags with round sides */
function layer({ THREE }, map, origin, movers, cap, soft) {
  const base = soft ? pillow(THREE) : new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), g = Object.assign(new THREE.BufferGeometry(), { isInstancedBufferGeometry: true, instanceCount: 0 });   // the bundle has no instanced classes: marks do
  g.setIndex(base.index); for (const k of ['position', 'normal', 'uv', ...soft ? ['aN'] : []]) g.setAttribute(k, base.attributes[k]);
  const A = ['iP', 'iS', 'iC', 'iD'].map(k => { const b = Object.assign(new THREE.BufferAttribute(new Float32Array(cap * 4), 4), { isInstancedBufferAttribute: true, meshPerAttribute: 1 }); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; });
  let U = { uNight: { value: 0 }, uPics: { value: map }, uMove: { value: Float32Array.from({ length: 4 * max(1, movers) }, (_, i) => i % 4 === 1 ? -50 : 0) } };
  const m = new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, envMapIntensity: .6 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = (soft ? 'attribute vec3 aN;' : '') + VERT.replace('MV', max(1, movers)) + '\n' + s.vertexShader.replace('#include <beginnormal_vertex>', soft ? NORMAL.replace('vec3 on=normal; if(iS.w<.99&&abs(on.y)<.5)', 'vec3 on=normalize(aN/max(iS.xyz,vec3(.01))); if(false)') : NORMAL).replace('#include <begin_vertex>', BEGIN);
    s.fragmentShader = `precision highp sampler2DArray; uniform sampler2DArray uPics; uniform float uNight; varying vec3 vCol,vUvl,vAt; varying float vGlow,vLow;\n` + s.fragmentShader
      .replace('#include <map_fragment>', `vec4 tx=texture(uPics,vUvl); if(tx.a<.5)discard; diffuseColor.rgb=vCol*tx.rgb; if(vGlow<.5)diffuseColor.rgb*=.62+.38*smoothstep(0.,.5,vLow);`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=vGlow>4.5?diffuseColor.rgb*mix(.16,.3,uNight):vGlow>3.5?diffuseColor.rgb*vec3(1.,.98,.94)*.42:vGlow>2.5?tx.rgb*1.6:vGlow>1.5?diffuseColor.rgb*vec3(1.,.72,.74)*.5:vGlow>.5?vCol*mix(.5,3.4,uNight):diffuseColor.rgb*vec3(1.,.96,.88)*(uNight*.34);`); };
  m.customProgramCacheKey = () => 'garak-goods-' + movers + soft;
  const mesh = new THREE.Mesh(g, m); mesh.name = soft ? 'garak-bags' : 'garak-goods'; mesh.position.set(...origin); mesh.frustumCulled = false; mesh.receiveShadow = true; g.instanceCount = 0;
  return { mesh, cap, A, get U() { return U; }, share(u) { U = u; }, send(k) { for (const q of A) { q.clearUpdateRanges(); q.addUpdateRange(0, k * 4); q.needsUpdate = true; } g.instanceCount = k; }, get count() { return g.instanceCount; } };
}

/** a cube blown up like a full bag; aN: which way its skin looks */
function pillow(THREE) {
  const b = new THREE.BoxGeometry(1, 1, 1, 4, 3, 4), p = b.attributes.position, n = new Float32Array(p.count * 3), e = 3.2, sg = v => v < 0 ? -1 : 1;
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)].map(q => q * 2), l = v.reduce((a, q) => a + Math.abs(q) ** e, 0) ** (1 / e), w = v.map(q => q / l); p.setXYZ(i, w[0] / 2, w[1] / 2 + .5, w[2] / 2); const m = w.map(q => sg(q) * Math.abs(q) ** (e - 1)), r = hypot(...m) || 1; n.set(m.map(q => q / r), i * 3); }
  b.setAttribute('aN', new THREE.BufferAttribute(n, 3)); return b;
}

const NEAR = 21, noise = (a, b) => { const v = sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - floor(v); };
function pieces(list, origin, hard, soft) {
  // the list as plain numbers: sixteen for the card and how far off the piece is still seen
  const n = list.length, W = new Float32Array(n * 17); list.forEach((b, i) => { const mv = b.D[2] >= 0; W.set(mv ? b.P : [b.P[0] - origin[0], b.P[1] - origin[1], b.P[2] - origin[2], b.P[3]], i * 17); W.set(b.S, i * 17 + 4); W.set(b.C, i * 17 + 8); W.set(b.D, i * 17 + 12); W[i * 17 + 16] = mv ? 1e5 : [1, 3].includes(b.D[3] % 8) ? 260 : 46 + b.size * 62; });
  // close by a block of goods comes apart into its single cartons or bags, each a little askew, the empty middle left out
  function open(o, i, made, put) {
    const [x, y, z, a, w, h, d] = W.subarray(o, o + 7), [cw, ch, cd] = made.cell, bag = made.bag, ny = max(1, round(h / ch)), hh = h / ny, c = cos(a), s = sin(a);
    for (let j = 0; j < ny; j++) { const flip = bag && j & 1, nx = max(1, round(w / (flip ? cd : cw))), nz = max(1, round(d / (flip ? cw : cd))), top = j === ny - 1;
      for (let k = 0; k < nx; k++) for (let l = 0; l < nz; l++) { if (!top && k && l && k < nx - 1 && l < nz - 1) continue; const q = noise(i + k * 3.1, j * 7.3 + l), r = noise(q * 91, k + l); if (top && made.gap && q < made.gap) continue;
        const e = bag ? .03 : .012, u = (k + .5) / nx * w - w / 2 + (q - .5) * e * 2, v = (l + .5) / nz * d - d / 2 + (r - .5) * e * 2, tone = (bag ? .86 : .93) + r * (bag ? .26 : .12);
        put(bag ? soft : hard, x + c * u + s * v, y + j * hh - (bag ? .02 : 0), z - s * u + c * v, a + (q - .5) * (bag ? .22 : .05), w / nx * (bag ? 1.08 : .985), hh * (bag ? 1.22 : .992), d / nz * (bag ? 1.08 : .985), 1, tone, o, bag); } }
  }
  return { mesh: hard.mesh, bags: soft.mesh, U: hard.U, get count() { return hard.count; }, get soft() { return soft.count; }, total: n,
    choose(x, z) {
      const a = x - origin[0], b = z - origin[2]; let k = 0, m = 0, far = 1; const over = () => k > hard.cap || m > soft.cap;
      const put = (T, px, py, pz, yaw, w, h, d, tap, tone, o, bag) => { const e = T === soft ? m++ : k++; if (e >= T.cap) return; const [P, S, C, D] = T.A, q = e * 4; P.array[q] = px; P.array[q + 1] = py; P.array[q + 2] = pz; P.array[q + 3] = yaw; S.array[q] = w; S.array[q + 1] = h; S.array[q + 2] = d; S.array[q + 3] = tap; const side = W[o + 11] % 64; C.array[q] = W[o + 8] * tone; C.array[q + 1] = W[o + 9] * tone; C.array[q + 2] = W[o + 10] * tone; C.array[q + 3] = bag ? side * 65 : W[o + 11]; D.array[q] = bag ? .5 : max(w, d) * 1.01; D.array[q + 1] = bag ? .5 : h; D.array[q + 2] = W[o + 14]; D.array[q + 3] = W[o + 15]; };
      for (; far > .3; far *= .85) {
        k = m = 0; for (let i = 0; i < n; i++) { const o = i * 17, u = W[o] - a, v = W[o + 2] - b, r = W[o + 16] * far, dd = u * u + v * v; if (r < 9e3 && dd > r * r) continue; const made = list[i].made;
          if (made && dd < (NEAR * far) ** 2) { if (!made.skip) open(o, i, made, put); continue; }
          if (k++ >= hard.cap) break; const q = k * 4 - 4; for (let e = 0; e < 4; e++) for (let f = 0; f < 4; f++) hard.A[f].array[q + e] = W[o + f * 4 + e]; }
        if (!over()) break;
      }
      hard.send(min(k, hard.cap)); soft.send(min(m, soft.cap)); return k;
    } };
}

// What the two market visits share (Gwangjang: gwangjang.js, Tongin: seochon.js): one picture sheet with signs, food, flags; shapes
// of food, plates, benches; steam and bulbs inside the same mesh; things that move in the hand; a seat at a counter; chopsticks;
// sellers and customers as street guests of npc.js, who cost no draw call of their own.
// Drawing: finish() makes ONE mesh (1 draw). hand() makes a second small one that is only there while something in it moves.
import { join } from '../markets/merchants.js';
const { sin, cos, PI, min, max, hypot, atan2, abs, exp, floor } = Math, G = () => globalThis.__game;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
export const smooth = k => { k = min(1, max(0, k)); return k * k * (3 - 2 * k); };
const wrap = a => a - 2 * PI * Math.round(a / (2 * PI));
export const cue = (n, g = .4, x, z, o) => globalThis.__koopSfx?.cue?.(n, g, x, z, o);
export const won = n => n.toLocaleString('ko-KR');

// A closed counter stays quiet for passers-by. Someone who chose this
// market in Activities can still ask for hours right at the counter.
export function marketHours(K, out, at, description) {
  const trip = K.G().st.activityTrip;
  if (!trip || trip.id !== K.place.id || !trip.close()) return;
  out.push({ ...at, kind: 'visit', icon: '🕒', low: 0, label: K.L('영업시간 보기'), run: () => K.say(description) });
}

// ---- the picture sheet: 16 signs of 320 x 64 on the left, 48 pictures of 64 x 64 on the right
const W = 1024, H = 512;
export const signUv = i => [((i & 1) * 320 + 1) / W, 1 - ((i >> 1) * 64 + 63) / H, ((i & 1) * 320 + 319) / W, 1 - ((i >> 1) * 64 + 1) / H];
export const cellUv = i => [(640 + i % 6 * 64 + 1.5) / W, 1 - ((i / 6 | 0) * 64 + 62.5) / H, (640 + i % 6 * 64 + 62.5) / W, 1 - ((i / 6 | 0) * 64 + 1.5) / H];
export const PIC = { cake: 0, batter: 1, gimbap: 2, seaweed: 3, tteok: 4, sundae: 5, noodle: 6, mandu: 7, namul: 8, carrot: 9, japchae: 10, chicken: 11, jeon: 12, egg: 13, pumpkin: 14, rice: 15, blanket: 16, foil: 17, cloth: 18, member: 19, flag: 24 };
const FLAGS = 18;
// the last six pictures are one long strip: three rows of eighteen gimbap ends each, so that a heap keeps round rolls at any width
const rolls = (w, row) => { const u = Math.min(18, Math.round(w / .036)) * 21.33 / W; return [(640 + 1) / W, 1 - (448 + row * 21.33 + 21) / H, 640 / W + u, 1 - (448 + row * 21.33 + .5) / H]; };
/** signs: [text, ground, ink][] */
export function sheet(K, signs) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), F = 'px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  signs.forEach(([t, bg, ink], i) => { const X = (i & 1) * 320, Y = (i >> 1) * 64; x.fillStyle = bg; x.fillRect(X, Y, 320, 64); x.strokeStyle = ink; x.globalAlpha = .5; x.lineWidth = 2; x.strokeRect(X + 3, Y + 3, 314, 58); x.globalAlpha = 1; x.fillStyle = ink; x.font = '800 42' + F; const w = x.measureText(t).width; if (w > 296) x.font = `800 ${42 * 296 / w}` + F; x.fillText(t, X + 160, Y + 34); });
  // a food picture: ground colour, then n strokes or dots in the given colours
  const pic = (i, bg, n, inks, draw) => { const X = 640 + i % 6 * 64, Y = (i / 6 | 0) * 64; x.save(); x.beginPath(); x.rect(X, Y, 64, 64); x.clip(); x.fillStyle = bg; x.fillRect(X, Y, 64, 64); for (let k = 0; k < n; k++) { x.fillStyle = x.strokeStyle = inks[r() * inks.length | 0]; draw(X + r() * 64, Y + r() * 64, X, Y, k); } x.restore(); };
  const dot = (a, b) => (X, Y) => { x.globalAlpha = .75; x.beginPath(); x.ellipse(X, Y, a + r() * b, a * .7 + r() * b, r() * 3, 0, 7); x.fill(); };
  const line = (w, l) => (X, Y) => { const a = r() * 7; x.globalAlpha = .9; x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + cos(a) * l * .5 + r() * 8 - 4, Y + sin(a) * l * .5 + r() * 8 - 4, X + cos(a) * l, Y + sin(a) * l); x.stroke(); };
  pic(0, '#d79a35', 90, ['#b56c1c', '#e8b954', '#8d4d14', '#f0cb72', '#c98328', '#a9601a', '#e0a63e', '#c07a24', '#dcae58', '#8f8a3a'], dot(2, 4)); pic(1, '#e6d49a', 50, ['#d8c27d', '#f1e4b8', '#8a9a4a', '#c9ae66'], dot(1, 3));
  pic(2, '#1d2417', 9, ['#f4efe2'], (_, __, X, Y, k) => { const a = X + 11 + k % 3 * 21, b = Y + 11 + (k / 3 | 0) * 21; x.beginPath(); x.arc(a, b, 9, 0, 7); x.fill(); for (const [q, w, e] of [['#e8a21e', -3, 0], ['#d9622a', 3, -2], ['#4f8a34', 1, 4]]) { x.fillStyle = q; x.fillRect(a + w - 2, b + e - 2, 5, 5); } });
  pic(3, '#1b2318', 40, ['#2c3a26', '#11160f', '#e9dfc0'], dot(.7, .8)); pic(4, '#b22a10', 26, ['#e2542c', '#cf3a17', '#f07a4a', '#8d1c08'], line(7, 26)); pic(5, '#3a2824', 14, ['#4b322c', '#2b1c1a', '#8f7a6c', '#5b4038'], dot(6, 5));
  pic(6, '#e9dcbb', 60, ['#f6ecd2', '#d9c795', '#fbf4e2', '#cdb780'], line(3, 34)); pic(7, '#e7e0cf', 12, ['#f5f0e4', '#d6cbb2', '#efe8d6'], dot(8, 5)); pic(8, '#27491a', 60, ['#3f6d25', '#1a3512', '#5c8a35', '#86a04c'], line(2.5, 18)); pic(9, '#c65a14', 60, ['#e67b22', '#a8460c', '#f3994a'], line(2.5, 22));
  pic(10, '#6a4a28', 70, ['#8d6a3c', '#a98450', '#3f6d25', '#d2691e', '#4c3018'], line(2.4, 26)); pic(11, '#8f2b0c', 40, ['#b8420f', '#d8691c', '#6d1c07', '#f0dca8'], dot(4, 5)); pic(12, '#c9561f', 70, ['#e0823a', '#a83412', '#f0b060', '#8a2a0e'], dot(3, 5)); pic(13, '#eac04a', 30, ['#f6d978', '#d79f2a', '#6d8f3a', '#d8662a'], dot(2, 4));
  pic(14, '#d9b04a', 14, ['#cfd68a', '#9fb552', '#e8c765'], dot(6, 5)); pic(15, '#f4f1e8', 80, ['#ffffff', '#dcd6c6', '#eeeadd'], dot(1.5, 1.5)); pic(16, '#a33244', 12, ['#d98b93', '#5e2f63', '#e8c0a0'], (X, Y, A, B, k) => { x.globalAlpha = .8; x.fillRect(A, B + k * 5.4, 64, 2.2); x.fillRect(A + k * 5.4, B, 1.6, 64); }); pic(17, '#a9adb1', 70, ['#d9dcdf', '#85898d', '#f4f5f6'], line(2, 12)); pic(18, '#2d6a47', 8, ['#f0ece0'], (_, __, X, Y, k) => k % 2 && x.fillRect(X + k * 8, Y, 8, 64));
  { const X = 704, Y = 192; x.fillStyle = '#fffdf6'; x.fillRect(X, Y, 64, 64); x.fillStyle = '#c4252b'; x.fillRect(X, Y, 64, 26); x.fillStyle = '#fff'; x.font = '800 13' + F; x.fillText('도시락카페', X + 32, Y + 14); x.fillStyle = '#1c1c1c'; x.font = '800 19' + F; x.fillText('가맹점', X + 32, Y + 46); }
  // flags: Korea and seventeen simple ones, as they hang over the food lanes
  const band = (i, v, q) => q.forEach((h, k) => { x.fillStyle = h; const X = 640 + i % 6 * 64, Y = (i / 6 | 0) * 64; if (v) x.fillRect(X + k * 64 / q.length, Y, 64 / q.length + .5, 64); else x.fillRect(X, Y + k * 64 / q.length, 64, 64 / q.length + .5); });
  const disc = (i, q, R = 14, a = 32, b = 32) => { x.fillStyle = q; x.beginPath(); x.ellipse(640 + i % 6 * 64 + a, (i / 6 | 0) * 64 + b, R * .7, R, 0, 0, 7); x.fill(); };
  const B = [[0, ['#fff']], [1, ['#1f3d8f', '#fff', '#d2222d']], [0, ['#fff']], [1, ['#0a7a3f', '#fff', '#d2222d']], [0, ['#222', '#d2222d', '#f0c020']], [0, ['#d2222d', '#fff', '#1f3d8f']], [0, ['#d2222d']], [0, ['#fff', '#1f3d8f', '#d2222d']], [1, ['#0a7a3f', '#f0c020', '#d2222d']], [0, ['#f0a030', '#fff', '#0a7a3f']], [0, ['#7ab4e0', '#fff', '#7ab4e0']], [0, ['#d2222d', '#fff']], [1, ['#0a7a3f', '#fff', '#f0803a']], [0, ['#1f5fa8', '#f0c020']], [0, ['#d2222d', '#fff', '#d2222d', '#fff', '#d2222d', '#fff', '#d2222d']], [0, ['#0a7a3f']], [0, ['#d2222d', '#fff', '#1f3d8f', '#fff', '#d2222d']], [1, ['#d2222d', '#fff', '#d2222d']]];
  B.forEach(([v, q], k) => band(24 + k, v, q)); disc(24, '#cf2b36', 15); x.fillStyle = '#1f4a9c'; x.beginPath(); x.ellipse(640 + 32, 4 * 64 + 32, 10.5, 15, 0, 0, PI); x.fill(); x.fillStyle = '#222'; for (const [a, b] of [[8, 10], [46, 10], [8, 48], [46, 48]]) for (let k = 0; k < 3; k++) x.fillRect(640 + a, 256 + b + k * 3, 10, 1.6);
  disc(26, '#bc1c2c', 17); disc(30, '#f0c020', 13); disc(33, '#1f3d8f', 6); disc(34, '#f0c020', 7); disc(39, '#f0c020', 16); x.fillStyle = '#1f3d8f'; x.fillRect(640 + 2 * 64, 6 * 64, 30, 36);
  x.globalAlpha = 1; x.fillStyle = '#10150d'; x.fillRect(640, 448, 384, 64);
  for (let k = 0; k < 54; k++) { const a = 650.6 + k % 18 * 21.33, b = 458.6 + (k / 18 | 0) * 21.33; x.fillStyle = '#1f2a18'; x.beginPath(); x.arc(a, b, 10.4, 0, 7); x.fill(); x.fillStyle = '#f3ecdc'; x.beginPath(); x.arc(a, b, 8.6, 0, 7); x.fill(); for (const [q, w, e] of [['#e8a21e', -3, -1], ['#d9622a', 3, -2], ['#4f8a34', 0, 4]]) { x.fillStyle = q; x.beginPath(); x.arc(a + w + r() * 2 - 1, b + e + r() * 2 - 1, 2.4, 0, 7); x.fill(); } }
  const t = new K.THREE.CanvasTexture(c); t.colorSpace = K.THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---- the material: uv.x below 0 plain colour, 0..1 picture, 3 a bulb, 5 roof sheet, 10..11 steam (turned to the eye, size in the colour), 20..21 the shine round a bulb
const VERT = `if(uv.x>19.5){mvPosition=viewMatrix*modelMatrix*vec4(transformed,1.);mvPosition.xyz+=vec3((uv.x-20.5)*color.r*2.,(uv.y-.5)*color.r*2.,.06);gl_Position=projectionMatrix*mvPosition;}
else if(uv.x>9.5){vec3 mb=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;float ph=color.b*40.;float hh=uv.y;mvPosition=viewMatrix*modelMatrix*vec4(transformed,1.);mvPosition.xyz+=mb*(hh*color.g*2.)+vec3((uv.x-10.5)*color.r*2.*(.55+.6*hh)+sin(uT*.9+ph+hh*3.)*.09*hh,0.,0.);gl_Position=projectionMatrix*mvPosition;}`;
// the stall frame (in the world) nearest to the vertex: its position in that stall (x along the counter, z towards the guests)
const POOL_V = `{vec3 wp=(modelMatrix*vec4(transformed,1.)).xyz;float best=1e9;for(int i=0;i<MT_POOL;i++){vec4 f=uPool[i];vec2 a=wp.xz-f.xy;float d=dot(a,a);if(d<best){best=d;float c=cos(f.z),n=sin(f.z);vPool=vec3(c*a.x-n*a.y,wp.y-f.w,n*a.x+c*a.y);}}}`;
// stainless steel of the counters, cookers and pans (plain cool greys): brushed along the counter, a dull kick line by the floor,
// water marks and scuffs. Fine lines fade out where a pixel covers several of them.
const STEEL = `
        if(mtU<-.5){vec3 sc=vColor.rgb;float mx=max(sc.r,max(sc.g,sc.b));if(sc.b>sc.r+.01&&sc.b-sc.r<.25*sc.b&&mx>.12&&mx<.55){mtSteel=1.;vec3 p=vPool;
          float br=mtN(vec2(p.x*2.5+p.z*.7,(p.y+p.z)*150.)),fw=fwidth((p.y+p.z)*150.),blot=mtN(p.xz*2.3+p.y*3.1)*.6+mtN(p.xy*7.+p.z*5.)*.4;
          float kick=smoothstep(.02,.12,p.y),drip=smoothstep(.55,.9,mtN(vec2(p.x*9.+p.z*9.,p.y*1.6)));
          diffuseColor.rgb*=(1.+(br-.5)*.34*(1.-smoothstep(.35,1.,fw)))*(.86+.28*blot)*mix(.62,1.,kick)*(1.-.18*drip*(1.-kick*.5))*(1.08+.14*exp(-p.x*p.x*1.6));}}`;
const NOISE = `float mtH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float mtN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mtH(i),mtH(i+vec2(1,0)),f.x),mix(mtH(i+vec2(0,1)),mtH(i+1.),f.x),f.y);}
`;
export function paint(K, map, U) {
  const m = new K.THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0, envMapIntensity: .6, map, side: K.THREE.DoubleSide, transparent: true, forceSinglePass: true });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.t; s.uniforms.uN = U.n; s.uniforms.uSkin = U.sheet;
    // pool: the frames of the stalls (x, z, yaw, y in the mesh) and where their bulbs hang in a stall, so that at night the light
    // gathers under each bulb instead of every face glowing alike. Without it (Tongin) all faces glow evenly as before.
    const P = U.pool ? `#define MT_POOL ${U.pool.value.length / 4}\nvarying vec3 vPool;\n` : '';
    if (P) s.uniforms.uPool = U.pool;
    s.vertexShader = 'uniform float uT;\n' + P + (P ? 'uniform vec4 uPool[MT_POOL];\n' : '') + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT + (P ? POOL_V : ''));
    s.fragmentShader = 'uniform float uT;uniform float uN;uniform float uSkin;\n' + P + (P ? `float mtPool(vec3 p){float l=0.;${U.bulbs.map(b => `{vec3 q=p-vec3(${b.map(v => v.toFixed(3)).join(',')});l+=exp(-dot(q,q)*1.1);}`).join('')}return l;}\n` : '') + NOISE + s.fragmentShader
      .replace('#include <map_fragment>', 'float mtU=vMapUv.x;float mtSteel=0.;if(mtU>=-.5&&mtU<1.5){vec4 tx=texture2D(map,vMapUv);diffuseColor*=tx;}')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if(mtU>19.5){float d=length(vec2(mtU-20.5,vMapUv.y-.5))*2.;diffuseColor=vec4(vec3(0.),max(uN,0.)*pow(max(0.,1.-d),2.4)*.75-.035);if(diffuseColor.a<.004)discard;}
        else if(mtU>9.5){vec2 q=vec2(mtU-10.,vMapUv.y);float e=smoothstep(0.,.35,q.x)*smoothstep(1.,.65,q.x);float n=mtN(vec2(q.x*3.+vColor.b*50.,q.y*3.-uT*1.1+vColor.b*30.))*.65+mtN(vec2(q.x*7.,q.y*7.-uT*2.))*.35;
          diffuseColor=vec4(vec3(.95),e*smoothstep(0.,.18,q.y)*pow(1.-q.y,1.2)*smoothstep(.1,1.,n)*.5);if(diffuseColor.a<.01)discard;}
        else if(mtU>4.5)diffuseColor.a=uSkin;${P ? STEEL : ''}`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (P ? 'roughnessFactor=mix(roughnessFactor,.36,mtSteel);metalnessFactor=mix(metalnessFactor,.28,mtSteel);' : ''))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 wn=inverseTransformDirection(normal,viewMatrix);if(mtU>2.5&&mtU<3.5)totalEmissiveRadiance+=vec3(1.,.76,.42)*mix(.55,4.5,uN);
        else{float up=max(wn.y,0.),gl=mtU>9.5?.35:mtU>4.5?.16:mtU>-.5?1.25:.55+1.1*up;
#ifdef MT_POOL
        if(mtU<4.5){float pl=mtPool(vPool);gl=(mtU>-.5?.35:.1+.2*up)+pl*(4.+4.*up);}
#endif
        vec3 wt=vec3(1.,.8,.55);
#ifdef MT_POOL
        if(mtU<4.5)wt=vec3(1.,.68,.38);
#endif
        totalEmissiveRadiance+=diffuseColor.rgb*wt*(max(uN,0.)*gl);}
        if(mtU>19.5)totalEmissiveRadiance=vec3(1.,.60,.24)*1.9;else if(mtU>9.5)totalEmissiveRadiance+=vec3(.30);}`);
  };
  m.customProgramCacheKey = () => 'visit-market-3' + (U.pool ? 'p' + U.pool.value.length / 4 + U.bulbs.flat().join() : ''); return m;
}
/** how much the lamps of a market street burn: dusk, night, or a dark sky */
export function nightOf(g = G()) {
  const h = +g?.hour >= 0 ? +g.hour % 24 : +g?.clockH?.(), dk = +g?.env?.dark;
  return max(min(1, +g?.streetlights?.glow || 0), Number.isFinite(dk) ? min(1, dk) : 0, Number.isFinite(h) ? (h >= 18 || h < 6.5 ? 1 : h >= 17.5 ? (h - 17.5) * 2 : 0) : 0);
}

// ---- shapes. at(x, y, z, yaw) as in kit.js, then everything in those metres
export function builder(K) {
  const { THREE } = K, S = K.shapes(), vapour = []; let B = [0, 0, 0, 0];
  const pic = i => ({ uv: cellUv(i) });
  const T = {
    S, get triangles() { return S.triangles + vapour.length * 2; },
    at(x, y, z, yaw = 0) { B = [x, y, z, yaw]; S.at(x, y, z, yaw); return T; },
    box: (...a) => (S.box(...a), T), post: (...a) => (S.post(...a), T), add: (...a) => (S.add(...a), T),
    /** a wall without lids */
    ring(hex, x, y, z, r0, r1, h, n = 10, o) { S.add(new THREE.CylinderGeometry(r1, r0, h, n, 1, true), hex, x, y + h / 2, z, o); return T; },
    disc(hex, x, y, z, r, n = 10, o) { S.add(new THREE.CircleGeometry(r, n), hex, x, y, z, { rx: -PI / 2, ...o }); return T; },
    face(hex, x, y, z, w, h, o) { S.add(new THREE.PlaneGeometry(w, h), hex, x, y, z, o); return T; },
    cake(x, y, z, r = .085, p = PIC.cake, side = 0xb27a2c) { return T.ring(side, x, y, z, r * .97, r, .018, 8).disc(0xffffff, x, y + .018, z, r, 8, pic(p)); },
    stack(x, y, z, n, r = .085) { for (let k = 0; k < n; k++) T.ring(k & 1 ? 0xc68d38 : 0x9a6526, x + sin(k * 5) * .004, y + k * .028, z + cos(k * 3) * .004, r * .97, r, .028, 7); return T.disc(0xffffff, x, y + n * .028, z, r, 7, pic(PIC.cake)); },
    heap(p, x, y, z, r, h, n = 9) { S.add(new THREE.SphereGeometry(r, n, n > 8 ? 3 : 2, 0, 2 * PI, 0, PI / 2), 0xffffff, x, y, z, { sy: h / r, ...pic(p) }); return T; },
    bowl(hex, x, y, z, r, h, p, high = .03) { T.ring(hex, x, y, z, r * .62, r, h, 8); return p == null ? T : T.heap(p, x, y + h * .72, z, r * .88, high + h * .1, 8); },
    plate(x, y, z, r = .1, hex = 0xece9e1) { return T.ring(hex, x, y, z, r * .7, r, .016, 9).disc(hex, x, y + .008, z, r * .92, 9); },
    pan(p, x, y, z, w, d, high = .05) { S.add(new THREE.BoxGeometry(w, .06, d), 0xb4b8bb, x, y + .03, z); S.add(new THREE.SphereGeometry(.5, 8, 2, 0, 2 * PI, 0, PI / 2), 0xffffff, x, y + .035, z, { sx: w * .92, sy: high * 2, sz: d * .92, ...pic(p) }); return T; },
    roll(x, y, z, l = .1, r = .013) { S.add(new THREE.CylinderGeometry(r, r, l, 6, 1, true), 0xffffff, x, y, z, { rx: PI / 2, uv: cellUv(PIC.seaweed) }); for (const s of [-1, 1]) S.add(new THREE.CircleGeometry(r, 6), 0xf0eadb, x, y, z + s * l / 2, { ry: s < 0 ? PI : 0 }); return T; },
    /** small gimbap piled up, w metres wide */
    gimbap(x, y, z, w, rows = 4) { for (let q = 0; q < rows; q++) { const a = w * (1 - q / rows * .75); S.add(new THREE.BoxGeometry(a, .034, .2 - q * .012), 0xffffff, x, y + .017 + q * .034, z, { uv: rolls(a, q % 3) }); } for (let k = 0; k < 3; k++) T.roll(x + (k - 1) * .036, y + rows * .034 + .012 + (k % 2) * .004, z + sin(k * 7) * .02, .13, .015); return T; },
    /** a bulb with its flex */
    bulb(x, y, z, up = .35, r = .035) { S.add(new THREE.SphereGeometry(r, 5, 3), 0xfff0cf, x, y, z, { sy: 1.25, uv: [3, 0, 3, 0] }); S.add(new THREE.CylinderGeometry(.006, .006, up, 3, 1, true), 0x1c1c1c, x, y + up / 2 + r, z); return T.steam(x, y, z, .95, -1); },
    /** a sign with writing on the side(s) towards z */
    sign(i, x, y, z, w, h, both = true) { S.box(0x3a3a3a, x, y, z, w + .04, h + .04, .05); T.face(0xffffff, x, y + h / 2 + .02, z + .028, w, h, { uv: signUv(i) }); if (both) T.face(0xffffff, x, y + h / 2 + .02, z - .028, w, h, { ry: PI, uv: signUv(i) }); return T; },
    /** a string of flags from a to b, both in the world */
    flags(a, b, n, first) {
      const dx = b[0] - a[0], dz = b[2] - a[2], L = hypot(dx, dz), yaw = atan2(-dz, dx); S.at(a[0], 0, a[2], yaw); const y = k => a[1] + (b[1] - a[1]) * k - .45 * 4 * k * (1 - k);
      for (let i = 0; i < 6; i++) { const k = i / 6, q = (i + 1) / 6, h = y(q) - y(k); S.add(new THREE.PlaneGeometry(hypot(L / 6, h), .012), 0xd8d4c8, L * (k + q) / 2, (y(k) + y(q)) / 2, 0, { rz: atan2(h, L / 6) }); }
      for (let i = 0; i < n; i++) { const k = (i + .5) / n; S.add(new THREE.PlaneGeometry(.36, .25), 0xffffff, L * k, y(k) - .13, 0, { rz: sin(i * 7 + first) * .06, rx: sin(i * 3 + first) * .25, uv: cellUv(PIC.flag + (first + i * 5) % FLAGS) }); }
      S.at(...B); return T;
    },
    steam(x, y, z, w = .3, h = .8) { const [X, Y, Z, a] = B; vapour.push([X + cos(a) * x + sin(a) * z, Y + y, Z - sin(a) * x + cos(a) * z, w, h]); return T; },
    /** the one mesh. mark: vertices that belong to the fixed part */
    finish(name, material, mark = 0) {
      const m = S.mesh(name, { map: material.map, shadow: false }); m.material.dispose(); m.material = material; m.receiveShadow = true;
      if (vapour.length) {
        vapour.sort((a, b) => b[4] - a[4]);          // the shine of the bulbs last: it hides nothing
        const g = m.geometry, o = m.position, k = g.attributes.position.count, n = vapour.length * 6, grow = (a, T2, size) => { const r = new T2((k + n) * size); r.set(a.array); return r; };
        const p = grow(g.attributes.position, Float32Array, 3), nn = grow(g.attributes.normal, Int8Array, 3), c = grow(g.attributes.color, Uint16Array, 3), u = grow(g.attributes.uv, Float32Array, 2);
        vapour.forEach(([x, y, z, w, h], i) => [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(([a, b], j) => { const v = k + i * 6 + j; p.set([x - o.x, y - o.y, z - o.z], v * 3); nn.set([0, 127, 0], v * 3); c.set([w / 2, abs(h) / 2, (i * .37) % 1].map(q => q * 65535), v * 3); u.set([(h < 0 ? 20 : 10) + a, b], v * 2); }));
        g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
      }
      m.userData.fixed = mark || Infinity; return m;
    },
  };
  return T;
}

// ---- things that move: small shapes put together again every frame while there are any
export function hand(K, material, cap = 9000) {
  const { THREE } = K, P = new Float32Array(cap * 3), N = new Float32Array(cap * 3), C = new Float32Array(cap * 3), U = new Float32Array(cap * 2); let mesh = null, n = 0, O = [0, 0, 0];
  const M = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  function make() { const g = new THREE.BufferGeometry(); for (const [k, a, i] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) { const b = new THREE.BufferAttribute(a, i); b.setUsage?.(THREE.DynamicDrawUsage); g.setAttribute(k, b); } mesh = new THREE.Mesh(g, material); mesh.name = 'visit-market-hand'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false; K.show(mesh); }
  function write(p, tint) {
    const m = M.elements, a = p.pos, b = p.nor, c = p.col; if (n + p.n > cap) return;
    for (let i = 0, k = n * 3; i < a.length; i += 3, k += 3) {
      const x = a[i], y = a[i + 1], z = a[i + 2], l = b[i], j = b[i + 1], w = b[i + 2];
      P[k] = m[0] * x + m[4] * y + m[8] * z + m[12] - O[0]; P[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13] - O[1]; P[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14] - O[2];
      N[k] = m[0] * l + m[4] * j + m[8] * w; N[k + 1] = m[1] * l + m[5] * j + m[9] * w; N[k + 2] = m[2] * l + m[6] * j + m[10] * w;
      C[k] = c[i] * (tint ? tint[0] : 1); C[k + 1] = c[i + 1] * (tint ? tint[1] : 1); C[k + 2] = c[i + 2] * (tint ? tint[2] : 1);
    }
    U.set(p.uv, n * 2); n += p.n;
  }
  return {
    /** a shape to use often: build(T) draws it round 0, 0, 0 */
    shape(build) { const T = builder(K); T.at(0, 0, 0); build(T); const m = T.S.mesh('', { map: material.map }), g = m.geometry, o = m.position, a = g.attributes, k = a.position.count, pos = new Float32Array(k * 3); for (let i = 0; i < k; i++) { pos[i * 3] = a.position.array[i * 3] + o.x; pos[i * 3 + 1] = a.position.array[i * 3 + 1] + o.y; pos[i * 3 + 2] = a.position.array[i * 3 + 2] + o.z; } const p = { n: k, pos, nor: Float32Array.from(a.normal.array, q => q / 127), col: Float32Array.from(a.color.array, q => q / 65535), uv: a.uv.array.slice() }; g.dispose(); m.material.dispose(); return p; },
    begin(x, y, z) { n = 0; O[0] = Math.round(x); O[1] = Math.round(y); O[2] = Math.round(z); },
    put(p, x, y, z, yaw = 0, rx = 0, rz = 0, k = 1, tint = null) { M.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, yaw, rz, 'YXZ')), s.set(k, k, k)); write(p, tint); },
    /** along: the shape's own y runs from a to b */
    along(p, ax, ay, az, bx, by, bz) { Y.set(bx - ax, by - ay, bz - az).normalize(); X.set(Y.y, -Y.x, 0); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z).setPosition(ax, ay, az); write(p, null); },
    end() {
      if (!n) { if (mesh) mesh.visible = false; return; } if (!mesh) make(); mesh.visible = true; mesh.position.set(O[0], O[1], O[2]); const a = mesh.geometry.attributes; mesh.geometry.setDrawRange(0, n);
      for (const k of ['position', 'normal', 'color', 'uv']) { a[k].clearUpdateRanges?.(); a[k].addUpdateRange?.(0, n * a[k].itemSize); a[k].needsUpdate = true; }
    },
    get triangles() { return n / 3; },
  };
}

// ---- a seat at a counter or table. The body walks up from behind the bench, sits down, and gets up when a movement key is pressed.
/** spot: { x, y, z, yaw (towards the table), h seat height, table height, stand: true to stay on the feet }, up(): called once when they leave */
export function takeSeat(spot, { back = .46, up = null, ready = null } = {}) {
  const g = G(), st = g.st, P = st.pos; if (st.seat || st.mode !== 'walk') return null;
  const fx = sin(spot.yaw), fz = cos(spot.yaw), bx = spot.x - fx * back, bz = spot.z - fz * back; let phase = 'walk', age = 0, t = 0, from = null, last = null;
  const job = { sit: spot.stand ? 0 : spot.h, table: spot.table, still: true, side: 'R', arg: {}, at: null };
  const turn = (to, k, dt) => { const d = wrap(to - st.yaw); st.yaw += d * (1 - exp(-k * dt)); return abs(d); };
  const end = () => { if (st.seat === ctl) st.seat = null; if (!ctl.over) { ctl.over = true; up?.(); } return false; };
  function ctl(dt = 1 / 60) {
    if (ctl.over || st.mode !== 'walk' || hypot(P.x - spot.x, P.z - spot.z) > 5) return end(); if (last && hypot(P.x - last[0], P.z - last[1]) > 1) return end();          // carried off by something else
    // First in-range tick only. A counter may already have charged for
    // this meal, so a failed parking save must not revoke the seat.
    if (!last) st.parkBike?.();
    const key = MOVE.some(k => g.keys?.has(k)); age += dt; let v = 0;
    if (key && phase === 'walk' && age > .15) return end(); if (key && phase !== 'walk') phase = 'leave';
    if (phase === 'walk') {
      const dx = bx - P.x, dz = bz - P.z, d = hypot(dx, dz); if (d > .06 && age < 3.5) { v = min(1.25, .4 + d * 2.4); P.x += dx / d * min(d, v * dt); P.z += dz / d * min(d, v * dt); turn(d > .6 ? atan2(dx, dz) : spot.yaw, 9, dt); g.velVec?.set(dx / d * v, 0, dz / d * v); st.walkPhase += dt * v * 1.7; }
      else if (turn(spot.yaw, 12, dt) < .2 || age > 4.5) { phase = 'sit'; from = [P.x, P.z]; }
    } else {
      t = phase === 'leave' ? t - dt / .5 : min(1, t + dt / .65); if (phase === 'leave' && t <= 0) { P.set(bx, P.y, bz); return end(); } const k = smooth(t); P.x = from[0] + (spot.x - from[0]) * k; P.z = from[1] + (spot.z - from[1]) * k; turn(spot.yaw, 14, dt);
      if (t === 1 && phase === 'sit') { phase = 'on'; from = [bx, bz]; cue('switch', .1, undefined, undefined, { rate: .5 }); ready?.(); }
    }
    const f = g.surfaceAt?.(P.x, P.z, P.y, 1.2), y = phase === 'walk' && Number.isFinite(f) ? f : spot.y; P.y += (y - P.y) * (1 - exp(-14 * dt)); if (!v) g.velVec?.set(0, 0, 0); st.vy = 0; st.onGround = true; last = [P.x, P.z];
    const who = g.getPerson?.(); if (who) { who.position.copy(P); who.rotation.set(0, st.yaw, 0); } if (t > .3 && !spot.stand) (typeof g.avatar === 'function' ? g.avatar() : g.avatar)?.sit?.(spot.h); return true;
  }
  ctl.focusY = spot.stand ? 1.5 : 1.12; ctl.end = end; ctl.job = job; Object.defineProperty(ctl, 'on', { get: () => phase === 'on' && !ctl.over });
  Object.defineProperty(ctl, 'doing', { get: () => t > .35 ? job : null }); G().hands?.stop?.(); st.seat = ctl; return ctl;
}
/** a point the realistic body gave back in its own space, in the world */
export function toWorld(p, dir = false) {
  const g = G(), host = g.getPerson?.(), o = host?.getObjectByName('seoul-quaternius-avatar'); if (!o || !p) return null; const k = o.scale.x * host.scale.x, s = sin(host.rotation.y), c = cos(host.rotation.y), x = p[0] * k + (dir ? 0 : o.position.x), y = p[1] * k + (dir ? 0 : o.position.y), z = p[2] * k + (dir ? 0 : o.position.z);
  return [x * c + z * s + (dir ? 0 : host.position.x), y + (dir ? 0 : host.position.y), -x * s + z * c + (dir ? 0 : host.position.z)];
}

const EAT = 'spoon';
export const POINT = ['table', 'use_at'];          // the other hand lies on the table meanwhile
// ---- chopsticks: one bite at a time, from the plate over the dip to the mouth
export function chopsticks(H) {
  const stick = H.shape(T => T.ring(0xc3c7ca, 0, 0, 0, .0022, .0036, .235, 5)); let b = null, pick = [0, 0, 0], w = 0;
  const lerp = (a, c, k) => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k];
  return {
    get busy() { return !!b; },
    /** from: where the food lies, dip: the sauce or null, shape: the bit that is carried, done(): it is eaten */
    bite(from, dip, shape, done, size = 1) { if (b) return false; b = { t: 0, from, dip, shape, done, size, got: false, eaten: false }; return true; },
    /** the arm. rest: where the sticks wait over the plate */
    step(dt, job, rest) {
      if (!b) { w = min(1, w + dt * 3); pick = lerp(pick, rest, 1 - exp(-9 * dt)); job.do = EAT; job.arg.lift = 0; job.arg.weight = w; } else {
        const t = b.t += dt, d = b.dip ? .75 : 0; if (t < .4) pick = lerp(pick, b.from, smooth(t / .4)); else if (d && t < .4 + d) { if (!b.got) { b.got = true; cue('kiosk_tap', .05, undefined, undefined, { rate: 1.7 }); } const k = (t - .4) / d; pick = lerp(b.from, b.dip, smooth(k * 1.5)); pick[1] += .05 * sin(PI * min(1, k * 1.5)); } else b.got = true;
        const u = t - .4 - d, up = u < 0 ? 0 : u < .75 ? smooth(u / .75) : u < 1.15 ? 1 : 1 - smooth((u - 1.15) / .6); job.do = EAT; job.arg.lift = up; job.arg.weight = 1; if (u > .95 && !b.eaten) { b.eaten = true; b.done?.(); } if (u > 1.75) b = null;
      }
      job.at = { tip: { x: pick[0], y: pick[1], z: pick[2] } }; job.arg.dir ||= [0, 0, 1];
    },
    draw(job) {
      const a = job.arg; if (!a.grip || !a.axis || job.do !== EAT) return; const g = toWorld(a.grip), d = toWorld(a.axis, true); if (!g) return; const l = hypot(...d) || 1, x = d[0] / l, y = d[1] / l, z = d[2] / l, tx = g[0] + x * .135, ty = g[1] + y * .135, tz = g[2] + z * .135, n = hypot(x, z) || 1, sx = z / n, sz = -x / n, open = b && b.got && !b.eaten ? .007 : .012;
      for (const s of [-1, 1]) H.along(stick, tx + sx * s * open * .6, ty, tz + sz * s * open * .6, g[0] - x * .1 + sx * s * open, g[1] - y * .1, g[2] - z * .1 + sz * s * open);
      if (b?.got && !b.eaten && b.shape) H.put(b.shape, tx, ty - .006, tz, a.lift * 2, 0, 0, b.size);
    },
    reset() { b = null; w = 0; },
  };
}

// ---- sellers and customers
const SEEN = 24, MOST = 7; // metres, and how many of them at once: each is a full body to draw
export function crowd() {
  let list = [], mine = null, open = null; const coll = () => G()?.streamer?.collider;
  return {
    /** list of { id, x, y, z, yaw, age, sex, seat height or 0, task, eat } */
    set(q) { list = q.map(p => ({ id: p.id, uid: p.id, age: p.age, sex: p.sex, x: p.x, z: p.z, floor: p.y, y: -1e4, yaw: p.yaw, mode: p.seat ? 'sit' : 'stand', task: p.task, duty: p.duty, ...(p.col && { col: p.col }), ...(p.seat && { seatHeight: p.seat, tableYaw: p.yaw }), ...(p.eat && { spoon: { weight: 0 } }), p: p.p ?? .5 })); },
    /** now and then: only people near the player stand there */
    step(on) { const c = coll(), P = G()?.st?.pos; if (!c || !P) return; open = on; if (mine && mine !== list) join(c, mine, false); mine = list; join(c, list, !!on); const near = list.map(q => (on && !q.away ? hypot(q.x - P.x, q.z - P.z) - (q.y > -1e3 ? 1.5 : 0) : 1e9)), last = Math.min(SEEN, [...near].sort((a, b) => a - b)[MOST - 1] ?? SEEN);
      list.forEach((q, i) => { if (q.lk && q.task === 'prep') q.lk.taskY = .80; q.y = near[i] <= last && near[i] < SEEN ? q.floor : -1e4; }); },
    get list() { return list; }, get open() { return open; }, clear() { const c = coll(); if (c && mine) join(c, mine, false); mine = null; },
  };
}
export const block = (pts, top) => { const X = pts.map(p => p[0]), Z = pts.map(p => p[1]); return { pts: new Float32Array(pts.flat()), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top }; };
export function solids(list) {
  let owner = G()?.streamer?.collider;
  if (owner?.addExtra) owner.addExtra(list);
  else owner?.extra?.push(...list);
  // A visit can finish after another game has installed its own collider.
  return () => {
    const collider = owner;
    owner = null;
    if (!collider || !list.length) return;
    if (collider.removeExtra) return collider.removeExtra(list);
    const extra = collider.extra;
    if (!extra) return;
    const gone = new Set(list);
    let n = 0;
    for (const box of extra) if (!gone.has(box)) extra[n++] = box;
    extra.length = n;
  };
}
/** speech over the head of a street guest: E = await import('../street/encounters.js') */
export function voices(L) { let E = null; const on = new Set(); import('../street/encounters.js').then(m => { E = m; }).catch(() => {}); return { tell(who, text, s = 4.5) { if (!E || !who) return; const A = who.voice ||= { x: who.x, y: who.floor ?? who.y, z: who.z, height: who.mode === 'sit' ? 1.2 : 1.6 }; E.speak(A, L(text), s); on.add(A); }, step(dt) { for (const A of on) { E.bubble(A, dt); if (!A.el) on.delete(A); } }, clear() { for (const A of on) A.el?.remove(); on.clear(); } }; }
/** a line of [x, z] points: at(s) gives { x, z, yaw } with the local x along the line */
export function route(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { length: L.at(-1), at(s) { let i = 1; while (i < pts.length - 1 && L[i] < s) i++; const [ax, az] = pts[i - 1], [bx, bz] = pts[i], k = (s - L[i - 1]) / (L[i] - L[i - 1]); return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, yaw: atan2(az - bz, bx - ax) }; } }; }
/** Metres of roofed lane left to the nearer end, or -1 beside it, above it and outside. */
export function roofed(pts, [x, y, z], ground, half = 3.5, high = 4.5) {
  if (!(y - ground < high && y > ground - 1)) return -1;
  let along = 0, best = -1, off = half; const total = route(pts).length;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, len = hypot(dx, dz), t = ((x - ax) * dx + (z - az) * dz) / len, k = Math.max(0, Math.min(len, t)), d = hypot(x - ax - dx * k / len, z - az - dz * k / len);
    if (d <= off && (t >= 0 || i > 1) && (t <= len || i < pts.length - 1)) { off = d; best = Math.min(along + k, total - along - k); }
    along += len;
  }
  return best;
}
// Under the roof of a market lane nobody sees the far towers and what stands on roofs (0 to 1 pixel of 130,000, ten metres in),
// nor the stream down in its channel. They are left out there, which makes room for the people at the counters.
const HIGH_UP = ['seoul-skyline', 'roof-life-levels', 'roof-life-3-levels', 'roof-billboard-legends', 'tower-names', 'tower-fins', 'lm-far-batch', 'rock-domes', 'maisan', 'sanbangsan', 'route-shields', 'highway-gantry-levels'];
export function underRoof(scene, pts) {
  let deep = false; const kept = new Map(), show = () => { for (const [o, m] of kept) if (o.layers.mask === 0) o.layers.mask = m; kept.clear(); };
  return {
    step() {
      const e = G()?.camera?.position, left = e ? roofed(pts, [e.x, e.y, e.z], G().heightAt?.(e.x, e.z) ?? NaN) : -1; scene.userData.underRoof = left > 3;
      if (left > 10 !== deep) { deep = left > 10; if (!deep) return show(); }
      if (deep) for (const o of scene.children) if (HIGH_UP.includes(o.name) && o.layers.mask) { kept.set(o, o.layers.mask); o.layers.mask = 0; }
    },
    clear() { deep = false; scene.userData.underRoof = false; show(); },
  };
}
export const chance = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };

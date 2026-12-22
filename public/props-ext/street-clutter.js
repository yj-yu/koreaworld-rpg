// Daytime shop-front clutter on Seoul pavements: the untidy layer that makes a shopping street look used. In front of real shops
//   (streamer.shopsAt, the same POIs as the shop signs):
//   - standing A-frame boards (입간판): a café chalkboard, a lunch menu, a pub board, a sale board, a salon price list, a phone shop
//     board, a property office board or a plain OPEN board, picked from the shop's name and category. Out during opening hours.
//   - parcel boxes (택배 상자) stacked by the door of shops in the working day.
//   - plastic drink crates stacked by restaurants.
//   - shared electric scooters (공유 킥보드) left near the kerb, a few of them knocked over.
//   Which shop has what, the rates, the hours, the menus and prices are estimates (hash per shop), not survey data. All text is made up
//   and generic: no brand, logo or phone number; scooters and crates carry no operator or maker mark.
//   Where: the pavement point nearest the shop (collider sidewalk, outside buildings) and, for boards and scooters, a step further toward
//   the road. Not solid (people and cars pass through them): a simplification.
//   Drawing: one instanced mesh (+1 draw call within R m, R_LOW on phone low tier), the four shapes merged with a part id per vertex;
//   instanceColor carries (part, tint, board design) and the shader folds the other parts away. One 1024 x 1024 board atlas.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js), it follows the player and the game clock by itself.
const R = 170, R_LOW = 90, MAX = 1400, PARTS = 8;
const forceLow = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
export const PART = { board: 0, parcels: 1, crates: 2, scooter: 3 };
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
  return out;
}

// ---- board atlas: DESIGNS cells (4 x 2) of 256 x 512 px, a 0.6 x 1.0 m panel each ----
export function drawBoardAtlas(cv) {
  cv.width = 1024; cv.height = 1024; const g = cv.getContext('2d'); if (!g) return false;
  const T = (s, px, wt, col, x, y, w = 220, al = 'center') => { g.fillStyle = col; g.font = `${wt} ${px}px sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y, w); };
  for (let k = 0; k < DESIGNS; k++) {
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
      const dish = [['김치찌개', '9,000', '#c2452d'], ['제육볶음', '10,000', '#a8481f'], ['된장찌개', '9,000', '#8a6a2c']];
      dish.forEach(([a, b, c], i) => {
        const y = 90 + i * 130; g.fillStyle = '#ddd5c4'; g.fillRect(16, y, 104, 104);
        g.fillStyle = c; g.beginPath(); g.ellipse(68, y + 54, 42, 34, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(56, y + 42, 14, 8, -.4, 0, Math.PI * 2); g.fill();
        T(a, 26, '800', '#222222', 186, y + 36, 120); T(b, 24, '700', '#b3261e', 186, y + 72, 120);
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
function clutterGeometry(THREE) {
  const P = [], N = [], U = [], C = [], A = [];
  const add = (geo, part, rgb, f) => {
    const g = geo.index ? geo.toNonIndexed() : geo; if (f) f(g); g.computeVertexNormals();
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
  // 1 parcel boxes: three cartons of different sizes, tape and a white waybill
  const kraft = [.58, .43, .27], kraft2 = [.64, .49, .31], tape = [.72, .64, .46], bill = [.93, .93, .9];
  box(.55, .4, .4, 0, .2, 0, 1, kraft); box(.56, .012, .06, 0, .401, 0, 1, tape); box(.14, .1, .005, .1, .25, .2025, 1, bill);
  box(.4, .3, .32, .04, .55, -.02, 1, kraft2, 0, .25); box(.07, .006, .33, .04, .703, -.02, 1, tape, 0, .25);
  box(.32, .22, .25, .55, .11, .05, 1, kraft, 0, -.3); box(.1, .07, .005, .55, .12, .178, 1, bill, 0, -.3);
  // 2 drink crates: a stack of three open-top crates and one beside it, empty green bottles in the top one
  for (const [x, y] of [[0, 0], [0, .3], [0, .6], [.47, 0]]) {
    box(.42, .28, .33, x, y + .14, 0, 2, MG);
    box(.36, .02, .27, x, y + .275, 0, 2, [.06, .06, .06]);
    for (const s of [-1, 1]) box(.12, .04, .005, x, y + .22, s * .167, 2, [.04, .04, .04]);
  }
  for (let i = 0; i < 6; i++) { const bx = -.12 + (i % 3) * .12, bz = -.07 + Math.floor(i / 3) * .14; cyl(.028, .028, .16, 8, bx, .84, bz, 2, [.1, .3, .15]); cyl(.012, .022, .08, 8, bx, .96, bz, 2, [.1, .3, .15]); } // empty bottles, necks above the rim
  // 3 shared e-scooter: deck, two wheels, stem, handlebar with grips, kickstand; body tinted per operator colour (no marks)
  const rub = [.05, .05, .05], dark = [.16, .16, .17];
  box(.84, .07, .2, 0, .14, 0, 3, MG); box(.72, .006, .16, -.03, .178, 0, 3, [.09, .09, .09]); box(.24, .02, .14, -.5, .24, 0, 3, MG, 0, 0, -.25); // deck, grip tape, rear fender
  for (const x of [-.46, .46]) { cyl(.11, .11, .055, 14, x, .11, 0, 3, rub, Math.PI / 2); cyl(.05, .05, .065, 8, x, .11, 0, 3, [.55, .55, .57], Math.PI / 2); }
  box(.22, .03, .06, -.4, .2, 0, 3, MG, 0, 0, -.5);
  cyl(.032, .032, 1.02, 10, .47, .66, 0, 3, MG, 0, .12); box(.06, .1, .1, .515, .34, 0, 3, [.12, .12, .13]); box(.012, .05, .07, .55, .34, 0, 3, [.95, .95, .85]); // stem, headlight housing and lens
  cyl(.016, .016, .5, 8, .41, 1.16, 0, 3, dark, Math.PI / 2);
  for (const s of [-1, 1]) cyl(.02, .02, .11, 8, .41, 1.16, s * .2, 3, rub, Math.PI / 2);
  box(.12, .06, .1, .43, 1.16, 0, 3, [.1, .1, .1]); box(.1, .14, .012, .4, 1.05, 0, 3, [.85, .85, .82]); // display box and a blank code plate
  box(.03, .2, .02, -.12, .06, .09, 3, dark, 0, 0, .35);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(A, 1));
  return g;
}

function clutterMaterial(THREE, atlas) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uScA = { value: atlas };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPart;varying vec3 vScI,vScP;varying vec2 vScU;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\nvColor.rgb=color.rgb;\n#endif\nvScI=vec3(0.);\n#ifdef USE_INSTANCING_COLOR\nvScI=instanceColor.rgb;\n#endif\nvScU=uv;vScP=position;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\nif(abs(aPart-floor(instanceColor.r*${PARTS}.+.5))>.5)transformed=vec3(0.);\n#endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uScA;varying vec3 vScI,vScP;varying vec2 vScU;float scH(vec3 p){return fract(sin(dot(floor(p),vec3(12.9898,78.233,37.719)))*43758.5453);}')
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec3 vc=vColor.rgb;float pt=floor(vScI.r*${PARTS}.+.5),scr=0.;
if(vc.r<.02&&vc.g>.98&&vc.b>.98){float d=floor(vScI.b*${DESIGNS}.+.5);diffuseColor.rgb=texture2D(uScA,(vec2(mod(d,4.),1.-floor(d/4.))+vScU)/vec2(4.,2.)).rgb;scr=1.;}
else if(vc.r>.98&&vc.g<.02&&vc.b>.98){float k=floor(vScI.g*8.+.5);
 vec3 c=pt>2.5?(k<.5?vec3(.42,.72,.08):k<1.5?vec3(.18,.62,.52):k<2.5?vec3(.86,.4,.06):vec3(.86,.86,.84)):(k<.5?vec3(.08,.38,.16):k<1.5?vec3(.82,.64,.06):k<2.5?vec3(.64,.08,.06):vec3(.08,.24,.56));
 diffuseColor.rgb=c;}
diffuseColor.rgb*=.88+.14*scH(vScP*37.)*(1.-scr*.7);
diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,.12,vScP.y));}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=vColor.r<.02&&vColor.g>.98?.35:roughnessFactor;');
  };
  m.customProgramCacheKey = () => 'street-clutter-v1';
  return m;
}

export function createStreetClutter({ THREE }, scene) {
  const G = () => globalThis.__game, shops = new Map(), spots = new Map(), o3 = new THREE.Object3D(), col = new THREE.Color();
  let key = '', dead = 0, mesh = null, atlas = null;
  const ensure = () => {
    if (mesh) return;
    const cv = document.createElement('canvas');
    if (drawBoardAtlas(cv)) { atlas = new THREE.CanvasTexture(cv); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; }
    mesh = new THREE.InstancedMesh(clutterGeometry(THREE), clutterMaterial(THREE, atlas), MAX);
    mesh.name = 'street-clutter'; mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.setColorAt(0, col.setRGB(0, 0, 0));
  };
  const hourNow = () => { const g = G(), o = +g?.hour; if (o >= 0) return o % 24; const c = g?.clockH?.(); return Number.isFinite(c) ? c : 12; };
  const chunkShops = (tx, tz) => {
    const k = tx + ',' + tz;
    if (!shops.has(k)) { shops.set(k, null); Promise.resolve(G()?.streamer?.shopsAt?.(tx, tz)).then(a => { shops.set(k, a || []); key = ''; }, () => shops.set(k, [])); }
    return shops.get(k);
  };
  const isPave = (coll, x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 && coll.kindAt?.(x, z) === 2 && !coll.push?.({ x, z }, .4, y) ? y : null; };
  // pavement spot for a shop: [x, y, z, ux, uz] with (ux, uz) the unit step from the shop toward the road, cached per shop
  const spotOf = (coll, x, z, seed) => {
    if (spots.has(seed)) return spots.get(seed);
    let at = null;
    search: for (const r of [1.5, 3, 4.5, 6, 8, 10, 12, 14, 16]) for (let a = 0, n = Math.ceil(r * 2.2); a < n; a++) {
      const px = x + Math.cos(a / n * 6.2832) * r, pz = z + Math.sin(a / n * 6.2832) * r, y = isPave(coll, px, pz);
      if (y == null) continue;
      const l = Math.hypot(px - x, pz - z) || 1; at = [px, y, pz, (px - x) / l, (pz - z) / l]; break search;
    }
    spots.set(seed, at);
    return at;
  };
  function rebuild(px, pz, h) {
    const g = G(), coll = g?.streamer?.collider;
    if (!coll?.sidewalkAt) return false;
    const RR = forceLow || g.mobile?.lowSpecActive ? R_LOW : R, t0 = performance.now(), used = [];
    let n = 0, cold = false;
    const tx0 = Math.floor((px - RR) / 500), tx1 = Math.floor((px + RR) / 500), tz0 = Math.floor((pz - RR) / 500), tz1 = Math.floor((pz + RR) / 500);
    for (let tx = tx0; tx <= tx1; tx++) for (let tz = tz0; tz <= tz1; tz++) {
      for (const s of chunkShops(tx, tz) || []) {
        const [x, z, , cat, name] = s;
        if ((x - px) ** 2 + (z - pz) ** 2 > RR * RR || cat > 5) continue;
        const seed = Math.round(x * 10) * 7919 + Math.round(z * 10), items = clutterOf(cat, name, seed, h);
        if (!items.length) continue;
        if (!spots.has(seed)) {
          // slice the pavement searches (about 4 ms per tick) and warm collider cells on demand
          if (performance.now() - t0 > 4 || (coll.warmAt && coll.warmAt(x, z, .3) === false)) { cold = true; continue; }
        }
        const at = spotOf(coll, x, z, seed);
        if (!at) continue;
        const [ax, ay, az, ux, uz] = at, vx = -uz, vz = ux, base = Math.atan2(ux, uz);
        for (const [part, dx, dz, yaw, tint, design, tipped] of items) {
          if (n >= MAX) break;
          const wx = ax + vx * dx + ux * dz, wz = az + vz * dx + uz * dz;
          const y = isPave(coll, wx, wz);
          // boards keep 1 m of pavement toward the road (they stand by the door, not on the kerb)
          if (part === PART.board && isPave(coll, wx + ux, wz + uz) == null) continue;
          if (y == null || used.some(q => (q[0] - wx) ** 2 + (q[1] - wz) ** 2 < .8)) continue;
          used.push([wx, wz]);
          // local x is the scooter's length: a knocked-over one lies on its side (roll about local x, applied before the yaw)
          o3.position.set(wx, y - .005 + (tipped ? .08 : 0), wz); o3.rotation.order = 'YXZ'; o3.rotation.set(tipped ? Math.PI / 2 - .12 : 0, base + yaw, 0);
          o3.updateMatrix(); mesh.setMatrixAt(n, o3.matrix);
          mesh.setColorAt(n++, col.setRGB(part / PARTS, tint / 8, design / DESIGNS));
        }
      }
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    return !cold;
  }
  const run = () => {
    if (dead) return;
    const g = G(), P = g?.st?.pos;
    if (!P || !g.streamer?.shopsAt) return;
    const h = hourNow(), k = Math.round(P.x / 50) + ',' + Math.round(P.z / 50) + ',' + Math.round(h * 4) + ',' + (g.streamer.committedCount >> 3);
    if (k === key) return;
    key = k; ensure();
    if (!rebuild(P.x, P.z, h)) { key = ''; setTimeout(run, 60); }
  };
  const tick = setInterval(run, 1000);
  return {
    get count() { return mesh?.count || 0; },
    dispose() { dead = 1; clearInterval(tick); if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); } atlas?.dispose(); },
  };
}

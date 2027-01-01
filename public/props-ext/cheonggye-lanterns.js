// Cheonggyecheon lantern festival (청계천 등불 축제): painted hanji lanterns standing in the stream and silk lanterns along the walkways.
//   When: the 'lantern' festival window in public/data/news/events.json (KST month-day on the news clock). The 2026 to 27 season runs
//   Dec 11 to Jan 31, lit 18:00 to 23:00, from Cheonggye Plaza to Samilgyo (Seoul Tourism Organization, sto.or.kr/tourism03/view?stBusinessSeq=14).
//   The pieces stand unlit by day. ?lantern=1 forces the window on (shots, tests), ?lantern=0 off.
//   Where: along the centre line of public/data/cheonggyecheon.json from the plaza head to the Samilgyo crossing (S0 to S1 m), not under
//   the road and foot bridges (cross intervals) nor on the stepping stones (rows). Estimates, not a survey of any year's exhibition: the
//   kinds of pieces (traditional motifs and a year-end tree; no characters, brands or sponsors), their sizes, order and spacing.
//   Drawing: one mesh (+1 draw call, only within NEAR m and inside the view). cheonggye-lantern-shapes.js sculpts the pieces, PAINT draws
//   ribs, scales, petals, tiles and lattices on them, and the same mesh glows while lit. The triangles are chosen again as the viewer
//   walks: every point near by, every second or fourth further off (LEVELS). Off the phone low tier, one additive draw puts the
//   light of each lantern and its rippling reflection on the water (+1). No colliders: everything stands in the water or on the kerb line.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js), it follows the player by itself.
import { kstMD, inWindow } from './winter-festa.js';
import { every } from './season-tick.js';
import { Pile, MAKE, SPAN, shed, INK, floating, silk } from './cheonggye-lantern-shapes.js';

export const NEAR = 650, S0 = 14, S1 = 788, PITCH = 26, ROW = 8, SEASON = ['1211', '0131'], HOURS = [18, 23];
export const KINDS = Object.keys(MAKE);
export const LEVELS = [20, 55], CAP = 46000; // m from the viewer to the last full and the last half detail; most triangles joined at once
const GLOW = [.75, .42, .16]; // what the silk lanterns shed on the paving
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const forced = () => { try { const v = new URLSearchParams(globalThis.location?.search || '').get('lantern'); return v == null ? null : v !== '0'; } catch { return null; } };
export const litAt = h => h >= HOURS[0] && h < HOURS[1];

/** Point on the stream: s m from the plaza head. Returns the frame and the water span there. */
export function frame(D, s) {
  const S = D.s, st = D.step || 5, f = Math.max(0, Math.min(S.length - 1.001, s / st)), i = f | 0, t = f - i, A = S[i], B = S[i + 1];
  const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz) || 1, m = k => A[k] + (B[k] - A[k]) * t;
  const hl = m(2) - D.walk, hr = m(3) - D.walk; // water edges left and right of the centre line
  return { x: m(0), z: m(1), ux: dx / L, uz: dz / L, nx: -dz / L, nz: dx / L, hl, hr, mid: (hl - hr) / 2, half: (hl + hr) / 2, water: m(4) - D.depth + .12, walk: m(4) - D.depth + .4 };
}
const under = (D, s, pad) => (D.cross || []).some(([a, b]) => s > a - pad && s < b + pad);
const stones = (D, s, pad) => (D.rows || []).some(r => Math.abs(r - s) < pad);

const CORNERS = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
/** Layout only (no THREE). pile: the points and patches of every object; pieces: [s, kind, x, z]; rows: walkway lantern feet [x, z, side];
 *  pools: light on the water or walkway [x, y, z, height of the light, size of it, rgb, reflects (1 on water), heights of its corners as the water falls]. */
export function layout(D) { const it = steps(D); for (;;) { const r = it.next(); if (r.done) return r.value; } }
/** The same in small steps, for the time that frames leave over (src/frame-work.js). */
export function* steps(D) {
  const pile = new Pile(196608), pieces = [], rows = [], pools = [];
  let n = 0;
  for (let s = S0 + 8; s <= S1 - 6; s += PITCH) {
    const k = n++, kind = KINDS[k % KINDS.length], base = s + (hash(k, 3) - .5) * 6;
    const at = [0, 5, -5, 9].map(d => base + d).find(q => q < S1 - 3 && !under(D, q, 5) && !stones(D, q, SPAN[kind] + 1.6)); if (at == null) continue;
    const F = frame(D, at); if (F.half < 2) continue;
    const w = Math.min(1.5, F.half - .5), turn = Math.floor(k / KINDS.length), on = (a, b) => [F.x + F.ux * a + F.nx * (F.mid + b), F.z + F.uz * a + F.nz * (F.mid + b)], [cx, cz] = on(0, 0);
    MAKE[kind](pile.open(cx, F.water, cz, F.ux, F.uz, kind), w, turn);
    yield;
    const [h, r, c] = shed(kind, turn); pools.push([cx, F.water + .03, cz, h, r, c, 1, CORNERS.map(([i, j]) => frame(D, at + (i * F.ux + j * F.uz) * (r + 6)).water + .05)]);
    pieces.push([+at.toFixed(1), kind, cx, cz]);
    // a few lotus lamps floating beside the piece
    for (let j = 0; j < 4; j++) {
      const a = (j % 2 ? 1 : -1) * (SPAN[kind] + .7 + hash(k, 20 + j) * 3.2), b = (hash(k, 30 + j) - .5) * 2 * Math.min(2, Math.max(0, F.half - .8));
      if (at + a > S1 || at + a < S0 || under(D, at + a, .5) || stones(D, at + a, .9)) continue;
      const [x, z] = on(a, b); floating(pile.open(x, F.water, z, F.ux, F.uz, 'lamp'), k + j); yield;
    }
  }
  // walkway lanterns: a crook on the kerb at the water's edge, sides alternating
  for (let s = S0, k = 0; s <= S1; s += ROW, k++) {
    if (under(D, s, 1)) continue;
    const F = frame(D, s), sd = k % 2 ? 1 : -1, o = sd > 0 ? F.hl + .12 : -(F.hr + .12), x = F.x + F.nx * o, z = F.z + F.nz * o, y = F.walk;
    silk(pile.open(x, y, z, F.ux, F.uz, 'silk'), sd);
    pools.push([x + F.nx * sd * .3, y + .03, z + F.nz * sd * .3, 1.8, .55, GLOW, 0]);
    rows.push([x, z, sd]); if (k % 3 === 0) yield;
  }
  return { pile, pieces, rows, pools };
}
export const detail = (d, low) => Math.max(low ? 2 : 1, d < LEVELS[0] ? 1 : d < LEVELS[1] ? 2 : 4);
/** Triangles of one object at a detail step (1, 2 or 4). */
export const cost = (o, step) => o.grids.reduce((n, [, u, v]) => n + 2 * Math.ceil(u / step) * Math.ceil(v / step), 0);
/** Joins the points of all objects for a viewer at x, z into the index table idx. Returns the number of entries used. */
export function join(items, idx, x, z, low = false) {
  const near = items.map(o => [Math.hypot(o.x - x, o.z - z), o]).sort((a, b) => a[0] - b[0]); let k = 0, left = idx.length / 3 - items.reduce((n, o) => n + cost(o, 4), 0);
  for (const [d, o] of near) {
    let step = detail(d, low); while (step < 4 && cost(o, step) - cost(o, 4) > left) step *= 2;
    left -= cost(o, step) - cost(o, 4);
    for (const [b, nu, nv] of o.grids) for (let j = 0; j < nv; j += step) for (let i = 0, w = nu + 1, j1 = Math.min(nv, j + step); i < nu; i += step) {
      const i1 = Math.min(nu, i + step), p = b + j * w, q = b + j1 * w; idx[k++] = p + i; idx[k++] = p + i1; idx[k++] = q + i1; idx[k++] = p + i; idx[k++] = q + i1; idx[k++] = q + i;
    }
  }
  return k;
}

// Paint on the paper, in the units each patch gives (su, sv). Lines grow faint before they get thinner than a pixel.
export const PAINT_V = [['common', 'attribute vec2 aLan;varying vec4 vLan;'], ['begin_vertex', 'float lanMark=floor(color.a*255.+.5);vLan=vec4(aLan*64.,floor(lanMark/16.),mod(lanMark,16.)/10.);']];
export const PAINT_F = [['common', /* glsl */`varying vec4 vLan;uniform float uLanLit;
float lanHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lanSoft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lanHash(i),lanHash(i+vec2(1.,0.)),f.x),mix(lanHash(i+vec2(0.,1.)),lanHash(i+vec2(1.,1.)),f.x),f.y);}
float lanLine(float x,float w,float px){float d=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+px,d))*min(1.,2.5*w/max(px,.0001));}
float lanInk=0.,lanHot=1.;`], ['color_fragment', /* glsl */`{
vec2 q=vLan.xy;float kind=floor(vLan.z+.5);vec2 px=max(fwidth(q),vec2(.0001));vec3 c=diffuseColor.rgb;
float fibre=lanSoft(q*vec2(9.,3.))*.6+lanSoft(q*23.)*.4;fibre=mix(.5,fibre,1./(1.+4.*max(px.x,px.y)*9.));
if(kind>.5)c*=.88+.24*fibre;
if(kind>.5&&kind<1.5){lanInk=max(lanLine(q.x,.025,px.x),lanLine(q.y,.025,px.y))*.55;}
else if(kind<2.5&&kind>1.5){float r=floor(q.y);vec2 s=vec2(fract(q.x+.5*mod(r,2.))-.5,fract(q.y));float d=length(s*vec2(1.,.92)),w=px.x+px.y,f=1./(1.+w*w*6.);
lanInk=(1.-smoothstep(.05,.05+w,abs(d-.5)))*.7*f;c*=mix(1.,.72+.5*smoothstep(.0,.5,d),f);}
else if(kind<3.5&&kind>2.5){float x=q.x*2.-1.;lanInk=lanLine(x*4.*(1.+q.y*.4),.05,px.x*10.)*.28*smoothstep(1.,.3,q.y);lanInk=max(lanInk,smoothstep(.9-px.x*2.,.97,abs(x))*.5);}
else if(kind<4.5&&kind>3.5){lanInk=lanLine(q.x,.04,px.x)*.5;lanInk=max(lanInk,lanLine(q.x*5.+q.y*2.,.12,px.x*5.+px.y*2.)*.16);lanInk=max(lanInk,lanLine(q.y,.03,px.y)*.3);}
else if(kind<5.5&&kind>4.5){float r=abs(fract(q.x)-.5)*2.,f=1./(1.+px.x*3.);c*=mix(1.,1.3-.85*smoothstep(.35,.75,r),f);lanInk=lanLine(q.y+.12*r,.05,px.y+px.x*.2)*.45;}
else if(kind<6.5&&kind>5.5){vec2 s=fract(q)-.5;float d=abs(s.x)+abs(s.y)*.9,f=1./(1.+px.x*4.);vec3 m=d<.14?vec3(.9,.82,.6):d<.25?vec3(.62,.03,.02):d<.33?vec3(.86,.72,.3):d<.42?vec3(.05,.12,.5):c;c=mix(mix(c,vec3(.35,.2,.14),.4),m,f);lanInk=lanLine(q.y,.05,px.y)*.5;}
else if(kind<7.5&&kind>6.5){float m=lanSoft(q*vec2(.42,.5)+3.)*.65+lanSoft(q*vec2(1.1,1.2))*.35;c*=mix(vec3(1.08),vec3(.6,.55,.5),smoothstep(.45,.68,m));lanInk=max(lanLine(q.x,.018,px.x)*.32,lanLine(q.y,.018,px.y)*.32);}
else if(kind<8.5&&kind>7.5){lanInk=max(lanLine(q.x,.075,px.x),lanLine(q.y,.06,px.y))*.93;}
else if(kind<9.5&&kind>8.5){float n=lanSoft(vec2(q.x*5.,q.y*3.)),t=abs(fract(q.x*2.+n*.3)-.5)*2.;float f=1./(1.+px.x*8.);c*=mix(1.,.45+.9*t*(.6+.6*n),f);lanInk=lanLine(q.y+.18*sin(q.x*2.),.035,px.y+px.x*.3)*.35;
vec2 g=vec2(q.x*2.,q.y*2.);vec2 i=floor(g);float r=length((fract(g)-.5-(vec2(lanHash(i),lanHash(i+7.))-.5)*.5)*vec2(1.,1.3));float b=(1.-smoothstep(.07,.13+px.x,r))*min(1.,.3/max(px.x*2.,.001));c=mix(c,vec3(1.,.72,.3),b*(.3+.7*uLanLit));lanHot=1.+2.2*b;lanInk*=1.-b;}
else if(kind<10.5&&kind>9.5){float r=floor(q.y);float x=q.x+.5*mod(r,2.);c*=mix(1.,.8+.35*lanHash(vec2(floor(x),r)),1./(1.+px.x*3.));lanInk=max(lanLine(x,.03,px.x),lanLine(q.y,.045,px.y))*.6;}
else if(kind>10.5){float r=floor(q.y);vec2 s=vec2(fract(q.x+.5*mod(r,2.))-.5,fract(q.y));float d=length(s*vec2(1.,.9)),f=1./(1.+px.x*4.);c=mix(c,vec3(.85,.88,.86),(1.-smoothstep(.08,.12+px.x*2.,abs(fract(d*4.)-.5)))*.75*f);}
diffuseColor.rgb=c*(1.-lanInk);}`], ['emissivemap_fragment', /* glsl */`{
// Lamps inside: brightest where the paper is seen square on, darker towards the outline and on the wires.
float face=abs(dot(normal,normalize(vViewPosition)));
totalEmissiveRadiance+=diffuseColor.rgb*(uLanLit*vLan.w*lanHot*(.6+1.9*face*face)*(.7+.7*lanSoft(vLan.xy*.45+vLan.z))*(vLan.z>.5?vec3(1.18,.96,.7):vec3(1.05,1.,.9)));}`]];
// Light on the water: a soft spot under the lantern and its mirror picture, broken by ripples.
export const POOL_V = [['common', 'attribute vec4 aSpot;varying vec4 vSpot;varying vec3 vEye;varying float vWet;'], ['begin_vertex', 'vSpot=vec4(aSpot.xy,abs(aSpot.z),aSpot.w);vWet=step(0.,aSpot.z);vEye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;']];
export const POOL_F = [['common', 'varying vec4 vSpot;varying vec3 vEye;varying float vWet;uniform float uLanTime;'], ['color_fragment', /* glsl */`{
vec2 p=vSpot.xy;float h=vSpot.z,r=vSpot.w,t=uLanTime,far=length(vEye),calm=1./(1.+far*.03);
vec2 w=vec2(cos(p.x*9.+p.y*3.+t*2.1)+.7*cos(p.x*17.-p.y*11.-t*2.9),cos(p.y*8.-p.x*4.+t*1.7)+.7*cos(p.y*19.+p.x*7.+t*3.3))*.045*(.35+calm);
vec3 v=vEye/max(far,.001),n=normalize(vec3(w.x,1.,w.y)),m=reflect(-v,n),c=vec3(-p.x,h,-p.y);
float a=max(dot(c,m),0.),d=length(c-m*a)/r,f=.06+.94*pow(1.-max(dot(n,v),0.),4.);
float e=length(p)/(r+mix(1.6,6.,vWet)),edge=1.-smoothstep(.6,1.,e);
diffuseColor.rgb*=edge*(vWet*f*1.8*exp(-d*d*1.6)+(vWet>.5?.1:.24)*exp(-dot(p,p)/(r*r*1.7+.2)));}`]];
const patch = (s, V, F) => { for (const [k, t] of V) s.vertexShader = s.vertexShader.replace(`#include <${k}>`, `#include <${k}>\n${t}`); for (const [k, t] of F) s.fragmentShader = s.fragmentShader.replace(`#include <${k}>`, `#include <${k}>\n${t}`); };

/** The two meshes for a layout. U: { uLanLit, uLanTime }. */
export function meshes(THREE, L, U, low = false) {
  const g = new THREE.BufferGeometry(), { pile } = L, put = (k, a, w, norm) => g.setAttribute(k, new THREE.BufferAttribute(a.slice(0, pile.n * w), w, norm));
  put('position', pile.pos, 3, false); put('normal', pile.nor, 4, true); put('color', pile.col, 4, true); g.setAttribute('aLan', new THREE.BufferAttribute(pile.uv.slice(0, pile.n * 2), 2, true));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(CAP * 3), 1)); g.index.setUsage?.(35048); g.setDrawRange(0, 0); g.computeBoundingSphere();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: 2, roughness: .82 }); m.name = 'cheonggye-lanterns';
  m.onBeforeCompile = s => { s.uniforms.uLanLit = U.uLanLit; patch(s, PAINT_V, PAINT_F); }; m.customProgramCacheKey = () => 'cheonggye-lanterns-3';
  const body = new THREE.Mesh(g, m); body.name = 'cheonggye-lanterns-levels'; body.castShadow = body.receiveShadow = true; body.raycast = () => {};
  if (low) return { body, pool: null };
  const P = [], C = [], S = [], I = [];
  for (const [x, y, z, h, r, c, wet, ys] of L.pools) {
    const e = r + (wet ? 6 : 1.6), b = P.length / 3, k = wet ? 1.5 : .8;
    for (const [q, [i, j]] of CORNERS.entries()) { P.push(x + i * e, ys?.[q] ?? y, z + j * e); C.push(c[0] * k, c[1] * k, c[2] * k); S.push(i * e, j * e, wet ? h : -h, r); }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const pg = new THREE.BufferGeometry(), f = (k, a, s) => pg.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); f('position', P, 3); f('color', C, 3); f('aSpot', S, 4); pg.setIndex(I); pg.computeBoundingSphere();
  const pm = new THREE.MeshBasicMaterial({ vertexColors: true, blending: 2, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); pm.name = 'cheonggye-lanterns-pool';
  pm.onBeforeCompile = s => { s.uniforms.uLanTime = U.uLanTime; patch(s, POOL_V, POOL_F); }; pm.customProgramCacheKey = () => 'cheonggye-lanterns-pool-2';
  const pool = new THREE.Mesh(pg, pm); pool.name = 'cheonggye-lanterns-pool'; pool.renderOrder = 2; pool.raycast = () => {}; pool.onBeforeRender = () => { U.uLanTime.value = performance.now() / 1000 % 3600; };
  return { body, pool };
}

export function createCheonggyeLanterns({ THREE: T0 }, scene, D) {
  let built = null, dead = 0, lit = -1, timer = null, checkAt = 0, making = null;
  const U = { uLanLit: { value: 0 }, uLanTime: { value: 0 } };
  const G = () => globalThis.__game, mid = frame(D, (S0 + S1) / 2);
  // The calendar test compares SEASON and HOURS with the news event.
  const on = () => forced() ?? inWindow(kstMD(G()?.news?.now?.() ?? Date.now()), SEASON);
  const hour = () => { const g = G(); return g?.online?.hour ?? g?.hour ?? g?.clockH?.() ?? 12; };
  function clear() {
    making = null; if (!built) return;
    for (const m of built.meshes) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
    built = null; lit = -1; if (scene.userData) delete scene.userData.cheonggyeLanterns;
  }
  function show(L) {
    const THREE = G()?.THREE || T0, low = !!G()?.mobile?.lowSpecActive, { body, pool } = meshes(THREE, L, U, low); // the full namespace (the bundle passes a trimmed one)
    scene.add(body); if (pool) { pool.visible = false; scene.add(pool); }
    built = { meshes: pool ? [body, pool] : [body], body, pool, low, items: L.pile.items, pieces: L.pieces.length, rows: L.rows.length, x: NaN, z: NaN };
  }
  // sculpted in the time that frames leave over; stopped when the player goes or the season ends meanwhile
  function build() {
    const me = making = {}, work = globalThis.__koopWork, fail = e => { if (making === me) making = null; checkAt = performance.now() + 60000; console.warn('[cheonggye-lanterns] build failed', e?.message || e); };
    function* job() { const it = steps(D); for (;;) { if (making !== me) return; const r = it.next(); if (r.done) { making = null; show(r.value); return; } yield; } }
    try { if (work) Promise.resolve(work.run(job())).catch(fail); else for (const _ of job()); } catch (e) { fail(e); }
  }
  // the detail follows the viewer in steps of 5 m
  function follow(x, z) {
    if (Math.hypot(x - built.x, z - built.z) < 5) return; const g = built.body.geometry;
    built.x = x; built.z = z; g.setDrawRange(0, join(built.items, g.index.array, x, z, built.low)); g.index.needsUpdate = true;
  }
  const api = {
    get built() { return built; },
    update(px, pz) {
      if (dead) return;
      const now = performance.now();
      if (now >= checkAt) {
        checkAt = now + 5000;
        const want = Math.hypot(px - mid.x, pz - mid.z) < NEAR + (S1 - S0) / 2 && on();
        if (want && !built && !making) build(); else if (!want && (built || making)) clear();
      }
      if (built) {
        const l = litAt(hour()) ? 1 : 0;
        if (l !== lit) { U.uLanLit.value = l; if (built.pool) built.pool.visible = !!l; lit = l; }
        follow(px, pz);
        scene.userData.cheonggyeLanterns = { lit: !!l, pieces: built.pieces, rows: built.rows };
      }
    },
    dispose() { dead = 1; timer?.(); clear(); },
  };
  timer = every(500, () => { const p = G()?.st?.pos; if (p) api.update(p.x, p.z); });
  return api;
}

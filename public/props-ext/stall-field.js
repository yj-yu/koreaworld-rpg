// Draws the street stalls near the viewer: every stall is its own shape (stall-models.js), all of them joined into two meshes, one solid
//   and one clear (vinyl sheets and steam), so a row of twenty costs two draws. Each stall is taken in the version that fits its distance and
//   made one version at a time. The far version of each also stands at the end of the solid mesh and is what throws the shadow. Seen from more than FAR metres, or without stalls near, nothing is drawn.
//   It also keeps what goes with a stall: its solid, the light it throws on the ground at night, the place of its seller (npc/npc-places.js
//   reads the list named 'street-stall-sellers') and the list of open stalls for buying (sites/street-food.js).
//   Who puts stalls where: winter-stalls.js (snacks by subway exits, drinking tents) and town-stalls.js (busy streets).
import { buildStall, seller } from './stall-models.js';
import { drawSheet } from './stall-pictures.js';

const FAR = 170, HI = 6, NEAR = 22, CAST = 70, FULL = 6, KEEP = 1.18; // FULL: so many of the nearest stalls at most are more than the far version.
//  metres where the versions change and where a stall stops casting a shadow; KEEP: that much further before going back
const { hypot, sin, cos } = Math;

const VERTEX = `attribute vec2 aSheet;varying vec2 vSheet;varying float vLook,vLamp;varying vec3 vAt;\n`;
const SURFACE = `uniform sampler2D uSheet;uniform float uNight;varying vec2 vSheet;varying float vLook,vLamp;varying vec3 vAt;
float sH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float sN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sH(i),sH(i+vec2(1,0)),f.x),mix(sH(i+vec2(0,1)),sH(i+vec2(1,1)),f.x),f.y);}
// heavy cloth of the drinking tents: soft folds that fan out from the ties, seams a metre apart, a rope round the walls, a dirty hem
float tentFold(vec2 q){
  float low=clamp(1.-q.y/2.05,0.,1.),roof=step(2.04,q.y),u=q.x,w=u*8.5+sin(u*2.3+1.7)*2.2+sin(u*5.1)*.7;
  float hang=sin(w)*abs(sin(w*.5+1.3)),c=.45*sin(u*3.4+sin(u*1.3)*1.6)+.55*hang*(.2+.8*smoothstep(1.9,.3,q.y)),f=1.+.34*c*(.3+.7*low)*(1.-roof);
  f*=mix(.6,1.,smoothstep(0.,.25,q.y))*(1.-.14*smoothstep(1.86,2.03,q.y)*(1.-roof));
  float s=abs(fract(u+.5)-.5);f*=1.-(1.-roof)*.3*(1.-smoothstep(.006,.018,s));
  float rope=1.-smoothstep(.009,.02,abs(q.y-.84-.035*sin(u*3.1+1.)));return mix(f,.4+.2*step(.5,fract((u-q.y)*22.)),rope*(1.-roof));
}
`;
const COLOUR = `float sk=floor(vLook+.5),sGrime=sN(vAt.xz*7.+vAt.y*9.)*.6+sN(vAt.xy*31.+vAt.z*23.)*.4,sFold=1.;
if(sk>2.5&&sk<4.5||sk>7.5&&sk<8.5){vec3 t=texture2D(uSheet,vSheet).rgb;diffuseColor.rgb*=t*(t*(t*.305306+.682171)+.012523);}
if(sk>6.5&&sk<7.5){ // pressed holes in a sheet of steel, a grid of 45 mm
  vec2 m=vSheet*4./.045,c=fract(m)-.5;float a=fwidth(m.y)+fwidth(m.x);diffuseColor.rgb*=1.-.72*(1.-smoothstep(.2,.2+max(a,.06),length(c)))*(1.-smoothstep(.35,.9,a))-.1*smoothstep(.35,.9,a);
}
if(sk>8.5&&sk<9.5){sFold=tentFold(vec2(vSheet.x*7.2,vSheet.y*5.));diffuseColor.rgb*=sFold;}
if(sk>1.5&&sk<2.5){float c=sN(vec2(vAt.x*9.+vAt.z*7.,vAt.y*2.5));sFold=.86+.28*c;diffuseColor.rgb*=sFold;}
if(sk<3.5||sk>6.5&&sk<7.5||sk>8.5)diffuseColor.rgb*=.84+.24*sGrime;
`;
const LIGHT = `{vec3 warm=vec3(1.,.8,.56);float on=.05+.95*uNight;
if(sk>4.5&&sk<5.5)totalEmissiveRadiance+=vColor.rgb*(.7+3.4*uNight);
else if(sk>3.5&&sk<4.5)totalEmissiveRadiance+=diffuseColor.rgb*(.12+1.25*uNight);
else if(sk>8.5)totalEmissiveRadiance+=diffuseColor.rgb*warm*sFold*(.1+vLamp)*3.*on;
else totalEmissiveRadiance+=diffuseColor.rgb*warm*vLamp*(sk>1.5&&sk<2.5?4.2:8.)*on;}
`;
// clear sheets: a milky film with bright creases, lit from inside at night. Steam: soft puffs that rise about a metre, lean out and thin
const CLEAR = [`uniform float uSwayT;uniform vec2 uWind;attribute vec4 color;attribute vec2 aSheet;varying vec3 vN,vV,vAt;varying vec4 vK;
void main(){
  float a=color.a*255.,look=floor(a/16.+.01);vAt=position;vec4 mv;
  if(look>10.5){
    float ph=fract(aSheet.x+position.x*.37+position.z*.23+uSwayT*.2);vec4 w=modelMatrix*vec4(position+vec3(.06*sin(ph*8.+aSheet.x*40.),1.05*ph,.05*sin(ph*6.+position.x*5.)),1.);w.xz+=uWind*60.*ph*ph;
    mv=viewMatrix*w;mv.xy+=(color.rg-.5)*(.22+.75*ph);vK=vec4(color.rg*2.-1.,smoothstep(0.,.16,ph)*pow(1.-ph,1.6),1.);
  }else{mv=modelViewMatrix*vec4(position,1.);vK=vec4(a-look*16.,aSheet,0.);}
  vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;
}`, `uniform float uNight;varying vec3 vN,vV,vAt;varying vec4 vK;
void main(){
  float day=1.-uNight;
  if(vK.w>.5){float r=1.-min(1.,length(vK.xy));gl_FragColor=vec4(mix(vec3(.82),vec3(.62,.5,.36),uNight),r*r*(3.-2.*r)*vK.z*.34);return;}
  if(vK.y>.25&&vK.y<.65){ // clouded sheet of a drinking tent: the guests behind it are soft shapes, the bulbs make it glow
    float h=.8+(vK.y-.3)*3.53,x=vK.z*3.2,s=0.;
    for(int i=0;i<4;i++){float k=float(i),r=fract(k*.37+.21),px=.3+k*.78+(r-.5)*.3,hy=1.1+r*.18,dy=h-hy,dx=x-px;s=max(s,max(1.-smoothstep(.05,.17,length(vec2(dx*1.15,dy*.95))),(1.-smoothstep(-.02,.14,abs(dx)-.19-(hy-.12-h)*.25))*(1.-smoothstep(-.12,.02,dy+.1)))*(.6+.4*r));}
    float w=sin(x*9.+sin(h*2.3+x*3.)*1.6)*.5+.5;vec3 c=mix(vec3(.62,.65,.66),vec3(1.,.66,.34)*(.75+.5*smoothstep(1.,1.8,h)),uNight)*(.9+.14*w)*(1.-(.35+.35*uNight)*s);
    gl_FragColor=vec4(c,.62+.26*s);return;
  }
  float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.),u=vAt.x+vAt.z,c=sin(u*13.+sin(vAt.y*2.3+u*4.)*1.7)*.5+.5,g=pow(sin(u*31.+vAt.y*1.3+sin(vAt.y*5.)*.8)*.5+.5,9.);
  vec3 k=vec3(.66,.7,.72)*(.12+.88*day)+vec3(.9,.6,.32)*vK.x/15.*.7*uNight;
  gl_FragColor=vec4(k*(.8+.5*g),clamp(.1+.12*c+.3*g*.6+.4*f+vK.y*.42,0.,.86));
}`];

export function createStallField({ THREE }, scene, { still = false } = {}) {
  const G = () => globalThis.__game, sets = new Map(), night = { value: 0 }, made = new Map();
  let all = [], solid = null, clear = null, sheet = null, drawing = null, sig = '', dead = false;

  function materials() {
    const cv = document.createElement('canvas'), web = !G()?.renderer?.isWebGPURenderer; drawing = drawSheet(cv);
    sheet = new THREE.CanvasTexture(cv); sheet.anisotropy = 4; if (web) sheet.type = 1018; // 16 bits a dot (UnsignedShort5551Type)
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, side: THREE.DoubleSide, envMapIntensity: .8 });
    m.onBeforeCompile = s => {
      s.uniforms.uSheet = { value: sheet }; s.uniforms.uNight = night;
      s.vertexShader = VERTEX + s.vertexShader.replace('#include <color_vertex>', 'vColor=vec4(color.rgb*color.rgb,1.);float sA=color.a*255.;vLook=floor(sA/16.+.01);vLamp=(sA-vLook*16.)/15.;vSheet=aSheet;vAt=position;');
      s.fragmentShader = SURFACE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOUR)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(sk>.5&&sk<1.5)roughnessFactor=.34+.25*sGrime;if(sk>5.5&&sk<6.5||sk>7.5&&sk<8.5)roughnessFactor=.28;if(sk>2.5&&sk<4.5)roughnessFactor=.5;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(sk>.5&&sk<1.5)metalnessFactor=.62;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + LIGHT);
    };
    m.customProgramCacheKey = () => 'street-stalls-1';
    const sway = G()?.streamer?.sway, c = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uNight: night, uSwayT: sway?.uSwayT || { value: 0 }, uWind: sway?.uWind || { value: new THREE.Vector2() } }, vertexShader: CLEAR[0], fragmentShader: CLEAR[1] });
    return [m, c];
  }
  function mesh(material, name) { const m = new THREE.Mesh(new THREE.BufferGeometry(), material); m.name = name; m.room = [0, 0]; m.onBeforeShadow = () => m.geometry.setDrawRange(m.lit, m.full - m.lit); m.onAfterShadow = () => m.geometry.setDrawRange(0, m.lit); return m; }
  // room for v corners and i numbers, kept while it fits
  function room(m, v, i) {
    const g = m.geometry; if (v <= m.room[0] && i <= m.room[1] && v * 3 > m.room[0]) return;
    g.dispose(); v = Math.ceil(v * 1.05); i = Math.ceil(i * 1.05); m.room = [v, i];
    const put = (n, A, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(new A(v * k), k, norm));
    put('position', Float32Array, 3, false); put('normal', Int8Array, 4, true); put('color', Uint8Array, 4, true); put('aSheet', Uint16Array, 2, true); g.setIndex(new THREE.BufferAttribute(new (v > 65535 ? Uint32Array : Uint16Array)(i), 1));
  }
  function join(m, part, ox, oz) {
    let v = 0, n = 0, bulk = 0; const own = all.filter(q => q.now), list = own.map(q => [q, q.now[part]]);
    if (part === 'solid') { bulk = list.length; for (const q of own) if (q.cast) list.push([q, q.shade.solid]); }
    for (const [, s] of list) { v += s.n; n += s.I.length; }
    m.visible = n > 0; if (!n) { m.removeFromParent(); return; }
    room(m, v, n); const g = m.geometry, A = g.attributes, P = A.position.array, N = A.normal.array, I = g.index.array; let b = 0, e = 0;
    list.forEach(([q, s], at) => {
      if (at === bulk) m.lit = e; // the shadow copies start here
      const c = cos(q.yaw), w = sin(q.yaw), x = q.x - ox, z = q.z - oz;
      for (let i = 0; i < s.n; i++) { const o = i * 3, t = (b + i) * 3, a = s.P[o], d = s.P[o + 2], j = i * 4, k = (b + i) * 4; P[t] = x + a * c + d * w; P[t + 1] = q.y + s.P[o + 1]; P[t + 2] = z - a * w + d * c; N[k] = s.N[j] * c + s.N[j + 2] * w; N[k + 1] = s.N[j + 1]; N[k + 2] = s.N[j + 2] * c - s.N[j] * w; }
      A.color.array.set(s.C, b * 4); A.aSheet.array.set(s.U, b * 2); for (let i = 0; i < s.I.length; i++) I[e + i] = s.I[i] + b; b += s.n; e += s.I.length;
    });
    m.full = n; if (part !== 'solid' || bulk === list.length) m.lit = n;
    for (const k in A) A[k].needsUpdate = true; g.index.needsUpdate = true; g.setDrawRange(0, m.lit); m.position.set(ox, 0, oz);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of all) if (q.now) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    g.boundingSphere ||= new THREE.Sphere(); g.boundingSphere.center.set((x0 + x1) / 2 - ox, (y0 + y1) / 2 + 1.3, (z0 + z1) / 2 - oz); g.boundingSphere.radius = hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 3;
    if (!m.parent) scene.add(m);
  }
  const keyOf = (o, l) => `${o.sell}|${o.form}|${o.seed}|${o.cloth}|${o.paint}|${o.front}|${o.shut ? 1 : 0}|${l}`;
  /** one look round from (x, z): picks versions, makes at most one that is missing, joins again when something changed. True when all is there */
  function look(x, z) {
    let want = null, wd = 1e9, next = '', done = true; const used = new Set();
    const near = all.map(q => hypot(q.x - x, q.z - z) / ((q.level ?? 3) < 2 ? KEEP : 1)).sort((a, b) => a - b), last = near[FULL] ?? 1e9;
    for (const q of all) {
      const d = hypot(q.x - x, q.z - z), was = q.level ?? 3; let l = d / (was < 2 ? KEEP : 1) >= last ? (d < FAR * (was < 3 ? KEEP : 1) ? 2 : 3) : d < HI * (was === 0 ? KEEP : 1) ? 0 : d < NEAR * (was < 2 ? KEEP : 1) ? 1 : d < FAR * (was < 3 ? KEEP : 1) ? 2 : 3;
      q.level = l; q.cast = d < CAST * (q.cast ? KEEP : 1); q.now = null; if (l > 2) continue;
      const k = keyOf(q.o, l), f = keyOf(q.o, 2), got = made.get(k); used.add(k); used.add(f); q.shade = made.get(f);
      if (!q.shade) { if (d - FAR < wd) { wd = d - FAR; want = [q.o, 2, f]; } continue; } // far versions first: they stand in for the others
      if (!got && d < wd) { wd = d; want = [q.o, l, k]; }
      q.now = got; for (const o of [2, 1, 0]) if (!q.now) { const e = keyOf(q.o, o); if (made.has(e)) { q.now = made.get(e); used.add(e); } }
      if (q.now) next += `${q.id}:${q.now.level}${q.cast ? 's' : ''},`;
    }
    if (want) { const s = buildStall(want[0], want[1]); made.set(want[2], { solid: s.solid, clear: s.clear, level: want[1], triangles: s.triangles }); done = false; }
    if (!want) for (const k of made.keys()) if (!used.has(k)) made.delete(k);
    if (next !== sig) { sig = next; if (next) { if (!solid) { const [a, b] = materials(); solid = mesh(a, 'street-stalls'); solid.castShadow = solid.receiveShadow = true; clear = mesh(b, 'street-stalls-clear'); clear.renderOrder = 2; } } if (solid) { const ox = Math.round(all[0]?.x || 0), oz = Math.round(all[0]?.z || 0); join(solid, 'solid', ox, oz); join(clear, 'clear', ox, oz); } }
    if (drawing) { const n = drawing.next(); done = false; if (n.done) { drawing = null; sheet.needsUpdate = true; } }
    return done;
  }
  let timer = 0; if (!still) timer = setInterval(() => { const g = G(), p = g?.camera?.position || g?.st?.pos; if (p && !dead && (all.length || sig)) look(p.x, p.z); }, 90);
  return {
    /** the stalls of one source: rows { x, y, z, yaw, o: design(...) } with customers on the side of local -z */
    set(key, rows) { if (rows?.length) sets.set(key, rows.map((q, i) => ({ ...q, id: `${key}${i}@${Math.round(q.x * 10)},${Math.round(q.z * 10)}${q.o.shut ? 's' : ''}` }))); else sets.delete(key); const old = new Map(all.map(q => [q.id, q.level])); all = [...sets.values()].flat(); for (const q of all) q.level = old.get(q.id); },
    look, night, get rows() { return all; }, get meshes() { return [solid, clear]; },
    dispose() { dead = true; clearInterval(timer); for (const m of [solid, clear]) if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } sheet?.dispose(); made.clear(); all = []; sets.clear(); },
  };
}

// light on the paving before each form (street-glow.js front rows; the tents as bright as before, the others by the number of their bulbs)
const SHINE = { tent: 3.2, cart: 3.4, booth: 2.8, wide: 3.4, canopy: 2.8, parasol: 1.6 };
/** the one field of the game, shared by all who put up stalls; release() when done */
export function stallField(deps, scene) {
  const U = scene.userData; if (U.streetStalls) { U.streetStalls.users++; return U.streetStalls; }
  const G = () => globalThis.__game, field = createStallField(deps, scene), solids = new Map(), M = new deps.THREE.Matrix4();
  const sellers = Object.assign(new deps.THREE.Object3D(), { name: 'street-stall-sellers', instanceMatrix: { array: new Float32Array(16 * 128) }, count: 0 }); scene.add(sellers);
  let fronts = [], lit = null, open = [], inRoad = [];
  const solid = (key, list) => { const ex = G()?.streamer?.collider?.extra; if (!ex) return; for (const c of solids.get(key) || []) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); } solids.set(key, list); if (list.length) ex.push(...list); };
  const light = () => { const l = G()?.streetlights, want = field.night.value > .3 && fronts.length ? fronts : null; if (!l || want === lit) return; lit = want; if (want) (l.areaFronts ||= new Map()).set('street-stalls', want); else l.areaFronts?.delete('street-stalls'); };
  const tick = setInterval(() => {
    const g = G(); if (!g) return;
    // night: the street lights, the darkness of the sky or the clock (any one is enough, as winter-festa.js)
    const h = +g.hour >= 0 ? +g.hour % 24 : +g.clockH?.(), dark = +g.env?.dark;
    field.night.value = Math.max(+g.streetlights?.glow || 0, Number.isFinite(dark) ? Math.min(1, dark) : 0, Number.isFinite(h) ? (h >= 18 || h < 6.5 ? 1 : h >= 17.5 ? (h - 17.5) * 2 : 0) : 0); light();
  }, 1000);
  return U.streetStalls = {
    users: 1, /** another number once other stalls are open */ ver: 0, field, get open() { return open; },
    /** stalls on the edge of a carriageway, for the cars that pass them; a new list whenever they change */
    get inRoad() { return inRoad; },
    /** rows as in the field, each with its solid (kerbSpot). No rows: taken away */
    set(key, rows = []) {
      field.set(key, rows); solid(key, rows.map(q => q.solid).filter(Boolean)); open = field.rows.filter(q => !q.o.shut);
      if (rows.some(q => q.road) || inRoad.some(q => q.key === key)) inRoad = [...inRoad.filter(q => q.key !== key), ...rows.filter(q => q.road).map(q => ({ key, x: q.x, z: q.z, yaw: q.yaw + Math.PI / 2 }))];
      fronts = open.map(q => [q.x, q.z, q.y + 2.9, '', 0, -sin(q.yaw), -cos(q.yaw), 1, SHINE[q.o.form], 1.1, 1]); light();
      this.ver = open.reduce((n, q) => n + Math.round(q.x * 7 + q.z), open.length); sellers.count = Math.min(128, open.length);
      for (let i = 0; i < sellers.count; i++) { const q = open[i], [a, b] = seller(q.o.form), c = cos(q.yaw), s = sin(q.yaw); M.makeRotationY(q.yaw + Math.PI).setPosition(q.x + a * c + b * s, q.y, q.z - a * s + b * c).toArray(sellers.instanceMatrix.array, i * 16); }
    },
    /** metres to the nearest open stall */
    nearest(x, z) { let d = 1e9; for (const q of open) d = Math.min(d, hypot(q.x - x, q.z - z)); return d; },
    release() { if (--this.users > 0) return; clearInterval(tick); for (const k of [...solids.keys()]) solid(k, []); G()?.streetlights?.areaFronts?.delete('street-stalls'); sellers.removeFromParent(); field.dispose(); delete U.streetStalls; },
  };
}

// ---- what a stall keeps clear of
/** trees, lamps and bus stops: [x, z, metres] */
export function obstacles(g) {
  const out = []; for (const t of g.streamer.boulevardTrees || []) out.push([t.x, t.z, 1.9]); for (const l of g.streetlights?.lamps || []) out.push([l.x, l.z, 1.6]); for (const s of g.busStops?.stops || []) out.push([s.x, s.z, 10]); return out;
}
export const hits = (list, b) => list.some(([x, z, r]) => (x - b[0]) ** 2 + (z - b[2]) ** 2 < r * r);
/** the hour stalls go by: Seoul's when playing together, else the game's own clock (__game.hour is only there online) */
export const hourOf = g => { const h = +(g.hour ?? g.clockH?.() ?? 12); return Number.isFinite(h) ? (h % 24 + 24) % 24 : 12; };
/** whether a stall that reaches `r` metres from b stands on tactile paving (road-covers.js rows, kinds 3 and 4: a strip a long and b wide turned by its yaw) */
export function onGuide(scene, b, r) {
  for (const q of scene.userData.roadCoverRows?.(Math.floor(b[0] / 500), Math.floor(b[2] / 500)) || []) {
    if (q[4] !== 3 && q[4] !== 4) continue; const dx = b[0] - q[0], dz = b[2] - q[2], c = cos(q[3]), s = sin(q[3]);
    if (Math.abs(dx * c - dz * s) < q[5] / 2 + r && Math.abs(dx * s + dz * c) < q[6] / 2 + r) return true;
  }
  return false;
}

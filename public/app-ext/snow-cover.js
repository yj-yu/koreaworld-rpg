// Lying snow and rain on street furniture: shelters, benches, bins, bollards, planters, awnings, sign tops, lamp arms, rails, parked
// bikes and scooters, equipment on roofs. Loaded by src/tree-wind.js the first time anything is wet or white, so clear weather never
// pays for it. It adds a few shader lines to the materials those props already have: no mesh, no texture, no draw call. The new
// program of a material is built behind a stand-in that is not drawn, and the material changes over when it is ready.
// Trees, cars, ground, walls and building roofs have snow of their own. How much lies where is by eye (estimated).
const NOISE = `uniform float uSnCov,uSnWet,uSnFoot;uniform vec3 uSnEye;
float snH(vec2 v){vec3 q=fract(v.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float snN(vec2 v,float p){
vec2 a=floor(v),t=fract(v);t=t*t*(3.-2.*t);
vec2 b=mod(a,p),c=mod(a+1.,p);
return mix(mix(snH(b),snH(vec2(c.x,b.y)),t.x),mix(snH(vec2(b.x,c.y)),snH(c),t.x),t.y);
}`;
// After the normal is final. uSnEye is the camera within a 64 m tile, so the pattern keeps its precision anywhere in Korea.
const COVER = `if(uSnCov+uSnWet>0.){
float snU=dot(normal,viewMatrix[1].xyz);
vec2 snQ=uSnEye.xz-vec2(dot(viewMatrix[0].xyz,vViewPosition),dot(viewMatrix[2].xyz,vViewPosition));
float snG=.55*snN(snQ*5.,320.)+.29*snN(snQ*17.,1088.)+.16*snN(snQ*61.,3904.),snF=smoothstep(.38,.82,snU);
SNLEAFfloat snM=smoothstep(0.,.17,1.8*uSnCov*snF-snG*(.3+.95*(1.-uSnCov)));
snM=max(snM,snF*min(3.*uSnCov,.6)*(.35+.65*snN(snQ*131.,8384.)))SNKEEP;
#ifdef PROP_SOAK
float snW=0.;
#else
float snW=uSnWet*(1.-snM)SNKEEP;
#endif
diffuseColor.rgb*=1.-snW*(.2+.12*step(.38,snU));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.835,.89)*(.8+.2*smoothstep(.2,1.,snM))*(.92+.12*snG),snM);
#ifdef STANDARD
roughnessFactor=mix(mix(roughnessFactor,min(roughnessFactor,mix(.36,.2,snF*smoothstep(.4,.62,snG))),snW),.92,snM);
metalnessFactor*=1.-snM;
#endif
}`;
export const COVER_GLSL = [NOISE, COVER];

// Leaves and twigs drawn on upright cards face sideways, so their normal says nothing. Snow sits on the upper 2 cm of each leaf
// instead: where the picture ends just above. A leaf thinner than a pixel turns partly white (share by eye).
const LEAF = `#ifdef USE_MAP
vec2 snY=dFdy(vMapUv);
float snPx=length(dFdy(vViewPosition)),snEnd=clamp((diffuseColor.a-texture2D(map,vMapUv+snY*clamp(.02/max(snPx,1e-5),1.,24.)).a)*2.,0.,1.);
snF=max(.14*snF,mix(snEnd,.13,smoothstep(.01,.04,snPx)));
#endif
`;

// What takes it: every instanced prop of the street, the few props merged into one mesh, and the modelled tables, parasols and
// planters of the famous streets (landmark parts named lm-near-...-street). What does not: things with snow of
// their own, people, flat marks and decals, lit letters, water and tunnels. Modelled buildings (lm-near, lm-far) take it on
// upward faces only, and from 4 m above their foot, so the floor of a lobby behind glass stays dry.
const ALSO = /^(seoul-street-(furniture|details)|traffic-light-poles|streetlights|bus-stops|mountain-decks)/;
const NOT = /chunk-streamer|skyline|crowd|pedestrian|cyclist|npc(?!-parked)|rider|breath|avatar|traffic-(?!light-poles|road-signs)|vehicle|lamps$|legend|letter|glyph|names?$|fins|leaves|covers|stickers|marking|hump|grate|shadow|pool|water|glow|exhaust|boat|ferr|metro|subway|window|glass|cross|panels|lm-|kart|person|people|flag|fire|smoke|bird/i;
const OWN = /uSnow|uVSnow|uniforms\.u[BT] ?=/, NOTB = /water|glow|flag|letter|sign|screen|legend|shadow|person|people/i, FOOT = 4;
// Modelled ground under the open sky: famous streets, and the squares, which would else stay bare in deep snow.
const OPEN = /^lm-near-(.*-street|(seoul|cheonggye)-plaza|gwanghwamun-square)$/;
// the group of the modelled building a mesh belongs to
export function building(o) {
  for (let p = o; p; p = p.parent) if (/^lm-(near|far)-/.test(p.name || '')) return OPEN.test(p.name) ? null : p;
  return null;
}
export function takesSnow(o, m) {
  if (!m || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) || m.isMeshToonMaterial) return false;
  let dressing = 0;
  if (building(o)) return !m.transparent && !o.isSkinnedMesh && !NOTB.test(o.name + m.name) && !OWN.test('' + m.onBeforeCompile);
  for (let p = o; p; p = p.parent) if (OPEN.test(p.name)) dressing = 1;
  if (!(dressing || o.isInstancedMesh || ALSO.test(o.name)) || o.isSkinnedMesh || m.transparent && !/^bus-stops/.test(o.name)) return false;
  for (let p = o; p && !dressing; p = p.parent) if (NOT.test(p.name || '')) return false;
  return !OWN.test('' + m.onBeforeCompile);
}
export function coverMaterial(m, uniforms, keep = '', leaf = false) {
  const text = COVER.replaceAll('SNKEEP', keep).replace('SNLEAF', () => leaf ? LEAF : '');
  const before = m.onBeforeCompile, key = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey : () => '' + before;
  m.onBeforeCompile = function (s, r) {
    before.call(this, s, r);
    if (s.fragmentShader.includes('uSnCov') || /uniform float uSnow/.test(s.fragmentShader)) return;
    Object.assign(s.uniforms, uniforms);
    // Worn props (prop-wear.js) get wet in their own way, and their stains lie under the snow, so the snow goes in after them.
    const worn = s.fragmentShader.match(/#include <lights_(physical|lambert)_fragment>/)?.[0], after = s.fragmentShader.includes('PROP_SOAK') && worn;
    if (after) s.fragmentShader = '#define PROP_SOAK\n' + s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', () => '#include <common>\n' + NOISE + '\n')
      .replace(after || '#include <normal_fragment_maps>', a => after ? text + '\n' + a : a + '\n' + text + '\n');
  };
  m.customProgramCacheKey = function () { return key.call(this) + '|cover1' + keep + (leaf ? 'leaf' : ''); };
  return m;
}

// GLSL factor on the amount, and the height it starts from
function place(o) {
  const b = building(o);
  if (b) return { keep: '*snF*smoothstep(0.,1.5,uSnEye.y-dot(viewMatrix[1].xyz,vViewPosition)-uSnFoot)', foot: o.isBatchedMesh || /^lm-far/.test(b.name) ? -1e4 : b.getWorldPosition(o.position.clone()).y + FOOT };
  return { keep: /^bus-stops/.test(o.name) ? '*(1.-isKind(1.))' : '', foot: 0, leaf: /^hill-(shrubs|saplings|tufts)$/.test(o.name) };
}

export default function start(snow, wet) {
  const G = globalThis.__game, done = new WeakSet(), wait = [], eye = { x: 0, y: 0, z: 0 };
  // the camera is read when the uniform is sent, once per program and frame
  const shared = { uSnCov: snow, uSnWet: wet, uSnEye: { get value() { const e = G.camera.matrixWorld.elements; eye.x = e[12] - 64 * Math.floor(e[12] / 64); eye.y = e[13]; eye.z = e[14] - 64 * Math.floor(e[14] / 64); return eye; } } };
  let timer = 0;
  const swap = () => {
    timer = 0;
    // one material a turn: stand-in, wait for its program, change over
    const t = wait[0]; if (!t) return;
    const { o, m, keep, leaf } = t, R = G.renderer, own = { ...shared, uSnFoot: { value: t.foot } };
    try {
      if (!t.stand) {
        const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; if (Object.hasOwn(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey; c.defines = { ...m.defines };
        coverMaterial(c, own, keep, leaf);
        const s = t.stand = o.isInstancedMesh ? new G.THREE.InstancedMesh(o.geometry, c, 1) : new G.THREE.Mesh(o.geometry, c);
        s.instanceColor = o.instanceColor; s.receiveShadow = o.receiveShadow; t.at = performance.now();
        R.compile(s, G.camera, G.scene);
      }
      const p = R.properties?.get(t.stand.material).currentProgram;
      if (p?.isReady && !p.isReady() && performance.now() - t.at < 4000) { timer = setTimeout(swap, 30); return; }
      coverMaterial(m, own, keep, leaf); m.needsUpdate = true;
      // its program is shared by now: the stand-in lets go of it after the material has been drawn
      const c = t.stand.material; setTimeout(() => c.dispose(), 5000);
    } catch (e) { console.warn('snow cover', o.name, e); }
    wait.shift();
    if (wait.length) timer = setTimeout(swap, 30);
  };
  return function sync() {
    if (!(snow.value > .01 || wet.value > .05) || !G?.scene) return;
    G.scene.traverseVisible(o => {
      if (!o.isMesh || o.isInstancedMesh && !o.count) return;
      for (const m of [].concat(o.material)) if (m && !done.has(m)) {
        done.add(m);
        if (takesSnow(o, m)) wait.push({ o, m, ...place(o) });
      }
    });
    if (wait.length && !timer) timer = setTimeout(swap, 30);
  };
}

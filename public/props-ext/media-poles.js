// Gangnam-daero media poles (강남대로 미디어폴, hero GLB models/heroes/gangnam-street.glb): the LED screens on the poles were
//   flat blue, orange or purple panels by day and plain glow by night. Real poles run bright full colour content all day.
//   Here each screen plays slow abstract media art (gradients, drifting light, scrolling bands), a new scene every
//   9 to 12 s, different per pole, with the LED dot pitch visible up close. A local clock and map, no logos or real adverts: the content is
//   made up (the city's actual playlist is not public), only its kind (full screen colour moving images, readable in
//   daylight, a little dimmer at night) follows the real poles.
//   The pole lights (the pale cyan parts of the same material) keep the landmark night glow.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js). No extra draw call: it patches the landmark's own material.
const NAME = 'lm-near-gangnam-street', MAT = /^Street_Glow_Emissive/;

// One local map for the avenue, built from the same road geometry as the
// game. Clock and kiosk share a texture, updated only on minute changes.
function information(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 640;
  const ctx = canvas.getContext('2d');
  const game = globalThis.__game;
  // Align the avenue with the long screen axis. Both station coordinates
  // are from public/data/subway-stations.json, in the Seoul world frame.
  const x0=4240, z0=7250, c=Math.cos(.365), s=Math.sin(.365);
  const X=(x,z)=>128+.255*(c*(x-x0)-s*(z-z0));
  const Y=(x,z)=>480+.255*(s*(x-x0)+c*(z-z0));
  ctx.lineCap=ctx.lineJoin='round';
  ctx.fillStyle='#8fa8b5'; ctx.fillRect(0,320,256,320);
  for (const road of game?.streamer?.roadWaysAround(x0,z0,640) || []) {
    ctx.strokeStyle = road.c<3 ? '#f3fafc' : '#bcced5';
    ctx.lineWidth = Math.max(1,road.w*.29);
    ctx.beginPath();
    for (const [x,z] of road.pts) ctx.lineTo(X(x,z),Y(x,z));
    ctx.stroke();
  }
  ctx.fillStyle='#125679'; ctx.fillRect(0,320,256,35);
  ctx.fillStyle='#122d44'; ctx.fillRect(0,608,256,32);
  ctx.font='bold 18px sans-serif';ctx.textAlign='center';
  ctx.fillStyle='white';ctx.fillText('강남대로',128,344);
  const origin=game?.manifest?.origin;
  if (origin) for (const [name,lat,lon,color] of [
    ['강남역',37.4979,127.0276,'#148253'], ['신논현역',37.50432,127.02454,'#82622e'],
  ]) {
    const x=(lon-origin.lon)*origin.kx, z=(origin.lat-lat)*origin.kz;
    const u=X(x,z), v=Y(x,z);
    ctx.fillStyle=color;
    ctx.fillRect(u-45,v-14,90,26);
    ctx.fillStyle='white';ctx.fillText(name,u,v+5);
  }
  for (let i=0; i<4; i++) {
    ctx.fillStyle=['#e49031','#f1f8ff','#52c2a4','#a2c6ff'][i];
    ctx.beginPath();ctx.arc(32+i*64,624,8,0,Math.PI*2);ctx.fill();
  }
  const map=new THREE.CanvasTexture(canvas);
  let last=-1;
  return { map, update() {
    const hour=globalThis.__game?.hour;
    const minute=Number.isFinite(hour) ? Math.floor(hour*60)%1440 : (Math.floor(Date.now()/60000)+540)%1440;
    if (last===minute) return;
    last=minute;
    ctx.fillStyle='#000';ctx.fillRect(0,0,256,320);
    ctx.fillStyle='#fff';ctx.font='bold 150px sans-serif';ctx.textAlign='center';
    ctx.fillText(String(Math.floor(minute/60)).padStart(2,'0'),128,143);
    ctx.fillText(String(minute%60).padStart(2,'0'),128,285);
    map.needsUpdate=true;
  }};
}

const VERT = ['#include <common>', 'varying vec2 vPanel; varying vec3 vMpW, vMpN;\n#include <common>', '#include <worldpos_vertex>',
  '#include <worldpos_vertex>\nvPanel = uv; vMpW = (modelMatrix * vec4(transformed, 1.)).xyz; vMpN = normalize(mat3(modelMatrix) * objectNormal);'];
const FRAG_HEAD = `varying vec2 vPanel; varying vec3 vMpW, vMpN;
uniform float uMpT, uMpN;
uniform sampler2D uMpInfo;
float mpH(float n){ return fract(sin(n * 91.37) * 43758.55); }
vec3 mpPal(float i){
  i = mod(i, 6.);
  return i < .5 ? vec3(.10,.42,1.) : i < 1.5 ? vec3(1.,.36,.12) : i < 2.5 ? vec3(.62,.18,1.) :
    i < 3.5 ? vec3(.05,.85,.70) : i < 4.5 ? vec3(1.,.80,.20) : vec3(1.,.22,.48);
}
// one scene of made-up media art at screen point p (metres across, metres up), time t
vec3 mpScene(float s, vec2 p, float t){
  float k = mpH(s), a = mpH(s + 3.1), b = mpH(s + 7.7);
  float i1 = floor(a * 6.);
  vec3 c1 = mpPal(i1), c2 = mpPal(i1 + 1. + floor(b * 5.));
  if (k < .25) return mix(c1, c2, .5 + .5 * sin(p.y * 1.4 + p.x * 2.3 + t * .9));
  if (k < .5) { float d = length(vec2(p.x * 1.4, p.y - 4. - 1.6 * sin(t * .45 + b * 6.))); return mix(c2 * .18, c1, exp(-d * d * .35)); }
  if (k < .75) return mix(c1 * .25, c2, step(.5, fract(p.y * .55 - t * .35 + b)));
  return mix(c2 * .9, c1, smoothstep(1., 6.5, p.y + .6 * sin(p.x * 3. + t * .5)));
}
`;
const FRAG_BODY = `
#ifdef USE_COLOR
if (vColor.b<.52) {
  totalEmissiveRadiance=vec3(.12,.31,.46)*(.28+uMpN);
} else if (vColor.r>.69) {
  vec3 mapColor = texture2D(uMpInfo,vec2(vPanel.x,.008+.484*vPanel.y)).rgb;
  diffuseColor.rgb*=.04;
  totalEmissiveRadiance=mapColor*mapColor*mix(1.3,.48,uMpN);
} else {
  vec3 mpN = normalize(vec3(vMpN.x, 0., vMpN.z));
  vec2 mpT = vec2(-mpN.z, mpN.x);
  float u = dot(vMpW.xz, mpT), off = dot(vMpW.xz, mpN.xz);
  float seed = floor(off / 3.) * 1.7;
  vec2 p = vPanel * vec2(1.38, 5.8);
  float len = 9. + 3. * mpH(seed), q = uMpT / len + mpH(seed + 1.), s = floor(q), f = fract(q);
  vec3 col = mix(mpScene(seed * 13. + s - 1., p, uMpT), mpScene(seed * 13. + s, p, uMpT), smoothstep(0., .08, f));
  // Animated ridges, a disc and a skyline, aligned across each LED face.
  vec2 st = vPanel;
  float sun = 1.-smoothstep(.214,.23,length(p-vec2(.88,3.97+.17*sin(uMpT*.25))));
  col = mix(col,vec3(1.7,1.12,.62),sun);
  float hill = .54+.065*sin(p.x*3.2+seed+uMpT*.16)+.035*sin(p.x*6.+seed);
  col = mix(col,col*.47+vec3(.03,.06,.11),1.-smoothstep(hill,hill+.004,st.y));
  float city = .12+.25*mpH(floor(st.x*12.)+seed);
  float windows = step(.57,fract(st.y*52.))*step(.42,fract(st.x*36.));
  col = mix(vec3(.018,.037,.087)+vec3(.21,.137,.055)*windows,col,smoothstep(city,city+.005,st.y));
  if (vColor.r>.15 && vColor.r<.38) {
    vec2 dial=vec2(st.x,(st.y-.57)*3.46);
    float digits=texture2D(uMpInfo,vec2(dial.x,.51+.48*clamp(dial.y,0.,1.))).r;
    col*=1.-.42*smoothstep(.49,.66,st.y);
    col=mix(col,vec3(2.2),digits*step(0.,dial.y)*step(dial.y,1.));
  }
  // soft light moving over every scene, so no frame is a flat panel
  col *= .78 + .3 * sin(p.x * 2.1 + p.y * .8 - uMpT * .7) * sin(p.y * 1.3 + uMpT * .45 + seed);
  vec2 dots = abs(fract(vec2(u, vMpW.y) * 120.) - .5);
  float pitch = 1. - smoothstep(.0, .4, fwidth(u * 120.));
  col *= 1. - .45 * pitch * smoothstep(.25, .45, max(dots.x, dots.y));
  diffuseColor.rgb *= .04;
  totalEmissiveRadiance = col * mix(1.55, 1.16, uMpN);
}
#endif
`;

// Where the screens stand, told by the colours their panels are painted in. For the light map (app-ext/street-glow.js).
export function screenSpots(mesh, ground = () => null) {
  const { position: at, color } = mesh.geometry.attributes, found = [];
  if (!at?.array?.length || !color) return found;
  const e = mesh.matrixWorld.elements;
  for (let i = 0; i < at.count; i++) {
    if (color.getZ(i) < .52 || color.getX(i) > .69) continue;
    const a = at.getX(i), b = at.getY(i), c = at.getZ(i);
    const x = e[0] * a + e[4] * b + e[8] * c + e[12], y = e[1] * a + e[5] * b + e[9] * c + e[13], z = e[2] * a + e[6] * b + e[10] * c + e[14];
    let s = found.find(s => Math.hypot(s.x0 - x, s.z0 - z) < 3);
    if (!s) found.push(s = { x0: x, z0: z, x: 0, z: 0, n: 0, low: y, high: y });
    s.x += x; s.z += z; s.n++; s.low = Math.min(s.low, y); s.high = Math.max(s.high, y);
  }
  return found.filter(s => s.high - s.low > 2).map(s => { const x = s.x / s.n, z = s.z / s.n; return { x, z, y: ground(x, z) ?? s.low - 1 }; });
}

export function createMediaPoles(scene, THREE) {
  const done = new WeakSet(), T = { value: 0 }, N = { value: 0 };
  let info;
  function patch(o) {
    for (const m of [].concat(o.material)) {
      if (!m || done.has(m) || !MAT.test(m.name) || !o.geometry.attributes.uv) continue;
      info ||= information(THREE);
      done.add(m);
      const prev = m.onBeforeCompile, key = m.customProgramCacheKey;
      m.onBeforeCompile = (sh, r) => {
        prev?.call(m, sh, r);
        sh.uniforms.uMpInfo = { value: info.map };
        sh.uniforms.uMpT = T; sh.uniforms.uMpN = N;
        sh.vertexShader = sh.vertexShader.replace(VERT[0], VERT[1]).replace(VERT[2], VERT[3]);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_HEAD + '#include <common>')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + FRAG_BODY);
      };
      m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|media-poles-2';
      m.needsUpdate = true;
      o.onBeforeRender = () => {
        info.update();
        T.value = (performance.now() / 1000) % 3600;
        // the landmark sets the night glow on this material (0 by day, 1 at night)
        N.value = Math.min(1, (m.emissiveIntensity || 0) / (m._em || 1.6));
      };
    }
  }
  // the landmark loads near Gangnam-daero on its own time: look for it every 2 s under the hero landmark group only
  let root = null;
  let spots = null;
  const iv = setInterval(() => {
    if (!root?.parent) root = scene.getObjectByName('seoul-hero-landmarks') || null;
    root?.getObjectByName(NAME)?.traverse(o => {
      if (!o.isMesh) return;
      patch(o);
      if (!spots && MAT.test(o.material?.name)) { o.updateWorldMatrix(true, false); const s = screenSpots(o, globalThis.__game?.heightAt); if (s.length) spots = s; }
    });
    const lights = globalThis.__game?.streetlights;
    if (spots && lights && lights.screens !== spots) lights.screens = spots;
  }, 2000);
  return { update() {}, dispose() { clearInterval(iv); info?.map.dispose(); } };
}

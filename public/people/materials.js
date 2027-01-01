// Skin, cloth, hair and eyes for realistic people, on top of the standard material so they share the game's light,
// shadows and fog. Every kind compiles once; a person only brings colours and textures.

// Height and slope of a small repeating tile (pores, twill, knit), faded out with distance.
const DETAIL = `vec3 fine = texture2D(uDet, vMapUv * uTile).xyz * 2. - 1.; float fineK = clamp(1.6 - length(vViewPosition) * .28, 0., 1.);`;
const BUMP = k => `{
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv);
  vec3 p1 = cross(dy, normal), p2 = cross(normal, dx), tt = p1 * ux.x + p2 * uy.x, bb = p1 * ux.y + p2 * uy.y;
  normal = normalize(normal + (tt * fine.x + bb * fine.y) * inversesqrt(max(max(dot(tt, tt), dot(bb, bb)), 1e-20)) * ${k} * fineK);
}`;
// Draws a surface as if it were a little nearer (metres), so layers that touch never cut into each other.
export const NEARER = k => `#include <project_vertex>\n{ vec4 nearer = projectionMatrix * vec4(mvPosition.xyz * (1. - min(.4, ${k} / max(.05, length(mvPosition.xyz)))), 1.); gl_Position.z = nearer.z / nearer.w * gl_Position.w; }`;
const swap = (s, pairs) => { for (const [a, b] of pairs) s = s.replace(a, b); return s; };

// Expressions: uMood smile, open, round, frown; uMood2 sad, brows, blink, talk; uLife gaze x, gaze y, seed, how lively.
// Blinks, small brow moves, glances and talk run on the clock, so nobody costs work per frame.
const LIFE = `#define POINTS 4096
#define KINDS 7
attribute float point; uniform highp sampler2D uMoves; uniform vec4 uMood, uMood2, uLife; uniform float uClock, uFit; varying float vShut; float jaw = 0.;
float chance(float n) { return fract(sin(n * 12.9898 + uLife.z * 78.233) * 43758.5453); }
vec2 gaze() { float t = uClock * .55 + uLife.z * 31., n = floor(t), k = smoothstep(0., .06, fract(t)); vec2 a = vec2(chance(n - 1.), chance(n + 6.)), b = vec2(chance(n), chance(n + 7.)); return uLife.xy + (mix(a, b, k) - .5) * vec2(.10, .04) * uLife.w; }
void push(inout vec3 p, inout vec3 n, float k, float w) { if (abs(w) < .002) return; int i = int(point) + int(k) * POINTS; p += w * texelFetch(uMoves, ivec2(i % 256, i / 256), 0).xyz; i += KINDS * POINTS; n += w * texelFetch(uMoves, ivec2(i % 256, i / 256), 0).xyz; }
void expression(out vec3 p, out vec3 n) {
  p = n = vec3(0.); vShut = 0.;
  float t = uClock * .27 + uLife.z * 17., turn = floor(t), at = (fract(t) - chance(turn) * .8) / .27, shut = smoothstep(0., .07, at) * smoothstep(.24, .10, at);
  if (chance(turn + 3.) > .82) { float b = at - .32; shut = max(shut, smoothstep(0., .07, b) * smoothstep(.24, .10, b)); }          // now and then twice
  float s = uClock * 6.3 + uLife.z * 40., word = smoothstep(-.35, .5, sin(uClock * 1.7 + uLife.z * 9.) + .4 * sin(uClock * .63)), say = uMood2.w * .55 * word * (.45 + .32 * sin(s * 1.9) + .30 * sin(s * 3.1 + 1.)), lift = uLife.w * smoothstep(.75, .95, sin(uClock * .37 + uLife.z * 50.));
  jaw = clamp(uMood.y + max(say, 0.), 0., 1.); if (point > 65000.) return;          // the upper teeth stay where they are, but need to know
  vShut = clamp(max(uMood2.z, shut * uLife.w), 0., 1.); push(p, n, 0., vShut * uFit); push(p, n, 1., uMood.x * (1. - .22 * uMood.x)); push(p, n, 2., jaw); push(p, n, 3., clamp(uMood.z + max(0., uMood2.w * word * .5 * sin(s * 1.1 + 2.)), 0., 1.));
  push(p, n, 4., uMood2.y + lift * .25 + uMood2.w * word * .25 * max(0., sin(s * .4))); push(p, n, 5., uMood.w); push(p, n, 6., uMood2.x);
}
`;

// Night in a city. Lamps near the viewer count where the game draws no light map of the ground (streamer.js lampBody; street-glow.js
// has the map). `city` is what windows, signs and lit pavement send back from all sides, by the hour (stage.js; an estimate).
export const city = { value: [0, 0, 0] };
export const lamps = sh => {
  globalThis.__game?.streamer?.lampBody?.(sh, true); sh.uniforms.uCity = city;
  sh.fragmentShader = 'uniform vec3 uCity;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * uCity * (.8 + .3 * dot(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz));');
};

// Socks. The bodies have no sock to put on, so the skin itself is dyed from a height down: what a thin sock or the foot of tights
// looks like, at no triangle. One number per person: the top in centimetres above the bare sole (6 bits), then the linear colour
// as three square roots of 6 bits. 0: barefoot.
export const SOCK = .15;          // metres a sock reaches above the ankle joint: over the hem of any trousers and over the end of tights (estimate, 추정)
export const packSock = (c, top) => (c ? Math.max(1, Math.min(63, Math.round(top * 100))) * 262144 + c.reduce((n, x) => n * 64 + Math.max(0, Math.min(63, Math.round(Math.sqrt(Math.max(0, x)) * 63))), 0) : 0);
export const sockOf = n => (n > .5 ? { top: Math.floor(n / 262144) * .01, colour: [4096, 64, 1].map(d => (Math.floor(n / d) % 64 / 63) ** 2) } : null);

export function createMaterials(THREE) {
  const std = (name, o, uniforms, build) => {
    const m = new THREE.MeshStandardMaterial(o); m.name = name; m.defines = { ...m.defines, GLOW_BODY: '' }; m.userData.u = uniforms; m.customProgramCacheKey = () => 'people-' + name;
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, uniforms); build(sh); lamps(sh); };
    return m;
  };
  const vec = c => ({ value: new THREE.Vector3(c[0], c[1], c[2]) });

  // Faces: every head point looks up how far it moves for each expression, so blinking, talking and smiling only
  // change a few numbers per person (faces.js). `clock` is shared by everybody and set once a frame.
  const clock = { value: 0 }, still = { uMoves: { value: null }, uMood: { value: [0, 0, 0, 0] }, uMood2: { value: [0, 0, 0, 0] }, uLife: { value: [0, 0, 0, 0] }, uFit: { value: 1 } };
  const alive = (sh, face) => {
    if (!face) return; Object.assign(sh.uniforms, still, face, { uClock: clock });
    sh.vertexShader = LIFE + swap(sh.vertexShader, [['#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 moveP, moveN; expression(moveP, moveN); objectNormal += moveN;'], ['#include <begin_vertex>', '#include <begin_vertex>\ntransformed += moveP;']]);
  };

  // Vertex colour: r scalp under the hair, g blood under the skin, b how open the spot is to the sky.
  // lid: distance to the upper and lower lid edge, wet rim, place along the eye. Map alpha: lips.
  // Light bleeds around the terminator and turns red there, wider on the nose and ears than a plain surface would show.
  const skin = ({ map, old, fine, tile, hair, tone = [1, 1, 1], age = 0, crease = .5, lips = [1, 1, 1], marks, close, cheek = {}, moles = [], stubble = 0, makeup = 0, nails, sock = 0, face }) => std('skin', { map, roughness: .56, vertexColors: true, envMapIntensity: 1 }, { uHair: vec(hair), uTone: vec(tone), uLips: vec(lips), uDet: { value: fine }, uOld: { value: old || map }, uTile: { value: tile }, uAge: { value: old ? age : 0 }, uCrease: { value: crease }, uMake: { value: makeup }, uMarks: { value: marks }, uClose: { value: close }, uMark: { value: [stubble, cheek.freckles || 0, Math.max(0, (old ? age : 0) * 1.5 - .5), cheek.blush || 0] }, uMole: { value: moles[0] || [0, 0, 0, 0] }, uMole2: { value: moles[1] || [0, 0, 0, 0] }, uNail: { value: [...(nails || [1, 1, 1]), nails ? 1 : 0] }, uSock: { value: sock } }, sh => {
    alive(sh, face); sh.vertexShader = 'attribute vec4 lid; varying vec4 vLid; varying float vFoot;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvLid = lid; vFoot = position.y;');
    sh.fragmentShader = `uniform vec3 uHair, uTone, uLips; uniform sampler2D uDet, uOld; uniform float uTile, uAge, uCrease, uMake, uSock; varying float vFoot; uniform sampler2D uMarks, uClose; uniform vec4 uMark, uMole, uMole2, uNail; varying vec4 vLid; varying float vShut; float scalp = 0., open = 1., lip = 0., oil = 0.; vec3 smoothN;
      const vec4 HEAD = vec4(${[1310, 700, 738, 760].map(x => (x / 2048).toFixed(6))}), HAND = vec4(${[730, 1636, 862, 404].map(x => (x / 2048).toFixed(6))}); float inHand = 0., nail = 0., high = .5; vec2 mu; vec3 mark;
      const vec4 FRONT = vec4(${[1552, 840, 440, 440].map(x => (x / 2048).toFixed(6))}); vec3 near = vec3(.62, .42, .5); float front = 0.; vec2 fu; // close.webp: height of creases, depth of pores, uneven colour
      float moleAt(vec4 m, vec2 at, vec3 p) { // measured on the skin itself, so a mole stays round where the texture is stretched
        vec2 ux = dFdx(at), uy = dFdy(at), d = at - m.xy; float det = ux.x * uy.y - ux.y * uy.x; if (m.w < .01 || abs(det) < 1e-14 || dot(d, d) > 1e-4) return 0.;
        vec3 off = (dFdx(p) * (d.x * uy.y - d.y * uy.x) + dFdy(p) * (ux.x * d.y - ux.y * d.x)) / det; float q = length(off) / max(m.z * .72, 1e-5); return m.w * exp(-(q * (q * q))); }\n` + swap(sh.fragmentShader, [
      // Both face maps clamp at the sampler. Clamping sooner erases the UV gradients on necks and hands and can make anisotropic filtering return NaN.
      ['#include <map_fragment>', `vec4 st = texture2D(map, vMapUv); lip = clamp((1. - st.a) * 2.2, 0., 1.);
        vec2 hu = (vMapUv - HEAD.xy) / HEAD.zw, he = smoothstep(vec2(0.), vec2(.06, .04), hu) * smoothstep(vec2(0.), vec2(.03, .04), 1. - hu); vec4 was = texture2D(uOld, hu); float aged = uAge * he.x * he.y;
        was.rgb = mix(was.rgb, st.rgb * dot(was.rgb, vec3(1.)) / max(dot(st.rgb, vec3(1.)), .02), .6); st.rgb = mix(st.rgb, was.rgb, aged); diffuseColor.rgb *= st.rgb;
        vec2 gu = (vMapUv - HAND.xy) / HAND.zw; inHand = step(0., min(min(gu.x, gu.y), min(1. - gu.x, 1. - gu.y))) * step(vColor.r, .1);          // a corner of the scalp lies in the same part of the texture
        mu = mix(vec2(hu.x, hu.y * .6875), vec2(gu.x, .6875 + gu.y * .3125), inHand); mark = texture2D(uMarks, mu).rgb * (inHand > .5 ? 1. : he.x * step(hu.y, 1.) * step(0., hu.y) * step(hu.x, 1.));
        fu = (vMapUv - FRONT.xy) / FRONT.zw; vec2 fe = smoothstep(vec2(0.), vec2(.08), fu) * smoothstep(vec2(0.), vec2(.08), 1. - fu); front = fe.x * fe.y; near = mix(near, texture2D(uClose, fu).rgb, front);`],
      ['#include <color_fragment>', `${DETAIL}
        float made = uMake * (1. - inHand) * front, pore = mix(near.g * mix(1.9, .7, front), .8, inHand) * (1. - .68 * made), uneven = (near.b - .5) * 2. * (1. - .6 * made); fine *= pore;
        scalp = smoothstep(.15, .75, vColor.r) * (1. - inHand); open = mix(vColor.b, max(vColor.b, .94), vShut * smoothstep(1., .7, vLid.x));
        // colour is never even: patches of blood and pigment a few millimetres to centimetres wide
        vec3 broad = texture2D(uDet, vMapUv * uTile * .043).xyz, mid = texture2D(uDet, vMapUv.yx * uTile * .17).xyz; float patchy = (broad.z + mid.z - 1.) * (1. + .3 * aged);
        diffuseColor.rgb *= uTone * (1. + fine.z * .06 * fineK) * mix(vec3(1.), vec3(1.03, .73, .70), clamp(vColor.g * mix(mix(.62, .34, uMake), 1., inHand) + patchy * .22 * (1. - .6 * made), 0., 1.)) * pow(vec3(1.02, .73, .70), vec3(uneven * .85)) * (1. + patchy * vec3(.03, .05, .06)) * mix(vec3(.90, .86, .84), vec3(1.), smoothstep(.1, .75, open));
        { // freckles, sun spots, blush, beard shadow and moles on the face; folds, veins and spots on the hands
          float f = 1. - inHand, sun = uMark.z * mark.b * mix(1., .9, inHand);
          diffuseColor.rgb *= mix(vec3(1.), vec3(.80, .62, .50), f * mark.g * uMark.y) * mix(vec3(1.), vec3(.86, .76, .68), clamp(sun, 0., 1.));
          diffuseColor.rgb *= mix(vec3(1.), vec3(1.05, .74, .74), f * clamp(vColor.g * 1.1 * uMark.w, 0., 1.));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.52, .56, .60) + uHair * .25, f * clamp(mark.r * uMark.x * 1.5, 0., .85) * (1. - lip));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .036, .024), f * clamp(moleAt(uMole, vMapUv, vViewPosition) + moleAt(uMole2, vMapUv, vViewPosition), 0., .85));
          high = mark.r + mark.g * inHand * (.02 + .13 * uAge); float folds = inHand * smoothstep(.0, .3, .47 - mark.r);
          diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .60, .54), folds * (.55 + .45 * uAge)) * mix(vec3(1.), vec3(.80, .92, .97), inHand * mark.g * (.16 + .7 * uAge)) * mix(vec3(1.), vec3(.95, .90, .87), inHand * uAge);
          nail = inHand * smoothstep(.34, .50, vLid.w); float root = inHand * smoothstep(.04, .22, vLid.w) * smoothstep(.46, .30, vLid.w), end = smoothstep(.93, .97, vLid.w), moon = smoothstep(.60, .54, vLid.w) * .35;
          diffuseColor.rgb *= 1. - root * .34; diffuseColor.rgb = mix(diffuseColor.rgb, mix(mix(uTone * vec3(.50, .285, .225), vec3(.52, .39, .32), max(end * .75, moon)), uNail.rgb, uNail.w * step(.5, vLid.w)), nail * .85);
        }
        // Reuse the pore and colour channels at face scale. Keep wet lips, lids and nails separate.
        float faceSkin = front * fineK * (1. - inHand) * (1. - scalp) * (1. - lip);
        float flush = clamp(.34 + .56 * vColor.g + .25 * uneven + .17 * patchy, 0., 1.);
        diffuseColor.rgb *= 1. + faceSkin * (1. - .55 * made) * (flush - .35) * vec3(.15, -.052, -.086);
        oil = vColor.g * .5 + mid.z - .5 + faceSkin * (.4 - near.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uLips * (1. + uneven * .8), lip); diffuseColor.rgb *= 1. - vec3(.8, 1.05, 1.1) * clamp(.57 - near.r, 0., .5) * front * mix(.5 + .7 * uAge, 1., lip);          // creases hold a little shadow
        // the eye: dark line where the lashes grow, fold of the lid, pink wet rim
        { // Korean make-up: colour strongest where the lips meet and blurred towards the rim
          float seam = (vMapUv.x * 2048. - 1860.) / 13.; diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * vec3(1.01, 1.07, 1.08), diffuseColor.rgb * vec3(.88, .70, .76), exp(-seam * seam)), lip * uMake * .8); diffuseColor.rgb *= mix(vec3(1.), mix(vec3(1.03, 1.05, 1.04), vec3(.94, .74, .76), exp(-seam * seam * .7)), lip * uMake * .6); }
        { vec2 end = vec2(vMapUv.x * 2048. - 1861., abs(vMapUv.y * 2048. - 1058.) - 48.) / vec2(11., 13.); diffuseColor.rgb *= 1. - vec3(.42, .56, .55) * mix(.5, 1., uMake) * exp(-dot(end, end)) * (1. - inHand); }          // the corners of the mouth lie in shade
        float inEye = smoothstep(.02, .24, vLid.w) * smoothstep(1.02, .85, vLid.w), up = vLid.x, wet = smoothstep(.3, .8, vLid.z), cave = wet * step(.99, up); wet -= cave; // cave: inside of the mouth
        inEye *= 1. - inHand; float line = smoothstep(.13, .02, up) * .6 * inEye + smoothstep(.09, .02, vLid.y) * .22 * inEye, at = (.075 + .145 * smoothstep(.0, .55, vLid.w) + .02 * smoothstep(.6, 1., vLid.w)) * mix(.75, 1.25, uCrease), fold = smoothstep(.02, .22, uCrease) * smoothstep(.02, .16, vLid.w) * (1. - inHand) * (1. - .8 * vShut);          // a closed lid is drawn smooth
        float d = up - at, rim = d / .020, under = min(d, 0.) / .055, over = (d - .075) / .05; fold *= smoothstep(1.25, 1., up) * (1. - smoothstep(.93, 1., vLid.w) * .6); diffuseColor.rgb *= vec3(1.) - fold * (vec3(.36, .45, .46) * exp(-rim * rim) + step(d, 0.) * vec3(.13, .17, .175) * exp(-under * under)) + fold * .07 * exp(-over * over);          // the crease of a double lid: a fine line, soft shadow on the strip below, light on the skin above
        { float wave = cos(6.283 * (up * 9. + .10 * sin(vLid.w * 9.) + .05 * sin(vLid.w * 31. + up * 11.))); diffuseColor.rgb *= 1. - vec3(.09, .13, .14) * inEye * vShut * smoothstep(.10, .25, up) * smoothstep(.95, .7, up) * pow(max(0., wave), 4.); }          // hair-thin folds of a closed lid
        diffuseColor.rgb *= mix(vec3(1.), vec3(.30, .22, .20), line * (1. - wet * .7)); diffuseColor.rgb = mix(diffuseColor.rgb, uTone * vec3(.42, .19, .15), wet * .65);
        { // the soft roll under the eye catches light above a faint shadow, warm shade on the lid, a thin line at the lashes
          float roll = smoothstep(.10, .32, vLid.w) * smoothstep(1.0, .80, vLid.w) * (1. - inHand) * (1. - wet), y = vLid.y, a = (y - .24) / .11, b = (y - .50) / .09, deep = (.35 + .65 * uMake) * (1. - .8 * uAge);
          diffuseColor.rgb *= 1. + roll * deep * (.10 * exp(-a * a) - vec3(.12, .155, .16) * exp(-b * b)); diffuseColor.rgb *= 1. - uMake * inEye * vec3(.14, .20, .20) * smoothstep(.55, .08, up);
          diffuseColor.rgb *= 1. - uMake * inEye * vec3(.52, .60, .62) * smoothstep(.10, .03, up) * (1. - wet) * smoothstep(.10, .45, vLid.w) * smoothstep(1., .86, vLid.w); }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .018, .015), cave);
        diffuseColor.rgb = mix(diffuseColor.rgb, uHair * (1.1 + .5 * fine.z), scalp * .97);
        if (uSock > .5) { // a sock or the foot of tights (packSock): knitted, matt, and no light bleeds through it as through skin
          float top = floor(uSock / 262144.) * .01, edge = max(fwidth(vFoot), 1e-4), sock = smoothstep(top + edge, top - edge, vFoot); vec3 dye = mod(floor(uSock / vec3(4096., 64., 1.)), 64.) / 63.;
          diffuseColor.rgb = mix(diffuseColor.rgb, dye * dye * (1. + .4 * fine.z * fineK), sock); scalp = max(scalp, sock); }`],
      ['#include <roughnessmap_fragment>', `float roughnessFactor = roughness + .16 * fine.z * fineK - .09 * oil + .10 * aged - .05 * made; roughnessFactor += faceSkin * (.095 * (near.g - .4) + .05 * (1. - open));
        roughnessFactor = mix(roughnessFactor, .46 - .10 * fine.z * fineK, lip); roughnessFactor = mix(roughnessFactor, .16, wet); roughnessFactor = mix(roughnessFactor, mix(.34, .14, uNail.w), nail); roughnessFactor = mix(roughnessFactor, .95, scalp);`],
      ['#include <normal_fragment_maps>', `fine.xy *= mix(1., 1.8, aged);
        if (front * fineK > .01) { vec2 e = vec2(1. / 1536., 0.); fine.xy += front * mix(.7 + .35 * uAge, 1.7, lip) * 12. * vec2(near.r - texture2D(uClose, fu + e).r, near.r - texture2D(uClose, fu + e.yx).r); }
        if (aged > .01) { vec2 e = vec2(.0012, 0.); float h0 = dot(was.rgb, vec3(1.)); fine.xy += aged * 9. * vec2(h0 - dot(texture2D(uOld, hu + e).rgb, vec3(1.)), h0 - dot(texture2D(uOld, hu + e.yx).rgb, vec3(1.))) / max(fineK, .3); }
        if (inHand > .5) { vec2 e = vec2(1. / 1024., 1. / 1536.); vec3 hx = texture2D(uMarks, mu + vec2(e.x, 0.)).rgb, hy = texture2D(uMarks, mu + vec2(0., e.y)).rgb; float v = .02 + .13 * uAge; fine.xy = fine.xy * (1. - nail) + (.45 + .75 * uAge) * (1. - nail) * 12. * vec2(high - hx.r - hx.g * v, high - hy.r - hy.g * v) / max(fineK, .3); }
        ${BUMP('.42')}`],
      ['#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        void RE_Skin(const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 C, const in PhysicalMaterial m, inout ReflectedLight r) {
          RE_Direct_Physical(L, P, N, V, C, m, r);
          float d = dot(smoothN, L.direction), lit = clamp(dot(N, L.direction), 0., 1.); vec3 w = vec3(.24, .13, .08), s = clamp((d + w) / (1. + w), 0., 1.); s *= mix(vec3(1.), s, .25);
          r.directDiffuse += (1. - scalp) * max(s - lit, vec3(-.06)) * L.color * BRDF_Lambert(m.diffuseColor);
        }`],
      ['#include <lights_fragment_begin>', `smoothN = normalize(vNormal);
        #undef RE_Direct
        #define RE_Direct RE_Skin
        #include <lights_fragment_begin>`],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
        // Approximate short-range scatter with the soft lighting already available here.
        // Shift some of the contrast from the hard shadow map to the hemisphere, more for red.
        { vec3 scatter = faceSkin * (.72 + .28 * flush) * vec3(.32, .23, .18);
          reflectedLight.directDiffuse *= 1. - scatter;
          reflectedLight.indirectDiffuse *= 1. + scatter * (1.65 + .42 * (1. - open));
          reflectedLight.directSpecular *= 1. - .26 * faceSkin;
        }
        { vec3 a = pow(vec3(clamp(open * 1.12, 0., 1.)), vec3(1.15, 1.27, 1.32)); float form = .96 + .22 * dot(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz);          // in shade the sky still comes mostly from above and from the side of the sun
        #if NUM_DIR_LIGHTS > 0
          form += .26 * dot(normal, directionalLights[0].direction);
        #endif
          // Broad cheek and brow highlights fade in the sockets. Keep
          // the lip and nail finish and never tint the scalp or a sock.
          float skinMask = (1. - scalp) * (1. - max(lip, nail));
          float pit = (1. - smoothstep(.43, .96, open)) * skinMask;
          float soft = mix(1., .69 + .21 * near.g, skinMask * front);
          float grain = clamp(1. + fine.z * .82 * fineK, .42, 1.55);
          reflectedLight.indirectDiffuse *= a * mix(clamp(form, .6, 1.4), 1., scalp);
          reflectedLight.indirectSpecular *= open * open * mix(.95, 1., lip) * grain * soft;
          reflectedLight.directDiffuse *= mix(vec3(.86, .77, .72), vec3(1.), scalp)
            * (1. - vec3(.25, .34, .36) * pit);
          reflectedLight.directSpecular *= mix(.4, 1., open) * grain * soft * (1. - .6 * pit); }`]]);
  });

  // Vertex colour: light lost in the folds. Fibres catch light at the rim (fuzz).
  const cloth = ({ map, normalMap, fine, tile, robe = 0, amount = 1, fuzz = 0, rough = .9, tint = [1, 1, 1], lift = 0 }) => std('cloth', { map, normalMap, roughness: rough, vertexColors: true, side: THREE.DoubleSide }, { uDet: { value: fine }, uTile: { value: tile }, uAmt: { value: amount }, uFuzz: { value: fuzz }, uRobe: { value: robe }, uLift: { value: lift }, uTint: vec(tint) }, sh => {
    sh.vertexShader = 'uniform float uLift; varying vec3 vClothRest;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvClothRest = position;')
      .replace('#include <project_vertex>', NEARER('uLift'));
    sh.fragmentShader = 'uniform sampler2D uDet; uniform float uTile, uAmt, uFuzz, uRobe; uniform vec3 uTint; varying vec3 vClothRest;\n' + swap(sh.fragmentShader, [
      ['#include <color_fragment>', `#include <color_fragment>\n${DETAIL} diffuseColor.rgb *= uTint * (1. + fine.z * .28 * uAmt * fineK);
        // Use the draped garment before skinning. Folds follow the wearer
        // through a turn, rather than sliding with a world projection.
        float gather = 0., loft = 0.;
        if (uRobe > .5) {
          vec3 p = vClothRest;
          float flare = 1. - smoothstep(.5, 1.07, p.y);
          float phase = atan(p.x, p.z + .001) * 13. + .52 * sin(p.y * 6. + p.x * 9.);
          float hem = sin(phase) + .36 * sin(phase * 2. + .8);
          float tuck = sin((p.y - .96) * 65. + p.x * 15. + sin(p.z * 13.));
          float waist = 1. - smoothstep(.015, .16, abs(p.y - 1.02));
          gather = flare * (.5 - .44 * hem) + waist * (.4 + .32 * tuck);
          loft = .009 * flare * hem + .0024 * waist * tuck;
          diffuseColor.rgb *= 1. - .35 * clamp(gather, 0., 1.);
        }`],
      ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${BUMP('.7 * uAmt')}
        // Derivatives are evaluated for the whole quad at garment edges.
        vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
        vec2 slope = vec2(dFdx(loft), dFdy(loft));
        if (uRobe > .5) {
          vec3 a = cross(dy, normal), b = cross(normal, dx);
          float det = dot(dx, a);
          vec3 tilt = (a * slope.x + b * slope.y) * sign(det) / max(abs(det), 1.e-10);
          float closeFold = 1. - smoothstep(4., 15., length(vViewPosition));
          normal = normalize(normal - tilt * inversesqrt(1. + 2.6 * dot(tilt, tilt)) * closeFold);
        }`],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float rim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.5); reflectedLight.indirectDiffuse *= 1. + rim * uFuzz * 1.6; reflectedLight.directDiffuse *= 1. + rim * uFuzz * .9; }
        // A fold or the seam between two padded tubes is shaded in the points (vColor, below one there). That shade only darkened the
        // cloth's own colour: the sheen of the sky and the glint of the sun stayed at full strength down in the seam, which lifted dark
        // cloth towards grey. They are closed off with the fold, faster than the colour is, because a seam hides more of the sky's
        // mirror image than of its light from all sides (how much faster is an estimate, 추정).
        { float seam = smoothstep(.72, 1., vColor.g); reflectedLight.directSpecular *= seam; reflectedLight.indirectSpecular *= seam;
          float drape = 1. - .52 * clamp(gather, 0., 1.);
          reflectedLight.indirectDiffuse *= .82 + .18 * seam * drape;
          reflectedLight.directSpecular *= drape;
          reflectedLight.indirectSpecular *= drape; }`]]);
  });

  // forceSinglePass: three.js otherwise draws a blended two-sided surface twice, once with its normals turned inside out.
  // The picture is a pair: red the tone of a hair, green how much of it there is. Shadows look for that in `alphaMap`, which three reads from green.
  // Two highlights along the strand, one pale at the surface and one coloured from inside, and light through thin hair.
  const hair = ({ map, colour, soft = false, swing = { value: [0, 0, 0, 0] } }) => std(soft ? 'hair-soft' : 'hair', { map, alphaMap: map, roughness: .62, envMapIntensity: .3, side: THREE.DoubleSide, vertexColors: true, ...(soft ? { transparent: true, depthWrite: false, alphaTest: .02, forceSinglePass: true } : { alphaTest: .5, alphaToCoverage: true }) }, { uHair: vec(colour) }, sh => { sh.uniforms.uSwing = swing;
    sh.vertexShader = swap(sh.vertexShader, [['#include <common>', '#include <common>\nattribute vec4 strand; varying vec3 vStrand; uniform vec4 uSwing;'],
      // swing.js: strands bend with what they hang free (strand.w), and slide along the body instead of into it
      ['#include <skinning_vertex>', `#include <skinning_vertex>
        { float s = max(strand.w, 0.); vec3 away = normalize(objectNormal), d = (uSwing.xyz + vec3(away.z, 0., -away.x) * uSwing.w * .13) * s; d -= away * min(dot(d, away), 0.) * .85; d.y += dot(d, d) / (.8 * max(s, .1)); transformed += d; }`],
      ['#include <skinnormal_vertex>', '#include <skinnormal_vertex>\nvec3 along = strand.xyz;\n#ifdef USE_SKINNING\nalong = vec4(skinMatrix * vec4(along, 0.)).xyz;\n#endif\nvStrand = normalize(normalMatrix * along);'],
      // strands a few millimetres apart do not throw hard shadows on each other
      ['#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\nworldPosition.xyz += inverseTransformDirection(transformedNormal, viewMatrix) * .008;\n#endif\n#include <shadowmap_vertex>'],
      // hair that lies on a collar or shoulder is drawn as if a little nearer, so thick cloth never cuts it into pieces
      ['#include <project_vertex>', NEARER('.035 * smoothstep(0., .5, color.b)')]]);
    sh.fragmentShader = 'float tone = .5, deep = 1., across = 0.; uniform vec3 uHair; varying vec3 vStrand; vec3 sheen() { return mix(uHair, vec3(dot(uHair, vec3(.4, .4, .2))), .5); }\n' + swap(sh.fragmentShader, [
      ['#include <map_fragment>', `vec4 st = texture2D(map, vMapUv); tone = st.r; float root = vColor.r; deep = vColor.g;
        // strands start one by one; the blended pass only adds the ends of dense strips; strands keep their share of the strip when it is drawn small
        vec2 px = fwidth(vMapUv) * 1024.; diffuseColor.a = min(1., st.g * (1. + .22 * clamp(log2(max(px.x, 1e-3)), 0., 4.))) * smoothstep(0., .03 + (.14 + .45 * smoothstep(.6, .85, deep)) * abs(fract(vMapUv.x * 157.) * 2. - 1.), root);${soft ? '\n        if (vMapUv.x < .75) diffuseColor.a *= max(smoothstep(.5, .66, vMapUv.y), 1. - smoothstep(.10, .22, root));' : ''} 
        // dyed hair has grown out a little: a lighter brown starts dark at the parting; grey hair is grey from the root
        vec3 own = mix(uHair, min(uHair, vec3(.024, .013, .009)), .62 * (1. - smoothstep(.02, .42, root)) * smoothstep(.3, .5, 1. - uHair.b / max(uHair.r, 1e-3)));
        diffuseColor.rgb = mix(own, vec3(dot(own, vec3(.4, .4, .2))), .18) * .85 * mix(.45 + 1.1 * tone, .70 + .60 * tone, smoothstep(.02, .3, uHair.g)) * mix(.35, 1., deep) * (1.06 + .08 * root);
        across = fract(vMapUv.x * 8.) * 2. - 1.; if (vMapUv.x < .5) diffuseColor.rgb *= 1.01 - .09 * (1. - .6 * smoothstep(.05, .25, uHair.g)) * across * across * across * across;`],
      ['#include <color_fragment>', ''], ['#include <alphamap_fragment>', ''],
      // a strip is a small bundle: round across, and every hair in it leans its own way
      ['#include <normal_fragment_begin>', `vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;
        { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), t = cross(dy, normal) * dFdx(vMapUv.x) + cross(normal, dx) * dFdy(vMapUv.x);
          normal = normalize(normal + t * inversesqrt(max(dot(t, t), 1e-20)) * (across * .09 + (tone - .6) * .5) * (1. - .55 * smoothstep(.05, .25, uHair.g)) * clamp(1.7 - length(vViewPosition) * .4, .25, 1.)); }`],
      ['#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        float glint(vec3 t, vec3 h, float e) { float c = dot(t, h); return pow(max(0., 1. - c * c), e * .5); }
        void RE_Hair(const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 C, const in PhysicalMaterial m, inout ReflectedLight r) {
          float d = dot(N, L.direction), wd = clamp((d + .3) / 1.3, 0., 1.); r.directDiffuse += wd * L.color * BRDF_Lambert(m.diffuseColor);
          vec3 H = normalize(L.direction + V); float shift = (tone - .6) * .5, back = pow(clamp(dot(-L.direction, V), 0., 1.), 6.) * clamp(.6 - abs(d), 0., 1.);
          r.directSpecular += wd * L.color * (vec3(.031, .030, .029) * glint(normalize(vStrand + N * (.08 + shift)), H, 60.) + sheen() * .85 / (1. + 22. * uHair.g) * glint(normalize(vStrand - N * (.13 - shift)), H, 16.)) * deep * (.25 + 1.15 * tone) + L.color * uHair * back * 2. / (1. + 6. * uHair.g);
        }`],
      ['#include <lights_fragment_begin>', `
        #undef RE_Direct
        #define RE_Direct RE_Hair
        #include <lights_fragment_begin>`],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
        { // Hair near the part and underneath a fringe sees less sky.
          float tip = smoothstep(.04, .55, vColor.r);
          float o = mix(.69, 1., tip) * mix(.39, 1., deep);
          reflectedLight.directSpecular *= mix(.48, 1., tip) * (.75 + .25 * deep); reflectedLight.indirectDiffuse *= o * 1.55;          // light that has passed through other hairs
          reflectedLight.indirectSpecular *= o * .5;
          // the sky as one soft light from above: a band of sheen across the strands, also in the shade
          vec3 sky = normalize(normalize((viewMatrix * vec4(0., 1., .25, 0.)).xyz) + normalize(vViewPosition)); float t = (tone - .6) * .5;
          reflectedLight.indirectSpecular += irradiance * o * (.05 + 1.4 * tone) * (vec3(.0145, .0155, .017) * glint(normalize(vStrand + normal * (.06 + t)), sky, 48.) + sheen() * .2 / (1. + 12. * uHair.g) * glint(normalize(vStrand - normal * (.1 - t)), sky, 16.)) * clamp(dot(normal, sky) * 1.6, 0., 1.); }`]]);
  });

  // One texture of an eye seen from the front. The iris lies behind a clear dome: it shifts with the view, is lit from
  // the far side, and the dome catches the light. uLife.xy turns the gaze.
  const eyes = ({ map, colour = [.10, .055, .032], size = 0, face }) => std('eyes', { map, roughness: .16, vertexColors: true, envMapIntensity: .4 }, { uIris: vec(colour), uIrisR: { value: .445 * (1 + size * .12) } }, sh => {
    alive(sh, face); sh.vertexShader = 'varying vec2 vGaze;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGaze = gaze();');
    sh.fragmentShader = 'uniform vec3 uIris; uniform float uIrisR; varying vec2 vGaze; vec2 iris; vec3 tu, tv; float dome;\n' + swap(sh.fragmentShader, [
      ['#include <map_fragment>', `{ vec3 N = normalize(vNormal), V = normalize(vViewPosition), dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); vec3 p1 = cross(dy, N), p2 = cross(N, dx);
          tu = p1 * ux.x + p2 * uy.x; tv = p1 * ux.y + p2 * uy.y; float k = inversesqrt(max(max(dot(tu, tu), dot(tv, tv)), 1e-20)); tu *= k; tv *= k;
          iris = ((vMapUv - .5) * 2. - vGaze) / uIrisR; float r = length(iris); dome = 1. - smoothstep(.86, 1.06, r);
          vec2 q = iris - vec2(dot(V, tu), dot(V, tv)) / max(dot(V, N), .4) * .30 * sqrt(max(0., 1. - r * r));
          float radius = length(q), px = max(.015, length(fwidth(iris)) * .55);
          float pupil = 1. - smoothstep(.35 - px, .39 + px, radius);
          float ring = smoothstep(.74 - px, .92 + px, radius);
          float far = clamp(-dot(tu * q.x + tv * q.y, (viewMatrix * vec4(0., 1., 0., 0.)).xyz), -1., 1.);
          float l = texture2D(map, q * .22 + .5).g;
          vec3 ir = uIris * (.20 + l * l * 2.15) * (.76 + .74 * smoothstep(-.65, .85, far));
          ir *= 1. - .64 * ring;
          ir = mix(ir, vec3(.0035, .0022, .0019), pupil);
          // The pink corners stay on the globe as the iris turns. The upper lid shades both.
          vec3 white = texture2D(map, iris * .22 + .5).rgb * vec3(.96, .90, .865);
          float edge = smoothstep(.23, .49, abs(vMapUv.x - .5));
          white *= mix(vec3(1.), vec3(.91, .66, .61), edge);
          diffuseColor.rgb = mix(white, ir, dome) * (1. - .27 * smoothstep(.49, .65, vMapUv.y)); }`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .12, dome);'],
      ['#include <normal_fragment_maps>', 'normal = normalize(normal + (tu * iris.x + tv * iris.y) * .34 * dome);'],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 R = reflect(-normalize(vViewPosition), normal);
          vec3 up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz;
          float horizon = smoothstep(.02, .60, dot(R, up)), lid = smoothstep(.08, .68, vColor.r);
          // Reflect a broad patch of sky and a small, brighter core towards the key light.
          // Use incident irradiance so the glint fades with the room or at night.
          vec3 key = up;
          #if NUM_DIR_LIGHTS > 0
            key = normalize(directionalLights[0].direction + .24 * up);
          #endif
          float alignment = max(0., dot(R, key));
          float detail = 1. - smoothstep(.12, .55, length(fwidth(iris)));
          // Keep the small sky reflection smooth across the facets of the eyeball.
          // Project the light into the plane of the iris and shift it as the eye turns.
          vec3 offset = tu * (iris.x + .45 * vGaze.x) + tv * (iris.y + .45 * vGaze.y);
          vec3 delta = offset - .30 * key - .12 * normalize(vViewPosition);
          vec2 spot = vec2(delta.x, dot(delta, up) + .16 * dot(key, up) - .025) * vec2(6.5, 8.);
          float core = 1. - smoothstep(.09, 1.4, dot(spot, spot));
          float highlight = .075 * smoothstep(.91, 1., alignment) + detail * core * dome;
          vec3 film = (irradiance + iblIrradiance) * (.037 * horizon * vec3(.80, .91, 1.) + .78 * highlight);
          reflectedLight.indirectSpecular = (reflectedLight.indirectSpecular * (1. - .82 * dome) + film * (.26 + .74 * dome)) * lid * vColor.r;
          reflectedLight.directSpecular *= lid * mix(1., horizon, dome); }`]]);
  });

  // Teeth and tongue: uv.x runs from the middle to the back (lower row from .5), uv.y from the gum to the edge, the tongue lies above .8.
  const teeth = ({ age = 0, face }) => std('teeth', { roughness: .26, envMapIntensity: .25, side: THREE.DoubleSide }, { uAge: { value: age } }, sh => {
    alive(sh, face); sh.vertexShader = 'varying vec2 vAt; varying float vJaw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = uv; vJaw = smoothstep(.03, .16, max(jaw, uMood.z * .3)); transformed.z -= .008 * (1. - vJaw);');          // well behind closed lips
    sh.fragmentShader = 'uniform float uAge; varying vec2 vAt; varying float vJaw; float inside = 1.;\n' + swap(sh.fragmentShader, [
      ['#include <map_fragment>', `{ float row = vAt.y / .8, side = fract(vAt.x * 2.), t = fract(side * 6.), gap = smoothstep(.0, .07, min(t, 1. - t)), tongue = step(.81, vAt.y); float gum = smoothstep(.27, .17, row - .06 * (1. - pow(abs(t * 2. - 1.), 2.)));
          vec3 white = mix(vec3(.54, .465, .355), vec3(.42, .33, .21), uAge * .7) * mix(1., .45, smoothstep(.12, .62, side)) * mix(vec3(1.), vec3(.94, .88, .78), smoothstep(.55, .2, row)) * mix(.82, 1., gap); diffuseColor.rgb = mix(mix(white, vec3(.42, .15, .13), gum), vec3(.44, .17, .15), tongue);
          inside = mix(1., .30, smoothstep(.25, .95, side)) * mix(1., .68, step(.5, vAt.x)) * mix(1., .7, tongue) * mix(.8, 1., smoothstep(.1, .6, row)) * vJaw; }`],
      ['#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= inside * .75; reflectedLight.directDiffuse *= inside; reflectedLight.indirectSpecular *= inside * .5;']]);
  });

  // Brows and lashes: one sheet of drawn hairs. Green: hairs, red: the powder between them.
  const lash = ({ map, colour, opacity = 1, powder = .6, cell = [0, 0, 1, 1], near = 0, face }) => std('lash', { map, roughness: .8, envMapIntensity: .15, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, side: THREE.DoubleSide, forceSinglePass: true }, { uInk: vec(colour), uAmount: { value: new THREE.Vector2(opacity, powder) }, uCell: { value: [...cell] }, uNear: { value: near } }, sh => {
    alive(sh, face); sh.vertexShader = 'uniform float uNear;\n' + sh.vertexShader.replace('#include <project_vertex>', NEARER('uNear')); sh.fragmentShader = 'uniform vec3 uInk; uniform vec2 uAmount; uniform vec4 uCell;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec4 st = texture2D(map, uCell.xy + clamp(vMapUv, .002, .998) * uCell.zw); diffuseColor = vec4(uInk, 1. - (1. - clamp(st.g * 2. * uAmount.x, 0., 1.)) * (1. - st.r * uAmount.y)); if (uCell.z > .9 && vMapUv.y > .9605) diffuseColor.a *= .22;');          // the lower lashes, last rows of the sheet, are fine and pale
  });
  return { skin, cloth, hair, eyes, lash, teeth, clock };
}

import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, SRGBColorSpace, Vector3 } from 'three';

// Trees from about 60 m to 2.4 km, seen by the thousand on a mountain side.
// Each is a stem of three faces and three sprays: a round crown and two lobes
// beside it. A spray turns towards the eye in the vertex shader (CROWN_V), so
// a crown is round from the valley and from the air, with the leaf dabs of
// crownMap() on its rim. Dimensions are fractions of the tree height.
// The proportions are estimates for a closed Seoul oak and pine wood.
// Spray: centre x, y, z, half width, half height, light.
const SPRAYS = {
  zelkova: [[.02, .65, 0, .325, .34, 1], [.13, .5, .08, .222, .225, .88], [-.12, .47, -.09, .225, .215, .8]],
  ginkgo: [[0, .63, 0, .26, .365, 1], [.09, .47, .06, .22, .22, .88], [-.09, .43, -.06, .22, .2, .8]],
  pine: [[.01, .67, 0, .24, .325, 1], [.06, .5, .04, .2, .2, .86], [-.06, .54, -.045, .195, .21, .92]],
};

export function midTreeGeometry(species = 'pine') {
  const points = [], normals = [], colours = [], uv = [], corner = [], triangles = [];
  const pine = species === 'pine', fan = species === 'ginkgo', radial = new Vector3();
  // Tuck a tapered trunk into the soil. Its top stays inside the crown when
  // wind deflects the higher vertices. V = 0 marks bark, clear of the atlas.
  // Broadleaf trunks end where the drawn boughs fork: a bare crown would show the tip as a spike.
  // The tip faces down into the shaded canopy, so no snow lies on it.
  for (const [x, y, z, ...c] of pine
    ? [[.006, .69, -.008, 46, 24, 16], [0, -.11, .033, 40, 16, 12], [.03, -.11, -.017, 32, 14, 10], [-.03, -.11, -.017, 38, 15, 12]]
    : [[.006, .5, -.008, 66, 57, 49], [0, -.11, .021, 58, 50, 43], [.019, -.11, -.011, 48, 42, 36], [-.019, -.11, -.011, 55, 48, 41]]) {
    points.push(x, y, z); colours.push(...c); corner.push(0, 0); uv.push(fan ? 192 : 64, 0);
    if (y > 0) normals.push(0, -1, 0);
    else radial.set(x, .001, z + .008).normalize().toArray(normals, normals.length);
  }
  triangles.push(0, 1, 2, 0, 2, 3, 0, 3, 1);
  for (const [cx, cy, cz, w, h, light] of SPRAYS[species]) {
    const base = points.length / 3;
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      // The corner is kept in signed bytes. Take the position from the rounded
      // value, so that the shader finds the centre again.
      const a = Math.round(s * w * 127), b = Math.round(t * h * 127);
      corner.push(a, b);
      points.push(cx + a / 127, cy + b / 127, cz);
      radial.set(s * .5, t * .5 + .2, .7).normalize().toArray(normals, normals.length);
      // Linear canopy ratios sampled from the near models. The underside of
      // a crown gets about half the light of its top.
      const g = (t > 0 ? pine ? 42 : 68 : pine ? 21 : 34) * light;
      colours.push(g * (pine ? .68 : fan ? .74 : .54), g, g * (pine ? .62 : fan ? .17 : .22));
      uv.push((fan ? 128 : 0) + (s > 0 ? 126 : 2), (pine ? 0 : 128) + (t > 0 ? 126 : 2));
    }
    triangles.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const mesh = new BufferGeometry();
  mesh.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  mesh.setAttribute('color', new BufferAttribute(new Uint8Array(colours), 3, true));
  mesh.setAttribute('uv', new BufferAttribute(new Uint8Array(uv), 2, true));
  mesh.setAttribute('corner', new BufferAttribute(new Int8Array(corner), 2, true));
  mesh.setIndex(triangles);
  mesh.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  return mesh;
}

// Turn each spray to the eye round its own centre. The normals spread from the
// middle to the rim, as on a ball. The lobes stand behind the crown, where they
// break its outline without a ball in front. Half the trees mirror the picture.
// vTone is one number a tree, for the mix of species and leaf colours.
export const CROWN_V = /* glsl */ `vec3 sprayAt=position;
#ifdef USE_INSTANCING
vTone=fract(dot(instanceMatrix[3].xz,vec2(.377,.593)));
if(corner.y!=0.){
mat3 im=mat3(instanceMatrix);
vec3 s2=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])),mid=position-vec3(corner,0.);
vec3 eye=normalize(cameraPosition-(modelMatrix*instanceMatrix*vec4(mid,1.)).xyz);
vec3 side=normalize(vec3(eye.z+1e-4,0.,-eye.x)),lift=cross(eye,side);
// Each broadleaf spray leans a different way, inside its original bounds.
// Weight the lean towards the top to keep the base over the trunk.
float leaf=step(.5,uv.y);
float lean=(fract(vTone*11.7+mid.x*3.2)-.5)*.44*leaf;
float along=corner.x*(1.-abs(lean))+abs(corner.x)*lean*(.2+.8*sign(corner.y));
sprayAt=mid+(side*along*sqrt(s2.x)+lift*corner.y*sqrt(s2.y)-eye*1.5*length(mid.xz)*sqrt(s2.x))*im/s2;
#ifdef USE_COLOR
// Nearby trees share a tint. The two triangle waves avoid visible bands
// without sampling the atlas again or adding a varying.
vec2 grove=abs(fract(mat2(.012,.006,.007,-.014)*instanceMatrix[3].xz)-.5);
vColor.rgb+=vColor.rgb*leaf*(grove.x+grove.y-.5)*vec3(.52,.32,-.18);
#endif
objectNormal=(side*(sign(corner.x)*(.62-.19*leaf)+lean)+lift*(sign(corner.y)*(.62-.13*leaf)+.2)+eye*.7)*im;
if(vTone>.5)vMapUv.x=(floor(uv.x*2.)+.5)-uv.x;
}
#endif
vTone+=0.;`;
// Sun that comes through the crown. A spray faces the eye, so with the sun
// behind it the diffuse term is nil and the tree stood as a black ball beside
// lime green near ones, whose leaves let light through (misc.fol.2.1.glsl).
// Bark and bare twigs let nothing through, and the moon is too weak. The strengths are matched by eye
// to near trees in the same picture.
export const THROUGH_F = /* glsl */ `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0
if(vMapUv.y>0.){
vec3 sun=directionalLights[0].color;
float away=max(0.,-dot(normalize(vViewPosition),directionalLights[0].direction));
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.35,1.2,.6)*sun/(1.+.23*sun)*(.12+.42*away)*(1.-uNight)*smoothstep(0.,.012,diffuseColor.g-diffuseColor.b);
}
#endif`;
// uNight: the night uniform of the city, for leaves only.
export function sprayVertices(s, uNight) {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 corner;varying float vTone;')
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + CROWN_V)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=sprayAt;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTone;');
  if (!uNight) return;
  s.uniforms.uNight = uNight;
  s.fragmentShader = 'uniform float uNight;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', THROUGH_F);
}

// Colour of a distant crown before snow. tone: the leaf tint of the season
// lies in the material colour, except in autumn, when a Seoul hillside is a
// mix: russet and pale brown oaks, ochre, crowns still olive, a few red maples.
// Shares and colours are estimates from photographs of early November.
export const LEAF_F = /* glsl */ `float hue=fract(vTone*7.3);
vec3 raw=diffuseColor.rgb/max(diffuse,vec3(.01));
diffuseColor.rgb*=mix(vec3(.74,.83,1.08),vec3(1.12,1.04,.94),hue)*(.56+.19*fract(vTone*3.7));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(diffuseColor.g*.82),.2);
if(uAut>0.){
vec3 fall=vTone<.34?vec3(1.9,1.02,.36):vTone<.54?vec3(1.62,1.08,.48):vTone<.74?vec3(1.75,1.2,.33):vTone<.95?vec3(1.1,1.03,.33):vec3(2.1,.62,.27);
if(vMapUv.x>.5)fall=vec3(2.3,1.62,.24);
diffuseColor.rgb=mix(raw,raw.g*fall*(.74+.3*hue),uAut);
}`;
export const TWIG_F = /* glsl */ `diffuseColor.rgb=raw0.rgb*(.27+vColor.g*.8)*mix(vec3(.98,.98,.96),vec3(.82,.9,.98),fract(vTone*7.3));`;
export const PINE_F = /* glsl */ `diffuseColor.rgb*=mix(vec3(.8,.9,1.02),vec3(1.22,1.08,.88),fract(vTone*7.3));`;

// One picture for all distant trees, 512 px: a broad oak-like crown and the
// slimmer ginkgo above, two pines below. rgb is neutral, the hue comes from
// the vertices. A data texture keeps the leaf colour in clear texels, so the
// small mips carry no black seam.
export function crownMap(canvas, bare) {
  const S = 256, g = canvas(2 * S, 2 * S, { willReadFrequently: true })[1];
  let seed = 8117;
  const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const panel = (x, y, draw) => { g.save(); g.translate(x * S, y * S); g.beginPath(); g.rect(3, 3, S - 6, S - 6); g.clip(); draw(); g.restore(); };
  // A clump is lit from above: pale dabs on its upper side, dark ones below.
  const clump = (x, y, rx, ry, n, size, base, needles) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * 2 * Math.PI, d = Math.sqrt(rnd()) * (rnd() > .9 ? 1.22 : 1), u = Math.cos(a) * d, v = Math.sin(a) * d;
      const l = Math.max(48, Math.min(246, base - v * 46 + (rnd() - .5) * 62)), s = size * (.6 + .8 * rnd());
      g.fillStyle = `rgb(${l * .93 | 0},${l | 0},${l * .84 | 0})`;
      g.save(); g.translate(x + u * rx, y + v * ry); g.rotate(needles ? a + (rnd() - .5) : rnd() * 6.3);
      g.beginPath(); g.ellipse(0, 0, s, s * (needles ? .3 : .55), 0, 0, 2 * Math.PI); g.fill(); g.restore();
    }
  };
  const crown = slim => {
    // Six uneven limbs grow out of a shaded heart. Small sprays overlap
    // along each limb instead of filling a circular outline. Keep the same
    // random stream for the two conifers below.
    const rows = [];
    const limbs = slim ? [1, .66, .86, .73, 1, .63] : [.84, 1, .7, .9, .66, 1];
    for (let i = 0; i < 46; i++) {
      const arm = i % limbs.length;
      const a = arm * 1.047 + (slim ? .31 : .15) + Math.sin(i * 2.4) * .32;
      const d = Math.sqrt((i + .5) / 46) * (.76 + .24 * rnd()) * limbs[arm];
      const x = 128 + Math.cos(a) * d * (slim ? 81 : 105);
      const y = 128 + Math.sin(a) * d * (slim ? 113 : 93);
      rows.push([x, y, 18 + 13 * rnd(), d]);
    }
    g.fillStyle = 'rgb(84,92,76)';
    g.beginPath(); g.ellipse(128, 132, slim ? 46 : 58, 55, 0, 0, 2 * Math.PI); g.fill();
    for (const [x, y, r, d] of rows.sort((p, q) => q[1] - p[1] + 30 * (p[3] - q[3]))) {
      const light = 139 + 41 * d + (125 - y) * .29 + (r - 22) * 2.9;
      clump(x, y, r * 1.16, r * .84, 105, 3.4, light, false);
    }
  };
  // Bare crown: boughs fork from the stem and end in thin shoots that turn up.
  // Young oaks hold some dry leaves until spring.
  const twigs = (x, y, a, l, w, depth, slim) => {
    for (let i = 0; i < 5; i++) {
      a += (rnd() - .5) * .34 - a * .06;
      const u = x + Math.sin(a) * l / 5, v = y - Math.cos(a) * l / 5, k = 96 + 46 * rnd() + (3 - depth) * 7;
      if (Math.hypot(u - 128, (v - 122) * 1.02) > 101 + 8 * Math.sin(5 * Math.atan2(v - 122, u - 128) + slim) + 14 * rnd()) return;
      g.strokeStyle = `rgb(${k | 0},${k * .9 | 0},${k * .82 | 0})`; g.lineWidth = Math.max(.8, w * (1 - i * .12));
      g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke();
      x = u; y = v;
      if (depth) for (const s of i % 2 ? [1] : [-1, 1]) { if (rnd() < .74) twigs(x, y, a + s * (.42 + .5 * rnd()), l * (.36 + .2 * rnd()), w * .5, depth - 1, slim); }
      else if (rnd() > .965) { g.fillStyle = `rgb(${150 + 30 * rnd() | 0},112,74)`; g.beginPath(); g.ellipse(x, y, 2.6, 1.6, a, 0, 2 * Math.PI); g.fill(); }
    }
  };
  for (const slim of [0, 1]) panel(slim, 0, bare
    ? () => { g.lineCap = 'round'; for (const a of slim ? [0, -.3, .33, -.6, .62] : [0, -.45, .42, -.85, .9, -1.3, 1.34]) twigs(128, 236 - 30 * rnd(), a, 165 - 30 * Math.abs(a), 4.4, Math.abs(a) < .6 ? 3 : 2, slim); }
    : () => crown(slim));
  // Pine: flat pads of needles on level boughs, with gaps between the tiers.
  for (const flat of [0, 1]) panel(flat, 1, () => {
    g.strokeStyle = 'rgb(120,84,62)'; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 254); g.lineTo(128, 60); g.stroke();
    for (let i = 0; i < 11; i++) {
      const f = i / 10, reach = 96 * (flat ? Math.sin(.5 + 2.1 * f) : (1 - f * .82) ** .8), y = 222 - 186 * f;
      for (const s of i % 2 ? [-1, .3, 1] : [1, -.3, -1]) {
        const x = 128 + s * reach * (.5 + .16 * rnd());
        clump(x, y - 9 * rnd(), reach * .46 + 9, 13 + 7 * rnd(), 150, 5.4, 138 + 34 * f, true);
      }
    }
    clump(128, 30, 15, 20, 110, 5, 172, true);
  });
  const size = 2 * S, src = g.getImageData(0, 0, size, size).data, data = new Uint8Array(size * size * 4);
  // First row at the bottom, as the coordinates of the sprays expect.
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, o = ((size - 1 - y) * size + x) * 4, clear = !(src[i + 3] > 8), twig = bare && y < S;
    for (let j = 0; j < 3; j++) data[o + j] = clear ? twig ? [118, 106, 97][j] : [132, 142, 119][j] : src[i + j];
    data[o + 3] = clear ? 0 : src[i + 3];
  }
  const map = new DataTexture(data, size, size, RGBAFormat);
  Object.assign(map, { colorSpace: SRGBColorSpace, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 2, needsUpdate: true });
  return map;
}

// Block compression of finished textures on the graphics card itself, one byte a texel instead of four: ASTC 4x4 on phones,
// BC7 on computers, whose cards rarely read ASTC. Both use 128 bits for 4x4 texels, so everything but the block itself is shared.
// Phones close the page when memory runs out, and most of the game's graphics memory is pictures. The download stays as it is:
// after three has uploaded a picture and made its mip levels, a fragment shader encodes every level into 128 bit blocks,
// the blocks go through a pixel buffer (they never reach the CPU) and replace the levels of the same texture object.
// Every texture is measured first: the shader also writes how far its blocks are from the picture, and a texture that would
// lose more than LIMIT keeps its full form. The first one on a device is also decoded by the card and compared with the picture.
// three must allocate these textures with texImage2D (scripts/vite-three-lean.mjs), or their format could not change.
const FMT = 0x93B0, FMT_S = 0x93D0; // COMPRESSED_RGBA_ASTC_4x4_KHR and its sRGB form
const BC7 = 0x8E8C, BC7_S = 0x8E8D; // COMPRESSED_RGBA_BPTC_UNORM_EXT and its sRGB form
const WARM = 300000; // ms a chip gets to give right blocks, see prove()
const TURN = 65536; // blocks encoded in one go (a 1024x1024 picture): larger pictures take several, so that no frame waits long
export const LIMIT = 1e-3; // mean squared error of a channel, 0 to 1. At 7e-4, the worst packed picture, a street view stays within 45 to 55 dB
const VS = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`;
// 192 endpoint levels: six bits and a base 3 digit per value (ASTC specification, colour unquantization and integer sequences).
export function tables() {
  const out = new Uint8Array(256 * 4 * 4), dec = [], dec5 = [];
  for (let t = 0; t < 3; t++) for (let b = 0; b < 64; b++) {
    const A = b & 1 ? 511 : 0, h = b >> 1, B = h << 4 | h >> 4;
    dec.push([(A & 0x80) | ((t * 5 + B ^ A) >> 2), t, b]);
  }
  for (let t = 0; t < 5; t++) for (let b = 0; b < 32; b++) {
    const A = b & 1 ? 511 : 0, h = b >> 1, B = h << 5 | h >> 3;
    dec5.push([(A & 0x80) | ((t * 6 + B ^ A) >> 2), t, b]);
  }
  for (const [d, row] of [[dec, 0], [dec5, 512]]) for (let v = 0; v < 256; v++) {
    let best = d[0];
    for (const e of d) if (Math.abs(e[0] - v) < Math.abs(best[0] - v)) best = e;
    out.set([best[1], best[2], best[0], 0], (row + v) * 4);
  }
  const seen = new Set();
  for (let T = 0; T < 256; T++) {
    let C, t4, t3, t2, t1, t0; const bit = i => T >> i & 1;
    if ((T >> 2 & 7) === 7) { C = (T >> 5 & 7) << 2 | T & 3; t4 = t3 = 2; }
    else { C = T & 31; if ((T >> 5 & 3) === 3) { t4 = 2; t3 = bit(7); } else { t4 = bit(7); t3 = T >> 5 & 3; } }
    const c = i => C >> i & 1;
    if ((C & 3) === 3) { t2 = 2; t1 = c(4); t0 = c(3) << 1 | c(2) & (c(3) ^ 1); }
    else if ((C >> 2 & 3) === 3) { t2 = 2; t1 = 2; t0 = C & 3; }
    else { t2 = c(4); t1 = C >> 2 & 3; t0 = c(1) << 1 | c(0) & (c(1) ^ 1); }
    const k = t0 + 3 * t1 + 9 * t2 + 27 * t3 + 81 * t4;
    if (!seen.has(k)) { seen.add(k); out[(256 + k) * 4] = T; }
  }
  for (let Q = 0; Q < 128; Q++) {
    let q0, q1, q2, C; const q = i => Q >> i & 1;
    if ((Q >> 1 & 3) === 3 && Q >> 5 === 0) { q2 = q(0) << 2 | (q(4) & (q(0) ^ 1)) << 1 | q(3) & (q(0) ^ 1); q1 = q0 = 4; }
    else {
      if ((Q >> 1 & 3) === 3) { q2 = 4; C = (Q >> 3 & 3) << 3 | (~(Q >> 5) & 3) << 1 | q(0); } else { q2 = Q >> 5; C = Q & 31; }
      if ((C & 7) === 5) { q1 = 4; q0 = C >> 3; } else { q1 = C >> 3; q0 = C & 7; }
    }
    const k = 1000 + q0 + 5 * q1 + 25 * q2;
    if (!seen.has(k)) { seen.add(k); out[(768 + k - 1000) * 4] = Q; }
  }
  return out;
}
// one: a single output. The blocks, or in a second pass the error as the bits of its number (createEncoder says why).
const FS = (bc7, one) => `#version 300 es
${bc7 ? '#define BC7' : ''}
precision highp float; precision highp int; precision highp usampler2D;
uniform sampler2D src; uniform usampler2D lut; uniform ivec2 size; uniform int level; uniform bool srgb;
uniform ivec4 run; // blocks across and down, the first block's place, blocks in a row of the target
${one ? 'out uvec4 either; uniform bool second; uvec4 block; vec4 miss;' : 'layout(location=0) out uvec4 block; layout(location=1) out vec4 miss;'}
vec4 p[16];
float top; // highest alpha of the block: colour nobody sees does not count as an error
uvec4 bits;
void put(uint v, int at, int n) {
  int k = at >> 5, s = at & 31;
  bits[k] |= v << s;
  if (s + n > 32) bits[k + 1] |= v >> (32 - s);
}
vec3 enc(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
uvec3 q192(float v) { return texelFetch(lut, ivec2(int(clamp(v + .5, 0., 255.)), 0), 0).rgb; }
uvec3 q160(float v) { return texelFetch(lut, ivec2(int(clamp(v + .5, 0., 255.)), 2), 0).rgb; }
float weight(float t, float n) { // the 0 to 64 value the decoder gives a stored weight
#ifdef BC7
  return floor(t * 64. / (n - 1.) + .5);
#endif
  float w = n > 8. ? t * 4. + floor(t / 4.) : n > 4. ? t * 9. : t * 21.;
  return w > 32. ? w + 1. : w;
}
// Ends a BC7 block can hold: seven bits and a last bit that all four channels share, or seven bits with the first one repeated.
vec4 shared7(vec4 v) {
  vec4 e = min(floor(v / 2. + .5) * 2., 254.), o = clamp(floor((v - 1.) / 2. + .5) * 2. + 1., 1., 255.);
  return dot(e - v, e - v) < dot(o - v, o - v) ? e : o;
}
float own7(float v) { float c = floor(v * 127. / 255. + .5); return c * 2. + step(64., c); }
int W[16], V[16];
// Two sets of weights: channel c has its own, the other two share theirs. For maps whose channels hold unrelated things.
float assign2(vec4 a, vec4 b, int c) {
  vec4 k = vec4(1., 1., 1., 0.); k[c] = 0.;
  vec4 d = (b - a) * k; float l = dot(d, d), D = b[c] - a[c], e = 0.;
  for (int i = 0; i < 16; i++) {
    float t = l > 0. ? clamp(floor(dot(p[i] - a, d) / l * 3. + .5), 0., 3.) : 0., u = D != 0. ? clamp(floor((p[i][c] - a[c]) / D * 3. + .5), 0., 3.) : 0.;
    W[i] = int(t); V[i] = int(u);
    vec4 w = vec4(weight(t, 4.)); w[c] = weight(u, 4.);
    vec4 r = floor(mix(a, b, w / 64.) + .5) - p[i]; r.a = 0.;
    e += dot(r, r);
  }
  return e;
}
void fit2(inout vec4 a, inout vec4 b, int c) {
  vec4 aa = vec4(0.), ab = aa, bb = aa, x = aa, y = aa;
  for (int i = 0; i < 16; i++) {
    vec4 w = vec4(weight(float(W[i]), 4.)); w[c] = weight(float(V[i]), 4.); w /= 64.;
    vec4 v = 1. - w; aa += v * v; ab += v * w; bb += w * w; x += v * p[i]; y += w * p[i];
  }
  vec4 D = aa * bb - ab * ab;
  for (int i = 0; i < 3; i++) if (D[i] > 1e-3) { a[i] = clamp((x[i] * bb[i] - y[i] * ab[i]) / D[i], 0., 255.); b[i] = clamp((y[i] * aa[i] - x[i] * ab[i]) / D[i], 0., 255.); }
}
float assign(vec4 a, vec4 b, float n) {
  vec4 d = b - a; float l = dot(d, d), e = 0.;
  for (int i = 0; i < 16; i++) {
    float t = l > 0. ? clamp(floor(dot(p[i] - a, d) / l * (n - 1.) + .5), 0., n - 1.) : 0.;
    W[i] = int(t);
    vec4 r = floor(mix(a, b, weight(t, n) / 64.) + .5) - p[i];
    e += dot(r, r);
  }
  return e;
}
void fit(inout vec4 a, inout vec4 b, float n) { // least squares ends for the weights just assigned
  float aa = 0., ab = 0., bb = 0.; vec4 x = vec4(0.), y = vec4(0.);
  for (int i = 0; i < 16; i++) {
    float w = weight(float(W[i]), n) / 64., v = 1. - w;
    aa += v * v; ab += v * w; bb += w * w; x += v * p[i]; y += w * p[i];
  }
  float D = aa * bb - ab * ab;
  if (D < 1e-3) return;
  a = clamp((x * bb - y * ab) / D, 0., 255.); b = clamp((y * aa - x * ab) / D, 0., 255.);
}
${one ? 'void work()' : 'void main()'} {
  int at0 = int(gl_FragCoord.y) * run.w + int(gl_FragCoord.x) - run.z;
  if (at0 < 0 || at0 >= run.x * run.y) discard;
  ivec2 o = ivec2(at0 % run.x, at0 / run.x) * 4;
  vec4 m = vec4(0.), lo = vec4(255.); top = 0.;
  for (int i = 0; i < 16; i++) {
    vec4 c = texelFetch(src, min(o + ivec2(i & 3, i >> 2), size - 1), level);
    if (srgb) c.rgb = enc(c.rgb);
    p[i] = floor(c * 255. + .5); m += p[i]; lo = min(lo, p[i]); top = max(top, p[i].a);
  }
  m /= 16.;
  mat4 C = mat4(0.);
  for (int i = 0; i < 16; i++) { vec4 d = p[i] - m; C += outerProduct(d, d); }
  vec4 dia = vec4(C[0][0], C[1][1], C[2][2], C[3][3]);
  int k = 0; for (int i = 1; i < 4; i++) if (dia[i] > dia[k]) k = i;
  vec4 v = C[k];
  for (int i = 0; i < 6; i++) { float s = max(max(abs(v.x), abs(v.y)), max(abs(v.z), abs(v.w))); if (s > 0.) v = C * (v / s); }
  float l = length(v); v = l > 0. ? v / l : vec4(0.);
  float t0 = 0., t1 = 0.;
  for (int i = 0; i < 16; i++) { float t = dot(p[i] - m, v); t0 = min(t0, t); t1 = max(t1, t); }
  vec4 A = clamp(m + v * t0, 0., 255.), B = clamp(m + v * t1, 0., 255.);
  bool solid = lo.a > 254.5;
  // Opaque: 16 weights and 192 ends, or 8 weights and all 256 ends. With alpha: 8 weights and 192 ends.
  float best = 1e9; vec4 ba = A, bb = B; bool fine = false; int bw[16];
#ifdef BC7
  { // mode 6: 16 weights, with or without alpha
    vec4 a = A, b = B;
    for (int r = 0; r < 3; r++) {
      if (solid) a.a = b.a = 255.;
      vec4 x = solid ? vec4(clamp(floor((a.rgb - 1.) / 2. + .5) * 2. + 1., 1., 255.), 255.) : shared7(a), y = solid ? vec4(clamp(floor((b.rgb - 1.) / 2. + .5) * 2. + 1., 1., 255.), 255.) : shared7(b);
      float e = assign(x, y, 16.);
      if (e < best) { best = e; ba = x; bb = y; bw = W; }
      a = x; b = y; fit(a, b, 16.);
    }
  }
#else
  for (int mode = 0; mode < 2; mode++) {
    if (mode == 0 && !solid) continue;
    float n = mode == 0 ? 16. : 8.; bool q = mode == 0 || !solid;
    vec4 a = A, b = B;
    for (int r = 0; r < 3; r++) {
      vec4 x = floor(a + .5), y = floor(b + .5);
      if (q) for (int c = 0; c < 4; c++) { x[c] = float(q192(a[c]).b); y[c] = float(q192(b[c]).b); }
      if (solid) x.a = y.a = 255.;
      if (dot(x.rgb, vec3(1.)) > dot(y.rgb, vec3(1.))) { vec4 s = x; x = y; y = s; }
      float e = assign(x, y, n);
      if (e < best) { best = e; ba = x; bb = y; fine = mode == 0; bw = W; }
      a = x; b = y; fit(a, b, n);
    }
  }
#endif
  int two = -1, bv[16];
  if (solid && best > 64.) for (int c = 0; c < 3; c++) {
    int g = c == 0 ? 1 : 0, h = c == 2 ? 1 : 2; // the pair that shares weights
    vec4 a = vec4(255.), b = a; float s0 = 1e9, s1 = -1e9, half2 = C[g][g] - C[h][h], x = C[g][h];
    float ang = .5 * atan(2. * x, half2); vec2 u = vec2(cos(ang), sin(ang)), lh = vec2(255., 0.);
    for (int i = 0; i < 16; i++) { float t = dot(vec2(p[i][g], p[i][h]) - vec2(m[g], m[h]), u); s0 = min(s0, t); s1 = max(s1, t); lh = vec2(min(lh.x, p[i][c]), max(lh.y, p[i][c])); }
    vec2 e0 = clamp(vec2(m[g], m[h]) + u * s0, 0., 255.), e1 = clamp(vec2(m[g], m[h]) + u * s1, 0., 255.);
    a[g] = e0.x; a[h] = e0.y; b[g] = e1.x; b[h] = e1.y; a[c] = lh.x; b[c] = lh.y;
    for (int r = 0; r < 3; r++) {
      vec4 x = vec4(255.), y = x;
#ifdef BC7
      for (int j = 0; j < 3; j++) { x[j] = j == c ? floor(a[j] + .5) : own7(a[j]); y[j] = j == c ? floor(b[j] + .5) : own7(b[j]); }
#else
      for (int j = 0; j < 3; j++) { x[j] = float(q160(a[j]).b); y[j] = float(q160(b[j]).b); }
#endif
      if (dot(x.rgb, vec3(1.)) > dot(y.rgb, vec3(1.))) { vec4 s = x; x = y; y = s; }
      float e = assign2(x, y, c);
      if (e < best) { best = e; ba = x; bb = y; bw = W; bv = V; two = c; }
      a = x; b = y; fit2(a, b, c);
    }
  }
  bits = uvec4(0u);
#ifdef BC7
  // The first weight of a block is stored without its top bit: where it is set, the ends change places.
  if (two >= 0) { // mode 5: the separate channel travels as alpha
    if (bw[0] > 1) { for (int j = 0; j < 3; j++) if (j != two) { float t = ba[j]; ba[j] = bb[j]; bb[j] = t; } for (int i = 0; i < 16; i++) bw[i] = 3 - bw[i]; }
    if (bv[0] > 1) { float t = ba[two]; ba[two] = bb[two]; bb[two] = t; for (int i = 0; i < 16; i++) bv[i] = 3 - bv[i]; }
    put(32u, 0, 6); put(uint(two + 1), 6, 2);
    for (int j = 0; j < 3; j++) { put(j == two ? 127u : uint(ba[j]) >> 1, 8 + j * 14, 7); put(j == two ? 127u : uint(bb[j]) >> 1, 15 + j * 14, 7); }
    put(uint(ba[two]), 50, 8); put(uint(bb[two]), 58, 8);
    put(uint(bw[0]), 66, 1); put(uint(bv[0]), 97, 1);
    for (int i = 1; i < 16; i++) { put(uint(bw[i]), 65 + i * 2, 2); put(uint(bv[i]), 96 + i * 2, 2); }
    miss = vec4(best / (64. * 65025.) * 256.);
  } else {
    if (bw[0] > 7) { vec4 t = ba; ba = bb; bb = t; for (int i = 0; i < 16; i++) bw[i] = 15 - bw[i]; }
    put(64u, 0, 7);
    for (int j = 0; j < 4; j++) { put(uint(ba[j]) >> 1, 7 + j * 14, 7); put(uint(bb[j]) >> 1, 14 + j * 14, 7); }
    put(uint(ba.a) & 1u, 63, 1); put(uint(bb.a) & 1u, 64, 1); put(uint(bw[0]), 65, 3);
    for (int i = 1; i < 16; i++) put(uint(bw[i]), 64 + i * 4, 4);
    miss = vec4(best * top / 255. / (64. * 65025.) * 256.);
  }
  block = bits;
#else
  if (two >= 0) {
    put(0x442u, 0, 11); put(8u, 13, 4); put(uint(two), 62, 2);
    int at = 17; float ends[6] = float[6](ba.r, bb.r, ba.g, bb.g, ba.b, bb.b);
    for (int g = 0; g < 6; g += 3) {
      uvec3 a = q160(ends[g]), b = q160(ends[g + 1]), c = q160(ends[g + 2]);
      uint q = texelFetch(lut, ivec2(int(a.r + 5u * b.r + 25u * c.r), 3), 0).r;
      put(a.g, at, 5); put(q & 7u, at + 5, 3); put(b.g, at + 8, 5); put(q >> 3 & 3u, at + 13, 2); put(c.g, at + 15, 5); put(q >> 5, at + 20, 2); at += 22;
    }
    for (int i = 0; i < 16; i++) for (int j = 0; j < 2; j++) { put(uint(bw[i] >> j & 1), 127 - i * 4 - j, 1); put(uint(bv[i] >> j & 1), 125 - i * 4 - j, 1); }
    block = bits; miss = vec4(best / (64. * 65025.) * 256.);
    return;
  }
  put(fine ? 0x242u : 0x53u, 0, 11);
  put(solid ? 8u : 12u, 13, 4);
  int N = solid ? 6 : 8, at = 17;
  float ends[8] = float[8](ba.r, bb.r, ba.g, bb.g, ba.b, bb.b, ba.a, bb.a);
  if (solid && !fine) for (int i = 0; i < 6; i++) { put(uint(ends[i]), at, 8); at += 8; }
  else for (int g = 0; g < N; g += 5) {
    uvec3 c[5]; int T = 0, f = 1;
    for (int i = 0; i < 5; i++) { c[i] = g + i < N ? q192(ends[min(g + i, 7)]) : uvec3(0u); T += int(c[i].r) * f; f *= 3; }
    uint t = texelFetch(lut, ivec2(T, 1), 0).r;
    ivec2 cut[5] = ivec2[5](ivec2(0, 2), ivec2(2, 2), ivec2(4, 1), ivec2(5, 2), ivec2(7, 1));
    for (int i = 0; i < 5 && g + i < N; i++) {
      put(c[i].g, at, 6); at += 6;
      put(t >> cut[i].x & (1u << cut[i].y) - 1u, at, cut[i].y); at += cut[i].y;
    }
  }
  int wb = fine ? 4 : 3;
  for (int i = 0; i < 16; i++) for (int j = 0; j < wb; j++) put(uint(bw[i] >> j & 1), 127 - i * wb - j, 1);
  block = bits; miss = vec4(best * top / 255. / (64. * 65025.) * 256.);
#endif
}${one ? '\nvoid main() { work(); either = second ? uvec4(floatBitsToUint(miss.r)) : block; }' : ''}`;
// The error of the second pass as a number again, in the picture the single pass writes it to.
const LIFT = `#version 300 es
precision highp float; precision highp usampler2D;
uniform usampler2D raw; out vec4 miss;
void main() { miss = vec4(uintBitsToFloat(texelFetch(raw, ivec2(gl_FragCoord.xy), 0).r)); }`;

// Compares what the card decodes with the picture: only ever run once.
const CHECK = `#version 300 es
precision highp float;
uniform sampler2D src, dec; uniform ivec2 size; uniform int level;
out vec4 miss;
void main() { ivec2 at = ivec2(gl_FragCoord.xy) * size / 64; vec4 d = texelFetch(src, at, level) - texelFetch(dec, at, 0); miss = vec4(dot(d, d) / 4. * 256.); }`;
// Draws where the card decodes a block to something else than the picture. Counted by a query: nothing is read back (prove()).
const PROOF = `#version 300 es
precision highp float;
uniform sampler2D src, dec;
out vec4 far;
void main() { ivec2 at = ivec2(gl_FragCoord.xy); vec4 d = texelFetch(src, at, 0) - texelFetch(dec, at, 0); if (dot(d, d) < .04) discard; far = vec4(1.); }`;

// bc7: prefer BC7 where the card has both. clean: called after work between two calls has changed the graphics state.
// d3d: Chrome on Windows (ANGLE on Direct3D). Two things differ there, measured on an i7-13700K with an RTX 3060 Ti and a UHD 770, 2027-01-01.
// The shader has one output: the blocks, and for level 0 in a second pass the error. A pixel shader is built in the background for its
// first output only; the first draw into two targets then builds a second one, on the graphics thread and with nothing else going on:
// the encoder takes 4 s alone and 8 s while the street's shaders are being built, and on a first visit the whole page stood still that
// long (Chrome's trace shows D3DCompile on CrGpuMain). With one output the program is complete when it says so. Level 0 is then encoded
// twice on the card: all the packing of a visit took 333 ms of the 3060 Ti against 267 (timer queries), so other systems keep
// the single pass. Two programs with one output each do the same, but the second one is another 6 s for the builders of a first visit.
// And the encoder says it is ready only once a small picture comes out right, see prove(). patience: how long it tries, in ms.
export function createEncoder(gl, { bc7 = false, clean = () => {}, scores, d3d = false, patience = WARM } = {}) {
  const astc = gl.getExtension('WEBGL_compressed_texture_astc'), bptc = (bc7 || !astc) && gl.getExtension('EXT_texture_compression_bptc');
  if (!astc && !bptc || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  const FORM = bptc ? BC7 : FMT, FORM_S = bptc ? BC7_S : FMT_S;
  const program = fs => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
    gl.linkProgram(p); return p;
  };
  const uni = (p, n) => gl.getUniformLocation(p, n);
  const T2 = gl.TEXTURE_2D, near = () => { gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, gl.NEAREST); };
  const main = program(FS(!!bptc, d3d)), lift = d3d ? program(LIFT) : null, proof = d3d ? program(PROOF) : null, parallel = gl.getExtension('KHR_parallel_shader_compile');
  // Test the very same 1x1 R16F mip as mean(). A discarded fragment cannot pass the query.
  const judge = scores && gl.createQuery && program(`#version 300 es
precision highp float;
uniform highp sampler2D src;
uniform int level;
uniform float threshold;
out vec4 result;
void main() {
  if (!(texelFetch(src, ivec2(0), level).r <= threshold)) discard;
  result = vec4(1.);
}`);
  let U, lut, vao, check = parallel && program(CHECK), test, verified = false, trusted = false; // compiles in the background where the browser can
  // This program is never relinked. Even asking about an already finished compile can drain the GPU queue.
  let compiled = !parallel, warm = !d3d;
  const ready = () => compiled ||= gl.getProgramParameter(main, parallel.COMPLETION_STATUS_KHR) && (!lift || gl.getProgramParameter(lift, parallel.COMPLETION_STATUS_KHR) && gl.getProgramParameter(proof, parallel.COMPLETION_STATUS_KHR)) && (!judge || gl.getProgramParameter(judge, parallel.COMPLETION_STATUS_KHR));
  const whole = () => ready() && (warm || prove());
  const setup = () => {
    if (U) return;
    if (!gl.getProgramParameter(main, gl.LINK_STATUS)) throw new Error('texture encoder: ' + gl.getAttachedShaders(main).map(s => gl.getShaderInfoLog(s)).join(' '));
    U = Object.fromEntries(['src', 'lut', 'size', 'level', 'srgb', 'run', 'second'].map(n => [n, uni(main, n)]));
    if (judge && gl.getProgramParameter(judge, gl.LINK_STATUS)) {
      gl.activeTexture(gl.TEXTURE0);
      test = { level: uni(judge, 'level'), threshold: uni(judge, 'threshold'), out: target(gl.RGBA8, 1, 1) };
    }
    vao = gl.createVertexArray();
    lut = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(T2, lut);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(T2, 0, gl.RGBA8UI, 256, 4, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, tables()); near();
  };
  const target = (fmt, w, h, levels = 1) => { const t = gl.createTexture(); gl.bindTexture(T2, t); gl.texStorage2D(T2, levels, fmt, w, h); near(); return t; };
  const state = () => {
    for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.RASTERIZER_DISCARD, gl.SAMPLE_ALPHA_TO_COVERAGE]) gl.disable(c);
    gl.colorMask(true, true, true, true); gl.bindVertexArray(vao); gl.bindSampler(0, null); gl.bindSampler(1, null);
    gl.pixelStorei(gl.PACK_ALIGNMENT, 4); gl.pixelStorei(gl.PACK_ROW_LENGTH, 0);
  };
  // Mean of a 256 times scaled error picture, read back through a buffer so the frame does not wait.
  const mean = (tex, w, h, threshold) => {
    const top = Math.floor(Math.log2(Math.max(w, h)));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, tex);
    if (top) { gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST); gl.generateMipmap(T2); }
    const fb = gl.createFramebuffer(), pb = gl.createBuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, tex, top);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.bufferData(gl.PIXEL_PACK_BUFFER, 16, gl.STREAM_READ);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    // Only background textures with a known threshold take this path. Keep the full read for
    // the first decode check, explicit byte requests and devices without a working query shader.
    const value = () => {
      const f = new Float32Array(4);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, f);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(pb);
      return f[0] / 256;
    };
    const q = test && threshold != null && gl.createQuery();
    if (q) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, test.out, 0);
      gl.useProgram(judge); gl.uniform1i(test.level, top); gl.uniform1f(test.threshold, threshold * 256);
      gl.viewport(0, 0, 1, 1);
      gl.beginQuery(gl.ANY_SAMPLES_PASSED, q); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.endQuery(gl.ANY_SAMPLES_PASSED);
      gl.deleteFramebuffer(fb); gl.flush();
      return {
        done: () => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE),
        drop() { gl.deleteBuffer(pb); gl.deleteQuery(q); },
        accepted: () => gl.getQueryParameter(q, gl.QUERY_RESULT),
        value() {
          // Some contexts draw no samples. Check an accepted texture against its actual score
          // before relying on occlusion results. A disagreement keeps the original numeric test.
          const accepted = !!this.accepted(), error = value();
          gl.deleteQuery(q);
          if (accepted !== (error <= threshold)) { gl.deleteTexture(test.out); test = null; }
          else if (accepted) verified = true;
          return error;
        },
        log: entry => scores(pb, entry),
      };
    }
    gl.deleteFramebuffer(fb);
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    return {
      done: () => gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.SIGNALED,
      drop() { gl.deleteBuffer(pb); gl.deleteSync(sync); },
      value() { gl.deleteSync(sync); return value(); },
    };
  };
  // Encodes every level of a finished texture. Returns { done, finish }: call finish(limit) once done() is true.
  // A large picture is encoded in turns, one at each call of done().
  // into: [array texture, layer] takes the blocks there and leaves the texture itself as it is.
  // or [texture, x, y]: takes them there at that place, for as many levels as the place is a whole number of blocks.
  // or 'new': puts them into a texture of their own, for a texture whose storage cannot change.
  // or 'bytes': leaves them in .levels as [{ width, height, data }], for a renderer with a card context of its own (WebGPU).
  // skip: so many of the finest levels are left out, and the texture gets the size of the next one.
  function encode(tex, w, h, levels, srgb, into, skip = 0, threshold) {
    setup(); state();
    const dims = [], whole = levels; w = Math.max(1, w >> skip); h = Math.max(1, h >> skip); levels -= skip;
    const W = w + 3 >> 2, H = h + 3 >> 2; let rest = 0; // blocks: level 0 as a picture of its own, all smaller levels in one row after another
    for (let l = 0; l < levels; l++) { const a = Math.max(1, w >> l), b = Math.max(1, h >> l), bw = a + 3 >> 2, bh = b + 3 >> 2; dims.push([a, b, bw, bh, l && rest]); if (l) rest += bw * bh; }
    const bytes = (W * H + rest) * 16;
    if (bptc && (w & 3 || h & 3)) return { bytes, done: () => true, finish() { this.error = 1; return false; } }; // some drivers take whole blocks only
    // Each part is read into its buffer once and as a whole: Windows waits for the card at every further read into the same buffer.
    const part = (rows, mips) => {
      gl.activeTexture(gl.TEXTURE2);
      const out = target(gl.RGBA32UI, W, rows), fb = gl.createFramebuffer(), buf = gl.createBuffer(), miss = mips && target(gl.R16F, W, rows, mips);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, out, 0);
      const own = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, t, 0); return f; };
      const raw = miss && lift ? target(gl.R32UI, W, rows) : null, rfb = raw && own(raw), mfb = raw && own(miss); // one output: the error has targets of its own
      if (miss && !lift) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, T2, miss, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); } // the error of level 0 decides
      return { rows, out, fb, buf, miss, raw, rfb, mfb };
    };
    const parts = [part(H, Math.floor(Math.log2(Math.max(W, H))) + 1)]; if (rest) parts.push(part(Math.ceil(rest / W)));
    let level = 0, row = 0, m = null;
    // The next rows of blocks, no more than TURN of them.
    const turn = () => {
      gl.useProgram(main); gl.uniform1i(U.src, 0); gl.uniform1i(U.lut, 1); gl.uniform1i(U.srgb, srgb ? 1 : 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(T2, lut); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, tex);
      gl.enable(gl.SCISSOR_TEST);
      for (let room = TURN; level < levels && room > 0;) {
        const [a, b, bw, bh, first] = dims[level], { fb, rows, rfb } = parts[level ? 1 : 0];
        const y0 = Math.floor(first / W), y1 = Math.ceil((first + bw * bh) / W), n = Math.min(y1 - y0 - row, Math.max(1, Math.floor(room / W)));
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, rows); gl.scissor(0, y0 + row, W, n);
        gl.uniform2i(U.size, a, b); gl.uniform1i(U.level, level + skip); gl.uniform4i(U.run, bw, bh, first, W);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (rfb) { gl.bindFramebuffer(gl.FRAMEBUFFER, rfb); gl.uniform1i(U.second, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.uniform1i(U.second, 0); } // the same rows once more, for their error
        room -= n * W; row += n;
        if (y0 + row === y1) { level++; row = 0; }
      }
      gl.disable(gl.SCISSOR_TEST);
      if (level === levels) {
        for (const { fb, buf, rows } of parts) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.readBuffer(gl.COLOR_ATTACHMENT0);
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, W * rows * 16, gl.STATIC_COPY); gl.readPixels(0, 0, W, rows, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0);
        }
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        const { raw, mfb } = parts[0];
        if (raw) { gl.bindFramebuffer(gl.FRAMEBUFFER, mfb); gl.viewport(0, 0, W, H); gl.useProgram(lift); gl.uniform1i(uni(lift, 'raw'), 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, raw); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        m = mean(parts[0].miss, W, H, threshold); drop();
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    const drop = () => { for (const { fb, out, miss, raw, rfb, mfb } of parts) { gl.deleteFramebuffer(fb); gl.deleteTexture(out); if (miss) gl.deleteTexture(miss); if (raw) { gl.deleteTexture(raw); gl.deleteFramebuffer(rfb); gl.deleteFramebuffer(mfb); } } };
    const free = () => { for (const { buf } of parts) gl.deleteBuffer(buf); };
    const blocks = l => { gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, parts[l ? 1 : 0].buf); return dims[l][4] * 16; }; // where a level is
    turn();
    const put = t => {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      for (let l = 0; l < levels; l++) { const [a, b, bw, bh] = dims[l], at = blocks(l); gl.compressedTexImage2D(T2, l, srgb ? FORM_S : FORM, a, b, 0, bw * bh * 16, at); }
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
      if (t === tex) for (let l = levels; l < whole; l++) gl.texImage2D(T2, l, gl.RGBA8, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    };
    const place = ([t, x, y, to]) => {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, t);
      for (let l = 0; l < levels; l++) { const [a, b, bw, bh] = dims[l], at = blocks(l); gl.compressedTexSubImage2D(T2, to ? to[l] : l, x >> l, y >> l, a, b, srgb ? FORM_S : FORM, bw * bh * 16, at); }
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
    };
    const bytesOf = () => {
      const all = parts.map(({ buf, rows }) => { const d = new Uint8Array(W * rows * 16); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d); return d; });
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      return dims.map(([width, height, bw, bh, first], l) => ({ width, height, data: all[l ? 1 : 0].subarray(first * 16, (first + bw * bh) * 16) }));
    };
    const layer = () => {
      const T = gl.TEXTURE_2D_ARRAY;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, into[0]);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      for (let l = 0; l < levels; l++) { const [a, b, bw, bh] = dims[l], at = blocks(l); gl.compressedTexSubImage3D(T, l, 0, 0, into[1], a, b, 1, srgb ? FORM_S : FORM, bw * bh * 16, at); }
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.bindTexture(T, null);
    };
    // The card decodes the new blocks beside the picture. The answer is read later, so no frame waits for it.
    let probe = null;
    const compare = () => {
      const t = gl.createTexture(); put(t); near(); gl.texParameteri(T2, gl.TEXTURE_MAX_LEVEL, levels - 1);
      state(); check ||= program(CHECK); gl.useProgram(check); gl.uniform1i(uni(check, 'src'), 0); gl.uniform1i(uni(check, 'dec'), 1); gl.uniform2i(uni(check, 'size'), w, h); gl.uniform1i(uni(check, 'level'), skip);
      gl.activeTexture(gl.TEXTURE2); const r = target(gl.R16F, 64, 64, 7), f = gl.createFramebuffer();
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(T2, t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, tex);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, r, 0); gl.viewport(0, 0, 64, 64); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteFramebuffer(f);
      const e = mean(r, 64, 64); gl.deleteTexture(r); gl.deleteTexture(t); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return e;
    };
    return {
      bytes,
      // For prove(): does the card decode these blocks to the picture? Asked with a query, so the page never waits for the card.
      proof() {
        while (!m) { state(); turn(); }
        const t = gl.createTexture(), q = gl.createQuery(), f = gl.createFramebuffer(); put(t); near(); state();
        gl.activeTexture(gl.TEXTURE2); const r = target(gl.RGBA8, w, h);
        gl.useProgram(proof); gl.uniform1i(uni(proof, 'src'), 0); gl.uniform1i(uni(proof, 'dec'), 1);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(T2, t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, tex);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, r, 0); gl.viewport(0, 0, w, h);
        gl.beginQuery(gl.ANY_SAMPLES_PASSED, q); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.endQuery(gl.ANY_SAMPLES_PASSED);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(r); gl.deleteTexture(t); gl.flush();
        return { done: () => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE), wrong() { const far = gl.getQueryParameter(q, gl.QUERY_RESULT); gl.deleteQuery(q); return !!far; } };
      },
      done() {
        if (!m) { state(); turn(); clean(); return false; }
        if (!m.done()) return false;
        if (trusted) return true;
        if (probe) return probe.done();
        if (!check || !parallel || gl.getProgramParameter(check, parallel.COMPLETION_STATUS_KHR)) { probe = compare(); clean(); }
        return false;
      },
      // true: the texture now holds blocks. false: it kept its picture.
      finish(limit = LIMIT) {
        while (!m && limit === Infinity) { state(); turn(); }
        if (!m) { drop(); free(); this.error = 1; return false; } // given up half way: the picture has changed
        if (limit < 0) { m.drop(); probe?.drop(); free(); this.error = 1; return false; } // stale upload, no readback
        const blind = limit === Infinity && trusted;
        let error, ok;
        if (m.accepted && test && verified && trusted && limit === threshold) {
          ok = !!m.accepted();
          // Array sheets only need the decision. They have no per-layer score history.
          if (into && into !== 'new') m.drop();
          else this.log = entry => { m.log(entry); m.drop(); };
        } else {
          error = blind ? 0 : m.value(); ok = error <= limit;
          if (blind) m.drop();
        }
        if (ok && !trusted) {
          const e = (probe ||= compare()).value(); probe = null;
          trusted = e < Math.min(limit, 1) * 8 + 1e-3; this.check = e;
          if (!trusted) { free(); throw new Error('texture encoder: this card reads the blocks differently (' + e.toExponential(1) + ')'); }
        }
        probe?.drop(); // not needed: the picture stays, or another texture has answered meanwhile
        if (ok && into === 'new' && !(this.tex = gl.createTexture())) ok = false;
        if (ok) into === 'bytes' ? this.levels = bytesOf() : into === 'new' ? put(this.tex) : !into ? put(tex) : into.length > 2 ? place(into) : layer();
        free(); this.error = error;
        return ok;
      },
    };
  }
  // The UHD 770 gives wrong blocks at first: whole fields of a block are missing (the decoded picture is off by .03 where the encoder's own
  // error says .00004), and right ones later, 77 encodes in 40 s. Alone that lasts 2 s from the first draw of this shader. In the game it
  // lasts as long as the street's shaders are being built, 44 s of a first visit and 35 s of a later one, and waiting before the first
  // draw changes nothing. The check in finish() saw the first texture, stopped the packer for the visit, and that chip never held a
  // packed texture. So a small picture is encoded and decoded until it comes out right, for at most WARM ms (five minutes: a slower
  // computer builds its shaders for longer), whenever somebody asks whether the encoder is ready. A query gives the answer: reading a
  // number back made the page wait 1.4 to 1.9 s for the busy card, three times in a first visit. After that the first texture of the game
  // is checked as before, and a card that never gets it right is turned down as before.
  let trial = null, asked = null, pic = null, next = 0, until = 0, fails = 0;
  function prove() {
    const t = performance.now();
    if (t < next) return false;
    try {
      if (!pic) {
        const d = new Uint8Array(64 * 64 * 4); // soft waves in every channel: both kinds of block, and no pixel far from the picture when the blocks are right
        for (let y = 0, i = 0; y < 64; y++) for (let x = 0; x < 64; x++) { d[i++] = 128 + 90 * Math.sin(x / 9); d[i++] = 128 + 90 * Math.cos(y / 7); d[i++] = 128 + 60 * Math.sin((x + y) / 13); d[i++] = 255; }
        pic = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, pic);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.texImage2D(T2, 0, gl.RGBA8, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); near(); until = t + patience;
      }
      if (!trial) { trial = encode(pic, 64, 64, 1, false, 'bytes'); asked = trial.proof(); }
      else if (asked.done()) {
        const wrong = asked.wrong(); trial.finish(-1); trial = null;
        if (!wrong || t > until) warm = true; else next = t + Math.min(2000, 200 * 1.3 ** fails++);
      }
      if (!warm && trial) next = t + 30;
    } catch (e) { warm = true; console.warn(e.message); } // no picture, no shader: the first texture reports it as before
    if (warm) { gl.deleteTexture(pic); pic = trial = null; }
    clean();
    return warm;
  }
  return { encode, ready: whole, twice: !!lift, get late() { return !warm && fails > 0; }, name: bptc ? 'bc7-rgba' : 'astc-4x4', format: srgb => srgb ? FORM_S : FORM };
}

// Follows three's uploads (globalThis.__koopTexUp, filled by the build patch) and packs each texture once it has been left
// alone for a while. A canvas that is drawn again goes back to its full form by itself, and is packed again after a longer rest.
export function start(renderer, uploads, { limit = LIMIT, rest = 1500, now = () => performance.now(), bc7 = false } = {}) {
  const gl = renderer.getContext(), T2 = gl.TEXTURE_2D, clean = () => {
    // Live road sign cells can be encoded during a reflection or the HDR scene.
    // resetState also forgets the current framebuffer, face and mip.
    const target = renderer.getRenderTarget(), face = renderer.getActiveCubeFace?.(), level = renderer.getActiveMipmapLevel?.();
    renderer.resetState();
    // resetState writes zeros to GL but empties three's cache. Restore the same unpack defaults as at boot
    // so the next partial upload does not need five synchronous getParameter calls.
    const state = renderer.state;
    if (state?.pixelStorei) {
      state.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      state.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      state.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
      state.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0);
      state.pixelStorei(gl.UNPACK_SKIP_IMAGES, 0);
    }
    renderer.setRenderTarget(target, face, level);
  };
  // A long drive can replace thousands of pictures. Keep the last 7 to 8 pages of exact
  // PSNR samples plus lifetime counters. Only reading stats.list brings samples to the CPU,
  // in pages of 256 floats instead of a GPU round trip for every texture while driving.
  const list = [], pages = [], write = gl.COPY_WRITE_BUFFER;
  function scores(pb, entry) {
    let page = pages.at(-1);
    if (!page || page.rows.length === 256) {
      if (pages.length === 8) {
        // A previous inspection or a score without a buffer can offset these rows
        // from the list's 256-entry batches. Drop any remainder with its buffer.
        const oldest = pages.shift(), last = list.indexOf(oldest.rows.at(-1));
        if (last >= 0) list.splice(0, last + 1);
        gl.deleteBuffer(oldest.buf);
      }
      pages.push(page = { buf: gl.createBuffer(), rows: [] });
      gl.bindBuffer(write, page.buf); gl.bufferData(write, 1024, gl.STREAM_COPY);
    } else gl.bindBuffer(write, page.buf);
    gl.bindBuffer(gl.COPY_READ_BUFFER, pb);
    gl.copyBufferSubData(gl.COPY_READ_BUFFER, write, 0, page.rows.length * 4, 4);
    gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.bindBuffer(write, null);
    page.rows.push(entry);
  }
  const db = error => +(-10 * Math.log10(error + 1e-9)).toFixed(1);
  function record(t, w, h, e, ok) {
    const row = [t.name || '', w, h, e.log ? null : db(e.error), ok];
    if (list.length >= 2048) list.splice(0, 256);
    e.log?.(row);
    list.push(row);
  }
  const stats = { packed: 0, kept: 0, saved: 0, limit, rest, paused: false, get list() {
    for (const { buf, rows } of pages) {
      const values = new Float32Array(rows.length);
      gl.bindBuffer(write, buf); gl.getBufferSubData(write, 0, values); gl.bindBuffer(write, null); gl.deleteBuffer(buf);
      rows.forEach((entry, i) => { entry[3] = db(values[i] / 256); });
    }
    pages.length = 0;
    return list;
  } };
  const encoder = createEncoder(gl, { bc7, clean, scores, d3d: /Direct3D/.test(renderer.gpuName || '') }), wait = new Map(), seen = new WeakMap(), held = new WeakMap(), asked = []; let job = null, timer = 0, quick = 0, eager = 0;
  const writers = new Set();
  // A picture can leave during the rest period, while a shader compiles or while packing is paused.
  const retired = e => forget(e.target);
  function forget(t) {
    if (wait.delete(t)) t.removeEventListener?.('dispose', retired);
  }
  // A restored context gets a fresh upload queue. Reject work from its predecessor.
  const active = () => globalThis.__koopTexUp === uploads && !gl.isContextLost();
  const stop = () => {
    clearInterval(timer); clearInterval(eager);
    for (const release of writers) release();
    for (const page of pages) gl.deleteBuffer(page.buf);
    pages.length = 0;
    if (globalThis.__koopTexUp === uploads) globalThis.__koopTexUp = undefined;
    uploads.length = 0;
    for (const t of wait.keys()) forget(t);
    job = null; stats.now = null;
    for (const a of asked.splice(0)) a.done(false);
  };
  if (!encoder) { stop(); return stats; }
  // The wrong first blocks of a chip (prove()) begin with the encoder's first draw. On a later visit the shader comes from the browser's
  // cache and that draw can be on the start screen, before the street's shaders: the UHD 770 is then right 3.7 s into the page, not 39 s,
  // and the sheets of the blocks, 85 MB of its 356, find a packer that is ready. Asked four times a second until it is.
  if (encoder.twice) eager = setInterval(() => { if (!active() || encoder.ready()) clearInterval(eager); }, 250);
  const handle = t => renderer.properties.has(t) && renderer.properties.get(t).__webglTexture;
  // For pictures that are sent once and never drawn again (lib/picture-stream.js): packed at once, without the first levels.
  // Resolves to false when the texture kept its picture.
  function first() {
    for (const a of [...asked]) try {
      if (gl.isContextLost()) { asked.splice(asked.indexOf(a), 1); a.done(false); continue; }
      if (!encoder.ready()) {
        if (!encoder.late) break; // Keep polling while the shader compiles.
        asked.splice(asked.indexOf(a), 1); a.done(false); stats.kept++; continue; // the chip's blocks are still wrong: this picture stays whole, its stream does not wait
      }
      if (!a.e) { a.tex = handle(a.t); a.e = encoder.encode(a.tex, a.w, a.h, a.levels, a.t.colorSpace === 'srgb', undefined, a.skip); clean(); continue; }
      const same = handle(a.t) === a.tex;
      if (same && !a.e.done()) continue;
      const ok = a.e.finish(same ? stats.limit : -1) && same;
      clean(); asked.splice(asked.indexOf(a), 1); a.done(ok);
      if (ok) { held.set(a.tex, a.t.source?.version); stats.packed++; stats.saved += a.w * a.h * 4 * 4 / 3 - a.e.bytes; } else stats.kept++;
    } catch (e) { console.warn(e.message); stop(); try { clean(); } catch {} return; }
    if (asked.length) quick ||= setTimeout(() => { quick = 0; first(); }, 8);
  }
  stats.now = (t, skip = 0) => new Promise(done => {
    const i = uploads.findLastIndex(u => u[0] === t);
    if (i < 0) return done(false);
    const [, w, h, levels] = uploads[i];
    for (let k = uploads.length; k--;) if (uploads[k][0] === t) uploads.splice(k, 1);
    asked.push({ t, w, h, levels, skip: Math.min(skip, levels - 1), done }); first();
  });
  function step() {
    if (!uploads.length && !job && !wait.size) return;
    if (uploads.length) for (const [t, w, h, levels] of uploads.splice(0)) {
      const n = (seen.get(t) || 0) + 1; seen.set(t, n);
      if (job?.t === t) job.stale = true;
      if (n >= 6 || !handle(t)) { forget(t); continue; }
      if (!wait.has(t)) t.addEventListener?.('dispose', retired);
      wait.set(t, { t, w, h, levels, n, from: now() });
    }
    if (stats.paused || gl.isContextLost()) return;
    try {
      if (job) {
        if (handle(job.t) !== job.tex) job.stale = true;
        if (!job.stale && !job.e.done()) return;
        const { t, tex, w, h, levels, e } = job, ok = e.finish(job.stale || handle(t) !== tex ? -1 : job.limit);
        clean();
        if (!job.stale) {
          if (ok) { held.set(tex, t.source?.version); stats.packed++; stats.saved += w * h * 4 * (levels > 1 ? 4 / 3 : 1) - e.bytes; } else stats.kept++;
          record(t, w, h, e, ok);
        }
        job = null;
        return;
      }
      for (const [t, o] of wait) {
        if (o.from + stats.rest * 2 ** (o.n - 1) > now()) continue;
        if (!encoder.ready()) return;
        forget(t);
        const tex = handle(t);
        if (!tex || held.has(tex) && held.get(tex) === t.source?.version) continue; // a second renderer uploaded its own copy
        job = { ...o, tex, limit: stats.limit, e: encoder.encode(tex, o.w, o.h, o.levels, t.colorSpace === 'srgb', undefined, 0, stats.limit) };
        clean();
        break;
      }
    } catch (e) { console.warn(e.message); stop(); try { clean(); } catch {} }
  }
  // three uploads everything again after a lost context, and the encoder's own objects are gone with it: start afresh.
  gl.canvas.addEventListener?.('webglcontextlost', () => {
    stop();
    gl.canvas.addEventListener('webglcontextrestored', () => { renderer.texPack = start(renderer, globalThis.__koopTexUp = [], { limit: stats.limit, rest, now, bc7 }); }, { once: true });
  }, { once: true });
  // Sheets of equal size as the layers of one packed array texture (app-ext/block-draw.js).
  stats.array = (size, depth, srgb) => {
    if (!active() || !encoder.ready()) return null;
    const T = gl.TEXTURE_2D_ARRAY, levels = Math.log2(size) + 1, tex = gl.createTexture();
    if (!tex) return null;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, tex); gl.texStorage3D(T, levels, encoder.format(srgb), size, size, depth); clean();
    return {
      tex,
      // Starts one sheet. Ask finish() once done() is true: false when the sheet would lose too much.
      put(t, layer) {
        renderer.initTexture(t);
        const old = handle(t), e = encoder.encode(old, size, size, levels, srgb, [tex, layer], 0, stats.limit);
        clean();
        // done() may encode more rows. A departing block can dispose its
        // texture between turns, or after the last poll but before the copy.
        return {
          get stale() { return !current(t, old); },
          done() { return this.stale || e.done(); },
          finish() { const ok = e.finish(this.stale ? -1 : stats.limit); clean(); return ok; },
        };
      },
    };
  };
  // A finished texture of fixed storage (a DataTexture filled in parts, an array) gets a packed one in its place.
  const current = (t, old) => active() && handle(t) === old;
  const settled = async (e, t, old) => { while (current(t, old) && !e.done()) await new Promise(f => setTimeout(f, 30)); };
  const usable = async t => { while (active() && !encoder.ready()) await new Promise(f => setTimeout(f, 200)); return active() && handle(t); };
  const adopt = (t, target, tex) => {
    const old = handle(t);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(target, tex);
    if (!renderer.properties.__koopSampler?.(target, t)) {
      // Unknown upload or settings changed since then: copy from the original.
      const keys = [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER], more = gl.getExtension('EXT_texture_filter_anisotropic');
      if (more) keys.push(more.TEXTURE_MAX_ANISOTROPY_EXT);
      gl.bindTexture(target, old); const is = keys.map(k => gl.getTexParameter(target, k));
      gl.bindTexture(target, tex); keys.forEach((k, i) => gl.texParameterf(target, k, is[i]));
    }
    renderer.properties.get(t).__webglTexture = tex; gl.deleteTexture(old); clean();
  };
  stats.sheet = async (t, before) => {
    const old = await usable(t); if (!old || !current(t, old)) return false;
    const { width: w, height: h } = t.image, e = encoder.encode(old, w, h, Math.floor(Math.log2(Math.max(w, h))) + 1, t.colorSpace === 'srgb', 'new', 0, stats.limit); clean();
    await settled(e, t, old);
    if (gl.isContextLost()) return false;
    if (!current(t, old)) { e.finish(-1); clean(); return false; }
    const passed = e.finish(stats.limit);
    let ok = false;
    try {
      // A live sheet also needs a working cell writer before the original can go.
      if (!passed || before?.(old, e.tex) === false || !current(t, old)) return false;
      adopt(t, T2, e.tex); ok = true;
      stats.packed++; stats.saved += w * h * 4 * 4 / 3 - e.bytes;
      return true;
    } finally {
      if (!ok) { if (e.tex) gl.deleteTexture(e.tex); stats.kept++; clean(); }
      record(t, w, h, e, ok);
    }
  };
  // Allocate the complete chain once. Copies keep the source colour encoding, including sRGB.
  const staging = (tex, w, h, srgb) => {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, tex);
    gl.texStorage2D(T2, Math.floor(Math.log2(Math.max(w, h))) + 1, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h);
    gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST);
  };
  // The layers of an array texture, all or none.
  stats.stack = async t => {
    const T = gl.TEXTURE_2D_ARRAY, old = await usable(t), { width: size, height, depth } = t.image, srgb = t.colorSpace === 'srgb';
    if (!old || !current(t, old) || size !== height || !Number.isInteger(Math.log2(size))) return false;
    const levels = Math.log2(size) + 1, all = [], room = stats.array(size, depth, srgb);
    if (!room) return false;
    const one = gl.createTexture(), f = gl.createFramebuffer();
    let ok = true, adopted = false;
    try {
      if (!one || !f) return false;
      staging(one, size, size, srgb);
      for (let i = 0; i < depth && ok; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, old, 0, i); gl.readBuffer(gl.COLOR_ATTACHMENT0);
        if (!i && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return false;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, one);
        gl.copyTexSubImage2D(T2, 0, 0, 0, 0, 0, size, size); gl.generateMipmap(T2); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        const e = encoder.encode(one, size, size, levels, srgb, [room.tex, i]); clean();
        await settled(e, t, old);
        if (gl.isContextLost()) return false;
        if (!current(t, old)) { e.finish(-1); return false; }
        ok = e.finish(stats.limit); clean(); all.push(-10 * Math.log10(e.error + 1e-9) | 0);
      }
      list.push(['stack ' + all, size, size, Math.min(...all), ok]);
      if (!ok) { stats.kept++; return false; }
      adopt(t, T, room.tex); adopted = true;
      stats.packed++; stats.saved += size * size * 4 * depth;
      return true;
    } finally {
      gl.deleteFramebuffer(f); gl.deleteTexture(one);
      if (!adopted) { gl.deleteTexture(room.tex); if (!gl.isContextLost()) clean(); }
    }
  };
  // A sheet of equal cells that are drawn again one by one (road names). Resolves to a function that writes a cell into the packed
  // sheet, or null. The levels where a cell is smaller than a block come from a small copy of the whole sheet.
  stats.cells = async (t, cw, ch) => {
    const { width: w, height: h } = t.image, srgb = t.colorSpace === 'srgb', own = Math.log2(Math.min(cw, ch) / 4) + 1, all = Math.log2(w) + 1;
    const from = own - 1;
    let mini, cell, f, sheet, ready = false;
    const release = () => {
      writers.delete(release);
      t.removeEventListener?.('dispose', release);
      if (f) gl.deleteFramebuffer(f);
      if (mini) gl.deleteTexture(mini);
      if (cell) gl.deleteTexture(cell);
      mini = cell = f = null;
    };
    const setup = (old, prepared) => {
      mini = gl.createTexture(); cell = gl.createTexture(); f = gl.createFramebuffer();
      if (!mini || !cell || !f) return false;
      staging(cell, cw, ch, srgb); staging(mini, w >> from, h >> from, srgb);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, old, from); gl.readBuffer(gl.COLOR_ATTACHMENT0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return false;
      gl.copyTexSubImage2D(T2, 0, 0, 0, 0, 0, w >> from, h >> from);
      // Detach the old sheet now. Every later copy reads the same level of the cell.
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, cell, from);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      sheet = prepared;
      writers.add(release); t.addEventListener?.('dispose', release);
      return true;
    };
    try { ready = await stats.sheet(t, setup); } finally { if (!ready) release(); }
    if (!ready) return null;
    const small = Array.from({ length: all - own }, (_, i) => own + i);
    return (canvas, x, y) => { // y from the lower edge, as three sends canvases
      if (!f || !current(t, sheet)) { release(); return false; }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, cell); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texSubImage2D(T2, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(T2);
      encoder.encode(cell, cw, ch, own, srgb, [sheet, x, y]).finish(Infinity);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, mini);
      gl.copyTexSubImage2D(T2, 0, x >> from, y >> from, 0, 0, cw >> from, ch >> from); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.generateMipmap(T2);
      const e = encoder.encode(mini, w >> from, h >> from, all - from, srgb, [sheet, 0, 0, small], 1); e.finish(Infinity);
      clean();
      return true;
    };
  };
  timer = setInterval(step, 60);
  stats.step = step; stats.stop = stop; stats.waiting = () => uploads.length + wait.size + (job ? 1 : 0);
  return stats;
}

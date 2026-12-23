// Block compression of finished textures on the graphics card itself (ASTC 4x4, one byte a texel instead of four).
// Phones close the page when memory runs out, and most of the game's graphics memory is pictures. The download stays as it is:
// after three has uploaded a picture and made its mip levels, a fragment shader encodes every level into 128 bit blocks,
// the blocks go through a pixel buffer (they never reach the CPU) and replace the levels of the same texture object.
// Every texture is measured first: the shader also writes how far its blocks are from the picture, and a texture that would
// lose more than LIMIT keeps its full form. The first one on a device is also decoded by the card and compared with the picture.
// three must allocate these textures with texImage2D (scripts/vite-three-lean.mjs), or their format could not change.
const FMT = 0x93B0, FMT_S = 0x93D0; // COMPRESSED_RGBA_ASTC_4x4_KHR and its sRGB form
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
const FS = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
uniform sampler2D src; uniform usampler2D lut; uniform ivec2 size; uniform int level; uniform bool srgb;
layout(location=0) out uvec4 block; layout(location=1) out vec4 miss;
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
  float w = n > 8. ? t * 4. + floor(t / 4.) : n > 4. ? t * 9. : t * 21.;
  return w > 32. ? w + 1. : w;
}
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
void main() {
  ivec2 o = ivec2(gl_FragCoord.xy) * 4;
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
      for (int j = 0; j < 3; j++) { x[j] = float(q160(a[j]).b); y[j] = float(q160(b[j]).b); }
      if (dot(x.rgb, vec3(1.)) > dot(y.rgb, vec3(1.))) { vec4 s = x; x = y; y = s; }
      float e = assign2(x, y, c);
      if (e < best) { best = e; ba = x; bb = y; bw = W; bv = V; two = c; }
      a = x; b = y; fit2(a, b, c);
    }
  }
  bits = uvec4(0u);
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
}`;
// Compares what the card decodes with the picture: only ever run once.
const CHECK = `#version 300 es
precision highp float;
uniform sampler2D src, dec; uniform ivec2 size; uniform int level;
out vec4 miss;
void main() { ivec2 at = ivec2(gl_FragCoord.xy) * size / 64; vec4 d = texelFetch(src, at, level) - texelFetch(dec, at, 0); miss = vec4(dot(d, d) / 4. * 256.); }`;

export function createEncoder(gl) {
  if (!gl.getExtension('WEBGL_compressed_texture_astc') || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  const program = fs => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
    gl.linkProgram(p); return p;
  };
  const uni = (p, n) => gl.getUniformLocation(p, n);
  const T2 = gl.TEXTURE_2D, near = () => { gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, gl.NEAREST); };
  const main = program(FS), parallel = gl.getExtension('KHR_parallel_shader_compile');
  let U, lut, vao, check, trusted = false;
  const ready = () => !parallel || gl.getProgramParameter(main, parallel.COMPLETION_STATUS_KHR);
  const setup = () => {
    if (U) return;
    if (!gl.getProgramParameter(main, gl.LINK_STATUS)) throw new Error('texture encoder: ' + gl.getAttachedShaders(main).map(s => gl.getShaderInfoLog(s)).join(' '));
    U = Object.fromEntries(['src', 'lut', 'size', 'level', 'srgb'].map(n => [n, uni(main, n)]));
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
  const mean = (tex, w, h) => {
    const top = Math.floor(Math.log2(Math.max(w, h)));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, tex);
    if (top) { gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST); gl.generateMipmap(T2); }
    const fb = gl.createFramebuffer(), pb = gl.createBuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, tex, top);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.bufferData(gl.PIXEL_PACK_BUFFER, 16, gl.STREAM_READ);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteFramebuffer(fb);
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    return {
      done: () => gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.SIGNALED,
      drop() { gl.deleteBuffer(pb); gl.deleteSync(sync); },
      value() { const f = new Float32Array(4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, f); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(pb); gl.deleteSync(sync); return f[0] / 256; },
    };
  };
  // Encodes every level of a finished texture. Returns { done, finish }: call finish(limit) once done() is true.
  // into: [array texture, layer] takes the blocks there and leaves the texture itself as it is.
  // or [texture, x, y]: takes them there at that place, for as many levels as the place is a whole number of blocks.
  // or 'new': puts them into a texture of their own, for a texture whose storage cannot change.
  // skip: so many of the finest levels are left out, and the texture gets the size of the next one.
  function encode(tex, w, h, levels, srgb, into, skip = 0) {
    setup(); state();
    const dims = []; let bytes = 0;
    const whole = levels; w = Math.max(1, w >> skip); h = Math.max(1, h >> skip); levels -= skip;
    for (let l = 0; l < levels; l++) { const a = Math.max(1, w >> l), b = Math.max(1, h >> l), bw = a + 3 >> 2, bh = b + 3 >> 2; dims.push([a, b, bw, bh, bytes]); bytes += bw * bh * 16; }
    const buf = gl.createBuffer(), fb = gl.createFramebuffer(), [, , W, H] = dims[0], made = [];
    gl.activeTexture(gl.TEXTURE2);
    const out = target(gl.RGBA32UI, W, H), miss = target(gl.R16F, W, H, Math.floor(Math.log2(Math.max(W, H))) + 1); made.push(out, miss);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, out, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, T2, miss, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.useProgram(main); gl.uniform1i(U.src, 0); gl.uniform1i(U.lut, 1); gl.uniform1i(U.srgb, srgb ? 1 : 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(T2, lut); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, tex);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STATIC_COPY);
    for (let l = 0; l < levels; l++) {
      const [a, b, bw, bh, at] = dims[l];
      if (l === 1) gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]); // the error of level 0 decides
      gl.viewport(0, 0, bw, bh); gl.uniform2i(U.size, a, b); gl.uniform1i(U.level, l + skip);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, bw, bh, gl.RGBA_INTEGER, gl.UNSIGNED_INT, at);
    }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb);
    const m = mean(miss, W, H);
    for (const t of made) gl.deleteTexture(t);
    const put = t => {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, t); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, buf);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      for (let l = 0; l < levels; l++) { const [a, b, bw, bh, at] = dims[l]; gl.compressedTexImage2D(T2, l, srgb ? FMT_S : FMT, a, b, 0, bw * bh * 16, at); }
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
      if (t === tex) for (let l = levels; l < whole; l++) gl.texImage2D(T2, l, gl.RGBA8, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    };
    const place = ([t, x, y, to]) => {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, t); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, buf);
      for (let l = 0; l < levels; l++) { const [a, b, bw, bh, at] = dims[l]; gl.compressedTexSubImage2D(T2, to ? to[l] : l, x >> l, y >> l, a, b, srgb ? FMT_S : FMT, bw * bh * 16, at); }
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
    };
    const layer = () => {
      const T = gl.TEXTURE_2D_ARRAY;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, into[0]); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, buf);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      for (let l = 0; l < levels; l++) { const [a, b, bw, bh, at] = dims[l]; gl.compressedTexSubImage3D(T, l, 0, 0, into[1], a, b, 1, srgb ? FMT_S : FMT, bw * bh * 16, at); }
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.bindTexture(T, null);
    };
    return {
      bytes, done: m.done,
      // true: the texture now holds blocks. false: it kept its picture.
      finish(limit = LIMIT) {
        const blind = limit === Infinity && trusted, error = blind ? 0 : m.value(); let ok = error <= limit; // blind: this frame does not wait for the card
        if (blind) m.drop();
        if (ok && !trusted) {
          const t = gl.createTexture(); put(t); near(); gl.texParameteri(T2, gl.TEXTURE_MAX_LEVEL, levels - 1);
          state(); check ||= program(CHECK); gl.useProgram(check); gl.uniform1i(uni(check, 'src'), 0); gl.uniform1i(uni(check, 'dec'), 1); gl.uniform2i(uni(check, 'size'), w, h); gl.uniform1i(uni(check, 'level'), skip);
          gl.activeTexture(gl.TEXTURE2); const r = target(gl.R16F, 64, 64, 7), f = gl.createFramebuffer();
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(T2, t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, tex);
          gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, r, 0); gl.viewport(0, 0, 64, 64); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteFramebuffer(f);
          const e = mean(r, 64, 64).value(); gl.deleteTexture(r); gl.deleteTexture(t); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          trusted = e < Math.min(limit, 1) * 8 + 1e-3; this.check = e;
          if (!trusted) { gl.deleteBuffer(buf); throw new Error('texture encoder: this card reads the blocks differently (' + e.toExponential(1) + ')'); }
        }
        if (ok) into === 'new' ? put(this.tex = gl.createTexture()) : !into ? put(tex) : into.length > 2 ? place(into) : layer();
        gl.deleteBuffer(buf); this.error = error;
        return ok;
      },
    };
  }
  return { encode, ready };
}

// Follows three's uploads (globalThis.__koopTexUp, filled by the build patch) and packs each texture once it has been left
// alone for a while. A canvas that is drawn again goes back to its full form by itself, and is packed again after a longer rest.
export function start(renderer, uploads, { limit = LIMIT, rest = 1500, now = () => performance.now() } = {}) {
  const gl = renderer.getContext(), T2 = gl.TEXTURE_2D, stats = { packed: 0, kept: 0, saved: 0, list: [], limit, rest, paused: false };
  const encoder = createEncoder(gl), wait = new Map(), seen = new WeakMap(), held = new WeakMap(), asked = []; let job = null, timer = 0, quick = 0;
  const stop = () => { clearInterval(timer); globalThis.__koopTexUp = undefined; wait.clear(); job = null; stats.now = null; for (const a of asked.splice(0)) a.done(false); };
  if (!encoder) { stop(); return stats; }
  const handle = t => renderer.properties.has(t) && renderer.properties.get(t).__webglTexture;
  const clean = () => { renderer.resetState(); renderer.setRenderTarget(renderer.getRenderTarget()); };
  // For pictures that are sent once and never drawn again (lib/picture-stream.js): packed at once, without the first levels.
  // Resolves to false when the texture kept its picture.
  function first() {
    for (const a of [...asked]) try {
      if (gl.isContextLost()) { asked.splice(asked.indexOf(a), 1); a.done(false); continue; }
      if (!encoder.ready()) return;
      if (!a.e) { a.tex = handle(a.t); a.e = encoder.encode(a.tex, a.w, a.h, a.levels, a.t.colorSpace === 'srgb', undefined, a.skip); clean(); continue; }
      if (!a.e.done()) continue;
      const same = handle(a.t) === a.tex, ok = a.e.finish(same ? stats.limit : -1) && same;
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
    for (const [t, w, h, levels] of uploads.splice(0)) {
      const n = (seen.get(t) || 0) + 1; seen.set(t, n);
      if (job?.t === t) job.stale = true;
      if (n < 6) wait.set(t, { t, w, h, levels, n, from: now() }); else wait.delete(t);
    }
    if (stats.paused || gl.isContextLost() || !encoder.ready()) return;
    try {
      if (job) {
        if (!job.e.done()) return;
        const { t, tex, w, h, levels, e } = job, ok = e.finish(job.stale || handle(t) !== tex ? -1 : stats.limit);
        clean();
        if (!job.stale) {
          if (ok) { held.set(tex, t.source?.version); stats.packed++; stats.saved += w * h * 4 * (levels > 1 ? 4 / 3 : 1) - e.bytes; } else stats.kept++;
          stats.list.push([t.name || '', w, h, +(-10 * Math.log10(e.error + 1e-9)).toFixed(1), ok]);
        }
        job = null;
        return;
      }
      for (const [t, o] of wait) {
        if (o.from + stats.rest * 2 ** (o.n - 1) > now()) continue;
        wait.delete(t);
        const tex = handle(t);
        if (!tex || held.has(tex) && held.get(tex) === t.source?.version) continue; // a second renderer uploaded its own copy
        job = { ...o, tex, e: encoder.encode(tex, o.w, o.h, o.levels, t.colorSpace === 'srgb') };
        clean();
        break;
      }
    } catch (e) { console.warn(e.message); stop(); try { clean(); } catch {} }
  }
  // three uploads everything again after a lost context, and the encoder's own objects are gone with it: start afresh.
  gl.canvas.addEventListener?.('webglcontextlost', () => {
    stop();
    gl.canvas.addEventListener('webglcontextrestored', () => { renderer.texPack = start(renderer, globalThis.__koopTexUp = [], { limit: stats.limit, rest, now }); }, { once: true });
  }, { once: true });
  // Sheets of equal size as the layers of one packed array texture (app-ext/block-draw.js).
  stats.array = (size, depth, srgb) => {
    if (gl.isContextLost() || !encoder.ready() || globalThis.__koopTexUp === undefined) return null;
    const T = gl.TEXTURE_2D_ARRAY, levels = Math.log2(size) + 1, tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, tex); gl.texStorage3D(T, levels, srgb ? FMT_S : FMT, size, size, depth); clean();
    return {
      tex,
      // Starts one sheet. Ask finish() once done() is true: false when the sheet would lose too much.
      put(t, layer) { renderer.initTexture(t); const e = encoder.encode(handle(t), size, size, levels, srgb, [tex, layer]); clean(); return { done: e.done, finish() { const ok = e.finish(stats.limit); clean(); return ok; } }; },
    };
  };
  // A finished texture of fixed storage (a DataTexture filled in parts, an array) gets a packed one in its place.
  const settled = async e => { while (!gl.isContextLost() && !e.done()) await new Promise(f => setTimeout(f, 30)); };
  const usable = async t => { while (!gl.isContextLost() && !encoder.ready()) await new Promise(f => setTimeout(f, 200)); return !gl.isContextLost() && globalThis.__koopTexUp !== undefined && handle(t); };
  const adopt = (t, target, tex) => {
    const old = handle(t), keys = [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER], more = gl.getExtension('EXT_texture_filter_anisotropic');
    if (more) keys.push(more.TEXTURE_MAX_ANISOTROPY_EXT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(target, old); const is = keys.map(k => gl.getTexParameter(target, k));
    gl.bindTexture(target, tex); keys.forEach((k, i) => gl.texParameterf(target, k, is[i]));
    renderer.properties.get(t).__webglTexture = tex; gl.deleteTexture(old); clean();
  };
  stats.sheet = async (t, before) => {
    const old = await usable(t); if (!old) return false;
    const { width: w, height: h } = t.image, e = encoder.encode(old, w, h, Math.floor(Math.log2(Math.max(w, h))) + 1, t.colorSpace === 'srgb', 'new'); clean();
    await settled(e);
    if (gl.isContextLost() || handle(t) !== old) return false;
    const ok = e.finish(stats.limit); stats.list.push([t.name || '', w, h, +(-10 * Math.log10(e.error + 1e-9)).toFixed(1), ok]);
    if (ok) { before?.(old); adopt(t, T2, e.tex); stats.packed++; stats.saved += w * h * 4 * 4 / 3 - e.bytes; } else { stats.kept++; clean(); }
    return ok;
  };
  // The layers of an array texture, all or none.
  stats.stack = async t => {
    const T = gl.TEXTURE_2D_ARRAY, old = await usable(t), { width: size, height, depth } = t.image, srgb = t.colorSpace === 'srgb';
    if (!old || size !== height || !Number.isInteger(Math.log2(size))) return false;
    const levels = Math.log2(size) + 1, all = [], one = gl.createTexture(), f = gl.createFramebuffer(), room = stats.array(size, depth, srgb);
    if (!room) return false;
    let ok = true;
    for (let i = 0; i < depth && ok; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, old, 0, i); gl.readBuffer(gl.COLOR_ATTACHMENT0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, one); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST);
      gl.copyTexImage2D(T2, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, 0, 0, size, size, 0); gl.generateMipmap(T2); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      const e = encoder.encode(one, size, size, levels, srgb, [room.tex, i]); clean();
      await settled(e);
      if (gl.isContextLost() || handle(t) !== old) return false;
      ok = e.finish(stats.limit); clean(); all.push(-10 * Math.log10(e.error + 1e-9) | 0);
    }
    gl.deleteTexture(one); gl.deleteFramebuffer(f);
    stats.list.push(['stack ' + all, size, size, Math.min(...all), ok]);
    if (ok) { adopt(t, T, room.tex); stats.packed++; stats.saved += size * size * 4 * depth; } else { gl.deleteTexture(room.tex); stats.kept++; clean(); }
    return ok;
  };
  // A sheet of equal cells that are drawn again one by one (road names). Resolves to a function that writes a cell into the packed
  // sheet, or null. The levels where a cell is smaller than a block come from a small copy of the whole sheet.
  stats.cells = async (t, cw, ch) => {
    const { width: w, height: h } = t.image, srgb = t.colorSpace === 'srgb', own = Math.log2(Math.min(cw, ch) / 4) + 1, all = Math.log2(w) + 1;
    const mini = gl.createTexture(), cell = gl.createTexture(), f = gl.createFramebuffer(), fmt = srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, from = own - 1;
    const read = (tex, l) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, tex, l); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.activeTexture(gl.TEXTURE0); };
    const mips = tex => { gl.bindTexture(T2, tex); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST); gl.generateMipmap(T2); };
    if (!await stats.sheet(t, old => { read(old, from); gl.bindTexture(T2, mini); gl.copyTexImage2D(T2, 0, fmt, 0, 0, w >> from, h >> from, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); })) return null;
    const sheet = handle(t), small = Array.from({ length: all - own }, (_, i) => own + i);
    return (canvas, x, y) => { // y from the lower edge, as three sends canvases
      if (gl.isContextLost() || handle(t) !== sheet || globalThis.__koopTexUp === undefined) return false;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, cell); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(T2, 0, fmt, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); mips(cell);
      encoder.encode(cell, cw, ch, own, srgb, [sheet, x, y]).finish(Infinity);
      read(cell, from); gl.bindTexture(T2, mini); gl.copyTexSubImage2D(T2, 0, x >> from, y >> from, 0, 0, cw >> from, ch >> from); gl.bindFramebuffer(gl.FRAMEBUFFER, null); mips(mini);
      const e = encoder.encode(mini, w >> from, h >> from, all - from, srgb, [sheet, 0, 0, small], 1); e.finish(Infinity);
      clean();
      return true;
    };
  };
  timer = setInterval(step, 60);
  stats.step = step; stats.stop = stop; stats.waiting = () => uploads.length + wait.size + (job ? 1 : 0);
  return stats;
}

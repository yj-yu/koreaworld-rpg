// Block compression of finished pictures on the graphics card, as lib/tex-pack.js does it for WebGL: ASTC 4x4 on phones,
// BC7 on computers, one byte a texel instead of four. Phones close the page when memory runs out, and most of the game's
// graphics memory is pictures. A computer whose chip shares its memory reads a quarter of the bytes in every picture.
// A compute shader encodes every level, the blocks are copied into a new picture, and the new one takes the place of the
// old one in every bind group. A picture that would lose more than LIMIT keeps its full form, and one that is drawn again
// goes back to it first (pictures.js).
import { LIMIT, tables } from '../../public/lib/tex-pack.js';

const PART = 65536; // blocks in one step, a picture of 1024 x 1024
const SCALE = 65536; // steps of the error sum. A block counts for .2 at most, so the sum of a whole sheet fits

// The same search as FS in lib/tex-pack.js. ASTC: 192 ends with 16 or 8 weights, 256 ends with 8, or two sets of 4 weights with 160.
// BC7: mode 6 with 16 weights, or mode 5 with two sets of 4.
const CODE = bc7 => /* wgsl */`
struct Job { size: vec2i, blocks: vec2u, base: u32, stride: u32, level: i32, srgb: u32, first: u32, count: u32 };
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var lut: texture_2d<u32>;
@group(0) @binding(2) var<uniform> job: Job;
@group(0) @binding(3) var<storage, read_write> out: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> miss: atomic<u32>;
var<private> p: array<vec4f, 16>;
var<private> W: array<i32, 16>;
var<private> V: array<i32, 16>;
var<private> bits: vec4u;
fn put(v: u32, at: u32, n: u32) {
  let k = at >> 5u; let s = at & 31u;
  bits[k] |= v << s;
  if (s + n > 32u) { bits[k + 1u] |= v >> (32u - s); }
}
fn enc(c: vec3f) -> vec3f { return mix(c * 12.92, 1.055 * pow(max(c, vec3f(1e-6)), vec3f(1. / 2.4)) - .055, step(vec3f(.0031308), c)); }
${bc7 ? `// Ends a BC7 block can hold: seven bits and a last bit that all four channels share, or seven bits with the first one repeated.
fn odd(v: vec4f) -> vec4f { return clamp(floor((v - 1.) / 2. + .5) * 2. + 1., vec4f(1.), vec4f(255.)); }
fn shared7(v: vec4f) -> vec4f {
  let e = min(floor(v / 2. + .5) * 2., vec4f(254.)); let o = odd(v);
  return select(o, e, dot(e - v, e - v) < dot(o - v, o - v));
}
fn own7(v: f32) -> f32 { let c = floor(v * 127. / 255. + .5); return c * 2. + step(64., c); }
fn weight(t: f32, n: f32) -> f32 { return floor(t * 64. / (n - 1.) + .5); }` : `fn q192(v: f32) -> vec3u { return textureLoad(lut, vec2i(i32(clamp(v + .5, 0., 255.)), 0), 0).rgb; }
fn q160(v: f32) -> vec3u { return textureLoad(lut, vec2i(i32(clamp(v + .5, 0., 255.)), 2), 0).rgb; }
fn weight(t: f32, n: f32) -> f32 {
  let w = select(select(t * 21., t * 9., n > 4.), t * 4. + floor(t / 4.), n > 8.);
  return select(w, w + 1., w > 32.);
}`}
fn assign2(a: vec4f, b: vec4f, c: i32) -> f32 {
  var k = vec4f(1., 1., 1., 0.); k[c] = 0.;
  let d = (b - a) * k; let l = dot(d, d); let D = b[c] - a[c]; var e = 0.;
  for (var i = 0; i < 16; i++) {
    var t = 0.; if (l > 0.) { t = clamp(floor(dot(p[i] - a, d) / l * 3. + .5), 0., 3.); }
    var u = 0.; if (D != 0.) { u = clamp(floor((p[i][c] - a[c]) / D * 3. + .5), 0., 3.); }
    W[i] = i32(t); V[i] = i32(u);
    var w = vec4f(weight(t, 4.)); w[c] = weight(u, 4.);
    var r = floor(mix(a, b, w / 64.) + .5) - p[i]; r.a = 0.;
    e += dot(r, r);
  }
  return e;
}
fn fit2(a: ptr<function, vec4f>, b: ptr<function, vec4f>, c: i32) {
  var aa = vec4f(0.); var ab = aa; var bb = aa; var x = aa; var y = aa;
  for (var i = 0; i < 16; i++) {
    var w = vec4f(weight(f32(W[i]), 4.)); w[c] = weight(f32(V[i]), 4.); w /= 64.;
    let v = 1. - w; aa += v * v; ab += v * w; bb += w * w; x += v * p[i]; y += w * p[i];
  }
  let D = aa * bb - ab * ab;
  for (var i = 0; i < 3; i++) { if (D[i] > 1e-3) {
    (*a)[i] = clamp((x[i] * bb[i] - y[i] * ab[i]) / D[i], 0., 255.); (*b)[i] = clamp((y[i] * aa[i] - x[i] * ab[i]) / D[i], 0., 255.);
  } }
}
fn assign(a: vec4f, b: vec4f, n: f32) -> f32 {
  let d = b - a; let l = dot(d, d); var e = 0.;
  for (var i = 0; i < 16; i++) {
    var t = 0.; if (l > 0.) { t = clamp(floor(dot(p[i] - a, d) / l * (n - 1.) + .5), 0., n - 1.); }
    W[i] = i32(t);
    let r = floor(mix(a, b, weight(t, n) / 64.) + .5) - p[i];
    e += dot(r, r);
  }
  return e;
}
fn fit(a: ptr<function, vec4f>, b: ptr<function, vec4f>, n: f32) {
  var aa = 0.; var ab = 0.; var bb = 0.; var x = vec4f(0.); var y = x;
  for (var i = 0; i < 16; i++) {
    let w = weight(f32(W[i]), n) / 64.; let v = 1. - w;
    aa += v * v; ab += v * w; bb += w * w; x += v * p[i]; y += w * p[i];
  }
  let D = aa * bb - ab * ab;
  if (D < 1e-3) { return; }
  *a = clamp((x * bb - y * ab) / D, vec4f(0.), vec4f(255.)); *b = clamp((y * aa - x * ab) / D, vec4f(0.), vec4f(255.));
}
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= job.blocks.x || id.y >= job.count) { return; }
  let at0 = vec2u(id.x, id.y + job.first); let o = vec2i(at0) * 4;
  var m = vec4f(0.); var lo = vec4f(255.); var top = 0.;
  for (var i = 0; i < 16; i++) {
    var c = textureLoad(src, min(o + vec2i(i & 3, i >> 2u), job.size - 1), job.level);
    if (job.srgb == 1u) { c = vec4f(enc(c.rgb), c.a); }
    p[i] = floor(c * 255. + .5); m += p[i]; lo = min(lo, p[i]); top = max(top, p[i].a);
  }
  m /= 16.;
  var C = mat4x4f();
  for (var i = 0; i < 16; i++) { let d = p[i] - m; C[0] += d * d.x; C[1] += d * d.y; C[2] += d * d.z; C[3] += d * d.w; }
  let dia = vec4f(C[0][0], C[1][1], C[2][2], C[3][3]);
  var k = 0; for (var i = 1; i < 4; i++) { if (dia[i] > dia[k]) { k = i; } }
  var v = C[k];
  for (var i = 0; i < 6; i++) { let s = max(max(abs(v.x), abs(v.y)), max(abs(v.z), abs(v.w))); if (s > 0.) { v = C * (v / s); } }
  let l = length(v); if (l > 0.) { v /= l; } else { v = vec4f(0.); }
  var t0 = 0.; var t1 = 0.;
  for (var i = 0; i < 16; i++) { let t = dot(p[i] - m, v); t0 = min(t0, t); t1 = max(t1, t); }
  let A = clamp(m + v * t0, vec4f(0.), vec4f(255.)); let B = clamp(m + v * t1, vec4f(0.), vec4f(255.));
  let solid = lo.a > 254.5;
  var best = 1e9; var ba = A; var bb = B; var fine = false; var bw = W; var bv = V;
${bc7 ? `  {
    var a = A; var b = B;
    for (var r = 0; r < 3; r++) {
      var x = shared7(a); var y = shared7(b);
      if (solid) { x = vec4f(odd(a).rgb, 255.); y = vec4f(odd(b).rgb, 255.); }
      let e = assign(x, y, 16.);
      if (e < best) { best = e; ba = x; bb = y; bw = W; }
      a = x; b = y; fit(&a, &b, 16.);
    }
  }` : `  for (var mode = 0; mode < 2; mode++) {
    if (mode == 0 && !solid) { continue; }
    let n = select(8., 16., mode == 0); let q = mode == 0 || !solid;
    var a = A; var b = B;
    for (var r = 0; r < 3; r++) {
      var x = floor(a + .5); var y = floor(b + .5);
      if (q) { for (var c = 0; c < 4; c++) { x[c] = f32(q192(a[c]).b); y[c] = f32(q192(b[c]).b); } }
      if (solid) { x.a = 255.; y.a = 255.; }
      if (dot(x.rgb, vec3f(1.)) > dot(y.rgb, vec3f(1.))) { let s = x; x = y; y = s; }
      let e = assign(x, y, n);
      if (e < best) { best = e; ba = x; bb = y; fine = mode == 0; bw = W; }
      a = x; b = y; fit(&a, &b, n);
    }
  }`}
  var two = -1;
  if (solid && best > 64.) { for (var c = 0; c < 3; c++) {
    let g = select(0, 1, c == 0); let h = select(2, 1, c == 2);
    var a = vec4f(255.); var b = a; var s0 = 1e9; var s1 = -1e9;
    let half2 = C[g][g] - C[h][h]; let xy = C[g][h];
    var ang = 0.; if (xy != 0. || half2 != 0.) { ang = .5 * atan2(2. * xy, half2); }
    let u = vec2f(cos(ang), sin(ang)); var lh = vec2f(255., 0.);
    for (var i = 0; i < 16; i++) { let t = dot(vec2f(p[i][g], p[i][h]) - vec2f(m[g], m[h]), u); s0 = min(s0, t); s1 = max(s1, t); lh = vec2f(min(lh.x, p[i][c]), max(lh.y, p[i][c])); }
    let e0 = clamp(vec2f(m[g], m[h]) + u * s0, vec2f(0.), vec2f(255.)); let e1 = clamp(vec2f(m[g], m[h]) + u * s1, vec2f(0.), vec2f(255.));
    a[g] = e0.x; a[h] = e0.y; b[g] = e1.x; b[h] = e1.y; a[c] = lh.x; b[c] = lh.y;
    for (var r = 0; r < 3; r++) {
      var x = vec4f(255.); var y = x;
${bc7 ? `      for (var j = 0; j < 3; j++) { x[j] = select(own7(a[j]), floor(a[j] + .5), j == c); y[j] = select(own7(b[j]), floor(b[j] + .5), j == c); }` : `      for (var j = 0; j < 3; j++) { x[j] = f32(q160(a[j]).b); y[j] = f32(q160(b[j]).b); }
      if (dot(x.rgb, vec3f(1.)) > dot(y.rgb, vec3f(1.))) { let s = x; x = y; y = s; }`}
      let e = assign2(x, y, c);
      if (e < best) { best = e; ba = x; bb = y; bw = W; bv = V; two = c; }
      a = x; b = y; fit2(&a, &b, c);
    }
  } }
  bits = vec4u(0u);
${bc7 ? `  // The first weight of a block is stored without its top bit: where it is set, the ends change places.
  if (two >= 0) { // mode 5: the separate channel travels as alpha
    let sa = ba[two]; let sb = bb[two]; let turn = bv[0] > 1;
    if (bw[0] > 1) { let t = ba; ba = bb; bb = t; for (var i = 0; i < 16; i++) { bw[i] = 3 - bw[i]; } }
    if (turn) { for (var i = 0; i < 16; i++) { bv[i] = 3 - bv[i]; } }
    put(32u, 0u, 6u); put(u32(two + 1), 6u, 2u);
    for (var j = 0; j < 3; j++) { let at = 8u + u32(j) * 14u; put(select(u32(ba[j]) >> 1u, 127u, j == two), at, 7u); put(select(u32(bb[j]) >> 1u, 127u, j == two), at + 7u, 7u); }
    put(u32(select(sa, sb, turn)), 50u, 8u); put(u32(select(sb, sa, turn)), 58u, 8u);
    put(u32(bw[0]), 66u, 1u); put(u32(bv[0]), 97u, 1u);
    for (var i = 1u; i < 16u; i++) { put(u32(bw[i]), 65u + i * 2u, 2u); put(u32(bv[i]), 96u + i * 2u, 2u); }
  } else {
    if (bw[0] > 7) { let t = ba; ba = bb; bb = t; for (var i = 0; i < 16; i++) { bw[i] = 15 - bw[i]; } }
    put(64u, 0u, 7u);
    for (var j = 0; j < 4; j++) { let at = 7u + u32(j) * 14u; put(u32(ba[j]) >> 1u, at, 7u); put(u32(bb[j]) >> 1u, at + 7u, 7u); }
    put(u32(ba.a) & 1u, 63u, 1u); put(u32(bb.a) & 1u, 64u, 1u); put(u32(bw[0]), 65u, 3u);
    for (var i = 1u; i < 16u; i++) { put(u32(bw[i]), 64u + i * 4u, 4u); }
    best *= top / 255.; // colour nobody sees does not count
  }` : `  if (two >= 0) {
    put(0x442u, 0u, 11u); put(8u, 13u, 4u); put(u32(two), 62u, 2u);
    var at = 17u; var ends = array<f32, 6>(ba.r, bb.r, ba.g, bb.g, ba.b, bb.b);
    for (var g = 0; g < 6; g += 3) {
      let a = q160(ends[g]); let b = q160(ends[g + 1]); let c = q160(ends[g + 2]);
      let q = textureLoad(lut, vec2i(i32(a.r + 5u * b.r + 25u * c.r), 3), 0).r;
      put(a.g, at, 5u); put(q & 7u, at + 5u, 3u); put(b.g, at + 8u, 5u); put((q >> 3u) & 3u, at + 13u, 2u); put(c.g, at + 15u, 5u); put(q >> 5u, at + 20u, 2u); at += 22u;
    }
    for (var i = 0u; i < 16u; i++) { for (var j = 0u; j < 2u; j++) { put(u32(bw[i] >> j) & 1u, 127u - i * 4u - j, 1u); put(u32(bv[i] >> j) & 1u, 125u - i * 4u - j, 1u); } }
  } else {
    put(select(0x53u, 0x242u, fine), 0u, 11u);
    put(select(12u, 8u, solid), 13u, 4u);
    let N = select(8, 6, solid); var at = 17u;
    var ends = array<f32, 8>(ba.r, bb.r, ba.g, bb.g, ba.b, bb.b, ba.a, bb.a);
    if (solid && !fine) { for (var i = 0; i < 6; i++) { put(u32(ends[i]), at, 8u); at += 8u; } }
    else { for (var g = 0; g < N; g += 5) {
      var c: array<vec3u, 5>; var T = 0; var f = 1;
      for (var i = 0; i < 5; i++) { if (g + i < N) { c[i] = q192(ends[g + i]); } else { c[i] = vec3u(0u); } T += i32(c[i].r) * f; f *= 3; }
      let t = textureLoad(lut, vec2i(T, 1), 0).r;
      var cut = array<vec2u, 5>(vec2u(0u, 2u), vec2u(2u, 2u), vec2u(4u, 1u), vec2u(5u, 2u), vec2u(7u, 1u));
      for (var i = 0; i < 5; i++) {
        if (g + i >= N) { break; }
        put(c[i].g, at, 6u); at += 6u;
        put((t >> cut[i].x) & ((1u << cut[i].y) - 1u), at, cut[i].y); at += cut[i].y;
      }
    } }
    let wb = select(3u, 4u, fine);
    for (var i = 0u; i < 16u; i++) { for (var j = 0u; j < wb; j++) { put(u32(bw[i] >> j) & 1u, 127u - i * wb - j, 1u); } }
    best *= top / 255.;
  }`}
  out[job.base + at0.y * job.stride + at0.x] = bits;
  // The error of the finest level decides.
  if (job.level == 0) { atomicAdd(&miss, u32(min(best / (64. * 65025.), .2) * ${SCALE}. + .5)); }
}`;
// Compares what the card decodes with the picture, once on each device. Drawn, as in the game: some software cards read
// blocks only there.
const CHECK = /* wgsl */`
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var dec: texture_2d<f32>;
@group(0) @binding(2) var<storage, read_write> miss: atomic<u32>;
@vertex fn corner(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(select(-1., 3., i == 1u), select(-1., 3., i == 2u), 0., 1.); }
@fragment fn main(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let k = vec2i(vec2u(at.xy) * textureDimensions(src) / 64u); let d = textureLoad(src, k, 0) - textureLoad(dec, k, 0);
  atomicAdd(&miss, u32(dot(d, d) / 4. * ${SCALE}. + .5)); return d;
}`;

// handheld: prefer ASTC where the card has both. Computers rarely read it.
export function createEncoder(device, { handheld = true } = {}) {
  const astc = device.features.has('texture-compression-astc'), bc7 = device.features.has('texture-compression-bc') && !(handheld && astc);
  if (!astc && !bc7) return null;
  const U = GPUBufferUsage, FORM = bc7 ? 'bc7-rgba-unorm' : 'astc-4x4-unorm', lut = !bc7 && device.createTexture({ label: 'pack.tables', size: [256, 4], format: 'rgba8uint', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  if (lut) device.queue.writeTexture({ texture: lut }, tables(), { bytesPerRow: 1024 }, [256, 4]);
  const pipe = code => device.createComputePipelineAsync({ label: 'pack', layout: 'auto', compute: { module: device.createShaderModule({ label: 'pack', code }), entryPoint: 'main' } });
  const main = pipe(CODE(bc7)); main.catch(() => {});
  const group = (p, list) => device.createBindGroup({ layout: p.getBindGroupLayout(0), entries: list.map((resource, binding) => ({ binding, resource })).filter(e => e.resource) });
  const buffer = (size, usage) => device.createBuffer({ label: 'pack', size, usage });
  // Reads one number back. The frame goes on meanwhile.
  async function read(from) {
    const to = buffer(4, U.MAP_READ | U.COPY_DST), e = device.createCommandEncoder();
    e.copyBufferToBuffer(from, 0, to, 0, 4); device.queue.submit([e.finish()]);
    try { await to.mapAsync(GPUMapMode.READ); return new Uint32Array(to.getMappedRange())[0] / SCALE; } finally { to.destroy(); }
  }
  let trusted = false;
  // Encodes every level. Resolves to { texture, error }, without a texture when too much would be lost.
  // rest() is waited for between two parts, so that no picture of the game pays for a whole sheet.
  async function encode(texture, { limit = LIMIT, rest = async () => {} } = {}) {
    const { width, height, mipLevelCount, format, label } = texture, srgb = format.endsWith('-srgb'), p = await main, levels = [], old = []; let size = 0;
    for (let l = 0; l < mipLevelCount; l++) {
      const a = Math.max(1, width >> l), b = Math.max(1, height >> l), w = a + 3 >> 2, h = b + 3 >> 2, stride = w + 15 & ~15;
      levels.push({ a, b, w, h, stride, at: size }); size += stride * h * 16;
    }
    const make = (n, u) => { const x = buffer(n, u); old.push(x); return x; };
    try {
      const out = make(size, U.STORAGE | U.COPY_SRC), miss = make(4, U.STORAGE | U.COPY_SRC), view = texture.createView();
      let left = PART, encoder = device.createCommandEncoder();
      const send = () => { device.queue.submit([encoder.finish()]); encoder = device.createCommandEncoder(); left = PART; };
      for (const [level, { a, b, w, h, stride, at }] of levels.entries()) for (let first = 0; first < h;) {
        const count = Math.min(h - first, Math.max(8, Math.floor(PART / w) & ~7));
        if (w * count > left) { send(); await rest(); }
        const job = make(48, U.UNIFORM | U.COPY_DST);
        device.queue.writeBuffer(job, 0, new Uint32Array([a, b, w, h, at / 16, stride, level, srgb ? 1 : 0, first, count, 0, 0]));
        const pass = encoder.beginComputePass({ label: 'pack' });
        pass.setPipeline(p); pass.setBindGroup(0, group(p, [view, lut && lut.createView(), { buffer: job }, { buffer: out }, { buffer: miss }])); pass.dispatchWorkgroups(Math.ceil(w / 8), Math.ceil(count / 8)); pass.end();
        left -= w * count; first += count;
      }
      send();
      const error = await read(miss) / (levels[0].w * levels[0].h);
      if (error > limit) return { error };
      const next = device.createTexture({ label, size: [width, height], mipLevelCount, format: srgb ? FORM + '-srgb' : FORM, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
      levels.forEach(({ w, h, stride, at }, mipLevel) => encoder.copyBufferToTexture({ buffer: out, offset: at, bytesPerRow: stride * 16, rowsPerImage: h }, { texture: next, mipLevel }, [w * 4, h * 4]));
      send();
      if (!trusted) {
        const module = device.createShaderModule({ label: 'pack', code: CHECK }), sum = make(4, U.STORAGE | U.COPY_SRC);
        const c = await device.createRenderPipelineAsync({ label: 'pack', layout: 'auto', vertex: { module }, fragment: { module, targets: [{ format: 'rgba8unorm' }] } });
        const paper = device.createTexture({ label: 'pack', size: [64, 64], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT }); old.push(paper);
        const pass = encoder.beginRenderPass({ colorAttachments: [{ view: paper.createView(), loadOp: 'clear', storeOp: 'discard' }] });
        pass.setPipeline(c); pass.setBindGroup(0, group(c, [view, next.createView(), { buffer: sum }])); pass.draw(3); pass.end(); send();
        const e = await read(sum) / 4096; trusted = e < limit * 8 + 1e-3;
        if (!trusted) { next.destroy(); throw new Error(`texture encoder: this card reads the blocks differently (${e.toExponential(1)})`); }
      }
      return { error, texture: next };
    } finally { for (const x of old) x.destroy(); }
  }
  return { encode, free() { if (lut) lut.destroy(); } };
}

// Packs each picture once it has been left alone for a while, one after the other. A canvas that is drawn again is packed
// again after a longer rest, and one that keeps changing stays as it is.
export function packPictures(renderer, shares, { handheld = true, limit = LIMIT, rest = 1500, tick = 60, now = () => performance.now() } = {}) {
  const { device } = renderer.backend, encoder = createEncoder(device, { handheld }), stats = { packed: 0, kept: 0, saved: 0, list: [] };
  if (!encoder) return stats;
  const wait = new Map(), times = new WeakMap();
  let busy = false, off = false;
  shares.sent = picture => {
    const n = (times.get(picture) || 0) + 1; times.set(picture, n);
    if (n < 6) wait.set(picture, now() + rest * 2 ** (n - 1)); else wait.delete(picture);
  };
  stats.stop = () => { if (off) return; off = true; clearInterval(timer); shares.sent = null; wait.clear(); encoder.free(); stats.now = null; };
  const pause = () => new Promise(done => setTimeout(done, tick));
  async function step() {
    if (busy || off) return;
    for (const [picture, at] of wait) {
      if (at > now()) continue;
      wait.delete(picture);
      if (!picture.users || picture.packed) continue;
      const { data, version } = picture, from = data.texture, { format } = data;
      busy = true;
      try {
        const { texture, error } = await encoder.encode(from, { limit, rest: pause });
        const { width: w, height: h } = from, name = from.label;
        stats.list.push([name, w, h, +(-10 * Math.log10(error + 1e-9)).toFixed(1), !!texture]);
        // Drawn again, given back or lost while it was being packed.
        if (!texture) stats.kept++;
        else if (off || !picture.users || picture.version !== version || data.texture !== from) texture.destroy();
        else { shares.swap(renderer, picture, texture, texture.format); picture.packed = { renderer, format }; stats.packed++; stats.saved += w * h * 3 * (from.mipLevelCount > 1 ? 4 / 3 : 1); }
      } catch (e) { if (picture.users && data.texture === from) { console.warn('[webgpu]', e.message); stats.stop(); } } finally { busy = false; }
      return;
    }
  }
  // For lib/picture-stream.js, as in lib/tex-pack.js: a picture that was just sent is packed at once, without its first
  // `skip` levels. False when it would suffer from it.
  stats.now = async (map, skip = 0) => {
    const picture = shares.pictureOf(map); if (!picture || picture.packed) return !!picture;
    wait.delete(picture);
    const { data, version } = picture, whole = data.texture, { format } = data, count = whole.mipLevelCount - skip, size = l => [Math.max(1, whole.width >> l), Math.max(1, whole.height >> l)], [w, h] = size(skip);
    if (count < 1 || w % 4 || h % 4) return false;
    let from = whole;
    if (skip) {
      const U = GPUTextureUsage, e = device.createCommandEncoder();
      from = device.createTexture({ label: whole.label, size: [w, h], format: whole.format, mipLevelCount: count, usage: U.TEXTURE_BINDING | U.COPY_DST });
      for (let l = 0; l < count; l++) e.copyTextureToTexture({ texture: whole, mipLevel: l + skip }, { texture: from, mipLevel: l }, size(l + skip));
      device.queue.submit([e.finish()]);
    }
    try {
      const { texture } = await encoder.encode(from, { limit, rest: pause });
      if (!texture) return false;
      if (off || !picture.users || picture.version !== version || data.texture !== whole) { texture.destroy(); return false; }
      shares.swap(renderer, picture, texture, texture.format); picture.packed = { renderer, format }; stats.packed++;
      return true;
    } catch (e) { if (!off && picture.users) { console.warn('[webgpu]', e.message); stats.stop(); } return false; } finally { if (from !== whole) from.destroy(); }
  };
  const timer = setInterval(step, tick);
  device.lost.then(stats.stop);
  stats.waiting = () => wait.size + (busy ? 1 : 0);
  return stats;
}

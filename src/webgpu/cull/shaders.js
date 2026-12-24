// WGSL of the culling passes. Their buffers are laid out by gpu.js.
export const PYRAMID_W = 512, PYRAMID_H = 256, LEVELS = 9;
export const BLOCK = 64; // clusters per workgroup of cull.choose
export const CLUSTER_BYTES = 32, RANGE_BYTES = 8, VIEW_BYTES = 208, ARGS_BYTES = 48, DISPATCH_AT = 32;
// Bits of view.mode.
export const OCCLUDERS = 1, TEST_DEPTH = 2, KEEP_SEEN = 4, SKIP_TINY = 8, ADD_SEEN = 16;

const shared = /* wgsl */`
struct Cluster { lo: vec3f, first: u32, hi: vec3f, info: u32 }; // info: triangles * 3, bit 9 occluder, bits 10+ range
struct Range { state: u32, base: u32 };                          // state: bit 0 drawn, bit 1 casts a shadow
struct View {
  matrix: mat4x4f, planes: array<vec4f, 6>,
  near: f32, tiny: f32, big: f32, pad0: f32,
  size: vec2f, mode: u32, need: u32,
  pad1: vec4u,
};
struct Entry { cluster: u32, at: u32 };
`;

// 1. cull.choose: which clusters does this view draw? Also a running sum inside each block of 64.
export const choose = shared + /* wgsl */`
@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var<storage, read> clusters: array<Cluster>;
@group(0) @binding(2) var<storage, read> ranges: array<Range>;
@group(0) @binding(3) var<storage, read_write> seen: array<u32>;
@group(0) @binding(4) var<storage, read_write> local: array<vec4u>;  // indices, index sum before, clusters before
@group(0) @binding(5) var<storage, read_write> blocks: array<vec2u>; // index sum, clusters
@group(0) @binding(6) var<storage, read> pyramid: array<f32>;
var<workgroup> counts: array<u32, ${BLOCK}>;

fn levelStart(level: u32) -> u32 {
  var at = 0u;
  for (var l = 0u; l < level; l++) { at += (${PYRAMID_W}u >> l) * (${PYRAMID_H}u >> l); }
  return at;
}

fn visible(c: Cluster, id: u32) -> bool {
  let range = ranges[c.info >> 10u];
  if ((range.state & view.need) != view.need) { return false; }
  let occluders = (view.mode & ${OCCLUDERS}u) != 0u;
  if (occluders && (c.info & 512u) == 0u) { return false; }
  if ((view.mode & ${ADD_SEEN}u) != 0u && seen[id] != 0u) { return true; }
  for (var i = 0u; i < 6u; i++) {
    let p = view.planes[i];
    // The box corner furthest along the plane normal. A little slack covers float rounding.
    if (dot(p.xyz, select(c.lo, c.hi, p.xyz > vec3f(0))) + p.w < -.02) { return false; }
  }
  if (view.near <= 0.) { return true; } // parallel light: the frustum is all there is
  var lo = vec2f(1e9); var hi = vec2f(-1e9); var w = 1e9;
  for (var i = 0u; i < 8u; i++) {
    let corner = select(c.lo, c.hi, vec3<bool>((i & 1u) != 0u, (i & 2u) != 0u, (i & 4u) != 0u));
    let q = view.matrix * vec4f(corner, 1);
    // Reaching the near plane, the box has no finite outline on screen. Keep it.
    if (q.w <= view.near * 1.01) { return true; }
    let s = vec2f(q.x, -q.y) / q.w * .5 + .5;
    lo = min(lo, s); hi = max(hi, s); w = min(w, q.w);
  }
  lo *= view.size; hi *= view.size;
  let span = max(hi.x - lo.x, hi.y - lo.y);
  if (occluders) { return span >= view.big || (seen[id] != 0u && span >= 8.); }
  if ((view.mode & ${SKIP_TINY}u) != 0u && span < view.tiny) { return false; }
  if ((view.mode & ${TEST_DEPTH}u) == 0u) { return true; }
  // One texel wider on each side: multisampled edges can show what is behind the pixel centre.
  let grid = vec2f(${PYRAMID_W}, ${PYRAMID_H}); let top = grid - 1.;
  let a = vec2u(clamp((lo - 1.5) / view.size * grid, vec2f(0), top));
  let b = vec2u(clamp((hi + 1.5) / view.size * grid, vec2f(0), top));
  var level = 0u;
  while (level < ${LEVELS - 1}u && any((b >> vec2u(level)) - (a >> vec2u(level)) > vec2u(3))) { level++; }
  let start = levelStart(level); let wide = ${PYRAMID_W}u >> level;
  let p0 = a >> vec2u(level); let p1 = b >> vec2u(level);
  var farthest = 1e9;
  for (var y = p0.y; y <= p1.y; y++) { for (var x = p0.x; x <= p1.x; x++) { farthest = min(farthest, pyramid[start + y * wide + x]); } }
  // Depth is near / distance: larger is closer.
  return view.near / w * 1.0005 >= farthest;
}

@compute @workgroup_size(${BLOCK}) fn main(@builtin(global_invocation_id) g: vec3u, @builtin(local_invocation_index) l: u32, @builtin(workgroup_id) group: vec3u) {
  let c = clusters[g.x];
  var n = c.info & 511u;
  if (n > 0u) {
    if (!visible(c, g.x)) { n = 0u; }
    if ((view.mode & ${KEEP_SEEN}u) != 0u) { seen[g.x] = min(n, 1u); }
  }
  counts[l] = n;
  workgroupBarrier();
  var before = vec2u(0);
  for (var i = 0u; i < l; i++) { before += vec2u(counts[i], min(counts[i], 1u)); }
  local[g.x] = vec4u(n, before, 0);
  if (l == ${BLOCK - 1}u) { blocks[group.x] = before + vec2u(n, min(n, 1u)); }
}`;

// 2. cull.add: turn the block totals into start positions and write the draw arguments.
export const add = /* wgsl */`
@group(0) @binding(0) var<storage, read_write> blocks: array<vec2u>;
@group(0) @binding(1) var<storage, read_write> args: array<u32>;
@compute @workgroup_size(1) fn main() {
  var sum = vec2u(0);
  for (var i = 0u; i < arrayLength(&blocks); i++) { let n = blocks[i]; blocks[i] = sum; sum += n; }
  args[0] = sum.x; args[1] = 1u; args[2] = 0u; args[3] = 0u; args[4] = 0u;
  args[8] = sum.y; args[9] = 1u; args[10] = 1u;
}`;

// 3. cull.list: the visible clusters, in store order, with where their indices go.
export const list = shared + /* wgsl */`
@group(0) @binding(0) var<storage, read> local: array<vec4u>;
@group(0) @binding(1) var<storage, read> blocks: array<vec2u>;
@group(0) @binding(2) var<storage, read_write> entries: array<Entry>;
@compute @workgroup_size(${BLOCK}) fn main(@builtin(global_invocation_id) g: vec3u, @builtin(workgroup_id) group: vec3u) {
  let c = local[g.x]; let b = blocks[group.x];
  if (c.x > 0u) { entries[b.y + c.z] = Entry(g.x, b.x + c.y); }
}`;

// 4. cull.write: copy the indices of each listed cluster, one workgroup each.
export const write = shared + /* wgsl */`
@group(0) @binding(0) var<storage, read> entries: array<Entry>;
@group(0) @binding(1) var<storage, read> clusters: array<Cluster>;
@group(0) @binding(2) var<storage, read> ranges: array<Range>;
@group(0) @binding(3) var<storage, read> source: array<u32>;
@group(0) @binding(4) var<storage, read_write> indices: array<u32>;
@compute @workgroup_size(64) fn main(@builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) l: u32) {
  let e = entries[group.x]; let c = clusters[e.cluster]; let base = ranges[c.info >> 10u].base; let n = c.info & 511u;
  for (var i = l; i < n; i += 64u) { indices[e.at + i] = source[c.first + i] + base; }
}`;

// Occluders only, positions only. Depth is near / distance whatever the camera's own depth convention is.
export const depth = shared + /* wgsl */`
@group(0) @binding(0) var<uniform> view: View;
@vertex fn main(@location(0) p: vec3f) -> @builtin(position) vec4f {
  let q = view.matrix * vec4f(p, 1);
  return vec4f(q.xy, view.near, q.w);
}`;

// cull.farthest: every pyramid texel keeps the farthest depth of all pixels it touches.
export const first = /* wgsl */`
@group(0) @binding(0) var source: texture_depth_2d;
@group(0) @binding(1) var<storage, read_write> pyramid: array<f32>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) g: vec3u) {
  let size = textureDimensions(source); let grid = vec2u(${PYRAMID_W}, ${PYRAMID_H});
  let a = g.xy * size / grid; let b = min(((g.xy + 1) * size + grid - 1) / grid, size);
  var far = 1.;
  for (var y = a.y; y < b.y; y++) { for (var x = a.x; x < b.x; x++) { far = min(far, textureLoad(source, vec2u(x, y), 0)); } }
  pyramid[g.y * grid.x + g.x] = far;
}`;
export const reduce = /* wgsl */`
override LEVEL: u32;
@group(0) @binding(1) var<storage, read_write> pyramid: array<f32>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) g: vec3u) {
  let wide = ${PYRAMID_W}u >> LEVEL; let high = ${PYRAMID_H}u >> LEVEL;
  if (g.x >= wide || g.y >= high) { return; }
  var start = 0u;
  for (var l = 0u; l + 1u < LEVEL; l++) { start += (${PYRAMID_W}u >> l) * (${PYRAMID_H}u >> l); }
  let above = wide * 2u; let below = start + above * high * 2u; let p = start + g.y * 2u * above + g.x * 2u;
  pyramid[below + g.y * wide + g.x] = min(min(pyramid[p], pyramid[p + 1u]), min(pyramid[p + above], pyramid[p + above + 1u]));
}`;

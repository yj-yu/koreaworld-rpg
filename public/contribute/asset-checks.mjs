// Asset checks shared by the browser upload page (public/contribute/), the Node validator
// (scripts/validate-assets.mjs) and the issue intake workflow (scripts/asset-intake.mjs).
// Platform neutral: Uint8Array and DataView only, no Node or DOM APIs. Guide: docs/CONTRIBUTING-ASSETS.md
// Keep budgets in sync with the guide's table (tests/validate-assets.mjs checks it).

export const KINDS = {
  prop:     { dir: 'models',        maxBytes: 256 * 1024,  maxTris: 5000,   maxMeshes: 3,  maxTex: 2, maxTexPx: 512,  maxExtent: 30,   skirt: 2,  centered: true },
  landmark: { dir: 'models/heroes', maxBytes: 1536 * 1024, maxTris: 60000,  maxMeshes: 8,  maxTex: 4, maxTexPx: 1024, maxExtent: 600,  skirt: 20, centered: false },
  zone:     { dir: 'zones',         maxBytes: 1536 * 1024, maxTris: 120000, maxMeshes: 24, maxTex: 6, maxTexPx: 1024, maxExtent: 2500, skirt: 0,  centered: false },
  texture:  { dir: 'textures',      maxBytes: 256 * 1024,  maxTexPx: 1024 },
};
// Airport terminals are single buildings longer than a landmark may otherwise be.
const LONG_LANDMARK = /(?:^|\/)incheon-airport-t[12](?:\.glb)?$/, LONG_EXTENT = 1200;
export const LICENSES = ['CC0-1.0', 'CC-BY-4.0', 'CC-BY-SA-4.0', 'MIT'];
// The game's GLTFLoader is trimmed (scripts/vite-gltf-lean.mjs): no Draco, Meshopt or KTX2 decoder, and most material
// extensions are stripped. These four are kept. Others still load, but their effect is dropped (warning); decoders are errors.
export const ALLOWED_EXT = new Set(['KHR_mesh_quantization', 'KHR_texture_transform', 'KHR_materials_emissive_strength', 'EXT_texture_webp']);
export const BROKEN_EXT = new Set(['KHR_draco_mesh_compression', 'EXT_meshopt_compression', 'KHR_meshopt_compression', 'KHR_texture_basisu', 'EXT_texture_avif']);
export const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Store hosts whose standard licenses do not allow redistribution in an open repo.
export const STORE_HINT = /(turbosquid|cgtrader|unity ?asset ?store|fab\.com|unrealengine\.com\/marketplace|renderhub|3dexport|kitbash)/i;
export const BRAND_HINT = /\b(starbucks|mcdonald|kfc|burger ?king|subway sandwich|coca[- ]?cola|pepsi|nike|adidas|apple store|samsung|hyundai|kia|lg electronics|gs25|cu convenience|7[- ]?eleven|emart|olive ?young|paris ?baguette|baskin|dunkin|lotteria|daiso|kakao|naver|coupang)\b/i;
// Split snake_case, kebab-case and camelCase so word boundaries work on node names.
export const words = s => String(s).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_.\-/]+/g, ' ');

const td = new TextDecoder();
const u8 = b => b instanceof Uint8Array ? b : new Uint8Array(b);
const dv = b => new DataView(b.buffer, b.byteOffset, b.byteLength);
const ascii = (b, s, e) => String.fromCharCode(...b.subarray(s, e));

// glTF stores accessor bounds in the raw component type. Apply normalization
// before the node scale and translation which restore the model dimensions.
const positionDivisor = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
function positionBounds(accessor, edge) {
  const d = accessor.normalized === true && positionDivisor[accessor.componentType];
  return d ? edge.map(x => Math.max(-1, x / d)) : edge;
}

// ---------- GLB ----------
export function parseGlb(buf) {
  const b = u8(buf), v = dv(b);
  if (b.length < 20 || ascii(b, 0, 4) !== 'glTF') throw new Error('not a binary glTF (.glb) file');
  const ver = v.getUint32(4, true);
  if (ver !== 2) throw new Error(`glTF version ${ver}, need 2`);
  const jl = v.getUint32(12, true);
  if (v.getUint32(16, true) !== 0x4e4f534a) throw new Error('first GLB chunk is not JSON');
  const json = JSON.parse(td.decode(b.subarray(20, 20 + jl)));
  let bin = new Uint8Array(0);
  const off = 20 + jl;
  if (off + 8 <= b.length && v.getUint32(off + 4, true) === 0x004e4942) bin = b.subarray(off + 8, off + 8 + v.getUint32(off, true));
  return { json, bin };
}

const ident = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; }
  return o;
}
function nodeMatrix(n) {
  if (n.matrix) return n.matrix.slice();
  const [tx, ty, tz] = n.translation || [0, 0, 0], [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1];
  return [
    (1 - 2 * (y * y + z * z)) * sx, (2 * (x * y + z * w)) * sx, (2 * (x * z - y * w)) * sx, 0,
    (2 * (x * y - z * w)) * sy, (1 - 2 * (x * x + z * z)) * sy, (2 * (y * z + x * w)) * sy, 0,
    (2 * (x * z + y * w)) * sz, (2 * (y * z - x * w)) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}
const xf = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];

export function imageSize(buf) {
  const b = u8(buf), v = dv(b);
  if (b.length > 24 && v.getUint32(0) === 0x89504e47) return { fmt: 'png', w: v.getUint32(16), h: v.getUint32(20) };
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const mk = b[i + 1], len = v.getUint16(i + 2);
      if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { fmt: 'jpeg', h: v.getUint16(i + 5), w: v.getUint16(i + 7) };
      i += 2 + len;
    }
    return { fmt: 'jpeg', w: 0, h: 0 };
  }
  if (b.length > 30 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') {
    const t = ascii(b, 12, 16), u24 = o => b[o] | b[o + 1] << 8 | b[o + 2] << 16;
    if (t === 'VP8X') return { fmt: 'webp', w: 1 + u24(24), h: 1 + u24(27) };
    if (t === 'VP8 ') return { fmt: 'webp', w: v.getUint16(26, true) & 0x3fff, h: v.getUint16(28, true) & 0x3fff };
    if (t === 'VP8L') { const x = v.getUint32(21, true); return { fmt: 'webp', w: 1 + (x & 0x3fff), h: 1 + ((x >>> 14) & 0x3fff) }; }
  }
  if (b.length > 28 && ascii(b, 1, 4) === 'KTX') return { fmt: 'ktx2', w: v.getUint32(20, true), h: v.getUint32(24, true) };
  return { fmt: 'unknown', w: 0, h: 0 };
}

function b64(s) {
  if (typeof atob === 'function') { const r = atob(s); const o = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  return new Uint8Array(globalThis.Buffer.from(s, 'base64'));
}

// Stats for one GLB. readUri(uri) may return bytes for external images (shared tex/ atlases) or null.
export function inspectGlb(buf, readUri = () => null) {
  const b = u8(buf), { json, bin } = parseGlb(b);
  const st = { bytes: b.length, tris: 0, meshes: 0, drawCalls: 0, materials: (json.materials || []).length, textures: [], ext: [...new Set([...(json.extensionsUsed || []), ...(json.extensionsRequired || [])])],
    min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], animations: (json.animations || []).length, skins: (json.skins || []).length,
    cameras: (json.cameras || []).length, lights: (json.extensions?.KHR_lights_punctual?.lights || []).length, names: [], meta: '', missingUv: 0 };
  const acc = json.accessors || [];
  const scene = json.scenes?.[json.scene ?? 0];
  const visit = (ni, parent, depth) => {
    const n = json.nodes?.[ni]; if (!n || depth > 64) return;
    const m = mul(parent, nodeMatrix(n));
    if (n.name) st.names.push(n.name);
    if (n.mesh != null && json.meshes?.[n.mesh]) {
      const mesh = json.meshes[n.mesh];
      st.meshes++;
      if (mesh.name) st.names.push(mesh.name);
      for (const p of mesh.primitives || []) {
        st.drawCalls++;
        const mode = p.mode ?? 4;
        const cnt = p.indices != null ? acc[p.indices]?.count : acc[p.attributes?.POSITION]?.count;
        if (mode === 4) st.tris += Math.floor((cnt || 0) / 3);
        else if (mode === 5 || mode === 6) st.tris += Math.max(0, (cnt || 0) - 2);
        const pa = acc[p.attributes?.POSITION];
        if (pa?.min && pa?.max) {
          const lo = positionBounds(pa, pa.min), hi = positionBounds(pa, pa.max);
          for (let c = 0; c < 8; c++) {
            const q = xf(m, [c & 1 ? hi[0] : lo[0], c & 2 ? hi[1] : lo[1], c & 4 ? hi[2] : lo[2]]);
            for (let k = 0; k < 3; k++) { st.min[k] = Math.min(st.min[k], q[k]); st.max[k] = Math.max(st.max[k], q[k]); }
          }
        }
        const mat = json.materials?.[p.material];
        if (mat?.name) st.names.push(mat.name);
        if (mat?.pbrMetallicRoughness?.baseColorTexture && !p.attributes?.TEXCOORD_0) st.missingUv++;
      }
    }
    for (const c of n.children || []) visit(c, m, depth + 1);
  };
  for (const r of scene?.nodes || []) visit(r, ident(), 0);
  for (const [i, img] of (json.images || []).entries()) {
    let data = null, uri = null;
    if (img.bufferView != null) { const bv = json.bufferViews[img.bufferView]; data = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength); }
    else if (img.uri?.startsWith('data:')) data = b64(img.uri.split(',')[1] || '');
    else if (img.uri) { uri = img.uri; const r = readUri(uri); data = r ? u8(r) : null; }
    const sz = data ? imageSize(data) : { fmt: 'missing', w: 0, h: 0 };
    st.textures.push({ i, name: img.name || '', uri, bytes: data?.length || 0, ...sz });
  }
  st.meta = JSON.stringify({ asset: json.asset, extras: json.extras || null });
  return st;
}

const r1 = x => Math.round(x * 100) / 100;
const pow2 = x => x > 0 && (x & (x - 1)) === 0;
const kb = x => (x / 1024).toFixed(0) + ' KB';

export function summary(st) {
  return { bytes: st.bytes, tris: st.tris, drawCalls: st.drawCalls, textures: st.textures.map(t => `${t.w}x${t.h} ${t.fmt}${t.uri ? ' (shared ' + t.uri + ')' : ''}`),
    size_m: Number.isFinite(st.min[0]) ? [0, 1, 2].map(k => r1(st.max[k] - st.min[k])) : null, minY: Number.isFinite(st.min[1]) ? r1(st.min[1]) : null };
}

export function checkGlbStats(st, kind, file) {
  const K = KINDS[kind], errors = [], warnings = [];
  if (st.bytes > K.maxBytes) errors.push(`${file}: ${kb(st.bytes)} over the ${kind} budget ${kb(K.maxBytes)}`);
  if (st.tris > K.maxTris) errors.push(`${file}: ${st.tris} triangles over the ${kind} budget ${K.maxTris}`);
  if (st.drawCalls > K.maxMeshes) errors.push(`${file}: ${st.drawCalls} draw calls (mesh primitives) over the ${kind} budget ${K.maxMeshes}; merge meshes that share a material`);
  if (!st.tris) errors.push(`${file}: no triangles found in the default scene`);
  for (const e of st.ext) {
    if (BROKEN_EXT.has(e)) errors.push(`${file}: ${e} cannot be decoded by the game loader (no Draco, Meshopt, KTX2 or AVIF); export uncompressed`);
    else if (!ALLOWED_EXT.has(e)) warnings.push(`${file}: ${e} is stripped from the game loader, so its effect will not show; plain PBR (base color, metal, rough, normal, emissive) is what renders`);
  }
  const embedded = st.textures.filter(t => !t.uri);
  if (embedded.length > K.maxTex) errors.push(`${file}: ${embedded.length} embedded images, budget ${K.maxTex}; pack them into one atlas`);
  for (const t of st.textures) {
    const tag = `${file}: image ${t.name || t.uri || '#' + t.i}`;
    if (t.fmt === 'missing') { errors.push(`${tag} not found`); continue; }
    if (!['png', 'jpeg', 'webp'].includes(t.fmt)) errors.push(`${tag} is ${t.fmt}; use PNG, JPEG or WebP`);
    if (Math.max(t.w, t.h) > K.maxTexPx) errors.push(`${tag} is ${t.w}x${t.h}, max ${K.maxTexPx}px for ${kind}`);
    if (t.w && t.h && (!pow2(t.w) || !pow2(t.h))) warnings.push(`${tag} is ${t.w}x${t.h}; power of two sizes (256, 512, 1024) mipmap better`);
  }
  if (st.missingUv) warnings.push(`${file}: ${st.missingUv} textured primitive(s) without TEXCOORD_0`);
  if (st.animations || st.skins) warnings.push(`${file}: animations/skins are ignored by the static loaders`);
  if (st.cameras || st.lights) warnings.push(`${file}: cameras/lights in the file are ignored; remove them to save bytes`);
  if (Number.isFinite(st.min[0])) {
    const ext = [0, 1, 2].map(k => st.max[k] - st.min[k]), big = Math.max(...ext);
    const most = LONG_LANDMARK.test(file) ? LONG_EXTENT : K.maxExtent;
    if (big > most) errors.push(`${file}: ${r1(big)} m across, more than ${most} m for ${kind}; is the unit meters?`);
    if (big < 0.02) errors.push(`${file}: only ${r1(big)} m across; export in meters (1 unit = 1 m)`);
    if (K.skirt) {
      if (st.min[1] < -K.skirt) errors.push(`${file}: lowest point is y=${r1(st.min[1])} m; put the base on y=0 (a skirt down to -${K.skirt} m for slopes is fine)`);
      else if (st.min[1] > 0.05) warnings.push(`${file}: lowest point is y=${r1(st.min[1])} m, the model floats; fine for wall or pole mounted parts, otherwise put the base on y=0`);
    }
    if (K.centered) {
      const cx = (st.min[0] + st.max[0]) / 2, cz = (st.min[2] + st.max[2]) / 2;
      if (Math.abs(cx) > ext[0] / 2 + 0.1 || Math.abs(cz) > ext[2] / 2 + 0.1) errors.push(`${file}: origin lies outside the footprint (center at x=${r1(cx)}, z=${r1(cz)}); move the origin to the base center`);
      else if (Math.abs(cx) > ext[0] * 0.2 + 0.1 || Math.abs(cz) > ext[2] * 0.2 + 0.1) warnings.push(`${file}: origin is off the footprint center (center at x=${r1(cx)}, z=${r1(cz)})`);
    }
  }
  if (STORE_HINT.test(st.meta)) warnings.push(`${file}: metadata mentions an asset store; only CC0/CC BY items with a sourceUrl may be used`);
  if (BRAND_HINT.test(words(st.names.join(' ') + ' ' + st.meta))) errors.push(`${file}: node, mesh, material or metadata names mention a brand; no brand names, logos or trade dress`);
  return { errors, warnings };
}

export function checkTexture(buf, file, kind = 'texture') {
  const b = u8(buf), K = KINDS[kind], errors = [], warnings = [], t = imageSize(b);
  if (!['png', 'jpeg', 'webp'].includes(t.fmt)) errors.push(`${file}: unsupported image format ${t.fmt}`);
  if (b.length > K.maxBytes) errors.push(`${file}: ${kb(b.length)} over the texture budget ${kb(K.maxBytes)}`);
  if (Math.max(t.w, t.h) > K.maxTexPx) errors.push(`${file}: ${t.w}x${t.h}, max ${K.maxTexPx}px`);
  if (t.w && t.h && (!pow2(t.w) || !pow2(t.h))) errors.push(`${file}: ${t.w}x${t.h}, textures must be power of two (256, 512, 1024)`);
  return { errors, warnings, stats: { bytes: b.length, ...t } };
}

// Manifest rules. getFile(publicRelPath) returns bytes or null; readUri(publicRelPath, uri) resolves external images.
export function checkManifestDoc(doc, id, rel, getFile, readUri = () => null) {
  const errors = [], warnings = [], results = [];
  if (doc.id !== id) errors.push(`${rel}: id "${doc.id}" must equal the file name "${id}"`);
  if (!NAME_RE.test(id)) errors.push(`${rel}: id must be lowercase kebab-case (a-z, 0-9, -)`);
  if (!KINDS[doc.kind]) errors.push(`${rel}: kind must be one of ${Object.keys(KINDS).join(', ')}`);
  if (!LICENSES.includes(doc.license)) errors.push(`${rel}: license must be one of ${LICENSES.join(', ')}`);
  if (typeof doc.author !== 'string' || !doc.author.trim()) errors.push(`${rel}: author is required (your name or GitHub id)`);
  if ((doc.license === 'CC-BY-4.0' || doc.license === 'CC-BY-SA-4.0') && !(typeof doc.attribution === 'string' && doc.attribution.trim())) errors.push(`${rel}: ${doc.license} needs an attribution line`);
  if (!(doc.ownWork === true || /^https:\/\//.test(doc.sourceUrl || ''))) errors.push(`${rel}: set "ownWork": true, or give the https sourceUrl of the exact CC0/CC BY item`);
  if (doc.sourceUrl && STORE_HINT.test(doc.sourceUrl)) warnings.push(`${rel}: sourceUrl is an asset store; make sure that item itself is CC0 or CC BY`);
  if (doc.noBrands !== true) errors.push(`${rel}: confirm "noBrands": true (no logos, trademarks, brand trade dress or copied designs)`);
  if (doc.kind === 'landmark' || doc.kind === 'zone') {
    const ok = Array.isArray(doc.origin) && doc.origin.length === 2 && doc.origin.every(Number.isFinite) && doc.origin[0] > 124 && doc.origin[0] < 132 && doc.origin[1] > 33 && doc.origin[1] < 39;
    if (!ok) errors.push(`${rel}: ${doc.kind} needs "origin": [lon, lat] in Korea`);
  }
  if (typeof doc.description === 'string' && /(\b01[016789]-?\d{3,4}-?\d{4}\b|@[a-z0-9.-]+\.[a-z]{2,})/i.test(doc.description)) warnings.push(`${rel}: description has a phone number or email`);
  if (BRAND_HINT.test(words(`${doc.id || ''} ${doc.name || ''} ${doc.description || ''} ${doc.notes || ''}`))) errors.push(`${rel}: id, name or notes mention a brand`);
  const files = Array.isArray(doc.files) ? doc.files : [];
  if (!files.length) errors.push(`${rel}: files [] is empty`);
  const K = KINDS[doc.kind];
  for (const f of files) {
    if (typeof f !== 'string' || f.includes('..') || f.startsWith('/') || /\\/.test(f)) { errors.push(`${rel}: bad file path ${f}`); continue; }
    if (K && !f.startsWith(K.dir + '/')) errors.push(`${rel}: ${doc.kind} files go under public/${K.dir}/ (got ${f})`);
    if (K && doc.kind === 'prop' && f.split('/').length !== 2) errors.push(`${rel}: prop files sit directly in public/models/ (got ${f})`);
    const base = f.split('/').pop().replace(/\.[^.]+$/, '');
    if (!NAME_RE.test(base.replace(/_/g, '-'))) errors.push(`${rel}: file name ${f} should be lowercase kebab-case`);
    const buf = getFile(f);
    if (!buf) { errors.push(`${rel}: public/${f} does not exist`); continue; }
    if (/\.glb$/i.test(f)) {
      if (doc.kind === 'texture') { errors.push(`${rel}: texture manifests list images, not GLBs`); continue; }
      try {
        const st = inspectGlb(buf, uri => readUri(f, uri));
        const r = checkGlbStats(st, doc.kind, 'public/' + f);
        errors.push(...r.errors); warnings.push(...r.warnings); results.push({ file: f, ...summary(st) });
      } catch (e) { errors.push(`public/${f}: ${e.message}`); }
    } else if (/\.(png|jpe?g|webp)$/i.test(f)) {
      const r = checkTexture(buf, 'public/' + f, 'texture');
      errors.push(...r.errors); warnings.push(...r.warnings); results.push({ file: f, ...r.stats });
    } else errors.push(`${rel}: unsupported file type ${f} (use .glb, .webp, .jpg, .png)`);
  }
  return { errors, warnings, results };
}

// ---------- zip (upload package) ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

// files: [{ name, data: Uint8Array | string }]. Stored (no compression): GLBs and images are already dense.
export function makeZip(files) {
  const te = new TextEncoder(), locals = [], centrals = [];
  let off = 0;
  for (const f of files) {
    const name = te.encode(f.name), data = typeof f.data === 'string' ? te.encode(f.data) : u8(f.data), crc = crc32(data);
    const lh = new Uint8Array(30 + name.length), l = dv(lh);
    l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint16(6, 0x0800, true); l.setUint16(8, 0, true);
    l.setUint16(10, 0, true); l.setUint16(12, 0x21, true); l.setUint32(14, crc, true); l.setUint32(18, data.length, true); l.setUint32(22, data.length, true);
    l.setUint16(26, name.length, true); lh.set(name, 30);
    const ch = new Uint8Array(46 + name.length), c = dv(ch);
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, name.length, true); c.setUint32(42, off, true); ch.set(name, 46);
    locals.push(lh, data); centrals.push(ch); off += lh.length + data.length;
  }
  const csize = centrals.reduce((a, b) => a + b.length, 0), end = new Uint8Array(22), e = dv(end);
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
  const parts = [...locals, ...centrals, end], out = new Uint8Array(parts.reduce((a, b) => a + b.length, 0));
  let p = 0; for (const x of parts) { out.set(x, p); p += x.length; }
  return out;
}

// Reads a zip's central directory. inflateRaw(bytes, expectedSize) is supplied by the caller (Node zlib) for deflated entries.
export function readZip(buf, inflateRaw, { maxEntries = 64, maxTotal = 40 * 1024 * 1024 } = {}) {
  const b = u8(buf), v = dv(b);
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 22 - 65535); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('not a zip file');
  const n = v.getUint16(eocd + 10, true); let p = v.getUint32(eocd + 16, true);
  if (n > maxEntries) throw new Error(`zip has ${n} entries, max ${maxEntries}`);
  const out = []; let total = 0;
  for (let i = 0; i < n; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('bad zip central directory');
    const method = v.getUint16(p + 10, true), csz = v.getUint32(p + 20, true), usz = v.getUint32(p + 24, true);
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
    const name = td.decode(b.subarray(p + 46, p + 46 + nl));
    p += 46 + nl + xl + cl;
    if (name.endsWith('/')) continue;
    total += usz; if (total > maxTotal) throw new Error('zip content too large');
    const ds = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = b.subarray(ds, ds + csz);
    let data;
    if (method === 0) data = raw;
    else if (method === 8) data = u8(inflateRaw(raw, usz));
    else throw new Error(`zip entry ${name} uses unsupported compression ${method}`);
    if (data.length !== usz) throw new Error(`zip entry ${name} size mismatch`);
    out.push({ name, data });
  }
  return out;
}

// Validates an upload package (zip entries). Accepts public/<path> plus contributions/assets/<id>.json, or the same without the
// leading folders (a bare .glb and manifest), and normalises to repository paths. Returns { files: [{path, data}], report }.
export function checkPackage(entries, sharedTex = () => null) {
  const errors = [], warnings = [];
  const clean = entries.filter(e => !/(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db)/.test(e.name));
  const manifests = clean.filter(e => /\.json$/i.test(e.name));
  if (manifests.length !== 1) return { files: [], report: { errors: [`package must hold exactly one manifest .json (found ${manifests.length})`], warnings, results: [] } };
  let doc;
  try { doc = JSON.parse(td.decode(manifests[0].data)); } catch (e) { return { files: [], report: { errors: [`manifest is not valid JSON: ${e.message}`], warnings, results: [] } }; }
  const id = String(doc.id || ''), rel = `contributions/assets/${id}.json`;
  const byBase = new Map();
  for (const e of clean) if (e !== manifests[0]) {
    if (e.name.includes('..') || e.name.startsWith('/')) { errors.push(`unsafe path in zip: ${e.name}`); continue; }
    if (!/\.(glb|png|jpe?g|webp)$/i.test(e.name)) { errors.push(`file type not accepted: ${e.name} (convert to .glb on the upload page)`); continue; }
    byBase.set(e.name.split('/').pop(), e.data);
  }
  const want = new Set((Array.isArray(doc.files) ? doc.files : []).filter(f => typeof f === 'string').map(f => f.split('/').pop()));
  for (const k of byBase.keys()) if (!want.has(k)) errors.push(`zip file ${k} is not listed in the manifest files`);
  const getFile = f => byBase.get(String(f).split('/').pop()) || null;
  const r = checkManifestDoc(doc, id, rel, getFile, (f, uri) => /^tex\//.test(uri) ? sharedTex(uri) : getFile(uri));
  errors.push(...r.errors); warnings.push(...r.warnings);
  const files = [{ path: rel, data: new TextEncoder().encode(JSON.stringify(doc, null, 2) + '\n') }];
  for (const f of doc.files || []) { const d = getFile(f); if (d && typeof f === 'string' && !f.includes('..')) files.push({ path: 'public/' + f, data: d }); }
  return { doc, files, report: { errors, warnings, results: r.results } };
}

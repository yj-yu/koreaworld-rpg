#!/usr/bin/env node
// Community asset validator (GLB models and textures). Pure Node, no dependencies, runs in well under a second.
// Guide: docs/CONTRIBUTING-ASSETS.md
//
// Usage:
//   node scripts/validate-assets.mjs                 check every manifest in contributions/assets/*.json
//   node scripts/validate-assets.mjs --changed main  also lint model/texture files added or changed since <ref>
//   node scripts/validate-assets.mjs --file x.glb --kind prop   check one file without a manifest (preview a draft)
//   node scripts/validate-assets.mjs --survey        print stats for every GLB in public/models (no pass/fail)
//   add --json for machine readable output
//
// Manifest rules are strict (errors fail CI). Files changed outside a manifest get the same
// technical checks, but missing provenance there is only a warning, because maintainer tools
// (Blender generators, the art/local-assets loop) document provenance in docs/ASSETS.md instead.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUB = path.join(ROOT, 'public');
const MANIFEST_DIR = path.join(ROOT, 'contributions/assets');

import { KINDS, LICENSES } from './lib/asset-budgets.mjs';
export { KINDS, LICENSES };
// The game's GLTFLoader is trimmed (scripts/vite-gltf-lean.mjs): no Draco, Meshopt or KTX2 decoder, and most material
// extensions are stripped. These four are kept. Others still load, but their effect is dropped (warning); decoders are errors.
export const ALLOWED_EXT = new Set(['KHR_mesh_quantization', 'KHR_texture_transform', 'KHR_materials_emissive_strength', 'EXT_texture_webp']);
export const BROKEN_EXT = new Set(['KHR_draco_mesh_compression', 'EXT_meshopt_compression', 'KHR_meshopt_compression', 'KHR_texture_basisu', 'EXT_texture_avif']);
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Store hosts whose standard licenses do not allow redistribution in an open repo. A CC0 or CC BY item from
// such a site is fine, but the manifest must then carry a sourceUrl to that exact item.
const STORE_HINT = /(turbosquid|cgtrader|unity ?asset ?store|fab\.com|unrealengine\.com\/marketplace|renderhub|3dexport|kitbash)/i;
const BRAND_HINT = /\b(starbucks|mcdonald|kfc|burger ?king|subway sandwich|coca[- ]?cola|pepsi|nike|adidas|apple store|samsung|hyundai|kia|lg electronics|gs25|cu convenience|7[- ]?eleven|emart|olive ?young|paris ?baguette|baskin|dunkin|lotteria|daiso|kakao|naver|coupang)\b/i;

// ---------- GLB parsing ----------
export function parseGlb(buf) {
  if (buf.length < 20 || buf.toString('ascii', 0, 4) !== 'glTF') throw new Error('not a binary glTF (.glb) file');
  const ver = buf.readUInt32LE(4);
  if (ver !== 2) throw new Error(`glTF version ${ver}, need 2`);
  const jl = buf.readUInt32LE(12);
  if (buf.readUInt32LE(16) !== 0x4e4f534a) throw new Error('first GLB chunk is not JSON');
  const json = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8'));
  let bin = Buffer.alloc(0);
  const off = 20 + jl;
  if (off + 8 <= buf.length && buf.readUInt32LE(off + 4) === 0x004e4942) bin = buf.subarray(off + 8, off + 8 + buf.readUInt32LE(off));
  return { json, bin };
}

const ident = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s;
  }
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

function imageSize(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { fmt: 'png', w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const mk = b[i + 1], len = b.readUInt16BE(i + 2);
      if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { fmt: 'jpeg', h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
      i += 2 + len;
    }
    return { fmt: 'jpeg', w: 0, h: 0 };
  }
  if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const t = b.toString('ascii', 12, 16);
    if (t === 'VP8X') return { fmt: 'webp', w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (t === 'VP8 ') return { fmt: 'webp', w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (t === 'VP8L') { const v = b.readUInt32LE(21); return { fmt: 'webp', w: 1 + (v & 0x3fff), h: 1 + ((v >> 14) & 0x3fff) }; }
  }
  if (b.length > 12 && b.toString('ascii', 1, 4) === 'KTX') return { fmt: 'ktx2', w: b.readUInt32LE(20), h: b.readUInt32LE(24) };
  return { fmt: 'unknown', w: 0, h: 0 };
}

// Returns stats for one GLB buffer; uri images are resolved relative to `dir` when given.
export function inspectGlb(buf, dir = null) {
  const { json, bin } = parseGlb(buf);
  const st = { bytes: buf.length, tris: 0, meshes: 0, drawCalls: 0, materials: (json.materials || []).length, textures: [], ext: [...new Set([...(json.extensionsUsed || []), ...(json.extensionsRequired || [])])],
    min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], animations: (json.animations || []).length, skins: (json.skins || []).length,
    cameras: (json.cameras || []).length, lights: (json.extensions?.KHR_lights_punctual?.lights || []).length, names: [], meta: '', missingUv: 0, sharedUris: [] };
  const acc = json.accessors || [];
  const scene = json.scenes?.[json.scene ?? 0];
  const seenMesh = new Set();
  const visit = (ni, parent) => {
    const n = json.nodes[ni]; if (!n) return;
    const m = mul(parent, nodeMatrix(n));
    if (n.name) st.names.push(n.name);
    if (n.mesh != null) {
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
          for (let c = 0; c < 8; c++) {
            const q = xf(m, [c & 1 ? pa.max[0] : pa.min[0], c & 2 ? pa.max[1] : pa.min[1], c & 4 ? pa.max[2] : pa.min[2]]);
            for (let k = 0; k < 3; k++) { st.min[k] = Math.min(st.min[k], q[k]); st.max[k] = Math.max(st.max[k], q[k]); }
          }
        }
        const mat = json.materials?.[p.material];
        if (mat?.pbrMetallicRoughness?.baseColorTexture && !p.attributes?.TEXCOORD_0) st.missingUv++;
      }
      seenMesh.add(n.mesh);
    }
    for (const c of n.children || []) visit(c, m);
  };
  for (const r of scene?.nodes || []) visit(r, ident());
  for (const [i, img] of (json.images || []).entries()) {
    let b = null;
    if (img.bufferView != null) { const bv = json.bufferViews[img.bufferView]; b = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength); }
    else if (img.uri && !img.uri.startsWith('data:')) {
      st.sharedUris.push(img.uri);
      const p = dir && path.join(dir, img.uri);
      if (p && fs.existsSync(p)) b = fs.readFileSync(p);
    } else if (img.uri) b = Buffer.from(img.uri.split(',')[1] || '', 'base64');
    const sz = b ? imageSize(b) : { fmt: 'missing', w: 0, h: 0 };
    st.textures.push({ i, name: img.name || '', uri: img.uri && !img.uri.startsWith('data:') ? img.uri : null, bytes: b?.length || 0, ...sz });
  }
  st.meta = JSON.stringify({ asset: json.asset, extras: json.extras || null });
  return st;
}

// Split snake_case, kebab-case and camelCase so word boundaries work on node names.
const words = s => s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_.\-/]+/g, ' ');
const r1 = x => Math.round(x * 100) / 100;
const pow2 = x => x > 0 && (x & (x - 1)) === 0;

// Technical checks shared by manifest files and loose changed files.
export function checkGlbStats(st, kind, file) {
  const K = KINDS[kind], errors = [], warnings = [];
  const kb = x => (x / 1024).toFixed(0) + ' KB';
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
    if (big > K.maxExtent) errors.push(`${file}: ${r1(big)} m across, more than ${K.maxExtent} m for ${kind}; is the unit meters?`);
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
  if (BRAND_HINT.test(words(st.names.join(' ') + ' ' + st.meta))) errors.push(`${file}: node, mesh or metadata names mention a brand; no brand names, logos or trade dress`);
  return { errors, warnings };
}

export function checkTexture(buf, file, kind = 'texture') {
  const K = KINDS[kind], errors = [], warnings = [], t = imageSize(buf);
  if (!['png', 'jpeg', 'webp'].includes(t.fmt)) errors.push(`${file}: unsupported image format ${t.fmt}`);
  if (buf.length > K.maxBytes) errors.push(`${file}: ${(buf.length / 1024).toFixed(0)} KB over the texture budget ${K.maxBytes / 1024} KB`);
  if (Math.max(t.w, t.h) > K.maxTexPx) errors.push(`${file}: ${t.w}x${t.h}, max ${K.maxTexPx}px`);
  if (t.w && t.h && (!pow2(t.w) || !pow2(t.h))) errors.push(`${file}: ${t.w}x${t.h}, textures must be power of two (256, 512, 1024)`);
  return { errors, warnings, stats: { bytes: buf.length, ...t } };
}

// ---------- manifests ----------
export function checkManifest(fp, doc, pub = PUB) {
  const errors = [], warnings = [], rel = path.relative(ROOT, fp).split(path.sep).join('/'), id = path.basename(fp, '.json');
  const results = [];
  if (doc.id !== id) errors.push(`${rel}: id "${doc.id}" must equal the file name "${id}"`);
  if (!NAME_RE.test(id)) errors.push(`${rel}: id must be lowercase kebab-case (a-z, 0-9, -)`);
  if (!KINDS[doc.kind]) errors.push(`${rel}: kind must be one of ${Object.keys(KINDS).join(', ')}`);
  if (!LICENSES.includes(doc.license)) errors.push(`${rel}: license must be one of ${LICENSES.join(', ')}`);
  if (typeof doc.author !== 'string' || !doc.author.trim()) errors.push(`${rel}: author is required (your name or GitHub id)`);
  if (doc.license === 'CC-BY-4.0' && !(typeof doc.attribution === 'string' && doc.attribution.trim())) errors.push(`${rel}: CC-BY-4.0 needs an attribution line`);
  if (!(doc.ownWork === true || /^https:\/\//.test(doc.sourceUrl || ''))) errors.push(`${rel}: set "ownWork": true, or give the https sourceUrl of the exact CC0/CC BY item`);
  if (doc.sourceUrl && STORE_HINT.test(doc.sourceUrl)) warnings.push(`${rel}: sourceUrl is an asset store; make sure that item itself is CC0 or CC BY`);
  if (doc.noBrands !== true) errors.push(`${rel}: confirm "noBrands": true (no logos, trademarks, brand trade dress or copied designs)`);
  if (doc.kind === 'landmark' || doc.kind === 'zone') {
    const ok = Array.isArray(doc.origin) && doc.origin.length === 2 && doc.origin.every(Number.isFinite) && doc.origin[0] > 124 && doc.origin[0] < 132 && doc.origin[1] > 33 && doc.origin[1] < 39;
    if (!ok) errors.push(`${rel}: ${doc.kind} needs "origin": [lon, lat] in Korea`);
  }
  if (typeof doc.description === 'string' && /(\b01[016789]-?\d{3,4}-?\d{4}\b|@[a-z0-9.-]+\.[a-z]{2,}|https?:\/\/(?!github\.com|polyhaven|ambientcg|quaternius|kenney|opengameart|sketchfab|commons\.wikimedia))/i.test(doc.description)) warnings.push(`${rel}: description has a phone number, email or outside link`);
  if (BRAND_HINT.test(words(`${doc.id || ''} ${doc.name || ''} ${doc.description || ''}`))) errors.push(`${rel}: name/description mentions a brand`);
  const files = Array.isArray(doc.files) ? doc.files : [];
  if (!files.length) errors.push(`${rel}: files [] is empty`);
  const K = KINDS[doc.kind];
  for (const f of files) {
    if (typeof f !== 'string' || f.includes('..') || path.isAbsolute(f)) { errors.push(`${rel}: bad file path ${f}`); continue; }
    if (K && !f.startsWith(K.dir + '/')) errors.push(`${rel}: ${doc.kind} files go under public/${K.dir}/ (got ${f})`);
    const base = path.basename(f).replace(/\.[^.]+$/, '');
    if (!NAME_RE.test(base.replace(/_/g, '-'))) errors.push(`${rel}: file name ${f} should be lowercase kebab-case`);
    const p = path.join(pub, f);
    if (!fs.existsSync(p)) { errors.push(`${rel}: public/${f} does not exist`); continue; }
    const buf = fs.readFileSync(p);
    if (/\.glb$/i.test(f)) {
      if (doc.kind === 'texture') { errors.push(`${rel}: texture manifests list images, not GLBs`); continue; }
      try {
        const st = inspectGlb(buf, path.dirname(p));
        const r = checkGlbStats(st, doc.kind, 'public/' + f);
        errors.push(...r.errors); warnings.push(...r.warnings); results.push({ file: f, ...summary(st) });
      } catch (e) { errors.push(`public/${f}: ${e.message}`); }
    } else if (/\.(png|jpe?g|webp)$/i.test(f)) {
      const r = checkTexture(buf, 'public/' + f, 'texture');
      errors.push(...r.errors); warnings.push(...r.warnings); results.push({ file: f, ...r.stats });
    } else errors.push(`${rel}: unsupported file type ${f} (use .glb, .webp, .jpg, .png)`);
  }
  return { manifest: rel, errors, warnings, results, files: files.map(f => 'public/' + f) };
}

function summary(st) {
  return { bytes: st.bytes, tris: st.tris, drawCalls: st.drawCalls, textures: st.textures.map(t => `${t.w}x${t.h} ${t.fmt}${t.uri ? ' (shared ' + t.uri + ')' : ''}`),
    size_m: Number.isFinite(st.min[0]) ? [0, 1, 2].map(k => r1(st.max[k] - st.min[k])) : null, minY: Number.isFinite(st.min[1]) ? r1(st.min[1]) : null };
}

function kindForPath(rel) {
  if (/^public\/models\/heroes\/[^/]+\.glb$/.test(rel)) return 'landmark';
  if (/^public\/zones\/.+\.glb$/.test(rel)) return 'zone';
  if (/^public\/models\/[^/]+\.glb$/.test(rel)) return 'prop';
  if (/^public\/textures\/[^/]+\.(webp|png|jpe?g)$/.test(rel)) return 'texture';
  return null;
}

function changedFiles(ref) {
  try {
    const out = execFileSync('git', ['diff', '--name-only', '--diff-filter=AM', `${ref}...HEAD`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return out.split('\n').filter(Boolean);
  } catch (e) {
    console.warn(`[validate-assets] cannot diff against ${ref}; skipping changed-file lint`);
    return [];
  }
}

function main() {
  const args = process.argv.slice(2), val = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const asJson = args.includes('--json');
  const report = { manifests: [], loose: [], errors: [], warnings: [] };

  if (args.includes('--survey')) {
    const rows = [];
    for (const [kind, sub] of [['prop', 'models'], ['landmark', 'models/heroes']]) {
      const d = path.join(PUB, sub);
      for (const f of fs.readdirSync(d)) if (f.endsWith('.glb')) {
        try { const st = inspectGlb(fs.readFileSync(path.join(d, f)), d); const r = checkGlbStats(st, kind, f); rows.push({ kind, f, ...summary(st), fails: r.errors.length }); }
        catch (e) { rows.push({ kind, f, err: e.message }); }
      }
    }
    if (asJson) console.log(JSON.stringify(rows, null, 1));
    else for (const r of rows) console.log(r.kind.padEnd(9), String(r.tris ?? '-').padStart(7), String(r.drawCalls ?? '-').padStart(3), String(Math.round((r.bytes || 0) / 1024)).padStart(5) + 'KB', JSON.stringify(r.size_m), r.minY, r.fails ? 'FAIL ' + r.fails : '', r.f, r.err || '');
    return;
  }

  const single = val('--file');
  if (single) {
    const p = path.resolve(single), kind = val('--kind') || kindForPath(path.relative(ROOT, p).split(path.sep).join('/')) || 'prop';
    if (!KINDS[kind]) { console.error(`unknown --kind ${kind}`); process.exit(2); }
    const buf = fs.readFileSync(p);
    let r, stats;
    if (/\.glb$/i.test(p)) { const st = inspectGlb(buf, path.dirname(p)); r = checkGlbStats(st, kind, path.basename(p)); stats = summary(st); }
    else { r = checkTexture(buf, path.basename(p)); stats = r.stats; }
    report.loose.push({ file: single, kind, ...stats }); report.errors.push(...r.errors); report.warnings.push(...r.warnings);
  } else {
    const covered = new Set();
    if (fs.existsSync(MANIFEST_DIR)) for (const f of fs.readdirSync(MANIFEST_DIR).sort()) {
      if (!f.endsWith('.json') || f.startsWith('_')) continue;
      const fp = path.join(MANIFEST_DIR, f);
      let doc; try { doc = JSON.parse(fs.readFileSync(fp, 'utf8')); } catch (e) { report.errors.push(`contributions/assets/${f}: invalid JSON (${e.message})`); continue; }
      const r = checkManifest(fp, doc);
      r.files.forEach(x => covered.add(x));
      report.manifests.push({ manifest: r.manifest, results: r.results }); report.errors.push(...r.errors); report.warnings.push(...r.warnings);
    }
    const ref = val('--changed');
    if (ref) {
      let asl = ''; try { asl = fs.readFileSync(path.join(ROOT, 'docs/ASSETS.md'), 'utf8'); } catch {}
      for (const rel of changedFiles(ref)) {
        const kind = kindForPath(rel);
        if (!kind || covered.has(rel) || !fs.existsSync(path.join(ROOT, rel))) continue;
        const buf = fs.readFileSync(path.join(ROOT, rel));
        let r, stats;
        try {
          if (kind === 'texture') { r = checkTexture(buf, rel); stats = r.stats; }
          else { const st = inspectGlb(buf, path.dirname(path.join(ROOT, rel))); r = checkGlbStats(st, kind, rel); stats = summary(st); }
        } catch (e) { r = { errors: [`${rel}: ${e.message}`], warnings: [] }; }
        report.loose.push({ file: rel, kind, ...stats });
        // Loose files: hard errors only for things that break loading; budgets are advisory (maintainer assets are documented in docs/ASSETS.md).
        const hard = r.errors.filter(e => /not a binary glTF|version|extension|not found|no triangles|unsupported/.test(e));
        report.errors.push(...hard);
        report.warnings.push(...r.errors.filter(e => !hard.includes(e)), ...r.warnings);
        if (!asl.includes(path.basename(rel))) report.warnings.push(`${rel}: no manifest in contributions/assets/ and not listed in docs/ASSETS.md; record its license and source`);
      }
    }
  }

  if (asJson) { console.log(JSON.stringify(report, null, 1)); }
  else {
    for (const m of report.manifests) for (const r of m.results) console.log(`[asset] ${m.manifest} -> ${r.file}: ${r.tris != null ? r.tris + ' tris, ' + r.drawCalls + ' draw calls, ' : ''}${(r.bytes / 1024).toFixed(0)} KB${r.size_m ? ', ' + r.size_m.join(' x ') + ' m' : ''}${r.w ? ', ' + r.w + 'x' + r.h : ''}`);
    for (const r of report.loose) console.log(`[asset] ${r.file} (${r.kind}): ${r.tris != null ? r.tris + ' tris, ' + r.drawCalls + ' draw calls, ' : ''}${((r.bytes || 0) / 1024).toFixed(0)} KB${r.size_m ? ', ' + r.size_m.join(' x ') + ' m, base y=' + r.minY : ''}${r.w ? ', ' + r.w + 'x' + r.h : ''}`);
    for (const w of report.warnings) console.log(`[WARN] ${w}`);
    for (const e of report.errors) console.log(`[FAIL] ${e}`);
    console.log(report.errors.length ? `[validate-assets] ${report.errors.length} error(s). See docs/CONTRIBUTING-ASSETS.md` : `[validate-assets] PASS (${report.manifests.length} manifest(s), ${report.loose.length} loose file(s), ${report.warnings.length} warning(s))`);
  }
  if (report.errors.length) process.exitCode = 1;
}

if (import.meta.url === `file://${process.argv[1]}`) main();

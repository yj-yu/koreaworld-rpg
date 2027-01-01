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
import { KINDS, LICENSES, ALLOWED_EXT, BROKEN_EXT, parseGlb, inspectGlb as inspectBytes, checkGlbStats, checkTexture, checkManifestDoc, summary } from '../public/contribute/asset-checks.mjs';

export { KINDS, LICENSES, ALLOWED_EXT, BROKEN_EXT, checkGlbStats, checkTexture, summary };
const ROOT = path.resolve(import.meta.dirname, '..');
const PUB = path.join(ROOT, 'public');
const MANIFEST_DIR = path.join(ROOT, 'contributions/assets');

// GLB stats; external image uris resolve relative to dir (shared tex/ atlases).
export function inspectGlb(buf, dir = null) {
  return inspectBytes(buf, uri => { const p = dir && path.join(dir, uri); return p && fs.existsSync(p) ? fs.readFileSync(p) : null; });
}

export function checkManifest(fp, doc, pub = PUB) {
  const rel = path.relative(ROOT, fp).split(path.sep).join('/'), id = path.basename(fp, '.json');
  const read = f => { const p = path.join(pub, f); return fs.existsSync(p) && fs.statSync(p).isFile() ? fs.readFileSync(p) : null; };
  const r = checkManifestDoc(doc, id, rel, read, (f, uri) => read(path.posix.join(path.posix.dirname(f), uri)));
  const files = (Array.isArray(doc.files) ? doc.files : []).map(f => 'public/' + f);
  return { manifest: rel, ...r, files };
}

function kindForPath(rel) {
  if (/^public\/models\/heroes\/[^/]+\.glb$/.test(rel)) return 'landmark';
  if (/^public\/zones\/.+\.glb$/.test(rel)) return 'zone';
  if (/^public\/models\/[^/]+\.glb$/.test(rel)) return 'prop';
  if (/^public\/textures\/[^/]+\.(webp|png|jpe?g)$/.test(rel)) return 'texture';
  return null;
}

// The runtime landmark loader installs MeshoptDecoder. Drafts and intake
// manifests still require unpacked source files, even for landmarks.
const EXT = 'EXT_meshopt_compression';
async function verifyMeshopt(buf) {
  const { MeshoptDecoder } = await import('../public/lib/meshopt_decoder.js');
  await MeshoptDecoder.ready;
  const { json, bin } = parseGlb(buf);
  let total = 0;
  for (const view of json.bufferViews || []) {
    const ext = view.extensions?.[EXT];
    if (!ext) continue;
    const { buffer, byteOffset = 0, byteLength, count, byteStride, mode, filter = 'NONE' } = ext;
    const attrs = mode === 'ATTRIBUTES';
    const validStride = attrs ? byteStride % 4 === 0 && byteStride <= 256 : [2, 4].includes(byteStride);
    const validFilter = filter === 'NONE' || (attrs && (filter === 'EXPONENTIAL' ||
      (filter === 'QUATERNION' && byteStride === 8) || (filter === 'OCTAHEDRAL' && [4, 8].includes(byteStride))));
    // Bound work before allocating or handing a buffer to the decoder.
    total += view.byteLength;
    if (buffer !== 0 || ![byteOffset, byteLength, count, byteStride].every(Number.isSafeInteger) ||
        byteOffset < 0 || byteLength < 1 || byteOffset + byteLength > bin.length ||
        !['ATTRIBUTES', 'TRIANGLES', 'INDICES'].includes(mode) || (mode === 'TRIANGLES' && count % 3) ||
        !validStride || !validFilter || count < 1 || byteStride < 1 || view.byteLength !== count * byteStride ||
        (view.byteStride != null && view.byteStride !== byteStride) || total > 64 * 1024 * 1024) {
      throw new Error('invalid compressed buffer view or decoded size');
    }
    const bytes = bin.subarray(byteOffset, byteOffset + byteLength);
    MeshoptDecoder.decodeGltfBuffer(new Uint8Array(view.byteLength), count, byteStride, bytes, mode, filter);
  }
  if (!total) throw new Error('no compressed buffer views');
}

export async function checkLocalGlb(buf, file, kind, label = path.basename(file)) {
  const st = inspectGlb(buf, path.dirname(file));
  const stats = summary(st);
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  if (kind === 'landmark' && kindForPath(rel) === kind && st.ext.includes(EXT)) {
    try {
      await verifyMeshopt(buf);
      st.ext = st.ext.filter(e => e !== EXT);
    } catch (e) {
      return { stats, errors: [`${label}: invalid ${EXT} extension (${e.message})`], warnings: [] };
    }
  }
  return { stats, ...checkGlbStats(st, kind, label) };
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

async function main() {
  const args = process.argv.slice(2), val = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const asJson = args.includes('--json');
  const report = { manifests: [], loose: [], errors: [], warnings: [] };

  if (args.includes('--survey')) {
    const rows = [];
    for (const [kind, sub] of [['prop', 'models'], ['landmark', 'models/heroes']]) {
      const d = path.join(PUB, sub);
      for (const f of fs.readdirSync(d)) if (f.endsWith('.glb')) {
        try { const p = path.join(d, f), r = await checkLocalGlb(fs.readFileSync(p), p, kind); rows.push({ kind, f, ...r.stats, fails: r.errors.length }); }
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
    if (/\.glb$/i.test(p)) { r = await checkLocalGlb(buf, p, kind); stats = r.stats; }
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
          else { r = await checkLocalGlb(buf, path.join(ROOT, rel), kind, rel); stats = r.stats; }
        } catch (e) { r = { errors: [`${rel}: ${e.message}`], warnings: [] }; }
        report.loose.push({ file: rel, kind, ...stats });
        // Loose files: hard errors only for things that break loading; budgets are advisory (maintainer assets are documented in docs/ASSETS.md).
        const hard = r.errors.filter(e => /not a binary glTF|version|extension|cannot be decoded|not found|no triangles|unsupported/.test(e));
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

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) await main();

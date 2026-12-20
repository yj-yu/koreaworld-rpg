#!/usr/bin/env node
// Asset intake for GitHub issues (workflow .github/workflows/asset-intake.yml).
// Finds the koop-asset-<id>.zip attached to an "asset" issue, validates it with the same checks as the upload page
// and scripts/validate-assets.mjs, writes the files into the working tree when they pass, and writes a markdown report.
// Untrusted input: the zip is only parsed (never executed), paths are rebuilt from the manifest id, sizes are capped.
//
// Usage:
//   node scripts/asset-intake.mjs --event $GITHUB_EVENT_PATH --report report.md --out result.json [--write]
//   node scripts/asset-intake.mjs --zip local.zip --author someone --report report.md [--write]   (local test)
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { readZip, checkPackage, KINDS } from '../public/contribute/asset-checks.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const MAX_ZIP = 30 * 1024 * 1024;
const args = process.argv.slice(2), val = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const ATTACH_RE = /https:\/\/github\.com\/(?:user-attachments\/files\/\d+\/[^\s)"'<>]+?\.zip|[\w.-]+\/[\w.-]+\/files\/\d+\/[^\s)"'<>]+?\.zip)/g;

async function download(url) {
  const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'koop-asset-intake' } });
  if (!res.ok) throw new Error(`download failed: HTTP ${res.status}`);
  const len = Number(res.headers.get('content-length') || 0);
  if (len > MAX_ZIP) throw new Error(`zip is ${(len / 1048576).toFixed(1)} MB, max ${MAX_ZIP / 1048576} MB`);
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.length > MAX_ZIP) throw new Error('zip too large');
  return buf;
}

const sharedTex = uri => {
  const p = path.join(ROOT, 'public/models/heroes', uri);
  return uri.startsWith('tex/') && !uri.includes('..') && fs.existsSync(p) ? fs.readFileSync(p) : null;
};

export function intake(zipBytes, { author = '' } = {}) {
  const entries = readZip(zipBytes, (raw, size) => zlib.inflateRawSync(raw, { maxOutputLength: Math.max(size, 1) + 16 }));
  // Fill the author from the issue when the uploader left it empty.
  const mi = entries.findIndex(e => /\.json$/i.test(e.name));
  if (mi >= 0 && author) {
    try { const d = JSON.parse(new TextDecoder().decode(entries[mi].data)); if (!d.author) { d.author = author; entries[mi] = { name: entries[mi].name, data: new TextEncoder().encode(JSON.stringify(d)) }; } } catch {}
  }
  const r = checkPackage(entries, sharedTex);
  const errors = [...r.report.errors];
  if (r.doc?.id) {
    for (const f of r.files) if (fs.existsSync(path.join(ROOT, f.path))) errors.push(`${f.path} already exists in the repository; pick another id`);
    if (r.doc.kind && KINDS[r.doc.kind] && !r.files.slice(1).every(f => f.path.startsWith('public/' + KINDS[r.doc.kind].dir + '/'))) errors.push('file paths do not match the kind');
  }
  return { doc: r.doc, files: r.files, errors, warnings: r.report.warnings, results: r.report.results };
}

function report(res, { branch, repo, zipUrl }) {
  const L = [];
  const ok = !res.errors.length;
  L.push(ok ? '### Asset check passed' : '### Asset check found problems');
  if (zipUrl) L.push(`Package: ${zipUrl.split('/').pop()}`);
  for (const r of res.results || []) {
    const parts = [`\`${r.file}\``];
    if (r.tris != null) parts.push(`${r.tris.toLocaleString('en-US')} triangles`, `${r.drawCalls} draw calls`);
    parts.push(`${(r.bytes / 1024).toFixed(0)} KB`);
    if (r.size_m) parts.push(`${r.size_m.join(' x ')} m`);
    if (r.w) parts.push(`${r.w}x${r.h} ${r.fmt}`);
    L.push('- ' + parts.join(', '));
  }
  if (res.errors.length) { L.push('', '**Fix these and edit the issue with a new zip** (the check runs again on edit):'); for (const e of res.errors) L.push('- ' + e); }
  if (res.warnings.length) { L.push('', 'Notes:'); for (const w of res.warnings) L.push('- ' + w); }
  if (ok && branch) {
    L.push('', `Files are on branch \`${branch}\`. Maintainers: [open a pull request](https://github.com/${repo}/compare/main...${branch}?expand=1), check the look and license, then place it (bake slot, landmarks-meta entry or zone entry).`);
  }
  L.push('', 'Guide: [docs/CONTRIBUTING-ASSETS.md](https://github.com/' + (repo || 'yj-yu/koreaworld-rpg') + '/blob/main/docs/CONTRIBUTING-ASSETS.md). 에셋 안내서를 참고해 주세요.');
  L.push('', '---', '_Automated check by the asset intake workflow_');
  return L.join('\n');
}

async function main() {
  const repo = process.env.GITHUB_REPOSITORY || 'yj-yu/koreaworld-rpg';
  let zipBytes = null, zipUrl = null, author = val('--author') || '', issue = val('--issue');
  const out = { ok: false, id: null, branch: null, files: [] };
  let res;
  try {
    if (val('--zip')) zipBytes = new Uint8Array(fs.readFileSync(val('--zip')));
    else {
      const ev = JSON.parse(fs.readFileSync(val('--event'), 'utf8'));
      const body = String(ev.issue?.body || '');
      author ||= ev.issue?.user?.login || '';
      issue ||= ev.issue?.number;
      const urls = [...new Set(body.match(ATTACH_RE) || [])];
      if (!urls.length) {
        out.skip = 'no zip attachment';
        if (val('--out')) fs.writeFileSync(val('--out'), JSON.stringify(out));
        console.log('[asset-intake] no zip attachment, nothing to do');
        return;
      }
      zipUrl = urls[urls.length - 1];
      zipBytes = await download(zipUrl);
    }
    res = intake(zipBytes, { author });
  } catch (e) {
    res = { errors: [String(e.message || e)], warnings: [], results: [], files: [] };
  }
  const ok = !res.errors.length && res.doc?.id;
  const branch = ok && issue ? `asset-intake/issue-${Number(issue)}` : null;
  if (ok && args.includes('--write')) for (const f of res.files) {
    const p = path.join(ROOT, f.path);
    if (!p.startsWith(ROOT + path.sep)) throw new Error('path escape');
    fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, f.data);
  }
  Object.assign(out, { ok: !!ok, id: res.doc?.id || null, branch, files: res.files.map(f => f.path), errors: res.errors });
  const md = report(res, { branch, repo, zipUrl });
  if (val('--report')) fs.writeFileSync(val('--report'), md);
  if (val('--out')) fs.writeFileSync(val('--out'), JSON.stringify(out));
  console.log(md);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(e => { console.error(e); process.exit(1); });

#!/usr/bin/env node
// Cloudflare R2 분리 배포 자동화 스크립트 (T27)
// public/{chunks,avatar-assets,textures,zones,snu} 정적 자산을 SHA-256 차분 비교 후 R2 버킷에 증분 업로드.
// 사용:
//   node scripts/r2-deploy.mjs --dry-run
//   node scripts/r2-deploy.mjs --bucket seoulworld-rpg-assets --write-cors
//   node scripts/r2-deploy.mjs --only chunks,zones --concurrency 8

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const ALL_DIRS = ['chunks', 'korea', 'avatar-assets', 'textures', 'zones', 'snu'];

function parseArgs(argv) {
  const opts = {
    bucket: process.env.R2_BUCKET || 'seoulworld-rpg-assets',
    only: ALL_DIRS,
    manifestPath: process.env.R2_MANIFEST || '.cache/r2-manifest.json',
    concurrency: Number(process.env.R2_CONCURRENCY || 8),
    dryRun: false,
    force: false,
    writeCors: false,
    corsOut: 'dist/r2-cors.json',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--force') opts.force = true;
    else if (a === '--write-cors') opts.writeCors = true;
    else if (a === '--bucket' && argv[i + 1]) opts.bucket = argv[++i];
    else if (a === '--only' && argv[i + 1]) opts.only = argv[++i].split(',').map(s => s.trim()).filter(Boolean);
    else if (a === '--manifest' && argv[i + 1]) opts.manifestPath = argv[++i];
    else if (a === '--concurrency' && argv[i + 1]) opts.concurrency = Math.max(1, Number(argv[++i]) || 8);
    else if (a === '--cors-out' && argv[i + 1]) opts.corsOut = argv[++i];
  }
  return opts;
}

function contentTypeFor(key) {
  const ext = path.extname(key).toLowerCase();
  if (ext === '.json') return 'application/json; charset=utf-8';
  if (ext === '.bin') return 'application/octet-stream';
  if (ext === '.glb') return 'model/gltf-binary';
  if (ext === '.gltf') return 'model/gltf+json';
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.ktx2') return 'image/ktx2';
  if (ext === '.wasm') return 'application/wasm';
  if (ext === '.js' || ext === '.mjs') return 'application/javascript; charset=utf-8';
  return 'application/octet-stream';
}

// public/_headers 정책과 동일한 Cache-Control 매핑
function cacheControlFor(key) {
  if (key === 'chunks/manifest.json') return 'public, max-age=300, stale-while-revalidate=3600';
  if (key === 'chunks/terrain_overview.bin' || key === 'chunks/hlod.bin') {
    return 'public, max-age=86400, stale-while-revalidate=86400';
  }
  if (/^chunks\/(c_-?\d+_-?\d+\.bin|s_-?\d+_-?\d+\.json|height_-?\d+_-?\d+\.bin)$/.test(key)) {
    return 'public, max-age=604800, stale-while-revalidate=86400';
  }
  if (key === 'avatar-assets/manifest.json' || /^zones\/[^/]+\.json$/.test(key)) {
    return 'public, max-age=3600, stale-while-revalidate=86400';
  }
  if (/^(textures|snu)\//.test(key) || /^(avatar-assets|zones)\/.*\.glb$/.test(key)) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=86400, stale-while-revalidate=86400';
}

function collectFiles(publicRoot, dirs) {
  const out = [];
  const walk = (absDir, relPrefix) => {
    if (!fs.existsSync(absDir)) return;
    const entries = fs.readdirSync(absDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      const abs = path.join(absDir, ent.name);
      const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
      if (ent.isDirectory()) walk(abs, rel);
      else if (ent.isFile()) out.push({ abs, key: rel });
    }
  };
  for (const dir of dirs) {
    walk(path.join(publicRoot, dir), dir);
  }
  return out;
}

function sha256File(absPath) {
  const h = crypto.createHash('sha256');
  h.update(fs.readFileSync(absPath));
  return h.digest('hex');
}

function loadPrevManifest(manifestPath) {
  if (!fs.existsSync(manifestPath)) return { files: {} };
  try {
    const doc = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    return doc && typeof doc.files === 'object' ? doc : { files: {} };
  } catch {
    return { files: {} };
  }
}

const CORS_POLICY = [
  {
    AllowedOrigins: ['*'],
    AllowedMethods: ['GET', 'HEAD'],
    AllowedHeaders: ['*'],
    ExposeHeaders: ['ETag', 'Content-Length', 'Content-Type'],
    MaxAgeSeconds: 86400,
  },
];

async function runPool(items, concurrency, fn) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
}

async function main() {
  const t0 = Date.now();
  const opts = parseArgs(process.argv.slice(2));
  const publicRoot = path.resolve('public');

  if (opts.writeCors) {
    fs.mkdirSync(path.dirname(path.resolve(opts.corsOut)), { recursive: true });
    fs.writeFileSync(path.resolve(opts.corsOut), JSON.stringify(CORS_POLICY, null, 2) + '\n');
    console.log(`[r2] Wrote CORS policy -> ${opts.corsOut}`);
  }

  const prev = opts.force ? { files: {} } : loadPrevManifest(opts.manifestPath);
  const items = collectFiles(publicRoot, opts.only);

  let totalBytes = 0;
  let uploadBytes = 0;
  const byDir = {};
  const toUpload = [];
  const nextFiles = { ...prev.files };

  for (const it of items) {
    const topDir = it.key.split('/')[0];
    const size = fs.statSync(it.abs).size;
    const hash = sha256File(it.abs);
    const contentType = contentTypeFor(it.key);
    const cacheControl = cacheControlFor(it.key);
    totalBytes += size;
    if (!byDir[topDir]) byDir[topDir] = { files: 0, bytes: 0, dirty: 0 };
    byDir[topDir].files++;
    byDir[topDir].bytes += size;

    const prevEntry = prev.files[it.key];
    const changed = opts.force || !prevEntry || prevEntry.sha256 !== hash || prevEntry.cacheControl !== cacheControl || prevEntry.bucket !== opts.bucket;
    if (changed) {
      byDir[topDir].dirty++;
      uploadBytes += size;
      toUpload.push({ ...it, size, hash, contentType, cacheControl });
    }
    nextFiles[it.key] = { sha256: hash, size, contentType, cacheControl, bucket: opts.bucket };
  }

  const mb = v => (v / (1024 * 1024)).toFixed(2);
  console.log(`[r2] Bucket=${opts.bucket} | total=${items.length} files (${mb(totalBytes)} MB) | changed=${toUpload.length} (${mb(uploadBytes)} MB) | dryRun=${opts.dryRun}`);
  for (const [dir, s] of Object.entries(byDir)) {
    console.log(`  [${dir}] files=${s.files}, size=${mb(s.bytes)} MB, toUpload=${s.dirty}`);
  }
  for (const sample of toUpload.slice(0, 5)) {
    console.log(`  sample: ${sample.key} -> ct=${sample.contentType} | cc="${sample.cacheControl}"`);
  }

  if (opts.dryRun || toUpload.length === 0) {
    console.log(`[r2] ${opts.dryRun ? 'Dry-run complete (no uploads executed).' : 'Everything up to date (0 uploads needed).'}`);
    return;
  }

  if (opts.writeCors) {
    try {
      await execFileAsync('npx', ['--no-install', 'wrangler', 'r2', 'bucket', 'cors', 'set', opts.bucket, '--file', path.resolve(opts.corsOut)]);
      console.log(`[r2] Applied bucket CORS policy to ${opts.bucket}`);
    } catch (err) {
      console.warn(`[r2] Skipping live CORS apply (${err.message}); apply manually via wrangler r2 bucket cors set ${opts.bucket} --file ${opts.corsOut}`);
    }
  }

  let uploaded = 0;
  await runPool(toUpload, opts.concurrency, async item => {
    await execFileAsync('npx', [
      '--no-install', 'wrangler', 'r2', 'object', 'put',
      `${opts.bucket}/${item.key}`,
      '--file', item.abs,
      '--content-type', item.contentType,
      '--cache-control', item.cacheControl,
      '--remote',
    ]);
    uploaded++;
    if (uploaded % 100 === 0 || uploaded === toUpload.length) {
      console.log(`[r2] Uploaded ${uploaded}/${toUpload.length} files...`);
    }
  });

  fs.mkdirSync(path.dirname(path.resolve(opts.manifestPath)), { recursive: true });
  fs.writeFileSync(path.resolve(opts.manifestPath), JSON.stringify({
    updated: new Date().toISOString(),
    bucket: opts.bucket,
    files: nextFiles,
  }, null, 2));
  console.log(`[r2 DONE] Uploaded ${uploaded} objects in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

main().catch(err => {
  console.error('[r2 ERROR]', err);
  process.exit(1);
});

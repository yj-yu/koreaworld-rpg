#!/usr/bin/env node
// Offline dual invisible 3D GLB watermarker for KO-OP own-work assets.
// Usage:
//   node scripts/watermark-assets.mjs --file <path> [--id <publicRel>] [--check] [--json]
//   node scripts/watermark-assets.mjs --register <path ...>   mark these files and update only their registry entries
//   node scripts/watermark-assets.mjs --all [--check] [--registry <path>] [--json]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_REGISTRY_REL,
  WATERMARK_ATTRIBUTION,
  WATERMARK_LICENSE,
  WATERMARK_PROJECT,
  WATERMARK_REPO,
  WATERMARK_VERSION,
  isExcludedPublicPath,
  listTargetGlbs,
  loadExcludedManifestPaths,
  normalizePublicRel,
  watermarkGlbBuffer,
} from './lib/glb-watermark.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

export function watermarkFile(filePath, { rootDir = ROOT, relPublicPath = null, checkOnly = false, excludedSet = null } = {}) {
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(rootDir, filePath);
  const excl = excludedSet || loadExcludedManifestPaths(rootDir);
  const absRel = normalizePublicRel(abs, rootDir);
  let realRel = absRel;
  try {
    realRel = normalizePublicRel(fs.realpathSync(abs), rootDir);
  } catch {
    // Non-existent path will surface on readFileSync below unless already excluded.
  }
  const rel = relPublicPath ? normalizePublicRel(relPublicPath) : absRel;

  if (isExcludedPublicPath(absRel, excl) || isExcludedPublicPath(realRel, excl) || isExcludedPublicPath(rel, excl)) {
    const blockedPath = isExcludedPublicPath(absRel, excl)
      ? absRel
      : (isExcludedPublicPath(realRel, excl) ? realRel : rel);
    return {
      skipped: true,
      refused: true,
      reason: 'excluded-third-party',
      path: blockedPath,
      changed: false,
    };
  }

  const rawBuf = fs.readFileSync(abs);
  const res = watermarkGlbBuffer(rawBuf, rel);
  if (res.changed && !checkOnly) {
    fs.writeFileSync(abs, res.buffer);
  }
  return {
    skipped: false,
    refused: false,
    path: rel,
    ...res,
  };
}

export function buildRegistryEntry(res) {
  const entry = {
    path: res.path,
    watermarkId: res.watermarkId,
    sha256: res.sha256,
    bytes: res.bytes,
    license: res.license,
    mode: res.mode,
    geomStep: res.geomStep,
    geomMask: res.geomMask,
    geomBits: res.geomBits,
    matchedBits: res.matchedBits,
    matchRate: res.matchRate,
    zScore: res.zScore,
    tris: res.tris,
  };
  if (Array.isArray(res.quantTransforms) && res.quantTransforms.length > 0) {
    entry.quantTransforms = res.quantTransforms;
  }
  return entry;
}

export function watermarkAll({ rootDir = ROOT, checkOnly = false, registryPath = null } = {}) {
  const excludedSet = loadExcludedManifestPaths(rootDir);
  const targets = listTargetGlbs(rootDir);
  const entries = [];
  let changedFiles = 0;
  let layer2Count = 0;
  let archCount = 0;

  for (const rel of targets) {
    const abs = path.join(rootDir, 'public', rel);
    const res = watermarkFile(abs, { rootDir, relPublicPath: rel, checkOnly, excludedSet });
    if (res.changed) changedFiles++;
    if (res.mode === 'layer1-unit-arch') archCount++;
    else layer2Count++;
    entries.push(buildRegistryEntry(res));
  }

  const registry = {
    version: WATERMARK_VERSION,
    project: WATERMARK_PROJECT,
    repo: WATERMARK_REPO,
    license: WATERMARK_LICENSE,
    attribution: WATERMARK_ATTRIBUTION,
    totalAssets: entries.length,
    layer2Assets: layer2Count,
    unitArchAssets: archCount,
    assets: entries,
  };

  const regAbs = registryPath
    ? (path.isAbsolute(registryPath) ? registryPath : path.resolve(rootDir, registryPath))
    : path.join(rootDir, DEFAULT_REGISTRY_REL);
  const regText = JSON.stringify(registry, null, 2) + '\n';
  let registryChanged = true;
  if (fs.existsSync(regAbs)) {
    const prev = fs.readFileSync(regAbs, 'utf8');
    if (prev === regText) registryChanged = false;
  }
  if (!checkOnly && registryChanged) {
    fs.mkdirSync(path.dirname(regAbs), { recursive: true });
    fs.writeFileSync(regAbs, regText, 'utf8');
  }

  return {
    total: entries.length,
    layer2Assets: layer2Count,
    unitArchAssets: archCount,
    changedFiles,
    registryChanged,
    registryPath: path.relative(rootDir, regAbs).replace(/\\/g, '/'),
    registry,
  };
}

// New or changed files only: every other file and registry entry stays as it is.
export function registerFiles(files, { rootDir = ROOT, registryPath = path.join(rootDir, DEFAULT_REGISTRY_REL) } = {}) {
  const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8')), assets = new Map(registry.assets.map(a => [a.path, a]));
  for (const f of files) {
    const res = watermarkFile(f, { rootDir });
    if (res.refused) throw new Error(`excluded third-party path: ${res.path}`);
    assets.set(res.path, buildRegistryEntry(res));
  }
  registry.assets = [...assets.values()].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  registry.totalAssets = registry.assets.length;
  registry.unitArchAssets = registry.assets.filter(a => a.mode === 'layer1-unit-arch').length;
  registry.layer2Assets = registry.totalAssets - registry.unitArchAssets;
  fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2) + '\n', 'utf8');
  return registry;
}

function parseArgs(argv) {
  const opts = { all: false, check: false, json: false, file: null, id: null, registry: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all') opts.all = true;
    else if (a === '--check') opts.check = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--register') opts.register = argv.splice(i + 1);
    else if (a === '--file') opts.file = argv[++i];
    else if (a === '--id') opts.id = argv[++i];
    else if (a === '--registry') opts.registry = argv[++i];
    else if (a === '--help' || a === '-h') opts.help = true;
    else throw new Error(`Unknown argument: ${a}`);
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.all && !opts.file && !opts.register)) {
    console.log(
      'Usage:\n' +
      '  node scripts/watermark-assets.mjs --file <path> [--id <publicRel>] [--check] [--json]\n' +
      '  node scripts/watermark-assets.mjs --register <path ...>\n' +
      '  node scripts/watermark-assets.mjs --all [--check] [--registry <path>] [--json]'
    );
    process.exit(opts.help ? 0 : 1);
  }

  if (opts.register) {
    const { totalAssets } = registerFiles(opts.register);
    console.log(`[watermark-assets] registered ${opts.register.length} files, ${totalAssets} in the registry`);
    return;
  }

  if (opts.file) {
    const res = watermarkFile(opts.file, {
      rootDir: ROOT,
      relPublicPath: opts.id,
      checkOnly: opts.check,
    });
    if (res.refused) {
      if (opts.json) console.log(JSON.stringify(res, null, 2));
      else console.error(`[watermark-assets] REFUSED excluded third-party path: ${res.path}`);
      process.exit(2);
    }
    const summary = {
      path: res.path,
      changed: res.changed,
      checkOnly: opts.check,
      mode: res.mode,
      watermarkId: res.watermarkId,
      bytes: res.bytes,
      sha256: res.sha256,
      geomStep: res.geomStep,
      geomMask: res.geomMask,
      geomBits: res.geomBits,
      matchedBits: res.matchedBits,
      matchRate: res.matchRate,
      zScore: res.zScore,
      tris: res.tris,
    };
    if (opts.json) console.log(JSON.stringify(summary, null, 2));
    else {
      console.log(
        `[watermark-assets] ${opts.check ? 'CHECK' : 'WRITE'} ${res.path}: ` +
        `changed=${res.changed} mode=${res.mode} bytes=${res.bytes} ` +
        `bits=${res.matchedBits}/${res.geomBits} z=${res.zScore}`
      );
    }
    if (opts.check && res.changed) process.exit(1);
    return;
  }

  const out = watermarkAll({
    rootDir: ROOT,
    checkOnly: opts.check,
    registryPath: opts.registry,
  });
  const summary = {
    total: out.total,
    layer2Assets: out.layer2Assets,
    unitArchAssets: out.unitArchAssets,
    changedFiles: out.changedFiles,
    registryChanged: out.registryChanged,
    registryPath: out.registryPath,
    checkOnly: opts.check,
  };
  if (opts.json) console.log(JSON.stringify(summary, null, 2));
  else {
    console.log(
      `[watermark-assets] ${opts.check ? 'CHECK' : 'ALL'} total=${out.total} ` +
      `(layer2=${out.layer2Assets}, unitArch=${out.unitArchAssets}) ` +
      `changedFiles=${out.changedFiles} registryChanged=${out.registryChanged}`
    );
  }
  if (opts.check && (out.changedFiles > 0 || out.registryChanged)) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}

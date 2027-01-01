#!/usr/bin/env node
// Forensic verifier for KO-OP dual invisible 3D GLB watermarks (Layer 1 metadata + Layer 2 blind/registry parity).
// Usage:
//   node scripts/verify-asset-watermark.mjs --file <path> [--blind] [--registry <path>] [--json]
//   node scripts/verify-asset-watermark.mjs --all [--blind] [--registry <path>] [--json]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_REGISTRY_REL,
  WATERMARK_PROJECT,
  inspectLayer1Metadata,
  isUnitArchPath,
  listExcludedThirdPartyGlbs,
  listTargetGlbs,
  parseGlbBuffer,
  sha256Hex,
  verifyGlbBuffer,
} from './lib/glb-watermark.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

export function loadRegistry(registryPath, rootDir = ROOT) {
  const abs = path.isAbsolute(registryPath) ? registryPath : path.resolve(rootDir, registryPath);
  if (!fs.existsSync(abs)) return null;
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

export function verifyFile(filePath, { rootDir = ROOT, blind = false, registry = null } = {}) {
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(rootDir, filePath);
  const buf = fs.readFileSync(abs);
  const res = verifyGlbBuffer(buf, { blind, registry });
  return {
    file: path.relative(rootDir, abs).replace(/\\/g, '/'),
    ...res,
  };
}

export function verifyThirdPartyUntouched(rootDir = ROOT, registry = null) {
  const thirdParty = listExcludedThirdPartyGlbs(rootDir);
  const regPaths = new Set((registry?.assets || []).map(a => a.path));
  const violations = [];

  for (const rel of thirdParty) {
    if (regPaths.has(rel)) {
      violations.push(`${rel}: listed in watermark registry`);
    }
    const abs = path.join(rootDir, 'public', rel);
    const buf = fs.readFileSync(abs);
    const { json, bin } = parseGlbBuffer(buf);
    const l1 = inspectLayer1Metadata(json, bin);
    if (l1.present) {
      violations.push(`${rel}: contains koopWatermark metadata`);
    }
    if (typeof l1.copyright === 'string' && l1.copyright.includes(WATERMARK_PROJECT)) {
      violations.push(`${rel}: contains KO-OP asset.copyright`);
    }
  }
  return { checked: thirdParty.length, violations };
}

export function verifyAll({ rootDir = ROOT, blind = false, registryPath = null } = {}) {
  const targets = listTargetGlbs(rootDir);
  const regRel = registryPath || DEFAULT_REGISTRY_REL;
  const registry = loadRegistry(regRel, rootDir);
  const regMap = new Map((registry?.assets || []).map(a => [a.path, a]));

  const failures = [];
  const registryErrors = [];
  let passedCount = 0;
  let layer2Passed = 0;
  let unitArchPassed = 0;
  let unitArchExempt = 0;
  let minZ = Infinity;

  if (!registry) {
    registryErrors.push(`Missing registry file: ${regRel}`);
  } else {
    if (registry.totalAssets !== targets.length || registry.assets.length !== targets.length) {
      registryErrors.push(
        `Registry asset count mismatch: registry=${registry.assets.length}, targets=${targets.length}`
      );
    }
    for (const p of regMap.keys()) {
      if (!targets.includes(p)) registryErrors.push(`Registry contains non-target path: ${p}`);
    }
  }

  for (const rel of targets) {
    const abs = path.join(rootDir, 'public', rel);
    const buf = fs.readFileSync(abs);

    // In --all --blind mode, unit-arch GLBs are Layer-2-exempt by design; check registry integrity and skip Layer 2 scan.
    if (blind && isUnitArchPath(rel)) {
      let ok = true;
      const errs = [];
      const sha = sha256Hex(buf);
      if (registry) {
        const regEntry = regMap.get(rel);
        if (!regEntry) {
          ok = false;
          errs.push('missing from registry');
        } else {
          if (regEntry.sha256 !== sha) {
            ok = false;
            errs.push(`registry sha256 mismatch (${regEntry.sha256} !== ${sha})`);
          }
          if (regEntry.bytes !== buf.length) {
            ok = false;
            errs.push(`registry bytes mismatch (${regEntry.bytes} !== ${buf.length})`);
          }
        }
      }
      if (ok) {
        passedCount++;
        unitArchExempt++;
      } else {
        failures.push({
          path: rel,
          errors: errs,
          layer1: { present: false, valid: false, skipped: true },
          layer2: { passed: true, exempt: true, method: 'unit-arch-exempt' },
        });
      }
      continue;
    }

    const res = verifyGlbBuffer(buf, { blind, registry: blind ? null : registry });

    const isUnitArch = !blind && res.mode === 'layer1-unit-arch';
    let ok = res.passed;
    const errs = [];

    if (!ok) {
      errs.push(
        `watermark verification failed (l1=${res.layer1.valid}, l2=${res.layer2.passed}, ` +
        `bits=${res.layer2.matchedBits}/${res.layer2.carrierBits}, z=${res.layer2.zScore})`
      );
    }

    if (registry) {
      const regEntry = regMap.get(rel);
      if (!regEntry) {
        ok = false;
        errs.push('missing from registry');
      } else {
        if (regEntry.sha256 !== res.sha256) {
          ok = false;
          errs.push(`registry sha256 mismatch (${regEntry.sha256} !== ${res.sha256})`);
        }
        if (regEntry.bytes !== res.bytes) {
          ok = false;
          errs.push(`registry bytes mismatch (${regEntry.bytes} !== ${res.bytes})`);
        }
        if (!blind && res.layer1.koopWatermark && regEntry.watermarkId !== res.layer1.koopWatermark.id) {
          ok = false;
          errs.push(`registry watermarkId mismatch`);
        }
      }
    }

    if (ok) {
      passedCount++;
      if (isUnitArch) unitArchPassed++;
      else {
        layer2Passed++;
        if (res.layer2.carrierBits >= 48 && res.layer2.zScore < minZ) minZ = res.layer2.zScore;
      }
    } else {
      failures.push({ path: rel, errors: errs, layer1: res.layer1, layer2: res.layer2 });
    }
  }

  const thirdParty = verifyThirdPartyUntouched(rootDir, registry);
  const passed = failures.length === 0 && registryErrors.length === 0 && thirdParty.violations.length === 0;

  return {
    passed,
    totalTargets: targets.length,
    passedCount,
    layer2Passed,
    unitArchPassed,
    unitArchExempt,
    minLargeAssetZ: Number.isFinite(minZ) ? minZ : 0,
    failures,
    registryErrors,
    thirdPartyChecked: thirdParty.checked,
    thirdPartyViolations: thirdParty.violations,
  };
}

function parseArgs(argv) {
  const opts = { all: false, blind: false, json: false, file: null, registry: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all') opts.all = true;
    else if (a === '--blind') opts.blind = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--file') opts.file = argv[++i];
    else if (a === '--registry') opts.registry = argv[++i];
    else if (a === '--help' || a === '-h') opts.help = true;
    else throw new Error(`Unknown argument: ${a}`);
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.all && !opts.file)) {
    console.log(
      'Usage:\n' +
      '  node scripts/verify-asset-watermark.mjs --file <path> [--blind] [--registry <path>] [--json]\n' +
      '  node scripts/verify-asset-watermark.mjs --all [--blind] [--registry <path>] [--json]'
    );
    process.exit(opts.help ? 0 : 1);
  }

  if (opts.file) {
    const registry = opts.registry ? loadRegistry(opts.registry, ROOT) : null;
    const res = verifyFile(opts.file, { rootDir: ROOT, blind: opts.blind, registry });
    if (opts.json) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(
        `[verify-asset-watermark] ${res.passed ? 'PASS' : 'FAIL'} ${res.file} ` +
        `(mode=${res.mode}, l1=${res.layer1.valid}, l2=${res.layer2.passed}, ` +
        `method=${res.layer2.method}, step=${res.layer2.step}, mask=${res.layer2.mask}, ` +
        `bits=${res.layer2.matchedBits}/${res.layer2.carrierBits}, rate=${res.layer2.matchRate}, z=${res.layer2.zScore})`
      );
    }
    process.exit(res.passed ? 0 : 1);
  }

  const out = verifyAll({
    rootDir: ROOT,
    blind: opts.blind,
    registryPath: opts.registry,
  });
  if (opts.json) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    console.log(
      `[verify-asset-watermark] ${out.passed ? 'PASS' : 'FAIL'} ` +
      `targets=${out.passedCount}/${out.totalTargets} (layer2=${out.layer2Passed}, unitArch=${out.unitArchPassed}, ` +
      `unitArchExempt=${out.unitArchExempt}, minLargeZ=${out.minLargeAssetZ}) ` +
      `thirdPartyClean=${out.thirdPartyChecked - out.thirdPartyViolations.length}/${out.thirdPartyChecked}`
    );
    for (const e of out.registryErrors) console.error('  registry error:', e);
    for (const v of out.thirdPartyViolations) console.error('  third-party violation:', v);
    for (const f of out.failures.slice(0, 20)) console.error('  asset failure:', f.path, f.errors.join('; '));
  }
  process.exit(out.passed ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}

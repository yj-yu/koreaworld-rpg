#!/usr/bin/env node
// V-World WFS 2.0 NGII Precision Road Map (정밀도로지도) GeoJSON 수집기 -> KO-OP ngii-hdmap JSON
// 사용법:
//   node scripts/fetch-vworld-hdmap.mjs --preset=major-cities --dry-run
//   node scripts/fetch-vworld-hdmap.mjs --preset=seoul --resume
//   node scripts/fetch-vworld-hdmap.mjs --preset=korea --resume --max-requests=5000
//   node scripts/fetch-vworld-hdmap.mjs --region=busan,daegu --resume
//   node scripts/fetch-vworld-hdmap.mjs --bbox=S,W,N,E --out=raw/ngii-hdmap/vworld-hdmap.json
// 필요 환경변수: VWORLD_API_KEY (선택: VWORLD_DOMAIN, --dry-run 실행 시 키 불필요)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VWORLD_HDMAP_LAYERS,
  resolveHdMapLayerKey,
  resolvePresetRegions,
  splitBbox,
  buildWfsUrl,
  convertWfsGeoJsonToHdMap,
  mergeHdMapOutputs,
  loadCheckpoint,
  saveCheckpoint,
  tileKey,
  isTileCompleted,
  markTileCompleted,
} from './lib/vworld-hdmap.js';

function loadDotEnv(envPath = '.env') {
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

function redactSecret(text, secret) {
  let out = String(text || '');
  if (secret) out = out.split(secret).join('[REDACTED]');
  return out.replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]');
}

function parseServiceException(body) {
  const m = String(body || '').match(/<(?:\w+:)?ExceptionText[^>]*>([\s\S]*?)<\/(?:\w+:)?ExceptionText>/i)
    || String(body || '').match(/<ServiceException[^>]*>([\s\S]*?)<\/ServiceException>/i);
  return m ? m[1].replace(/\s+/g, ' ').trim() : null;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function writeJsonAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2));
  fs.renameSync(tmpPath, filePath);
}

/**
 * Fetch a single V-World WFS GeoJSON tile with retry and rate-limit backoff.
 */
export async function fetchWfsTile({
  typename,
  bbox,
  key,
  domain = 'http://localhost:5199',
  maxFeatures = 1000,
  retries = 3,
  timeoutMs = 20000,
  fetchImpl = fetch,
}) {
  const url = buildWfsUrl({ typename, bbox, key, domain, maxFeatures });

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      // V-World checks the key against the HTTP Referer (the registered service URL); the domain
      // query parameter alone is rejected with INCORRECT_KEY when no Referer is sent (2026-12-13).
      const referer = /^https?:\/\//.test(domain) ? (domain.endsWith('/') ? domain : `${domain}/`) : `http://${domain}/`;
      const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs), redirect: 'error', headers: { Referer: referer } });
      if (res.status === 429 || res.status >= 500) {
        if (attempt === retries) throw new Error(`HTTP ${res.status}`);
        const retryAfter = Number(res.headers?.get?.('retry-after'));
        const backoff = Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : 1000 * (2 ** attempt);
        await sleep(backoff);
        continue;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const raw = await res.text();
      const trimmed = raw.trim();
      if (!trimmed) throw new Error('Empty V-World WFS response');

      if (trimmed.startsWith('<')) {
        const exc = parseServiceException(trimmed);
        throw new Error(`V-World WFS exception: ${exc || 'XML response instead of GeoJSON'}`);
      }

      const json = JSON.parse(trimmed);
      if (json?.response?.status === 'ERROR') {
        const msg = json.response.error?.text || 'UNKNOWN';
        throw new Error(`V-World WFS error: ${msg}`);
      }
      if (json?.type === 'FeatureCollection' && Array.isArray(json.features)) {
        return json;
      }
      if (Array.isArray(json?.features)) {
        return { ...json, type: 'FeatureCollection' };
      }
      throw new Error('Expected a V-World WFS feature collection');
    } catch (err) {
      const safeMsg = redactSecret(err?.message || String(err), key);
      if (attempt === retries) {
        throw new Error(safeMsg);
      }
      await sleep(1000 * (2 ** attempt));
    }
  }
  throw new Error('Invalid retry count');
}

/**
 * Parse CLI arguments for fetch-vworld-hdmap.
 */
export function parseCliArgs(argv = process.argv.slice(2), env = process.env) {
  const findOpt = name => argv.find(a => a.startsWith(`--${name}=`));
  const opt = (name, def) => {
    const f = findOpt(name);
    return f ? f.slice(name.length + 3) : def;
  };
  const flag = name => argv.includes(`--${name}`) || opt(name, '') === 'true';

  const preset = opt('preset', null);
  const region = opt('region', null);
  const hasBbox = Boolean(findOpt('bbox'));
  const hasOut = Boolean(findOpt('out'));
  const hasOutDir = Boolean(findOpt('out-dir'));

  if (preset && region) {
    throw new Error('Cannot combine --preset and --region. Use either --preset=<name> or --region=<id1,id2>.');
  }

  let regions;
  if (preset) {
    regions = resolvePresetRegions(preset);
  } else if (region) {
    regions = resolvePresetRegions(region);
  } else {
    const bboxStr = opt('bbox', '37.492,127.020,37.504,127.036');
    const bbox = bboxStr.split(',').map(Number);
    if (bbox.length !== 4 || bbox.some(v => !Number.isFinite(v)) || bbox[0] >= bbox[2] || bbox[1] >= bbox[3]) {
      throw new Error('Invalid --bbox format. Expected --bbox=S,W,N,E with S < N and W < E');
    }
    regions = resolvePresetRegions(null, bbox);
  }

  const layersStr = opt('layers', 'links,surfaceLines,surfaceMarks,signals');
  const rawLayers = layersStr.trim().toLowerCase() === 'all'
    ? Object.keys(VWORLD_HDMAP_LAYERS)
    : layersStr.split(',').map(s => s.trim()).filter(Boolean);

  const layers = [];
  for (const name of rawLayers) {
    const key = resolveHdMapLayerKey(name);
    if (!key) {
      throw new Error(`Unknown HD Map layer "${name}". Available: ${Object.keys(VWORLD_HDMAP_LAYERS).join(', ')}`);
    }
    if (!layers.includes(key)) layers.push(key);
  }
  if (!layers.length) {
    throw new Error('At least one layer must be specified via --layers');
  }

  const tileDeg = Number(opt('tile', '0.005'));
  if (!Number.isFinite(tileDeg) || tileDeg <= 0) {
    throw new Error(`Invalid --tile value: ${tileDeg}`);
  }

  const maxFeatures = Number(opt('max-features', '1000'));
  if (!Number.isInteger(maxFeatures) || maxFeatures < 1) {
    throw new Error(`Invalid --max-features value: ${maxFeatures}`);
  }

  const delayMs = Number(opt('delay', '150'));
  if (!Number.isFinite(delayMs) || delayMs < 0) {
    throw new Error(`Invalid --delay value: ${delayMs}`);
  }

  const maxRequestsRaw = opt('max-requests', null);
  let maxRequests = null;
  if (maxRequestsRaw !== null && maxRequestsRaw !== '') {
    const parsedMax = Number(maxRequestsRaw);
    if (!Number.isInteger(parsedMax) || parsedMax < 1) {
      throw new Error(`Invalid --max-requests value: ${maxRequestsRaw}`);
    }
    maxRequests = parsedMax;
  }

  const resume = flag('resume');
  const dryRun = flag('dry-run');
  const explicitSplit = flag('split-by-region');
  const splitByRegion = regions.length > 1
    || explicitSplit
    || hasOutDir
    || (Boolean(preset || region) && !hasOut && !hasBbox);

  const out = opt('out', 'raw/ngii-hdmap/vworld-hdmap.json');
  const outDir = opt('out-dir', 'raw/ngii-hdmap/vworld');
  const domain = opt('domain', env.VWORLD_DOMAIN || 'http://localhost:5199');

  return {
    preset,
    region,
    regions,
    bbox: regions[0].bbox,
    layers,
    tileDeg,
    maxFeatures,
    delayMs,
    maxRequests,
    resume,
    dryRun,
    splitByRegion,
    out,
    outDir,
    domain,
  };
}

function countRegionCompleted(checkpoint, regionId, layers, tileCount) {
  let done = 0;
  for (const layerKey of layers) {
    for (let i = 0; i < tileCount; i++) {
      if (isTileCompleted(checkpoint, regionId, layerKey, i)) done++;
    }
  }
  return done;
}

function readJsonIfExists(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) return null;
  return JSON.parse(raw);
}

/**
 * Execute a V-World HD Map fetch job (or dry-run plan) with checkpoint/resume and max-requests cap.
 */
export async function runFetchJob(cfg, {
  key = null,
  fetchImpl = fetch,
  retries = 3,
  timeoutMs = 20000,
  log = console.log,
  warn = console.warn,
} = {}) {
  const checkpointPath = cfg.splitByRegion
    ? path.join(cfg.outDir, 'checkpoint.json')
    : `${cfg.out}.checkpoint.json`;
  const indexPath = cfg.splitByRegion ? path.join(cfg.outDir, 'index.json') : null;

  const checkpoint = cfg.resume
    ? loadCheckpoint(checkpointPath)
    : { version: 1, updatedAt: null, completed: {}, meta: {} };

  // The checkpoint indexes tiles by number. A different grid can put the
  // same tile number in a different district and hide a missing request.
  const bounds = { ...checkpoint.meta?.bounds };
  if (cfg.resume && checkpoint.meta?.tileDeg && Number(checkpoint.meta.tileDeg) !== cfg.tileDeg) {
    throw new Error('Checkpoint uses a different --tile. Start in a fresh output location.');
  }
  for (const region of cfg.regions) {
    if (bounds[region.id] && bounds[region.id].join() !== region.bbox.join()) {
      throw new Error(`Checkpoint bbox differs for ${region.id}. Start in a fresh output location.`);
    }
    bounds[region.id] = region.bbox;
  }
  // Older checkpoints counted pages at the service cap as complete.
  if (cfg.resume && !checkpoint.meta?.bounds) {
    for (const [id, record] of Object.entries(checkpoint.completed)) {
      if (record.count >= Math.min(1000, cfg.maxFeatures)) delete checkpoint.completed[id];
    }
  }
  checkpoint.meta = {
    ...checkpoint.meta,
    bounds,
    tileDeg: cfg.tileDeg,
    layers: cfg.layers,
    preset: cfg.preset || cfg.region || 'custom',
  };

  const plan = cfg.regions.map(region => {
    const tiles = splitBbox(region.bbox, cfg.tileDeg);
    const totalReq = tiles.length * cfg.layers.length;
    const completedReq = cfg.resume ? countRegionCompleted(checkpoint, region.id, cfg.layers, tiles.length) : 0;
    return {
      region,
      tiles,
      tileCount: tiles.length,
      totalRequests: totalReq,
      completedRequests: completedReq,
      remainingRequests: totalReq - completedReq,
    };
  });

  const totalTiles = plan.reduce((s, p) => s + p.tileCount, 0);
  const totalRequests = plan.reduce((s, p) => s + p.totalRequests, 0);
  const initialCompleted = plan.reduce((s, p) => s + p.completedRequests, 0);
  const initialRemaining = totalRequests - initialCompleted;

  if (cfg.dryRun) {
    log(
      `[vworld-hdmap] Dry-run plan: ${plan.length} region(s), ${cfg.layers.length} layer(s) ` +
      `(${cfg.layers.join(', ')}), tile=${cfg.tileDeg} deg`
    );
    for (const item of plan) {
      const r = item.region;
      const doneNote = cfg.resume ? `, completed=${item.completedRequests}/${item.totalRequests}` : '';
      log(
        `[vworld-hdmap]   - ${r.id} (${r.nameKo} / ${r.nameEn}): ` +
        `bbox=[${r.bbox.join(',')}], tiles=${item.tileCount}, requests=${item.totalRequests}${doneNote}`
      );
    }
    log(
      `[vworld-hdmap] Total: ${totalTiles} tiles, ${totalRequests} WFS requests` +
      (cfg.resume ? ` (${initialCompleted} completed, ${initialRemaining} remaining)` : '') +
      (cfg.maxRequests !== null ? `, per-run cap=${cfg.maxRequests}` : '')
    );
    log(
      `[vworld-hdmap] Output target: ${cfg.splitByRegion ? `${cfg.outDir}/<regionId>.json` : cfg.out}`
    );
    return {
      dryRun: true,
      layers: cfg.layers,
      tileDeg: cfg.tileDeg,
      totalTiles,
      totalRequests,
      completedRequests: initialCompleted,
      remainingRequests: initialRemaining,
      checkpointPath,
      indexPath,
      regions: plan.map(p => ({
        id: p.region.id,
        nameKo: p.region.nameKo,
        nameEn: p.region.nameEn,
        bbox: p.region.bbox,
        tiles: p.tileCount,
        totalRequests: p.totalRequests,
        completedRequests: p.completedRequests,
        remainingRequests: p.remainingRequests,
      })),
    };
  }

  if (!key) {
    throw new Error('Missing VWORLD_API_KEY. Set VWORLD_API_KEY in your environment or .env (see docs/NGII-HDMAP-GUIDE.md).');
  }

  log(
    `[vworld-hdmap] Starting fetch: ${plan.length} region(s), ${cfg.layers.length} layer(s), ` +
    `${totalTiles} tiles, ${totalRequests} total WFS requests` +
    (cfg.resume ? ` (${initialCompleted} already done, ${initialRemaining} remaining)` : '') +
    (cfg.maxRequests !== null ? `, max-requests=${cfg.maxRequests}` : '')
  );

  let requestsMade = 0;
  let skippedTiles = 0;
  let cappedTiles = 0;
  let stoppedByMaxRequests = false;
  const regionSummaries = [];

  for (const item of plan) {
    const { region, tiles } = item;
    const regionOutPath = cfg.splitByRegion
      ? path.join(cfg.outDir, `${region.id}.json`)
      : cfg.out;

    let currentHdMap = cfg.resume ? readJsonIfExists(regionOutPath) : null;
    if (!currentHdMap && item.completedRequests && cfg.layers.some(layer =>
      tiles.some((_, i) => checkpoint.completed[tileKey(region.id, layer, i)]?.count > 0))) {
      throw new Error(`Missing output for ${region.id}. Restore it or start in a fresh output location.`);
    }
    if (currentHdMap?.bbox && currentHdMap.bbox.join() !== region.bbox.join()) {
      throw new Error(`Existing output bbox differs for ${region.id}. Start in a fresh output location.`);
    }
    let cappedInRegion = 0;
    let pendingLayerResults = {};
    let pendingCount = 0;

    const flushRegion = () => {
      if (pendingCount > 0) {
        const incoming = convertWfsGeoJsonToHdMap(pendingLayerResults, {
          bbox: region.bbox,
          region: { id: region.id, nameKo: region.nameKo, nameEn: region.nameEn },
        });
        if (incoming.measured) {
          currentHdMap = currentHdMap ? mergeHdMapOutputs(currentHdMap, incoming) : incoming;
          writeJsonAtomic(regionOutPath, currentHdMap);
        }
        pendingLayerResults = {};
        pendingCount = 0;
      }
      if (cfg.splitByRegion || cfg.resume || stoppedByMaxRequests || cappedInRegion) {
        saveCheckpoint(checkpointPath, checkpoint);
      }
    };

    if (!stoppedByMaxRequests) {
      log(
        `[vworld-hdmap] Region ${region.id} (${region.nameKo}): ${cfg.layers.length} layers x ${tiles.length} tiles ` +
        `(bbox=${region.bbox.join(',')}, tile=${cfg.tileDeg} deg)`
      );

      for (const layerKey of cfg.layers) {
        const typename = VWORLD_HDMAP_LAYERS[layerKey];
        const collections = [];
        let rawCount = 0;
        let fetchedInLayer = 0;
        let skippedInLayer = 0;

        for (let i = 0; i < tiles.length; i++) {
          if (cfg.resume && isTileCompleted(checkpoint, region.id, layerKey, i)) {
            skippedTiles++;
            skippedInLayer++;
            continue;
          }
          if (cfg.maxRequests !== null && requestsMade >= cfg.maxRequests) {
            stoppedByMaxRequests = true;
            break;
          }

          let fc;
          try {
            fc = await fetchWfsTile({
              typename,
              bbox: tiles[i],
              key,
              domain: cfg.domain,
              maxFeatures: cfg.maxFeatures,
              retries,
              timeoutMs,
              fetchImpl,
            });
          } catch (err) {
            if (collections.length > 0) {
              pendingLayerResults[layerKey] = (pendingLayerResults[layerKey] || []).concat(collections);
              pendingCount += collections.length;
            }
            flushRegion();
            throw err;
          }

          requestsMade++;
          fetchedInLayer++;
          const count = fc.features.length;
          rawCount += count;
          // The service can cap a page below maxFeatures. Keep its useful
          // geometries, but leave the tile pending until a full response.
          if (count >= Math.min(cfg.maxFeatures, 1000) ||
              Number(fc.numberMatched) > count || Number(fc.totalFeatures) > count ||
              Number(fc.numberReturned) > count) {
            cappedTiles++;
            cappedInRegion++;
            warn(
              `[vworld-hdmap] Incomplete: ${region.id}/${layerKey} tile ${i + 1}/${tiles.length} returned ${count} features`
            );
          } else markTileCompleted(checkpoint, region.id, layerKey, i, { count });
          collections.push(fc);

          if (cfg.delayMs > 0 && (i + 1 < tiles.length) && (cfg.maxRequests === null || requestsMade < cfg.maxRequests)) {
            await sleep(cfg.delayMs);
          }
        }

        if (collections.length > 0) {
          pendingLayerResults[layerKey] = (pendingLayerResults[layerKey] || []).concat(collections);
          pendingCount += collections.length;
        }
        if (fetchedInLayer > 0 || skippedInLayer > 0) {
          log(
            `[vworld-hdmap]   ${region.id}/${layerKey} (${typename}): ${rawCount} raw features ` +
            `(fetched=${fetchedInLayer}, skipped=${skippedInLayer}, total=${tiles.length})`
          );
        }

        // Flush progress after each layer so interruption loses minimal work
        if (pendingCount > 0) {
          flushRegion();
        }
        if (stoppedByMaxRequests) break;
      }

      if (!stoppedByMaxRequests) {
        flushRegion();
      }
    }

    const doneNow = countRegionCompleted(checkpoint, region.id, cfg.layers, tiles.length);
    const st = currentHdMap?.stats || null;
    if (!cfg.splitByRegion && !stoppedByMaxRequests && !currentHdMap?.measured) {
      throw new Error('No usable features returned. Check the layer names and area. Output not written.');
    }
    if (st?.missingZ) warn(`[vworld-hdmap] Missing elevation at ${st.missingZ} vertices. Preserved as null.`);
    if (st && (!stoppedByMaxRequests || doneNow > item.completedRequests)) {
      log(
        `[vworld-hdmap] Saved -> ${regionOutPath} ` +
        `(nodes=${st.nodes}, links=${st.links}, lineMarks=${st.lineMarks}, stopLines=${st.stopLines}, ` +
        `surfaceMarks=${st.surfaceMarks}, crosswalks=${st.crosswalks}, turnArrows=${st.turnArrows}, ` +
        `signals=${st.signals}, driveways=${st.driveways}, sidewalks=${st.sidewalks}, speedBumps=${st.speedBumps}, ` +
        `elev=${st.elevRange ? `${st.elevRange.min}..${st.elevRange.max}m` : 'n/a'})`
      );
    }

    regionSummaries.push({
      id: region.id,
      nameKo: region.nameKo,
      nameEn: region.nameEn,
      bbox: region.bbox,
      file: !st ? null : cfg.splitByRegion ? `${region.id}.json` : path.basename(regionOutPath),
      tiles: tiles.length,
      totalRequests: item.totalRequests,
      completedRequests: doneNow,
      cappedTiles: cappedInRegion,
      complete: doneNow >= item.totalRequests,
      stats: st,
    });
  }

  const finalCompleted = regionSummaries.reduce((s, r) => s + r.completedRequests, 0);
  const finalRemaining = totalRequests - finalCompleted;

  if (cfg.splitByRegion && indexPath) {
    const existingIndex = readJsonIfExists(indexPath);
    const mergedById = new Map();
    if (Array.isArray(existingIndex?.regions)) {
      for (const prev of existingIndex.regions) {
        if (prev?.id) mergedById.set(prev.id, prev);
      }
    }
    for (const cur of regionSummaries) {
      mergedById.set(cur.id, cur);
    }
    const allRegions = Array.from(mergedById.values());
    writeJsonAtomic(indexPath, {
      source: 'vworld-wfs-hdmap',
      publisher: '국토지리정보원 (NGII) / V-World WFS',
      license: 'KOGL Type 1',
      measured: allRegions.some(r => r.stats?.elevRange || r.stats?.missingZ),
      updatedAt: new Date().toISOString(),
      preset: cfg.preset || cfg.region || 'custom',
      layers: cfg.layers,
      tileDeg: cfg.tileDeg,
      totalTiles: allRegions.reduce((s, r) => s + (r.tiles || 0), 0),
      totalRequests: allRegions.reduce((s, r) => s + (r.totalRequests || 0), 0),
      completedRequests: allRegions.reduce((s, r) => s + (r.completedRequests || 0), 0),
      complete: allRegions.every(r => r.complete),
      regions: allRegions,
    });
  }

  if (cappedTiles > 0) {
    warn(`[vworld-hdmap] ${cappedTiles} possibly truncated tiles. Re-run with a smaller --tile in a fresh output location.`);
  }

  if (stoppedByMaxRequests) {
    const resumeTarget = cfg.preset
      ? `--preset=${cfg.preset}`
      : cfg.region
        ? `--region=${cfg.region}`
        : `--bbox=${cfg.bbox.join(',')}`;
    log(
      `[vworld-hdmap] Reached --max-requests=${cfg.maxRequests} (${requestsMade} requests made, ` +
      `${finalCompleted}/${totalRequests} completed, ${finalRemaining} remaining). ` +
      `Checkpoint saved to ${checkpointPath}.`
    );
    log(
      `[vworld-hdmap] Resume next run with: node scripts/fetch-vworld-hdmap.mjs ${resumeTarget} --resume` +
      (cfg.splitByRegion ? ` --out-dir=${cfg.outDir}` : ` --out=${cfg.out}`) +
      ` --tile=${cfg.tileDeg} --layers=${cfg.layers.join(',')} --max-features=${cfg.maxFeatures}` +
      ` --max-requests=${cfg.maxRequests}`
    );
  }

  return {
    dryRun: false,
    requestsMade,
    skippedTiles,
    cappedTiles,
    stoppedByMaxRequests,
    totalTiles,
    totalRequests,
    completedRequests: finalCompleted,
    remainingRequests: finalRemaining,
    complete: finalRemaining === 0,
    checkpointPath,
    indexPath,
    regions: regionSummaries,
  };
}

async function runCli() {
  loadDotEnv();

  let cfg;
  try {
    cfg = parseCliArgs(process.argv.slice(2), process.env);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  if (cfg.dryRun) {
    await runFetchJob(cfg, { key: null });
    return;
  }

  const key = process.env.VWORLD_API_KEY;
  if (!key) {
    console.error('Missing VWORLD_API_KEY. Set VWORLD_API_KEY in your environment or .env (see docs/NGII-HDMAP-GUIDE.md).');
    process.exit(1);
  }

  const result = await runFetchJob(cfg, { key });
  if (result.cappedTiles) process.exitCode = 2;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  runCli().catch(err => {
    console.error(`[vworld-hdmap] Failed: ${redactSecret(err?.message || String(err), process.env.VWORLD_API_KEY)}`);
    process.exit(1);
  });
}

#!/usr/bin/env node
// 오픈소스 월드 기여 검증,컴파일,스캐폴딩 CLI (contributions/** -> public/data/community.json)
import { mapPin } from '../src/search/map-pin.js';
import { reviewPlace } from './lib/place-review.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setSeoulDistricts, setSeoulDistrictBoundaries, detectSeoulDistrictStrict } from '../src/districts.js';
import { hasAiPunct, AI_PUNCT_NAMES } from './lib/ai-punct.mjs';

export const KOREA_BOUNDS = { latMin: 33.02, latMax: 38.68, lonMin: 124.48, lonMax: 131.97 };
export const inKorea = (a, o) => a >= 33.02 && a <= 38.68 && o >= 124.48 && o <= 131.97;
export function parseExternalMapInput(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const chk = (a, o) => (!Number.isFinite(a) || !Number.isFinite(o) ? null : inKorea(a, o) ? { lat: a, lon: o } : inKorea(o, a) ? { lat: o, lon: a } : { lat: a, lon: o, oob: true });
  const pin = mapPin(s);
  if (pin !== undefined) return pin && chk(+pin[0], +pin[1]);
  let m;
  if (/map\.naver\.com/i.test(s)) {
    if ((m = s.match(/[?&]c=([-\d.]+),([-\d.]+)/))) {
      const x = +m[1], y = +m[2];
      return Math.abs(x) > 1000 ? chk((2 * Math.atan(Math.exp(y / 6378137)) - Math.PI / 2) * 57.2957795, x / 111319.4908) : chk(y, x);
    }
    if ((m = s.match(/lng=([-\d.]+).*?lat=([-\d.]+)|lat=([-\d.]+).*?lng=([-\d.]+)/))) return chk(+(m[2] || m[3]), +(m[1] || m[4]));
  }
  if (/kakao\.com/i.test(s) && (m = s.match(/\/link\/(?:map|to)\/(?:[^,]+,)?([-\d.]+),([-\d.]+)/))) return chk(+m[1], +m[2]);
  if ((m = s.match(/@([-\d.]+),([-\d.]+)|[?&](?:q|ll|query)=([-\d.]+)(?:,|%2C)([-\d.]+)/i))) return chk(+(m[1] || m[3]), +(m[2] || m[4]));
  if ((m = s.match(/^\s*([-\d.]+)\s*[,\s]\s*([-\d.]+)\s*$/))) return chk(+m[1], +m[2]);
  return null;
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTRIB_DIR = path.join(ROOT, 'contributions');
const PUBLIC_DIR = path.join(ROOT, 'public');
const OUT_COMMUNITY = path.join(PUBLIC_DIR, 'data/community.json');
const ZONES_INDEX = path.join(PUBLIC_DIR, 'zones/index.json');
const REPO_URL = 'https://github.com/yj-yu/koreaworld-rpg';

export const ALLOWED_STYLES = new Set(['panel', 'stone', 'brick', 'glass']);
export const ALLOWED_DETAILS = new Set(['crown', 'band', 'fins', 'sign']);
export const ALLOWED_CATEGORIES = { landmark: 'l', local: 'l', station: 's', park: 'p', univ: 'u' };
export const ALLOWED_LICENSES = new Set(['CC0-1.0', 'CC-BY-4.0', 'ODbL-1.0', 'KOGL-1', 'MIT']);
const ID_RE = /^[a-z0-9][a-z0-9-]{1,47}$/;
const HANDLE_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const UNSAFE_SIGN_RE = /(?:\b01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}\b|\b\d{2,3}-\d{3,4}-\d{4}\b|https?:\/\/|www\.|[\w.+-]+@[\w-]+\.[\w.-]+)/i;
const MAX_GLB_BYTES = 1572864; // 1.5 MB per custom zone GLB

function validateBuildingSpec(b, prefix, errors) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) {
    errors.push(`${prefix}: building must be an object`);
    return;
  }
  if (!HEX_RE.test(b.wall || '')) errors.push(`${prefix}: wall must be #RRGGBB hex color`);
  if (b.roof !== undefined && !HEX_RE.test(b.roof)) errors.push(`${prefix}: roof must be #RRGGBB hex color`);
  if (b.accent !== undefined && !HEX_RE.test(b.accent)) errors.push(`${prefix}: accent must be #RRGGBB hex color`);
  if (!ALLOWED_STYLES.has(b.style)) errors.push(`${prefix}: style must be one of ${[...ALLOWED_STYLES].join('|')}`);
  const r = b.r ?? 20;
  if (!Number.isFinite(r) || r < 6 || r > 80) errors.push(`${prefix}: r (radius m) must be 6..80`);
  if (b.detail !== undefined) {
    if (!Array.isArray(b.detail) || !b.detail.every(d => ALLOWED_DETAILS.has(d))) {
      errors.push(`${prefix}: detail must be an array of ${[...ALLOWED_DETAILS].join('|')}`);
    }
  }
}

function validateSignText(sign, prefix, errors) {
  if (sign === undefined) return;
  if (typeof sign !== 'string' || sign.trim().length < 2 || sign.trim().length > 16) {
    errors.push(`${prefix}: sign must be 2..16 characters`);
    return;
  }
  if (UNSAFE_SIGN_RE.test(sign)) {
    errors.push(`${prefix}: sign must not contain phone numbers, emails, or URLs (privacy/safety policy)`);
  }
}

export function validateContribution(doc, opts = {}) {
  const errors = [];
  const { expectedType = null, expectedId = null, publicDir = PUBLIC_DIR } = opts;
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return ['Document must be a JSON object'];
  if (hasAiPunct(JSON.stringify(doc))) {
    errors.push(`Use comma (,) instead of middle dot or dashes (${AI_PUNCT_NAMES}) in contribution text fields`);
  }

  const type = doc.type;
  if (!['place', 'building', 'zone'].includes(type)) errors.push(`type must be place | building | zone (got ${type})`);
  if (expectedType && type !== expectedType) errors.push(`type "${type}" does not match folder "${expectedType}s/"`);

  if (!ID_RE.test(doc.id || '')) errors.push(`id "${doc.id}" must match ${ID_RE} (lowercase kebab-case, 2..48 chars)`);
  if (expectedId && doc.id !== expectedId) errors.push(`id "${doc.id}" must match filename "${expectedId}.json"`);

  if (typeof doc.name !== 'string' || doc.name.trim().length < 2 || doc.name.trim().length > 44) {
    errors.push('name must be 2..44 characters');
  }
  if (typeof doc.region !== 'string' || doc.region.trim().length < 2 || doc.region.trim().length > 36) {
    errors.push('region must be 2..36 characters (e.g. "서울 관악구", "대전 중구 은행동")');
  }
  const contributor = String(doc.contributor || '').replace(/^@/, '');
  if (!HANDLE_RE.test(contributor)) errors.push(`contributor "${doc.contributor}" must be a valid GitHub handle`);

  const license = doc.license || 'CC0-1.0';
  if (!ALLOWED_LICENSES.has(license)) errors.push(`license "${license}" must be one of ${[...ALLOWED_LICENSES].join(', ')}`);

  if (type === 'place' || type === 'building') {
    if (!Number.isFinite(doc.lat) || !Number.isFinite(doc.lon) || !inKorea(doc.lat, doc.lon)) {
      errors.push(`coordinates (${doc.lat}, ${doc.lon}) must lie within Republic of Korea (${KOREA_BOUNDS.latMin}~${KOREA_BOUNDS.latMax}°N, ${KOREA_BOUNDS.lonMin}~${KOREA_BOUNDS.lonMax}°E)`);
    }
    validateSignText(doc.sign, 'sign', errors);
    if (doc.signCat !== undefined && (!Number.isInteger(doc.signCat) || doc.signCat < 0 || doc.signCat > 5)) {
      errors.push('signCat must be an integer 0..5');
    }
    if (doc.description !== undefined && (typeof doc.description !== 'string' || doc.description.length > 140 || UNSAFE_SIGN_RE.test(doc.description))) {
      errors.push('description must be <= 140 chars without personal phone/email/URLs');
    }
  }

  if (type === 'place') {
    const cat = doc.category || 'landmark';
    if (!Object.hasOwn(ALLOWED_CATEGORIES, cat)) {
      errors.push(`category "${cat}" must be one of ${Object.keys(ALLOWED_CATEGORIES).join('|')}`);
    }
    if (doc.building !== undefined) validateBuildingSpec(doc.building, 'building', errors);
  } else if (type === 'building') {
    validateBuildingSpec(doc, 'building', errors);
  } else if (type === 'zone') {
    if (!Array.isArray(doc.origin) || doc.origin.length !== 2 || !doc.origin.every(Number.isFinite) || !inKorea(doc.origin[1], doc.origin[0])) {
      errors.push('zone origin must be [lon, lat] within Republic of Korea');
    }
    const lr = doc.loadRadius ?? 2200, ur = doc.unloadRadius ?? (lr + 800);
    if (!Number.isFinite(lr) || lr < 300 || lr > 5000) errors.push('loadRadius must be 300..5000m');
    if (!Number.isFinite(ur) || ur <= lr || ur > 6500) errors.push('unloadRadius must be > loadRadius and <= 6500m');
    const hasData = typeof doc.dataFile === 'string' && doc.dataFile.endsWith('.json');
    const hasFiles = Array.isArray(doc.files) && doc.files.length > 0 && doc.files.every(f => typeof f === 'string' && f.endsWith('.glb'));
    if (!hasData && !hasFiles) errors.push('zone must specify either dataFile ("zones/<id>.json") or files (["<model>.glb"])');
    if (hasData) {
      const p = path.join(publicDir, doc.dataFile);
      if (!fs.existsSync(p)) errors.push(`zone dataFile missing: public/${doc.dataFile}`);
    }
    if (hasFiles) {
      const dir = doc.dir || `zones/${doc.id}`;
      for (const f of doc.files) {
        const p = path.join(publicDir, dir, f);
        if (!fs.existsSync(p)) { errors.push(`zone GLB missing: public/${dir}/${f}`); continue; }
        const st = fs.statSync(p);
        if (st.size > MAX_GLB_BYTES) errors.push(`zone GLB public/${dir}/${f} (${(st.size / 1024).toFixed(1)} KB) exceeds 1536 KB budget`);
        const fd = fs.openSync(p, 'r'), hdr = Buffer.alloc(4);
        fs.readSync(fd, hdr, 0, 4, 0); fs.closeSync(fd);
        if (hdr.toString('ascii') !== 'glTF') errors.push(`zone GLB public/${dir}/${f} does not have valid glTF binary header`);
      }
    }
  }
  return errors;
}

export function loadAllContributions(contribDir = CONTRIB_DIR, publicDir = PUBLIC_DIR) {
  const items = [], errors = [], seenIds = new Map();
  for (const [folder, expectedType] of [['places', 'place'], ['buildings', 'building'], ['zones', 'zone']]) {
    const dir = path.join(contribDir, folder);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
      const full = path.join(dir, file);
      const rel = `${folder}/${file}`;
      const expectedId = file.slice(0, -5);
      let doc;
      try { doc = JSON.parse(fs.readFileSync(full, 'utf8')); }
      catch (e) { errors.push(`${rel}: invalid JSON (${e.message})`); continue; }
      for (const err of validateContribution(doc, { expectedType, expectedId, publicDir })) {
        errors.push(`${rel}: ${err}`);
      }
      if (doc?.id) {
        if (seenIds.has(doc.id)) errors.push(`${rel}: duplicate id "${doc.id}" (already in ${seenIds.get(doc.id)})`);
        else seenIds.set(doc.id, rel);
      }
      items.push({ rel, doc });
    }
  }
  return { items, errors };
}

function defaultSignCat(category) {
  return category === 'park' ? 5 : category === 'univ' ? 3 : category === 'station' ? 5 : 0;
}

export function compileCommunityRegistry(items, baseZonesCount = 4) {
  const contributorsSet = new Set();
  const places = [], buildings = [], signs = [], zones = [];

  for (const { doc } of items) {
    const by = String(doc.contributor).replace(/^@/, '');
    contributorsSet.add(by);
    const lat = doc.lat !== undefined ? +doc.lat.toFixed(6) : undefined;
    const lon = doc.lon !== undefined ? +doc.lon.toFixed(6) : undefined;

    if (doc.type === 'place') {
      const cat = ALLOWED_CATEGORIES[doc.category || 'landmark'] || 'l';
      const sCat = doc.signCat ?? defaultSignCat(doc.category);
      const entry = {
        id: doc.id,
        n: doc.name.trim(),
        reg: doc.region.trim(),
        cat,
        lat,
        lon,
        by,
      };
      if (doc.sign) entry.sign = doc.sign.trim();
      if (doc.sign) entry.sCat = sCat;
      if (doc.building?.wall) entry.wall = doc.building.wall.toLowerCase();
      if (doc.description) entry.desc = doc.description.trim();
      places.push(entry);

      if (doc.building) {
        const b = doc.building;
        const bEntry = {
          id: doc.id,
          n: doc.name.trim(),
          lat,
          lon,
          r: b.r ?? 20,
          wall: b.wall.toLowerCase(),
          style: b.style,
        };
        if (b.roof) bEntry.roof = b.roof.toLowerCase();
        if (b.accent) bEntry.accent = b.accent.toLowerCase();
        if (b.detail?.length) bEntry.detail = b.detail;
        buildings.push(bEntry);
      }
      if (doc.sign) signs.push([doc.id, lat, lon, sCat, doc.sign.trim()]);
    } else if (doc.type === 'building') {
      const bEntry = {
        id: doc.id,
        n: doc.name.trim(),
        lat,
        lon,
        r: doc.r ?? 20,
        wall: doc.wall.toLowerCase(),
        style: doc.style,
      };
      if (doc.roof) bEntry.roof = doc.roof.toLowerCase();
      if (doc.accent) bEntry.accent = doc.accent.toLowerCase();
      if (doc.detail?.length) bEntry.detail = doc.detail;
      buildings.push(bEntry);
      if (doc.sign) signs.push([doc.id, lat, lon, doc.signCat ?? 0, doc.sign.trim()]);
    } else if (doc.type === 'zone') {
      zones.push({
        id: doc.id,
        gu: doc.gu || doc.region.trim(),
        name: doc.name.trim(),
        ...(doc.en ? { en: doc.en.trim() } : {}),
        origin: [+doc.origin[0].toFixed(6), +doc.origin[1].toFixed(6)],
        ...(doc.dataFile ? { dataFile: doc.dataFile } : {}),
        ...(doc.dir ? { dir: doc.dir } : {}),
        ...(doc.files ? { files: doc.files } : {}),
        loadRadius: doc.loadRadius ?? 2200,
        unloadRadius: doc.unloadRadius ?? ((doc.loadRadius ?? 2200) + 800),
        contributor: by,
        license: doc.license || 'CC0-1.0',
        ...(doc.repo ? { repo: doc.repo } : {}),
      });
    }
  }

  const contributors = [...contributorsSet].sort();
  return {
    registry: {
      version: 1,
      repo: REPO_URL,
      stats: {
        total: items.length,
        places: places.length,
        buildings: buildings.length,
        zones: baseZonesCount + zones.length,
        contributors: contributors.length,
      },
      contributors,
      places,
      buildings,
      signs,
    },
    zones,
  };
}

function detectRegionAuto(lat, lon) {
  try {
    const ws = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'data/world-static.json'), 'utf8'));
    const bd = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'data/seoul-district-boundaries.json'), 'utf8'));
    setSeoulDistricts(ws.districts);
    setSeoulDistrictBoundaries(bd);
    const gu = detectSeoulDistrictStrict(lat, lon);
    if (gu) return `서울 ${gu.name}`;
  } catch {}
  try {
    const atlas = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'data/korea-atlas.json'), 'utf8'));
    let best = null, bd = 1e9;
    for (const [sido, sigungu, rLat, rLon] of atlas.regions || []) {
      const d = Math.hypot((lon - rLon) * 88000, (lat - rLat) * 111000);
      if (d < bd) { bd = d; best = `${sido} ${sigungu}`; }
    }
    if (best) return best;
  } catch {}
  return '대한민국';
}

export function scaffoldContribution(args) {
  const type = args.type || 'place';
  if (!['place', 'building'].includes(type)) throw new Error('--type must be place or building');
  const plain = args['place-only'];
  if (plain && (type !== 'place' || ['wall', 'roof', 'accent', 'style', 'detail', 'r'].some(k => args[k] !== undefined))) {
    throw new Error('--place-only is for places without building details');
  }
  let lat = args.lat !== undefined ? +args.lat : NaN;
  let lon = args.lon !== undefined ? +args.lon : NaN;
  if (args.url) {
    const parsed = parseExternalMapInput(args.url);
    if (!parsed || parsed.oob) throw new Error(`유효한 대한민국 지도 URL/좌표가 아닙니다: ${args.url}`);
    lat = parsed.lat; lon = parsed.lon;
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !inKorea(lat, lon)) {
    throw new Error('--lat/--lon 또는 --url(네이버,카카오,구글 지도 링크)로 대한민국 좌표를 지정해 주세요.');
  }
  const id = String(args.id || '').trim().toLowerCase();
  if (!ID_RE.test(id)) throw new Error(`--id "${id}" 형식이 올바르지 않습니다 (영문 소문자,숫자,하이픈 2~48자).`);
  const name = String(args.name || id).trim().normalize('NFC');
  const region = String(args.region || detectRegionAuto(lat, lon)).trim().normalize('NFC');
  const contributor = String(args.contributor || 'community').replace(/^@/, '');

  const sign = args.sign ? String(args.sign).trim().normalize('NFC') : plain ? null : name.slice(0, 11);
  const doc = type === 'building'
    ? {
        type: 'building',
        id,
        name,
        region,
        lat: +lat.toFixed(6),
        lon: +lon.toFixed(6),
        r: +(args.r || 20),
        wall: (args.wall || '#d8cfc2').toLowerCase(),
        ...(args.roof ? { roof: args.roof.toLowerCase() } : {}),
        ...(args.accent ? { accent: args.accent.toLowerCase() } : {}),
        style: args.style || 'panel',
        detail: args.detail ? String(args.detail).split(',').filter(Boolean) : ['crown', 'band'],
        ...(args.sign ? { sign } : {}),
        contributor,
        license: args.license || 'CC0-1.0',
      }
    : {
        type: 'place',
        id,
        name,
        region,
        category: args.category || 'landmark',
        lat: +lat.toFixed(6),
        lon: +lon.toFixed(6),
        ...(sign && { sign }),
        ...(!plain && {
          building: {
            r: +(args.r || 20),
            wall: (args.wall || '#c86a4b').toLowerCase(),
            style: args.style || 'panel',
            detail: args.detail ? String(args.detail).split(',').filter(Boolean) : ['crown', 'band', 'sign'],
          },
        }),
        ...(args.desc ? { description: String(args.desc).trim().normalize('NFC') } : {}),
        contributor,
        license: args.license || 'CC0-1.0',
      };

  const errs = validateContribution(doc);
  if (errs.length) throw new Error(errs.join('; '));
  return doc;
}

const flags = new Set(['dry-run', 'place-only', 'force', 'sync']);

function parseCliArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      // Do not silently treat --dry-run=true or --place-only=true as unrelated
      // option names: that could write a file or attach an unintended building.
      const k = a.slice(2).split('=', 1)[0];
      const next = argv[i + 1];
      if (flags.has(k)) {
        if (a.includes('=') || (next !== undefined && !next.startsWith('--'))) {
          throw new Error('--' + k + ' takes no value');
        }
        out[k] = true;
      } else {
        if (a.includes('=') || !next || next.startsWith('--')) throw new Error('Expected --' + k + ' VALUE');
        out[k] = next;
        i++;
      }
    } else out._.push(a);
  }
  return out;
}

function runCli() {
  const args = parseCliArgs(process.argv.slice(2));
  const cmd = args._[0] || 'check';

  if (cmd === 'new') {
    const doc = scaffoldContribution(args);
    const folder = doc.type === 'building' ? 'buildings' : doc.type === 'zone' ? 'zones' : 'places';
    const target = path.join(CONTRIB_DIR, folder, `${doc.id}.json`);
    const dry = args['dry-run'];
    if (fs.existsSync(target) && !args.force && !dry) {
      throw new Error(`이미 존재하는 파일입니다: contributions/${folder}/${doc.id}.json (--force 로 덮어쓰기)`);
    }
    for (const dir of ['places', 'buildings', 'zones']) {
      const rel = dir + '/' + doc.id + '.json';
      if (dir !== folder && fs.existsSync(path.join(CONTRIB_DIR, rel))) throw new Error('ID already used by ' + rel);
    }
    if (dry) {
      if (fs.existsSync(target)) console.warn('[ID] ' + folder + '/' + doc.id + '.json');
      if (doc.type === 'place') {
        const { items, errors } = loadAllContributions();
        if (errors.length) throw new Error(errors.join('\n'));
        const read = file => JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, file), 'utf8'));
        const { matches, missing } = reviewPlace(doc, items, read('data/world-static.json'), read('i18n/en.json'));
        for (const m of matches) {
          console.warn(m.sameName ? '[Same name]' : m.grouped ? '[Grouped landmark]' : '[Nearby]', m.name, Math.round(m.meters) + ' m', m.source);
        }
        if (missing.length) console.warn('[public/i18n/en.json]', JSON.stringify(missing));
      }
      console.log(JSON.stringify(doc, null, 2));
      return;
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify(doc, null, 2) + '\n', { flag: args.force ? 'w' : 'wx' });
    console.log(`[NEW] contributions/${folder}/${doc.id}.json 생성 완료 (${doc.region}, ${doc.lat}, ${doc.lon})`);
    return;
  }

  const { items, errors } = loadAllContributions();
  if (errors.length) {
    console.error(`[FAIL] 커뮤니티 기여 검증 오류 ${errors.length}건:`);
    for (const e of errors) console.error('  -', e);
    process.exit(1);
  }

  let baseZones = [];
  if (fs.existsSync(ZONES_INDEX)) {
    const zIdx = JSON.parse(fs.readFileSync(ZONES_INDEX, 'utf8'));
    baseZones = (zIdx.zones || []).filter(z => !z.contributor);
  }
  const { registry, zones } = compileCommunityRegistry(items, baseZones.length);
  const serialized = JSON.stringify(registry, null, 2) + '\n';

  if (cmd === 'build') {
    fs.writeFileSync(OUT_COMMUNITY, serialized);
    if (zones.length && fs.existsSync(ZONES_INDEX)) {
      const merged = { version: 1, zones: [...baseZones, ...zones] };
      fs.writeFileSync(ZONES_INDEX, JSON.stringify(merged, null, 2) + '\n');
    }
    console.log(`[PASS] public/data/community.json 컴파일 완료 (명소 ${registry.stats.places}, 건물색 ${registry.stats.buildings}, 특화구역 ${registry.stats.zones}, 기여자 ${registry.stats.contributors}명)`);
    return;
  }

  if (cmd === 'check') {
    if (args.sync) {
      if (!fs.existsSync(OUT_COMMUNITY)) {
        console.error('[FAIL] public/data/community.json 누락, `npm run contrib:build`를 실행하세요.');
        process.exit(1);
      }
      const cur = fs.readFileSync(OUT_COMMUNITY, 'utf8');
      if (cur !== serialized) {
        console.error('[FAIL] contributions/ 내용과 public/data/community.json 이 일치하지 않습니다. `npm run contrib:build`를 실행해 주세요.');
        process.exit(1);
      }
    }
    console.log(`[PASS] 커뮤니티 기여 ${items.length}건 스키마,좌표,안전성,라이선스 검증 완료`);
    return;
  }

  console.error(`알 수 없는 명령: ${cmd} (사용법: node scripts/contrib.mjs [check|build|new])`);
  process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli();
}

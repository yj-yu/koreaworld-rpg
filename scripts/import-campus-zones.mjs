#!/usr/bin/env node
// Copy-First 서울 4대 대학 캠퍼스 특화 구역 반입기 (T05 보강 + T17)
// 원본 저장소 및 검증 커밋 SHA (MIT / ODbL 1.0):
// - 관악구 서울대학교: yj-yu/gwanak-rpg @ f1ef1c1279b69762f1bd2ad1b1f91867cdb7c111
// - 노원구 서울과학기술대학교: yj-yu/seoultech-rpg @ 2d2e1b970c2b5d02135f1426d2a4921a21785e22
// - 동대문구 서울시립대학교: yj-yu/UOS-rpg @ 4a6c65810a4b76482dbb87fbe3fa577ade8e6980
// - 송파구 한국체육대학교: yj-yu/knsu-rpg @ a32bc4c130dc11205b310b8296a88046cb3f5e7a

import fs from 'node:fs';
import path from 'node:path';
import { SNU_GATE, applySnuGatePlaza } from './lib/snu-gate-plaza.mjs';

const OUT_DIR = path.resolve('public/zones');
const CACHE_DIR = '/tmp/campus-inspect';

const CAMPUSES = [
  {
    id: 'snu',
    gu: 'gwanak',
    name: '서울대학교 관악캠퍼스',
    en: 'Seoul National University (Gwanak)',
    repo: 'yj-yu/gwanak-rpg',
    sha: 'f1ef1c1279b69762f1bd2ad1b1f91867cdb7c111',
    cacheFile: 'gwanak-rpg-campus.json',
    loadRadius: 3500,
    unloadRadius: 4500,
    colors: { main: '#0f3c78', accent: '#c9a44c', brick: '#9d4b3c', stone: '#dcd7cc' },
    facadeRules: [
      [/관정도서관|301동|302동|신공학관|롯데국제|차세대|유전공학|글로벌공학교육|MOA|미술관/, 'curtain'],
      [/행정관|중앙도서관|박물관|문화관|규장각|법학|경영대|수의대/, 'granite'],
      [/인문관|인문대|자하연|사범대|음대|미대|동원관|두산인문관/, 'brick'],
      [/관악사|생활관|기숙사|가족생활/, 'modern'],
    ],
    monuments: [
      SNU_GATE,
      { kind: 'memorial_419', name: '4.19 학생혁명 기념탑', x: -123.0, z: -9.0, ry: 0.4 },
      { kind: 'pond_deck', name: '자하연 수변데크', x: 81.5, z: 138.0, ry: -0.68 },
    ],
  },
  {
    id: 'seoultech',
    gu: 'nowon',
    name: '서울과학기술대학교',
    en: 'Seoul National University of Science and Technology',
    repo: 'yj-yu/seoultech-rpg',
    sha: '2d2e1b970c2b5d02135f1426d2a4921a21785e22',
    cacheFile: 'seoultech-rpg-campus.json',
    loadRadius: 2500,
    unloadRadius: 3300,
    colors: { main: '#163d73', accent: '#c89b3c', brick: '#a85242', stone: '#ebe8e0' },
    facadeRules: [
      [/다산관|창학관|대륙관/, 'brick_heritage'],
      [/프론티어관|테크노큐브|상상관|서울테크노파크|미래관|창업보육/, 'curtain'],
      [/대학본부|100주년|도서관/, 'granite'],
      [/학사|기숙사|생활관/, 'modern'],
    ],
    monuments: [
      { kind: 'modern_canopy_gate', name: '서울과학기술대학교 정문', plate: '서울과학기술대학교', x: -225.1, z: 247.3, ry: 0.2, w: 16.8, h: 8.2 },
      { kind: 'clock_tower', name: '캠퍼스 시계탑', x: -109.7, z: 24.0, ry: 0, h: 8.5 },
      { kind: 'pond_deck', name: '붕어방 수변데크', x: -109.5, z: -163.5, ry: -0.31 },
    ],
  },
  {
    id: 'uos',
    gu: 'dongdaemun',
    name: '서울시립대학교',
    en: 'University of Seoul',
    repo: 'yj-yu/UOS-rpg',
    sha: '4a6c65810a4b76482dbb87fbe3fa577ade8e6980',
    cacheFile: 'UOS-rpg-campus.json',
    loadRadius: 2400,
    unloadRadius: 3200,
    colors: { main: '#0c4da2', accent: '#009688', brick: '#9f4739', stone: '#dfdacf' },
    facadeRules: [
      [/경농관|자작마루|박물관|100주년/, 'brick_heritage'],
      [/정보기술관|자동화온실|미래관|자연과학관/, 'curtain'],
      [/대학본부|중앙도서관|법학관/, 'granite'],
      [/생활관|국제학사/, 'modern'],
    ],
    monuments: [
      { kind: 'modern_canopy_gate', name: '서울시립대학교 정문', plate: '서울시립대학교', x: -300.0, z: 45.0, ry: 1.57, w: 15.0, h: 7.6 },
    ],
  },
  {
    id: 'knsu',
    gu: 'songpa',
    name: '한국체육대학교',
    en: 'Korea National Sport University',
    repo: 'yj-yu/knsu-rpg',
    sha: 'a32bc4c130dc11205b310b8296a88046cb3f5e7a',
    cacheFile: 'knsu-rpg-campus.json',
    loadRadius: 2400,
    unloadRadius: 3200,
    colors: { main: '#1f4e96', accent: '#d8b24a', brick: '#9b4f40', stone: '#ddd4c8' },
    facadeRules: [
      [/본관|필승관|승리관|실내빙상|수영장|체육관/, 'granite'],
      [/기숙사|생활관/, 'modern'],
    ],
    monuments: [
      { kind: 'modern_canopy_gate', name: '한국체육대학교 정문', plate: '한국체육대학교', x: 40.6, z: 195.4, ry: 0.52, w: 13.5, h: 6.4 },
      { kind: 'obelisk', name: '88서울올림픽 기념탑', x: -21.1, z: -37.4, ry: 0, h: 9.5 },
    ],
  },
];

function pip(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function distToRing(x, z, ring) {
  let minD = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[j][0], az = ring[j][1], bx = ring[i][0], bz = ring[i][1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    let t = l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < minD) minD = d;
  }
  return minD;
}

function inCampusWithMargin(x, z, rings, margin = 4) {
  if (!rings || !rings.length) return true;
  for (const r of rings) {
    if (pip(x, z, r)) return true;
    if (margin > 0 && distToRing(x, z, r) <= margin) return true;
  }
  return false;
}

function classifyFacade(b, cfg) {
  const nm = (b.n || '') + ' ' + (b.en || '');
  for (const [re, style] of cfg.facadeRules) {
    if (re.test(nm)) return style;
  }
  if (b.k === 'admin' || b.k === 'library') return 'granite';
  if (b.k === 'lab' && (b.h || 10) >= 22) return 'curtain';
  if (b.k === 'art' || b.k === 'club') return 'brick';
  if (b.k === 'dorm') return 'modern';
  if ((b.h || 10) >= 28) return 'curtain';
  // 결정론적 해시로 캠퍼스 건축 조화 유지
  let h = 0;
  const key = nm + ':' + Math.round((b.c?.[0] || 0) * 10);
  for (let i = 0; i < key.length; i++) h = ((h << 5) - h + key.charCodeAt(i)) | 0;
  const pick = Math.abs(h) % 10;
  if (pick < 3) return 'brick';
  if (pick < 6) return 'granite';
  if (pick < 9) return 'modern';
  return 'curtain';
}

const r1 = v => Math.round(v * 10) / 10;

async function loadRawCampus(cfg) {
  const local = path.join(CACHE_DIR, cfg.cacheFile);
  if (fs.existsSync(local)) {
    return JSON.parse(fs.readFileSync(local, 'utf8'));
  }
  const url = `https://raw.githubusercontent.com/${cfg.repo}/${cfg.sha}/campus.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
  return res.json();
}

function subsampleHm(hm, bounds, targetN = 41) {
  if (!hm || !Array.isArray(hm.v) || !hm.n || !bounds) return null;
  const srcN = hm.n;
  const out = [];
  for (let iz = 0; iz < targetN; iz++) {
    const fz = (iz / (targetN - 1)) * (srcN - 1);
    const z0 = Math.floor(fz), z1 = Math.min(srcN - 1, z0 + 1), tz = fz - z0;
    for (let ix = 0; ix < targetN; ix++) {
      const fx = (ix / (targetN - 1)) * (srcN - 1);
      const x0 = Math.floor(fx), x1 = Math.min(srcN - 1, x0 + 1), tx = fx - x0;
      const v00 = hm.v[z0 * srcN + x0], v10 = hm.v[z0 * srcN + x1];
      const v01 = hm.v[z1 * srcN + x0], v11 = hm.v[z1 * srcN + x1];
      const v = (v00 * (1 - tx) + v10 * tx) * (1 - tz) + (v01 * (1 - tx) + v11 * tx) * tz;
      out.push(r1(v));
    }
  }
  return { n: targetN, bounds: bounds.map(r1), v: out };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const index = [];

  for (const cfg of CAMPUSES) {
    const raw = await loadRawCampus(cfg);
    const rings = (raw.campus || []).filter(r => Array.isArray(r) && r.length >= 3);
    const mainPoly = rings[0] || [];

    // 1. 캠퍼스 경계 내부 건물만 정밀 추출 (외곽 일반 시가지 이중 렌더링 0건 보장!)
    const buildings = [];
    for (const b of raw.b || []) {
      const cx = b.c?.[0] ?? b.p?.[0]?.[0] ?? 0;
      const cz = b.c?.[1] ?? b.p?.[0]?.[1] ?? 0;
      const inside = b.in === true || inCampusWithMargin(cx, cz, rings, cfg.id === 'snu' ? 3 : 8);
      if (!inside) continue;
      if (!Array.isArray(b.p) || b.p.length < 3) continue;
      const flat = [];
      for (const pt of b.p) flat.push(r1(pt[0]), r1(pt[1]));
      const style = classifyFacade(b, cfg);
      buildings.push({
        n: b.n || '',
        h: r1(Math.max(3.8, Number(b.h) || (Number(b.fl) || 3) * 3.8)),
        fl: Number(b.fl) || Math.max(1, Math.round((Number(b.h) || 11) / 3.8)),
        k: b.k || 'lecture',
        s: style,
        p: flat,
      });
    }

    // 2. 캠퍼스 내부 도로, 보행로 추출
    const roadClassMap = {
      primary: [1, 14], secondary: [2, 11], tertiary: [3, 9],
      residential: [4, 7], busway: [3, 8.5], service: [5, 5.6],
      pedestrian: [6, 6.2], footway: [7, 2.8], cycleway: [7, 2.6],
      path: [7, 2.2], steps: [8, 3.2], track: [6, 4.0],
    };
    const roads = [];
    for (const r of raw.r || []) {
      if (r.tu) continue;
      const spec = roadClassMap[r.t];
      if (!spec || !Array.isArray(r.p) || r.p.length < 2) continue;
      // 캠퍼스 내부 구간만 슬라이스
      let run = [];
      const flush = () => {
        if (run.length >= 4) roads.push([spec[0], spec[1], ...run]);
        run = [];
      };
      for (const pt of r.p) {
        if (inCampusWithMargin(pt[0], pt[1], rings, 6)) {
          run.push(r1(pt[0]), r1(pt[1]));
        } else {
          flush();
        }
      }
      flush();
    }

    // 3. 캠퍼스 수변(자하연,붕어방 등), 잔디광장, 운동장 추출
    const areas = [];
    const keepAreaTypes = new Set(['water', 'fountain', 'grass', 'meadow', 'park', 'garden', 'square', 'pitch', 'track', 'stadium']);
    for (const a of raw.a || []) {
      if (!keepAreaTypes.has(a.t) || !Array.isArray(a.p) || a.p.length < 3) continue;
      let cx = 0, cz = 0;
      for (const pt of a.p) { cx += pt[0]; cz += pt[1]; }
      cx /= a.p.length; cz /= a.p.length;
      if (!inCampusWithMargin(cx, cz, rings, 4)) continue;
      const flat = [];
      for (const pt of a.p) flat.push(r1(pt[0]), r1(pt[1]));
      areas.push({ t: a.t, n: a.n || '', p: flat });
    }

    const polyFlat = [];
    for (const pt of mainPoly) polyFlat.push(r1(pt[0]), r1(pt[1]));

    const zoneDoc = {
      id: cfg.id,
      gu: cfg.gu,
      name: cfg.name,
      en: cfg.en,
      source: { repo: cfg.repo, sha: cfg.sha, attr: raw.attr || 'OpenStreetMap contributors (ODbL 1.0)' },
      origin: raw.origin, // [lon0, lat0]
      loadRadius: cfg.loadRadius,
      unloadRadius: cfg.unloadRadius,
      colors: cfg.colors,
      poly: polyFlat,
      hm: subsampleHm(raw.hm, raw.bounds, 41),
      buildings,
      roads,
      areas,
      monuments: cfg.monuments,
    };

    // 정문(샤) 광장: OSM 실측 외곽,차도로 교체 (scripts/lib/snu-gate-plaza.mjs)
    if (cfg.id === 'snu') applySnuGatePlaza(zoneDoc);

    const outFile = path.join(OUT_DIR, `${cfg.id}.json`);
    fs.writeFileSync(outFile, JSON.stringify(zoneDoc));
    const sizeKB = (fs.statSync(outFile).size / 1024).toFixed(1);
    console.log(`[zone:${cfg.id}] ${cfg.name} → buildings=${buildings.length}, roads=${roads.length}, areas=${areas.length}, size=${sizeKB}KB`);

    index.push({
      id: cfg.id,
      gu: cfg.gu,
      name: cfg.name,
      en: cfg.en,
      origin: raw.origin,
      dataFile: `zones/${cfg.id}.json`,
      loadRadius: cfg.loadRadius,
      unloadRadius: cfg.unloadRadius,
      repo: cfg.repo,
      sha: cfg.sha,
      buildingCount: buildings.length,
    });
  }

  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify({ version: 1, zones: index }, null, 2));
  console.log(`[zones/index.json] ${index.length}개 서울 대학 캠퍼스 특화 구역 등록 완료.`);
}

// --repatch-snu: 원본 캐시 없이 기존 public/zones/snu.json 에 정문 광장 보정만 다시 적용한다 (멱등).
if (process.argv.includes('--repatch-snu')) {
  const f = path.join(OUT_DIR, 'snu.json'), doc = applySnuGatePlaza(JSON.parse(fs.readFileSync(f, 'utf8')));
  fs.writeFileSync(f, JSON.stringify(doc));
  console.log(`[zone:snu] 정문 광장 보정 재적용 → roads=${doc.roads.length}, areas=${doc.areas.length}`);
} else main().catch(err => {
  console.error(err);
  process.exit(1);
});

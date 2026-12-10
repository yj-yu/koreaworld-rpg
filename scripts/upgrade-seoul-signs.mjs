// 서울 + 수도권 경계 청크(manifest.chunks 전체) 간판 데이터 전면 업그레이드
// - 소상공인시장진흥공단 최신 상가정보(shops_20260930.zip: 서울+경기+인천) 스트리밍 추출
// - 노이즈 상호 제거, U+00B7 정규화, 1~3층 우선순위 + 층별 3.5m 격자 중복제거 (최대 96개/청크)
// - 각 청크의 실제 도로망(c_*.bin) 기준 가장 가까운 도로 방향(yawInt) 자동 계산 -> 도로 전면 외벽 우선 부착
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { execFileSync, spawn } from 'node:child_process';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';

const ROOT = process.cwd();
const SHOPS_ZIP = process.argv.find(a => a.startsWith('--shops-zip='))?.slice(12) || '/home/antigravity/korea-gis-cache/shops_20260930.zip';
const MAX_PER_CHUNK = +(process.argv.find(a => a.startsWith('--max='))?.slice(6) || 96);
// --per-cell=N: 같은 3.5m 칸,같은 층 우선순위에 상호 N개까지(한 건물 여러 가게가 같은 좌표를 쓰는 경우, 배치기가 벽면,층을 나눠 붙임)
const PER_CELL = +(process.argv.find(a => a.startsWith('--per-cell='))?.slice(11) || 1);
const SHOPS_DIR = process.argv.find(a => a.startsWith('--shops-dir='))?.slice(12) || '';

const manifestPath = path.join(ROOT, 'public/chunks/manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const O = manifest.origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];

function shopCategory(lcls = '', mcls = '', scls = '') {
  const s = `${mcls} ${scls}`;
  if (/약국/.test(s) || lcls === 'Q1' || /병원|의원|치과|한의원/.test(s)) return 2;
  if (lcls === 'I2' || /음식|카페|커피|베이커리|제과|치킨|분식|주점|한식|중식|일식|양식|식당/.test(s)) return 0;
  if (lcls === 'G2' || /편의점|마트|슈퍼|안경|소매|의류|화장품|꽃|문구/.test(s)) return 1;
  if (lcls === 'P1' || /학원|교육|교습|서점|독서실|스터디/.test(s)) return 3;
  if (lcls === 'S2' || lcls === 'L1' || /미용|헤어|네일|세탁|수리|부동산|공인중개|사진|헬스/.test(s)) return 4;
  return 5;
}

function cleanShopName(rawName = '', rawBranch = '') {
  let s = String(rawName || '').replace(/\u00B7/g, ',').replace(/_/g, ' ').replace(/\([^)]*\)/g, '').replace(/\[[^\]]*\]/g, '').trim();
  s = s.replace(/^[\s\-.,/*#&+]+|[\s\-.,/*#&+]+$/g, '').trim();
  if (!s || s.length < 2 || !/[가-힣A-Za-z]/.test(s)) return '';
  if (/^(상호없음|미상|무명|없음|기타|null|test|주식회사)$/i.test(s)) return '';
  s = s.replace(/^주식회사\s+/, '').replace(/\s*주식회사$/, '').replace(/^\(주\)\s*/, '').replace(/\s*\(주\)$/, '').trim();
  const br = String(rawBranch || '').replace(/\u00B7/g, ',').replace(/\([^)]*\)/g, '').trim();
  if (br && br.length <= 4 && s.length + br.length + 1 <= 11 && !s.includes(br) && /[가-힣A-Za-z]/.test(br)) {
    s = `${s} ${br}`;
  }
  if (s.length > 11) {
    const sp = s.lastIndexOf(' ', 11);
    s = (sp >= 4 ? s.slice(0, sp) : s.slice(0, 11)).trim();
  }
  return s.length >= 2 && /[가-힣A-Za-z]/.test(s) ? s : '';
}

function parseCsvLine(line) {
  const cols = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (ch === ',' && !inQ) {
      cols.push(cur); cur = '';
    } else cur += ch;
  }
  cols.push(cur);
  return cols;
}

function nearestRoadYaw(wx, wz, roads) {
  let bestD2 = 1e9, bx = 0, bz = 0;
  for (const r of roads) {
    if (r.c > 5) continue;
    const P = r.pts;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], cx = P[i + 2], cz = P[i + 3];
      const dx = cx - ax, dz = cz - az, L = dx * dx + dz * dz;
      const t = L ? Math.max(0, Math.min(1, ((wx - ax) * dx + (wz - az) * dz) / L)) : 0;
      const qx = ax + t * dx, qz = az + t * dz;
      const d2 = (qx - wx) ** 2 + (qz - wz) ** 2;
      if (d2 < bestD2) { bestD2 = d2; bx = qx - wx; bz = qz - wz; }
    }
  }
  if (bestD2 > 1600 || bestD2 < 0.01) return 0;
  return Math.round(Math.atan2(bx, bz) * 100);
}

async function main() {
  const t0 = Date.now();
  const byChunk = new Map();
  const listOut = SHOPS_DIR ? fs.readdirSync(SHOPS_DIR).join('\n') : execFileSync('unzip', ['-Z1', SHOPS_ZIP], { encoding: 'utf8' });
  const csvNames = listOut.split(/\r?\n/).filter(n => n.endsWith('.csv') && (n.includes('_서울_') || n.includes('_경기_') || n.includes('_인천_')));
  let parsedRows = 0, matchedRows = 0;

  for (const csvName of csvNames) {
    await new Promise((resolve, reject) => {
      const proc = SHOPS_DIR ? null : spawn('unzip', ['-p', SHOPS_ZIP, csvName], { stdio: ['ignore', 'pipe', 'ignore'] });
      const input = proc ? proc.stdout : fs.createReadStream(path.join(SHOPS_DIR, csvName));
      const rl = readline.createInterface({ input, crlfDelay: Infinity });
      let first = true;
      rl.on('line', line => {
        if (first) { first = false; return; }
        if (!line) return;
        parsedRows++;
        const cols = parseCsvLine(line);
        if (cols.length < 39) return;
        const flStr = (cols[35] || '').trim();
        if (/^(B|-|지하)/i.test(flStr)) return;
        const flNum = parseInt(flStr, 10);
        const pri = (!flStr || flNum === 1) ? 0 : (flNum === 2 ? 1 : 2);
        if (pri === 2 && flNum > 3) return;
        const lon = parseFloat(cols[37]), lat = parseFloat(cols[38]);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
        const [wx, wz] = toXZ(lat, lon);
        const tx = Math.floor(wx / CHUNK_SIZE), tz = Math.floor(wz / CHUNK_SIZE);
        const key = `${tx},${tz}`;
        if (!manifest.chunks[key]) return;
        const nm = cleanShopName(cols[1], cols[2]);
        if (!nm) return;
        const cat = shopCategory(cols[3], cols[6], cols[8]);
        // 우선순위: 1층 > 2층 > 3층, 주요 생활상권(음식/약국병원/소매/서비스/교육) 우선
        const catRank = cat === 2 ? 0 : cat === 0 ? 1 : cat === 1 ? 2 : cat === 4 ? 3 : cat === 3 ? 4 : 5;
        let arr = byChunk.get(key);
        if (!arr) byChunk.set(key, arr = []);
        arr.push({ x: Math.round(wx * 10) * 0.1, z: Math.round(wz * 10) * 0.1, pri, rank: pri * 10 + catRank, cat, nm });
        matchedRows++;
      });
      rl.on('close', resolve);
      (proc || input).on('error', reject);
    });
    console.log(`[CSV] ${csvName} done (matched=${matchedRows.toLocaleString()})`);
  }

  let writtenFiles = 0, newFiles = 0, totalSigns = 0, maxChunkSigns = 0;
  for (const [key, list] of byChunk) {
    const meta = manifest.chunks[key];
    const [tx, tz] = [meta.tx, meta.tz];
    list.sort((a, b) => a.rank - b.rank || (a.x - b.x) || (a.z - b.z));

    // 청크 내 기존 도로망 로드하여 도로 정면 방향(yawInt) 계산
    let roads = [];
    const cPath = path.join(ROOT, 'public/chunks', meta.file);
    if (fs.existsSync(cPath)) {
      const cb = fs.readFileSync(cPath);
      roads = decodeChunk(cb.buffer.slice(cb.byteOffset, cb.byteOffset + cb.byteLength)).roads;
    }

    const seenCell = new Map(), seenName = new Set(), out = [];
    for (const s of list) {
      if (out.length >= MAX_PER_CHUNK) break;
      const ck = `${Math.round(s.x / 3.5)},${Math.round(s.z / 3.5)},${s.pri}`;
      if ((seenCell.get(ck) || 0) >= PER_CELL) continue;
      const nk = `${Math.round(s.x / 25)},${Math.round(s.z / 25)}:${s.nm}`;
      if (seenName.has(nk)) continue;
      seenCell.set(ck, (seenCell.get(ck) || 0) + 1);
      seenName.add(nk);
      const yawInt = roads.length ? nearestRoadYaw(s.x, s.z, roads) : 0;
      out.push([s.x, s.z, yawInt, s.cat, s.nm]);
    }
    if (!out.length) continue;

    const sFile = `s_${tx}_${tz}.json`;
    if (!meta.sFile) newFiles++;
    meta.sFile = sFile;
    fs.writeFileSync(path.join(ROOT, 'public/chunks', sFile), JSON.stringify(out));
    writtenFiles++;
    totalSigns += out.length;
    if (out.length > maxChunkSigns) maxChunkSigns = out.length;
  }

  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`=== SEOUL SEMAS SIGNS UPGRADE COMPLETE (${sec}s) ===`);
  console.log(`Parsed: ${parsedRows.toLocaleString()} rows -> Matched in Seoul chunks: ${matchedRows.toLocaleString()}`);
  console.log(`Written s_*.json: ${writtenFiles} chunks (new: +${newFiles}), total signs: ${totalSigns.toLocaleString()} (avg ${(totalSigns / Math.max(1, writtenFiles)).toFixed(1)}, max ${maxChunkSigns})`);
}

main().catch(err => { console.error(err); process.exit(1); });

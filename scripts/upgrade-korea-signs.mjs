// 전국 16개 시도 SKRB 매크로타일(public/korea/m_*.bin) 간판 밀도 대폭 상향 패처
// - 기존 건물 바이너리는 100% 보존하고, 각 500m 슬롯의 간판 테일만 소상공인 최신 데이터(shops_20260930.zip)로 재패킹
// - 청크당 간판 상한 30 -> 80개, 1~3층 층별 3.5m 격자 중복제거, 노이즈 상호 & U+00B7 제거
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { execFileSync, spawn } from 'node:child_process';
import { CHUNK_SIZE } from '../src/chunk-format.js';

const ROOT = process.cwd();
const SHOPS_ZIP = process.argv.find(a => a.startsWith('--shops-zip='))?.slice(12) || '/home/antigravity/korea-gis-cache/shops_20260930.zip';
const KOREA_DIR = path.join(ROOT, 'public/korea');
const MAX_PER_SLOT = 80;
const SKRB_MAGIC = 0x42524b53;

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const O = manifest.origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const quantCoord = (v, base) => Math.max(0, Math.min(65535, Math.round((v - (base - 250)) * 64)));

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

async function main() {
  const t0 = Date.now();
  // 기존 m_*.bin 매크로타일 집합
  const existingM = new Set(fs.readdirSync(KOREA_DIR).filter(f => f.startsWith('m_') && f.endsWith('.bin')));
  // macroKey -> Map(slot -> array of candidate shops)
  const byMacro = new Map();

  const listOut = execFileSync('unzip', ['-Z1', SHOPS_ZIP], { encoding: 'utf8' });
  const csvNames = listOut.split(/\r?\n/).filter(n => n.endsWith('.csv') && !n.includes('_서울_'));
  let totalParsed = 0, totalBuffered = 0;

  for (const csvName of csvNames) {
    let csvKept = 0;
    await new Promise((resolve, reject) => {
      const proc = spawn('unzip', ['-p', SHOPS_ZIP, csvName], { stdio: ['ignore', 'pipe', 'ignore'] });
      const rl = readline.createInterface({ input: proc.stdout, crlfDelay: Infinity });
      let first = true;
      rl.on('line', line => {
        if (first) { first = false; return; }
        if (!line) return;
        totalParsed++;
        const cols = parseCsvLine(line);
        if (cols.length < 39) return;
        const flStr = (cols[35] || '').trim();
        if (/^(B|-|지하)/i.test(flStr)) return;
        const flNum = parseInt(flStr, 10);
        const pri = (!flStr || flNum === 1) ? 0 : (flNum === 2 ? 1 : 2);
        if (pri === 2 && flNum > 3) return;
        const lon = parseFloat(cols[37]), lat = parseFloat(cols[38]);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 33.0 || lat > 38.7 || lon < 124.4 || lon > 132.0) return;
        const [wx, wz] = toXZ(lat, lon);
        const tx = Math.floor(wx / CHUNK_SIZE), tz = Math.floor(wz / CHUNK_SIZE);
        if (manifest.chunks[`${tx},${tz}`]) return; // 서울 청크는 s_*.json 사용
        const gx = tx >> 5, gz = tz >> 5;
        const mFile = `m_${gx}_${gz}.bin`;
        if (!existingM.has(mFile)) return;
        const nm = cleanShopName(cols[1], cols[2]);
        if (!nm) return;
        const nmBytes = Buffer.from(nm, 'utf8');
        if (nmBytes.length > 36) return;
        const cat = shopCategory(cols[3], cols[6], cols[8]);
        const catRank = cat === 2 ? 0 : cat === 0 ? 1 : cat === 1 ? 2 : cat === 4 ? 3 : cat === 3 ? 4 : 5;
        const slot = ((tz & 31) << 5) | (tx & 31);
        let sMap = byMacro.get(mFile);
        if (!sMap) byMacro.set(mFile, sMap = new Map());
        let arr = sMap.get(slot);
        if (!arr) sMap.set(slot, arr = []);
        arr.push({ wx, wz, pri, rank: pri * 10 + catRank, cat, nm, nmBytes });
        csvKept++;
      });
      rl.on('close', resolve);
      proc.on('error', reject);
    });
    totalBuffered += csvKept;
    console.log(`[CSV] ${csvName}: ${csvKept.toLocaleString()} shops`);
  }

  let patchedFiles = 0, totalSigns = 0, prevSigns = 0, totalBytes = 0, prevBytes = 0;
  for (const [mFile, sMap] of byMacro) {
    const m = mFile.match(/^m_(-?\d+)_(-?\d+)\.bin$/);
    if (!m) continue;
    const gx = +m[1], gz = +m[2];
    const fp = path.join(KOREA_DIR, mFile);
    const origCompressed = fs.readFileSync(fp);
    prevBytes += origCompressed.length;
    const raw = zlib.inflateRawSync(origCompressed);
    const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    if (dv.getUint32(0, true) !== SKRB_MAGIC) continue;

    const slotBuffers = new Array(1024);
    for (let slot = 0; slot < 1024; slot++) {
      const o0 = dv.getUint32(4 + slot * 4, true), o1 = dv.getUint32(8 + slot * 4, true);
      if (o1 <= o0 + 2 && !sMap.has(slot)) { slotBuffers[slot] = null; continue; }

      // 기존 건물 바이트 구간 정확히 파싱(건물 100% 보존)
      let bEnd = o0 + 2;
      if (o1 > o0 + 2) {
        const nb = dv.getUint16(o0, true);
        let o = o0 + 2;
        for (let k = 0; k < nb; k++) {
          const hd = dv.getUint16(o, true), nv = hd & 15; o += 4;
          o += nv ? nv * 4 : 6;
        }
        bEnd = o;
        if (o < o1) prevSigns += raw[o];
      }
      const bldSlice = o1 > o0 + 2 ? raw.subarray(o0, bEnd) : Buffer.from([0, 0]);

      const cands = sMap.get(slot);
      if (!cands?.length) {
        // 해당 슬롯에 새 상가가 없으면 원본 슬롯 그대로 유지
        slotBuffers[slot] = o1 > o0 + 2 ? raw.subarray(o0, o1) : null;
        continue;
      }
      cands.sort((a, b) => a.rank - b.rank || (a.wx - b.wx) || (a.wz - b.wz));
      const seenCell = new Set(), seenName = new Set(), kept = [];
      for (const s of cands) {
        if (kept.length >= MAX_PER_SLOT) break;
        const ck = `${Math.round(s.wx / 3.5)},${Math.round(s.wz / 3.5)},${s.pri}`;
        if (seenCell.has(ck)) continue;
        const nk = `${Math.round(s.wx / 25)},${Math.round(s.wz / 25)}:${s.nm}`;
        if (seenName.has(nk)) continue;
        seenCell.add(ck);
        seenName.add(nk);
        kept.push(s);
      }
      totalSigns += kept.length;

      const tx = gx * 32 + (slot & 31), tz = gz * 32 + (slot >> 5);
      const cx0 = tx * CHUNK_SIZE, cz0 = tz * CHUNK_SIZE;
      let signBytes = 1;
      for (const s of kept) signBytes += 6 + s.nmBytes.length;
      let len = bldSlice.length + signBytes;
      if (len & 1) len++;
      const cb = Buffer.alloc(len);
      bldSlice.copy(cb, 0);
      let o = bldSlice.length;
      cb[o++] = kept.length;
      for (const s of kept) {
        cb.writeUInt16LE(quantCoord(s.wx, cx0), o);
        cb.writeUInt16LE(quantCoord(s.wz, cz0), o + 2);
        o += 4;
        cb[o++] = s.cat;
        cb[o++] = s.nmBytes.length;
        s.nmBytes.copy(cb, o);
        o += s.nmBytes.length;
      }
      slotBuffers[slot] = cb;
    }

    let payloadBytes = 0;
    for (let i = 0; i < 1024; i++) if (slotBuffers[i]) payloadBytes += slotBuffers[i].length;
    const outRaw = Buffer.allocUnsafe(4104 + payloadBytes);
    outRaw.writeUInt32LE(SKRB_MAGIC, 0);
    let curOff = 4104;
    for (let i = 0; i < 1024; i++) {
      outRaw.writeUInt32LE(curOff, 4 + i * 4);
      const sb = slotBuffers[i];
      if (sb) { sb.copy(outRaw, curOff); curOff += sb.length; }
    }
    outRaw.writeUInt32LE(curOff, 4 + 1024 * 4);
    const outComp = zlib.deflateRawSync(outRaw, { level: 9 });
    fs.writeFileSync(fp, outComp);
    totalBytes += outComp.length;
    patchedFiles++;
  }

  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`=== NATIONWIDE SKRB SIGNS UPGRADE COMPLETE (${sec}s) ===`);
  console.log(`Parsed: ${totalParsed.toLocaleString()} -> Buffered: ${totalBuffered.toLocaleString()}`);
  console.log(`Patched macro-tiles: ${patchedFiles}, signs: ${prevSigns.toLocaleString()} -> ${totalSigns.toLocaleString()}`);
  console.log(`Patched macro-tiles disk delta: ${(prevBytes / 1048576).toFixed(2)} MB -> ${(totalBytes / 1048576).toFixed(2)} MB (+${((totalBytes - prevBytes) / 1048576).toFixed(2)} MB)`);
}

main().catch(err => { console.error(err); process.exit(1); });

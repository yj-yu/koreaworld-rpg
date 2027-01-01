// Reader of data/roads/seoul-turn-arrows.bin, the pavement arrows of the Seoul T-GIS A055_P survey.
// scripts/build-seoul-turn-arrows.mjs writes it, and packs it into public/data/lane-arrows/ for the game.
//
// DRN is degrees counterclockwise from east (checked on Teheran-ro and Gangnam-daero): 0 = +X, 90 = -Z, 180 = -X, 270 = +Z.
export const CELL_SIZE = 250;

export const ARROW_KINDS = [
  'straight',      // 0: 007 직진
  'left',          // 1: 005 좌회전
  'right',         // 2: 006 우회전
  'straight_left', // 3: 008 직진과 좌회전
  'straight_right',// 4: 009 직진과 우회전
  'uturn',         // 5: 010 유턴
  'left_uturn',    // 6: 011 좌회전과 유턴
  'left_right',    // 7: 013 좌우회전
  'all_three',     // 8: 014 직좌우회전
  'straight_uturn',// 9: 015 직진 및 유턴
  'yield',         // 10: 021 양보
  'bicycle',       // 11: 022/023 자전거도로
];

function cellKey(gx, gz) {
  return (gx + 32768) * 65536 + (gz + 32768);
}

export function parseArrowsBinary(buf) {
  if (!buf) throw new Error('Empty road-arrows buffer');
  const dv = ArrayBuffer.isView(buf)
    ? new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
    : new DataView(buf);
  if (dv.byteLength < 16) throw new Error('Truncated SARW header');
  if (dv.getUint8(0) !== 0x53 || dv.getUint8(1) !== 0x41 || dv.getUint8(2) !== 0x52 || dv.getUint8(3) !== 0x57) {
    throw new Error('Invalid SARW magic');
  }
  const version = dv.getUint16(4, true);
  if (version !== 1) throw new Error(`Unsupported SARW version: ${version}`);
  const flags = dv.getUint16(6, true);
  const count = dv.getUint32(8, true);
  const cellCount = dv.getUint32(12, true);
  const recBase = 16 + cellCount * 12;
  const expectedBytes = recBase + count * 12;
  if (dv.byteLength < expectedBytes) {
    throw new Error(`Truncated SARW body: got ${dv.byteLength}, need ${expectedBytes}`);
  }

  const cells = new Map();
  let offset = 0;
  for (let i = 0; i < cellCount; i++) {
    const o = 16 + i * 12;
    const gx = dv.getInt16(o, true);
    const gz = dv.getInt16(o + 2, true);
    const start = dv.getUint32(o + 4, true);
    const cnt = dv.getUint16(o + 8, true);
    const key = cellKey(gx, gz);
    if (cells.has(key) || start !== offset || !cnt || start + cnt > count) throw new Error('Invalid SARW directory');
    offset += cnt;
    cells.set(key, { start, cnt });
  }
  if (offset !== count) throw new Error('Incomplete SARW directory');
  return { version, flags, count, cellCount, recBase, dv, cells };
}

export function queryCells(data, px, pz, radius = 130, maxCount = 600) {
  if (!data || !data.cells) return [];
  const r2 = radius * radius;
  const gx0 = Math.floor((px - radius) / CELL_SIZE);
  const gx1 = Math.floor((px + radius) / CELL_SIZE);
  const gz0 = Math.floor((pz - radius) / CELL_SIZE);
  const gz1 = Math.floor((pz + radius) / CELL_SIZE);
  const dv = data.dv;
  const recBase = data.recBase;
  const out = [];

  for (let gx = gx0; gx <= gx1; gx++) {
    for (let gz = gz0; gz <= gz1; gz++) {
      const cell = data.cells.get(cellKey(gx, gz));
      if (!cell) continue;
      const end = cell.start + cell.cnt;
      for (let idx = cell.start; idx < end; idx++) {
        const o = recBase + idx * 12;
        const x = dv.getInt32(o, true) * 0.1;
        const z = dv.getInt32(o + 4, true) * 0.1;
        const dx = x - px;
        const dz = z - pz;
        const d2 = dx * dx + dz * dz;
        if (d2 > r2) continue;
        const deg = dv.getUint16(o + 8, true) * 0.1;
        const kind = dv.getUint8(o + 10);
        const len = dv.getUint8(o + 11) * 0.1;
        out.push({ x, z, deg, kind, len, d2 });
      }
    }
  }

  if (out.length > maxCount) {
    out.sort((a, b) => a.d2 - b.d2);
    out.length = maxCount;
  }
  return out;
}

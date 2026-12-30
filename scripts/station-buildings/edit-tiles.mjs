// 전국 건물 타일(public/korea/m_*.bin)의 건물 하나를 다른 모양으로 바꾸거나 새로 넣는다. 읽기는 small-stations/tiles.mjs, 형식은 src/korea-stream.js readSlot과 같다.
//   바꾼 건물은 같은 번호에 두고(다른 자료가 칸 안의 번호로 건물을 부른다), 새 건물은 칸의 마지막 번호 뒤에 넣는다.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { Tiles } from '../small-stations/tiles.mjs';
const SLOTS = 1024, HEAD = 4 + (SLOTS + 1) * 4;
export const KIND = 4, EST = 1 << 12;

/** 건물 한 채의 바이트. P: 꼭짓점 3 ~ 15개(m), 추정 높이 h */
export function encode(P, h, tx, tz, kind = KIND) {
  const n = P.length / 2; if (n < 3 || n > 15) throw new Error(`${n} corners`); const b = Buffer.alloc(4 + n * 4), q = (v, t) => { const u = Math.round((v - t * 500 + 250) * 64); if (u < 0 || u > 65535) throw new Error('outside its square'); return u; };
  b.writeUInt16LE(n | kind << 4 | EST, 0); b[2] = Math.round(h * 2); for (let i = 0; i < n; i++) { b.writeUInt16LE(q(P[2 * i], tx), 4 + i * 4); b.writeUInt16LE(q(P[2 * i + 1], tz), 6 + i * 4); } return b;
}
export class EditTiles extends Tiles {
  /** edits: { set: Map(번호 -> 바이트), add: [바이트] }를 500 m 칸 하나에 */
  edit(tx, tz, { set = new Map(), add = [] }) {
    const k = (tx >> 5) + '_' + (tz >> 5), m = this.tile(tx >> 5, tz >> 5), sl = ((tz & 31) << 5) | (tx & 31), a = m.readUInt32LE(4 + sl * 4), b = m.readUInt32LE(8 + sl * 4), parts = [];
    const n = b > a + 1 ? m.readUInt16LE(a) : 0; let o = a + 2; const head = Buffer.alloc(2); head.writeUInt16LE(n + add.length); parts.push(head);
    for (let i = 0; i < n; i++) { const nv = m.readUInt16LE(o) & 15, end = o + 4 + (nv ? nv * 4 : 6); parts.push(set.get(i) || m.subarray(o, end)); o = end; }
    parts.push(...add, n || b > a + 1 ? m.subarray(o, b) : Buffer.alloc(1)); let slot = Buffer.concat(parts); if (slot.length & 1) slot = Buffer.concat([slot, Buffer.alloc(1)]);
    const out = Buffer.concat([m.subarray(0, a), slot, m.subarray(b)]), d = slot.length - (b - a); for (let i = sl + 1; i <= SLOTS; i++) out.writeUInt32LE(m.readUInt32LE(4 + i * 4) + d, 4 + i * 4);
    if (out.readUInt32LE(4) !== HEAD) throw new Error('unexpected tile header'); this.map.set(k, out); this.dirty.add(k);
  }
  /** 가운데가 (x, z)에서 near m 안이고 넓이가 A와 비슷한 건물 { tx, tz, i, ... } */
  find(x, z, { near = 1, A = 0 } = {}) {
    const tx = Math.floor(x / 500), tz = Math.floor(z / 500);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const B = this.buildings(tx + a, tz + b); for (let i = 0; i < B.length; i++) { const P = B[i].P; let cx = 0, cz = 0, S = 0; for (let k = 0, j = P.length - 2; k < P.length; j = k, k += 2) { cx += P[k] * 2 / P.length; cz += P[k + 1] * 2 / P.length; S += (P[j] * P[k + 1] - P[k] * P[j + 1]) / 2; } if (Math.hypot(cx - x, cz - z) <= near && (!A || Math.abs(Math.abs(S) - A) < A * .03 + 2)) return { tx: tx + a, tz: tz + b, i, ...B[i] }; } }
    return null;
  }
  changed() { return [...this.dirty].filter(k => !zlib.inflateRawSync(fs.readFileSync(`${this.dir}/m_${k}.bin`)).equals(this.map.get(k))); }
}

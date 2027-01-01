// 철도 타일 public/korea/rw_{gx}_{gz}.json의 승강장 줄. 여섯째 칸이 1이면 이 도구가 놓은 추정 승강장이라, 다시 구울 때 지우고 새로 넣는다.
import fs from 'node:fs';
import path from 'node:path';
export const EST = 5, TILE = 16000;
export class RailTiles {
  constructor(dir) { this.dir = dir; this.map = new Map(); }
  file(k) { return path.join(this.dir, `rw_${k}.json`); }
  tile(k) { if (!this.map.has(k)) { const f = this.file(k), text = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; this.map.set(k, text ? { text, j: JSON.parse(text) } : null); } return this.map.get(k); }
  all() { return fs.readdirSync(this.dir).map(f => /^rw_(-?\d+_-?\d+)\.json$/.exec(f)?.[1]).filter(Boolean).sort(); }
  /** 전에 놓은 추정 승강장을 모두 뺀다 */
  reset() { for (const k of this.all()) { const t = this.tile(k); if (t.j.p) t.j.p = t.j.p.filter(r => !r[EST]); } }
  /** (x, z) 둘레 r m 안에 가운데가 있는 승강장 줄 */
  near(x, z, r) {
    const out = [], g = Math.floor; for (let a = g((x - r) / TILE); a <= g((x + r) / TILE); a++) for (let b = g((z - r) / TILE); b <= g((z + r) / TILE); b++) for (const p of this.tile(a + '_' + b)?.j.p || []) { const [cx, cz] = middle(p[0]); if (Math.hypot(cx - x, cz - z) < r) out.push(p); }
    return out;
  }
  add(row) { const [x, z] = middle(row[0]), k = Math.floor(x / TILE) + '_' + Math.floor(z / TILE), t = this.tile(k); if (!t) return false; (t.j.p ||= []).push(row); return true; }
  /** 달라진 타일만 쓴다. dry면 쓰지 않고 수만 센다 */
  save(dry) { let n = 0; for (const [k, t] of this.map) { if (!t) continue; const text = JSON.stringify(t.j); if (text === t.text) continue; n++; if (!dry) fs.writeFileSync(this.file(k), text); } return n; }
}
export function middle(pp) { let x = 0, z = 0; for (let i = 0; i < pp.length; i += 2) { x += pp[i]; z += pp[i + 1]; } return [x / pp.length / 5, z / pp.length / 5]; }

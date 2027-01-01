// 노선 자료(public/bus)가 없는 곳의 추정 노선 시험에 쓰는 정류장: OSM 정류장만 있던 때의 public/korea/bs_*.json 타일.
// 노선 자료가 있는 도시의 타일은 그 노선이 서는 정류장으로 만들어 추정 노선 시험과 맞지 않는다.
import fs from 'node:fs';
import zlib from 'node:zlib';

let tiles = null;
/** 'korea/bs_{gx}_{gz}.json' → 줄 목록, 그 이름이 아니면 null */
export function osmTile(name) {
  const m = /korea\/bs_(-?\d+)_(-?\d+)\.json$/.exec(name); if (!m) return null;
  if (!tiles) {
    tiles = new Map();
    for (const l of zlib.gunzipSync(fs.readFileSync(new URL('../../data/bus/official/osm-stops.tsv.gz', import.meta.url))).toString('utf8').trimEnd().split('\n')) {
      const f = l.split('\t'), r = [+f[0], +f[1], +f[2], +f[3], f[4], f[5] || '', f[6] || ''], k = Math.floor(r[0] / 160000) + '_' + Math.floor(r[1] / 160000);
      tiles.has(k) ? tiles.get(k).push(r) : tiles.set(k, [r]);
    }
  }
  return tiles.get(m[1] + '_' + m[2]) || [];
}

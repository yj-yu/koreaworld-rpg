// 서울 지하철 1~9호선 시각표와 역별 승하차를 작은 메모리로 읽는다 (DOM 없음). 만드는 쪽: scripts/pack-seoul-rail.mjs
//   data/seoul-rail-times.bin  열차별 역 시각(5초 단위)과 역별 시간대 승하차. 출처는 data/transit/README.md
// JSON을 객체로 펼치면 3.5 MB가 들어 휴대폰에 무겁다. 숫자는 형식 배열 그대로 두고 시각표는 물어본 역만 그때 만든다(약 0.15 MB).
// 파일 꼴: deflate-raw( [머리말 바이트 수 u32][머리말 JSON][배열들] ), 배열마다 4바이트 줄맞춤. head.a = [[이름, 형식, 개수], ...]
import { stnKey } from './seoul-transit-core.js';

const TYPES = { u8: Uint8Array, u16: Uint16Array, u32: Uint32Array };
const pad4 = n => n + 3 & ~3;
export function split(ab) {
  const n = new DataView(ab).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), out = { head };
  let o = pad4(4 + n);
  for (const [k, t, len] of head.a) { out[k] = new TYPES[t](ab, o, len); o = pad4(o + out[k].byteLength); }
  return out;
}
const inflate = async r => new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
const load = url => fetch(url).then(async r => (r.ok ? split(await inflate(r)) : null));

export function openRail(p) {
  if (!p) return null;
  const { head, on, runs, path, start, vec, vecAt, vecs } = p, index = new Map(head.st.map(([line, name], i) => [line + '|' + name, i]));
  // runs: 묶음마다 [노선, 요일(1 평일, 2 토, 3 휴일), 역 차례 시작, 열차 시작]. path의 값은 head.st 번호
  const count = runs.length / 4 - 1, memo = new Map();
  // 한 역의 출발 시각을 요일과 다음 역마다 모은다. 종점까지 가는 열차인지는 자료에 없어 방면은 다음 역 이름으로 적는다
  function departures(si) {
    let tt = memo.get(si); if (tt) return tt;
    const rows = new Map();
    for (let r = 0; r < count; r++) {
      const p0 = runs[r * 4 + 2], p1 = runs[r * 4 + 6], day = runs[r * 4 + 1];
      for (let k = p0; k < p1 - 1; k++) {
        if (path[k] !== si) continue;
        const to = path[k + 1], key = day + '|' + to;
        let row = rows.get(key); if (!row) rows.set(key, row = { dest: head.st[to][1], day, dir: 0, times: [] });
        for (let t = runs[r * 4 + 3]; t < runs[r * 4 + 7]; t++) {
          let v = start[t]; const o = vecAt[vec[t]];
          for (let j = 0; j < k - p0; j++) v += vecs[o + j];
          row.times.push(v / 12);
        }
      }
    }
    tt = [...rows.values()]; for (const row of tt) row.times.sort((a, b) => a - b);
    if (memo.size >= 6) memo.delete(memo.keys().next().value); // 최근에 본 역만 둔다
    memo.set(si, tt); return tt;
  }
  const find = (line, name) => index.get(line + '|' + stnKey(name));
  const get = (line, name) => { const i = find(line, name); return i === undefined ? null : { get tt() { return departures(i); } }; };
  /** 이 역(여러 노선이면 합) 이 시간 승하차 합. 자료가 없으면 -1 */
  const hourAt = (lines, name, h) => { let v = 0, any = false; for (const l of lines) { const i = find(l, name); if (i !== undefined && head.st[i][3]) { any = true; v += on[i * 48 + h] + on[i * 48 + 24 + h]; } } return any ? v : -1; };
  return { src: head.src, ym: head.ym, q: head.q, get, hourAt, size: head.st.length };
}

// 한 번만 받는다. 없거나 못 읽으면(DecompressionStream이 없는 오래된 브라우저) null이고 부르는 쪽은 예전 표시로 돌아간다
let rail = null;
export const loadRail = url => (rail ||= load(url).then(openRail).catch(() => null));

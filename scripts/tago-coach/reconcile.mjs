// TAGO 터미널 번호를 게임의 터미널 목록(scripts/bake-bus-terminals.mjs)과 고속, 시외버스가 서는 곳(public/bus/coach/index.json)에 맞춘다.
// 파일도 시계도 읽지 않는다. 위에서부터 먼저 맞는 규칙을 쓴다:
//   id     터미널 목록 원본(data/bus/terminals/upstream.tsv)에 같은 TAGO 번호가 적힌 줄
//   osm    노선 파일이 가리키는 터미널의 OSM 객체가 같은 줄(한 터미널에 TAGO 번호가 둘일 때: 청주(고속)과 청주(센트럴))
//   place  그 줄이 목록에 없으면 자리로: ANY m 안, 곳 이름이 한쪽에 들어 있고 PART m 안, 곳 이름이 같고 SAME m 안(터미널 목록과 같은 기준)
//   name   원본에 자리가 없으면(영광, 마산남부) 이름이 TAGO 이름과 글자까지 같은 서는 곳이 하나뿐일 때 그곳
// 서는 곳: 맞은 터미널에 서는 것으로 적힌 이름들. 하나도 없으면 TAGO 이름과 같은 이름의 서는 곳이 NEAR m 안에 있을 때 그곳을 쓰고
//   est로 표시한다(남원고속버스터미널은 1.4 km 떨어진 남원공용버스터미널에서 탄다). 그것도 없으면 탈 곳이 없는 터미널이다(진도).
// Matching rule between TAGO terminal ids and the game's terminals and coach stops. Pure: no files, no clock.
import { RULE } from '../bus-terminals/reconcile.mjs';
import { stem } from '../bus-terminals/upstream.mjs';
import { key } from '../bus/lib.mjs';

export const NEAR = 3000;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = (list, p, ok) => list.reduce((best, t) => { const d = dist(t, p), why = ok(t, d); return why && (!best || d < best.d) ? { t, d, why } : best; }, null);
/** 자리로 같은 터미널인가(터미널 목록의 규칙에서 옮긴 이름 규칙만 뺀 것) */
const samePlace = (name, t, d) => {
  if (d <= RULE.ANY) return true;
  const a = stem(name), b = stem(t.name);
  return d <= RULE.PART && a.length > 1 && b.length > 1 && (a.includes(b) || b.includes(a)) || d <= RULE.SAME && a === b;
};

/** terminal: { id, name (TAGO 이름), osm, osmName (원본 줄의 이름, 있을 때), x, z (자리가 없으면 null) }, rows: upstream.tsv의 줄 [{ name, osm, exp, sub }],
 *  gazetteer: [{ name, also, x, z, prov, county, coach, added }], stops: [{ name, x, z }]
 *  → { rule, gz (목록의 터미널 또는 null), names (서는 곳 이름들), est (가까운 다른 터미널에서 타면 true), x, z } */
export function resolve(terminal, { rows, gazetteer, stops }) {
  const listed = row => row && gazetteer.find(g => g.name === row.name || g.also.includes(row.name));
  const here = terminal.x == null ? null : terminal, known = new Set(stops.map(s => s.name));
  let rule = 'id', gz = listed(rows.find(r => r.exp === terminal.id || r.sub === terminal.id));
  if (!gz && terminal.osm && (gz = listed(rows.find(r => r.osm === terminal.osm)))) rule = 'osm';
  if (!gz && here && (gz = nearest(gazetteer, here, (t, d) => samePlace(terminal.osmName || terminal.name, t, d))?.t)) rule = 'place';
  if (!gz) { gz = null; rule = ''; }
  let names = gz ? gz.coach.filter(n => known.has(n)) : [], est = false, at = here || gz;
  if (!gz && !here) {
    const same = stops.filter(s => s.name === terminal.name);
    if (same.length === 1) { rule = 'name'; names = [same[0].name]; at = same[0]; gz = nearest(gazetteer, at, (t, d) => d <= RULE.SAME && t.coach.includes(at.name))?.t || null; }
  }
  if (!names.length && at) {
    const want = key(terminal.name), hit = nearest(stops, at, (s, d) => d <= NEAR && key(s.name) === want);
    if (hit) { names = [hit.t.name]; est = true; }
  }
  return { rule, gz, names, est, x: at ? Math.round(at.x) : null, z: at ? Math.round(at.z) : null };
}

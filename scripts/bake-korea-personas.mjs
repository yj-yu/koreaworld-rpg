#!/usr/bin/env node
// 전국 페르소나 조각 굽기: Nemotron-Personas-Korea 표본(JSONL, scripts/fetch-nemotron-korea.py가 만든 것)을
// 시군구 단위 작은 JSON 조각(public/korea/ps/<번호>.json)과 색인(public/data/npc/korea-personas.json)으로 바꾼다.
// 게임은 플레이어가 간 지역의 조각만 워커에서 한 번 받아(public/npc/pop-worker.js), 거리 시민의 이름, 말투, 사연에 쓴다.
// 정적 자료라 매 프레임 비용이 없고, 받는 조각 수에 상한이 있다(npc-sim.js PS_MAX).
// 자료: nvidia/Nemotron-Personas-Korea, CC BY 4.0 (색인에 출처, 리비전, 라이선스를 적는다)
//   node scripts/bake-korea-personas.mjs --input /tmp/npk-korea.jsonl [--per 300] [--check]
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { auditRecordJoints } from './import-nemotron-personas.mjs';

const ROOT = new URL('../', import.meta.url);
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
export const COLS = ['name', 'sx', 'age', 'marital', 'edu', 'family_type', 'housing', 'occupation', 'persona', 'professional', 'family', 'hobbies', 'culture', 'goals', 'id'];

// korea-gov 시군구 이름과 맞추기 (region-pop.js provOf와 같은 규칙)
const provOf = u => (u.short === '전남광주' ? (u.type === '구' ? '광주' : '전남') : u.short);
const PROV = { 서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천', 광주광역시: '광주', 대전광역시: '대전', 울산광역시: '울산', 세종특별자치시: '세종', 경기도: '경기', 강원도: '강원', 강원특별자치도: '강원', 충청북도: '충북', 충청남도: '충남', 전라북도: '전북', 전북특별자치도: '전북', 전라남도: '전남', 경상북도: '경북', 경상남도: '경남', 제주특별자치도: '제주' };
export function unitMatcher(units) {
  const by = new Map();
  for (const u of units) { const p = provOf(u); (by.get(p) || by.set(p, []).get(p)).push(u.name); }
  return (district, province) => {
    const s = String(district || '').trim(), m = s.match(/^([^-\s]+)[-\s]+(.+)$/);
    let p = PROV[province] || province || (m && (PROV[m[1]] || m[1])), rest = m ? m[2].trim() : s;
    if (p === '전남광주') p = /구$/.test(rest) ? '광주' : '전남';
    const L = by.get(p) || (p === '세종' ? by.get('세종') : null); if (!L) return null;
    const first = rest.split(/\s+/)[0];
    const hit = L.find(n => n === rest) || L.find(n => n === first) || L.find(n => rest.startsWith(n)) || L.find(n => n.startsWith(first.replace(/(시|군|구)$/, '')));
    return hit ? `${p}-${hit}` : null;
  };
}
// 문장 단위로 잘라 길이 상한 (말투와 사연에 필요한 만큼만)
export const trim = (s, n = 110) => { s = String(s || '').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const c = s.slice(0, n), k = Math.max(c.lastIndexOf('. '), c.lastIndexOf('다.'), c.lastIndexOf('요.')); return k > 30 ? c.slice(0, k + (c[k] === '.' ? 1 : 2)).trim() : c.replace(/\s+\S*$/, '') + '.'; };
const nameOf = (r, i) => String(r.persona || '').match(/^([가-힣]{2,4})\s*씨는/)?.[1] || (r.last_name && r.first_name ? r.last_name + r.first_name : null);

/** 행 목록 -> { index, shards } (테스트도 이 함수를 쓴다) */
export function bake(rows, units, { per = 300, meta = {} } = {}) {
  const match = unitMatcher(units), by = new Map(); let bad = 0, nomatch = 0, noname = 0;
  for (const r of rows) {
    if (auditRecordJoints(r).length) { bad++; continue; }
    const k = match(r.district, r.province); if (!k) { nomatch++; continue; }
    const nm = nameOf(r); if (!nm) { noname++; continue; }
    const L = by.get(k) || by.set(k, []).get(k); if (L.length >= per) continue;
    L.push([nm, r.sex === '여자' ? 1 : 0, +r.age, r.marital_status || '', r.education_level || '', r.family_type || '', r.housing_type || '', r.occupation || '',
      trim(r.persona), trim(r.professional_persona, 90), trim(r.family_persona, 90), trim(r.hobbies_and_interests, 70), trim(r.cultural_background, 90), trim(r.career_goals_and_ambitions, 70), String(r.uuid || '').replace(/-/g, '').slice(0, 12)]);
  }
  const keys = [...by.keys()].sort(), shards = keys.map(k => by.get(k).sort((a, b) => a[2] - b[2] || (a[14] < b[14] ? -1 : 1)));
  const index = {
    schema: 'koop-korea-personas/1', cols: COLS, dataset: 'nvidia/Nemotron-Personas-Korea', license: 'CC-BY-4.0',
    attribution: 'NVIDIA Nemotron-Personas-Korea (CC BY 4.0). 이름, 말투, 사연 문장을 빌려 쓰며 일과, 집, 일터는 게임 시뮬레이션이 정한다. 합성 인물이며 실제 사람이 아니다.',
    revision: meta.revision || null, rowsSeen: meta.rows_seen || rows.length, per, skipped: { audit: bad, nomatch, noname },
    n: shards.reduce((a, s) => a + s.length, 0), d: Object.fromEntries(keys.map((k, i) => [k, [i, shards[i].length]])),
  };
  return { index, shards };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const inp = arg('input'); if (!inp) { console.error('usage: --input <jsonl> [--per 300] [--check]'); process.exit(2); }
  const lines = fs.readFileSync(inp, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const meta = lines[0]?._meta || {}, rows = lines.filter(r => !r._meta);
  const units = JSON.parse(fs.readFileSync(new URL('public/data/gov/korea-gov.json', ROOT), 'utf8')).units;
  const { index, shards } = bake(rows, units, { per: +(arg('per') || 300), meta });
  const dir = new URL('public/korea/ps/', ROOT), out = new URL('public/data/npc/korea-personas.json', ROOT);
  const files = [[out, JSON.stringify(index) + '\n'], ...shards.map((s, i) => [new URL(`${i}.json`, dir), JSON.stringify(s)])];
  if (process.argv.includes('--check')) {
    const diff = files.filter(([u, t]) => !fs.existsSync(u) || fs.readFileSync(u, 'utf8') !== t);
    if (diff.length) { console.error('korea personas differ:', diff.length, 'files'); process.exit(1); }
    console.log('korea personas up to date'); process.exit(0);
  }
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (/^\d+\.json$/.test(f)) fs.unlinkSync(new URL(f, dir));
  for (const [u, t] of files) fs.writeFileSync(u, t);
  const bytes = files.reduce((a, [, t]) => a + Buffer.byteLength(t), 0);
  console.log(`personas ${index.n} in ${shards.length} units, ${(bytes / 1048576).toFixed(1)} MB raw, skipped ${JSON.stringify(index.skipped)}`);
}

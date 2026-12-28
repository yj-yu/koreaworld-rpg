// 범종 치기 절 표 맞추기(public/journey/bell-core.js TEMPLES): world-static heroLandmarks 의 절(bell-core templeSites)을 그대로 구워 넣음.
// 게임은 이 표만 씀(엽서처럼 네트워크 없는 모듈). 히어로 절은 여러 세션이 각자 만든 스크립트(gen-*-heritage-*.mjs, regional-landmarks 등)로
// world-static 에 늘어나므로 손으로 다시 구우면 늘 늦음(tests/temple-bell.mjs 'bell-core TEMPLES is stale'). 그래서 npm run build 가 vite 앞에서
// 이 스크립트를 돌림: 빌드하는 모든 세션(perf:quick 포함)과 배포 빌드가 같은 world-static 으로 표를 맞춤. 바뀐 게 없으면 파일을 안 건드림.
// 새 절 이름의 영어(public/i18n/en.json, 'OO사' -> 'Xxxsa'): en.json 에 그 히어로 전체 이름의 번역이 있으면 거기서 [A-Z][a-z]+sa 를 가져와 넣음
//   (예: '부여 무량사 오층석탑' -> 'Five-story Stone Pagoda of Muryangsa Temple, Buyeo' -> '무량사': 'Muryangsa'). 없으면 알림만(빌드는 계속)
// 사용: node scripts/bake-temple-bell.mjs          맞춤(바뀌면 씀)
//       node scripts/bake-temple-bell.mjs --check  다르면 exit 1(쓰지 않음)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P_CORE = path.join(ROOT, 'public/journey/bell-core.js'), P_EN = path.join(ROOT, 'public/i18n/en.json');
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

// heroes, enText: world-static heroLandmarks, en.json 글 대신 쓸 것(시험용, check 와 함께)
export async function bakeTempleBell({ check = false, log = console.log, heroes = null, enText = null } = {}) {
  const B = await import(pathToFileURL(P_CORE).href + '?t=' + Date.now());
  const WS = heroes ? { heroLandmarks: heroes } : JSON.parse(rd('public/data/world-static.json')), O = JSON.parse(rd('public/chunks/manifest.json')).origin;
  const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
  const byId = new Map(WS.heroLandmarks.map(l => [String(l.id), l]));
  const S = B.templeSites(WS.heroLandmarks, toXZ).map(t => ({ id: t.id, name: t.name, la: byId.get(t.id).lat, lo: byId.get(t.id).lon }));
  // TEMPLES 줄: 150 자 안팎으로 묶음, 위도 경도 소수 5자리
  const rows = S.map(t => `[${JSON.stringify(t.id)},${JSON.stringify(t.name)},${t.la.toFixed(5)},${t.lo.toFixed(5)}]`);
  const lines = []; let line = '';
  for (const r of rows) { if ((line + r).length > 150) { lines.push(line); line = ''; } line += r + ','; }
  lines.push(line);
  const block = `// 절 표(templeSites(world-static heroLandmarks) 를 구운 것, 위도 경도 소수 5자리): 게임은 파일을 따로 받지 않음(엽서처럼 네트워크 없는 모듈).
// scripts/bake-temple-bell.mjs 가 만듦(npm run build 가 vite 앞에서 돌려 world-static 과 늘 맞춤, 손으로 고치지 않음): [id, 이름, 위도, 경도]
export const TEMPLES = [
${lines.map(l => '  ' + l).join('\n')}
];
export const templeTable = toXZ => TEMPLES.map(([id, name, la, lo]) => { const [x, z] = toXZ(la, lo); return { id, name, x, z }; });
`;
  const lf = s => s.replaceAll('\r\n', '\n'); // Git gives these files Windows line endings there
  const core = lf(fs.readFileSync(P_CORE, 'utf8')), A = 'export function templeAt(sites, x, z) {', i0 = core.indexOf('// 절 표('), i1 = core.indexOf(A);
  if (core.split(A).length !== 2 || i0 < 0 || i0 > i1) throw Error('bell-core.js: temple table anchors not found');
  const core2 = core.slice(0, i0) + block + core.slice(i1);
  // 새 절 이름의 영어
  const en = lf(enText ?? fs.readFileSync(P_EN, 'utf8')), EN = JSON.parse(en), add = [], noName = [];
  for (const t of S) {
    if (EN[t.name] || add.some(([k]) => k === t.name)) continue;
    const m = /\b([A-Z][a-z]+sa)\b/.exec(EN[byId.get(t.id).name] || '');
    if (m) add.push([t.name, m[1]]); else noName.push(`${t.name} (${byId.get(t.id).name})`);
  }
  let en2 = en;
  if (add.length) {
    if (!en.startsWith('{\n')) throw Error('en.json: expected an object starting with "{\\n"');
    en2 = '{\n' + add.map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join('') + en.slice(2);
    JSON.parse(en2);
  }
  const stale = core2 !== core || en2 !== en, was = B.TEMPLES.length;
  if (noName.length) log(`[bake-temple-bell] no English name found for: ${noName.join(', ')} (add "OO사": "Xxxsa" to public/i18n/en.json)`);
  if (check) { log(stale ? `[bake-temple-bell] STALE: bell-core TEMPLES ${was}, world-static ${S.length}${add.length ? `, ${add.length} English names missing` : ''}` : `[bake-temple-bell] ok: ${S.length} temples`); return { stale, n: S.length, was, add, noName }; }
  if (core2 !== core) fs.writeFileSync(P_CORE, core2);
  if (en2 !== en) fs.writeFileSync(P_EN, en2);
  log(stale ? `[bake-temple-bell] synced: ${was} -> ${S.length} temples${add.length ? `, English names added: ${add.map(([k, v]) => `${k} ${v}`).join(', ')}` : ''}` : `[bake-temple-bell] ok: ${S.length} temples`);
  return { stale, n: S.length, was, add, noName };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = await bakeTempleBell({ check: process.argv.includes('--check') });
  if (process.argv.includes('--check') && r.stale) process.exit(1);
}

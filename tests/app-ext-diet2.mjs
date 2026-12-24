// 번들 줄이기 2회차(2026-12-13): 지하철(subway), 옥상 소품(rooftops), 안내표지판 글자(guide-signs), 건축 인스턴싱(arch-instancing, ?arch=1),
// 산악 전망데크(decks)의 본체를 public/app-ext 로 옮김.
// - 자료(JSON)를 받는 넷은 src 의 같은 이름 파일이 번들 안에 작게 남아 자료 받기(J, 같은 주소의 fetch)와 의존성을 넘겨 본체를 한 번 불러 make 를 부르고
//   같은 이름을 내보냄(게임은 load* 를 기다린 뒤 씀, node 는 불러올 때 받아 둠). 그래서 자료 소비자 검사(data-contracts)는 예전 파일에서 그대로 찾는다.
// - 자료가 없는 데크는 1회차(zones, weather, fleet)와 같이 lazy-entry APP_DEPS 로 부르고, src 파일은 node 용(번들 밖).
// 확인: (1) src 파일이 예전 이름(+ load*)을 내보내고 node 에서 돈다, (2) 본체가 __lib 에서 꺼내는 이름을 넘기는 쪽이 모두 넘김,
// (3) 본체는 data/*.json 을 직접 받지 않고, 본체가 부르는 J 주소는 src 의 J 에 있음, (4) 본체는 아무것도 가져오지 않음,
// (5) 게임 쪽: 불러오는 순서(load* 다음 create*), 데크 src 파일은 게임에서 가져오지 않음
// Run: node tests/app-ext-diet2.mjs
import '../scripts/lib/node-shim.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rd = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const MODS = {
  subway: ['src/subway.js', 'public/app-ext/subway.js', ['SEOUL_METRO_LINES', 'createSubwaySystem', 'loadSubwayMeta']],
  'guide-signs': ['src/props/guide-signs.js', 'public/app-ext/guide-signs.js', ['createAptNumbers', 'createBridgeNames', 'createGuideSigns', 'createRoofBillboards', 'createTowerNames', 'faceDests', 'loadGuideSigns', 'pickDests']],
  rooftops: ['src/props/rooftop-props.js', 'public/app-ext/rooftops.js', ['createRooftopProps', 'loadRooftopProps']],
  arch: ['src/arch-instancing.js', 'public/app-ext/arch-instancing.js', ['createArchPool', 'loadArchPool']],
  decks: ['src/props/mountain-decks.js', 'public/app-ext/decks.js', ['MOUNTAIN_DECKS', 'createMountainDecks']],
};

// 1. 이름과 node 실행(예전 이름은 origin/main 89dac9703 과 같고, 자료 받는 넷은 load* 하나씩 더함)
for (const [n, [p, , names]] of Object.entries(MODS)) {
  const m = await import('../' + p);
  assert.deepEqual(Object.keys(m).sort(), names, n + ' exports');
}
const S = await import('../src/subway.js');
const meta = await S.loadSubwayMeta();
assert.ok(meta && typeof meta === 'object' && meta.banner, 'subway meta loads in node through the src J');
assert.equal(await S.loadSubwayMeta(), meta, 'subway meta is fetched once');
const D = await import('../src/props/mountain-decks.js');
assert.ok(D.MOUNTAIN_DECKS.length >= 10 && D.MOUNTAIN_DECKS.every(r => r.length === 4), 'mountain deck table');
const G = await import('../src/props/guide-signs.js');
assert.ok(Array.isArray(G.pickDests([], 0, 0, 1, 0, -30, 30)), 'guide signs run through the wrapper');
// 본체 주소: 네 src 파일이 같은 한 줄(node 는 파일, 게임은 페이지 기준 app-ext/)을 씀
const URL_LINE = "const appExtUrl = n => (globalThis.process?.versions?.node ? import.meta.url.replace(/\\/src\\/.*$/, '/public/app-ext/') + n : new URL('app-ext/' + n, document.baseURI).href);";
for (const [n, [src]] of Object.entries(MODS)) if (n !== 'decks') assert.ok(rd(src).includes(URL_LINE), src + ' body url');

// 2. 의존성: 본체가 꺼내는 이름 = src 파일의 make 호출(데크는 lazy-entry APP_DEPS 와 src 파일 둘 다)이 넘기는 이름
const libNames = f => { const m = rd(f).match(/^const \{ ([^}]+) \} = __lib;$/m); assert.ok(m, f + ' takes __lib'); return m[1].split(',').map(s => s.trim()); };
const keysOf = body => new Set(body.split(',').map(s => s.trim().split(':')[0].trim()));
const le = rd('src/lazy-entry.js'), sm = rd('src/streamer.js');
for (const [n, [src, pub]] of Object.entries(MODS)) {
  const call = rd(src).match(n === 'decks' ? /make\(\{ ([^}]+) \}\)/ : /m\.default\(\{ ([^}]+) \}\)/);
  assert.ok(call, src + ' calls make'); const give = keysOf(call[1]);
  for (const k of libNames(pub)) assert.ok(give.has(k), `${src} gives ${k}`);
}
const dk = le.match(/^  decks: \(\) => \(\{ ([^}]+) \}\),?$/m); assert.ok(dk, 'APP_DEPS.decks');
for (const k of libNames('public/app-ext/decks.js')) assert.ok(keysOf(dk[1]).has(k), 'APP_DEPS.decks gives ' + k);

// 3. 자료: 본체는 data/*.json 을 직접 받지 않고, 부르는 J 주소는 src 의 J 에 있으며 그 J 는 같은 주소를 받음
for (const [n, [src, pub]] of Object.entries(MODS)) {
  const t = rd(pub), s = rd(src);
  assert.ok(!/\bfetch\s*\(\s*(?:assetUrl\(\s*)?['"`]data\/[^'"`]+\.json/.test(t), pub + ' fetches no data json itself');
  for (const [, u] of t.matchAll(/J\['(data\/[^']+\.json)'\]/g)) {
    assert.ok(s.includes(`'${u}': `) && (s.includes(`fetch('${u}')`) || s.includes(`fetch(assetUrl('${u}'))`) || s.includes(`ask(assetUrl('${u}'))`)), `${src} J serves ${u}`);
  }
}
// 옥상 본체의 getJ 는 J 를 먼저 씀(그 밖 chunks/bake-tiles.json 만 fetch)
const rooftops = rd('public/app-ext/rooftops.js');
assert.ok(rooftops.includes('const fetchJ = (u, options) => (J[u] ? J[u](options) : fetch(u, options));'));
// The same placement URL and abort signal must reach fetch on every attempt.
assert.ok(rooftops.includes('const getJ = (url, apply) => loadPart(url, readList,'));
assert.ok(rooftops.includes('value = await read(url, { signal: request.signal });'));
assert.match(rooftops, /async function readList\(url, options\) \{\s*const \w+ = await fetchJ\(url, options\);/);
assert.ok(rooftops.includes('const response = await fetchJ(url, { signal: request.controller.signal });'));
assert.ok(rooftops.includes("await fetchJ('data/rooftop-props-meta.json', { signal: request.signal })"));
const roofJ = rd('src/props/rooftop-props.js');
assert.ok(roofJ.includes("'data/rooftop-props-meta.json': options => fetch('data/rooftop-props-meta.json', options)"));
for (const u of ['seoul-streams', 'seoul-markets', 'seoul-community-props']) {
  const url = `data/${u}.json`;
  assert.ok(rooftops.includes(`getJ('${url}',`), 'rooftops getJ ' + u);
  assert.ok(roofJ.includes(`'${url}': options => fetch('${url}', options)`), 'rooftops J ' + u);
}

// 4. 본체는 아무것도 가져오지 않음, import.meta 없음(Vite 가 손대지 않는 파일), 금지 문자 없음
for (const [, pub] of Object.values(MODS)) {
  const t = rd(pub);
  assert.ok(!/^import /m.test(t) && !/\bimport\s*\(\s*['"`][^'"`]+['"`]/.test(t), pub + ' imports nothing');
  assert.ok(!/import\.meta/.test(t), pub + ' has no import.meta');
  assert.ok(!/[\u00b7\u2013\u2014]/.test(t));
}

// 5. 게임 쪽 순서와 경로
assert.ok(/const \[, stationsRaw\] = await Promise\.all\(\[loadSubwayMeta\(\), getSubway\(\)\]\);\n\s*(?:await work\.turn\(\);\s*)?R\.subway = createSubwaySystem\(/.test(le), 'subway: meta (and body) before create');
assert.ok(/await Promise\.all\(\[appExt\('decks'\), loadRooftopProps\(\)\]\);\n\s*(?:await work\.turn\(\);\s*)?R\.rooftops = createRooftopProps\(base\); (?:await work\.turn\(\); )?R\.mountainDecks = createMountainDecks\(base\);/.test(le), 'rooftops and decks loaded before create');
assert.ok(/const ARCH_ON = \/\[\?&\]arch=1\/\.test\(QS\)[^\n]*\n(?:[^\n]*\n){0,3}\s*const archP = ARCH_ON && import\('\.\/arch-instancing\.js'\)\.then\(m => m\.loadArchPool\(\)\.then\(\(\) => m\)\)\.then\(m => \(archM = m\.createArchPool\(/.test(sm), 'arch: only with ?arch=1, body before create');
assert.ok(/import \{ createGuideSigns, createRoofBillboards, createAptNumbers, createBridgeNames, createTowerNames, loadGuideSigns \} from '\.\/guide-signs\.js';/.test(roofJ) && /Promise\.all\(\[loadGuideSigns\(\), import(?:Ext)?\(/.test(roofJ), 'rooftops load the guide-signs body first');
const BUNDLED = new Set([...Object.entries(MODS).filter(([n]) => n !== 'decks').map(([, v]) => v[0]), 'src/lazy-entry.js', 'src/streamer.js']);
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
for (const f of walk('src').filter(f => f.endsWith('.js') && f !== 'src/props/mountain-decks.js')) {
  for (const [, spec] of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import\()\s*'(\.{1,2}\/[^']+)'/g)) {
    const to = new URL(spec, new URL('file:///' + f)).pathname.slice(1);
    assert.ok(to !== 'src/props/mountain-decks.js', `${f} imports the node-only decks file`);
    // 번들 안 파일(옮긴 넷의 src, lazy-entry, streamer)은 public 을 정적으로 가져오지 않음(1회차 node 전용 src 파일은 예외)
    // geometry-rest.js(2 KB)도 같은 까닭으로 쓴다: 움직이지 않는 형상을 비우고, 그래픽 컨텍스트를 잃으면 되돌린다.
    // canvas-rest.js(2.7 KB)는 청크 그림을 올린 뒤 메모리에서 비우는 작은 도구라 첫 청크부터 있어야 한다. 용량은 perf-budget 의 번들 한도가 본다.
    if (BUNDLED.has(f)) assert.ok(!to.startsWith('public/') || /^public\/lib\/(?:canvas|geometry)-rest\.js$/.test(to), `${f} imports ${to} (would bundle it)`);
  }
}
// 번들 안 src 파일의 node 전용 받기(최상위 await)는 Vite PROD 에서 빠지는 조건 안에만 (함수 안의 await 는 들여 쓴 줄)
for (const [n, [src]] of Object.entries(MODS)) if (n !== 'decks') assert.ok(/^if \(!import\.meta\.env\?\.PROD\) await load\w+\(\);$/m.test(rd(src)) && rd(src).split('\n').filter(l => /^\S.*\bawait\b/.test(l)).length === 1, src + ' awaits only in node');

console.log('[PASS] app-ext diet 2: subway, rooftop props, guide signs, arch instancing and mountain decks bodies live in public/app-ext; the json fetches stay in the src files (same urls, handed in as J), src files keep their names (+ load*), every __lib name is handed, the game loads each body before creating, nothing bundled imports public');
process.exit(0);

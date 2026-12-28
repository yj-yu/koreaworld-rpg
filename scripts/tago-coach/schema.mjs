// 구운 실제 시각표(public/data/coach-real/)의 모양을 확인한다. 굽기와 시험이 함께 쓴다. 틀리면 무엇이 틀렸는지 적어 던진다.
// Shape checks for the baked coach timetable files, shared by the bake and the tests.
const fail = (f, why) => { throw new Error(`coach-real ${f}: ${why}`); };
const int = v => Number.isInteger(v);

export function validateIndex(ix) {
  const f = 'index.json';
  for (const k of ['source', 'license', 'release', 'sample', 'commit', 'hash', 'method']) if (typeof ix[k] !== 'string' || !ix[k]) fail(f, `${k} missing`);
  if (ix.estimated !== false) fail(f, 'estimated must be false: the departures are published values');
  if (!Array.isArray(ix.g) || ix.g.length > 10 || new Set(ix.g).size !== ix.g.length) fail(f, 'grades must be at most ten distinct names (one digit each)');
  if (!Array.isArray(ix.p) || !ix.p.every(p => /^[a-z]+$/.test(p[0]) && p[1] && int(p[2]) && p[2] >= 0)) fail(f, 'province rows');
  const seen = new Set();
  ix.t.forEach(([names, x, z, p, flags, label, tago], i) => {
    if (!Array.isArray(names) || !int(x) || !int(z) || !ix.p[p] || !int(flags) || !label || !tago?.length) fail(f, `terminal ${i}`);
    for (const n of names) { if (seen.has(n)) fail(f, `coach stop ${n} listed twice`); seen.add(n); }
  });
}

export function validateFile(name, file, ix) {
  const slug = name.replace(/\.json$/, ''), p = ix.p.findIndex(q => q[0] === slug), keys = new Set();
  if (p < 0 || file.r.length !== ix.p[p][2]) fail(name, 'not the pair count the index states');
  file.r.forEach(([from, to, kind, min, max, fares, deps, grade, untimed, rids], i) => {
    const at = `${name} pair ${i}`;
    if (!ix.t[from] || !ix.t[to] || from === to || ix.t[from][3] !== p) fail(at, 'terminals');
    if (kind !== 0 && kind !== 1) fail(at, 'kind');
    if (!(min > 0 && max >= min && max < 600)) fail(at, 'trip minutes');
    if (fares.length < 2 || fares.length % 2 || fares.some((v, k) => (k % 2 ? !(v >= 1000 && v <= 100000) : !ix.g[v]))) fail(at, 'fares');
    if (deps.some((d, k) => !int(d) || d < 0 || d > 1440 || k && d < deps[k - 1])) fail(at, 'departures must be minutes in order');
    if (grade.length !== deps.length || [...grade].some(g => !fares.filter((_, k) => !(k % 2)).includes(+g))) fail(at, 'every departure needs a grade that has a fare');
    if (!int(untimed) || untimed < 0 || deps.length + untimed < 1) fail(at, 'no departure at all');
    if (!rids.every(int) || new Set(rids).size !== rids.length) fail(at, 'game routes');
    const key = [from, to, kind].join(); if (keys.has(key)) fail(at, 'pair twice'); keys.add(key);
  });
}

/** index와 Map(파일 이름 → 내용). 게임 노선 번호가 두 쌍에 실리지 않았는지도 본다 */
export function validate(ix, files) {
  validateIndex(ix);
  const rids = new Set();
  for (const [name, file] of files) { validateFile(name, file, ix); for (const r of file.r) for (const rid of r[9]) { if (rids.has(rid)) fail(name, `game route ${rid} carries two pairs`); rids.add(rid); } }
  for (const [slug, , n] of ix.p) if (n && !files.has(slug + '.json')) fail('index.json', `${slug}.json missing`);
}

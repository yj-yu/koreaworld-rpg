// data/shaders and the one-line files built from it: exact round trip, clean merges, and carrying over old branches.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, merge, names, split, sync } from '../scripts/shaders.mjs';

const real = Object.fromEntries(names.map(n => [n, readFileSync('public/data/' + n + '.json', 'utf8')]));
for (const name of names) {
  const dir = 'data/shaders/' + name + '/';
  const sources = new Map(readdirSync(dir).map(f => [f, readFileSync(dir + f, 'utf8')]));
  assert.equal(build(sources), real[name], name + ' is out of date, run npm run shaders');
  assert.equal(build(split(real[name])), real[name], name + ' round trip');
  assert.ok(!real[name].includes('\n'), 'the download stays one line');
}

// Texts that are easy to damage: final newlines, very long lines, comments and directives.
const long = 'float a=1.;vec3 b=f(1.,2.);if(a>0.){b*=2.;}'.repeat(8);
for (const code of [long, long + '\n', '\n' + long + '\n\n', '// ' + long + '\nx;', '#define A ' + long + '\ny;']) {
  const json = JSON.stringify({ a: [0, code], t: [1, 2.5, 'x'] });
  assert.equal(build(split(json)), json);
}
assert.equal(build(new Map([['index.json', '{"a": {"glsl": "a.glsl"}}\r\n'], ['a.glsl', 'x;\r\ny;\r\n']])), '{"a":"x;\\ny;"}', 'Windows line ends');
assert.throws(() => build(new Map([['index.json', '{}'], ['a.glsl', 'x;\n']])), /does not use/);
assert.throws(() => build(new Map([['index.json', '{"a":{"glsl":"a.glsl"}}'], ['a.glsl', '<<<<<<< ours\nx;\n']])), /merge conflict/);

// A repository with the two histories that met in practice.
const root = mkdtempSync(join(tmpdir(), 'shader-sources-'));
const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const name = names[0], json = join(root, 'public/data', name + '.json'), dir = join(root, 'data/shaders', name);
const go = () => sync({ root, only: [name] });
const edit = (change) => { const j = JSON.parse(readFileSync(json, 'utf8')); change(j); writeFileSync(json, JSON.stringify(j)); };
const append = (code, line) => code.replace('\n', '\n' + line + '\n'), last = (code, line) => code + '\n' + line;
const load = () => JSON.parse(readFileSync(json, 'utf8'));
const commit = message => { git('add', '-A'); git('commit', '-qm', message); };
try {
  mkdirSync(join(root, 'public/data'), { recursive: true });
  writeFileSync(json, real[name]);
  git('init', '-q', '-b', 'main');
  commit('one line');
  // An older branch still edits the one-line file, main splits it and moves on.
  git('checkout', '-q', '-b', 'old');
  edit(j => { j.road[1][1] = last(j.road[1][1], 'float fromOld=1.;'); j.ui.pbr.push('from_old'); });
  commit('old edit');
  git('checkout', '-q', 'main');
  mkdirSync(dir, { recursive: true });
  for (const [f, text] of split(real[name])) writeFileSync(join(dir, f), text);
  writeFileSync(join(root, '.gitignore'), '/public/data/' + name + '.json\n/.cache/\n');
  git('rm', '-q', '--cached', 'public/data/' + name + '.json');
  go();
  edit(j => { j.road[1][1] = append(j.road[1][1], 'float fromMain=1.;'); });
  go(); // a patch script wrote the JSON
  assert.match(readFileSync(join(dir, 'road.1.1.glsl'), 'utf8'), /^float fromMain=1\.;$/m);
  commit('split, then edit');
  git('checkout', '-q', 'old');
  assert.ok(load().road[1][1].includes('fromOld'));
  assert.throws(() => git('merge', '-q', '--no-edit', 'main'), 'git leaves the untracked file to the sync');
  go();
  assert.ok(['fromOld', 'fromMain'].every(s => load().road[1][1].includes(s)), 'both edits survive');
  assert.equal(load().ui.pbr.at(-1), 'from_old');
  assert.equal(git('ls-files', '-u'), '', 'the merge is ready to commit');
  git('commit', '-qm', 'carried over');
  assert.equal(git('ls-files', 'public'), '');
  assert.equal(git('status', '--porcelain'), '');

  // Two branches now edit the same shader without a conflict.
  git('checkout', '-q', '-b', 'a'); edit(j => { j.wall[1][1] = append(j.wall[1][1], 'float fromA=1.;'); }); go(); commit('a');
  git('checkout', '-q', 'old'); go();
  assert.ok(!load().wall[1][1].includes('fromA'), 'switching branches rebuilds the file');
  git('checkout', '-q', '-b', 'b'); edit(j => { j.wall[1][1] = last(j.wall[1][1], 'float fromB=1.;'); }); go(); commit('b');
  git('merge', '-q', '--no-edit', 'a'); go();
  assert.ok(['fromA', 'fromB'].every(s => load().wall[1][1].includes(s)));

  // The same line on both sides is a real conflict, shown in the source and never built.
  const glsl = join(dir, 'lake.1.glsl');
  edit(j => { j.lake[1] = 'float x=1.;' + j.lake[1]; });
  writeFileSync(glsl, 'float x=2.;' + readFileSync(glsl, 'utf8'));
  assert.throws(go, /same lines.*lake\.1\.glsl/s);
  assert.throws(go, /merge conflict/);
  writeFileSync(glsl, readFileSync(glsl, 'utf8').replace(/<<<<<<<[^\n]*\n([^]*?)\|{7}[^]*?>>>>>>>[^\n]*\n|<<<<<<<[^\n]*\n([^]*?)=======[^]*?>>>>>>>[^\n]*\n/, '$1$2'));
  go();
  assert.ok(load().lake[1].startsWith('float x=2.;'));
} finally { rmSync(root, { recursive: true, force: true }); }

assert.deepEqual(merge(new Map([['a', '1']]), new Map([['a', '1']]), new Map([['b', '2']])).files, new Map([['b', '2']]), 'renamed file');
if (spawnSync('git', ['ls-files', 'public/data/streamer-shaders.json', 'public/data/traffic-meta.json'], { encoding: 'utf8' }).stdout) throw new Error('The built shader files must stay out of git: git rm --cached them');
console.log('Shader sources: exact, and parallel edits merge');

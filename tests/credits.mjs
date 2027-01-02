// Contribution ledger: scoring is fair and cannot be gamed or edited by hand (scripts/credits.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  update, render, check, score, parseLedger, appendLines, baselineEntry, entryFromCommit, readCommits, emailHash,
  leaderboard, applyReadme, creditees, movedLines, parsePatch, pathKey,
} from '../scripts/credits.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'credits-'));
const sh = (args, env = {}) => execFileSync('git', args, { cwd: tmp, encoding: 'utf8', env: { ...process.env, ...env } });
const DAY1 = '2026-12-20T10:00:00+09:00', DAY2 = '2026-12-21T10:00:00+09:00';
function commit(who, email, files, msg, date = DAY1) {
  for (const [f, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true });
    if (text === null) fs.rmSync(path.join(tmp, f)); else fs.writeFileSync(path.join(tmp, f), text);
  }
  sh(['add', '-A']);
  sh(['commit', '-q', '--allow-empty', '-m', msg], { GIT_AUTHOR_NAME: who, GIT_AUTHOR_EMAIL: email, GIT_COMMITTER_NAME: who, GIT_COMMITTER_EMAIL: email, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
  return sh(['rev-parse', 'HEAD']).trim();
}
const lines = (n, tag) => Array.from({ length: n }, (_, i) => `const ${tag}${i} = ${i};`).join('\n') + '\n';
const read = f => fs.readFileSync(path.join(tmp, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(tmp, f), s);

sh(['init', '-q', '-b', 'main']);
fs.mkdirSync(path.join(tmp, 'credits'));
for (const f of ['rules.json', 'people.json']) fs.copyFileSync(path.join(REPO, 'credits', f), path.join(tmp, 'credits', f));
const rules = JSON.parse(read('credits/rules.json'));
const people = JSON.parse(read('credits/people.json'));

// A shared agent address must not claim unrelated work or override a known identity.
{
  const sha = 'a'.repeat(40), hash = '1'.repeat(16);
  const machine = { id: 'shared', kind: 'machine', owner: 'user', commitMatch: { hash, commits: [sha] } };
  const ids = { people: [{ id: 'user', kind: 'human' }, machine] };
  const who = (commit, h) => creditees({ sha: commit, au: [{ n: 'Agent', h }] }, ids);
  assert.deepEqual(who(sha, hash), [{ id: 'user', assisted: true }]);
  assert.equal(who('b'.repeat(40), hash)[0].id, 'name:Agent');
  assert.equal(who(sha, '2'.repeat(16))[0].id, 'name:Agent');
  ids.people.push({ id: 'known', kind: 'human', match: [hash] });
  assert.equal(who(sha, hash)[0].id, 'known');
  ids.people.push(machine);
  assert.throws(() => who(sha, hash), /duplicate commitMatch/);
}

// founder baseline
commit('Youngjae Yu', 'youngjae4yu@gmail.com', { 'src/core.js': lines(100, 'core') }, 'founding', '2026-12-19T10:00:00+09:00');
const base = baselineEntry(tmp, 'HEAD', people, rules, 'test base', '2026-12-19');
assert.equal(base.for, 'yj-yu');
assert.ok(base.pts > 0);
write('credits/ledger.jsonl', appendLines('', [base]).join('\n') + '\n');
write('CONTRIBUTORS.md', render(parseLedger(read('credits/ledger.jsonl')).entries, people, rules));
commit('Youngjae Yu', 'youngjae4yu@gmail.com', {}, 'add ledger', '2026-12-19T11:00:00+09:00');

// Bob splits 300 lines into 10 commits, Carol makes one commit of 300 lines: same points.
for (let i = 0; i < 10; i++) commit('Bob', 'bob@example.org', { [`src/bob${i}.js`]: lines(30, 'b' + i) }, `bob part ${i}`);
commit('Carol', 'carol@example.org', { 'src/carol.js': lines(300, 'c') }, 'carol feature');
// Dave pads one file with 5000 lines: capped at the per file limit.
commit('Dave', 'dave@example.org', { 'src/dave.js': lines(5000, 'd') }, 'dave huge file');
// Eve only touches generated files: zero.
commit('Eve', 'eve@example.org', { 'package-lock.json': lines(3000, 'e'), 'public/chunks/c_0_0.bin': 'xx' }, 'eve lockfile');
// Frank's change is reverted: both count zero.
const fr = commit('Frank', 'frank@example.org', { 'src/frank.js': lines(200, 'f') }, 'frank change');
commit('Frank', 'frank@example.org', { 'src/frank.js': null }, `Revert "frank change"\n\nThis reverts commit ${fr}.`);
// An AI agent working for Alice: Alice gets the credit, marked as with AI.
commit('Claude', 'noreply@anthropic.com', { 'src/alice.js': lines(300, 'a') }, 'agent work\n\nRequested-by: alice-gh', DAY2);
// A bot commit is never recorded.
commit('github-actions[bot]', '41898282+github-actions[bot]@users.noreply.github.com', { 'src/bot.js': lines(50, 'z') }, 'bot');
// Co-authors share equally.
commit('Gina', 'gina@example.org', { 'src/gina.js': lines(400, 'g') }, 'pair work\n\nCo-authored-by: Hana <hana@example.org>', DAY2);

// A GitHub web commit with the private noreply email: linked to the account, so one person is one row.
commit('Ivy Kim', '4242+ivy-k@users.noreply.github.com', { 'src/ivy.js': lines(100, 'i') }, 'ivy web edit', DAY2);
commit('ivy-k', 'ivy@example.org', { 'src/ivy2.js': lines(100, 'j') }, 'ivy laptop\n\nCo-authored-by: ivy-k <4242+ivy-k@users.noreply.github.com>', DAY2);

// Kim writes 1,000 lines into one file in one commit, Lee in five, Moon in two with a rename between: one cap each.
const big = lines(1000, 'big').split('\n');
const upTo = n => big.slice(0, n).join('\n') + '\n';
commit('Kim', 'kim@example.org', { 'src/kim.js': upTo(1000) }, 'kim big file');
for (let i = 1; i <= 5; i++) commit('Lee', 'lee@example.org', { 'src/lee.js': upTo(200 * i).replaceAll('big', 'lee') }, `lee part ${i}`);
commit('Moon', 'moon@example.org', { 'src/moon.js': upTo(500).replaceAll('big', 'moon') }, 'moon part 1');
commit('Moon', 'moon@example.org', { 'src/moon.js': null, 'src/moon2.js': upTo(800).replaceAll('big', 'moon') }, 'moon part 2, renamed');
// The cap is per day: the next day Kim's file counts again.
commit('Kim', 'kim@example.org', { 'src/kim.js': upTo(1000) + lines(100, 'more') }, 'kim next day', DAY2);
// Park only splits Kim's file into five modules; Quinn also writes 40 new lines while moving.
const parts = Object.fromEntries([0, 1, 2, 3, 4].map(i => [`src/kim/part${i}.js`, big.slice(i * 200, i * 200 + 200).join('\n') + '\n']));
commit('Park', 'park@example.org', { 'src/kim.js': lines(100, 'more'), ...parts }, 'park splits a file', DAY2);
commit('Quinn', 'quinn@example.org', { 'src/kim/part0.js': null, 'src/kim/a.js': parts['src/kim/part0.js'].split('\n').slice(0, 100).join('\n') + '\n', 'src/kim/b.js': parts['src/kim/part0.js'].split('\n').slice(100).join('\n') + lines(40, 'quinn') }, 'quinn splits and adds', DAY2);
// Rosa copies a whole tree in one commit (main brought into a branch without a merge): nothing. Sara changes as many files as the limit allows: counted.
const tree = (n, tag) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`src/${tag}/f${i}.js`, `export const ${tag}Value${i} = ${i};\n`]));
commit('Rosa', 'rosa@example.org', tree(rules.maxTextFilesPerCommit + 1, 'rosa'), 'Restore full main tree', DAY2);
commit('Sara', 'sara@example.org', tree(rules.maxTextFilesPerCommit, 'sara'), 'sara wide change', DAY2);
// Tess writes with an AI as co-author and no Requested-by: the whole commit is hers, not half the maintainer's.
commit('Tess', 'tess@example.org', { 'src/tess.js': lines(300, 't') }, 'tess with an agent\n\nCo-authored-by: Claude <noreply@anthropic.com>', DAY2);
const MORE = 1 + 5 + 2 + 1 + 1 + 1 + 3;

const added = update(tmp, 'HEAD');
assert.equal(added, 1 + 10 + 1 + 1 + 1 + 2 + 1 + 1 + 2 + MORE, 'bot commit skipped, others (incl. the ledger commit) recorded');
{
  const pp = JSON.parse(read('credits/people.json'));
  const ivy = pp.people.find(p => p.id === 'ivy-k');
  assert.ok(ivy && ivy.github === 'ivy-k' && ivy.match.includes(emailHash('4242+ivy-k@users.noreply.github.com')), 'noreply email linked to its GitHub account');
  Object.assign(people, pp);
}
const ledger = parseLedger(read('credits/ledger.jsonl'));
assert.deepEqual(ledger.errors, []);
const { rows } = score(ledger.entries, people, rules);
const P = id => rows.find(r => r.p.id === id);
assert.ok(Math.abs(P('name:Bob').pts - P('name:Carol').pts) < 1e-9, 'splitting a change into commits gains nothing');
const dave = ledger.entries.find(e => e.s === 'dave huge file');
assert.equal(dave.w.c, rules.perFileLineCap, 'one file counts at most the cap');
assert.ok(P('name:Dave').pts < 2 * P('name:Carol').pts, 'padding barely pays');
{
  const day = W => 2 * Math.sqrt(W / 10), near = (id, want, msg) => assert.ok(Math.abs((P(id)?.pts || 0) - want) < 1e-9, `${msg}: ${P(id)?.pts} instead of ${want}`);
  near('name:Lee', day(rules.perFileLineCap), 'one file in five commits still has one cap');
  near('name:Moon', day(rules.perFileLineCap), 'renaming the file does not start a new cap');
  near('name:Kim', day(rules.perFileLineCap) + day(100), 'the next day has its own cap');
  near('name:Park', 0, 'splitting an existing file into modules is not new lines');
  near('name:Quinn', day(40), 'only the new lines of a split count');
  near('name:Rosa', 0, 'a whole tree written again is not new work');
  near('name:Sara', day(rules.maxTextFilesPerCommit), 'a change at the file limit still counts');
  near('name:Tess', day(300), 'an AI co-author does not move half of a person\'s commit to the maintainer');
}
// Closing braces move only with the code above them, and a changed line that looks like a patch header is content.
{
  const f = parsePatch('--- a/x.js\n+++ b/x.js\n@@ -1,3 +0,0 @@\n-function longEnoughName() {\n-}\n--- a/fake\n--- /dev/null\n+++ b/y.js\n@@ -0,0 +1,3 @@\n+function longEnoughName() {\n+}\n+++ b/fake\n');
  assert.deepEqual(f.map(x => [x.path, x.add.length, x.del.length]), [['x.js', 0, 3], ['y.js', 3, 0]]);
  assert.deepEqual(movedLines(f).get('y.js'), { add: 2, del: 0 });
  assert.equal(movedLines([{ path: 'a', del: ['}'], add: ['brandNewStatement();', '}'] }]).get('a').add, 0);
}
// Lines recorded before format 3 keep the points they were given.
{
  const old = i => ({ sha: String(i).repeat(40), t: DAY1, s: 'old', au: [{ n: 'Old', h: '9'.repeat(16) }], w: { c: 400, d: 0, g: 0, a: 0 }, ar: [] });
  assert.ok(Math.abs(score([old(1), old(2)], people, rules).rows[0].pts - 2 * Math.sqrt(80)) < 1e-9);
}
assert.equal(P('name:Eve'), undefined, 'generated files earn nothing');
assert.equal(P('name:Frank'), undefined, 'reverted work and its revert earn nothing');
assert.ok(P('gh:alice-gh') && Math.abs(P('gh:alice-gh').assistedPts - P('gh:alice-gh').pts) < 1e-9, 'AI work goes to the person who asked');
assert.equal(P('claude'), undefined, 'AI agent is never ranked itself');
assert.ok(Math.abs(P('name:Gina').pts - P('name:Hana').pts) < 1e-9, 'co-authors share equally');
assert.ok(Math.abs(rows.reduce((s, r) => s + r.share, 0) - 1) < 1e-9, 'shares add up to 100%');
assert.equal(P('yj-yu').p.role, 'maintainer');
assert.ok(P('ivy-k'), 'linked noreply identity is ranked under the GitHub account');

// Public leaderboard: all time and this week (last 7 days, no founder base line).
{
  const lb = leaderboard(ledger.entries, people, rules);
  assert.equal(lb.asOf, '2026-12-21');
  assert.equal(lb.weekFrom, '2026-12-15');
  assert.ok(lb.rows.some(r => r.id === 'yj-yu' && r.maintainer));
  assert.ok(!lb.week.some(r => r.id === 'yj-yu'), 'founding base line is not this week');
  assert.ok(lb.week.length > 3 && Math.abs(score(ledger.entries, people, rules, { sinceDay: lb.weekFrom }).rows.reduce((a, r) => a + r.share, 0) - 1) < 1e-9);
  const md = applyReadme('x\n<!-- credits:top:start -->\nold\n<!-- credits:top:end -->\ny\n<!-- credits:top:start -->\n<!-- credits:top:end -->\n', ledger.entries, people, rules);
  assert.ok(md.includes('Open source leaderboard') && md.includes('오픈소스 리더보드') && !md.includes('old'));
}

// Publish the ledger and page, then try to cheat.
write('CONTRIBUTORS.md', render(ledger.entries, people, rules));
commit('Youngjae Yu', 'youngjae4yu@gmail.com', {}, 'credits update', DAY2);
assert.deepEqual(check(tmp, { base: 'HEAD', full: true }).errors, []);
const good = read('credits/ledger.jsonl');
const expectErr = (re, msg) => {
  const { errors } = check(tmp, { base: 'HEAD', full: true });
  assert.ok(errors.some(e => re.test(e)), `${msg}: got ${JSON.stringify(errors)}`);
};

// 1. Edit a number in place.
write('credits/ledger.jsonl', good.replace('"c":300', '"c":3000'));
expectErr(/chain hash broken/, 'edited number');
// 2. Edit and re-chain the whole file: append-only and recompute both catch it.
{
  const es = parseLedger(good).entries.map(e => (e.s === 'carol feature' ? { ...e, w: { ...e.w, c: 3000 } } : e));
  write('credits/ledger.jsonl', appendLines('', es).join('\n') + '\n');
  expectErr(/not append-only/, 're-chained ledger');
  expectErr(/line counts do not match/, 're-chained ledger recomputed');
}
// 3. Drop a line (for example a revert).
write('credits/ledger.jsonl', good.split('\n').filter(l => !l.includes('Revert')).join('\n'));
expectErr(/chain hash broken|not append-only/, 'removed line');
// 4. Append a forged line for a commit that never happened.
{
  const { last } = parseLedger(good);
  const fake = { sha: 'f'.repeat(40), t: DAY2, s: 'fake', au: [{ n: 'Mallory', h: emailHash('m@x.org') }], w: { c: 400, d: 0, g: 0, a: 0 }, ar: [] };
  write('credits/ledger.jsonl', good + appendLines(last, [fake]).join('\n') + '\n');
  write('CONTRIBUTORS.md', render(parseLedger(read('credits/ledger.jsonl')).entries, people, rules));
  const real = check(tmp, { base: 'HEAD', full: true }).errors;
  assert.ok(real.some(e => /not in git/.test(e)), `forged line: ${JSON.stringify(real)}`);
}
// 4b. Record a new commit in the old format to dodge the daily cap, or change its per file lines.
{
  const es = parseLedger(good).entries, i = es.findIndex(e => e.s === 'lee part 5');
  const base = appendLines('', es.slice(0, i)).join('\n') + '\n';
  const tryLine = (e, re) => {
    sh(['checkout', '-q', '-B', 'try']);
    write('credits/ledger.jsonl', base);
    commit('Youngjae Yu', 'youngjae4yu@gmail.com', {}, 'shorter ledger', DAY2);
    write('credits/ledger.jsonl', base + appendLines(parseLedger(base).last, [e]).join('\n') + '\n');
    expectErr(re, 'dodged cap');
    sh(['checkout', '-q', '-f', 'main']);
  };
  const { v, f, ch, ...oldStyle } = es[i];
  tryLine(oldStyle, /must use format/);
  tryLine({ ...es[i], f: [[pathKey('src/other.js'), 'c', 200]] }, /line counts do not match/);
}
write('credits/ledger.jsonl', good);
write('CONTRIBUTORS.md', render(parseLedger(good).entries, people, rules));
// 5. Hand-edit the page.
write('CONTRIBUTORS.md', read('CONTRIBUTORS.md').replace('| 1 |', '| 1 | ') );
expectErr(/CONTRIBUTORS.md is not what the ledger says/, 'hand-edited page');
write('CONTRIBUTORS.md', render(parseLedger(good).entries, people, rules));
// 6. Move someone's email to another person.
{
  const p2 = JSON.parse(JSON.stringify(people));
  const claude = p2.people.find(p => p.id === 'claude');
  p2.people.push({ id: 'mallory', name: 'Mallory', kind: 'human', match: claude.match });
  claude.match = [];
  write('credits/people.json', JSON.stringify(p2, null, 2));
  expectErr(/cannot move or vanish/, 'stolen identity');
  write('credits/people.json', JSON.stringify(people, null, 2) + '\n');
}
// 7. Change scoring rules without a new version.
{
  const r2 = JSON.parse(read('credits/rules.json'));
  r2.weights.doc = 5;
  write('credits/rules.json', JSON.stringify(r2, null, 2));
  expectErr(/version did not go up/, 'silent rules change');
  r2.version += 1;
  write('credits/rules.json', JSON.stringify(r2, null, 2));
  expectErr(/needs a changelog note/, 'rules change without note');
  fs.copyFileSync(path.join(REPO, 'credits/rules.json'), path.join(tmp, 'credits/rules.json'));
}
assert.deepEqual(check(tmp, { base: 'HEAD', full: true }).errors, [], 'clean again');

// The real repository passes too.
assert.deepEqual(check(REPO, { full: false }).errors, []);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('credits: ok (split commits, split files, padding, whole tree copies, generated, revert, AI, co-author, tamper, identity, rules, page)');

#!/usr/bin/env node
// Contribution ledger and thanks list (credits/, CONTRIBUTORS.md).
//
//   node scripts/credits.mjs update [--ref origin/main]  append ledger lines for new commits on main, re-render
//   node scripts/credits.mjs render                      rewrite CONTRIBUTORS.md from the ledger
//   node scripts/credits.mjs check [--base REV] [--full] verify (CI): chain, append-only, identities, rules, render
//
// Points come only from git history through this script. Nobody types a number by hand:
// the ledger is append-only and hash chained, check compares it with the base revision,
// and --full recomputes every line whose commit still exists.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fixAiPunct, hasAiPunct, AI_PUNCT_NAMES } from './lib/ai-punct.mjs';

const ROOT_DEFAULT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REL = { ledger: 'credits/ledger.jsonl', people: 'credits/people.json', rules: 'credits/rules.json', out: 'CONTRIBUTORS.md', json: 'public/data/credits.json', readme: 'README.md' };
export const WEEK_DAYS = 7;

export const emailHash = e => crypto.createHash('sha256').update(String(e || '').trim().toLowerCase()).digest('hex').slice(0, 16);
const chainHash = (prev, body) => crypto.createHash('sha256').update(prev + body).digest('hex').slice(0, 24);
const r1 = x => Math.round(x * 10) / 10;

function git(root, args, opts = {}) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 30, input: opts.input, stdio: [opts.input != null ? 'pipe' : 'ignore', 'pipe', opts.quiet ? 'ignore' : 'pipe'] });
}
function gitTry(root, args, input) { try { return git(root, args, { quiet: true, input }); } catch { return null; } }

// ---------- path classes ----------
function globRe(g) {
  let s = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*' && g[i + 1] === '*') { s += g[i + 2] === '/' ? '(?:.*/)?' : '.*'; i += g[i + 2] === '/' ? 2 : 1; }
    else if (c === '*') s += '[^/]*';
    else s += /[.+?^${}()|[\]\\]/.test(c) ? '\\' + c : c;
  }
  return new RegExp('^' + s + '$');
}
export function classifier(rules) {
  const sets = ['ignore', 'asset', 'doc', 'code'].map(k => [k, (rules[k] || []).map(globRe)]);
  return p => {
    for (const [k, res] of sets) if (res.some(re => re.test(p))) return k;
    return 'config';
  };
}

// numstat rename paths look like "a/{x => y}/b" or "x => y"
function newPath(p) {
  const m = p.match(/^(.*)\{(.*) => (.*)\}(.*)$/);
  if (m) return (m[1] + m[3] + m[4]).replace(/\/\//g, '/');
  const n = p.split(' => ');
  return n[n.length - 1];
}
function oldPath(p) {
  const m = p.match(/^(.*)\{(.*) => (.*)\}(.*)$/);
  if (m) return (m[1] + m[2] + m[4]).replace(/\/\//g, '/');
  const n = p.split(' => ');
  return n.length > 1 ? n[0] : null;
}
function area(p) {
  const parts = p.split('/');
  return parts.length > 2 ? parts.slice(0, 2).join('/') : parts.length === 2 ? parts[0] : '(root)';
}

// ---------- reading commits ----------
const FS = '\x1f', RS = '\x1e', BODY_END = '\x1d';
const FMT = `${RS}%H${FS}%P${FS}%an${FS}%ae${FS}%aI${FS}%s${FS}%B${BODY_END}`;

export function readCommits(root, revArgs) {
  const out = git(root, ['log', '--numstat', '-M', '--no-color', `--format=${FMT}`, ...revArgs]);
  const list = [];
  for (const rec of out.split(RS)) {
    if (!rec.trim()) continue;
    const end = rec.indexOf(BODY_END);
    const head = rec.slice(0, end).split(FS);
    const [sha, parents, an, ae, date, subject] = head;
    const body = head.slice(6).join(FS);
    const files = [];
    for (const line of rec.slice(end + 1).split('\n')) {
      const m = line.match(/^(-|\d+)\t(-|\d+)\t(.+)$/);
      if (m) files.push({ add: m[1] === '-' ? null : +m[1], del: m[2] === '-' ? null : +m[2], path: newPath(m[3]), from: oldPath(m[3]) });
    }
    list.push({ sha, parents: parents ? parents.split(' ') : [], an, ae, date, subject, body, files });
  }
  return list;
}

// Lines that only changed place inside one commit (a file split into modules, a function moved, a block
// indented) are not new work. Count them per file so entryFromCommit can leave them out.
// A line with little text of its own, such as a closing brace, moves only together with the line above it.
const ownText = t => (t.match(/[\p{L}\p{N}]/gu) || []).length >= 8;
export function movedLines(files) {
  const gone = new Map(), out = new Map(files.map(f => [f.path, { add: 0, del: 0 }]));
  for (const f of files) for (const l of f.del) { const t = l.trim(), q = gone.get(t); if (q) q.push(f.path); else gone.set(t, [f.path]); }
  for (const f of files) {
    let with_ = false;
    for (const l of f.add) {
      const t = l.trim(), own = ownText(t), q = own || with_ ? gone.get(t) : null;
      const hit = !!q?.length;
      if (hit) { out.get(q.shift()).del++; out.get(f.path).add++; }
      if (own) with_ = hit;
    }
  }
  return out;
}
const patchPath = (a, b) => {
  const raw = (b === '/dev/null' ? a : b).replace(/\t$/, '');
  return raw.replace(/^("?)[ab]\//, '$1');
};
export function parsePatch(text) {
  const files = [], rows = text.split('\n');
  let f = null, a = '', del = 0, add = 0;
  for (const l of rows) {
    // hunk sizes decide what is content, so a changed line that looks like a header cannot confuse this
    if (del > 0 && l[0] === '-') { f.del.push(l.slice(1)); del--; continue; }
    if (add > 0 && l[0] === '+') { f.add.push(l.slice(1)); add--; continue; }
    if (l.startsWith('--- ')) { a = l.slice(4); continue; }
    if (l.startsWith('+++ ')) { f = { path: patchPath(a, l.slice(4)), add: [], del: [] }; files.push(f); continue; }
    const m = l.match(/^@@ -\d+(?:,(\d+))? \+\d+(?:,(\d+))? @@/);
    if (m) { del = m[1] == null ? 1 : +m[1]; add = m[2] == null ? 1 : +m[2]; }
  }
  return files;
}
// Add mAdd and mDel (moved lines) to the files of these commits.
export function readMoves(root, commits, rules) {
  const skip = [...(rules.ignore || []), ...(rules.asset || [])].map(g => ':(exclude,glob)' + g);
  // only a commit that both adds and deletes text can move a line
  const cls = classifier(rules), text = f => f.add !== null && !['ignore', 'asset'].includes(cls(f.path));
  const todo = commits.filter(c => c.files.some(f => text(f) && f.add) && c.files.some(f => text(f) && f.del));
  for (let i = 0; i < todo.length; i += 50) {
    const batch = new Map(todo.slice(i, i + 50).map(c => [c.sha, c]));
    const out = git(root, ['log', '--no-walk=unsorted', '-p', '-U0', '-M', '--no-color', '--no-ext-diff', '--no-textconv', '--src-prefix=a/', '--dst-prefix=b/', `--format=${RS}%H${BODY_END}`, ...batch.keys(), '--', '.', ...skip]);
    for (const m of out.matchAll(new RegExp(`${RS}([0-9a-f]{40})${BODY_END}`, 'g'))) {
      const c = batch.get(m[1]);
      if (!c) continue;
      const from = m.index + m[0].length;
      let to = from;
      do { to = out.indexOf(RS, to + 1); } while (to > 0 && !/^[0-9a-f]{40}\x1d/.test(out.slice(to + 1, to + 42)));
      const mv = movedLines(parsePatch(out.slice(from, to < 0 ? undefined : to)));
      for (const f of c.files) { const x = mv.get(f.path); if (x && f.add !== null) { f.mAdd = Math.min(x.add, f.add); f.mDel = Math.min(x.del, f.del); } }
    }
  }
  return commits;
}

function trailers(body, key) {
  const re = new RegExp(`^${key}:\\s*(.+)$`, 'gim');
  const out = [];
  let m;
  while ((m = re.exec(body))) out.push(m[1].trim());
  return out;
}
function parseIdent(s) {
  const m = s.match(/^(.*?)\s*<([^>]+)>\s*$/);
  return m ? { n: m[1].trim(), e: m[2].trim() } : null;
}

// Ledger line format. Lines without `v` (rules 1 and 2) hold totals capped per commit and stay as recorded.
// Format 3 adds `f`, the lines of each file, so the cap can hold for the person's whole day.
export const LINE_FORMAT = 3;
export const pathKey = p => crypto.createHash('sha256').update(p).digest('hex').slice(0, 10);

// One ledger line from one commit. Only facts that can be recomputed from the commit.
export function entryFromCommit(c, rules, format = LINE_FORMAT) {
  const cls = classifier(rules);
  const cap = rules.perFileLineCap, dw = rules.deletedLineWeight;
  const w = { code: 0, doc: 0, config: 0, assets: 0 };
  const areas = new Map(), perFile = [];
  for (const f of c.files) {
    const k = cls(f.path);
    if (k === 'ignore') continue;
    if (k === 'asset' || f.add === null) { w.assets++; areas.set(area(f.path), (areas.get(area(f.path)) || 0) + 5); continue; }
    const all = format >= 3 ? f.add - (f.mAdd || 0) + dw * (f.del - (f.mDel || 0)) : f.add + dw * f.del;
    if (all || f.from) perFile.push([pathKey(f.path), k === 'config' ? 'g' : k[0], all, ...(f.from ? [pathKey(f.from)] : [])]);
    const lines = Math.min(cap, all);
    if (!lines) continue;
    w[k] += lines;
    areas.set(area(f.path), (areas.get(area(f.path)) || 0) + lines * (rules.weights[k] ?? 0));
  }
  const au = [{ n: c.an, h: emailHash(c.ae) }];
  for (const t of trailers(c.body, 'Co-authored-by')) {
    const id = parseIdent(t);
    if (id && !au.some(a => a.h === emailHash(id.e))) au.push({ n: id.n, h: emailHash(id.e) });
  }
  const req = trailers(c.body, 'Requested-by').map(s => s.replace(/^@/, '').split(/[\s<]/)[0]).filter(Boolean);
  const rv = (c.body.match(/This reverts commit ([0-9a-f]{7,40})/) || [])[1] || null;
  const e = {
    sha: c.sha,
    t: c.date,
    s: fixAiPunct(c.subject).slice(0, 140),
    au,
    w: { c: r1(w.code), d: r1(w.doc), g: r1(w.config), a: w.assets },
    ar: [...areas].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 3).map(([k, v]) => [k, r1(v)]),
  };
  if (req.length) e.req = req[0];
  if (rv) e.rv = rv;
  if (format >= 3) { e.v = format; if (perFile.length) e.f = perFile; }
  return e;
}

// ---------- people ----------
export function resolver(people) {
  const byHash = new Map(), byId = new Map();
  for (const p of people.people) { byId.set(p.id, p); for (const h of p.match || []) byHash.set(h, p); }
  const scoped = new Map();
  for (const p of people.people) {
    if (!p.commitMatch) continue;
    const { hash, commits } = p.commitMatch;
    if (p.kind !== 'machine' || byId.get(p.owner)?.kind !== 'human' ||
        !/^[0-9a-f]{16}$/.test(hash) || !Array.isArray(commits) || !commits.length)
      throw new Error('Invalid commitMatch for ' + p.id);
    for (const sha of commits) {
      if (!/^[0-9a-f]{40}$/.test(sha) || scoped.has(sha)) throw new Error('Invalid or duplicate commitMatch: ' + sha);
      scoped.set(sha, p);
    }
  }
  return {
    byId,
    person(a, sha) {
      const p = byHash.get(a.h);
      if (p) return p;
      // Shared agent addresses identify a requester only on reviewed commits.
      const machine = scoped.get(sha);
      if (machine && machine.commitMatch.hash === a.h) return machine;
      const id = 'name:' + String(a.n || 'unknown').trim();
      return byId.get(id) || { id, name: a.n || 'unknown', kind: 'human' };
    },
  };
}

// Who gets the credit for one ledger entry: humans as written; AI and machines go to the person who asked.
export function creditees(e, people, R = resolver(people)) {
  const out = new Map();
  // An AI that only co-wrote a person's commit worked for that person: the first human named on the commit.
  // Only a commit with no human on it and no Requested-by falls to the maintainer.
  const first = e.au.map(a => R.person(a, e.sha)).find(p => p.kind === 'human');
  for (const a of e.au) {
    const p = R.person(a, e.sha);
    if (p.kind === 'bot') continue;
    if (p.kind === 'ai' || p.kind === 'machine') {
      const forId = (p.kind === 'machine' && p.owner) || (e.req && (people.people.find(x => x.github && x.github.toLowerCase() === e.req.toLowerCase())?.id || 'gh:' + e.req)) || first?.id || people.maintainer;
      const prev = out.get(forId);
      out.set(forId, { id: forId, assisted: prev ? prev.assisted : true });
    } else out.set(p.id, { id: p.id, assisted: false });
  }
  return [...out.values()];
}

// ---------- scoring ----------
export function weightedLines(w, rules) {
  return w.c * rules.weights.code + w.d * rules.weights.doc + w.g * rules.weights.config;
}
export function dayPoints(W, assets, rules) {
  const d = rules.dayPoints;
  return d.scale * Math.sqrt(Math.max(0, W) / d.lineUnit) + Math.min(d.assetCapPerDay, d.assetScale * Math.sqrt(Math.max(0, assets)));
}
// Lines of a format 3 entry that still count for this person on this day: each file has one allowance
// (perFileLineCap) for the whole day, however many commits touch it. A renamed file keeps its allowance.
const KIND = { c: 'code', d: 'doc', g: 'config' };
function allowedLines(e, used, rules) {
  let W = 0;
  for (const [key, k, n, from] of e.f || []) {
    if (from && !used.has(key)) used.set(key, used.get(from) || { n: 0 });
    let u = used.get(key);
    if (!u) used.set(key, u = { n: 0 });
    const take = Math.min(n, Math.max(0, rules.perFileLineCap - u.n));
    u.n += take;
    W += take * (rules.weights[KIND[k]] ?? 0);
  }
  return W;
}
// A commit that changes more text files than any real change does (rules.maxTextFilesPerCommit) is a whole
// tree written again: main copied into a branch without a merge, or everything deleted and put back.
// Those lines were written by other people, so the commit earns nothing.
export const tooWide = (e, rules) => rules.maxTextFilesPerCommit > 0 && (e.f || []).length > rules.maxTextFilesPerCommit;
const dayKey = (iso, tz) => new Date(new Date(iso).getTime() + tz * 3600e3).toISOString().slice(0, 10);

export function score(ledger, people, rules, { sinceDay = null } = {}) {
  const R = resolver(people);
  const reverted = new Set();
  for (const e of ledger) if (e.rv) { reverted.add(e.sha); for (const x of ledger) if (x.sha && x.sha.startsWith(e.rv)) reverted.add(x.sha); }
  const P = new Map();
  const get = id => {
    if (!P.has(id)) {
      const p = R.byId.get(id) || { id, name: id.replace(/^(name|gh):/, ''), kind: 'human', github: id.startsWith('gh:') ? id.slice(3) : undefined };
      P.set(id, { p, pts: 0, base: 0, assistedPts: 0, commits: 0, days: new Map(), areas: new Map(), top: [] });
    }
    return P.get(id);
  };
  for (const e of ledger) {
    if (e.kind === 'base') { if (sinceDay) continue; const x = get(e.for); x.pts += e.pts; x.base += e.pts; x.commits += e.commits; x.baseDays = e.days; continue; }
    if (reverted.has(e.sha) || tooWide(e, rules)) continue;
    const who = creditees(e, people, R);
    if (!who.length) continue;
    const A = e.w.a / who.length;
    const day = dayKey(e.t, rules.dayTimezoneHours);
    if (sinceDay && day < sinceDay) continue;
    for (const c of who) {
      const x = get(c.id);
      x.commits++;
      const d = x.days.get(day) || { W: 0, A: 0, aW: 0, aA: 0, used: new Map() };
      const W = (e.v >= 3 ? allowedLines(e, d.used, rules) : weightedLines(e.w, rules)) / who.length;
      d.W += W; d.A += A;
      if (c.assisted) { d.aW += W; d.aA += A; }
      x.days.set(day, d);
      for (const [k, v] of e.ar) x.areas.set(k, (x.areas.get(k) || 0) + v / who.length);
      x.top.push({ e, W: W + A * 20 });
    }
  }
  for (const x of P.values()) {
    for (const d of x.days.values()) {
      const pts = dayPoints(d.W, d.A, rules);
      x.pts += pts;
      const tot = d.W + d.A * 20;
      if (tot > 0) x.assistedPts += pts * (d.aW + d.aA * 20) / tot;
    }
    x.top.sort((a, b) => b.W - a.W || (a.e.t < b.e.t ? 1 : -1));
  }
  const rows = [...P.values()].filter(x => x.p.kind === 'human' && x.pts > 0);
  const total = rows.reduce((s, x) => s + x.pts, 0);
  for (const x of rows) {
    x.share = total ? x.pts / total : 0;
    x.tier = rules.tiers.find(t => x.pts >= t.min) || null;
  }
  rows.sort((a, b) => b.pts - a.pts || (a.p.id < b.p.id ? -1 : 1));
  return { rows, total };
}

// ---------- ledger file ----------
export function parseLedger(text) {
  const lines = text.split('\n').filter(l => l.trim());
  const entries = [], errors = [];
  let prev = '';
  lines.forEach((l, i) => {
    let o;
    try { o = JSON.parse(l); } catch { errors.push(`ledger line ${i + 1}: not JSON`); return; }
    const { ch, ...rest } = o;
    const want = chainHash(prev, JSON.stringify(rest));
    if (ch !== want) errors.push(`ledger line ${i + 1}: chain hash broken (edited, reordered or removed line)`);
    prev = ch || want;
    entries.push(o);
  });
  return { entries, errors, last: prev };
}
export function appendLines(prevHash, entries) {
  let prev = prevHash;
  return entries.map(e => {
    const { ch, ...rest } = e;
    const body = JSON.stringify(rest);
    prev = chainHash(prev, body);
    return JSON.stringify({ ...rest, ch: prev });
  });
}

function load(root) {
  const read = rel => fs.existsSync(path.join(root, rel)) ? fs.readFileSync(path.join(root, rel), 'utf8') : null;
  return {
    rules: JSON.parse(read(REL.rules)),
    people: JSON.parse(read(REL.people)),
    ledgerText: read(REL.ledger) || '',
  };
}

// ---------- baseline: everything before the ledger started belongs to the founder ----------
// Git history before the squashes is gone, so the founder's work is measured from the tree itself:
// every file in `until` as if it had been built evenly over the founding days (repo creation to until).
export function baselineEntry(root, untilRev, people, rules, note, sinceDay) {
  const until = git(root, ['rev-parse', untilRev + '^{commit}']).trim();
  const files = [];
  for (const line of git(root, ['diff', '--numstat', '--no-renames', git(root, ['hash-object', '-t', 'tree', '-w', '--stdin']).trim(), until]).split('\n')) {
    const m = line.match(/^(-|\d+)\t(-|\d+)\t(.+)$/);
    if (m) files.push({ add: m[1] === '-' ? null : +m[1], del: 0, path: m[3] });
  }
  const t = git(root, ['show', '-s', '--format=%aI', until]).trim();
  const e = entryFromCommit({ sha: until, date: t, subject: '', body: '', an: '', ae: '', files }, rules);
  const endDay = dayKey(t, rules.dayTimezoneHours);
  const days = Math.max(1, Math.round((Date.parse(endDay) - Date.parse(sinceDay)) / 864e5) + 1);
  const W = weightedLines(e.w, rules), A = e.w.a;
  const pts = days * dayPoints(W / days, A / days, rules);
  const commits = git(root, ['rev-list', '--count', '--no-merges', until]).trim();
  return { kind: 'base', until, since: sinceDay, t, for: people.maintainer, w: e.w, pts: r1(pts), commits: +commits, days, s: note };
}

// ---------- identities: GitHub noreply emails prove the account ----------
const NOREPLY = /^(?:\d+\+)?([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))@users\.noreply\.github\.com$/i;
export function formatPeople(d) {
  return JSON.stringify(d, null, 2).replace(/"match": \[\s*([^\]]*?)\s*\]/g, (m, a) => '"match": [' + a.split(',').map(x => x.trim()).filter(Boolean).join(', ') + ']') + '\n';
}
// Attach every unmapped GitHub noreply email in history to that GitHub account, so one person is one row.
export function linkNoreply(root, people, rev = 'HEAD') {
  const out = git(root, ['log', '--no-merges', '--format=%an%x1f%ae%x1f%(trailers:key=Co-authored-by,valueonly,separator=%x1e)', rev]);
  const owner = new Map();
  for (const p of people.people) for (const h of p.match || []) owner.set(h, p);
  const linked = [];
  const seen = new Set();
  for (const line of out.split('\n')) {
    if (!line) continue;
    const [an, ae, co] = line.split('\x1f');
    const ids = [{ n: an, e: ae }, ...(co || '').split('\x1e').map(t => parseIdent(t.trim())).filter(Boolean)];
    for (const { n, e } of ids) {
      const m = String(e).trim().match(NOREPLY);
      if (!m || /\[bot\]$/i.test(m[1]) || /\[bot\]/i.test(e)) continue;
      const h = emailHash(e);
      if (owner.has(h) || seen.has(h)) continue;
      seen.add(h);
      const login = m[1];
      let p = people.people.find(x => x.github && x.github.toLowerCase() === login.toLowerCase())
        || people.people.find(x => x.id === 'name:' + n && !x.github && x.kind === 'human' && n.toLowerCase() === login.toLowerCase());
      if (!p) { p = { id: login, name: login, github: login, kind: 'human', match: [] }; people.people.push(p); }
      if (!p.github) p.github = login;
      p.match = [...(p.match || []), h];
      owner.set(h, p);
      linked.push(`${login} -> ${p.id}`);
    }
  }
  return linked;
}

// ---------- update ----------
export function update(root, ref) {
  const { rules, people, ledgerText } = load(root);
  const linked = linkNoreply(root, people, ref);
  if (linked.length) fs.writeFileSync(path.join(root, REL.people), formatPeople(people));
  const { entries, errors, last } = parseLedger(ledgerText);
  if (errors.length) throw new Error(errors.join('\n'));
  const base = entries.find(e => e.kind === 'base');
  if (!base) throw new Error('ledger has no base line');
  const known = new Set(entries.filter(e => e.sha).map(e => e.sha));
  const R = resolver(people);
  const commits = readCommits(root, ['--no-merges', '--topo-order', '--reverse', ref, `^${base.until}`])
    .filter(c => !known.has(c.sha));
  readMoves(root, commits, rules);
  const add = [];
  for (const c of commits) {
    const e = entryFromCommit(c, rules);
    if (e.au.every(a => R.person(a).kind === 'bot')) continue;
    add.push(e);
  }
  if (add.length) fs.appendFileSync(path.join(root, REL.ledger), appendLines(last, add).join('\n') + '\n');
  return add.length;
}

// ---------- public leaderboard (project page, game menu, README) ----------
const addDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
export function asOfDay(ledger, rules) {
  const real = ledger.filter(e => e.kind !== 'base');
  const t = (real.length ? real[real.length - 1].t : ledger[0]?.t) || '';
  return t ? dayKey(t, rules.dayTimezoneHours) : '';
}
const topAreas = (x, n = 3) => [...x.areas].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n).map(a => a[0]);
export function leaderboard(ledger, people, rules) {
  const asOf = asOfDay(ledger, rules);
  const since = asOf ? addDays(asOf, 1 - WEEK_DAYS) : null;
  const all = score(ledger, people, rules);
  const wk = score(ledger, people, rules, { sinceDay: since });
  const weekPts = new Map(wk.rows.map(x => [x.p.id, x]));
  const row = (x, i) => ({
    rank: i + 1, id: x.p.id, name: x.p.name || x.p.github || x.p.id, github: x.p.github || null,
    maintainer: x.p.role === 'maintainer', pts: r1(x.pts), share: Math.round(x.share * 1000) / 10,
    week: r1(weekPts.get(x.p.id)?.pts || 0), withAI: x.pts ? Math.round(x.assistedPts / x.pts * 100) : 0,
    commits: x.commits, tier: x.tier ? x.tier.id : null, areas: topAreas(x),
  });
  return {
    about: 'Generated by scripts/credits.mjs from credits/ledger.jsonl. Points come only from merged git history.',
    asOf, weekFrom: since, rulesVersion: rules.version,
    tiers: rules.tiers.map(t => ({ id: t.id, min: t.min, en: t.en, ko: t.ko })),
    people: all.rows.length, totalPts: r1(all.total),
    rows: all.rows.map(row),
    week: wk.rows.slice(0, 10).map((x, i) => ({ rank: i + 1, id: x.p.id, name: x.p.name || x.p.github || x.p.id, github: x.p.github || null, pts: r1(x.pts), share: Math.round(x.share * 1000) / 10, areas: topAreas(x, 2) })),
  };
}
export function leaderboardJson(ledger, people, rules) { return JSON.stringify(leaderboard(ledger, people, rules)) + '\n'; }
const RM_START = '<!-- credits:top:start -->', RM_END = '<!-- credits:top:end -->';
export function readmeBlock(ledger, people, rules, lang) {
  const lb = leaderboard(ledger, people, rules);
  const tier = id => { const t = lb.tiers.find(x => x.id === id); return t ? t[lang] : ''; };
  const who = r => r.github ? `[${esc(r.name)}](https://github.com/${r.github})` : esc(r.name);
  const L = [lang === 'en'
    ? `Open source leaderboard, ${lb.asOf}. Points come only from merged work; see [how credit works](docs/OPEN-SOURCE-CREDITS.md) and [everyone](CONTRIBUTORS.md).`
    : `오픈소스 리더보드, ${lb.asOf} 기준. 점수는 머지된 작업에서만 나옵니다. [점수 방식](docs/OPEN-SOURCE-CREDITS.md#한국어), [전체 명단](CONTRIBUTORS.md#기여자).`, '',
  lang === 'en' ? '| # | Who | Share | Points | This week | Recognition |' : '| # | 누구 | 비율 | 점수 | 이번 주 | 인정 |', '|---:|---|---:|---:|---:|---|'];
  for (const r of lb.rows.slice(0, 10)) L.push(`| ${r.rank} | ${who(r)} | ${r.share.toFixed(1)}% | ${r.pts.toFixed(1)} | ${r.week ? r.week.toFixed(1) : ''} | ${tier(r.tier)} |`);
  return fixAiPunct(L.join('\n'));
}
export function applyReadme(text, ledger, people, rules) {
  let n = 0;
  const langs = ['en', 'ko'];
  const re = new RegExp(RM_START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\s\\S]*?' + RM_END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
  return text.replace(re, () => `${RM_START}\n${readmeBlock(ledger, people, rules, langs[Math.min(n++, 1)])}\n${RM_END}`);
}

// ---------- render ----------
const pct = x => (x * 100).toFixed(1) + '%';
const esc = s => String(s).replace(/\|/g, '/').replace(/[<>]/g, '');
function personLink(p) {
  return p.github ? `[${esc(p.name || p.github)}](https://github.com/${p.github})` : esc(p.name);
}
export function render(ledger, people, rules) {
  const { rows } = score(ledger, people, rules);
  const real = ledger.filter(e => e.kind !== 'base');
  const asOf = asOfDay(ledger, rules);
  const tiersOf = lang => rules.tiers.map(t => `${t[lang]} ${t.min}+`).join(', ');
  const L = [];
  const table = lang => {
    const H = lang === 'en'
      ? '| # | Who | Points | Share | With AI | Commits | Recognition |\n|---:|---|---:|---:|---:|---:|---|'
      : '| # | 누구 | 점수 | 비율 | AI와 함께 | 커밋 | 인정 |\n|---:|---|---:|---:|---:|---:|---|';
    L.push(H);
    rows.forEach((x, i) => {
      const role = x.p.role === 'maintainer' ? (lang === 'en' ? ' (maintainer)' : ' (메인테이너)') : '';
      L.push(`| ${i + 1} | ${personLink(x.p)}${role} | ${x.pts.toFixed(1)} | ${pct(x.share)} | ${x.pts ? pct(x.assistedPts / x.pts) : '0.0%'} | ${x.commits} | ${x.tier ? x.tier[lang] : ''} |`);
    });
    if (!rows.length) L.push(lang === 'en' ? '| | nobody yet | | | | | |' : '| | 아직 없음 | | | | | |');
  };
  const people_ = lang => {
    for (const x of rows) {
      L.push(`### ${personLink(x.p)}`, '');
      if (x.p.praise?.[lang]) L.push(x.p.praise[lang], '');
      for (const n of x.p.notes || []) if (n[lang]) L.push(`- ${n.date}: ${n[lang]}`);
      if ((x.p.notes || []).length) L.push('');
      if (x.base) L.push(lang === 'en'
        ? `- Founding work before the ledger began: ${x.base.toFixed(1)} points, the whole project as it stood then, spread over ${x.baseDays} founding days.`
        : `- 기록을 시작하기 전의 창업 작업: ${x.base.toFixed(1)}점. 그때까지 만든 프로젝트 전체를 창업 기간 ${x.baseDays}일에 나누어 계산했습니다.`);
      const areas = [...x.areas].sort((a, b) => b[1] - a[1]).slice(0, 4).map(a => '`' + a[0] + '`');
      if (areas.length) L.push((lang === 'en' ? '- Main areas: ' : '- 주로 한 곳: ') + areas.join(', '));
      const top = x.top.slice(0, 5);
      if (top.length) {
        L.push(lang === 'en' ? '- Biggest pieces of work:' : '- 가장 큰 작업:');
        for (const { e } of top) L.push(`  - ${e.t.slice(0, 10)} [${e.sha.slice(0, 7)}](https://github.com/yj-yu/koreaworld-rpg/commit/${e.sha}) ${esc(e.s)}`);
      }
      L.push('');
    }
  };
  L.push('<!-- Generated by scripts/credits.mjs from credits/ledger.jsonl. Do not edit by hand: npm run credits:check fails. -->', '');
  L.push('# Contributors', '', '[English](#contributors) | [한국어](#기여자)', '');
  L.push(`Who built KO-OP and how much, as of ${asOf}. Thank you all. Points come only from the git history on \`main\` (work that passed the quality gate), computed by \`scripts/credits.mjs\`; nobody, human or AI, writes a number by hand.`, '');
  table('en');
  const lb = leaderboard(ledger, people, rules);
  const weekTable = lang => {
    if (!lb.week.length) return;
    L.push('', lang === 'en' ? `### This week (${lb.weekFrom} to ${lb.asOf})` : `### 이번 주 (${lb.weekFrom} ~ ${lb.asOf})`, '');
    L.push(lang === 'en' ? '| # | Who | Points | Share of the week |' : '| # | 누구 | 점수 | 이번 주 비율 |', '|---:|---|---:|---:|');
    for (const r of lb.week) L.push(`| ${r.rank} | ${r.github ? `[${esc(r.name)}](https://github.com/${r.github})` : esc(r.name)} | ${r.pts.toFixed(1)} | ${r.share.toFixed(1)}% |`);
  };
  weekTable('en');
  L.push('', `Share is each person's points over all people's points. "With AI" is the part done through AI agents or machines working for that person. Recognition: ${tiersOf('en')} points.`, '');
  L.push('## What each person did', '');
  people_('en');
  L.push('## How points work', '',
    '- Lines changed per file count up to a cap for each person and day, however many commits touch the file. Lines that only move to another place or file in the same commit count zero. Deletions count half, docs and config count half, generated data and binary assets count per file.',
    '- Each person\'s work is added up per day and scored on a square root curve: splitting one change into many commits gains nothing, and padding lines four times only doubles the points. Steady, real work counts most.',
    '- Only work merged into `main`, which passes the tests, performance and visual checks, counts. A reverted commit and its revert both count zero, so only changes that move the project forward stay.',
    `- A commit that changes more than ${rules.maxTextFilesPerCommit} text files counts zero: that is the whole tree written again (main copied into a branch, or everything deleted and restored), not new work. Bring main into a branch with a merge.`,
    '- Work by an AI agent or a machine is credited to the person who asked for it (`Requested-by: github-login` trailer; without it the person who wrote the commit with the agent, or the maintainer when the agent committed alone). Co-authors share a commit equally.',
    '- Anti-cheating: the ledger is append-only and hash chained, CI rejects any edited or removed line, a known email can never move to another person, rules changes need a new version and a changelog line, and this page must match the ledger exactly.',
    `- Full rules: \`credits/rules.json\` (version ${rules.version}). The whole system, with examples and how to check it yourself: [docs/OPEN-SOURCE-CREDITS.md](docs/OPEN-SOURCE-CREDITS.md).`, '');
  L.push('---', '', '# 기여자', '');
  L.push(`${asOf} 기준으로 KO-OP를 누가 얼마나 만들었는지 적습니다. 모두 고맙습니다. 점수는 \`main\`에 들어간(품질 검사를 통과한) git 기록에서만 \`scripts/credits.mjs\`가 계산하고, 사람이든 AI든 숫자를 손으로 쓰지 않습니다.`, '');
  table('ko');
  weekTable('ko');
  L.push('', `비율은 전체 점수 가운데 그 사람의 점수입니다. "AI와 함께"는 그 사람을 위해 AI 에이전트나 기기가 한 부분입니다. 인정 단계: ${tiersOf('ko')}점.`, '');
  L.push('## 각자 한 일', '');
  people_('ko');
  L.push('## 점수 계산', '',
    '- 파일마다 바뀐 줄을 한 사람의 하루 상한까지 세고, 커밋을 몇 번으로 나눠도 상한은 하나입니다. 같은 커밋에서 자리나 파일만 옮긴 줄은 0점입니다. 지운 줄과 문서, 설정은 절반, 생성 데이터와 바이너리 에셋은 파일 수로 셉니다.',
    '- 사람마다 하루치 작업을 합쳐 제곱근 곡선으로 점수를 매깁니다. 한 변경을 여러 커밋으로 쪼개도 늘지 않고, 줄 수를 네 배로 부풀려도 점수는 두 배뿐입니다. 꾸준한 진짜 작업이 가장 크게 셉니다.',
    '- 시험, 성능, 시각 검사를 통과해 `main`에 들어간 작업만 셉니다. 되돌린 커밋과 그 되돌림은 둘 다 0점이라, 프로젝트를 앞으로 나아가게 한 변경만 남습니다.',
    `- 텍스트 파일을 ${rules.maxTextFilesPerCommit}개 넘게 바꾼 커밋은 0점입니다. 새 작업이 아니라 트리 전체를 다시 쓴 것(main을 브랜치에 복사했거나 전부 지웠다 되살림)이기 때문입니다. main은 병합으로 가져옵니다.`,
    '- AI 에이전트나 기기가 한 일은 맡긴 사람의 몫입니다(`Requested-by: github-login` 트레일러, 없으면 에이전트와 함께 커밋을 쓴 사람, 에이전트 혼자 커밋했으면 메인테이너). 공동 작성자는 커밋을 똑같이 나눕니다.',
    '- 치팅 방지: 원장은 덧붙이기만 되고 해시로 이어져 있어서 한 줄이라도 고치거나 지우면 CI가 막습니다. 이미 알려진 이메일은 다른 사람으로 옮길 수 없고, 규칙을 바꾸려면 새 버전과 변경 기록이 필요하며, 이 페이지는 원장과 정확히 같아야 합니다.',
    `- 전체 규칙: \`credits/rules.json\` (버전 ${rules.version}). 예시와 직접 검증하는 법까지 담은 전체 설명: [docs/OPEN-SOURCE-CREDITS.md](docs/OPEN-SOURCE-CREDITS.md#한국어).`, '');
  return fixAiPunct(L.join('\n'));
}

// ---------- check ----------
export function check(root, { base = null, full = false, ref = 'HEAD' } = {}) {
  const errors = [], info = [];
  const { rules, people, ledgerText } = load(root);
  const { entries, errors: chainErr } = parseLedger(ledgerText);
  errors.push(...chainErr);
  if (!entries.length || entries[0].kind !== 'base') errors.push('ledger must start with the base line');
  if (entries.filter(e => e.kind === 'base').length > 1) errors.push('ledger has more than one base line');
  const seen = new Set();
  for (const e of entries) if (e.sha) { if (seen.has(e.sha)) errors.push(`ledger: ${e.sha.slice(0, 7)} recorded twice`); seen.add(e.sha); }

  // identities: a hash belongs to one person, kinds are known
  const owner = new Map();
  for (const p of people.people) {
    if (!['human', 'ai', 'machine', 'bot'].includes(p.kind)) errors.push(`people: ${p.id} has unknown kind ${p.kind}`);
    for (const h of p.match || []) {
      if (!/^[0-9a-f]{16}$/.test(h)) errors.push(`people: ${p.id} match ${h} is not a 16 hex hash (never store emails)`);
      if (owner.has(h) && owner.get(h) !== p.id) errors.push(`people: ${h} claimed by both ${owner.get(h)} and ${p.id}`);
      owner.set(h, p.id);
    }
    for (const txt of [p.praise?.en, p.praise?.ko, ...(p.notes || []).flatMap(n => [n.en, n.ko])]) if (txt && hasAiPunct(txt)) errors.push(`people: ${p.id} text uses ${AI_PUNCT_NAMES}`);
    if (p.notes) for (const n of p.notes) if (!n.en || !n.ko || !/^\d{4}-\d{2}-\d{2}$/.test(n.date || '')) errors.push(`people: ${p.id} note needs date, en and ko`);
  }
  if (!people.people.some(p => p.id === people.maintainer && p.kind === 'human')) errors.push('people: maintainer must be a human entry');

  let baseCount = 0;
  // compare with base revision: append-only ledger, frozen identities, versioned rules
  const baseRev = base ?? (gitTry(root, ['rev-parse', '--verify', '-q', 'HEAD^1']) ? 'HEAD^1' : null);
  if (baseRev) {
    const show = rel => gitTry(root, ['show', `${baseRev}:${rel}`]);
    const bl = show(REL.ledger);
    if (bl != null) baseCount = parseLedger(bl).entries.length;
    if (bl != null && !ledgerText.startsWith(bl)) errors.push(`ledger is not append-only against ${baseRev}: an existing line was changed or removed`);
    const bp = show(REL.people);
    if (bp) {
      const old = JSON.parse(bp);
      for (const p of old.people) for (const h of p.match || []) if (owner.get(h) !== p.id) errors.push(`people: ${h} belonged to ${p.id} in ${baseRev} and cannot move or vanish`);
      if (old.maintainer !== people.maintainer) errors.push('people: maintainer cannot change without the maintainer (edit by hand and say why in the PR)');
    }
    const br = show(REL.rules);
    if (br && br !== fs.readFileSync(path.join(root, REL.rules), 'utf8')) {
      const old = JSON.parse(br);
      if (!(rules.version > old.version)) errors.push(`rules changed but version did not go up (${old.version} -> ${rules.version})`);
      if (!rules.changelog?.some(c => c.version === rules.version && c.note)) errors.push(`rules version ${rules.version} needs a changelog note`);
    }
    info.push(`compared with ${baseRev}`);
  }

  // recompute every line whose commit is here
  if (full) {
    let n = 0, missing = 0;
    entries.forEach((e, i) => { e._new = i >= baseCount; });
    // read every recorded commit in a few git calls instead of one per line
    const have = new Map(), shas = entries.filter(e => e.sha).map(e => e.sha);
    const present = new Set(shas.length ? (gitTry(root, ['cat-file', '--batch-check=%(objectname) %(objecttype)'], shas.join('\n')) || '').split('\n').filter(l => / commit$/.test(l)).map(l => l.split(' ')[0]) : []);
    const list = shas.filter(h => present.has(h));
    const onRef = new Set((gitTry(root, ['rev-list', ref]) || '').split('\n'));
    for (let i = 0; i < list.length; i += 400) for (const c of readCommits(root, ['--no-walk=unsorted', ...list.slice(i, i + 400)])) have.set(c.sha, c);
    readMoves(root, entries.filter(e => e.v >= 3 && have.has(e.sha)).map(e => have.get(e.sha)), rules);
    for (const e of entries) {
      if (e.kind === 'base') {
        if (gitTry(root, ['cat-file', '-e', e.until + '^{commit}']) === null) { missing++; continue; }
        const b = baselineEntry(root, e.until, people, rules, e.s, e.since);
        if (b.pts !== e.pts || b.commits !== e.commits || b.days !== e.days) info.push(`base line differs from today's rules (pts ${e.pts} vs ${b.pts}); kept as recorded`);
        continue;
      }
      if (!have.has(e.sha)) {
        if (e._new) errors.push(`ledger ${e.sha.slice(0, 7)}: new line for a commit not in git`);
        missing++; continue;
      }
      if (!onRef.has(e.sha)) errors.push(`ledger ${e.sha.slice(0, 7)}: not on ${ref}, only merged work counts`);
      const c = have.get(e.sha);
      const want = entryFromCommit(c, rules, e.v || 2);
      if (e._new && (e.v || 2) !== LINE_FORMAT) errors.push(`ledger ${e.sha.slice(0, 7)}: new line must use format ${LINE_FORMAT}`);
      const { ch, _new, ...got } = e;
      if (JSON.stringify(got) !== JSON.stringify(want)) {
        // lines recorded under an older rules version may differ in weights only; facts must match
        const facts = x => JSON.stringify([x.sha, Date.parse(x.t), x.au, x.req || null, x.rv || null]); // git versions print UTC as Z or +00:00
        if (facts(got) !== facts(want)) errors.push(`ledger ${e.sha.slice(0, 7)}: does not match the commit (author, date or trailers)`);
        else if (JSON.stringify([got.w, got.v, got.f]) !== JSON.stringify([want.w, want.v, want.f])) errors.push(`ledger ${e.sha.slice(0, 7)}: line counts do not match the commit`);
      }
      n++;
    }
    info.push(`recomputed ${n} lines, ${missing} commits no longer in git`);
  }

  // the page must be exactly what the ledger says
  const want = render(entries, people, rules);
  const got = fs.existsSync(path.join(root, REL.out)) ? fs.readFileSync(path.join(root, REL.out), 'utf8') : '';
  if (got !== want) errors.push('CONTRIBUTORS.md is not what the ledger says: run node scripts/credits.mjs render (never edit it by hand)');
  const jp = path.join(root, REL.json);
  if (fs.existsSync(path.dirname(jp)) && (!fs.existsSync(jp) || fs.readFileSync(jp, 'utf8') !== leaderboardJson(entries, people, rules))) errors.push(`${REL.json} is not what the ledger says: run node scripts/credits.mjs render`);
  const rp = path.join(root, REL.readme);
  if (fs.existsSync(rp)) { const t = fs.readFileSync(rp, 'utf8'); if (t !== applyReadme(t, entries, people, rules)) errors.push('README.md leaderboard block is stale: run node scripts/credits.mjs render'); }
  return { errors, info };
}

// ---------- CLI ----------
function arg(name, def = null) {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : def;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = arg('--root', ROOT_DEFAULT);
  const cmd = process.argv[2];
  const writeOut = () => {
    const { rules, people, ledgerText } = load(root);
    const entries = parseLedger(ledgerText).entries;
    fs.writeFileSync(path.join(root, REL.out), render(entries, people, rules));
    if (fs.existsSync(path.join(root, path.dirname(REL.json)))) fs.writeFileSync(path.join(root, REL.json), leaderboardJson(entries, people, rules));
    const rp = path.join(root, REL.readme);
    if (fs.existsSync(rp)) { const t = fs.readFileSync(rp, 'utf8'), n = applyReadme(t, entries, people, rules); if (n !== t) fs.writeFileSync(rp, n); }
  };
  if (cmd === 'update') {
    const n = update(root, arg('--ref', 'origin/main'));
    writeOut();
    console.log(`credits: ${n} new ledger lines`);
  } else if (cmd === 'link') {
    const { people } = load(root);
    const linked = linkNoreply(root, people, arg('--ref', 'HEAD'));
    if (linked.length) fs.writeFileSync(path.join(root, REL.people), formatPeople(people));
    writeOut();
    console.log(`credits: linked ${linked.length} GitHub noreply identities${linked.length ? ': ' + linked.join(', ') : ''}`);
  } else if (cmd === 'render') {
    writeOut();
    console.log('credits: CONTRIBUTORS.md written');
  } else if (cmd === 'init') {
    // one time: the founder's baseline (everything up to --until)
    const until = git(root, ['rev-parse', arg('--until', 'HEAD')]).trim();
    const { rules, people } = load(root);
    const b = baselineEntry(root, until, people, rules, 'Everything before the ledger began was built by the maintainer alone, with AI agents and the asset machine. Earlier git history was squashed, so this line measures the whole tree at until, spread evenly over the founding days since the repository was created.', arg('--since', '2026-12-06'));
    fs.writeFileSync(path.join(root, REL.ledger), appendLines('', [b]).join('\n') + '\n');
    writeOut();
    console.log(`credits: base line ${b.pts} points, ${b.commits} commits, ${b.days} days`);
  } else if (cmd === 'check') {
    const { errors, info } = check(root, { base: arg('--base'), full: process.argv.includes('--full'), ref: arg('--ref', 'HEAD') });
    for (const i of info) console.log('credits: ' + i);
    if (errors.length) { for (const e of errors) console.error('credits: ' + e); process.exit(1); }
    console.log('credits: ok');
  } else {
    console.log('usage: node scripts/credits.mjs update|render|check [--base REV] [--full] [--ref REV]');
    process.exit(2);
  }
}

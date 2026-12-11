// SeoulSim population dynamics: a yearly, agent based (microsimulation) life course model on top of the
// synthetic population of engine.mjs. Node only, never bundled into the game.
//
// Each simulated year, in this order:
//   1. deaths       Gompertz Makeham hazard per sex, fitted to the 2024 Korean life table (e0, e60, survival to 80)
//   2. births       married and unmarried women 15 to 49; rates calibrated in the first year to Seoul TFR 0.58
//                   with the national age shape, then held fixed so later TFR emerges from marriage and age structure
//   3. marriages    women's hazard by age band calibrated to the 2024 Seoul count and bride age shares, partners
//                   matched from men of the same (or another) district by age gap; the couple forms a new household
//   4. divorces     hazard by marriage duration calibrated to the crude divorce rate
//   5. leaving home never married adults living with a parent form one person households
//   6. moves        household level moves within the district, to another district (gravity), or out of Seoul;
//                   in migrant households arrive so that the first year net migration equals the measured -45 thousand
//   7. aging, school and work transitions (childcare, school, university, employment entry and exit, retirement)
//
// The first simulated year is the calibration year: every rate that is fitted there is then frozen, so the long
// run trajectory (population, aging, households, district shares) is an output, not an input. Validation compares
// it with the official 2022 based projection (Seoul -15.8% from 2022 to 2052) and household projection (peak 2038).
// Every random draw comes from keyed mulberry32 streams, so runs are byte identical for the same seed.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadInputs, world, synthesize, rngFor, assignDestinations, formGroups } from './engine.mjs';
import { ROLE, NO_CHUNK } from '../../scripts/lib/citizen-sim.mjs';

export const DEMOGRAPHY_VERSION = '1.0.0';
const MS = { NEVER: 0, MARRIED: 1, DIVORCED: 2, WIDOWED: 3 };
const r4 = v => Math.round(v * 1e4) / 1e4;
const bandOf = (table, a) => { for (const t of table) if (a >= t[0] && a <= t[1]) return t[2]; return table[table.length - 1][2]; };

export function loadDemographyTargets() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'research/seoulsim/data/demography-targets.json'), 'utf8'));
}

// Life table ------------------------------------------------------------------------------------------
// Annual death probability q(x) from a Gompertz Makeham force mu(x) = A + B exp(c x), integrated over the year.
function lifeFrom(A, B, c, q0) {
  const q = new Float64Array(111);
  for (let x = 0; x <= 110; x++) {
    const H = A + (B / c) * (Math.exp(c * (x + 1)) - Math.exp(c * x));
    q[x] = x === 0 ? Math.max(q0, 1 - Math.exp(-H)) : Math.min(1, 1 - Math.exp(-H));
  }
  q[110] = 1;
  return q;
}
export function lifeStats(q) {
  const l = new Float64Array(112); l[0] = 1;
  for (let x = 0; x <= 110; x++) l[x + 1] = l[x] * (1 - q[x]);
  const ex = a => { let s = 0; for (let x = a; x <= 110; x++) s += (l[x] + l[x + 1]) / 2; return s / l[a]; };
  return { e0: ex(0), e60: ex(60), s80: l[80], l };
}
// Fit (A, B, c) per sex by coordinate search on log parameters: deterministic and fast (a few ms).
export function fitLifeTable(tg, sex) {
  const k = sex ? 'female' : 'male', want = { e0: tg.e0[k], e60: tg.e60[k], s80: tg.s80[k] };
  const loss = p => { const s = lifeStats(lifeFrom(Math.exp(p[0]), Math.exp(p[1]), Math.exp(p[2]), tg.infantQ0)); return ((s.e0 - want.e0) / 1) ** 2 + ((s.e60 - want.e60) / 1) ** 2 + ((s.s80 - want.s80) / 0.02) ** 2; };
  let p = [Math.log(2e-4), Math.log(2e-5), Math.log(0.1)], best = loss(p), step = 0.5;
  while (step > 1e-4) {
    let moved = false;
    for (let d = 0; d < 3; d++) for (const s of [step, -step]) { const t = p.slice(); t[d] += s; const v = loss(t); if (v < best) { best = v; p = t; moved = true; } }
    if (!moved) step /= 2;
  }
  const q = lifeFrom(Math.exp(p[0]), Math.exp(p[1]), Math.exp(p[2]), tg.infantQ0), s = lifeStats(q);
  return { q, A: Math.exp(p[0]), B: Math.exp(p[1]), c: Math.exp(p[2]), fit: { e0: r4(s.e0), e60: r4(s.e60), s80: r4(s.s80) }, target: want };
}

// Population state --------------------------------------------------------------------------------------
// Struct of arrays with a free list; slots of dead or departed persons are reused for newborns and in migrants.
function makeState(cap) {
  return {
    cap, n: 0, free: [],
    alive: new Uint8Array(cap), age: new Uint8Array(cap), sex: new Uint8Array(cap), ms: new Uint8Array(cap),
    spouse: new Int32Array(cap).fill(-1), mom: new Int32Array(cap).fill(-1), dad: new Int32Array(cap).fill(-1),
    hh: new Int32Array(cap).fill(-1), home: new Uint16Array(cap), parity: new Uint8Array(cap), mYear: new Int16Array(cap),
    role: new Uint8Array(cap), uni: new Uint8Array(cap), emp: new Uint8Array(cap), born: new Int16Array(cap), id: new Uint32Array(cap),
    nextHh: 0, nextId: 0,
  };
}
function grow(S) {
  const cap = S.cap * 2;
  for (const k of ['alive', 'age', 'sex', 'ms', 'spouse', 'mom', 'dad', 'hh', 'home', 'parity', 'mYear', 'role', 'uni', 'emp', 'born', 'id']) {
    const a = new S[k].constructor(cap); a.set(S[k]); if (k === 'spouse' || k === 'mom' || k === 'dad' || k === 'hh') a.fill(-1, S.cap); S[k] = a;
  }
  S.cap = cap;
}
function newPerson(S) {
  let i = S.free.length ? S.free.pop() : S.n++;
  if (i >= S.cap) grow(S);
  S.alive[i] = 1; S.spouse[i] = S.mom[i] = S.dad[i] = -1; S.ms[i] = 0; S.parity[i] = 0; S.uni[i] = 0; S.emp[i] = 0; S.mYear[i] = 0; S.id[i] = S.nextId++;
  return i;
}
function remove(S, i) {
  S.alive[i] = 0; S.free.push(i);
  const sp = S.spouse[i]; if (sp >= 0 && S.alive[sp]) { S.spouse[sp] = -1; }
  S.spouse[i] = -1;
}

// Initial state from the synthetic population: marital status, parent links and parity are inferred from the
// census based household grouping of engine.synthesize (resident agents only; inbound commuters are excluded).
export function initState(W, P, tg) {
  const S = makeState(Math.ceil(P.N0 * 1.6));
  const map = new Int32Array(P.N0);
  // The living population tops out at a 70+ band that engine.synthesize spreads uniformly over 70 to 85; for a
  // life course model the oldest ages matter (most deaths), so ages 70+ are redrawn from survivorship l(x) times
  // exp(-g (x - 70)) for x = 70..104, where g (older birth cohorts were smaller) is fitted so the first year
  // expected crude death rate equals the measured Seoul rate (5.7 per 1,000 in 2024).
  const lt = [0, 1].map(s => fitLifeTable(tg.mortality, s)), ll = lt.map(f => lifeStats(f.q).l), mm = tg.mortality.seoulMultiplier;
  const ra = rngFor(P.seed, 39), u70 = new Float64Array(P.N0); for (let i = 0; i < P.N0; i++) u70[i] = ra();
  const ageOld = (s, u, g) => { const w = []; for (let x = 70; x < 105; x++) w.push(ll[s][x] * Math.exp(-g * (x - 70))); return 70 + pickW(w, u); };
  const qOf = (s, a) => a === 0 ? lt[s].q[0] : Math.min(1, lt[s].q[a] * mm);
  const cdrFor = g => { let d = 0; for (let i = 0; i < P.N0; i++) d += qOf(P.sex[i], P.age[i] >= 70 ? ageOld(P.sex[i], u70[i], g) : P.age[i]); return d / P.N0 * 1000; };
  let gLo = -0.05, gHi = 0.3; for (let it = 0; it < 30; it++) { const g = (gLo + gHi) / 2; if (cdrFor(g) > tg.mortality.seoulCdr) gLo = g; else gHi = g; }
  const gOld = (gLo + gHi) / 2;
  for (let i = 0; i < P.N0; i++) {
    const j = newPerson(S); map[i] = j;
    S.age[j] = P.age[i] >= 70 ? ageOld(P.sex[i], u70[i], gOld) : P.age[i]; S.sex[j] = P.sex[i]; S.home[j] = P.home[i]; S.role[j] = P.role[i]; S.hh[j] = P.hh[i]; S.born[j] = tg.base.year - S.age[j];
    S.emp[j] = +(P.role[i] === ROLE.WORKER || P.role[i] === ROLE.SHOPKEEPER || P.role[i] === ROLE.NIGHT);
    S.uni[j] = +(P.role[i] === ROLE.STUDENT && P.age[i] >= 20);
  }
  S.nextHh = P.hhStart.length; S.oldAgeCohortG = gOld;
  const r = rngFor(P.seed, 40);
  // synthesize() groups adults by age only, so many two adult households are same sex. Swap the second adult
  // with an opposite sex adult of similar age (within 4 years) who lives alone in the same district (the two swap homes); household
  // sizes and the age, sex and place marginals are unchanged, but couples become possible.
  {
    const hm = (h) => { const o = []; for (let p = P.hhStart[h]; p < P.hhStart[h + 1]; p++) o.push(map[P.hhMembers[p]]); return o; };
    const singles = new Map();
    for (let h = 0; h + 1 < P.hhStart.length; h++) { const m = hm(h); if (m.length === 1 && S.age[m[0]] >= 22) { const k = W.gu[S.home[m[0]]] * 2 + S.sex[m[0]]; (singles.get(k) || singles.set(k, []).get(k)).push(m[0]); } }
    for (let h = 0; h + 1 < P.hhStart.length; h++) {
      const m = hm(h); if (m.length < 2) continue; const a = m[0], b = m[1];
      if (S.age[a] < 22 || S.age[b] < 22 || S.sex[a] !== S.sex[b]) continue;
      const L = singles.get(W.gu[S.home[b]] * 2 + (1 - S.sex[b])); if (!L || !L.length) continue;
      let k = -1; for (let t = 0; t < L.length; t++) if (Math.abs(S.age[L[t]] - S.age[a]) <= 4) { k = t; break; }
      if (k < 0) continue; const c = L[k]; L[k] = L[L.length - 1]; L.pop();
      const hb = S.hh[b], cb = S.home[b]; S.hh[b] = S.hh[c]; S.home[b] = S.home[c]; S.hh[c] = hb; S.home[c] = cb;
    }
  }
  const byHh = new Map(); for (let j = 0; j < S.n; j++) (byHh.get(S.hh[j]) || byHh.set(S.hh[j], []).get(S.hh[j])).push(j);
  for (const h of [...byHh.keys()].sort((a, b) => a - b)) {
    const mem = byHh.get(h);
    // couples: adults of opposite sex in the same household, closest in age (gap up to 15 years), head first
    const ad = mem.filter(i => S.age[i] >= 22).sort((a, b) => S.age[b] - S.age[a]);
    for (const a of ad) {
      if (S.spouse[a] >= 0) continue; let best = -1, bd = 16;
      for (const b of ad) if (b !== a && S.spouse[b] < 0 && S.sex[b] !== S.sex[a] && Math.abs(S.age[a] - S.age[b]) < bd) { bd = Math.abs(S.age[a] - S.age[b]); best = b; }
      if (best < 0) continue;
      S.ms[a] = S.ms[best] = MS.MARRIED; S.spouse[a] = best; S.spouse[best] = a;
      const yrs = Math.max(0, Math.min(S.age[a], S.age[best]) - 30 + Math.floor(r() * 6)); S.mYear[a] = S.mYear[best] = tg.base.year - yrs;
    }
    // older singles: some were married before (divorced or widowed); assumption tied to age
    for (const i of mem) if (S.ms[i] === MS.NEVER && S.age[i] >= 40) { const u = r(); if (u < Math.min(0.85, (S.age[i] - 35) / 40)) S.ms[i] = S.age[i] >= 65 && u < 0.5 ? MS.WIDOWED : MS.DIVORCED; }
    // parents: an adult woman 18 to 45 years older (closest to 31 years) is the mother, her spouse the father
    const women = mem.filter(i => S.sex[i] === 1 && S.age[i] >= 18);
    for (const c of mem) {
      if (S.spouse[c] >= 0 && mem.includes(S.spouse[c]) && S.age[c] >= 22) continue;
      let best = -1, bd = 99;
      for (const w of women) { const d = S.age[w] - S.age[c]; if (w !== c && d >= 18 && d <= 45 && Math.abs(d - 31) < bd) { bd = Math.abs(d - 31); best = w; } }
      if (best >= 0) { S.mom[c] = best; S.parity[best]++; if (S.spouse[best] >= 0) S.dad[c] = S.spouse[best]; }
    }
  }
  return S;
}

// Helpers -----------------------------------------------------------------------------------------------
function guTables(W) {
  const G = W.G, chunks = Array.from({ length: G }, () => []), cx = new Float64Array(G), cz = new Float64Array(G), cw = new Float64Array(G);
  for (let i = 0; i < W.C; i++) {
    const g = W.gu[i]; if (g < 0 || W.cap.res[i] <= 0) continue;
    chunks[g].push(i); const w = W.cap.res[i]; cx[g] += W.cap.tx[i] * w; cz[g] += W.cap.tz[i] * w; cw[g] += w;
  }
  const cdfs = chunks.map(list => { const o = new Float64Array(list.length); let s = 0; list.forEach((c, k) => { o[k] = s += W.cap.res[c]; }); return o; });
  for (let g = 0; g < G; g++) { cx[g] /= cw[g]; cz[g] /= cw[g]; }
  return { chunks, cdfs, cx, cz, cw };
}
const pickIdx = (c, u) => { let lo = 0, hi = c.length - 1; const x = u * c[c.length - 1]; while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] <= x) lo = m + 1; else hi = m; } return lo; };
function pickW(w, u) { let s = 0; for (const v of w) s += v; let x = u * s; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i; } return w.length - 1; }
const gauss = r => { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };

// Simulation ---------------------------------------------------------------------------------------------
// opt: { seed, agents, years, scenario: { fertility: (year) => multiplier, outMigration, inMigration, closed } }
export function runDemography(opt = {}, inputs = loadInputs(), tg = loadDemographyTargets()) {
  const t0 = Date.now(), seed = opt.seed ?? 1, years = opt.years ?? 27, sc = opt.scenario || {};
  const W = opt.W || world(inputs), P = synthesize(W, inputs, { seed, agents: opt.agents ?? 100000, external: false });
  const S = initState(W, P, tg), G = W.G, GT = guTables(W);
  const scale = tg.base.residents / P.N0;                      // persons per agent
  const life = [fitLifeTable(tg.mortality, 0), fitLifeTable(tg.mortality, 1)];
  const mm = tg.mortality.seoulMultiplier;
  const qx = [life[0].q.map((v, x) => x === 0 || x === 110 ? v : Math.min(1, v * mm)), life[1].q.map((v, x) => x === 0 || x === 110 ? v : Math.min(1, v * mm))];
  const fe = tg.fertility, ma = tg.marriage, mi = tg.migration, sw = tg.schoolWork, lh = tg.leavingHome;
  const asfrSeoul = fe.nationalAsfr.map(v => v / 1000 * fe.seoulTfr / (fe.nationalAsfr.reduce((a, b) => a + b, 0) * 5 / 1000));
  const fBand = a => (a < 15 || a > 49) ? -1 : Math.floor((a - 15) / 5);
  const brideBand = a => { for (let k = 0; k < ma.brideBands.length; k++) if (a >= ma.brideBands[k][0] && a <= ma.brideBands[k][1]) return k; return -1; };
  // employment flows from the engine's employment shape (scaled to the measured rate)
  const es = inputs.targets.employmentShape, sb = a => a < 15 ? -1 : a >= 70 ? 11 : Math.min(11, Math.floor((a - 15) / 5));
  const pEmp = (a, s) => { const k = sb(a); return k < 0 ? 0 : Math.min(0.97, (s ? es.female : es.male)[k] * P.empK); };
  // frozen rates (set in the calibration year)
  const R = { fertM: null, fertU: null, marry: null, divK: 0, moveK: 0, outK: 0, inCount: 0 };
  const out = { years: [], gu: W.guName, scale: r4(scale), seed, agents: P.N0 };
  const rs = (k, y) => rngFor(seed, 41, k, y);
  // Life stories: a fixed sample of residents whose events are logged year by year (synthetic people, for the
  // game's population app and for face validity checks of the life course rules).
  const lives = new Map(), K = opt.stories ?? 400; let curYear = tg.base.year;
  { const step = Math.max(1, Math.floor(P.N0 / K)); for (let i = 0, k = 0; i < S.n && k < K; i += step) if (S.alive[i] && S.age[i] <= 85) { lives.set(S.id[i], { id: S.id[i], sex: S.sex[i], age0: S.age[i], gu0: W.gu[S.home[i]], ms0: S.ms[i], ev: [] }); k++; } }
  const log = (i, code, x) => { const L = lives.get(S.id[i]); if (L) L.ev.push(x === undefined ? [curYear, code] : [curYear, code, x]); };

  for (let yi = 0; yi < years; yi++) {
    const year = tg.base.year + yi, cal = yi === 0; curYear = year;
    const ev = { births: 0, deaths: 0, marriages: 0, firstM: [0, 0], firstMAge: [0, 0], divorces: 0, leaveHome: 0, moves: 0, movers: 0, intraGu: 0, interGu: 0, outM: 0, inM: 0, matchFail: 0, otherMovers: 0, coresidence: 0, motherAge: 0, jobChanges: 0, uniEntry: 0 };
    const guEv = Array.from({ length: G }, () => ({ births: 0, deaths: 0, inS: 0, outS: 0 }));
    const guOf = i => W.gu[S.home[i]];
    const living = () => { const l = []; for (let i = 0; i < S.n; i++) if (S.alive[i]) l.push(i); return l; };

    // 1. deaths
    let r = rs(1, year);
    for (const i of living()) if (r() < qx[S.sex[i]][Math.min(110, S.age[i])]) {
      const sp = S.spouse[i]; if (sp >= 0) { S.ms[sp] = MS.WIDOWED; log(sp, 'widowed'); }
      log(i, 'died', S.age[i]); ev.deaths++; guEv[guOf(i)].deaths++; remove(S, i);
    }

    // 2. births
    r = rs(2, year);
    const fm = sc.fertility && !cal ? sc.fertility(year) : 1;
    if (cal) {
      const wm = new Float64Array(7), wu = new Float64Array(7), wall = new Float64Array(7), pw = new Float64Array(7);
      for (const i of living()) { if (S.sex[i] !== 1) continue; const b = fBand(S.age[i]); if (b < 0) continue; wall[b]++; if (S.ms[i] === MS.MARRIED) { wm[b]++; pw[b] += fe.parityWeights[Math.min(3, S.parity[i])]; } else wu[b]++; }
      R.fertM = asfrSeoul.map((f, b) => pw[b] ? f * (1 - fe.nonMaritalShare) * wall[b] / pw[b] : 0);
      R.fertU = asfrSeoul.map((f, b) => wu[b] ? f * fe.nonMaritalShare * wall[b] / wu[b] : 0);
    }
    const wByAge = new Float64Array(7), bByAge = new Float64Array(7);
    for (const m of living()) {
      if (S.sex[m] !== 1) continue; const b = fBand(S.age[m]); if (b < 0) continue; wByAge[b]++;
      const p = (S.ms[m] === MS.MARRIED ? R.fertM[b] * fe.parityWeights[Math.min(3, S.parity[m])] : R.fertU[b]) * fm;
      if (r() >= p) continue;
      const c = newPerson(S);
      S.age[c] = 0; S.sex[c] = r() < fe.sexRatioAtBirth / (100 + fe.sexRatioAtBirth) ? 0 : 1; S.mom[c] = m; S.dad[c] = S.spouse[m];
      S.hh[c] = S.hh[m]; S.home[c] = S.home[m]; S.role[c] = ROLE.CHILD; S.born[c] = year;
      S.parity[m]++; log(m, 'child', S.sex[c]); if (S.dad[c] >= 0) log(S.dad[c], 'child', S.sex[c]); ev.births++; ev.motherAge += S.age[m]; bByAge[b]++; guEv[guOf(m)].births++;
    }
    const tfr = 5 * Array.from(bByAge).reduce((s, v, b) => s + (wByAge[b] ? v / wByAge[b] : 0), 0);

    // 3. marriages
    r = rs(3, year);
    const eligible = i => S.alive[i] && S.ms[i] !== MS.MARRIED && S.age[i] >= 19;
    if (cal) {
      const nb = new Float64Array(ma.brideBands.length); let pop = 0;
      for (const i of living()) { pop++; if (S.sex[i] === 1 && eligible(i)) { const k = brideBand(S.age[i]); if (k >= 0) nb[k]++; } }
      const want = ma.seoulMarriages / scale; R.marry = ma.brideShare.map((s, k) => nb[k] ? Math.min(0.6, want * s / nb[k]) : 0);
    }
    const pool = new Map();                                    // men by gu and age
    for (const i of living()) if (S.sex[i] === 0 && eligible(i)) { const k = guOf(i) * 128 + S.age[i]; (pool.get(k) || pool.set(k, []).get(k)).push(i); }
    const takeMan = (g, a) => {
      const gs = [g]; if (r() < ma.crossGuShare) gs.unshift(Math.floor(r() * G));
      for (const gg of gs) for (let d = 0; d <= 4; d++) for (const s of d ? [d, -d] : [0]) {
        const L = pool.get(gg * 128 + a + s); if (L && L.length) { const k = Math.floor(r() * L.length), v = L[k]; L[k] = L[L.length - 1]; L.pop(); return v; }
      }
      return -1;
    };
    const brides = living().filter(i => S.sex[i] === 1 && eligible(i));
    const hhMem = new Map(); for (const i of living()) (hhMem.get(S.hh[i]) || hhMem.set(S.hh[i], []).get(S.hh[i])).push(i);
    for (const w of brides) {
      const k = brideBand(S.age[w]); if (k < 0 || r() >= R.marry[k]) continue;
      const target = Math.max(19, Math.min(99, Math.round(S.age[w] + ma.ageGapMean + ma.ageGapSd * gauss(r))));
      const h = takeMan(guOf(w), target); if (h < 0) { ev.matchFail++; continue; }
      for (const [p, s] of [[w, 1], [h, 0]]) if (S.ms[p] === MS.NEVER) { ev.firstM[s]++; ev.firstMAge[s] += S.age[p]; }
      log(w, 'married', S.age[h]); log(h, 'married', S.age[w]);
      S.ms[w] = S.ms[h] = MS.MARRIED; S.spouse[w] = h; S.spouse[h] = w; S.mYear[w] = S.mYear[h] = year;
      // new household for the couple; minor children of either partner living with them follow
      const nh = S.nextHh++, mem = [w, h];
      for (const i of hhMem.get(S.hh[w]) || []) if (S.mom[i] === w && S.age[i] < 19 && S.alive[i]) mem.push(i);
      for (const i of hhMem.get(S.hh[h]) || []) if (S.dad[i] === h && S.age[i] < 19 && S.alive[i] && !mem.includes(i)) mem.push(i);
      for (const i of mem) S.hh[i] = nh;
      const gm = moveHousehold(nh, r() < 0.5 ? guOf(w) : guOf(h), r() < mi.withinGuShare ? 0 : 1, r, mem); ev.otherMovers += mem.length;
      for (const i of mem) log(i, 'moved', gm);
      ev.marriages++;
    }

    // 4. divorces
    r = rs(4, year);
    const couples = []; for (const i of living()) if (S.ms[i] === MS.MARRIED && S.sex[i] === 1 && S.spouse[i] >= 0) couples.push(i);
    const durW = w => bandOf(ma.divorceByDuration, year - S.mYear[w]);
    if (cal) { let sw2 = 0; for (const w of couples) sw2 += durW(w); const pop = living().length; R.divK = (ma.crudeDivorce / 1000 * pop) / Math.max(1, sw2); }
    for (const w of couples) {
      if (r() >= R.divK * durW(w)) continue;
      const h = S.spouse[w]; S.ms[w] = S.ms[h] = MS.DIVORCED; S.spouse[w] = S.spouse[h] = -1;
      log(w, 'divorced'); log(h, 'divorced');
      const nh = S.nextHh++; S.hh[h] = nh; log(h, 'moved', moveHousehold(nh, guOf(h), r() < 0.6 ? 0 : 1, r, [h])); ev.divorces++; ev.otherMovers++;
    }

    // 5. leaving the parental home
    r = rs(5, year);
    for (const i of living()) {
      if (S.ms[i] !== MS.NEVER || S.age[i] < 19) continue;
      const withParent = (S.mom[i] >= 0 && S.alive[S.mom[i]] && S.hh[S.mom[i]] === S.hh[i]) || (S.dad[i] >= 0 && S.alive[S.dad[i]] && S.hh[S.dad[i]] === S.hh[i]);
      if (!withParent || r() >= bandOf(lh.ages, S.age[i])) continue;
      const nh = S.nextHh++; S.hh[i] = nh; log(i, 'leftHome', moveHousehold(nh, guOf(i), r() < mi.withinGuShare ? 0 : 1, r, [i])); ev.leaveHome++; ev.otherMovers++;
    }

    // 5b. older people living alone move in with a child's household (co-residence in late life)
    {
      const size = new Map(); for (const i of living()) size.set(S.hh[i], (size.get(S.hh[i]) || 0) + 1);
      const kidsOf = new Map(); for (const i of living()) for (const p of [S.mom[i], S.dad[i]]) if (p >= 0 && S.age[i] >= 30) (kidsOf.get(p) || kidsOf.set(p, []).get(p)).push(i);
      for (const i of living()) {
        if (S.age[i] < lh.coresidenceAge || size.get(S.hh[i]) !== 1 || r() >= lh.coresidence) continue;
        const ks = (kidsOf.get(i) || []).filter(k => S.alive[k] && S.hh[k] !== S.hh[i]); if (!ks.length) continue;
        const k = ks[Math.floor(r() * ks.length)]; S.hh[i] = S.hh[k]; S.home[i] = S.home[k]; log(i, 'joinedChild', W.gu[S.home[k]]); ev.coresidence++; ev.otherMovers++;
      }
    }

    // 6. moves and migration (household level)
    r = rs(6, year);
    const members = new Map(); for (const i of living()) (members.get(S.hh[i]) || members.set(S.hh[i], []).get(S.hh[i])).push(i);
    const headAge = m => { let best = -1; for (const i of m) if (S.age[i] >= 19 && (best < 0 || S.age[i] > S.age[best])) best = i; return best < 0 ? S.age[m[0]] : S.age[best]; };
    const hhs = [...members.keys()].sort((a, b) => a - b);
    if (cal) {
      // scale head rates so the person level mobility equals the target, and out shares so 30% of moves leave Seoul
      let pm = 0, pop = 0, ow = 0;
      for (const h of hhs) { const m = members.get(h), a = headAge(m); pop += m.length; const p = bandOf(mi.headRate, a); pm += p * m.length; ow += p * m.length * bandOf(mi.outShareByHeadAge, a); }
      R.moveK = Math.max(0, mi.mobility * pop - ev.otherMovers) / pm; R.outK = mi.outOfSeoulShare * pm / ow;
    }
    const outMul = cal ? 1 : sc.outMigration ?? 1;           // scenarios act after the calibration year
    let movedPersons = 0, outPersons = 0;
    for (const h of hhs) {
      const m = members.get(h), a = headAge(m), p = Math.min(0.9, bandOf(mi.headRate, a) * R.moveK);
      if (r() >= p) continue;
      ev.moves++; movedPersons += m.length;
      const pOut = sc.closed ? 0 : Math.min(0.95, R.outK * bandOf(mi.outShareByHeadAge, a) * outMul);
      if (r() < pOut) { const g = guOf(m[0]); guEv[g].outS += m.length; ev.outM += m.length; outPersons += m.length; for (const i of m) { log(i, 'leftSeoul'); remove(S, i); } continue; }
      const g0 = guOf(m[0]), intra = r() < mi.withinGuShare;
      const g1 = moveHousehold(h, g0, intra ? 0 : 1, r, m); for (const i of m) log(i, 'moved', g1);
      if (g1 === g0) ev.intraGu += m.length; else { ev.interGu += m.length; guEv[g0].outS += m.length; guEv[g1].inS += m.length; }
    }
    // in migrants: count fixed in the calibration year (net = measured), then follows the source pool trend
    if (cal) R.inCount = Math.max(0, outPersons + mi.seoulNet / scale);
    const inTarget = sc.closed ? 0 : R.inCount * Math.pow(1 + mi.sourcePoolTrend, yi) * (sc.inMigration ?? 1);
    let inP = 0;
    while (inP < inTarget) {
      const band = pickW(mi.inMigrantHeadAge.map(t => t[2]), r()), ba = mi.inMigrantHeadAge[band], a = ba[0] + Math.floor(r() * (ba[1] - ba[0] + 1));
      const nh = S.nextHh++, head = newPerson(S), hm = [head]; S.age[head] = a; S.sex[head] = r() < 0.5 ? 0 : 1; S.hh[head] = nh; S.born[head] = year - a; inP++;
      const single = a < 30 ? r() < 0.85 : r() < 0.35;
      if (!single) {
        const sp = newPerson(S); S.age[sp] = Math.max(19, a + (S.sex[head] ? 2 : -2) + Math.round(gauss(r) * 2)); S.sex[sp] = 1 - S.sex[head]; S.hh[sp] = nh; S.born[sp] = year - S.age[sp]; inP++; hm.push(sp);
        S.ms[head] = S.ms[sp] = MS.MARRIED; S.spouse[head] = sp; S.spouse[sp] = head; S.mYear[head] = S.mYear[sp] = year - Math.max(0, Math.min(a, S.age[sp]) - 31);
        const mom = S.sex[head] ? head : sp, kids = a >= 30 && a < 60 ? pickW([0.35, 0.35, 0.25, 0.05], r()) : 0;
        for (let k = 0; k < kids; k++) { const c = newPerson(S); S.age[c] = Math.max(0, Math.min(S.age[mom] - 22, Math.floor(r() * Math.max(1, S.age[mom] - 28)))); S.sex[c] = r() < 0.51 ? 0 : 1; S.hh[c] = nh; S.mom[c] = mom; S.dad[c] = S.spouse[mom]; S.born[c] = year - S.age[c]; S.parity[mom]++; inP++; hm.push(c); }
      }
      const g = pickW(Array.from(GT.cw), r());
      const c = GT.chunks[g][pickIdx(GT.cdfs[g], r())];
      for (const i of hm) { S.home[i] = c; setRole(i, r, true); }
      guEv[g].inS += hm.length;
    }
    ev.inM = inP; ev.movers = movedPersons + ev.otherMovers;

    // 7. aging, school and work
    r = rs(7, year);
    let jobs = 0;
    for (const i of living()) {
      S.age[i] = Math.min(110, S.age[i] + 1);
      setRole(i, r, false);
      if (S.emp[i] && r() < sw.jobChange) jobs++;
    }
    ev.jobChanges = jobs;

    out.years.push(snapshot(year, ev, guEv, tfr));
  }
  out.rates = { fertilityMarried: R.fertM.map(r4), fertilityUnmarried: R.fertU.map(r4), brideHazard: R.marry.map(r4), divorceK: r4(R.divK), moveK: r4(R.moveK), outK: r4(R.outK), inMigrantsPerYearPersons: Math.round(R.inCount * scale) };
  out.lifeTable = life.map((l, s) => ({ sex: s ? 'female' : 'male', A: l.A, B: l.B, c: l.c, fit: l.fit, target: l.target }));
  out.stories = [...lives.values()];
  out.ms = Date.now() - t0;
  out._state = S; out._W = W; out._P = P;
  return out;

  // Places a household (or a person's new household) in a district: 0 = same district, 1 = gravity choice among
  // the other districts. Home chunk is drawn by residential capacity. Returns the destination district.
  function moveHousehold(h, g0, mode, r, mem) {
    let g = g0;
    if (mode === 1) {
      const w = Array.from({ length: G }, (_, k) => k === g0 ? 0 : GT.cw[k] * Math.exp(-Math.hypot(GT.cx[k] - GT.cx[g0], GT.cz[k] - GT.cz[g0]) * 0.5 / mi.distanceDecayKm));
      g = pickW(w, r());
    }
    const c = GT.chunks[g][pickIdx(GT.cdfs[g], r())];
    for (const i of mem) S.home[i] = c;
    return g;
  }

  // Role from age and employment, with persistent employment status (entry and exit flows toward the shape).
  function setRole(i, r, fresh) {
    const a = S.age[i], s = S.sex[i];
    if (a < 10) { S.role[i] = ROLE.CHILD; S.emp[i] = 0; return; }
    if (a < 20) { S.role[i] = ROLE.STUDENT; S.emp[i] = 0; return; }
    if (a === 20 && !fresh && r() < sw.universityEntry) { S.uni[i] = 1; log(i, 'university'); }
    if (fresh && a < 25 && r() < 0.45) S.uni[i] = 1;
    if (S.uni[i] && a >= 20 + sw.universityYears) { S.uni[i] = 0; if (!fresh) log(i, 'graduated'); }
    if (S.uni[i]) { S.role[i] = ROLE.STUDENT; S.emp[i] = 0; return; }
    const p1 = pEmp(a, s), p0 = pEmp(Math.max(15, a - 1), s), was = S.emp[i];
    if (fresh) S.emp[i] = +(r() < p1);
    else if (S.emp[i]) { const exit = Math.max(sw.jobSeparation * (1 - p1), p0 > 0 ? 1 - p1 / p0 : 0); if (r() < exit) S.emp[i] = 0; }
    else { const keep = Math.max(0, 1 - Math.max(sw.jobSeparation * (1 - p1), p0 > 0 ? 1 - p1 / p0 : 0)); const hire = p1 < 1 ? Math.max(0, (p1 - p0 * keep) / (1 - p0)) : 1; if (r() < hire) S.emp[i] = 1; }
    if (S.emp[i]) { if (S.role[i] !== ROLE.WORKER && S.role[i] !== ROLE.SHOPKEEPER && S.role[i] !== ROLE.NIGHT) { const u = r(), ro = inputs.targets.roles; S.role[i] = u < ro.selfEmployedShareOfWorkers ? ROLE.SHOPKEEPER : u < ro.selfEmployedShareOfWorkers + ro.nightShiftShareOfWorkers ? ROLE.NIGHT : ROLE.WORKER; } }
    else S.role[i] = a >= 65 ? ROLE.RETIREE : ROLE.HOMEMAKER;
    if (!fresh && was !== S.emp[i]) log(i, S.emp[i] ? 'job' : a >= 58 ? 'retired' : 'leftJob');
  }

  function snapshot(year, ev, guEv, tfr) {
    const pyr = [new Float64Array(21), new Float64Array(21)], guPop = new Float64Array(G), gu65 = new Float64Array(G), gu014 = new Float64Array(G), guHh = new Map();
    let pop = 0, ageSum = 0, a65 = 0, a014 = 0, a1564 = 0, emp = 0, married = 0, adults = 0, students = 0;
    const hhSize = new Map();
    for (let i = 0; i < S.n; i++) {
      if (!S.alive[i]) continue; pop++; const a = S.age[i], g = W.gu[S.home[i]];
      pyr[S.sex[i]][Math.min(20, Math.floor(a / 5))]++; ageSum += a; guPop[g]++;
      if (a >= 65) { a65++; gu65[g]++; } else if (a < 15) { a014++; gu014[g]++; } else a1564++;
      if (a >= 15 && a < 65 && S.emp[i]) emp++;
      if (a >= 15) { adults++; if (S.ms[i] === MS.MARRIED) married++; }
      if (S.role[i] === ROLE.STUDENT || S.role[i] === ROLE.CHILD) students++;
      hhSize.set(S.hh[i], (hhSize.get(S.hh[i]) || 0) + 1);
      if (!guHh.has(S.hh[i])) guHh.set(S.hh[i], g);
    }
    const hs = new Float64Array(7); for (const v of hhSize.values()) hs[Math.min(6, v)]++;
    const nHh = hhSize.size, guHhN = new Float64Array(G); for (const g of guHh.values()) guHhN[g]++;
    const k = scale, per1k = v => r4(v / pop * 1000);
    return {
      year, pop: Math.round(pop * k), households: Math.round(nHh * k), meanHhSize: r4(pop / nHh), onePersonShare: r4(hs[1] / nHh), hhSizeShare: Array.from(hs.subarray(1), v => r4(v / nHh)),
      births: Math.round(ev.births * k), deaths: Math.round(ev.deaths * k), marriages: Math.round(ev.marriages * k), divorces: Math.round(ev.divorces * k),
      inMigrants: Math.round(ev.inM * k), outMigrants: Math.round(ev.outM * k), netMigration: Math.round((ev.inM - ev.outM) * k), movesWithinSeoul: Math.round((ev.intraGu + ev.interGu) * k), interGuMoves: Math.round(ev.interGu * k), leftParentalHome: Math.round(ev.leaveHome * k), jobChanges: Math.round(ev.jobChanges * k),
      cbr: per1k(ev.births), cdr: per1k(ev.deaths), cmr: per1k(ev.marriages), cdivr: per1k(ev.divorces), mobility: r4(ev.movers / pop), tfr: r4(tfr),
      meanAge: r4(ageSum / pop), share65: r4(a65 / pop), share0to14: r4(a014 / pop), oldAgeDependency: r4(a65 / a1564), employment15to64: r4(emp / a1564), marriedShare15plus: r4(married / adults), studentsAndChildren: Math.round(students * k),
      meanFirstMarriageAge: [r4(ev.firstMAge[0] / Math.max(1, ev.firstM[0])), r4(ev.firstMAge[1] / Math.max(1, ev.firstM[1]))], meanMotherAge: r4(ev.motherAge / Math.max(1, ev.births)), matchFailures: ev.matchFail,
      pyramid: { male: Array.from(pyr[0], v => Math.round(v * k)), female: Array.from(pyr[1], v => Math.round(v * k)) },
      gu: Array.from({ length: G }, (_, g) => ({ pop: Math.round(guPop[g] * k), share65: r4(gu65[g] / Math.max(1, guPop[g])), share0to14: r4(gu014[g] / Math.max(1, guPop[g])), households: Math.round(guHhN[g] * k), births: Math.round(guEv[g].births * k), deaths: Math.round(guEv[g].deaths * k), netMove: Math.round((guEv[g].inS - guEv[g].outS) * k) })),
    };
  }
}

// Daily simulation on a projected population: converts the living state into an engine population (P) so the
// hourly model of engine.mjs (schedules, contacts, presence) can run for a future year, e.g. Seoul in 2045.
export function toEnginePopulation(D, inputs, opt = {}) {
  const S = D._state, W = D._W, seed = opt.seed ?? D.seed;
  const ids = []; for (let i = 0; i < S.n; i++) if (S.alive[i]) ids.push(i);
  ids.sort((a, b) => S.hh[a] - S.hh[b] || S.id[a] - S.id[b]);
  const N = ids.length, P = synthesize(W, inputs, { seed, agents: 1, external: false });
  const BAND_LO = [0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70];
  const band = a => { let b = 0; for (let k = 0; k < BAND_LO.length; k++) if (a >= BAND_LO[k]) b = k; return b; };
  const Q = { seed, N, N0: N, nExt: 0, scale: D.scale, empK: P.empK, A: new Float64Array(W.G).fill(1),
    age: new Uint8Array(N), sex: new Uint8Array(N), band: new Uint8Array(N), role: new Uint8Array(N), ext: new Uint8Array(N), home: new Uint16Array(N), work: new Uint16Array(N).fill(NO_CHUNK), seeds: new Uint32Array(N), hh: new Int32Array(N), team: new Int32Array(N).fill(-1), cls: new Int32Array(N).fill(-1) };
  const hhStart = [0], hhMembers = []; let last = null;
  const r = rngFor(seed, 50);
  ids.forEach((i, k) => {
    Q.age[k] = Math.min(99, S.age[i]); Q.sex[k] = S.sex[i]; Q.band[k] = band(Q.age[k]); Q.role[k] = S.role[i]; Q.home[k] = S.home[i]; Q.seeds[k] = (r() * 4294967296) >>> 0;
    if (last !== null && S.hh[i] !== last) hhStart.push(hhMembers.length);
    last = S.hh[i]; Q.hh[k] = hhStart.length - 1; hhMembers.push(k);
  });
  hhStart.push(hhMembers.length);
  Q.hhStart = Uint32Array.from(hhStart); Q.hhMembers = Uint32Array.from(hhMembers);
  assignDestinations(W, Q, opt); formGroups(W, Q, inputs.targets);
  return Q;
}

export function stripState(D) { const { _state, _W, _P, ...rest } = D; return rest; }

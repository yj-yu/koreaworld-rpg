// 아바타 스타일: 코디 평가(크리틱), 자동 다듬기, 평가를 거친 코디 생성기
// avatar.js가 부른다. 규칙과 문구는 data/avatar-meta.json의 style에 있다.
import { portraitFeatures } from './look.js';
const { THREE } = globalThis.__koopLib;
const { max: Mx, min: Mn, abs: Ma, random: Mrnd, floor: Mf } = Math;

// ---------- 색 도구 ----------
const _c = new THREE.Color(), _h = {};
export const hsl = hex => { _c.set(hex); _c.getHSL(_h); return { h: _h.h * 360, s: _h.s, l: _h.l }; };
const hexOf = (h, s, l) => '#' + _c.setHSL(((h % 360) + 360) % 360 / 360, Mn(1, Mx(0, s)), Mn(1, Mx(0, l))).getHexString();
const hueD = (a, b) => { const d = Ma(a - b) % 360; return d > 180 ? 360 - d : d; };
const vivid = c => c && c.s > .38 && c.l > .18 && c.l < .86;
const ri = n => Mf(Mrnd() * n), pk = a => a[ri(a.length)];

// ---------- 평가 ----------
// ctx: { S (style 메타), part(id)->{outfit,slot,body}, list(body,slot), hairTargets:Set, orig(id)->hex|null, nFace,nBrow,nMouth,nCheek, swatch }
const themeOf = (S, o) => Object.keys(S.themes).find(t => S.themes[t].includes(o)) || 'street';

export function effColors(p, ctx) {
  const o = id => ctx.orig(id), cl = p.colors || {};
  return {
    top: cl.top || o(p.top), bottom: cl.bottom || o(p.legs), shoes: cl.shoes || o(p.feet),
    hair: cl.hair || ctx.origHair?.(p) || null, skin: cl.skin || ctx.defSkin,
  };
}

const neutralFor = (S, l) => l > .55 ? pk(S.neutral.dark) : pk(S.neutral.light);

export function critique(p, ctx) {
  const S = ctx.S, T = S.txt, notes = [], good = [];
  let score = 100;
  const bad = (pen, k, fix) => { score -= pen; notes.push({ pen, msg: T[k], fix }); };
  const out = s => ctx.part(p[s])?.outfit;
  const th = { head: themeOf(S, out('head')), top: themeOf(S, out('top')), legs: themeOf(S, out('legs')), feet: themeOf(S, out('feet')) };
  const topO = out('top');
  // 1) 옷 장르 섞임
  const costume = ['head', 'top', 'legs', 'feet'].filter(s => th[s] === 'costume'), cosOutfits = new Set(costume.map(out));
  const hairHead = ctx.hairTargets.has(p.head);
  if (costume.length && (costume.length < 4 || cosOutfits.size > 1) && !(costume.length === 3 && th.head !== 'costume' && hairHead && cosOutfits.size === 1)) {
    bad(22, 'mixCostume', q => {
      const o = th.top === 'costume' ? topO : [...cosOutfits][0];
      for (const s of ['top', 'legs', 'feet']) { const m = ctx.list(q.body, s).find(x => x.outfit === o); if (m) q[s] = m.id; }
      if (!ctx.hairTargets.has(q.head) || themeOf(S, ctx.part(q.head)?.outfit) === 'costume') { const m = ctx.list(q.body, 'head').find(x => x.outfit === o); if (m) q.head = m.id; }
    });
  } else if (!costume.length) {
    const set = new Set([th.top, th.legs, th.feet]);
    if (set.has('office') && set.size > 1 && !(th.top === 'street' && th.legs === 'office')) bad(8, 'mixOffice', q => {
      const o = ctx.part(q.top)?.outfit;
      for (const s of ['legs', 'feet']) { const m = ctx.list(q.body, s).find(x => x.outfit === o); if (m) q[s] = m.id; }
    });
    if (set.size === 1 && set.has('office')) good.push(T.goodSet);
  } else good.push(T.goodCostume);
  // 2) 색
  const ec = effColors(p, ctx), C = Object.fromEntries(Object.entries(ec).map(([k, v]) => [k, v ? hsl(v) : null]));
  const { top: t, bottom: b, shoes: sh, hair: hr, skin: sk } = C;
  const isCos = costume.length === 4;
  if (!isCos && t && b) {
    const d = hueD(t.h, b.h);
    if (vivid(t) && vivid(b) && d > 35 && d < 140) bad(15, 'clashTB', q => { q.colors = { ...q.colors, bottom: neutralFor(S, t.l) }; });
    else if (Ma(t.l - b.l) < .1 && (d < 25 || (t.s < .18 && b.s < .18) || (t.l > .72 && b.l > .72))) bad(8, 'blob', q => { q.colors = { ...q.colors, bottom: hexOf(b.h, b.s * .9, t.l > .5 ? Mx(.12, t.l - .38) : Mn(.88, t.l + .38)) }; });
    else if (vivid(t) && vivid(b) && d >= 150) good.push(T.goodComp);
    else if (d < 30 && Ma(t.l - b.l) > .15) good.push(T.goodTone);
    else if (!vivid(t) && !vivid(b)) good.push(T.goodCalm);
  }
  if (!isCos && sh && vivid(sh) && t && b && !(vivid(t) && hueD(sh.h, t.h) < 35) && !(vivid(b) && hueD(sh.h, b.h) < 35)) {
    bad(7, 'shoesOff', q => { q.colors = { ...q.colors, shoes: b && b.l < .4 ? '#f2f2f2' : '#1d1d1d' }; });
  }
  if (hr && sk && Ma(hr.l - sk.l) < .13) bad(9, 'hairSkin', q => { q.colors = { ...q.colors, hair: sk.l > .45 ? hexOf(hr.h, Mn(.6, hr.s), Mx(.1, sk.l - .42)) : hexOf(hr.h, hr.s, Mn(.85, sk.l + .4)) }; });
  // 강한 색 개수
  const acc = p.acc || {}, accC = Object.entries(acc).filter(([, v]) => v?.[0]).map(([k, v]) => [k, hsl(v[1])]);
  const strong = [];
  for (const c of [t, b, sh, ...accC.map(x => x[1])]) if (vivid(c) && !strong.some(h => hueD(h, c.h) < 40)) strong.push(c.h);
  if (!isCos && strong.length >= 3) bad(10, 'tooVivid', q => {
    const n = { ...q.acc };
    for (const [k, v] of Object.entries(n)) if (v?.[0] && vivid(hsl(v[1]))) n[k] = [v[0], t ? (vivid(t) ? neutralFor(S, .3) : ec.top) : '#2b2f36'];
    q.acc = n; if (sh && vivid(sh)) q.colors = { ...q.colors, shoes: '#f2f2f2' };
  });
  if (Ma(p.ht | 0) === 2 && Ma(p.hs | 0) === 2 && Math.sign(p.ht) !== Math.sign(p.hs)) bad(5, 'shape', q => { q.hs = Math.sign(q.hs); });
  // 3) 얼굴
  if (!p.mouth) bad(6, 'noMouth', q => { q.mouth = 1; });
  if (sk && sk.l < .38 && S.thinEyes.includes(p.face)) bad(5, 'darkEyes', q => { q.face = 2; });
  // 4) 소품
  const nAcc = accC.length;
  if (nAcc > 3) bad(10, 'tooMany', q => { const n = { ...q.acc }; for (const k of ['back', 'ear', 'mask']) if (Object.values(n).filter(v => v?.[0]).length > 3 && n[k]?.[0]) n[k] = null; q.acc = n; });
  if (acc.hat?.[0] && S.headwear.includes(p.head)) bad(14, 'hatOnHat', q => { q.acc = { ...q.acc, hat: null }; });
  if (acc.glasses?.[0] === 'sun' && acc.mask?.[0]) bad(9, 'hidden', q => { q.acc = { ...q.acc, mask: null }; });
  if (isCos && nAcc) bad(6, 'accCostume', q => { q.acc = {}; });
  for (const [k, c] of accC) if (vivid(c) && !(t && hueD(c.h, t.h) < 35) && !(b && hueD(c.h, b.h) < 35) && !(hr && hueD(c.h, hr.h) < 30) && strong.length < 3) {
    bad(4, 'accOff', q => { q.acc = { ...q.acc, [k]: [q.acc[k][0], ec.top && vivid(t) ? ec.top : neutralFor(S, .3)] }; }); break;
  }
  if (nAcc >= 1 && nAcc <= 2 && !notes.some(n => n.msg === T.accOff)) good.push(T.goodAcc);
  score = Mx(0, Mn(100, score));
  const grade = S.grades.find(([min]) => score >= min) || S.grades[S.grades.length - 1];
  return { score, grade: grade[1], notes: notes.sort((a, b) => b.pen - a.pen), good: [...new Set(good)].slice(0, 2) };
}

// 평가가 짚은 문제를 순서대로 고친다. 고친 내용 문구 목록을 돌려준다.
export function improve(p, ctx, norm, max = 10) {
  let q = norm(structuredClone(p)); const done = [];
  for (let i = 0; i < max; i++) {
    const r = critique(q, ctx), n = r.notes.find(x => x.fix);
    if (!n) break;
    const nx = structuredClone(q); n.fix(nx); const nn = norm(nx);
    if (critique(nn, ctx).score <= r.score) break;
    q = nn; done.push(n.msg);
  }
  return { p: q, fixed: done };
}

// ---------- 생성 ----------
// 장르와 배색 규칙으로 후보를 여러 개 만들고, 평가해서 가장 좋은 것을 고른 뒤 다듬는다.
function palette(S, vibe) {
  const h = ri(360);
  switch (vibe) {
    case 'mono': { const l = .14 + Mrnd() * .12; return { top: hexOf(h, .08, l + .1), bottom: hexOf(h, .06, l), shoes: pk(['#f2f2f2', '#1d1d1d']), acc: hexOf(h, .05, .2) }; }
    case 'pastel': return { top: hexOf(h, .55, .84), bottom: hexOf(h + pk([0, 180, 30]), .4, .78), shoes: '#fff6e0', acc: hexOf(h + 15, .45, .8) };
    case 'point': { const n = pk(S.neutral.dark.concat(S.neutral.light)), nl = hsl(n).l; return { top: hexOf(h, .65, .5), bottom: n, shoes: nl < .4 ? '#f2f2f2' : '#1d1d1d', acc: hexOf(h, .6, .45) }; }
    case 'tone': return { top: hexOf(h, .35, .62), bottom: hexOf(h, .35, .28), shoes: hexOf(h, .2, .2), acc: hexOf(h, .3, .45) };
    case 'comp': return { top: hexOf(h, .55, .55), bottom: hexOf(h + 180, .45, .32), shoes: '#f2f2f2', acc: hexOf(h, .5, .5) };
    default: return { top: hexOf(h, .3, .4), bottom: hexOf(h + 30, .25, .3), shoes: hexOf(h + 20, .35, .3), acc: hexOf(h + 30, .35, .35) };
  }
}

// 자유 후보: 예전 무작위처럼 아무 부품, 아무 색. 평가가 걸러 내고 다듬는 몫이 된다
function freeCand(ctx, body) {
  const S = ctx.S, p = { body, colors: {}, acc: {} };
  for (const s of ['head', 'top', 'legs', 'feet']) p[s] = pk(ctx.list(body, s))?.id;
  for (const k of ['top', 'bottom', 'shoes', 'skin']) if (Mrnd() < .7) p.colors[k] = pk(ctx.swatch[k]);
  p.colors.hair = pk(ctx.swatch.hair);
  if (ctx.hairTargets.has(p.head) && Mrnd() < .6) p.hair = pk(ctx.hairStyles)?.[0] || null;
  for (const k of Object.keys(S.acc)) if (Mrnd() < .35) p.acc[k] = [pk(S.acc[k].items)[0], pk(S.accSwatch)];
  p.face = ri(ctx.nFace); p.brow = ri(ctx.nBrow); p.mouth = ri(ctx.nMouth); p.cheek = ri(ctx.nCheek); p.ht = ri(5) - 2; p.hs = ri(5) - 2;
  return p;
}

function candidate(ctx, opt) {
  const S = ctx.S, body = opt.body || pk(['m', 'f']), r = Mrnd();
  if (!opt.vibe && !opt.theme && Mrnd() < .5) return freeCand(ctx, body);
  const theme = opt.theme || (r < .55 ? 'street' : r < .75 ? 'office' : r < .88 ? 'work' : 'costume');
  const outs = o => ctx.list(body, 'top').map(x => x.outfit).filter(x => themeOf(S, x) === o && (!ctx.locked || !ctx.locked(x)));
  const pool = outs(theme).length ? outs(theme) : outs('street');
  const main = pk(pool), p = { body, colors: {}, acc: {} };
  for (const s of ['top', 'legs', 'feet', 'head']) {
    const same = ctx.list(body, s).find(x => x.outfit === main);
    const alt = ctx.list(body, s).filter(x => themeOf(S, x.outfit) === theme && (!ctx.locked || !ctx.locked(x.outfit)));
    p[s] = (theme === 'costume' || Mrnd() < .6 || !alt.length ? same : pk(alt))?.id || same?.id;
  }
  if (theme !== 'costume' && Mrnd() < .7) {
    const hs = ctx.list(body, 'head').filter(x => ctx.hairTargets.has(x.id) && themeOf(S, x.outfit) !== 'costume');
    if (hs.length) p.head = pk(hs).id;
    if (ctx.hairTargets.has(p.head) && Mrnd() < .6) p.hair = pk(ctx.hairStyles.filter(h => h[0].startsWith(body + '-') || Mrnd() < .3))?.[0] || null;
  }
  if (theme !== 'costume') {
    const pal = palette(S, opt.vibe || pk(S.vibes));
    p.colors = { top: pal.top, bottom: pal.bottom, shoes: pal.shoes };
    const nA = pk([0, 1, 1, 2, 2, 3]), slots = Object.keys(S.acc).sort(() => Mrnd() - .5).slice(0, nA);
    for (const k of slots) { const it = pk(S.acc[k].items); p.acc[k] = [it[0], Mrnd() < .5 ? pal.acc : it[2]]; }
  }
  p.colors.skin = pk(ctx.swatch.skin);
  p.colors.hair = Mrnd() < .7 ? pk(S.hairNatural) : pk(ctx.swatch.hair);
  Object.assign(p, portraitFeatures(Mrnd));
  p.ht = pk([-1, 0, 0, 1]); p.hs = pk([-1, 0, 0, 0]);
  return p;
}

export function generate(ctx, norm, opt = {}) {
  const n = opt.n || 12; let best = null, bs = -1, sum = 0;
  for (let i = 0; i < n; i++) { const c = norm(candidate(ctx, opt)), s = critique(c, ctx).score; sum += s; if (s > bs) { bs = s; best = c; } }
  const im = improve(best, ctx, norm), fin = critique(im.p, ctx);
  return { p: im.p, n, avg: Math.round(sum / n), best: bs, final: fin.score, fixed: im.fixed };
}

// 옷만 갈아입는다. 얼굴, 머리, 체형, 안경 등은 플레이어가 고른 그대로 둔다.
export function seoulLooks(body) {
  const make = (name, outfit, top, bottom, shoes) => {
    const id = body + '-' + outfit;
    return { name, parts: { top: id + '-top', legs: id + '-legs', feet: id + '-feet' }, colors: { top, bottom, shoes } };
  };
  return [
    make('한강 산책', body === 'm' ? 'casualhoodie' : 'casual', '#81bbae', '#304359', '#f4efe4'),
    make('성수 나들이', body === 'm' ? 'casual2' : 'formal', '#ebc69d', '#845342', '#473633'),
    make('여의도 출근', 'suit', '#475878', '#262f44', '#161b26'),
    make('홍대의 밤', 'punk', '#b0445d', '#2a2436', '#c2b8da'),
  ];
}

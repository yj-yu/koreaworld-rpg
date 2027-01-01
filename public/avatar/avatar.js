// 플레이어의 겉모습: 프로필(고르기, 저장, 함께하기 토큰), 꾸미기 화면, 신분증 사진. 몸은 public/people/player.js가 만들고 움직인다
// 번들 밖 모듈(src/lazy-entry.js가 extMod('avatar')로 부름). 쓰는 번들 함수와 three는 __koopLib로 받는다. CSS는 src/avatar/avatar.css(번들)
const { THREE, mkEl, ldJ, svJ, getSh } = globalThis.__koopLib;
import { critique, improve, generate, seoulLooks } from './avatar-style.js';
import { createMotion } from './avatar-motion.js';
import { collection, trimFor, collectionToken, readCollectionToken } from './collection.js';
import * as LK from './look.js';
import { wanted, canDraw, onGiveUp, onAgain, calm, reason, giveUp, trouble } from '../people/switch.js';

let AM, amP, SKEY, PKEY, MPATH, PARTS, COLORS, AVC;
const { max: Mx, min: Mn, hypot: Mh, floor: Mf, round: Mr, sin: Ms, cos: Mc, PI } = Math;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), D = globalThis.document;

// A world-space float32 bone texture loses centimetres near Rason. Keep
// world matrices for the CPU (eyes, grip, raycasts) and move the palette
// origin to the first joint before the renderer rounds each translation.
let poseOffset;
function uploadPose() {
  const origin = this.bones[0].matrixWorld.elements, out = poseOffset ||= M4();
  for (let i = 0; i < this.bones.length; i++) {
    const a = out.multiplyMatrices(this.bones[i].matrixWorld, this.boneInverses[i]).elements;
    a[12] -= origin[12]; a[13] -= origin[13]; a[14] -= origin[14];
    out.toArray(this.boneMatrices, 16 * i);
  }
  if (this.boneTexture) this.boneTexture.needsUpdate = true;
}
// Cancel that shift in the inverse bind matrix for both colour and shadow.
// Meshes sharing a palette can have different parents. Use each mesh's
// linear inverse, and leave its translation small even when it is turned.
function drawPose() {
  const b = this.bindMatrixInverse.elements, o = this.skeleton.bones[0].matrixWorld.elements, m = this.matrixWorld.elements;
  const x = o[12] - m[12], y = o[13] - m[13], z = o[14] - m[14];
  b[12] = b[0] * x + b[4] * y + b[8] * z;
  b[13] = b[1] * x + b[5] * y + b[9] * z;
  b[14] = b[2] * x + b[6] * y + b[10] * z;
}
function endPose() { this.bindMatrixInverse.copy(this.matrixWorld).invert(); }
export function localSkin(m) {
  if (!m.isSkinnedMesh || m.bindMode !== 'attached' || !m.skeleton.bones.length) return;
  m.skeleton.update = uploadPose;
  m.onBeforeRender = m.onBeforeShadow = drawPose;
  m.onAfterRender = m.onAfterShadow = endPose;
}

// Stable profile ids. A cut borrows its source mesh without registering
// another part, so existing saved part indices and network tokens stay valid.
export const hairCuts = [
  ['m-crop', '텍스처 크롭', 'm-casualhoodie-head'],
  ['m-volume', '볼륨 가르마', 'm-suit-head'],
  ['m-wolf', '울프컷', 'm-suit-head'],
  ['f-lowpony', '로우 포니', 'm-casual2-head'],
  ['f-curl', 'C컬 단발', 'f-casual-head'],
  ['f-layer', '레이어드 롱', 'f-casual-head'],
];
const sources = new Map(hairCuts.map(([id, , source]) => [id, source]));
const hairSource = id => sources.get(id) || id;

let UI = { slotLabel: {}, colorLabel: {}, swatch: {}, lockLegs: new Set(), hairTargets: new Set(), hairStyles: [], faces: [], brows: [], mouths: [], cheeks: [], eyeCfg: {} };
// IDs 0..15 are saved in old profiles and the 16-character multiplayer token.
// Colour-only variants remain readable, but are now swatches on a single eye shape.
const irisAliases = [11, 12, 13];
// Stable tile order of the wardrobe sheets (scripts/people/thumbs.mjs). Legacy colour-only ids use the original shape.
export const eyeChoices = [1,16,17,18,19,20,21,8,9,10,2,3,4,5,6,7,14,15,0];
const eyeForms = [
  ['아몬드 눈', { w: .265, h: .167, r: .132, taper: .68 }],
  ['여우 눈', { w: .255, h: .134, r: .1, tilt: .36, taper: .45, lash: 1 }],
  ['사슴 눈', { w: .228, h: .255, r: .203, tilt: -.25, lash: 1, shine: .73 }],
  ['나른한 눈', { w: .24, h: .111, r: .083, tilt: -.12, lower: 1 }],
  ['둥근 눈', { w: .245, h: .245, r: .146, lower: 1, shine: .6 }],
  ['쌍꺼풀', { w: .238, h: .172, r: .139, crease: 1, taper: .25 }],
];
const eyeSettings = p => {
  const step = n => Number.isInteger(n) ? Mn(2, Mx(-2, n)) : 0;
  return { eyeSize: step(p.eyeSize), eyeGap: step(p.eyeGap), eyeTilt: step(p.eyeTilt), irisSize: step(p.irisSize),
    irisColor: typeof p.irisColor === 'string' && /^#[0-9a-f]{6}$/i.test(p.irisColor) ? p.irisColor.toLowerCase() : null };
};
export const setAvatarUi = u => {
  if (!u) return;
  UI = { ...UI, ...u, lockLegs: new Set(u.lockLegs || []), hairTargets: new Set(u.hairTargets || []) };
  if (u.faces?.length === 16 && u.eyeCfg?.[1]) {
    UI.faces = u.faces.concat(eyeForms.map(([name]) => name));
    UI.eyeCfg = { ...u.eyeCfg };
    eyeForms.forEach(([, cfg], i) => { UI.eyeCfg[16 + i] = { iris: u.eyeCfg[1].iris, ...cfg }; });
  }
};

// 피부색을 따로 고르지 않았을 때 쓰는 밝은 복숭아빛 기본 피부 (원본 Quaternius 황갈색보다 밝고, 툰 명암에서도 귤빛으로 뜨지 않게)
const DEF_SKIN = '#f7d3bd';

export const loadAvatarMeta = () => (amP ||= fetch('data/avatar-meta.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => {
  AM = d; [SKEY, PKEY, , MPATH] = d.keys; ({ parts: PARTS, colors: COLORS } = d);
  AVC = getSh().ui.av.c;
  return d;
}));

const LOOKS = 'seoulworld.avatar.looks.v1';

export function createAvatarManager({ st, camera, coll, skins, getPerson, setSkinMode, setMode, assetUrl, onToast }) {
  const bodies = new Map(), parts = new Map(), presets = new Map(), order = [];
  let tab = 'look', genOpt = { vibe: '', theme: '' }, genMsg = null, critMsg = null, realMsg = null;
  let prof = null, status = AVC[25], readyP = null, waveT = 0, worn = 0;
  let wOpen = false, draft = null, before = null, camR = null, prevSk = 'suit', panelEl = null, bodyEl = null, topBtn = null;
  const resA = p => (assetUrl ? assetUrl(p) : p);

  const listFor = (b, s) => order.map(id => parts.get(id)).filter(p => p.body === b && p.slot === s);
  const firstPre = b => [...presets.values()].find(p => !b || p.body === b);
  const hasHair = id => (sources.has(id) || UI.hairStyles.some(h => h[0] === id)) && parts.has(hairSource(id));
  const hairOptions = () => [...UI.hairStyles, ...hairCuts].filter(h => parts.has(hairSource(h[0])));

  function normalize(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    let base = presets.get(raw.outfit) || presets.get(raw.preset) || null;
    const body = bodies.has(raw.body) ? raw.body : base?.body || firstPre()?.body || [...bodies.keys()][0] || 'm';
    if (!base || base.body !== body) base = firstPre(body) || {};
    const out = { version: 2, body, preset: presets.has(raw.preset) ? raw.preset : base.id || null, colors: {} };
    for (const s of PARTS) {
      const w = parts.get(raw[s]), fb = parts.get(base[s]);
      out[s] = w?.body === body && w.slot === s ? w.id : fb?.body === body && fb.slot === s ? fb.id : listFor(body, s)[0]?.id;
    }
    const trim = trimFor(out.top, raw.trim);
    if (trim) out.trim = trim;
    if (raw.sleeve === true) out.sleeve = true; // 반팔 윗옷 위에 긴소매(겨울 거리 시민, npc가 정한다). 꾸미기 화면에는 없다
    const lo = parts.get(out.legs)?.outfit;
    if (UI.lockLegs.has(body + '-' + lo) && parts.get(out.feet)?.outfit !== lo) { const mf = listFor(body, AVC[34]).find(p => p.outfit === lo); if (mf) out.feet = mf.id; }
    out.hair = typeof raw.hair === 'string' && hasHair(raw.hair) && UI.hairTargets.has(out.head) ? raw.hair : null;
    const cl = (v, a, d) => Number.isInteger(v) && v >= 0 && v < a.length ? v : d;
    Object.assign(out, eyeSettings(raw));
    out.face = cl(raw.face, UI.faces, 1); out.brow = cl(raw.brow, UI.brows, 0); out.mouth = cl(raw.mouth, UI.mouths, 1); out.cheek = cl(raw.cheek, UI.cheeks, 1);
    const SA = AM.style.acc, hx = x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x);
    out.acc = {};
    for (const [k, v] of Object.entries(raw.acc || {})) if (Object.hasOwn(SA, k) && Array.isArray(v) && SA[k].items.some(it => it[0] === v[0])) out.acc[k] = [v[0], hx(v[1]) ? v[1].toLowerCase() : SA[k].items.find(it => it[0] === v[0])[2]];
    const ci = v => Number.isInteger(v) && v >= -2 && v <= 2 ? v : 0; out.ht = ci(raw.ht); out.hs = ci(raw.hs); out.bw = ci(raw.bw); out.bd = Number.isInteger(raw.bd) && raw.bd >= 0 && raw.bd <= 4 ? raw.bd : 0;
    if (Number.isFinite(raw.heightM) && raw.heightM >= .8 && raw.heightM <= 2.3) {
      out.heightM = raw.heightM;
      out.ht = Mx(-2, Mn(2, Mr((LK.heightScale(out) - 1) / .04)));
    }
    out.fs = Number.isInteger(raw.fs) && raw.fs >= 0 && raw.fs < AM.style.faceShape.length ? raw.fs : 1; out.ns = Number.isInteger(raw.ns) && raw.ns >= 0 && raw.ns < AM.style.noseShape.length ? raw.ns : 1;
    for (const k of COLORS) { const x = raw.colors?.[k] ?? (raw.version !== 2 && raw.preset && base.id === raw.preset ? base.colors?.[k] : null); if (typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)) out.colors[k] = x.toLowerCase(); }
    return out;
  }

  // 코디,부품 이름은 [한국어, 영어] 쌍: 영어 화면에선 영어를 쓴다 (로마자로 바뀌어 'Jeongjang A'가 되던 문제)
  const lbl = p => p.label?.[globalThis.__i18n?.on ? 1 : 0] || p.label?.[0] || p.id;

  // 색을 고르지 않은 옷과 머리의 원래 색 (평가용). 옷 목록은 public/people/wardrobe.js에 있다
  let own = null;
  import('../people/wardrobe.js').then(({ TOPS, LEGS, FEET, HEADS }) => {
    own = id => { const i = id.lastIndexOf('-'), k = id.slice(0, i), slot = id.slice(i + 1); return slot === 'top' ? TOPS[k]?.own : slot === 'legs' ? LEGS[k]?.[1] : slot === 'feet' ? FEET[k]?.[1] : HEADS[id]?.[1]; };
  }).catch(e => console.warn('[avatar]', e));

  // 몸은 public/people/player.js가 만든다. 프로필은 바로 바뀌고, 옷을 받는 동안에는 입고 있던 몸이 남는다. 첫 몸이 오기 전에는 아무도 보이지 않는다
  let standing = false; // 몸이 화면에 한 번이라도 섰는가 (로딩 화면이 기다린다)
  let player = null, playerP = null, wornP = null, fitP = null, fit = null, clip = null;
  function wearReal() {
    // Profiles may change while people are offline. Keep the latest look and
    // wait for onAgain instead of caching a rejected stage until the next retry.
    if (!prof || !canDraw()) return;
    const mine = playerP ||= import('../people/player.js').then(async m => {
      if (playerP !== mine) return;
      const next = await m.createPlayer(skins.casual, localSkin);
      if (playerP !== mine) { next.dispose(); return; }
      return player = next;
    });
    const body = wornP = mine.then(x => {
      if (wornP === body) return x.wear(prof);
    }).then(() => {
      if (wornP === body) standing = true;
    }, e => {
      // A late response from a discarded body must not hide its replacement.
      if (wornP === body) giveUp('player', e);
    });
  }
  const offs = [onGiveUp(() => { player?.dispose(); player = playerP = wornP = fitP = fit = null; }), onAgain(wearReal)];
  function wear(p) {
    // 시작할 때 서 있던 간단한 대역은 치운다
    if (!prof) for (const c of skins.casual?.children || []) if (c.name !== AVC[22]) c.visible = false;
    prof = p; worn++; status = 'ready'; wearReal();
  }

  let firstLook = null, fails = 0, retryT = 0;
  const ensureReady = () => (readyP ||= (async () => {
    status = 'loading';
    const res = await fetch(resA(MPATH)); if (!res.ok) throw Error(res.status);
    const m = await res.json();
    for (const [id, b] of Object.entries(m.bodies || {})) bodies.set(id, { id, ...b });
    for (const p of m.parts || []) if (p.id && PARTS.includes(p.slot)) { if (!parts.has(p.id)) order.push(p.id); parts.set(p.id, p); }
    for (const p of m.presets || []) if (p.id) presets.set(p.id, p);
    // 시작할 시민이 정해졌다면 그 사람으로, 아니면 저장된 내 코디나 철에 맞는 기본 코디로
    const month = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1, first = collection[month >= 5 && month <= 9 ? 2 : 0], look = firstLook;
    if (look) look.worn = true;
    wear(normalize(look?.raw || ldJ(SKEY) || first)); firstLook = null; fails = 0; return true;
  })().catch(e => {
    readyP = null; status = 'error'; console.warn(e);
    // 휴대폰 데이터망에서 목록 파일이 끊겨도 간격을 늘려 가며 다시 받는다
    clearTimeout(retryT); if (fails < 8) retryT = setTimeout(() => { if (!prof) ensureReady(); }, 1500 * 2 ** Mn(5, fails++));
    return false;
  }));
  // The part list and the module of the body, for apply() later. Nothing is built or worn (npc-spawn.js, behind the start screen).
  const preload = () => Promise.all([fetch(resA(MPATH)).then(r => r.arrayBuffer()), wanted() && import('../people/player.js')]);


  function saveProfile(profile) {
    const saved = globalThis.__game?.npc?.saveNamedLook?.(profile);
    if (saved === false) return false;
    if (saved == null) svJ(SKEY, profile);
    svJ(PKEY, 'avatar');
    return true;
  }
  async function apply(raw, persist = true) {
    const look = !prof && raw && !persist ? firstLook = { raw } : null;
    if (!await ensureReady()) return false;
    if (!look) wear(normalize(raw)); else if (!look.worn) return false; // 받는 동안 다른 사람을 골랐다
    if (wOpen) { draft = normalize(prof); renderWardrobe(); }
    return persist ? saveProfile(prof) : true;
  }

  const c3 = h => h ? h.slice(1).match(/../g).map(x => (parseInt(x, 16) >> 4).toString(16)).join('') : 'zzz';
  const encode = (p = prof) => !p || !order.length ? [] : ['a' + p.body + PARTS.map(s => Mx(0, order.indexOf(p[s])).toString(36).padStart(2, '0')).join('') + c3(p.colors?.top) + c3(p.colors?.hair), 'aw' + (p.face | 0).toString(36) + c3(p.colors?.bottom) + c3(p.colors?.skin) + c3(p.colors?.shoes)];

  // 함께하기 외형 토큰: 서버가 look을 [a-z0-9]{2,16} 세 개까지만 받아서(자리 칸, 모드가 둘을 쓴다) 한 토큰 16자에 담는다.
  // v + 몸(남녀 x 몸집) + 머리, 상의, 하의, 신발 (부위별 순번) + 피부, 머리색, 상의색, 하의색 (2자씩, RGB 10x10x12 단계, zz는 기본색) + 얼굴 + 안경 x 수염
  const B36 = '0123456789abcdefghijklmnopqrstuvwxyz', GL = [null, 'square', 'round'];
  const slotIds = s => order.filter(id => parts.get(id)?.slot === s);
  const cq = h => { if (!/^#[0-9a-f]{6}$/i.test(h || '')) return 'zz'; const n = parseInt(h.slice(1), 16), v = ((Mr((n >> 16 & 255) / 255 * 9) * 10 + Mr((n >> 8 & 255) / 255 * 9)) * 12 + Mr((n & 255) / 255 * 11)); return B36[v / 36 | 0] + B36[v % 36]; };
  const dq = t => { const v = B36.indexOf(t[0]) * 36 + B36.indexOf(t[1]); if (v >= 1200 || v < 0) return undefined; const b = v % 12, rg = v / 12 | 0, f = (x, k) => Mr(x / k * 255).toString(16).padStart(2, '0'); return '#' + f(rg / 10 | 0, 9) + f(rg % 10, 9) + f(b, 11); };
  function tok(p = prof) {
    if (!p || !order.length) return '';
    const g = Mx(0, GL.indexOf(p.acc?.glasses?.[0] || null)), bd = Mn(4, Mx(0, p.bd | 0));
    return 'v' + B36[(p.body === 'f' ? 5 : 0) + Mn(4, Mx(0, (p.bw | 0) + 2))] + PARTS.map(s => B36[Mn(35, Mx(0, slotIds(s).indexOf(p[s])))]).join('') + ['skin', 'hair', 'top', 'bottom'].map(k => cq(p.colors?.[k])).join('') + B36[Mn(35, Mx(0, p.face | 0))] + B36[g * 5 + bd];
  }
  // Publish runs every frame. Repack only after wear replaces the profile.
  let sentProfile, sentToken;
  function onlineToken() {
    if (!prof) return '';
    if (prof !== sentProfile) {
      sentToken = collectionToken(prof, cq) || tok(prof);
      sentProfile = prof;
    }
    return sentToken;
  }
  function untok(t) {
    if (typeof t !== 'string') return null;
    if (t[0] === 'w' && order.length) return readCollectionToken(t, dq);
    if (!/^v[0-9a-z]{15}$/.test(t || '') || !order.length) return null;
    const i = k => B36.indexOf(t[k]), bb = i(1), p = { body: bb >= 5 ? 'f' : 'm', bw: bb % 5 - 2, colors: {}, acc: {} };
    PARTS.forEach((s, k) => { const L = slotIds(s); p[s] = L[i(2 + k)] ?? L[0]; });
    ['skin', 'hair', 'top', 'bottom'].forEach((k, j) => { const c = dq(t.slice(6 + j * 2, 8 + j * 2)); if (c) p.colors[k] = c; });   // zz: 고르지 않은 색(기본색)
    p.face = i(14); const gb = i(15), gl = GL[gb / 5 | 0]; p.bd = gb % 5; if (gl) p.acc.glasses = [gl, '#1d1d1d'];
    return p;
  }

  function ensureUI() {
    const tb = D.getElementById('top-extra') || D.getElementById(AVC[18]), AU = AM.ui;
    if (tb && !D.getElementById(AVC[11])) {
      topBtn = mkEl('button', { id: AVC[11], textContent: AU.btn, title: AU.title, onclick: () => { toggleWardrobe(); topBtn.blur(); } });
      tb.insertBefore(topBtn, tb.children[1] || null);
    }
    if (!D.getElementById('avatar-style-css')) mkEl('link', { id: 'avatar-style-css', rel: 'stylesheet', href: new URL('avatar-style.css', import.meta.url).href }, D.head);
    if (!panelEl) {
      panelEl = mkEl('div', { id: AVC[7], className: 'glass', innerHTML: AU.panelHtml }, D.body);
      const $ = s => panelEl.querySelector(s); bodyEl = $(AVC[17]);
      $(AVC[12]).onclick = () => toggleWardrobe(false); $(AVC[13]).onclick = () => closeW(false); // 닫기는 지금 모습을 지키고, 취소만 되돌린다
      $(AVC[14]).onclick = () => { waveT = 1.6; };
      $(AVC[15]).onclick = () => runGen();
      $(AVC[16]).onclick = async () => { if (draft && await apply(draft, true)) { waveT = 1.6; closeW(true); onToast?.(AU.saved); } };
    }
  }

  const sCtx = () => ({
    S: AM.style, part: id => parts.get(id), list: listFor, hairTargets: UI.hairTargets, hairStyles: hairOptions(),
    orig: id => own?.(id) || null, origHair: p => own?.(sources.has(p.hair) ? p.head : p.hair || p.head) || null, defSkin: DEF_SKIN, swatch: UI.swatch,
    nFace: UI.faces.length, nBrow: UI.brows.length, nMouth: UI.mouths.length, nCheek: UI.cheeks.length,
  });
  const fill = (t, ...a) => a.reduce((s, v, i) => s.replace('{' + i + '}', v), t);
  // Keep only compact profiles in the edit history, never models or materials.
  const past = [], future = [];
  function remember() {
    if (draft) past.push(draft);
    if (past.length > 32) past.shift();
    future.length = 0;
  }
  function recall(from, to) {
    if (!draft || !from.length) return;
    to.push(draft);
    draft = from.pop();
    genMsg = realMsg = critMsg = null;
    wear(draft);
    renderWardrobe();
  }
  function runGen() {
    if (!draft || !wOpen) return;
    remember();
    const r = generate(sCtx(), normalize, { vibe: genOpt.vibe, theme: genOpt.theme }), T = AM.style.txt;
    genMsg = { line: fill(T.genRes, r.n, r.avg, r.best, r.final), fixed: r.fixed }; critMsg = null;
    draft = r.p; tab = 'look'; wear(draft); renderWardrobe();
  }

  function renderWardrobe() {
    if (!bodyEl || !draft) return;
    // Restore the edited row after rebuilding, including its horizontal position.
    const rows = () => [...bodyEl.querySelectorAll('.aw-chips,.aw-sw,.aw-looks,.aw-gallery')];
    const same = bodyEl.dataset.tab === tab && !!bodyEl.firstElementChild;
    const top = same ? bodyEl.scrollTop : 0;
    const left = same ? rows().map(r => r.scrollLeft) : [];
    const buttons = () => [...bodyEl.querySelectorAll('button,input')];
    const focus = same ? buttons().indexOf(D.activeElement) : -1;
    const expanded = same && !bodyEl.querySelector('.aw-crit')?.hidden;
    bodyEl.dataset.tab = tab;
    bodyEl.replaceChildren();
    const AU = AM.ui, S = AM.style, T = S.txt, dc = draft.colors, mk = (t, c, tx, p = bodyEl) => mkEl(t, { ...(c && { className: c }), ...(tx != null && { textContent: tx }) }, p);
    const btn = (c, tx, p, on, fn) => { const b = mk('button', c, tx, p); b.type = 'button'; if (on != null) b.setAttribute(AVC[20], String(on)); b.onclick = fn; return b; };
    const setD = nx => {
      const value = normalize(nx);
      if (JSON.stringify(value) === JSON.stringify(draft)) return;
      remember(); draft = value; critMsg = null;
      wear(draft); renderWardrobe();
    };
    const sec = (l, p = bodyEl) => { const r = mk('div', 'aw-sec', null, p); mk('b', '', l, r); return mk('div', AVC[1], null, r); };
    const chips = (l, opts, cur, fn) => { const c = sec(l); for (const [v, tx] of opts) btn(AVC[2], tx, c, cur === v, () => fn(v)); return c; };
    const swRow = (l, cur, list, fn, orig) => {
      const r = mk('div', AVC[0]); mk('b', '', l, r); const sw = mk('div', AVC[5], null, r);
      const swatch = (cls, name, hex) => {
        const b = btn(cls, '', sw, hex ? cur?.toLowerCase() === hex.toLowerCase() : !cur, () => fn(hex));
        b.title = name; b.setAttribute('aria-label', name);
        if (hex) b.style.backgroundColor = hex;
      };
      if (orig) swatch(AVC[6], AU.origColor, null);
      const pc = mkEl('input', { type: 'color', value: cur || AVC[31], onchange: () => fn(pc.value.toLowerCase()) }, sw);
      pc.setAttribute('aria-label', l);
      for (const hex of list) swatch('', l + ' ' + hex, hex);
      pc.classList.toggle('aw-custom', !!cur && !sw.querySelector('[aria-pressed="true"]'));
    };
    const setC = (k, v) => { const c = { ...dc }; if (v) c[k] = v; else delete c[k]; setD({ ...draft, colors: c }); };
    // 평가 상자
    const cr = critique(draft, sCtx()), cb = mk('div', 'aw-crit');
    const header = panelEl.querySelector('.aw-hdr');
    let score = header.querySelector('.aw-summary');
    if (!score) {
      score = btn('aw-summary', '', header, null, null);
      header.insertBefore(score, header.querySelector('button'));
      score.setAttribute('aria-controls', 'aw-review');
      for (const [glyph, label, from, to] of [['↶','실행 취소',past,future], ['↷','다시 실행',future,past]]) {
        const b = btn('aw-history', glyph, header, null, () => recall(from, to));
        b.setAttribute('aria-label', label); b.title = label;
        header.insertBefore(b, score);
      }
    }
    header.querySelectorAll('.aw-history').forEach((b, i) => { b.disabled = !(i ? future : past).length; });
    cb.id = 'aw-review'; cb.hidden = !expanded;
    score.textContent = fill(T.score, cr.score);
    score.title = T.critic; score.setAttribute('aria-label', T.critic + ' ' + score.textContent);
    score.setAttribute('aria-expanded', String(expanded));
    score.onclick = () => {
      cb.hidden = !cb.hidden;
      score.setAttribute('aria-expanded', String(!cb.hidden));
      bodyEl.scrollTop = 0;
    };
    const ch = mk('div', 'aw-crit-h', null, cb); mk('b', '', T.critic, ch); mk('span', 'aw-score', fill(T.score, cr.score), ch); mk('span', 'aw-grade', cr.grade, ch);
    for (const g of cr.good) mk('div', 'aw-good', g, cb);
    for (const n of cr.notes.slice(0, 3)) mk('div', 'aw-bad', n.msg, cb);
    if (critMsg) for (const m of critMsg) mk('div', 'aw-done', m, cb);
    if (cr.notes.length) btn('aw-fix', T.fix, cb, null, () => { const r = improve(draft, sCtx(), normalize); critMsg = r.fixed.length ? r.fixed : [T.noIssue]; remember(); draft = r.p; wear(draft); renderWardrobe(); });
    mk('div', 'aw-fine', T.fiction, cb);
    // 탭
    // Keep the tabs outside the scrolling list and retain keyboard focus.
    let tb = panelEl.querySelector('.aw-tabs');
    if (!tb) {
      const icons = {
        look: 'M10 3c1 6 2 7 8 8-6 1-7 2-8 8-1-6-2-7-8-8 6-1 7-2 8-8ZM18 2v5m-2.5-2.5h5M18 16v5m-2.5-2.5h5',
        face: 'M12 2a9 9 0 0 1 9 9c0 6-5 11-9 11S3 17 3 11a9 9 0 0 1 9-9ZM8 10v1m8-1v1m-7 4q3 3 6 0',
        hair: 'M3 18V11a9 9 0 0 1 18 0v7l-4 2v-8q-4-1-6-5-1 4-5 5v8ZM10 20q2 2 4 0',
        outfit: 'M8 3q4 6 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5Z',
        acc: 'M2 12h7v3a3.5 3.5 0 0 1-7 0v-3l3-6h2m15 6h-7v3a3.5 3.5 0 0 1-7 0v-3h7l-3-6h-2M9 13q3-2 6 0',
        body: 'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM3 9l6 2v4l-2 7m14-13-6 2v4l2 7M10 22l2-6 2 6',
      };
      tb = mk('div', 'aw-tabs', null, panelEl);
      panelEl.insertBefore(tb, bodyEl);
      for (const [id, l] of S.tabs) {
        const b = btn('aw-tab', l, tb, null, () => { tab = id; renderWardrobe(); });
        b.dataset.tab = id;
        const icon = mkEl('span', { innerHTML: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[id]}"/></svg>` }, b);
        b.prepend(icon);
      }
    }
    for (const b of tb.children) b.setAttribute(AVC[20], String(tab === b.dataset.tab));
    const fB = () => ({ ...eyeSettings(draft), face: draft.face, brow: draft.brow, mouth: draft.mouth, cheek: draft.cheek, acc: draft.acc, ht: draft.ht, hs: draft.hs, fs: draft.fs, ns: draft.ns, bw: draft.bw, bd: draft.bd });
    const partChips = (sl, l) => {
      const lo = parts.get(draft.legs)?.outfit, rawL = listFor(draft.body, sl), list = sl === AVC[34] && UI.lockLegs.has(draft.body + '-' + lo) ? rawL.filter(p => p.id === draft.feet) : rawL;
      chips(l, list.map(p => [p.id, lbl(p)]), draft[sl], v => setD({ ...draft, preset: null, [sl]: v }));
    };
    const thumbnail = (button, i, cols, rows) => {
      const tile = mk('span', 'aw-tile', null, button);
      tile.style.backgroundPosition = (i % cols * 100 / (cols - 1)) + '% ' + (Math.floor(i / cols) * 100 / (rows - 1)) + '%';
      button.prepend(tile);
    };
    if (tab === 'look') {
      const gallery = mk('div', 'aw-gallery');
      gallery.setAttribute('role', 'group');
      gallery.setAttribute('aria-label', T.presets);
      collection.forEach((pr, i) => {
        const on = PARTS.every(k => draft[k] === pr[k]) && draft.hair === pr.hair && (draft.trim || '') === pr.trim &&
          Object.keys(pr.colors).every(k => dc[k] === pr.colors[k]);
        const card = btn('aw-cover', lbl(pr), gallery, on, () => {
          genMsg = realMsg = null;
          setD({ ...fB(), ...pr, face: draft.face, mouth: draft.mouth, brow: draft.brow, cheek: draft.cheek,
            heightM: draft.heightM, colors: { ...pr.colors, ...(dc.skin && { skin: dc.skin }) } });
        });
        thumbnail(card, i, 5, 2);
      });
      const looks = mk('div', 'aw-looks');
      looks.setAttribute('role', 'group');
      looks.setAttribute('aria-label', '서울 코디');
      for (const { name, parts: outfit, colors } of seoulLooks(draft.body)) {
        const on = Object.keys(outfit).every(k => draft[k] === outfit[k]) && Object.keys(colors).every(k => dc[k] === colors[k]);
        const card = btn('aw-palette', name, looks, on, () => {
          genMsg = realMsg = null;
          setD({ ...draft, ...outfit, trim: '', preset: null, colors: { ...dc, ...colors } });
        });
        const palette = mk('span', '', null, card);
        for (const hex of Object.values(colors)) mk('i', '', null, palette).style.backgroundColor = hex;
      }
      const g = mk('div', 'aw-gen');
      chips(T.genMood, S.vibeLabel, genOpt.vibe, v => { genOpt.vibe = v; renderWardrobe(); });
      chips(T.genTheme, S.themeLabel, genOpt.theme, v => { genOpt.theme = v; renderWardrobe(); });
      bodyEl.appendChild(g);
      // 실제 같은 사람: 한국 인구 분포(피부 실측, 흰머리, 안경, 체형, 수염, 계절 옷색)에서 한 사람을 뽑아 지금 옷 부품에 입힌다
      if (LK) btn('aw-genb', T.real, g, null, () => {
        const r = LK.rngOf((Math.random() * 2 ** 32) >>> 0), age = LK.randAge(r), lk = LK.citizenLook({ uuid: 'r' + Math.random(), age, sex: draft.body }, {});
        realMsg = fill(T.realRes, age, lk.glasses ? T.yes : T.no, S.buildLabel[1][lk.bw + 2]);
        setD(LK.toAvatar(lk, { ...draft, ...LK.portraitFeatures(r), preset: null }));
      });
      if (realMsg) mk('div', 'aw-genr', realMsg, g);
      if (genMsg) { mk('div', 'aw-genr', genMsg.line, g); for (const m of genMsg.fixed) mk('div', 'aw-done', m, g); }
      const classic = mk('details', 'aw-originals');
      mk('summary', '', '원래 코디', classic);
      const pC = mk('div', AVC[1], null, classic);
      for (const pr of presets.values()) btn(AVC[2], lbl(pr), pC, draft.preset === pr.id && PARTS.every(s => draft[s] === pr[s]), () => setD({ ...pr, preset: pr.id, ...fB(), colors: { ...(pr.colors || {}), hair: dc.hair || AVC[30], ...(dc.skin && { skin: dc.skin }) } }));
      const L = ldJ(LOOKS, []), lc = sec(T.looks);
      for (let i = 0; i < 4; i++) {
        const r = mk('div', 'aw-look', null, lc), has = L[i] && typeof L[i] === 'object';
        const lb = btn(AVC[2], has ? fill(T.lookN, i + 1) : T.empty, r, null, () => has && setD(L[i])); lb.disabled = !has;
        btn('aw-save', T.save, r, null, () => { L[i] = structuredClone(draft); svJ(LOOKS, L); onToast?.(fill(T.savedLook, i + 1)); renderWardrobe(); });
      }
    } else if (tab === 'face') {
      const fA = { brow: UI.brows, mouth: UI.mouths, cheek: UI.cheeks };
      const legacy = irisAliases.includes(draft.face);
      const iris = legacy ? '#' + UI.eyeCfg[draft.face].iris.toString(16).padStart(6, '0') : null;
      const shape = legacy ? 1 : draft.face;
      const palette = irisAliases.map(i => '#' + UI.eyeCfg[i].iris.toString(16).padStart(6, '0'));
      const selectEyes = (face, color) => {
        const alias = face === 1 && irisAliases[palette.indexOf(color)];
        setD({ ...draft, face: alias || face, irisColor: alias ? null : color });
      };
      const eyes = mk('div', 'aw-gallery aw-eyes');
      eyes.setAttribute('role', 'group');
      eyes.setAttribute('aria-label', '눈매');
      for (const face of eyeChoices) {
        const card = btn('aw-cover', UI.faces[face], eyes, shape === face, () => { if (shape !== face) selectEyes(face, draft.irisColor || iris); });
        thumbnail(card, eyeChoices.indexOf(face), 5, 4);
      }
      if (shape) {
        const adjust = (k, label) => chips(label, [-2, -1, 0, 1, 2].map(v => [v, v > 0 ? '+' + v : String(v)]), draft[k],
          v => setD({ ...draft, [k]: v }));
        adjust('eyeSize', '눈 크기');
        adjust('eyeGap', '눈 간격');
        adjust('eyeTilt', '눈꼬리');
        if (UI.eyeCfg[shape] || shape === 6) {
          adjust('irisSize', '홍채 크기');
          swRow('눈동자 색', draft.irisColor || iris, [...palette, '#a36a38', '#6d4932', '#787f99', '#9565ae'],
            irisColor => selectEyes(shape, irisColor), true);
        }
        btn(AVC[2], '눈 설정 초기화', bodyEl, null, () => setD({ ...draft, ...eyeSettings({}), face: shape }));
      }
      chips(S.faceLabel, S.faceShapeLabel.map((n, i) => [i, n]), draft.fs ?? 1, v => setD({ ...draft, fs: v }));
      chips(S.noseLabel, S.noseShapeLabel.map((n, i) => [i, n]), draft.ns ?? 1, v => setD({ ...draft, ns: v }));
      for (const [k, l] of AU.faceRows) if (k !== 'face') chips(l, fA[k].map((n, i) => [i, n]), draft[k] | 0, v => setD({ ...draft, [k]: v }));
      chips(S.beardLabel[0], S.beardLabel[1].map((n, i) => [i, n]), draft.bd | 0, v => setD({ ...draft, bd: v }));
      swRow(UI.colorLabel.skin, dc.skin, UI.swatch.skin, v => setC('skin', v), true);
      if (LK) swRow(T.realSkin, dc.skin, LK.REAL_SKIN, v => setC('skin', v), true);
    } else if (tab === 'hair') {
      if (UI.hairTargets.has(draft.head)) {
        const gallery = mk('div', 'aw-gallery aw-hair');
        gallery.setAttribute('role', 'group');
        gallery.setAttribute('aria-label', AU.hair);
        const hair = [...hairCuts, ...UI.hairStyles];
        hair.forEach(([id, name], i) => {
          if (!parts.has(hairSource(id))) return;
          const card = btn('aw-cover', name, gallery, (draft.hair || draft.head) === id,
            () => setD({ ...draft, hair: id === draft.head ? null : id }));
          thumbnail(card, i, 4, 4);
        });
        btn(AVC[2], AU.origHair, gallery, !draft.hair && !hair.some(([id]) => id === draft.head), () => setD({ ...draft, hair: null }));
      }
      partChips(AVC[32], UI.slotLabel.head);
      swRow(UI.colorLabel.hair, dc.hair, UI.swatch.hair, v => setC('hair', v), true);
    } else if (tab === 'outfit') {
      for (const sl of ['top', 'legs', 'feet']) partChips(sl, UI.slotLabel[sl]);
      const designs = [['varsity', '배색 점퍼'], ['stripe', '마린 줄무늬'], ['track', '트랙 라인'], ['check', '윈도페인 체크'], ['pin', '핀스트라이프'], ['argyle', '아가일 니트']].filter(([v]) => trimFor(draft.top, v));
      if (designs.length) chips('옷 무늬', [['', '무지'], ...designs], draft.trim || '', trim => setD({ ...draft, trim }));
      for (const k of ['top', 'bottom', 'shoes']) swRow(UI.colorLabel[k], dc[k], UI.swatch[k], v => setC(k, v), true);
    } else if (tab === 'acc') {
      for (const [k, a] of Object.entries(S.acc)) {
        const cur = draft.acc?.[k];
        chips(a.label, [[null, T.none], ...a.items.map(it => [it[0], it[1]])], cur?.[0] || null, v => setD({ ...draft, acc: { ...draft.acc, [k]: v ? [v, cur?.[1] && cur[0] ? cur[1] : a.items.find(it => it[0] === v)[2]] : null } }));
        if (cur?.[0]) swRow(a.cl, cur[1], S.accSwatch, v => setD({ ...draft, acc: { ...draft.acc, [k]: [cur[0], v || a.items.find(it => it[0] === cur[0])[2]] } }));
      }
    } else if (tab === 'body') {
      chips(AU.body, [...bodies].map(([id, b]) => [id, lbl({ ...b, id })]), draft.body, v => v !== draft.body && setD({ body: v, ...fB(), colors: dc }));
      for (const [k, l] of S.shapeLabel) chips(l, S.shapeOpt.map((n, i) => [i - 2, n]), draft[k] | 0, v => setD({ ...draft, [k]: v, ...(k === 'ht' && { heightM: null }) }));
      chips(S.buildLabel[0], S.buildLabel[1].map((n, i) => [i - 2, n]), draft.bw | 0, v => setD({ ...draft, bw: v }));
    }
    bodyEl.scrollTop = top;
    if (focus >= 0) buttons()[focus]?.focus({ preventScroll: true });
    rows().forEach((r, i) => {
      if (r.scrollWidth <= r.clientWidth) return;
      r.scrollLeft = left[i] || 0;
      const active = r.querySelector('[aria-pressed="true"],.aw-custom');
      if (!active) return;
      const box = active.getBoundingClientRect(), frame = r.getBoundingClientRect();
      if (box.left < frame.left || box.right > frame.right) r.scrollLeft += box.left - frame.left - (frame.width - box.width) / 2;
    });
    frameCam();
  }

  // Use the same perspective camera, with a shifted lens so a tall panel or
  // bottom sheet cannot cover the shoes. The walk camera targets 1.6 m.
  let drag = null, closeUp = false, framedTab, controls, watchSize, oldZoom;
  // Isolate the dressing room in the existing camera, with no second render,
  // texture or shadow map. Other cameras and the city's lighting stay intact.
  let studio;
  function createStudio(host) {
    const layer = 30, mask = camera.layers.mask, original = new WeakMap();
    const rig = new THREE.Group(), key = new THREE.DirectionalLight(0xfff4e7, 2.3);
    rig.name = 'wardrobe-studio';
    // Draw before garments with depthWrite disabled (including lace and overlays).
    rig.renderOrder = -1000;
    const foot = () => ({ value: V3(0, 0, 0) });
    const root = foot(), left = foot(), right = foot();
    const mat = new THREE.ShaderMaterial({
      uniforms: { root, left, right }, depthWrite: false, toneMapped: false,
      vertexShader: `
        uniform vec3 root;
        varying vec2 p;
        void main(){
          p=(position.xy-root.xy)*root.z/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
          gl_Position=vec4(position.xy,1.,1.);
        }`,
      fragmentShader: `
        varying vec2 p;
        uniform vec3 left,right;
        float contact(vec3 foot){
          vec2 d=(p-foot.xy)*vec2(6.5,22.);
          return foot.z*exp(-dot(d,d));
        }
        void main(){
          vec2 q=(p-vec2(-.14,1.06))*vec2(.66,.61);
          vec3 c=mix(vec3(.105,.164,.204),vec3(.49,.62,.64),exp(-dot(q,q)));
          c=mix(c,vec3(.36,.46,.495),1.-smoothstep(-.22,.36,p.y));
          vec2 d=p*vec2(2.1,7.);
          c*=1.-.25*exp(-dot(d,d))-.39*max(contact(left),contact(right));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    bg.frustumCulled = false;
    bg.onBeforeRender = (_, scene, cam) => {
      const origin = root.value.setFromMatrixPosition(host.matrixWorld);
      const y = origin.y, z = -origin.applyMatrix4(cam.matrixWorldInverse).z;
      origin.applyMatrix4(cam.projectionMatrix).z = z;
      // Flatten the animated soles onto the floor and fade a lifted foot.
      for (let i = 0; i < 2; i++) {
        const sock = player?.body?.person.bones[i ? 'Foot.R' : 'Foot.L'], v = (i ? right : left).value;
        if (!sock) { v.z = 0; continue; }
        v.setFromMatrixPosition(sock.matrixWorld);
        const strength = Mx(0, Mn(1, 1.6 - (v.y - y) * 5));
        v.y = y;
        v.project(cam);
        v.x = (v.x - origin.x) * z / cam.projectionMatrix.elements[0];
        v.y = (v.y - origin.y) * z / cam.projectionMatrix.elements[5];
        v.z = strength;
      }
    };
    const light = () => key.position.set(Ms(st.camYaw - .65), .9, Mc(st.camYaw - .65));
    rig.add(bg, key, new THREE.HemisphereLight(0xf5faff, 0xd7d2ce, 2.5));
    rig.traverse(o => o.layers.set(layer));
    // Replacing an outfit swaps the model. Accessories can also be attached
    // to bones without replacing it. Track those changes only while editing.
    const join = o => {
      original.set(o, o.layers.mask);
      o.layers.enable(layer);
      o.addEventListener('childadded', added);
      o.addEventListener('childremoved', removed);
    };
    const leave = o => {
      o.layers.mask = original.get(o);
      original.delete(o);
      o.removeEventListener('childadded', added);
      o.removeEventListener('childremoved', removed);
    };
    const added = e => e.child.traverse(join), removed = e => e.child.traverse(leave);
    host.traverse(join);
    host.parent.add(rig);
    const toggle = on => {
      camera.layers.mask = on ? rig.layers.mask : mask;
      rig.visible = on;
      light();
    };
    toggle(true);
    return { light, toggle, dispose() {
      toggle(false);
      host.traverse(leave);
      rig.removeFromParent();
      bg.geometry.dispose();
      mat.dispose();
    } };
  }

  function frameCam() {
    studio?.light();
    if (!wOpen || !camera?.setViewOffset) return;
    if (tab !== framedTab) {
      framedTab = tab;
      closeUp = tab === 'face' || tab === 'hair';
    }
    controls.children[0].setAttribute(AVC[20], String(!closeUp));
    controls.children[1].setAttribute(AVC[20], String(closeUp));
    const w = innerWidth, h = innerHeight, pan = panelEl.getBoundingClientRect();
    const sheet = pan.width >= w * .9 && pan.top > h * .2;
    const space = sheet ? w : pan.left, bottom = sheet ? pan.top : h;
    const top = controls.getBoundingClientRect().bottom + 4;
    const person = draft || prof, height = person ? LK.baseHeight(person.body) * LK.heightScale(person) : 1.74;
    // The near shoe projects below the origin even in the neutral pose.
    const centre = height * (closeUp ? .88 : .4);
    const scale = Mx(1, Mn((bottom - top) / (closeUp ? .38 : 1.31), space / (closeUp ? .41 : .7))) / height;
    st.camPitch = 0;
    st.camDist = closeUp ? 1.45 : 2.6;
    camera.zoom = scale * 2 * st.camDist * Math.tan(camera.fov * PI / 360) / h;
    camera.setViewOffset(w, h, (w - space) / 2, (h - bottom - top) / 2 + (1.6 - centre) * scale, w, h);
  }
  const onDown = e => {
    if (drag || e.target?.id !== 'c' || e.button !== 0) return;
    e.preventDefault(); // Avoid starting the normal mouse camera as well.
    e.target.setPointerCapture?.(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX };
  };
  const onMove = e => {
    if (drag?.id !== e.pointerId) return;
    st.camYaw -= (e.clientX - drag.x) * .012;
    drag.x = e.clientX;
    studio?.light();
  };
  const onUp = e => { if (drag?.id === e.pointerId) drag = null; };
  const onWheel = e => {
    if (e.target?.id !== 'c') return;
    e.stopPropagation();
    if (e.deltaY && closeUp !== (e.deltaY < 0)) { closeUp = e.deltaY < 0; frameCam(); }
  };
  const events = [['resize', frameCam], ['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['lostpointercapture', onUp], ['wheel', onWheel]];
  function openPreview() {
    controls = mkEl('div', { id: 'aw-camera', role: 'group' }, D.body);
    controls.setAttribute('aria-label', '미리보기');
    ['전신', '얼굴', '정면'].forEach((textContent, i) => mkEl('button', { type: 'button', textContent, onclick() {
      if (i === 2) st.camYaw = st.yaw;
      else closeUp = i === 1;
      frameCam();
    } }, controls));
    if (camera?.layers && skins.casual?.parent) {
      studio = createStudio(skins.casual);
      const toggle = mkEl('button', { type: 'button', textContent: '스튜디오', onclick() {
        const on = toggle.getAttribute(AVC[20]) !== 'true';
        studio.toggle(on);
        toggle.setAttribute(AVC[20], String(on));
      } }, controls);
      toggle.setAttribute(AVC[20], 'true');
    }
    oldZoom = camera?.zoom;
    framedTab = null;
    if (typeof ResizeObserver !== 'undefined') {
      watchSize = new ResizeObserver(frameCam);
      watchSize.observe(panelEl);
      watchSize.observe(controls);
    }
    for (const [event, fn] of events) addEventListener(event, fn, true);
    frameCam();
  }
  function closeW(kept) {
    past.length = future.length = 0;
    wOpen = false; if (panelEl) panelEl.style.display = 'none';
    D.body.classList.remove('aw-open'); drag = null;
    for (const [event, fn] of events) removeEventListener(event, fn, true);
    watchSize?.disconnect(); controls?.remove();
    studio?.dispose(); studio = null;
    if (camR && camera?.clearViewOffset) { camera.zoom = oldZoom; camera.clearViewOffset(); }
    for (const id of [AVC[19], 'mini']) { const j = D.getElementById(id); if (j) j.style.display = ''; }
    if (!kept && before) { wear(before); if (prevSk === 'suit') setSkinMode?.('suit', true); }
    if (camR) { Object.assign(st, camR); camR = null; }
    before = null;
  }

  async function toggleWardrobe(force) {
    ensureUI(); const nx = force != null ? !!force : !wOpen; if (nx === wOpen) return wOpen;
    // 닫기, Esc, 집이나 가게 들어가기처럼 옷장이 닫히면 보이던 새 모습을 저장한다. 예전엔 되돌려서 '들어갔다 나오니 옛날 모습'이 됐다 (취소 버튼만 되돌림)
    if (!nx) { const ch = draft && before && JSON.stringify(normalize(draft)) !== JSON.stringify(normalize(before)); if (ch && saveProfile(normalize(draft))) onToast?.(AM.ui.saved); closeW(true); return false; }
    D.pointerLockElement && D.exitPointerLock(); if (st.mode === 'drive') setMode?.(AVC[26]);
    prevSk = getPerson?.() === skins.suit ? 'suit' : 'avatar'; setSkinMode?.('avatar', true); wOpen = true;
    for (const id of [AVC[19], 'mini']) { const j = D.getElementById(id); if (j) j.style.display = 'none'; }
    panelEl.style.display = 'flex'; bodyEl.textContent = AM.ui.loading;
    D.body.classList.add('aw-open');
    camR = { camYaw: st.camYaw, camPitch: st.camPitch, camDist: st.camDist };
    const hit = coll?.push(V3(st.pos.x + Ms(st.yaw) * 2.8, st.pos.y + 1, st.pos.z + Mc(st.yaw) * 2.8), .4, st.pos.y + 1);
    st.camYaw = hit ? st.yaw + PI : st.yaw; genMsg = critMsg = null; st.lastMouse = performance.now();
    past.length = future.length = 0;
    draft = null; openPreview();
    await ensureReady(); if (!wOpen) return false;
    before = prof ? structuredClone(prof) : null; draft = normalize(before || {}); renderWardrobe(); return true;
  }

  const motion = createMotion();
  // 몸 하나. 못 만들면 null이고, 나중에 모두 다시 불러오게 되면 같은 손잡이 안에 새로 만든 몸이 들어간다
  async function realDouble(p, opts = {}) {
    let d = null;
    for (let n = 0; !d && n < 4; n++) {
      await calm(); if (!wanted() || (opts.stillNeeded && !opts.stillNeeded())) return null;
      try { d = await (await import('../people/stage.js').then(m => m.getStage())).double(p, opts); if (!d) return null; } catch (e) { trouble('double', e); await new Promise(ok => setTimeout(ok, 2000 << n)); }
      if (d && reason()) { d.dispose(); d = null; }
    }
    if (!d) return null;
    let here = true; const drop = d.dispose;
    const off = onAgain(async () => {
      off(); const [next, { standIn }] = await Promise.all([makeDouble(p, { ...opts, stillNeeded: () => here }), import('../people/stand-in.js')]);
      if (!next) return; if (here) standIn(THREE, d, next); else next.dispose();
    });
    d.dispose = () => { here = false; off(); drop.call(d); }; return d;
  }
  // 경찰, 라이더, 일하는 사람, 친구, 초상 사진의 몸. raw를 안 주면 저장된 내 꾸미기(빙의 중이어도 내 원래 모습)
  async function makeDouble(raw, opts) {
    if (!await ensureReady() || (opts?.stillNeeded && !opts.stillNeeded())) return null;
    return realDouble(normalize(raw ?? ldJ(SKEY) ?? prof), opts);
  }
  // the wardrobe and the ID photo: standing still, so that nothing one picks is hidden (public/people/fitting.js)
  const fitting = () => import('../people/fitting.js').then(m => m.createFitting()).then(f => (fit = f)).catch(e => { fitP = null; trouble('fitting', e); });

  function update(dt, state, fleet, velVec) {
    const sdt = Number.isFinite(dt) && dt > 0 ? Mn(dt, .25) : 0;
    if (wOpen) st.lastMouse = performance.now(); // 꾸미는 동안 카메라가 등 뒤로 자동으로 돌아가지 않게
    if (!prof || getPerson?.() !== skins.casual || !skins.casual.visible) return;
    const vx = Number.isFinite(velVec?.x) ? velVec.x : 0, vz = Number.isFinite(velVec?.z) ? velVec.z : 0, spd = velVec ? Mh(vx, vz) : 0;
    if (waveT > 0) waveT = Mx(0, waveT - sdt);
    const wave = waveT > 0, mo = motion.mo, ms = motion.step(sdt, state, fleet, spd, wave || state.mode === 'fly' || state.lifeChat);
    if (player?.body && wOpen) { fitP ||= fitting(); if (fit) { fit.update(player.body, sdt, camera.position, wave); return; } }
    clip = wave ? AVC[28] : mo.hitT > 0 ? 'hit' : state.mode === 'fly' || ms.fly ? AVC[27] : ms.hold ? AVC[25] : mo.running ? AVC[27] : mo.moving ? AVC[26] : AVC[25];
    if (player?.body) try { player.update(sdt, mo, state, { speed: spd, gait: mo.running ? 2 : mo.moving ? 1 : 0, wave, air: ms.fly }); } catch (e) { giveUp('player', e); }
  }
  // The photo waits for the clothes, since some callers ask only once.
  let portraitProfile, portrait, photoP = null;
  async function realPhoto(canvas, renderer) {
    const { photograph, warm } = await import('../ui/people-photo.js'); let p;
    do { p = prof; await wornP; await (fitP ||= fitting()); } while (p !== prof);
    if (!player?.body || !fit || !canvas.width || !renderer?.getContext) return;
    if (portraitProfile !== p || portrait?.width !== canvas.width || portrait?.height !== canvas.height) {
      await warm(THREE, renderer, player.body); if (p !== prof) return realPhoto(canvas, renderer);
      const game = globalThis.__game;
      const take = () => p === prof && player?.body && fit.still(player.body, () => photograph(THREE, renderer, player.body, canvas, { view: 'id', background: 0xbad0df }));
      const image = await (game?.renderer === renderer && game.takePortrait ? game.takePortrait(take) : take());
      if (p !== prof) return realPhoto(canvas, renderer);
      if (!image) return;
      portrait = image; portraitProfile = p;
    } else canvas.getContext('2d')?.putImageData(portrait, 0, 0);
    if (portrait) canvas.hidden = false;
  }
  function drawIdPhoto(canvas, renderer) {
    if (wanted()) photoP = (photoP || Promise.resolve()).then(() => realPhoto(canvas, renderer)).catch(e => console.warn('[avatar photo]', e));
  }
  if (D) ensureUI();
  return {
    get status() { return status; }, get ready() { return status === 'ready'; }, get standing() { return standing || status === 'ready' && !canDraw(); }, get wardrobeOpen() { return wOpen; },
    get wornGeneration() { return worn; },
    get portraitImage() { return portraitProfile === prof ? portrait : null; },
    get profile() { return prof ? structuredClone(prof) : null; },
    get presets() { return [...presets.values()].map(p => ({ id: p.id, body: p.body, label: lbl(p) })); },
    get parts() { return order.map(id => { const p = parts.get(id); return { id, body: p.body, slot: p.slot, label: lbl(p) }; }); },
    get clip() { return clip; }, get realistic() { return wanted(); }, set motion(v) { motion.force = v; },
    setShadowCast(v) { player?.shadow(!!v); },
    // For the hairdresser's chair (public/interact/salon.js): put a cut or a colour on, keep or undo it
    async hairdresser() {
      if (!await ensureReady()) return null; if (getPerson?.() === skins.suit) setSkinMode?.('avatar', true); const first = structuredClone(prof);
      return {
        styles: [...hairCuts, ...UI.hairStyles].map(([id, name], tile) => ({ id, name, tile })).filter(h => parts.has(hairSource(h.id))), colours: UI.swatch.hair,
        get now() { return { id: prof.hair || prof.head, colour: prof.colors.hair || null }; }, get changed() { return JSON.stringify(prof) !== JSON.stringify(first); },
        put({ id, colour }) {
          const p = structuredClone(prof); if (colour) p.colors.hair = colour;
          if (id) { if (!UI.hairTargets.has(p.head)) p.head = [...UI.hairTargets].find(h => parts.get(h)?.body === p.body) || p.head; p.hair = id === p.head ? null : id; }
          wear(normalize(p));
        },
        undo: () => wear(first), keep: () => saveProfile(prof),
      };
    },
    ensureReady, preload, apply, makeDouble, drawIdPhoto, toggleWardrobe, wave: () => { waveT = 1.6; }, encode, tok, onlineToken, untok, update, gesture: name => player?.body?.acts.start(name), acting: () => player?.body?.acts.active() || [], sit: height => motion.sit(height),
    dispose() {
      if (D) closeW(true);
      for (const off of offs) off(); player?.dispose(); player = playerP = wornP = null;
      panelEl?.remove(); topBtn?.remove();
    },
  };
}

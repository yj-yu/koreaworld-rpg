// 정신을 잃는 화면 (번들 밖 모듈): 화면을 잠깐 어둡게 덮고, 마지막까지 구하러 온 사람이 없던 플레이어를 병원에서 깨운다.
// 구급차도 헬기도 걸어오는 구조대도 닿지 못한 자리(막힌 옥상, 물에 둘러싸인 바위 따위)에서만 쓴다. 어떻게 옮겼는지는 보여 주지 않는다(단순화).
//   shade(on, text)            화면을 덮거나 걷는다. FADE ms 걸린다
//   faint(entry, { er, base, toast })   entry: life/casualties.js의 쓰러진 플레이어. er: er-room.js의 응급실, base: 데려갈 병원. 없으면 여기서 찾는다
export const FADE = 900;
const CSS = `#blackout{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:24px;background:#05080d;color:#e8eef6;text-align:center;font:600 18px/1.5 var(--task-font,"Pretendard Variable",system-ui,sans-serif);opacity:0;pointer-events:none;transition:opacity ${FADE}ms ease;word-break:keep-all}#blackout.on{opacity:1}`;
const wait = ms => new Promise(ok => setTimeout(ok, ms));
let el = null;
export function shade(on, text = '') {
  const D = globalThis.document; if (!D?.body?.append) return;
  if (!el) {
    const s = D.createElement('style'); s.textContent = CSS; D.head.append(s);
    el = D.createElement('div'); el.id = 'blackout'; el.setAttribute('role', 'status'); D.body.append(el); void el.offsetWidth;
  }
  if (on) el.textContent = text; el.classList.toggle('on', !!on);
}
/** 헬기장이 있는 큰 병원 가운데 가장 가까운 곳 */
async function nearestBig(x, z) {
  const j = await fetch(new URL('data/bases/heli.json', document.baseURI)).then(r => r.ok ? r.json() : null).catch(() => null);
  const L = (j?.heli || []).map(([name, , , , , ex, ez, grade]) => ({ kind: 'hospital', name, x: ex, z: ez, grade }));
  return L.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] || null;
}
export async function faint(e, { er = null, base = null, toast = null } = {}) {
  const C = globalThis.__koopCasualties, me = 'faint', signal = e.rescue;
  if (signal?.aborted || C?.of(e.key) !== e || !C.claim(e.id, me)) return false;
  let shaded = true;
  const clear = () => { if (shaded) shade(false); shaded = false; };
  signal?.addEventListener('abort', clear, { once: true });
  shade(true, '의식을 잃었습니다');
  try {
    await wait(FADE + 900);
    if (signal?.aborted) return false;
    base ||= await nearestBig(e.x, e.z); er ||= base && await import('./er-room.js').then(m => m.createEr({ toast })).catch(() => null);
    if (signal?.aborted || C !== globalThis.__koopCasualties || C.of(e.key) !== e || e.by !== me) return false; // 그사이 스스로 떠났다
    if (!base || !er) { C.finish(e.id, me); toast?.('🚑 119 구조대가 와서 치료해 주었습니다'); return true; } // 병원 자료를 받지 못했다
    C.finish(e.id, me, { away: true }); C.setHp('player', 40);
    const open = er.arrive({ base, at: null, by: 'team', signal });
    const ok = await Promise.race([open, wait(30000)]);
    if (signal?.aborted || C !== globalThis.__koopCasualties || C.of(e.key)) return false;
    if (ok === false) {
      C.setHp('player', Math.max(C.hp('player'), 80));
      toast?.('🚑 119 구조대가 와서 치료해 주었습니다');
      return true;
    }
    toast?.(`🚑 119 구조대가 의식을 잃은 당신을 찾아 ${base.name}까지 옮겼습니다`);
    return true;
  } finally { signal?.removeEventListener('abort', clear); clear(); }
}

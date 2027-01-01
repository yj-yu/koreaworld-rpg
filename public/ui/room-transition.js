// Shown before lazy imports and teleportation. Keep the artwork local so that
// the loading screen doesn't depend on a second fetch.
const look = id => `
#${id} {
  position:fixed; inset:0; margin:0; padding:0; border:0; width:100%; height:100%;
  max-width:none; max-height:none; outline:none; overflow:hidden; color:#f6f9fd;
  background:radial-gradient(ellipse at 52% 110%,#806049 0%,#243d56 34%,#101f34 66%,#081323 100%);
  font:500 14px/1.5 var(--task-font,system-ui,sans-serif);
  user-select:none; touch-action:none; text-align:center; cursor:wait;
}
#${id}[open] { display:grid; place-items:center; }
#${id}::backdrop { background:transparent; }
#${id} .skyline {
  position:absolute; bottom:0; left:50%; transform:translateX(-50%);
  /* Scale both axes together. The side streets extend past the viewBox. */
  width:auto; max-width:none; aspect-ratio:5 / 1; overflow:visible;
  height:min(31dvh, max(168px, 30vw), 380px); pointer-events:none;
}
#${id} .arrival {
  position:relative; display:grid; justify-items:center; gap:8px; width:min(80vw,600px);
  transform:translateY(-6dvh); word-break:keep-all; overflow-wrap:anywhere;
}
#${id} .sign { display:flex; align-items:center; gap:16px; color:#ffdc8e; }
#${id} .sign:before,#${id} .sign:after {
  content:""; height:1px; width:48px; background:linear-gradient(90deg,transparent,#ffdc8e80);
}
#${id} .sign:after { transform:scaleX(-1); }
#${id} strong {
  font-size:clamp(26px,4vw,38px); font-weight:760; line-height:1.28; letter-spacing:-.035em;
  display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden;
}
#${id} [role=status] { color:#d0deef; }
#${id} button {
  margin-top:12px; min-width:112px; min-height:46px; border:0; border-radius:11px; cursor:pointer;
  color:#24221d; background:#ffdc8e; font:700 15px system-ui,sans-serif;
}
#${id} button[hidden] { display:none; }
#${id} .track {
  margin-top:12px; width:120px; height:3px; background:#d1e6ff29; border-radius:3px; overflow:hidden;
}
#${id} .track:before {
  content:""; display:block; width:40%; height:100%; background:#ffdc8e; border-radius:inherit;
  animation:room-travel 1.15s ease-in-out infinite alternate;
}
/* A trip knows how far along it is: the same track, longer, filled from the left. */
#${id} .track[data-at] { width:min(280px,64vw); height:4px; }
#${id} .track[data-at]:before { animation:none; width:100%; transform-origin:0; transform:scaleX(var(--at,0)); }
#${id} .pct { color:#a9bbcf; font-size:13px; font-variant-numeric:tabular-nums; }
#${id} .pct:empty { display:none; }
@keyframes room-travel { to { transform:translateX(150%); } }
@media (max-height:420px) {
  #${id} .arrival { gap:4px; }
  #${id} strong { font-size:23px; -webkit-line-clamp:2; }
  #${id} .track { margin-top:6px; }
  #${id} .skyline { height:25dvh; }
}
@media (prefers-reduced-motion:reduce) {
  #${id} .track:before { animation:none; width:100%; }
}`;

// The start screen after the press (arrive.js board) wears the same clothes as a jump.
export const scene = id => `<style>${look(id)}</style>${skyline}`;

const skyline = `<svg aria-hidden="true" class="skyline" viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax meet">
  <defs>
    <pattern id="room-windows" width="36" height="32" patternUnits="userSpaceOnUse">
      <path fill="#abcce9" opacity=".24" d="M4 4h5v4H4zM14 4h5v4h-5zM24 14h5v4h-5zM4 24h5v4H4z"/>
      <path fill="#ffd58c" opacity=".82" d="M4 14h5v4H4zM24 24h5v4h-5z"/>
    </pattern>
  </defs>
  <defs>
    <pattern id="room-streets" width="480" height="240" patternUnits="userSpaceOnUse">
      <path fill="#172c41" d="M0 85Q133 4 252 77T480 85V184H0Z"/>
      <path fill="#101f31" d="M0 113H40V70H80V104H147V52H194V98H225V79H291V102H345V61H405V110H480V184H0Z"/>
      <defs><path id="room-street-blocks" d="M0 94H64V130H102V76H134V116H174V135H210V105H236V120H281V48H322V99H360V77H384V132H411V67H452V94H480V180H0Z"/></defs>
      <use href="#room-street-blocks" fill="#091729"/>
      <use href="#room-street-blocks" fill="url(#room-windows)"/>
    </pattern>
  </defs>
  <path fill="url(#room-streets)" d="M-6000 0H1V181H-6000ZM1199 0H7200V181H1199Z"/>
  <g fill="#c6e0ff" opacity=".65">
    <circle cx="237" cy="24" r="1.1"/><circle cx="544" cy="57" r="1.2"/><circle cx="769" cy="35" r=".9"/>
    <circle cx="972" cy="12" r="1.1"/><circle cx="350" cy="44" r=".8"/><circle cx="646" cy="15" r=".9"/>
  </g>
  <path fill="#172c41" d="M432 85l3-42h4l3 42zM427 36h20l-3 9h-14zM433 27h8v9h-8zM436 4h2v24h-2z"/>
  <path fill="#ffdc8e" d="M428 37h18v2h-18zM436 18h2v3h-2z"/>
  <circle fill="#ff9966" cx="437" cy="4" r="1.7"/>
  <path fill="#172c41" d="M0 75Q123 19 213 76T367 97Q438 48 526 116Q665 154 796 84T971 61Q1118 6 1200 84V190H0Z"/>
  <path fill="#101f31" d="M0 114H90V91H130V115H175V77H206V117H218V69H260V132H308V103H331V83H350V136H370L396 110H427L476 144H668L738 95H769V76H804V110H833V59H860V109H879V79H925V97H980V66H1025V92H1080V73H1200V190H0Z"/>
  <defs><path id="room-blocks" d="M0 40H47V99H69V62H102V112H145V73H178V135H207V109H242V151H270V130H307V160H330V145H362V162H410V186H0ZM810 186V155H850V124H882V149H916V85H950V113H978V94H1008V60H1048V121H1092V71H1123V103H1146V18H1200V186Z"/></defs>
  <use href="#room-blocks" fill="#091729"/>
  <use href="#room-blocks" fill="url(#room-windows)"/>
  <path fill="#0c1a2c" d="M-6000 180H7200V240H-6000Z"/>
  <g stroke="#09192b" fill="none">
    <path d="M308 157H902M461 128V188M748 128V188" stroke-width="6"/>
    <path d="M309 157Q411 156 461 128Q596 178 748 128Q804 155 895 157M461 127V111M748 127V111" stroke-width="3"/>
    <path d="M458 124L417 157M465 125L506 157M745 125L704 157M751 124L792 157" stroke-width="2"/>
  </g>
  <path stroke="#ffda92" stroke-width="2" stroke-dasharray="4 10" d="M347 155H863"/>
  <path stroke="#a7c2df" opacity=".35" stroke-width="2" stroke-dasharray="28 9 5 52" d="M-6000 191H7200M-6000 213H7200M345 225H909"/>
  <path stroke="#ffcf7f" opacity=".5" stroke-width="2" d="M396 192h64m-51 6h36m-32 8h18m302-16h80m-72 7h44m-35 11h21M124 196h26m814-4h65"/>
</svg>`;

// prepare receives a test that turns false once the player has called the visit off, and show(share done, line) for a
// job that can tell how far along it is. A request that never
// answers would otherwise keep every key behind this screen until the page is reloaded.
const PATIENCE = 12000;
let pending;
export function loadRoom(kind, name, prepare, signal) {
  if (typeof HTMLDialogElement === 'undefined') return prepare();
  if (pending) return pending.kind === kind ? pending.job : Promise.resolve(false);
  const job = present(kind, name, prepare, signal).finally(() => { pending = null; });
  pending = { kind, job };
  return job;
}

async function present(kind, name, prepare, signal) {
  const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
  const panel = document.createElement('dialog');
  panel.id = 'room-transition';
  panel.setAttribute('aria-labelledby', 'room-destination');
  panel.setAttribute('aria-describedby', 'room-state');
  const icon = kind === 'home' ? 'M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9' : kind === 'custody' ? 'M12 2.5 20 5.5v6c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10v-6zM8.5 12l2.5 2.5 4.5-5'
    : kind === 'er' ? 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'
    : kind === 'travel' ? 'M12 21.5c4.6-4.8 7-8.6 7-12a7 7 0 0 0-14 0c0 3.4 2.4 7.2 7 12zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'
    : 'M4 4h16l2 6a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-2zM4 14v7h16v-7M9 21v-5h5v5';
  panel.innerHTML = `${scene(panel.id)}
    <div class="arrival"><div class="sign" aria-hidden="true">
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${icon}"/></svg></div>
    <strong id="room-destination"></strong><span id="room-state" role="status"></span>
    <div class="track" aria-hidden="true"></div><span class="pct" translate="no" aria-hidden="true"></span><button type="button" hidden></button></div>`;
  panel.querySelector('strong').textContent = tr(name);
  const state = panel.querySelector('[role=status]'), track = panel.querySelector('.track'), pct = panel.querySelector('.pct');
  state.textContent = tr(kind === 'travel' ? '그곳의 땅과 건물을 불러오고 있어요' : '실내를 준비하고 있어요');
  const show = (at, line) => {
    track.dataset.at = ''; track.style.setProperty('--at', at.toFixed(3));
    pct.textContent = Math.round(at * 100) + '%';
    if (line) state.textContent = tr(line);
  };
  if (kind === 'travel') show(0);
  let live = true, leave;
  const left = new Promise((_, fail) => { leave = () => fail(Error('called off')); });
  const out = panel.querySelector('button');
  out.textContent = tr('취소');
  out.onclick = () => leave();
  const patience = setTimeout(() => { out.hidden = false; out.focus(); }, PATIENCE);
  const block = e => {
    e.preventDefault(); e.stopImmediatePropagation();
    if (!out.hidden && (e.type === 'cancel' || /^(Escape|Enter|Space)$/.test(e.code))) leave();
  };
  panel.addEventListener('cancel', block);
  document.body.append(panel);
  try {
    document.exitPointerLock?.();
    window.__game?.keys?.clear();
    window.__game?.mobile?.clearVirtualInputs?.();
    panel.showModal();
    window.addEventListener('keydown', block, true);
    signal?.addEventListener('abort', leave, { once: true });
    const result = await Promise.race([prepare(() => live, show), left]);
    clearTimeout(patience); out.hidden = true;
    // Let the game paint the new camera view before revealing it.
    if (!document.hidden) await new Promise(resolve => {
      const done = () => {
        document.removeEventListener('visibilitychange', done);
        resolve();
      };
      document.addEventListener('visibilitychange', done, { once: true });
      requestAnimationFrame(() => requestAnimationFrame(done));
    });
    if (!document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      await panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out' }).finished.catch(() => {});
    return result;
  } finally {
    live = false; clearTimeout(patience);
    signal?.removeEventListener('abort', leave);
    window.removeEventListener('keydown', block, true);
    panel.close();
    panel.remove();
  }
}

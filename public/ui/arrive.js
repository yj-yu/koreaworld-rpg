// What the loading screens wait for, and how far along it is. The start screen (src/main.js) and a jump to another
// place (safeTeleport) use the same rule: the city is shown once streets, buildings, props and people stand still.
import { loadRoom, scene } from './room-transition.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

// Files of the game on their way, from the press of the start button until the screen is gone. Many modules can't say that they are busy.
// Sounds and other servers (weather, other players) are not part of the picture.
let coming = 0, finished = 0;
export function countFiles() {
  const W = globalThis, plain = W.fetch, home = new URL('.', document.baseURI).href;
  const mine = W.fetch = function (u, o) {
    const p = plain.call(this, u, o), url = new URL(u?.url ?? u, home).href;
    if (!url.startsWith(home) || url.startsWith(home + 'sfx/')) return p;
    coming++;
    const end = () => { coming--; finished++; };
    p.then(end, end);
    return p;
  };
  void W.__koopPlay?.then(() => { if (W.fetch === mine) W.fetch = plain; });
}

// Work still to come around the player. `need` lists things that must exist first (a body, the cars): each counts as several jobs.
export function remaining(G, props = [], need = []) {
  const s = G.streamer.stats();
  return s.inFlight + s.queued + s.commitQueueLen + Math.min(6, G.streamer.pendingUploads || 0) + (globalThis.__koopWork?.pending || 0) + (G.renderer?.unfinished || 0) + coming // things left out while the new renderer builds their shaders
    + props.reduce((n, p) => n + (p?.busy ? 1 : 0), 0) + need.reduce((n, f) => n + (f() ? 0 : 4), 0);
}

// Resolves true once nothing is left for `calm` drawn frames in a row, and for `rest` ms: one file often asks for the next. The share done goes to on(0..1).
// A slow line or a file that never answers must not keep the player out: false after `stall` ms without any progress, and after ms in all.
// Shaders alone may take up to `shaders` ms: until its shader is there a road or a wall is missing, and a phone that is busy with them
// plays at 3 frames a second. Safari builds them one after the other, the largest for seconds without any news.
export async function settle(G, { props = () => [], need = [], ms = 15000, stall = 5000, shaders = 90000, calm = 3, rest = 0, repaint, on, live = () => true } = {}) {
  const t0 = performance.now();
  let most = 1, last = -1, moved = t0, quiet = 0, missed = 0, still = 0, frame = G.worldFrames;
  const drawn = () => G.renderer?.info?.render.frame ?? G.worldFrames; // hidden frames are not all drawn: what came last has to be in a picture once
  let before = drawn();
  let built = -Infinity; // when a shader was last being built. What it was needed for still has to be drawn after that
  let tiles = G.streamer.committedCount, files = finished;
  // Behind the screen the next picture can be a second away. When only a picture is missing, ask for one every few looks.
  const ask = () => {
    const at = drawn();
    missed = at === before ? missed + 1 : 0;
    before = at;
    if (missed >= calm) { missed = 0; repaint?.(); }
  };
  while (live()) {
    const now = performance.now(), busy = (G.renderer?.unfinished || 0) > 0;
    if (busy) built = now;
    if (now - t0 >= (now - built < 2000 ? Math.max(ms, shaders) : ms)) return false;
    G.streamer.flushCommits?.(6); // nobody sees these frames: put finished tiles up in larger slices
    // Staged tiles reach the graphics card with a picture, and behind the screen there is one a second at most. Send a frame's
    // share with every look instead. Pages that were never drawn have no buffer yet: those need the picture.
    if (G.streamer.pendingUploads && G.streamer.advanceUploads?.(G.renderer, G.camera) === false) repaint?.();
    const n = remaining(G, props(), need);
    // A shader can finish while a slow frame delays the timer. Observe
    // that progress before deciding that a job has stopped answering.
    const changed = tiles !== G.streamer.committedCount || files !== finished;
    if (n !== last || !n || changed) moved = now;
    else if (busy ? now - moved >= Math.max(stall, 20000) : now - Math.max(moved, built) >= stall) return false;
    most = Math.max(most, n);
    last = n;
    tiles = G.streamer.committedCount;
    files = finished;
    on?.(1 - n / most);
    // A whole file or a worker commit can fit between two polls. Wait
    // for a picture of what it brought, even if nothing is pending now.
    if (n || changed || !still) still = now;
    if (n || changed) {
      quiet = 0;
      // Only what was asked for by name is missing, and nothing is on its way for it. A new body stays hidden until each of
      // its parts was in a picture once (public/people/player.js), so it is a picture that is missing.
      if (!changed && !remaining(G, props())) ask(); else { missed = 0; before = drawn(); }
    } else if (G.worldFrames !== frame) {
      quiet = G.zeroHitch.info.skips ? 0 : quiet + 1;
      // The last picture left something out while its shader was built. Only the next picture shows whether it is in now.
      if (!quiet) ask(); else missed = 0;
    }
    frame = G.worldFrames;
    // The stream went quiet between pictures. Ask for the street now
    // instead of waiting up to four seconds for the next hidden draw.
    if (quiet >= calm && drawn() === before) repaint?.();
    if (quiet >= calm && drawn() > before && performance.now() - still >= rest) return true;
    await wait(40);
  }
  return false;
}

// A bar that only moves forward. Between two reports it creeps towards `ceil`, so that a long download never looks frozen.
export function meter(draw, every = 80) {
  let at = 0, goal = 0, ceil = .1;
  const step = () => {
    at = Math.min(1, at + Math.max((goal - at) * .3, (ceil - at) * .012, 0));
    draw(at);
  };
  const timer = setInterval(step, every);
  return {
    to(v, top = ceil) { goal = Math.max(goal, v); ceil = Math.max(ceil, top); },
    full() { clearInterval(timer); draw(at = 1); },
    stop() { clearInterval(timer); },
    get at() { return at; },
  };
}

// The screen of a jump. go(report) moves the player and resolves false when the trip did not happen.
export async function travel(G, name, go, { props, off, signal } = {}) {
  if (signal?.aborted) return false;
  // Another screen already hides the city: only move.
  if (document.querySelector('#room-transition, #crossing')) return go();
  const work = globalThis.__koopWork;
  try {
    return await loadRoom('travel', name || '이동 중', async (live, show) => {
      const bar = meter(show);
      try {
        bar.to(0, .55);
        const r = await go(f => bar.to(f * .55));
        if (r === false || !live()) return r;
        // The street stands. From here it is only filled in, behind larger slices of work.
        show(bar.at, '거리와 사람을 놓고 있어요');
        bar.to(.55, .97);
        work?.cover(24);
        await settle(G, { props, live, on: f => bar.to(.55 + f * .4) });
        bar.full();
        return r;
      } finally { bar.stop(); work?.cover(0); }
    }, signal);
  } catch (e) {
    if (e.message !== 'called off') throw e;
    off?.();
    return false;
  }
}

const CSS = `
#ld-trip .face { width:92px; height:115px; border-radius:14px; object-fit:cover; background:#b9c1c6; box-shadow:0 0 0 2px #ffdc8e,0 14px 40px #0008; margin-bottom:6px; }
#ld-trip .to { color:#d0deef; font-size:15px; }
#ld-trip .to:empty { display:none; }
#loading #ld-trip .ld-prog { width:min(320px,72vw); margin-top:14px; gap:8px; align-items:center; }
#loading #ld-trip #bar { height:4px; background:#d1e6ff29; }
#loading #ld-trip #bar i { background:#ffdc8e; }
#loading #ld-trip #ld-status { order:0; padding:0; text-align:center; font-size:14px; color:#d0deef; }
#loading #ld-trip #ld-status summary { font-weight:500; cursor:wait; pointer-events:none; }
#loading #ld-trip #ld-status summary::before,#loading #ld-trip #ld-status #lmsg { display:none; }
#loading #ld-trip #ld-status[open] #lmsg { display:block; padding:4px 0 0; color:#d0deef; }
#loading #ld-trip #ld-pct { position:static; color:#a9bbcf; font-size:13px; font-weight:500; }
@media (max-height:420px) { #ld-trip .face { width:58px; height:72px; margin-bottom:0; } #loading #ld-trip .ld-prog { margin-top:4px; gap:4px; } }`;

// After the press of the start button: the screen for choosing goes away at once, and one screen shows who or where it is
// and how far along. pk: a place picked on the map, bs: the citizen, named: the player's own new citizen.
export function board(ld, pk, bs, named) {
  if (ld.querySelector('#ld-trip')) return;
  countFiles();
  const D = document, I = globalThis.__i18n, tr = s => I?.tr?.(s) ?? s;
  const life = named?.name || !pk && bs?.nm, el = D.createElement('div');
  el.id = 'ld-trip'; el.setAttribute('open', ''); el.setAttribute('role', 'status');
  el.innerHTML = `${scene(el.id)}<style>${CSS}</style><div class="arrival"><strong translate="no"></strong><span class="to" translate="no"></span></div>`;
  const box = el.querySelector('.arrival'), line = el.querySelector('.to');
  el.querySelector('strong').textContent = life
    ? tr('{0} 씨의 하루').replace('{0}', named ? life : I?.person?.(life) ?? life)
    : pk?.label ? tr(pk.label) : tr(pk ? '고른 곳으로 가는 길' : '서울대입구역');
  // The place where the day starts, for a person. bs.pl: where a saved day goes on, who.p: the home.
  const at = life && !pk && (bs.pl || bs.who?.p);
  line.textContent = at ? (!bs.pl && I?.on && bs.who.pe) || (I?.place?.(at) ?? at) : '';
  const face = life && !named && ld.querySelector('#ld-who .wh-p img');
  if (face?.naturalWidth) box.prepend(Object.assign(face.cloneNode(), { className: 'face' }));
  const prog = ld.querySelector('.ld-prog');
  box.append(prog);
  ld.append(el);
  // The picture shares its ids with the screen of a jump: leave none behind.
  void globalThis.__koopPlay?.then(() => { ld.append(prog); el.remove(); });
  ld.classList.add('ld-trip');
  ld.scrollTop = 0;
}

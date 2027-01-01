// Having one's hair done: the player sits before a real mirror, picks a cut or a colour and watches it change there while the
// hairdresser works beside the chair. Opened by city-interact.js once the player has paid and sits; public/avatar/avatar.js
// (hairdresser) puts the hair on. How long the work takes is shortened to about a second and a half (simplification).
const TILES = 4, CUT = 1500, DYE = 2300, LENS = 36;

export async function openSalon({ D, camera, dye, sex, seat, avatar, room, people, T, tr, cue, toast, done }) {
  const H = await avatar?.hairdresser?.(); if (!H) return null;
  const el = (tag, cls, text, to) => { const e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = tr(text); to?.appendChild(e); return e; };
  const timers = new Set(); let over = false, busy = false;
  const later = (ms, f) => { const id = setTimeout(() => { timers.delete(id); if (!over) f(); }, ms); timers.add(id); };
  people?.attend?.(seat);

  const box = el('div', 'ci-salon', null, D.body), top = el('div', 'ci-salon-hd', null, box); el('b', null, dye ? T.salonDye : T.salonCut, top);
  const undo = el('button', null, T.salonUndo, top), keep = el('button', 'ci-salon-ok', T.salonOk, top), row = el('div', 'ci-salon-row', null, box); row.setAttribute('role', 'group');
  const cards = (dye ? H.colours.map(c => ({ colour: c, name: c })) : [...H.styles].sort((a, b) => (b.id[0] === sex) - (a.id[0] === sex))).map(h => {
    const b = el('button', dye ? 'ci-salon-dye' : 'ci-salon-cut', null, row); b.title = dye ? tr(T.salonColour) + ' ' + h.name : tr(h.name); b.setAttribute('aria-label', b.title);
    if (dye) b.style.background = h.colour; else { const t = el('i', null, null, b), k = 100 / (TILES - 1); t.style.backgroundPosition = `${h.tile % TILES * k}% ${Math.floor(h.tile / TILES) * k}%`; el('span', null, h.name, b); }
    b.onclick = () => work(b, h); return { b, h };
  });
  const mark = () => { const n = H.now; for (const { b, h } of cards) b.setAttribute('aria-pressed', String(dye ? h.colour.toLowerCase() === n.colour : h.id === n.id)); undo.disabled = busy || !H.changed; keep.disabled = busy; };
  function work(b, h) {
    if (busy || b.getAttribute('aria-pressed') === 'true') return; busy = true; box.classList.add('ci-salon-busy'); mark(); people?.attend?.(seat, true);
    const long = dye ? DYE : CUT; if (dye) cue('switch', .08, .6); else for (const t of [80, 330, 520, 860, 1050]) later(t, () => cue('shutter', .07, 2.1)); // short dry clicks stand in for scissors
    later(long * .6, () => H.put(dye ? { colour: h.colour } : { id: h.id }));
    later(long, () => { busy = false; box.classList.remove('ci-salon-busy'); people?.attend?.(seat, false); mark(); });
  }
  undo.onclick = () => { H.undo(); mark(); };
  keep.onclick = () => end();
  const key = e => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } };
  addEventListener('keydown', key, true); mark(); cards.find(c => c.b.getAttribute('aria-pressed') === 'true')?.b.scrollIntoView?.({ block: 'nearest', inline: 'center' });

  // The new hair stays when the player simply gets up. Nothing chosen: the visit stays paid for.
  function end() {
    if (over) return; over = true; for (const t of timers) clearTimeout(t); removeEventListener('keydown', key, true); box.remove(); people?.attend?.(null);
    const changed = H.changed; if (changed) H.keep(); toast(tr(changed ? T.salonDone : T.salonLater)); done(changed);
  }
  // The camera looks past the right shoulder at the face in the mirror, with a longer lens than on foot
  const { axis, at } = room.mirror, o = room.group.position, fx = Math.sin(seat.yaw), fz = Math.cos(seat.yaw), face = [seat.x + fx * .08, seat.h + .7, seat.z + fz * .08], from = [seat.x - fx * 1.0 - fz * .46, seat.h + .78, seat.z - fz * 1.0 + fx * .46]; face[axis] = 2 * at - face[axis]; let k = 0;
  function view(camera, dt, body) {
    k = Math.min(1, k + dt / .7); const s = k * k * (3 - 2 * k), p = camera.position, fov = 70 - (70 - LENS) * s; if (body) body.visible = true;
    if (s < 1) { p.lerp({ x: o.x + from[0], y: o.y + from[1], z: o.z + from[2] }, s); start.copy(camera.quaternion); } else p.set(o.x + from[0], o.y + from[1], o.z + from[2]);
    camera.up.set(0, 1, 0); camera.lookAt(o.x + face[0], o.y + face[1] - .16, o.z + face[2]); if (s < 1) camera.quaternion.slerp(start, 1 - s); // the strip covers the foot of the picture
    if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
  const start = camera.quaternion.clone();
  return { end, view, get busy() { return busy; } };
}

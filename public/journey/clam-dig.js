// Joins the clam rules (clam-core.js) to the game: where the player stands, the hands in the mud, the hole left behind, the reward. The fishing card shows it
// (city-discovery.js), with the same key: over water one casts, on bare mud one digs.
import { CLAMS, CLAM_XP, DIG_MS, bed, createClams, sign } from './clam-core.js';
import { digging, looking, page, result } from './clam-card.js';

const TOLD_MS = 6000;
const KEEP = 1.5; // metres one may shift before the last result goes away

export function createClamDig({ saved, game, key, toast, reward, save, redraw }) {
  const clams = createClams(saved);
  let spot = null, pending = null, told = null;
  const dry = ground => ground?.dry > .02 && ground.creek < .5;

  // Both the player's footing and the actual hole must be on exposed
  // mud. Turning while digging doesn't move the hole to a new position.
  function check(x, z, now = Date.now(), quiet = false) {
    const { st, mudflat } = game() || {};
    spot = null;
    if (!quiet && st?.mode === 'walk' && dry(mudflat?.at(x, z))) {
      if (pending && (pending.flat !== mudflat || Math.hypot(x-pending.x, z-pending.z) >= KEEP)) pending = null;
      const yaw = st.yaw || 0;
      const tx = pending?.x ?? x + Math.sin(yaw) * .5;
      const tz = pending?.z ?? z + Math.cos(yaw) * .5;
      const ground = mudflat.at(tx, tz);
      if (dry(ground)) spot = { x:tx, z:tz, ground, day:Math.floor((now + 324e5) / 864e5) };
    }
    if (!spot) pending = null;
    return !!spot;
  }

  function finish(at) {
    if (pending !== at) return;
    const now = Date.now(), pos = game()?.st?.pos;
    // A delayed timer may run after a teleport, mode switch or flood
    // even if the regular position poll has not run again yet.
    if (!pos || !check(pos.x, pos.z, now) || pending !== at) {
      pending = null;
      if (!pos) spot = null;
      redraw?.();
      return;
    }
    pending = null;
    const got = clams.dig(at.x, at.z, spot.ground, spot.day, now);
    if (!got) return;
    game()?.mudflat?.pit?.(at.x, at.z);
    told = { html: result(got), until: now + TOLD_MS, x: at.x, z: at.z };
    for (const name of got.news) {
      toast?.(`🐚 첫 ${name} (조개 도감 ${got.total}/${CLAMS.length}) +${CLAM_XP} XP`);
      try { reward?.(CLAM_XP, 0); } catch {}
    }
    save?.();
    redraw?.();
  }

  /** The key or the button. Returns whether it was for the clams */
  function press(now = Date.now()) {
    const pos = game()?.st?.pos;
    if (!pos || !check(pos.x, pos.z, now)) return false;
    if (pending || clams.dug(spot.x, spot.z, now)) return true;
    const at = pending = { x:spot.x, z:spot.z, flat:game().mudflat };
    told = null;
    try { game().hands?.react?.('pick_up', { arg: { k: 1 }, seconds: DIG_MS / 1000 }); } catch {}
    setTimeout(() => finish(at), DIG_MS);
    redraw?.();
    return true;
  }

  function html(now = Date.now()) {
    if (pending) return digging();
    if (!spot) return '';
    if (told && now < told.until && Math.hypot(told.x - spot.x, told.z - spot.z) < KEEP) return told.html;
    const { x, z } = spot;
    return looking(sign(bed(x, z, spot.ground, spot.day)), key.label, clams.dug(x, z, now));
  }
  return { check, press, html, page: () => page(clams, key.label), clams, get here() { return !!spot; }, get busy() { return !!pending; } };
}

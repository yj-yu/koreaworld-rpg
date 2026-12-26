// Joins the clam rules (clam-core.js) to the game: where the player stands, the hands in the mud, the hole left behind, the reward. The fishing card shows it
// (city-discovery.js), with the same key: over water one casts, on bare mud one digs.
import { CLAMS, CLAM_XP, DIG_MS, bed, createClams, sign } from './clam-core.js';
import { digging, looking, page, result } from './clam-card.js';

const TOLD_MS = 6000;
const KEEP = 1.5; // metres one may shift before the last result goes away

export function createClamDig({ saved, game, key, toast, reward, save, redraw }) {
  const clams = createClams(saved);
  let spot = null; // { x, z, ground, day }
  let busy = 0; // when the hole is done
  let told = null; // { html, until, x, z }

  /** Looks at the ground under the player. Returns whether one can dig here */
  function check(x, z, now = Date.now(), quiet = false) {
    const st = game()?.st;
    const ground = !quiet && st?.mode === 'walk' && game().mudflat?.at(x, z);
    spot = ground && ground.dry > .02 && ground.creek < .5 ? { x, z, ground, day: Math.floor((now + 324e5) / 864e5) } : null;
    return !!spot;
  }

  function finish(at) {
    busy = 0;
    const now = Date.now();
    const got = clams.dig(at.x, at.z, at.ground, at.day, now);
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
    if (busy > now) return true;
    // the hole is an arm's length in front, where the hands go
    const yaw = game().st.yaw || 0;
    const at = { ...spot, x: pos.x + Math.sin(yaw) * .5, z: pos.z + Math.cos(yaw) * .5 };
    if (clams.dug(at.x, at.z, now)) return true;
    busy = now + DIG_MS;
    told = null;
    try { game().hands?.react?.('pick_up', { arg: { k: 1 }, seconds: DIG_MS / 1000 }); } catch {}
    setTimeout(() => finish(at), DIG_MS);
    redraw?.();
    return true;
  }

  function html(now = Date.now()) {
    if (busy > now) return digging();
    if (!spot) return '';
    if (told && now < told.until && Math.hypot(told.x - spot.x, told.z - spot.z) < KEEP) return told.html;
    const yaw = game()?.st?.yaw || 0;
    const [x, z] = [spot.x + Math.sin(yaw) * .5, spot.z + Math.cos(yaw) * .5];
    return looking(sign(bed(x, z, spot.ground, spot.day)), key.label, clams.dug(x, z, now));
  }
  return { check, press, html, page: () => page(clams, key.label), clams, get here() { return !!spot; }, get busy() { return busy > Date.now(); } };
}

// Where people stand who step in between two who hit each other. The named citizens (street-reacts.js) and the walkers of the far crowd
// (ambient-fight.js) share this, so that they come from both sides and not onto one spot, whoever they are. No THREE and no DOM.
// In CCTV footage of public quarrels somebody stepped in nine times out of ten, often several (Philpot et al. 2020). MOST at once is an estimate.
const { hypot, atan2, sin, cos, abs } = Math;
export const MOST = 3, SIDE = .95, BEHIND = 1.75, BEFORE = 1.15; // people, m beside the middle of the two, m for the third, m before a player who stands alone
const there = e => (e.between = (e.between || []).filter(b => b.on()));

/** Who fights at the event e. The player's fight: who 'fist-fight', foe the player { x, z, on(), quiet() }, rival() -> { x, z, hold() } or null the citizen who
 *  hits back. A fight without the player: who { brawl: true, a: { x, z }, b: { x, z }, on(), part(dt) }; part() is called while somebody stands between them.
 *  -> { F, M, on, over } or null when e is no fight. on: F is still there, over: they have left off */
export function fightOf(e, foe, rival, dt = 0) {
  const w = e.who; if (w?.brawl) { const on = w.on(); return { F: w.a, M: on ? { x: w.b.x, z: w.b.z, hold: () => w.part?.(dt) } : null, on: true, over: !on, brawl: true }; }
  if (w !== 'fist-fight' || !foe) return null; const M = rival(); return { F: foe, M, on: foe.on(), over: !M && foe.quiet() > 5, brawl: false };
}
/** Worth stepping in at all: they are at it now. police: true when they are after the player already */
export const rages = (e, foe, police) => (e.who?.brawl ? !!e.who.on() : e.who === 'fist-fight' && !!foe?.on() && foe.quiet() <= 5 && !police());
/** `who` stands between the two (near) or not yet. One of them is enough to keep the two apart */
export function keep(e, who, M, near) { const all = there(e), me = all.find(b => b.who === who); if (me) me.near = near; if (near && M && all.find(b => b.near) === me) M.hold(); }

/** May `who` speak now? One at a time, or their words lie over each other. Asked once a frame by everybody who stepped in */
export function turn(e, who, dt) { if (there(e)[0]?.who === who) e.mute = (e.mute || 0) - dt; return !(e.mute > 0); }
/** The next line for this fight, never the one somebody has just said; and whether somebody has to say the last word yet */
export function nextLine(e, lines) { e.mute = 2.8; e.said = (e.said || 0) + 1; return lines[(e.id + e.said) % lines.length]; }
export const lastWord = e => !e.parted && (e.parted = true);

/** Is there still a place for one more at the event e of a fight? */
export const roomFor = e => there(e).length < MOST;
/** who comes along. on(): are they still at it? */
export function join(e, who, on) { there(e).push({ who, on, s: 0 }); }

/** The place of `who` (now at x, z) between the player F and M, the one who fights F (null: F stands alone). flip: the other side, when theirs is blocked.
 *  -> { x, z, cx, cz } the place and what they face */
export function placeOf(e, who, x, z, F, M, flip = false) {
  const all = there(e), me = all.find(b => b.who === who) || { s: 0 }, n = Math.max(0, all.indexOf(me));
  if (!M) {
    // before the player, each from their own direction; whoever came later leaves room for the ones before
    let a = atan2(x - F.x, z - F.z); const own = a;
    for (const b of all.slice(0, n)) if (b.a != null) { const r = atan2(sin(a - b.a), cos(a - b.a)); if (abs(r) < .9) a = b.a + (r < 0 ? -.9 : .9); }
    if (flip) a = own; me.a = a; return { x: F.x + sin(a) * BEFORE, z: F.z + cos(a) * BEFORE, cx: F.x, cz: F.z };
  }
  const cx = (F.x + M.x) / 2, cz = (F.z + M.z) / 2, l = hypot(M.x - F.x, M.z - F.z) || 1, ux = (M.z - F.z) / l, uz = (F.x - M.x) / l;
  if (!me.s) { const o = n < 2 && all.find((b, i) => i < 2 && b !== me && b.s); me.s = o ? -o.s : (x - cx) * ux + (z - cz) * uz >= 0 ? 1 : -1; }
  if (flip) me.s = -me.s; const r = me.s * (n < 2 ? SIDE : BEHIND); return { x: cx + ux * r, z: cz + uz * r, cx, cz };
}

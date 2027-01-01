// Phones: how many city builders stay. A builder that has made the first dense tiles keeps about 60 MB of emptied work space for
// good, and while the city loads it mostly waits for the page, which adds one tile at a time. Two make the first tiles. Then
//  - one leaves when no more than one tile was in hand for 3 s,
//  - a second one comes back when tiles pile up at the one that stayed, so a phone whose page is faster than its builder loses nothing,
//  - in fast flight (globalThis.__koopRush) one is enough. The page takes in no more tiles with two (5.6, and 6.1 with one, of the 9
//    around the player over 9 km, three pairs, 2026-12-25), and each holds 100 to 160 MB while it works,
//  - the one that made the first tiles is swapped for a fresh one at the next calm moment, later ones once nothing waited for 10 s.
// A builder goes only when no tile is in its hands, and a swap only when the new one is ready, so the city never waits for a start
// and a builder that cannot start (offline) leaves the old one at work.
export const USED = 8; // tiles made before a builder is worth replacing
export const PILE = 3; // tiles in the hands of a lone builder that call the second one
export function restBuilders(workers, builder, quiet, every = 1e3) {
  let idle = 0, calm = 0, pile = 0, first = true, next = null, ready = false;
  const drop = (i, ...by) => workers.splice(i, 1, ...by)[0].w.terminate();
  return setInterval(() => {
    let hand = 0; for (const b of workers) hand += b.busy;
    idle = quiet() ? idle + 1 : 0; calm = hand < 2 ? calm + 1 : 0; pile = hand >= PILE ? pile + 1 : 0;
    const one = globalThis.__koopRush;
    if (workers.length > 1) {
      if (calm < 3 && !one) return;
      const free = workers.filter(b => !b.busy).sort((a, b) => b.done - a.done)[0]; if (!free) return;
      drop(workers.indexOf(free));
    } else if (!next) {
      if (pile > 1 && !one || (workers[0].done >= USED || first) && (first ? calm > 1 : idle >= 10)) {
        ready = false; next = builder(); next.ready.then(() => { ready = true; });
      }
    } else if (ready) {
      if (pile > 1 && !one) workers.push(next); else if (!hand) drop(0, next); else return;
      next = null; first = false;
    }
  }, every);
}

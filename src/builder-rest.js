// Phones: a city builder that has made many tiles keeps about 60 MB of emptied work space for good. Once nothing has been
// waiting for 10 s a fresh builder takes its place, one at a time. The old one goes only when the new one is ready and no tile
// is in hand, so the city never waits for a start, and a builder that cannot start (offline) leaves the old one at work.
export const USED = 8; // tiles made before a builder is worth replacing
export function restBuilders(workers, builder, quiet, every = 5e3) {
  let idle = 0, next = null, ready = false;
  return setInterval(() => {
    const q = quiet(); idle = q ? idle + 1 : 0;
    if (!next) {
      if (idle > 1 && workers.some(b => b.done >= USED)) { ready = false; next = builder(); next.ready.then(() => { ready = true; }); }
    } else if (ready && q) {
      const i = workers.findIndex(b => b.done >= USED);
      workers.splice(i, 1, next)[0].w.terminate(); next = null;
    }
  }, every);
}

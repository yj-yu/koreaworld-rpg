// The chosen street, prepared behind the start screen (src/main.js calls this when the start button shows).
// Someone who read the start screen for twenty seconds waited as long after the press as someone who pressed at once: fifty
// tiles stood in line until the first frame of the world, the cars, roofs and stations were made after it, and the two largest
// pictures of the facades were asked for last. None of that needs the press. It goes on here in short pieces while the start
// screen is up and ends with the press. What is left then takes the ordinary way, which finds made what is made.
// No frame of the world runs here, nothing is drawn and the player is not moved.
//   stop()    the start button was pressed
//   here()    false once the button leads somewhere else: that place is loaded after the press, and what is made here is of no use there
//   after     what the makers wait for (the chosen citizen's own things, npc/npc-spawn.js ahead)
//   tiles()   moves the tile stream one step along and returns how many tiles are still on their way
//   prime()   gives the pages of those tiles their buffers, so that upload() can send them without a picture
//   upload()  sends one frame's share of the staged tiles and returns how many ranges still wait
//   make      the makers of the street, one after the other: together, on top of the tiles, the page's memory peaks higher
//   files     addresses only the first picture asks for, read into the browser's cache
const skipped = Symbol();
const wait = (ms, signal) => new Promise(ok => {
  const id = setTimeout(ok, ms);
  signal?.addEventListener('abort', () => clearTimeout(id), { once: true });
});

export async function streetAhead({ stop = () => false, here = () => true, after, tiles, prime, upload, make = [], files = [],
  get = (u, o) => fetch(u, o), rest = wait, clock = () => performance.now(), every = 50, stall = 8000, patience = 9000 } = {}) {
  const did = { tiles: false, sent: false, made: 0, files: 0 };
  // The module itself can arrive after the press. Do not start downloads then.
  const active = () => !stop() && here();
  if (!active()) return did;
  // A step can outlive its turn while it waits for a file. Close that turn
  // in either order, and drop the timer when the step finished first.
  const within = async (step, ms) => {
    const turn = new AbortController();
    try { return await Promise.race([step(turn.signal), rest(ms, turn.signal)]); }
    finally { turn.abort(); }
  };
  // The largest downloads first: on the start screen the line is free.
  const fetched = Promise.allSettled(files.map(async u => {
    const r = await get(u, { priority: 'low' });
    if (!r.ok) return;
    await r.arrayBuffer(); // read to the end, or the cache keeps nothing
    did.files++;
  }));
  // Step until nothing is left. A line that went away must not keep a timer going for as long as the start screen is up.
  const drain = async step => {
    let last = -1, moved = clock();
    while (active()) {
      let left;
      try { left = step(); } catch (e) { console.warn('[street ahead]', e); return false; } // the ordinary way reports it again, where it counts
      if (!left) return true;
      if (left !== last) moved = clock();
      else if (clock() - moved >= stall) return false;
      last = left;
      await rest(every);
    }
    return false;
  };
  const street = async () => {
    if (!tiles || !await drain(tiles) || !active()) return false;
    if (!upload) return true;
    // All pages of these tiles exist now. A hidden tab gives no frame: then the buffers come with the press, as before.
    try { await within(() => prime?.(), 1000); } catch { /* the first draw can prime it */ }
    did.sent = await drain(upload);
    return true;
  };
  did.tiles = await street();
  await after;
  for (const maker of make) {
    if (!active()) break;
    try {
      if (await within(maker, patience) === skipped) break;
      did.made++;
    } catch (e) { console.warn('[street ahead]', e); }
    await rest(every);
  }
  // A maker can bring more of the street (the stops, the roofs). One more round, then the timers end.
  if (did.tiles && active()) await street();
  await fetched;
  return did;
}

// The facade sheets of the depth resolve (public/app-ext/skyline-light.js), 3 MB each: the largest files of the first picture.
export const SHEETS = ['textures/cladding_tint.webp', 'textures/cladding_relief.webp'];
// What stands in the first street, with the files each one waits for (first-files.js: 'body', 'cars') and for how long at most.
// The same makers with the same waits are in the list after the press (src/main.js enterCity). Whatever acts on a key, speaks
// or ticks (the menu, the doors, the news, the economy) is made there only: the start screen may stay up for an hour.
export const MAKE = [['Traffic', 'body', 8e3], ['Fleet'], ['Rooftops', 'cars', 12e3], ['Subway', 'body', 9e3]];

// A citizen starts on a pavement near the station the game stands at, 1.2 km away at most. A pin across the city or in another
// region is moved to after the press: the tiles here would be thrown away, and cars made for this street held Busan up for 7 s.
export const NEAR = 1500;

// The game's own parts. at: where the game stands; stop, after, files as above.
export function streetOf(G, { at, stop, after, files }, W = globalThis) {
  if (W.__koopLean) return null; // a page made lighter after a lost context keeps the old order
  const { streamer, renderer, camera } = G, O = G.manifest.origin;
  // How far the button leads from here: to a pin on the map, else to the citizen on it, else nowhere.
  const away = () => { const p = W.__spawnPick || W.__bootSpawn; return p ? Math.hypot((p.lon - O.lon) * O.kx - at.x, (O.lat - p.lat) * O.kz - at.z) : 0; };
  const here = () => !W.__koopLean && !W.navigator?.connection?.saveData && away() < NEAR;
  if (!here()) return null;
  return streetAhead({
    stop, after, files, here,
    tiles: () => { streamer.update(at, null, true, camera); streamer.flushCommits(4); const q = streamer.stats(); return q.inFlight + q.queued + q.commitQueueLen; },
    prime: () => streamer.prime?.(renderer, camera),
    upload: streamer.advanceUploads && (() => {
      if (streamer.pendingUploads) streamer.advanceUploads(renderer, camera);
      return streamer.pendingUploads;
    }),
    make: MAKE.map(([name, step, ms]) => async signal => {
      if (step) await W.__koopWhen?.(step, ms);
      if (signal.aborted || stop?.() || !here()) return skipped;
      return G['ensure' + name]?.();
    }),
  });
}

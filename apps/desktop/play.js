// Scheduling belongs to the PC. The page, file names, content keys and
// deployment checks still come from the game and its regular file store.
const { totalmem, freemem, availableParallelism } = require('node:os');
const { setTimeout: delay } = require('node:timers/promises');
const { createFiles } = require('./files.js');

const MiB = 1024 * 1024;
function memoryBudget(total = totalmem(), free = freemem()) {
  const ceiling = total >= 32 * 1024 * MiB ? 256 : total >= 16 * 1024 * MiB ? 128 : 64;
  return Math.min(ceiling * MiB, Math.floor(free / 16));
}

// Only files requested by the running game enter RAM. A background pack
// can't evict the street the player is on. Identical bytes have one key.
function recent(limit) {
  const entries = new Map();
  let size = 0;
  function drop(key) {
    const b = entries.get(key);
    if (b) { size -= b.length; entries.delete(key); }
  }
  return {
    get(key) {
      const b = entries.get(key);
      if (b) { entries.delete(key); entries.set(key, b); }
      return b;
    },
    put(key, bytes) {
      if (!bytes.length || bytes.length > Math.min(limit, 8 * MiB)) return;
      drop(key);
      while (size + bytes.length > limit || entries.size >= 4096) drop(entries.keys().next().value);
      size += bytes.length;
      entries.set(key, bytes);
    },
    drop
  };
}

// Hold speculative downloads during page startup. A burst of requests
// while driving gets priority too, without waiting for the whole queue.
function priority(now = () => performance.now()) {
  let until = 0, quiet = 0, busyUntil = 0, active = 0, playing = false, recording = false;
  function held(index) {
    const time = now();
    return time < until || active >= 3 || (recording && time < busyUntil) ||
      index >= 1 && (recording || time < busyUntil) ||
      index >= 2 && (active > 0 || time < quiet);
  }
  return {
    held,
    begin() { playing = true; until = now() + 12000; },
    loaded() { until = Math.min(until, now() + 1000); },
    street() { until = now() + 6000; },
    shown() { until = 0; },
    busy() { busyUntil = now() + 3500; },
    // A burst of stalls needs even the last lane briefly. Do not shorten a
    // longer hold from an in-progress load. Foreground reads bypass both.
    stall() { until = Math.max(until, now() + 1500); busyUntil = now() + 3500; },
    // Leave one background lane while recording. Yield even that lane
    // under pressure. Foreground game requests still go straight through.
    recording(value) { recording = value; },
    async request(task) {
      active++;
      try { return await task(); }
      finally { active--; quiet = now() + 800; }
    },
    async wait(stopped, index) {
      while (!stopped() && playing && held(index)) await delay(75);
    }
  };
}

function desktopFiles({ dir, base, request, log, budget = memoryBudget(), grace = 180 }) {
  const gate = priority(), id = base + 'index.html.id';
  // Idle machines can fill packs faster. The two foreground lanes still
  // yield to a burst of three or more real game requests.
  const lanes = Math.max(4, Math.min(10, availableParallelism()));
  let probe, expires = 0, current, pending;
  // Both the file manager and the page check the same build. A slow
  // network should not make a returning player wait twice for it.
  function version() {
    if (!probe || performance.now() >= expires) {
      expires = Infinity;
      probe = request(id + '?' + Date.now()).finally(() => { expires = performance.now() + 5000; });
    }
    return probe;
  }
  const files = createFiles({ dir, base, log, memory:recent(budget), waitForPlay:gate.wait,
    get: address => address.startsWith(id + '?') ? version() : request(address) });

  // Start the real deployment check in parallel with BrowserWindow creation.
  function prime() {
    gate.begin();
    if (!pending) pending = version().then(r => r.status === 200 ? r.bytes.toString().trim() : '', () => '');
  }
  async function navigate(address) {
    if (!pending) prime();
    const check = pending;
    pending = null;
    const saved = await files.home();
    const live = saved && await Promise.race([check, delay(grace, '')]);
    if (saved && (!live || saved.build === live)) {
      // Never sweep the active files if an update is discovered after the
      // deadline. The page's own .id check handles the handover on navigation.
      current = check.then(v => !v || v === saved.build);
      return saved;
    }
    // When a release changes, don't serialize the page behind the national
    // catalog. Keep the page only after verifying it against that catalog.
    const refresh = files.refresh(0);
    try {
      const page = await request(address);
      if (page.status === 200) {
        current = refresh.then(async () => {
          await files.keepHome(page);
          return true;
        }).catch(() => false);
        return { ...page, name:'index.html' };
      }
      current = Promise.resolve(false);
      return { ...page, name:'index.html' };
    } catch (err) {
      current = Promise.resolve(false);
      throw err;
    }
  }

  async function answer(address, navigation) {
    if (!address.startsWith(base)) return null;
    const path = address.split(/[?#]/, 1)[0];
    if (path === id) return { ...await version(), name:'index.html.id' };
    // Electron's protocol handler can omit the Fetch destination and set
    // mode to cors even on the top-level document. The main frame also
    // announces the navigation before the first request.
    if ((pending || navigation) && (path === base || path === base + 'index.html')) return navigate(address);
    return gate.request(() => files.answer(address));
  }
  async function background() {
    gate.loaded();
    const revision = current;
    if (files.chosen && await revision && revision === current) return files.sync(lanes);
  }
  return { files, prime, answer, background, lanes, street:gate.street, shown:gate.shown, busy:gate.busy, stall:gate.stall, recording:gate.recording };
}

module.exports = { desktopFiles, memoryBudget, recent, priority };

// The game files on this computer. The page of the game asks for its files as on the web; what is kept here is answered from the disk,
// the rest comes from the site and is kept from then on. apps/android/.../Files.java does the same on a phone: change both together,
// tests/app-files.mjs runs the same cases through them.
//
// Files are named by their content (store/ab/<20 hex digits>), so a new version of the game only needs what really changed, a file is
// either whole or absent, and an address with the key of another version is never answered with the wrong bytes.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const digest = bytes => createHash('sha256').update(bytes).digest('hex').slice(0, 20);
// Two ways to write a key in an address (public/sw.js): the start of the hash in base64url, or v= with ten hex digits.
const fits = (query, file) => {
  const v = /(?:^|&)v=([0-9a-f]{10})$/.exec(query); if (v) return file.hash.startsWith(v[1]);
  const k = /(?:^|&)([\w-]{4,6})$/.exec(query); if (!k) return true;
  if (file.key) return file.key === k[1];
  return Buffer.from(file.hash, 'hex').toString('base64url').startsWith(k[1]);
};

function parse(text) {
  const list = { build: '', packs: [], files: new Map() };
  for (const line of text.split('\n')) {
    const f = line.split('\t');
    if (f[0] === 'build') list.build = f[1];
    else if (f[0] === 'pack') list.packs.push({ id: f[1], first: f[2] === '1', ko: f[3], en: f[4], files: 0, bytes: 0 });
    else if (f[0] === 'file') {
      const file = { path: f[1], hash: f[2], size: +f[3], pack: +f[4], key: f[5] || '' };
      if (!/^[0-9a-f]{20}$/.test(file.hash) || !list.packs[file.pack]) throw new Error('bad list');
      list.files.set(file.path, file); list.packs[file.pack].files++; list.packs[file.pack].bytes += file.size;
    }
  }
  // The last line ends with a line break: a list that was cut off is not used.
  if (!list.build || !list.files.has('index.html') || !text.endsWith('\n')) throw new Error('bad list');
  return list;
}

// get(address) -> { status, bytes }, throws without a network.
function createFiles({ dir, base, get, log = () => {} }) {
  const store = path.join(dir, 'store'), listFile = path.join(dir, 'list.txt'), wantFile = path.join(dir, 'packs.json');
  const have = new Set(), busy = new Map();
  let list = null, want = null, live = '', asked = 0, asking = null, run = null, error = '', loaded = 0;
  const where = hash => path.join(store, hash.slice(0, 2), hash);
  const aside = file => file + '.' + process.pid + '.' + (asked++) + '.part';
  const write = async (file, bytes) => { const part = aside(file); await fs.promises.writeFile(part, bytes); await fs.promises.rename(part, file); };

  for (let i = 0; i < 256; i++) {
    const d = path.join(store, i.toString(16).padStart(2, '0')); fs.mkdirSync(d, { recursive: true });
    for (const f of fs.readdirSync(d)) if (f.length === 20) have.add(f); else fs.rmSync(path.join(d, f), { force: true }); // a write that never ended
  }
  try { list = parse(fs.readFileSync(listFile, 'utf8')); } catch { list = null; }
  try { want = new Set(JSON.parse(fs.readFileSync(wantFile, 'utf8'))); } catch { want = null; }

  // Asks the site which version is live and takes its list. Never throws: without a network the last list goes on.
  let last = -1e9;
  function refresh(wait = 5000) {
    if (asking) return asking;
    if (performance.now() - last < wait) return Promise.resolve();
    return asking = (async () => {
      try {
        const id = await get(base + 'index.html.id?' + Date.now());
        if (id.status !== 200) return;
        live = id.bytes.toString().trim();
        if (list?.build === live) return;
        const r = await get(base + 'app-files.txt?' + live);
        if (r.status !== 200) return;
        const next = parse(r.bytes.toString());
        if (next.build !== live) return; // the site is just changing over
        list = next; await write(listFile, r.bytes);
        log('list', live);
      } catch (e) { live = ''; log('offline', String(e)); }
    })().finally(() => { asking = null; last = performance.now(); });
  }

  // One file from the site. Kept only if it is what the list says. Two askers share one download.
  function load(file, address) {
    let p = busy.get(file.hash);
    if (!p) {
      p = (async () => {
        const r = await get(address || base + encodeURI(file.path) + '?' + file.hash.slice(0, 8));
        if (r.status !== 200) return r;
        r.fits = r.bytes.length === file.size && digest(r.bytes) === file.hash;
        if (r.fits) {
          loaded += r.bytes.length;
          try { await write(where(file.hash), r.bytes); have.add(file.hash); } catch (e) { error = e.code === 'ENOSPC' ? 'space' : 'disk'; }
        }
        return r;
      })().finally(() => busy.delete(file.hash));
      busy.set(file.hash, p);
    }
    return p;
  }

  // The answer to an address of the game, or null when it is not a listed file of this version: then the site answers.
  async function answer(address) {
    if (!address.startsWith(base)) return null;
    const u = new URL(address), name = decodeURIComponent(u.pathname.slice(new URL(base).pathname.length)) || 'index.html';
    if (name === 'index.html') { await refresh(); if (live && list?.build !== live) return null; }
    const file = list?.files.get(name);
    if (!file || name !== 'index.html' && !fits(u.search.slice(1), file)) return null;
    if (live && list.build !== live && !/(?:^|&)(?:v=[0-9a-f]{10}|[\w-]{4,6})$/.test(u.search.slice(1))) return null; // no key, and the list is behind
    if (have.has(file.hash)) {
      try { return { status: 200, name, bytes: await fs.promises.readFile(where(file.hash)) }; } catch { have.delete(file.hash); }
    }
    const r = await load(file, address);
    return { status: r.status, name, bytes: r.bytes };
  }

  const missing = () => list && want ? [...list.files.values()].filter(f => want.has(list.packs[f.pack].id) && !have.has(f.hash)) : [];
  // Brings the ticked packs up to date. Stops at a full disk or when the network is gone, and goes on where it was.
  function sync(lanes = 16) {
    if (run) { run.lanes = lanes; return run.done; }
    const job = run = { stop: false, lanes, at: 0, todo: [] };
    error = '';
    job.done = (async () => {
      await refresh();
      job.todo = missing(); let bad = 0, n = 0;
      const lane = async () => {
        for (n++; ; ) {
          if (job.stop || error || job.at >= job.todo.length || n > job.lanes) { n--; return; }
          const file = job.todo[job.at++]; if (have.has(file.hash)) continue;
          for (let i = 1; !job.stop && !error; i++) {
            try {
              const r = await load(file);
              if (r.fits) { bad = 0; break; }
              if (r.status === 200) { error = 'changed'; break; } // a new version went live meanwhile: the next round has its list
              throw new Error('HTTP ' + r.status);
            } catch (e) {
              log('again', file.path, String(e));
              if (i === 4 || ++bad > 40) { error = 'network'; break; }
              await new Promise(done => setTimeout(done, 400 * i * i));
            }
          }
        }
      };
      await Promise.all(Array.from({ length: Math.min(job.lanes, job.todo.length) }, lane));
      if (!job.stop && !error && list && live === list.build && !missing().length) await sweep();
    })().catch(e => { error = 'disk'; log(String(e)); }).finally(() => { run = null; });
    return job.done;
  }
  const pause = () => { if (run) run.stop = true; return run?.done ?? Promise.resolve(); };

  // Drops what no version needs any more, and the packs that were given back (except where another pack has the same file).
  async function sweep(gone = '') {
    const keep = new Set(); for (const f of list.files.values()) if (list.packs[f.pack].id !== gone) keep.add(f.hash);
    for (const hash of [...have]) if (!keep.has(hash) && !busy.has(hash)) { have.delete(hash); await fs.promises.rm(where(hash), { force: true }); }
  }
  async function choose(ids) { want = new Set(typeof ids === 'string' ? ids.split(',').filter(Boolean) : ids); await write(wantFile, JSON.stringify([...want])); }
  async function remove(id) { await pause(); if (want) { want.delete(id); await choose(want); } if (list) await sweep(id); }

  function state() {
    const packs = (list?.packs || []).map(p => ({ ...p, want: want ? want.has(p.id) : p.first, haveFiles: 0, haveBytes: 0 }));
    if (list) for (const f of list.files.values()) if (have.has(f.hash)) { packs[f.pack].haveFiles++; packs[f.pack].haveBytes += f.size; }
    let free = 0; try { const s = fs.statfsSync(dir); free = s.bavail * s.bsize; } catch {}
    return { ready: !!list, build: list?.build || '', online: !!live, chosen: !!want, running: !!run, error, loaded, free, packs };
  }
  return { refresh, answer, sync, pause, choose, remove, state, get chosen() { return !!want; }, get running() { return !!run; }, get list() { return list; } };
}

module.exports = { createFiles, parse, fits, digest };

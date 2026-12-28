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

function* rows(text) {
  const list = { build: '', packs: [], files: new Map() };
  let start = 0, end;
  while ((end = text.indexOf('\n', start)) >= 0) {
    const line = text.slice(start, end); start = end + 1;
    const f = line.split('\t');
    if (f[0] === 'build') list.build = f[1];
    else if (f[0] === 'pack') list.packs.push({ id: f[1], first: f[2] === '1', ko: f[3], en: f[4], files: 0, bytes: 0 });
    else if (f[0] === 'file') {
      const file = { path: f[1], hash: f[2], size: +f[3], pack: +f[4], key: f[5] || '' };
      if (!/^[0-9a-f]{20}$/.test(file.hash) || !list.packs[file.pack] || !Number.isSafeInteger(file.size) ||
          file.size < 0 || list.files.has(file.path)) throw new Error('bad list');
      list.files.set(file.path, file); list.packs[file.pack].files++; list.packs[file.pack].bytes += file.size;
      if (!(list.files.size % 1024)) yield;
    }
  }
  // The last line ends with a line break: a list that was cut off is not used.
  if (!list.build || !list.files.has('index.html') || !text.endsWith('\n')) throw new Error('bad list');
  return list;
}

function parse(text) {
  const stream = rows(text);
  for (;;) {
    const part = stream.next();
    if (part.done) return part.value;
  }
}

// Yield between batches on a large catalog so the main process can
// serve the game's pending protocol requests and paint the file window.
async function readList(text) {
  const stream = rows(text);
  let until = performance.now() + 5;
  for (;;) {
    const part = stream.next();
    if (part.done) return part.value;
    if (performance.now() >= until) {
      await new Promise(resolve => setImmediate(resolve));
      until = performance.now() + 5;
    }
  }
}

// Defer the reverse index until a download or a visit to Game Files.
// The first frame and local entry requests never wait for these counts.
// One stored hash can stand for multiple paths and regions.
function progress(have, files) {
  const index = new Map(), packs = [];
  const cursor = files.values();
  let ready = false;
  function adjust(file, delta) {
    const pack = packs[file.pack] ??= { haveFiles:0, haveBytes:0 };
    pack.haveFiles += delta;
    pack.haveBytes += file.size * delta;
  }
  function add(file) {
    const prev = index.get(file.hash);
    if (!prev) index.set(file.hash, file);
    else if (Array.isArray(prev)) prev.push(file);
    else index.set(file.hash, [prev, file]);
    if (have.has(file.hash)) adjust(file, 1);
  }
  function update(hash, delta) {
    const entry = index.get(hash);
    if (Array.isArray(entry)) for (const file of entry) adjust(file, delta);
    else if (entry) adjust(entry, delta);
  }
  function advance(until = Infinity) {
    if (ready) return true;
    do {
      for (let i = 0; i < 256; i++) {
        const next = cursor.next();
        if (next.done) return ready = true;
        add(next.value);
      }
    } while (performance.now() < until);
    return false;
  }
  return { advance, update, packs, index };
}

// Cache readers share a directory, including while a previous reader is
// still indexing it. Never reuse another writer's destination or remove
// its partial file. Give writes from other processes one day to finish.
let nextPart = 0;
const writing = new Set();
const partName = /^[a-f0-9]{20}\.(?:(\d+)\.)?\d+\.part$/;
async function cleanPart(d, name) {
  const match = partName.exec(name);
  if (!match) return;
  const part = path.join(d, name);
  if (writing.has(part)) return;
  if (match[1] && match[1] !== String(process.pid)) {
    const stat = await fs.promises.stat(part).catch(() => null);
    if (!stat || Date.now() - stat.mtimeMs < 86400000) return;
  }
  await fs.promises.rm(part, { force:true }).catch(() => {});
}

// get(address) -> { status, bytes }, throws without a network.
function createFiles({ dir, base, get, log = () => {}, memory, waitForPlay }) {
  const store = path.join(dir, 'store'), listFile = path.join(dir, 'list.txt'), wantFile = path.join(dir, 'packs.json');
  const have = new Set(), busy = new Map();
  let list = null, want = null, live = '', asking = null, run = null, error = '', loaded = 0;
  let current;
  function stored(hash, present) {
    if (have.has(hash) === present) return;
    if (present) have.add(hash); else have.delete(hash);
    current?.update(hash, present ? 1 : -1);
  }
  function installList(data) {
    list = data;
    current = progress(have, data.files);
  }
  async function prepareProgress() {
    // A concurrent request resumes the same cursor. If the catalog is
    // replaced during a yield the next slice starts on its replacement.
    while (current && !current.advance(performance.now() + 2))
      await new Promise(resolve => setImmediate(resolve));
  }
  const where = hash => path.join(store, hash.slice(0, 2), hash);
  const write = async (file, bytes) => {
    const part = file + '.' + process.pid + '.' + nextPart++ + '.part';
    writing.add(part);
    try {
      try { await fs.promises.writeFile(part, bytes); }
      catch (e) {
        if (e.code !== 'ENOENT') throw e;
        await fs.promises.mkdir(path.dirname(file), { recursive: true });
        await fs.promises.writeFile(part, bytes);
      }
      await fs.promises.rename(part, file);
    } catch (error) {
      await fs.promises.rm(part, { force:true }).catch(() => {});
      throw error;
    } finally { writing.delete(part); }
  };

  // Only the small selection decides which window opens. Read the catalog
  // while Chromium starts. A page can use its files before the count ends.
  try { want = new Set(JSON.parse(fs.readFileSync(wantFile, 'utf8'))); } catch { want = null; }
  const catalog = fs.promises.readFile(listFile, 'utf8').then(readList).then(installList).catch(() => {});
  let counted = false, nextDir = 0;
  async function count() {
    while (nextDir < 256) {
      const d = path.join(store, (nextDir++).toString(16).padStart(2, '0'));
      let names;
      try { names = await fs.promises.readdir(d); }
      catch (e) {
        if (e.code === 'ENOENT') await fs.promises.mkdir(d, {recursive:true}).catch(() => {});
        continue;
      }
      for (const name of names) {
        if (/^[a-f0-9]{20}$/.test(name)) stored(name, true);
        else if (name.endsWith('.part')) await cleanPart(d, name);
      }
    }
  }
  const ready = Promise.all([catalog, count(), count()]).then(() => { counted = true; });

  // Asks the site which version is live and takes its list. Never throws: without a network the last list goes on.
  let last = -1e9;
  function refresh(wait = 5000) {
    if (asking) return asking;
    if (performance.now() - last < wait) return Promise.resolve();
    return asking = (async () => {
      try {
        const [id] = await Promise.all([get(base + 'index.html.id?' + Date.now()), catalog]);
        if (id.status !== 200) return;
        live = id.bytes.toString().trim();
        if (list?.build === live) return;
        const r = await get(base + 'app-files.txt?' + live);
        if (r.status !== 200) return;
        const next = await readList(r.bytes.toString());
        if (next.build !== live) return; // the site is just changing over
        installList(next);
        await write(listFile, r.bytes);
        log('list', live);
      } catch (e) { live = ''; await ready; log('offline', String(e)); }
    })().finally(() => { asking = null; last = performance.now(); });
  }

  // One file from the site. A page or a download can be first to ask.
  function load(file, address, fetched) {
    let p = busy.get(file.hash);
    if (!p) {
      p = (async () => {
        const r = fetched || await get(address || base + encodeURI(file.path) + '?' + file.hash.slice(0, 8));
        if (r.status !== 200) return r;
        r.fits = r.bytes.length === file.size && digest(r.bytes) === file.hash;
        if (r.fits) {
          loaded += r.bytes.length;
          try { await write(where(file.hash), r.bytes); stored(file.hash, true); } catch (e) { error = e.code === 'ENOSPC' ? 'space' : 'disk'; }
        }
        return r;
      })().finally(() => busy.delete(file.hash));
      busy.set(file.hash, p);
    }
    return p;
  }

  const reading = new Map();
  async function local(file) {
    if (!file || counted && !have.has(file.hash)) return;
    const hit = memory?.get(file.hash);
    if (hit) return hit;
    if (reading.has(file.hash)) return reading.get(file.hash);
    const p = fs.promises.readFile(where(file.hash)).then(bytes => {
      if (bytes.length !== file.size || file.path === 'index.html' && digest(bytes) !== file.hash) {
        stored(file.hash, false);
        return;
      }
      stored(file.hash, true);
      memory?.put(file.hash, bytes);
      return bytes;
    }).catch(() => { stored(file.hash, false); }).finally(() => reading.delete(file.hash));
    reading.set(file.hash, p);
    return p;
  }
  async function home() {
    await catalog;
    const version = list, bytes = await local(version?.files.get('index.html'));
    if (!bytes || list !== version) return;
    // Only read versioned entry assets already on disk. They share both
    // in-flight reads and the bounded cache with requests from the page.
    let left = 8 * 1024 * 1024, count = 0;
    if (memory) for (const [,name] of bytes.toString().matchAll(/(?:src|href)="\.\/(assets\/[\w.-]+\.(?:js|css|json))"/g)) {
      const file = version.files.get(name);
      if (file && file.size <= left && count < 16) {
        left -= file.size;
        count++;
        void local(file);
      }
    }
    return { name: 'index.html', status: 200, build: version.build, bytes };
  }
  async function keepHome(response) {
    const file = list?.files.get('index.html');
    if (file && !have.has(file.hash)) await load(file, undefined, response);
  }

  // The answer to an address of the game, or null when it is not a listed file of this version: then the site answers.
  async function answer(address) {
    if (!address.startsWith(base)) return null;
    const u = new URL(address), name = decodeURIComponent(u.pathname.slice(new URL(base).pathname.length)) || 'index.html';
    if (name === 'index.html') { await refresh(); if (live && list?.build !== live) return null; }
    else await catalog;
    const file = list?.files.get(name);
    if (!file || name !== 'index.html' && !fits(u.search.slice(1), file)) return null;
    if (live && list.build !== live && !/(?:^|&)(?:v=[0-9a-f]{10}|[\w-]{4,6})$/.test(u.search.slice(1))) return null; // no key, and the list is behind
    const bytes = await local(file);
    if (bytes) return { status: 200, name, bytes };
    const r = await load(file, address);
    if (r.fits) memory?.put(file.hash, r.bytes);
    return { status: r.status, name, bytes: r.bytes };
  }

  const wanted = p => want ? want.has('*') || want.has(p.id) : p.first;
  const complete = () => !list || !want || list.packs.every((p, i) =>
    !wanted(p) || p.files === (current.packs[i]?.haveFiles ?? 0));
  // Pull from a shared cursor only after the foreground gate opens.
  // A sparse update may have just one missing file near the end of the
  // catalog. Bound each lane's search and yield even in that case.
  function takeFile(job) {
    for (let i = 0; i < 128; i++) {
      const item = job.todo.next();
      if (item.done) { job.todo = null; return; }
      const file = item.value;
      if (wanted(list.packs[file.pack]) && !have.has(file.hash)) return file;
    }
  }
  // Brings the ticked packs up to date. Stops at a full disk or when the network is gone, and goes on where it was.
  function sync(lanes = 16) {
    if (run) { run.lanes = lanes; return run.done; }
    const job = run = { stop: false, lanes, todo: null };
    error = '';
    job.done = (async () => {
      await Promise.all([ready, refresh()]);
      if (!list || !want || job.stop) return;
      await prepareProgress();
      if (job.stop) return;
      const version = list;
      job.todo = complete() ? null : version.files.values();
      let bad = 0, n = 0;
      const ended = () => job.stop || error || !job.todo || version !== list;
      const lane = async (_, index) => {
        for (n++; ; ) {
          if (ended() || n > job.lanes) { n--; return; }
          if (waitForPlay) await waitForPlay(ended, index);
          if (ended() || n > job.lanes) { n--; return; }
          const file = takeFile(job);
          if (!file) {
            if (job.todo) await new Promise(resolve => setImmediate(resolve));
            continue;
          }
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
      if (job.todo) await Promise.all(Array.from({ length: Math.min(job.lanes, version.files.size) }, lane));
      if (!job.stop && !error && version === list && live === list.build && complete()) await sweep();
    })().catch(e => { error = 'disk'; log(String(e)); }).finally(() => { run = null; });
    return job.done;
  }
  const pause = () => { if (run) run.stop = true; return run?.done ?? Promise.resolve(); };

  // Drops what no version needs any more, and the packs that were given back (except where another pack has the same file).
  async function sweep(gone = '') {
    const version = list, keep = f => version.packs[f.pack].id !== gone;
    let i = 0;
    for (const hash of have) {
      if (++i % 1024 === 0) await new Promise(resolve => setImmediate(resolve));
      if (list !== version) return;
      const file = current.index.get(hash);
      if (busy.has(hash) || file && (!gone || (Array.isArray(file) ? file.some(keep) : keep(file)))) continue;
      stored(hash, false);
      memory?.drop(hash);
      await fs.promises.rm(where(hash), { force: true });
    }
  }
  async function choose(ids) { want = new Set(typeof ids === 'string' ? ids.split(',').filter(Boolean) : ids); await write(wantFile, JSON.stringify([...want])); }
  async function country() {
    await ready;
    if (!list) throw Error('Missing game file list');
    // Keep the individual IDs readable by older desktop versions too.
    await choose(['*', ...list.packs.map(p => p.id)]);
    // Expanding a download must not hold the Play button behind a slow
    // request already on the wire. Existing workers share the new queue.
    if (run && !run.stop) run.todo = list.files.values();
  }
  async function remove(id) {
    await Promise.all([ready, pause()]);
    if (want) {
      if (list && want.delete('*')) for (const p of list.packs) want.add(p.id);
      want.delete(id);
      await choose(want);
    }
    if (list) {
      await prepareProgress();
      await sweep(id);
    }
  }

  function state() {
    current?.advance();
    const packs = (list?.packs || []).map((p, i) => ({ ...p, want:wanted(p), haveFiles:0, haveBytes:0, ...current.packs[i] }));
    let free = 0; try { const s = fs.statfsSync(dir); free = s.bavail * s.bsize; } catch {}
    return { ready: !!list, build: list?.build || '', online: !!live, chosen: !!want, running: !!run, error, loaded, free, packs };
  }
  return { ready, home, keepHome, refresh, answer, sync, pause, choose, country, remove, state, prepareProgress,
    get chosen() { return !!want; }, get running() { return !!run; }, get list() { return list; } };
}

module.exports = { createFiles, parse, fits, digest };

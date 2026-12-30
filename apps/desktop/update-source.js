// Only published KO-OP releases can supply an app update. The game page,
// a local preview and a saved hint cannot choose a URL, hash or file name.
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { installerName, indexFile, validIndex, ranges, limit } = require('./update-blocks.js');
const { savedBytes, sha256 } = require('./download.js');

const repo = 'yj-yu/koreaworld-rpg';
const feed = 'https://api.github.com/repos/' + repo + '/releases?per_page=10';
const stable = /^(?:0|[1-9]\d{0,5})(?:\.(?:0|[1-9]\d{0,5})){2}$/;
const MiB = 1024 ** 2;
const interval = 12 * 3600 * 1000;

function newer(candidate, current) {
  if (typeof candidate !== 'string' || !stable.test(candidate) || !stable.test(current)) return false;
  const a = candidate.split('.'), b = current.split('.');
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return +a[i] > +b[i];
  return false;
}

function releaseFor(rows, current, platform, arch) {
  if (!Array.isArray(rows) || !stable.test(current)) throw Error('release');
  let found;
  for (const row of rows) {
    if (row?.draft !== false || row.prerelease !== false || !Array.isArray(row.assets)) continue;
    const tag = row.tag_name;
    if (typeof tag !== 'string' || !/^(app|pc)-v/.test(tag)) continue;
    const version = tag.slice(tag.indexOf('-v') + 2);
    if (!newer(version, found?.version || current)) continue;
    const name = installerName(version, platform, arch);
    if (!name) continue;
    function asset(filename, max) {
      const item = row.assets.find(a => a?.name === filename && a.state === 'uploaded');
      if (!item || !Number.isSafeInteger(item.size) || item.size <= 0 || item.size > max ||
          typeof item.digest !== 'string' || !/^sha256:[a-f0-9]{64}$/.test(item.digest)) return;
      return { name:filename, size:item.size, hash:item.digest.slice(7),
        url:'https://github.com/' + repo + '/releases/download/' + tag + '/' + filename };
    }
    // Repacking a disk image can move nearly all compressed sectors. The
    // universal ZIP already ships the same app with each file compressed
    // separately. Prefer it for updates when its matching index is present.
    if (platform === 'darwin') {
      const zip = installerName(version, platform, arch, 'zip');
      const setup = asset(zip, limit), index = asset(zip + '.blocks.json', 3 * MiB);
      if (setup && index) {
        found = { version, setup, index };
        continue;
      }
    }
    const setup = asset(name, limit);
    if (row.assets.some(a => a?.name === name)) {
      found = { version, setup, index:asset(name + '.blocks.json', 3 * MiB) };
    }
  }
  if (found && !found.setup) throw Error('integrity');
  return found;
}

// GitHub redirects each range to an expiring download. Reuse that URL for
// this transfer only. Never forward cookies, credentials or a game referrer.
function releaseRequest(fetcher = fetch) {
  let saved;
  return async (url, init) => {
    const get = address => fetcher(address, { ...init, credentials:'omit', cache:'no-store', redirect:'manual',
      headers:{ ...init.headers, 'User-Agent':'KO-OP-Desktop' } });
    if (saved?.url === url) {
      const response = await get(saved.to);
      if (response.ok) return response;
      await response.body?.cancel();
      saved = undefined;
    }
    const response = await get(url);
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    await response.body?.cancel();
    const to = new URL(response.headers.get('location'));
    if (url === feed || to.protocol !== 'https:' || to.username || to.password || to.port ||
        !['release-assets.githubusercontent.com', 'objects.githubusercontent.com'].includes(to.hostname)) throw Error('network');
    saved = { url, to:to.href };
    return get(saved.to);
  };
}

async function readJson(response, max, spec) {
  if (response.status !== 200 || Number(response.headers.get('content-length')) > max) {
    await response.body?.cancel();
    throw Error('network');
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of response.body) {
    length += chunk.length;
    if (length > max) throw Error('size');
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  if (spec && (length !== spec.size || createHash('sha256').update(bytes).digest('hex') !== spec.hash)) throw Error('integrity');
  return JSON.parse(bytes.toString('utf8'));
}

// The small disk cache may only set a menu hint. Always get a fresh release
// before offering an installer, even if we have a complete one on disk.
async function check(request, { dir, current, platform, arch }, signal, automatic, now = Date.now()) {
  const file = path.join(dir, 'check.json');
  const hint = automatic && await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
  const same = hint?.current === current;
  const version = same && newer(hint.version, current) ? hint.version : undefined;
  if (same && now >= hint.time && now - hint.time < interval) return { version };
  const headers = { Accept:'application/vnd.github+json' };
  if (same && /^(W\/)?"[a-zA-Z0-9_-]{1,128}"$/.test(hint.etag)) headers['If-None-Match'] = hint.etag;
  const r = await request(feed, { headers, signal:AbortSignal.any([signal, AbortSignal.timeout(12000)]) });
  const cached = r.status === 304 && headers['If-None-Match'];
  const release = cached ? { version } : releaseFor(await readJson(r, 2 * MiB), current, platform, arch);
  const etag = cached || r.headers.get('etag');
  await fs.writeFile(file, JSON.stringify({ current, time:now, version:release?.version, etag }), { mode:0o600 }).catch(() => {});
  return release;
}

async function verified(file, setup, signal) {
  return await savedBytes(file) === setup.size && await sha256(file, signal) === setup.hash;
}

async function seedFile(options, chosen, setup) {
  const { dir, downloads, current, platform, arch } = options;
  const name = installerName(current, platform, arch, path.extname(setup.name).slice(1));
  const paths = chosen ? [chosen] : [path.join(dir, name), path.join(downloads, name)];
  for (const file of paths) {
    const stat = await fs.lstat(file).catch(() => null);
    if (stat?.isFile() && stat.size > 0 && stat.size <= limit) return file;
  }
}

async function prepare(request, options, release, signal, chosen) {
  const { setup, index } = release;
  const file = path.join(options.dir, setup.name);
  const part = path.join(options.dir, setup.hash + '.part');
  if (await verified(file, setup, signal)) return { file, ready:true };
  const saved = await savedBytes(part);
  const offset = saved <= setup.size && chosen !== false ? saved : 0;
  const plan = { file, part, offset, receive:setup.size - offset };
  if (index && plan.receive > index.size && chosen !== false) {
    const source = await seedFile(options, chosen, setup);
    if (!source) plan.canChoose = true;
    else try {
      const r = await request(index.url, { signal:AbortSignal.any([signal, AbortSignal.timeout(15000)]) });
      const next = await readJson(r, index.size, index);
      if (validIndex(next, setup)) {
        const spans = ranges(await indexFile(source, signal), next);
        let reuse = 0;
        for (const span of spans) {
          if (span.local !== undefined) reuse += Math.max(0, span.end - Math.max(offset, span.start));
        }
        if (reuse > 0) Object.assign(plan, { source, spans, receive:plan.receive - reuse, reuse });
      }
    } catch {
      // An old installer or its optional index may be missing. Show the
      // full cost and wait for consent before transferring the installer.
      signal.throwIfAborted();
    }
  }
  plan.requireRange = plan.receive < setup.size && chosen !== false;
  return plan;
}

async function space(dir, setup, plan, platform) {
  const stat = await fs.statfs(dir);
  const reserve = (platform === 'win32' ? 512 : 1024) * MiB;
  return Math.max(0, reserve + setup.size - plan.offset - stat.bsize * stat.bavail);
}

// Only remove our own superseded setup files. Keep the current one as
// the next source. Downloads, saved games, regional packs and AI stay put.
async function tidy({ dir, current, platform, arch }, part) {
  for (const name of await fs.readdir(dir)) {
    const version = /^KO-OP-([0-9.]+)-/.exec(name)?.[1];
    const format = path.extname(name).slice(1);
    if ((version && newer(current, version) && installerName(version, platform, arch, format) === name) ||
        (part && /^[a-f0-9]{64}\.part$/.test(name) && path.basename(part) !== name)) {
      await fs.unlink(path.join(dir, name)).catch(() => {});
    }
  }
}

module.exports = { newer, releaseFor, releaseRequest, check, prepare, space, verified, tidy, interval };

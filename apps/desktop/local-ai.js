// Optional local text inference. The renderer can select a known model,
// never a path, an executable, a URL, a port or command line arguments.
const { createHash, randomBytes } = require('node:crypto');
const { createReadStream } = require('node:fs');
const fs = require('node:fs/promises');
const { execFile, spawn } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');
const { promisify } = require('node:util');
const { setTimeout: delay } = require('node:timers/promises');

const version = 'b13728';
const archives = {
  'win32-x64':['win-cpu-x64.zip', 27792210, '3e924e1cdf2bbcd260e8e3083f9f16cffe32e405c8a1c4cbbb6e6231cf2df139'],
  'linux-x64':['ubuntu-x64.tar.gz', 24831947, 'c3522f56f9283d598c215741ce1e3ef1fc9f1e04ddd056a886d3e3daa7562e47'],
  'darwin-arm64':['macos-arm64.tar.gz', 17924230, 'df626b088e14647286116514fdb5080e6a1081f13530ef4d0db2d0e0ec61a96c'],
};
// Verify the executable again before launching a previously installed
// engine. Hashes come from the three pinned release archives above.
const servers = {
  'win32-x64':'3b71e2d26b77abddc452c032266e3d9e730decdf1e80970dbf63f574abe07779',
  'linux-x64':'174d25468550ac45688c88bc0489eb6aedfa1dda5ad8f4fccc344eaaed29623e',
  'darwin-arm64':'b98ac18a32c1f421253cdf26b304884469a9f40f585d1bab8579544ca3a3108f',
};
const models = {
  small:{ name:'Qwen3-1.7B', revision:'d7f544eead698dbd1f15126ef60b45a1e1933222', size:1107409472,
    hash:'b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897' },
  large:{ name:'Qwen3-4B-Instruct-2507', revision:'a06e946bb6b655725eafa393f4a9745d460374c9', size:2497281120,
    hash:'3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597' },
};
const bytes = async name => (await fs.stat(name).catch(() => null))?.size || 0;
async function sha256(file, signal) {
  const hash = createHash('sha256');
  for await (const b of createReadStream(file, {signal, highWaterMark:1024 * 1024})) hash.update(b);
  return hash.digest('hex');
}

// A partial is never executable or loadable. Recheck every byte after
// a resume, including the prefix left by an earlier process.
async function download(fetcher, file, spec, signal, progress) {
  const part = file + '.part';
  let offset = await bytes(part);
  if (offset > spec.size) { await fs.unlink(part); offset = 0; }
  while (offset < spec.size) {
    signal.throwIfAborted();
    const end = Math.min(offset + 16 * 1024 * 1024, spec.size) - 1;
    const r = await fetcher(spec.url, {
      headers:{ Range:'bytes=' + offset + '-' + end, 'Accept-Encoding':'identity' },
      signal:AbortSignal.any([signal, AbortSignal.timeout(240000)]), credentials:'omit', cache:'no-store',
    });
    if (r.status === 200) offset = 0;
    else if (r.status !== 206 || r.headers.get('content-range') !== 'bytes ' + offset + '-' + end + '/' + spec.size) {
      await r.body?.cancel();
      throw Error('network');
    }
    const stream = await fs.open(part, offset ? 'a' : 'w', 0o600);
    try {
      for await (const chunk of r.body) {
        signal.throwIfAborted();
        if (offset + chunk.length > spec.size) throw Error('integrity');
        await stream.writeFile(chunk);
        offset += chunk.length;
        progress(offset);
      }
    } finally { await stream.close(); }
    if (offset !== (r.status === 200 ? spec.size : end + 1)) throw Error('network');
  }
  progress(offset);
  if (await sha256(part, signal) !== spec.hash) {
    await fs.unlink(part);
    throw Error('integrity');
  }
  signal.throwIfAborted();
  await fs.rename(part, file);
}

const modelFile = spec => spec.name + '-Q4_K_M.gguf';

// On x64 both models can read their mapped weights directly. The 4B
// runtime peaked near 4.5 GiB with repacking, 2.9 GiB without. Allow the
// faster warm turns only with room left for the running city. Choose
// once when starting the server, never restart it as memory fluctuates.
function cpuOptions(model, arch = process.arch, available = os.availableParallelism(), free = os.freemem()) {
  const threads = String(Math.max(1, Math.min(5, Math.floor(available / 2))));
  const args = ['--threads',threads,'--threads-batch',threads,'--prio','-1','--n-gpu-layers','0'];
  // One local request at a time. Keep a second handler for a stream
  // that is closing. On CPU-only x64 the context and offload are fixed,
  // so the engine can skip its extra device fitting pass at startup.
  args.push('--threads-http','2');
  if (arch === 'x64') args.push('--fit','off');
  const file = path.basename(model);
  if (arch === 'x64' && (file === modelFile(models.small) ||
      file === modelFile(models.large) && free < 8 * 1024 ** 3)) args.push('--no-repack');
  return args;
}

function inference() {
  let active;
  function close() {
    const unit = active;
    if (!unit) return;
    active = null;
    clearTimeout(unit.idle);
    unit.stop.abort();
    unit.child.kill();
    const force = setTimeout(() => { if (unit.child.exitCode == null) unit.child.kill('SIGKILL'); }, 2500);
    unit.child.once('exit', () => clearTimeout(force));
    force.unref();
  }
  function launch(executable, model) {
    const key = randomBytes(32).toString('hex');
    const env = { LLAMA_API_KEY:key };
    for (const name of ['SystemRoot', 'SystemDrive', 'TMPDIR', 'TEMP', 'TMP', 'HOME', 'USERPROFILE', 'PATH', 'LANG'])
      if (process.env[name]) env[name] = process.env[name];
    const child = spawn(executable, ['--host','127.0.0.1','--port','0','-m',model,'--alias','koop',
      '--offline','--no-mmproj','--no-webui','--no-slots','--reasoning','off','--no-warmup',
      '--parallel','1',...cpuOptions(model),'--ctx-size','3072','--cache-ram','0'],
    { cwd:path.dirname(executable), env, windowsHide:true, stdio:['ignore','pipe','pipe'] });
    const stop = new AbortController();
    const unit = active = { child, stop, key, model };
    unit.ready = new Promise((resolve, reject) => {
      let log = '';
      const scan = data => {
        log = (log + data).slice(-4096);
        const port = /listening on http:\/\/(?:localhost|127\.0\.0\.1):(\d+)(?=\s)/.exec(log)?.[1];
        if (!port) return;
        child.stdout.off('data', scan); child.stderr.off('data', scan);
        child.stdout.resume(); child.stderr.resume();
        log = '';
        resolve('http://127.0.0.1:' + port);
      };
      child.stdout.on('data', scan); child.stderr.on('data', scan);
      const failed = () => {
        clearTimeout(unit.idle);
        stop.abort();
        if (active === unit) active = null;
        reject(Error('engine'));
      };
      child.once('error', failed); child.once('exit', failed);
      stop.signal.addEventListener('abort', () => reject(Error('engine')), {once:true});
    });
    return unit;
  }
  function prepare(executable, model) {
    if (active) return;
    const unit = launch(executable, model);
    // A draft can be abandoned or the panel closed before startup.
    // No HTTP request, prompt or sampling happens until chat().
    unit.ready.catch(() => { if (active === unit) close(); });
    unit.idle = setTimeout(close, 30000);
  }
  async function chat(executable, model, messages, signal, partial, sentence) {
    if (active && active.model !== model) close();
    const unit = active || launch(executable, model);
    clearTimeout(unit.idle);
    const limit = AbortSignal.any([signal, unit.stop.signal, AbortSignal.timeout(120000)]);
    const cancel = () => { if (active === unit) close(); };
    limit.addEventListener('abort', cancel, { once:true });
    try {
      const url = await unit.ready;
      const headers = { Authorization:'Bearer ' + unit.key, 'Content-Type':'application/json' };
      const request = { method:'POST', headers, signal:limit, redirect:'error',
        body:JSON.stringify({ model:'koop', messages, max_tokens:sentence ? 64 : 128,
          temperature:sentence ? .25 : .55, ...(sentence && { repeat_penalty:1.04 }), stream:true }) };
      let response;
      for (;;) {
        response = await fetch(url + '/v1/chat/completions', request);
        if (response.status !== 503) break;
        await response.body?.cancel();
        await delay(250, undefined, { signal:limit });
      }
      if (!response.ok) throw Error('engine');
      // Coalesce fast token bursts. The first token and the final reply
      // remain immediate. Each intermediate IPC otherwise scrolls the UI.
      let buffer = '', reply = '', next = 0, sent = 0;
      const decoder = new TextDecoder();
      stream: for await (const chunk of response.body) {
        const lines = (buffer + decoder.decode(chunk, {stream:true})).split('\n');
        buffer = lines.pop();
        for (const line of lines) {
          if (!line.startsWith('data: ') || line.includes('[DONE]')) continue;
          const text = JSON.parse(line.slice(6)).choices?.[0]?.delta?.content;
          if (typeof text !== 'string' || !text) continue;
          reply += text;
          // The resident window reviews a whole sentence before showing
          // it. Close only this HTTP stream once that sentence is complete.
          // Leave the model available for the next turn on this machine.
          if (sentence) {
            const complete = sentence(reply);
            if (complete) { reply = complete; break stream; }
            continue;
          }
          const now = performance.now();
          if (now >= next) {
            partial(reply);
            sent = reply.length;
            next = now + 80;
          }
        }
      }
      if (!reply.trim()) throw Error('empty');
      if (!sentence && reply.length > sent) partial(reply);
      return reply.trim();
    } finally {
      limit.removeEventListener('abort', cancel);
      if (active === unit) unit.idle = setTimeout(close, 60000);
    }
  }
  return { close, chat, prepare, using:model => active?.model === model };
}

// Both the F8 panel and the final check before download must count the
// unpacking allowance, the existing partial and the same free space reserve.
function installBytes({ installed, partial = 0, size }, engine) {
  if (installed && engine) return 0;
  return 512 * 1024 * 1024 + (engine ? 0 : 120000000) +
    (installed ? 0 : Math.max(0, size - partial));
}

function localAi(dir, fetcher = fetch) {
  const platform = process.platform + '-' + process.arch;
  const runtime = archives[platform];
  const bin = path.join(dir, version);
  const exe = process.platform === 'win32' ? path.join(bin, 'llama-server.exe') : path.join(bin, 'llama-' + version, 'llama-server');
  const modelPath = spec => path.join(dir, modelFile(spec));
  const runner = inference();
  let op, selected, problem, task = '', received = 0, total = 0;
  const verified = new Map();
  let warming;
  async function identity(file) {
    const s = await fs.stat(file, {bigint:true});
    return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join('/');
  }
  async function check(id, signal) {
    const spec = models[id], file = modelPath(spec);
    if (!await bytes(exe) || await bytes(file) !== spec.size) throw Error('missing');
    if (await sha256(exe, signal) !== servers[platform]) throw Error('integrity');
    const before = await identity(file);
    signal.throwIfAborted();
    if (verified.get(id) === before) return;
    runner.close();
    if (await sha256(file, signal) !== spec.hash || await identity(file) !== before) throw Error('integrity');
    signal.throwIfAborted();
    verified.set(id, before);
  }
  function unload() {
    warming?.controller.abort();
    warming = undefined;
    runner.close();
  }
  function prepare(id) {
    if (!runtime || op || warming || !Object.hasOwn(models,id)) return;
    const spec = models[id], file = modelPath(spec);
    if (runner.using(file) || os.freemem() < 2 * spec.size + 512 * 1024 ** 2) return;
    unload();
    selected = id;
    const controller = new AbortController();
    const job = warming = { controller, ready:check(id,controller.signal) };
    job.ready.then(() => {
      if (warming === job && !op) runner.prepare(exe, file);
    }).catch(() => {
      // A failed preflight is silent. A submitted question checks again
      // or reports the error from the shared check below.
    }).finally(() => { if (warming === job) warming = undefined; });
  }
  async function state() {
    const disk = await fs.statfs(path.dirname(dir));
    const engine = !!await bytes(exe);
    const list = [];
    for (const [id, spec] of Object.entries(models)) {
      const file = modelPath(spec);
      const installed = await bytes(file) === spec.size;
      const row = { id, name:spec.name, size:spec.size, installed, partial:await bytes(file + '.part') };
      list.push({ ...row, required:installBytes(row, engine) });
    }
    return { supported:!!runtime, task, selected, received, total, problem, list, free:disk.bavail * disk.bsize, engine };
  }
  async function installRuntime(signal) {
    if (await bytes(exe)) return;
    const [suffix, size, hash] = runtime, name = 'llama-' + version + '-bin-' + suffix;
    const file = path.join(dir, name);
    task = 'runtime'; total = size; received = 0;
    if (await bytes(file) !== size || await sha256(file, signal) !== hash) {
      const url = 'https://github.com/ggml-org/llama.cpp/releases/download/' + version + '/' + name;
      await download(fetcher, file, { url, size, hash }, signal, n => { received = n; });
    }
    const stage = await fs.mkdtemp(path.join(dir, 'unpack-'));
    try {
      const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : '/usr/bin/tar';
      await promisify(execFile)(tar, ['-xf', file, '-C', stage], {signal, windowsHide:true});
      const server = path.join(stage, path.relative(bin, exe));
      if (!(await bytes(server)) || await sha256(server, signal) !== servers[platform]) throw Error('engine');
      if (process.platform !== 'win32') await fs.chmod(server, 0o700);
      signal.throwIfAborted();
      if (!await bytes(exe)) await fs.rm(bin, {recursive:true, force:true});
      await fs.rename(stage, bin);
      await fs.unlink(file);
    } finally { await fs.rm(stage, { force:true, recursive:true }); }
  }
  async function run(action, id, messages, partial, sentence) {
    if (!runtime || op || !Object.hasOwn(models, id)) return;
    if (id !== selected || action !== 'chat') unload();
    const draft = warming;
    op = draft?.controller || new AbortController();
    const { signal } = op, spec = models[id], file = modelPath(spec);
    task = 'check'; received = total = 0; problem = '';
    selected = id;
    try {
      await fs.mkdir(dir, {recursive:true, mode:0o700});
      if (action === 'remove') {
        for (const f of [file, file + '.part']) await fs.rm(f, {force:true});
        verified.delete(id);
        if (!(await state()).list.some(m => m.installed || m.partial)) {
          await fs.rm(bin, {force:true, recursive:true, maxRetries:3});
          const archive = path.join(dir, 'llama-' + version + '-bin-' + runtime[0]);
          for (const f of [archive, archive + '.part']) await fs.rm(f, {force:true});
        }
        return;
      }
      if (action === 'install') {
        const s = await state(), row = s.list.find(a => a.id === id);
        if (s.free < row.required) throw Error('space');
        await installRuntime(signal);
        if (!row.installed) {
          task = 'model'; total = spec.size; received = row.partial;
          const url = 'https://huggingface.co/unsloth/' + spec.name + '-GGUF/resolve/' + spec.revision + '/' + path.basename(file);
          await download(fetcher, file, { ...spec, url }, signal, n => { received = n; });
          verified.set(id, await identity(file));
        }
        return;
      }
      if (action !== 'chat') throw Error('missing');
      await (draft?.ready || check(id,signal));
      signal.throwIfAborted();
      task = 'chat';
      return await runner.chat(exe, file, messages, signal, partial, sentence);
    } catch (err) {
      problem = signal.aborted ? '' : err.code === 'ENOSPC' ? 'space' :
        ['engine','missing','empty','space','integrity'].includes(err.message) ? err.message : task === 'chat' ? 'engine' : 'network';
    } finally { op = null; task = ''; }
  }
  function close() { op?.abort(); unload(); }
  return { state, run, close, unload, prepare };
}

module.exports = { localAi, download, cpuOptions, installBytes };

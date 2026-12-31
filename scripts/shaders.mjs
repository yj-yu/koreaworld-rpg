// Shader and traffic tables, kept as sources that merge line by line.
//
// The game loads two one-line JSON files, public/data/streamer-shaders.json and public/data/traffic-meta.json.
// Two branches that edit a one-line file always conflict, so git keeps data/shaders/<name>/ instead:
// index.json holds the tables, one entry per line, and every longer shader has a .glsl file of its own.
// The JSON files are built here, byte for byte as before, and are not tracked by git.
//
//   npm run shaders              sync both ways: whichever side was edited updates the other
//   npm run shaders -- --check   only report whether the two sides agree
//
// The build, the dev server, npm install and scripts/ci-tests.mjs run the sync themselves. Edit either side: the .glsl
// file by hand, or the JSON with a scripts/patches/*.mjs script. Commit data/shaders. When both sides changed, the
// edits are merged like any other text, and so is a branch that still carries an edited one-line file.
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const names = ['streamer-shaders', 'traffic-meta'];
export const sourceOf = /^data\/shaders\/([\w-]+)\//;
const project = fileURLToPath(new URL('..', import.meta.url));
const paths = (root, name) => ({
  json: join(root, 'public/data', name + '.json'),
  dir: join(root, 'data/shaders', name),
  last: join(root, '.cache/shaders', name + '.json'),
});

// Text format. A backslash at the end of a line joins it with the next one, as in GLSL itself. The final newline of a
// file is not part of the shader.
const breakAt = 120;
function wrap(line) {
  if (line.length <= breakAt || line.startsWith('#') || line.includes('//')) return line;
  const parts = [];
  let depth = 0, from = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const c = line[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (depth === 0 && (c === ';' || c === '{' || c === '}')) { parts.push(line.slice(from, i + 1)); from = i + 1; }
  }
  return [...parts, line.slice(from)].join('\\\n');
}
const toText = code => code.split('\n').map(wrap).join('\n') + '\n';
const toCode = text => text.replaceAll('\r\n', '\n').replace(/\n$/, '').replaceAll('\\\n', '');

const isShader = value => typeof value === 'string' && /[;{}]/.test(value) && (value.includes('\n') || value.length > 240);
function table(value, indent = '') {
  const line = JSON.stringify(value);
  if (value === null || typeof value !== 'object' || line.length <= 100) return line;
  const inner = indent + ' ';
  let rows;
  if (!Array.isArray(value)) rows = Object.entries(value).map(([k, v]) => JSON.stringify(k) + ': ' + table(v, inner));
  else if (value.every(v => typeof v === 'number')) {
    rows = [];
    for (let i = 0; i < value.length; i += 16) rows.push(value.slice(i, i + 16).join(','));
  } else rows = value.map(v => table(v, inner));
  const [open, close] = Array.isArray(value) ? '[]' : '{}';
  return open + '\n' + rows.map(r => inner + r).join(',\n') + '\n' + indent + close;
}

// One-line JSON text -> Map of file name to content.
export function split(json) {
  const files = new Map();
  const walk = (value, path) => {
    if (isShader(value)) {
      const file = path.join('.') + '.glsl';
      if (!/^[\w.-]+$/.test(file) || files.has(file)) throw new Error('No file name for the shader at ' + path.join('.'));
      files.set(file, toText(value));
      return { glsl: file };
    }
    if (Array.isArray(value)) return value.map((v, i) => walk(v, [...path, i]));
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, [...path, k])]));
    return value;
  };
  files.set('index.json', table(walk(JSON.parse(json), [])) + '\n');
  return files;
}

export function build(files) {
  const used = new Set(['index.json']);
  for (const [file, text] of files) if (/^(?:<{7}|>{7}|={7}$)/m.test(text)) throw new Error('Unresolved merge conflict in ' + file);
  const fill = value => {
    if (Array.isArray(value)) return value.map(fill);
    if (!value || typeof value !== 'object') return value;
    if (typeof value.glsl === 'string' && Object.keys(value).length === 1) {
      if (!files.has(value.glsl)) throw new Error('index.json names a missing file: ' + value.glsl);
      used.add(value.glsl);
      return toCode(files.get(value.glsl));
    }
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fill(v)]));
  };
  const json = JSON.stringify(fill(JSON.parse(files.get('index.json'))));
  for (const file of files.keys()) if (!used.has(file)) throw new Error('index.json does not use ' + file);
  return json;
}

const readFiles = dir => new Map(readdirSync(dir).filter(f => f === 'index.json' || f.endsWith('.glsl')).sort()
  .map(f => [f, readFileSync(join(dir, f), 'utf8').replaceAll('\r\n', '\n')]));
const read = file => existsSync(file) ? readFileSync(file, 'utf8') : null;
function write(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}

// Bring the edits between base and theirs into ours.
export function merge(base, ours, theirs) {
  const files = new Map(), conflicts = [];
  const folder = mkdtempSync(join(tmpdir(), 'shaders-'));
  try {
    for (const file of new Set([...ours.keys(), ...theirs.keys()])) {
      const [b, o, t] = [base, ours, theirs].map(m => m.get(file));
      if (t === b || t === o) { if (o !== undefined) files.set(file, o); continue; }
      if (o === b) { if (t !== undefined) files.set(file, t); continue; }
      const parts = [['ours', o], ['base', b], ['theirs', t]].map(([k, text]) => { write(join(folder, k), text ?? ''); return join(folder, k); });
      const r = spawnSync('git', ['merge-file', '-p', '-L', 'data/shaders', '-L', 'before', '-L', 'one-line JSON', ...parts], { encoding: 'utf8', maxBuffer: 1 << 26 });
      if (r.error || r.status < 0 || r.status > 127) throw r.error || new Error(r.stderr);
      files.set(file, r.stdout);
      if (r.status) conflicts.push(file);
    }
  } finally { rmSync(folder, { recursive: true, force: true }); }
  return { files, conflicts };
}

const git = (root, ...args) => {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  return r.status === 0 ? r.stdout : null;
};
// During a git merge, a branch from before the split has an edited JSON file which main no longer tracks.
function unmergedBase(root, file) {
  if (!git(root, 'ls-files', '-u', '--', file)) return null;
  const heads = ['MERGE_HEAD', 'REBASE_HEAD', 'CHERRY_PICK_HEAD'].filter(h => git(root, 'rev-parse', '-q', '--verify', h));
  const fork = heads.length ? git(root, 'merge-base', 'HEAD', heads[0])?.trim() : null;
  for (const text of [git(root, 'show', ':1:' + file), fork && git(root, 'show', fork + ':' + file)]) {
    try { JSON.parse(text); if (text) return text; } catch { /* a virtual base can hold conflict markers */ }
  }
  return null;
}

export function sync({ root = project, only = names, base, log = () => {}, check = false } = {}) {
  const stale = [];
  for (const name of only) {
    const { json, dir, last } = paths(root, name), file = 'public/data/' + name + '.json', source = 'data/shaders/' + name;
    const files = readFiles(dir), built = build(files), current = read(json);
    // PC receipts and --check compare the same bytes. Leave even the
    // last common version alone until the next real build.
    if (check) { if (current !== built) stale.push(name); continue; }
    if (current === built) { if (read(last) !== built) write(last, built); continue; }
    const unmerged = current === null ? null : unmergedBase(root, file);
    const before = base ? git(root, 'show', base + ':' + file) : unmerged ?? read(last);
    if (current === null || (current === before && !unmerged)) {
      write(json, built); write(last, built);
      log(file + ' built from ' + source);
      continue;
    }
    if (!before) throw new Error(file + ' and ' + source + ' differ and neither is known to be newer. Delete ' + file +
      ' to build it again, or keep its edits with: npm run shaders -- --base <commit they started from>');
    const result = merge(split(before), files, split(current));
    for (const [f, text] of result.files) if (files.get(f) !== text) write(join(dir, f), text);
    for (const f of files.keys()) if (!result.files.has(f)) rmSync(join(dir, f));
    if (unmerged) git(root, 'rm', '-q', '--cached', '--', file);
    if (result.conflicts.length) {
      write(last, current); // the edits are in the sources now
      throw new Error('Both sides changed the same lines. Resolve them in ' + source + ', then run npm run shaders again: ' + result.conflicts.join(', '));
    }
    const text = build(result.files);
    write(json, text); write(last, text);
    if (unmerged) git(root, 'add', '--', source);
    log('Edits from ' + file + ' are now in ' + source + '. Commit that folder.');
  }
  if (check) return stale;
}

// Build before Vite copies public/, and again when a source changes under the dev server.
export function shaderPlugin() {
  sync({ log: console.log });
  return {
    name: 'koop-shader-sources',
    configureServer(server) {
      server.watcher.add(resolve(project, 'data/shaders'));
      server.watcher.on('change', file => {
        if (!sourceOf.test(file.slice(project.length).replaceAll('\\', '/'))) return;
        try { sync({ log: console.log }); server.ws.send({ type: 'full-reload' }); } catch (error) { console.error(error.message); }
      });
    },
  };
}

// Pulling or switching branches changes the sources only. Keep the built files in step, unless the hook is taken.
function installHooks() {
  if (process.env.CI) return;
  const folder = git(project, 'rev-parse', '--git-path', 'hooks')?.trim();
  if (!folder) return;
  for (const hook of ['post-merge', 'post-checkout']) {
    const file = resolve(project, folder, hook);
    if (existsSync(file)) continue;
    write(file, '#!/bin/sh\n# Added by scripts/shaders.mjs\n[ ! -f scripts/shaders.mjs ] || node scripts/shaders.mjs || true\n');
    chmodSync(file, 0o755);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2), at = args.indexOf('--base');
  try {
    if (args.includes('--check')) {
      const [name] = sync({ check: true });
      if (name) throw new Error('public/data/' + name + '.json and data/shaders/' + name + ' differ. Run npm run shaders.');
    } else {
      sync({ base: at < 0 ? undefined : args[at + 1], log: console.log });
      installHooks();
    }
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}

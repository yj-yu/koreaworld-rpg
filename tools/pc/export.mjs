// Private, unsigned evaluation builds. No publication or Steam SDK required.
import { stageRules } from './runtime.mjs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const project = join(root, 'out/pc-native');
const target = process.argv[2];
if (!['Windows', 'Linux', 'macOS'].includes(target)) throw Error('usage: node tools/pc/export.mjs Windows|Linux|macOS');
const output = join(root, 'out/pc-export', target);
const executable = join(output, target === 'Windows' ? 'KO-OP-Beon.exe' : target === 'macOS' ? 'KO-OP-Beon.zip' : 'KO-OP-Beon.x86_64');
const scene = join(project, 'data/scene.json');
if (!existsSync(scene)) throw Error('run npm run pc:native first');
const manifest = JSON.parse(readFileSync(scene));
const run = (...args) => {
  const p = spawnSync(process.env.GODOT || 'godot', ['--headless', '--path', project, ...args], { stdio: 'inherit', timeout: 180000, env: { ...process.env, KOOP_NODE: process.execPath } });
  if (p.error || p.status !== 0) throw p.error || Error('Godot failed, check matching export templates');
};
const file = name => {
  const path = resolve(output, name);
  if (!path.startsWith(output + sep)) throw Error('invalid output path');
  mkdirSync(dirname(path), { recursive: true });
  return path;
};
mkdirSync(output, { recursive: true });
run('--import');
const test = spawnSync(process.execPath, [join(root, 'tools/pc/play.mjs'), '--verify'], { stdio: 'inherit' });
if (test.error || test.status !== 0) throw test.error || Error('Godot verification failed');
run('--export-release', target, executable);
run('--script', join(root, 'tools/pc/licenses.gd'), '--', file('licenses/Godot.txt'));
for (const p of ['LICENSE', 'LICENSE-DATA.md', 'NOTICE', 'docs/ASSETS.md'])
  copyFileSync(join(root, p), file('licenses/' + p));
copyFileSync(join(root, 'tools/pc/README.md'), file('README.md'));
copyFileSync(join(root, 'docs/CLIENTS.md'), file('docs/CLIENTS.md'));
for (const name of readdirSync(join(root, 'tools/pc/native'))) {
  if (/\.(gd|tscn|godot|gdshader)$/.test(name) || name === 'export_presets.cfg')
    copyFileSync(join(project, name), file('source/' + name));
}
for (const entry of [manifest.tile, manifest.context, manifest.banks, manifest.props, manifest.replay,
  ...Object.values(manifest.assets).flatMap(asset => Object.values(asset))]) {
  const path = resolve(project, 'data', entry.path);
  if (!path.startsWith(join(project, 'data') + sep)) throw Error('invalid data path');
  const bytes = readFileSync(path);
  if (createHash('sha256').update(bytes).digest('hex') !== entry.sha256) throw Error('restage ' + entry.path);
  writeFileSync(file('data/' + entry.path), bytes);
}
writeFileSync(file('data/.gdignore'), '');
writeFileSync(file('simulation/.gdignore'), '');
copyFileSync(scene, file('data/scene.json'));
stageRules(output, manifest.metadata);
const bin = process.env.KOOP_NODE_BIN, license = process.env.KOOP_NODE_LICENSE;
const exe = file('simulation/' + (target === 'Windows' ? 'node.exe' : 'node'));
if (bin && license) {
  copyFileSync(bin, exe);
  copyFileSync(license, file('licenses/Node.txt'));
} else if (bin || license || existsSync(exe)) {
  throw Error('provide both KOOP_NODE_BIN and KOOP_NODE_LICENSE or use a fresh output folder');
} else {
  console.log('Replay only, local runtime omitted');
}
console.log('Local build:', executable);

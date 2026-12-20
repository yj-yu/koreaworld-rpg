import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { runInNewContext } from 'node:vm';
import { publicModulesPlugin } from '../scripts/vite-public-modules.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'public-modules-'));
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const write = (file, text) => {
  const dest = path.join(root, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, text);
};
const source = `/*! license */
  import { label } from './label.js';
  // Remove this comment but keep names and relative imports.
  export function displayName(longParameter) {
    const localValue = longParameter.trim();
    return label + localValue;
  }
`;
const untouched = {
  'classic.js': '/* global */ var gameMode = "demo";\n',
  'lib/gltf-loader.js': source,
  'nested/vendor/helper.js': source,
  'labels.json': '{ "label": "서울" }\n',
};

try {
  const classic = '<script>var gameMode = "demo";</script>';
  const hud = '<script data-minify>(() => { const longLabel = "지도"; window.action = gameMode + longLabel; })();</script>';
  write('index.html', '<!doctype html><title>Test</title>' + classic + hud);
  write('package.json', '{"type":"module"}');
  write('public/game/main.js', source);
  write('public/game/label.js', 'export const label = "서울 ";');
  for (const [file, text] of Object.entries(untouched)) write('public/' + file, text);
  const run = options => build({ root, configFile: false, logLevel: 'silent',
    plugins: [publicModulesPlugin()], build: options });
  await run({});
  assert.equal(read('public/game/main.js'), source);
  const html = read('dist/index.html');
  assert.ok(html.includes(classic));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 2);
  assert.ok(scripts[1][1].length < hud.length - '<script data-minify></script>'.length);
  const window = {};
  runInNewContext(scripts.map(s => s[1]).join('\n'), { window });
  assert.equal(window.action, 'demo지도');
  const packed = read('dist/game/main.js');
  assert.ok(packed.length < source.length);
  assert.ok(packed.includes('/*! license */'));
  for (const [file, text] of Object.entries(untouched)) assert.equal(read('dist/' + file), text);
  const { displayName } = await import(pathToFileURL(path.join(root, 'dist/game/main.js')));
  assert.equal(displayName.name, 'displayName');
  assert.equal(displayName('  시청 '), '서울 시청');
  await run({ minify: false });
  assert.ok(read('dist/index.html').includes(hud));
  assert.equal(read('dist/game/main.js'), source);
  await run({ copyPublicDir: false });
  assert.ok(!fs.existsSync(path.join(root, 'dist/game/main.js')));
  console.log('[PASS] Public module minification, exports, relative URLs and build options');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}

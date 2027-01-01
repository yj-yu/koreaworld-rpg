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
  write('index.html', '<!doctype html><meta charset="utf-8"><title>Test</title>' + classic + hud);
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
  assert.equal(scripts.length, 4);
  scripts.splice(0, 2); // the guard of the kept copies and the versioned fetch()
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
  // Public modules have fixed paths. A cached entry must not pull an
  // earlier version of its sidewalk, including via a second import path.
  write('index.html', '<script type="module" src="/src/streamer.js"></script>');
  const road = 'structs/road-structs.js';
  write('src/streamer.js', "window.entry = new URL('" + road + "', document.baseURI).href;");
  write('public/' + road, "import { corner } from './sidewalk.js'; export { corner }; export { edge } from './edge.js';");
  write('public/structs/edge.js', 'export const edge=3;');
  write('public/structs/sidewalk.js', "// 서울\nexport { corner } from '../traffic-ext/kerb.js';");
  write('public/traffic-ext/other.js', "export { corner } from './kerb.js';");
  const versions = async value => {
    write('public/traffic-ext/kerb.js', 'export const corner=' + value + ';');
    await run({ modulePreload: false, rolldownOptions: { output: { entryFileNames: 'entry.js' } } });
    const url = file => read('dist/' + file).match(/\.js\?[\w-]{6}/)?.[0];
    const entry = read('dist/' + road);
    const sibling = entry.match(/edge\.js\?([\w-]{6})/)?.[1];
    const keys = [url('entry.js'), entry.match(/sidewalk\.js\?[\w-]{6}/)?.[0], url('structs/sidewalk.js')];
    assert.ok(sibling);
    assert.ok(keys.every(Boolean));
    // The page finds the same address in its import map.
    const { imports } = JSON.parse(/<script type="importmap"[^>]*>(.*?)<\/script>/.exec(read('dist/index.html'))[1]);
    assert.ok(imports['./traffic-ext/kerb.js'].endsWith(keys[2]));
    assert.ok(read('dist/traffic-ext/other.js').includes('./kerb.js'));
    assert.ok(!read('src/streamer.js').includes('?'));
    const loaded = await import(pathToFileURL(path.join(root, 'dist', road)).href + '?run=' + value);
    assert.equal(loaded.corner, value);
    assert.equal(loaded.edge, 3);
    return { keys, sibling };
  };
  const first = await versions(1);
  const second = await versions(2);
  assert.ok(first.keys.every((v, i) => second.keys[i] !== v));
  assert.equal(first.sibling, second.sibling, 'a separate road without changes keeps its URL');
  console.log('[PASS] Public module minification, exports, relative URLs and build options');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}

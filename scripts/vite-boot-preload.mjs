// Start the first wave of boot data together with the JS instead of after it runs.
// src/seoul-boot.js and src/main.js request these files on every boot, so the
// preload only moves the same requests earlier. Each href and its CORS mode must
// match the fetch() in the app exactly, otherwise the browser downloads the file twice.
import fs from 'node:fs';

// The shader file is asked for with a version query (src/seoul-boot.js '?paint=N', bumped with the worker's paint bits). Read it
// from there so the preload URL stays the same as the fetch; without it every boot downloaded the 49 KB (gzip) file twice.
export function shaderQuery(src = (() => { try { return fs.readFileSync('src/seoul-boot.js', 'utf8'); } catch { return ''; } })()) {
  return src.match(/streamer-shaders\.json'\) \+ '(\?[^']*)'/)?.[1] || '';
}

// [path, goes through assetUrl()] in the order src/seoul-boot.js asks for them.
const BOOT_DATA = [
  ['chunks/manifest.json', true],
  ['data/streamer-shaders.json' + shaderQuery(), true],
  ['data/world-pack.json', false],
  ['data/seoul-dongs.json', false],
  ['data/han-river.json', false],
  ['data/cheonggyecheon.json', true],
  ['data/seoul-district-boundaries.json', false],
  // The index of each kind of surveyed road paint (public/traffic-ext/hd-roads.js). The packs named in them follow in one step.
  ...['hd', 'paint', 'seoul-lines', 'hd-guides', 'lane-arrows'].map(d => ['data/' + d + '/index.json', false]),
];

export function bootPreloadLinks(assetBase, manifest) {
  const base = String(assetBase || '').replace(/\/+$/, '');
  const url = (p, viaAsset) => (viaAsset && base ? base + '/' : './') + p.replace(/^\/+/, '');
  const list = BOOT_DATA.map(([p, a]) => url(p, a));
  // src/main.js asks for these two as soon as the manifest arrives.
  if (manifest?.terrain?.overview) list.push(url(manifest.terrain.overview, true));
  if (manifest?.hlod?.file) list.push(url(manifest.hlod.file, true));
  return list;
}

export function bootPreloadPlugin() {
  let assetBase = '';
  return {
    name: 'seoul-boot-preload',
    apply: 'build',
    configResolved(cfg) { assetBase = cfg.env?.VITE_ASSET_BASE_URL || process.env.VITE_ASSET_BASE_URL || ''; },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        if (!ctx.bundle) return;
        let manifest = null;
        try { manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')); } catch {}
        return bootPreloadLinks(assetBase, manifest).map(href => ({
          tag: 'link', injectTo: 'head', attrs: { rel: 'preload', as: 'fetch', crossorigin: 'anonymous', href },
        }));
      },
    },
  };
}

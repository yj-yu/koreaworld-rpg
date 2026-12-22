// WebGPU preview build into dist-webgpu/. Runtime data comes from dist/.
import fs from 'node:fs';
import path from 'node:path';
import base from './vite.config.js';
import { webgpuAlias, webgpuPlugin } from './scripts/vite-webgpu.mjs';

const outDir = process.env.WEBGPU_OUT || 'dist-webgpu';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
// Anything the small WebGPU build does not contain is served from the normal build.
const gameFiles = {
  name: 'koop-webgpu-files',
  configurePreviewServer(server) {
    const dist = path.resolve('dist');
    server.middlewares.use((req, res, next) => {
      const rel = decodeURIComponent(req.url.split('?')[0]);
      const file = path.join(dist, rel);
      if (rel === '/' || rel === '/index.html' || rel.startsWith('/assets/') && fs.existsSync(path.join(outDir, rel)) || !file.startsWith(dist + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return next();
      res.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream');
      fs.createReadStream(file).pipe(res);
    });
  },
};
const keep = new Set(['seoul-boot-preload', 'seoul-shared-chunk-worker', 'seoul-split-r2-assets',
  // The page shares public/ with the game, so its addresses need the same content keys.
  'minify-public-modules']);
export default {
  ...base,
  define: { ...base.define, __PACKED_SKY__: 'false' },
  resolve: { alias: webgpuAlias },
  // The other plugins rewrite WebGLRenderer sources this build does not contain.
  plugins: [webgpuPlugin(), ...base.plugins.filter(p => keep.has(p.name)), gameFiles],
  build: { ...base.build, minify: process.env.WEBGPU_DEBUG ? false : undefined, outDir, emptyOutDir: true, copyPublicDir: false },
};

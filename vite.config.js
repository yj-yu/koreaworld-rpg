import fs from 'node:fs';
import path from 'node:path';
import { glslMinifyPlugin } from './scripts/vite-glsl-minify.mjs';

const R2_SPLIT_DIRS = ['chunks', 'textures', 'zones', 'snu', 'avatar-assets'];

function splitR2AssetsPlugin() {
  const active = process.env.SPLIT_R2_ASSETS === '1';
  let outDir = 'dist';
  return {
    name: 'seoul-split-r2-assets',
    configResolved(cfg) {
      outDir = cfg.build.outDir || 'dist';
      if (active && !process.env.VITE_ASSET_BASE_URL) {
        console.warn('[split-r2] SPLIT_R2_ASSETS=1 set without VITE_ASSET_BASE_URL — runtime will fetch relative URLs.');
      }
    },
    closeBundle() {
      if (!active) return;
      let removed = 0;
      for (const dir of R2_SPLIT_DIRS) {
        const target = path.resolve(outDir, dir);
        if (fs.existsSync(target)) {
          fs.rmSync(target, { recursive: true, force: true });
          removed++;
        }
      }
      console.log(`[split-r2] Pruned ${removed} R2 asset directories (${R2_SPLIT_DIRS.join(', ')}) from ${outDir}/`);
    },
  };
}

export default {
  base: './',
  plugins: [splitR2AssetsPlugin(), glslMinifyPlugin()],
  build: {
    target: 'es2022',
    // [JS-DIET-4] es2022 대상 브라우저는 <link rel=modulepreload> 기본 지원 — 폴리필(index 청크 ~1KB) 미포함
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-three', test: /node_modules[\\/]three[\\/](build|src)/ },
          ],
        },
      },
    },
  },
  server: { port: 5199 },
};

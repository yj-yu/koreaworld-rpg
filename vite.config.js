import fs from 'node:fs';
import path from 'node:path';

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

function compactThreeShaders() {
  return {
    name: 'compact-three-shaders',
    apply: 'build',
    transform(code, id) {
      if (!id.replaceAll('\\', '/').endsWith('/node_modules/three/build/three.module.js')) return;
      // Three ships the WebGL shader chunks as JSON-escaped string declarations.
      return code.replace(/^var \w+ = ("(?:[^"\\]|\\.)*");$/gm, (declaration, literal) => {
        const shader = JSON.parse(literal);
        if (!shader.includes('\n')) return declaration;
        const compact = shader.split('\n').map(line => {
          const trimmed = line.trim();
          // Preserve preprocessor lines and whitespace between adjacent operators.
          return trimmed.startsWith('#') ? trimmed : trimmed
            .replace(/\s*([,;()[\]{}])\s*/g, '$1')
            .replace(/(?<=[\w.)\]])\s+(?=[+*/<>=?-])/g, '')
            .replace(/(?<=[+*/<>=?-])\s+(?=[\w.(])/g, '');
        }).filter(Boolean).join('\n');
        return declaration.replace(literal, () => JSON.stringify(compact));
      });
    },
  };
}

export default {
  base: './',
  plugins: [splitR2AssetsPlugin(), compactThreeShaders()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-three', test: /node_modules[\\/]three[\\/](?:build|src|examples[\\/]jsm[\\/]utils[\\/]BufferGeometryUtils\.js)/ },
          ],
        },
      },
    },
  },
  server: { port: 5199 },
};

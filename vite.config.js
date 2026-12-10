import { threeQuietPlugin } from './scripts/vite-three-quiet.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { glslMinifyPlugin } from './scripts/vite-glsl-minify.mjs';
import { threeShaderAssetsPlugin } from './scripts/vite-three-shader-assets.mjs';
import { noWebXRPlugin } from './scripts/vite-no-webxr.mjs';
import { gltfLeanPlugin } from './scripts/vite-gltf-lean.mjs';
import { threeLeanPlugin } from './scripts/vite-three-lean.mjs';

const R2_SPLIT_DIRS = ['chunks', 'korea', 'textures', 'zones', 'snu', 'avatar-assets'];

function splitR2AssetsPlugin() {
  const active = process.env.SPLIT_R2_ASSETS === '1';
  let outDir = 'dist';
  return {
    name: 'seoul-split-r2-assets',
    configResolved(cfg) {
      outDir = cfg.build.outDir || 'dist';
      if (active && !process.env.VITE_ASSET_BASE_URL) {
        console.warn('[split-r2] SPLIT_R2_ASSETS=1 set without VITE_ASSET_BASE_URL, runtime will fetch relative URLs.');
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

// [JS-DIET-5] 워커 최종 번들의 /* @__PURE__ */ 등 주석 표지 제거, 번들,압축이 끝난 뒤라 트리셰이킹 힌트로서 역할이 없음(실행 의미 동일).
// 라이선스 주석(legal)은 유지. 메인 번들은 적용 시 vendor-three gzip이 오히려 +138B라 제외.
const OUTPUT_COMMENTS = { legal: true, annotation: false, jsdoc: false };

// Emit the module worker in the same build graph as the page so both can
// import the same hashed geometry utilities from the browser cache.
function sharedChunkWorkerPlugin() {
  const workerUrl = "new URL('./chunk-worker.js', import.meta.url)", structsUrl = "new URL('./road-structs.js', import.meta.url)";
  return {
    name: 'seoul-shared-chunk-worker',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/src/streamer.js') || !code.includes(workerUrl)) return;
      const worker = path.join(path.dirname(id), 'chunk-worker.js');
      const ref = this.emitFile({ type: 'chunk', id: worker, name: 'chunk-worker' });
      // 워커가 init 때 import(m.sm)로 부르는 입체 도로 구조물 모듈도 같은 그래프의 청크로 (프리로드 도우미 없이)
      const sRef = this.emitFile({ type: 'chunk', id: path.join(path.dirname(id), 'road-structs.js'), name: 'road-structs', preserveSignature: 'strict' });
      return { code: code.replace(workerUrl, `import.meta.ROLLUP_FILE_URL_${ref}`).replace(structsUrl, `import.meta.ROLLUP_FILE_URL_${sRef}`), map: null };
    },
  };
}

export default {
  base: './',
  resolve: {
    // Roll down the original ESM modules so unused Three.js exports can be removed individually.
    alias: [{ find: /^three$/, replacement: 'three/src/Three.js' }],
  },
  plugins: [threeQuietPlugin(), noWebXRPlugin(), gltfLeanPlugin(), threeLeanPlugin(), splitR2AssetsPlugin(), glslMinifyPlugin(), threeShaderAssetsPlugin(), sharedChunkWorkerPlugin()],
  build: {
    target: 'es2022',
    // [JS-DIET-4] es2022 대상 브라우저는 <link rel=modulepreload> 기본 지원, 폴리필(index 청크 ~1KB) 미포함
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'chunk-shared', includeDependenciesRecursively: false, test: /[\\/]src[\\/](chunk-decode|earcut|night-windows)\.js$/ },
            { name: 'vendor-three', test: /node_modules[\\/]three[\\/](build|src)/ },
            { name: 'districts', includeDependenciesRecursively: false, test: /[\\/]src[\\/]districts\.js$/ },
            {
              name: 'streamer',
              includeDependenciesRecursively: false,
              test: /[\\/]src[\\/](streamer|worker-init-data|chunk-format|signs|han-geo|glb-lite|three-ns|shell-pool)\.js$/,
            },
            {
              name: 'lazy-app',
              includeDependenciesRecursively: false,
              test: /[\\/]src[\\/](lazy-entry|zones|subway|weather|mobile-touch|community|korea-stream|street-props-bundle|street-props|street-poles|projecting-signs|wall-units|rooftop-props|civic-props|alley-pots|sidewalk-boards|apt-numbers|arch-instancing)\.js$|[\\/]src[\\/](fleet|npc|traffic|props)[\\/]|[\\/]src[\\/](quests|racing|avatar|search)[\\/]index\.js$|three[\\/]examples[\\/]jsm[\\/](loaders[\\/]GLTFLoader|utils[\\/]SkeletonUtils)\.js$/,
            },
          ],
        },
      },
    },
  },
  // [JS-DIET-5] 웹 워커(chunk-worker) 번들 전용 주석 정책
  worker: { rolldownOptions: { output: { comments: OUTPUT_COMMENTS } } },
  server: { port: 5199 },
};

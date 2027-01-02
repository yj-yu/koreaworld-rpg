import { propBounds } from './scripts/prop-bounds.mjs';
import { publicModulesPlugin } from './scripts/vite-public-modules.mjs';
import { roadBundlePlugin } from './scripts/vite-road-bundle.mjs';
import { threeQuietPlugin } from './scripts/vite-three-quiet.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { glslMinifyPlugin } from './scripts/vite-glsl-minify.mjs';
import { threeShaderAssetsPlugin } from './scripts/vite-three-shader-assets.mjs';
import { noWebXRPlugin } from './scripts/vite-no-webxr.mjs';
import { gltfLeanPlugin } from './scripts/vite-gltf-lean.mjs';
import { threeLeanPlugin } from './scripts/vite-three-lean.mjs';
import { shaderPlugin } from './scripts/shaders.mjs';
import { bankHeightsPlugin } from './scripts/lib/bank-heights-fresh.mjs';
import { bootPreloadPlugin } from './scripts/vite-boot-preload.mjs';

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
  const entries = [
    ['/src/streamer.js', 'chunk-worker'],
    ['/src/chunk-worker.js', 'station-spans'],
    ['/src/chunk-worker.js', 'survey-surface'],
    ['/src/chunk-decode.js', 'survey-surface'],
    ['/src/map-base.js', 'map-worker'],
    ['/src/props/guide-signs.js', 'scenery-kit'],
  ];
  return {
    name: 'seoul-shared-chunk-worker',
    apply: 'build',
    enforce: 'pre',
    // A shared helper can be grouped under the page bundle, which runs
    // document-dependent setup before the worker receives its first job.
    generateBundle(_, bundle) {
      const seen = new Set();
      function check(name) {
        const chunk = bundle[name];
        if (!chunk || chunk.type !== 'chunk' || seen.has(name)) return;
        seen.add(name);
        const page = chunk.moduleIds.find(id => /[\\/]src[\\/](?:main|streamer)\.js$/.test(id));
        if (page) throw Error('Worker loads the page through ' + name + ' (' + path.basename(page) + ')');
        for (const dep of chunk.imports) check(dep);
      }
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === 'chunk' && /[\\/]src[\\/](?:chunk|map)-worker\.js$/.test(chunk.facadeModuleId)) check(chunk.fileName);
      }
    },
    transform(code, id) {
      let changed=false;
      for(const [file,name] of entries){
        if(!id.endsWith(file))continue;
        const workerUrl = `new URL('./${name}.js', import.meta.url)`;
        if (!code.includes(workerUrl)) continue;
        const worker = path.join(path.dirname(id), name + '.js');
        const ref = this.emitFile({ type: 'chunk', id: worker, name, preserveSignature: 'strict' });
        code = code.replace(workerUrl, `import.meta.ROLLUP_FILE_URL_${ref}`);
        changed=true;
      }
      if(changed)return {code,map:null};
    },
  };
}

// Vite's SPA fallback would start the game for a directory under public/.
// Match the research page URL on Pages, including a repository base path.
const projectDirectory = {
  name: 'project-directory',
  configureServer(server) {
    const root = server.config.base + 'project';
    server.middlewares.use((req, res, next) => {
      if (!req.url?.startsWith(root) || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
      const route = req.url.split('?', 1)[0];
      if (route === root) {
        res.writeHead(302, { Location:root + '/' + req.url.slice(root.length) });
        return res.end();
      }
      if (route === root + '/') req.url = route + 'index.html' + req.url.slice(route.length);
      next();
    });
  },
};

export default {
  base: './',
  define: {
    __PROP_BOUNDS__: JSON.stringify(propBounds),
    __HAS_BUILDING_ERA__: JSON.stringify(fs.existsSync('public/data/bldg-era.bin')),
  },
  resolve: {
    // Roll down the original ESM modules so unused Three.js exports can be removed individually.
    alias: [{ find: /^three$/, replacement: 'three/src/Three.js' }],
  },
  plugins: [projectDirectory, shaderPlugin(), bankHeightsPlugin(), threeQuietPlugin(), noWebXRPlugin(), gltfLeanPlugin(), threeLeanPlugin(), splitR2AssetsPlugin(), glslMinifyPlugin(), threeShaderAssetsPlugin(), bootPreloadPlugin(), sharedChunkWorkerPlugin(), publicModulesPlugin(), roadBundlePlugin()],
  build: {
    target: 'es2022',
    // [JS-DIET-4] es2022 대상 브라우저는 <link rel=modulepreload> 기본 지원, 폴리필(index 청크 ~1KB) 미포함
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'chunk-shared', includeDependenciesRecursively: false, test: /[\\/]src[\\/](?:chunk-base|earcut|night-windows)\.js$/ },
            { name: 'vendor-three', test: /node_modules[\\/]three[\\/](build|src)/ },
            { name: 'districts', includeDependenciesRecursively: false, test: /[\\/]src[\\/]districts\.js$/ },
            // Load the atlas painter and the authored finishes together with the landmark manager.
            { name: 'glass-paint', includeDependenciesRecursively: false, test: /[\\/]src[\\/](?:landmarks[\\/]glass-paint|surface-highlights)\.js$/ },
            // The first walk needs the clocks, sun, palace collision and hall light.
            // Sharing motion-clock with lazy-entry here avoids another module preload.
            { name: 'streamer', includeDependenciesRecursively: true, test: /[\\/]src[\\/](?:streamer|session-time|motion-clock|sun-pos|hall|landmarks[\\/]palace-live)\.js$/ },
          ],
        },
      },
    },
  },
  // [JS-DIET-5] 웹 워커(chunk-worker) 번들 전용 주석 정책
  worker: { rolldownOptions: { output: { comments: OUTPUT_COMMENTS } } },
  server: { port: 5199 },
};

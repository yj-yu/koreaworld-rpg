// node-shim.mjs — [BLDG-A5cp] Node에서 src/ 런타임 모듈(Vite 번들용)을 import하는 빌드,bake 스크립트 공용 대역.
//   ① CSS import(`import './x.css'`, JS-DIET-6부터 subway,npc,avatar 등) → 빈 모듈  ② 상대 경로 fetch('data/…')(모듈 첫 줄 await fetch 등) → public/ 파일
//   절대 URL(http:,file:,data: 등)은 원래 fetch 그대로, 없는 파일은 404 Response(런타임 브라우저와 같은 실패 꼴).
// 쓰는 법:
//   - 이 모듈을 먼저 import하고 src/ 모듈은 그 뒤 동적 import(`await import(...)`)로. 정적 import는 이 파일이 실행되기 전에 모두 로드되므로 CSS 훅이 늦다
//     → 정적 import 그래프에 CSS가 있으면 `node --import ./scripts/lib/node-shim.mjs <script>`로 실행.
//   - 훅,fetch 대역은 스레드마다 따로다(worker_threads 안에서도 이 모듈을 import — scripts/lib/tub-bags.mjs 참고).
//   - scripts/bake-props.mjs가 import하므로 bake 스크립트들은 따로 부를 필요 없음.
import { registerHooks } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
if (!globalThis.__bldgNodeShim) {
  globalThis.__bldgNodeShim = true;
  registerHooks({ load: (url, ctx, next) => /\.css(?:[?#]|$)/.test(url) ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx) });
  const nf = globalThis.fetch;
  globalThis.fetch = (u, o) => typeof u == 'string' && !/^[a-z][a-z\d+.-]*:/i.test(u)
    ? fs.promises.readFile(path.join(ROOT, 'public', u.replace(/^\/+/, '').split(/[?#]/)[0])).then(b => new Response(b), () => new Response(null, { status: 404 }))
    : nf(u, o);
}
// 6c7b890f(다른 루프): chunk-worker가 self.postMessage 대신 전역 postMessage를 씀(브라우저 워커 전역과 같음).
// Node에서 워커를 직접 돌리는 bake 스크립트는 globalThis.self 목만 두므로, 전역 postMessage를 그 목으로 넘김.
globalThis.postMessage ??= (...a) => globalThis.self?.postMessage(...a);
// subway.js(다른 루프)가 모듈 첫머리에서 document를 잡음(D = document) — bake는 DOM을 쓰지 않음.
// subway.js는 모듈 로드 때 배지 캔버스도 만듦(document.createElement → getContext → fillText…) — 어떤 속성·호출이든 자기 자신을 돌려주는 무동작 대체.
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : noop, apply: () => noop, construct: () => noop, set: () => true });
globalThis.document ??= noop;

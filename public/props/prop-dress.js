// 코드로 그리는 소품이 함께 쓰는 도구: 세 버전 붙이기, 인스턴스 색 물들이기, 모델 파일 읽기
import { attachLevels } from '../app-ext/prop-levels.js';
const lib = () => globalThis.__koopLib;
/** mesh의 지금 지오메트리를 일반 버전으로 두고 디테일, 멀리를 붙인다. hi, far: 지오메트리나 그것을 내는 함수. 메시는 장면에 붙어 있어야 한다 */
export const levels = (scene, mesh, hi, far) => attachLevels({ scene, mesh, hi, far });
// 인스턴스 색을 iCol로 읽는다(한 메시로 그릴 때와 여러 버전을 한 번에 그릴 때 모두)
export const INST = `
#if defined(USE_INSTANCING_COLOR)
vec3 iCol = instanceColor.rgb;
#elif defined(USE_BATCHING_COLOR)
vec3 iCol = getBatchingColor(getIndirectIndex(gl_DrawID)).rgb;
#else
vec3 iCol = vec3(1.);
#endif
`;
/** 정점 셰이더 고치기: edits = [[끼움 이름, 바꿀 글]..] */
export function patch(mat, key, head, edits, more) {
  mat.onBeforeCompile = sh => { more?.(sh); sh.vertexShader = head + '\n' + sh.vertexShader; for (const [a, b] of edits) sh.vertexShader = sh.vertexShader.replace(`#include <${a}>`, b); };
  mat.customProgramCacheKey = () => key; mat.needsUpdate = true;
}
/** 색 가운데 정확히 1인 면만(도색 면), 또는 mask 식으로 고른 면만 인스턴스 색으로 물들인다 */
export const tint = mask => `${INST}vColor = vec4(1.);\n#ifdef USE_COLOR\nvColor.rgb = color * mix(vec3(1.), iCol, ${mask});\n#endif`;

/** public/models의 GLB 하나 → 지오메트리(첫 메시) */
export const glbPart = name => { const l = lib(); return l?.loadGlbGeometries ? l.loadGlbGeometries(l.assetUrl(`models/${name}.glb`)).then(o => Object.values(o)[0]) : Promise.reject(Error('no loader')); };
/** 모델을 못 받으면 알린다(노드 검사처럼 받을 곳이 없으면 조용히) */
export const noModel = name => e => { if (lib()) console.warn('[props]', name, e.message); };

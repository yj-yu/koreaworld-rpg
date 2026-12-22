// three.js 직렬화(toJSON) 제거: 게임은 장면,재질,형상을 JSON으로 내보내지 않는다(src에서 호출 0건, ObjectLoader 미사용).
// three/src 클래스의 toJSON(meta) 본문을 uuid,type만 돌려주는 한 줄로 바꿔 번들에서 뺀다. 렌더 동작은 같다.
const STUB = '\ttoJSON() {\n\n\t\treturn { uuid: this.uuid, type: this.type };\n\n\t}';
// 간판과 도로 안내판은 처음 보는 글자만 R8 아틀라스에 복사한다(src/sign-glyphs.js).
// copyTextureToTexture를 비우면 이미 바인딩한 뒤에 도착한 글자가 다음 리사이즈까지 사라진다.
const RENDERER_DROP = ['readRenderTargetPixels', 'readRenderTargetPixelsAsync'];
function stubRenderer(code) {
  for (const name of RENDERER_DROP) {
    const m = new RegExp(`\\n\\t\\tthis\\.${name} = (async )?function \\(`).exec(code);
    if (!m) continue;
    const open = code.indexOf('{', m.index + m[0].length);
    let depth = 0, j = open;
    for (; j < code.length; j++) { const c = code[j]; if (c === '{') depth++; else if (c === '}' && !--depth) break; }
    code = code.slice(0, m.index) + `\n\t\tthis.${name} = function () { console.warn('${name} is stripped from this build (scripts/vite-three-lean.mjs)'); }` + code.slice(j + 1);
  }
  return code;
}
// Empty draws (an instanced mesh with no instances yet, a multi-draw with nothing in view, an empty draw range or group) draw nothing, but three still ran setProgram,
// uniform uploads and vertex array setup for them first: about 44 of 210 calls per frame in Gangnam (0.7 ms on an M5 Pro).
// New indexed batches need one binding pass even at count zero. Shell pages
// wait for the index upload callback before publishing their first visible
// range. Vertex buffers alone are created during scene traversal. A primed
// GLBufferAttribute already owns its buffer, so it can skip immediately.
const EMPTY_AT = '\t\t\tif ( scene === null ) scene = _emptyScene; // renderBufferDirect second parameter used to be fog (could be null)\n';
const EMPTY_SKIP = '\t\t\tif ( object.isInstancedMesh === true && object.count === 0 || object.isBatchedMesh === true && object._multiDrawCount === 0 && ( geometry.index === null || geometry.index.isGLBufferAttribute || attributes.get( geometry.index ) ) || geometry.drawRange.count === 0 || group !== null && group.count === 0 ) return;\n' +
  '\t\t\tif ( material.wireframe !== true && ( geometry.index !== null ? geometry.index.count : geometry.attributes.position !== undefined ? geometry.attributes.position.count : - 1 ) === 0 ) return;\n';
function skipEmptyDraws(code) {
  const k = code.indexOf(EMPTY_AT);
  if (k < 0 || code.indexOf(EMPTY_AT, k + 1) >= 0) throw new Error('vite-three-lean: renderBufferDirect start not found, recheck the empty draw skip');
  return code.slice(0, k + EMPTY_AT.length) + EMPTY_SKIP + code.slice(k + EMPTY_AT.length);
}
// A mesh inside the view can still stand behind the buildings. renderer.occluded(object, camera), when set, answers that
// (src/horizon.js). Asked here it saves the sorting and the whole draw, and the shadow map, which has its own walk, is not touched.
const VIEW_AT = 'else if ( object.isMesh || object.isLine || object.isPoints ) {\n\n\t\t\t\t\tconst frustum = camera.isArrayCamera ? _frustumArray : _frustum;\n\n\t\t\t\t\tif ( ! object.frustumCulled || object.intersectsFrustum( frustum ) ) {\n';
const VIEW_NEW = VIEW_AT.replace('object.intersectsFrustum( frustum )', 'object.intersectsFrustum( frustum ) && ! ( _this.occluded && _this.occluded( object, camera ) )');
function skipHidden(code) {
  if (code.split(VIEW_AT).length !== 2) throw new Error('vite-three-lean: projectObject changed, recheck the hidden mesh skip');
  return code.replace(VIEW_AT, VIEW_NEW);
}
// Most objects stand still (39 of 1,049 moved per frame in Gangnam), yet updateMatrixWorld recomposed every local matrix and so
// recomputed every world matrix below it each frame (0.5 ms on an M5 Pro). Recompose only when position, quaternion or scale changed,
// the matrix was written by hand (translation or diagonal no longer what compose gave) or the object moved to another parent; a frame
// with matrixAutoUpdate off forgets the record. The world matrices come out the same as stock three.
const TRS_CTOR = '\t\tthis.matrixWorldAutoUpdate = Object3D.DEFAULT_MATRIX_WORLD_AUTO_UPDATE; // checked by the renderer\n';
const TRS_AT = '\tupdateMatrixWorld( force ) {\n\n\t\tif ( this.matrixAutoUpdate ) this.updateMatrix();\n';
const TRS_NEW = '\tupdateMatrixWorld( force ) {\n\n\t\tif ( this.matrixAutoUpdate ) {\n' +
  '\t\t\tconst p = this.position, q = this.quaternion, s = this.scale, te = this.matrix.elements;\n\t\t\tlet k = this._tk;\n' +
  '\t\t\tif ( k === null || this.pivot !== null || k[ 0 ] !== p.x || k[ 1 ] !== p.y || k[ 2 ] !== p.z || k[ 3 ] !== q._x || k[ 4 ] !== q._y || k[ 5 ] !== q._z || k[ 6 ] !== q._w ||\n' +
  '\t\t\t\tk[ 7 ] !== s.x || k[ 8 ] !== s.y || k[ 9 ] !== s.z || te[ 12 ] !== p.x || te[ 13 ] !== p.y || te[ 14 ] !== p.z || k[ 10 ] !== te[ 0 ] || k[ 11 ] !== te[ 5 ] || k[ 12 ] !== te[ 10 ] ) {\n' +
  '\t\t\t\tthis.updateMatrix();\n\t\t\t\tif ( k === null ) k = this._tk = new Float64Array( 13 );\n' +
  '\t\t\t\tk[ 0 ] = p.x; k[ 1 ] = p.y; k[ 2 ] = p.z; k[ 3 ] = q._x; k[ 4 ] = q._y; k[ 5 ] = q._z; k[ 6 ] = q._w; k[ 7 ] = s.x; k[ 8 ] = s.y; k[ 9 ] = s.z; k[ 10 ] = te[ 0 ]; k[ 11 ] = te[ 5 ]; k[ 12 ] = te[ 10 ];\n' +
  '\t\t\t}\n\t\t} else if ( this._tk !== null ) this._tk[ 0 ] = NaN;\n' +
  '\t\tif ( this._tp !== this.parent ) { this._tp = this.parent; this.matrixWorldNeedsUpdate = true; }\n';
export function skipStillMatrices(code) {
  if (code.split(TRS_CTOR).length !== 2 || code.split(TRS_AT).length !== 2) throw new Error('vite-three-lean: Object3D matrix code changed, recheck the still matrix skip');
  return code.replace(TRS_CTOR, TRS_CTOR + '\t\tthis._tk = null; this._tp = undefined;\n').replace(TRS_AT, TRS_NEW);
}
export function threeLeanPlugin() {
  return {
    name: 'seoul-three-lean',
    apply: 'build',
    transform(code, id) {
      // Generate the 256 UUID byte labels once instead of shipping their
      // full spelling. Transform only the exact table from Three.js.
      if (/three[\\/]src[\\/]math[\\/]MathUtils\.js$/.test(id)) {
        const bytes = Array.from({length:256}, (_, i) => "'" + i.toString(16).padStart(2, '0') + "'");
        const lut = '[ ' + bytes.join(', ') + ' ]';
        if (code.includes(lut))
          return { code: code.replace(lut, "Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'))"), map: null };
      }
      const obj3d = /three[\\/]src[\\/]core[\\/]Object3D\.js$/.test(id);
      if (obj3d) code = skipStillMatrices(code);
      if (/three[\\/]src[\\/]renderers[\\/]WebGLRenderer\.js$/.test(id)) return { code: skipHidden(skipEmptyDraws(stubRenderer(code))), map: null };
      if (!/three[\\/]src[\\/]/.test(id) || /[\\/]nodes[\\/]/.test(id) || !code.includes('\ttoJSON(')) return obj3d ? { code, map: null } : undefined;
      let out = '', i = 0, n = 0;
      for (;;) {
        const k = code.indexOf('\n\ttoJSON(', i);
        if (k < 0) break;
        const open = code.indexOf('{', k);
        let depth = 0, j = open;
        for (; j < code.length; j++) { const c = code[j]; if (c === '{') depth++; else if (c === '}' && !--depth) break; }
        out += code.slice(i, k + 1) + STUB; i = j + 1; n++;
      }
      if (!n) return obj3d ? { code, map: null } : undefined;
      return { code: out + code.slice(i), map: null };
    },
  };
}

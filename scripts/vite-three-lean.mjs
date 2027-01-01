// three.js 직렬화(toJSON) 제거: 게임은 장면,재질,형상을 JSON으로 내보내지 않는다(src에서 호출 0건, ObjectLoader 미사용).
// three/src 클래스의 toJSON(meta) 본문을 uuid,type만 돌려주는 한 줄로 바꿔 번들에서 뺀다. 렌더 동작은 같다.
import { plainRows } from './three-plain-rows.mjs';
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
  '\t\t\tif ( material.wireframe !== true && ( geometry.index !== null ? geometry.index.count : geometry.attributes.position !== undefined ? geometry.attributes.position.count : - 1 ) === 0 ) return;\n' +
  '\t\t\tif ( object.isInstancedMesh === true ) objects.instances( object, true );\n';
function skipEmptyDraws(code) {
  const k = code.indexOf(EMPTY_AT);
  if (k < 0 || code.indexOf(EMPTY_AT, k + 1) >= 0) throw new Error('vite-three-lean: renderBufferDirect start not found, recheck the empty draw skip');
  return code.slice(0, k + EMPTY_AT.length) + EMPTY_SKIP + code.slice(k + EMPTY_AT.length);
}
// A mesh inside the view can still stand behind the buildings. renderer.occluded(object, camera), when set, answers that
// (src/horizon.js). Asked here it saves the sorting and the whole draw, and the shadow map, which has its own walk, is not touched.
const VIEW_AT = 'else if ( object.isMesh || object.isLine || object.isPoints ) {\n\n\t\t\t\t\tconst frustum = camera.isArrayCamera ? _frustumArray : _frustum;\n\n\t\t\t\t\tif ( ! object.frustumCulled || object.intersectsFrustum( frustum ) ) {\n';
// An instanced mesh with no instances draws nothing (a kind of car that nobody drives just now, the boats of a harbour far away:
// 104 of the 224 instanced meshes at Gangnam), and renderBufferDirect leaves at once (above). It was still put on the render list
// in every frame, sorted there, and given its model view and normal matrix. It is left out here once objects.update has seen its
// geometry, which is what creates the vertex buffers, and only while it has no render hook of its own: a hook may be what fills it.
// The first frame with instances takes the usual way again, and its children are walked as before.
export const EMPTY_MESH = 'object.count === 0 && object.isInstancedMesh === true';
const EMPTY_SEEN = `${EMPTY_MESH} && object._emptyOf === object.geometry.id && ! Object.hasOwn( object, 'onBeforeRender' ) && ! Object.hasOwn( object, 'onAfterRender' )`;
const SEEN_AT = '\t\t\t\t\t\tconst geometry = objects.update( object );\n\t\t\t\t\t\tconst material = object.material;\n\n\t\t\t\t\t\tif ( sortObjects ) {\n\n\t\t\t\t\t\t\tif ( object.boundingSphere !== undefined ) {\n';
const SEEN_NEW = SEEN_AT.replace('\n', `\n\t\t\t\t\t\tif ( ${EMPTY_MESH} ) object._emptyOf = geometry.id;\n`);
const VIEW_NEW = VIEW_AT.replace('if ( ! object.frustumCulled || object.intersectsFrustum( frustum ) )',
  `if ( ! ( ${EMPTY_SEEN} ) && ( ! object.frustumCulled || object.intersectsFrustum( frustum ) && ! ( _this.occluded && _this.occluded( object, camera ) ) ) )`);
// Point sizes follow the canvas. The world can be drawn into smaller targets (renderer.viewScale, public/app-ext/street-ao.js), points shrink with it.
const DOT_AT = 'materials.refreshMaterialUniforms( m_uniforms, material, _pixelRatio, ';
function scaleDots(code) {
  if (code.split(DOT_AT).length !== 2) throw new Error('vite-three-lean: refreshMaterialUniforms call changed, recheck the point sizes');
  return code.replace(DOT_AT, DOT_AT.replace('_pixelRatio, ', '_pixelRatio * ( _currentRenderTarget !== null && _this.viewScale || 1 ), '));
}
// One buffer with the camera, fog and lights for all lit shaders (src/frame-block.js). Three marks a new picture where it turns the lights
// into the view of the camera, and its own setValue calls do nothing for a name that is no longer a uniform of the shader.
const TEXT_AT = '\tconst vertexGlsl = versionString + prefixVertex + vertexShader;\n\tconst fragmentGlsl = versionString + prefixFragment + fragmentShader;\n';
export const shareFrameText = code => once(code, TEXT_AT, TEXT_AT.replaceAll('\tconst ', '\tlet ') +
  '\tconst inFrame = parameters.isRawShaderMaterial !== true && parameters.shaderID && renderer.frameBlock?.share( vertexGlsl, fragmentGlsl, parameters ) || undefined;\n' +
  '\tif ( inFrame !== undefined ) { vertexGlsl = inFrame.vertex; fragmentGlsl = inFrame.fragment; }\n\tthis.frameLayout = inFrame?.layout;\n', 'WebGLProgram text');
// The card also lists what lies in a buffer, and gl_DrawID, as uniforms. They have no place of their own, and three would compare and send them for nothing.
const LISTED_AT = '\t\t\tparseUniform( info, addr, this );\n';
export const listOwn = code => once(code, LISTED_AT, LISTED_AT.replace('parse', 'if ( addr !== null ) parse'), 'WebGLUniforms list');
const EYES_AT = '\t\t\tcurrentRenderState.setupLightsView( camera );\n', DATA_AT = '\t\t\t// Pre-allocate texture units for shadow samplers before setting data textures\n';
export function shareFrame(code) {
  if (code.split(EYES_AT).length !== 3) throw new Error('vite-three-lean: setupLightsView calls changed, recheck the frame block');
  return once(code.replaceAll(EYES_AT, EYES_AT + '\t\t\t_this.frameBlock?.next();\n'), DATA_AT,
    '\t\t\tif ( program.frameLayout !== undefined ) _this.frameBlock.use( program.frameLayout, camera, lights.state, _this.toneMappingExposure, fog, materials );\n\n' + DATA_AT, 'setProgram');
}
export function skipHidden(code) {
  if (code.split(VIEW_AT).length !== 2 || code.split(SEEN_AT).length !== 2) throw new Error('vite-three-lean: projectObject changed, recheck the hidden mesh skip');
  return code.replace(VIEW_AT, VIEW_NEW).replace(SEEN_AT, SEEN_NEW);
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
// Finished colour pictures can be packed into compressed blocks later (public/lib/tex-pack.js, phones only). Immutable storage could not change
// its format, so while the page keeps an upload list, plain RGBA pictures are allocated with texImage2D and noted there.
// A picture that already has immutable storage (sent in bands by public/lib/strip-upload.js, or before there was a list) keeps it and is
// updated in place: texImage2D would fail on it, and the picture would stay as it was.
const STORE_AT = '\t\t\tconst useTexStorage = ( texture.isVideoTexture !== true );\n\t\t\tconst allocateMemory = ( sourceProperties.__version === undefined ) || ( forceUpload === true );\n\t\t\tconst dataReady = source.dataReady;\n\t\t\tconst levels = getMipLevels( texture, image );\n';
const STORE_NEW = '\t\t\tconst allocateMemory = ( sourceProperties.__version === undefined ) || ( forceUpload === true );\n\t\t\tconst dataReady = source.dataReady;\n\t\t\tconst levels = getMipLevels( texture, image );\n' +
  '\t\t\tconst packs = globalThis.__koopTexUp !== undefined && ( allocateMemory || sourceProperties.__fixed !== true ) && textureType === _gl.TEXTURE_2D && dataReady && texture.format === 1023 && texture.type === 1009 && texture.magFilter === 1006 && texture.internalFormat === null &&\n' +
  '\t\t\t\ttexture.mipmaps.length === 0 && image.width * image.height >= 32768 && ! ( texture.isVideoTexture || texture.isRenderTargetTexture || texture.isFramebufferTexture || texture.isHTMLTexture );\n' +
  '\t\t\tif ( packs ) globalThis.__koopTexUp.push( [ texture, image.width, image.height, texture.generateMipmaps ? Math.floor( Math.log2( Math.max( image.width, image.height ) ) ) + 1 : 1 ] );\n' +
  '\t\t\tconst useTexStorage = ( texture.isVideoTexture !== true && ! packs );\n\t\t\tif ( allocateMemory ) sourceProperties.__fixed = useTexStorage;\n';
// A packed sheet replaces a texture with fixed storage. Reapply three's own
// sampler state without a GPU round trip, only if it still matches the upload.
const SAMPLER_AT = '\tthis.setTexture2D = setTexture2D;';
const SAMPLER = `	properties.__koopSampler = function ( target, texture ) {
		if ( properties.get( texture ).__cacheKey !== getTextureCacheKey( texture ) ) return false;
		setTextureParameters( target, texture );
		return true;
	};
`;
export function noteUploads(code) {
  if (code.split(STORE_AT).length !== 2 || code.split(SAMPLER_AT).length !== 2) throw new Error('vite-three-lean: uploadTexture changed, recheck the texture packing');
  return code.replace(STORE_AT, STORE_NEW).replace(SAMPLER_AT, SAMPLER + SAMPLER_AT);
}
// Instanced meshes are made with room for the busiest street (32,000 street boxes for 1,158 in Gangnam), and three put the whole room on the
// graphics card and sent all of it again at every change. Send only the instances that are drawn, with a little room to grow, and nothing
// for a mesh without any. The buffer object stays the same when it grows, so vertex array objects remain valid. renderBufferDirect asks
// again, because a mesh may raise its count between the scene pass and its draw.
// three also writes an identity matrix into every slot, which makes the browser back the whole room with memory (39 MB at Gangnam) and
// costs start time. Large rooms stay untouched, and a slot nobody has set becomes an identity matrix when it is first sent or read.
const ROOM_AT = `		for ( let i = 0; i < count; i ++ ) {

			this.setMatrixAt( i, _identity );
`;
const MATRIX_AT = 'return matrix.fromArray( this.instanceMatrix.array, index * 16 );';
export const lazyRooms = (code, least = 1000) => once(once(code, ROOM_AT, ROOM_AT.replace('i < count', `count < ${least} && i < count`), 'InstancedMesh'), MATRIX_AT, `matrix.fromArray( this.instanceMatrix.array, index * 16 );
		return matrix.elements.some( Boolean ) ? matrix : matrix.identity();`, 'InstancedMesh.getMatrixAt');
// A program keeps its two shaders, and each shader its full text, for as long as the program lives: 306 texts, 12 MB at Gangnam.
// Once the program is built nobody reads them again. (Detaching the shaders crashed old iPhones, see three's own note there.)
const SHADERS_AT = 'gl.deleteShader( glVertexShader );\n\t\tgl.deleteShader( glFragmentShader );\n\n\t\tcachedUniforms';
const dropShaderText = code => once(code, SHADERS_AT, "gl.shaderSource( glVertexShader, '' );\n\t\tgl.shaderSource( glFragmentShader, '' );\n\t\t" + SHADERS_AT, 'WebGLProgram');
// A shader that public/lib/shader-shelf.js has already built on the start screen is taken from there instead of being built again.
const BUILD_AT = `	const glVertexShader = WebGLShader( gl, gl.VERTEX_SHADER, vertexGlsl );
	const glFragmentShader = WebGLShader( gl, gl.FRAGMENT_SHADER, fragmentGlsl );

	gl.attachShader( program, glVertexShader );
	gl.attachShader( program, glFragmentShader );
`, LINK_AT = '	gl.linkProgram( program );\n', MADE_AT = '	const program = gl.createProgram();\n';
export const askShelf = code => {
  const from = code.indexOf(BUILD_AT), to = code.indexOf(LINK_AT);
  if (from < 0 || to < from) throw new Error('vite-three-lean: WebGLProgram changed, recheck the shader shelf');
  const body = code.slice(from + BUILD_AT.length, to), c = code.slice(0, from) + `	const shelved = globalThis.__koopShelf?.take( gl, vertexGlsl, fragmentGlsl, parameters.index0AttributeName ?? ( parameters.hasPositionAttribute === true ? 'position' : '' ) );
	const program = shelved ? shelved.program : gl.createProgram();
	const glVertexShader = shelved ? shelved.vs : WebGLShader( gl, gl.VERTEX_SHADER, vertexGlsl );
	const glFragmentShader = shelved ? shelved.fs : WebGLShader( gl, gl.FRAGMENT_SHADER, fragmentGlsl );

	if ( ! shelved ) {

	gl.attachShader( program, glVertexShader );
	gl.attachShader( program, glFragmentShader );
` + body + LINK_AT + '\n	}\n' + code.slice(to + LINK_AT.length);
  return once(c, MADE_AT, '', 'WebGLProgram');
};
// The sun's shadow is read from the depth picture alone, yet each of its two maps also has a full colour picture nobody reads:
// 16 MB at 2048. One byte a texel instead of four, a colour picture has to be there.
const SHADOW_AT = 'shadow.map = new WebGLRenderTarget( _shadowMapSize.x, _shadowMapSize.y );';
// Three draws every shadow with one depth material. Each switch between plain, instanced, batched and skinned objects then looks like a
// changed material: 16 times a frame at Gangnam it gathered all shader parameters and joined them into a key, to find the same program again.
// One copy for each kind of object keeps its program.
const KIND_AT = '\t\t\tresult = ( light.isPointLight === true ) ? _distanceMaterial : _depthMaterial;\n';
const KIND_FN = `	const _kinds = { sun: new Map(), point: new Map() };
	function kindOf( object, point ) {

		const m = object.geometry.morphAttributes, base = point ? _distanceMaterial : _depthMaterial, kinds = point ? _kinds.point : _kinds.sun;
		const key = ( object.isInstancedMesh === true ? 1 + ( object.instanceColor !== null ? 2 : 0 ) + ( object.morphTexture !== null ? 4 : 0 ) : 0 ) +
			( object.isBatchedMesh === true ? 8 + ( object._colorsTexture !== null ? 16 : 0 ) : 0 ) + ( object.isSkinnedMesh === true ? 32 : 0 ) +
			64 * ( ( m.position || m.normal || m.color || [] ).length );
		let kind = kinds.get( key );
		if ( kind === undefined ) kinds.set( key, kind = kinds.size === 0 ? base : base.clone() );
		return kind;

	}

`;
const slimShadow = code => once(once(once(code, SHADOW_AT, SHADOW_AT.replace(' );', ', { format: 1028 } );'), 'WebGLShadowMap'), // 1028: RedFormat
  KIND_AT, '\t\t\tresult = kindOf( object, light.isPointLight === true );\n', 'WebGLShadowMap'), '\tfunction getDepthMaterial(', KIND_FN + '\tfunction getDepthMaterial(', 'WebGLShadowMap');
const INST_FN = `
	function place( array, from, to ) {

		for ( let i = from; i < to; i += 16 ) {

			if ( array[ i + 15 ] !== 0 ) continue;
			let k = 0;
			while ( k < 15 && array[ i + k ] === 0 ) k ++;
			if ( k === 15 ) array[ i ] = array[ i + 5 ] = array[ i + 10 ] = array[ i + 15 ] = 1;

		}

	}

	function instances( attribute, bufferType, count, drawing ) {

		let data = buffers.get( attribute );
		// A full buffer already had its empty slots filled on upload. The draw pass never uploads it again.
		if ( data !== undefined && data.held === undefined && ( drawing || data.version === attribute.version ) ) return;
		const array = attribute.array;
		if ( data === undefined ? ! ( array instanceof Float32Array ) || Object.hasOwn( attribute, 'onUploadCallback' ) : data.held === undefined ) {

			if ( attribute.itemSize === 16 ) place( array, 0, array.length );
			update( attribute, bufferType );
			return;

		}

		const size = attribute.itemSize, all = array.length / size;
		if ( count > all ) count = all;
		const placed = size === 16;
		if ( data === undefined ) {

			data = { buffer: gl.createBuffer(), type: gl.FLOAT, bytesPerElement: 4, version: attribute.version, room: 0, held: 0 };
			attribute.clearUpdateRanges();
			buffers.set( attribute, data );

		} else if ( ! drawing && data.version < attribute.version ) {

			data.version = attribute.version;
			if ( attribute.updateRanges.length > 0 ) {

				gl.bindBuffer( bufferType, data.buffer );
				for ( const r of attribute.updateRanges ) {

					const n = Math.min( r.start + r.count, data.held * size ) - r.start;
					if ( n > 0 ) gl.bufferSubData( bufferType, r.start * 4, array, r.start, n );

				}

				attribute.clearUpdateRanges();

			} else data.held = 0;

		}

		if ( count <= data.held ) return;
		gl.bindBuffer( bufferType, data.buffer );
		if ( count > data.room ) {

			data.held = data.room = Math.min( all, Math.ceil( count * 1.25 ) + 8 );
			if ( placed ) place( array, 0, data.room * 16 );
			gl.bufferData( bufferType, array.subarray( 0, data.room * size ), attribute.usage );

		} else {

			if ( placed ) place( array, data.held * 16, count * 16 );
			gl.bufferSubData( bufferType, data.held * size * 4, array, data.held * size, ( count - data.held ) * size );
			data.held = count;

		}

	}

	return {

		instances: instances,
		get: get,`;
const once = (code, from, to, what) => { if (code.split(from).length !== 2) throw new Error('vite-three-lean: ' + what + ' changed, recheck the instance buffers'); return code.replace(from, () => to); };
const INST_UP = `				attributes.update( object.instanceMatrix, gl.ARRAY_BUFFER );

				if ( object.instanceColor !== null ) {

					attributes.update( object.instanceColor, gl.ARRAY_BUFFER );

				}
`;
// Shapes rest outside the page's memory once the card has them (public/lib/geometry-rest.js). `array` becomes a getter on the class, so all
// attributes keep one object shape and code that reads the numbers later still gets them. Without that module nothing ever rests.
const ARRAY_AT = '\t\tthis.array = array;\n';
const ARRAY_GET = '\tget array() {\n\n\t\treturn this._a !== null ? this._a : globalThis.__koopRest?.wake( this ) ?? null;\n\n\t}\n\n' +
  '\tset array( value ) {\n\n\t\tthis._a = value;\n\t\tthis._r = null;\n\n\t}\n\n';
const restingArray = (code, name) => once(once(code, ARRAY_AT, '\t\tthis._a = array;\n\t\tthis._r = null;\n', name), '\tset needsUpdate( value ) {', ARRAY_GET + '\tset needsUpdate( value ) {', name);
// The WebGPU build takes three in one file and asks for the kind of numbers at every draw. `kind` answers without waking a shape: the
// array, or an empty one of the same type.
const KIND_GET = '\tget kind() {\n\n\t\treturn this._a || ( this._r !== null && ( this._r.asleep || this._r.mine !== null ) ? this._r.kind : this.array );\n\n\t}\n\n';
export const restingCore = code => {
  for (const name of ['BufferAttribute', 'InterleavedBuffer']) {
    const from = code.indexOf(`\nclass ${name} `), to = code.indexOf('\nclass ', from + 1), part = code.slice(from, to);
    if (from < 0 || to < 0) throw new Error('vite-three-lean: ' + name + ' not found');
    code = code.slice(0, from) + once(restingArray(part, name), '\tget array() {', KIND_GET + '\tget array() {', name) + code.slice(to);
  }
  return once(code, '\tget array() {\n\n\t\treturn this.data.array;', '\tget kind() {\n\n\t\treturn this.data.kind;\n\n\t}\n\n\tget array() {\n\n\t\treturn this.data.array;', 'InterleavedBufferAttribute');
};
const SENT = '\t\tattribute.onUploadCallback();\n';
const GONE = 'gl.deleteBuffer( data.buffer );';
const noteShapes = code => {
  if (code.split(SENT).length !== 3) throw new Error('vite-three-lean: WebGLAttributes upload changed, recheck the resting shapes');
  code = once(code, GONE, `if ( ! globalThis.__koopRest?.remove( attribute, data.buffer ) ) ${GONE}`, 'WebGLAttributes.remove');
  return code.replaceAll(SENT, SENT + '\t\tif ( globalThis.__koopRest !== undefined ) globalThis.__koopRest.up( attribute, buffer, gl );\n');
};
const instanceAttributes = code => once(code, '\n\treturn {\n\n\t\tget: get,', INST_FN, 'WebGLAttributes');
const instanceObjects = code => once(once(code, INST_UP, '\t\t\t\tinstances( object, false );\n', 'WebGLObjects.update'), '\treturn {\n\n\t\tupdate: update,', `	function instances( object, drawing ) {

		if ( object.count === 0 ) return;
		attributes.instances( object.instanceMatrix, gl.ARRAY_BUFFER, object.count, drawing );
		if ( object.instanceColor !== null ) attributes.instances( object.instanceColor, gl.ARRAY_BUFFER, object.count, drawing );

	}

	return {

		instances: instances,
		update: update,`, 'WebGLObjects');
// Normals and colours of still shapes go up in tighter numbers: 12 bytes a point are far more than a direction or a colour needs.
// A normal takes 4 bytes (10 bits an axis, at most 0.06 degrees off), on Windows 8 (16 bits an axis, because Direct3D has no
// signed 10 bit format and the driver would keep a wide copy). A colour takes 8 (16 bits a channel). Only whole sets of unit
// vectors or of numbers from 0 to 1 qualify, so coded values stay as they are. The page's own arrays never change, and a shape that
// is written again and again goes back to its plain form.
const TIGHT_FN = `
	const wide = typeof navigator === 'object' && /Windows/.test( navigator.userAgent );

	// Null when a value does not fit.
	function tighten( array, name ) {

		const n = array.length / 3;
		if ( name === 'color' ) {

			const out = new Uint16Array( n * 4 );
			for ( let i = 0, j = 0; j < out.length; j ++ ) {

				const v = array[ i ++ ];
				if ( ! ( v >= 0 && v <= 1 ) ) { out.buffer.transfer?.( 0 ); return null; }
				out[ j ] = v * 65535 + .5;
				if ( ( j & 3 ) === 2 ) j ++;

			}

			return out;

		}

		const out = wide ? new Int16Array( n * 4 ) : new Uint32Array( n );
		for ( let i = 0, j = 0; j < n; j ++ ) {

			const x = array[ i ++ ], y = array[ i ++ ], z = array[ i ++ ], l = x * x + y * y + z * z;
			if ( ! ( l > .98 && l < 1.02 || l === 0 ) ) { out.buffer.transfer?.( 0 ); return null; }
			if ( wide ) {

				out[ j * 4 ] = Math.max( - 32767, Math.min( 32767, Math.round( x * 32767 ) ) );
				out[ j * 4 + 1 ] = Math.max( - 32767, Math.min( 32767, Math.round( y * 32767 ) ) );
				out[ j * 4 + 2 ] = Math.max( - 32767, Math.min( 32767, Math.round( z * 32767 ) ) );

			} else out[ j ] = Math.max( - 511, Math.min( 511, Math.round( x * 511 ) ) ) & 1023
				| ( Math.max( - 511, Math.min( 511, Math.round( y * 511 ) ) ) & 1023 ) << 10
				| ( Math.max( - 511, Math.min( 511, Math.round( z * 511 ) ) ) & 1023 ) << 20;

		}

		return out;

	}

	// The card's numbers as plain ones again, for shapes that rest outside the page's memory (public/lib/geometry-rest.js).
	function readColor( gl, target, array ) {

		const data = new Uint16Array( array.length / 3 * 4 );
		gl.getBufferSubData( target, 0, data );
		for ( let i = 0, j = 0; i < array.length; i ++, j += i % 3 === 0 ? 2 : 1 ) array[ i ] = data[ j ] / 65535;

	}

	function readNormal( gl, target, array ) {

		const n = array.length / 3, data = wide ? new Int16Array( n * 4 ) : new Int32Array( n );
		gl.getBufferSubData( target, 0, data );
		for ( let i = 0, j = 0; j < n; j ++, i += 3 ) for ( let k = 0; k < 3; k ++ )
			array[ i + k ] = wide ? data[ j * 4 + k ] / 32767 : ( data[ j ] << ( 22 - k * 10 ) >> 22 ) / 511;

	}

	function noteTight( attribute, buffer, name ) {

		attribute.onUploadCallback();
		if ( globalThis.__koopRest !== undefined ) globalThis.__koopRest.up( attribute, buffer, gl, name === 'color' ? readColor : readNormal );

	}

	function createTight( attribute, bufferType, name ) {

		const array = attribute.array;
		if ( name !== 'normal' && name !== 'color' || ! ( array instanceof Float32Array ) || attribute.itemSize !== 3 || attribute.usage !== gl.STATIC_DRAW
			|| array.length < 192 || attribute.isInstancedBufferAttribute ) return null;
		const data = tighten( array, name );
		if ( data === null ) return null;
		const buffer = gl.createBuffer();
		gl.bindBuffer( bufferType, buffer );
		gl.bufferData( bufferType, data, gl.STATIC_DRAW );
		data.buffer.transfer?.( 0 );
		noteTight( attribute, buffer, name );
		return { buffer, type: name === 'color' ? gl.UNSIGNED_SHORT : wide ? gl.SHORT : gl.INT_2_10_10_10_REV, bytesPerElement: name === 'color' || wide ? 2 : 1,
			version: attribute.version, size: array.byteLength, tight: true, again: false };

	}

	// Written again. The first time it may be the same shape coming back from disk, so it stays tight if it fits. After that it takes
	// plain numbers in the same buffer, and drawing setups made for the tight form are out of date.
	const forms = { epoch: 0 };
	function rewrite( data, attribute, bufferType, name ) {

		const tight = data.again ? null : tighten( attribute.array, name );
		data.again = true;
		gl.bindBuffer( bufferType, data.buffer );
		if ( tight !== null ) {

			gl.bufferSubData( bufferType, 0, tight );
			tight.buffer.transfer?.( 0 );
			attribute.clearUpdateRanges();
			noteTight( attribute, data.buffer, name );
			return;

		}

		gl.bufferData( bufferType, attribute.array, attribute.usage );
		data.type = gl.FLOAT; data.bytesPerElement = 4; data.tight = false;
		forms.epoch ++;
		attribute.clearUpdateRanges();
		attribute.onUploadCallback();
		if ( globalThis.__koopRest !== undefined ) globalThis.__koopRest.up( attribute, data.buffer, gl );

	}
`;
const tightAttributes = code => [
  // Large immutable landmark shadows can arrive in slices. Adopt the finished buffer
  // inside createBuffer so type detection, rest tracking and disposal stay unchanged.
  ['const buffer = gl.createBuffer();', 'const staged = attribute.takeStagedBuffer?.( gl ); const buffer = staged || gl.createBuffer();'],
  ['gl.bufferData( bufferType, array, usage );', 'if ( ! staged ) gl.bufferData( bufferType, array, usage );'],
  ['\n\tfunction get( attribute ) {', TIGHT_FN + '\n\tfunction get( attribute ) {'],
  ['function update( attribute, bufferType ) {', 'function update( attribute, bufferType, name ) {'],
  ['buffers.set( attribute, createBuffer( attribute, bufferType ) );', 'buffers.set( attribute, createTight( attribute, bufferType, name ) || createBuffer( attribute, bufferType ) );'],
  ['\t\t\tupdateBuffer( data.buffer, attribute, bufferType );', '\t\t\tif ( data.tight ) rewrite( data, attribute, bufferType, name ); else updateBuffer( data.buffer, attribute, bufferType );'],
  ['\t\tget: get,', '\t\tforms: forms,\n\t\tget: get,'],
].reduce((c, [from, to]) => once(c, from, to, 'WebGLAttributes'), code);
const tightGeometries = code => once(code, 'attributes.update( geometryAttributes[ name ], gl.ARRAY_BUFFER );', 'attributes.update( geometryAttributes[ name ], gl.ARRAY_BUFFER, name );', 'WebGLGeometries');
const tightBindings = code => [
  ['function WebGLBindingStates( gl, attributes ) {\n', 'function WebGLBindingStates( gl, attributes ) {\n\n\tconst forms = attributes.forms;\n'],
  ['\t\tconst cachedAttributes = currentState.attributes;', '\t\tif ( currentState.epoch !== forms.epoch ) return true;\n\t\tconst cachedAttributes = currentState.attributes;'],
  ['\t\tcurrentState.attributes = cache;', '\t\tcurrentState.epoch = forms.epoch;\n\t\tcurrentState.attributes = cache;'],
  ['const normalized = geometryAttribute.normalized;\n\t\t\t\t\tconst size = geometryAttribute.itemSize;\n', ''],
  ['\t\t\t\t\tconst buffer = attribute.buffer;', '\t\t\t\t\tconst normalized = attribute.tight || geometryAttribute.normalized;\n\t\t\t\t\tconst size = attribute.tight ? 4 : geometryAttribute.itemSize;\n\t\t\t\t\tconst buffer = attribute.buffer;'],
].reduce((c, [from, to]) => once(c, from, to, 'WebGLBindingStates'), code);
// Three remembers the last value of every uniform in a plain array, and each matrix element stored there became an object of its own:
// about 6 MB of garbage a second at Gangnam. Vectors and matrices of a known size get a fixed row of doubles. It starts at zero,
// which is what a uniform holds after linking. Single floats keep the plain array, because an undefined value must still be skipped.
const UNIFORM_AT = '\t\tthis.cache = [];\n\t\tthis.type = activeInfo.type;\n\t\tthis.setValue = getSingularSetter( activeInfo.type );';
// Comparing through the shared arraysEqual(), which sees every kind of array, read each number into an object as well. A loop of its own does not.
const matrixRow = (code, n, k) => once(code, `\t\tif ( arraysEqual( cache, elements ) ) return;\n\n\t\tmat${n}array.set( elements );\n\n\t\tgl.uniformMatrix${n}fv( this.addr, false, mat${n}array );\n\n\t\tcopyArray( cache, elements );\n`,
  `\t\tlet same = true;\n\t\tfor ( let i = 0; i < ${k}; i ++ ) { const e = elements[ i ]; if ( cache[ i ] !== e ) { same = false; cache[ i ] = e; } mat${n}array[ i ] = e; }\n\t\tif ( ! same ) gl.uniformMatrix${n}fv( this.addr, false, mat${n}array );\n`, 'WebGLUniforms');
// Keep the last values sent to each linked program. The same shadow
// matrices are passed by many materials, and may change in place between
// passes. Compare at upload precision without flattening into a second row.
const SHADOW_MATRICES = 'const data = flatten( v, this.size, 16 );';
const shadowRows = code => once(code, SHADOW_MATRICES, `if ( this.id === 'directionalShadowMatrix' || this.id === 'spotLightMatrix' ) {
    if ( v[ 0 ]?.isMatrix4 ) {
      let changed = this.cache.length !== this.size * 16;
      if ( changed ) this.cache = new Float32Array( this.size * 16 );
      const row = this.cache;
      for ( let i = 0, k = 0; i < this.size; i ++ ) {
        const elements = v[ i ].elements;
        for ( let j = 0; j < 16; j ++, k ++ ) {
          const x = Math.fround( elements[ j ] );
          if ( ! Object.is( row[ k ], x ) ) { row[ k ] = x; changed = true; }
        }
      }
      if ( changed ) gl.uniformMatrix4fv( this.addr, false, row );
      return;
    }
    // Raw (including partial) uploads invalidate the cached matrix row.
    this.cache = [];
  }
  ${SHADOW_MATRICES}`, 'WebGLUniforms');
const uniformRows = code => shadowRows(matrixRow(matrixRow(uniformRow(code), 3, 9), 4, 16));
const uniformRow = code => once(once(code, UNIFORM_AT, UNIFORM_AT.replace('[]', 'ROW[ activeInfo.type ] ? new Float64Array( ROW[ activeInfo.type ] ) : []'), 'WebGLUniforms'),
  'class SingleUniform {', 'const ROW = { 0x8b50: 2, 0x8b51: 3, 0x8b52: 4, 0x8b5a: 4, 0x8b5b: 9, 0x8b5c: 16 };\n\nclass SingleUniform {', 'WebGLUniforms');
// Three replaces all WebGL managers on restore. A live object can otherwise keep each manager alive
// through its dispose listener, then ask the new context to delete handles from every old one.
// Reuse Three's weak inventories once on loss. Never dispose game objects or access GL here.
function forgetLostShapes(code) {
  return once(once(code, 'function dispose() {', 'function dispose( lost ) {', 'WebGLGeometries'),
    'if ( geometry !== undefined ) destroyGeometry( geometry );', `if ( geometry === undefined ) continue;
			if ( lost ) {
				geometry.removeEventListener( 'dispose', onGeometryDispose );
				registry.unregister( geometry );
				delete geometries[ id ];
			} else destroyGeometry( geometry );`, 'WebGLGeometries');
}
function forgetLostPictures(code) {
  return once(once(code, 'function dispose() {', 'function dispose( lost ) {', 'WebGLTextures'),
    'if ( object === undefined ) continue;', `if ( object === undefined ) continue;
			if ( lost ) {
				if ( object.isRenderTarget ) properties.get( object ).__depthDisposeCallback?.();
				object.removeEventListener( 'dispose', object.isRenderTarget ? onRenderTargetDispose : onTextureDispose );
				_registry.unregister( ref );
				continue;
			}`, 'WebGLTextures');
}
// Instances and uniform groups have no inventory. Give them one stable listener per renderer that
// delegates to the current manager, as Three already does for materials. No new list of scene objects.
const onContextLoss = code => [
  ['_isContextLost = true;', `_isContextLost = true;
			geometries?.dispose( true );
			textures?.dispose( true );`],
  ['function onContextLost( event ) {', `function releaseInstance( event ) { objects.release( event ); }
		function releaseGroup( event ) { uniformsGroups.release( event ); }
		function onContextLost( event ) {`],
  ['new WebGLObjects( _gl, geometries, attributes, bindingStates, info )', 'new WebGLObjects( _gl, geometries, attributes, bindingStates, info, releaseInstance )'],
  ['new WebGLUniformsGroups( _gl, info, capabilities, state )', 'new WebGLUniformsGroups( _gl, info, capabilities, state, releaseGroup )'],
].reduce((c, [from, to]) => once(c, from, to, 'WebGLRenderer'), code);

function stableRelease(code, groups) {
  const signature = groups ? 'function WebGLUniformsGroups( gl, info, capabilities, state' : 'function WebGLObjects( gl, geometries, attributes, bindingStates, info';
  const handler = groups ? 'onUniformsGroupsDispose' : 'onInstancedMeshDispose';
  const listener = "EventListener( 'dispose', " + handler + ' )';
  if (code.split(listener).length !== (groups ? 3 : 4)) throw Error('Recheck the ' + handler + ' listener');
  let c = once(code, signature + ' ) {', signature + ', release ) {\n\trelease ??= ' + handler + ';', handler);
  c = c.replaceAll(listener, "EventListener( 'dispose', release )");
  if (groups) c = once(c, 'gl.deleteBuffer( buffers[ uniformsGroup.id ] );', 'if ( buffers[ uniformsGroup.id ] ) gl.deleteBuffer( buffers[ uniformsGroup.id ] );', handler);
  return once(c, 'dispose: dispose', 'release: ' + handler + ', dispose: dispose', handler);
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
      let rooms = false;
      const obj3d = /three[\\/]src[\\/]core[\\/]Object3D\.js$/.test(id);
      if (obj3d) code = skipStillMatrices(code);
      if (/three[\\/]src[\\/]renderers[\\/]WebGLRenderer\.js$/.test(id)) return { code: onContextLoss(shareFrame(scaleDots(skipHidden(skipEmptyDraws(stubRenderer(code)))))), map: null };
      if (/three[\\/]src[\\/]renderers[\\/]webgl[\\/]WebGLAttributes\.js$/.test(id)) return { code: tightAttributes(instanceAttributes(noteShapes(code))), map: null };
      if (/three[\\/]src[\\/]renderers[\\/]webgl[\\/]WebGLGeometries\.js$/.test(id)) return { code: forgetLostShapes(tightGeometries(code)), map: null };
      if (/three[\\/]src[\\/]renderers[\\/]webgl[\\/]WebGLBindingStates\.js$/.test(id)) return { code: tightBindings(code), map: null };
      if (/three[\\/]src[\\/]renderers[\\/]webgl[\\/]WebGLUniforms\.js$/.test(id)) return { code: uniformRows(listOwn(code)), map: null };
      const holder = /three[\\/]src[\\/]core[\\/](BufferAttribute|InterleavedBuffer)\.js$/.exec(id);
      if (holder) code = restingArray(code, holder[1]);
      const plain = /three[\\/]src[\\/](?:core|math)[\\/](Box3|BufferAttribute|BufferGeometry)\.js$/.exec(id);
      if (plain) code = plainRows(code, plain[1]);
      if (/three[\\/]src[\\/]renderers[\\/]webgl[\\/]WebGLShadowMap\.js$/.test(id)) return { code: slimShadow(code), map: null };
      if (/three[\\/]src[\\/]renderers[\\/]webgl[\\/]WebGLProgram\.js$/.test(id)) return { code: askShelf(dropShaderText(shareFrameText(code))), map: null };
      if (/three[\\/]src[\\/]objects[\\/]InstancedMesh\.js$/.test(id)) { code = lazyRooms(code); rooms = true; }
      if (/three[\\/]src[\\/]renderers[\\/]webgl[\\/]WebGLObjects\.js$/.test(id)) return { code: stableRelease(instanceObjects(code), false), map: null };
      if (/three[\\/]src[\\/]renderers[\\/]webgl[\\/]WebGLUniformsGroups\.js$/.test(id)) return { code: stableRelease(code, true), map: null };
      if (/three[\\/]src[\\/]renderers[\\/]webgl[\\/]WebGLTextures\.js$/.test(id)) return { code: forgetLostPictures(noteUploads(code)), map: null };
      if (!/three[\\/]src[\\/]/.test(id) || /[\\/]nodes[\\/]/.test(id) || !code.includes('\ttoJSON(')) return obj3d || rooms || holder || plain ? { code, map: null } : undefined;
      let out = '', i = 0, n = 0;
      for (;;) {
        const k = code.indexOf('\n\ttoJSON(', i);
        if (k < 0) break;
        const open = code.indexOf('{', k);
        let depth = 0, j = open;
        for (; j < code.length; j++) { const c = code[j]; if (c === '{') depth++; else if (c === '}' && !--depth) break; }
        out += code.slice(i, k + 1) + STUB; i = j + 1; n++;
      }
      if (!n) return obj3d || rooms || holder || plain ? { code, map: null } : undefined;
      return { code: out + code.slice(i), map: null };
    },
  };
}

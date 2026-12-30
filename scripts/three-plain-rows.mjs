// three reads and writes a shape's corners one number at a time: getX, getY and getZ each fetch the array again (the array is a getter here,
// see geometry-rest.js) and ask whether it is normalized. A sign or a shop front arrives with 50,000 to 150,000 corners, and measuring one
// took 5 to 13 ms in the frame that showed it. A plain Float32Array of at least three numbers a corner is walked directly instead.
// Every number comes out bit for bit as before: the sums are written in three's own order and are stored through the same Float32Array.
// Interleaved, packed, half float, normalized and GL buffers keep three's own way.
const PLAIN = '\n// the numbers themselves when they are plain floats, or null (scripts/three-plain-rows.mjs)\n' +
  'function plainRow( a ) {\n\n\tif ( a.isBufferAttribute !== true || a.isGLBufferAttribute === true || a.isFloat16BufferAttribute === true || a.normalized || ! ( a.itemSize >= 3 ) ) return null;\n' +
  '\tconst row = a.array;\n\treturn row instanceof Float32Array && a.count * a.itemSize <= row.length ? row : null;\n\n}\n';

const swap = (code, from, to, what) => {
  if (code.split(from).length !== 2) throw new Error('three-plain-rows: ' + what + ' changed in three, recheck the direct loop');
  return code.replace(from, () => to);
};

const BOX_AT = `		this.makeEmpty();

		for ( let i = 0, il = attribute.count; i < il; i ++ ) {
`;
const BOX_NEW = `		this.makeEmpty();

		const row = plainRow( attribute );
		if ( row !== null ) {

			const step = attribute.itemSize, end = attribute.count * step;
			let ax = Infinity, ay = Infinity, az = Infinity, bx = - Infinity, by = - Infinity, bz = - Infinity;
			for ( let k = 0; k < end; k += step ) {

				const x = row[ k ], y = row[ k + 1 ], z = row[ k + 2 ];
				ax = Math.min( ax, x ); ay = Math.min( ay, y ); az = Math.min( az, z );
				bx = Math.max( bx, x ); by = Math.max( by, y ); bz = Math.max( bz, z );

			}

			this.min.set( ax, ay, az );
			this.max.set( bx, by, bz );
			return this;

		}

${BOX_AT.slice(BOX_AT.indexOf('\t\tfor'))}`;
const box = code => swap(code, BOX_AT, BOX_NEW, 'Box3.setFromBufferAttribute');

const BALL_AT = `			let maxRadiusSq = 0;

			for ( let i = 0, il = position.count; i < il; i ++ ) {
`;
const BALL_NEW = `			let maxRadiusSq = 0;

			const row = plainRow( position );
			if ( row !== null ) {

				const step = position.itemSize, end = position.count * step, cx = center.x, cy = center.y, cz = center.z;
				for ( let k = 0; k < end; k += step ) {

					const dx = cx - row[ k ], dy = cy - row[ k + 1 ], dz = cz - row[ k + 2 ];
					maxRadiusSq = Math.max( maxRadiusSq, dx * dx + dy * dy + dz * dz );

				}

			} else ${BALL_AT.slice(BALL_AT.indexOf('for'))}`;

const UNIT_AT = `		const normals = this.attributes.normal;

		for (`;
const UNIT_NEW = `		const normals = this.attributes.normal;

		const row = plainRow( normals );
		if ( row !== null ) {

			for ( let k = 0, step = normals.itemSize, end = normals.count * step; k < end; k += step ) unitRow( row, k, row[ k ], row[ k + 1 ], row[ k + 2 ] );
			return;

		}

		for (`;
// Vector3.normalize(): one over the length first, then three products
const UNIT_FN = `
function unitRow( row, k, x, y, z ) {

	const s = 1 / ( Math.sqrt( x * x + y * y + z * z ) || 1 );
	row[ k ] = x * s; row[ k + 1 ] = y * s; row[ k + 2 ] = z * s;

}
`;

// Shared corners add up in the Float32Array after every triangle, so each sum is rounded where three rounds it.
const FACE_AT = `			// indexed elements

			if ( index ) {
`;
const FACE_NEW = `			const at = plainRow( positionAttribute ), up = plainRow( normalAttribute );
			const order = index && index.isInterleavedBufferAttribute !== true && index.isGLBufferAttribute !== true && index.itemSize === 1 && ! index.normalized ? index.array : null;

			if ( at !== null && up !== null && ( ! index || order instanceof Uint16Array || order instanceof Uint32Array ) ) {

				const step = positionAttribute.itemSize, out = normalAttribute.itemSize, end = index ? index.count : positionAttribute.count;
				for ( let i = 0; i < end; i += 3 ) {

					const vA = order ? order[ i ] : i, vB = order ? order[ i + 1 ] : i + 1, vC = order ? order[ i + 2 ] : i + 2;
					const a = vA * step, b = vB * step, c = vC * step;
					const bx = at[ b ], by = at[ b + 1 ], bz = at[ b + 2 ];
					const cx = at[ c ] - bx, cy = at[ c + 1 ] - by, cz = at[ c + 2 ] - bz;
					const ax = at[ a ] - bx, ay = at[ a + 1 ] - by, az = at[ a + 2 ] - bz;
					const x = cy * az - cz * ay, y = cz * ax - cx * az, z = cx * ay - cy * ax;
					const p = vA * out, q = vB * out, r = vC * out;
					if ( order ) {

						// three reads all three corners before it writes one: a corner used twice in a triangle keeps the last sum
						const px = up[ p ] + x, py = up[ p + 1 ] + y, pz = up[ p + 2 ] + z;
						const qx = up[ q ] + x, qy = up[ q + 1 ] + y, qz = up[ q + 2 ] + z;
						const rx = up[ r ] + x, ry = up[ r + 1 ] + y, rz = up[ r + 2 ] + z;
						up[ p ] = px; up[ p + 1 ] = py; up[ p + 2 ] = pz;
						up[ q ] = qx; up[ q + 1 ] = qy; up[ q + 2 ] = qz;
						up[ r ] = rx; up[ r + 1 ] = ry; up[ r + 2 ] = rz;

					} else {

						up[ p ] = up[ q ] = up[ r ] = x;
						up[ p + 1 ] = up[ q + 1 ] = up[ r + 1 ] = y;
						up[ p + 2 ] = up[ q + 2 ] = up[ r + 2 ] = z;

					}

				}

			} else if ( index ) {
`;
const shape = code => [
  ['computeBoundingSphere', BALL_AT, BALL_NEW],
  ['normalizeNormals', UNIT_AT, UNIT_NEW],
  ['computeVertexNormals', FACE_AT, FACE_NEW],
].reduce((c, [what, from, to]) => swap(c, from, to, 'BufferGeometry.' + what), code);

const LOOP = '\n\n\t\tfor ( let i = 0, l = this.count; i < l; i ++ ) {\n';
const turned = (name, body) => [`\t${name}( m ) {${LOOP}`, `\t${name}( m ) {

		const row = plainRow( this );
		if ( row !== null ) {

			const e = m.elements;
			for ( let k = 0, step = this.itemSize, end = this.count * step; k < end; k += step ) {

				const x = row[ k ], y = row[ k + 1 ], z = row[ k + 2 ];
${body}
			}

			return this;

		}${LOOP}`, name];
const TURNS = [
  turned('applyMatrix4', `				const w = 1 / ( e[ 3 ] * x + e[ 7 ] * y + e[ 11 ] * z + e[ 15 ] );
				row[ k ] = ( e[ 0 ] * x + e[ 4 ] * y + e[ 8 ] * z + e[ 12 ] ) * w;
				row[ k + 1 ] = ( e[ 1 ] * x + e[ 5 ] * y + e[ 9 ] * z + e[ 13 ] ) * w;
				row[ k + 2 ] = ( e[ 2 ] * x + e[ 6 ] * y + e[ 10 ] * z + e[ 14 ] ) * w;
`),
  turned('applyNormalMatrix', `				unitRow( row, k, e[ 0 ] * x + e[ 3 ] * y + e[ 6 ] * z, e[ 1 ] * x + e[ 4 ] * y + e[ 7 ] * z, e[ 2 ] * x + e[ 5 ] * y + e[ 8 ] * z );
`),
];
const rows = code => TURNS.reduce((c, [from, to, what]) => swap(c, from, to, 'BufferAttribute.' + what), code);

// The two helpers go after the imports of each file, before its first top level line.
const helped = (code, first, text, what) => swap(code, first, text + first, what);
const parts = { Box3: [box, '\nclass Box3 ', PLAIN], BufferGeometry: [shape, '\nclass BufferGeometry extends ', PLAIN + UNIT_FN], BufferAttribute: [rows, '\nclass BufferAttribute ', PLAIN + UNIT_FN] };
export const plainRows = (code, name) => { const [change, first, text] = parts[name]; return helped(change(code), first, text, name); };
// The WebGPU build takes three in one file, where interleaved buffers have loops that read the same. Those stay as they are.
export const plainCore = code => {
  const from = code.indexOf('\nclass BufferAttribute '), to = code.indexOf('\nclass ', from + 1);
  if (from < 0 || to < 0) throw new Error('three-plain-rows: BufferAttribute not found in three.core.js');
  return helped(shape(box(code.slice(0, from) + rows(code.slice(from, to)) + code.slice(to))), '\nclass Box3 ', PLAIN + UNIT_FN, 'three.core.js');
};

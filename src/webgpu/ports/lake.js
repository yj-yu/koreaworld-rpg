// Lake and moat water, ported from streamer-shaders.json lake plus waveLake() in src/tree-wind.js.
// Generated once with Three's GLSL transpiler, then corrected by hand. tests/webgpu-parity.mjs compares it with
// the GLSL original, so change both together.
// Two traps the transpiler leaves: mat2(...) literals are row-major in TSL (GLSL is column-major), and a
// function with a declared layout is cached as text, so it may read neither varyings nor uniforms: their names
// change with the next material or light setup. lakeMirror is therefore built inline.
import { DataTexture } from 'three/webgpu';
import { float, vec2, vec3, vec4, mat2, abs, smoothstep, sub, cos, dot, If, Fn, mul, add, div, texture, uv, max, min, Break, Loop, floor, fract, mod, sin, cameraPosition, length, exp, select, fwidth, mix, normalize, clamp, pow, reflect, sqrt, varying, positionWorld, reference } from 'three/tsl';

export function portLake( material ) {

	const U = material.uniforms, read = ( key, type ) => reference( 'value', type, U[ key ] );
	const [ uTime, uNight, uFogNear, uFogFar, uWave, uIce, uLakeValid ] =
		[ 'uTime', 'uNight', 'uFogNear', 'uFogFar', 'uWave', 'uIce', 'uLakeValid' ].map( k => read( k, 'float' ) );
	const [ uSunCol, uFogCol, uSkyTint ] = [ 'uSunCol', 'uFogCol', 'uSkyTint' ].map( k => read( k, 'color' ) );
	const uSunDir = read( 'uSunDir', 'vec3' ), uLakeClip = read( 'uLakeClip', 'mat4' );
	const uHC = U.uHC.value.map( c => reference( 'c', 'color', { c } ) );
	// The reflected frame arrives with the post pass. Until then uLakeValid stays 0.
	const uLakeFrame = material.lakeFrame = texture( U.uLakeFrame.value || new DataTexture( new Uint8Array( 4 ), 1, 1 ) );

	const vW = varying( positionWorld, 'vW' );
	const dMoj = abs( positionWorld.sub( vec3( 109., 35.1, - 292.5 ) ) );
	const vMoj = varying( sub( 1., smoothstep( .78, 1., max( dMoj.x.div( 67. ), max( dMoj.y.div( 1.6 ), dMoj.z.div( 13. ) ) ) ) ), 'vMoj' );
	const lakeBed = varying( uv(), 'lakeBed' );

	const windRipples = Fn( ( [ p, t, foot, drift ] ) => {

		const kx = vec3( 4.7, - 4.9, 15.1 ), kz = vec3( 7.2, 16.8, 19. );
		const pixel = abs( kx ).mul( foot.x ).add( kz.mul( foot.y ) );
		const resolved = sub( 1., smoothstep( vec3( .75 ), vec3( 3. ), pixel ) );

		// Offset neighbouring packets with slowly advected, non-periodic
		// gradients. Fixed crossing wave trains otherwise form a diamond grid.

		const q = (p.add( drift )).toVar();
		const phase = kx.mul( q.x ).add( kz.mul( q.y ) ).sub( vec3( 9.18, 13.1, 15.41 ).mul( t ) );
		const ridge = cos( phase ).mul( resolved ).mul( vec3( .018, .009, .007 ) );
		const tilt = (vec2( dot( kx, ridge ), dot( kz, ridge ) )).toVar();

		// Longer wind waves survive beyond the capillary band. Use the
		// projected wavelength on both axes to suppress distant moire.

		const phaseLong = vec2( dot( q, vec2( - 1.24, 2.13 ) ), dot( q, vec2( .74, 3.7 ) ) ).sub( vec2( 4.92, 6.08 ).mul( t ) ).add( drift.yx.mul( 1.4 ) );
		const width = foot.x.mul( vec2( 1.24, .74 ) ).add( foot.y.mul( vec2( 2.13, 3.7 ) ) );
		const swell = cos( phaseLong ).mul( sub( 1., smoothstep( vec2( .62 ), vec2( 2.8 ), width ) ) );
		tilt.addAssign( mat2( - .041, .012, .070, .062 ).mul( swell ) );

		If( resolved.z.greaterThan( .001 ), () => {

			// Short crosswind wavelets. Bend their fronts over the crests instead
			// of adding an independent grain that looks fixed to the screen.

			const ax = vec3( - 31., 17., 67. ), az = vec3( 26., 58., 45. );
			const band = sub( 1., smoothstep( vec3( .72 ), vec3( 3. ), abs( ax ).mul( foot.x ).add( az.mul( foot.y ) ) ) );
			const crest = q.add( tilt.mul( .091 ) ).add( drift.yx.mul( .61 ) );
			const fine = cos( ax.mul( crest.x ).add( az.mul( crest.y ) ).sub( vec3( 19.94, 24.35, 28.12 ).mul( t ) ) );
			const slope = fine.mul( band ).mul( vec3( .0047, .0032, .0019 ) );
			tilt.addAssign( vec2( dot( ax, slope ), dot( az, slope ) ).mul( resolved.z ) );

		} );

		return tilt;

	}, { p: 'vec2', t: 'float', foot: 'vec2', drift: 'vec2', return: 'vec2' } );

	// Peak-normalised GGX distribution. Broaden unresolved glints while
	// reducing peak radiance. Sky and direct light use the same surface normal.

	const waterGlint = Fn( ( [ nh, pixel ] ) => {

		const a2 = add( .0016, mul( .009, smoothstep( .004, .14, pixel ) ) );
		const lobe = a2.div( sub( 1., nh.mul( nh ).mul( sub( 1., a2 ) ) ) );

		return lobe.mul( lobe ).mul( div( .0016, a2 ) );

	}, { nh: 'float', pixel: 'float', return: 'float' } );

	// Intersect the reflected ray with the previous view's linear depth.
	// Use a distant starting plane to avoid sampling the water itself. A
	// disocclusion, the sky or an offscreen hit falls back to the sky tint.

	const lakeMirror = ( ray ) => {

		const found = vec4( 0. ).toVar();
		const origin = uLakeClip.mul( vec4( vW, 1. ) ).toVar();
		const dir = uLakeClip.mul( vec4( ray, 0. ) ).toVar();
		const t = float( 125. ).toVar();

		If( dir.w.greaterThanEqual( .15 ).and( ray.y.greaterThanEqual( .015 ) ), () => {

			Loop( 4, () => {

				const p = origin.add( dir.mul( t ) ).toVar();
				const suv = p.xy.div( p.w ).mul( .5 ).add( .5 ).toVar();
				const edge = sub( .5, max( abs( suv.x.sub( .5 ) ), abs( suv.y.sub( .5 ) ) ) ).toVar();
				If( edge.lessThan( 0. ), () => Break() );
				const hit = uLakeFrame.sample( suv ).level( 0. ).toVar();
				const dt = hit.a.sub( p.w ).div( dir.w ).toVar();
				If( abs( dt ).lessThan( t.mul( .018 ).add( .75 ) ), () => {

					found.assign( vec4( min( hit.rgb, vec3( 3. ) ), smoothstep( 0., .055, edge ).mul( smoothstep( 2., 10., t ) ) ) );
					Break();

				} );
				t.addAssign( dt );
				If( t.lessThan( 1. ).or( t.greaterThan( 600. ) ), () => Break() );

			} );

		} );
		return found;

	};

	const lwN = Fn( ( [ p ] ) => {

		const i = floor( p ), f = fract( p ), u = f.mul( f ).mul( sub( 3., mul( 2., f ) ) );
		const j = mod( vec4( i, i.add( 1. ) ), 289. ), h = fract( sin( j.xzxz.mul( 127.1 ).add( j.yyww.mul( 311.7 ) ) ).mul( 43758.5 ) );
		const a = h.y.sub( h.x ), b = h.z.sub( h.x ), k = h.w.sub( h.z ).sub( a );

		return vec3( h.x.add( a.mul( u.x ) ).add( b.add( k.mul( u.x ) ).mul( u.y ) ), mul( 6., f ).mul( sub( 1., f ) ).mul( vec2( a.add( k.mul( u.y ) ), b.add( k.mul( u.x ) ) ) ) );

	}, { p: 'vec2', return: 'vec3' } );

	const main = Fn( builder => {
		const ic = select( uIce.greaterThan( 0. ), sub( 1., smoothstep( uIce.mul( 1.3 ).sub( .25 ), uIce.mul( 1.3 ).sub( .2 ), lwN( vW.xz.mul( .006 ) ).x ) ), 0. ).toVar();

		const t = uTime, dm = length( cameraPosition.sub( vW ) ), de = exp( dm.negate().mul( .0015 ) ), a = float( .52 ).toVar();
		const q = (vW.xz.mul( .095 )).toVar();
		const w = (vec3( 0. )).toVar();
		const R = mat2( .8, .6, - .6, .8 ), M = mat2( 1.,0.,0.,1. ).toVar();

		Loop( 3, ( { i } ) => {

			const n = lwN( q.add( vec2( t.mul( select( i.equal( 1 ), - .32, .36 ) ), t.mul( select( i.equal( 2 ), - .25, .22 ) ) ) ) );
			w.addAssign( vec3( n.x.mul( a ), n.yz.mul( M ).mul( a ) ) );
			q.assign( R.mul( q ).mul( 2.08 ).add( 17.3 ) );
			M.assign( R.mul( M ).mul( 2.08 ) );
			a.mulAssign( .52 );

		} );

		const h = w.x.mul( 2. ).sub( .93 ), spk = lwN( vW.xz.mul( .62 ).add( vec2( t.mul( .85 ), t.negate().mul( .6 ) ) ) ).x;
		const g = (w.yz.mul( de ).mul( .51 )).toVar();
		const pixel = fwidth( vW.xz );
		const footprint = max( pixel.x, pixel.y );

		If( footprint.lessThan( .55 ), () => {

			const chop = (lwN( vW.xz.mul( 2.72 ).add( vec2( t.mul( 1.1 ), t.negate().mul( .8 ) ) ) )).toVar();
			const drift = vec2( h, spk ).mul( .21 ).add( vec2( chop.x.sub( .5 ), chop.y.mul( .25 ) ).mul( .115 ) );
			g.addAssign( windRipples( vW.xz, t, pixel, drift ).mul( .85 ).add( chop.yz.mul( .24 ) ).mul( sub( 1., smoothstep( .075, .55, footprint ) ) ) );

		} );

		// Sheltered water has a shorter fetch than the open river.

		g.mulAssign( mix( .38, 1., vMoj ) );
		const calm = mul( .44, uWave ).mul( sub( 1., ic ) );
		const N = normalize( vec3( g.x.mul( calm ), 1., g.y.mul( calm ) ) );
		const V = normalize( cameraPosition.sub( vW ) ), L = normalize( uSunDir ), H = normalize( L.add( V ) );
		const fr = add( .0204, mul( .9796, pow( sub( 1., clamp( dot( N, V ), 0., 1. ) ), 5. ) ) );
		const body = (mix( uHC[ 0 ], uHC[ 1 ], clamp( add( .51, mul( .23, h ) ), 0., 1. ) )).toVar();
		const sky = mix( uHC[ 2 ], uSkyTint, mul( .32, sub( 1., uNight ) ) );
		const shelf = lakeBed.y.mul( exp( float(-2.9).mul( max( 0., lakeBed.x ) ) ) );
		body.assign( mix( body, vec3( .26, .235, .15 ).mul( add( .78, mul( .34, spk ) ) ), shelf.mul( sub( 1., uNight ) ) ) );
		const col = (mix( body, sky, add( .052, mul( .78, fr ) ) )).toVar();

		If( uLakeValid.greaterThan( .5 ).and( vMoj.lessThan( .01 ) ).and( dm.lessThan( 450. ) ), () => {

			const ray = reflect( V.negate(), normalize( vec3( N.x.mul( .41 ), 1., N.z.mul( .41 ) ) ) );
			const hit = (lakeMirror( ray )).toVar();

			// This shader decodes the display-like lake palette below. Convert the
			// linear history back to that palette before mixing in the reflection.

			col.assign( mix( col, sqrt( hit.rgb.mul( .87 ) ), hit.a.mul( add( .23, mul( .62, fr ) ) ).mul( sub( 1., smoothstep( 200., 450., dm ) ) ) ) );

		} );

		const nh = clamp( dot( N, H ), 0., 1. );
		const sunVis = smoothstep( - .05, .12, L.y ).mul( sub( 1., uNight.mul( .72 ) ) ).add( uNight.mul( .22 ) );
		const glint = waterGlint( nh, footprint );
		col.addAssign( mix( uSunCol, vec3( .55, .72, 1. ), uNight ).mul( sunVis ).mul( glint.mul( 3.8 ).add( pow( nh, 108. ).mul( .42 ) ).add( pow( nh, 12. ).mul( .095 ).mul( fr ) ) ) );

		If( vMoj.greaterThan( 0. ), () => {

			const rel = vW.xz.sub( vec2( 114.267, - 292.6 ) );
			const x = dot( rel, vec2( .99834, .05752 ) );
			const z = dot( rel, vec2( - .05752, .99834 ) );
			const clipM = abs( x ).sub( 13.75 );
			const wallM = sub( 1., smoothstep( - 2., 2.5, clipM ) );
			const inner = sub( 1., smoothstep( 14., 55., dm ) );
			const chop = (float( 0. )).toVar();

			If( inner.greaterThan( 0. ), () => {

				const capillary = lwN( vec2( x.mul( 8.75 ).add( z.mul( .91 ) ).sub( t.mul( 1.9 ) ).add( h ), z.mul( 3.48 ).sub( x.mul( .76 ) ).sub( t.mul( .6 ) ).add( spk ) ) );
				chop.assign( inner.mul( capillary.x.sub( .5 ).add( mul( .18, capillary.y ) ) ) );

			} );

			const ripple = clamp( add( .48, mul( .29, g.x ) ).add( mul( .14, g.y ) ).add( mul( .5, spk.sub( .5 ) ) ).add( mul( .69, chop ) ), 0., 1. );
			const rayM = reflect( V.negate(), normalize( vec3( N.x.mul( .19 ).add( chop.mul( .13 ) ), 1., N.z.mul( .27 ) ) ) );
			const slopeM = div( 1., max( .065, rayM.y ) );
			const mouth = x.add( rayM.x.mul( mul( 3.6, slopeM ) ) );
			const bankM = smoothstep( 7.58, 9.2, abs( z.add( rayM.z.mul( mul( 4.8, slopeM ) ) ) ) );
			const edgeM = abs( abs( mouth ).sub( 13.75 ) );
			const bM = div( 1., add( 1., edgeM.mul( edgeM ).mul( .075 ) ) );
			const foamM = sub( 1., smoothstep( - 59., - 37., x ) );
			const rimM = div( 1., add( 1., clipM.mul( clipM ).mul( .029 ) ) );
			const sideM = smoothstep( 1.7, 5.4, abs( z.add( 1.5 ).add( g.y.mul( .55 ) ) ) );
			const m = mul( .45, spk ).add( mul( .49, ripple ) ).add( .061 ).add( mul( .19, h ) ).add( chop.mul( .56 ) );
			const glints = smoothstep( .48, 1.06, m );
			const ribbon = mix( vec3( .38, .65, 1. ), vec3( .98, .61, .83 ), smoothstep( - 2., 3., z.add( mul( 2., g.y ) ) ) );
			const litStone = (ribbon.mul( rimM.mul( add( .083, mul( .54, glints ) ) ).add( bM.mul( add( .24, mul( .32, ripple ) ) ) ) )).toVar();
			litStone.addAssign( vec3( .84, .91, 1. ).mul( foamM ).mul( add( .076, mul( .44, glints ) ) ).add( vec3( .37, .29, .54 ).mul( sideM ).mul( add( .07, mul( .19, ripple ) ) ) ) );
			litStone.addAssign( vec3( 1., .72, .45 ).mul( glints ).mul( glints ).mul( add( .11, mul( .23, sideM ) ) ) );
			const openM = col.mul( .83 ).add( vec3( .036, .031, .029 ) );
			const stoneM = vec3( .169, .191, .181 ).add( ripple.mul( vec3( .13, .115, .092 ) ) );
			const dayM = (mix( openM, stoneM, bankM )).toVar();
			dayM.mulAssign( sub( 1., wallM.mul( .53 ) ) );
			const sheenM = glints.mul( glints );
			dayM.addAssign( vec3( .93, .93, .86 ).mul( sheenM ).mul( add( .16, mul( .16, foamM ) ).add( mul( .15, sub( 1., bankM ) ).mul( sheenM ) ) ).mul( sub( 1., wallM.mul( .86 ) ) ) );
			const nightM = col.mul( sub( 1., wallM.mul( .61 ) ) ).add( vec3( .028, .038, .061 ) ).add( litStone.mul( .82 ) );
			const localC = mix( dayM, nightM, uNight );
			col.assign( mix( col, localC.mul( max( .58, add( 1., add( .46, mul( .27, uNight ) ).mul( chop ) ) ) ), vMoj ) );

		} );

		const iC = mix( vec3( .56, .62, .66 ), vec3( .08, .1, .14 ), uNight ).mul( add( .82, mul( .18, lwN( vW.xz.mul( .3 ) ).x ) ) ).add( uSunCol.mul( pow( nh, 12. ) ).mul( .12 ).mul( sub( 1., uNight ) ) );
		col.assign( mix( col, iC, ic ) );

		const fg = smoothstep( uFogNear, uFogFar, dm ).toVar();
		{const gap=max(dm.sub(55.),0.),a=float(1).sub(fg),b=a.mul(a);fg.addAssign(b.mul(b).mul(.45).mul(gap).div(gap.add(uFogFar.mul(.35))));}
		fg.assign( uFogNear.lessThan( 0. ).select( float( 1 ).sub( exp( dm.div( uFogNear.min( - 1e-3 ) ) ) ), fg ) );
		col.assign( mix( col, pow( uFogCol, vec3( .4545 ) ), fg ) );
		col.assign( max( col, vec3( 0. ) ) );
// See FILM in water-han.js: the way back through the film curve at the end of the picture.
		if ( builder.renderer.main ) {

			const c = min( col, vec3( 1. ) ).toVar();
			col.assign( c.mul( c.mul( c.mul( .1964 ).sub( .2797 ) ).add( .4045 ) ).div( c.mul( .9394 ).oneMinus() ).mul( .6 ).div( reference( 'toneMappingExposure', 'float', builder.renderer ) ) );

		} else col.assign( col.mul( col ).mul( add( .92, mul( .59, min( col, vec3( 1. ) ) ) ) ) );
		return ( vec4( col, mix( .94, .98, fr ).mul( sub( 1., fg.mul( .15 ) ) ) ) );

	} );

	material.fragmentNode = main();

}

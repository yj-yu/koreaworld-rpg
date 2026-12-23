// Seoul Plaza winter skating rink (서울광장 스케이트장): every winter the lawn of Seoul Plaza is covered by a public rink.
//   When: the 'plaza-rink' window in public/data/news/events.json (19 December to 8 February, the 2025 to 2026 season from the city
//   press release; the city announces the dates each year, so other years are an estimate). Open Sunday to Friday 10:00 to 21:30,
//   Saturday 10:00 to 23:00 (same release; public holidays keep Saturday hours: lib/kr-holidays.js holidayOf). ?rink=1 forces it on, ?rink=0 off.
//   Where: on the lawn (Overture park polygon, x -35 to 33, z 56 to 139). The release only says "a yellow diamond ring around the plaza
//   with two rinks and a rest area inside, facilities along the edge". Rink sizes (18 x 32 m and 10 x 12 m, one behind the other between the two pine groups), the level decks, the
//   portal spacing, cabin count and the number of skaters are estimates, not a survey.
//   The lawn slopes about 2.5 m across (game terrain), so each rink stands on its own level deck with a skirt, as temporary rinks do.
//   Drawing: 1 instanced box mesh (its shader adds panel joints, corrugated cabin walls, skate marks and the sign letters by the kind of
//   each box), 1 instanced mesh of round steel tubes (posts, truss, handrails, masts), 1 unlit mesh for lamps and the lit ice (dark hours
//   while open), and skaters drawn
//   with the far crowd's own geometry and material (one draw call per body type, at most 4, 2 on the phone low tier), only within
//   NEAR m and inside the view. Simplification: the phone low tier has no far crowd yet (npc.js ambFrame, draw call budget), so the
//   rink stands without skaters there, like the streets around it. Decks and cabins are solid (streamer collider extra list); the rink is ticketed, so the player
//   stays outside the boards. Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { kstMD, inWindow } from './winter-festa.js';
import { holidayOf } from '../lib/kr-holidays.js';
import { styPose, STY } from '../npc/walk-style.js';
import { every } from './season-tick.js';

export const SPOT = { x: -1, z: 97.5, near: 600 };
export const SEASON = ['1219', '0208'];
export const MAIN = { x: -1, z: 92, hx: 9, hz: 16, n: 30 }, KIDS = { x: -1, z: 120, hx: 5, hz: 6, n: 8 };
export const WALK = 1.6, BOARD = 1.1, RING = { hx: 33, hz: 39.5, step: 4, post: 3.2 };
const lin = c => c.map(v => v ** 2.2);
const ICE = lin([.84, .9, .95]), WHITE = lin([.9, .9, .88]), YEL = lin([.96, .78, .12]), MAT = lin([.2, .22, .26]), CABIN = lin([.8, .81, .8]), PAINTS = [lin([.68, .7, .71]), lin([.77, .74, .67]), lin([.42, .5, .58])], DARK = lin([.16, .17, .19]), STEEL = lin([.56, .58, .6]), GLASS = lin([.13, .16, .19]);
// what a box is made of: the shader draws the detail (0 = plain paint)
export const K = { board: 1, ice: 2, cabin: 3, mat: 4, skirt: 5, sign: 6, glass: 7 };
// 3D signs stay Korean, as in the real city. The facilities are from the release, which cabin holds which is an estimate.
export const SIGNS = ['매표소', '스케이트 대여', '물품 보관소', '매점', '휴게실', '화장실', '의무실', '종합 안내'];
const TRUSS = .32;
const LAMP = lin([1, .86, .55]), ICELIT = [.5, .56, .62];

/** Open now? h = hour of day 0..24, dow = 0 Sunday .. 6 Saturday (KST), hol = a public holiday (Christmas, New Year's Day, Seollal: Saturday hours) */
export const openAt = (h, dow, hol = false) => h >= 10 && h < (dow === 6 || hol ? 23 : 21.5);
const forced = () => { try { const v = new URLSearchParams(globalThis.location?.search || '').get('rink'); return v == null ? null : v !== '0'; } catch { return null; } };
const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** Layout only (no THREE): boxes [x, y0, z, yaw, sx, sy, sz, rgb, kind, sign], tubes [x0, y0, z0, x1, y1, z1, radius, rgb], bulbs [x, y, z, sx, sy, sz, rgb, yaw], colliders, rinks [{x, z, hx, hz, y}] */
export function layout(ground) {
  const boxes = [], tubes = [], bulbs = [], colls = [], posts = [], rinks = [];
  for (const R of [MAIN, KIDS]) {
    const dx = R.hx + WALK, dz = R.hz + WALK;
    const ys = [[-dx, -dz], [dx, -dz], [-dx, dz], [dx, dz], [0, 0]].map(([a, b]) => ground(R.x + a, R.z + b));
    if (ys.some(v => !Number.isFinite(v))) continue;
    const top = Math.max(...ys) + .12, low = Math.min(...ys) - .1, ice = top + .03;
    // level deck with its skirt, rubber mat walkway, the ice sheet
    boxes.push([R.x, low, R.z, 0, dx * 2, top - low, dz * 2, MAT, K.mat]);
    for (const s of [-1, 1]) {
      boxes.push([R.x + s * (dx + .03), low, R.z, 0, .06, top - low + .02, dz * 2 + .12, WHITE, K.skirt]);
      boxes.push([R.x, low, R.z + s * (dz + .03), 0, dx * 2 + .12, top - low + .02, .06, WHITE, K.skirt]);
    }
    boxes.push([R.x, top, R.z, 0, R.hx * 2, .03, R.hz * 2, ICE, K.ice]);
    // boards around the ice: white panels with a yellow cap, a gate gap on the east side (the high side, where the deck meets the ground)
    const gate = 2.4;
    for (const s of [-1, 1]) {
      boxes.push([R.x, top, R.z + s * (R.hz + .05), 0, R.hx * 2 + .2, BOARD, .1, WHITE, K.board]);
      boxes.push([R.x, top + BOARD, R.z + s * (R.hz + .05), 0, R.hx * 2 + .2, .06, .14, YEL]);
    }
    boxes.push([R.x - R.hx - .05, top, R.z, 0, .1, BOARD, R.hz * 2, WHITE, K.board], [R.x - R.hx - .05, top + BOARD, R.z, 0, .14, .06, R.hz * 2, YEL]);
    for (const s of [-1, 1]) {
      const len = R.hz - gate / 2, zc = R.z + s * (gate / 2 + len / 2);
      boxes.push([R.x + R.hx + .05, top, zc, 0, .1, BOARD, len, WHITE, K.board], [R.x + R.hx + .05, top + BOARD, zc, 0, .14, .06, len, YEL]);
    }
    // handrail on the outer edge of the walkway and steps down to the lawn at the gate
    const rail = (x0, z0, x1, z1) => {
      for (const h of [.55, 1.05]) tubes.push([x0, top + h, z0, x1, top + h, z1, .021, STEEL]);
      for (let i = 0, n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2); i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; tubes.push([x, top, z, x, top + 1.05, z, .021, STEEL]); }
    };
    const ex = dx - .06, ez = dz - .06;
    rail(R.x - ex, R.z - ez, R.x + ex, R.z - ez); rail(R.x - ex, R.z + ez, R.x + ex, R.z + ez); rail(R.x - ex, R.z - ez, R.x - ex, R.z + ez);
    const gy = ground(R.x + dx + .9, R.z);
    if (Number.isFinite(gy)) for (let i = 0, n = Math.max(1, Math.ceil((top - gy) / .17)); i < n; i++) boxes.push([R.x + dx + .15 + i * .3, gy - .05, R.z, 0, .3, (top - gy) * (1 - i / n) + .05, gate + .6, MAT, K.mat]);
    // floodlight masts at the four deck corners, and the lit ice (shown with the lamps)
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const mx = R.x + a * (dx - .2), mz = R.z + b * (dz - .2);
      tubes.push([mx, top, mz, mx, top + 6.5, mz, .06, STEEL], [mx, top + 6.45, mz, R.x + a * (dx - .5), top + 6.55, R.z + b * (dz - .5), .03, STEEL]);
      boxes.push([mx, top, mz, 0, .34, .03, .34, STEEL], [R.x + a * (dx - .5), top + 6.49, R.z + b * (dz - .5), 0, .56, .12, .56, DARK]);
      bulbs.push([R.x + a * (dx - .5), top + 6.4, R.z + b * (dz - .5), .5, .16, .5, LAMP]);
    }
    bulbs.push([R.x, ice + .012, R.z, R.hx * 2, .004, R.hz * 2, ICELIT]);
    colls.push(box(R.x, R.z, dx + .06, dz + .06, top + BOARD));
    rinks.push({ x: R.x, z: R.z, hx: R.hx, hz: R.hz, y: ice, n: R.n });
  }
  // the yellow diamond ring: portal frames along the four edges of a rhombus around the lawn, open at the four corners
  const C = [[SPOT.x, SPOT.z - RING.hz], [SPOT.x + RING.hx, SPOT.z], [SPOT.x, SPOT.z + RING.hz], [SPOT.x - RING.hx, SPOT.z]];
  let cab = 0;
  for (let e = 0; e < 4; e++) {
    const [ax, az] = C[e], [bx, bz] = C[(e + 1) % 4], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, yaw = Math.atan2(-uz, ux);
    const n = Math.floor((L - 10) / RING.step);
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const s = 5 + i * RING.step, x = ax + ux * s, z = az + uz * s, y = ground(x, z);
      if (!Number.isFinite(y)) { prev = null; continue; }
      // a pipe post on a foot plate, and a flat truss between the posts: two chords with a zigzag of thin rods
      const h = y + RING.post;
      tubes.push([x, y, z, x, h + TRUSS, z, .045, YEL]);
      boxes.push([x, y, z, yaw, .3, .02, .3, STEEL]);
      posts.push(box(x, z, .08, .08, h));
      if (prev) {
        const p0 = prev[2] + RING.post, at = (t, up) => [prev[0] + (x - prev[0]) * t, p0 + (h - p0) * t + up, prev[1] + (z - prev[1]) * t];
        for (const up of [0, TRUSS]) tubes.push([...at(0, up), ...at(1, up), .028, YEL]);
        for (let k = 0; k < 8; k++) tubes.push([...at(k / 8, k % 2 ? TRUSS : 0), ...at((k + 1) / 8, k % 2 ? 0 : TRUSS), .011, YEL]);
        for (let k = 0; k < 6; k++) { const t = (k + .5) / 6; const q = at(t, -.075); bulbs.push([...q, .07, .07, .07, LAMP]); }
      }
      prev = [x, z, y];
    }
    // cabins under the ring (ticket and rental, lockers, snack bar, rest room, toilets, first aid: the release lists them, places estimated)
    for (const f of [.3, .5, .7]) {
      const s = L * f, mx = ax + ux * s, mz = az + uz * s, inx = SPOT.x - mx, inz = SPOT.z - mz, il = Math.hypot(inx, inz) || 1, x = mx - inx / il * 2.6, z = mz - inz / il * 2.6; // just outside the ring, facing in
      const hw = 3, hd = 1.3, cs = Math.cos(yaw), sn = Math.sin(yaw);
      const ys = [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]].map(([a, b]) => ground(x + a * cs + b * sn, z - a * sn + b * cs));
      if (ys.some(v => !Number.isFinite(v)) || Math.max(...ys) - Math.min(...ys) > .45) continue;
      const y0 = Math.min(...ys);
      const p = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].flatMap(([a, b]) => [x + a * cs + b * sn, z - a * sn + b * cs]), cc = poly(p, y0 + 2.7);
      if (colls.some(d => cc.x1 > d.x0 - .8 && cc.x0 < d.x1 + .8 && cc.z1 > d.z0 - .8 && cc.z0 < d.z1 + .8)) continue;
      // a site cabin: corrugated walls, on the side of the lawn a serving window with a counter and a canopy, a door, and a name board
      const face = Math.sign(sn * inx + cs * inz) || 1, put = (a, up, out, sx, sy, sz, c, k, n) => boxes.push([x + a * cs + (hd + out) * face * sn, y0 + up, z - a * sn + (hd + out) * face * cs, yaw, sx, sy, sz, c, k, n]);
      boxes.push([x, y0, z, yaw, hw * 2, 2.6, hd * 2, PAINTS[cab % 3], K.cabin], [x, y0 + 2.6, z, yaw, hw * 2 + .08, .07, hd * 2 + .08, STEEL]);
      put(-.9, 1, 0, 2.7, 1.05, .05, STEEL); put(-.9, 1.05, .015, 2.58, .95, .05, GLASS, K.glass);
      put(-.9, .94, .16, 2.8, .05, .36, STEEL); put(-.9, 2.12, .42, 3, .04, .84, YEL);
      put(2, .05, 0, .98, 2.08, .05, STEEL); put(2, .08, .015, .88, 2, .05, CABIN);
      // the back, seen from the street: the same name board, a high window and the outdoor unit of the heater
      put(0, 2.2, -hd * 2 - .02, hw * 2, .42, .06, YEL, K.sign, cab % SIGNS.length);
      put(-1.5, 1.4, -hd * 2 - .015, 1.2, .5, .05, GLASS);
      put(1.7, .5, -hd * 2 - .2, .8, .56, .3, CABIN); put(1.55, .56, -hd * 2 - .355, .44, .44, .01, DARK);
      put(0, 2.2, .02, hw * 2, .42, .06, YEL, K.sign, cab % SIGNS.length);
      bulbs.push([x - .9 * cs + (hd + .045) * face * sn, y0 + 1.52, z + .9 * sn + (hd + .045) * face * cs, 2.5, .88, .01, [.55, .45, .3], yaw]);
      colls.push(cc); cab++;
    }
  }
  return { boxes, tubes, bulbs, colls, posts, rinks, cabins: cab };
}
function poly(p, top) {
  const xs = [p[0], p[2], p[4], p[6]], zs = [p[1], p[3], p[5], p[7]];
  return { pts: new Float32Array(p), x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), top, rink: 1 };
}
const box = (cx, cz, hx, hz, top) => poly([cx - hx, cz - hz, cx + hx, cz - hz, cx + hx, cz + hz, cx - hx, cz + hz], top);

/** One skater's place at time t (s) on a rink: an anticlockwise loop (seen from above) on a lane of the rounded sheet.
 *  Returns [x, z, heading (rad, three.js yaw), stride phase]. Speeds, lanes and the slow share are estimates. */
export function skaterAt(R, i, t) {
  const r = hash(i, 11), slow = hash(i, 5) < .22, lane = slow ? .84 + .07 * hash(i, 7) : .3 + .5 * hash(i, 7);
  const v = slow ? .5 + .5 * r : 1.6 + 2 * r, a = R.hx * lane, b = R.hz * lane;
  // mean circumference of the lane ellipse (Ramanujan), constant angular rate is close enough for a 1:2 sheet
  const P = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  const th = hash(i, 3) * 6.2832 - t * v / P * 6.2832, wob = Math.min(.25, a * .03) * Math.sin(t * .7 + i);
  const x = R.x + (a + wob) * Math.cos(th), z = R.z + (b + wob) * Math.sin(th);
  const tx = a * Math.sin(th), tz = -b * Math.cos(th);
  return [x, z, Math.atan2(tx, tz), t * (slow ? .7 : .42 + .07 * v) + r];
}

// The detail is worked out from the size of each box in metres, so one unit cube serves every part. Lines fade out where they would be
// thinner than a pixel, so nothing flickers from far away.
const VERT_HEAD = '#include <common>\nattribute vec2 aKind;\nvarying vec3 vRp;\nvarying vec3 vRn;\nvarying vec3 vRs;\nvarying vec2 vRk;';
const VERT_BODY = `#include <begin_vertex>
vRs = vec3( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ), length( instanceMatrix[2].xyz ) );
vRp = position * vRs; vRn = normal; vRk = aKind;`;
const FRAG_HEAD = `#include <common>
uniform sampler2D uSigns;
varying vec3 vRp;
varying vec3 vRn;
varying vec3 vRs;
varying vec2 vRk;
float rkHash( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float rkNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( rkHash( i ), rkHash( i + vec2( 1, 0 ) ), f.x ), mix( rkHash( i + vec2( 0, 1 ) ), rkHash( i + vec2( 1 ) ), f.x ), f.y ); }
float rkLine( float x, float gap, float w ) { float d = abs( fract( x / gap ) - .5 ) * gap, a = max( fwidth( x ), 1e-4 ); return ( 1. - smoothstep( w, w + a, gap * .5 - d ) ) * min( 1., w * 2. / a ); }
float rkGloss = .72;
float rkSlope = 0.;
float rkAcross = 0.;`;
const FRAG_BODY = `#include <color_fragment>
{
  vec3 n = abs( vRn );
  vec2 q = n.x > .5 ? vRp.zy : n.y > .5 ? vRp.xz : vRp.xy;
  float side = 1. - step( .5, n.y ), k = floor( vRk.x + .5 );
  float dirt = rkNoise( q * 1.7 ) * .6 + rkNoise( q * 7.3 ) * .4;
  if ( k == 1. ) {
    float blade = smoothstep( .62, .9, rkNoise( vec2( q.x * 1.3, q.y * 26. ) ) ) * ( 1. - smoothstep( .15, .75, q.y ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .78, .5, .03 ), side * ( 1. - smoothstep( .19, .2, q.y ) ) );
    diffuseColor.rgb *= 1. - .6 * side * rkLine( q.x, 2., .006 ) - .28 * blade - .1 * dirt;
    rkGloss = .42;
  } else if ( k == 2. ) {
    float a = rkNoise( vec2( q.x * 3.1 + q.y * .9, q.y * 19. - q.x * 5. ) ), b = rkNoise( vec2( q.x * 23. + q.y * 6., q.y * 2.7 - q.x ) );
    float cut = smoothstep( .74, .97, a ) + smoothstep( .76, .97, b ), snow = smoothstep( .45, .85, rkNoise( q * .55 ) );
    diffuseColor.rgb *= .86 + .1 * snow + .1 * cut;
    rkGloss = mix( .16, .55, clamp( snow * .6 + cut * .5, 0., 1. ) );
  } else if ( k == 3. ) {
    float w = side * smoothstep( .12, .14, min( vRs.y - q.y, q.y ) ) * smoothstep( .1, .12, ( n.x > .5 ? vRs.z : vRs.x ) * .5 - abs( q.x ) );
    // Trapezoid ribs every 20 cm. They bend the normal, so sun and sky pick them out. The paint only holds the shade between them.
    float fade = 1. - smoothstep( .06, .16, fwidth( q.x ) ), rib = sin( q.x * 6.2832 / .2 ), turn = cos( q.x * 6.2832 / .2 );
    rkAcross = q.x; rkSlope = w * fade * .75 * sign( turn ) * smoothstep( .3, .75, abs( turn ) );
    // Splashed mud and melt salt at the foot (the uphill side stands up to 40 cm in the lawn), thin runs of dirt down from the roof edge.
    float foot = side * ( 1. - smoothstep( .2, .55 + .5 * rkNoise( vec2( q.x * 2.3, 1.7 ) ), q.y ) ) * ( .45 + .75 * dirt );
    float runs = w * smoothstep( .55, .9, rkNoise( vec2( q.x * 9., q.y * .35 + 4. ) ) ) * smoothstep( .3, 2.4, q.y );
    diffuseColor.rgb *= 1. - w * fade * .16 * smoothstep( -.3, .3, -rib ) - .14 * runs - .1 * dirt;
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .1, .085, .065 ), clamp( foot * .7, 0., .75 ) );
    rkGloss = .5;
  } else if ( k == 4. ) {
    diffuseColor.rgb *= ( .8 + .5 * dirt ) * ( 1. - .45 * ( 1. - side ) * max( rkLine( q.x, 1., .005 ), rkLine( q.y, 1., .005 ) ) );
    rkGloss = .95;
  } else if ( k == 5. ) {
    diffuseColor.rgb *= 1. - .5 * rkLine( q.x, 1.2, .006 ) - .3 * dirt * ( 1. - smoothstep( 0., .5, q.y ) );
  } else if ( k == 6. && n.z > .5 ) {
    vec2 uv = vec2( .5 + vRp.x * sign( vRn.z ) / 6., clamp( vRp.y / vRs.y, .02, .98 ) );
    vec3 ink = texture2D( uSigns, vec2( uv.x, 1. - ( floor( vRk.y + .5 ) + 1. - uv.y ) / 8. ) ).rgb;
    diffuseColor.rgb = mix( vec3( .02, .024, .03 ), diffuseColor.rgb, ink.r );
  } else if ( k == 7. ) {
    diffuseColor.rgb *= 1. - .7 * rkLine( q.x + .645, 1.29, .02 );
    rkGloss = .08;
  } else diffuseColor.rgb *= 1. - .16 * dirt;
}`;
// Tilt along the wall's own horizontal axis, found from screen derivatives (no extra varying, no texture)
const FRAG_RIB = `#include <normal_fragment_maps>
if ( rkSlope != 0. ) {
  vec3 rkX = dFdx( vViewPosition ), rkY = dFdy( vViewPosition ), rkA = cross( rkY, normal ), rkB = cross( normal, rkX );
  float rkD = dot( rkX, rkA );
  if ( abs( rkD ) > 1e-12 ) normal = normalize( normal + rkSlope * ( dFdx( rkAcross ) * rkA + dFdy( rkAcross ) * rkB ) / rkD );
}`;
function signSheet(THREE) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 576;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 50px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  SIGNS.forEach((t, i) => g.fillText(t, 512, 72 * i + 38));
  const x = new THREE.CanvasTexture(c); x.anisotropy = 4;
  return x;
}
function partMaterial(THREE, signs) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .72, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uSigns = { value: signs };
    s.vertexShader = s.vertexShader.replace('#include <common>', VERT_HEAD).replace('#include <begin_vertex>', VERT_BODY);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAG_HEAD).replace('#include <color_fragment>', FRAG_BODY)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rkGloss;')
      .replace('#include <normal_fragment_maps>', FRAG_RIB);
  };
  m.customProgramCacheKey = () => 'plaza-rink-2';
  return m;
}

export function createPlazaRink({ THREE: T0 }, scene, heightAt) {
  let D = null, built = null, dead = 0, lit = -1, timer = null, raf = 0, checkAt = 0, skAt = 0;
  const G = () => globalThis.__game;
  const ground = (x, z) => { const s = G()?.surfaceAt; const v = s ? s(x, z, heightAt(x, z) + 1.5) : heightAt(x, z); return Number.isFinite(v) ? v : heightAt(x, z); };
  fetch(new URL('../data/news/events.json', import.meta.url)).then(r => r.json()).then(j => { D = (j?.fest || []).find(f => f.id === 'plaza-rink') || null; }, () => {});
  const now = () => G()?.news?.now?.() ?? Date.now();
  const on = () => { const f = forced(); return f != null ? f : inWindow(kstMD(now()), D?.d || SEASON); };
  const open = () => { const g = G(), h = ((g?.hour ?? 12) % 24 + 24) % 24, dow = g?.weekday ?? new Date(now() + 9 * 36e5).getUTCDay(); return openAt(h, dow, !!holidayOf(now())); };
  const glow = () => G()?.streamer?.mats?.shop?.emissiveIntensity ?? 0;
  const coll = () => G()?.streamer?.collider;
  function dropSkaters() {
    if (!built?.sk) return;
    for (const s of built.sk) { s.m.removeFromParent(); s.m.geometry.dispose(); s.m.dispose?.(); }
    built.sk = null;
  }
  function clear() {
    if (!built) return;
    dropSkaters();
    for (const m of built.meshes) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
    built.signs.dispose();
    const ex = coll()?.extra; if (ex) for (const c of built.colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    built = null; lit = -1;
  }
  function build() {
    const THREE = G()?.THREE || T0;
    const L = layout(ground);
    if (!L.rinks.length) return;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), signs = signSheet(THREE);
    const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), partMaterial(THREE, signs), L.boxes.length);
    const kind = new Float32Array(L.boxes.length * 2);
    L.boxes.forEach(([x, y, z, yaw, sx, sy, sz, rgb, k = 0, n = 0], i) => { kind[i * 2] = k; kind[i * 2 + 1] = n; bm.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), S.set(sx, sy, sz))); bm.setColorAt(i, C.setRGB(...rgb)); });
    bm.geometry.setAttribute('aKind', new bm.instanceMatrix.constructor(kind, 2));
    const tm = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .45, metalness: .1 }), L.tubes.length), UP = new THREE.Vector3(0, 1, 0), D3 = new THREE.Vector3();
    L.tubes.forEach(([x0, y0, z0, x1, y1, z1, r, rgb], i) => { D3.set(x1 - x0, y1 - y0, z1 - z0); const len = D3.length(); tm.setMatrixAt(i, M4.compose(V.set(x0, y0, z0), Q.setFromUnitVectors(UP, D3.divideScalar(len)), S.set(r, len, r))); tm.setColorAt(i, C.setRGB(...rgb)); });
    const lm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), L.bulbs.length);
    L.bulbs.forEach(([x, y, z, sx, sy, sz, rgb, yaw = 0], i) => { lm.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), S.set(sx, sy, sz))); lm.setColorAt(i, C.setRGB(...rgb)); });
    bm.name = 'plaza-rink'; tm.name = 'plaza-rink-tubes'; lm.name = 'plaza-rink-lights';
    bm.castShadow = bm.receiveShadow = tm.receiveShadow = true; // thin pipes cast nothing: that would be a second draw
    lm.visible = false;
    for (const m of [bm, tm, lm]) { m.computeBoundingSphere(); scene.add(m); }
    const solid = [...L.colls, ...L.posts];
    if (solid.length) coll()?.addExtra(solid);
    const probes = L.rinks.map(r => [r.x + r.hx + WALK, r.z, ground(r.x + r.hx + WALK, r.z)]);
    built = { meshes: [bm, tm, lm], signs, colls: solid, lm, rinks: L.rinks, cabins: L.cabins, probes, sk: null, THREE };
  }
  // skaters: the far crowd's body meshes (same geometry and material, so the same clothes, seasons and shadows), moved here on loops
  function makeSkaters() {
    const THREE = built.THREE, src = [];
    scene.traverse(o => { if (o.isInstancedMesh && o.name === 'ambient-crowd' && o.count > 0 && o.geometry.attributes.aLk && o.instanceColor) src.push(o); });
    if (!src.length) return;
    const low = G()?.mobile?.lowSpecActive, pick = src.sort((a, b) => b.count - a.count).slice(0, low ? 2 : 4);
    const total = built.rinks.reduce((n, r) => n + r.n, 0) * (low ? .5 : 1) | 0, per = Math.ceil(total / pick.length);
    const sk = [];
    let id = 0;
    for (const o of pick) {
      const g0 = o.geometry, g = new THREE.BufferGeometry();
      for (const n in g0.attributes) if (!g0.attributes[n].isInstancedBufferAttribute) g.setAttribute(n, g0.attributes[n]);
      g.setIndex(g0.index); g.setDrawRange(g0.drawRange.start, g0.drawRange.count);
      const m = new THREE.InstancedMesh(g, o.material, per), IA = m.instanceMatrix.constructor;
      const an = new IA(new Float32Array(per * 3), 3), fa = new IA(new Float32Array(per * 4), 4), am = new IA(new Float32Array(per).fill(1), 1), la = new IA(new Float32Array(per * 3), 3);
      an.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('aAnim', an); g.setAttribute('aFade', fa); g.setAttribute('aAmb', am); g.setAttribute('aLk', la);
      // looks: the clothes of people walking nearby right now (their skin, hair, trousers and top colour)
      const kind = g0.attributes.aAnim.array[2], sl = g0.attributes.aLk.array, sc = o.instanceColor.array, col = new THREE.Color(), who = [];
      for (let i = 0; i < per; i++) {
        const j = (hash(id + i, 17) * o.count) | 0;
        la.array.set([sl[j * 3], sl[j * 3 + 1], sl[j * 3 + 2]], i * 3); m.setColorAt(i, col.setRGB(sc[j * 3], sc[j * 3 + 1], sc[j * 3 + 2]));
        an.array[i * 3 + 2] = kind;
        const h = hash(id + i, 23), sty = h < .2 ? STY.behind : h < .4 ? STY.pocket : STY.plain;
        an.array[i * 3 + 1] = 1 + .38 * styPose(0, sty, sty, 0);
        who.push(id + i);
      }
      id += per;
      Object.assign(m, { name: 'plaza-rink-skaters', castShadow: true, receiveShadow: true, frustumCulled: true, customDepthMaterial: o.customDepthMaterial });
      m.boundingSphere = new THREE.Sphere(new THREE.Vector3(SPOT.x, built.rinks[0].y + 1, SPOT.z), 34);
      scene.add(m); sk.push({ m, an, who });
    }
    built.sk = sk; built.M4 = new THREE.Matrix4(); built.Q = new THREE.Quaternion(); built.V = new THREE.Vector3(); built.S = new THREE.Vector3(1, 1, 1); built.UP = new THREE.Vector3(0, 1, 0);
  }
  function frame() {
    raf = 0;
    if (dead || !built?.sk) return;
    const t = (G()?.clock?.elapsedTime ?? performance.now() / 1000), { M4, Q, V, S, UP, rinks } = built, nMain = rinks[0].n, all = nMain + (rinks[1]?.n || 0);
    for (const s of built.sk) {
      s.who.forEach((id, i) => {
        const k = id % all, R = k < nMain || !rinks[1] ? rinks[0] : rinks[1], [x, z, yaw, ph] = skaterAt(R, id, t);
        s.m.setMatrixAt(i, M4.compose(V.set(x, R.y, z), Q.setFromAxisAngle(UP, yaw), S));
        s.an.array[i * 3] = ph - Math.floor(ph);
      });
      s.m.instanceMatrix.needsUpdate = true; s.an.needsUpdate = true;
    }
    raf = requestAnimationFrame(frame);
  }
  const api = {
    get built() { return built; },
    update(px, pz) {
      if (dead) return;
      const t = performance.now(), near = Math.hypot(px - SPOT.x, pz - SPOT.z) < SPOT.near;
      if (t >= checkAt) {
        checkAt = t + 5000;
        const want = near && on();
        if (want && built && built.probes.some(([x, z, y]) => Math.abs(ground(x, z) - y) > .3)) clear(); // the plaza model or near terrain arrived after the build
        if (want && !built) { try { build(); } catch (e) { checkAt = t + 60000; console.warn('[plaza-rink] build failed', e?.message || e); } } else if (!want && built) clear();
      }
      if (!built) return;
      const op = open(), l = op && glow() > .3 ? 1 : 0;
      if (l !== lit) { built.lm.visible = !!l; lit = l; }
      if (op && !built.sk && t >= skAt) { skAt = t + 5000; try { makeSkaters(); } catch (e) { skAt = t + 60000; console.warn('[plaza-rink] skaters failed', e?.message || e); } }
      else if (!op && built.sk) dropSkaters();
      if (built.sk && !raf) raf = requestAnimationFrame(frame);
      scene.userData.plazaRink = { open: op, lit: !!l, skaters: built.sk ? built.sk.reduce((n, s) => n + s.who.length, 0) : 0, cabins: built.cabins };
    },
    dispose() { dead = 1; timer?.(); cancelAnimationFrame(raf); clear(); },
  };
  timer = every(500, () => { const p = G()?.st?.pos; if (p) api.update(p.x, p.z); });
  return api;
}

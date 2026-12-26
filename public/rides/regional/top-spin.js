// Seoul Land, Samcheolli Hill. Position and bearing from OSM contributors (ODbL), way 1234071103.
// https://seoulland.co.kr/attractions?idx=42 and Esri World Imagery reviewed 2026-12-26.
// The aerial view is partly under trees. Red and yellow arms, purple rows and the lamp band follow the park photo.
// Two ranks of twenty seats. The arms and the bench turn independently about parallel axles.
// Heights, timing and ornament are estimates. Coordinates are east, up and south in metres.
import { raised } from '../cycle.js';
import { turns, ramp, about, axisTurn, spin, add, mul } from '../everland/turns.js';
import { axle, nameplate, headrest, service } from './top-detail.js';
import { boarding } from './boarding.js';
import { BULB } from './parts.js';
const { PI, sin, cos } = Math;
const hub = 9.4, arm = 7, sides = [-1, 1], pivot = [0, hub, 0], X = [1, 0, 0];
const red = 0xb42332, orange = 0xef611f, gold = 0xffb526, navy = 0x232744, iron = 0x424454, silver = 0xd1d4df;
const seats = Array.from({ length: 40 }, (_, i) => ({
  part: 'bench', p: [(i % 20 - 9.5) * .64, i < 20 ? -.27 : .34, i < 20 ? .69 : -.67], q: about(0),
}));

export const topSpin = {
  kind: 'top', name: '서울랜드 도깨비바람', at: [37.4344324, 127.0183976], yaw: .6,
  gate: [1.7, 8], deck: [17.6, 11.6], T: 84, seats, motor: 5,
  pose(s) {
    const { t } = s, a = axisTurn(X, turns(t, this.T, 7, 14));
    // The bench rocks freely between the two bursts of independent rolls.
    const roll = turns(t - 15, 26, 4, 5) - turns(t - 44, 24, 3, 6);
    const q = axisTurn(X, roll + .46 * ramp(t, 15, this.T, 15) * sin(t * 2 * PI / 7));
    const p = add(pivot, spin(a, [0, -arm, 0]));
    const hinge = mul(q, axisTurn(X, -raised(s) * 1.17));
    const restraint = i => ({ p: add(p, spin(q, [0, seats[i].p[1] + .58, seats[i].p[2] - .23])), q: hinge });
    return { arms: { p: pivot, q: a }, bench: { p, q }, front: restraint(0), rear: restraint(20) };
  },
  build(model) {
    const { part, box, rod, face } = model;
    part('top');
    // Recessed middle, stepped loading apron, railings with a gap at the front.
    box(0x6e7180, 0, -2.46, 0, 17.6, 4.92, 11.6);
    boarding(model, this);
    nameplate(model);
    // Flush lamp lenses share the front face of the casing.
    function lamp(tint, x, y, z) {
      face(tint, [x-.06,y-.06,z], [x+.06,y-.06,z], [x+.06,y+.06,z], [x-.06,y+.06,z]);
    }
    for (const d of sides) {
      const x = d * 8.07;
      box(navy, x, .48, 0, 1.2, 1, 9.2);
      for (const z of [-4.13, 4.13]) {
        rod(red, [x,.91,z], [x,hub,0], .53, 8, .38);
        rod(orange, [x,.91,z], [x,2.78,z * .78], .56, 8, .51);
        box(iron, x, 1.1, z, 1.28, .23, 1.08);
        for (const i of sides) box(silver, x + .48 * i, 1.24, z, .1, .13, .7);
      }
      box(red, x, hub / 2, 0, .77, hub, 1.04);
      box(navy, x, hub, 0, 1.27, 2.19, 1.87);
      service(model, x,hub,d);
      rod(gold, [x,hub,0], [x + d * .72,hub,0], .78, 12, .78, 'end');
      rod(iron, [x,hub,0], [x + d * .82,hub,0], .51, 12, .51, 'end');
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * i / 4, y = hub + .65 * cos(a), z = .65 * sin(a);
        rod(silver, [x + d * .7,y,z], [x + d * .78,y,z], .056, 5, .056, 'end');
      }
      rod(0xf8a113, [x,hub-1.1,1.33], [x,hub-2.48,1.33], .29, 9, .26, true);
      rod(silver, [x,hub-2.48,1.33], [x,hub-3.9,1.33], .1, 8);
      for (let i = 0; i < 9; i++) lamp(BULB, x, 1.6 + i * .75, .55);
      // The cylinder collars and access ladder are fixed to the support.
      for (const h of [hub-1.17,hub-2.41]) rod(iron, [x,h,1.33], [x,h+.1,1.33], .31, 8);
      for (const j of sides) box(iron, x+d*.47, 4.64, j*.26, .075,7.26,.073);
      for (let i=0; i<19; i++) rod(silver, [x+d*.47,1.24+.37*i,-.26], [x+d*.47,1.24+.37*i,.26], .034, 4);
    }
    part('arms');
    axle(model);
    for (const d of sides) {
      const x = 7.17 * d;
      box(red, x, -1.67, 0, .52, 10.74, .89);
      box(gold, x, -5.39, 0, .54, 3.31, .91);
      box(orange, x, 2.3, 0, .54, 2.78, .96);
      for (const k of sides) {
        const z = .485 * k;
        const arc = (t, ...a) => {
          const pts = a.map(([u,y]) => [x+u*d,y,z]);
          face(t, ...(k*d > 0 ? pts : pts.reverse()));
        };
        arc(gold, [-.24,-4.1], [-.03,-4.1], [.08,-2.85], [-.18,-1.97]);
        arc(gold, [.03,-4.1], [.24,-4.1], [.18,-2.47]);
        arc(orange, [-.14,-1.76], [-.03,-2.27], [.03,-1.26]);
      }
      for (const k of sides) {
        const u = x + k * .29;
        for (const j of sides) {
          const f = [[u,-4.05,.42*j],[u,-4.05,.05*j],[u,-3.05,.09*j],[u,-1.57,.37*j]];
          face(gold, ...(k*j < 0 ? f.reverse() : f));
        }
      }
      box(navy, x, 3.64, 0, .88, 1.63, 1.77);
      for (let i = 0; i < 3; i++) box(iron, x, 3.04 + .55 * i, 0, .92, .08, 1.79);
      rod(iron, [x - .42,0,0], [x + .42,0,0], .88, 12, .88, true);
      rod(navy, [x - d * .59,-arm,0], [x + d * .34,-arm,0], .61, 12, .61, true);
      rod(gold, [x,-arm,0], [x + d * .39,-arm,0], .44, 12, .44, true);
    }
    part('bench');
    for (const d of sides) {
      box(iron, 6.63 * d, -.34, 0, .31, 1.64, 2.77);
      box(silver, 6.63 * d, .53, 0, .2, .14, 2.84);
      const edge = 6.63*d;
      for (const z of [-1.24,0,1.24]) rod(silver, [edge,.6,z], [edge,1.03,z], .035, 5);
      rod(silver, [edge,1.03,-1.24], [edge,1.03,1.24], .04, 5);
    }
    for (const [z, y] of [[.71, -1.16], [-.69, -.55]]) {
      box(red, 0, y, z, 13.41, .53, 1.46);
      box(silver, 0, y - .23, z, 13.44, .1, 1.49);
      box(navy, 0, y + .28, z, 13.32, .1, 1.33);
      if (z > 0) for (let i = -34; i <= 34; i++) lamp(i % 2 ? BULB : 0x52b773, .19 * i, y + .05, z + .75);
    }
    // The footwell is red underneath, punctuated by small inspection covers and lamps.
    for (let i = -5; i <= 5; i++) {
      const x = i * 1.16;
      rod(navy, [x,-1.42,.81], [x,-1.51,.81], .155, 8, .155, 'end');
      rod(i % 2 ? silver : BULB, [x,-1.5,.81], [x,-1.525,.81], .099, 7, .099, 'end');
      box(iron, x, -.61, -1.45, .085, .45, .09);
      face(navy, [x-.16,-1.5,1.13], [x+.16,-1.5,1.13], [x+.16,-1.5,1.22], [x-.16,-1.5,1.22]);
      const u = x+.58;
      face(0x892129, [u-.014,-1.5,.06], [u+.014,-1.5,.06], [u+.014,-1.5,1.36], [u-.014,-1.5,1.36]);
    }
    for (const [z, y] of [[.71, -1.16], [-.69, -.55]]) {
      box(red, 0, y - .29, z, 12.98, .065, 1.33);
      box(iron, 0, y + .38, z - .15, 12.93, .31, .29);
      if (z > 0) for (let i = -34; i <= 34; i++) lamp(i % 3 ? 0xe77033 : BULB, .19 * i, y - .096, z + .75);
    }
    for (const { p: [x,y,z] } of seats) {
      box(0x693467, x, y + .33, z - .31, .59, 1.24, .22);
      box(0x984471, x, y - .08, z + .02, .59, .16, .55);
      box(0x963c72, x, y + .78, z - .19, .43, .3, .11);
      headrest(face, x,y,z);
    }
    for (const name of ['front', 'rear']) {
      part(name);
      for (const { p: [x] } of seats.slice(0, 20)) {
        for (const d of sides) {
          const a = x + d * .22;
          rod(0x56254c, [a,0,0], [a,-.02,.52], .063, 5, .087);
          rod(0x852e63, [a,-.02,.52], [a,-.43,.59], .087, 5, .059);
          rod(silver, [a,-.105,.62], [a,-.345,.67], .034, 3);
        }
        box(navy, x, -.42, .58, .5, .12, .12);
        face(silver, [x-.07,-.45,.65], [x+.07,-.45,.65], [x+.07,-.39,.65], [x-.07,-.39,.65]);
      }
    }
  },
};

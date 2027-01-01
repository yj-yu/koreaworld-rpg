// Plain side building without brackets: a row of bays with an open porch floor in front and boarded or papered rooms behind it.
import { sum, hall } from './parts-hall.mjs';
import { boards, plaster } from './parts-doors.mjs';

/** bx bays, porch depth, room depth, rooms = one filling per bay on the porch, floor = height of the porch floor. Front is local +z. */
export function wing(k, { bx, porch = 1.2, room = 2.6, colH = 2.35, rooms, floor = .45, pal, over = 1.05, overEnd = .7, rise = 1.75, tone = '#d6ccb4', roof = {} }) {
  const X = sum(bx) / 2, Z = (porch + room) / 2, zi = Z - porch, wood = pal.beam;
  const o = hall(k, {
    bx, bz: [room, porch], colH, r: .15, over, overEnd, rise, kind: 'matbae', bh: .12, pal, lift: .2, pitch: .6, rows: 2, rafters: 1.2, relief: false, round: 7, double: false, gableWall: tone, plateBeam: false, boardsLow: 0, ...roof,
    walls: { s: bx.map(() => null), n: bx.map(() => boards({ board: .8, panel: pal.gable, wood })), e: [null, plaster({ posts: [], tone, wood })], w: [plaster({ posts: [], tone, wood }), null] },
  });
  bx.reduce((x, w, i) => { rooms[i](k.at(x + w / 2, zi), w, floor, colH); k.box(x - .08, x + .08, floor, colH + .1, zi - .08, zi + .08, pal.col, { skip: 'tbn' }); return x + w; }, -X);
  k.box(-X, X, floor - .16, floor, zi, Z + .06, '#80603f', { skip: 'new', amt: .04 });
  k.poly([[-X, -.4, zi + .3], [X, -.4, zi + .3], [X, floor - .16, zi + .3], [-X, floor - .16, zi + .3]], '#2a221b');
  k.poly([[-X, colH + .28, -Z], [X, colH + .28, -Z], [X, colH + .28, Z], [-X, colH + .28, Z]], pal.soffit);
  return o;
}

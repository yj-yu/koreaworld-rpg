// The halls of a county school: shrine, study halls, side shrines and closed lecture halls share one frame, with or without an open aisle in front.
import { rangeHall } from '../gwana-west/parts-frame.mjs';
import { headRow } from '../gwana-west/parts-heads.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { terrace } from '../halls-south/parts-yard.mjs';
import { beamEnds, gabled } from '../academies/parts-hall.mjs';
import { board } from '../academies/parts-names.mjs';
import { LIGHT, posts, quad } from './parts-site.mjs';

/**
 * bx: bays, bz: rows from rear to front, y: top of the stone base over the yard, F: height of a boarded floor over it. aisle: the front row stays open and the wall stands behind it.
 * front: a filling for every bay, side and rear: fillings from the rear to the front and of the rear bays, pal: { col, beam, zone, plate, floor }. end: 'gable' (boards: colour, drop) or 'hip'.
 * stone: colour of the stones, which only the front row shows. heads: options of headRow(), 'plain' for beam ends or null. sign: { text, ... } of the name board. base: { x, front, rear, ...stone } margins and stones of the terrace.
 */
export function school(k, { bx, bz, y, F = 0, H, B = 0.3, r = 0.17, aisle = false, front, side, rear = [side].flat().slice(0, 1), pal, end = 'gable', out = 1, boards = pal.boards, drop = () => 0.3, heads = 'plain', sign = null, base = null, square = false, stone = '#aaa294', foot = 0.14, colN = 6, tiles = 's', ...roof }) {
  const n = bz.length, sides = Array(n).fill(side).flat().slice(0, n), closed = aisle ? [...sides.slice(0, -1), null] : sides, cut = aisle ? bz.at(-1) : 0;
  const frame = { bx, bz, y, H, B, r, col: pal.col, beam: pal.beam, plateCol: pal.plate ?? pal.beam, zone: pal.zone, square, stone: null, foot: 0.01, colN, inner: aisle ? bx.slice(1).map((_, i) => [i + 1, n - 1]) : [], fill: { ...(!aisle && { s: front }), n: rear, w: closed, e: [...closed].reverse() } };
  const h = end === 'gable' ? gabled(k, frame, { out, boards, drop, tiles, ...LIGHT, ...roof }) : rangeHall(k, frame, { gable: boards, tiles, ...LIGHT, ...roof });
  const floor = y + F, zw = h.Z - cut, P = h.S.s.P, coll = [];
  if (aisle) {
    const f = k.at(0, zw), back = f.at(0, -0.05, Math.PI);
    P.slice(1).forEach((x, i) => { panel(f, P[i] + r * 0.8, x - r * 0.8, floor, h.top - 0.12, front[i % front.length]); });
    quad(f, -h.X, h.X, h.top - 0.12, h.at(zw) - 0.25, 0.01, f.v(pal.zone, 0.03).map(v => v * 0.7)); quad(back, -h.X, h.X, floor, h.top, 0, pal.zone);
    if (F) { deck(k, [-h.X, h.X], [zw, h.Z], floor, { hex: pal.floor ?? '#86694c', along: 'z', gap: 0.9, edges: 'sew', under: false, t: 0.2 }); quad(k, -h.X, h.X, y, floor - 0.2, zw + 0.02, '#2a221b'); }
    coll.push([-h.X, h.X, -h.Z, zw, h.top], ...posts(P.map(x => [x, h.Z]), h.top, r)); if (F) coll.push([-h.X, h.X, zw, h.Z, floor]);
  } else coll.push([-h.X, h.X, -h.Z, h.Z, h.top]);
  if (stone) for (const x of P) k.cyl(x, h.Z, y - 0.05, y + foot + 0.02, r * 1.75, r * 1.5, 6, stone, { cap: true, low: 0.75 });
  if (heads === 'plain') beamEnds(h, { sides: 's', hex: pal.beam, reach: 0.34 }); else if (heads) headRow(k, h, { sides: 's', corners: [], fine: false, ...heads });
  if (sign) board(k, sign.text, { y: h.top - 0.28, z: h.Z + 0.5, size: 0.5, lean: 0.24, ...sign });
  if (base) {
    const { x: mx = 0.9, front: mf = 1.1, rear: mr = 0.7, ...o } = base, T = [-h.X - mx, h.X + mx, -h.Z - mr, h.Z + mf];
    terrace(k, ...T, y, { faces: 'sew', size: 1.1, row: 0.34, deep: 1.2, top: '#b0a38c', ...o }); coll.push([...T, y]); h.T = T;
  }
  return { ...h, zw, floor, coll };
}

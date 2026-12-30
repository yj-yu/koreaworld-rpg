// Lift and drag of a sail and of the blades under a boat by the angle the flow meets them, and the force that comes of it.
// No page and no drawing here: the test (tests/visit-east-sail.mjs) runs these rules alone.
//
// PORTED from "By The Lee", the sailing simulator of LeeboardTools, https://github.com/leeboardtools/bythelee (commit c5ce159e2c12), Copyright 2017 Albert Santos,
// Apache License 2.0 (the licence text: LICENSE-APACHE.txt beside this file; the credit: NOTICE of this repository).
// Taken from it: the measured curves "Sail" and "NACA0012" of public_html/data/clcdcurves.json, and from public_html/js/leeboard/core/Foils.js
// the reading of a curve (symmetric sections, the far side of 90 degrees), the flat plate that a stalled section becomes (ClCdStall) and the
// smooth change from the one to the other between the angle where the stall begins and the angle where lift ends; the densities of air and
// sea water from sailsim/Wind.js and Water.js.
// CHANGED: rewritten as a small module of plain functions; no moment coefficients, no 3D vectors, no physics engine: the caller gets lift
// and drag in the plane of the water.
const { abs, cos, sin, PI, min, max } = Math, RAD = PI / 180;
export const AIR = 1.204, SEA = 1025;          // kg/m3

/** a soft sail over the whole circle: 0 degrees is flow along the sail from luff to leech */
export const SAIL = { alphas: [0, 11, 12, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 90, 110, 140, 150, 160, 165, 170, 171, 180],
  cls: [0, .33, .39, .48, .71, .97, 1.2, 1.34, 1.3, 1.17, 1.1, 1.06, 1, .43, -.06, -.76, -.97, -1.12, -1.16, -1.13, -1.1, 0],
  cds: [.25, .12, .11, .13, .18, .25, .34, .46, .53, .6, .68, .8, .89, 1.27, 1.33, 1.23, 1.1, .89, .76, .6, .57, .25] };
/** a symmetric blade (centreboard, rudder), measured to 24 degrees; beyond the stall it becomes a flat plate */
export const NACA0012 = { symmetric: true, stall: 25, end: 35, alphas: [0, 6, 11.9, 12, 15, 20, 24], cls: [0, .66, .96, .96, .6, .63, .73], cds: [.008, .0135, .0291, .15, .2, .3, .38] };
const PLATE = { cl45: 1.08, cd45: 1.11, cd90: 1.8 };

const smooth = x => { x = max(0, min(1, x)); return x * x * (3 - 2 * x); };
function read(c, deg, out) {
  const a = c.alphas, n = a.length - 1; if (deg <= a[0]) { out.cl = c.cls[0]; out.cd = c.cds[0]; return out; } if (deg >= a[n]) { out.cl = c.cls[n]; out.cd = c.cds[n]; return out; }
  let i = 0; while (a[i + 1] < deg) i++; const t = (deg - a[i]) / (a[i + 1] - a[i]); out.cl = c.cls[i] + (c.cls[i + 1] - c.cls[i]) * t; out.cd = c.cds[i] + (c.cds[i + 1] - c.cds[i]) * t; return out;
}
/** a stalled section as a flat plate: the most lift at 45 degrees, none at 90, the most drag at 90 */
function plate(deg, out) { const d = deg > 90 ? 180 - deg : deg, x = (d - 45) / 90; out.cd = PLATE.cd45 + 4 * (PLATE.cd90 - PLATE.cd45) * x * (1 - x); out.cl = PLATE.cl45 * cos(2 * (d - 45) * RAD) * (deg > 90 ? -1 : 1); return out; }
const A = { cl: 0, cd: 0 }, B = { cl: 0, cd: 0 };

/** Coefficients of lift and drag at an angle of attack in degrees (any sign, any size). Lift has the sign of the angle. */
export function coefs(curve, deg, out = {}) {
  deg = ((deg + 180) % 360 + 360) % 360 - 180; const sign = deg < 0 ? -1 : 1; deg = abs(deg);
  if (!curve.symmetric) read(curve, deg, out);
  else {
    // a symmetric blade meets the flow the same way from behind, with the lift turned round
    const back = deg > 90, d = back ? 180 - deg : deg;
    if (d <= curve.stall) read(curve, d, out); else if (d >= curve.end) plate(d, out);
    else { read(curve, d, A); plate(d, B); const s = smooth((d - curve.stall) / (curve.end - curve.stall)); out.cl = A.cl * (1 - s) + B.cl * s; out.cd = A.cd * (1 - s) + B.cd * s; }
    if (back) out.cl = -out.cl;
  }
  out.cl *= sign; return out;
}
/** Lift and drag in newtons of a foil of `area` m2 in a flow of `speed` m/s and density rho, at `deg` degrees */
export function force(curve, deg, speed, area, rho, out = {}) { coefs(curve, deg, out); const q = .5 * rho * speed * speed * area; out.lift = out.cl * q; out.drag = out.cd * q; return out; }
export { RAD, smooth };

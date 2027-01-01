// Fit the four existing GPU sit rows to four seat heights, in rig space.
// All dimensions here are animation estimates in metres, not survey data.
import { Matrix4, Vector3, Ray } from 'three';
import { joint, point, place, align, arm, wristBase } from './citizen-rig.mjs';

// Rest the shoes on the ground at slightly different depths. On a high
// seat a shorter shin hangs naturally. The ankle stays level in both cases.
function leg(m, n, [hip, knee, ankle], right) {
  const a = point(m[0], hip), u = hip.distanceTo(knee), l = knee.distanceTo(ankle);
  const dx = right ? -.014 : .018, span = right ? .048 : -.058;
  const run = Math.sqrt(l*l - span*span);
  const dy = Math.min(u*.20, Math.max(-u*.34, ankle.y + run - a.y));
  const b = a.clone().add(new Vector3(dx, dy, Math.sqrt(u*u-dx*dx-dy*dy)));
  const drop = Math.min(run, b.y - ankle.y);
  const c = b.clone().add(new Vector3(0, -drop, Math.sign(span) * Math.sqrt(l*l-drop*drop)));
  m[n] = align(hip, knee, a, b);
  m[n+1] = align(knee, ankle, b, c);
  m[n+2] = place(ankle, c);
}

export function seatClip(poses, arch, P, U, I) {
  const pivot = (a, b) => joint(poses, a, b);
  const arms = [7, 11].map(n => [pivot(n-1, n), pivot(n, n+1), pivot(n+1, n+2)]);
  const legs = [14, 17].map(n => {
    // The nearly single-axis knee is ill-conditioned in the walk clip.
    // Approximate its centre just ahead of the line from hip to ankle.
    const h = pivot(0, n), a = pivot(n+1, n+2);
    const k = h.clone().lerp(a, .45);
    k.z += .035;
    return [h, k, a];
  });
  const hip = legs[0][0].clone().lerp(legs[1][0], .5);
  const s = arch.heightM / 1.72;

  // Blender attached the everyday props to the right wrist. Preserve
  // the handle and infer the base vector directly from those vertices.
  const held = [], support = [], hands = [[],[]], thighs = [];
  P.forEach((p, i) => {
    const vertices = [];
    for (let j = 0; j < p.length / 3; j++) {
      const tag = Math.round(U[i][2*j]), b = tag >> 8;
      const v = new Vector3().fromArray(p, j*3);
      const vertex = { v, b, other: tag & 255, w: U[i][2*j+1] };
      vertices.push(vertex);
      if (b === 13) held.push(v);
      if (b === 9 || b === 13) hands[b === 9 ? 0 : 1].push(vertex);
      if (b === 0 || b === 1 || b === 14 || b === 17)
        support.push(vertex);
    }
    for (let j=0; j<I[i].length; j+=3) {
      const face = [0,1,2].map(k => vertices[I[i][j+k]]);
      if (face.every(({ b }) => b === 0 || b >= 14)) thighs.push(face);
    }
  });
  const bottom = wristBase(held);
  const carry = arms[1][2].y - bottom.y > .27, cane = bottom.y < .15;

  return poses.slice(16, 20).map((row, level) => {
    const seat = .37 + level * .09; // See stepGait, seated rows 24..27.
    const ahead = (arch.heightM < 1.4 ? .131 : .065) + Math.max(0, seat-.465) * .62;
    function fit(y, final) {
      const anchor = new Vector3(0, y, ahead);
      const move = place(point(row[0], hip), anchor, new Matrix4().makeRotationX(.115));
      const m = row.map(mat => mat.clone().premultiply(move));
      for (let i=0; i<2; i++) leg(m, 14 + 3*i, legs[i], i);
      if (!final) return m;
      const skin = ({ v, b, other, w }) => point(m[other], v).lerp(point(m[b], v), w);
      const lap = thighs.map(face => face.map(skin));
      for (let i = 0; i < 2; i++) {
        const loaded = i && carry;
        if (loaded) {
          // Cane tip in front of the seat, bag on the outer slats.
          const orient = cane ? new Matrix4().makeRotationX(-.145) : new Matrix4().makeRotationZ(-.12);
          const target = arms[i][2].clone().sub(bottom).applyMatrix4(orient).add(cane ?
            new Vector3(-.285, .008, .497) : new Vector3(-.434, seat*1.04, .123));
          arm(m, 11, arms[i], target, orient, true);
          continue;
        }
        // The open hands have no finger joints. Roll each palm inward.
        // Fit against the actual trousers or skirt instead of a fixed
        // height. A small gap allows for interpolation between seat rows.
        const orient = new Matrix4().makeRotationX(-.84).multiply(new Matrix4().makeRotationY(i ? .92 : -.92));
        const target = new Vector3((i ? -.133 : .117)*s, y + .107*s, ahead + (i ? .24 : .204)*s);
        const ray = new Ray(new Vector3(), new Vector3(0,-1,0)), surface = new Vector3();
        for (let k=0; k<=5; k++) {
          arm(m, 7 + 4*i, arms[i], target, orient.clone(), false);
          let dy = -Infinity;
          for (const v of hands[i]) {
            const p = skin(v);
            ray.origin.copy(p).y += 1;
            for (const [a,b,c] of lap) {
              if (ray.intersectTriangle(a,b,c,false,surface)) dy = Math.max(dy, surface.y - p.y);
            }
          }
          if (!Number.isFinite(dy)) throw Error('Missing thigh beneath hand ' + arch.id);
          if (Math.abs(dy + .006) < .001) break;
          target.y += dy + .006;
        }
      }
      return m;
    }
    // Measure the posed mesh (including the belt pouch), then solve a
    // second time so adjusting the hips doesn't also lift the feet or cane.
    const y = seat + .106, sample = fit(y, false);
    let underside = Infinity;
    for (const { v, b, other, w } of support) {
      const p = point(sample[other], v).lerp(point(sample[b], v), w);
      if (Math.abs(p.x) < .24 && p.z < .54*seat && p.z > -.17) underside = Math.min(underside, p.y);
    }
    const correction = Math.max(-.05, Math.min(.035, seat + .008 - underside));
    return fit(y + correction, true).map(q => q.transpose().elements.slice(0, 12));
  });
}

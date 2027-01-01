// The way of a rail bike along its old line, with the height of the rails as the game lays them. Pure but for the ground that it is given.
export const TOP = .47, BED = .25; // rail over the bed and bed over the ground, as public/props-ext/railways.js builds the track outside Seoul
const { max, min, hypot, atan2 } = Math, STEEP = .03; // steepest grade of the old main lines: bumps of a coarse terrain are not felt

/** data: a line of rail-bikes.json */
export function createCourse(data) {
  const n = data.pts.length / 3, X = new Float64Array(n), Z = new Float64Array(n), F = new Int16Array(n), A = new Float64Array(n), Y = new Float64Array(n); let x = 0, z = 0;
  for (let i = 0; i < n; i++) { x += data.pts[3 * i]; z += data.pts[3 * i + 1]; X[i] = x / 10; Z[i] = z / 10; F[i] = data.pts[3 * i + 2]; if (i) A[i] = A[i - 1] + hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); }
  const bore = i => F[i] < 0 || i > 0 && F[i - 1] < 0;
  // The seven-point smoothing window advances in one direction. Reuse its
  // centreline samples only within a lay pass: terrain tiles can change between passes.
  const heights = new Float64Array(7), indices = new Int32Array(7);
  const C = {
    length: A[n - 1], n, X, Z, A, Y,
    index(s) { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (A[m] <= s) a = m; else b = m; } return a; },
    /** heights of the points from a to b, both ends included: on the ground, over a bridge from bank to bank, straight through a hill */
    lay(ground, a = 0, b = n - 1) {
      a = max(0, a); b = min(n - 1, b); while (a > 0 && (F[a] || F[a - 1])) a--; while (b < n - 1 && (F[b] || F[b - 1])) b++;
      indices.fill(-1);
      const g = i => {
        const slot = i % 7;
        if (indices[slot] !== i) {
          heights[slot] = ground(X[i], Z[i]);
          indices[slot] = i;
        }
        return heights[slot];
      };
      for (let i = a; i <= b; i++) {
        if (F[i] && F[i - 1]) continue; let t = 0, k = 0; for (let j = max(0, i - 3); j <= min(n - 1, i + 3); j++) if (!F[j] || j === i) { t += g(j); k++; }
        const p = max(0, i - 1), q = min(n - 1, i + 1), L = hypot(X[q] - X[p], Z[q] - Z[p]) || 1, u = (Z[q] - Z[p]) / L * 2.3, v = -(X[q] - X[p]) / L * 2.3;
        Y[i] = max(t / k, g(i), ground(X[i] - u, Z[i] - v), ground(X[i] + u, Z[i] + v)) + BED + TOP;
      }
      for (let i = a; i < b; i++) { // pieces between two banks or two mouths
        if (!F[i]) continue; let j = i + 1; while (j < n - 1 && F[j]) j++;
        for (let k = i + 1; k < j; k++) { Y[k] = Y[i] + (Y[j] - Y[i]) * (A[k] - A[i]) / (A[j] - A[i]); if (F[k] > 0 && !bore(k)) Y[k] = max(Y[k], ground(X[k], Z[k]) + F[k] / 10 + TOP); }
        i = j - 1;
      }
    },
    /** out: x, y, z, yaw, grade (rise per metre, held to that of a railway), dark (in a tunnel) */
    at(s, out = {}) {
      s = max(0, min(C.length, s)); const i = C.index(s), d = A[i + 1] - A[i] || 1, f = (s - A[i]) / d;
      out.x = X[i] + (X[i + 1] - X[i]) * f; out.y = Y[i] + (Y[i + 1] - Y[i]) * f; out.z = Z[i] + (Z[i + 1] - Z[i]) * f; out.s = s;
      const p = max(0, i - 1), q = min(n - 1, i + 2); out.yaw = atan2(X[q] - X[p], Z[q] - Z[p]);
      const a = max(0, i - 4), b = min(n - 1, i + 5); out.grade = max(-STEEP, min(STEEP, (Y[b] - Y[a]) / (A[b] - A[a] || 1))); out.dark = F[i] < 0; return out;
    },
    /** the tunnel round s: [from, to], or null */
    tunnel(s) { const i = C.index(s); if (F[i] >= 0) return null; let a = i, b = i + 1; while (a > 0 && F[a - 1] < 0) a--; while (b < n - 1 && F[b] < 0) b++; return [A[a], A[b]]; },
  };
  return C;
}

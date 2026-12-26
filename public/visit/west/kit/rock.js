// A rough stone: twenty flat faces, or eighty for one that is seen from near. The game's own list of Three.js shapes (src/three-ns.js) has none.
const T = (1 + Math.sqrt(5)) / 2, CORNERS = [[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]];
const FACES = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];

export function rockOf(THREE) {
  const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const quarter = ([a, b, c]) => { const p = mid(a, b), q = mid(b, c), r = mid(c, a); return [[a, p, r], [p, b, q], [r, q, c], [p, q, r]]; };
  return class Rock extends THREE.BufferGeometry {
    constructor(radius, fine = 0) {
      super();
      const faces = FACES.map(f => f.map(i => CORNERS[i])), out = (fine ? faces.flatMap(quarter) : faces).flat().flatMap(p => { const k = radius / Math.hypot(...p); return p.map(v => v * k); });
      this.setAttribute('position', new THREE.BufferAttribute(new Float32Array(out), 3));
      this.computeVertexNormals();
    }
  };
}

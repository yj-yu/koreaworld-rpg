// A binary heap of (value, index) pairs, the largest value first. Typed arrays, so a rebuild leaves no garbage per entry.
export function createHeap(size = 1024) {
  let V = new Float64Array(size), I = new Int32Array(size), n = 0;
  return {
    get size() { return n; },
    push(v, i) {
      if (n === V.length) { const a = new Float64Array(n * 2), b = new Int32Array(n * 2); a.set(V); b.set(I); V = a; I = b; }
      let k = n++;
      while (k) { const p = k - 1 >> 1; if (V[p] >= v) break; V[k] = V[p]; I[k] = I[p]; k = p; }
      V[k] = v; I[k] = i;
    },
    // Returns the index, its value is in .value
    value: 0,
    pop() {
      const top = I[0]; this.value = V[0];
      const v = V[--n], i = I[n];
      let k = 0;
      for (let c = 1; c < n; c = 2 * k + 1) { if (c + 1 < n && V[c + 1] > V[c]) c++; if (V[c] <= v) break; V[k] = V[c]; I[k] = I[c]; k = c; }
      V[k] = v; I[k] = i;
      return top;
    },
  };
}

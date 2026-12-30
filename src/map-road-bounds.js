// Keep the source road arrays by reference, and store only their four bounds.
// Fixed pages avoid copying old roads when the national atlas or ramps arrive.
// Promote an individual page to double precision if any coordinate needs it.
// Atlas cells are integer kilometres. Retain exact bounds for other projections.
const cell = v => Number.isInteger(v) && v >= -32768 && v <= 32767;
const SHIFT = 8, SIZE = 1 << SHIFT, MASK = SIZE - 1;
export function roadBounds() {
  const pages = [], roads = [];
  function add(road, x0, z0, x1, z1) {
    const id = roads.length, page = id >> SHIFT, i = (id & MASK) * 4;
    let data = pages[page] ??= new Int16Array(SIZE * 4);
    if (data.BYTES_PER_ELEMENT === 2 && !(cell(x0) && cell(z0) && cell(x1) && cell(z1))) {
      data = pages[page] = new Float64Array(data);
    }
    data[i] = x0;
    data[i + 1] = z0;
    data[i + 2] = x1;
    data[i + 3] = z1;
    roads.push(road);
    return id;
  }
  function visible(id, x0, z0, x1, z1) {
    const data = pages[id >> SHIFT], i = (id & MASK) * 4;
    if (data[i + 2] < x0 || data[i] > x1 || data[i + 3] < z0 || data[i + 1] > z1) return null;
    return roads[id];
  }
  // Preserve insertion order when a viewport spans several atlas cells.
  function collect(x, z, out) {
    for (let page = 0; page < pages.length; page++) {
      const data = pages[page], start = page << SHIFT;
      const end = Math.min(SIZE, roads.length - start) * 4;
      for (let i = 0; i < end; i += 4) {
        if (data[i] <= x && x <= data[i + 2] && data[i + 1] <= z && z <= data[i + 3])
          out.add(roads[start + (i >> 2)]);
      }
    }
  }
  function clear() { roads.length = pages.length = 0; }
  return { add, visible, collect, clear, get length() { return roads.length; } };
}

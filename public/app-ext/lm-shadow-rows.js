// Two long lived buffers on the graphics card for the landmark shadow batch (lm-shadow.js): one of points, one of indices. Every part keeps
// its place in them for as long as it stands there, so a landmark that arrives writes its own part only and one that leaves writes nothing.
const PIECE = 1024 * 1024, ROOM = 65536;

// Free places in a row of `size` numbers, in order and never touching each other.
export function createPlaces() {
  const free = [];
  let size = 0, used = 0;
  return {
    get size() { return size; }, get used() { return used; }, free,
    // The first gap that is long enough, or -1.
    take(n) {
      const i = free.findIndex(f => f.n >= n);
      if (i < 0) return -1;
      const f = free[i], at = f.at;
      f.at += n; f.n -= n;
      if (!f.n) free.splice(i, 1);
      used += n;
      return at;
    },
    give(at, n) {
      if (!n) return;
      let i = free.findIndex(f => f.at > at);
      if (i < 0) i = free.length;
      free.splice(i, 0, { at, n });
      if (i + 1 < free.length && at + n === free[i + 1].at) { free[i].n += free[i + 1].n; free.splice(i + 1, 1); }
      if (i && free[i - 1].at + free[i - 1].n === at) { free[i - 1].n += free[i].n; free.splice(i, 1); }
      used -= n;
    },
    grow(to) { if (to > size) { const n = to - size; used += n; const at = size; size = to; this.give(at, n); } },
    // How long the row has to be before n numbers in one run fit: a gap at its very end counts.
    need(n) { const last = free.at(-1); return size + n - (last && last.at + last.n === size ? last.n : 0); },
  };
}

// One buffer. `wide` numbers of four bytes make one place. `target` is the binding it is made for: WebGL never lets a buffer of
// indices become anything else.
export function createRow(gl, target, wide, type) {
  const places = createPlaces(), bytes = 4 * wide, asked = target === gl.ARRAY_BUFFER ? gl.ARRAY_BUFFER_BINDING : gl.ELEMENT_ARRAY_BUFFER_BINDING;
  let attribute = null;
  // What three takes for a buffer it did not make itself. A new object each time: vertex arrays remember the one they were made with.
  const hold = buffer => ({ isGLBufferAttribute: true, name: '', buffer, type, itemSize: wide, elementSize: 4, count: places.size, normalized: false, version: 0 });

  function widen(to) {
    const buffer = gl.createBuffer();
    if (!buffer) return false;
    const before = gl.getParameter(asked), old = attribute?.buffer, had = places.size * bytes;
    gl.bindBuffer(target, buffer);
    gl.bufferData(target, to * bytes, gl.STATIC_DRAW);
    gl.bindBuffer(target, before);
    if (old) {
      const read = gl.getParameter(gl.COPY_READ_BUFFER_BINDING), write = gl.getParameter(gl.COPY_WRITE_BUFFER_BINDING);
      gl.bindBuffer(gl.COPY_READ_BUFFER, old); gl.bindBuffer(gl.COPY_WRITE_BUFFER, buffer);
      gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, 0, had);
      gl.bindBuffer(gl.COPY_READ_BUFFER, read); gl.bindBuffer(gl.COPY_WRITE_BUFFER, write);
      gl.deleteBuffer(old);
    }
    places.grow(to);
    attribute = hold(buffer);
    return true;
  }

  return {
    places,
    get attribute() { return attribute; },
    get bytes() { return places.size * bytes; },
    // A run of n places, or -1 when the card has no room. The buffer grows by an eighth at least, so a city that fills up does not copy it each time.
    take(n) {
      const at = places.take(n);
      if (at >= 0) return at;
      const to = Math.ceil(Math.max(places.need(n), places.size * 1.125) / ROOM) * ROOM;
      return widen(to) ? places.take(n) : -1;
    },
    give: places.give,
    // Writes data from place `at` on, a megabyte in one go, and yields after each.
    *write(at, data) {
      const step = PIECE / 4, write = gl.COPY_WRITE_BUFFER;
      for (let i = 0; i < data.length; i += step) {
        // The buffer may have grown, or gone, since the last piece.
        if (!attribute || gl.isContextLost()) return;
        const before = gl.getParameter(gl.COPY_WRITE_BUFFER_BINDING);
        gl.bindBuffer(write, attribute.buffer);
        gl.bufferSubData(write, at * bytes + i * 4, data, i, Math.min(step, data.length - i));
        gl.bindBuffer(write, before);
        yield Math.min(step, data.length - i) * 4;
      }
    },
    // `gone`: the graphics context was lost and took the buffer along.
    dispose(gone) { if (attribute && !gone) gl.deleteBuffer(attribute.buffer); attribute = null; },
  };
}

// A route can exist in only one direction. The tiled road paths, not
// the route directory, tell us which directions were successfully placed.
export function orderedCalls(index, tiles) {
  const runs = new Map();
  for (const { s, w } of tiles) for (const [points, users] of w) {
    for (let i = 0; i < users.length; i += 3) {
      const id = users[i], start = users[i + 1];
      if (!runs.has(id)) runs.set(id, []);
      const calls = runs.get(id);
      for (let j = 0; j < points.length; j++) {
        const [x, z, , , stop] = s[points[j]];
        if (stop !== undefined) calls.push([start + j, stop, Math.round(x / 10), Math.round(z / 10)]);
      }
    }
  }
  return Array.from(runs, ([id, calls]) => {
    const [no, type, ids, est] = index.r[id >> 1];
    calls.sort((a, b) => a[0] - b[0]);
    const expected = id & 1 ? ids.slice().reverse() : ids;
    if (expected.length !== calls.length || calls.some((c, i) => c[1] !== expected[i])) {
      throw Error('Incomplete coach path ' + id);
    }
    return { no, type, est, calls: calls.map(c => c.slice(1)) };
  });
}

export function byOrigin(index, runs) {
  const boards = index.s.map(() => new Map());
  for (const { type, est, no, calls } of runs) {
    for (let i = 0; i < calls.length - 1; i++) {
      const [id, x, z] = calls[i];
      const row = [type, no, x, z, calls.slice(i + 1)];
      const key = JSON.stringify(row), board = boards[id];
      const guess = est & 1;
      if (!board.has(key) || !guess) board.set(key, [...row, guess]);
    }
  }
  return boards.map(b => Array.from(b.values()));
}

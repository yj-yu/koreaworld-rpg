// Each stack runs from the table up. Signs distinguish the two sides
// of a patch. Flipping a half turns every patch AND reverses its stack.
export function spread() {
  return Array.from({ length: 8 }, (_, y) =>
    Array.from({ length: 8 }, (_, x) => [1 + x + y * 8]));
}

export function fold(sheet, direction) {
  if (!Number.isInteger(direction) || direction < 0 || direction > 3) return null;
  const across = direction < 2;
  const width = sheet[0].length, height = sheet.length;
  const size = across ? width : height;
  if (size <= 2) return null;
  const half = size / 2;
  return Array.from({ length: across ? height : half }, (_, y) =>
    Array.from({ length: across ? half : width }, (_, x) => {
      const base = (across ? x : y) + (direction % 2 ? 0 : half);
      const over = size - base - 1;
      const bottom = across ? sheet[y][base] : sheet[base][x];
      const flap = across ? sheet[y][over] : sheet[over][x];
      return bottom.concat(flap.slice().reverse().map(p => -p));
    }));
}

export function face(sheet, depth) {
  return sheet.flat().map(stack => stack.at(-1 - depth));
}

function* routes(sheet, path) {
  if (path.length === 4) {
    yield { sheet, path };
    return;
  }
  for (let move = 0; move < 4; move++) {
    const next = fold(sheet, move);
    if (next) yield* routes(next, path.concat(move));
  }
}

const all = [...routes(spread(), [])];
export function wrapping(order, round) {
  const seed = order.seed >>> 0;
  const chosen = all[(seed % all.length + round * 37) % all.length];
  // The outermost patch alone cannot distinguish all sequences.
  // The cutaway shows a deeper seam as the second and third clues.
  const depths = [0, 1 + seed % 7, 8 + (seed >>> 4) % 8].slice(0, 1 + order.shift);
  const signature = sheet => depths.flatMap(d => face(sheet, d)).join(',');
  const target = signature(chosen.sheet);
  const solutions = all.filter(r => signature(r.sheet) === target).map(r => r.path);
  return {
    depths, target: chosen.sheet,
    matches: sheet => sheet[0][0].length === 16 && signature(sheet) === target,
    hint(path) {
      // Keep the longest prefix that works with any valid solution.
      for (let count = path.length; count >= 0; count--) {
        const route = solutions.find(r => path.slice(0, count).every((m, i) => m === r[i]));
        if (route) return { undo: path.length - count, move: route[count] };
      }
    },
  };
}

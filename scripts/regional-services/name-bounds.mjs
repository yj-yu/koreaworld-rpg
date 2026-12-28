// Keep only the part of each sorted page boundary needed to distinguish
// it from its neighbour. Never shorten a name shared by adjacent pages.
// The compiler emits keys in the same UTF-16 order as the browser.
function distinctLength(key, other) {
  if (other == null) return 1;
  let i = 0;
  while (i < key.length && key[i] === other[i]) i++;
  return i + 1;
}

export function nameBounds(ranges) {
  return ranges.map(([start, end], i) => {
    if (!start || end < start || (i && ranges[i - 1][1] > start)) {
      throw Error('Unsorted regional name ranges');
    }
    const left = distinctLength(start, ranges[i - 1]?.[1]);
    const right = distinctLength(end, ranges[i + 1]?.[0]);
    // Bound only the actual suffix. An ASCII digit or Latin letter
    // sorts below "{", even if a later character is Hangul. A wider
    // sentinel is needed when the suffix itself starts with Hangul.
    const suffix = end.slice(right);
    const ceiling = suffix[0] < '{' ? '{' : '\uffff';
    const high = Buffer.byteLength(suffix) > Buffer.byteLength(ceiling)
      ? end.slice(0, right) + ceiling : end;
    return [start.slice(0, left), high];
  });
}

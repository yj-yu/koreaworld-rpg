// The tile encoder in scripts/heritage-kr/bake.mjs places two registers
// in the same stream. A nonnegative rank denotes a named KHS site. The
// -1 rows have a village address instead and no official monument title.
export function* unpackTrees(record, x, z, index, areas) {
  const [, , , , , age, , species, label, rank] = record;
  if (record.length !== 10 || !Number.isInteger(rank) || rank < -1 ||
      typeof label !== 'string' || typeof species !== 'string' || !Number.isFinite(age)) {
    throw Error('Invalid heritage tree');
  }
  if (rank >= 0) {
    if (!index.classes[rank] || !/[가-힣]/.test(label)) throw Error('Invalid natural heritage');
    // Some render species are inferred. Use only the original registered title.
    yield { name: label.normalize('NFC').trim(), x, z, kind: 'monument', source: 'khs' };
    return;
  }
  // Target old, identifiable village landmarks. Missing ages are zero.
  // Avoid ambiguous labels, inferred village names or county border guesses.
  if (age < 300 || !/^[가-힣]+$/.test(species)) return;
  const parts = /^([가-힣]+군) ([가-힣]+[읍면]) ([가-힣]+리)$/.exec(label);
  if (!parts) return;
  const area = areas.at(Math.round(x), Math.round(z));
  if (!area || !areas.names[area].endsWith(' ' + parts[1])) return;
  const name = parts[2] + ' ' + parts[3] + ' ' + species;
  yield { name, x, z, kind: 'tree', source: 'kfs', area, age };
}

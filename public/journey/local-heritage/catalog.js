export const kinds = ['유형문화유산', '기념물', '무형문화유산', '민속문화유산'];
export const eras = ['', '청동기', '삼국', '통일신라', '고려', '조선', '근대', '일제강점기', '현대'];

const key = text => text.normalize('NFC').replace(/\s/g, '').toLowerCase();
export function filterRows(rows, query, kind, era, display = name => name) {
  const needle = key(query);
  return rows.filter(([name, type, period]) =>
    (kind === '' || +kind === type) && (era === '' || +era === period) &&
    (key(name).includes(needle) || key(display(name)).includes(needle)));
}

export function districtRows(pack, [area, hash, total]) {
  const rows = pack?.groups?.[area];
  if (pack?.v !== 1 || !/^[a-f0-9]{16}$/.test(hash) || !Array.isArray(rows) ||
      rows.length !== total || total < 1 || total > 400 ||
      !rows.every(row => {
        if (!Array.isArray(row) || row.length !== 5) return false;
        const [name, kind, era, date, ref] = row;
        return typeof name === 'string' && name.length >= 2 && name.length <= 180 &&
          Number.isInteger(kind) && !!kinds[kind] && Number.isInteger(era) && eras[era] !== undefined &&
          [date, ref].every(value => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value)) && date <= ref;
      })) throw new Error('Invalid district records');
  return rows;
}

// A missing construction period is never inferred from a designation date.
export function practice(rows, previous, random = Math.random) {
  const known = rows.filter(row => row[2] && row !== previous);
  if (!known.length) return null;
  const row = known[Math.floor(random() * known.length)];
  const alternatives = eras.map((_, i) => i).filter(i => i && i !== row[2]);
  const pick = () => alternatives.splice(Math.floor(random() * alternatives.length), 1)[0];
  const choices = [pick(), pick()];
  choices.splice(Math.floor(random() * 3), 0, row[2]);
  return { row, choices };
}

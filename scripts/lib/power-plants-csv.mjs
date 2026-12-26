// Reading the Global Power Plant Database CSV (WRI, v1.3.0) for scripts/fetch-power-plants.mjs and scripts/bake-power-plants.mjs.
// The file is RFC 4180: quoted fields may hold commas, doubled quotes and line breaks.

export const SOURCE = Object.freeze({
  repo: 'https://github.com/wri/global-power-plant-database',
  commit: '7a91cfbb2a4e272597acbc00506d61fc1ec73b3d',
  file: 'output_database/global_power_plant_database.csv',
  sha256: '4b1f93e0fd93664f18684d9b05d0a52ed9658c6a8cf0d21ff2520791379ba7fc',
  release: '1.3.0',
  releaseYear: 2021,
  license: 'CC BY 4.0',
  attribution: 'Global Energy Observatory, Google, KTH Royal Institute of Technology in Stockholm, Enipedia, World Resources Institute. 2019. Global Power Plant Database. Published on Resource Watch and Google Earth Engine.',
});
export const sourceUrl = () => `https://raw.githubusercontent.com/wri/global-power-plant-database/${SOURCE.commit}/${SOURCE.file}`;

// Lines of a CSV text as arrays of fields. Keeps empty fields, drops a trailing empty line.
export function parseCsv(text) {
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && field === '') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = ''; rows.push(row); row = [];
    } else field += c;
  }
  if (quoted) throw new Error('CSV ends inside a quoted field');
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// The header and the lines of one country, byte for byte as upstream wrote them (a record may span lines only inside quotes).
export function extractCountry(text, code) {
  const lines = text.split('\n'), keep = [lines[0]];
  for (let i = 1; i < lines.length; i++) {
    let line = lines[i];
    while ((line.match(/"/g) || []).length % 2 && i + 1 < lines.length) line += '\n' + lines[++i];
    if (line.startsWith(code + ',')) keep.push(line);
  }
  return keep.join('\n') + '\n';
}

const num = v => (v === '' || v == null ? null : Number(v));

// One object per plant with the columns the game uses. Empty cells become null, never zero.
export function readPlants(text, code = 'KOR') {
  const [head, ...rows] = parseCsv(text), at = Object.fromEntries(head.map((h, i) => [h, i]));
  for (const need of ['country', 'name', 'gppd_idnr', 'capacity_mw', 'latitude', 'longitude', 'primary_fuel', 'commissioning_year', 'estimated_generation_gwh_2017', 'estimated_generation_note_2017'])
    if (!(need in at)) throw new Error(`column ${need} is missing`);
  return rows.filter(r => r[at.country] === code).map(r => {
    if (r.length !== head.length) throw new Error(`${r[at.gppd_idnr]}: ${r.length} fields, header has ${head.length}`);
    return {
      id: r[at.gppd_idnr], name: r[at.name].trim(), fuel: r[at.primary_fuel], otherFuel: r[at.other_fuel1] || null,
      mw: num(r[at.capacity_mw]), lat: num(r[at.latitude]), lon: num(r[at.longitude]),
      year: num(r[at.commissioning_year]), owner: r[at.owner] || null, geo: r[at.geolocation_source] || null,
      gwh2017: num(r[at.estimated_generation_gwh_2017]), gwhNote: r[at.estimated_generation_note_2017] || null,
    };
  });
}

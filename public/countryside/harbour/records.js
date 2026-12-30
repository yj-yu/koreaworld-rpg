// The survey describes districts, not individual simulated shores.
export function districtOf(county) {
  const end = county.indexOf(' ', 3);
  return end < 0 ? county : county.slice(0,end);
}

function labels(names, size) {
  return Array.isArray(names) && names.length === size &&
    names.every(pair => Array.isArray(pair) && pair.length === 2 &&
      pair.every(s => typeof s === 'string' && s.length > 0 && s.length <= 45));
}

function total(values,size) {
  if (!Array.isArray(values) || values.length !== size ||
      !values.every(n => Number.isInteger(n) && n >= 0 && n <= 15000))
    throw Error('Malformed survey counts');
  return values.reduce((a,b) => a+b,0);
}

// Reading one district permits keeping only the visible summary during a quiz.
export function districtNotes(data, county, en) {
  if (data?.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Survey version');
  }
  const area = districtOf(county);
  if (!labels(data.types,8) || !labels(data.examples,26)) throw Error('Survey names');
  if (!data.districts || !Object.hasOwn(data.districts,area)) return null;
  const row = data.districts[area];
  if (!Array.isArray(row) || row.length !== 3) throw Error('Survey district');
  const [kinds, years, samples] = row;
  const count = total(kinds,8);
  if (!count || count !== total(years,4) || !Array.isArray(samples) || samples.length > data.examples.length)
    throw Error('Survey totals');
  const translate = names => names[en ? 1 : 0];
  const categories = kinds.map((n,i) => ({ label:translate(data.types[i]), n }))
    .filter(item => item.n).sort((a,b) => b.n-a.n);
  const revisions = years.map((n,i) => ({ label:String(2020+i), n })).filter(item => item.n);
  const distinct = new Set();
  let matched = 0;
  const examples = samples.map(pair => {
    if (!Array.isArray(pair) || pair.length !== 2) throw Error('Survey sample');
    const [id,n] = pair;
    if (!Number.isInteger(id) || !data.examples[id] || distinct.has(id) || !Number.isInteger(n) ||
        n < 1 || (matched+=n) > count) throw Error('Survey sample count');
    distinct.add(id);
    return { label:translate(data.examples[id]), n };
  });
  // A district with just one class can still be compared with another
  // district. Prefer a different count in the same province, then a close
  // count nationwide. Compare survey rows for the same fishery type.
  const focus = kinds.indexOf(categories[0].n);
  const province = area.slice(0,3);
  let peer, score = Infinity;
  for (const [name,values] of Object.entries(data.districts)) {
    if (name === area) continue;
    if (!/^[가-힣]{2} [가-힣]+$/.test(name) || !Array.isArray(values) ||
        total(values[0],8) !== total(values[1],4)) throw Error('Comparison district');
    const n = values[0][focus];
    if (!n || n === kinds[focus]) continue;
    const cost = (name.startsWith(province) ? 0 : 15001) + Math.abs(kinds[focus] - n);
    if (cost < score) { score = cost; peer = { label:name, n }; }
  }
  const districts = peer ? [{ label:area, n:kinds[focus] }, peer] : [];
  return { area, count, categories, revisions, examples, districts };
}

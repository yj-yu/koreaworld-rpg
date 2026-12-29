import { directoryTerms, districtMatch } from './heritage-directory-core.js';

const number = (n,min,max)=>Number.isSafeInteger(n) && n>=min && n<=max;
const count = (n,max)=>n===null || number(n,1,max);
const key = s=>s.normalize('NFC').toLowerCase().replace(/[\s'()-]/g,'');

export function libraryRows(page,region,position,translate) {
  if (page?.v!==1 || page.region!==region || !Array.isArray(page.rows) ||
      !page.rows.length || page.rows.length>320) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unexpected library page');
  }
  const districts = new Map(), seen = new Set();
  return page.rows.map(record=>{
    if (!Array.isArray(record) || record.length!==7) throw Error('Unexpected library record');
    const [name,district,x,z,date,seats,books] = record;
    if (typeof name!=='string' || !name.trim() || name.length>80 || /[<>\p{Cc}\p{Cf}]/u.test(name) ||
        typeof district!=='string' || !/^[가-힣 ]{2,24}$/.test(district) ||
        !number(x,-250000,440000) || !number(z,-190000,515000) || seen.has(x+','+z) ||
        typeof date!=='string' || !/^202[56]-\d\d-\d\d$/.test(date) || new Date(date).toISOString().slice(0,10)!==date ||
        !count(seats,10000) || !count(books,10000000) || (!seats && !books)) throw Error('Invalid public library');
    seen.add(x+','+z);
    let area = districts.get(district);
    if (!area) {
      const en = translate(district);
      districts.set(district,area={name:district,en,local:key(district),search:key(en)});
    }
    const en = translate(name);
    return {name,en,area,x,z,date,seats,books,distance:Math.hypot(x-position.x,z-position.z),
      local:key(name),search:key(en)};
  }).sort((a,b)=>a.distance-b.distance);
}

export function selectLibraries(rows,{query='',district='',seats=0,books=0,order='near'}={}) {
  const terms = directoryTerms(query,true);
  const list = rows.filter(row=>{
    if (district && row.area.name!==district || seats>row.seats || books>row.books) return false;
    return terms.every(term=>term.ranges
      ? districtMatch(term,row.area.local,row.area.search,row.local)
      : row.search.includes(term.text) || row.local.includes(term.text) ||
        row.area.search.includes(term.text) || districtMatch(term,row.area.local,row.area.search,row.search));
  });
  // Stable sorting keeps closer libraries first when register counts tie.
  if (order==='books' || order==='seats') list.sort((a,b)=>b[order]-a[order]);
  return list;
}

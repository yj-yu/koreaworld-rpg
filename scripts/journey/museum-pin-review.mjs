// Offline only. Reconcile a portal point with a museum already represented
// by a named Wikidata pin on the regional map. Never relocate either source.
const reviewed = new Map([
  ['Q5587165','고성공룡박물관'],
  ['Q11273675','철도박물관'],
  ['Q12583577','경남도립미술관'],
  ['Q12608957','우정박물관'],
  ['Q18016002','이중섭미술관'],
  ['Q18016054','해녀박물관'],
  ['Q18567284','전곡선사박물관'],
  ['Q18648657','화성시역사박물관'],
  ['Q20739954','국립등대박물관'],
  ['Q26755865','유엔군초전기념관'],
  ['Q27952229','한국등잔박물관'],
  ['Q109461143','전남도립미술관'],
  ['Q131451444','예천박물관'],
  ['Q142840781','고성박물관'],
]);

const clean = name => name.normalize('NFC').replace(/\s/g,'');
const pin = (x,z) => Math.round(x)+','+Math.round(z);
const same = (a,b) => a && b && a.region===b.region && a.name===b.name;

// Both sources must identify one place. Never merge two portal entries,
// accept a district merely because it has the same name, or reuse a pin.
export function reviewedMuseums({source,wikidata,index,lookup,project,dry,cityOf}) {
  if (wikidata.endpoint!=='https://query.wikidata.org/sparql' || wikidata.license!=='CC0')
    throw Error('Review Wikidata licence and endpoint');
  const blocked = new Set(), labels = new Map();
  for (const key of index.keys()) {
    const [name,x,z]=JSON.parse(key);
    if (labels.has(pin(x,z))) blocked.add(pin(x,z));
    labels.set(pin(x,z),name);
  }
  const points=source.map(([name,lat,lon])=>{
    const [x,z]=project(lat,lon);
    return {name,lat,lon,x,z};
  });
  const approved=[];
  for (const [qid,title,lon,lat,kind] of wikidata.items) {
    if (reviewed.get(qid)!==clean(title) || !['Q33506','Q207694'].includes(kind)) continue;
    const [x,z]=project(lat,lon);
    const shared=pin(x,z);
    const area=lookup({lat,lon});
    if (!area || blocked.has(shared) || !dry(x,z)) continue;
    const key=JSON.stringify([title,Math.round(x),Math.round(z)]);
    const city=cityOf(area);
    if (!city || index.get(key)!==city) continue;
    const matches=points.filter(p=>clean(p.name)===clean(title) && same(area,lookup(p)));
    if (matches.length!==1) continue;
    const p=matches[0], route=pin(p.x,p.z);
    if (labels.has(route) || points.some(v=>v!==p && pin(v.x,v.z)===route)) continue;
    const distance=Math.hypot(p.x-x,p.z-z);
    if (!(distance>0 && distance<=35) || !dry(p.x,p.z)) continue;
    const others=[...index].some(([k,v])=>v===city && k!==key && clean(JSON.parse(k)[0])===clean(title));
    if (!others) approved.push({qid,title,city,distance,record:[p.name,p.lat,p.lon]});
  }
  return approved.filter(p=>approved.every(q=>q===p ||
    (q.qid!==p.qid && (q.city!==p.city || clean(q.title)!==clean(p.title)))));
}

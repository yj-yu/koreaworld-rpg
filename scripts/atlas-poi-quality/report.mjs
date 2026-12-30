import {normalize,fields,districtCheck} from '../atlas-poi/normalize.mjs';
import {diagnose} from './check.mjs';
import {references} from './references.mjs';

// The atlas audit checks shard shape, duplicates and broad coverage.
// This audit checks whether each portal pin can be traced to a row that
// survived the geographic rules. It also explains rows that changed status.
export function evaluate({input,shipped,origin,bounds,districts,clusters}) {
  const refs=references(clusters,origin);
  const coarse=districtCheck(districts,origin);
  const context={origin,bounds,check:()=>true};
  const reasons={},sources={},findings=[],batches=new Map();
  const pending=new Set(), suspects=new Set(), served=new Set();
  for(const row of shipped) {
    // These overlays have independent snapshots outside the portal download.
    if(['heritage','market','school','monument','tree'].includes(row[1])) continue;
    if(!Object.hasOwn(fields,row[1])) throw Error('Unexpected atlas category');
    pending.add(JSON.stringify(row));
  }
  const expected=new Set(pending);
  for(const [kind,field] of Object.entries(fields)) {
    const rows=input[kind];
    if(!Array.isArray(rows) || !rows.length) throw Error('Missing source rows for '+kind);
    const summary=sources[kind]={total:rows.length,eligible:0,quarantined:0,supported:0};
    for(const [i,record] of rows.entries()) {
      if(!record || typeof record!=='object' || !(field in record))
        throw Error('Unexpected '+kind+' schema at row '+(i+1));
      const row=normalize(kind,record,context);
      if(typeof row==='string') continue;
      summary.eligible++;
      const [name,,x,z]=row;
      const key=JSON.stringify(row);
      const shipped=expected.has(key);
      const address=String(record.RDNMADR || record.LNMADR || record.INSTT_NM || '').trim();
      const wasAccepted=coarse(address,x,z);
      const evidence=diagnose(refs,origin,record,x,z,wasAccepted);
      const {reason,pass,region}=evidence;
      reasons[reason]=(reasons[reason] || 0)+1;
      if(pass) pending.delete(key);
      if(pass && !wasAccepted) {
        summary.supported++;
        if(shipped) served.add(key);
      }
      if(!pass && wasAccepted) {
        summary.quarantined++;
        if(shipped) suspects.add(key);
        const group=[kind,region,reason].join('/');
        if(!batches.has(group)) batches.set(group,{kind,region,reason,count:0});
        batches.get(group).count++;
      }
      // Report one-based row numbers for private inspection. Do not log full
      // addresses, contact details, or other free-form provider metadata.
      if(reason!=='near' && reason!=='unknown-district')
        findings.push({kind,row:i+1,name,x,z,shipped,wasAccepted,...evidence});
    }
  }
  const unresolved=[...pending].map(key=>({
    row:JSON.parse(key),reason:suspects.has(key)?'quarantined':'no-eligible-source'
  }));
  return {
    references:{centroids:refs.points,regions:refs.regions},
    sources,reasons,
    batches:[...batches.values()].sort((a,b)=>b.count-a.count),
    published:{portalPins:expected.size,supported:served.size,unresolved},
    findings
  };
}

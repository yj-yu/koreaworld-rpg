import {references} from './references.mjs';
import {project} from '../atlas-poi/normalize.mjs';

// In a few provider batches 36.391151 may mean 36 degrees 39.1151 minutes
// or 36 degrees 39 minutes 11.51 seconds. Neither interpretation is safe
// to publish without verification. Only use this as evidence of a mismatch.
function alternatives(record,region,refs,origin) {
  const values=[record.LATITUDE,record.LONGITUDE];
  if(!values.every(s=>/^\d+\.[0-5]\d{5}$/.test(String(s)))) return [];
  const parts=values.map(s=>String(s).split('.'));
  const candidates=[
    ['dm',parts.map(([d,m])=>Number(d)+Number(m)/600000)]
  ];
  if(parts.every(([,m])=>Number(m.slice(2,4))<60)) {
    candidates.push(['dms',parts.map(([d,m])=>
      Number(d)+Number(m.slice(0,2))/60+Number(m.slice(2))/360000)]);
  }
  const matches=[];
  for(const [encoding,[lat,lon]] of candidates) {
    const {own}=refs.evidence(region,...project(origin,lat,lon));
    if(own<4000) matches.push({encoding,metres:Math.round(own)});
  }
  return matches;
}

export function diagnose(refs,origin,record,x,z,coarsePass) {
  const regions=refs.resolve(record);
  if(regions.length!==1) {
    const reason=regions.length?'address-conflict':'unknown-district';
    return {pass:coarsePass,reason,regions};
  }
  const [region]=regions;
  const {own,dong,closest}=refs.evidence(region,x,z);
  const evidence={region,dong,metres:Math.round(own)};
  if(closest) evidence.other={...closest,metres:Math.round(closest.metres)};
  if(!coarsePass) {
    // Outlying islands can be far from a county office. Widen the limit
    // only for an exact township match in a physical address.
    const township=/[읍면]$/.test(dong) && [record.RDNMADR,record.LNMADR].some(address=>
      String(address || '').split(/\s+/).includes(dong));
    const supported=own<(township?8000:1500) && (!closest || own<closest.metres);
    return {...evidence,pass:supported,reason:supported?'local-support':'distant'};
  }
  if(own>=10000) {
    const formats=alternatives(record,region,refs,origin);
    if(formats.length || closest) return {...evidence,pass:false,formats,
      reason:formats.length?'coordinate-format':'other-district'};
    return {...evidence,pass:true,reason:'sparse'};
  }
  return {...evidence,pass:true,reason:'near'};
}

export function geographicCheck(coarse,data,origin) {
  const refs=references(data,origin);
  return (address,x,z,record)=>{
    const pass=coarse(address,x,z);
    return record ? diagnose(refs,origin,record,x,z,pass).pass : pass;
  };
}

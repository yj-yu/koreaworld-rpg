// Only names and game coordinates may leave this step. Never spread a source record.
export const fields = {
  museum:'FCLTY_NM', forest:'RCRFRST_NM', tourism:'TRRSRT_NM',
  village:'EXPRN_VILAGE_NM', info:'TRSMIC_NM', library:'LBRRY_NM',
  park:'PARK_NM', camp:'CAMPG_NM', fishing:'FSHLC_NM'
};

export function project(origin,lat,lon) {
  return [Math.round((lon-origin.lon)*origin.kx),Math.round((origin.lat-lat)*origin.kz)];
}

// Reject gross address mismatches. These reference points are not boundaries.
export function districtCheck(rows,origin) {
  const districts=new Map();
  for(const [district,province,,,,,[lat,lon]] of rows) {
    if(!districts.has(district)) districts.set(district,[]);
    districts.get(district).push(project(origin,lat,lon));
  }
  return (address,x,z)=>{
    for(const word of address.split(/\s+/).slice(0,3)) {
      const points=districts.get(word);
      if(points) return points.some(([a,b])=>Math.hypot(x-a,z-b)<70000);
    }
    return true;
  };
}

export function normalize(kind,r,{origin,bounds,check}) {
  const address=String(r.RDNMADR || r.LNMADR || r.INSTT_NM || '').trim();
  if(!address || /^서울/.test(address) || /^서울/.test(r.CTPRVN_NM)) return 'region';
  if(r.CLOSED_DATE || r.PER_CANCLE_DATE || (r.TMP_CLOSED_DATE && !r.REOPENING_DATE))
    return 'inactive';
  const lat=Number(r.LATITUDE), lon=Number(r.LONGITUDE);
  if(!(lat>=bounds.latMin && lat<=bounds.latMax && lon>=bounds.lonMin && lon<=bounds.lonMax))
    return 'coordinates';
  const [x,z]=project(origin,lat,lon);
  if(!check(address,x,z,r)) return 'mismatch';
  if(kind==='park' && /^공원:/.test(r.PARK_NM)) return 'inventory';
  const raw=r[fields[kind]];
  if(typeof raw!=='string') return 'missing';
  const name=raw.normalize('NFC').replace(/\s+/g,' ').trim()
    .replace(/[\u2013\u2014]/g,'-').replace(/\u00b7/g,',');
  if(name.length<2 || name.length>26 || !/[가-힣A-Za-z]/.test(name) ||
     /폐업|휴업|폐관|폐쇄|미운영|공사중|미정|조성중|[<>�]|[0-9]{3,4}-[0-9]{4}/.test(name))
    return 'name';
  if(kind==='library' && /학교도서관|대학도서관/.test(r.LBRRY_SE)) return 'restricted';
  if(kind==='park' && (/^(제?\d+호?)?\s*(어린이|근린|소|문화|수변|체육)?공원$/.test(name)
    || /^(어린이|근린|소)공원\s*제?\d+호?$/.test(name))) return 'generic';
  return [name,kind,x,z];
}

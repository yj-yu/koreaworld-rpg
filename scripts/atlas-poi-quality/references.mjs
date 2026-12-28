import {project} from '../atlas-poi/normalize.mjs';

// These are source spellings. In a merged address the district resolves
// whether to look in the Gwangju or Jeonnam building clusters.
const provinces = new Map([
  ['부산광역시','부산'], ['대구광역시','대구'], ['인천광역시','인천'],
  ['광주광역시','광주'], ['대전광역시','대전'], ['울산광역시','울산'],
  ['세종특별자치시','세종'], ['세종특별시','세종'], ['경기도','경기'],
  ['강원특별자치도','강원'], ['강원도','강원'], ['충청북도','충북'],
  ['충청남도','충남'], ['전라북도','전북'], ['전북특별자치도','전북'],
  ['전라남도','전남'], ['경상북도','경북'], ['경상남도','경남'],
  ['제주특별자치도','제주'], ['전남광주통합특별시','전남 광주']
]);

// A city with ordinary districts can occur with or without the ward.
// Use the same city for both, but keep autonomous districts distinct.
function city(province, district) {
  return province+' '+district.split(' ')[0];
}

function locate(text, cities, shortNames) {
  const compact = String(text || '').trim().replace(/\s+/g,'');
  if(!compact) return;
  const formal = [...provinces.keys()].find(p=>compact.startsWith(p));
  const prefix = formal || shortNames.find(p=>compact.startsWith(p));
  if(!prefix) return;
  const possible = (provinces.get(prefix) || prefix).split(' ');
  const rest = compact.slice(prefix.length);
  if(possible[0]==='세종' && cities.get('세종')?.includes('세종시')) return '세종 세종시';
  const keys = [];
  for(const province of possible) {
    for(const district of cities.get(province) || []) {
      if(rest.startsWith(district)) keys.push(city(province,district));
    }
  }
  return keys.length===1 ? keys[0] : undefined;
}

// The source format is documented in scripts/build-kr-dong-points.mjs.
// Distances are in game metres and do not establish legal boundaries.
export function references(data,origin) {
  if(data?.v!==1 || !Array.isArray(data.sido) || !Array.isArray(data.names) ||
    typeof data.p!=='string') throw Error('Unsupported dong point format');
  const bytes=Buffer.from(data.p,'base64');
  if(!bytes.length || bytes.length%6 || bytes.toString('base64')!==data.p)
    throw Error('Malformed dong point triples');
  const labels=data.names.map(text=>{
    const [index,district,dong]=text.split('|');
    if(!data.sido[index] || !district || !dong) throw Error('Malformed dong name');
    return {region:city(data.sido[index],district),dong};
  });
  const byCity=new Map(), cities=new Map(), grid=new Map();
  const stride=2000;
  const cell=v=>Math.floor(v/stride);
  const add=(map,k,point)=>{
    if(!map.has(k)) map.set(k,[]);
    map.get(k).push(point);
  };
  for(let i=0;i<bytes.length;i+=6) {
    const lat=33+bytes.readUInt16LE(i)/10000;
    const lon=124+bytes.readUInt16LE(i+2)/8000;
    const label=labels[bytes.readUInt16LE(i+4)];
    if(!label) throw Error('Missing dong label');
    const [x,z]=project(origin,lat,lon);
    const point={...label,x,z};
    add(byCity,label.region,point);
    add(grid,cell(x)+'_'+cell(z),point);
  }
  for(const region of byCity.keys()) {
    const [province,district]=region.split(' ');
    add(cities,province,district);
  }

  function resolve(record) {
    const sources=[record.RDNMADR,record.LNMADR];
    if(record.CTPRVN_NM && record.SIGNGU_NM)
      sources.push(record.CTPRVN_NM+' '+record.SIGNGU_NM);
    const regions=new Set(sources.map(s=>locate(s,cities,data.sido)).filter(Boolean));
    return [...regions].sort();
  }
  function evidence(region,x,z) {
    let own=Infinity, dong, closest=null;
    for(const point of byCity.get(region) || []) {
      const dist=Math.hypot(x-point.x,z-point.z);
      if(dist<own) {own=dist;dong=point.dong;}
    }
    // All points within 2 km fall into these nine cells, including at
    // negative coordinates. A lone point across a border is weak evidence.
    for(let i=cell(x)-1;i<=cell(x)+1;i++) for(let j=cell(z)-1;j<=cell(z)+1;j++) {
      for(const point of grid.get(i+'_'+j) || []) {
        if(point.region===region) continue;
        const dist=Math.hypot(x-point.x,z-point.z);
        if(dist<=stride && (!closest || dist<closest.metres))
          closest={region:point.region,dong:point.dong,metres:dist};
      }
    }
    return {own,dong,closest};
  }
  return {resolve,evidence,points:bytes.length/6,regions:byCity.size};
}

import assert from 'node:assert/strict';
import {fields,project} from '../scripts/atlas-poi/normalize.mjs';
import {references} from '../scripts/atlas-poi-quality/references.mjs';
import {diagnose,geographicCheck} from '../scripts/atlas-poi-quality/check.mjs';
import {evaluate} from '../scripts/atlas-poi-quality/report.mjs';

// Synthetic points using the packed format of build-kr-dong-points.mjs.
// The origin gives exact integer positions, including negative cell edges.
const origin={lat:36,lon:127,kx:80000,kz:100000};
const bounds={latMin:33,latMax:38.8,lonMin:124,lonMax:132};
const sido=['인천','강원','경남','전남','광주','충북','세종'];
const names=[
  '0|옹진군|백령면', '1|고성군|간성읍', '2|고성군|고성읍',
  '3|신안군|흑산면', '4|북구|중앙동', '5|청주시 흥덕구|강서동',
  '5|청주시 상당구|중앙동', '6|세종시|고운동'
];
function pack(triples) {
  const bytes=Buffer.alloc(triples.length*6);
  triples.forEach(([lat,lon,id],i)=>{
    bytes.writeUInt16LE(Math.round((lat-33)*10000),6*i);
    bytes.writeUInt16LE(Math.round((lon-124)*8000),6*i+2);
    bytes.writeUInt16LE(id,6*i+4);
  });
  return bytes.toString('base64');
}
const clusters={v:1,sido,names,p:pack([
  [37.96,124.72,0],[38.3,128.5,1],[35,128.25,2],
  [34.6,125.4,3],[35.2,126.9,4],[36.65,127.45,5],
  [36.65,127.55,6],[36.5,126.975,7]
])};
const refs=references(clusters,origin);
assert.equal(refs.points,8);
assert.equal(refs.regions,7);
assert.throws(()=>references({...clusters,v:2},origin),/Unsupported/);
assert.throws(()=>references({...clusters,p:'xx'},origin),/triples/);
assert.throws(()=>references({...clusters,p:pack([[37,126,99]])},origin),/label/);

const address=RDNMADR=>({RDNMADR});
assert.deepEqual(refs.resolve(address('강원도 고성군 간성읍')),['강원 고성군']);
assert.deepEqual(refs.resolve(address('경상남도고성군고성읍')),['경남 고성군']);
assert.deepEqual(refs.resolve(address('전남광주통합특별시 북구')),['광주 북구']);
assert.deepEqual(refs.resolve(address('전남광주통합특별시 신안군')),['전남 신안군']);
assert.deepEqual(refs.resolve(address('충북 청주시 흥덕구')),['충북 청주시']);
assert.deepEqual(refs.resolve(address('세종특별자치시 고운동')),['세종 세종시']);
assert.deepEqual(refs.resolve(address('고성군')),[]);
assert.deepEqual(refs.resolve({CTPRVN_NM:'경상남도',SIGNGU_NM:'고성군'}),['경남 고성군']);

const record=address('인천광역시 옹진군 백령면');
const [x,z]=project(origin,37.96,124.72);
const check=geographicCheck(()=>false,clusters,origin);
assert.ok(check(record.RDNMADR,x+7999,z,record));
assert.ok(!check(record.RDNMADR,x+8000,z,record));
assert.ok(!check(record.RDNMADR,x+2000,z,address('인천광역시 옹진군 대청면')));
assert.ok(!check(record.RDNMADR,x,z),'no record keeps the coarse decision');
assert.ok(!check(record.RDNMADR,x+1500,z,address('인천광역시 옹진군')));
assert.ok(check(record.RDNMADR,x+1499,z,address('인천광역시 옹진군')));
const conflict={...record,LNMADR:'강원특별자치도 고성군'};
assert.equal(diagnose(refs,origin,conflict,x,z,false).reason,'address-conflict');
assert.ok(!diagnose(refs,origin,conflict,x,z,false).pass);
assert.ok(diagnose(refs,origin,conflict,x,z,true).pass);

const displaced=address('충청북도 청주시');
const [a,b]=project(origin,36.5,126.975);
const foreign=diagnose(refs,origin,displaced,a+2000,b,true);
assert.equal(foreign.reason,'other-district');
assert.equal(foreign.other.metres,2000);
assert.ok(!foreign.pass);
assert.equal(diagnose(refs,origin,displaced,a+2001,b,true).reason,'sparse');
assert.ok(diagnose(refs,origin,displaced,a+2001,b,true).pass);
const encoded={...displaced,LATITUDE:'36.390000',LONGITUDE:'127.270000'};
const position=project(origin,36.39,127.27);
const format=diagnose(refs,origin,encoded,...position,true);
assert.equal(format.reason,'coordinate-format');
assert.equal(format.pass,false);
assert.deepEqual(format.formats,[{encoding:'dm',metres:0},{encoding:'dms',metres:0}]);
const decimal={...encoded,LATITUDE:'36.39',LONGITUDE:'127.27'};
assert.equal(diagnose(refs,origin,decimal,...position,true).reason,'sparse');

// A stale pin must remain visible in the report without leaking raw addresses
// or suggesting any guessed replacement coordinate to the bake.
const input=Object.fromEntries(Object.entries(fields).map(([kind,field])=>[
  kind,[{[field]:'sample',LATITUDE:'36.65',LONGITUDE:'127.45',...displaced}]
]));
input.park.push({...encoded,PARK_NM:'stale park',PHONE_NUMBER:'private-field'});
input.library.push({...record,LATITUDE:'37.96',LONGITUDE:'124.72',LBRRY_NM:'island library'});
const stale=['stale park','park',...position];
const library=['island library','library',x,z];
const shipped=[stale,library,['old shrine','heritage',x,z],['market','market',x,z],['school','school',x,z],
  ['tree','tree',x,z],['temple','monument',x,z]];
const districts=[
  ['옹진군','인천',,,,,[37.2,126.2]],
  ['청주시','충북',,,,,[36.65,127.45]]
];
const config={input,shipped,origin,bounds,districts,clusters};
const before=structuredClone(config);
const result=evaluate(config);
assert.equal(result.sources.library.supported,1);
assert.equal(result.published.supported,1);
assert.equal(result.sources.park.quarantined,1);
assert.equal(result.published.portalPins,2);
assert.deepEqual(result.published.unresolved,[{row:stale,reason:'quarantined'}]);
assert.ok(!JSON.stringify(result).includes('private-field'));
assert.deepEqual(config,before);
assert.equal(evaluate({...config,shipped:[library]}).published.unresolved.length,0);
assert.throws(()=>evaluate({...config,input:{}}),/Missing source/);
console.log('[PASS] Regional geographic evidence, island recovery, coordinate ambiguity and traceability');

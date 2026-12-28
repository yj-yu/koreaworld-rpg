import assert from 'node:assert/strict';
import {districtCheck,normalize,project} from '../scripts/atlas-poi/normalize.mjs';
import {unique,distribute,limit,removeAmbiguous} from '../scripts/atlas-poi/select.mjs';

const origin={lat:37.5665,lon:126.978,kx:88237.38064104556,kz:110950};
const bounds={latMin:33.02,latMax:38.68,lonMin:124.48,lonMax:131.97};
const check=districtCheck([['진주시','경상남도',,,,,[35.1858,128.0679]]],origin);
const row={FCLTY_NM:'  진주교육대학교박물관 ',LATITUDE:'35.1858250841',LONGITUDE:'128.0679685022',
  RDNMADR:'경상남도 진주시',PHONE_NUMBER:'omit',FCLTY_INTRCN:'omit'};
const parse=(patch,kind='museum')=>normalize(kind,{...row,...patch},{origin,bounds,check});
assert.deepEqual(parse({}),['진주교육대학교박물관','museum',...project(origin,35.1858250841,128.0679685022)]);
assert.equal(parse({LATITUDE:128,LONGITUDE:35}),'coordinates');
assert.equal(parse({LATITUDE:'NaN'}),'coordinates');
assert.equal(parse({LATITUDE:37.9}),'mismatch');
assert.equal(parse({RDNMADR:'서울특별시'}),'region');
assert.equal(parse({CLOSED_DATE:'2020-01-01'}),'inactive');
assert.equal(parse({FCLTY_NM:'미정'}),'name');
assert.equal(parse({PARK_NM:'제2호 어린이공원'},'park'),'generic');
assert.equal(parse({LBRRY_NM:'도서관',LBRRY_SE:'학교도서관'},'library'),'restricted');

const a=['박물관','museum',-1,0], b=['박 물관','tourism',1,0], c=['박물관','museum',1500,0];
assert.deepEqual(unique([a],[b,c]),[c]);
assert.deepEqual(unique([],[b,c,a]),[a,c]);
assert.deepEqual(unique([],[a,c,b]),[a,c]);
assert.deepEqual(removeAmbiguous([{row:a,address:'Road 1'},{row:a,address:'Road 2'},{row:c,address:'Road 1'}]),[c]);
const many=Array.from({length:limit+20},(_,i)=>['site'+i,'park',i,0]);
const isolated=['remote','village',23000,23000];
const tiles=distribute([...many,isolated,a,['edge','park',32000,-32000]]);
assert.equal(tiles.get('0_0').length,limit);
assert.ok(tiles.get('0_0').includes(isolated));
assert.deepEqual(tiles.get('-1_0'),[a]);
assert.equal(tiles.get('1_-1')[0][0],'edge');
console.log('[PASS] Atlas source filters, provenance boundary, duplicate priority and spatial sampling');

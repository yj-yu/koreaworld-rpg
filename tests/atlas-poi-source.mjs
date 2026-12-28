import assert from 'node:assert/strict';
import {encode,decode} from '../scripts/atlas-poi/palette.mjs';
import {countySites} from '../scripts/atlas-poi/heritage.mjs';
import {fillSchoolGaps, schoolRows} from '../scripts/atlas-poi/schools.mjs';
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
// A park on the neighbouring sheet also counts, including at negative x.
// County schools keep priority over nearby city schools and closed sheets
// never acquire an extra request just to carry one more label.
const prior = ['market','market',30000,100];
const maps = new Map([['-1_0',[['park','park',-10,0]]], ['0_0',[prior]]]);
const county = ['county','school',740,0];
const city = ['city','school',2240,0];
const schools = {
  counties: [county, ['missing tile','school',40000,0], ['near park','school',1,0]],
  cities: [city, ['near county','school',2239,0]]
};
assert.equal(fillSchoolGaps(maps,[],schools),2);
assert.deepEqual(maps.get('0_0'),[prior,county,city]);
assert.equal(maps.size,2);
assert.equal(fillSchoolGaps(maps,[],schools),0);
assert.throws(()=>schoolRows({url:'unverified'},{}), /KOIES/);
const crowded = new Map([['0_0',many.slice(0,limit)]]);
assert.equal(fillSchoolGaps(crowded,[],{counties:[['far','school',28000,28000]],cities:[]}),0);

// Preserve the vetted location and label, excluding age, rank, and cross-border guesses.
const areas = {at: () => 1, names: ['', '전남광주 완도군']};
const catalog = {areas: [...areas.names, '전남광주 목포시'], sources: {tree: 'kfs'}, nearby: {tree: [[0,0,20,20,'test']]}};
const oldTree = ['완도읍 마을리 느티나무', 10, 15, 'tree', 1, 350];
const sample = () => [oldTree, ['city', 10, 15, 'tree', 2], ['<invalid>', 10, 15, 'tree', 1]];
assert.deepEqual(countySites(catalog, areas, 'tree', sample), [[oldTree[0], 'tree', 10, 15]]);
assert.throws(() => countySites(catalog, {...areas, at: () => 0}, 'tree', sample), /District mismatch/);
assert.throws(() => countySites({...catalog, sources:{}}, areas, 'tree', sample), /source/);
const original = [['마을','village',1,2],['유적','heritage',4,8]];
const marked = [...original, ['향교','monument',7,8],[oldTree[0],'tree',10,15]];
const index = {};
const painted = encode('0_0', marked, index);
assert.deepEqual(painted.map(r=>r[1]), ['village','heritage','heritage','village']);
assert.deepEqual(decode('0_0', painted, index), marked);
assert.deepEqual(encode('0_1', original, index), original);
assert.throws(()=>decode('0_0', painted.slice(1).reverse(), index), /Unverified/);
assert.throws(()=>encode('0_0', [['소나무','tree',0,1]], {}), /Missing village/);
assert.throws(()=>encode('0_0', [...marked,...original], {}), /Interleaved/);
console.log('[PASS] Atlas source filters, provenance boundary, duplicate priority and spatial sampling');

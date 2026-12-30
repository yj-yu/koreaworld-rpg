// Run without an untracked cache. Synthetic extracts exercise the raw audit
// and bad records in isolation, including duplicate municipal reference IDs.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { auditDirectory, auditRows, displayName } from '../scripts/tour-sources/audit.mjs';

const summary = auditDirectory();
assert(summary.rows > 0 && summary.cities > 0 && summary.checked <= summary.rows);

const id = '강원 고성군';
const lat = 38.380004, lon = 128.47;
const cities = [{id,name:'고성',lat,lon,regions:[[lat,lon,5]]}];
const park = [id,'해솔공원',lat,lon,'park','15012890','51820-00123'];
const record = {
  source:'15012890',ref:'51820-00123',kind:'park',name:'해솔(고성 2호)',
  address:'강원특별자치도 고성군 간성읍',lat:38.38000374,lon:128.47000021,
};
const audit = (rows,extracts) => auditRows(rows,{cities,extracts});
const change = (row, i, x) => row.map((v,j)=>i===j ? x : v);
function bad(row, reason, extracts) {
  assert.throws(()=>audit([row],extracts),reason);
}
assert.deepEqual(audit([park]),{rows:1,cities:1,checked:0});
assert.equal(audit([park],[record]).checked,1);
assert.throws(()=>audit([]),/No tour records/);
bad(park,/stale source/,[]);
bad(park,/stale source/,[{...record,ref:'51820-00999'}]);
bad(park,/district/,[{...record,address:'경상남도 고성군 고성읍'}]);
bad(park,/district/,[{...record,address:'강원특별자치도 고성군외 간성읍'}]);
bad(park,/district/,[{...record,address:'강원도 속초시 고성군길'}]);
bad(park,/district/,[{...record,address:null}]);
bad(park,/source kind/,[{...record,kind:'library'}]);
bad(park,/source name/,[{...record,name:'다른공원'}]);
bad(park,/source coordinate/,[{...record,lon:lon+0.000001}]);

// No single source row matches. Never combine fields from different records.
const wrongPlace = {...record,lon:lon+0.01};
const wrongName = {...record,name:'서로다른공원'};
bad(park,/source coordinate/,[wrongPlace,wrongName]);
assert.equal(audit([park],[wrongPlace,wrongName,record]).checked,1);
assert.equal(audit([park],[record,{...record,address:'강원도 고성군 간성읍'}]).checked,1);

bad(change(park,0,'경남 고성군'),/unknown city/);
bad(change(park,1,'<em>해솔'),/unsafe stop name/);
bad(change(park,1,'해솔 010 1234 5678'),/unsafe stop name/);
bad(change(park,2,lat+0.0000001),/coordinates/);
bad(change(park,2,'38.380004'),/coordinates/);
bad(change(park,3,130),/coordinates/);
bad(change(park,3,NaN),/coordinates/);
bad(change(park,4,'museum'),/source or kind/);
bad(change(park,5,'__proto__'),/source or kind/);
bad(change(park,6,123),/source reference/);
bad(change(park,6,'51820-1'),/source reference/);
bad([...park,'extra'],/seven fields/);
bad(park.slice(0,6),/seven fields/);
bad({...record},/seven fields/);
bad([...park.slice(0,6),{ref:park[6],contact:'not allowed'}],/source reference/);
assert.throws(()=>audit([park,park]),/duplicate source/);
assert.throws(()=>audit([park,[id,'둘레공원',lat,lon,'park','15012890','51820-00124']]),/duplicate site/);
assert.throws(()=>audit([park,[id,'고성 해솔공원',lat+0.01,lon,'park','15012890','51820-00124']]),/duplicate stop/);

const school = [id,'간성도서관',lat,lon,'library','15013109','1234567:2024-02-29:강원특별자치도교육청 간성도서관'];
const schoolRecord = {...record,kind:'library',name:'강원특별자치도교육청 간성도서관',source:school[5],ref:school[6]};
assert.equal(audit([school],[schoolRecord]).checked,1);
bad(change(school,1,'다른도서관'),/source reference/);
bad(change(school,6,'1234567:2025-02-29:간성도서관'),/source reference/);
bad(change(school,6,'1234567:2025-01-01:간성도서관(010-1234-5678)'),/source reference/);
assert.equal(displayName('충청남도청양교육지원청청양도서관','library'),'청양도서관');
assert.equal(displayName('전남광주통합특별시교육청영암도서관','library'),'영암도서관');
assert.equal(displayName('고성문화공원(2호)','park'),'고성문화공원');
assert.equal(displayName('사계절장미원','park'),'사계절장미원');
assert.equal(displayName('정원마을 정원','park'),'정원마을 정원');
assert.equal(displayName('고성숲','park'),'고성숲');
assert.equal(displayName('간성(본관)','museum'),'간성');

const market = [id,'간성시장',lat,lon,'market','15012894','2025-02-01 강원도 고성군 간성읍 3.1로 12-3'];
assert.equal(audit([market]).rows,1);
bad(change(market,6,'2025-02-01 경남 고성군 고성읍 1'),/source reference/);
bad(change(market,6,market[6]+' 010-1234-5678'),/source reference/);
bad(change(market,6,market[6]+'\nprivate'),/source reference/);
bad(change(market,6,market[6]+' person@example.com'),/source reference/);
bad([id,'간성향교',lat,lon,'heritage','khs','123'],/source reference/);
bad([id,'간성향교',lat,lon,'city','city',id+'/간성향교'],/source or kind/);
bad([id,'간성향교',lat,lon,'landmark','city','다른군/간성향교'],/source reference/);
bad([id,'미등록탑',lat,lon,'landmark','city',id+'/미등록탑'],/stale source/);

const directory = mkdtempSync(join(tmpdir(),'tour-audit-'));
try {
  writeFileSync(join(directory,'경남.json'),JSON.stringify([park]));
  assert.throws(()=>auditDirectory({directory}),/region file/);
} finally {
  rmSync(directory,{recursive:true});
}
console.log('Tour provenance, normalization, malformed records and cross-source collisions passed',summary);

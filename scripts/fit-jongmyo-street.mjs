// Along Donhwamun-ro, the through carriageway is a single lane in each
// direction. Two additional turn pockets are limited to the ends.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {paintKey} from '../public/traffic-ext/paint-key.js';
import {survey} from './lib/median-sections.mjs';
import {editSeoulRoads} from './lib/edit-seoul-roads.mjs';

const root=process.argv.find(a=>a.startsWith('--root='))?.slice(7);
const write=process.argv.includes('--write');
assert.notEqual(write,process.argv.includes('--check'));
const {lanes,line}=survey(1162,-815,399,root,'A2,B2,B3');
const {abs,round}=Math,dm=x=>round(x*10)/10;
const route=a=>lanes(a.map(n=>'A2236C65'+String(n).padStart(4,'0')),1);
const south=route([40,43,45,54,3,48,47,36,37,33,32,25,26,39]);
const north=route([23,24,31,34,35,38,1,49,50,55,46,59,42,41]);
const second=n=>lanes(['A2236C65'+String(n).padStart(4,'0')],2);
const turnS=second(22),turnN=second(2);

function section(path,z,direction) {
  for(let i=1;i<path.length;i++) {
    const [a,b,h]=path[i-1],[x,y,k]=path[i];
    if((b-z)*(y-z)>0 || b===y)continue;
    const t=(z-b)/(y-b);
    assert.equal(Math.sign(y-b),direction);
    return [a+(x-a)*t,h+(k-h)*t];
  }
  throw Error('Missing section '+z);
}
function centre(z) {
  const [a,h]=section(south,z,1),[b,k]=section(north,z,-1);
  assert.ok(abs(h-k)<.5 && b-a>2.5 && b-a<4,'Review through lanes '+z);
  const x=z>=-503 ? section(turnS,z,1)[0] : a;
  const y=z<=-1091 ? section(turnN,z,-1)[0] : b;
  return [dm((x+y)/2),z];
}
const points=(...zs)=>zs.flatMap(centre);
const {map,tile,save}=editSeoulRoads();
const before=structuredClone(map);
const [N,M,S]=[-3,-2,-1].map(z=>tile(2,z).roads);
function fit(roads,i,key,w,pts,cls=2) {
  if(roads.length===i && key==null)roads.push({c:cls,flags:0,w,pts});
  const r=roads[i],after=paintKey(cls,w,0,pts);
  assert.ok([key,after].includes(paintKey(r.c,r.w,r.flags,r.pts)),'Unexpected link '+i);
  assert.equal(r.c,cls);
  assert.equal(r.flags,0);
  r.w=w;
  r.pts=pts;
  return r;
}
function joint(roads,i,old,target,at=0) {
  const r=roads[i],j=at<0?r.pts.length-2:at;
  assert.ok([old,target].some(p=>p.every((v,k)=>v===dm(r.pts[j+k]))),'Junction '+i);
  r.pts.set(target,j);
}
const A=centre(-1016),B=centre(-849.5),C=centre(-675),D=centre(-611.2);
const E=centre(-540.4),F=centre(-478);
fit(N,30,2243595783,8.8,[1078.6,-1169.7,...points(-1155,-1135,-1110,-1100,-1091)]);
fit(N,77,null,6.6,[...points(-1091,-1080,-1065,-1040),...A]);
fit(N,27,2200370124,6.6,[...A,...centre(-1008.6)]);
for(const i of [28,29])joint(N,i,[1113.7,-1016],A,i===29?-1:0);
fit(M,135,1215674472,6.6,points(-1008.6,-983,-955,-930,-912,-894,-881.9));
fit(M,57,1821574763,6.6,points(-881.9,-868,-849.5));
fit(M,61,4103830998,6.6,[...B,...points(-831,-814,-798,-783.9,-773,-750,-720,-701,-688,-682),...C]);
joint(M,63,[1169.1,-783.9],centre(-783.9));
joint(M,64,[1152.9,-849.5],B);
// The eastbound A2 is the only through link. The western side also
// carries a queue approaching the left turn. Estimate the outer margins
// and tie the wider mouth into the existing street behind the crossing.
fit(M,75,2486193395,6,[...C,1210,-675.3,1225.2,-674.7],4);
fit(M,82,19867313,8.6,[...C,1183,-675.4,1174,-674.8,1168.2,-672.4],3);
fit(M,90,2442786798,6.6,[...C,...points(-666,-657,-633),...D]);
joint(M,88,[1212.9,-611.2],D,-1);
fit(M,89,2914179423,6.6,[...D,...points(-600,-577,-557),...E]);
joint(M,92,[1230.7,-540.4],E);
fit(M,141,null,6.6,[...E,...points(-530,-516,-507.5)]);
fit(M,18,3936239663,9.6,[...points(-507.5,-503,-495,-486),...F]);
fit(S,33,575695581,10.2,[...F,1244.4,-469.3,1249.2,-445.7]);
joint(S,34,[1245.3,-478],F,-1);
joint(S,52,[1245.3,-478],F);

function path(...links) {
  const p=[];
  for(const r of links) {
    if(p.length)assert.deepEqual(p.splice(-2),r.pts.slice(0,2));
    p.push(...r.pts);
  }
  return p.map(round);
}
const ids=[];
for(const [id,r,...rest] of [[414,N[30],N[77]],[159,M[61]],[160,M[90]],[157,S[33]]]) {
  assert.equal(map.mapOW[id],'0');
  map.mapRoads[id]=[2,14,...path(r,...rest)];
  map.mapW[id]=rest.length?6.6:r.w;
  ids.push(id);
}
// The last part of each approach has an off-centre median. Bind its B2
// line and auxiliary lane to the exact fitted surface. Interpolate at
// each change of width instead of extrapolating along the road chord.
function stripe(n,kind,type,link,first,last) {
  const {points:raw,p}=line('B2236C65'+String(n).padStart(4,'0'));
  assert.deepEqual([+p.kind,+p.type,p.updatedate,p.r_linkid],
    [kind,type,'20230707','A2236C65'+String(link).padStart(4,'0')]);
  const path=raw[0][1]<raw.at(-1)[1]?raw:raw.slice().reverse();
  const knot=z=>[section(path,z,1)[0],z];
  const pts=[knot(first),...path.filter(([,z])=>z>first+.05 && z<last-.05),knot(last)];
  return [type,...pts.flatMap(([x,z])=>[x,z].map(t=>round(t*100)/100))];
}
function stripes(tz,i,r,...lines) {
  return [tz,i,paintKey(r.c,r.w,r.flags,r.pts),...lines];
}
const lines=[
  stripes(-3,30,N[30],stripe(109,501,112,41,-1169.2,-1091.2),stripe(18,503,212,2,-1169.2,-1091.6)),
  stripes(-2,18,M[18],stripe(91,501,111,23,-507.2,-478.23),stripe(31,506,211,22,-480.11,-477.8)),
  stripes(-1,33,S[33],stripe(91,501,111,23,-478.13,-470.62),stripe(31,506,211,22,-477.68,-473.42))
];
const file=new URL('../data/roads/donhwamun-lines.json',import.meta.url);
const bytes='[\n  '+lines.map(line=>JSON.stringify(line)).join(',\n  ')+'\n]\n';
if(!write)assert.equal(fs.readFileSync(file,'utf8'),bytes);
save(write,{before,maxMove:3,ids});
if(write)fs.writeFileSync(file,bytes);

// Two missing links previously stopped traffic on either side of this
// street. Append after alignment so existing route IDs are never shifted.
const graph=editSeoulRoads();
graph.append(2,6.6,path(N[27],M[135],M[57]),'5',false);
graph.append(2,6.6,path(M[89],M[141],M[18]),'5',false);
graph.save(write);

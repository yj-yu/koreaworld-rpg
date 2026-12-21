// Offline geometry. Regenerate road paint after moving the shared knots.
import {paintKey} from '../public/traffic-ext/paint-key.js';
import {sideEntrances} from './lib/side-entrances.mjs';
import {sideStreet,lanePaths} from './lib/street-sections.mjs';
import {sajik} from './lib/sajik-sections.mjs';
import {sejongEast} from './lib/sejong-east.mjs';
import {teheran} from './lib/teheran.mjs';
import {yeouinaru} from './lib/yeouinaru.mjs';
import {throughLines} from './lib/through-lines.mjs';
import {keepClear} from './lib/bus-junctions.mjs';
import fs from 'node:fs';
import {busLaneCoverage,decodeBusLanes,enoughLane} from './lib/seoul-bus-lanes.mjs';
import {RFLAG_BUSLANE,RFLAG_CURBBUS,RFLAG_ONEWAY} from '../src/chunk-decode.js';
import assert from 'node:assert/strict';
import { survey,sections } from './lib/median-sections.mjs';
import { editSeoulRoads } from './lib/edit-seoul-roads.mjs';

const write=process.argv.includes('--write');
assert.ok(write!==process.argv.includes('--check'),'Use --write or --check');
const root=process.argv.find(a=>a.startsWith('--root='))?.slice(7);
const {round,abs,hypot,max}=Math,dm=v=>round(v*10)/10;
const {tile,map,save}=editSeoulRoads();
const before=structuredClone(map);
const measure=busLaneCoverage(decodeBusLanes(fs.readFileSync('data/roads/seoul-bus-lanes-oa22396.bin')));
const changed=[];
function graph(index,paths) {
  const line=map.mapRoads[index];
  assert.equal(map.mapOW[index],'1');
  assert.deepEqual(line.slice(0,2),[1,18]);
  const pts=[];
  for(const r of paths) {
    assert.equal(r.flags&~(RFLAG_BUSLANE|RFLAG_CURBBUS),RFLAG_ONEWAY);
    const {total,median,curb}=measure(r.pts,dm(r.w)/2+2);
    r.flags=RFLAG_ONEWAY | (enoughLane(median,total,.45,20) ? RFLAG_BUSLANE :
      enoughLane(curb,total,.45,20) ? RFLAG_CURBBUS : 0);
    if(pts.length)assert.deepEqual(pts.splice(-2),r.pts.slice(0,2));
    pts.push(...r.pts);
  }
  map.mapRoads[index]=[1,18,...pts.map(round)];
  map.mapW[index]=dm(paths[0].w);
  changed.push(index);
}

// Saemunan-ro. Both bus links are numbered 1, followed by lanes 1 to 3.
const {lanes,paired}=survey(-517,-389,183,root);
const ids=a=>a.map(n=>'A2248H00'+n);
const east=[[5031,5703,5032],[5692,5704,5719],[5693,5705,5720],[5694,5706,5721]];
const west=[[5033,5749,5034],[5746,5750,5696],[5747,5751,5697],[5748,5752,5698]];
const routes=a=>a.map((link,i)=>lanes(ids(link),i||1));
const sample=sections([routes(east),routes(west)],paired(ids(east[0]),ids(west[0])));
// Keep the longitudinal position of shared vertices. Solve for where the
// normal from the measured axis meets that station on each carriageway.
// Leave room for the platform between the bus and general lanes. It is
// the outermost through lane that determines the edge of the pavement.
function fit(x,dir) {
  let t=x;
  for(let i=0;i<8;i++) {
    const s=sample(t),lanes=dir>0?s.right:s.left;
    // 6.23 m is the half span of the observed four-lane group.
    // The normal lane margin is 1.65 m at the right edge. Only the
    // section with the raised stop needs extra space on the inside.
    const d=dir*max(6.23,lanes.at(-1)+1.65-(dir>0?6.7:6.75));
    const diff=x-(t-s.v*d);
    if(abs(diff)<.005)return [x,dm(s.z+s.u*d)];
    t+=diff;
  }
  throw Error('No section at '+x);
}
function road(tx,c,x,X) {
  const found=tile(tx,-1).roads.filter(r=>r.c===c && !(r.flags&1) && dm(r.pts[0])===x && dm(r.pts.at(-2))===X);
  assert.equal(found.length,1,[tx,c,x,X].join());
  return found[0];
}

const source=survey(-475,-607,420,root,'A2,B2,B3');
const fitSide=sideStreet(source);
const {north:N,south:S}=fitSide;
const a=road(-2,1,-633.2,-518),b=tile(-1,-1).roads[2],c=tile(-1,-1).roads[25];
const d=tile(-2,-1).roads[57],e=tile(-1,-1).roads[22];
for(const [r,x,X] of [[b,[-518],[-481,S]],[c,[-481,S],[-312.8]],
    [d,[-481,N],[-784.7]],[e,[-265.2],[-481,N]]]) {
  assert.equal(r.c,1);
  assert.ok(x.includes(dm(r.pts[0])) && X.includes(dm(r.pts.at(-2))));
}
const right=xs=>xs.flatMap(x=>fit(x,1));
const left=xs=>xs.flatMap(x=>fit(x,-1));
a.pts=[-633.2,-313.9,...right([-605,-590,-580,-570,-562,-554,-546,-538,-531,-524,-518])];
b.pts=right([-518,-510,-497,S]);
c.pts=[...right([S,-462,-417.5,-382,-361]),-312.8,-396.9];
const cut=Array.from(d.pts).findIndex((t,i)=>!(i%2) && dm(t)===-647.5);
assert.ok(cut>=0);
d.pts=[...left([N,-505,-513,-521,-527,-533.3,-540,-548,-556,-564,-572,-580,-589,-599,-609.9]),
  ...Array.from(d.pts.slice(cut),dm)];
e.pts=[-265.2,-413.3,-289.9,-410.8,...left([-365.1,-417.5,-462,N])];
graph(70,[a,b]);
graph(74,[c]);
graph(71,[d]);
graph(73,[e]);
// Hangang-daero south of Samgakji. Distinct first lanes on both sides
// of the blue line. Start at the measured yellow pair. The outer A2
// centres fan out on the station side of the B2 505 refuge. The widths
// below are fitted straight-strip estimates, not surveyed lane widths.
// Keep the routing knots, including the two one-way side street joins.
{
  const {lanes,line}=survey(-427,3520,165,root,'A2,B2,B3');
  const {p,points:[ring]}=line('B3198F020114');
  assert.equal(p.kind,'524');
  assert.deepEqual(ring[0],ring.at(-1));
  const corners=[0,13,21,34,42];
  for(const [i,[x,z]] of keepClear.entries()) {
    assert.deepEqual(ring[corners[i]].slice(0,2),[x,z]);
    const [a,b]=keepClear[(i+1)%4];
    for(const [X,Z] of ring.slice(corners[i],corners[i+1]))
      assert.ok(abs((X-x)*(b-z)-(Z-z)*(a-x))<.04*hypot(a-x,b-z));
  }
  const inside=lanes(['A223AF023171','A223AF023172'],1);
  const opposite=lanes(['A223AF023553'],1);
  for(const [id,a,b] of [['B2198F020911','A223AF023172',inside],
    ['B2198F021337','A223AF023553',opposite]]) {
    const {p,points}=line(id);
    assert.equal(p.kind,'501');
    assert.equal(p.r_linkid,a);
    const [x,z,h]=points.at(-1);
    assert.ok(b.some(([X,Z,H])=>hypot(x-X,z-Z)<2.4 && abs(h-H)<.35));
  }
  for(const [tz,i,key,ri,old,width] of [
    [7,56,3487771754,1413,9.4,19.6],[6,8,2410867592,1411,9.8,20.4],
    [7,60,2456484432,1414,10.1,11.8],[6,10,3285498239,1412,9.9,12.8],[6,26,3858577103,1454,11.5,13.2]
  ]) {
    const road=tile(-1,tz).roads[i],route=map.mapRoads[ri];
    const {c,w,flags,pts}=road;
    assert.equal(paintKey(c,old,flags,pts),key);
    assert.ok(dm(w)===old || dm(w)===width);
    assert.equal(dm(w),map.mapW[ri]);
    assert.equal(map.mapOW[ri],'1');
    assert.deepEqual([route[2],route[3],...route.slice(-2)],[pts[0],pts[1],pts.at(-2),pts.at(-1)].map(round));
    map.mapW[ri]=road.w=width;
  }
}
const south=fit(S,1),north=fit(N,-1);
const lower=tile(-1,-1).roads,upper=tile(-1,-2).roads;
// Accept the original OSM geometry or this exact rebuild. A concurrent
// edit to a lane, a width or an intermediate point needs a fresh fit.
function set(r,w,p,source,kind=4) {
  const key=paintKey(r.c,r.w,r.flags,r.pts);
  assert.ok(key===source || key===paintKey(kind,w,0,p),'Unexpected side road '+key);
  assert.equal(r.c,kind);
  assert.equal(r.flags,0);
  r.w=w;
  r.pts=p;
}
set(lower[1],11.5,[...south,...north],1215553994);
set(lower[0],10.7,[...north,...fitSide.approach],3377079316);
set(lower[4],10.6,[-468.2,-325.4,-470.6,-340.5,-473,-359.5,S,-378,...south],1045922098);
set(upper[6],11.4,[fitSide.x,-559.2,fitSide.X,-566.5],3640040464);
// The outer A2 centres and B2 515 edges bound five lanes in the
// west arm, three in the north, four on both other approaches.
set(upper[5],10.5,fitSide.street,1730952770);
set(upper[1],15.3,fitSide.west,24206081,3);
set(upper[4],10.5,fitSide.top,4043686487);
set(upper[22],11.9,fitSide.east,2471269238,3);
// Put the data seam beyond the north stop and both B3 bands. The
// auxiliary one-way link still lands on the same longitudinal station.
sajik({root,tile,map,changed,graph,join:fitSide.top.slice(-2)});
function move(r,pt,end=0,limit=5,old) {
  const i=end?r.pts.length-2:0;
  if(old)assert.ok([old,pt].some(([x,z])=>dm(r.pts[i])===x && dm(r.pts[i+1])===z));
  assert.ok(hypot(r.pts[i]-pt[0],r.pts[i+1]-pt[1])<limit);
  r.pts.set(pt,i);
}
assert.equal(upper[21].flags,2);
move(upper[21],fitSide.top.slice(-6,-4),1,4,[-470,-1001.8]);
const entrances=sideEntrances(source,upper);
const entranceFile=new URL('../data/roads/saemunan-entrances.json',import.meta.url);
const access='[\n  '+entrances.map(a=>JSON.stringify(a)).join(',\n  ')+'\n]\n';
if(!write)assert.equal(fs.readFileSync(entranceFile,'utf8'),access,'rebuild access crossings');
for(const [x,ty]of [[-533.3,5],[-609.9,7],[-417.5,5],[-365.1,7]]) {
  const first=x<-500;
  const roads=tile(first?-2:-1,-1).roads.filter(r=>r.c===ty && dm(r.pts.at(first?0:-2))===x);
  assert.equal(roads.length,1,x+' m side road');
  move(roads[0],fit(x,-1),!first);
}
// All four routes meet at the two ends of the same connector.
assert.deepEqual(map.mapRoads[70].slice(-2),map.mapRoads[74].slice(2,4));
assert.deepEqual(map.mapRoads[73].slice(-2),map.mapRoads[71].slice(2,4));
// A pair of 501s sometimes describes the same physical line twice.
// Use one when both agree to within a stripe and keep the two where
// the lines visibly separate. A2 012 is the auxiliary turning lane.
const turn=source.line('A2239I032012');
assert.equal(+turn.p.laneno,91);
const top=ids=>ids.map(list=>list.map(id=>'B2241I028'+String(id).padStart(3,'0')));
const details=[
  [lower[0],[[154,145,'B2248H006553'],[144],[152,177],[153],[155],[156],[127],[130],[129],
    [146],[128,182]]],
  [upper[5],[[114,179],[111,112],[98],[94],[95],[96,188],[97],[92],[91],
    [72],[76,217,192],[74],[75],[77],[78],[115,178],[99],[93,189]]],
  [upper[1],[[1,195],[2],[6],[3],[7],[4],[9],[10]]],
  [upper[4],top([[7,83],[28],[10],[11],[1],[80],[2],[3]])],
  [upper[22],[[17,198],[20,200],[21],[22],[23],[24],[29],[36],[30],[31],[32],[33]]]
].map(([r,ids])=>[paintKey(r.c,r.w,r.flags,r.pts),...lanePaths(source,ids)]);
assert.deepEqual(details.map(a=>a.length-1),[9,15,8,8,12],'merged or missing B2 stripe');
details[4]=[details[4][0],...fitSide.fitEast(details[4].slice(1))];
const file=new URL('../data/roads/saemunan-lines.json',import.meta.url);
const packed='[\n'+details.map(([k,...lines])=>'  ['+k+',\n    '+lines.map(p=>JSON.stringify(p)).join(',\n    ')+']').join(',\n')+'\n]\n';
if(!write)assert.equal(fs.readFileSync(file,'utf8'),packed,'rebuild asymmetric lane paths');
const multi=new URL('../data/roads/through-lines.json',import.meta.url);
const measured=new URL('../data/roads/teheran-lines.json',import.meta.url);
const format=data=>JSON.stringify(data,null,2)
  .replace(/\[\s*[-.\d]+(?:,\s*[-.\d]+)*\s*\]/g,s=>s.replace(/\s+/g,''))+'\n';
const fitted=format(teheran({root,tile,graph,set,map}));
if(!write)assert.equal(fs.readFileSync(measured,'utf8'),fitted,'rebuild Teheran-ro');
const river=new URL('../data/roads/yeouinaru-lines.json',import.meta.url);
const bank=format(yeouinaru({root,tile,set,map,changed}));
if(!write)assert.equal(fs.readFileSync(river,'utf8'),bank,'rebuild Yeouinaru');
const groups=[...throughLines(root,tile),...sejongEast(root,tile,set)];
const ribbons='[\n'+groups.map(lines=>'  [\n    '+
  lines.map(p=>JSON.stringify(p)).join(',\n    ')+'\n  ]').join(',\n')+'\n]\n';
if(!write)assert.equal(fs.readFileSync(multi,'utf8'),ribbons,'rebuild continuous lane paths');
// Only the two old return nodes can relocate farther than 8 m.
// Pin the former OSM and first fitted ends before moving to B2 502.
for(const i of changed)for(const k of [2,-2]) {
  const end=r=>k===2?r.slice(2,4):r.slice(-2);
  const p=end(before.mapRoads[i]),q=end(map.mapRoads[i]);
  if(hypot(p[0]-q[0],p[1]-q[1])<=8)continue;
  const inbound=k===2?[362,364]:[356],outbound=k===2?[365]:[363,364];
  const allowed=inbound.includes(i)?[[-509,-1042],[-509,-1045],[-509,-1043]]:
    outbound.includes(i)?[[-507,-1059],[-507,-1057]]:[];
  assert.ok(allowed.some(([x,z])=>x===p[0] && z===p[1]),'Unexpected Sajik-ro end '+i);
}
save(write,{before,maxMove:20,ids:changed});
if(write)fs.writeFileSync(measured,fitted);
if(write)fs.writeFileSync(river,bank);
if(write)fs.writeFileSync(multi,ribbons);
if(write)fs.writeFileSync(file,packed);
if(write)fs.writeFileSync(entranceFile,access);

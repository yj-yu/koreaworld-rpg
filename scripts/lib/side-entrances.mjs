// B3 footprints where access drives meet the street north of Saemunan-ro.
// The street runs north-south. Each pair crosses one east-west entrance.
import assert from 'node:assert/strict';
import {paintKey} from '../../public/traffic-ext/paint-key.js';
import {crossingBox} from './hd-crossings.mjs';
const {abs,hypot,round}=Math;
const dm=x=>round(x*10)/10,cm=x=>round(x*100)/100;

export function sideEntrances(source,roads) {
  function box(id,kind='5321') {
    const {p,points}=source.line('B3239I032'+String(id).padStart(3,'0'));
    assert.equal(p.layer,'B3');
    assert.equal(p.kind,kind);
    assert.equal(p.type,'5');
    assert.equal(p.updatedate,'20240105');
    assert.equal(points.length,1);
    const a=crossingBox(points[0]);
    assert.ok(a && abs(a[2])>.97 && a[4]>2.8);
    assert.ok(kind==='544' ? a[5]>.4 && a[5]<.7 : a[5]>.9 && a[5]<1.6);
    return a;
  }
  const west=box(32),a=box(33,'533'),b=box(34,'533');
  const south=box(40),north=box(44),c=box(48),d=box(49);
  // The two raised bands at the eastern entrance straddle a widening.
  // Both 544 ramp polygons confirm their outer edges.
  for(const [id,band,sign] of [[97,a,-1],[96,b,1]]) {
    const [x,z,,,w,h]=box(id,'544');
    assert.ok(abs(z-band[1])<.7 && abs(w-band[4])<1.2 &&
      abs(sign*(x-band[0])-h-band[5])<.6);
  }
  const result=[];
  function entrance(index,key,w,p,first,...bands) {
    const r=roads[index],cls=index===13?4:5;
    assert.equal(r.c,cls);
    assert.equal(r.flags,0);
    const orig=paintKey(cls,r.w,0,r.pts);
    assert.ok(orig===key || orig===paintKey(cls,w,0,p),'Changed access road '+index);
    r.w=w;
    r.pts=p;
    // Use the pavement normal, the measured separation of the bands
    // and their actual depths. Keep a common pedestrian stripe grid.
    const [x,z,X,Z]=p.slice(2*first),L=hypot(X-x,Z-z),u=(X-x)/L,v=(Z-z)/L;
    const centre=bands.reduce((s,[a,b])=>s+(a-x)*u+(b-z)*v,0)/bands.length;
    const h=bands.reduce((s,b)=>s+b[5],0)/bands.length;
    for(const [a,b,U,V,,H] of bands) {
      const t=(a-x)*u+(b-z)*v;
      assert.ok(abs((a-x)*v-(b-z)*u)<1.1 && abs(u*U+v*V)>.99 &&
        t>H && t+H<L && abs(H-h)<.06,'Crossing outside approach '+index);
      if(bands.length===2)assert.ok(abs(abs(t-centre)-h-.2)<.07);
    }
    result.push([index,paintKey(cls,w,0,p),cm(x+centre*u),cm(z+centre*v),first,cm(h),bands.length-1]);
  }
  // The widths of these driveways away from the B3 bands are estimates.
  // Keep the outer OSM endpoints. The eastern access lanes run past the
  // buildings immediately north and south of their respective approaches.
  entrance(7,3658943388,5.2,[-468.6,-559.2,-472,-560.9,-484,dm(west[1]),-518.6,-558.1],1,west);
  const eastZ=dm((a[1]+b[1])/2);
  entrance(13,4079913659,8.4,[-468.4,-566.5,-464.2,eastZ,-449,eastZ,
    -419,-566.8,-370.2,-567.1,-345.1,-567.2,-305.1,-567.3,-278.1,-567.4],1,a,b);
  entrance(17,1380689613,5.2,[-468.1,dm(south[1]),-456,dm(south[1]),-444,-613.3,
    -428,-613.3,-374,-615.6],0,south);
  entrance(19,459056404,8.8,[-466.9,dm(north[1]),-401.7,dm(north[1]),-402.2,-728.4],0,north);
  const z=dm((c[1]+d[1])/2);
  entrance(0,1769064384,10.4,[-518.7,-732.7,-492,z,-466.8,z],1,c,d);
  // The western entrance is missing in the street extract. Two
  // inbound A2 links end together beyond the B3 crossing and a third
  // leaves on the other side. Allow 30 cm past the end of the A2 links.
  const foot=box(43);
  const link=n=>source.line('A2239I032'+String(n).padStart(3,'0'));
  const enter=link(15),turn=link(81),exit=link(82);
  assert.equal(enter.p.tonodeid,turn.p.tonodeid);
  const [x,Z,H]=enter.points.at(-1),[X,bz,Y]=exit.points[0];
  const [cx,cz,u,v,half,h]=foot;
  assert.ok(abs(H-Y)<.25 && abs((x-X)*u+(Z-bz)*v)<.25 &&
    hypot(x-X,Z-bz)>3 && hypot(x-X,Z-bz)<5);
  const t=((x+X-2*cx)*u+(Z+bz-2*cz)*v)/2;
  assert.ok(abs(t-h)<.12);
  const point=s=>[dm(cx+s*u),dm(cz+s*v)];
  const pts=[...point((-468-cx)/u),...point(t+.3)],w=dm(2*half);
  if(roads.length===90)roads.push({c:5,flags:0,w,pts});
  assert.equal(roads.length,91);
  entrance(90,paintKey(5,w,0,pts),w,pts,0,foot);
  return result;
}

// Compare the printed footbridge with the regional rail tile. Use the
// actual boarding-board and train-to-platform selectors, no scene renderer.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boardSites,crossCut} from '../../public/props-ext/timetable/board-sites.js';
import {gapTo,BESIDE} from '../../public/props-ext/timetable/platform-track.js';
import {onRun} from '../../public/props-ext/timetable/passes.js';
import {Q,bridge} from '../../scripts/lib/pohang/station-access.mjs';

const data=path=>JSON.parse(readFileSync(path,'utf8'));
const {t,p,m}=data('public/korea/rw_13_10.json');
const trains=data('public/data/regional-trains.json');
const [name,x,z]=trains.stations.find(s=>s[0]==='포항');

// Same long axis used for the regional newPlat records in railways.js.
function island([pp]){
  const X=[],Z=[];
  for(let i=0;i<pp.length;i+=2){X.push(pp[i]/10);Z.push(pp[i+1]/10);}
  const mean=a=>a.reduce((s,t)=>s+t)/a.length;
  const x=mean(X),z=mean(Z);
  const th=.5*Math.atan2(2*mean(X.map((a,i)=>(a-x)*(Z[i]-z))),
    mean(X.map((a,i)=>(a-x)**2-(Z[i]-z)**2)));
  const u=Math.cos(th),v=Math.sin(th);
  const along=X.map((a,i)=>(a-x)*u+(Z[i]-z)*v);
  const lo=Math.min(...along),hi=Math.max(...along),mid=(lo+hi)/2;
  return [x+mid*u,z+mid*v,u,v,hi-lo,0,pp];
}

function line([kind,a]){
  const pts=[],D=[];
  let x=0,z=0;
  for(let i=0;i<a.length;i+=3){
    x+=a[i];z+=a[i+1];pts.push([x/10,z/10]);
    D.push(i?D.at(-1)+Math.hypot(a[i],a[i+1])/10:0);
  }
  return {pts,D,kind};
}
const runs=t.filter(a=>a[0]===0).map(line);
const islands=p.map(island).filter(([a,b])=>Math.hypot(a-x,b-z)<220);

export function checkPlatforms({world,coll,heightAt,e,ray}){
  assert.equal(islands.length,2,'Pohang islands');
  const signs=boardSites(islands,e.x,e.z,{x,z});
  assert.equal(signs.length,2);
  const berths=islands.map(island=>runs.filter(r=>{
    const point=onRun(r,island[0],island[1]);
    const gap=gapTo(island,point);
    return point.d<=12&&gap> -1&&gap<=BESIDE;
  }).length);
  assert.ok(berths.every(n=>n>0),name+' berths '+berths);
  let nearest=Infinity,edge=Infinity;
  for(const u of bridge.posts)for(const v of [-3.4,3.4]){
    const [a,b]=world(...Q(u,v));
    for(const mark of signs)assert.ok(Math.hypot(mark.x-a,mark.z-b)>5);
    for(const mast of m)assert.ok(Math.hypot(mast[0]-a,mast[1]-b)>1.5);
    const clear=Math.min(...runs.map(r=>onRun(r,a,b).d));
    nearest=Math.min(nearest,clear);
    assert.ok(clear>3.6,'bridge support in a train lane: '+clear);
    if(u===bridge.posts.at(-1)){
      const [x,z,tx,tz,,,pp]=islands.reduce((p,q)=>{
        const d=([x,z,u,v])=>Math.abs((a-x)*v-(b-z)*u);
        return d(p)<d(q)?p:q;
      });
      const [lo,hi]=crossCut(pp,x,z,tx,tz,(a-x)*tx+(b-z)*tz);
      const side=(b-z)*tx-(a-x)*tz;
      edge=Math.min(edge,side-lo,hi-side);
      assert.ok(edge>2.2,'outside the platform');
    }
  }
  // Sweep the built span and the concrete pier caps. Include the raised
  // ballast (railways.js, KR_LIFT) and both shoulders of the embankment,
  // not just the ground on the centreline.
  let gap=Infinity, crossings=0;
  const [ox,oz]=world(...Q(0,0)),[tx,tz]=world(...Q(1,0));
  const lateral=([a,b])=>(b-oz)*(tx-ox)-(a-ox)*(tz-oz);
  const length=([a,b])=>(a-ox)*(tx-ox)+(b-oz)*(tz-oz);
  for(const {pts} of runs){
    let spans=false;
    for(let i=1;i<pts.length;i++){
      const P=pts[i-1],R=pts[i];
      if(Math.min(lateral(P),lateral(R))>6||Math.max(lateral(P),lateral(R))< -6)continue;
      if(Math.min(length(P),length(R))>56||Math.max(length(P),length(R))<0)continue;
      const dx=R[0]-P[0],dz=R[1]-P[1],l=Math.hypot(dx,dz);
      if(!l)continue;
      for(let j=0;j<=20;j++){
        const a=P[0]+j*dx/20,b=P[1]+j*dz/20;
        if(Math.abs(lateral([a,b]))>5.33||length([a,b])<0||length([a,b])>54.8)continue;
        spans=true;
        const ground=Math.max(...[-2.3,0,2.3].map(v=>heightAt(a+v*dz/l,b-v*dx/l)));
        const h=ground-e.y;
        for(const far of [true,false]){
          const d=ray(a-e.x,h+.1,b-e.z,0,1,0,far);
          assert.ok(Number.isFinite(d),'missing deck '+[a,b,far]);
          gap=Math.min(gap,d+.1-.25-6.6);
        }
        for(const v of [-1.75,0,1.75]){
          const p={x:a+v*dz/l,z:b-v*dx/l};
          assert.ok(!coll.push(p,.14,ground+3.9),'building through a train');
        }
      }
    }
    if(spans)crossings++;
  }
  assert.equal(crossings,5);
  assert.ok(gap>.4,'wire envelope '+gap);
  console.log('Pohang bridge: centreline, platform edge, wire margin, berths',
    nearest.toFixed(2),edge.toFixed(2),gap.toFixed(2),berths);
}

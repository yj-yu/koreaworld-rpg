// Sample both outside A2 lane centres on a transverse section.
// Their midpoint is the pavement axis. On an asymmetric approach
// the B2 501 is off this axis. The lateral margins are estimates.
import assert from 'node:assert/strict';
import {simplifyStroke} from '../../public/traffic-ext/guide-curves.js';
const {abs,round,hypot}=Math;
const dm=v=>round(v*10)/10;

// A quarter turn keeps the lateral sign and the direction of traffic.
const rotate=points=>points.map(([x,z,h])=>[-z,x,h]);

function across(path,z) {
  for(let i=1;i<path.length;i++) {
    const [x,a,y]=path[i-1],[X,b,Y]=path[i];
    if((z-a)*(z-b)>0 || a===b)continue;
    const f=(z-a)/(b-a);
    return [x+f*(X-x),y+f*(Y-y),Math.sign(b-a)];
  }
}

export function sideStreet(hd) {
  const paths=new Map();
  function lane(n,z,direction,east=false) {
    const id=typeof n==='number'?'A2239I032'+String(n).padStart(3,'0'):n;
    const key=id+east;
    if(!paths.has(key)) {
      const {p,points}=hd.line(id);
      assert.equal(p.layer,'A2');
      assert.equal(p.updatedate,id.startsWith('A2241I028')?'20240103':'20240105');
      paths.set(key,east?rotate(points):points);
    }
    const hit=across(paths.get(key),z);
    assert.equal(hit?.[2],direction,'Lane '+n+' at '+z);
    return hit;
  }
  function centre(z,south,north,east=false) {
    const [a,h]=lane(south,z,1,east),[b,y]=lane(north,z,-1,east);
    assert.ok(b-a>=5 && b-a<(east?13.6:11) && abs(h-y)<.9,'Outside lanes at '+z);
    return east?[z,dm(-(a+b)/2)]:[dm((a+b)/2),z];
  }
  const sample=(S,N,zs,east)=>zs.flatMap(z=>centre(z,S,N,east));
  const stop=hd.line('B2248H006592');
  assert.equal(stop.p.kind,'530');
  const south=dm(stop.points[0][0]);
  const north=centre(-430.5,72,2)[0];
  const x=centre(-559.2,73,3)[0],X=centre(-566.5,73,3)[0];
  // Seoul police headquarters. The four kerb tangents have to meet
  // before the first bend, even where the stop bars are staggered.
  // At the shorter diagonal keep the east-west lane groups on the
  // same axis as the through movement between the two outside lanes.
  const node=centre(-840.6,34,42);
  const west=[-514.5,-854.9,...sample(20,24,[-503,-499,-492,-485],true),...node];
  const top=[...node,...sample('A2241I028002','A2241I028003',
    [-867,-878,-896,-921,-940,-956,-968,-980,-993,-1001.8,-1008]),-469.4,-1022.7];
  const east=[...node,...sample(27,38,[-448,-437,-425],true),-402.6,-839.9,
    -379,-839.6,-340,-840.6,-311,-842.3];
  // East of the next junction, two building faces occupy the
  // northern lane. Leave space for a 1.8 m sidewalk. Interpolate
  // its offset from the outside lane pair at the same easting.
  const offsets=[-394,-384,-379,-368,-350,-340,-336,-326].map(x=>{
    const [,z]=centre(x,51,53,true);
    let i=east.length-8;
    while(east[i+2]<x)i+=2;
    const d=east[i+1]+(east[i+3]-east[i+1])*(x-east[i])/(east[i+2]-east[i])-z;
    assert.ok(d>0 && d<3.2,'Road offset at '+x);
    return [x,d];
  });
  const fitEast=paths=>paths.map(([style,...xy])=>[style,...xy.map((z,i)=>{
    if(!(i%2) || xy[i-1]<-400)return z;
    const x=xy[i-1],j=offsets.findIndex(([a])=>x<=a);
    const [a,d]=offsets[Math.max(0,j<0?offsets.length-1:j-1)];
    const [b,e]=offsets[j<0?offsets.length-1:j];
    return round((z+(b===a?d:d+(e-d)*(x-a)/(b-a)))*100)/100;
  })]);
  return {north,south,x,X,west,top,east,fitEast,
    approach:[...sample(72,2,[-430.5,-437,-444,-452,-459,-464]),
      ...sample(75,2,[-468,-475,-492,-510,-528,-545]),x,-559.2],
    street:[X,-566.5,...sample(73,3,[-580]),
      ...sample(98,4,[-586,-605,-622]),...sample(94,83,[-626]),
      // Estimate the transition at the western 515 kerb. A2 015 is
      // already turning into the entrance at this section.
      -469.2,-642,
      ...sample(14,96,[-648,-655,-663,-671,-679]),
      ...sample(99,96,[-682,-694,-710]),...sample(13,5,[-720,-730,-742]),
      ...sample(9,7,[-749,-757,-765,-780,-790,-805,-817]),...node]};
}

// Independent B2 lane edges on an undivided approach. Each arm has
// one pavement centre but the yellow marking can taper across it as a
// turn pocket opens. Preserve the measured order, including the gaps
// between approaches. A series shares an end and one paint pattern.
export function lanePaths(hd,groups,profile) {
  const read=id=>hd.line(typeof id==='number'?'B2239I032'+String(id).padStart(3,'0'):id);
  const paths=[];
  for(const ids of groups) {
    const line=[];
    let type,previous;
    for(const id of ids) {
      const {p,points}=read(id);
      assert.equal(p.layer,'B2');
      assert.ok(p.kind==='501' ? p.type==='111' : p.kind==='502' ?
        profile?.opening && p.type==='212' :
        profile?.kerb && (p.kind==='515' || p.kind==='531') ? p.type==='111' && p.l_linkid && !p.r_linkid :
        profile?.divided && p.kind==='504' ? p.type==='311' || p.type==='312' :
        profile?.divided && p.kind==='531' ? p.type==='211' :
        p.kind==='505' ? p.type==='211' && p.l_linkid && p.r_linkid :
        (p.kind==='503' || p.kind==='506') && (p.type==='211' || p.type==='212'));
      if(profile)assert.equal(p.updatedate,profile.date);
      else assert.ok(/^(20240103|20240105|20240812)$/.test(p.updatedate));
      type??=Number(p.type);
      assert.equal(Number(p.type),type);
      // Take sections inside each link. A new turn lane can share a
      // node with its neighbour before the two traces separate.
      const east=abs(points[0][0]-points.at(-1)[0])>abs(points[0][1]-points.at(-1)[1]);
      // Use one cross-section for the entire approach. On a short
      // diagonal taper the dominant axis of the stripe can flip,
      // although the road and its direction have not changed.
      const frame=profile?.section || (east?rotate:q=>q);
      const stroke=frame(points);
      const start=stroke[0][1],span=stroke.at(-1)[1]-start;
      assert.ok(abs(span)>.5 && (p.r_linkid || p.l_linkid));
      for(const [id,side] of [[p.r_linkid,1],[p.l_linkid,-1]])if(id) {
        const link=hd.line(id);
        assert.equal(link.p.layer,'A2');
        // The 5 m end of the northbound 501 is recorded against a
        // turn in the next survey sheet, two days later.
        const seam=p.id==='B2241I028083' && id==='A2239I032037';
        assert.equal(link.p.updatedate,seam?'20240105':profile?.dateFor(id)??p.updatedate);
        const route=frame(link.points);
        for(const t of profile?.stations?.(p) || [.25,.5,.75]) {
          const z=start+t*span,[x,h,dir]=across(stroke,z);
          const [X,H,d]=across(route,z);
          const offset=side*dir*(x-X);
          assert.ok(dir===d && abs(h-H)<.5 && offset>.1 && offset<(profile?.laneLimit(link.p)??2.2),
            'B2 '+p.id+' separated from A2 '+id+' at '+z);
        }
      }
      for(const [i,point] of points.entries()) {
        const [x,z,y]=point;
        if(previous) {
          const d=hypot(x-previous[0],z-previous[1]);
          if(i===0) {
            assert.ok(hypot(d,y-previous[2])<.15,'disconnected B2 '+p.id);
            continue;
          }
          assert.ok(d<=25 && abs(y-previous[2])<.25+d*.22,'vertical break '+p.id);
          if(d<.05)continue;
        }
        previous=point;
        line.push(point);
      }
    }
    // Opposing links often record the same physical stripe, sometimes
    // split at different stations. Test the whole shorter trace, not
    // just its shared tip. A diverging double yellow must survive.
    const covered=type===111 && paths.some(([style,q])=>style===type &&
      line.every(([x,z,h])=>q.some(([a,b,y],i)=>{
        if(!i)return false;
        const [A,B,Y]=q[i-1],dx=A-a,dz=B-b;
        const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
        return hypot(x-a-t*dx,z-b-t*dz,h-y-t*(Y-y))<.06;
      })));
    if(!covered)paths.push([type,line]);
  }
  return paths.map(([type,line])=>[type,...line.flatMap(([x,z])=>[x,z])]);
}

// Clip each measured segment, including the cut point itself. An
// endpoint snapped to the nearest sample can leave metres unpainted.
export function trimStroke(station,[type,...pts],lo=-Infinity,hi=Infinity) {
  const {min,max}=Math,cm=x=>round(x*100)/100;
  const out=[];
  let s=0;
  function add(x,z) {
    const last=out.at(-1);
    if(last) {
      const d=hypot(last.x-x,last.z-z);
      if(d<.001)return;
      assert.ok(d<24.9);
      s+=d;
    }
    out.push({x,z,y:0,s});
  }
  for(let i=2;i<pts.length;i+=2) {
    const x=pts[i-2],z=pts[i-1],a=station([x,z]),b=station([pts[i],pts[i+1]]);
    if(max(a,b)<lo || min(a,b)>hi)continue;
    const at=f=>add(x+(pts[i]-x)*f,z+(pts[i+1]-z)*f);
    const p=(lo-a)/(b-a),q=(hi-a)/(b-a);
    at(a===b?0:max(0,min(p,q)));
    at(a===b?1:min(1,max(p,q)));
  }
  assert.ok(out.length>1);
  return [type,...simplifyStroke(out,18).flatMap(({x,z})=>[cm(x),cm(z)])];
}

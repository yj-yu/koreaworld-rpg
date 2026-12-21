// Sample both outside A2 lane centres on an east-west section.
// Their midpoint is the pavement axis. On an asymmetric approach
// the B2 501 is off this axis. The lateral margins are estimates.
import assert from 'node:assert/strict';
const {abs,round,hypot}=Math;
const dm=v=>round(v*10)/10;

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
  function lane(n,z,direction) {
    if(!paths.has(n)) {
      const {p,points}=hd.line('A2239I032'+String(n).padStart(3,'0'));
      assert.equal(p.layer,'A2');
      assert.equal(p.updatedate,'20240105');
      paths.set(n,points);
    }
    const hit=across(paths.get(n),z);
    assert.equal(hit?.[2],direction,'Lane '+n+' at '+z);
    return hit;
  }
  function centre(z,south,north) {
    const [a,h]=lane(south,z,1),[b,y]=lane(north,z,-1);
    assert.ok(b-a>=5 && b-a<11 && abs(h-y)<.9,'Outside lanes at '+z);
    return [dm((a+b)/2),z];
  }
  const sample=(S,N,zs)=>zs.flatMap(z=>centre(z,S,N));
  const stop=hd.line('B2248H006592');
  assert.equal(stop.p.kind,'530');
  const south=dm(stop.points[0][0]);
  const north=centre(-430.5,72,2)[0];
  const x=centre(-559.2,73,3)[0],X=centre(-566.5,73,3)[0];
  return {north,south,x,X,
    approach:[...sample(72,2,[-430.5,-437,-444,-452,-459,-464]),
      ...sample(75,2,[-468,-475,-492,-510,-528,-545]),x,-559.2],
    street:[X,-566.5,...sample(73,3,[-580]),
      ...sample(98,4,[-586,-605,-622]),...sample(94,83,[-626]),
      // Estimate the transition at the western 515 kerb. A2 015 is
      // already turning into the entrance at this section.
      -469.2,-642,
      ...sample(14,96,[-648,-655,-663,-671,-679]),
      ...sample(99,96,[-682,-694,-710]),...sample(13,5,[-720,-730,-742]),
      ...sample(9,7,[-749,-757,-765,-780,-790,-805,-817]),-465.3,-836.7]};
}

// Independent B2 lane edges on an undivided approach. Each arm has
// one pavement centre but the yellow marking can taper across it as a
// turn pocket opens. Preserve the measured order, including the gaps
// between approaches. A series shares an end and one paint pattern.
export function lanePaths(hd,groups) {
  const read=id=>hd.line(typeof id==='number'?'B2239I032'+String(id).padStart(3,'0'):id);
  const paths=[];
  for(const ids of groups) {
    const line=[];
    let type,previous;
    for(const id of ids) {
      const {p,points}=read(id);
      assert.equal(p.layer,'B2');
      assert.ok(p.kind==='501' ? p.type==='111' :
        (p.kind==='503' || p.kind==='506') && (p.type==='211' || p.type==='212'));
      assert.ok(/^(20240105|20240812)$/.test(p.updatedate));
      type??=Number(p.type);
      assert.equal(Number(p.type),type);
      // Take sections inside each link. A new turn lane can share a
      // node with its neighbour before the two traces separate.
      const start=points[0][1],span=points.at(-1)[1]-start;
      assert.ok(abs(span)>.5 && (p.r_linkid || p.l_linkid));
      for(const [id,side] of [[p.r_linkid,1],[p.l_linkid,-1]])if(id) {
        const link=hd.line(id);
        assert.equal(link.p.layer,'A2');
        assert.equal(link.p.updatedate,p.updatedate);
        for(const t of [.25,.5,.75]) {
          const z=start+t*span,[x,h,dir]=across(points,z);
          const [X,H,d]=across(link.points,z);
          const offset=side*dir*(x-X);
          assert.ok(dir===d && abs(h-H)<.5 && offset>.1 && offset<2.2,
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

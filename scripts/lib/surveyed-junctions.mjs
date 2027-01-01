import {laneChain} from './approach-links.mjs';
import {RFLAG_BRIDGE, RFLAG_ONEWAY, REGIONAL_VIADUCT} from '../../src/chunk-decode.js';

const {hypot,max,round}=Math;
const dm=x=>round(10*x)/10;
const high=RFLAG_BRIDGE|REGIONAL_VIADUCT;

// Both surveyed directions cross the main road on a single curved deck.
// Average corresponding stations along the shared section. Keep the
// one-way parts outside the shared section exactly on their own A2 lane.
function between(a,b) {
  const len=p=>p.reduce((v,[x,z],i)=>v+(i?hypot(x-p[i-1][0],z-p[i-1][1]):0),0);
  const A=len(a),B=len(b);
  function at(p,d) {
    for(let i=1;i<p.length;i++) {
      const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,L=hypot(dx,dz);
      if(d<=L)return [x+dx*d/L,z+dz*d/L];
      d-=L;
    }
    return p.at(-1);
  }
  const n=Math.ceil(max(A,B)/8),q=[];
  for(let i=0;i<=n;i++) {
    const [x,z]=at(a,A*i/n),[X,Z]=at(b,B*i/n);
    if(hypot(X-x,Z-z)>8)return;
    q.push([dm((x+X)/2),dm((z+Z)/2)]);
  }
  return q;
}

function find(tile,c,x,z,X,Z) {
  return tile?.roads.find(({c:k,pts:p})=>c===k && p[0]===x && p[1]===z && p.at(-2)===X && p.at(-1)===Z);
}
function station(road,z) {
  const p=road.pts;
  for(let i=2;i<p.length;i+=2) {
    if((p[i-1]-z)*(p[i+1]-z)>=0)continue;
    const f=(z-p[i-1])/(p[i+1]-p[i-1]);
    return [dm(p[i-2]+f*(p[i]-p[i-2])),z];
  }
}

// Yuseong IC. The road-name map omits the trumpet and the toll approach.
// A2 supplies the four directed ramp paths. Deck levels are checked against
// aerial imagery. Heights, paved widths and short terminal ties are estimates.
// Abort on changed endpoints, missing links or a second pass.
export function fitYuseong(tiles,survey) {
  const west=tiles.get('61,266'),core=tiles.get('62,266'),south=tiles.get('62,267');
  if(!survey || !west || !core || !south)return false;
  const main=find(core,0,31145.1,133505.3,31169.9,132981);
  const street=find(west,1,30795.7,133100.9,30806.4,133571.9);
  const out=south.roads.find(r=>!r.c && r.pts.at(-2)===31145.1 && r.pts.at(-1)===133505.3);
  if(!main || !street || !out || main.pts.length!==8 || street.pts.length!==4)return false;
  function track(x,z,X,Z,L) {
    const p=laneChain(survey,dm(31168+x),dm(133390+z),dm(31168+X),dm(133390+Z),L);
    if(p)return Array.from({length:p.length/2},(_,i)=>[p[2*i],p[2*i+1]]);
  }
  const exit=track(-58.7,291.2,-135,-2.8,573),north=track(-125.4,1.8,1.3,-34.8,570.2);
  const fromNorth=track(-17.9,-168.1,-111,-9.3,205.6),toSouth=track(-93.9,10.4,-49,184.9,198.7);
  if(exit?.length!==43 || north?.length!==48 || fromNorth?.length!==18 || toSouth?.length!==17)return false;
  const abut=station(main,133222),toll=station(street,133374.8);
  const split=station(out,133732),merge=station(out,133626);
  const across=between([[31057,133388],...north.slice(2,24)],exit.slice(18,-1).reverse());
  if(!across || !abut || !toll || !split || !merge)return false;
  const start=across[0],end=across.at(-1);
  const add=(tile,c,w10,fl,pts)=>tile.roads.push({c,w10,fl,pts:pts.flat()});
  // Hanbat-daero passes below the expressway. The toll road passes above
  // it. The two crossings must never share an at-grade traffic vertex.
  const terminal=main.pts.slice(-2);
  main.pts.splice(-2,2,...abut);
  add(core,0,main.w10,high,[abut,terminal]);
  street.pts.splice(2,0,...toll);
  for(const q of [split,merge]) {
    const p=out.pts;
    for(let i=3;i<p.length;i+=2)if(p[i]<q[1]){p.splice(i-1,0,...q);break;}
  }
  add(west,1,180,0,[toll,[30867,133378],[30935,133382],[30999,133385]]);
  add(core,1,120,0,[[30999,133385],start]);
  add(core,1,120,high,across);
  add(core,1,60,RFLAG_ONEWAY,[abut,...fromNorth.slice(2,-2),start]);
  add(core,1,60,RFLAG_ONEWAY,[start,...toSouth,merge]);
  add(south,1,60,RFLAG_ONEWAY,[split,...exit.slice(0,18),end]);
  add(core,1,60,RFLAG_ONEWAY,[end,...north.slice(24),[31162.7,133318]]);
  // Narrow service paths in the reservation are not interchange ramps.
  for(const r of [
    find(core,1,31074.9,133102,31069.9,133204.3),
    find(core,1,31148.3,133103.3,31078.7,133307.3),
    find(west,1,30798.7,133233.6,30985.5,133339.1),
  ])if(r?.w10===260){r.c=4;r.w10=45;}
  return true;
}

// At Gijang the two ramp tips share a node in the reference network.
// The A2 survey separates them by 38 m. Keep the longer reference routes
// but transfer their last approach to the two independently surveyed tips.
export function transferGijang(tiles,links) {
  const tile=tiles.get('393,523');
  const out=find(tile,1,196768.7,261779.8,196811.4,261760.3);
  const back=find(tile,1,196759.5,261497,196741.7,261807);
  const at=(r,i)=>r.c===1 && (r.fl&RFLAG_ONEWAY) && r.pts[i]===196738 && r.pts[i+1]===261806.2;
  const depart=links.find(r=>at(r,0)),arrive=links.find(r=>at(r,r.pts.length-2));
  if(!out || !back || !depart || !arrive)return false;
  const p=depart.pts,q=arrive.pts;
  const a=p.findIndex((x,i)=>!(i%2) && x>196821 && x<196830 && p[i+1]<261755);
  const b=q.findIndex((x,i)=>!(i%2) && x>196710 && x<196727 && q[i+1]<261470 && q[i+1]>261456);
  if(a<2 || b<2)return false;
  depart.pts=[...out.pts,...p.slice(a)];
  arrive.pts=[...q.slice(0,b+2),...back.pts];
  return true;
}

// Arko Arts Theater, Marronnier Park, Daehak-ro. Red brick, 1981, by Kim Swoo-geun.
// Sources: OpenStreetMap way 416291717 and the lot outline (plan), and one
// aerial photograph from the south-west. Heights, the three-sided hall, the
// fly tower turned by 45 degrees, windows and slots were measured in that
// photograph with a camera fitted to the map, good to about a metre.
// Estimates: the north and east sides, the doors behind the trees and the lit rooms. The posters are left out.
import { pack } from '../namsan-hotels.mjs';
import { HANGUL, brickwork } from './arko-art-center.mjs';
import { farBlock, fix } from './shared.mjs';

// Plan in world metres, less this corner. Corners clockwise: sides east, south, west, north.
const O=[2200,-1610], P=pts=>pts.map(([x,z])=>[x-O[0],z-O[1]]);
const rect=(w,n,e,s)=>P([[e,n],[e,s],[w,s],[w,n]]);
const BLOCK=rect(2194.7,-1618.5,2202.7,-1605.8), WEST=rect(2172,-1624.5,2176.2,-1615.9);
const EAST=rect(2229.5,-1634,2234.8,-1604.4), PORCH=rect(2225.5,-1612,2229.5,-1603.1);
const HALL=P([[2221.3,-1626],[2221.3,-1618],[2202.3,-1618],[2190.8,-1629.5],[2190.8,-1645.2],[2202.4,-1645.2]]);
const STAGE=P([[2232.5,-1636.3],[2221.2,-1625.7],[2201.2,-1646.9],[2212.5,-1657.5]]);
const LOW=P([[2229.6,-1633.6],[2229.6,-1609.8],[2202.7,-1609.8],[2194.7,-1610.8],[2191.1,-1610.8],[2191.1,-1614.2],[2187.6,-1614.2],[2187.6,-1618.1],[2184.1,-1618.1],
  [2184.1,-1621.4],[2176.2,-1621.4],[2172.1,-1624.5],[2172.1,-1640],[2169.8,-1640],[2169.8,-1645.4],[2202.6,-1645.4]]);

export function place(heightAt) {
  const x=2202,z=-1614,g=heightAt(x,z);
  return {
    id:'arko-theater',near:700,name:'아르코예술극장',english:'Arko Arts Theater',gu:'종로구',x,z,h:fix(36.4+31.4-g),r:50,
    base:fix(36.4-g),tile:'4_-4',world:([a,b])=>[a+O[0],b+O[1]],
    parcels:[{index:103,was:28.5,h:10,tint:[118,78,66],at:[2195.71,-1623.22],
      key:'33d1c31d2c516c3a3c26ed54cdbbccec70ab5662ef57b89f8d9a4789c0b1df2d',pts:[[2218,-1638],[2218,-1614],[2199,-1614],[2199,-1638]]}],
    pins:[{x:2198.7,z:-1605,h:17,name:'아르코예술극장',english:'Arko Arts Theater'}],
  };
}

export async function build(site) {
  const b=brickwork(site,[['panel',[118,126,116]]]), {B,uv,png,sides,skin,wall,foot,slots,flat,rim,mass,letters,put,box,detail,face}=b, {x,z}=site;
  const win=(c,y,Y,n,w=1.5,more={})=>({l:c-w/2,r:c+w/2,y,Y,name:'win'+(n&3),...more});
  const L=13.2;

  // Low building round the hall. South sides are measured from their east end.
  {
    const S=sides(LOW);
    const long=S[1], from=m=>2229.6-m;     // map easting to distance along the long south side
    const E=[2206,2209.6,2213.2,2216.8,2220.4,2223.9];
    wall(long,0,L,[...E.flatMap((m,i)=>[win(from(m),7.7,9.4,i,1.6),win(from(m),i===3?0:2.9,i===3?2.9:5.6,i+1,1.6,i===3?{name:'doors',sill:false,deep:.9}:{deep:.6})]),win(from(2203.6),7.7,9.4,2,.7)]); foot(long);
    for(const m of E)slots(long,from(m),11.5,3,2); slots(long,from(2203.6),11.5,1,2);
    // Three steps of the plan: a tall glass door and a deep window in each south side.
    for(const [i,n] of [[3,0],[5,1],[7,3]]){
      const s=S[i], m=s.length*.5;
      wall(s,0,L,[win(m,.45,3.4,n,1.6,{name:'doors',deep:.9,sill:false}),win(m,6.8,9.2,n,1.6,{deep:.9})]); foot(s);
      slots(s,m,11.2);
    }
    for(const i of [4,6,8]){wall(S[i],0,L);foot(S[i]);slots(S[i],S[i].length/2,11.2);}
    wall(S[9],0,L,[1.9,4.9].flatMap((c,i)=>[win(c,6.8,8.6,i),win(c,1.6,4,i+2)])); foot(S[9]); slots(S[9],3.4,9.6,5,2);
    // Unseen sides of the small hall.
    S.forEach((s,i)=>{if(i<10||i>14)return;const n=Math.floor(s.length/5),H=[];
      if(i===14)for(let q=0;q<5;q++){H.push(win(3+q*5,8.6,10.2,q),win(3+q*5,4.6,6.2,q+2));}
      else if(i===11)for(let q=0;q<n;q++)H.push(win(2.6+q*4.8,7.7,9.4,q),win(2.6+q*4.8,3.2,5,q+1));
      wall(s,0,L,H);foot(s);if(s.length>8)for(let q=0;q<n;q++)slots(s,5+q*4.8,11.2);});
    flat(LOW,L-.6,'deck'); rim(LOW,L,.6,[0,2,15]);
  }
  // The tall blank block at the corner of the square.
  {
    const S=sides(BLOCK), s=S[1], from=m=>2202.7-m;
    wall(s,0,15.3,[{l:.35,r:3.9,y:2.6,Y:4.7,name:'win2',deep:.9}]); foot(s);
    slots(s,2.2,7.9,5,2,.95);
    for(const i of [0,2]){wall(S[i],0,15.3);foot(S[i]);}
    wall(S[3],L-.6,15.3);
    flat(BLOCK,14.6,'deck'); rim(BLOCK,15.3,.7);
    // Planter under the window.
    const box1=rect(2198.6,-1605.8,2202.6,-1604.6); sides(box1).forEach((f,i)=>{if(i===3)return;skin(f,0,f.length,0,1.05);foot(f);}); flat(box1,.95,'hedge');
    // The place of the name is an estimate.
    letters(s,HANGUL,'아르코예술극장',from(2196.7),1.7,.031,.04,'white');
  }
  mass(WEST,16.1,{skip:[],holes:{1:[win(2.1,6.8,9.2,1,1.2,{deep:.9})]}});
  { const [,s,w]=sides(WEST); slots(s,2.1,13.4); slots(w,4.3,13.4); }

  // The hall: three blank sides with slots under the top.
  {
    const S=sides(HALL), H=21.3;
    S.forEach((s,i)=>{if(i<5)wall(s,L-.6,H);});
    for(const f of [.2,.51,.82])slots(S[1],S[1].length*(1-f),19.1,3,1,.75);
    for(const f of [.19,.5,.81])slots(S[2],S[2].length*(1-f),19.1,3,1,.75);
    for(const f of [.2,.5,.8])slots(S[3],S[3].length*f,19.1,3,1,.75);
    flat(HALL,H-.55,'green'); rim(HALL,H,.55,[5]);
  }
  // Fly tower, turned by 45 degrees.
  {
    const S=sides(STAGE), H=31.4, T=[0,20.7,0,0];
    S.forEach((s,i)=>{wall(s,T[i],H,i===3?[win(5,2.6,4.4,1),win(24,2.6,4.4,2),{l:12,r:16.4,y:1.8,Y:6,name:'louvre',deep:.4,sill:false}]:[]);if(!T[i])foot(s);
      if(i===1){wall(s,0,20.7,[],{l:s.length-3.2});foot(s,s.length-3.2);}
      const n=i%2?5:3;for(let q=0;q<n;q++)slots(s,s.length*(q+.75)/(n+.5),29.2,3,1,.8);});
    flat(STAGE,H-.6,'deck'); rim(STAGE,H,.6);
    // Caged ladder on the south-west face.
    detail(()=>{const s=S[1],m=s.length*.09;for(const a of [-.35,.35])box(s,m+a-.04,m+a+.04,B+20.7,B+H+1.1,.12,.2,'steel');
      for(let y=21.2;y<H+1;y+=.8)box(s,m-.35,m+.35,B+y,B+y+.05,.12,.17,'steel');
      for(let y=23;y<H+1;y+=1.6){box(s,m-.5,m+.5,B+y,B+y+.07,.75,.82,'steel');for(const a of [-.5,.45])box(s,m+a,m+a+.05,B+y,B+y+.07,0,.8,'steel');}});
  }
  // East end: two narrow masses, the front one lower.
  mass(EAST,17.4,{holes:{0:[4,9,14,19,24].flatMap((c,i)=>[win(c,9.4,11,i),win(c,5.4,7,i+2),win(c,1.6,3.2,i+1)]),1:[win(2.4,9.4,11,1,1.1)]}});
  { const [e,s]=sides(EAST); for(const c of [6.5,11.5,16.5,21.5])slots(e,c,14.6); slots(s,2.2,14.6); }
  mass(PORCH,15.8,{skip:[0]});
  { const [,s,w]=sides(PORCH); slots(s,2,13.4); slots(s,2,8.4,3,2); slots(w,4,13.4); }

  // Grey-green addition on the roof with dark sloping glass to the west.
  {
    const ring=rect(2182.6,-1641,2187.4,-1626.5), S=sides(ring);
    S.forEach((s,i)=>{if(i!==2)s.surface(0,s.length,B+L-.6,B+19,0,uv('panel'));});
    flat(ring,19,'steel');
    const w=S[2], D=-3.2;                  // the glass leans out over a lower room
    const n=4, l=w.length, G=sides(rect(2179,-1641,2182.6,-1626.5));
    for(let q=0;q<n;q++){const a=l*q/n,c=l*(q+1)/n;face([w.p(a,B+16,-D),w.p(a,B+18.9,0),w.p(c,B+18.9,0),w.p(c,B+16,-D)],uv('win0'));}
    G.forEach((s,i)=>{if(i===0)return;if(i===2)for(let q=0;q<n;q++)put(s,l*q/n,l*(q+1)/n,B+L-.6,B+16,-.4,'win'+q%4);else s.surface(0,s.length-(i===1?.4:0),B+L-.6,B+16,0,uv('panel'));});
    for(const m of [0,l]){const p=[w.p(m,B+16,0),w.p(m,B+18.9,0),w.p(m,B+16,-D)];for(const q of [p,[p[0],p[2],p[1]]])face(q,uv('panel').slice(0,3));}
  }
  // Raised terrace in front of the steps of the plan, with its low brick wall.
  {
    const edge=P([[2194.6,-1607.3],[2191.6,-1607.2],[2188.8,-1608.4],[2186.6,-1610.6],[2185,-1613.4],[2184.2,-1616.6],[2184.2,-1618.05]]);
    const floorRing=[...edge,...P([[2187.6,-1618.05],[2187.6,-1614.2],[2191.1,-1614.2],[2191.1,-1610.8],[2194.6,-1610.8]])];
    flat(floorRing,.45,'step');
    edge.slice(1).forEach((q,i)=>{const p=edge[i], s=sides([p,q])[0], t=sides([q,p])[0], l=s.length;
      if(i===3){for(let k=0;k<3;k++){const y=.45-k*.15;s.surface(0,l,B+(k===2?-4:y-.15),B+y,k*.34,uv('step'));if(k)s.cap(0,l,B+y,(k-1)*.34,k*.34,uv('step'));}
        for(const m of [0,l]){s.end(m,B-4,B+.45,0,.68,uv('header'));s.end(m,B-4,B+.45,.68,0,uv('header'));}
        return;}
      skin(s,0,l,0,1.35); foot(s); s.cap(0,l,B+1.35,-.24,0,uv('cope')); skin(t,0,l,.45,1.35,.24);
      for(const m of [0,l])s.end(m,B+.45,B+1.35,m?-.24:0,m?0:-.24,uv('header'));
    });
  }

  const asset=await pack(b,png), local=pts=>pts.map(p=>site.world(p).map((v,i)=>v-[x,z][i]));
  const body=(ring,h,low=-4)=>({pts:local(ring),low:B+low,h:B+h});
  const coll=[body(BLOCK,15.3),body(WEST,16.1),body(HALL,21.3),body(STAGE,31.4),body(EAST,17.4),body(PORCH,15.8),
    body(rect(2202.7,-1626,2229.6,-1609.8),L),body(rect(2172.1,-1645.4,2191,-1621.4),L),body(rect(2184.1,-1630,2194.7,-1618.1),L),body(rect(2187.6,-1618.2,2194.7,-1614.2),L),body(rect(2191.1,-1614.3,2194.7,-1610.8),L),
    body(rect(2198.6,-1605.8,2202.6,-1604.6),1)];
  const red=0x7a5144, far=[farBlock(local(rect(2184,-1640,2229.5,-1610)),L,red),farBlock(local(rect(2172,-1645,2186,-1619)),L,red),farBlock(local(BLOCK),15.3,red),
    farBlock(local(P([[2214,-1629.8],[2202.3,-1618],[2190.8,-1629.5],[2202.5,-1641.3]])),21.3,red),farBlock(local(STAGE),31.4,red),farBlock(local(EAST),17.4,red)];
  return {asset,coll,far};
}

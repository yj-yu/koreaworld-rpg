// Buk-Seoul Museum of Art in Junggye-dong, 2013.
// Sources:
// - One photograph of the forecourt and the south front (Wikimedia Commons,
//   "Buk_Seoul_Museum_of_Art.JPG"), only looked at. Its camera was solved against
//   the map: it stands 36 m south of the origin, 1.6 m above the paving, and looks
//   4 degrees east of north. Widths and heights of all that it shows were then
//   measured on the planes of the plan, to about 0.3 m near and 0.6 m far away.
// - OpenStreetMap: the outline (relation 7757855), the entrance between its two parts.
// - The two lots of the register: how deep the louvred box and the hall reach.
// Estimates, not seen: every side but the south one (the same louvres go on, plain),
// the east slope of the hill with its stair, the north slope and stair, the green
// wall beyond the cafe, the roof garden, the western terrace and the lit rooms.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,abs,min,max,hypot,round}=Math;
// Origin: a node of the elevation grid. Heights count from the floor of the entrance.
const O=[7840,-8230];
const TERR=6.1, SILL=10.85, TOP=17.3, DECK=10.6, GATE=11.5, HALL=17.4, ANNEX=13.4;
// Rings are clockwise on the map: east, south.
const BASE=[[-20.2,-43.5],[-16.4,-3.6],[-37,-1.9],[-40,-7.2],[-43.4,-27.2],[-43,-42.4],[-32.1,-50.1]];
const BOX=[[-20.2,-42],[-18.7,-3.9],[-34.9,-2.6],[-36.4,-41]];
// The storey of glass under the box stands back on three sides.
const GLASS=[[-20,-41.1],[-18.6,-5],[-34.1,-3.75],[-35.5,-40.1]];
const along=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
// The hall on the hill lies turned: u goes east along its front, w goes north.
const K=[-2.9,-23.6], hall=(u,w)=>[K[0]+.952*u-.351*w,K[1]-.305*u-.936*w];
const UPPER=[hall(15.5,0),hall(0,0),hall(0,33.8),hall(15.5,33.8)], LOWER=[hall(21.6,0),hall(15.5,0),hall(15.5,33.8),hall(21.6,33.8)];
// Points of the hill: east, south, height.
const A=[-6.4,-7.7,10.5],M1=[-3.8,1.7,7.2],p10=[-2.3,7,4.6],p1=[12.1,16,.8],p2=[20,16.5,1.2],p3=[27.8,-4.1,3.2],p4=[28.6,-19.5,4],p5=[24,-30.6,4.9],p6=[19.9,-29.1,5.3];
const S0=[0,-8,10.2],S1=[11,-2,8.2],s0=[-5.6,-14.5,DECK],s1=[2,-14.5,12],s2=[13,-14.5,12],s3=[28.3,-14.5,3.8],n0=[-5.1,-17,DECK],n1=[2,-17,12],n2=[13,-17,12],n3=[28.4,-17,3.9];
const F0=[...K,12],F1=[...UPPER[0],11.4],F2=[...LOWER[0],6.4];
const G=[-17.6,-7], t1=[-19.9,-36.9,DECK],t2=[...hall(0,14.2),DECK],t3=[t2[0]-4.2,t2[1],DECK],b3=[...hall(0,33.8),3],b4=[b3[0]-4.2,b3[1],3],gn=[-20.2,-43.5,6];
const HILL=[[A,s0,s1],[A,s1,S0],[A,S0,M1],[M1,S0,S1],[S0,s1,S1],[s1,s2,S1],[s2,s3,p3],[s2,p3,S1],[S1,p3,p2],[S1,p2,p1],[S1,p1,p10],[S1,p10,M1],
  [n0,F0,n1],[n1,F0,F1],[n1,F1,n2],[n2,F1,F2],[n2,F2,p6],[n2,p6,n3],[n3,p6,p5],[n3,p5,p4],[t1,t3,b4],[t1,b4,gn]];
// Ramp with its steel side, landing, stair to the terrace, and the bank in front.
const T0=[-13.85,13.6],L0=[-32.6,5.9],L1=[-29,7.35],V0=[-33.4,4.9],V1=[-30.2,4.6],L2=[-28,4.95],T1=[-12.85,11.2],U0=[-36.7,.5],U1=[-33.9,.6],LAND=3.8;
const toe=[-13.9,13.8,-.62],k2=[-16.1,17.2,-.12],k1=[-23.3,17.9,-.12],r1=[-20.3,10.95,.58],r2=[-26.8,8.3,1.55],r3=[-32.6,5.95,2.24],l0=[-32.6,5.95,3.85],
  e1=[-30.6,15.9,-.62],e2=[-36,13,1.1],w2=[-39.4,5,2.4],w3=[-40,-7.2,2.6],v0=[...V0,3.85],u0=[...U0,6.1],c1=[-37,-1.9,6.1];
const BANK=[[r1,k1,k2],[toe,r1,k2],[r1,r2,k1],[r2,e1,k1],[r2,r3,e1],[r3,e2,e1],[l0,w2,e2],[l0,v0,w2],[v0,u0,w2],[u0,w3,w2],[u0,c1,w3]];
const paving=z=>z<4?.06:.06-.042*(z-4);

export function place(heightAt) {
  const [x,z]=O, at=pts=>pts.map(([a,b])=>[fix(a+x),fix(b+z)]);
  return {
    id:'buk-seoul-museum',name:'서울시립 북서울미술관',english:'Buk-Seoul Museum of Art',gu:'노원구',x,z,h:20.2,r:58,
    tile:'15_-17',
    // Bumps of the elevation grid in the forecourt, which falls gently to the south.
    levels:[[7820,-8240,24.6,24.4],[7830,-8240,25,24.4],[7810,-8230,26.8,24.4],[7820,-8230,24.2,24.4],[7830,-8230,23.5,24.4],[7810,-8220,26.7,24.6],[7820,-8220,25.4,24.3],[7830,-8220,25.7,24.3],[7840,-8220,22.8,24.3],
      [7810,-8210,26.6,24.1],[7820,-8210,26.1,23.9],[7830,-8210,25.1,23.9],[7840,-8210,25.7,23.9],[7850,-8210,23,24],[7860,-8210,24.3,24.8],[7850,-8220,23.9,24.4],[7860,-8230,28.1,26.4],[7870,-8220,29,26.8],
      [7820,-8200,26.3,24.2],[7830,-8200,25.6,23.8],[7840,-8200,25.1,23.8],[7850,-8200,22.4,23.8],[7860,-8200,23.2,23.8],[7820,-8190,26.4,24.8],[7830,-8190,25.5,24.1],[7840,-8190,25.1,24.1]],
    parcels:[
      {index:36,was:14.9,h:9,tint:[176,180,176],at:[7845.33,-8264.61],key:'91a99c8e6172ccc7c040fb86e6f6a4d81658ef3211df9a8f40924a8114ad8124',pts:at([hall(13,3),hall(2.5,3),hall(2.5,26),hall(13,26)])},
      {index:43,was:12,h:7,tint:[176,180,176],at:[7813.25,-8253.4],key:'b32465d09e3466f3f3fcc3220a65ca835519063f0baf9ebe375ca24ac15baf14',pts:at([[-22.5,-14],[-32,-14],[-33.5,-34],[-24,-34]])},
    ],
    // A lot in front of the entrance, where the photograph shows open paving, and a double inside the box.
    hidden:[{index:42,key:'a9242392656510ae9c733629e0ac9f9cf25e6731aa530dbb132dd3aef1aec926'},{index:64,key:'7a22e714127c3df65b78b95670b3da7eafbb70be15123fa997086c62f99431da'}],
    pins:[{x:fix(x-12),z:fix(z-6),h:18,name:'서울시립 북서울미술관',english:'Buk-Seoul Museum of Art'}],
  };
}

const glyphs={
  서:'41 17/41 77/d0 db/94 d4',울:'50 70 81 82 73 53 42 41 50/05 c5/65 67/18 a8 aa 1a 1c ac',시:'41 17/41 77/c0 cb',
  립:'11 71 73 13 16 76/b0 b6/37 3b bb b7/39 b9',북:'21 25 a5 a1/23 a3/07 c7/67 68/29 a9 ac',미:'11 71 7a 1a 11/c0 cb',
  술:'61 25/61 a5/06 c6/66 68/28 a8 aa 2a 2c ac',관:'11 71 74/43 46/06 86/b0 b8/b4 d4/28 2b bb',
};
const latin={
  B:[11,'11 71 82 84 75 86 89 7a 1a 11/15 75'],U:[11,'11 18 2a 7a 88 81'],K:[11,'11 1a/91 15/45 9a'],S:[11,'81 21 12 14 25 75 86 89 7a 1a'],E:[10,'91 11 1a 9a/15 75'],O:[11,'21 71 82 89 7a 2a 19 12 21'],L:[10,'11 1a 9a'],
  M:[13,'1a 11 56 91 9a'],F:[10,'1a 11 91/15 75'],A:[11,'1a 51 9a/27 77'],R:[11,'1a 11 71 82 84 75 15/55 9a'],T:[11,'11 91/51 5a'],
};

export async function build(site) {
  const plain=[['fin',[174,179,176],[20,20,19]],['edge',[158,163,160],[8,8,8]],['mark',[84,90,90],[6,6,7]],['gap',[116,120,117],[6,6,7]],['blade',[178,181,177],[9,9,9]],['ceil',[118,121,116],[40,37,30]],['stone',[172,164,143],[7,7,6]],
    ['under',[136,133,120],[116,100,72]],['steel',[156,160,161]],['rustdk',[60,34,26]],['step',[150,148,140]],['riser',[112,110,103]],['kerb',[150,150,143]],['white',[204,205,204],[24,24,24]],['black',[50,53,53],[5,5,5]],['name',[200,204,207],[196,198,196]],
    ['ink2',[70,72,74]],['tuft',[158,138,88]],['tuft2',[118,108,66]],['pane',[118,134,134],[8,9,11]],['sash',[146,154,149],[11,12,13]]];
  const k=kit(site,plain,.62,512);
  const {cell,uv,png,strip,face,detail,put}=k, [X,Z]=O;
  const W=([a,b,h])=>[a+X,h,b+Z], S=(p,q)=>strip([p[0]+X,p[1]+Z],[q[0]+X,q[1]+Z]);
  const grain=(c,i,j,a=.05)=>c.map(v=>v*(1-a/2+a*hash(i,j)));

  // Fritted glass behind the louvres of the box, eight bays by three rows of panes.
  cell('frit',0,0,132,150,(u,v,i,j)=>{
    const bay=floor(i/16), y=v*6.45, seam=abs(y-1.75)<.05||abs(y-4.85)<.05, tone=.965+.05*hash(bay,y<1.75?1:y<4.85?2:3)-(y<1.75||y>4.85?.035:0);
    return pair(seam?[98,104,102]:grain([148,156,151].map(c=>c*tone*(i%2^j%2?.975:1.02)),i,j,.03),seam?[4,4,5]:[11,12,13]);
  });
  // Glazed storey under the box, 13.2 by 4.75 m: blinds, and a recess with two doors.
  cell('store',136,0,264,96,(u,v,i,j)=>{
    const x=u*13.2, y=v*4.75, b=x*13/13.2, bay=floor(b), door=bay===5||bay===6, line=abs(b-round(b))<.045;
    if(y<.12||y>4.62)return pair([70,76,76],[10,10,10]);
    if(door&&y<1.1)return pair([30,36,38],[34,30,22]);
    if(line||abs(y-1.1)<.05||door&&abs(b-6)<.07)return pair([48,58,62],[8,9,10]);
    const blind=![0,5,6,12].includes(bay)&&y>1.1;
    let day=blind?mix([140,156,154],[122,138,137],v):mix([56,70,75],[44,58,63],v);
    if(y<1.1)day=[40,50,53];
    if(door&&y>2&&y<2.5)day=[96,108,108];
    const lit=bay<5;
    return pair(grain(day,i,j,.03),lit?(blind?mix([196,184,152],[166,152,120],v):mix([150,136,104],[92,80,60],v)):blind?[22,25,27]:[11,13,16]);
  });
  // Tall glass of the entrance, 10.5 by 7.4 m, with the houses across the park in it.
  cell('tall',0,154,212,150,(u,v,i,j)=>{
    const x=u*10.5,y=v*7.4, bar=abs(x/1.05-round(x/1.05))<.04||abs(y/2.47-round(y/2.47))<.016;
    if(bar)return pair([58,72,74],[9,10,10]);
    const skyline=2.1+.5*hash(floor(x/1.7),3), low=4.7-.25*hash(floor(x*1.4),8);
    let day=mix([126,144,143],[112,130,129],v);
    if(y>skyline&&y<low)day=mix([52,64,66],[44,55,55],hash(floor(x*2.2),floor(y*2.4)));
    if(y>=low)day=mix([104,120,116],[136,148,141],(y-low)/2.7);
    if(y>6.5&&x>4.2&&x<8.1)day=[62,72,72];
    let night=mix([188,172,136],[226,206,162],v); if(y>2.2&&y<2.7||y>6.5&&x>4.2&&x<8.1)night=[116,102,78];
    return pair(grain(day,i,j,.03),night);
  });
  cell('doors',216,154,184,52,(u,v,i,j)=>{ // 10.5 by 2.9 m
    const b=u*8, line=abs(b-round(b))<.03;
    if(line||j<3)return pair([98,106,108],[14,14,13]);
    if(b%1>.8&&b%1<.86&&v>.4&&v<.75)return pair([184,188,188],[230,220,196]);
    return pair(mix([46,56,58],[66,72,70],v),mix([224,204,160],[138,120,88],v));
  });
  // Cream stone in upright slabs of uneven width, 5.2 by 3.1 m.
  cell('cream',216,210,184,94,(u,v,i,j)=>{
    const n=floor(i/6), t=hash(n,31), warm=t>.62, joint=i%6===0||j===0;
    const c=warm?[178,169,144]:mix([165,159,142],[175,169,152],hash(n,5));
    return pair(grain(c.map(q=>q*(joint?.86:1)),i,j,.05),[6,6,5]);
  });
  // Planted wall, 9 by 7.4 m: brown moss with dark square patches and some green.
  cell('moss',0,308,184,150,(u,v,i,j)=>{
    // Smooth noise makes the patches run together.
    const soft=(q,n,X=i,Y=j)=>{const x=X/q,y=Y/q,a=floor(x),b=floor(y),f=x-a,g=y-b,h=(m,o)=>hash(a+m+n*17,b+o+n*5);return (h(0,0)*(1-f)+h(1,0)*f)*(1-g)+(h(0,1)*(1-f)+h(1,1)*f)*g;};
    let c=mix([82,60,36],[122,86,50],.6*soft(9,1)+.4*hash(i>>1,j>>2));
    c=mix(c,[86,86,46],min(1,max(0,soft(34,2)-.55)*3.2)*(.5+.5*hash(i>>1,j>>1)));
    if(soft(32,3,floor(i/8)*8,floor(j/8)*8)+.35*soft(12,4,floor(i/8)*8,floor(j/8)*8)>.83)c=mix([44,39,28],[56,48,33],hash(i,j>>1));
    return pair(grain(c,i,j,.22),[4,4,3]);
  });
  cell('grass',188,308,140,140,(u,v,i,j)=>{ // 9 m
    const g=.55*hash(i,j)+.25*hash(i>>1,j>>2)+.2*hash(i>>3,j>>3), dry=hash((i>>2)+9,(j>>3)+5);
    return pair(mix(mix([74,76,44],[100,97,60],g),[130,114,76],dry>.62?.5*g:.15),[5,6,4]);
  });
  cell('rust',332,308,92,60,(u,v,i,j)=>pair(grain(mix([92,50,36],[76,41,30],.5*hash(i>>2,j>>4)+.5*hash(i>>4,j>>2)).map(c=>c*(i===0?.8:1)),i,j,.1),[5,3,3])); // 4.8 by 3 m
  cell('court',404,0,104,104,(u,v,i,j)=>{ // 6 m, small grey slabs
    const row=j>>2, c=(i+(row%2)*5)>>3, t=hash(c,row);
    return pair([142,143,140].map(q=>q*(.93+.09*t+.03*hash(i,j))*(j%4<1?.94:1)),[8,8,8]);
  });
  cell('deck',404,108,100,100,(u,v,i,j)=>pair(grain([152,149,141].map(c=>c*(i%16<1||j%32<1?.86:.95+.05*hash(i>>4,(j>>5)+(i>>4)*7))),i,j,.03),[8,8,7])); // 3.6 m
  cell('gravel',404,212,84,84,(u,v,i,j)=>pair([136,136,131].map(c=>c*(.88+.16*hash(i,j)+.05*hash(i>>3,j>>3))),[3,3,4]));
  cell('rubble',332,372,92,60,(u,v,i,j)=>{const r=j>>3,c=(i+(r%3)*5)>>4;return pair(grain(mix([112,102,78],[138,128,100],hash(c,r)).map(q=>q*(j%8<1||(i+(r%3)*5)%16<1?.7:1)),i,j,.1),[4,4,3]);});
  cell('window',428,308,76,44,(u,v,i,j)=>{const b=i<3||j<3||i>68||j>36||abs(i-36)<1;return pair(b?[72,74,72]:mix([46,54,58],[34,40,43],v),b?[9,9,9]:mix([214,190,140],[140,116,80],v));});
  cell('straw',188,452,136,42,(u,v,i,j)=>pair(mix([112,94,56],[186,164,112],.5*hash(i,j>>2)+.3*hash(i>>2,j>>2)+.2*hash(i>>4,j>>3)),[6,6,4]));
  cell('mulch',470,356,40,60,(u,v,i,j)=>pair(mix([64,54,38],[98,86,58],.6*hash(i,j)+.4*hash(i>>2,j>>2)),[4,4,3]));
  cell('vent',428,356,40,60,(u,v,i,j)=>pair(j%5<2?[128,128,122]:[54,55,52],[4,4,4]));

  // Emit a polygon so that it faces along dir.
  const cross=(a,b,c)=>[0,1,2].map(i=>{const [p,q]=[(i+1)%3,(i+2)%3];return (b[p]-a[p])*(c[q]-a[q])-(b[q]-a[q])*(c[p]-a[p]);});
  const emit=(pts,t,dir)=>{
    for(let i=1;i<pts.length-1;i++){
      const f=[pts[0],pts[i],pts[i+1]], r=[t[0],t[i],t[i+1]], n=cross(...f), l=hypot(...n);
      if(l<.0015||[[0,1],[1,2],[2,0]].some(([a,b])=>hypot(...f[a].map((v,m)=>v-f[b][m]))<.02))continue;
      n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]>0?face(f,r):face(f.reverse(),r.reverse());
    }
  };
  const flat4=(pts,c,dir)=>{
    const n=cross(pts[0],pts[1],pts[2]), t=uv(c);
    n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]>0?face(pts,t):face([...pts].reverse(),t);
  };
  // Keep the part of a plane polygon with a*x+b*y<=c.
  const cut=(poly,a,b,c)=>{
    const out=[];
    poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],d=a*p[0]+b*p[1]-c,e=a*q[0]+b*q[1]-c;
      if(d<=1e-6)out.push(p); if(d<-1e-6&&e>1e-6||d>1e-6&&e<-1e-6){const t=d/(d-e);out.push(p.map((v,m)=>v+(q[m]-v)*t));}});
    return out;
  };
  const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2;
  // Cover a convex polygon with a drawing of w by h metres.
  const tiles=(poly,w,h,fn)=>{
    if(poly.length<3)return;
    const [x0,x1]=[min,max].map(f=>f(...poly.map(p=>p[0]))),[y0,y1]=[min,max].map(f=>f(...poly.map(p=>p[1])));
    for(let i=floor(x0/w+1e-4);i*w<x1-.02;i++)for(let j=floor(y0/h+1e-4);j*h<y1-.02;j++){
      let p=cut(poly,-1,0,-i*w);p=cut(p,1,0,(i+1)*w);p=cut(p,0,-1,-j*h);p=cut(p,0,1,(j+1)*h);
      if(p.length>2&&abs(area(p))>.004)fn(p,i,j);
    }
  };
  const SIZE={frit:[5,6.45],store:[13.2,4.75],cream:[5.2,3.1],moss:[9,7.4],grass:[9,9],rust:[4.8,3],court:[6,6],deck:[3.6,3.6],gravel:[5,5],rubble:[3,2],window:[3.1,1.55],straw:[4.6,1.5],mulch:[2.4,3.6]};
  const poly=(side,pts,d,name,y0=0)=>{ // on a wall: [metres along, height]
    const [w,h]=SIZE[name], out=side.p(0,0,1).map((v,i)=>v-side.p(0,0,0)[i]);
    tiles(pts.map(([s,y])=>[s,y-y0]),w,h,(p,i,j)=>{
      const [o,,r]=uv(name);
      emit(p.map(([s,y])=>side.p(s,y+y0,d)),p.map(([s,y])=>[r[0]+(o[0]-r[0])*(s/w-i),o[1]+(r[1]-o[1])*(y/h-j)]),out);
    });
  };
  const lay=(pts,name)=>{ // on the ground: [east, south, height]
    const [w,h]=SIZE[name], [o,,r]=uv(name);
    tiles(pts,w,h,(p,i,j)=>emit(p.map(W),p.map(([a,b])=>[o[0]+(r[0]-o[0])*(a/w-i),r[1]+(o[1]-r[1])*(b/h-j)]),[0,1,0]));
  };
  // Wall with convex openings: {pts, d, name}.
  const wall=(side,outline,holes=[],name='cream')=>{
    let parts=[outline];
    for(const {pts} of holes){
      const ring=area(pts)>0?pts:[...pts].reverse(), next=[];
      for(let part of parts){
        for(let i=0;i<ring.length&&part.length>2;i++){
          const [p,q]=[ring[i],ring[(i+1)%ring.length]], a=q[1]-p[1], b=p[0]-q[0], c=a*p[0]+b*p[1]; // inside: a*s+b*y<=c
          const rest=cut(part,-a,-b,-c); if(rest.length>2&&abs(area(rest))>.01)next.push(rest);
          part=cut(part,a,b,c);
        }
      }
      parts=next;
    }
    for(const p of parts)poly(side,p,0,name);
    holes.forEach(({pts,d=.7,name='store',y0=0})=>{
      poly(side,pts,-d,name,y0);
      const mid=[0,1].map(i=>pts.reduce((s,p)=>s+p[i],0)/pts.length), M=side.p(...mid);
      pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length], c=side.p((p[0]+q[0])/2,(p[1]+q[1])/2);
        flat4([side.p(...p,0),side.p(...p,-d),side.p(...q,-d),side.p(...q,0)],abs(p[1]-q[1])<.01&&p[1]>mid[1]?'under':'stone',M.map((v,n)=>v-c[n]));});
    });
  };
  const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
  // Outdoor stair between two edges, from low to high.
  const stair=(l0,r0,l1,r1,n)=>{
    const rise=(l1[2]-l0[2])/n, up=[l1[0]-l0[0],0,l1[1]-l0[1]];
    for(let i=0;i<n;i++){
      const [a,b,c,d]=[lerp(l0,l1,i/n),lerp(r0,r1,i/n),lerp(l0,l1,(i+1)/n),lerp(r0,r1,(i+1)/n)], y=l0[2]+rise*i, Y=y+rise;
      const at=(p,h)=>W([p[0],p[1],h]);
      flat4([at(a,y),at(a,Y),at(b,Y),at(b,y)],'riser',up.map(v=>-v));
      flat4([at(a,Y),at(c,Y),at(d,Y),at(b,Y)],'step',[0,1,0]);
    }
  };
  const rail=(p,q)=>detail(()=>{ // handrail beside a stair, 0.95 m
    const s=S(p,q), L=s.length, n=round(L/2.2), y=t=>p[2]+(q[2]-p[2])*t;
    for(let i=0;i<=n;i++){const m=max(.05,min(L-.05,L*i/n));s.extrusion(m-.025,m+.025,y(m/L),y(m/L)+.95,-.03,.03,uv('steel'));}
    for(const h of [.5,.95])for(const [d,g] of [[.03,1],[-.03,-1]])flat4([s.p(0,y(0)+h-.05,d),s.p(0,y(0)+h,d),s.p(L,y(1)+h,d),s.p(L,y(1)+h-.05,d)],'steel',s.p(0,0,g).map((v,i)=>v-s.p(0,0)[i]));
  });

  // Bars of a railing between two points [east, south, foot], h metres high.
  const fence=(p,q,rows=[1],step=2.2,w=.017)=>detail(()=>{
    const s=S(p,q), L=s.length, n=max(1,round(L/step)), h=max(...rows), y=t=>p[2]+(q[2]-p[2])*t, c=uv('steel');
    for(let i=0;i<=n;i++){const m=max(w,min(L-w,L*i/n));const a=y(m/L),b=a+h;s.surface(m-w,m+w,a,b,w,c);s.end(m-w,a,b,-w,w,c);s.end(m+w,a,b,w,-w,c);}
    for(const r of rows)for(const [d,g] of [[w,1],[-w,-1]])flat4([s.p(0,y(0)+r-.036,d),s.p(0,y(0)+r,d),s.p(L,y(1)+r,d),s.p(L,y(1)+r-.036,d)],'steel',s.p(0,0,g).map((v,i)=>v-s.p(0,0)[i]));
  });
  // Wall t thick from p to q with its own drawing outside; its top follows a slope.
  const slab=(p,q,yp,yq,low,t,name,trim)=>{
    const s=S(p,q), L=s.length, dir=g=>s.p(0,0,g).map((v,i)=>v-s.p(0,0)[i]), lie=s.p(1,0).map((v,i)=>v-s.p(0,0)[i]);
    poly(s,[[0,low],[L,low],[L,yq],[0,yp]],0,name);
    flat4([s.p(0,yp),s.p(L,yq),s.p(L,yq,-t),s.p(0,yp,-t)],trim,[0,1,0]);
    const b=min(1.6,yp-low,yq-low);
    flat4([s.p(0,yp-b,-t),s.p(0,yp,-t),s.p(L,yq,-t),s.p(L,yq-b,-t)],trim,dir(-1));
    for(const [e,y,g] of [[0,yp,-1],[L,yq,1]])flat4([s.p(e,low),s.p(e,y),s.p(e,y,-t),s.p(e,low,-t)],trim,lie.map(v=>v*g));
  };
  const letters=(side,text,l,y,size,d,ink,weight,xs=1)=>{ // xs: narrower letters, l: metres from the left as seen
    let u=0;
    for(const c of text){
      const [step,lines]=latin[c]??[15.4,glyphs[c]];
      if(c===' '){u+=7;continue;}
      for(const line of lines.split('/'))for(const f of signStrips(line,weight))face(f.map(([a,h])=>side.p(side.length-l-(u+a)*size*xs,y+(11+h)*size,d)),uv(ink));
      u+=step-(xs<1&&!latin[c]?1:0);
    }
    return u*size*xs;
  };
  const NAME='서울시립 북서울미술관';
  // Upright louvres in front of a wall.
  const blades=(side,y,Y,pitch,w,D,c,from=0)=>{
    const n=round((side.length-2*from)/pitch), step=(side.length-2*from)/n, col=uv(c);
    for(let i=0;i<=n;i++){const m=from+i*step,l=m-w/2,r=m+w/2;
      side.surface(l,r,y,Y,D,col); side.end(l,y,Y,0,D,col); side.end(r,y,Y,D,0,col); if(D<.2)side.cap(l,r,Y,0,D,col);}
  };
  // Move every side of a ring inwards.
  const inner=(ring,d)=>ring.map((p,i)=>{
    const m=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],l=hypot(x,y);return [x/l,y/l,a[0]-y/l*d,a[1]+x/l*d];};
    const [ax,ay,px,py]=m(ring.at(i-1),p),[bx,by,qx,qy]=m(p,ring[(i+1)%ring.length]),t=((qx-px)*by-(qy-py)*bx)/(ax*by-ay*bx);
    return [px+ax*t,py+ay*t];
  });
  const sides=ring=>ring.map((p,i)=>S(p,ring[(i+1)%ring.length]));
  const roof=(ring,y,name,rim)=>{ // roof .3 m below its edge
    sides(ring).forEach(s=>s.cap(0,s.length,y,-.35,0,uv(rim)));
    const r=inner(ring,.35); sides(r).forEach(s=>{const b=s.length;flat4([s.p(0,y-.3),s.p(0,y),s.p(b,y),s.p(b,y-.3)],rim,s.p(0,0,-1).map((v,i)=>v-s.p(0,0)[i]));});
    for(let i=1;i<r.length-1;i++)lay([r[0],r[i],r[i+1]].map(p=>[...p,y-.3]),name);
  };

  // Hill, path and the three outdoor stairs.
  for(const f of HILL)lay(f,'grass');
  lay([s0,n0,n1,s1],'deck'); lay([s1,n1,n2,s2],'deck');
  stair(s3,n3,s2,n2,50); stair(b4,b3,t3,t2,46);
  slab(s2,s1,12.5,12.5,11.6,.22,'cream','stone'); slab(s1,s0,12.5,11.05,10.3,.22,'cream','stone');
  fence([13,-14.6,12.5],[2,-14.6,12.5],[.35,.7,1.05]); fence([2,-14.6,12.5],[-5.6,-14.6,11.05],[.35,.7,1.05]);
  fence([...s3],[...s2],[.5,.95]); fence(n2,n3,[.5,.95]); fence(b4,t3,[.5,.95]);
  for(const [p,q] of [[p2,p1],[p3,p2],[p4,p3],[p5,p4],[p6,p5],[F2,p6]])slab(p,q,p[2]+.14,q[2]+.14,-2.5,.3,'cream','kerb');
  poly(S(n0,F0),[[0,9],[0,DECK],[S(n0,F0).length,12],[S(n0,F0).length,9]],0,'cream');
  // Skylight flush with the slope beside the green wall.
  {
    const [P,Q,R]=[A,S0,M1], d=(Q[0]-P[0])*(R[1]-P[1])-(R[0]-P[0])*(Q[1]-P[1]);
    const h=(x,z)=>P[2]+((x-P[0])*(R[1]-P[1])-(R[0]-P[0])*(z-P[1]))/d*(Q[2]-P[2])+((Q[0]-P[0])*(z-P[1])-(x-P[0])*(Q[1]-P[1]))/d*(R[2]-P[2]);
    const out=[[-5.7,-7.4],[-3.4,-7.55],[-.4,-7.6],[-3.7,-1.2]], c=[-3.3,-5.9], shrink=(p,t)=>along(p,c,t);
    const at=(p,o)=>W([...p,h(...p)+o]);
    out.forEach((p,i)=>{const q=out[(i+1)%4], o=[(p[0]+q[0])/2-c[0],0,(p[1]+q[1])/2-c[1]];
      flat4([at(p,-.1),at(p,.22),at(q,.22),at(q,-.1)],'white',o); flat4([at(p,.22),at(q,.22),at(shrink(q,.14),.22),at(shrink(p,.14),.22)],'white',[0,1,0]);});
    flat4(out.map(p=>at(shrink(p,.14),.19)),'pane',[0,1,0]);
  }
  // Paving.
  const pave=pts=>lay(pts.map(p=>[...p,paving(p[1])]),'court');
  pave([[-34,-1.5],G,[-6.4,-7.7],[-3.15,4],[-30,4]]); pave([[-30,4],[-3.15,4],[-2.3,7],[-2.3,22],[-32,22]]); pave([[-2.3,7],[12.1,16],[12.1,22],[-2.3,22]]);

  // Green wall over cream stone, with the window of the cafe.
  {
    const s=S(p10,A), L=s.length, B=2.85, m=hypot(M1[0]-p10[0],M1[1]-p10[1]);
    wall(s,[[0,-1.5],[L,-1.5],[L,B],[0,B]],[{pts:[[.8,.5],[3.9,.5],[3.9,2.05],[.8,2.05]],d:.35,name:'window',y0:.5},{pts:[[5,.68],[7.6,.68],[7.6,2],[5,2]],d:.3,name:'window',y0:.68}]);
    s.extrusion(4.2,8.8,2.2,2.27,0,.75,uv('steel')); s.extrusion(.8,3.9,.4,.5,0,.18,uv('gap'));
    for(const [p,q,l,r,yp,yq] of [[p10,M1,0,m,4.7,7.3],[M1,A,m,L,7.3,10.6]]){
      const e=S(p,q);
      poly(e,[[0,B],[e.length,B],[e.length,yq],[0,yp]],-.12,'moss');
      flat4([e.p(0,yp-.16,0),e.p(0,yp,0),e.p(e.length,yq,0),e.p(e.length,yq-.16,0)],'edge',e.p(0,0,1).map((v,i)=>v-e.p(0,0)[i]));
      flat4([e.p(0,yp,0),e.p(e.length,yq,0),e.p(e.length,yq,-.4),e.p(0,yp,-.4)],'edge',[0,1,0]);
      flat4([e.p(0,yp-.16,0),e.p(0,yp-.16,-.12),e.p(e.length,yq-.16,-.12),e.p(e.length,yq-.16,0)],'gap',[0,-1,0]);
    }
    s.cap(0,L,B,-.12,0,uv('stone'));
    flat4([s.p(L-.75,B,.02),s.p(L-.12,7.6,.02),s.p(L-.02,7.6,.02),s.p(L-.02,B,.02)],'vent',s.p(0,0,1).map((v,i)=>v-s.p(0,0)[i]));
    const t=S(p1,p10), l=t.length;
    poly(t,[[0,-1.5],[l,-1.5],[l,B],[l*.5,B],[0,.9]],0,'cream'); poly(t,[[l*.5,B],[l,B],[l,4.7]],-.1,'moss');
    flat4([t.p(0,.9),t.p(l,4.7),t.p(l,4.7,-.4),t.p(0,.9,-.4)],'edge',[0,1,0]); flat4([t.p(l/2,2.66),t.p(l/2,2.82),t.p(l,4.7),t.p(l,4.54)],'edge',t.p(0,0,1).map((v,i)=>v-t.p(0,0)[i]));
  }

  // Louvred box over the glazed storey.
  {
    const s=sides(BOX), y0=SILL, H=TOP-SILL;
    s.forEach((e,i)=>{
      const L=e.length;
      poly(e,[[0,y0],[L,y0],[L,TOP],[0,TOP]],0,'frit',y0);
      blades(e,y0-.06,TOP+.12,.625,.055,.17,'fin',.32);
      for(const [l,r] of [[0,.1],[L-.1,L]])e.surface(l,r,y0,TOP,.02,uv('fin'));
      if(i)e.cap(0,L,y0,0,-1.9,uv('ceil'));
    });
    roof(BOX,TOP,'gravel','fin');
    const R=inner(BOX,1.1).map(p=>[...p,TOP-.3]);
    R.forEach((p,i)=>fence(p,R[(i+1)%4],[.7,1.05],2.9));
    // Front: three slim windows and the name.
    const f=s[1], L=f.length, step=(L-.64)/round((L-.64)/.625), bay=x=>.32+round((x-.32)/step)*step;
    for(const x of [4,7.9,11.9]){const l=bay(x)+.03,r=l+step-.06;
      f.surface(l,r,12.95,14.65,.02,uv('mark')); f.surface(l+.06,r-.06,13.01,14.59,.035,uv('sash'));}
    f.extrusion(L-6.75,L-1.05,15.62,16.2,.19,.26,uv('mark'));
    for(const y of [16.4,16.7])f.extrusion(L-6.75,L-1.05,y,y+.05,.19,.24,uv('mark'));
    letters(f,NAME,1.14,16.165,.051,.29,'mark',.98,.74); letters(f,NAME,1.1,16.2,.051,.32,'name',.96,.74);
    letters(f,'BUK SEOUL MUSEUM OF ART',1.1,15.73,.0335,.32,'name',.96,.73);
    // Glass set back under it.
    const g=GLASS;
    for(const i of [1,2,3]){const e=S(g[i],g[(i+1)%4]);
      if(i===1)put(e,0,e.length,TERR,SILL,0,'store'); else poly(e,[[0,TERR],[e.length,TERR],[e.length,SILL],[0,SILL]],0,'store',TERR);}
    const e=S(g[0],g[1]),l=e.length; poly(e,[[l-3.2,TERR],[l,TERR],[l,SILL],[l-3.2,SILL]],0,'store',TERR);
  }
  // Stone base with the terrace on it.
  {
    const s=sides(BASE);
    s.forEach((e,i)=>{
      const L=e.length, low=i>1?-1:-3;
      if(i===0){poly(e,[[0,1],[8,1],[8,SILL],[0,SILL]],0,'cream');poly(e,[[L-6,low],[L,low],[L,TERR],[L-6,TERR]],0,'cream');e.cap(L-6,L,TERR,-.3,0,uv('stone'));return;}
      poly(e,[[0,low],[L,low],[L,TERR],[0,TERR]],0,'cream');
    });
    for(let i=1;i<BASE.length-1;i++)lay([BASE[0],BASE[i],BASE[i+1]].map(p=>[...p,TERR]),'deck');
    const r=inner(BASE,.12).map(p=>[...p,TERR]);
    fence([-16.55,-3.75,TERR],[-33.6,-2.35,TERR],[.12,.55,1],1.35);
    for(let i=2;i<6;i++)fence(r[i],r[(i+1)%7],[.5,1],2.6);
    fence(r[6],[-20.4,-43.5,TERR],[.5,1],2.6);
  }

  // Ramp with weathering steel, landing and stair.
  {
    const st=[[T0,-.3],[[-16.52,12.48],.54],[[-20.18,10.98],1.6],[[-26.78,8.26],3.27],[L1,3.72],[L0,3.95]];
    for(let i=0;i<st.length-1;i++)slab(st[i][0],st[i+1][0],st[i][1]+.04,st[i+1][1]+.04,-1.2,.12,'rust','rustdk');
    slab(L2,T1,LAND+.05,-.3,-1.2,.12,'rust','rustdk');
    lay([[...T0,-.4],[...L1,LAND],[...L2,LAND],[...T1,-.4]],'deck');
    lay([[...L1,LAND],[...L0,LAND],[...V0,LAND],[...V1,LAND]],'deck'); lay([[...L1,LAND],[...V1,LAND],[...L2,LAND]],'deck');
    slab(V1,L2,LAND+.05,LAND+.05,-1.2,.12,'rust','rustdk');
    stair([...V0,LAND],[...V1,LAND],[...U0,TERR],[...U1,TERR],15);
    const c=[-33.6,-2.2]; lay([[...U0,TERR],[-37,-1.9,TERR],[...c,TERR],[...U1,TERR]],'deck');
    slab(U1,V1,TERR+.12,LAND+.12,-1.2,.14,'cream','white'); slab(c,U1,TERR+.12,TERR+.12,-1.2,.14,'cream','white');
    slab(L0,V0,3.95,3.95,1,.1,'rust','rustdk'); slab(V0,U0,3.95,TERR+.12,1,.1,'rust','rustdk'); slab(U0,[-37,-1.9],TERR+.12,TERR+.12,1,.1,'rust','rustdk');
    const rows=[.3,.5,.7,.92], o=(p,q)=>[along(p,q,.04)[0],along(p,q,.04)[1]];
    fence([...o(T0,T1),-.35],[...o(L1,L2),3.76],rows,2); fence([...o(L1,L2),3.76],[...o(L0,V0),3.95],rows,1.8);
    fence([...o(T1,T0),-.35],[...o(L2,L1),3.8],rows,2); fence([...o(L0,V1),3.95],[...o(U0,U1),6.2],rows,1.8);
    fence([...o(V1,V0),3.9],[...o(U1,U0),6.2],rows,1.8); fence([-33.7,.6,6.1],[-33.4,-2.2,6.1],rows,1.4);
  }
  // Bank with reeds, granite kerb, bare flag poles, white post and name stone.
  for(const f of BANK)lay(f,'grass');
  const over=(f,name)=>lay(f.map(([a,b,h])=>[a,b,h+.05]),name);
  const low=[e1,k1,along(k1,r2,.5),along(e1,r2,.5)]; over([low[0],low[1],low[2]],'straw'); over([low[0],low[2],low[3]],'straw');
  over([e1,along(e1,r3,.36),along(e1,e2,.8)],'straw');
  over([k1,k2,along(k2,r1,.6)],'mulch'); over([k1,along(k2,r1,.6),along(k1,r1,.6)],'mulch');
  { const s=S(r3,e2),L=s.length; emit([s.p(0,2.24),s.p(0,3.9),s.p(L,1.1)],uv('rubble').slice(0,3),s.p(0,0,1).map((v,i)=>v-s.p(0,0)[i])); }
  {
    const a=[-16.75,17.4],b=[-23.35,18.15],s=S(a,b),L=s.length;
    s.extrusion(0,L,-1.4,-.1,-.42,0,uv('kerb'));
    for(const m of [.55,3.3,5.95]){
      s.extrusion(m-.055,m+.055,-.1,5.6,-.75,-.64,uv('steel')); s.extrusion(m-.04,m+.04,5.6,13.3,-.735,-.655,uv('steel')); s.extrusion(m-.075,m+.075,5.5,5.75,-.77,-.62,uv('steel'));
      for(const g of [-1,1])s.extrusion(m+g*.125-.05,m+g*.125+.05,-.1,.82,-.77,-.62,uv('steel'));
    }
    const w=S([-15.75,16.4],[-15.93,16.42]); w.extrusion(0,w.length,-.9,1.5,-.12,0,uv('white'));
    const n=S([-24.7,19.06],[-28.15,18.62]),M=n.length;
    n.extrusion(-.1,M+.1,-1,-.56,-.55,.1,uv('white')); n.extrusion(.1,M-.12,-.56,.98,-.4,-.25,uv('black'));
    const q=[[.28,-.56],[M-.06,-.56],[M-.06,.68],[1.18,.62]], T=uv('white');
    flat4(q.map(([l,y])=>n.p(l,y,.02)),'white',n.p(0,0,1).map((v,i)=>v-n.p(0,0)[i]));
    flat4(q.map(([l,y])=>n.p(l,y,-.12)),'white',n.p(0,0,-1).map((v,i)=>v-n.p(0,0)[i]));
    q.forEach((p,i)=>{const r=q[(i+1)%4],e=[(p[0]+r[0])/2-M*.55,(p[1]+r[1])/2],m=n.p(0,0);flat4([n.p(...p,.02),n.p(...r,.02),n.p(...r,-.12),n.p(...p,-.12)],'white',n.p(e[0],e[1]-.05).map((v,i)=>v-m[i]));});
    letters(n,NAME,.2,.4,.0135,.035,'ink2',.85,.74); 
    letters(n,'BUK SEOUL MUSEUM OF ART',.18,.74,.0125,-.23,'name',.95,.68);
  }
  detail(()=>{ // clumps of dry reeds at the foot of the bank, a few on the hill
    [...BANK,...HILL].forEach((f,g)=>{
      const near=g<6, size=abs(area(f)), n=near?round(size*5.5):g<BANK.length?round(size*.08):round(size*.03);
      for(let i=0;i<n;i++){
        let u=hash(i+3,g*17+1),v=hash(i+5,g*13+7); if(u+v>1){u=1-u;v=1-v;}
        if(u<.05||v<.05||u+v>.95)continue;
        const c=f[0].map((w,m)=>w+(f[1][m]-w)*u+(f[2][m]-w)*v), t=hash(i,g+50)*6;
        if(near&&(c[2]>.62||c[0]>-23))continue;
        for(let j=0;j<(near?7:5);j++){
          const a=t+j*.9, h=.2+.32*hash(i+j*7,g), lean=.14+.32*hash(j,i), r=.014+.012*hash(g+j,i), o=[c[0]+.1*Math.cos(a),c[1]+.1*Math.sin(a)];
          const q=[-1,1].map(m=>[o[0]-m*r*Math.sin(a),o[1]+m*r*Math.cos(a),c[2]-.06]), tip=[o[0]+lean*Math.cos(a),o[1]+lean*Math.sin(a),c[2]+h], m=j%2?1:-1;
          emit([W(q[0]),W(q[1]),W(tip)],uv(hash(i+j,g+9)>.3?'tuft':'tuft2').slice(0,3),[m*Math.cos(a),0,m*Math.sin(a)]);
        }
      }
    });
  });

  // Entrance hall in its frame of pale stone; the ceiling slants down to the glass.
  {
    const s=S(A,G), L=s.length, D=2.3, J=.38, T=GATE, lip=T-.36, glass=10.5, out=s.p(0,0,1).map((v,i)=>v-s.p(0,0)[i]), lie=s.p(1,0).map((v,i)=>v-s.p(0,0)[i]);
    put(s,J,L-J,3.1,glass,-D,'tall'); put(s,J,L-J,.06,3.1,-D,'doors');
    poly(s,[[0,-1],[J,-1],[J,T],[0,T]],0,'cream'); poly(s,[[L-J,-1],[L,-1],[L,T],[L-J,T]],0,'cream'); s.surface(J,L-J,lip,T,0,uv('stone'));
    for(let i=0;i<8;i++){const a=J+(L-2*J)*i/8,b=J+(L-2*J)*(i+1)/8-.03;flat4([s.p(a,lip,0),s.p(b,lip,0),s.p(b,glass,-D),s.p(a,glass,-D)],'under',[0,-1,0]);}
    flat4([s.p(J,lip+.01,0),s.p(L-J,lip+.01,0),s.p(L-J,glass+.01,-D),s.p(J,glass+.01,-D)],'gap',[0,-1,0]);
    for(const [e,g] of [[J,1],[L-J,-1]])flat4([s.p(e,0,-D),s.p(e,glass,-D),s.p(e,lip,0),s.p(e,0,0)],'stone',lie.map(v=>v*g));
    for(const [e,g] of [[0,-1],[L,1]])flat4([s.p(e,-1,-2.6),s.p(e,T,-2.6),s.p(e,T,0),s.p(e,-1,0)],'stone',lie.map(v=>v*g));
    s.cap(0,L,T,-2.6,0,uv('stone')); flat4([s.p(0,DECK-.1,-2.6),s.p(0,T,-2.6),s.p(L,T,-2.6),s.p(L,DECK-.1,-2.6)],'stone',out.map(v=>-v));
    lay([[...A.slice(0,2),.07],[...G,.07],[-17.6,-10,.07],[-6.6,-10.6,.07]],'court');
    s.extrusion(J,L-1.2,2.95,3.12,-D,-.15,uv('white'),uv('white'),uv('ceil'));
    letters(s,NAME,5.1,3.2,.024,-.3,'name',.9,.8);
    for(const l of [3.2,7.6])s.extrusion(l-.06,l+.06,.06,2.95,-D,-D+.1,uv('steel'));
  }
  // Roof garden between the box and the hall.
  {
    const g=[-18.8,-8.2,DECK],a=[-6.5,-9.2,DECK]; 
    for(const f of [[t1,g,a],[t1,a,s0],[t1,s0,n0],[t1,n0,[...K,DECK]],[t1,[...K,DECK],t2]])lay(f,'deck');
    const bed=[[-9.6,-13],[-16.6,-12.4],[-17.2,-31],[-11.6,-31]];
    sides(bed).forEach(e=>{e.surface(0,e.length,DECK-.05,DECK+.4,0,uv('kerb'));}); lay(bed.map(p=>[...p,DECK+.4]),'grass');
    fence([t1[0]+.2,t1[1]+.2,DECK],[t3[0],t3[1]+.2,DECK],[.5,1]);
  }
  // Louvred hall on the hill, its lower eastern part and the stair head.
  {
    const foot=[10.4,DECK-.3,0,ANNEX-.4];
    sides(UPPER).forEach((e,i)=>{
      const L=e.length, y=foot[i]; e.surface(0,L,y,HALL-.05,0,uv('gap')); blades(e,y,HALL,.5,.15,.26,'blade',.07);
    });
    roof(UPPER,HALL,'gravel','blade');
    sides(LOWER).forEach((e,i)=>{if(i===1)return;const L=e.length,y=[4,0,0,0][i];e.surface(0,L,y,ANNEX-.05,0,uv('gap'));blades(e,y,ANNEX,.5,.15,.26,'blade',.07);});
    roof(LOWER,ANNEX,'gravel','blade');
    for(const [ring,y] of [[UPPER,HALL],[LOWER,ANNEX]]){const r=inner(ring,.5).map(p=>[...p,y-.3]);r.forEach((p,i)=>fence(p,r[(i+1)%4],[.75,1.15],2.4));}
    const h=[hall(10.6,3.5),hall(6.2,3.5),hall(6.2,8),hall(10.6,8)];
    sides(h).forEach(e=>{e.surface(0,e.length,HALL-.35,20.2,0,uv('stone'));}); lay(h.map(p=>[...p,20.2]),'gravel');
  }

  const asset=await pack(k,png), coll=[], xz=p=>[p[0],p[1]];
  // Slopes are single planes that fall from their first edge.
  const plane=pts=>{
    const [A,B,C]=pts, d=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);
    const gx=((B[2]-A[2])*(C[1]-A[1])-(C[2]-A[2])*(B[1]-A[1]))/d, gz=((B[0]-A[0])*(C[2]-A[2])-(C[0]-A[0])*(B[2]-A[2]))/d, g=hypot(gx,gz);
    const hi=max(...pts.map(p=>p[2]))-max(.012,min(.08,g*.12)), H=p=>A[2]+gx*(p[0]-A[0])+gz*(p[1]-A[1]);
    // Cut the tip off so that a level edge exists, then begin with it.
    let r=cut(pts.map(p=>[p[0],p[1]]),gx,gz,hi-A[2]+gx*A[0]+gz*A[1]);
    r=r.filter((p,i)=>hypot(p[0]-r[(i+1)%r.length][0],p[1]-r[(i+1)%r.length][1])>.008);
    const i=r.findIndex((p,n)=>abs(H(p)-hi)<.004&&abs(H(r[(n+1)%r.length])-hi)<.004);
    if(i<0)throw new Error('no level edge');
    const low=min(...r.map(H)); coll.push({pts:[...r.slice(i),...r.slice(0,i)],low:-4,h:fix(hi+.01),fall:[fix(hi-low),fix((hi-low)/g)]});
  };
  for(const f of [...HILL,...BANK])plane(f);
  for(const [a,b,c,d] of [[s0,n0,n1,s1],[s3,n3,n2,s2],[b4,b3,t2,t3],[[...T0,-.4],[...T1,-.4],[...L2,LAND],[...L1,LAND]],[[...V0,LAND],[...V1,LAND],[...U1,TERR],[...U0,TERR]]]){plane([a,b,c]);plane([a,c,d]);}
  const prism=(pts,low,h)=>coll.push({pts:(area(pts)>0?pts:[...pts].reverse()).map(xz).map(p=>p.map(fix)),low,h:fix(h)});
  prism([[1.9,-14.3],[1.9,-17.25],[13.1,-17.25],[13.1,-14.3]],-4,12);
  prism([[F0[0]-.3,F0[1]-.25],[F0[0]+.45,F0[1]+.1],[n1[0]+.35,n1[1]+.2],[n1[0]-.45,n1[1]]],-4,11.9); // level crease of the hill
  prism([L1,L0,V0,V1],-4,LAND); prism([L1,V1,L2],-4,LAND); prism([U0,[-37,-1.9],[-33.6,-2.2],U1],-4,TERR);
  prism(BASE,-4,TERR); prism(GLASS,TERR-.5,SILL+.5); prism(BOX,SILL,TOP-.3);
  prism([[-17.6,-9.4],[-6.6,-10.1],s0,n0,K,t2,t1],-4,DECK); prism([G,A,[-6.6,-10.3],[-17.6,-9.7]],10.5,GATE);
  for(const e of [A,G])prism([[e[0]-.2,e[1]],[e[0]+.2,e[1]],[e[0]+.2,e[1]-2.4],[e[0]-.2,e[1]-2.4]],-4,GATE);
  prism(UPPER,-4,HALL-.3); prism(LOWER,-4,ANNEX-.3); prism([hall(10.6,3.5),hall(6.2,3.5),hall(6.2,8),hall(10.6,8)],HALL-1,20.2);
  prism([[-16.75,17.4],[-23.35,18.15],[-23.3,17.7],[-16.75,16.95]],-4,-.1); prism([[-24.6,19.15],[-28.2,18.7],[-28.1,18.1],[-24.6,18.55]],-4,.9);
  for(const [a,b,h] of [S1,S0])prism([[a-.4,b-.4],[a+.4,b-.4],[a+.4,b+.4],[a-.4,b+.4]],-4,h-.1);
  const wall0=0xa3a8a4, green=0x6c7450, stone=0xa39e8d;
  const far=[farBlock(UPPER,HALL,wall0),farBlock(LOWER,ANNEX,wall0),farBlock(BOX,TOP,wall0),farBlock([[-16.4,-3.6],[-37,-1.9],[-41,-41],[-22,-43]],TERR,stone),farBlock([[-6,-8],[-18,-7.2],[-20,-37],[-8,-38]],DECK,stone),farBlock([[16,-13],[4,-13],[4,4],[16,4]],7,green)];
  return {asset,coll,far};
}

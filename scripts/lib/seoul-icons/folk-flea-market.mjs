// Seoul Folk Flea Market in Sinseol-dong, opened in April 2008.
// Sources:
// - Two photographs of the street front (Wikimedia Commons, "KOCIS Korea
//   SeoulFolkFleaMarket 14" and "Korea SeoulFolkFleaMarket 13"), only looked at.
//   Both cameras were solved together on the column line of the map (about 10
//   pixels of 1400), which gave the heights of panel, truss, eaves and roof.
// - The survey outline of the game and OpenStreetMap way 416556412, which follow
//   the roof edge: every bay of the street front is one side of it.
// - Press notes of 2008: three steel frames under membranes, laid out like the
//   character for a stream (three bent strokes), two storeys, 7,941 m2.
// Bays read from photographs and outline: the west roof has seven bays and a turned
// one at the mast, the middle roof five bays east of it.
// Estimates, not seen: the valleys between the three roofs, the bays away from the
// street, the north roof, the west, north and east walls, the masts other than the
// two at the east ends of the street front, the lit rooms.
// Left out: the logo over the name, the mascot, the figures on the dark panels
// and all banners.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,abs,min,max,hypot,round,sin,cos,PI}=Math;
const O=[4190,-690], FLOOR=21, near=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const loc=([x,z])=>[x-O[0],z-O[1]], lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
// Heights above the hall floor.
const EAVE=9.85, PAN0=2.9, PAN1=5.9, CHORD=7.75, TRUSS=9.5;
const rise=w=>min(4+.19*w,.62*w);

// Pairs of points: the street end and the far end of every rib. The first and the
// last pair are the roof's end edges, given as a line of points.
const P=rows=>rows.map(r=>r.map(loc));
const WEST={
  start:P([[[4141.3,-691.2],[4144.8,-702.3],[4153.9,-712.4]]])[0],
  ribs:P([[[4144.3,-688.7],[4157.6,-709.5]],[[4148.9,-684.7],[4161,-707]],[[4155.5,-679.7],[4168,-701.6]],[[4162.1,-675.1],[4175,-696.5]],[[4168.4,-671.5],[4181.5,-692]],
    [[4176.2,-668.3],[4187.5,-687.7]],[[4183.5,-665.3],[4193,-683]],[[4192.2,-662],[4198,-677.5]]]),
  end:P([[[4192.2,-662],[4202.4,-664.7],[4198,-677.5]]])[0], first:.8,last:1.12,south:[0,8],north:[9,0],
};
const MID={
  start:P([[[4149.7,-718],[4173.7,-731]]])[0],
  ribs:P([[[4153.9,-712.4],[4175.6,-727.9]],[[4161,-707],[4180.5,-722.8]],[[4168,-701.6],[4184,-718.3]],[[4175,-696.5],[4187.5,-713.5]],[[4181.5,-692],[4191,-709]],
    [[4187.5,-687.7],[4194.6,-703.5]],[[4193,-683],[4200.4,-699.1]],[[4198,-677.5],[4206.2,-694.7]],[[4202.4,-664.7],[4211.9,-690.4]],[[4208.6,-660.7],[4219.5,-686.2]],
    [[4215.3,-657],[4226.4,-682.7]],[[4223,-653.8],[4233.7,-679.1]],[[4230.6,-650.4],[4235.8,-678.1]],[[4237.3,-648.4],[4237.7,-677.3]]]),
  end:P([[[4241.6,-647.2],[4241.1,-675.9]]])[0], first:.8,last:.72,south:[9,14],north:[7,14],
};
const NORTH={
  start:P([[[4180.5,-722.8],[4176.8,-725.9]]])[0],
  ribs:P([[[4180.5,-722.8],[4185.5,-727.5]],[[4184,-718.3],[4189.2,-724.1]],[[4189.4,-711],[4195.6,-719.4]],[[4194.6,-703.5],[4202.8,-715.6]],[[4204,-698.5],[4209.6,-713.2]],
    [[4214,-693.1],[4217.3,-712.1]],[[4223.8,-691.3],[4223.2,-712.1]]]),
  end:P([[[4227.9,-690.6],[4226.4,-712]]])[0], first:1,last:.8,south:[4,7],north:[0,7],
};
// Walls, anticlockwise on a map: column by column. Kind of the bay that starts there.
const WALL=[[4141.3,-691.2,'shop'],[4148.9,-684.7,'shop'],[4155.5,-679.7,'shop'],[4162.1,-675.1,'shop'],[4168.4,-671.5,'shop'],[4176.2,-668.3,'gate'],[4183.5,-665.3,'shop'],[4192.2,-662,'shop'],
  [4202.4,-664.7,'shop'],[4208.6,-660.7,'shop'],[4215.3,-657,'shop'],[4223,-653.8,'shop'],[4230.6,-650.4,'shop'],[4238.8,-648,'back'],
  [4238.7,-657.6,'back'],[4238.6,-667.1,'back'],[4238.5,-676.8,'back'],[4233.7,-679.1,'back'],[4226.4,-682.7,'back'],[4219.5,-686.2,'back'],[4211.9,-690.4,'back'],[4203,-697,'back'],
  [4194.6,-703.5,'back'],[4204,-698.5,'back'],[4214,-693.1,'back'],[4225.3,-691,'back'],[4224,-712.1,'back'],[4217.3,-712.1,'back'],[4209.6,-713.2,'back'],[4202.8,-715.6,'back'],[4195.6,-719.4,'back'],
  [4189.2,-724.1,'back'],[4185.5,-727.5,'back'],[4176.8,-725.9,'back'],[4173.7,-731,'back'],[4165.7,-726.7,'back'],[4157.7,-722.3,'back'],[4149.7,-718,'back'],
  [4153.9,-712.4,'back'],[4148.7,-709,'back'],[4150.4,-706.5,'back'],[4144.8,-702.3,'back'],[4147.6,-697.2,'back']].map(([x,z,k])=>[...loc([x,z]),k]);
// [x, z, level on record, level]. The grid sank three metres under the hall and
// rose two metres up the walls at the east end.
const LEVELS=[
  [4170,-720,24.1,22.9],[4180,-720,23.6,22.6],[4190,-720,23.5,22.6],[4200,-720,23.8,23],
  [4150,-710,24.5,22.6],[4160,-710,23.4,21],[4170,-710,22.9,21],[4180,-710,22.4,21],[4190,-710,22.4,21],[4200,-710,22.9,21.2],[4210,-710,23.5,21.6],[4220,-710,24.8,21.9],[4230,-710,23.3,22.3],
  [4150,-700,21.8,21.4],[4160,-700,20.6,20.9],[4170,-700,20.2,20.9],[4180,-700,19.9,20.9],[4190,-700,20.6,20.9],[4210,-700,22.4,21.2],[4220,-700,24.1,21.4],[4230,-700,22.9,22],
  [4150,-690,20.8,20.9],[4160,-690,19.6,20.9],[4170,-690,19.4,20.9],[4180,-690,19.3,20.9],[4190,-690,20.1,20.9],[4200,-690,20.9,20.9],[4210,-690,21.9,21],[4220,-690,23.2,21.3],[4230,-690,23.6,21.8],
  [4160,-680,20.4,20.9],[4170,-680,18.7,20.9],[4180,-680,18.7,20.9],[4190,-680,19.8,20.9],[4200,-680,20.6,20.9],[4210,-680,21.4,20.9],[4220,-680,22.8,21],[4230,-680,23.3,21.5],[4240,-680,22.7,22],
  [4170,-670,20.6,20.8],[4180,-670,20.7,20.8],[4190,-670,20.3,20.8],[4210,-670,21.1,20.9],[4220,-670,22.7,20.9],[4230,-670,23.3,21.1],[4240,-670,22.8,21.6],
  [4200,-660,21.2,20.8],[4210,-660,21.5,20.9],[4220,-660,22.5,21],[4230,-660,23.3,21.1],[4240,-660,23,21.5],
  [4210,-650,21.7,21],[4220,-650,22,21.1],[4230,-650,22.4,21.2],[4240,-650,22.9,21.6]];

export function place(heightAt) {
  const [x,z]=O, base=fix(FLOOR-heightAt(x,z));
  return {
    id:'folk-flea-market',name:'서울풍물시장',english:'Seoul Folk Flea Market',gu:'동대문구',x,z,h:fix(base+19.4),r:64,near:700,
    levels3:{base}, levels:LEVELS, tile:'8_-2',
    parcels:[{index:326,was:6.8,h:5,tint:[186,186,182],at:[4188,-692],key:'47ca3ad2dcc65b1384226bfaf2263e3c9f608e1aae78282ede4339fd5d1f06d5',
      pts:[[4172,-694],[4190,-694],[4190,-682],[4172,-682]]}],
    pins:[{x,z,h:18,name:'서울풍물시장',english:'Seoul Folk Flea Market'}],
  };
}

const HAN={서:'41 17/41 77/d0 db/94 d4',울:'50 70 81 82 73 53 42 41 50/05 c5/65 67/18 a8 aa 1a 1c ac',풍:'20 a0/40 43/80 83/13 b3/05 c5/65 67/58 88 9a 8b 5b 4a 58',
  물:'20 a0 a3 23 20/05 c5/65 67/18 a8 aa 1a 1c ac',시:'41 17/41 77/c0 cb',장:'11 81/51 16/51 86/b0 b6/b3 d3/57 87 99 8b 5b 49 57'};
const LAT={S:[11,'81 21 12 14 25 75 86 89 7a 1a'],E:[10,'91 11 1a 9a/15 75'],O:[11,'21 71 82 89 7a 2a 19 12 21'],U:[11,'11 18 2a 7a 88 81'],L:[10,'11 1a 9a'],F:[10,'1a 11 91/15 75'],
  K:[11,'11 1a/91 15 9a'],A:[11,'1a 51 9a/27 77'],M:[13,'1a 11 65 b1 ba'],R:[11,'1a 11 71 82 84 75 15/55 9a'],T:[11,'11 91/51 5a'],' ':[7,'']};

export async function build(site) {
  const plain=[['steel',[204,203,197],[26,25,23]],['shade',[150,150,146],[15,15,14]],['name',[198,197,190],[214,208,192]],['back',[30,31,33],[4,4,5]],['zinc2',[84,86,87],[6,6,6]],
    ['awn',[176,173,162],[30,27,21]],['awnlow',[120,117,108],[52,44,30]],['plinth',[138,136,130],[8,8,8]],['under',[112,111,106],[26,24,20]],['edge',[188,187,181],[18,18,17]],
    ['f0',[62,108,86],[7,14,10]],['f1',[98,88,108],[11,9,12]],['f2',[154,130,78],[18,14,7]],['f3',[134,82,76],[16,8,7]],['f4',[142,156,160],[15,17,18]]];
  const k=kit(site,plain,.62,256,240,{single:false}), {cell,uv,png,face,detail}=k, [X,Z]=O, B=site.levels3.base;
  const grain=(c,i,j,a=.05)=>c.map(v=>v*(1-a/2+a*hash(i,j)));

  // Windows of one bay between the panel and the truss: seven lights.
  for(let n=0;n<3;n++)cell('win'+n,126,n*44,150,42,(u,v,i,j)=>{
    const b=min(6,floor(u*7)), a=(u*7)%1, bar=a<.07||a>.93||j<1||j>35;
    if(bar)return pair([178,179,176],[16,15,14]);
    const t=hash(b,n*5+1), lit=hash(b+3,n*7+2)>.62;
    return pair(grain(mix([64,70,74],[36,40,43],v*.7+.3*t),i>>1,j>>1,.05),lit?mix([206,190,150],[132,116,84],v):[13,14,15]);
  });
  // Behind the truss: four fields of two lights.
  for(let n=0;n<2;n++)cell('top'+n,278,n*44,150,42,(u,v,i,j)=>{
    const b=min(7,floor(u*8)), a=(u*8)%1;
    if(a<.05||a>.95)return pair([160,161,158],[13,13,12]);
    const lit=hash(b>>1,n*3+5)>.6;
    return pair(grain(mix([52,57,60],[80,84,85],hash(b,n)*.35+.3*v),i>>1,j>>1,.05),lit?mix([190,176,140],[140,124,92],v):[12,13,14]);
  });
  // Shops: seven tall panes with goods in the shade behind them.
  for(let n=0;n<2;n++)cell('shop'+n,126,132+n*53,150,52,(u,v,i,j)=>{
    const b=min(6,floor(u*7)), a=(u*7)%1, y=1-v;
    if(a<.055||a>.945||j<2||y<.03)return pair([150,151,147],[13,13,12]);
    let day=mix([34,37,38],[22,24,25],v); const h=.16+.3*hash(i>>3,n+b);
    if(y<h)day=mix(day,[[96,78,58],[70,74,66],[104,98,86],[82,52,46]][floor(hash(i>>2,(j>>2)+n*9)*4)],.55);
    if(j>5&&j<8&&hash(b,n)>.4)day=[118,120,114];
    return pair(grain(day,i,j,.07),n===0&&b<5||b===2?mix([214,196,152],day,y<h?.6:.12).map(c=>c*(.92-.25*v)):[14,14,14]);
  });
  // Main entrance: transom, six leaves with a pale kick plate.
  cell('gate',278,88,150,66,(u,v,i,j)=>{
    const a=(u*6)%1, y=1-v;
    if(y>.74)return pair(a<.03||a>.97?[60,62,63]:[70,92,104],a<.03?[8,8,8]:[42,54,60]);
    if(a<.045||a>.955||abs(y-.735)<.015)return pair([146,147,144],[16,15,14]);
    if(y<.27)return pair([168,156,122],[74,64,44]);
    if(a>.84&&a<.88&&y>.36&&y<.56)return pair([170,171,168],[160,150,120]);
    return pair(grain(mix([30,34,36],[46,48,48],hash(floor(u*6),4)),i,j,.06),mix([222,204,160],[160,140,104],v));
  });
  // Dark metal panels in three rows of about a metre, four to a bay.
  cell('black',278,156,150,62,(u,v,i,j)=>{
    const joint=j%19===0||i%36===0, streak=.9+.2*hash(i>>1,j/19|0);
    return pair((joint?[74,76,77]:[45,47,49]).map(c=>c*(joint?1:streak)*(1.04-.08*v)),[4,4,5]);
  });
  // Zinc of the entrance: five rows, four columns, with rain marks.
  cell('zinc',430,0,80,84,(u,v,i,j)=>{
    const joint=j%16===0||i%19===0, s=.93+.13*hash(i,j/16|0)*(j%16)/16;
    return pair((joint?[46,48,48]:[97,99,98]).map(c=>c*(joint?1:s)),[6,6,6]);
  });
  cell('soff',430,88,80,40,(u,v,i,j)=>pair(i%19===0?[40,41,41]:[62,63,62],[34,30,22]));
  cell('rear',0,128,124,100,(u,v,i,j)=>{ // back walls: panels with a few doors and windows
    const y=9.1*(1-v)-3, x=u*8, door=x>3.4&&x<5&&y>0&&y<2.2, win=(x>.9&&x<2.7||x>5.8&&x<7.4)&&y>1&&y<2.3;
    if(door)return pair(abs(x-4.2)<.04?[60,62,62]:[122,126,126],[8,8,8]);
    if(win)return pair(x%.9<.08?[150,151,148]:[48,54,58],x>5?[196,178,136]:[12,13,14]);
    const joint=j%16===0||i%31===0; return pair(grain(joint?[62,64,65]:[80,82,83],i>>2,j,.05),[4,4,5]);
  });

  const W=([a,b],y)=>[a+X,B+y,b+Z];
  const area=f=>[0,1,2].map(i=>{const p=(i+1)%3,q=(i+2)%3;return f.reduce((s,a,j)=>{const b=f[(j+1)%f.length];return s+(a[p]-f[0][p])*(b[q]-f[0][q])-(a[q]-f[0][q])*(b[p]-f[0][p]);},0);});
  const emit=(pts,t,dir)=>{
    const put=ids=>{
      const f=ids.map(i=>pts[i]), r=ids.map(i=>t[i]), n=area(f);
      if(hypot(...n)<.002||f.some((p,i)=>f.some((q,j)=>j>i&&hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<.012)))return false;
      n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]>0?face(f,r):face(f.reverse(),r.reverse()); return true;
    };
    if(pts.length===3)put([0,1,2]); else if(!put([0,1,2,3])){put([0,1,2]);put([0,2,3]);}
  };
  const quad=(pts,c,dir)=>emit(pts,uv(c).slice(0,pts.length),dir);
  // Frame of a wall: s to the right as seen from outside, d outward.
  const frame=(a,b)=>{const L=near(a,b), u=[(b[0]-a[0])/L,(b[1]-a[1])/L], n=[-u[1],u[0]];
    return {L,u,n,at:(s,d=0)=>[a[0]+u[0]*s+n[0]*d,a[1]+u[1]*s+n[1]*d]};};
  const pic=(f,l,r,y,Y,d,name,v0=0,v1=1,u0=0,u1=1)=>emit([[l,y],[l,Y],[r,Y],[r,y]].map(([s,h])=>W(f.at(s,d),h)),uv(name,u0,u1,1-v0,1-v1),[f.n[0],0,f.n[1]]);
  const bar=(f,l,r,y,Y,d,D,c,top=c,under=c,ends=true)=>{
    const Q=(s,h,e)=>W(f.at(s,e),h), o=[f.n[0],0,f.n[1]], e=[f.u[0],0,f.u[1]];
    quad([Q(l,y,D),Q(l,Y,D),Q(r,Y,D),Q(r,y,D)],c,o);
    quad([Q(l,Y,d),Q(r,Y,d),Q(r,Y,D),Q(l,Y,D)],top,[0,1,0]); quad([Q(l,y,d),Q(r,y,d),Q(r,y,D),Q(l,y,D)],under,[0,-1,0]);
    if(ends)for(const [s,m] of [[l,-1],[r,1]])quad([Q(s,y,d),Q(s,Y,d),Q(s,Y,D),Q(s,y,D)],c,e.map(v=>v*m));
  };
  // Face with a normal per corner and a plain colour.
  const smooth=(pts,normals,color,dir)=>{
    const n=area(pts);
    let rows=pts.map((p,i)=>[p,normals[i]]);
    if(n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]<0)rows.reverse();
    rows=rows.filter(([p],i)=>rows.every(([q],j)=>j>=i||hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>.012));
    if(rows.length<3)return;
    let i=0; face(rows.map(v=>v[0]),(x,y,z,flat)=>{const v=rows[i++%rows.length][1];return {normal:flat.clone().set(...v),color};});
  };
  // Round member between two points of the world.
  const tube=(a,b,r,c,n=8)=>{
    const d=[0,1,2].map(i=>b[i]-a[i]), l=hypot(...d), w=d.map(v=>v/l), h=abs(w[1])>.9?[1,0,0]:[0,1,0];
    const x=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
    let e=x(w,h);const m=hypot(...e);e=e.map(v=>v/m);const g=x(w,e);
    const o=i=>e.map((v,j)=>v*cos(i*2*PI/n)+g[j]*sin(i*2*PI/n));
    for(let i=0;i<n;i++){
      const p=o(i),q=o(i+1),A=(s,t)=>s.map((v,j)=>v+t[j]*r), pts=[A(a,p),A(b,p),A(b,q),A(a,q)];
      smooth(pts,[p,p,q,q],c,o(i+.5));
    }
    return o;
  };

  // ---- Walls. The column line stands a metre behind the outline.
  const N=WALL.length, side=i=>frame(WALL[(i+N)%N],WALL[(i+1)%N]);
  const inset=(i,d)=>{ // corner of the outline moved in by d
    const p=WALL[(i+N)%N], a=side(i-1).n, b=side(i).n, c=max(.35,1+a[0]*b[0]+a[1]*b[1]);
    return [p[0]-(a[0]+b[0])*d/c,p[1]-(a[1]+b[1])*d/c];
  };
  let seed=0;
  for(let i=0;i<N;i++){
    const kind=WALL[i][2], out=side(i), f=frame(inset(i,1),inset(i+1,1)), L=f.L, R=out.L, v=++seed, gate=kind==='gate', back=kind==='back';
    if(L<1)continue;
    const front=gate?.12:0, low=gate?4:PAN0, high=gate?7.05:PAN1, span=min(1,L/7);
    // Upper windows, chords, truss.
    pic(f,0,L,high,CHORD,-.12,'win'+floor(hash(v,3)*3),0,(CHORD-high)/(CHORD-PAN1),0,span);
    pic(f,0,L,CHORD,TRUSS,-.12,'top'+(v%2),0,1,0,span);
    bar(f,.3,L-.3,CHORD-.17,CHORD+.17,-.12,.24,'steel','steel','shade',false); bar(f,.3,L-.3,TRUSS-.15,TRUSS+.15,-.12,.24,'steel','steel','shade',false);
    const n=L>6?4:L>4?2:1, w=(L-.6)/n, lo=CHORD+.17, hi=TRUSS-.15;
    for(let j=0;j<n;j++){
      const l=.3+j*w, r=l+w, down=j<n/2, [y0,y1]=down?[hi,lo]:[lo,hi], t=.075, Q=(s,h,d)=>W(f.at(s,d),h);
      if(j){if(back)pic(f,l-.07,l+.07,lo,hi,.17,'steel');else bar(f,l-.07,l+.07,lo,hi,0,.2,'steel','steel','steel');}
      const pts=d=>[[l,y0-t],[l,y0+t],[r,y1+t],[r,y1-t]].map(([s,h])=>Q(s,h,d));
      quad(pts(.17),'steel',[f.n[0],0,f.n[1]]);
      if(!back)quad([pts(0)[1],pts(0)[2],pts(.17)[2],pts(.17)[1]],'steel',[0,1,0]);if(!back)quad([pts(0)[0],pts(0)[3],pts(.17)[3],pts(.17)[0]],'shade',[0,-1,0]);
    }
    // Dark panel in front of the columns, with its top and underside.
    const e=[out.n[0],0,out.n[1]], T=(s,d,h)=>W(out.at(s,d),h), I=(j,h)=>W(inset(i+j,1.15),h);
    if(back)pic(out,0,R,-3,PAN1,0,'rear',0,(PAN1+3)/9.1,0,min(1,R/8));
    else pic(out,0,R,low,high,front,gate?'zinc':'black');
    quad([T(0,front,high),T(R,front,high),I(1,high),I(0,high)],back?'zinc2':'zinc2',[0,1,0]);
    if(!back){
      quad([T(0,front,low),T(R,front,low),I(1,low),I(0,low)],gate?'soff':'back',[0,-1,0]);
      if(gate){
        // Jambs, deep canopy and recessed doors.
        for(const [l,r,m] of [[0,.55,1],[R-.55,R,-1]]){pic(out,l,r,-3,low,front,'zinc',0,1,0,.12);
          const s=m>0?r:l;quad([T(s,front,-3),T(s,front,low),T(s,-1.2,low),T(s,-1.2,-3)],'zinc2',[out.u[0]*m,0,out.u[1]*m]);}
        bar(out,.3,R-.3,3.95,4.3,front,1.25,'zinc2','awn','soff');
        pic(out,.55,R-.55,3.05,3.98,-.35,'soff'); quad([T(.55,-.35,3.05),T(R-.55,-.35,3.05),T(R-.55,-1.2,3.05),T(.55,-1.2,3.05)],'back',[0,-1,0]);
        pic(out,.55,R-.55,0,3.05,-1.15,'gate'); pic(out,.55,R-.55,-3,0,-1.15,'plinth');
        bar(out,.55,R-.55,-3,.02,-1.15,.5,'plinth','plinth','plinth');
        for(const [s,d] of [[0,-1],[R,1]])quad([T(s,0,PAN0),T(s,0,high),T(s,front,high),T(s,front,PAN0)],'zinc2',[out.u[0]*d,0,out.u[1]*d]);
        for(const s of [0,R])for(const d of [-1,1])quad([T(s,-1.1,PAN1),T(s,-1.1,high),T(s,front,high),T(s,front,PAN1)],'zinc2',[out.u[0]*d,0,out.u[1]*d]);
        for(const [t,x0,y0,kk,tall,sw,d,ink] of [['서울풍물시장',R*.29,5.3,.0425,.05,.9,.2,'name'],['서울풍물시장',R*.29+.03,5.27,.0425,.05,.95,.135,'back']]){
          let u=0;for(const c of t){for(const line of HAN[c].split('/'))for(const q of signStrips(line,sw))emit(q.map(([a,b])=>T(x0+(u+a)*kk,front+d-.1,y0+(11+b)*tall)),uv(ink),e);u+=15;}
        }
        let u=0;for(const c of 'SEOUL FOLK FLEA MARKET'){const [adv,lines]=LAT[c];if(lines)for(const line of lines.split('/'))for(const q of signStrips(line,.95))emit(q.map(([a,b])=>T(R*.29+(u+a)*.0165,front+.1,4.92+(11+b)*.021)),uv('name'),e);u+=adv;}
      }else{
        pic(f,0,L,0,PAN0+.05,-.05,'shop'+(hash(v,8)>.35?0:1),0,1,0,span); pic(f,0,L,-3,.12,.12,'plinth'); quad([W(f.at(0,-.05),.12),W(f.at(L,-.05),.12),W(f.at(L,.12),.12),W(f.at(0,.12),.12)],'plinth',[0,1,0]);
        // Folding awning.
        const l=.5,r=R-.5,A=[.02,2.98],C=[1.35,2.5];
        quad([T(l,...A),T(r,...A),T(r,...C),T(l,...C)],'awn',[e[0]*.4,1,e[2]*.4]); quad([T(l,...A),T(r,...A),T(r,...C),T(l,...C)],'awnlow',[-e[0]*.4,-1,-e[2]*.4]);
        quad([T(l,C[0],C[1]-.18),T(l,...C),T(r,...C),T(r,C[0],C[1]-.18)],'awn',e); quad([T(l,C[0],C[1]-.18),T(l,...C),T(r,...C),T(r,C[0],C[1]-.18)],'awnlow',e.map(q=>-q));
      }
    }
    pic(f,0,L,TRUSS+.1,EAVE-.03,-.05,'back');
    // Column at the start of the bay, with the lamp above it.
    const c=inset(i,.93); if(near(WALL[i],WALL[(i+N-1)%N])>5||R>5)tube(W(c,back?PAN1-.1:-3),W(c,TRUSS+.3),.29,0xc9c8c2,back?6:8);
  }

  // ---- Three roofs. t runs from the street edge to the far edge of a rib.
  const ROW=[.13,.21,.3,.4,.5,.6,.7,.79,.87], IN=5;
  const vault=t=>1-abs(2*t-1)**1.75;
  const along=(line,t)=>{const l=line.slice(1).map((p,i)=>near(line[i],p)), sum=l.reduce((a,b)=>a+b);let s=t*sum,i=0;while(i<l.length-1&&s>l[i])s-=l[i++];return lerp(line[i],line[i+1],s/l[i]);};
  const crest=[];
  for(const roof of [WEST,MID,NORTH]){
    const n=roof.ribs.length, R=roof.ribs.map(([a,b],i)=>rise(near(a,b))*(i===0?roof.first:i===n-1?roof.last:1));
    const rib=i=>i<0?roof.start:i>=n?roof.end:roof.ribs[i], open=(g,q)=>q>=g[0]&&q<=g[1];
    roof.ribs.forEach((r,i)=>crest.push([lerp(...r,.5),EAVE+R[i],r]));
    for(let q=0;q<=n;q++){ // bay q lies between rib q-1 and rib q
      const A=rib(q-1), C=rib(q), h0=q?R[q-1]:0, h1=q<n?R[q]:0, end=q===0||q===n, m=end?4:IN, wide=max(near(A[0],A.at(-1)),near(C[0],C.at(-1)));
      const pt=(a,t)=>{
        const s=along(A,t), e=along(C,t), g=sin(PI*a), d=min(t,1-t)*wide, edge=max(0,1-d/3.2), o=t<.5?open(roof.south,q):open(roof.north,q);
        let y=EAVE+vault(t)*(h0+(h1-h0)*(end?(q?1-(1-a)**1.25:a**1.25):a));
        if(!end)y+=-.38*g*vault(t)+(o?.45*g*edge*edge:0);
        // The free edge stands a little out of the wall.
        let p=lerp(s,e,a); const w=near(lerp(A[0],C[0],a),lerp(A.at(-1),C.at(-1),a))>.5;
        if(o&&w&&edge>0){const k0=lerp(A[0],C[0],a),k1=lerp(A.at(-1),C.at(-1),a),v=t<.5?[k0[0]-k1[0],k0[1]-k1[1]]:[k1[0]-k0[0],k1[1]-k0[1]],l=hypot(...v)/(end?(q?1-a:a):1)||1e9;p=[p[0]+v[0]/l*.45*edge,p[1]+v[1]/l*.45*edge];}
        return W(p,y);
      };
      const lip=min(.09,1.45/max(wide,1)), TS=[0,lip,...ROW,1-lip,1];
      const grid=Array.from({length:m+1},(_,i)=>TS.map(t=>pt(i/m,t)));
      // Normals from the shape itself, so that the cloth is smooth and folds only at the ribs.
      const bend=(a,t)=>{
        const [a0,a1]=[max(0,a-.04),min(1,a+.04)],[t0,t1]=[max(0,t-.012),min(1,t+.012)],p=pt(a0,t),q=pt(a1,t),r=pt(a,t0),s=pt(a,t1);
        const u=q.map((v,i)=>v-p[i]),v=s.map((w,i)=>w-r[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...n);
        return l<1e-7?[0,1,0]:n.map(w=>w/l*(n[1]<0?-1:1));
      };
      const lean=Array.from({length:m+1},(_,i)=>TS.map(t=>bend(i/m,t)));
      for(let i=0;i<m;i++)for(let j=0;j<TS.length-1;j++)
        smooth([grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j]],[lean[i][j],lean[i][j+1],lean[i+1][j+1],lean[i+1][j]],0xd2d1cb,[0,1,0]);
      // Underside of the overhang along open edges, seen from the street.
      // A dark board closes the gap over the truss.
      const K=TS.length-1, foot=p=>[p[0],B+TRUSS+.08,p[2]];
      const hem=(a,b,c,d)=>{
        quad([a,b,c,d],'under',[0,-1,0]);
        quad([d,c,foot(c),foot(d)],'back',[(c[2]-d[2])*((a[2]-d[2])*(c[0]-d[0])-(a[0]-d[0])*(c[2]-d[2])<0?1:-1),0,(c[0]-d[0])*((a[2]-d[2])*(c[0]-d[0])-(a[0]-d[0])*(c[2]-d[2])<0?-1:1)]);
      };
      for(let i=0;i<m;i++){
        if(end)break;
        if(open(roof.south,q))hem(grid[i][0],grid[i+1][0],grid[i+1][1],grid[i][1]);
        if(open(roof.north,q))hem(grid[i][K],grid[i+1][K],grid[i+1][K-1],grid[i][K-1]);
      }
      if(end)for(let j=0;j<K;j++)for(const [a,b] of q?[[4,3],[3,2],[2,1],[1,0]]:[[0,1],[1,2],[2,3],[3,4]])quad([grid[a][j],grid[a][j+1],grid[b][j+1],grid[b][j]],'under',[0,-1,0]);
      // Behind the end slope a dark board fills the last rib.
      if(end){
        const g=grid[q?0:m], h=grid[q?m:0][5], d=[h[0]-g[5][0],0,h[2]-g[5][2]];
        for(let j=1;j<K-1;j++)quad([g[j],g[j+1],foot(g[j+1]),foot(g[j])],'back',d);
      }
      // Rib seen through the membrane as a raised welt.
      if(q<n)detail(()=>{for(let j=0;j<TS.length-1;j++){
        const p=grid[m][j],r=grid[m][j+1],dx=C.at(-1)[1]-C[0][1],dz=C[0][0]-C.at(-1)[0],l=hypot(dx,dz)||1,w=.07,a=[dx/l*w,dz/l*w];
        quad([[p[0]-a[0],p[1]+.05,p[2]-a[1]],[r[0]-a[0],r[1]+.05,r[2]-a[1]],[r[0]+a[0],r[1]+.05,r[2]+a[1]],[p[0]+a[0],p[1]+.05,p[2]+a[1]]],'edge',[0,1,0]);
      }});
    }
  }
  // Flat corner between the roofs at the north tip.
  quad([[4175.6,-727.9],[4180.5,-722.8],[4176.8,-725.9]].map(p=>W(loc(p),EAVE-.02)),'edge',[0,1,0]);
  // Masts at the open corners, tied to the crest of the last rib.
  for(const [p,roof,first,t] of [[[4192,-662.7],WEST,false,.34],[[4238.6,-648.7],MID,false,.3],[[4238.4,-676.4],MID,false,.7],[[4142.4,-691],WEST,true,.3],[[4151,-717.6],MID,true,.3],[[4173,-729.6],MID,true,.7],[[4224.9,-691.6],NORTH,false,.3],[[4223.6,-711.4],NORTH,false,.7]]){
    const a=loc(p), r=first?roof.ribs[0]:roof.ribs.at(-1), c=lerp(...r,t), l=near(a,c), v=[(a[0]-c[0])/l,(a[1]-c[1])/l];
    const top=[a[0]+v[0]*.35,a[1]+v[1]*.35], h=EAVE+rise(near(...r))*(first?roof.first:roof.last)*vault(t);
    const o=tube(W(a,TRUSS),W(top,14.3),.24,0xc9c8c2);
    for(let i=0;i<4;i++)quad([0,1,2].map(j=>W(top,14.3).map((q,m)=>q+(j?o(i*2+(j-1)*2)[m]*.24:0))),'steel',[0,1,0]);
    detail(()=>tube(W(top,14.15),W(c,h+.05),.035,0x8f8f8b,3));
  }

  const asset=await pack(k,png), y=v=>fix(v+B);
  const cw=p=>{const a=p.reduce((s,q,i)=>{const r=p[(i+1)%p.length];return s+q[0]*r[1]-r[0]*q[1];},0);return (a>0?p:[...p].reverse()).map(q=>q.map(fix));};
  // One body for every two bays, at the mean height of the roof.
  const coll=[], far=[];
  for(const roof of [WEST,MID,NORTH]){
    const S=[[roof.start[0],roof.start.at(-1)],...roof.ribs,[roof.end.at(-2),roof.end.at(-1)]];
    for(let i=0;i<S.length-1;i+=2){
      const A=S[i],C=S[min(S.length-1,i+2)],w=(near(...A)+near(...C))/2;
      const pts=[A[0],C[0],C[1],A[1]].filter((p,j,all)=>near(p,all[(j+1)%all.length])>.4);
      if(pts.length>2)coll.push({pts:cw(pts),low:y(-4),h:y(EAVE+.62*rise(w))});
    }
    // Far shapes: dark walls and a pale roof in two steps, bay group by bay group.
    const cuts=roof===WEST?[0,3,6,9]:roof===MID?[0,3,6,8,11,15]:[1,4,6,8];
    cuts.slice(1).forEach((b,q)=>{
      const A=S[min(S.length-1,cuts[q])],C=S[min(S.length-1,b)],m0=lerp(A[0],C[0],.5),m1=lerp(A[1],C[1],.5),w=near(m0,m1),len=near(lerp(...A,.5),lerp(...C,.5)),mid=lerp(m0,m1,.5);
      const v=[(m1[0]-m0[0])/w,(m1[1]-m0[1])/w],u=[-v[1],v[0]],box=(s,t)=>[[-s,-t],[-s,t],[s,t],[s,-t]].map(([a,c])=>[mid[0]+u[0]*a+v[0]*c,mid[1]+u[1]*a+v[1]*c]);
      const R=rise(w);
      far.push(farBlock(cw(box(len/2,w/2-.6)),y(EAVE-.3),0x5b5e60),farBlock(cw(box(len/2,w/2-.6)),y(EAVE+R*.42),0xcfcec8,y(EAVE-.8)),farBlock(cw(box(len/2-.6,w*.29)),y(EAVE+R*.93),0xd3d2cc,y(EAVE+R*.3)));
    });
  }
  return {asset,coll,far};
}

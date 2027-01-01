// Kakao Pangyo Agit and Tech One Tower, the pair of blocks north of the station square.
// Plans, 66 and 67 m and 15 storeys: OpenStreetMap (ODbL). The dark finned base with its open gate, the blue glass that is
// folded bay by bay, the bridging top storeys and the curved white canopy on the roof follow photographs that were looked
// at, never copied. Storey heights, where the folds begin and end, rooms and lights are estimates.
import { hash, mix, pair, pack, rect, shrink, towerKit } from './kit.mjs';

const {floor,round,max,min}=Math;
export const site={id:'pangyo-agit',name:'카카오 판교아지트',title:'Kakao Pangyo Agit',asset:'Pangyo Agit and Tech One office blocks, Seongnam (성남 판교아지트와 테크원)',origin:[11688.5,18977.4],h:66,seed:61,
  // Walks without cars [x0, z0, x1, z1]: the yard layer would paint parking stalls on them.
  walks:[[11735,18900,11781,19040]]};
const BASE=16.4, F=4.2, N=11, TOP=BASE+N*F;                                 // top of the base, storeys above it
const X=(x,z)=>[x-site.origin[0],z-site.origin[1]], T=pts=>pts.map(p=>X(...p));
const LOT_A=T([[11644.3,18922.7],[11690.3,18922.7],[11697.9,18929.9],[11732.6,18930.1],[11732.3,18956.1],[11719.3,18961.6],[11719.1,18989.8],[11722.2,18989.4],[11720.9,19012.6],[11720.1,19018],[11715,19018.1],[11714.9,19032.1],[11644.6,19032.3]]);
const LOT_B=T([[11786.2,18930.5],[11829.8,18930.7],[11838.8,18923.3],[11883.6,18923.4],[11883.3,19032.3],[11798.3,19033],[11798.4,19012.9],[11797.2,19002.3],[11795.6,18989.4],[11796.5,18973.5],[11790.2,18974.1],[11790.1,18961.4],[11786.3,18961.4]]);
// Each block: a wing to the south and one to the north of a gate, tied by the top storeys. folded: walls with folded glass.
const BLOCKS=[
  {lot:LOT_A,side:1,wings:[T([[11644.5,18990.4],[11722,18990.4],[11720.1,19018],[11715,19018.1],[11714.9,19032.1],[11644.6,19032.3]]),T([[11644.3,18922.7],[11690.3,18922.7],[11697.9,18929.9],[11732.6,18930.1],[11732.3,18956.1],[11719.3,18961.6],[11719.3,18974.2],[11644.4,18974.2]])],
    tie:T([[11644.4,18974.2],[11672,18974.2],[11672,18990.4],[11644.5,18990.4]]),top:T([[11690,18974.2],[11712,18974.2],[11712,18990.4],[11690,18990.4]]),folded:[[1,5],[0,3,7]]},
  {lot:LOT_B,side:-1,wings:[T([[11796.2,18990],[11883.4,18990],[11883.3,19032.3],[11798.3,19033],[11798.4,19012.9]]),T([[11786.2,18930.5],[11829.8,18930.7],[11838.8,18923.3],[11883.6,18923.4],[11883.5,18973.8],[11790.2,18973.8],[11790.1,18961.4],[11786.3,18961.4]])],
    tie:T([[11856,18973.8],[11883.5,18973.8],[11883.4,18990],[11856,18990]]),top:T([[11812,18973.8],[11834,18973.8],[11834,18990],[11812,18990]]),folded:[[3,4],[7,3]]},
];

export async function build(at,G) {
  const k=towerKit(at,[['silver',[172,178,181]],['steel',[132,138,142]],['coal',[50,54,58]],['mint',[150,186,196]],['solar',[30,38,58]],['concrete',[150,149,144]],['yellow',[196,158,52],[250,206,80]],['name',[190,194,196],[240,240,226]]],
    {glass:0x86a9bd,opacity:.42,mirror:.72,lit:.4,units:150,room:[104,120,130]});
  const {cell,uv,png,strip,put,face,pane,rooms,glazing,bars,fins,line,flat,ribbon,soffit,parapet,sides,detail,pave,beam,box,hedge,drum,write,world}=k;
  // Dark upright fins of the base over glass, 12 m by 5.4 m.
  cell('fins',0,190,248,62,(u,v,i,j)=>{const a=i%6.2,rail=j%31<2,lit=hash(floor(i/62),floor(j/31)+3)>.45;return pair(rail?[58,62,66]:a<2.6?[74,79,84].map(c=>c*(a<1?1.12:.9)):mix([62,80,94],[34,44,54],v),rail||a<2.6?[8,8,9]:lit?[170,146,104]:[9,11,14]);});
  // Pale enamelled spandrel with fine joints, 12 m by 1.1 m, and louvres for the plant storey.
  cell('sill',252,190,248,18,(u,v,i,j)=>pair([150,170,182].map(c=>c*(i%31<1?.78:.96+.06*hash(floor(i/31),2))),[6,7,9]));
  cell('vent',252,212,248,40,(u,v,i,j)=>pair([128,134,138].map(c=>c*(j%4<1.4?.55:1)*(i%62<1?.7:1)),[4,4,5]));
  const W=ring=>ring.map(world);
  // One storey: spandrel, rooms, glass. Folded glass turns every second pane a little to the left and the next to the right.
  function storey(s,l,r,y,{fold=false,n=0}={}) {
    const L=r-l,m=y+1.05,Y=y+F;
    if(L<.6)return s.surface(l,r,y,Y,0,uv('silver'));
    for(let a=l;a<r-.05;a+=12)put(s,a,min(r,a+12),y,m,0,'sill',0,(min(r,a+12)-a)/12);
    rooms(s,l,r,m,Y,.95); s.cap(l,r,m,-.95,0,uv('silver'));
    if(fold) {
      const c=max(2,round(L/4.7)),w=L/c,out=.75;
      for(let i=0;i<c;i++){const a=l+i*w,b=a+w,up=(i+n)%2,p=(q,h,d)=>s.p(q,h,d),e=up?.72:.28,x=a+w*e;
        pane([p(a,m,.02),p(a,Y,.02),p(x,Y,out),p(x,m,out)],'glass'); pane([p(x,m,out),p(x,Y,out),p(b,Y,.02),p(b,m,.02)],'glass');
        face([p(a,m,.02),p(x,m,out),p(b,m,.02)],uv('silver').slice(0,3)); face([p(a,Y,.02),p(b,Y,.02),p(x,Y,out)],uv('steel').slice(0,3));
        detail(()=>s.surface(x-.04,x+.04,m,Y,out+.02,uv('silver')));}
    } else {
      glazing(s,l,r,m,Y,12); s.surface(l,r,m-.06,m+.06,.05,uv('silver'));
    }
  }
  // Upright bars run through all storeys.
  const grid=(s,y=BASE)=>detail(()=>{bars(s,0,s.length,y,TOP,1.5,{w:.055,d:.06});bars(s,0,s.length,y,TOP,9,{w:.12,d:.08,name:'silver'});});
  BLOCKS.forEach((b,q)=>{
    // Base with fins over a recessed ground floor. The gate between the wings stays open.
    b.wings.forEach((ring0,w)=>{
      const ring=W(ring0),foot=shrink(ring,1.9);
      sides(ring).forEach(s=>{const L=s.length;if(L<.3)return;
        for(let y=5.6;y<BASE-.1;y+=5.4)for(let a=0;a<L-.05;a+=12)put(s,a,min(L,a+12),y,y+5.4,0,'fins',0,(min(L,a+12)-a)/12);
        line(s,0,L,5.25,5.6,.18,'silver'); line(s,0,L,BASE-.45,BASE,.3,'silver'); detail(()=>{if(L>4)fins(s,0,L,5.6,BASE-.45,3,{w:.14,deep:.4,name:'coal'});});});
      ribbon(ring,shrink(ring,2.7),5.25,'fins',12);
      sides(foot).forEach(s=>{const L=s.length;if(L<.5)return s.surface(0,L,0,5.25,0,uv('silver'));for(let a=0;a<L-.05;a+=12)put(s,a,min(L,a+12),0,5.25,-1.1,'lobby',0,(min(L,a+12)-a)/12);glazing(s,0,L,0,5.25,8);detail(()=>{bars(s,0,L,0,5.25,1.7);line(s,0,L,3,3.1,.07,'frame');});});
      flat(ring,BASE,'roof');
      const up=ring;
      for(let j=0;j<N;j++)sides(up).forEach((s,i)=>storey(s,0,s.length,BASE+j*F,{fold:b.folded[w].includes(i),n:j}));
      sides(up).forEach((s,i)=>{if(!b.folded[w].includes(i)&&s.length>1)grid(s);});
      k.corners(up,BASE,TOP);
      sides(up).forEach(s=>s.surface(0,s.length,TOP,TOP+1.3,.05,uv('silver'))); parapet(up,TOP,TOP+1.3,'silver'); flat(shrink(up,.35),TOP+.02);
    });
    // Tie behind the gate, and the bridge of the three top storeys across it.
    for(const [ring0,from] of [[b.tie,0],[b.top,8]]) {
      const ring=W(ring0),S=sides(ring);
      for(const i of [1,3])for(let j=from?from:-3;j<N;j++){if(j<0){const y=BASE+j*5.4;put(S[i],0,S[i].length,max(0,y),y+5.4,0,'fins',0,min(1,S[i].length/12));}else storey(S[i],0,S[i].length,BASE+j*F,{fold:from>0,n:j});}
      if(!from)for(const i of [1,3])put(S[i],0,S[i].length,0,.3,.02,'fins',0,1,0,.05);
      if(!from)for(const i of [1,3])grid(S[i]);
      for(const i of [1,3])S[i].surface(0,S[i].length,TOP,TOP+1.3,.05,uv('silver'));
      flat(ring,TOP+.02); if(from)soffit(ring,BASE+from*F,'silver');
    }
    // Plant behind louvres, solar panels, and the white canopy that swings over the roof in one long curve.
    const [cx,cz]=[0,1].map(i=>b.lot.reduce((s,p)=>s+p[i],0)/b.lot.length), f=b.side;
    for(const [z0,z1] of [[cz-42,cz-22],[cz+22,cz+42]]){const r=W(rect(cx-14,cx+16,z0,z1));sides(r).forEach(s=>{for(let a=0;a<s.length-.05;a+=12)put(s,a,min(s.length,a+12),TOP,TOP+2.6,0,'vent',0,(min(s.length,a+12)-a)/12);});flat(r,TOP+2.6,'roof');}
    for(let i=0;i<4;i++){const x=cx-34+i*4.6+(f<0?46:0),r=[[x,TOP+.5,cz-40],[x+3.1,TOP+1.5,cz-40],[x+3.1,TOP+1.5,cz-24],[x,TOP+.5,cz-24]].map(([u,y,v])=>[u+at.x,y,v+at.z]);face([r[0],r[3],r[2],r[1]],uv('solar'));face(r,uv('steel'));}
    const n=12,arc=(t,o)=>{const z=cz-50+100*t,x=cx+f*(24-13*Math.sin(Math.PI*t))+f*o,y=TOP+3.4-.5*Math.cos(2*Math.PI*t);return [x+at.x,y,z+at.z];};
    for(let i=0;i<n;i++){const a=arc(i/n,-3.2),c=arc(i/n,3.2),d=arc((i+1)/n,-3.2),e=arc((i+1)/n,3.2),up=[a,d,e,c],lo=(p,h=.35)=>[p[0],p[1]-h,p[2]];const go=f>0?q=>q:q=>[...q].reverse();
      face(go(up),uv('white'));face(go([lo(c),lo(e),lo(d),lo(a)]),uv('silver'));face(go([c,e,lo(e),lo(c)]),uv('white'));face(go([d,a,lo(a),lo(d)]),uv('white'));
      if(i%2){beam([a[0],TOP,a[2]],lo(a,.2),.22,'silver');beam([c[0],TOP,c[2]],lo(c,.2),.22,'silver');}}
  });
  // Names over the gates, towards the square between the blocks.
  { const g=sides(W(BLOCKS[0].wings[0]))[1]; write((a,y)=>g.p(g.length-3-a,y,.75),'AGIT',.2,BASE-3.2,'yellow',1.5); }
  { const g=sides(W(BLOCKS[1].wings[0]))[4]; write((a,y)=>g.p(g.length-3-a,y,.75),'TECH ONE',.17,BASE-3.2,'name',1.3); }
  const inside=(q,x,z)=>{let hit=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const [a,b]=q[i],[c,d]=q[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;}return hit;};
  const cover=BLOCKS.flatMap(b=>b.wings.map(w=>shrink(w,3)));
  for(const area of [[-48,46,-58,58],[94,198,-58,58]])pave(area,G,(x,z)=>cover.some(q=>inside(q,x,z)));
  for(const [x0,x1,z0,z1] of [[37,39.4,-14,8],[37,39.4,16,32],[95,97.4,18,40],[92,94.4,-44,-20]]){const q=rect(x0,x1,z0,z1),y=max(...q.map(p=>G(...p)));box(W(q),y-.5,y+.5,'concrete','leaves');hedge(W(shrink(q,.15)),y+.45,.8,round(x0)+z0+90);}
  // Trees and benches of the walk between the blocks, an estimate.
  const trees=k.avenue([56.5,80.5],-60,58,11,G);
  const asset=await pack(k,()=>png({colours:256,dither:.6})), blue=0x6e8a99;
  const world2=ring=>ring.map(([x,z])=>[x+site.origin[0],z+site.origin[1]]);
  const box4=q=>rect(min(...q.map(p=>p[0])),max(...q.map(p=>p[0])),min(...q.map(p=>p[1])),max(...q.map(p=>p[1])));
  return {asset,trees,
    coll:BLOCKS.flatMap(b=>[...b.wings.flatMap(w=>convex(w)).map(pts=>({pts,h:TOP+1.3})),{pts:b.tie,h:TOP+1.3},{pts:b.top,low:BASE+8*F,h:TOP+1.3}]),
    far:BLOCKS.flatMap(b=>[...b.wings.map(w=>[box4(w),at.h,blue,2]),[b.tie,TOP+1.3,blue,2]]),
    buildings:[{...site,lot:world2(grow(LOT_A))},{id:'pangyo-tech-one',name:'판교 테크원타워',title:'Pangyo Tech One Tower',h:67,lot:world2(grow(LOT_B))}],
    notes:'Original procedural model of two neighbouring blocks. Plans, 66 and 67 m and 15 storeys follow OpenStreetMap (OpenStreetMap contributors, ODbL). The finned base, open gate, folded blue glass, bridging top and curved roof canopy follow published photographs, looked at only. Storey heights, which walls are folded, roof gear, rooms and lights are estimates. Names are set in plain block letters, no emblem.'};
}
const grow=q=>shrink(rect(min(...q.map(p=>p[0])),max(...q.map(p=>p[0])),min(...q.map(p=>p[1])),max(...q.map(p=>p[1]))),-1.5);
/** Convex pieces of a plan for collision: slabs between the corners from north to south. */
export function convex(q) {
  const zs=[...new Set(q.map(p=>round(p[1]*10)/10))].sort((a,b)=>a-b),out=[];
  for(let i=1;i<zs.length;i++) {
    const a=zs[i-1],b=zs[i];if(b-a<.7)continue;
    const cut=z=>{const xs=[];q.forEach((p,j)=>{const r=q[(j+1)%q.length];if((p[1]>z)!==(r[1]>z))xs.push(p[0]+(r[0]-p[0])*(z-p[1])/(r[1]-p[1]));});return [min(...xs),max(...xs)];};
    const [l,r]=cut(a+.02),[L,R]=cut(b-.02); out.push([[l,a],[r,a],[R,b],[L,b]]);
  }
  return out;
}

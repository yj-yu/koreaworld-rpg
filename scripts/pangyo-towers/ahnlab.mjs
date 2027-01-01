// AhnLab and Solid Space (2011), the twin blocks on Pangyoyeok-ro 220 in the Techno Valley.
// Plans, 53 m and 10 storeys: OpenStreetMap (ODbL). Blue glass bent outward on the far sides, the pale line that climbs
// slantwise over each front and the slanted columns at the foot follow photographs that were looked at, never copied.
// Storey heights, the course of the line, columns, rooms, court and lights are estimates.
import { global, hash, inside, local, pair, pack, rect, shrink, towerKit } from './kit.mjs';

const {floor,round,min,max}=Math;
export const site={id:'pangyo-twin-offices',name:'안랩과 쏠리드스페이스',title:'AhnLab and Solid Space',asset:'Twin offices with a slanted line, Pangyo (판교테크노밸리 쌍둥이 사옥)',origin:[11688,18434.4],h:53,seed:72};
const T=pts=>local(site.origin,pts);
const AHN=T([[11675.9,18470.2],[11647.5,18470.2],[11645.6,18457],[11644.4,18445],[11643.9,18432],[11644.2,18420],[11645.2,18409],[11646.8,18397.7],[11675.9,18397.5]]);
const SOLID=T([[11700.5,18398.6],[11730,18398.3],[11731.3,18408],[11732,18420],[11732.1,18432],[11731.6,18445],[11730.6,18458],[11729.2,18470.5],[11700.6,18470.4]]);
const G1=8.6,F=4.2,N=10,TOP=G1+N*F;

export async function build(at,G) {
  const k=towerKit(at,[['silver',[172,180,184]],['steel',[128,134,138]],['pearl',[184,187,188]],['solar',[30,38,58]],['concrete',[152,151,147]],['name',[196,200,204],[232,240,248]],['streak',[196,200,200],[176,196,208]]],
    {glass:0x6f9cc0,opacity:.46,mirror:.76,lit:.42,units:400,room:[92,114,130]});
  const {cell,uv,png,put,face,curtain,lobby,line,flat,ribbon,corners,parapet,sides,detail,fins,pave,beam,write,world,solar,plant,planter,strip}=k;
  cell('sill',0,190,248,18,(u,v,i,j)=>pair([84,116,142].map(c=>c*(i%31<1?.7:.94+.12*hash(floor(i/31),2))),[6,8,10]));
  cell('vent',0,212,248,40,(u,v,i,j)=>pair([132,138,143].map(c=>c*(j%4<1.4?.55:1)*(i%62<1?.7:1)),[4,4,5]));
  cell('panel',252,190,248,62,(u,v,i,j)=>pair([186,189,190].map(c=>c*(i%31<1||j%31<1?.8:.97+.05*hash(floor(i/31),floor(j/31)))),[7,7,8]));
  const W=q=>q.map(world);
  for(const [b,plan] of [AHN,SOLID].entries()) {
    const ring=W(plan),S=sides(ring);
    S.forEach((s,i)=>{curtain(s,G1,F,N,{sill:'sill',low:1});line(s,0,s.length,G1-.7,G1,.2,'pearl');line(s,0,s.length,TOP,at.h,.15,'pearl');
      if(s.length>20)detail(()=>fins(s,0,s.length,G1,TOP,4.5,{w:.1,deep:.35,name:'silver'}));});
    corners(ring,G1,TOP,.5); flat(shrink(ring,.35),TOP+.05); parapet(ring,TOP,at.h,'pearl');
    ribbon(ring,shrink(ring,3.6),G1-.7,'panel'); lobby(shrink(ring,2.8),G1-.7,{rail:3.6,step:2});
    // The slanted line: up one end wall, over the long front, down the other end.
    const ends=S.map((s,i)=>[s,i]).filter(([s])=>s.length>20);
    for(const [s] of ends){const L=s.length,long=L>50,[a,y,c,Y]=long?[0,G1+30,L,G1+9]:s.dx>0===(b===0)?[0,G1,L*.62,TOP]:[L*.38,TOP,L,G1];
      const w=.75,dx=c-a,dy=Y-y,l=Math.hypot(dx,dy),n=[-dy/l*w/2,dx/l*w/2],p=(q,h,d)=>s.p(min(L,max(0,q)),h,d),A=[a+n[0],y+n[1]],B=[c+n[0],Y+n[1]],C=[c-n[0],Y-n[1]],D=[a-n[0],y-n[1]];
      face([p(...D,.42),p(...A,.42),p(...B,.42),p(...C,.42)],uv('streak'));face([p(...A,0),p(...B,0),p(...B,.42),p(...A,.42)],uv('silver'));face([p(...D,.42),p(...C,.42),p(...C,0),p(...D,0)],uv('steel'));}
    // Slanted columns in pairs along the streets.
    sides(shrink(ring,.9)).forEach(s=>{const L=s.length;if(L<8)return;const m=max(1,round(L/10));for(let i=0;i<m;i++){const a=L*(i+.5)/m;for(const f of [-2,2])beam(s.p(a+f*.25,-.5,-.4),s.p(max(.2,min(L-.2,a+f*1.4)),G1-.65,0),.55,'pearl',9);}});
    const m=b?1:-1,R=(p,q,z0,z1)=>rect(min(p*m,q*m),max(p*m,q*m),z0,z1);
    plant(R(18,34,-14,14),TOP,TOP+3.4); solar(b?[17,38,18,31]:[-38,-17,18,31],TOP,4); plant(R(16,26,-30,-20),TOP,TOP+2.2);
  }
  // Court between the twins: steps of paving, two long planters, a light steel bridge at the third storey.
  const cover=[shrink(AHN,4),shrink(SOLID,4)]; pave([-49,49,-41,41],G,(x,z)=>cover.some(q=>inside(q,x,z)));
  for(const p of [[-3,-.4,-28,-6],[2.6,5,2,26],[-46,-44.4,-38,-37],[47,48.6,-20,10]])if(p[3]-p[2]>2)planter(p,G);
  { const p=(x,y,z)=>[x+at.x,y,z+at.z],[l,r]=[-12.1,12.5],y=G1+F;for(const s of [strip(world([l,-3]),world([r,-3])),strip(world([r,1]),world([l,1]))]){k.skin(s,0,s.length,y+.3,y+3,'skin');s.surface(0,s.length,y-.4,y+.3,.02,uv('pearl'));s.surface(0,s.length,y+3,y+3.5,.02,uv('pearl'));detail(()=>k.bars(s,0,s.length,y,y+3,2,{w:.08,name:'silver'}));}
    face([p(l,y+3.5,-3),p(l,y+3.5,1),p(r,y+3.5,1),p(r,y+3.5,-3)],uv('pearl'));face([p(l,y-.4,-3),p(r,y-.4,-3),p(r,y-.4,1),p(l,y-.4,1)],uv('panel'));face([p(l,y+.3,-3),p(l,y+.3,1),p(r,y+.3,1),p(r,y+.3,-3)],uv('concrete'));face([p(l,y+3,-3),p(r,y+3,-3),p(r,y+3,1),p(l,y+3,1)],uv('panel')); }
  const asset=await pack(k,()=>png({colours:256,dither:.6})),c=0x5f829c;
  const flatBox=(q,s)=>s?rect(12.5,43,-36,36):rect(-43,-12.1,-36.8,35.8);
  return {asset,coll:[AHN,SOLID].flatMap((q,i)=>[{pts:q,low:G1-.7,h:at.h},{pts:shrink(flatBox(q,i),3),h:at.h}]).concat([{pts:rect(-12.1,12.5,-3,1),low:G1+F-.4,h:G1+F+3.5}]),
    far:[[flatBox(AHN,0),at.h,c,2],[flatBox(SOLID,1),at.h,c,2]],
    buildings:[{id:'pangyo-ahnlab',name:'안랩 판교 사옥',title:'AhnLab Pangyo',h:53,lot:global(site.origin,rect(-46.5,-10,-39,38))},{id:'pangyo-solid-space',name:'쏠리드스페이스',title:'Solid Space',h:53,lot:global(site.origin,rect(10.4,46.5,-38,38))}],
    notes:'Original procedural model of twin offices. Plans, 53 m and 10 storeys follow OpenStreetMap (OpenStreetMap contributors, ODbL). The bent blue glass, the slanted pale line and the slanted columns follow published photographs, looked at only. Storey heights, the course of the line, the bridge between the twins, court, rooms and lights are estimates.'};
}

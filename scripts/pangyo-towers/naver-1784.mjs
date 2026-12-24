// Naver 1784 (2022) in Jeongja-dong, south of the Green Factory.
// Lot, 135 m and 29 storeys: OpenStreetMap (ODbL). The tower on the west side, its double skin of pale glass with white
// louvres that open and close, the plant storeys halfway up, the well in the roof and the dark east wing follow
// photographs and satellite imagery that were looked at, never copied. Plan of the tower inside the lot, storey heights,
// the state of the louvres, rooms, planting and lights are estimates.
import { hash, mix, pair, pack, rect, shrink, towerKit } from './kit.mjs';

const {floor,round,max,min}=Math;
export const site={id:'bundang-1784',name:'네이버 1784',title:'Naver 1784',asset:'1784 office tower, Bundang (분당 1784)',origin:[11225.6,23035.3],h:135,seed:84};
const TOWER=rect(-50,14.5,-15.5,38), EAST=rect(24.5,49,-37,29), LINK=rect(14.5,24.5,3,20);
const LOBBY=9.2, F=4.3, N=28, TOP=LOBBY+N*F, PLANT=[12,13], ETOP=26, EF=5.2;

export async function build(at,G) {
  const k=towerKit(at,[['silver',[176,182,184]],['steel',[146,152,155]],['coal',[62,64,67]],['name',[84,150,104],[96,240,140]],['green',[78,106,82]],['solar',[30,38,58]],['concrete',[152,151,146]],['mark',[196,190,160]]],{glass:0xb9ccd2,opacity:.36,mirror:.7,lit:.4,units:220,room:[112,124,128]});
  const {cell,uv,png,strip,put,face,rooms,panels,glazing,bars,line,flat,ribbon,parapet,sides,detail,pave,beam,box,hedge,drum,write,world}=k;
  // White upright louvres in four states, from closed to nearly edge on. 3 m wide, one storey high.
  [9,7,4.6,2.6].forEach((wide,n)=>cell('fin'+n,n*62,190,58,58,(u,v,i,j)=>{
    const a=i%9.65,fin=a<wide,shade=fin?1.02-.2*(a/9.65):1, on=hash(n,3)>.4;
    const back=v<.13?[118,126,128]:mix([92,106,112],[44,52,56],v), day=fin?[196,201,203].map(c=>c*shade*(.97+.05*hash(floor(i/9.65)+n*9,1))):back;
    return pair(day,fin?[150,140,112].map(c=>c*(on?.55-.2*v:.05)):on?mix([238,224,188],[120,106,82],v):[8,10,12]);
  }));
  cell('plant',252,190,124,58,(u,v,i,j)=>{const a=j%5.8;return pair(a<1.6?[72,78,80]:mix([190,194,195],[156,161,163],a/5.8).map(c=>c*(i%31<1?.7:1)),[4,5,5]);});
  // The dark wing: level blades with a strip of window behind, 12 m by one storey.
  cell('blade',0,250,248,62,(u,v,i,j)=>{const a=j%5.2,joint=i%31<1,win=v>.3&&v<.72; const lit=win&&hash(floor(i/62),5)>.5;
    return pair(a<2?(win?[34,40,44]:[30,31,33]):mix([98,100,103],[74,76,79],a/5.2).map(c=>c*(joint?.6:.95+.09*hash(floor(i/31),2))),a<2?lit?[116,100,72]:[6,7,8]:[8,8,9]);});
  const W=ring=>ring.map(world), ring=W(TOWER);
  sides(ring).forEach((s,n)=>{
    const L=s.length;
    for(let j=0;j<N;j++) {
      const y=LOBBY+j*F,Y=y+F;
      if(PLANT.includes(j)){for(let a=0;a<L-.05;a+=6)put(s,a,min(L,a+6),y,Y,-.18,'plant',0,(min(L,a+6)-a)/6);}
      else {
        rooms(s,0,L,y+.1,Y,1.5); s.cap(0,L,y+.1,-1.5,0,uv('frame'));
        const busy=hash(n*17+floor(j/3),5)*.3;
        panels(s,0,L,y+.2,Y,{widths:[1.5,3,3],d:.42,bar:'silver',barWidth:.06,pick:(t,c,q)=>{const v=t+busy+(hash(floor(c/11)+n*5,floor(j/4))-.5)*.5;return v>.98?'':'fin'+min(3,max(0,floor(v*4.1)));}});
        glazing(s,0,L,y+.2,Y,6);
      }
      s.surface(0,L,y-.12,y+.2,.16,uv('silver')); s.cap(0,L,y-.12,.16,0,uv('steel')); s.cap(0,L,y+.2,0,.16,uv('silver'));
    }
    for(let a=0;a<L-.05;a+=6)put(s,a,min(L,a+6),TOP+.2,at.h-.3,-.1,'fin'+(floor(a/6+n)%3),0,(min(L,a+6)-a)/6); glazing(s,0,L,TOP+.2,at.h-.3,12);
    s.surface(0,L,TOP-.12,TOP+.2,.16,uv('silver')); s.extrusion(0,L,at.h-.3,at.h,-.1,.2,uv('white'));
  });
  ring.forEach((p,i)=>k.corner(ring[(i+3)%4],p,ring[(i+1)%4],LOBBY,at.h,.55,'silver'));
  parapet(ring,TOP,at.h,'white',.6);
  // Roof with a square well in the middle, solar panels, plant and a landing deck.
  { const y=TOP,[a,b,c,d]=[-34,-10,3,21],R=shrink(TOWER,.6); for(const q of [rect(R[0][0],a,R[0][1],R[2][1]),rect(b,R[1][0],R[0][1],R[2][1]),rect(a,b,R[0][1],c),rect(a,b,d,R[2][1])])flat(W(q),y);
    const well=W(rect(a,b,c,d)); sides([...well].reverse()).forEach(s=>{for(let h=0;h<3;h++)for(let u=0;u<s.length-.05;u+=12)put(s,u,min(s.length,u+12),y-13+h*4.33,y-13+(h+1)*4.33,0,'room'+(h+floor(u/12))%4,0,(min(s.length,u+12)-u)/12);}); flat(well,y-13,'leaves');
    sides(well).forEach(s=>s.extrusion(0,s.length,y,y+1.1,-.1,.1,uv('white')));
    for(let i=0;i<5;i++){const x=-7+i*3.9,p=[[x,y+.6,-11],[x+2.7,y+1.6,-11],[x+2.7,y+1.6,17],[x,y+.6,17]].map(([u,h,v])=>[u+at.x,h,v+at.z]);face([p[0],p[3],p[2],p[1]],uv('solar'));face(p,uv('steel'));}
    box(W(rect(-6,9,22,33)),y,y+4.2,'white','roof'); box(W(rect(-47,-38,-10,30)),y,y+2.8,'steel','coal'); box(W(rect(-32,-14,25,33)),y,y+2.4,'silver','coal');
    const [u,v]=world([-23,-6]);drum(u,v,y,y+3.6,1,1,'steel','',8);drum(u,v,y+3.6,y+4,7.6,8,'steel','green',18);drum(u,v,y+4,y+4.04,5.2,5.2,'mark','green',18);
    for(let i=0;i<6;i++){const f=i*Math.PI/3;beam([u+6.6*Math.cos(f),y,v+6.6*Math.sin(f)],[u+6.6*Math.cos(f),y+3.7,v+6.6*Math.sin(f)],.26,'steel');} }
  // Open ground floor: thick round columns, the hall behind them.
  const hall=shrink(ring,4.2); ribbon(ring,shrink(ring,5.4),LOBBY-.12,'plant',6);
  sides(hall).forEach(s=>{const L=s.length;for(let a=0;a<L-.05;a+=12)put(s,a,min(L,a+12),0,LOBBY-.12,-.8,'lobby',0,(min(L,a+12)-a)/12);glazing(s,0,L,0,LOBBY-.12,4.5);detail(()=>{bars(s,0,L,0,LOBBY-.12,1.5);line(s,0,L,3.2,3.32,.08,'frame');line(s,0,L,6.2,6.28,.06,'frame');});});
  sides(shrink(ring,1.3)).forEach(s=>{const n=round(s.length/9);for(let i=0;i<n;i++){const [x,,z]=s.p(s.length*i/n,0);drum(x,z,-.6,LOBBY-.1,.62,.62,'concrete','',12);}});
  { const s=strip(world([-50,14]),world([-50,2])); s.extrusion(0,12,4.2,4.55,-4.2,2.4,uv('silver')); }
  // East wing and the glazed bridge to it.
  const east=W(EAST), foot=shrink(east,1.8); ribbon(east,shrink(east,3),EF,'plant',6);
  sides(east).forEach(s=>{const L=s.length;
    for(let j=0;j<4;j++)k.tiled(s,0,L,EF+j*EF,EF+(j+1)*EF,0,'blade',12,EF);
    detail(()=>{for(let y=EF+.1;y<ETOP;y+=.87){s.surface(0,L,y,y+.24,.2,uv('coal'));s.cap(0,L,y,.2,0,uv('frame'));s.cap(0,L,y+.24,0,.2,uv('coal'));}bars(s,0,L,EF,ETOP,6,{w:.12,d:.24});});
  });
  parapet(east,ETOP-1,ETOP,'coal'); flat(shrink(east,.35),ETOP-1,'roof');
  sides(foot).forEach(s=>{const L=s.length;for(let a=0;a<L-.05;a+=12)put(s,a,min(L,a+12),0,EF,-.9,'lobby',0,(min(L,a+12)-a)/12);glazing(s,0,L,0,EF,4.5);detail(()=>{bars(s,0,L,0,EF,1.6);line(s,0,L,2.8,2.9,.06,'frame');});});
  box(W(rect(27,46,-34,-18)),ETOP-1,ETOP-.4,'concrete','leaves'); hedge(W(rect(28,45,-33,-30)),ETOP-.4,.8,3); hedge(W(rect(28,31,-29,-19)),ETOP-.4,.8,5);
  for(let i=0;i<4;i++){const x=28+i*4.4,p=[[x,ETOP-.4,-14],[x+3,ETOP+.5,-14],[x+3,ETOP+.5,16],[x,ETOP-.4,16]].map(([u,h,v])=>[u+at.x,h,v+at.z]);face([p[0],p[3],p[2],p[1]],uv('solar'));face(p,uv('steel'));}
  box(W(rect(30,43,19,26)),ETOP-1,ETOP+1.8,'silver','roof');
  { const [a,b]=[strip(world([14.5,3]),world([24.5,3])),strip(world([24.5,20]),world([14.5,20]))];
    for(const s of [a,b]){for(let j=0;j<2;j++){rooms(s,0,10,EF+j*4.3,EF+(j+1)*4.3,.8);glazing(s,0,10,EF+j*4.3,EF+(j+1)*4.3,5);line(s,0,10,EF+j*4.3-.15,EF+j*4.3+.15,.12,'silver');}line(s,0,10,EF+8.5,EF+9.1,.12,'silver');detail(()=>bars(s,0,10,EF,EF+8.6,1.6));}
    flat(W(LINK),EF+9,'roof'); k.soffit(W(LINK),EF-.15,'steel'); }
  // The name at the upper left of the west and north sides.
  for(const i of [3,0]){const s=sides(ring)[i],K=.42;write((a,y)=>s.p(s.length-3-a,y,.36),'1784',K,TOP-1-K*11,'name',1.5);}
  const g=(x,z)=>G(x,z), covered=(x,z)=>x>-46&&x<10&&z>-11&&z<34||x>26&&x<47&&z>-35&&z<27;
  pave([-58,54,-39,41],g,covered);
  for(const [x0,x1,z0,z1] of [[-56,-54.2,-34,-14],[-56,-54.2,16,36],[-40,-12,-36,-33.6],[-8,18,-36,-33.6],[-36,-6,-27,-24.8],[16.5,22.5,24,36]]) {
    const q=rect(x0,x1,z0,z1),y=max(...q.map(p=>g(...p))); box(W(q),y-.5,y+.5,'concrete','leaves'); hedge(W(shrink(q,.15)),y+.45,.8,round(x0)+60);
  }
  const asset=await pack(k,()=>png({colours:256,dither:.6}));
  return {asset,
    coll:[{pts:shrink(TOWER,4.2),h:TOP},{pts:TOWER,low:LOBBY-.2,h:at.h},{pts:EAST,low:EF,h:ETOP},{pts:shrink(EAST,1.8),h:ETOP},{pts:LINK,low:EF-.2,h:EF+9}],
    far:[[TOWER,at.h,0x9aa5a9,2],[EAST,ETOP,0x55575a,10],[LINK,EF+9,0x8b969a,2]],
    buildings:[{...site,lot:rect(-57,51,-39,39).map(([x,z])=>[x+site.origin[0],z+site.origin[1]])}],
    notes:'Original procedural model. Lot, 135 m and 29 storeys follow OpenStreetMap (OpenStreetMap contributors, ODbL). The double skin with white louvres, plant storeys, roof well, dark east wing and open ground floor follow published photographs and satellite imagery, looked at only. The plan inside the lot, storey heights, louvre states, rooms, planting and lights are estimates. The name is set in plain block letters, no emblem.'};
}

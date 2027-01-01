// Hyundai Department Store Pangyo (2015).
// Plans of the three parts, 68 m and the low link: OpenStreetMap (ODbL). Blank blocks of beige stone and dark brown brick,
// the glazed band under the roof, slot windows, tall display windows and the thin upright lines of light follow
// photographs that were looked at, never copied. Where one block ends and the next begins, storey heights, the display
// behind the glass, roof gear and lights are estimates.
import { hash, mix, pair, pack, rect, shrink, towerKit } from './kit.mjs';

const {floor,round,min,max}=Math;
export const site={id:'pangyo-department-store',name:'현대백화점 판교점',title:'Hyundai Department Store Pangyo',asset:'Department store at Pangyo Station (판교역 백화점)',origin:[11832,19275],h:68,seed:27,
  // Walks without cars [x0, z0, x1, z1]: the yard layer would paint parking stalls on them.
  walks:[[11739,19176,11777,19376]],clear:[0,1,2,3,4,5,6,7,8,9,10].map(n=>[11758,19186+n*19,21])};
const T=pts=>pts.map(([x,z])=>[x-site.origin[0],z-site.origin[1]]);
const MAIN=T([[11790.7,19290.1],[11874.4,19289.9],[11874.5,19361.7],[11791.6,19362],[11791.6,19355],[11777.1,19355],[11777,19310.5],[11790.7,19310.4]]);
const NORTH=T([[11832.5,19188.4],[11876.8,19188.2],[11877,19270],[11867.2,19270],[11867.2,19277.1],[11832.8,19277.2]]);
const LINKS=[T([[11810,19188.5],[11832.5,19188.4],[11832.8,19290],[11790.7,19290],[11789.1,19270.9],[11788.8,19242.9],[11810.2,19242.8]]),T([[11832.8,19277.2],[11874.2,19277.1],[11874.3,19289.9],[11832.8,19290]])];
const G1=7.6, BAND=[57.5,62.5], NTOP=61, LOW=26;

export async function build(at,G) {
  const k=towerKit(at,[['beige',[178,166,148]],['brown',[86,66,55]],['bronze',[96,84,72]],['steel',[134,138,140]],['ray',[196,190,174],[255,232,186]],['name',[214,206,188],[255,240,210]],['concrete',[150,147,140]],['solar',[30,38,58]]],
    {glass:0x9ab0b6,opacity:.36,mirror:.6,lit:.62,warm:[246,218,168],units:300,room:[128,120,108]});
  const {cell,uv,png,put,face,rooms,glazing,bars,line,flat,parapet,sides,detail,pave,box,hedge,write,world}=k;
  // Beige stone, 12 m by 6 m, slabs of 1.2 by .6 m. Dark brick, 12 m by 6 m, laid in relief courses.
  cell('stone',0,190,248,124,(u,v,i,j)=>{const row=floor(j/12.4),c=floor((i+(row%2)*12.4)/24.8),x=(i+(row%2)*12.4)%24.8;return pair([184,172,153].map(q=>q*(j%12.4<1||x<1?.84:.96+.055*hash(c,row*3+1))*(.98+.04*hash(i,j))),[7,6,5]);});
  cell('brick',252,190,248,124,(u,v,i,j)=>{const row=floor(j/2),c=floor((i+(row%2)*3)/6);return pair(mix([72,54,46],[112,86,70],hash(c,row)).map(q=>q*(j%2<1?1:.88)*(floor(j/31)%2?1.05:.95)),[5,4,4]);});
  // Tall display windows of 6 by 6.4 m: a lit box with figures and hanging panels. No goods of any brand.
  for(let n=0;n<3;n++)cell('show'+n,n*84,318,80,80,(u,v,i,j)=>{
    const back=[[196,170,132],[150,164,166],[186,150,142]][n], frame=i<3||i>72||j<3, plinth=v>.86, fig=[[.62,.76],[.24,.7],[.3,.42]][n].some((c,q)=>{const d=Math.abs(u-c-.04*hash(n,q));return v>.44&&v<.86&&d<(v<.52?.022:v<.68?.05:.034);}), panel=v<.42&&u>.18+.2*n&&u<.42+.2*n;
    const day=frame?[84,74,64]:plinth?[170,160,146]:fig?mix(back,[60,56,60],.55+.25*hash(floor(u*6),n)):panel?[214,196,160]:mix(back,back.map(c=>c*.7),v);
    return pair(day,frame?[14,12,10]:day.map(c=>c*(fig?.8:1.25)));
  });
  const W=r=>r.map(world), clad=(s,l,r,y,Y,name,d=0)=>k.tiled(s,l,r,y,Y,d,name,12,6);
  // Slots: narrow upright windows cut into blank walls.
  function slots(s,l,r,y,Y,p,name='bronze') {for(let a=l+1.5;a<r-1.5;a+=3)for(let b=y;b<Y-4;b+=5.2){if(hash(round(a*3+s.dx*50),round(b*7))>p)continue;const h=3.4;put(s,a,a+.7,b+.9,b+.9+h,.03,'room'+floor(hash(a,b)*4),.1,.16);detail(()=>{s.surface(a-.12,a,b+.8,b+1+h,.07,uv(name));s.surface(a+.7,a+.82,b+.8,b+1+h,.07,uv(name));});}}
  const rays=(s,l,r,y,Y,step=9)=>{const n=max(1,round((r-l)/step));for(let i=1;i<n;i++){const c=l+(r-l)*i/n;s.surface(c-.07,c+.07,y+1.5*hash(i,3),Y-6*hash(i,5),.05,uv('ray'));}};
  // Shop front: display windows between stone piers under a bronze canopy.
  function front(s,l,r,Y,{canopy=true}={}) {
    const L=r-l,n=max(1,round(L/7.4)),w=L/n,door=n>4?floor(n*.55):-1; if(L<3)return clad(s,l,r,0,Y,'stone');
    for(let i=0;i<n;i++){const a=l+i*w,b=a+w; s.surface(a,a+.5,0,Y,0,uv('beige'));s.surface(b-.5,b,0,Y,0,uv('beige'));s.surface(a+.5,b-.5,0,.45,0,uv('bronze'));s.surface(a+.5,b-.5,Y-.7,Y,0,uv('beige'));
      put(s,a+.5,b-.5,.45,Y-.7,-.7,i===door?'lobby':'show'+floor(hash(i,round(l+s.dx*9))*3),0,i===door?.55:1); if(i===door){s.extrusion(a-.6,b+.6,4.7,5.1,-.1,3.4,uv('bronze'),uv('bronze'),uv('ray'));detail(()=>bars(s,a+.5,b-.5,.45,4.7,1.15,{w:.08,d:-.03}));}s.end(a+.5,.45,Y-.7,0,-.7,uv('ray'));s.end(b-.5,.45,Y-.7,-.7,0,uv('ray'));s.cap(a+.5,b-.5,.45,-.7,0,uv('bronze'));}
    glazing(s,l,r,.45,Y-.7,w,'glass',-.08); if(canopy)s.extrusion(l,r,Y-.35,Y,0,1.5,uv('bronze'));
  }
  // Main store: beige block, brown block that stands out of its south east corner, and the glazed band around both.
  const main=W(MAIN);
  sides(main).forEach((s,i)=>{const L=s.length;
    front(s,0,L,G1); clad(s,0,L,G1,BAND[0],'stone');
    rooms(s,0,L,BAND[0],BAND[1],1.4); s.cap(0,L,BAND[0],-1.4,0,uv('bronze')); glazing(s,0,L,BAND[0],BAND[1],6); detail(()=>bars(s,0,L,BAND[0],BAND[1],2)); line(s,0,L,BAND[0]-.35,BAND[0],.25,'bronze');
    clad(s,0,L,BAND[1],at.h,'stone',.05); if(L>10){rays(s,0,L,G1+3,BAND[0]-2);slots(s,0,L,G1+4,BAND[0]-4,i===0?.12:.2);}
  });
  k.corners(main,BAND[0],BAND[1],.8,'beige'); parapet(main,at.h-1.2,at.h,'beige',.4); flat(shrink(main,.4),at.h-1.2);
  { const b=W(rect(4,43.6,12.8,88)); sides(b).forEach((s,i)=>{if(i===3)return; const L=s.length; clad(s,0,L,13,53,'brick'); s.cap(0,L,53,-1.4,0,uv('brown')); s.cap(0,L,13,0,-1.4,uv('bronze')); if(i<3)slots(s,2,L-2,16,50,.14);
        // A great window with a lit frame looks out of the brick.
        const c=L*.36,w=11; if(i!==0){rooms(s,c,c+w,20,24.6,-.06);rooms(s,c,c+w,24.8,29.4,-.06);glazing(s,c,c+w,20,29.4,5.5,'glass',.12);for(const [l,r,y,Y] of [[c-.5,c+w+.5,19.5,20],[c-.5,c+w+.5,29.4,29.9],[c-.5,c,20,29.4],[c+w,c+w+.5,20,29.4]])s.extrusion(l,r,y,Y,0,.5,uv('ray'));detail(()=>bars(s,c,c+w,20,29.4,1.85,{d:.16}));}});
    const s=k.strip(world([4,88]),world([4,12.8])); s.surface(0,s.length,13,53,0,uv('brown')); }
  // North wing: a lower beige block with a dark belt, and the glazed link between the parts.
  const north=W(NORTH);
  sides(north).forEach((s,i)=>{const L=s.length; front(s,0,L,G1); clad(s,0,L,G1,17,'stone'); s.surface(0,L,17,17.3,.12,uv('bronze'));
    for(let a=0;a<L-.05;a+=12)put(s,a,min(L,a+12),17.3,24,.02,'brick',0,(min(L,a+12)-a)/12,0,1); line(s,0,L,24,24.4,.16,'bronze'); clad(s,0,L,24.4,NTOP,'stone'); if(L>10){rays(s,0,L,27,NTOP-3,7.5);slots(s,0,L,26,NTOP-6,.22);} s.surface(0,L,NTOP-.7,NTOP,.08,uv('beige'));});
  parapet(north,NTOP-1.2,NTOP,'beige',.4); flat(shrink(north,.4),NTOP-1.2);
  LINKS.forEach((q,n)=>{const r=W(q);sides(r).forEach((s,i)=>{const L=s.length,out=n?i===1:[0,3,4,5,6].includes(i);if(!out)return;front(s,0,L,G1);
      for(let j=0;j<4;j++){const y=G1+j*4.3;rooms(s,0,L,y,y+4.3,1.2);glazing(s,0,L,y,y+4.3,6);line(s,0,L,y-.12,y+.12,.12,'bronze');s.cap(0,L,y,-1.2,0,uv('bronze'));} clad(s,0,L,G1+17.2,LOW,'stone',.06); detail(()=>{if(L>4)bars(s,0,L,G1,G1+17.2,2,{w:.08});});});
    flat(r,LOW-.1,'paving');});
  for(const [x0,x1,z0,z1] of [[-40,-24,-28,-8],[-18,-4,-60,-36],[-18,-4,-30,-12]]){const q=W(rect(x0,x1,z0,z1));box(q,LOW-.1,LOW+.5,'concrete','leaves');hedge(W(rect(x0+.6,x1-.6,z0+.6,z0+3)),LOW+.5,.9,round(x0)+70);}
  // Roofs.
  const y=at.h-1.2; box(W(rect(-34,-8,24,50)),y,y+4,'steel','roof'); box(W(rect(10,34,24,40)),y,y+3.2,'beige','roof'); box(W(rect(12,30,56,76)),y,y+2.6,'steel','roof'); box(W(rect(6,38,-66,-40)),NTOP-1.2,NTOP+2.2,'steel','roof');
  for(let i=0;i<4;i++){const x=-36+i*5,r=[[x,y+.4,56],[x+3.4,y+1.5,56],[x+3.4,y+1.5,78],[x,y+.4,78]].map(([u,h,v])=>[u+at.x,h,v+at.z]);face([r[0],r[3],r[2],r[1]],uv('solar'));face(r,uv('steel'));}
  // Pavement on the street sides.
  const covered=(x,z)=>x>-52&&x<42&&z>16&&z<86||x>-20&&x<44&&z>-85&&z<16;
  pave([-60,48,-92,92],G,covered);
  for(const [x0,x1,z0,z1] of [[-58,-56.4,20,44],[-58,-56.4,52,74],[-28,-26.4,-80,-50]]){const q=rect(x0,x1,z0,z1),b=max(...q.map(p=>G(...p)));box(W(q),b-.5,b+.5,'concrete','leaves');hedge(W(shrink(q,.15)),b+.45,.8,round(z0)+99);}
  // Trees and benches of the walk past the station, an estimate.
  const trees=k.avenue([-87,-65],-84,92,13,G);
  const asset=await pack(k,()=>png({colours:256,dither:.6})), abs=r=>r.map(([x,z])=>[x+site.origin[0],z+site.origin[1]]);
  const M1=rect(-41,42.5,15,87),M2=rect(-55,-41,35.5,80),N=rect(.6,45,-86.7,2),L1=rect(-22,.6,-86.5,15),L2=rect(-43,-22,-32,15);
  return {asset,trees,coll:[{pts:M1,h:at.h},{pts:M2,h:at.h},{pts:rect(4,43.6,12.8,88),low:13,h:53},{pts:N,h:NTOP},{pts:L1,h:LOW},{pts:L2,h:LOW},{pts:rect(.6,42.3,2,15),h:LOW}],
    far:[[M1,at.h,0xa89c8a,10],[M2,at.h,0xa89c8a,10],[N,NTOP,0xa89c8a,10],[L1,LOW,0x8d8478,2],[L2,LOW,0x8d8478,2]],
    buildings:[{...site,lot:abs(rect(-56.5,46.5,-88.5,89))}],
    notes:'Original procedural model. Plans of the parts, 68 m and the low link follow OpenStreetMap (OpenStreetMap contributors, ODbL). Beige stone, dark brick, the glazed band, slot windows, display windows and lines of light follow published photographs, looked at only. The limits of the blocks, storey heights, displays, roof gear and lights are estimates.'};
}

// Naver Green Factory (2010) in Jeongja-dong with its east wing as renewed.
// Plan, 134 m and 28 storeys: OpenStreetMap (ODbL). The green louvres behind clear glass, the uneven panes, the brown
// screen that floats over the glass front of the wing and the gear on the roof follow photographs that were looked at,
// never copied. Storey heights, the number of louvres, lit rooms and everything behind the glass are estimates.
import { hash, mix, pair, pack, rect, shrink, towerKit } from './kit.mjs';

const {floor,round,max}=Math;
export const site={id:'bundang-green-factory',name:'네이버 그린팩토리',title:'Naver Green Factory',asset:'Green Factory office tower, Bundang (분당 그린팩토리)',origin:[11208,22972.8],h:134,seed:11};
const TOWER=rect(-32,31.4,-19.7,19.8), WING=[[9.6,-25.1],[68,-24.9],[68.4,19.3],[40.3,19.6],[40.1,-1.4],[31.5,-1.5],[31.5,-19.8],[9.6,-19.8]];
const LOBBY=8.4, N=27, F=4.5, TOP=LOBBY+N*F, WTOP=17.4, SCREEN=5.1;

export async function build(at,G) {
  const k=towerKit(at,[['green',[62,92,58]],['steel',[150,156,158]],['brown',[74,64,58]],['name',[196,200,198],[236,250,240]],['red',[132,62,52]],['solar',[30,38,58]],['concrete',[150,148,142]],['turf',[84,104,56]]],{glass:0x86aeb0,opacity:.44,mirror:.72,lit:.34,units:220});
  const {cell,uv,png,strip,put,face,rooms,panels,glazing,bars,fins,line,flat,ribbon,parapet,sides,detail,pave,beam,box,hedge,drum,write,world}=k;
  // Six kinds of louvre, 1.9 m wide and one storey high: the tone of the leaves and how far they stand open.
  const leaf=[[92,156,112],[126,178,110],[160,196,118],[80,134,114],[140,188,140],[178,204,136]];
  leaf.forEach((tone,n)=>cell('leaf'+n,n*62,190,58,58,(u,v,i,j)=>{
    const a=i%9,wide=[7,6,5,7,6,4][n],fin=a<wide,edge=a===0?1.22:a===wide-1?.72:1, rail=j<2||j>51;
    const day=rail?[52,66,56]:fin?tone.map(c=>c*edge*(.94+.1*hash(floor(i/9)+n*7,2))):[34,46,42];
    const on=n%3===0;                                                     // a third of them have a lit room behind
    return pair(day,rail?[8,12,9]:on?fin?tone.map(c=>c*.42):[226,214,170]:fin?tone.map(c=>c*.07):[8,11,12]);
  }));
  // The brown screen of the wing: level slats, joints every 3 m, a little light between them at night. 12 m by 3 m.
  cell('screen',0,250,248,62,(u,v,i,j)=>{const a=j%4,joint=i%62<1;return pair((a===3?[36,32,30]:mix([104,90,80],[84,74,67],a/2)).map(c=>c*(joint?.6:.93+.12*hash(floor(i/62)*3,floor(j/4)))),a===3?[52,42,28]:[9,7,6]);});
  cell('cedar',252,250,248,62,(u,v,i,j)=>{const row=floor(j/6),lamp=(i%62-31)**2+(j%31-15)**2<7;return pair(lamp?[240,232,208]:mix([150,104,66],[122,82,50],hash(row,floor((i+hash(row,2)*90)/80))).map(c=>c*(j%6<1?.72:1)),lamp?[255,240,204]:[96,64,36]);});
  const W=ring=>ring.map(world);

  // Tower. Rooms, louvres, glass: three layers with depth between them.
  const ring=W(TOWER);
  sides(ring).forEach((s,n)=>{
    const L=s.length;
    for(let j=0;j<N;j++) {
      const y=LOBBY+j*F,Y=y+F; rooms(s,0,L,y+.1,Y,1.3);
      const drift=hash(n*31+floor(j/2),5)*.24;                            // whole stretches are more open than others
      panels(s,0,L,y+.18,Y-.05,{widths:[1.45,1.95,2.6],d:.34,pick:(t,c,q)=>t<.5+drift+(hash(floor(c/9)+n*7,floor(j/3))-.5)*.4?'leaf'+floor(hash(q,41)**1.15*6):''});
      s.cap(0,L,y+.1,-1.3,0,uv('frame')); s.surface(0,L,y-.16,y+.14,.03,uv('frame')); detail(()=>s.surface(0,L,y+1.12,y+1.18,.03,uv('frame')));
      glazing(s,0,L,y+.14,Y-.16);
    }
    // The skin runs on past the roof as a screen of glass and louvres.
    panels(s,0,L,TOP+.14,site.h-.25,{widths:[1.95,2.6],d:.2,pick:(t,c,q)=>'leaf'+(1+2*floor(hash(q,3)*3))}); glazing(s,0,L,TOP+.14,site.h-.25,9);
    s.surface(0,L,TOP-.16,TOP+.14,.03,uv('frame')); s.surface(0,L,site.h-.25,site.h,.03,uv('steel'));
    detail(()=>bars(s,0,L,LOBBY,site.h,9.06,{w:.09,d:.05,name:'frame'}));
  });
  ring.forEach((p,i)=>k.corner(ring[(i+3)%4],p,ring[(i+1)%4],LOBBY,site.h,.5,'green'));
  parapet(ring,TOP,site.h,'steel',.45);
  flat(shrink(ring,.45),TOP);
  // Ground floor set back behind round columns.
  const hall=shrink(ring,3.2); ribbon(ring,shrink(ring,3.8),LOBBY-.16,'cedar');
  sides(hall).forEach(s=>{
    const L=s.length; for(let a=0;a<L-.05;a+=12)put(s,a,Math.min(L,a+12),0,LOBBY-.16,-.5,'lobby',0,(Math.min(L,a+12)-a)/12);
    glazing(s,0,L,0,LOBBY-.16,4.5,'dim'); detail(()=>{bars(s,0,L,0,LOBBY-.16,1.5,{w:.07});line(s,0,L,3.1,3.22,.08,'frame');});
  });
  { const r=shrink(ring,.9); sides(r).forEach(s=>{const n=round(s.length/9.06);for(let i=0;i<n;i++){const [x,,z]=s.p(s.length*i/n,0);drum(x,z,-.6,LOBBY-.1,.55,.55,'steel','',10);}}); }

  // East wing: the screen hangs over a glass floor that stands back 2.4 m.
  const wing=W(WING),deep=shrink(wing,2.4); ribbon(wing,shrink(wing,4.1),SCREEN,'cedar');
  sides(wing).forEach((s,i)=>{
    const L=s.length;
    k.tiled(s,0,L,SCREEN,WTOP,0,'screen',12,3); s.cap(0,L,WTOP,0,.12,uv('brown'));
    if(L>5)detail(()=>{for(let y=SCREEN+.2;y<WTOP;y+=.6){s.surface(0,L,y,y+.2,.14,uv('brown'));s.cap(0,L,y,.14,0,uv('frame'));}bars(s,0,L,SCREEN,WTOP,6,{w:.1,d:.17,name:'frame'});});
  });
  parapet(wing,WTOP-1.1,WTOP,'brown'); flat(shrink(wing,.35),WTOP-1.1,'paving');
  sides(deep).forEach(s=>{const L=s.length;if(L<1)return;
    for(let a=0;a<L-.05;a+=12)put(s,a,Math.min(L,a+12),0,SCREEN,-1.6,'lobby',.1,.1+.9*(Math.min(L,a+12)-a)/12);
    glazing(s,0,L,0,SCREEN,3); detail(()=>{bars(s,0,L,0,SCREEN,1.6,{w:.06});line(s,0,L,2.7,2.8,.06,'frame');});});
  for(const [x,z] of [[22,-24],[36,-24],[52,-24],[66.8,-23.6],[67,-10],[67.2,4],[67.2,18],[54,18.4],[41.6,18.4]]){const [a,b]=world([x,z]);drum(a,b,-.5,SCREEN,.32,.32,'brown','',8);}
  // Garden on the wing.
  for(const [x0,x1,z0,z1,h] of [[43,64,-21,-13,.5],[43,56,-8,2,.7],[59,65,-9,15,.6],[43,55,6,16,.5],[14,28,-23.4,-21.4,.6]]) {
    const q=W(rect(x0,x1,z0,z1)); box(q,WTOP-1.1,WTOP-1.1+h,'concrete','leaves'); if(z1-z0>5)hedge(W(rect(x0+1,x1-1,z0+1,z0+3.4)),WTOP-1.1+h,.8,x0);
  }
  // Tower roof: a green landing deck on steel, plant behind white screens, rows of solar panels.
  { const [a,b]=world([-17,0]); drum(a,b,TOP,TOP+3.2,1.2,1.2,'steel','',8); drum(a,b,TOP+3.2,TOP+3.6,9.4,9.8,'steel','green',20); drum(a,b,TOP+3.6,TOP+3.64,6.4,6.4,'name','green',20);
    for(let i=0;i<8;i++){const f=i*Math.PI/4;beam([a+8.4*Math.cos(f),TOP,b+8.4*Math.sin(f)],[a+8.4*Math.cos(f),TOP+3.3,b+8.4*Math.sin(f)],.28,'steel');}
    box(W(rect(-4,9,-12,12)),TOP,TOP+3.7,'white','roof'); box(W(rect(11,15,-14,-5)),TOP,TOP+2.6,'steel','frame'); box(W(rect(11,15,1,10)),TOP,TOP+2.6,'steel','frame');
    for(let i=0;i<4;i++){const x=17.5+i*3.2,p=[[x,TOP+.5,-15],[x+2.2,TOP+1.5,-15],[x+2.2,TOP+1.5,15],[x,TOP+.5,15]].map(([u,y,v])=>[u+at.x,y,v+at.z]);face([p[0],p[3],p[2],p[1]],uv('solar'));face(p,uv('steel'));}
    for(const x of [-28,-6]){const p=world([x,-16]),q=world([x,16]);beam([p[0],site.h-1,p[1]],[q[0],site.h-1,q[1]],.4,'white');} }
  // The name in plain block letters, high on the south and west sides.
  for(const [i,u] of [[2,2.5],[3,2.5]]){const s=sides(ring)[i],K=.2;write((a,y)=>s.p(s.length-u-a,y,.22),'GREEN FACTORY',K,TOP-1.2-K*11,'name',1.5);}
  // Forecourt: slabs, low walls with hedges, the canopy over the west door.
  const g=(x,z)=>G(x,z), covered=(x,z)=>x>-29&&x<66&&z>-16&&z<17&&!(x>31&&x<41&&z>0);
  pave([-40,74,-33,27],g,covered);
  for(const [x0,x1,z0,z1] of [[-38,-36.4,-29,-8],[-38,-36.4,8,24],[-28,-4,-30.6,-28.8],[20,60,-30.8,-29],[71,72.6,-24,-6],[71,72.6,2,18],[46,64,23,24.6]]) {
    const q=rect(x0,x1,z0,z1),y=max(...q.map(p=>g(...p))); box(W(q),y-.5,y+.55,'concrete','leaves'); hedge(W(shrink(q,.15)),y+.5,.75,round(x0));
  }
  { const s=strip(world([-32,6]),world([-32,-6])); s.extrusion(0,12,4.1,4.4,-3.2,2.6,uv('steel'),uv('steel'),uv('cedar')); }
  const asset=await pack(k,()=>png({colours:256,dither:.6})), dark=0x3e5c50;
  return {asset,
    coll:[{pts:shrink(TOWER,3.2),h:site.h},{pts:TOWER,low:LOBBY-.2,h:site.h},{pts:rect(40.2,68.2,-25,19.4),low:SCREEN,h:WTOP},{pts:rect(42.6,65.8,-22.6,17),h:WTOP},{pts:rect(9.6,40.2,-25,-19.8),low:SCREEN,h:WTOP},{pts:rect(31.5,40.2,-19.8,-1.5),low:SCREEN,h:WTOP},{pts:rect(12,42.6,-22.6,-19.9),h:WTOP},{pts:rect(33.9,42.6,-19.9,-3.9),h:WTOP}],
    far:[[TOWER,site.h,dark,2],[rect(40.2,68.2,-25,19.4),WTOP,0x5a5049,10],[rect(9.6,40.2,-25,-1.5),WTOP,0x5a5049,10]],
    buildings:[{...site,lot:[[-34,-28],[70.5,-28],[70.5,21.5],[-34,21.5]].map(([x,z])=>[x+site.origin[0],z+site.origin[1]])}],
    notes:'Original procedural model. Plan, 134 m and 28 storeys follow OpenStreetMap (OpenStreetMap contributors, ODbL). Green louvres behind clear glass, uneven panes, the brown screen of the renewed east wing and the roof follow published photographs, looked at only. Storey heights, louvre count, rooms, planting and lights are estimates. The name is set in plain block letters, no emblem.'};
}

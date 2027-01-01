// Nexon Korea and the NHN Play Museum, neighbours on Pangyo-ro 256beon-gil in the Techno Valley.
// Plans, 48 and 57 m and 10 storeys: OpenStreetMap (ODbL). The long slab with level bands over a glass base, and the cube
// of teal and blue panes that stands on tall slanted white columns follow photographs that were looked at, never copied.
// Storey heights, the mix of panes, columns, rooms, forecourt and lights are estimates.
import { global, hash, inside, pair, pack, rect, rounded, shrink, towerKit } from './kit.mjs';

const {floor,round,min}=Math;
export const site={id:'pangyo-museum-offices',name:'넥슨과 NHN 판교 사옥',title:'Nexon and NHN in Pangyo',asset:'Two office buildings, Pangyo Techno Valley (판교테크노밸리 사옥 두 채)',origin:[11093,18308],h:57,seed:33,
  // Walks without cars [x0, z0, x1, z1]: the yard layer would paint parking stalls on them.
  walks:[[11093,18325,11176,18396]]};
const NEXON=rect(-72.3,34.5,-77.2,-35),NHN=rect(9.4,73.2,28,78.6);
const N0=13.6,N1=16.2,NF=4.05,NN=7,NT=N1+NN*NF, C0=12.8,CF=4.2,CN=10,CT=C0+CN*CF;

export async function build(at,G) {
  const k=towerKit(at,[['silver',[178,184,187]],['steel',[128,134,138]],['pearl',[184,187,188]],['teal',[70,128,132]],['navy',[44,72,106]],['solar',[30,38,58]],['concrete',[152,151,147]],['name',[196,200,202],[236,242,246]],['rim',[196,200,200],[190,206,214]]],
    {glass:0x7fa6bf,opacity:.42,mirror:.72,lit:.45,units:300,room:[98,118,130]});
  const {cell,uv,png,put,curtain,lobby,rooms,glazing,bars,line,flat,ribbon,soffit,corners,parapet,sides,detail,pave,drum,beam,write,world,solar,plant,planter}=k;
  cell('band',0,190,248,24,(u,v,i,j)=>pair([176,182,186].map(c=>c*(i%62<1?.74:j<2?1.05:j>21?.8:.97+.05*hash(floor(i/62),3))),[7,7,8]));
  cell('vent',0,218,248,40,(u,v,i,j)=>pair([132,138,142].map(c=>c*(j%4<1.4?.55:1)*(i%62<1?.7:1)),[4,4,5]));
  cell('panel',252,190,248,62,(u,v,i,j)=>pair([186,189,190].map(c=>c*(i%31<1||j%31<1?.8:.97+.05*hash(floor(i/31),floor(j/31)))),[7,7,8]));
  const W=q=>q.map(world);
  // Nexon: three storeys of clear glass, a white belt, seven storeys of level bands with a slim shade on each.
  const nexon=W(rounded(NEXON,{0:2.4,1:2.4,2:2.4,3:2.4},3)),foot=shrink(nexon,1.4);
  sides(foot).forEach(s=>{const L=s.length;if(L<2){k.skin(s,0,L,0,N0);rooms(s,0,L,0,N0,.2);return;}
    for(let a=0;a<L-.05;a+=12)put(s,a,min(L,a+12),0,4.8,-1.6,'lobby',0,(min(L,a+12)-a)/12);for(const y of [5,9.3])rooms(s,0,L,y,y+4.3,1.6);for(const y of [4.8,9.1]){s.cap(0,L,y,-1.6,0,uv('silver'));s.surface(0,L,y-.12,y+.2,.04,uv('frame'));}
    glazing(s,0,L,0,4.7,6);glazing(s,0,L,5,9,6);glazing(s,0,L,9.3,N0,6);detail(()=>{bars(s,0,L,0,N0,2,{w:.07,d:.05});});});
  ribbon(nexon,shrink(nexon,2.6),N0,'panel');
  sides(nexon).forEach(s=>{const L=s.length;for(let a=0;a<L-.05;a+=12)put(s,a,min(L,a+12),N0,N1,.1,'panel',0,(min(L,a+12)-a)/12,0,.65);
    curtain(s,N1,NF,NN,{sill:'band',low:1.35,out:.1}); for(let j=0;j<NN;j++){const y=N1+j*NF+1.35;s.surface(0,L,y,y+.14,.6,uv('silver'));s.cap(0,L,y,.6,.1,uv('steel'));s.cap(0,L,y+.14,.1,.6,uv('silver'));}
    for(let a=0;a<L-.05;a+=12)put(s,a,min(L,a+12),NT,48,.1,'band',0,(min(L,a+12)-a)/12);});
  flat(shrink(nexon,.35),NT+.1); parapet(nexon,NT,48,'silver');
  plant(rect(-50,-14,-68,-46),NT,NT+4.2); plant(rect(-6,8,-66,-48),NT,NT+3); solar([12,32,-72,-42],NT,5); solar([-69,-54,-72,-42],NT,4);
  // Entrance portal and a row of slim columns on the south side.
  { const s=sides(W(NEXON))[2];s.extrusion(44,62,4.6,5.2,-1.2,4.2,uv('pearl'),uv('pearl'),uv('panel'));for(const a of [45,61])beam(s.p(a,-.4,3.8),s.p(a,4.7,3.8),.3,'pearl',8);
    for(let i=0;i<=12;i++){const [x,,z]=s.p(3+i*(s.length-6)/12,0,-.75);drum(x,z,-.4,N0+.05,.3,.3,'pearl','',8);} }

  // NHN: panes of three blues and a clear one, no two storeys alike, over an open hall between slanted columns.
  const cube=W(NHN),tints=[0x6aa9ae,0x5a8fb0,0x8fb8b4,0x7fa6bf];
  sides(cube).forEach((s,n)=>{
    for(let j=0;j<CN;j++){const y=C0+j*CF,Y=y+CF,L=s.length,c=round(L/3.2);rooms(s,0,L,y+.2,Y,1);s.cap(0,L,y+.2,-1,0,uv('frame'));
      for(let i=0;i<c;i++){const a=L*i/c,b=L*(i+1)/c,q=hash(i+n*40,j);if(q<.34)put(s,a,b,y+.2,Y,-.22,q<.2?'teal':'navy');if(i%2===0)glazing(s,a,min(L,b+L/c),y+.2,Y-.1,99,tints[floor(hash(i+7,j+n*9)*4)]);}
      s.surface(0,L,y-.1,y+.2,.06,uv('silver'));}
    line(s,0,s.length,CT,57,.12,'rim'); line(s,0,s.length,C0-.8,C0,.12,'rim'); detail(()=>bars(s,0,s.length,C0,CT,s.length/round(s.length/3.2)/2,{w:.07,d:.08,name:'silver'}));});
  corners(cube,C0,CT,.6); flat(shrink(cube,.4),CT); parapet(cube,CT,57,'silver',.45); soffit(cube,C0-.8,'panel');
  const hall=W(shrink(NHN,8)); lobby(hall,C0-.8,{rail:4,step:2.4});
  for(const [i,m] of [[0,5],[1,4],[2,5],[3,4]]){const s=sides(W(shrink(NHN,1.4)))[i];for(let j=0;j<=m;j++){const a=s.length*j/m,f=j%2?3.2:-3.2;if(i%2&&(!j||j===m))continue;beam(s.p(min(s.length,Math.max(0,a-f)),-.5,-1.2),s.p(min(s.length,Math.max(0,a+f*.3)),C0-.75,0),.8,'pearl',10);}}
  plant(rect(24,56,38,60),CT,CT+3.2); solar([14,34,64,75],CT,4); { const p=world([60,68]);drum(p[0],p[1],CT,CT+2.6,6.4,6.6,'steel','roof',16); }
  // Forecourts.
  const cover=[shrink(NEXON,3),shrink(NHN,11)],skip=(x,z)=>cover.some(q=>inside(q,x,z)); pave([-76,38,-81,-22],G,skip); pave([4,78,22,84],G,skip);
  for(const p of [[-68,-36,-29,-27],[-28,-8,-29,-27],[10,32,-29,-27],[-68,-44,-80,-78.6],[6,7.6,32,60],[75,76.6,34,72]])planter(p,G);
  // Raised lawn with a low concrete seat in front of the slab.
  { const q=rect(-66,-24,-25.6,-22.6),y=Math.max(...q.map(p=>G(...p)));k.box(W(q),y-.5,y+.35,'concrete','leaves'); }
  const asset=await pack(k,()=>png({colours:256,dither:.6}));
  return {asset,coll:[{pts:shrink(NEXON,1.4),h:48},{pts:NEXON,low:N0,h:48},{pts:shrink(NHN,8),h:57},{pts:NHN,low:C0-.8,h:57}],
    far:[[NEXON,48,0x8196a3,2],[NHN,57,0x5c8a96,2]],
    buildings:[{id:'pangyo-nexon',name:'넥슨코리아 판교 사옥',title:'Nexon Korea Pangyo',h:48,lot:global(site.origin,rect(-74.5,36.5,-79,-26))},{id:'pangyo-nhn-play-museum',name:'NHN 플레이뮤지엄',title:'NHN Play Museum',h:57,lot:global(site.origin,shrink(NHN,-2.5))}],
    notes:'Original procedural model of two neighbouring offices. Plans, 48 and 57 m and 10 storeys follow OpenStreetMap (OpenStreetMap contributors, ODbL). Level bands over a glass base and the cube of coloured panes on slanted columns follow published photographs, looked at only. Storey heights, the mix of panes, columns, forecourt, rooms and lights are estimates.'};
}

// Buildings round Seoul Plaza in two models with one draw each. East: President Hotel, the brown office block beside it and the Westin
// Josun hotel. North: Korea Press Center and Koreana Hotel.
// Outlines and storeys are mapped (OpenStreetMap contributors, ODbL). Bays, bands, screens, crowns, slots and lettering follow photographs
// on Wikimedia Commons (looked at, never copied). The map gives the President Hotel 90 m for podium and tower alike. The place and the
// height of its tower (about 102 m, 31 storeys) and the height of the press centre (about 85 m, 21 storeys) come from cameras fitted to
// those photographs, so they are estimates, like all sides that no photograph shows, roofs, doors, blinds and lit rooms.
import { hash, pack } from './namsan-hotels.mjs';
import { kit, mix, pair } from './severance-towers.mjs';
import { ringWalls, turn } from './ring-walls.mjs';

const {floor,round,min,max,hypot}=Math;
export const EAST=[155,165], NORTH=[-75,-140];
export const PODIUM=22.5, PRESIDENT=102, REAR=97, BROWN=55, WESTIN=56, LOBE=8, BALL=11, PRESS=85, KOREANA=84, WING=24;
const from=([X,Z])=>q=>turn(q.map(([a,b])=>[+(a-X).toFixed(2),+(b-Z).toFixed(2)])), east=from(EAST), north=from(NORTH);

export const PODIUMRING=east([[101,97.8],[105.1,89.9],[106.6,87.2],[108.5,84.5],[110.5,82.1],[115.2,78.1],[119.1,76.4],[123.8,74.8],[128.3,74],[133.4,73.4],[143.1,73.2],[142.7,87.9],[141.9,116.9],[119.9,135],[112.7,111.9],[97.4,105.8]]);
// The tower stands square to the chord of the bow. Its rear half steps in, so that it stays on the lot.
const [ux,uz,vx,vz]=[.838,-.546,.546,.838], tower=(a,b)=>[107.4+a*ux+b*vx,101.4+a*uz+b*vz];
export const FRONTSLAB=east([tower(0,0),tower(33,0),tower(33,14),tower(0,14)]);
export const REARSLAB=east([tower(0,14),tower(23,14),tower(23,28),tower(0,28)]);
export const BROWNRING=east([[97.4,105.8],[82.8,133.5],[90.4,137.4],[92,134.4],[113.4,145.7],[116.3,140.4],[119.9,135],[112.7,111.9]]);
export const BROWNLOW=east([[92,134.4],[90.4,137.4],[88.3,142],[106.4,151.2],[113.4,145.7]]);
export const WESTINRING=east([[149.4,217.5],[147.5,235.5],[158,236.6],[161.8,237.9],[166.3,240.1],[169.5,242.1],[172.2,244.5],[174.9,247.1],[177.4,249.8],[180.1,253.3],[183.9,261.5],[202.4,254.3],[198.6,245.7],[197.6,241.7],[197.5,238],[197.9,233.8],[198.4,229.9],[199.4,225.5],[200.8,221.2],[202.5,217.6],[206.7,211.1],[191.5,200.5],[186.7,207.2],[183.9,210.1],[180.9,212.4],[177.1,214.5],[173.4,216.1],[169,217.3],[164.2,218.2],[159.3,218.5]]);
export const LOBERING=east([[147.5,235.5],[145,240.5],[143.2,245.4],[143.5,254],[146.9,260.6],[150.2,264],[158.4,269.1],[163.3,270.6],[168.4,271.2],[173.7,271],[177.6,269],[180.5,264.5],[183.9,261.5],[180.1,253.3],[174.9,247.1],[169.5,242.1],[161.8,237.9],[158,236.6]]);
export const BALLRING=east([[220.8,215],[215.6,212.4],[212.7,212.3],[209,213.5],[205.7,216.9],[202.4,224.3],[200.7,231.8],[200.2,236.3],[200.6,241],[201.6,245.5],[204.1,249.7],[208,252.2],[211.5,252.4],[215.8,250.9],[220,246.5],[222.5,242.3],[224.3,237.6],[225.1,232.4],[225.2,226.7],[224.2,222.1]]);
export const PRESSRING=north([[-25.9,-133.1],[-20.5,-133.3],[-1.2,-133.9],[-.8,-123.5],[3.7,-123.7],[5.2,-77.7],[-.6,-77.6],[-.3,-68],[-24.7,-67.3],[-25,-76.2],[-29.6,-76],[-31.1,-123],[-26.2,-123.2]]);
// The long side to the road is a shallow bow.
const bow=Array.from({length:7},(_,i)=>{const t=i/6;return [-108.7-.6*t+2.4*4*t*(1-t),-161.8-60.6*t];});
export const KOREANARING=north([[-128.5,-161.6],...bow,[-129,-222.2]]);
export const WINGRING=north([[-139,-163],[-128.5,-162.6],[-128.8,-195],[-137.8,-194.8],[-137.6,-180],[-139.6,-179.6]]);

const tools=(site,extra,rows)=>{const k=kit(site,extra,.5,rows,230,{detailWithin:200});return {...k,...ringWalls(k)};};
// Two drawings of a kind, each also seen turned round, look like four. seed 0 to 1.
const varied=put=>(s,l,r,y,Y,d,name,u,U,v,V,seed)=>{const n=floor(seed*4);put(s,l,r,y,Y,d,name+(n&1),n&2?1-u:u,n&2?1-U:U,v,V);};
const jitter=(c,a,b,n=.05)=>c.map(v=>v*(1-n/2+n*hash(a,b)));

export async function plazaEast(site) {
  const k=tools(site,[['cream',[205,194,170]],['white',[222,220,212]],['tan',[196,160,118]],['screen',[74,76,80]],['brick',[178,112,84]],['umber',[112,86,62]],['stone',[158,142,120]],['rose',[186,160,150]],['bronze',[74,62,54]],['roof',[122,122,118]],['name',[62,70,92],[236,240,255]],['letters',[226,222,214],[255,250,236]],['glass',[96,112,118],[150,140,116]]],142);
  const {cell,uv,png,strip,roof,put,world,detail,face,each,deck,plain,wrap,pick,facing,wall,rim,inner,sign,bow}=k, G=site.ground, y0=G-4, at=q=>q.map(world), look=varied(put);

  // ---- pictures ----
  for(let n=0;n<2;n++){
    // President Hotel: four bays of 3.3 m, two floors. Cream posts, a window band with blinds, a terracotta panel.
    cell('room'+n,n*126,0,124,62,(u,v,i,j)=>{const a=i%31,b=j%31,bay=floor(i/31)+n*4,row=floor(j/31)+n*2;
      if(a<4||a>28)return pair([222,214,198].map(c=>c*(a===28||a===3?.9:1)),[6,6,6]);
      if(b<2||b===18)return pair([226,220,206],[6,6,6]);
      if(b>18)return pair(jitter([184,116,88],bay,row),[6,4,3]);
      const q=(b-2)/16, blind=hash(bay,row)>.45?.3+.6*hash(row,bay+3):0, bar=a===16||a===10, on=hash(bay,row+50)>.5;
      return pair(bar?[196,196,190]:q<blind?mix([176,176,166],[204,200,186],hash(bay,row+9)):mix([122,138,146],[58,66,74],q),bar?[14,13,12]:on?mix([248,226,180],[140,116,82],q):[8,10,13]);});
    // Brown block: two bays of 5.2 m, two floors. A dark window with bars in umber stone.
    cell('brown'+n,252+n*126,0,124,62,(u,v,i,j)=>{const a=i%62,b=j%31,bay=floor(i/62)+n*2,row=floor(j/31)+n*2;
      if(a<11||a>50)return pair(jitter(b<8||b>25?[166,150,126]:[126,98,72],bay+a%3,row),[5,5,4]);
      if(b<8)return pair([170,154,130].map(c=>c*(b===7?.86:1)),[5,5,4]);
      if(b>24)return pair(jitter([118,90,66],bay,row),[5,4,3]);
      const bar=(a-11)%13===0||b===13||b===24, room=hash(bay+7,row+n)>.42, q=(b-8)/16;
      return pair(bar?[152,142,124]:mix([98,122,124],[36,46,52],q*.8+.2*hash(floor((a-11)/13),row)),bar?[10,10,9]:room?(b<11?[250,248,236]:mix([206,200,176],[112,106,88],q)):[8,11,14]);});
    // Westin Josun: four bays of 3 m, two floors. Deep square windows in rose grey frames.
    cell('guest'+n,n*126,64,124,60,(u,v,i,j)=>{const a=i%31,b=j%30,bay=floor(i/31)+n*4,row=floor(j/30)+n*2;
      if(a<3||a>27)return pair([168,146,136].map(c=>c*(a<3?1:.94)),[9,7,6]);
      if(b<4)return pair([186,164,152],[10,8,7]); if(b<6||a<5)return pair([92,78,72],[5,4,4]);
      if(b>25)return pair([122,106,98],[7,6,5]);
      const q=(b-6)/20, drawn=hash(bay,row)>.4&&(a<12||a>21), on=hash(bay+3,row+20)>.45;
      return pair(a===16?[70,62,58]:drawn?[196,186,168]:mix([104,112,118],[44,50,58],q),a===16?[12,10,8]:on?mix([255,228,164],[160,120,66],q):[9,9,12]);});
  }
  // Perforated screen of the podium, 6 m by 3 m, with a plain band below; the same in dark metal.
  const holes=(solid,hole,band)=>(u,v,i,j)=>{if(j>(band?25:29))return pair(solid.map(c=>c*(j===26?.85:1.04)),[8,7,5]);
    const r=floor(j/5), a=(i+(r%2)*3)%6, b=j%5, open=a>0&&a<5&&b>0&&b<4&&!((a===1||a===4)&&(b===1||b===3));return pair(open?hole:jitter(solid,i>>3,j>>3),open?[34,27,16]:[8,7,5]);};
  cell('mesh',252,64,60,30,holes([200,162,118],[84,66,48],true)); cell('metal',314,64,60,30,holes([104,106,110],[44,46,50],false));
  cell('shops',252,96,124,28,(u,v,i,j)=>{const a=i%31,post=a<2;return pair(j<9?[52,50,50]:post?[60,58,56]:mix([92,108,114],[40,46,52],v),j<9?[8,8,8]:post?[14,13,12]:j<13?[255,246,220]:mix([206,190,150],[96,84,60],v));});
  // Tall panes under the roof: 6.6 m.
  cell('top',376,64,62,30,(u,v,i,j)=>{const post=i<4||i>58,bar=i%9===0||j===9;return pair(post||j<1?[216,208,192]:bar?[176,176,170]:mix([134,152,160],[66,78,86],v),post||j<1?[6,6,6]:bar?[16,15,13]:mix([232,214,170],[128,112,82],v));});
  cell('blank',440,64,62,30,(u,v,i,j)=>pair(i%21<1||j%10<1?[176,166,144]:jitter([206,195,170],floor(i/21),floor(j/10)),[6,6,5]));
  cell('rosy',378,96,62,30,(u,v,i,j)=>pair(i%31<1||j%15<1?[156,132,124]:jitter([188,162,152],floor(i/31),floor(j/15)),[16,12,11]));
  cell('led',442,96,66,28,(u,v,i,j)=>{const d=v>.74-.1*Math.sin(u*5)?mix([58,112,78],[34,74,60],v):mix([72,150,176],[178,204,204],v);return pair(d,d.map(q=>q*.95));});

  // ---- President Hotel: a bowed podium behind a perforated screen, a tower of thirty-one storeys ----
  {
    const q=at(PODIUMRING), top=G+PODIUM;
    // The walls of the bow in one run: the outline starts anew somewhere on it.
    const ends=[[101,97.8],[143.1,73.2]].map(([a,b])=>PODIUMRING.findIndex(p=>hypot(p[0]-a+EAST[0],p[1]-b+EAST[1])<.05)), n=q.length;
    const run=(a,b)=>Array.from({length:(b-a+n)%n},(_,i)=>(a+i)%n), way=[run(...ends),run(ends[1],ends[0])].find(r=>r.length===10), arc=way.map(i=>[wall(q,i),i]);
    const on=new Set(arc.map(([,i])=>i));
    plain(q,y0,G,'umber'); wrap(q,G,G+5.6,()=>'shops',16); each(q,s=>s.extrusion(0,s.length,G+5.4,G+6.2,0,.5,uv('bronze')));
    // The screen stands off the wall, framed in white; dark metal closes the rest.
    for(let j=0;j<4;j++){const y=G+6.6+j*3.6;wrap(q,y,y+3.6,()=>'mesh',6,1,i=>!on.has(i));}
    wrap(q,G+6.2,top-1.5,()=>'metal',9,1,i=>on.has(i)); plain(q,top-1.5,top,'white');
    for(const [s] of arc){s.surface(0,s.length,G+6.2,G+6.6,0,uv('white'));
      s.extrusion(0,s.length,G+20.9,G+21.5,0,.45,uv('white')); s.extrusion(0,s.length,G+6.1,G+6.6,0,.45,uv('white'));}
    const s0=arc[0][0], s1=arc.at(-1)[0]; s0.extrusion(0,.7,G+6.1,G+21.5,0,.5,uv('white')); s1.extrusion(s1.length-.7,s1.length,G+6.1,G+21.5,0,.5,uv('white'));
    rim(q,top,.5,1.1,'white');
    bow(arc.map(([s])=>s),'PRESIDENT',.15,G+20.95,'name',1.6,.7,1);

    const f=at(FRONTSLAB), r=at(REARSLAB), H=G+PRESIDENT, S=2.95, sill=top-1.1, rows=23, crown=sill+rows*S; // two high floors above the rooms
    const face0=facing(FRONTSLAB,-.545,-.838), side=facing(FRONTSLAB,-.838,.546);
    each(f,(s,i)=>{const L=s.length;
      if(i===face0){
        for(let j=0;j<rows;j+=2){const h=min(2,rows-j);for(let a=0;a<L-.1;a+=13.2){const b=min(L,a+13.2);look(s,a,b,sill+j*S,sill+(j+h)*S,0,'room',1-(b-a)/13.2,1,h===2?0:.5,1,hash(a,j+3));}}
        for(const [y,Y] of [[crown,crown+3.6],[crown+5,H-1.6]])for(let a=0;a<5;a++)put(s,a*L/5,(a+1)*L/5,y,Y,0,'top');
        for(const [y,Y] of [[crown+3.6,crown+5],[H-1.6,H]])s.surface(0,L,y,Y,0,uv('cream'));
        detail(()=>{for(let a=0;a<=10;a++)s.extrusion(max(0,a*L/10-.24),min(L,a*L/10+.24),sill,H-1.6,0,.42,uv('white'));s.extrusion(0,L,H-1.4,H-.1,0,.42,uv('cream'));s.extrusion(0,L,crown+3.7,crown+4.9,0,.3,uv('cream'));});
      } else for(let a=0;a<L-.1;a+=6.6)for(let y=sill;y<H-.1;y+=8.9){const b=min(L,a+6.6),Y=min(H,y+8.9);put(s,a,b,y,Y,0,'blank',0,(b-a)/6.6,0,(Y-y)/8.9);}
      if(i===side){ // a window at every stair landing, and the high panes of the two top floors round the corner
        for(let j=0;j<rows;j++)put(s,3.4,4.1,sill+j*S+1.2,sill+j*S+2.5,.03,'room'+(j%2),.3,.42,.1,.28);
        for(const [y,Y] of [[crown,crown+3.6],[crown+5,H-1.6]])put(s,L-6.4,L-.4,y,Y,.03,'top');}
    });
    rim(f,H,.45,1.2,'cream');
    const R=G+REAR, near=facing(REARSLAB,-.838,.546), back=facing(REARSLAB,.546,.838);
    each(r,(s,i)=>{const L=s.length;for(let a=0;a<L-.1;a+=6.6)for(let y=sill;y<R-.1;y+=8.9){const b=min(L,a+6.6),Y=min(R,y+8.9);put(s,a,b,y,Y,0,'blank',0,(b-a)/6.6,0,(Y-y)/8.9);}
      const bays=i===near?[[7.6,3.2],[3.2,3.2]]:i===back?[[3,13.2],[16.5,3.3]]:[];
      for(const [a,w] of bays)for(let j=0;j<rows-1;j+=2){const e=min(2,rows-1-j);look(s,a,min(L-.3,a+w),sill+j*S,sill+(j+e)*S,.03,'room',0,w/13.2,e===2?0:.5,1,hash(a+7,j));}});
    rim(r,R,.45,1.2,'cream');
    // The stair shaft stands out where the two halves meet.
    const s=wall(f,side), a=s.p(0,0,0), b=s.p(s.length,0,0), m=hypot(a[0]-r[0][0],a[2]-r[0][1])<hypot(b[0]-r[0][0],b[2]-r[0][1])?0:s.length;
    s.extrusion(m?m-1.4:0,m?m:1.4,sill,H-1.5,0,1.5,uv('cream'));
    detail(()=>{const c=inner(r,4.5);plain(c,R-1.2,R+2.4,'stone');deck(c,R+2.4);const e=inner(f,4.6);plain(e,H-1.2,H+1.8,'stone');deck(e,H+1.8);});
  }

  // ---- brown office block: umber stone, a video screen on the roof, a lower wing behind ----
  {
    const q=at(BROWNRING), H=G+BROWN, foot=5.4, S=(BROWN-foot-3)/13;
    const block=(q,floors,top)=>{
      plain(q,y0,G,'umber'); wrap(q,G,G+foot-.6,()=>'shops',20); plain(q,G+foot-.6,G+foot,'stone');
      for(let j=0;j<floors;j+=2){const y=G+foot+j*S,h=min(2,floors-j);each(q,(s,i)=>{const L=s.length,n=max(1,round(L/5.2)),w=L/n;
        for(let a=0;a<n;a+=2){const e=min(n,a+2);if(L<4.5)s.surface(0,L,y,y+h*S,0,uv('umber'));else look(s,a*w,e*w,y,y+h*S,0,'brown',1-(e-a)/2,1,h===2?0:.5,1,hash(a+i*5,j+1));}});}
      plain(q,G+foot+floors*S,top,'stone'); rim(q,top,.5,1,'stone');
      detail(()=>{for(let j=0;j<=floors;j++)each(q,s=>{const y=G+foot+j*S;s.surface(0,s.length,y-.16,y+.5,.14,uv('stone'));s.cap(0,s.length,y+.5,0,.14,uv('stone'));});});};
    block(q,13,H); block(at(BROWNLOW),5,G+foot+5*S+1.4);
    const s=wall(q,facing(BROWNRING,-.88,-.47)), L=s.length;
    s.extrusion(L*.42,L*.42+13,H+1.4,H+10,-4.4,-3,uv('bronze')); put(s,L*.42+.4,L*.42+12.6,H+1.8,H+9.6,-2.96,'led');
    for(const a of [1,6,11.4])s.extrusion(L*.42+a,L*.42+a+.5,H-1,H+1.4,-4,-3.4,uv('bronze'));
  }

  // ---- Westin Josun: a triangle with three hollow sides and three blank ends, a round restaurant and a round ballroom ----
  {
    const q=at(WESTINRING), foot=7.4, S=2.87, H=G+WESTIN, crown=G+foot+15*S;
    const ends=new Set(); each(q,(s,i)=>{if(s.length>17)ends.add(i);});
    plain(q,y0,G,'rose'); wrap(q,G,G+foot-.5,()=>'shops',14,1,i=>ends.has(i)); plain(q,G+foot-.5,G+foot,'rose');
    for(let j=0;j<15;j+=2){const y=G+foot+j*S,h=min(2,15-j);
      let run=0; // wrap() with half a picture for the odd floor
      each(q,(s,i)=>{if(ends.has(i))return;const L=s.length;for(let a=0;a<L-.01;){const t=floor((run+a)/12+1e-6),b=min(L,(t+1)*12-run),l=1-((run+a)/12-t),r=1-((run+b)/12-t);if(b-a>.02)look(s,a,b,y,y+h*S,0,'guest',max(0,r),min(1,l),h===2?0:.5,1,hash(t,j+11));a=max(b,a+.02);}run+=L;});}
    wrap(q,crown,crown+3.9,()=>'top',5.4); plain(q,crown+3.9,H,'bronze'); rim(q,H,.4,1,'bronze');
    detail(()=>{each(q,(s,i)=>{if(ends.has(i))return;const L=s.length;for(let j=0;j<=15;j++){const y=G+foot+j*S;s.surface(0,L,y-.14,y+.3,.32,uv('rose'));s.cap(0,L,y+.3,0,.32,uv('rose'));}});
      each(q,s=>{s.surface(0,s.length,crown+3.9,H,.3,uv('bronze'));s.cap(0,s.length,crown+3.9,.3,0,uv('bronze'));s.cap(0,s.length,H,0,.3,uv('bronze'));});});
    for(const i of ends){const s=wall(q,i),L=s.length;
      for(let a=0;a<L-.1;a+=6)for(let y=G;y<crown-.1;y+=5.74){const b=min(L,a+6),Y=min(crown,y+5.74);put(s,a,b,y,Y,0,'rosy',0,(b-a)/6,0,(Y-y)/5.74);}
      for(let j=0;j<15;j++)for(const a of [.35,L-1.55])put(s,a,a+1.2,G+foot+j*S+.7,G+foot+j*S+2.2,.03,'guest'+(j%2),.3,.42,.12,.4);}
    // The end towards the plaza carries the name, a glazed porch and its drive.
    const s=wall(q,facing(WESTINRING,.57,-.82)), m=s.length/2;
    sign(s,'THE WESTIN',.115,crown-6.6,'letters',.25,0,1.15); sign(s,'JOSUN',.115,crown-8.7,'letters',.25,0,1.15);
    s.extrusion(m-5.2,m+5.2,G+5,G+5.9,0,13,uv('bronze'),uv('glass'),uv('light'));
    detail(()=>{for(let d=1.5;d<13;d+=2.8)s.extrusion(m-5.1,m+5.1,G+5.9,G+6.15,d,d+.3,uv('bronze'));});
    for(const a of [m-4.9,m+4.2])s.extrusion(a,a+.7,G-3,G+5,11.6,12.3,uv('rose'));
    put(s,m-4,m+4,G+.05,G+4.4,.04,'shops',0,.5);
    for(const [ring,h] of [[LOBERING,LOBE],[BALLRING,BALL]]){const p=at(ring);
      plain(p,y0,G+.8,'rose'); wrap(p,G+.8,G+h-3.2,()=>'shops',15); wrap(p,G+h-3.2,G+h,()=>'rosy',7,.5); rim(p,G+h,.5,.7,'rose');
      detail(()=>each(p,s=>{s.extrusion(0,s.length,G+h-3.5,G+h-3.1,0,.35,uv('rose'));}));}
    // Glass lantern on the ballroom.
    const c=inner(at(BALLRING),6.5); plain(c,G+BALL-.7,G+BALL+1.4,'glass'); deck(c,G+BALL+1.4,'glass');
  }

  const asset=await pack(k,png);
  const solid=[[PODIUMRING,PODIUM-1.1],[FRONTSLAB,PRESIDENT-1.2],[REARSLAB,REAR-1.2],[BROWNRING,BROWN-1],[BROWNLOW,5.4+5*(BROWN-8.4)/13+.4],[WESTINRING,WESTIN-1],[LOBERING,LOBE-.7],[BALLRING,BALL-.7]];
  return {asset,coll:solid.map(([q,h])=>({pts:q,low:-6,h:+(G+h).toFixed(2)}))};
}

export async function plazaNorth(site) {
  const k=tools(site,[['tile',[176,171,161]],['joint',[150,146,140]],['black',[34,36,40]],['silver',[196,202,206]],['teal',[84,140,138],[70,120,116]],['steel',[104,110,116]],['roof',[122,122,118]],['name',[52,62,96],[236,240,255]],['letters',[92,88,80],[255,246,226]],['green',[96,116,104]]],116);
  const {cell,uv,png,put,world,detail,each,deck,plain,wrap,facing,wall,rim,inner,sign,column}=k, G=site.ground, y0=G-4, at=q=>q.map(world);

  cell('stone',126,0,124,36,(u,v,i,j)=>{const row=floor(j/6),a=(i+(row%2)*5)%10;return pair(j%6<1||a<1?[152,148,139]:jitter([180,175,165],floor((i+(row%2)*5)/10),row,.07),[7,7,7]);});
  for(let n=0;n<2;n++){
    // Dark glass between the piers of the press centre: one bay, four floors.
    cell('slot'+n,378+n*62,38,60,60,(u,v,i,j)=>{const b=j%15,row=floor(j/15)+n*4,bar=i%20<1,on=hash(row,n+floor(i/20)*3+4)>.45;return pair(b>10?[40,42,46]:bar?[58,60,64]:mix([84,92,100],[42,48,56],b/11),b>10||bar?[7,7,8]:on?(b<3?[255,250,236]:mix([214,206,184],[122,114,92],b/11)):[9,11,15]);});
    // Mirror glass towards the road: 12 m, two floors of 3.6 m, thin pale lines.
    cell('mirror'+n,n*126,38,124,60,(u,v,i,j)=>{const b=j%30,pane=floor(i/12),row=floor(j/30)+n*2,line=b<1,bar=i%12<1,on=hash(floor(pane/2)+n*9,row)>.62;
      const sky=mix([98,116,138],[58,72,92],v*.5+.4*hash(pane+n*11,row));return pair(line?[156,168,180]:bar?mix(sky,[60,72,90],.6):b>21?sky.map(c=>c*.86):sky,line||bar?[8,9,12]:b>21?[8,10,14]:on?mix([238,220,178],[126,108,78],b/21):[9,12,18]);});}
  cell('panel',252,38,124,60,(u,v,i,j)=>pair(i%21<1||j%20<1?[164,172,178]:jitter([206,212,216],floor(i/21),floor(j/20),.06),[9,10,12]));
  cell('fritted',252,0,60,36,(u,v,i,j)=>{const b=j%18;return pair(b<1?[176,182,186]:i%15<1?[130,140,146]:b<11?mix([104,122,132],[58,70,80],b/11):[186,192,196],b<11&&b>0&&hash(floor(i/15),floor(j/18))>.5?[206,190,150]:[8,9,11]);});
  cell('lobby',0,0,124,36,(u,v,i,j)=>{const a=i%31,post=a<2||j<2||j===14;return pair(post?[92,96,100]:mix([84,102,110],[38,46,52],v),post?[24,24,22]:j<6&&a>8&&a<24?[246,238,212]:mix([184,170,138],[84,74,58],v));});

  // ---- Korea Press Center: blank stone corners, tall piers with dark glass between them, a plain crown ----
  {
    const q=at(PRESSRING), H=G+PRESS, foot=8, crown=H-6.2, S=(PRESS-6.2-foot)/19;
    const south=facing(PRESSRING,0,1), west=facing(PRESSRING,-1,0), east=facing(PRESSRING,1,0), rear=facing(PRESSRING,0,-1);
    plain(q,y0,G,'tile');
    each(q,(s,i)=>{const L=s.length;
      const stone=(a,b,y,Y)=>{for(let l=a;l<b-.05;l+=10)for(let h=y;h<Y-.05;h+=6){const r=min(b,l+10),t=min(Y,h+6);put(s,l,r,h,t,0,'stone',0,(r-l)/10,0,(t-h)/6);}};
      if(![south,west,east,rear].includes(i)){stone(0,L,G,H);return;}
      const long=L>30, edge=long?4.6:1.1, n=long?13:8, w=(L-2*edge)/n;
      stone(0,edge,G,H); stone(L-edge,L,G,H); stone(edge,L-edge,crown,H);
      put(s,edge,L-edge,G,G+foot-1.4,-1.6,'lobby',0,min(1,L/40)); s.surface(edge,L-edge,G+foot-1.4,G+foot,0,uv('tile')); s.cap(edge,L-edge,G+foot-1.4,0,-1.6,uv('joint')); s.end(edge,G,G+foot-1.4,0,-1.6,uv('joint')); s.end(L-edge,G,G+foot-1.4,-1.6,0,uv('joint'));
      // Glass half a metre behind the piers. From far away the piers are flat on it.
      for(let a=0;a<n;a++)for(let j=0;j<19;j+=4){const y=G+foot+j*S,h=min(4,19-j);put(s,edge+a*w,edge+(a+1)*w,y,y+h*S,0,'slot'+floor(hash(a+i,j)*2),0,1,1-h/4,1);}
      for(let a=0;a<=n;a++){const l=max(edge,edge+a*w-.42),r=min(L-edge,edge+a*w+.42);s.surface(l,r,G,crown,.02,uv('tile'));}
      detail(()=>{for(let a=0;a<=n;a++){const l=max(edge-.3,edge+a*w-.42),r=min(L-edge+.3,edge+a*w+.42);s.extrusion(l,r,G,crown,0,.75,uv('tile'));}s.extrusion(edge-.3,L-edge+.3,crown,crown+.6,0,.75,uv('tile'));});
    });
    // Black joints where the bays stand out from the block.
    for(const i of [(south+1)%q.length,(south+q.length-1)%q.length]){const s=wall(q,i),L=s.length,[a,,b]=s.p(0,0,0),e=q[south],start=hypot(a-e[0],b-e[1])<.1||hypot(a-q[(south+1)%q.length][0],b-q[(south+1)%q.length][1])<.1;s.surface(start?L-1.5:0,start?L:1.5,G,H-4,.03,uv('black'));}
    rim(q,H,.5,1.3,'tile');
    const s=wall(q,west);
    s.extrusion(s.length*.3,s.length*.3+15,G+5.4,G+6.4,0,8,uv('steel'),uv('green'),uv('light')); for(const a of [1,13.4])s.extrusion(s.length*.3+a,s.length*.3+a+.6,G-2,G+5.4,7,7.6,uv('steel'));
    // The name runs down the narrow wall at the south-western corner.
    each(q,t=>{const [a,,b]=t.p(t.length/2,0,0),[X,Z]=world([-27.3-NORTH[0],-76.1-NORTH[1]]);if(hypot(a-X,b-Z)<.6)column(t,'한국프레스센터',.2,H-7,'name',t.length/2,.25,22,.9);});
    detail(()=>{const p=inner(q,7);plain(p,H-1.3,H+2.4,'joint');deck(p,H+2.4);});
  }

  // ---- Koreana Hotel: white panels with one glass slit to the south, a bowed mirror wall to the road ----
  {
    const q=at(KOREANARING), H=G+KOREANA, foot=6, S=(KOREANA-foot-2)/21;
    const south=facing(KOREANARING,0,1), rear=facing(KOREANARING,0,-1), west=facing(KOREANARING,-1,0), blank=new Set([south,rear]);
    plain(q,y0,G,'steel'); wrap(q,G,G+foot,()=>'lobby',24);
    const glass=i=>blank.has(i)||i===west;
    for(let j=0;j<21;j+=2){const y=G+foot+j*S,h=min(2,21-j);wrap(q,y,y+h*S,t=>'mirror'+floor(hash(t,j+5)*2),12,1,glass);const s=wall(q,west);for(let a=0;a<s.length-.1;a+=6){const b=min(s.length,a+6);put(s,a,b,y,y+h*S,0,'fritted',0,(b-a)/6,0,h/2);}}
    for(const i of blank){const s=wall(q,i),L=s.length;for(let a=0;a<L-.1;a+=12)for(let y=G+foot;y<H-2.1;y+=9){const b=min(L,a+12),Y=min(H-2,y+9);put(s,a,b,y,Y,0,'panel',0,(b-a)/12,0,(Y-y)/9);}}
    plain(q,H-2,H,'silver'); rim(q,H,.4,1.2,'silver');
    const s=wall(q,south), m=s.length/2; s.surface(m-1.5,m+1.5,G+20,G+69,.05,uv('teal'));
    detail(()=>{for(let y=G+20;y<G+69;y+=3.55)s.surface(m-1.5,m+1.5,y,y+.14,.08,uv('steel'));});
    sign(s,'KOREANA',.17,G+75.4,'letters',.4,0,1.2); sign(s,'HOTEL',.17,G+72.2,'letters',.4,0,1.2);
    // The dark notch under the roof: down from the edge near the southern corner, then level for two thirds of the wall.
    const walls=[];each(q,(t,i)=>{if(!glass(i))walls.push(t);}); const total=walls.reduce((a,t)=>a+t.length,0), first=walls[0].p(0,0,0), last=walls.at(-1).p(walls.at(-1).length,0,0), corner=s.p(0,0,0), corner2=s.p(s.length,0,0);
    const fromStart=min(hypot(first[0]-corner[0],first[2]-corner[2]),hypot(first[0]-corner2[0],first[2]-corner2[2]))<min(hypot(last[0]-corner[0],last[2]-corner[2]),hypot(last[0]-corner2[0],last[2]-corner2[2]));
    const band=(a,b,y,Y,name)=>{if(!fromStart)[a,b]=[total-b,total-a];let run=0;for(const t of walls){const l=max(0,a-run),r=min(t.length,b-run);if(r-l>.02){t.surface(l,r,y,Y,.05,uv(name));}run+=t.length;}};
    band(2.4,3.5,H-9.5,H-.1,'black'); band(2.4,42,H-9.5,H-7.6,'black'); band(total-1.3,total,G+foot,H,'silver');
    const w=at(WINGRING); plain(w,y0,G,'steel'); for(let y=0;y<WING-.1;y+=8)wrap(w,G+y,G+y+8,()=>'fritted',7); rim(w,G+WING,.4,.9,'silver');
    detail(()=>{const p=inner(q,5);plain(p,H-1.2,H+2.2,'steel');deck(p,H+2.2);});
  }

  const asset=await pack(k,png);
  const solid=[[PRESSRING,PRESS-1.3],[KOREANARING,KOREANA-1.2],[WINGRING,WING-.9]];
  return {asset,coll:solid.map(([q,h])=>({pts:q,low:-6,h:+(G+h).toFixed(2)}))};
}

// Towers at Hoehyeon junction in one model with one draw: MESA, Leaders View Namsan, the new wing of the Shinsegae main store and the two 32
// storey apartment towers behind Woori Bank.
// Outlines, heights and storeys are mapped (address map of the Ministry of the Interior and Safety, OpenStreetMap contributors, ODbL).
// Bays, bands, setbacks, crowns and lettering follow two photographs on Wikimedia Commons (looked at, never copied): one from the junction
// and one from above Namdaemun-ro. Sides that no photograph shows, roofs, doors, blinds, lit rooms and which arm of the western apartment
// tower is the high one are estimates.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair } from './severance-towers.mjs';
import { insetEach, turn } from './ring-walls.mjs';
import { jitter, shops, tools } from './cheonggye-towers.mjs';

const {abs,floor,hypot,max,min,sin,cos,atan2,PI,tan}=Math;
export const CENTRE=[270,800];
export const MESA=95, LEADERS=107, IRIS=108, STORE=90;
// Ground of each house over that of the model.
export const LEVEL={store:46.9,mesa:47,leaders:47.4,east:51,west:50.7}, BASE=48;
const local=([a,b])=>[+(a-CENTRE[0]).toFixed(2),+(b-CENTRE[1]).toFixed(2)];

// A ring of [x, z, kind of the wall that starts here], clockwise on the map.
export const typed=list=>{const q=list.map(([a,b])=>[a,b]), t=list.map(p=>p[2]??'');
  if(turn(q)===q)return {q,t}; const n=q.length; return {q:[...q].reverse(),t:q.map((_,i)=>t[(2*n-2-i)%n])};};
// Corner i as an arc of n walls of kind c.
const arc=(list,i,r,n,c)=>{const N=list.length,[x,z,k]=list[i],a=list[(i+N-1)%N],b=list[(i+1)%N],u=([X,Z])=>{const l=hypot(X-x,Z-z);return [(X-x)/l,(Z-z)/l];},[e,f]=u(a),[g,h]=u(b);
  const half=Math.acos(e*g+f*h)/2, t=r/tan(half), L=hypot(e+g,f+h), m=r/sin(half), cx=x+(e+g)/L*m, cz=z+(f+h)/L*m;
  const from=atan2(z+f*t-cz,x+e*t-cx); let turnBy=atan2(z+h*t-cz,x+g*t-cx)-from; turnBy=((turnBy+3*PI)%(2*PI))-PI;
  const out=[];for(let j=0;j<=n;j++){const w=from+turnBy*j/n;out.push([cx+r*cos(w),cz+r*sin(w),j<n?c:k]);}
  return [...list.slice(0,i),...out,...list.slice(i+1)];};
const along=([a,b],[c,d],m)=>{const l=hypot(c-a,d-b);return [a+(c-a)*m/l,b+(d-b)*m/l];};
// Every wall moved in by its own distance, which depends on its kind.
const shrink=({q,t},d)=>({t,q:insetEach(q,i=>d(t[i]))});

// ---- outlines ----
export const MESARING=typed(arc([[114.2,673.1,'north'],[170.4,659.2,'east'],[164.1,695.7,'south'],[115.5,693.6,'west']].map(([a,b,k])=>[...local([a,b]),k]),1,6,6,'round'));
const MUPPER=shrink(MESARING,k=>k==='north'?3.6:k==='round'?4.4:k==='east'?5:k==='south'?1:1.4);
// The western house of Leaders View. The other one is the same house turned half round about HUB.
const HUB=[237.6,814.8], half=([a,b,k])=>[2*HUB[0]-a,2*HUB[1]-b,k];
const LEADER=(()=>{const A=[257.5,787.9],B=[243.8,782.2],C=[209.9,791.9],D=[204.7,804.2],E=[225,812.6],F=[247.3,810.9];
  let l=[[...A,'end'],[...B,'stone'],[...along(B,C,9),'glass'],[...along(B,C,25),'slot'],[...along(B,C,27.6),'glass'],[...C,'glass'],[...D,'glass'],[...along(D,E,10.5),'inner'],[...E,'gap'],[...F,'side']];
  l=arc(l,6,4.5,3,'glass');return arc(l,5,4.5,3,'glass');})();
const put2=list=>typed(list.map(([a,b,k])=>[...local([a,b]),k]));
export const LEADERA=put2(LEADER), LEADERB=put2(LEADER.map(half));
// The upper storeys stand back from the glass, not from the stone wall beside the other house.
const LTOP=[[257.5,787.9,'end'],[243.8,782.2,'long'],[209.9,791.9,'tip'],[204.7,804.2,'inner'],[225,812.6,'gap'],[247.3,810.9,'side']], back=k=>({end:4.6,long:4,tip:6,inner:0,gap:0,side:.4})[k];
const LUPA=shrink(put2(LTOP),back), LUPB=shrink(put2(LTOP.map(half)),back);
export const LINK=put2([[229,811.9],[246,810.6],[246.2,817.7],[229.2,819]]);
// Apartment towers of three arms. The first arm is the high one: end, sides, foot.
export const EAST=put2([[380.9,879.1,'front'],[395.9,881.3,'flank'],[393.6,896.8,'wing'],[407.5,917.4,'tip'],[388,930.6,'wing'],[374,909.9,'wing'],[359.7,907.8,'tip'],[361.6,894.6,'wing'],[378.3,897,'flank']]);
export const WEST=put2([[314.5,902.1,'front'],[325.3,897.1,'flank'],[330.1,907.6,'wing'],[334.5,908.4,'wing'],[341.6,898.6,'tip'],[352.3,906.1,'wing'],[344.8,915.5,'wing'],[337.9,939.3,'tip'],[311.8,933.3,'wing'],[319.1,911.6,'flank']]);
export const EARM=put2([[380.9,879.1,'front'],[395.9,881.3,'flank'],[393.6,896.8,'back'],[378.3,897,'flank']]), WARM=put2([[314.5,902.1,'front'],[325.3,897.1,'flank'],[330.1,907.6,'back'],[319.1,911.6,'flank']]);
// The new wing of the store: a blank stone podium, offices set back on its roof. Distances run from the north eastern corner, west and in.
const onStore=(a,d)=>[297.4-.9979*a-.0646*d,656.9-.0646*a+.9979*d];
export const STORERING=put2([[297.4,656.9,'east'],[295.2,689.7,'plain'],[285.2,689,'plain'],[285.2,691.7,'plain'],[287.8,691.9,'plain'],[288.1,693,'south'],[242.1,717.8,'south'],[200.6,715,'west'],[204.7,650.9,'north']]);
export const OFFICES=put2([[...onStore(19,8),'east'],[...onStore(19,39),'south'],[...onStore(78,39),'west'],[...onStore(78,8),'north']]);
const STAIRS=put2([[...onStore(.3,3),'x'],[...onStore(.3,31),'x'],[...onStore(9,31),'x'],[...onStore(9,3),'x']]);
export const HEIGHTS={podium:45,ledge:64,mesaRoof:91.4,main:89.4,upper:102.2,wing:95.5,arm:103.8};

export async function hoehyeon(site) {
  const k=tools(site,[['stone',[172,164,154]],['band',[138,131,122]],['cream',[206,200,188]],['shade',[112,108,102]],['white',[222,224,220]],['silver',[196,202,202]],['teal',[86,122,124],[60,70,68]],['deep',[42,52,56],[8,9,10]],['orange',[222,86,48],[255,120,70]],['name',[56,60,64],[236,238,232]],['roof',[124,124,120]],['green',[74,96,56]],['metal',[92,98,100]],['basalt',[112,103,96]],['umber',[84,77,72]],['letters',[226,224,218],[244,242,234]]],176);
  const {cell,uv,png,put,world,detail,face,each,deck,plain,wall,rim,inner,bays,tile,wrap,strip,sign}=k, G=site.ground;
  const at=({q})=>q.map(world), ground=l=>G+l-BASE;

  // ---- pictures ----
  // MESA, two columns of 3.8 m by two storeys: slender eight sided panes in white frames, one above the other.
  const eight=(a,b,w,h)=>max(abs(a)-w,abs(b)-h,(abs(a)+abs(b)-(w+h-2.6))*.75);
  const joint=(i,j)=>jitter(j%4<1?[146,138,128]:[176,167,156],floor(i/31),floor(j/4),.05);
  const slot=(i,j)=>{const a=i%31-15,h=31,b=j<31?j-18:j-43,e=eight(a,b,5,11.6);if(e>0)return e<1?pair([92,86,80],[4,4,4]):pair(joint(i,j),[6,6,5]);
    if(e>-1.9)return pair([228,226,220],[13,13,12]); if(e>-3)return pair([58,60,62],[7,7,7]);
    const on=hash(floor(i/31)+3,floor(j/h)+5)>.45;return pair(mix([74,86,94],[34,40,46],(b+h/2)/h),on?mix([244,236,204],[150,134,98],(b+h/2)/h):[8,10,12]);};
  cell('pane',0,0,62,62,(u,v,i,j)=>slot(i,j));
  cell('small',63,0,62,30,(u,v,i,j)=>{const a=i%31-15,e=eight(a,j-14,5.4,7);return e>0?pair(joint(i,j),[6,6,5]):e>-1.9?pair([228,226,220],[13,13,12]):pair([48,56,62],hash(floor(i/31),8)>.5?[214,200,160]:[8,10,12]);});
  cell('grid',63,32,62,62,(u,v,i,j)=>{const a=i%10,b=j%20;return a>3&&b>2&&b<18?pair(mix([62,68,72],[34,38,42],b/18),hash(floor(i/10),floor(j/20))>.5?[196,180,142]:[8,9,11]):pair(a===3||b===2?[126,119,110]:joint(i,j),[6,6,5]);});
  cell('joints',0,64,62,62,(u,v,i,j)=>pair(i%21<1?[150,142,132]:joint(i,j),[5,5,5]));
  // Leaders View, stone: two bays of 4.4 m by two storeys, lines at the sill and at the head.
  const teal=(q,n)=>mix([138,176,174],[70,108,112],q*.65+.35*n);
  for(let n=0;n<2;n++){
    cell('lst'+n,126+n*63,0,62,62,(u,v,i,j)=>{const a=i%31,b=j%31,bay=floor(i/31)+n*2,row=floor(j/31)+n*2;
      if(b===5||b===23)return pair([112,106,98],[5,5,5]); if(b<7||b>21)return pair(jitter(b<4?[186,178,167]:[176,168,157],bay,row*3+floor(b/8),.05),[6,6,5]);
      if(a<5||a>26)return pair(jitter([172,164,153],bay,row,.05),[6,6,5]);
      if(a===5||a===26||b===7||b===21||a===15||b===12&&a>15)return pair([206,212,208],[11,12,11]);
      const on=hash(bay+4,row+n*5)>.52,drawn=hash(bay+floor(a/16)*3,row+20)>.72;
      return pair(drawn?[196,202,194]:teal((b-7)/14,hash(bay,row)),on?mix([250,240,208],[158,140,104],(b-7)/14):[9,12,13]);});
    // Glass: 6 m by two storeys, a tall pane between railings of thin pale lines.
    cell('lgl'+n,252+n*63,0,62,62,(u,v,i,j)=>{const b=j%31,row=floor(j/31)+n*2,pane=floor(i/10.4);
      if(b===3||b===7||b===24||b===28)return pair([196,206,202],[12,13,12]); if(b>7&&b<24&&i%10.4<1)return pair([176,192,190],[11,12,12]);
      if(b<3||b>28||b<7||b>24)return pair(jitter([92,130,130],pane,row,.1),[8,10,10]);
      const on=hash(floor(pane/3)+n*4,row+3)>.5; return pair(hash(pane+n*6,row)>.78?[186,198,192]:teal((b-8)/16,hash(pane,row+9)),on?mix([246,238,208],[136,126,98],(b-8)/16):[9,13,14]);});
    // Apartment towers: two bays of 2 m by two storeys, white fins and white bands.
    cell('fin'+n,378+n*63,0,62,62,(u,v,i,j)=>{const a=i%31,b=j%31,bay=floor(i/31)+n*2,row=floor(j/31)+n*2;
      if(a<3)return pair(a===2?[176,182,180]:[228,231,228],[10,10,10]); if(b<9)return pair(b===8?[168,176,174]:jitter([216,220,216],bay,row,.04),[8,8,8]);
      if(a===16||b===24||a===30)return pair([172,184,182],[10,11,11]);
      const on=hash(bay+7,row+n*3)>.5; return pair(b<15&&hash(bay,row+31)>.8?[190,202,198]:mix([128,170,172],[66,104,110],(b-9)/22*.7+.3*hash(bay,row)),on?mix([250,240,210],[150,136,104],(b-9)/22):[9,12,13]);});
    // Their other walls: two bays of 3.2 m by two storeys, pale panels round a window.
    cell('wing'+n,378+n*63,64,62,62,(u,v,i,j)=>{const b=j%31,row=floor(j/31)+n*2;
      const a=i%31,bay=floor(i/31);
      if(a<6||a>25||b<7||b>25)return pair(b===0||a===0?[182,186,184]:jitter([212,215,211],bay,row,.04),[7,7,7]);
      if(a===6||a===25||b===7||b===25||a===15||b===19)return pair([176,188,186],[10,11,11]);
      const on=hash(n*3+bay,row+13)>.55;return pair(mix([124,164,166],[62,98,104],(b-7)/18*.7+.3*hash(bay,row)),on?mix([250,240,210],[150,136,104],(b-7)/18):[9,12,13]);});
  }
  // Open louvres of the crowns: pale ribs over a dark gap.
  cell('louvre',126,64,62,30,(u,v,i,j)=>{const a=i%6;return pair(j<2||j>23?[190,192,186]:a<3?mix([198,200,194],[140,142,138],a/3):[50,54,56],[7,7,7]);});
  cell('ribbon',189,64,62,30,(u,v,i,j)=>pair(j<3||j>25?[150,144,134]:i%15<1?[70,92,98]:mix([82,122,132],[44,76,88],j/28),j<3||j>25?[7,7,6]:[116,122,112]));
  cell('shops',252,64,110,28,shops);
  // Shinsegae, brown grey granite. Offices: two bays by two storeys, square panes to the street and slender ones on the flanks.
  const granite=(i,j)=>jitter(i%16<1||j%8<1?[98,90,84]:[114,105,98],i>>4,j>>3,.06);
  for(const [n,w] of [['square',8.5],['slender',5.5]])cell(n,n==='square'?126:189,96,62,62,(u,v,i,j)=>{const a=abs(i%31-15),b=j%31,row=floor(j/31),bay=floor(i/31);
    if(b===27||b===28)return pair([84,77,72],[4,4,4]); if(a>w||b<5||b>21)return pair(granite(i,j),[5,5,4]); if(a>w-1||b===5)return pair([62,60,58],[5,5,5]);
    const on=hash(bay+2,row+w)>.45;return pair(mix([96,138,136],[44,72,74],(b-5)/16*.7+.3*hash(bay,row)),on?mix([246,238,210],[150,138,106],(b-5)/16):[9,12,13]);});
  // Podium: 9.6 m by 4.8 m of blank panels with a groove. The upright slit, 1.6 m by 4.8 m. Slats of the crown. Display windows.
  cell('panel',252,96,62,30,(u,v,i,j)=>pair(j>27?[78,71,66]:granite(i,j),[5,5,4]));
  cell('slit',346,128,20,30,(u,v,i,j)=>pair(j>26||i===9?[52,56,56]:mix([70,110,110],[34,56,60],v),[36,42,38]));
  cell('slats',283,128,62,30,(u,v,i,j)=>pair(j%4<2?[74,70,68]:[24,24,25],[6,6,6]));
  cell('display',315,96,62,30,(u,v,i,j)=>{const a=i%15;return pair(a<1||j<2||j===8?[64,60,56]:j<8?[92,112,114]:abs(a-7)<2&&j>13?[70,60,56]:mix([198,182,154],[128,110,92],.45*hash(floor(i/15),2)+.55*v),a<1||j<2||j===8?[12,11,10]:abs(a-7)<2&&j>13?[84,66,52]:mix([250,228,186],[176,142,102],.45*hash(floor(i/15),2)+.55*v));});

  // Pictures over all walls of the given kinds. name(kind) is a pair of drawings two storeys high.
  const skin=(r,y,S,n,name,W,seed,kinds)=>{for(let j=0;j<n;j+=2){const h=min(2,n-j);wrap(at(r),y+j*S,y+(j+h)*S,t=>name+floor(hash(t+seed,j*3+seed)*2),W,h/2,i=>!kinds.includes(r.t[i]));}};
  const foot=(r,g,h,c)=>{const q=at(r);plain(q,G-5,g,'shade');wrap(q,g,g+h-1,()=>'shops',13);plain(q,g+h-1,g+h,c);};

  // ---- MESA: rounded stone body, terrace with plants, a set back upper block between two blank shafts ----
  {
    const g=ground(LEVEL.mesa), q=at(MESARING), y0=g+5.4, y1=g+14, R=9.6, ledge=g+HEIGHTS.ledge, top=g+HEIGHTS.mesaRoof;
    foot(MESARING,g,5.4,'stone');
    // Rows of openings in the straight walls, blank stone round the corner and at both ends.
    const rows=(r,list,edge)=>each(at(r),(s,i)=>{const kind=r.t[i],L=s.length;
      for(const [y,Y,pic,w] of list){const open=pic!=='joints'&&(kind==='north'||kind==='east'||kind==='south'&&L>20)&&L>12, e=open?edge:0, n=open?max(1,Math.round((L-2*e)/w/2)):0;
        if(!open){tile(s,0,L,y,Y,'joints',7.6,7.4);continue;}
        for(const [l,r_] of [[0,e],[L-e,L]])tile(s,l,r_,y,Y,'joints',7.6,7.4);
        const b=(L-2*e)/n;for(let a=0;a<n;a++)put(s,e+a*b,e+(a+1)*b,y,Y,0,pic);}});
    rows(MESARING,[[y0,y1,'grid',3.8],...[0,1,2,3,4].map(j=>[y1+j*R,y1+(j+1)*R,'pane',3.8]),[y1+5*R,ledge,'joints']],1.6);
    rim(q,ledge,.9,1.3,'stone');
    detail(()=>{each(q,(s,i)=>{for(const y of [y1,y1+R,y1+2*R,y1+3*R,y1+4*R,y1+5*R])s.surface(0,s.length,y-.22,y+.22,.12,uv('band'));s.extrusion(0,s.length,ledge-.9,ledge-.4,0,.25,uv('band'));});
      // Shrubs along the terrace.
      const t=inner(q,2.2);each(t,s=>{if(s.length>12)for(let a=1;a<s.length-3;a+=3.4){const h=1+hash(a,s.length);s.extrusion(a,a+2.4,ledge-1.3,ledge-.2+h,-.9,.4,uv('green'));}});});
    const u=at(MUPPER);
    rows(MUPPER,[[ledge-1.4,ledge+1.6,'joints'],[ledge+1.6,ledge+4.8,'small',3.8],[ledge+4.8,ledge+6.4,'joints'],[ledge+6.4,ledge+14.4,'pane',3.8],[ledge+14.4,ledge+15.6,'joints'],[ledge+15.6,ledge+18.8,'small',3.8],[ledge+18.8,ledge+20,'joints']],1.8);
    wrap(u,ledge+20,ledge+24,()=>'ribbon',9,1,i=>MUPPER.t[i]==='south'||MUPPER.t[i]==='west');
    each(u,(s,i)=>{if(['south','west'].includes(MUPPER.t[i]))s.surface(0,s.length,ledge+20,ledge+24,0,uv('stone'));}); plain(u,ledge+24,top,'stone'); rim(u,top,.6,1.3,'stone');
    // Shafts: one at the western end of the street wall, a lower one at the southern end of the eastern wall.
    const box=(kind,far,w,d,D,Y)=>{const i=MESARING.t.indexOf(kind),s=wall(q,i),L=s.length,a=s.p(0,0,0),near=hypot(a[0]-world(local(far))[0],a[2]-world(local(far))[1])<8,[l,r]=near?[0,w]:[L-w,L];
      const c=turn([s.p(l,0,-d),s.p(r,0,-d),s.p(r,0,-D),s.p(l,0,-D)].map(p=>[p[0],p[2]]));each(c,t=>tile(t,0,t.length,ledge-1.4,Y,'joints',7.6,7.4));rim(c,Y,.4,.8,'stone');};
    box('north',[114.2,673.1],8.4,3.1,13,g+MESA-.5); box('east',[164.1,695.7],8.6,.05,12,g+79);
    detail(()=>{const c=inner(u,6);each(c,s=>{for(let a=2;a<s.length-3;a+=5)s.extrusion(a,a+3,top-1.3,top+1.2,-1.6,.4,uv('metal'));});});
    // Free letters over the corner to the junction.
    const e=wall(u,MUPPER.t.indexOf('east')), a=e.p(0,0,0), corner=hypot(a[0]-world(local([166,664]))[0],a[2]-world(local([166,664]))[1]), m=corner<12?6:e.length-6;
    sign(e,'MESA',.22,top+.4,'orange',.1,m-e.length/2,1.6);
    detail(()=>e.extrusion(m-5,m+5,top-.2,top+.4,-.6,0,uv('metal')));
  }

  // ---- New wing of the Shinsegae main store: blank podium with two slits and one strip of windows, offices with a slatted crown ----
  {
    const g=ground(LEVEL.store), q=at(STORERING), f=6.6, top=g+HEIGHTS.podium, u=at(OFFICES), south=wall(q,STORERING.t.indexOf('north')), corner=world(local([297.4,656.9]));
    plain(q,G-5,g,'umber'); wrap(q,g,g+f-1,()=>'display',12,1); plain(q,g+f-1,g+f,'umber');
    each(q,s=>tile(s,0,s.length,g+f,top,'panel',9.6,4.8));
    // Places along the north wall count from its eastern end.
    const spot=(s,a,b)=>{const p=s.p(0,0,0);return hypot(p[0]-corner[0],p[2]-corner[1])<1?[a,b]:[s.length-b,s.length-a];};
    for(const a of [3.4,81.6]){const [l,r]=spot(south,a,a+1.7);tile(south,l,r,g+f,top-2.4,'slit',1.7,4.8,.04);}
    {const [l,r]=spot(south,41,70);south.surface(l-.3,r+.3,top-6.6,top-3.2,.03,uv('umber'));for(let a=0;a<3;a++)south.surface(l+a*(r-l)/3+.25,l+(a+1)*(r-l)/3-.25,top-6.3,top-3.5,.06,uv('teal'));}
    for(const kind of ['west','south','east'])each(q,(s,i)=>{if(STORERING.t[i]===kind&&s.length>25)tile(s,s.length-6,s.length-4.3,g+f,top-2.4,'slit',1.7,4.8,.04);});
    rim(q,top,.7,1.2,'basalt'); detail(()=>each(q,s=>s.extrusion(0,s.length,top-2.2,top-.5,0,.5,uv('basalt'))));
    const c=at(STAIRS);each(c,s=>tile(s,0,s.length,top-1.2,top+6.6,'panel',9.6,4.8));rim(c,top+6.6,.4,.8,'basalt');
    const S=4.2, base=top+1, high=base+8*S, lid=g+STORE;
    plain(u,top-1.2,base,'basalt');
    each(u,(s,i)=>{const L=s.length,wide=['north','south'].includes(OFFICES.t[i]);for(const [l,r] of [[0,.7],[L-.7,L]])s.surface(l,r,base,high,0,uv('basalt'));bays(s,.7,wide?3.85:2.3,base,S,8,'',i*7+3,wide?'square':'slender');});
    wrap(u,high,lid-1.3,()=>'slats',10); plain(u,lid-1.3,lid,'basalt'); rim(u,lid,.5,2,'basalt');
    const s=wall(u,OFFICES.t.indexOf('north')),near=s.p(0,0,0),east=hypot(near[0]-corner[0],near[2]-corner[1])<30, m=east?15:s.length-15;
    // Stone posts between the slats and the name over the north eastern corner.
    detail(()=>each(u,(t,i)=>{if(OFFICES.t[i]==='south')return;const n=t.length;for(const a of [.62,.7,.78])t.extrusion(n*a-.5,n*a+.5,high,lid-1.3,0,.25,uv('basalt'));}));
    sign(s,'SHINSEGAE',.25,high+2.2,'letters',.35,m-s.length/2,1.1);
    // Trees and shrubs of the roof garden.
    detail(()=>{const t=inner(q,3.4),w=t.findIndex((p,i)=>i===STORERING.t.indexOf('north')),r=strip(t[w],t[(w+1)%t.length]);for(let a=10;a<r.length-5;a+=3.6){const h=1.4+2.4*hash(a,5);r.extrusion(a,a+2.9,top-1.2,top-.6+h,-1.6,.8,uv('green'));}});
  }

  // ---- Leaders View Namsan: two faceted houses, stone to the inside, glass round the outer corners, open crowns ----
  for(const [r,up,seed] of [[LEADERA,LUPA,1],[LEADERB,LUPB,2]]) {
    const g=ground(LEVEL.leaders), q=at(r), f=7, S=3.25, n=25, y=g+f, top=y+n*S, roof=g+HEIGHTS.main;
    foot(r,g,f,'cream');
    const stone=['end','stone','inner','gap','side'];
    each(q,(s,i)=>{const L=s.length;if(!stone.includes(r.t[i]))return; if(L<7)tile(s,0,L,y,top,'lst0',8.8,S*2);else bays(s,.25,4.4,y,S,n,'lst',seed*30+i); for(const [l,e] of L<7?[]:[[0,.25],[L-.25,L]])s.surface(l,e,y,top,0,uv('stone'));});
    skin(r,y,S,n,'lgl',6,seed*9,['glass']);
    each(q,(s,i)=>{if(r.t[i]!=='slot')return;s.surface(0,s.length,y,top,-1.8,uv('deep'));s.end(0,y,top,0,-1.8,uv('shade'));s.end(s.length,y,top,-1.8,0,uv('shade'));detail(()=>{for(let j=0;j<n;j++)s.extrusion(0,s.length,y+j*S-.2,y+j*S+.9,-1.8,-.1,uv('teal'));});});
    plain(q,top,roof,'stone'); rim(q,roof,.35,1.1,'stone');
    detail(()=>{each(q,(s,i)=>{const c=r.t[i]==='glass'?'silver':'band';if(r.t[i]!=='slot')for(let j=0;j<=n;j++)s.surface(0,s.length,y+j*S-.1,y+j*S+.1,.16,uv(c));});});
    // Four more storeys, set back from the glass.
    const u=at(up), Y=g+HEIGHTS.upper, base=roof-1.1, S2=(Y-1-base)/4;
    each(u,(s,i)=>{if(s.length<7)tile(s,0,s.length,base,Y-1,'lst1',8.8,S2*2);else bays(s,0,4.4,base,S2,4,'lst',seed*50+i);s.surface(0,s.length,Y-1,Y,0,uv('cream'));}); rim(u,Y,.4,.9,'stone');
    // The crown leans out over the long wall, its roof falls back to the other house.
    const s=wall(u,up.t.indexOf('long')), [l,e]=[2,s.length*.62], T=g+LEADERS, b=Y-.9, p=s.p;
    face([p(l,b,-4.2),p(l,T,.4),p(e,T,.4),p(e,b,-4.2)],uv('louvre',1,0,1,0)); face([p(l,T,.4),p(l,b,-11),p(e,b,-11),p(e,T,.4)],uv('shade'));
    face([p(l,b,-11),p(l,T,.4),p(l,b,-4.2)],uv('band')); face([p(e,b,-4.2),p(e,T,.4),p(e,b,-11)],uv('band'));
    if(seed===1)sign(wall(q,r.t.indexOf('end')),'리더스뷰',.15,roof-2.4,'name',.2,0,.9);
  }
  {const q=at(LINK),g=ground(LEVEL.leaders);plain(q,G-5,g+HEIGHTS.main-2,'shade');deck(q,g+HEIGHTS.main-2);}

  // ---- Two apartment towers of three arms: white fins and bands, one arm four storeys higher behind an open frame ----
  for(const [r,arm,level,seed] of [[EAST,EARM,LEVEL.east,3],[WEST,WARM,LEVEL.west,4]]) {
    const g=ground(level), q=at(r), f=6, S=3.15, n=28, y=g+f, top=y+n*S, roof=g+HEIGHTS.wing, more=31, high=y+more*S, hq=at(arm);
    foot(r,g,f,'cream');
    const face_=(s,i,kind,from,m,Y)=>{const L=s.length,a=from+0; // fins between solid edges, windows on the arms
      if(kind==='front'||kind==='tip'){const e=kind==='front'?1.5:.8;for(const [l,b] of [[0,e],[L-e,L]])s.surface(l,b,a,Y,0,uv('silver'));bays(s,e,2,a,S,m,'fin',seed*40+i);}
      else if(kind==='flank'&&L>9){const parts=[['silver',0,1.4],['fin',1.4,L*.44],['silver',L*.44,L*.52],['fin',L*.52,L*.8],['shade',L*.8,L]];
        const end=wall(q,r.t.indexOf('front')),c=end.p(end.length/2,0,0),o=s.p(0,0,0),t=s.p(L,0,0),flip=hypot(o[0]-c[0],o[2]-c[2])>hypot(t[0]-c[0],t[2]-c[2]);
        for(const [pic,l,b] of parts){const [A,B]=flip?[L-b,L-l]:[l,b];if(pic!=='fin'){s.surface(A,B,a,Y,0,uv(pic));continue;}const w=max(1,Math.round((B-A)/2)),d=(B-A)/w;
          for(let j=0;j<m;j+=2)for(let z=0;z<w;z+=2){const e=min(w,z+2),h=min(2,m-j);put(s,A+z*d,A+e*d,a+j*S,a+(j+h)*S,0,'fin'+(floor(hash(z+i,j+seed)*2)),0,(e-z)/2,0,h/2);}}}
      else if(L<6)s.surface(0,L,a,Y,0,uv('white')); else bays(s,0,3.2,a,S,m,'wing',seed*60+i);};
    each(q,(s,i)=>face_(s,i,r.t[i],y,n,top)); plain(q,top,roof,'white'); rim(q,roof,.35,1.1,'white');
    each(hq,(s,i)=>{const from=top; if(arm.t[i]==='back')s.surface(0,s.length,roof-1.1,high,0,uv('white'));else face_(s,i,arm.t[i],from,more-n,high);});
    // Roof terrace behind posts and a beam.
    const a=high+.5; plain(hq,high,a,'white'); deck(hq,a); const T=g+IRIS;
    each(hq,(s,i)=>{const L=s.length;s.extrusion(0,L,T-.8,T,-.5,0,uv('silver'));face([s.p(0,T-.8,-.5),s.p(L,T-.8,-.5),s.p(L,T,-.5),s.p(0,T,-.5)].reverse(),uv('silver'));for(const m of [0,L-.9])s.extrusion(m,m+.9,a,T-.8,-.9,0,uv('silver'));});
    {const c=inner(hq,3.6);plain(c,a,T-.4,'white');deck(c,T-.4);}
    detail(()=>{each(hq,s=>{for(let m=2.4;m<s.length-1.2;m+=2)s.extrusion(m,m+.25,a,T-.8,-.3,0,uv('silver'));});
      each(q,(s,i)=>{const L=s.length,kind=r.t[i];if(kind==='front'||kind==='tip'){const e=kind==='front'?1.5:.8,c=max(1,Math.round((L-2*e)/2)),b=(L-2*e)/c,Y=kind==='front'?high:top;for(let m=0;m<=c;m++)s.extrusion(max(0,e+m*b-.1),min(L,e+m*b+.1),y,Y,0,.4,uv('white'));}
        if(!['front','flank'].includes(kind))for(let m=1;m<L-1;m+=1.8)s.extrusion(m,m+.2,roof,roof+1.6,-.4,-.15,uv('silver'));});});
  }

  const asset=await pack(k,png), up=l=>l-BASE;
  const solid=[[STORERING,HEIGHTS.podium-1.2,'store'],[STAIRS,HEIGHTS.podium+5.8,'store'],[OFFICES,STORE-2,'store'],[MESARING,HEIGHTS.ledge-1.3,'mesa'],[MUPPER,HEIGHTS.mesaRoof-1.3,'mesa'],[LEADERA,HEIGHTS.main-1.1,'leaders'],[LEADERB,HEIGHTS.main-1.1,'leaders'],[LUPA,HEIGHTS.upper-.9,'leaders'],[LUPB,HEIGHTS.upper-.9,'leaders'],[LINK,HEIGHTS.main-2,'leaders'],[EAST,HEIGHTS.wing-1.1,'east'],[EARM,IRIS-.4,'east'],[WEST,HEIGHTS.wing-1.1,'west'],[WARM,IRIS-.4,'west']];
  return {asset,coll:solid.map(([{q},h,l])=>({pts:q,low:-6,h:+(G+up(LEVEL[l])+h).toFixed(2)}))};
}

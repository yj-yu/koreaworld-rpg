// 82 Uisadang-daero. Local +x faces the station approach. The two
// smaller returns at each corner belong to the surveyed street outline.
// See contributions/assets/hana-securities-yeouido.json for references.
import {splitPalette} from './split-palette.mjs';
import {officeKit} from './teheran-office.mjs';
import {signStrips} from './sign-strokes.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {offset} from './yeouido-station-lobby.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {roofStairs} from './roof-stairs.mjs';

const stone=0xd6d5cc,pearl=0xf0efe6,ash=0x9ba6ab,silver=0xb9c8ce;
const slate=0x394e60,ink=0x1b3446,bronze=0x967857,brass=0xd4b17b;
const plinth=11.36,roof=104.6,step=(roof-plinth)/21;
const plan=[
  [-32.64,-20.74],[28.95,-20.74],[28.95,-19.42],[30.44,-19.42],
  [30.44,21.31],[28.95,21.31],[28.95,22.91],[-32.64,22.91],
  [-32.64,21.31],[-34.08,21.31],[-34.08,-19.42],[-32.64,-19.42],
];
const fix=x=>+x.toFixed(3);

// Original strokes on an upright name board. Keep the two round
// metal surrounds unbranded. No logo or made-up clock time.
const letters={
  하:'21 51/13 63/25 55 66 68 59 29 18 16 25/81 8a/95 a5',
  나:'12 19 59/71 7a/85 95',
  증:'11 91/14 52 94/16 96/38 78 89 7a 3a 29 38',
  권:'11 61 64/15 65/36 37/81 88/67 77/28 2a 8a',
};
const radius=.5;

// Reflected office blocks continue across adjacent panes in daylight.
// At night each group of desks shares a circuit and each blind can differ.
function windows(cell){
  const tint=(rgb,f)=>rgb.map(x=>Math.min(255,Math.round(x*f)));
  const rand=(x,y)=>((Math.imul(x+87,29347)^Math.imul(y+19,170437))>>>0)%251/251;
  cell('office',0,0,340,298,(u,v,i,j)=>{
    const bay=Math.floor(i/12),level=Math.floor(j/14),x=i%12,y=j%14;
    const lamp=rand(Math.floor((bay+level%3)/3),level);
    const flick=rand(bay,level+23),light=lamp>.56&&flick>.085;
    const sky=[83,146,185],deep=[36,76,111];
    const edge=[.53,.4,.4,.7,.61,.61,.48,.48,.72,.54,.43,.4,.55,.7][bay>>1];
    const side=u+.0065*(flick-.5);
    const sheen=.59-.44*v+.24*Math.sin(side*9.4)+.28*Math.exp(-(((side-.64)/.057)**2));
    let day=deep.map((k,c)=>Math.round(k+(sky[c]-k)*sheen));
    if(v>edge)day=tint(day,.63+(x<2 || j%6===1 ? .16 : 0));
    let night=light?tint(lamp>.8?[253,209,150]:[180,210,218],.67+.23*flick):[5,14,22];
    if(y<3+Math.floor(flick**5*7)){
      day=tint(day,1.16);
      night=tint(night,.4);
    }
    if(y===4 || y===5 && flick>.8)night=tint(night,1.28);
    if(x===0 || y===2 || y===11)return [[48,78,100],[7,13,20]];
    if(y<2 || y>11)return [[81,101,120],[6,10,15]];
    if(y===8)return [tint(day,.64),tint(night,.44)];
    if(x>6 && flick<.42 && y>7)night=tint(night,.48);
    return [tint(day,.93+.14*flick+.08*(x===1)),night];
  });
}

function trim(k,path,y,Y,d,wall,top,under){
  const outer=offset(path,d);
  const p=([x,z],h)=>[x,h,z];
  k.sides(outer).forEach((w,i)=>{
    const j=(i+1)%path.length,a=path[i],b=path[j],u=outer[i],v=outer[j];
    w.surface(0,w.length,y,Y,0,wall);
    k.face([p(a,Y),p(b,Y),p(v,Y),p(u,Y)],top);
    k.face([p(a,y),p(u,y),p(v,y),p(b,y)],under);
  });
}

// The paired roundels stand clear of the pale floor bands. Their
// stepped rims have side faces so they read even from the pavement.
function roundel(k,w,s){
  const n=24,y=roof-4.91;
  const point=(i,r,d)=>{
    const a=i*2*Math.PI/n;
    return w.p(s+r*Math.cos(a),y+r*Math.sin(a),d);
  };
  function bevel(r,d,R,D,color){
    for(let i=0;i<n;i++)k.face([point(i,r,d),point(i,R,D),
      point(i+1,R,D),point(i+1,r,d)],color);
  }
  bevel(2.88,-.016,2.88,.53,slate);
  bevel(2.88,.53,2.72,.68,silver);
  bevel(2.72,.68,2.49,.68,pearl);
  bevel(2.49,.68,2.41,.58,ink);
  bevel(2.41,.58,2.29,.58,k.uv('liner'));
  for(let i=0;i<n;i++)k.face([point(i+1,2.29,.58),point(i,2.29,.58),w.p(s,y,.58)],0x39676f);
}

function front(k,w){
  const m=w.length/2;
  for(const d of [-12.23,12.23])roundel(k,w,m+d);
  // A folded, narrow sign spine between the disks, tied back to a
  // structural mullion. Plain type rather than a reproduction of a mark.
  const y=roof-17.54,Y=roof-1.04;
  w.extrusion(m-1.98,m+1.98,y,Y,-.016,.42,slate,silver,ink);
  for(const x of [m-1.87,m+1.87])w.extrusion(x-.041,x+.041,y+.047,Y-.047,.41,.47,pearl);
  const scale=.286;
  for(const [i,glyph] of [...'하나증권'].entries()){
    const h=Y-.66-3.95*i;
    for(const stroke of letters[glyph].split('/')){
      for(const q of signStrips(stroke,radius))k.face(q.map(([u,v])=>
        w.p(m+(5-u)*scale,h+v*scale,.484)),k.uv('light'));
    }
  }
}

function offices(k){
  const sides=k.tier(plan,plinth-.042,roof,0x7f918d);
  for(const [i,w] of sides.entries()){
    const L=w.length;
    // Butt each return into the adjacent run, including the four reentrant corners.
    const butt=j=>[2,5,8,11].includes(j%sides.length);
    const cut=j=>i%2 ? (butt(j) ? .035 : .24) : -(butt(j) ? .24 : .035);
    k.edge(w,cut(i),L-cut(i+1),roof,.88);
    if(L<2){
      w.surface(0,L,plinth-.05,roof,0,ash);
      w.surface(.13,L-.13,plinth+.14,roof-.71,.018,slate);
      continue;
    }
    const n=i%2?18:28,pitch=L/n,offset=i===3?2:i===9?10:0;
    w.surface(0,L,plinth-.042,roof,0,k.uv('office',offset/28,(offset+n)/28));
    const start=plinth+.118,stop=roof-.592;
    // Continuous blue reveals, silver glazing bars and pale structural
    // piers. The narrow bars tuck behind the horizontal stone courses.
    for(let j=0;j<=n;j++){
      const x=j*pitch;
      const pier=j===0 || j===n || (j+n/2)%4===0;
      const width=pier ? .207 : .037;
      const a=Math.max(.014,x-width),b=Math.min(L-.014,x+width);
      if(!pier){
        w.extrusion(a,b,start,stop,0,.078,slate,silver);
        k.detail(()=>w.surface(a+.013,b-.013,start,stop,.088,silver));
      }else{
        w.extrusion(a,b,start,stop,-.01,.248,stone,pearl,ash);
        if(j && j<n){
          w.surface(a+.017,a+.084,start,stop,.258,ash);
          k.detail(()=>w.surface(b-.054,b-.013,start,stop,.26,pearl));
        }
      }
    }
    for(let j=1;j<21;j++){
      const y=plinth+step*j;
      w.extrusion(.006,L-.006,y-.379,y+.397,0,.147,stone,pearl,ash);
      w.surface(.01,L-.01,y-.381,y-.298,.158,ash);
      k.detail(()=>{
        w.surface(.01,L-.01,y+.312,y+.389,.16,pearl);
        for(let col=i%2?1:4;col<n;col+=4){
          const x=col*pitch;
          w.surface(x-.027,x+.027,y-.28,y+.298,.166,ash);
        }
      });
    }
    if(i===3)front(k,w);
  }
  trim(k,plan,plinth-.212,plinth+.218,.306,stone,pearl,ash);
  trim(k,plan,roof-.655,roof,.338,stone,pearl,ash);
  trim(k,plan,roof-.822,roof-.698,.281,ink,ash,slate);
  k.proxy([-32.64,28.95,-20.74,22.91],6.5,roof,0x688ca1);
}

// The ground descends by more than four metres around the lot. Retain
// the surveyed outline and fit the door saddle to the grade at each stile.
function lobby(k,site,coll){
  const {x,z,ry,ground}=site;
  const c=Math.cos(ry),s=Math.sin(ry),base=ground(x,z);
  const world=([a,,b])=>[x+c*a+s*b,z+c*b-s*a];
  const level=p=>ground(...world(p))-base;
  const skin=shopfront(k,site,plinth,{
    cornice:ring=>trim(k,ring,plinth-.27,plinth,.13,ash,pearl,slate),
  });
  coll.push({...skin,lift:false});
  const sides=k.sides(skin.pts);
  // Two surviving signs go on wall six. Nothing through that band
  // extends beyond the 13 cm glazing bars.
  const centre=20.82,outer=5.58;
  for(const [i,w] of sides.entries()){
    const L=w.length;
    if(L<2)continue;
    const n=Math.round(L/3.22);
    for(let j=0;j<=n;j++){
      const a=L*j/n;
      if(i===2 && Math.abs(a-centre)<outer+.18)continue;
      const pier=j%3===0 || j===n;
      const width=pier ? .254 : .051;
      const l=Math.max(.013,a-width),r=Math.min(L-.013,a+width);
      const bottom=level(w.p(a,0,.12))-.47;
      w.extrusion(l,r,bottom,plinth-.277,.018,pier ? .13 : .105,pier?stone:slate,silver);
      if(pier)k.detail(()=>{
        for(let y=bottom+1.43;y<plinth-.37;y+=1.31)
          w.surface(l,r,y,y+.028,.141,ash);
      });
    }
    const pairs=i===2?[[.05,centre-outer-.21]]:[[.041,L-.041]];
    for(const [a,b] of pairs){
      w.extrusion(a,b,5.44,5.97,.036,.182,stone,pearl,ash);
      w.surface(a,b,6,6.093,.108,slate);
      w.surface(a,b,9.12,9.23,.102,silver);
      w.extrusion(a,b,10.07,plinth-.29,.014,.19,stone,pearl,ash);
      k.detail(()=>{
        for(let x=a+2.1;x<b-.1;x+=2.1)w.surface(x,x+.031,10.17,plinth-.35,.201,ash);
      });
    }
  }
  const w=sides[2],at=(u,d,y=0)=>w.p(centre+u,y,d);
  const rib=(a,b,y,Y,d,D,t,T=t,U=t)=>w.extrusion(centre+a,centre+b,y,Y,d,D,t,T,U);
  const face=(a,b,y,Y,d,t)=>w.surface(centre+a,centre+b,y,Y,d,t);
  const lid=(a,b,y,d,D,t)=>w.cap(centre+a,centre+b,y,d,D,t);
  const volume=(a,b,d,D,low,h)=>{
    const pts=[[a,d],[b,d],[b,D],[a,D]].map(([u,v])=>{
      const [l,,r]=at(u,v);
      return [fix(l),fix(r)];
    });
    coll.unshift({pts,low:fix(low),h:fix(h),lift:0});
  };
  const porch=[...world(at(0,1.2)).map(fix),6.15];
  const walk=ground(porch[0],porch[1])-base,sill=u=>level(at(u,.316));
  const header=sill(0)+2.89,high=walk+4.27,low=high-.494;
  const wide=4.87;
  volume(-outer,outer,-.31,.268,walk-.88,plinth);
  volume(-wide,wide,.066,3.78,low,high);
  face(-outer,outer,walk-1.05,plinth-.248,.106,k.uv('lobby'));

  // Fluted stone jambs and brass spandrels return into the glazing.
  for(const side of [-1,1]){
    const x=side*(outer-.37);
    rib(x-.36,x+.36,sill(x)-.52,plinth-.17,-.054,.46,stone,pearl);
    rib(x-.39,x+.39,sill(x)-.47,sill(x)+.52,-.06,.49,slate,silver);
    for(const t of [-.19,0,.19]){
      const a=x+t;
      rib(a-.034,a+.034,sill(x)+.51,plinth-.736,.434,.514,bronze,brass);
      k.detail(()=>face(a-.012,a+.012,sill(x)+.56,plinth-.76,.527,brass));
    }
    rib(x-.37,x+.37,plinth-.73,plinth-.26,.31,.53,pearl);
    const a=side*4.12;
    rib(a-.064,a+.064,sill(a)-.52,plinth-.26,.079,.215,bronze,brass);
  }
  for(let i=-9;i<=9;i++){
    const a=i*.491;
    rib(a-.031,a+.031,high+.04,plinth-.35,.067,.186,bronze,brass);
    k.detail(()=>face(a-.013,a+.013,high+.08,plinth-.39,.198,brass));
  }
  for(const y of [high+.18,high+1.66,plinth-.62])
    rib(-5.13,5.13,y-.082,y+.074,.086,.236,ash,silver);
  rib(-2.77,2.77,high+2.07,high+3.75,.072,.287,stone,pearl,ash);
  w.surface(centre+2.77,centre-2.77,high+2.07,high+3.75,.072,ash);
  k.nameplate(w,centre,high+2.355,.346,1.11,'하나증권');
  k.nameplate(w,centre+4.56,sill(4.56)+1.59,.164,.42,'82');

  // The inside of the fascia is visible looking up from beneath it.
  // All three exposed edges close against the central roof slab.
  rib(-wide+.078,wide-.078,low+.061,high-.024,.036,3.67,slate,silver,bronze);
  for(const side of [-1,1]){
    const a=side*(wide-.059);
    rib(a-.059,a+.059,low+.014,high-.011,.03,3.648,silver,pearl,slate);
  }
  rib(-wide,wide,low,high,3.62,3.78,silver,pearl,bronze);
  face(wide,-wide,low,high,3.62,ash);
  face(-wide+.04,wide-.04,low+.123,high-.129,3.795,slate);
  face(-wide+.12,wide-.12,low+.136,low+.17,3.81,k.uv('light'));
  for(let i=-6;i<=6;i++){
    const a=i*.707;
    lid(a-.29,a+.29,low+.044,3.51,.29,0x775e48);
    lid(a-.207,a+.207,low+.026,3.19,3.012,k.uv('light'));
    k.detail(()=>{
      for(const x of [a-.231,a+.227])lid(x-.022,x+.022,low+.018,2.93,.42,brass);
      lid(a-.207,a+.207,low+.026,1.51,1.335,k.uv('light'));
    });
  }
  doorLeaves({k,at,rib,face,sill,header});
  return porch;
}

function doorLeaves({k,at,rib,face,sill,header}){
  const width=1.083;
  rib(-3.42,3.42,header,header+.233,.071,.364,slate,silver);
  for(let i=-3;i<3;i++){
    const l=i*width,r=l+width;
    const p=(t,d,y)=>at(t,d,sill(t)+y);
    k.face([p(l,.09,.07),p(r,.09,.07),p(r,.338,.07),p(l,.338,.07)],silver);
    k.face([p(l,.338,-.29),p(l,.338,.07),p(r,.338,.07),p(r,.338,-.29)],ash);
    k.face([p(l,.284,.039),p(l,.284,.195),p(r,.284,.195),p(r,.284,.039)],slate);
    face(l,r,sill(l)-.46,header,.268,k.uv('lobby',(3+i)/12,(4+i)/12,.98,.52));
    face(l+.051,r-.051,sill(0)+1.194,sill(0)+1.246,.288,silver);
    const grip=i%2===0?r-.165:l+.165;
    rib(grip-.027,grip+.027,sill(0)+.635,sill(0)+1.966,.342,.402,brass,pearl);
    face(grip+.027,grip-.027,sill(0)+.635,sill(0)+1.966,.342,bronze);
    for(const h of [.74,1.81])rib(grip-.019,grip+.019,sill(0)+h,sill(0)+h+.05,.255,.356,bronze);
    k.detail(()=>{
      face(l+.053,r-.053,sill(0)+1.282,sill(0)+1.307,.288,silver);
      face(l+.063,r-.063,header+.056,header+.103,.377,k.uv('light'));
    });
  }
  for(let i=-3;i<=3;i++){
    const a=i*width,t=i%2===0 ? .033 : .047;
    rib(a-t,a+t,sill(a)-.41,header+.04,.08,.319,slate,silver);
    k.detail(()=>face(a-.014,a+.014,sill(a)+.23,header,.331,brass));
  }
}

// A tall roof enclosure with an inset walking surface. All the strips
// in the deck are flush, including both treads at the stair mouth.
function terrace(k,coll,h){
  const bounds=[-10.16,6.16,-6.2,8.2];
  const rim=k.rect(...bounds);
  const low=roof-.055;
  k.volume(rim,low,h);
  coll.at(-1).lift=0;
  for(const [i,w] of k.sides(rim).entries()){
    const L=w.length;
    w.surface(0,L,low,h,0,0x687982);
    if(i===1)continue;
    w.surface(.55,L-.55,roof+.71,h-.77,.045,k.uv('vent'));
    for(let j=1;j<=4;j++){
      const a=j*L/5;
      w.extrusion(a-.054,a+.054,roof+.48,h-.36,.017,.114,ash,silver);
    }
    w.extrusion(.04,L-.04,h-.58,h-.19,-.02,.166,stone,pearl,ash);
  }
  const xs=[-10.16,-9.71,-9.55,5.55,5.71,6.16];
  const zs=[-6.2,-5.75,-5.59,7.59,7.75,8.2];
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const edge=Math.min(i,4-i,j,4-j);
    k.roof(k.rect(xs[i],xs[i+1],zs[j],zs[j+1]),h,[ash,pearl,0x789188][edge]);
  }
  roofStairs(k,[6.16,1],[1,0],roof,h);
  k.proxy(bounds,roof,h,0x93a09e);
  // Paired ventilation banks flank the stair. Leave the centre of the
  // main roof unobstructed all the way around the higher block.
  for(const z of [-13.1,15.2]){
    const bay=[-14.3,9.8,z-2.98,z+2.98];
    const Y=roof+3.57;
    const walls=k.box(bay,roof-.04,Y,ash,0x788787);
    for(const w of walls){
      const L=w.length;
      w.surface(.44,L-.44,roof+.36,Y-.47,.031,k.uv('vent'));
      w.extrusion(.05,L-.05,Y-.38,Y-.12,-.04,.117,pearl,silver);
    }
    k.proxy(bay,roof,Y,ash);
    for(const x of [-10,-2.3,5.4]){
      const a=[x-3.02,x+3.02,z-2.1,z+2.1];
      k.box(a,Y-.05,Y+.18,slate,ink);
      k.detail(()=>{
        for(let j=-5;j<=5;j++){
          const p=x+j*.521;
          k.roof(k.rect(p-.052,p+.052,z-1.98,z+1.98),Y+.196,ash);
        }
      });
    }
  }
  for(const z of [-9.8,11.7]){
    k.plant(-23.46,z,9.12,6.26,roof,1.86);
    k.volume(k.rect(-28.02,-18.90,z-3.13,z+3.13),roof,roof+1.86);
  }
  return [-2,1];
}

export async function hanaSecurities(site){
  const kit=officeKit({...site,blueGlass:true,encodeAtlas:splitPalette,letters,joinLetters:true,strokeRadius:radius},windows);
  const coll=[],far=[],walls=[];
  const k={...kit,...roofTerraces(kit,coll,far,walls)};
  const porch=lobby(k,site,coll);
  offices(k);
  const landing=terrace(k,coll,site.h);
  return {asset:await kit.finish(),coll,far,walls,porch,landing};
}

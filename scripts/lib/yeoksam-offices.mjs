import assert from 'node:assert/strict';
import {officeKit} from './teheran-office.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {officeWindows} from './yeoksam-offices-glass.mjs';
import {arcPlace} from './yeoksam-offices-arc.mjs';
import {poscoTower} from './yeoksam-offices-posco.mjs';

const steel=0x677582,pale=0xc5cacf,trim=0x2c3942,ink=0x3b5352,silver=0x94a7a9;
const f=t=>+t.toFixed(3);

// Teheran-ro 142 has a shallow bowed white edge below the curved
// curtain wall. Both faces and the collision volume use the same chords.
function arcCanopy(k,w,top){
  const soffit=top-.326,white=0xe6e6dd;
  const {p}=w;
  const edge=Array.from({length:9},(_,i)=>{
    const t=(i-4)/4;
    return [5.6+5.38*t,3.12+.79*(1-t*t)];
  });
  for(let i=1;i<edge.length;i++){
    const [a,d]=edge[i-1],[b,D]=edge[i];
    const face=(y,Y,shift,c)=>k.face([p(a,y,d+shift),p(a,Y,d+shift),
      p(b,Y,D+shift),p(b,y,D+shift)],c);
    face(soffit,top,0,white);
    face(top-.083,top-.045,.014,steel);
    k.face([p(a,top,.09),p(b,top,.09),p(b,top,D),p(a,top,d)],silver);
    k.face([p(a,soffit,.09),p(a,soffit,d),p(b,soffit,D),p(b,soffit,.09)],pale);
    const y=soffit-.016;
    k.face([p(a,y,d-.47),p(a,y,d-.326),p(b,y,D-.326),p(b,y,D-.47)],k.uv('light'));
    if(i>1)w.cap(a-.018,a+.018,y-.013,d-.11,.2,steel);
  }
  for(const i of [0,8]){
    const [a,d]=edge[i],A=i?d:.09,B=i?.09:d;
    k.face([p(a,soffit,A),p(a,top,A),p(a,top,B),p(a,soffit,B)],white);
  }
  return {soffit,plan:[[.22,.09],[10.98,.09],...edge.reverse()]};
}

// The dark west entrance of no. 134 sits below the continuous horizontal
// louvres. Carry the gunmetal edge across a much finer straight canopy.
function poscoCanopy(k,w,top){
  const soffit=top-.235,l=.41,r=10.79,depth=3.61;
  const metal=0x212e2c,bronze=0xa58660;
  w.extrusion(l,r,soffit,top,.095,depth,metal,ink,0x344440);
  w.surface(l,r,soffit+.055,soffit+.093,depth+.016,bronze);
  for(let j=0;j<3;j++){
    const d=1.04+j*.96;
    w.cap(l+.27,r-.27,soffit-.021,d+.067,d,k.uv('light'));
  }
  for(let j=1;j<8;j++){
    const x=l+j*(r-l)/8;
    w.cap(x-.021,x+.021,soffit-.011,depth-.1,.29,metal);
  }
  return {soffit,plan:k.rect(l,r,.095,depth)};
}

// Keep the glass leaves on the collision plane. Leaf counts and trim
// are estimates where trees conceal the ground floor on the street.
function portal(k,w,arc,coll,grade,low,sill){
  const {base,number}=k.site;
  const {p,surface,extrusion:rib}=w;
  const top=low+4.27;
  const {soffit,plan}=arc?arcCanopy(k,w,top):poscoCanopy(k,w,top);
  const cover=(ring,y,h)=>{
    const pts=ring.map(([t,d])=>{
      const [x,,z]=p(t,0,d);
      return [f(x),f(z)];
    });
    coll.push({pts,low:f(y),h:f(h)});
  };
  cover(k.rect(0,11.2,-.62,.292),low-.38,base);
  cover(plan,soffit,top);

  const frame=arc?0x8e9ba8:0x223332;
  const trim=arc?pale:0x658079;
  const pairs=arc?3:2,pitch=arc?1.94:2.34;
  const L=5.6-pairs*pitch/2,R=11.2-L;
  const head=sill+(arc?2.89:2.68);
  function pane(a,b,limit,d){
    const H=(top-sill+.39)/4;
    for(let j=0;j<4;j++){
      const y=top-H*(j+1),Y=Math.min(y+H,limit);
      if(Y-y<.01)continue;
      const t=1-(Y-y)/H,id='foyer'+j;
      if(arc)surface(a,b,y,Y,d,k.uv(id,a/11.2,b/11.2,1,t));
      else{
        const [tr,tl,bl,br]=k.uv(id,t,1,b/11.2,a/11.2);
        surface(a,b,y,Y,d,[bl,tl,tr,br]);
      }
    }
  }
  pane(0,11.2,top,.135);
  for(let j=0;j<=pairs;j++){
    const x=L+j*pitch;
    rib(x-.062,x+.062,sill-.38,soffit,.095,.386,frame,trim);
    if(j===pairs)break;
    const mid=x+.5*pitch;
    rib(mid-.026,mid+.026,sill-.38,head,.18,.343,frame);
    const at=t=>{
      const [u,,v]=p(t,0,.31);
      return grade(u,v);
    };
    for(const side of [-1,1]){
      const a=side<0?x+.058:mid,b=side<0?mid:x+pitch-.058;
      pane(a,b,head,.292);
      const A=at(a),B=at(b);
      k.face([p(a,A-.26,.314),p(a,A+.1,.314),p(b,B+.1,.314),p(b,B-.26,.314)],frame);
      k.face([p(a,A+.115,.292),p(b,B+.115,.292),p(b,B+.1,.314),p(a,A+.1,.314)],trim);
      surface(a,b,sill+1.13,sill+1.176,.309,trim);
      if(arc){
        const h=mid+side*.173;
        rib(h-.026,h+.026,sill+.72,sill+1.92,.348,.399,pale);
        for(const y of [sill+.83,sill+1.81])rib(h-.019,h+.019,y,y+.056,.291,.35,frame);
      }
    }
  }
  // Return the door jambs to the fixed glass. At eye level a thin
  // highlight on the reveal separates the moving leaves from the piers.
  for(const x of [L,R]){
    const q=x+(x===L?-.068:.068);
    surface(q-.021,q+.021,sill+.14,head-.04,.394,trim);
    w.cap(Math.min(q,x),Math.max(q,x),head-.036,.393,.139,trim);
  }
  rib(L-.08,R+.08,head,head+.183,.093,.422,frame,trim);
  surface(L+.03,R-.03,head+.067,head+.096,.431,k.uv('light'));
  // Return the address plate to the nearest full-height mullion. Keep
  // both ends inside the metal even after position quantisation.
  const post=arc?1.4:5.6,mid=arc?sill+2.125:head+.654;
  rib(post-.038,post+.038,mid-.22,mid+.22,arc?.299:.36,.44,frame);
  k.nameplate(w,arc?1.36:5.6,arc?sill+1.78:head+.289,.497,arc?.69:.73,number);

  // Two buildings, opposite facade rhythms. The plate is outside
  // the depth of the horizontal blades, clear of the entry glass.
  // The vestibule sits in the shadow of the projecting white band,
  // reflecting the opposite towers instead of the sky at mid-height.
  const glass=arc?k.uv('blue',.365,.635,.95,.886):k.uv('green',.31,.66,.52,.48);
  surface(0,11.2,top,base,.153,glass);
  for(let i=0;i<=8;i++){
    const x=i*11.2/8;
    const y=x>L-.18&&x<R+.18?top:low-.37;
    rib(x-.051,x+.051,y,base-.12,.08,arc?.32:.243,frame);
  }
  if(arc){
    for(const h of [top+.61,base-2.11]){
      rib(0,11.2,h,h+.079,.09,.397,frame,pale);
    }
  }else{
    for(let h=top+.243;h<base-.34;h+=.464){
      rib(0,11.2,h,h+.064,.113,.432,frame,trim);
    }
  }
  // The longer plate spans the two outer posts above the door pairs.
  const mount=base-(arc?1.35:1.605);
  for(const x of [2.8,8.4])
    rib(x-.038,x+.038,mount-.115,mount+.115,arc?.299:.22,.475,frame);
  k.nameplate(w,5.6,base-(arc?1.76:1.98),.532,arc?.82:.75,arc?'ARC PLACE':'POSCO TOWER');
  for(const x of [-.34,11.54]){
    const [a,,b]=p(x,0,0),g=grade(a,b);
    rib(x-.31,x+.31,g-.46,base-.12,-.5,.54,arc?steel:frame,pale);
    k.volume(k.rect(a-.31,a+.31,b-.54,b+.5),g-.46,base);
    if(arc){
      for(let h=g+.8;h<base-.44;h+=1.05)surface(x-.31,x+.31,h,h+.026,.562,trim);
    }else{
      surface(x-.22,x-.168,g+.18,base-.39,.561,trim);
      surface(x+.168,x+.22,g+.18,base-.39,.561,trim);
    }
  }
  rib(-.73,11.93,base-.34,base-.051,-.49,.61,arc?pale:frame,trim);
}

// One glazed entrance spans several chords of the bowed facade. Its
// sill bears on the pavement at the leaves, independently of the canopy
// height and the standing point outside. The centreline faces Teheran-ro.
function entry(k,arc,coll){
  const {x,z,ground,ry}=k.site;
  const c=Math.cos(ry),s=Math.sin(ry),y=ground(x,z);
  const [u,v]=k.site.entry;
  const world=(a,b)=>[x+a*c+b*s,z+b*c-a*s];
  const grade=(a,b)=>ground(...world(a,b))-y;
  const porch=world(u,v-2.4).map(f);
  const low=ground(...porch)-y,sill=grade(u,v-.309);
  const w=k.strip([u-5.6,v],[u+5.6,v]);
  portal(k,w,arc,coll,grade,low,sill);
  // Thin sloping stone strips across the double doors.
  for(let i=-3;i<3;i++){
    const a=u+i*11.2/12,b=a+11.2/12;
    const at=(x,d)=>[x,grade(x,v-d)+.032,v-d];
    k.face([at(a,1.04),at(a,.3),at(b,.3),at(b,1.04)],pale);
  }
  return [...porch,6.5];
}

// The green wall at 134 continues below the first deep spandrel.
// The two screens terminate at the actual entrance piers, independently
// of the wider shop modules on the ground. Each has one unbroken edge.
function greenScreen(k,w,head,base){
  const x=w.p(0,0)[0],u=k.site.entry[0];
  const at=t=>(t-x)/w.dx;
  const {length:l,surface,extrusion:rib}=w;
  for(const [a,b] of [[.05,at(u-5.94)],[at(u+5.94),l-.05]]){
    surface(a,b,head,base-.29,.082,k.uv('green',a/l,b/l,.96,.92));
    rib(a,b,head-.19,head+.06,.092,.43,trim,ink);
    for(let j=1;j<30;j++){
      const t=l*j/30;
      if(t<a+.07||t>b-.07)continue;
      rib(t-.037,t+.037,head,base-.21,.081,.225,ink);
    }
    for(let h=head+.21;h<base-.34;h+=.464){
      rib(a,b,h,h+.071,.113,.437,0x253c38,0x68847f);
      k.detail(()=>surface(a,b,h+.046,h+.067,.45,0x77958f));
    }
  }
}

// Follow the old perimeter at shop level, including the short chords
// beneath the blue wall. Leave the central opening to the door assembly.
function frontage(k,arc,outline){
  const {x,z,ground,ry,base}=k.site;
  const c=Math.cos(ry),s=Math.sin(ry),y=ground(x,z);
  const grade=([a,,b])=>ground(x+a*c+b*s,z+b*c-a*s)-y;
  for(const w of k.sides(outline)){
    const {length:l,p,extrusion:rib,surface}=w;
    if(l<.65)continue;
    const n=Math.max(1,Math.round(l/3.22));
    const screen=!arc&&w.dx>.99&&p(0,0)[2]<-17;
    const head=base-(arc?4.62:5.23);
    if(screen)greenScreen(k,w,head,base);
    for(let j=0;j<n;j++){
      let a=j*l/n,b=(j+1)*l/n;
      const [cx,,cz]=p((a+b)/2,0);
      if(cz<0&&w.dx>.8){
        // Clip partial bays at the centres of the two solid jambs.
        const mid=k.site.entry[0];
        if(cx<mid)b=Math.min(b,a+(mid-5.94-p(a,0)[0])/w.dx);
        else a=Math.max(a,b+(mid+5.94-p(b,0)[0])/w.dx);
        if(b-a<.29)continue;
      }
      const A=grade(p(a,0)),B=grade(p(b,0));
      // A sloping kick plate under the vertical shop panes.
      k.face([p(a,A-.31,.11),p(a,A+.25,.11),p(b,B+.25,.11),p(b,B-.31,.11)],trim);
      rib(a+.012,a+.139,A-.37,base-.095,-.06,.209,arc?steel:ink);
      if(screen){
        // Four strips of foyer glass turn the reflection continuously
        // across three shop bays. Both feet land on the sloping apron.
        const u=(j%3)/3,v=u+1/3;
        for(let i=0;i<4;i++){
          const z=(t,g,r)=>p(t,head-(head-g+.13)*r/4,.075);
          const [tl,tr,br,bl]=k.uv('foyer'+i,0,1,u,v);
          k.face([z(a,A,i+1),z(a,A,i),z(b,B,i),z(b,B,i+1)],[bl,tl,tr,br]);
        }
        rib((a+b)/2-.036,(a+b)/2+.036,(A+B)/2-.2,head-.12,.072,.155,ink);
        continue;
      }
      surface(a,b,head-.19,head+.04,.124,trim);
      if(cz>-9)continue;
      k.detail(()=>{
        rib(a,b,head-.19,head+.04,.096,.41,trim,steel);
        const m=(a+b)*.5;
        rib(m-.037,m+.037,head,base-.095,0,.15,steel);
        const span=arc?2:4;
        for(let r=1;r<=span;r++){
          const t=head+(base-head)*r/(span+1);
          surface(a,b,t,t+.09,.172,silver);
        }
        if(j%3===0)w.cap(a+.14,b-.16,head-.2,.35,.16,k.uv('light'));
      });
    }
  }
}

// Both squares lie over solid service cores. Only the deck and its
// matching entrance take a player to that building's lift.
function landing(k,bottom,w,d,color){
  const {h,landing:[x,z]}=k.site;
  const [l,r,a,b]=k.helipad(x,z,w,d,bottom,h,color,{turn:true});
  k.volume(k.rect(x-w*.32,x+w*.32,z-d*.32,z+d*.32),bottom,h-.47);
  k.volume(k.rect(l,r,a,b),h-.5,h,0);
  k.proxy([l,r,a,b],bottom,h,color,0);
}

export async function yeoksamOffice(site){
  const arc=site.id==='arc-place',coll=[],far=[],walls=[];
  const kit=officeKit({...site,joinLetters:true},officeWindows(arc));
  const k={...kit,...roofTerraces(kit,coll,far,walls),site};
  const court=shopfront(k,site,site.base,{flushCap:true});
  const porch=entry(k,arc,coll);
  frontage(k,arc,court.pts);
  coll.push({...court,lift:false});
  if(arc){
    arcPlace(k);
    landing(k,100.94,14.85,15.42,0x9caaa3);
  }else{
    poscoTower(k);
    landing(k,130.86,15.24,15.24,0x759481);
  }
  assert.equal(Math.max(...coll.map(t=>t.h)),site.h);
  return {asset:await kit.finish(),porch,coll,far,walls};
}

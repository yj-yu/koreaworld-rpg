// Four Seasons Hotel Seoul, 97 Saemunan-ro. Local X east, Z south.
// CTCORE lists 25 floors above ground. Heerim describes the lobby, public
// rooms on floors 2 to 10 and guest accommodation on 11 to 25. Published
// descriptions informed the corner glazing, fins and crown. The hotel
// lists 465 square metres for the garden on floor 15. Its orientation,
// bay spacing, finishes, roof equipment and door layout are estimates.
// No photograph or corporate artwork is embedded.
// https://www.fourseasons.com/seoul/meetings-and-events/function-rooms/fifteenth-floor/garden_terrace/
// https://ctcore.co.kr/project/project.php?idx=9
// https://www.youtube.com/watch?v=f7EvErH_qVk
// https://www.fourseasons.com/seoul/photos-and-videos/
// https://hantheme.com/wp-content/uploads/2024/05/hantheme_architecture.pdf#page=7
// https://3broblog.tistory.com/5
import assert from 'node:assert/strict';
import {roofStairs} from './roof-stairs.mjs';
import {officeKit} from './teheran-office.mjs';
import {offset} from './yeouido-station-lobby.mjs';

const deck=10.8, rooms=42.4, roof=96.4;
const ink=0x202a34, joint=0x303a40, basalt=0x494849, ash=0x8b8d87;
const zinc=0x62747c, pearl=0xbfbbb0, bronze=0x88715a, brass=0xc0a177;
const sky=0x8ba4af, slate=0x475960, eaves=0x393938;
const fix=x=>+x.toFixed(3);
const at=([x,z],y)=>[x,y,z];

// The north-west wall pulls back from the two changes of direction in
// the service lane. The south-east joint clears the return above the shops.
const tower=[
  [-16.92,-19.02],[17.64,-20.20],[20.4,-16.3],[19.34,14.55],
  [15.7,21.9],[-16.24,22.1],[-20.44,15.89],
];

// A shared cut at every corner closes both edges of the coping, including
// the re-entrant ends of the podium.
function trim(k,path,low,high,depth,wall,top,under=ink){
  const lip=offset(path,depth);
  for(const [i,w] of k.sides(lip).entries()){
    const j=(i+1)%path.length;
    const a=path[i],b=path[j],p=lip[i],q=lip[j];
    w.surface(0,w.length,low,high,0,wall);
    k.face([at(a,high),at(b,high),at(q,high),at(p,high)],top);
    k.face([at(a,low),at(p,low),at(q,low),at(b,low)],under);
  }
}

const terrace=rooms+4*(roof-rooms)/15;

// The hotel publishes 465 m² with spans of 25.5 and 28.6 m. Recess the
// guest wing toward the south-east at floor 15. The open north-west
// outlook toward the mountains and the two sloping returns are estimates.
// https://www.fourseasons.com/seoul/meetings-and-events/function-rooms/fifteenth-floor/garden_terrace/
// https://www.mk.co.kr/en/culture/11402696
function gardenPlan(){
  const [origin,...rest]=tower;
  const along=(end,span)=>{
    const d=end.map((v,i)=>v-origin[i]);
    return d.map(v=>span*v/Math.hypot(...d));
  };
  const a=along(tower[1],25.5),b=along(tower[6],28.6);
  // Both triangles from the corner share the same fraction of the
  // parallelogram. Account for the skew of the two outside walls.
  const t=465/(a[0]*b[1]-a[1]*b[0]);
  const point=(u,v)=>origin.map((x,i)=>x+a[i]*u+b[i]*v);
  const p=point(1,0),q=point(0,1),r=point(t,t);
  return {upper:[p,...rest,q,r],garden:[origin,p,r,q]};
}
const {upper,garden}=gardenPlan();

// Two faceted rings give the evergreen shrubs a full silhouette above
// the edge of the planter, with irregular shoulders catching daylight.
function shrub(k,x,z,y,r,h){
  const leaf=[0x415640,0x5a7144,0x536b52,0x6b8051],phase=x*.74-z;
  const crown=[x+.21*r*Math.cos(phase),y+h,z+.21*r*Math.sin(phase)];
  const lower=k.circle(x,z,r*.78,6).map(p=>at(p,y-.038));
  const rim=k.circle(x,z,r,6).map((p,i)=>at(p,y+h*(.65+.14*Math.cos(phase+i*4))));
  for(let i=0;i<6;i++){
    const j=(i+1)%6;
    k.face([lower[i],rim[i],rim[j],lower[j]],leaf[i%3]);
    k.face([rim[i],crown,rim[j]],leaf[1+j%3]);
  }
}

// Leave the shops at the worker's wall line. The first two levels follow
// all fourteen survey edges, even where consecutive edges almost align.
function podium(k,parcel){
  const rim=offset(parcel,.047);
  k.volume(parcel,4,deck);
  k.roof(rim,deck,ash);
  for(const [i,w] of k.sides(rim).entries()){
    const n=Math.ceil(w.length/3.46),step=w.length/n;
    // Sign distances run in the original survey direction, opposite the
    // outward-facing strips. Include the wider Homeplus branded variant.
    const edge=(parcel.length-2-i+parcel.length)%parcel.length;
    const keep=(u,lo,hi)=>w.length-u<lo || w.length-u>hi;
    const upper=u=>edge===3?keep(u,10,14.1):edge!==4||keep(u,6.24,7.52);
    const lower=t=>w.p(t,k.level(w.p(t,0))-.55);
    for(let j=0;j<n;j++){
      const a=j*step,b=a+step,u=(j%6)/6;
      k.face([lower(a),w.p(a,6.2),w.p(b,6.2),lower(b)],k.uv('lobby',u,u+1/6));
      if(edge!==9 && (edge!==4 || keep(a,3.43,11.32)) && (edge!==6 || keep(a,9.82,16.4))){
        const y=k.level(w.p(a,0));
        w.extrusion(a+.016,a+.111,y-.32,6.24,0,.049,j%3?zinc:bronze);
      }
      const t=a+step*.5;
      if(upper(t))w.surface(t-.036,t+.036,6.25,deck-.28,.027,pearl);
      if(j && upper(a)){
        w.extrusion(a-.082,a+.082,6.27,deck-.29,0,.108,zinc);
        k.detail(()=>w.surface(a-.025,a+.025,6.3,deck-.35,.12,brass));
      }
    }
    const left=i%4;
    w.surface(0,w.length,6.2,deck,0,k.uv('office',left/32,(left+2*n)/32,10/34,9/34));
    // Two returns stop either side of the projecting sign on edge 4.
    const spans=edge===4?[[0,w.length-7.52],[w.length-6.24,w.length]]:[[0,w.length]];
    for(const [a,b] of spans){
      w.surface(a,b,6.19,6.42,.054,basalt);
      w.extrusion(a+.177,b-.177,6.23,6.34,.026,.112,bronze,brass);
    }
    w.surface(0,w.length,deck-.6,deck-.34,.048,ink);
    if(w.length>6)k.detail(()=>{
      for(let j=0;j<n;j++){
        const a=j*step;
        w.surface(a+.23,a+step-.23,deck-.452,deck-.4,.063,k.uv('light'));
      }
    });
  }
  trim(k,rim,deck-.34,deck,.135,basalt,pearl);
  // A narrow parapet around the public terrace has an inward face too.
  const outer=offset(parcel,-.12),inner=offset(parcel,-.35);
  for(const [i,w] of k.sides(outer).entries()){
    const j=(i+1)%outer.length,t=k.strip(inner[j],inner[i]);
    w.surface(0,w.length,deck,deck+.78,0,zinc);
    t.surface(0,t.length,deck,deck+.78,0,slate);
    const path=[outer[i],outer[j],inner[j],inner[i]];
    k.roof(path,deck+.78,pearl);
    k.volume(path,deck,deck+.78);
  }
}

// Open half-drum facing the street. Fixed side lights flank a central
// spindle and two visible leaves. Only the entrance drum reaches into
// the forecourt, with a straight accessible door between the two drums.
function revolving(k,plan,c){
  const base=.13,foot=k.level(at(plan(c,.89),0)),head=foot+2.83;
  const ring=r=>Array.from({length:15},(_,i)=>{
    const a=i*Math.PI/14;
    return plan(c-r*Math.cos(a),base+r*Math.sin(a));
  });
  const rim=ring(1.091),drum=ring(1.031);
  k.volume(rim,foot-.38,head+.42);
  k.roof(rim,head+.42,zinc);
  const pivot=at(plan(c,base),head);
  for(let i=0;i<14;i++){
    const w=k.strip(rim[i],rim[i+1]),l=w.length;
    w.surface(0,l,head,head+.42,0,bronze);
    w.surface(.008,l-.008,head+.069,head+.099,.017,k.uv('light'));
    k.face([pivot,at(rim[i],head),at(rim[i+1],head)],brass);
    if(i>=4 && i<10)continue;
    const pane=k.strip(drum[i],drum[i+1]),m=pane.length;
    const u=i<4?i/12:(i-6)/12;
    pane.surface(0,m,foot-.3,head,0,k.uv('lobby',u,u+1/12,.99,.58));
    pane.surface(0,m,foot+1.13,foot+1.18,.018,sky);
    pane.surface(0,m,foot-.34,foot+.155,.032,bronze);
    if(i===3 || i===10 || i===0 || i===13){
      const x=i===3||i===13?m:0;
      pane.extrusion(x-.032,x+.032,foot-.27,head+.03,-.026,.046,brass);
    }
  }
  const pin=plan(c,base+.064);
  const pole=k.circle(...pin,.084,10);
  for(const w of k.sides(pole))w.surface(0,w.length,foot-.32,head,0,brass);
  for(const s of [-1,1]){
    const w=k.strip(pin,plan(c+s*.712,base+.751)),l=w.length;
    const material=k.uv('lobby',s<0?.75:.8333,s<0?.8333:.9166,.987,.542);
    w.surface(0,l,foot-.28,head,.014,material);
    w.surface(l,0,foot-.28,head,-.014,material);
    w.extrusion(l-.045,l+.021,foot-.28,head+.026,-.052,.052,brass);
    w.surface(l+.021,l-.045,foot-.28,head+.026,-.052,bronze);
    for(const d of [-1,1]){
      const left=d===1?.067:l-.046,right=d===1?l-.046:.067;
      w.surface(left,right,foot-.21,foot+.128,d*.028,bronze);
      w.surface(left,right,foot+1.1,foot+1.16,d*.029,pearl);
    }
    k.detail(()=>{
      for(const height of [.71,1.58])
        w.extrusion(l-.216,l-.178,foot+height,foot+height+.052,-.123,.123,bronze);
      for(const d of [-.157,.1]){
        w.extrusion(l-.225,l-.169,foot+.647,foot+1.693,d,d+.057,brass);
        w.surface(l-.169,l-.225,foot+.647,foot+1.693,d,bronze);
      }
    });
  }
}

function entrance(k,w){
  const mid=w.length/2;
  const point=(x,y,d)=>w.p(mid+x,y,d);
  const plan=(x,d)=>{
    const [u,,v]=point(x,0,d);
    return [u,v];
  };
  const patch=(l,r,d,D)=>[plan(l,d),plan(l,D),plan(r,D),plan(r,d)];
  const pane=(l,r,y,h,d,c)=>w.surface(mid+l,mid+r,y,h,d,c);
  const beam=(l,r,y,h,d,D,...c)=>w.extrusion(mid+l,mid+r,y,h,d,D,...c);
  const height=(x,d)=>k.level(point(x,0,d));
  const sill=height(0,.316),head=sill+2.91;
  const low=sill+4.36,high=low+.641;
  const [x,z]=plan(0,1.77);
  const porch=[+(x+k.x).toFixed(2),+(z+k.z).toFixed(2),6.81];
  assert.deepEqual(porch,[-228.49,-434.68,6.81]);

  // A polished stone portal with cut corners. Carry the paving height
  // under each column, including the one on the downhill side.
  k.volume(patch(-6.11,6.11,-.05,.315),sill-.62,6.2);
  for(const s of [-1,1]){
    const u=s*5.46,y=height(u,.78);
    const path=[[1,.82],[.8,1],[-.8,1],[-1,.82],[-1,-.82],[-.8,-1],[.8,-1],[1,-.82]]
      .map(([a,b])=>plan(u-.58*a,.57+.65*b));
    k.volume(path,y-.52,low+.1);
    for(const side of k.sides(path)){
      const l=side.length;
      side.surface(0,l,y-.54,low+.094,0,l>.28?basalt:ash);
      if(l>.65){
        side.surface(.013,l-.013,y-.42,y+.31,.016,joint);
        side.surface(.026,l-.026,low-.214,low-.136,.012,brass);
        k.detail(()=>{
          for(let i=1;i<=3;i++)side.surface(.018,l-.018,y+i*.962,y+i*.962+.022,.022,ink);
          side.surface(l-.065,l-.028,y+.34,low-.27,.017,bronze);
        });
      }
    }
    revolving(k,plan,s*2.962);
    const a=s*6.88,b=height(a,.916);
    const planter=patch(a-.69,a+.69,.45,1.303);
    for(const p of k.sides(planter))p.surface(0,p.length,b-.3,b+.56,0,joint);
    k.volume(planter,b-.29,b+1.12);
    k.roof(planter,b+.56,bronze);
    for(const t of [-1,0,1]){
      const [u,v]=plan(a+.448*t,.875);
      shrub(k,u,v,b+.56,.292,.658-.118*Math.abs(t));
    }
  }

  // Flush sidelights and two level pull rails on the accessible route.
  pane(-4.82,4.82,sill-.47,low+.18,.116,k.uv('lobby'));
  for(const x of [-4.736,-1.49,1.49,4.736])
    beam(x-.061,x+.061,sill-.51,low+.148,.107,.254,bronze);
  for(const s of [-1,1]){
    const a=s<0?-1.163:0,b=s<0?0:1.163;
    const foot=u=>point(u,height(u,.313)+.052,.313);
    k.face([foot(a),point(a,head,.313),point(b,head,.313),foot(b)],
      k.uv('lobby',s<0?.5:7/12,s<0?7/12:8/12,.988,.525));
    k.face([point(a,sill-.55,.313),foot(a),foot(b),point(b,sill-.55,.313)],basalt);
    pane(a+.044,b-.044,sill+1.09,sill+1.13,.328,sky);
    const grip=s*.184;
    for(const y of [.821,1.636])beam(grip-.018,grip+.018,sill+y,sill+y+.046,.307,.416,bronze);
    beam(grip-.028,grip+.028,sill+.737,sill+1.777,.393,.448,brass);
    pane(grip+.028,grip-.028,sill+.737,sill+1.777,.393,bronze);
  }
  for(const x of [-1.163,0,1.163])
    beam(x-.041,x+.041,sill-.31,head+.057,.086,.36,bronze);
  beam(-1.314,1.314,head,head+.282,.09,.368,joint,brass);
  pane(-1.216,1.216,head+.089,head+.142,.382,k.uv('light'));
  beam(-4.81,4.81,head+.411,head+.533,.107,.225,joint,brass);
  for(let i=-5;i<=5;i++){
    const a=i*.852;
    beam(a-.028,a+.028,head+.468,low+.12,.108,.206,zinc);
  }

  // A coffered bronze soffit, continuous in the standard draw range.
  beam(-7.19,7.19,low,high,.052,3.93,eaves,slate,bronze);
  beam(-7.27,7.27,low-.061,high+.046,3.886,4.072,basalt,brass);
  pane(7.27,-7.27,low-.061,high+.046,3.886,bronze);
  // The hotel forecourt calls the same lift as the roof landing.
  k.volume(patch(-7.27,7.27,0,4.072),low-.09,high+.046,0);
  for(let j=0;j<12;j++){
    const a=mid+(j-6)*1.178;
    for(const d of [1.311,2.505,3.69]){
      w.cap(a+.068,a+1.11,low-.017,d,d-.997,ink);
      w.cap(a+.138,a+1.04,low-.029,d-.056,d-.931,k.uv('light'));
    }
    k.detail(()=>w.cap(a+.017,a+.049,low-.046,3.73,.35,brass));
  }
  k.nameplate(w,mid,low+.051,4.149,.524,'FOUR SEASONS HOTEL');
  return porch;
}

// Columns in the shared 32 x 34 atlas. Continuous crops carry reflections
// around the projecting fins. Several adjoining panes light as one room.
const elevations=[
  // bays, first column, top guest row
  [18,12,19],[2,27,12],[16,16,1],[4,24,16],
  [16,12,18],[4,26,12],[18,14,5],
];
const suites=[
  [5,24,14],...elevations.slice(1,6),[3,25,12],[11,10,7],[12,19,2],
];
const crest=[99.86,100.62,99.48,97.92,99.61,100.42,98.81,98.09,99.04];

function glazing(k,path,high){
  const low=high?terrace:deck;
  const cap=high?offset(path,-.334):null;
  for(const [i,w] of k.sides(path).entries()){
    const [bays,col,row]=high?suites[i]:elevations[i];
    const step=w.length/bays;
    const face=(x,r,n)=>k.uv('office',x/32,(x+bays)/32,(r+n)/34,r/34);
    const publicTop=high?terrace:rooms;
    const count=high?11:4,last=high?roof:terrace;
    w.surface(0,w.length,publicTop,last,0,face(col,row+(high?0:11),count));
    if(!high){
      w.surface(0,w.length,deck,rooms,0,face(i*2,4+i*3,8));
      for(let floor=1;floor<=8;floor++){
        const y=deck+floor*(rooms-deck)/8;
        w.surface(0,w.length,y-.782,y-.217,.045,ink);
        w.surface(0,w.length,y-.226,y-.115,.071,zinc);
        if(floor===8)w.surface(0,w.length,y-.717,y-.34,.074,k.uv('vent'));
        k.detail(()=>w.surface(0,w.length,y-.1,y-.064,.048,brass));
      }
    }
    for(let j=1;j<=count;j++){
      const y=publicTop+j*(last-publicTop)/count;
      w.surface(0,w.length,y-.244,y-.122,.028,joint);
      k.detail(()=>w.surface(0,w.length,y-.13,y-.095,.046,zinc));
    }
    // Project a pair of deep bronze blades beside the larger bays.
    // At the setback use short, capped members below the garden paving.
    for(let j=1;j<bays;j++){
      const x=j*step;
      const main=j%4===0 || j===1 || j===bays-1;
      const t=main?.119:.056,d=main?.392:.185;
      const end=high?crest[i]+(crest[(i+1)%path.length]-crest[i])*j/bays-.378:terrace-.15;
      w.extrusion(x-t,x+t,low+.052,end,-.034,d,main?bronze:joint,zinc);
      if(main){
        w.surface(x-t+.023,x+t-.023,low+.127,end-.13,d+.014,pearl);
        w.extrusion(x+.194,x+.25,low+.096,last-.29,-.015,.266,ink,zinc);
        if(high)w.surface(x-.039,x+.039,roof+.081,end-.209,d+.034,k.uv('light'));
      }
      k.detail(()=>{
        w.surface(x-t*.6,x+t*.6,low+.231,last-.319,d+.028,main?brass:ash);
        if(!main)w.surface(x+.12,x+.169,publicTop+.22,last-.372,.052,ink);
      });
    }
    if(!high)continue;
    // Raked, two-sided louvre screen with a solid top and returns at
    // every change of direction. Its peak stays below the lift roof.
    const j=(i+1)%upper.length,a=crest[i],b=crest[j];
    const band=(l,h,c)=>k.face([
      w.p(0,a-l),w.p(0,a-h),w.p(w.length,b-h),w.p(w.length,b-l),
    ],c);
    k.face([w.p(0,roof),w.p(0,a-.33),w.p(w.length,b-.33),w.p(w.length,roof)],k.uv('reveal'));
    band(.33,.11,joint);
    band(.11,0,brass);
    const P=at(upper[i],a),Q=at(upper[j],b),U=at(cap[i],a),V=at(cap[j],b);
    // The sloping cap and the offset edge need not be coplanar.
    k.face([Q,P,U],pearl);
    k.face([Q,U,V],pearl);
    k.face([at(cap[j],roof),V,U,at(cap[i],roof)],slate);
    k.volume([upper[i],upper[j],cap[j],cap[i]],roof,Math.max(a,b));
  }
  // Wrap each change of direction in a folded post on the bisector.
  const tips=offset(path,.252);
  for(const [i,w] of k.sides(path).entries()){
    const last=(i+path.length-1)%path.length;
    const other=k.strip(path[last],path[i]);
    const y=high?crest[i]-.061:terrace-.18;
    const turn=[other.p(other.length-.163,0,-.022),at(tips[i],0),w.p(.163,0,-.022)];
    const outline=turn.map(([x,,z])=>[x,z]);
    for(let j=0;j<2;j++){
      const face=k.strip(outline[j],outline[j+1]);
      face.surface(0,face.length,low,y,0,j?zinc:bronze);
    }
    k.roof(outline,y,pearl);
  }
}

function curtain(k){
  k.volume(tower,deck,terrace);
  k.volume(upper,terrace,roof);
  k.roof(tower,terrace,0x9e9585);
  k.roof(upper,roof,0x737a7b);
  glazing(k,tower,false);
  glazing(k,upper,true);
  trim(k,tower,terrace-.186,terrace,.229,bronze,brass);
  // Raised hotel name on the long elevation above Saemunan-ro.
  const w=k.sides(upper)[4],m=w.length/2;
  w.extrusion(m-7.32,m+7.32,roof+.616,roof+2.04,0,.468,joint,bronze);
  k.nameplate(w,m,roof+.808,.504,1.033,'FOUR SEASONS');
}

// An open-air lounge below the two guest wings. Model the planters,
// tables and parasols as distinct silhouettes when seen from the roof.
function gardenTerrace(k){
  const y=terrace;
  const box=(l,r,a,b,h,c,t)=>{
    k.block(l,r,a,b,y,h+y,c,t);
    k.volume(k.rect(l,r,a,b),y,y+h);
  };
  // Shared mitres at the north-west return and both guest wings.
  const outer=offset(garden,-.063),inner=offset(garden,-.31);
  for(const i of [0,3]){
    const j=(i+1)%4;
    const outline=[outer[i],outer[j],inner[j],inner[i]];
    const w=k.strip(outer[i],outer[j]),l=w.length;
    const back=k.strip(inner[j],inner[i]);
    k.volume(outline,y,y+1.166);
    w.surface(0,l,y,y+1.166,0,slate);
    back.surface(0,back.length,y,y+1.166,0,joint);
    k.roof(outline,y+1.166,brass);
    back.surface(.16,back.length-.16,y+.381,y+.439,.016,k.uv('light'));
    const n=Math.ceil(l/2.5);
    for(let j=0;j<n;j++){
      const x=(j+.5)*l/n;
      w.extrusion(x-.042,x+.042,y-.013,y+1.144,-.009,.046,bronze);
      w.cap(x-.377,x+.377,y+1.178,-.178,-.066,k.uv('light'));
    }
  }
  // Planter boxes below the balustrade, clear of the French doors.
  for(const [x,z,along] of [[-12,-17.43,1],[-5.8,-17.6,1],[.57,-17.78,1],
    [-16.19,-11.98,0],[-16.85,-5.57,0],[-17.49,.84,0]]){
    const a=along?2.37:.51,b=along?.51:2.37;
    box(x-a,x+a,z-b,z+b,.51,basalt,0x494431);
    for(let i=-2;i<=2;i++){
      const u=x+i*.85*along,v=z+i*.85*(1-along);
      shrub(k,u,v,y+.51,.473,.899+.189*Math.cos(i*2+x+z));
    }
    const lip=k.sides(k.rect(x-a,x+a,z-b,z+b))[along?2:1];
    lip.surface(.19,lip.length-.19,y+.22,y+.265,.013,k.uv('light'));
  }
  // https://press.fourseasons.com/seoul/hotel-news/2026/urban-picnic2/
  // Seating in the greenery. Furniture and timber inlays are illustrative.
  const canvas=0xdf914c,linen=0xdab991;
  for(const [x,z] of [[-11.58,-12.86],[-3.21,-12.98],[-12.17,-4.63]]){
    k.roof(k.rect(x-1.71,x+1.71,z-2.148,z+2.148),y+.012,0x725945);
    k.detail(()=>{
      for(let i=0;i<14;i++){
        const a=z-2.087+i*.298;
        k.roof(k.rect(x-1.653,x+1.653,a,a+.279),y+.024,i%3?0xab8d6a:0x95795a);
      }
    });
    const rim=k.circle(x,z,2.22,10);
    for(const [i,p] of rim.entries()){
      const q=rim[(i+1)%rim.length];
      k.face([at(p,y+2.68),[x,y+3.19,z],at(q,y+2.68)],i%2?canvas:0xca773c);
      k.face([at(q,y+2.638),[x,y+3.148,z],at(p,y+2.638)],linen);
      k.face([at(p,y+2.638),at(p,y+2.68),at(q,y+2.68),at(q,y+2.638)],bronze);
    }
    k.volume(rim,y+2.638,y+3.19);
    box(x-.077,x+.077,z-.077,z+.077,3.154,bronze,brass);
    box(x-.78,x+.78,z-.44,z+.44,.746,joint,linen);
    for(const s of [-1,1]){
      const v=z+s*1.26;
      box(x-1.14,x+1.14,v-.31,v+.31,.457,bronze,pearl);
      const t=v+s*.296;
      box(x-1.16,x+1.16,t-.063,t+.063,.918,bronze,linen);
      k.detail(()=>{
        for(const u of [x-.54,x+.54])
          k.block(u-.47,u+.47,v-.26,v+.26,y+.457,y+.56,canvas,linen);
      });
    }
  }
  const door=k.sides(upper)[7],m=door.length*.5;
  door.surface(m-1.51,m+1.51,y,y+3.155,.432,k.uv('lobby',.5,.667,.99,.51));
  for(const x of [m-1.51,m,m+1.51])door.extrusion(x-.049,x+.049,y-.022,y+3.213,-.023,.502,bronze,brass);
  for(const x of [m-.173,m+.173])door.extrusion(x-.026,x+.026,y+.77,y+1.75,.42,.562,brass);
  door.extrusion(m-1.544,m+1.544,y-.042,y+.061,-.018,.527,bronze,brass);
  door.extrusion(m-1.712,m+1.712,y+3.123,y+3.34,-.014,.642,basalt,bronze);
  door.surface(m-1.411,m+1.411,y+3.193,y+3.269,.658,k.uv('light'));
  const frame=[[m-1.57,0],[m+1.57,0],[m+1.57,.51],[m-1.57,.51]].map(([x,d])=>{
    const [u,,v]=door.p(x,y,d);
    return [u,v];
  });
  k.volume(frame.reverse(),y,y+3.34);
}

function rooftop(k,h){
  // One flat mechanical penthouse carries the landing. Leave the north-
  // west setback completely open to the sky down to the fifteenth floor.
  const core=k.rect(.25,12.12,.41,10.34);
  k.volume(core,roof,h,0);
  k.roof(core,h,0xa6a69e);
  const stair=6.45,mid=stair-core[0][0];
  for(const [i,w] of k.sides(core).entries()){
    w.surface(0,w.length,roof,h,0,slate);
    const bays=i===0?[[0,mid-1.55],[mid+1.55,w.length]]:[[0,w.length]];
    for(const [a,b] of bays){
      w.surface(a+.51,b-.51,roof+.42,h-.59,.024,k.uv('vent'));
      w.extrusion(a+.025,b-.025,h-.34,h,0,.22,zinc,pearl,ink);
    }
    for(let j=1;j<=3;j++){
      const a=w.length*j/4;
      if(i || Math.abs(a-mid)>1.62)w.extrusion(a-.08,a+.08,roof+.33,h-.42,0,.107,zinc);
    }
  }
  roofStairs(k,[stair,core[0][1]],[0,-1],roof,h);
  for(const [x,z] of [[12.22,-11.73],[12.22,-4.52],[-10.8,10.12],[-10.8,16.16],[10.66,15.87]]){
    k.plant(x,z,7.63,4.29,roof,1.96);
    k.volume(k.rect(x-3.815,x+3.815,z-2.145,z+2.145),roof,roof+2.042);
  }
  const rack=k.rect(-4.17,4.73,14.1,18.28);
  k.volume(rack,roof,roof+1.32);
  k.block(-4.17,4.73,14.1,18.28,roof,roof+1.32,slate,zinc);
  for(const w of k.sides(rack))w.surface(.17,w.length-.17,roof+.21,roof+1.15,.024,k.uv('vent'));
  for(let i=0;i<9;i++){
    const x=-3.96+i*.948;
    k.roof(k.rect(x,x+.864,14.35,18.02),roof+1.345,ink);
  }
  return [6.2,5.4];
}

export async function fourSeasons(site){
  const {x,z,h,newPts,ground}=site;
  assert.ok(site.ry===0 && newPts.length===28 && h===100.9 && site.floors===25);
  const base=ground(x,z),coll=[],far=[],walls=[];
  // Stop horizontal strokes at the side of the stem, avoiding coplanar
  // strips where letters glow on the same metal backing.
  const letters={
    A:'1a 14 31 71 94 9a/28 88', E:'91 11 1a 9a/25 75', F:'91 11 1a/25 75',
    H:'11 1a/91 9a/25 85', L:'11 1a 9a', R:'1a 11 71 93 94 76 26/67 9a',
    T:'11 91/52 5a', U:'11 18 3a 7a 98 91', ' ':'',
  };
  const k=officeKit({...site,unitsPerMetre:180,joinLetters:true,strokeRadius:.406,letters});
  k.x=x;
  k.z=z;
  k.level=([u,,v])=>ground(x+u,z+v)-base;
  k.volume=(path,low,h,lift=false)=>coll.push({
    pts:path.map(p=>p.map(fix)),low:fix(low),h:fix(h),lift,
  });
  const points=Array.from({length:newPts.length/2},(_,i)=>[newPts[2*i]-x,newPts[2*i+1]-z]);
  podium(k,points.slice().reverse());
  const porch=entrance(k,k.strip(points[10],points[9]));
  curtain(k);
  gardenTerrace(k);
  const landing=rooftop(k,h);
  const proxy=(l,r,a,b,y,Y,color,wall=-14)=>{
    far.push([l,r,a,b,y,Y,color]);
    walls.push(wall);
  };
  proxy(-24.2,23.6,-24.1,24.8,6.5,deck,0x696d70);
  proxy(-18.7,19.6,-18.86,21.08,deck,rooms,0x485866);
  proxy(-18.67,19.58,-18.85,21.06,rooms,terrace,0x445c70);
  proxy(-18.45,19.55,6.14,21.04,terrace,99.38,slate);
  proxy(-5.97,19.64,-1.84,6.14,terrace,99.02,slate);
  proxy(4.49,19.8,-19.22,-1.84,terrace,100.34,slate);
  proxy(.25,12.12,.41,10.34,99.02,h,ash);
  return {asset:await k.finish(),coll,far,walls,porch,landing};
}

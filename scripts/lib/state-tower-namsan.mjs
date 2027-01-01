// Toegye-ro is the low, north frontage. The shop floor follows the
// seven surveyed corners. Above, a second plane of stone piers diverges
// slightly from the glass. See contributions/assets/state-tower-namsan.json.
import {officeKit} from './teheran-office.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {roofStairs} from './roof-stairs.mjs';

const grey=0x767672,stone=0xbeb8a9,pale=0xd5cfc2,shadow=0x514e49;
const bronze=0x8a704e,gold=0xd4bb88,steel=0x697b81,ink=0x24343d;
const portal=38.45,base=10.65,pitch=4.15,floor=i=>base+i*pitch,deck=floor(22);
const body=[-16.65,29.85,-18.55,15],platform=[-5.12,8.22,-7.6,4.6];
const fix=x=>+x.toFixed(3);

// Three-dimensional stone returns cast a graded shadow across the
// windows. The screen changes depth by 74 cm along the wall.
function lattice(k,w,index){
  const {surface,extrusion:beam,length:L,p}=w;
  const front=index===0;
  const n=index%2?22:30,bay=L/n;
  const u=[1,7,2,3][index],v=[2,6,10,4][index];
  surface(0,L,base-.04,deck,0,k.uv('office',u/32,(u+n)/32,(v+22)/34,v/34));
  for(let j=1;j<22;j++){
    const y=floor(j);
    surface(0,L,y-.077,y+.051,.043,steel);
    k.detail(()=>surface(0,L,y+.078,y+.12,.057,pale));
  }
  for(let i=1;i<n;i++){
    const x=i*bay;
    surface(x-.056,x+.056,base,deck,.033,ink);
    k.detail(()=>surface(x-.021,x+.012,base,deck,.046,steel));
  }
  const d=x=>.32+.74*(index%2?1-x/L:x/L);
  const groups=front?[[0,10],[20,30]]:[[0,n]];
  for(const [a,b] of groups){
    for(let i=a;i<=b;i+=2){
      const x=i*bay,r=i===a||i===b?.372:.231;
      const l=Math.max(0,x-r),h=Math.min(L,x+r),D=d(x);
      beam(l,h,base-.06,deck+.36,-.026,D,grey,stone,shadow);
      surface(l,h,base-.058,deck+.332,D+.018,i%4?pale:stone);
      surface(h-.068,h,base+.48,deck-.18,D+.031,grey);
      k.detail(()=>{
        // A narrow chamfer on the sunward corner catches grazing light.
        k.face([p(l,base,D+.018),p(l,deck,D+.018),p(l+.056,deck,D+.046),p(l+.056,base,D+.046)],pale);
      });
      for(let j=1;j<11;j++){
        const y=floor(j*2);
        k.detail(()=>surface(l+.058,h-.07,y-.034,y+.033,D+.033,shadow));
      }
    }
    // Paired horizontal rails carry the changho pattern around the turn.
    // Keep the front of each rail just below its two meeting pier faces.
    const l=a*bay,r=b*bay,dl=d(l)-.108,dr=d(r)-.108;
    function course(y,Y,mat){
      k.face([p(l,y,dl),p(l,Y,dl),p(r,Y,dr),p(r,y,dr)],mat);
    }
    for(let j=0;j<=11;j++){
      const y=floor(j*2);
      course(y-.058,y+.286,stone);
      course(y+.286,y+.34,pale);
      k.face([p(l,y+.34,.01),p(r,y+.34,.01),p(r,y+.34,dr),p(l,y+.34,dl)],pale);
      k.face([p(l,y-.058,dl),p(r,y-.058,dr),p(r,y-.058,.01),p(l,y-.058,.01)],shadow);
      course(y+.34,y+.452,k.uv(j%3?'light':'liner'));
      if(j<11){
        const mid=y+pitch;
        course(mid-.083,mid+.09,grey);
        course(mid+.09,mid+.144,pale);
        k.face([p(l,mid+.144,.019),p(r,mid+.144,.019),p(r,mid+.144,dr),p(l,mid+.144,dl)],stone);
        k.face([p(l,mid-.083,dl),p(r,mid-.083,dr),p(r,mid-.083,.019),p(l,mid-.083,.019)],shadow);
      }
    }
  }
  beam(0,L,deck-.12,deck+.37,-.035,.184,grey,stone);
  if(front)media(k,w,10*bay,20*bay);
}

// An original still on the media wall across floors 5~10. Two offset
// ridges of amber and cool light sit behind the glass joint covers.
// Both UV sets use the office atlas, including the thin lit reveals.
function media(k,w,l,r){
  const {surface,extrusion:beam}=w;
  const cell=(r-l)/20;
  // Separate the display from the office lights behind it. Leave the
  // outer panes clear and keep the same mullions over both kinds of glass.
  surface(l+cell*2,r-cell*2,floor(2),floor(8),.054,k.uv('reveal',.19,.92,.68,.28));
  for(let i=0;i<=10;i++){
    const x=l+i*cell*2;
    beam(x-.07,x+.07,base,deck,.014,.147,steel,stone);
  }
  // Draw a skyline above two ridges. The dark inter-pixel strips leave
  // the image legible in daylight and isolate the occupied rooms at night.
  for(let i=0;i<24;i++){
    const a=l+cell*(2+i*2/3);
    const high=10+6.7*Math.exp(-(((i-13)/5.6)**2))+1.6*Math.sin(i*.41+.4);
    const low=6+1.82*Math.cos(i*.35+2.4)+.12*i;
    for(let j=0;j<36;j++){
      const y=floor(2+j/6);
      const tower=i===13&&j>=15&&j<=31 || j>=24&&j<=25&&i>=11&&i<=15;
      const line=Math.abs(j-high)<1.1,water=Math.abs(j-low)<.94;
      const dot=j>low && j<high && (i*13+j*9)%11<3;
      if(!tower && !line && !water && !dot)continue;
      const top=y+(dot && !tower ? .29 : .612);
      surface(a+.053,a+cell*2/3-.053,y+.087,top,.08,k.uv(tower||water?'light':'liner'));
      if(tower||line)k.detail(()=>surface(a+.063,a+cell*2/3-.063,y+.023,y+.057,.081,k.uv('liner')));
    }
  }
  for(const y of [floor(2),floor(8)]){
    beam(l,r,y-.086,y+.12,.012,.187,ink,steel);
  }
}

function roof(k,h){
  const plan=k.rect(...body);
  const sides=k.tier(plan,base-.04,deck,0xa4a398);
  for(const [i,w] of sides.entries()){
    lattice(k,w,i);
    k.edge(w,.12,w.length-.12,deck,.72);
  }
  k.proxy(body,base,deck,0x79868a);
  const room=k.box(platform,deck-.056,h,grey,0xb0b1a8);
  k.proxy(platform,deck,h,0x858981);
  // Keep the stair throat clear of louvres, joinery and roof equipment.
  for(const [i,w] of room.entries()){
    if(i===1)continue;
    w.surface(.58,w.length-.58,deck+.72,h-.57,.038,k.uv('vent'));
    for(let j=1;j<6;j++){
      const x=j*w.length/6;
      w.extrusion(x-.054,x+.054,deck+.58,h-.46,.023,.133,steel,pale);
    }
    w.cap(.28,w.length-.28,h+.012,-.48,-.28,pale);
  }
  roofStairs(k,[platform[1],-1.5],[1,0],deck,h);
  for(const x of [-10.71,21.33]){
    const y=deck+1.78;
    k.plant(x,-12.67,6.36,3.73,deck,1.78);
    k.volume(k.rect(x-3.18,x+3.18,-14.535,-10.805),deck,y);
  }
  for(const z of [-8.81,7.13]){
    for(let i=0;i<26;i++){
      const x=-11.32+1.353*i;
      k.roof(k.rect(x,x+1.317,z,z+1.06),deck+.014,0xcecabd);
    }
  }
  for(const x of [-12.51,24.15]){
    for(let i=0;i<12;i++){
      const z=-8.78+i*1.406;
      k.roof(k.rect(x,x+1.13,z,z+1.36),deck+.014,0xcecabd);
    }
  }
  for(const x of [-11.5,18.8]){
    k.garden([x,x+6,10.32,11.7],deck);
  }
  // Drainage seams and recessed inspection covers stay below the tread
  // lips. The path beyond the last riser has a flat, unbroken run-out.
  for(let i=1;i<12;i++){
    const x=body[0]+i*3.875;
    if(x>7 && x<22)continue;
    k.roof(k.rect(x-.027,x+.027,-17.98,-9.1),deck+.012,grey);
    k.roof(k.rect(x-.027,x+.027,8.56,14.41),deck+.012,grey);
  }
  for(const x of [-14.51,27.27])for(const z of [-9.94,8.43]){
    k.roof(k.rect(x-.47,x+.47,z-.32,z+.32),deck+.021,shadow);
    k.detail(()=>{
      for(let j=-3;j<=3;j++){
        const t=x+j*.114;
        k.roof(k.rect(t-.029,t+.029,z-.3,z+.3),deck+.036,steel);
      }
    });
  }
  for(const [i,w] of room.entries()){
    const s=w.length;
    if(i===1)continue;
    for(let j=1;j<7;j++){
      const t=j*s/7;
      w.cap(t-.026,t+.026,h+.012,-.97,-.5,steel);
    }
  }
  return [1.55,-1.5];
}

// The revolving door has a segmented barrel, radial leaves,
// a drum head and a slim brass transom. Its arc stays outside the clear
// approach to the hinged pair beside it.
function drum(k,pt,grade){
  const radius=1.21,cx=3.16;
  const arc=(i,r=radius)=>{
    const a=Math.PI*(i/16-.5);
    return pt(cx+r*Math.sin(a),.213+r*Math.cos(a));
  };
  const plan=r=>Array.from({length:17},(_,i)=>{
    const [x,,z]=arc(i,r);
    return [x,z];
  });
  const glass=plan(radius),hood=plan(radius+.09);
  const sill=grade(pt(cx,.51)),head=sill+2.73;
  const [x,,z]=pt(cx,.409),pivot=[x,z];
  const outline=[...glass.slice(0,7),pivot,...glass.slice(10)];
  k.volume(outline,sill-.51,head,0);
  k.volume(hood,head,head+.32,0);
  k.roof(hood,head+.32,steel);
  const spindle=k.circle(x,z,.092,10);
  for(const w of k.sides(spindle))w.surface(0,w.length,sill-.21,head,0,bronze);
  for(const [A,B] of [[glass[6],pivot],[pivot,glass[10]]]){
    const w=k.strip(A,B);
    w.surface(0,w.length,sill-.21,head,0,k.uv('lobby',.13,.21,.974,.52));
    for(const y of [sill+.119,sill+1.23,head-.19]){
      w.extrusion(0,w.length,y,y+.061,-.024,.037,steel,pale);
    }
  }
  const posts=k.sides(glass);
  for(let i=0;i<16;i++){
    const w=posts[i],l=w.length;
    const low=grade(arc(i));
    const u=(i+4)/24;
    if(i<6||i>=10){
      w.surface(0,l,low-.31,head,0,k.uv('lobby',u,u+1/24,.985,.51));
      w.surface(0,l,low-.28,low+.14,.016,steel);
      w.surface(0,l,sill+1.24,sill+1.293,.012,pale);
      if(i%4===0)w.extrusion(0,.05,low-.26,head,-.027,.037,bronze,steel);
    }
    const [u0,v0]=hood[i],[u1,v1]=hood[i+1];
    k.face([pt(cx,.213,head),[u0,head,v0],[u1,head,v1]],shadow);
    const h=k.strip(hood[i],hood[i+1]);
    h.surface(0,h.length,head,head+.32,0,steel);
    h.surface(0,h.length,head+.043,head+.089,.014,k.uv('light'));
    h.cap(0,h.length,head,0,-.125,bronze);
  }
  // The rotating leaves meet the fixed outer panes on two brass stiles.
  for(const side of [-1,1]){
    const [x,,z]=arc(8+side*2,radius+.007);
    const ring=k.circle(x,z,.035,6);
    for(const w of k.sides(ring))w.surface(0,w.length,sill+.04,head,0,gold);
  }
}

function entry(k,w,world,grade,coll){
  const m=portal;
  const pt=(x,d,y=0)=>w.p(m+x,y,d);
  const face=(l,r,y,Y,d,c)=>w.surface(m+l,m+r,y,Y,d,c);
  const beam=(l,r,y,Y,d,D,c,t=c,u=c)=>w.extrusion(m+l,m+r,y,Y,d,D,c,t,u);
  const volume=(l,r,d,D,low,h,lift)=>{
    const pts=[[l,d],[r,d],[r,D],[l,D]].map(([s,t])=>{
      const [x,,z]=pt(s,t);
      return [fix(x),fix(z)];
    });
    coll.unshift({pts,low:fix(low),h:fix(h),lift});
  };
  const porch=[...world(pt(0,1.2)).map(fix),3.2];
  const walk=grade(pt(0,1.2)),sill=grade(pt(0,.32));
  const high=walk+4.27,low=high-.31;
  volume(-4.88,4.88,-.16,.26,sill-.85,base,0);
  face(-4.88,4.88,sill-.72,base-.41,.097,k.uv('lobby'));
  for(let i=-4;i<=4;i++){
    const x=i*1.132;
    beam(x-.038,x+.038,sill-.62,base-.35,.073,.169,ink,steel);
  }
  for(const x of [-4.76,4.76])
    beam(x-.158,x+.158,grade(pt(x,.12))-.41,base-.33,.038,.246,steel,pale);
  // Two stacked rails and a deep underside above the walk target.
  volume(-5.09,5.09,.073,3.64,low,high,0);
  beam(-5.04,5.04,low+.048,high-.024,.071,3.59,ink,steel,shadow);
  beam(-5.09,5.09,low,high,3.53,3.64,bronze,pale,ink);
  face(-5.04,5.04,low+.08,low+.181,3.653,k.uv('liner'));
  // Sloping stays carry the leading edge back to the steel piers.
  for(const x of [-4.76,-2.264,2.264,4.76]){
    const stay=(u,v)=>pt(x+u,v,v<1?high+2.3:high-.03);
    const a=stay(-.033,.163),b=stay(.033,.163);
    const c=stay(.033,3.361),d=stay(-.033,3.361);
    const lift=([x,y,z])=>[x,y+.073,z];
    k.face([a,d,c,b],shadow);
    k.face([lift(a),lift(b),lift(c),lift(d)],pale);
    k.face([a,lift(a),lift(d),d],steel);
    k.face([b,c,lift(c),lift(b)],steel);
    beam(x-.131,x+.131,high+2.127,high+2.452,.072,.237,steel,pale);
  }
  for(let i=0;i<10;i++){
    const x=i-5;
    beam(x-.039,x+.039,low+.014,high,.21,3.495,steel,pale);
    w.cap(m+x+.27,m+x+.73,low+.027,3.19,3.03,k.uv('light'));
    w.cap(m+x+.27,m+x+.73,low+.027,1.27,1.11,k.uv('light'));
    k.detail(()=>{
      for(let j=1;j<5;j++){
        const s=m+x+j/5;
        w.cap(s-.018,s+.018,low+.038,3.48,.28,bronze);
      }
    });
  }
  const head=sill+2.81;
  beam(-1.224,1.224,head,head+.21,.064,.316,steel,pale);
  face(-1.084,1.084,head+.049,head+.086,.328,k.uv('light'));
  for(const i of [-1,0]){
    const a=i*1.132,b=a+1.132;
    const t=i?-.19:.19,y=grade(pt(t,.32));
    face(a,b,y-.27,head,.26,k.uv('lobby',(i+6)/12,(i+7)/12,.985,.51));
    face(a,b,y+1.172,y+1.228,.279,pale);
    beam(a+.034,b-.034,y+.089,y+.174,.25,.293,steel,pale);
    beam(t-.026,t+.026,y+.76,y+1.89,.34,.401,gold,pale);
    for(const h of [y+.89,y+1.76])beam(t-.022,t+.022,h,h+.066,.251,.358,bronze);
    const edge=(s,d,lift)=>pt(s,d,grade(pt(s,d))+lift);
    for(let j=0;j<4;j++){
      const l=a+.283*j,r=l+.283;
      k.face([edge(l,.248,.068),edge(r,.248,.068),edge(r,.42,.068),edge(l,.42,.068)],stone);
      k.face([edge(l,.42,-.21),edge(l,.42,.068),edge(r,.42,.068),edge(r,.42,-.21)],grey);
    }
  }
  for(const x of [-1.132,0,1.132])
    beam(x-.033,x+.033,sill-.26,head,.091,.316,steel,pale);
  drum(k,pt,grade);

  // Layered stone, raised metal lettering and a small strip of flowers.
  // Keep the base of the sign out of the swing-door approach.
  const foot=grade(pt(-3.49,.3));
  volume(-4.81,-2.25,.05,.73,foot-.51,foot+.39,false);
  beam(-4.81,-2.25,foot-.51,foot+.39,.056,.73,grey,0x364734);
  beam(-4.75,-2.31,foot+.22,foot+2.08,.074,.24,shadow,stone);
  for(let j=0;j<6;j++){
    const y=foot+.439+j*.279;
    face(-4.7,-2.36,y,y+.249,.252,j%2?0x887762:0x736452);
  }
  k.nameplate(w,m-3.53,foot+1.39,.284,.209,'STATE TOWER');
  k.nameplate(w,m-3.53,foot+.946,.284,.235,'NAMSAN');
  k.detail(()=>{
    for(let i=0;i<16;i++){
      const [x,,z]=pt(-4.68+i*.151,.51+.082*Math.sin(i*2));
      k.roof(k.circle(x,z,.117,6),foot+.416,0x526636);
      k.roof(k.circle(x,z,.064,5),foot+.45+.017*Math.sin(i),i%3?0xc95044:0xe5a35d);
    }
  });
  return porch;
}

export async function stateTowerNamsan(site){
  const kit=officeKit({...site,blueGlass:false,joinLetters:true,strokeRadius:.456,
    letters:{' ':'',W:'11 2a 55 8a 91',M:'1a 11 56 91 9a'}});
  const {x,z,ry,ground}=site,c=Math.cos(ry),s=Math.sin(ry);
  const world=([u,,v])=>[x+c*u+s*v,z+c*v-s*u];
  const origin=ground(x,z),grade=p=>ground(...world(p))-origin;
  const skin=shopfront(kit,site,base);
  const coll=[{...skin,lift:false}],far=[],walls=[];
  const k={...kit,...roofTerraces(kit,coll,far,walls)};
  const edges=k.sides(skin.pts);
  for(const [i,w] of edges.entries()){
    const n=Math.max(1,Math.round(w.length/2.44));
    for(let j=0;j<n;j++){
      const x=j*w.length/n;
      if(i===1 && Math.abs(x-portal)<5.1)continue;
      const pier=j%3===0,r=pier?.163:.057;
      const l=Math.max(x-r,.014);
      w.extrusion(l,x+r,grade(w.p(x,0,.1))-.5,base-.26,.027,pier?.134:.092,pier?stone:steel,pale);
      if(pier)k.detail(()=>w.surface(l,l+.036,grade(w.p(x,0,.1))-.18,base-.42,.145,pale));
    }
    w.surface(0,w.length,base-.61,base-.34,.087,shadow);
    w.surface(0,w.length,base-.739,base-.619,.112,stone);
    for(let j=0;j<n;j++){
      const a=j*w.length/n,b=(j+1)*w.length/n;
      w.surface(a+.14,b-.14,base-.99,base-.89,.098,k.uv('light'));
    }
  }
  const porch=entry(k,edges[1],world,grade,coll);
  const landing=roof(k,site.h);
  coll.find(b=>b.h===site.h).lift=0;
  return {asset:await k.finish(),coll,far,walls,porch,landing};
}

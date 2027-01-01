// Daewoo Dio Superium 2 (north lot) and 1 (south lot), Bongcheon-dong.
// The view from exit 3 on 27 June 2025 shows the two upper storeys of
// punched windows over a darker retail base, a glazed north atrium and
// a planted terrace, and the change of direction in the southern house.
// The upper setbacks, hidden elevations and roofs are estimates.
// All plans below are clockwise on the map. Positive z points south.
import assert from 'node:assert/strict';
import { ShapeUtils,Vector2 } from 'three';
import { retailMesh } from './myeong-retail.mjs';
import { splitPalette } from './split-palette.mjs';
import { superiumAtlas,salt } from './gwanak-superium-atlas.mjs';

const {min,max,floor,round}=Math;
const fix=t=>+t.toFixed(3);
const at=(s,t,d=0)=>{const [x,,z]=s.p(t,0,d);return [x,z];};
const rect=(s,l,r,a,b)=>[at(s,l,b),at(s,r,b),at(s,r,a),at(s,l,a)];
const axis=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];

// Retain the diagonals of the lot and the deep notches between the
// flats. Only the street side recedes from the roof of the shops.
function upperPlan(pts,north,strip){
  const plan=new Map(pts.map((p,i)=>[i,p]));
  if(north){
    const northWall=strip(pts[24],pts[25]);
    plan.set(24,at(northWall,7.05));
    // The small joints on the east side of the recess share a lintel.
    for(const i of [3,4,23])plan.delete(i);
  }else{
    plan.set(27,at(strip(pts[26],pts[27]),3.05));
    plan.set(30,at(strip(pts[30],pts[31]),0,-4.9));
    plan.set(31,at(strip(pts[30],pts[31]),19.12,-4.9));
    plan.delete(28);
    plan.delete(29);
  }
  return plan;
}

function lobby(k,wall,u){
  const {ground,uv,volume,site:{x,z}}=k;
  const [a,b]=at(wall,u,1.58),porch=[fix(x+a),fix(z+b),2.85];
  const y=ground([a,b]),Y=y+4.27;
  const {surface,extrusion:rib}=wall;
  const l=u-2.08,r=u+2.08;
  // Two sliding doors between sidelight panes. The surveyed wall supplies
  // collision at their glass. Stop the posts outside the pedestrian sweep.
  surface(l,r,y-.38,Y-.27,.024,uv('shop1'));
  for(const t of [l,u-.92,u,u+.92,r]){
    const w=t===l||t===r?.125:.039;
    rib(t-w,t+w,y-.14,Y-.29,.016,t===l||t===r?.24:.08,uv('frame'));
  }
  for(const sign of [-1,1]){
    const t=u+sign*.115;
    rib(t-.022,t+.022,y+.87,y+1.65,.024,.129,uv('paper'));
    surface(t+sign*1.84-.038,t+sign*1.84+.038,y+1.32,y+2.19,.085,uv('lamp'));
  }
  surface(l,r,y+2.68,y+3.09,.086,uv('liner'));
  surface(l,r,y+2.71,y+2.75,.09,uv('caramel'));
  const edge=2.4;
  rib(l-.26,r+.26,Y-.33,Y,0,edge,uv('slate'),uv('cap'),uv('ink'));
  volume(rect(wall,l-.26,r+.26,0,edge),Y-.33,Y,true);
  surface(l-.24,r+.24,Y-.257,Y-.19,edge+.014,uv('lamp'));
  for(let i=-3;i<=3;i++)wall.cap(u+i*.55-.07,u+i*.55+.07,Y-.342,edge-.15,.22,uv('lamp'));
  return porch;
}

// Gwanak-ro. Eight stone openings on each upper floor of the north
// shopping podium. A band of darker transoms sits below the two rows.
function highShops(k,s,n,seed){
  const {uv,detail,base}=k,{length:L,surface,extrusion:rib}=s;
  const start=8.24,step=(base-start)/2,pitch=L/n;
  for(let j=0;j<2;j++){
    const y=start+j*step,Y=y+step,lo=y+.67,hi=Y-.77;
    for(let i=0;i<n;i++){
      const a=i*pitch,b=a+pitch,t=(a+b)/2,w=min(.88,pitch*.273);
      surface(a,b,y,Y,.061,uv('tile'));
      surface(t-w,t+w,lo,hi,.075,uv('shop'+((i+j+seed)%3)));
      s.cap(t-w,t+w,hi,.192,.073,uv('ink'));
      s.cap(t-w,t+w,lo,.073,.192,uv('shadow'));
      for(const [l,r,side] of [[a,t-w,1],[t+w,b,-1]]){
        surface(l,r,y,Y,.192,uv('tile',0,(r-l)/pitch));
        s.end(side===1?r:l,lo,hi,side===1?.19:.07,side===1?.07:.19,uv('shadow'));
      }
      surface(t-w,t+w,y,lo,.192,uv('tile',0,.5,.19));
      surface(t-w,t+w,hi,Y,.192,uv('tile',0,.5,.19));
      detail(()=>{
        rib(t-w-.05,t+w+.05,lo-.085,lo,.078,.235,uv('ash'));
        surface(t-w,t+w,lo+.7,lo+.744,.104,uv('paper'));
        surface(t-.036,t+.036,lo,hi,.105,uv('frame'));
      });
    }
    rib(0,L,Y-.39,Y-.105,.02,.254,uv('ash'),uv('paper'),uv('shadow'));
    surface(0,L,Y-.424,Y-.39,.205,uv('ink'));
  }
}

function atrium(k,s){
  const {uv,base,detail}=k,{surface,extrusion:rib}=s;
  const y=3.56,lo=y+.33,Y=base-.82,L=11.86;
  // A double-height gridded window within a pale stone return, with
  // a panel of horizontal bronze sunshades on the side facing the lane.
  surface(0,s.length,y,base,.056,uv('dark'));
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    const w=(L-1.03)/4,h=(Y-lo)/3,l=.51+i*w;
    surface(l,l+w,lo+j*h,lo+(j+1)*h,.077,uv('shop2'));
  }
  for(const t of [0,L-.52])rib(t,t+.52,y,base,-.033,.54,uv('ash'),uv('chalk'),uv('slate'));
  for(const t of [y,Y])rib(.5,L-.5,t,t+(t===y?.33:base-Y),.061,.56,uv('ash'),uv('paper'),uv('shadow'));
  for(let i=1;i<8;i++){
    const t=.51+i*(L-1.03)/8;
    rib(t-.027,t+.027,lo,Y,.066,.145,uv('frame'));
  }
  for(let j=1;j<9;j++){
    const t=lo+(Y-lo)*j/9;
    rib(.51,L-.52,t-.039,t+.039,.068,.15,uv('frame'));
  }
  for(let j=0;j<2;j++)surface(L+.06,L+1.81,y+j*(base-y)/2,y+(j+1)*(base-y)/2,.125,uv('slats'));
  detail(()=>{
    for(let j=0;j<16;j++){
      const t=y+(base-y)*(j+.28)/16;
      rib(L+.05,L+1.85,t,t+.12,.09,.32,uv('copper'),uv('gold'),uv('ink'));
    }
  });
}

function shops(k,pts){
  const {uv,strip,base,ground,north,site,volume,detail}=k;
  const [edge,u]=site.entrance;
  let porch;
  volume(pts,4,base,false);
  for(const [i,p] of pts.entries()){
    const q=pts[(i+1)%pts.length],s=strip(p,q);
    const {surface,extrusion:rib,length:L}=s;
    const start=ground(at(s,L/2))+4.2;
    const street=north?i===23:i===29||i===30;
    const n=max(1,round(L/4.5));
    // The live street shop stays in front of the backing. Only jambs
    // and plinths meet the pavement. Their feet follow the local grade.
    for(let j=0;j<n;j++){
      const a=L*j/n,b=L*(j+1)/n,low=min(ground(at(s,a)),ground(at(s,b)))-.32;
      surface(a,b,low,start+.12,-.077,uv('shop'+j%4));
      if(L<2.9)surface(a,b,low,start+.18,.017,uv('dark'));
      else if(i!==edge||Math.abs(a-u)>2.31){
        rib(a,a+.185,low,start+.1,-.038,street?.157:.04,uv('slate'),uv('ash'),uv('ink'));
        if(street)surface(a+.024,a+.16,start-1.76,start-.98,.176,uv('lamp'));
      }
    }
    if(i===edge)porch=lobby(k,s,u);
    if(north&&i===24){atrium(k,s);continue;}
    if(L<2.4){
      surface(0,L,start,base,.041,uv('dark'));
      continue;
    }
    const step=8.24-start;
    for(let j=0;j<n;j++){
      const a=L*j/n,b=L*(j+1)/n;
      surface(a,b,start,8.24,.044,uv('shop'+(i+j)%4));
      surface(a,a+.145,start,8.24,.104,uv('slate'));
    }
    rib(0,L,start-.094,start+.18,.012,.215,uv('frame'),uv('ash'),uv('ink'));
    surface(0,L,start+step*.45,start+step*.45+.09,.138,uv('steel'));
    rib(0,L,8.01,8.24,.028,.217,uv('slate'),uv('ash'),uv('ink'));
    if(street){
      highShops(k,s,north?8:6,i);
    }else if(!north&&[32,33,34].includes(i)){
      surface(0,L,8.24,base,.063,uv('dark'));
      for(let j=0;j<7;j++){
        const y=8.54+j*1.16;
        rib(0,L,y,y+.46,.022,.39,uv('frame'),uv('steel'),uv('ink'));
      }
    }else{
      for(let j=0;j<2;j++){
        const y=8.24+(base-8.24)*j/2,Y=8.24+(base-8.24)*(j+1)/2;
        for(let t=0;t<n;t++){
          const a=L*t/n,b=L*(t+1)/n;
          surface(a,b,y,Y,.038,uv('shop'+(i+j+t+2)%4));
          surface(a,a+.27,y,Y,.127,uv('tile'));
        }
        rib(0,L,Y-.63,Y,.026,.154,uv('ash'),uv('paper'),uv('shadow'));
      }
    }
    detail(()=>{
      for(let j=1;j<n;j++){
        const t=L*j/n;
        rib(t-.066,t+.065,start+.2,7.985,.058,.171,uv('steel'));
      }
    });
  }
  return porch;
}

// The amber stair recess on the north face has an open bridge at every
// storey. The flat at the end of each return has a wider central pane.
function stair(k,s,i,pts){
  const {base,h,rows,uv,strip}=k,L=s.length;
  if(i!==0){
    s.surface(0,L,base,h,0,uv('gold'));
    const a=i===25?0:L-.17;
    s.extrusion(a,a+.17,base,h,-.012,.096,uv('caramel'));
    return;
  }
  const front=strip(pts.get(25),pts.get(2));
  for(let j=0;j<rows;j++){
    const y=base+j*(h-base)/rows,Y=base+(j+1)*(h-base)/rows;
    s.surface(0,L,y,Y,.0,uv('dark'));
    s.surface(.33,L-.33,y+.34,Y-.26,.03,uv(j%3===1?'shop1':'vent'));
    front.extrusion(-.05,front.length+.05,y+.065,y+.44,-.71,-.25,uv('shadow'),uv('ash'),uv('liner'));
    k.detail(()=>front.surface(.01,front.length-.01,y+.34,y+.41,-.226,uv('cap')));
  }
}

function flats(k,s,i){
  const {base,h,rows,north,uv,detail}=k;
  const {length:L,surface,cap,end,extrusion:rib}=s;
  const wing=north?i===24||i===2:i===35;
  const avenue=north?i===22:i===27||i===30;
  const deep=north?i===13||i===15:i===32||i===34||i===37;
  const trim=deep?'slate':'buff';
  const steel=uv('steel'),shadow=uv('shadow'),cream=uv(trim);
  if(L<2.06){
    surface(0,L,base,h,0,cream);
    return;
  }
  const step=(h-base)/rows;
  const count=wing?2:avenue&&north?6:max(1,round(L/4.55));
  const pitch=L/count,D=avenue||wing?.218:.137;
  const openings=[];
  for(let n=0;n<count;n++){
    const width=pitch*(avenue?.77:deep?.62:.755);
    const left=pitch*(n+.5)-width/2,right=left+width;
    // The wide flank of the diagonal tower has just two offset
    // stacks of rust-coloured vents in place of one window column.
    if(!north&&i===35&&n===0)continue;
    openings.push([left,right,n]);
  }
  const edge=(a,b)=>{
    if(b<=a)return;
    // Keep the wall joints level around the deep returns.
    if(b-a>2.4)for(let j=0;j<rows;j++){
      surface(a,b,base+j*step,base+(j+1)*step,0,uv('wall',0,min(1,(b-a)/6.4)));
    }else surface(a,b,base,h,0,cream);
  };
  let cursor=0;
  const sill=deep?.75:.684;
  // A single spandrel and two long reveals serve every window on
  // the wall. The narrow shaft windows sit flush with the inner tile.
  const shaft=!avenue&&!wing&&L<5.26;
  const recess=shaft?-D:-.021;
  for(let j=0;j<=rows;j++){
    const seam=base+j*step,a=j?seam-.29:base,b=j<rows?seam+sill:h;
    surface(openings[0][0],openings.at(-1)[1],a,b,recess,uv(deep?'dark':'wall'));
    if(!shaft){
      if(j)cap(openings[0][0],openings.at(-1)[1],a,recess,-D,shadow);
      if(j<rows)cap(openings[0][0],openings.at(-1)[1],b,-D,recess,uv('ash'));
    }
  }
  for(const [l,r,n] of openings){
    edge(cursor,l);cursor=r;
    end(l,base,h,0,-D,shadow);
    end(r,base,h,-D,0,shadow);
    const seed=31*i+11*n+(north?78:11);
    for(let j=0;j<rows;j++){
      const y=base+j*step,lo=y+sill,hi=y+step-.29;
      const style=floor(8*salt(seed,j+3));
      surface(l,r,lo,hi,-D,uv('flat'+style));
      if(wing||avenue)detail(()=>{
        surface(l,r,lo+.728,lo+.788,-D+.031,uv('paper'));
        if(n===0||n===count-1)rib(l-.136,r+.136,lo-.106,lo,-.004,.151,uv('ash'),uv('paper'),shadow);
      });
    }
  }
  edge(cursor,L);
  if(!north&&i===35){
    for(let j=0;j<rows;j++){
      const t=1.1+(j%2)*1.44,y=base+j*step+1.17;
      surface(t,t+.154,y,y+.83,.023,uv('rust'));
      s.end(t+.154,y,y+.83,.023,0,shadow);
    }
  }
  if(avenue||wing){
    const axes=north?avenue?[2,4]:[1]:avenue?[0,1,count]:[1];
    for(const m of new Set(axes)){
      const a=max(0,min(L-.38,m*pitch-.19));
      const frame=north?uv('chalk'):steel;
      rib(a,a+.38,base,h,-.01,.313,frame,uv('paper'),shadow);
      if(!north)surface(a+.053,a+.097,base,h,.326,uv('ash'));
    }
    if(!north&&avenue){
      // The grey corner frame turns onto the west front. Short pale
      // rails cap each horizontal stripe. They stop at the first pier.
      for(let j=0;j<rows;j++){
        const y=base+j*step;
        rib(.005,pitch-.017,y+.456,y+.671,-.006,.323,steel,uv('paper'),shadow);
      }
    }
    rib(0,L,h-.53,h,-.006,.254,cream,uv('paper'),shadow);
  }
}

// The rooftop edge is part of both the drawn mesh and the collider.
// Corners meet on the inner mitre. Short returns keep their own rail.
function parapet(k,outline,y,finish='ash'){
  const {strip,volume,uv,detail}=k;
  const sides=outline.map((p,i)=>strip(p,outline[(i+1)%outline.length]));
  const inner=sides.map(({dx,dz},i)=>{
    const p=sides.at(i-1),[x,z]=outline[i];
    const d=.197/max(.47,1+dx*p.dx+dz*p.dz);
    return [x-(dz+p.dz)*d,z+(dx+p.dx)*d];
  });
  for(const [i,s] of sides.entries()){
    const j=(i+1)%sides.length,L=s.length,H=y+1.06;
    const a=outline[i],b=outline[j],A=inner[i],B=inner[j];
    const q=strip(B,A);
    s.surface(0,L,y,H,0,uv(finish));
    q.surface(0,q.length,y,H,0,uv('cap'));
    k.face([A,B,b,a].map(([x,z])=>[x,H,z]),uv('paper'));
    volume([a,b,B,A],y,H,false);
    if(L>2.2)detail(()=>s.surface(0,L,H-.18,H-.1,.019,uv('steel')));
  }
}

// Only the exposed podium terrace faces the road. The glazing is tinted
// in the atlas to share one opaque draw with the masonry and window beds.
function garden(k,s,end,edge){
  const start=0;
  const {uv,volume,detail,base,face}=k;
  const y=base,Y=y+1.03;
  s.extrusion(start,end,y,Y,-.139,.022,uv('mint'),uv('paper'));
  s.surface(end,start,y,Y,-.139,uv('steel'));
  volume(rect(s,start,end,-.139,.022),y,Y,false);
  const bays=round((end-start)/1.6);
  // The two collinear sections of the western terrace meet at corner
  // 30. Its mullion is already the last one on section 29.
  const first=!k.north&&edge===30?1:0;
  for(let j=first;j<=bays;j++){
    const t=start+(end-start)*j/bays;
    s.surface(t-.042,t+.042,y,Y,.044,uv('frame'));
  }
  if(!k.north||edge!==23)return;
  const lo=max(start,end-12.5);
  s.extrusion(lo,end,y,y+.58,-1.05,-.21,uv('cap'),uv('pine'));
  s.surface(end,lo,y,y+.58,-1.05,uv('cap'));
  volume(rect(s,lo,end,-1.05,-.21),y,y+.58,false);
  detail(()=>{
    // Uneven groups spill over the west rail. Each has a low band
    // of leaves and a separate crown behind the tinted screen.
    const leaves=['pine','leaf','fern','leaf'];
    for(let j=0;j<36;j++){
      const t=lo+(end-lo)*(j+.5)/36,w=.25+.22*salt(j,3);
      const rise=.14+.44*salt(j,8);
      const spread=.32+.74*salt(j,2)+(j===15||j===20?.64:0);
      const peak=s.p(t,Y+rise,-.355),outer=s.p(t,Y+.04,.276);
      const left=s.p(t-w,Y+.042,-.295),right=s.p(t+w,Y+.07,-.31);
      const rear=s.p(t,Y-.27,-.94);
      face([left,peak,outer],uv('leaf'));
      face([outer,peak,right],uv('fern'));
      face([right,peak,rear],uv('pine'));
      face([rear,peak,left],uv('leaf'));
      if(salt(j,19)<.23)continue;
      for(let c=0;c<3;c++){
        const mid=t+w*(c-1)*.57,drop=spread*(.54+.52*salt(c,j));
        const low=s.p(mid,Y-drop,.12+.06*c);
        const a=s.p(mid-w*.52,Y-.06,.15),b=s.p(mid+w*.52,Y-.07,.17);
        const high=s.p(mid,Y+.045,.216),tip=s.p(mid+.07,Y-.31*drop,.295);
        face([a,high,tip],uv(leaves[(j+c)%4]));
        face([tip,high,b],uv('leaf'));
        face([a,tip,low],uv('pine'));
        face([low,tip,b],uv(leaves[(j+c+2)%4]));
      }
    }
  });
}

// One horizontal texture projection across the entire deck. Assign
// the same UV at shared corners, including the long diagonal triangles.
function paving(k,outline){
  const {uv,h,face}=k;
  const x=outline.map(p=>p[0]),z=outline.map(p=>p[1]);
  const x0=min(...x),z0=min(...z),w=max(...x)-x0,d=max(...z)-z0;
  const uvAt=i=>uv('pave',(x[i]-x0)/w,1,(z[i]-z0)/d)[0];
  const path=outline.map(p=>new Vector2(...p));
  for(const tri of ShapeUtils.triangulateShape(path,[])){
    tri.reverse();
    face(tri.map(i=>[x[i],h,z[i]]),tri.map(uvAt));
  }
  // Small maintenance pads around the landing, with paired drainage
  // channels. Paint sits on the roof and does not add a step to the walk.
  const [u,v]=k.site.landing;
  const s=k.strip([u-1.04,v],[u+1.04,v]);
  for(const dir of [-1,1]){
    const a=dir===1?1:-1.075;
    s.cap(0,2.08,h+.012,a,a+.075,uv('chalk'));
    const b=dir===1?2.01:0;
    s.cap(b,b+.07,h+.012,-1,1,uv('chalk'));
    s.cap(.22,1.86,h+.014,dir*2.61,dir*2.61+.28,uv('vent'));
  }
}

function rooftop(k){
  const {h,north,volume,uv,strip,roof,detail}=k;
  const equipment=north?[[.9,-15.72,6.8,3.78,2.76],[-6.5,-14.65,4.09,2.62,1.4]]:
    [[-4.65,-13.65,7.2,4.43,2.98],[-10.76,21.78,5.44,2.85,1.59]];
  for(const [n,[x,z,w,d,rise]] of equipment.entries()){
    const plan=axis(x,z,w,d),Y=h+rise;
    roof(plan,Y,uv('cap').slice(0,3));
    volume(plan,h,Y,false);
    plan.forEach((a,i)=>{
      const s=strip(a,plan[(i+1)%4]),L=s.length;
      s.surface(0,L,h,Y,0,uv('ash'));
      if(i===2&&!n){
        s.surface(.65,2.03,h,h+2.18,.021,uv('slate'));
        s.surface(.76,1.92,h+.46,h+1.75,.036,uv('vent'));
        s.surface(.67,2,h+2.26,h+2.35,.045,uv('lamp'));
      }else s.surface(.38,L-.38,h+.29,Y-.36,.027,uv('vent'));
      detail(()=>s.extrusion(0,L,Y-.195,Y,-.012,.113,uv('steel'),uv('ash'),uv('ink')));
    });
  }
}


// OpenStreetMap way 607843332 (2018-07-14) is the stair between the two runs of paving.
// Ride the 0.6 m DEM rise with broad treads. Intersect the adjacent
// cross-sections at each turn, rather than drawing overlapping flights.
// The seven risers, nosings, tactile warning strips and width are estimates.
function publicSteps(k,run) {
  const {face,uv,ground,site:{x,z}}=k;
  const points=[];
  for(let i=run.length-2;i>=0;i-=2)points.push([run[i]-x,run[i+1]-z]);
  assert.equal(points.length,4,'review the stairs after fitting the footway');
  const right=points.slice(1).map(([u,v],i)=>{
    const a=u-points[i][0],b=v-points[i][1],l=Math.hypot(a,b);
    return [-b/l,a/l];
  });
  function cross(i){
    const a=right[Math.max(0,i-1)],b=right[Math.min(i,right.length-1)];
    const m=1+a[0]*b[0]+a[1]*b[1];
    return (s,h)=>[points[i][0]+s*(a[0]+b[0])/m,h,points[i][1]+s*(a[1]+b[1])/m];
  }
  const cut=points.map((_,i)=>cross(i));
  const y0=ground(points[0]),rise=(ground(points[3])-y0)/6;
  // The first run crosses from bare terrain onto paving drawn 6.5 cm
  // above the DEM. Three shorter risers keep that transition walkable.
  assert.ok(rise>.085&&rise<.12,'refit the stair rise');
  const half=1.14,plat=[];
  for(let i=0;i<3;i++){
    const at=(s,t,h)=>{
      const a=cut[i](s,h),b=cut[i+1](s,h);
      return [a[0]+t*(b[0]-a[0]),h,a[2]+t*(b[2]-a[2])];
    };
    const n=[3,3,1][i];
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n,num=plat.length;
      const y=fix(y0+.104+rise*(i===0?2*b:num)),low=y-.427;
      const top=(l,r,u,v,h,mat)=>{
        const p=[at(l,u,h),at(r,u,h),at(r,v,h),at(l,v,h)];
        face(p,uv(mat));
        return p;
      };
      const corners=top(-half,half,a,b,y,'pave');
      plat.push({pts:corners.map(([u,,v])=>[fix(u),fix(v)]),h:y});
      const [A,B,C,D]=corners;
      const lower=([u,,v])=>[u,low,v];
      face([lower(A),lower(B),B,A],uv('ash'));
      face([lower(B),lower(C),C,B],uv('shadow'));
      face([lower(D),lower(A),A,D],uv('shadow'));
      if(num===6)face([lower(C),lower(D),D,C],uv('ash'));
      // A narrow non-slip insert, aggregate end stones and two warning
      // bands stay clear of the shutter and the path round both corners.
      top(-half,half,a,a+.064/n,y+.007,'paper');
      top(-half+.088,half-.088,a+.067/n,a+.095/n,y+.006,'ink');
      for(const s of [-half,half-.083])top(s,s+.083,a+.065/n,b,y+.009,'tile');
      if(num===0||num===6)for(let t=-3;t<=3;t++) {
        const m=t*.288,lo=(num===0?.217:.57)/n+a;
        top(m-.139,m+.139,lo,lo+.241/n,y+.012,'gold');
        for(const s of [-.075,0,.075])
          top(m+s-.013,m+s+.013,lo+.041/n,lo+.201/n,y+.019,'caramel');
      }
    }
  }
  return plat;
}

export async function superium(site,raw,groundAt,run){
  const {id,index,x,z,h,floors}=site;
  const north=index===16,base=north?16.84:17.13;
  const datum=groundAt(x,z),ground=([u,v])=>groundAt(x+u,z+v)-datum;
  const pts=Array.from({length:raw.length/2},(_,i)=>[raw[i*2]-x,raw[2*i+1]-z]);
  assert.equal(pts.length,north?26:38);
  const atlas=superiumAtlas(north),{uv}=atlas;
  const mesh=retailMesh(id,0,0,{single:true,meshopt:false,receiveShadow:true,
    roughness:.51,metallic:.105,unitsPerMetre:400,detailWithin:245});
  const coll=[];
  const volume=(ring,low,high,lift)=>coll.push({pts:ring.map(p=>p.map(fix)),low:fix(low),h:fix(high),lift});
  const k={...mesh,uv,ground,volume,north,site,base,h,rows:floors-4};
  const porch=shops(k,pts);
  const plan=upperPlan(pts,north,mesh.strip),outline=[...plan.values()];
  mesh.roof(pts,base,uv('cap').slice(0,3));
  volume(outline,base,h,true);
  for(const [j,i] of [...plan.keys()].entries()){
    const s=mesh.strip(outline[j],outline[(j+1)%outline.length]);
    if(north&&[0,1,25].includes(i))stair(k,s,i,plan);
    else flats(k,s,i);
  }
  paving(k,outline);
  parapet(k,outline,h);
  rooftop(k);
  for(const i of north?[22,23,24]:[27,28,29,30,31]){
    const s=mesh.strip(pts[i],pts[(i+1)%pts.length]);
    garden(k,s,north&&i===24?7.05:s.length,i);
  }
  const far=north?[
    [-16.4,10.5,-20.5,3,0,base,0xa6a397],
    [-10.35,11,-20.6,10.43,base,h+1,0xd5c9ab,-.111],
  ]:[
    [-14.8,.7,-13,29,0,base,0x928d81],
    [-10,14.4,-24,2,0,h+1,0xd6ccb8,.64],
    [-11.3,.34,-15.1,29.8,base,h+1,0xcfc8b7,-.119],
  ];
  // Once the street tile unloads the podium has to meet the slope by
  // itself. Check all four edges in world axes, including the diagonal
  // south wing. Bury the base slightly without changing the roof line.
  for(const block of far){
    const [l,r,a,b,y,,,angle=0]=block;
    if(y!==0)continue;
    const c=Math.cos(angle),s=Math.sin(angle),cx=(l+r)/2,cz=(a+b)/2;
    let low=0;
    function sample(u,v){
      low=min(low,ground([cx+c*u+s*v,cz+c*v-s*u]));
    }
    const nx=Math.ceil((r-l)*4),nz=Math.ceil((b-a)*4);
    for(const side of [-.5,.5]){
      for(let i=0;i<=nx;i++)sample((r-l)*(i/nx-.5),(b-a)*side);
      for(let i=1;i<nz;i++)sample((r-l)*side,(b-a)*(i/nz-.5));
    }
    block[4]=fix(low-.08);
  }
  const plat=north?publicSteps(k,run):undefined;
  const asset=await mesh.finish(await atlas.png(splitPalette));
  return {asset,coll,porch,plat,far,walls:far.map((_,i)=>i?-14:-1)};
}

// Near finish for the Lotte Young Plaza building across from Noon Square.
// https://www.openstreetmap.org/way/577594782
// https://www.doohnews.kr/news/articleView.html?idxno=263
// https://www.financialpost.co.kr/news/articleView.html?idxno=306144
// https://www.mt.co.kr/living/2026/07/30/2026073015171070767
// December 2026 photos show a working screen during the interior refit.
// The launch reports give the screen size. Heights, louvres, deck, hardware
// and secondary walls are estimates. No campaign images or logos are used.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ShapeUtils, Vector2 } from 'three';
import { retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail, parcelAt } from './lib/retail-install.mjs';
import { youngLight } from './lib/young-light.mjs';

const id='lotte-young-plaza';
const {abs,atan2,cos,hypot,max,min,PI,sin,tan}=Math;
const black=0x201f29,reveal=0x3a3033,bronze=0x63514a,pewter=0x968783;
const plate=0xb4aca3,silver=0xc8c4bb,steel=0x747b82;
const screen=.54,soffit=5.43,top=26.63,crown=27.66,back=.19;
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const vec=(p,q)=>[q[0]-p[0],q[1]-p[1]];
const unit=v=>v.map(t=>t/hypot(...v));
const add=(p,v,d)=>[p[0]+v[0]*d,p[1]+v[1]*d];
const normal=([u,v])=>[v,-u];

// The map has fourteen short chords between the two long fronts. Fit a
// tangent fillet to both long edges, keeping the parcel itself unchanged.
// Distance on a projected screen includes the extra length around the turn.
export function plazaSite(){
  const site=parcelAt(114,'404b9f558f035e27454d27736239f19d83e6828540f4940600e013a28e7de21b');
  const {p,high}=site;
  const a=unit(vec(p[4],p[5])),b=unit(vec(p[19],p[0]));
  const angle=atan2(cross(a,b),a[0]*b[0]+a[1]*b[1]),phi=atan2(a[1],a[0]);
  const radius=11.75,cut=radius*tan(angle/2);
  const q=add(p[4],a,cross(vec(p[4],p[19]),b)/cross(a,b));
  const n=add(q,a,-cut),e=add(q,b,cut),centre=add(n,normal(a),-radius);
  const north=hypot(...vec(p[4],n)),east=north+radius*angle;
  const run=east+hypot(...vec(e,p[0]));
  const turn=t=>max(0,min(angle,(t-north)/radius));
  const dist=(t,d)=>t+d*turn(t);
  function point(t,y,d=0){
    const r=phi+turn(t);
    const [x,z]=t<=north?add(add(p[4],a,t),normal(a),d)
      : t>=east?add(add(e,b,t-east),normal(b),d)
      :add(centre,[sin(r),-cos(r)],radius+d);
    return [x,y,z];
  }
  const end=run-.39,start=dist(end,screen)-77;
  const sill=top-21,lip=high+.965;
  assert.ok(start>9 && start<12 && end>east+36 && lip>crown+4);
  return {...site,point,dist,north,east,run,start,end,sill,lip,centre,radius};
}

// Hand-set block capitals high on the avenue face. Leave the space at the
// south end blank where the corporate emblem sits in the field photographs.
function letters(face,point,run,uv){
  const hole=[[.34,.39],[.45,.71],[.55,.39]];
  const oval=(r,s)=>Array.from({length:20},(_,i)=>{
    const a=i*PI/10;
    return [.46+cos(a)*r,.5+sin(a)*s];
  });
  const bowl=[[.19,.58],[.19,.835],[.49,.835],[.58,.78],[.58,.65],[.49,.58]];
  const glyph={
    L:[[[0,0],[.68,0],[.68,.185],[.215,.185],[.215,1],[0,1]]],
    O:[oval(.46,.516),oval(.247,.335).reverse()],
    T:[[[.30,0],[.515,0],[.515,.82],[.815,.82],[.815,1],[0,1],[0,.82],[.3,.82]]],
    E:[[[0,0],[.695,0],[.695,.17],[.2,.17],[.2,.42],[.635,.42],[.635,.59],[.2,.59],[.2,.83],[.695,.83],[.695,1],[0,1]]],
    D:[[[0,0],[.45,0],[.67,.09],[.8,.32],[.8,.68],[.67,.91],[.45,1],[0,1]],
      [[.19,.16],[.19,.84],[.382,.84],[.57,.73],[.61,.62],[.61,.38],[.57,.27],[.382,.16]]],
    P:[[[0,0],[.19,0],[.19,.42],[.57,.42],[.76,.55],[.76,.85],[.57,1],[0,1]],bowl],
    A:[[[0,0],[.22,0],[.29,.21],[.61,.21],[.68,0],[.9,0],[.56,1],[.34,1]],hole],
    R:[[[0,0],[.19,0],[.19,.42],[.36,.42],[.6,0],[.83,0],[.57,.42],[.76,.55],[.76,.85],[.57,1],[0,1]],bowl],
    M:[[[0,0],[.19,0],[.19,.63],[.41,.13],[.52,.13],[.75,.63],[.75,0],[.94,0],[.94,1],[.74,1],[.46,.42],[.20,1],[0,1]]],
    N:[[[0,0],[.2,0],[.2,.64],[.62,0],[.82,0],[.82,1],[.62,1],[.62,.36],[.2,1],[0,1]]],
    S:[[[0,.15],[.18,0],[.54,0],[.74,.14],[.74,.43],[.58,.55],[.22,.66],[.22,.79],[.3,.84],[.47,.84],
      [.56,.77],[.72,.83],[.56,1],[.21,1],[.03,.84],[.03,.57],[.21,.46],[.54,.35],[.54,.22],[.46,.16],[.25,.16],[.16,.26]]],
  };
  for(const [line,offset,y,size,d] of [
    ['LOTTE',4.92,29.03,1.82,.518],
    ['DEPARTMENT',13.93,30.04,.735,.394],
    ['STORE',13.93,29.02,.735,.394],
  ]){
    let pen=run-offset;
    for(const ch of line){
      const rings=glyph[ch],vertices=rings.flat();
      const [outline,...holes]=rings.map(r=>r.map(([x,y])=>new Vector2(x,y)));
      const at=([x,h],depth)=>point(pen-size*x,y+size*h,depth);
      for(const tri of ShapeUtils.triangulateShape(outline,holes))
        face(tri.map(i=>at(vertices[i],d)),uv('letter'));
      for(const ring of rings)for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length];
        face([at(a,.215),at(b,.215),at(b,d),at(a,d)],reveal);
      }
      pen-=size*(max(...rings[0].map(p=>p[0]))+.121);
    }
  }
}

// The rest of the roof. An aerial picture taken before the refit (Esri World
// Imagery, looked at, not copied) shows a green coated deck in the north west
// corner, a long blue grey slab beside it, lawn with trees behind the bend and
// a pale gravelled square to the south. All of it stays below the 1 m parapet,
// since nothing here carries collision. Kerb and plant heights, shrubs, seats
// and the condensers on the unseen west side are estimates.
function roofGarden({face,strip,point,cap,uv,floor,north,x,z}){
  const flat=(pts,y,c)=>{
    for(const t of ShapeUtils.triangulateShape(pts.map(p=>new Vector2(...p)),[]))
      face([t[0],t[2],t[1]].map(i=>[x+pts[i][0],y,z+pts[i][1]]),c);
  };
  // Corners run clockwise on the map.
  const box=(pts,y,Y,c,top=c)=>{
    pts.forEach((p,i)=>{
      const [a,b]=[p,pts[(i+1)%pts.length]].map(([u,v])=>[x+u,z+v]);
      const side=strip(a,b);
      side.surface(0,side.length,y,Y,0,c);
    });
    flat(pts,Y,top);
  };
  const rect=([u,v],[a,b],l,w)=>{
    const k=hypot(a,b),c=a/k*l/2,d=b/k*l/2,e=-b/k*w/2,g=a/k*w/2;
    return [[u-c-e,v-d-g],[u+c-e,v+d-g],[u+c+e,v+d+g],[u-c+e,v-d+g]];
  };
  const local=(t,d)=>{const [u,,v]=point(t,0,d);return [u-x,v-z];};
  const west=[-.276,.961],south=[.945,.327];
  // Grey membrane of the working half, then the green coat with its kerbs.
  const [g0,g1]=[local(.7,-2.95),local(9.5,-2.95)],g2=[-21.4,-9.6],g3=[-30.6,-12.4];
  flat([g3,g2,g1,local(17.4,-2.95),[-12.7,-13.2],[-18.6,2.5],[-18.8,5.9],[-13,7.7],[-12.7,14.7],[-11.9,17.1],[-15.7,27.7],[-17.9,30.6],[-20.8,35.4],[-41.9,27.05]],floor,0x6b6964);
  flat([g0,g1,g2,g3],floor,0x476b57);
  for(const [a,b] of [[g1,g2],[g2,g3]]){
    const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],d=[b[0]-a[0],b[1]-a[1]];
    box(rect(m,d,hypot(...d)+.4,.4),floor,floor+.38,0xb9b3a4,0xd0cabb);
  }
  // The long slab, with a pale lit end and three flush hatches.
  const slab=[[-12.6,-13.2],[-6.8,-11.3],[-12.8,4.4],[-18.5,2.5]];
  box(slab,floor,floor+.8,0x8a9392,0x73848a);
  box(rect([-15.9,4.5],south,5.8,3),floor,floor+.55,0xa9a69c,0xc9c6ba);
  for(const k of [-7,-2.5,2]){
    const c=[-12.6+k*west[0],-3.6+k*west[1]];
    box(rect(c,south,1.8,1.4),floor+.8,floor+.93,0xa4aaa8,0x5c676b);
  }
  // Lawn and shrubs on both sides of the plant room, inside the bend.
  const bend=[];
  for(let t=26;t<=40.5;t+=t<north?5:2.5)bend.push(local(t,-2.9));
  flat([[-6.2,-11.4],...bend,[5.7,-6.1],[-6.1,-6.1],[-8.2,-6.3]],floor,0x4d5936);
  flat([[-11.6,4.9],[-10.2,6.2],[-5.6,6.2],[-5.6,16],[-12.6,14.6],[-12.9,7.2]],floor,0x56583a);
  const green=[0x3c4b2a,0x48582f,0x566236,0x5e5534];
  const shrub=([u,v],w,h,k)=>{
    const ring=(q,y,o)=>Array.from({length:6},(_,i)=>{
      const a=-i*PI/3+o,g=q*(1+.16*sin(i*2.4+k*1.7));
      return [x+u+cos(a)*g,y,z+v+sin(a)*g];
    });
    const lo=ring(w,floor,k),mid=ring(w*.72,floor+h*.72,k),tip=[x+u,floor+h,z+v];
    for(let i=0;i<6;i++){
      const j=(i+1)%6,c=green[(k+(i>2))%4];
      face([lo[i],lo[j],mid[j],mid[i]],green[k%4]);
      face([mid[i],mid[j],tip],c);
    }
  };
  [[-4.6,-10.4],[-1.8,-9],[1.4,-9.4],[2.2,-7.2],[-6.4,-7.4],[-.2,-7.2],[-3.3,-7.6],[-6.6,-9.2],[-2.5,-10.7],
    [-11.6,6.9],[-9.3,7.2],[-7,7.3],[-11.4,9.8],[-8.8,10.4],[-11,12.9],[-7.4,13.4]]
    .forEach((q,i)=>shrub(q,.72+.34*abs(sin(i*2.1)),.62+.3*abs(cos(i*1.3)),i));
  // Gravelled square with a stone edge, and seats along the walk.
  const court=[[-11.8,17.2],[-3.6,20],[-7.6,30.6],[-15.6,27.6]];
  flat(court,floor,0xb4aa98);
  court.forEach((a,i)=>{
    const b=court[(i+1)%4],d=[b[0]-a[0],b[1]-a[1]];
    box(rect([(a[0]+b[0])/2,(a[1]+b[1])/2],d,hypot(...d)+.24,.24),floor,floor+.14,0xc9c2b2,0xd6d0c2);
  });
  const seat=(c,d,l)=>{
    box(rect(c,d,l,.52),floor+.36,floor+.45,0x6d4c36,0x9a6d4b);
    for(const e of [-.36,.36]){
      const k=hypot(...d);
      box(rect([c[0]+d[0]/k*l*e,c[1]+d[1]/k*l*e],d,.1,.44),floor,floor+.36,0x46484a);
    }
  };
  for(const [t,d] of [[13,-3.3],[19,-3.3],[69.5,-4.7],[74.5,-4.7],[79.5,-4.7]]){
    const a=local(t-.5,d),b=local(t+.5,d);
    seat(local(t,d),[b[0]-a[0],b[1]-a[1]],2.4);
  }
  for(const q of [[-10.8,20.4],[-9.8,24.2]])seat(q,south,2.4);
  // Condensers in two rows on sleepers, a cable tray and a pipe run.
  for(let j=0;j<2;j++)for(let i=0;i<5;i++){
    const c=[-30.2+j*4.2+i*2.9*west[0],1.4+j*1.4+i*2.9*west[1]],q=rect(c,west,1.9,1.05);
    box(q,floor+.1,floor+.92,0xb4b6b1,0xc6c8c2);
    const fan=Array.from({length:8},(_,k)=>[c[0]+.4*cos(k*PI/4),c[1]+.4*sin(k*PI/4)]);
    flat(fan,floor+.935,0x35393b);
  }
  box(rect([-29.9,8.2],west,17,.34),floor+.08,floor+.2,0x8b8f8e,0xa7aaa7);
  box(rect([-25.2,18],south,14,.3),floor+.08,floor+.24,0x84594a,0x91675a);
}

// The two plain rear walls: shallow piers on the panel joints, framed vents,
// rain pipes and a cornice return. No picture of them was found, so the
// layout is an estimate; it keeps to the panel grid already on the wall.
function rearWalls({strip,p,uv}){
  for(const [i,n] of [[2,4],[3,10]]){
    const {length:w,surface,end,cap,extrusion}=strip(p[i],p[i+1]),pitch=w/n;
    for(let j=0;j<=n;j++){
      const t=max(.3,min(w-.3,j*pitch));
      for(const [y,Y] of [[4.81,16.45],[16.59,crown-.07]]){
        surface(t-.19,t+.19,y,Y,.19,plate);
        end(t-.19,y,Y,.087,.19,pewter);
        end(t+.19,y,Y,.19,.087,pewter);
      }
    }
    for(let j=0;j<n;j++){
      const t=(j+.5)*pitch;
      if(i===3 && j%3===1){
        // Tall intake louvres of the plant risers.
        for(const [y,Y] of [[6.2,14.9],[18,25.6]]){
          surface(t-1.1,t+1.1,y,Y,.12,uv('slots',0,.6));
          for(const e of [-1.2,1.1])extrusion(t+e,t+e+.1,y-.1,Y+.1,.087,.2,steel);
          extrusion(t-1.1,t+1.1,y-.1,y,.087,.2,steel);
          extrusion(t-1.1,t+1.1,Y,Y+.1,.087,.2,steel);
        }
      }else for(let y=7.1;y<25;y+=4.7){
        // Stair and store windows, dark glass set in a slim frame.
        if(abs(y-16.5)<1.3)continue;
        surface(t-.62,t+.62,y,y+1.35,.10,0x2c343a);
        surface(t-.03,t+.03,y,y+1.35,.115,steel);
        extrusion(t-.74,t+.74,y-.1,y,.087,.22,plate);
        cap(t-.7,t+.7,y+1.35,.2,.087,reveal);
        surface(t-.7,t+.7,y+1.35,y+1.43,.2,steel);
        cap(t-.7,t+.7,y+1.43,.087,.2,steel);
      }
    }
    for(const j of i===3?[2,6]:[2]){
      const t=j*pitch+.5;
      surface(t-.08,t+.08,4.8,crown,.24,0x7c7a74);
      end(t-.08,4.8,crown,.087,.24,0x7c7a74);
      end(t+.08,4.8,crown,.24,.087,0x7c7a74);
    }
  }
}

export async function makePlaza(site){
  const {x,z,p,point,dist,run,start,end,north,east,sill,lip,high}=site;
  const {uv,png}=youngLight();
  const {face,strip,finish}=retailMesh(id,x,z,{roughness:.39,metallic:.11,receiveShadow:true});
  const spans=[0,start,north,...Array.from({length:22},(_,i)=>north+(east-north)*(i+1)/22),end,run];
  // In increasing parcel order the viewer reads from right to left.
  function portrait(name,u,v){
    const [a,b,c,d]=uv(name,0,1,u,v);
    return [d,a,b,c];
  }
  function panel(a,b,y,Y,d,c){
    face([point(a,y,d),point(a,Y,d),point(b,Y,d),point(b,y,d)],c);
  }
  function cap(a,b,y,d,D,c){
    face([point(a,y,d),point(b,y,d),point(b,y,D),point(a,y,D)],c);
  }
  function jamb(t,y,Y,d,D,c){
    face([point(t,y,d),point(t,Y,d),point(t,Y,D),point(t,y,D)],c);
  }

  for(let j=1;j<spans.length;j++){
    const a=spans[j-1],b=spans[j];
    const u=1-a/run,v=1-b/run;
    const inside=dist(a,screen)-start,outer=dist(b,screen)-start;
    const U=1-inside/77,V=1-outer/77;
    const arc=a>=north && b<=east+.00001;
    // The core has a 1 m parapet. The crown follows its outside and its
    // top return stops inside the old stone cap, even over the curve.
    panel(a,b,crown,lip,back,uv('crown',u,v));
    for(let i=1;i<24;i+=3){
      const y=crown+(lip-crown)*(1-i/24);
      face([point(a,y-.063,back),point(a,y,.263),point(b,y,.263),point(b,y-.063,back)],reveal);
      face([point(a,y,.263),point(a,y+.052,back),point(b,y+.052,back),point(b,y,.263)],uv('rib'));
    }
    panel(a,b,lip-.095,lip,.266,bronze);
    cap(a,b,lip-.095,.266,back,reveal);
    cap(a,b,lip,arc?-.61:-.07,.266,pewter);
    panel(a,b,top+.205,crown,back,portrait('stoneBand',u,v));
    panel(a,b,crown-.08,crown,.251,black);
    cap(a,b,crown-.08,.251,back,reveal);
    cap(a,b,crown,back,.251,pewter);
    // The bridge fits the north wall above the screen, 0.32 m clear
    // of the parcel. No blade on that return projects past 0.266 m.
    panel(a,b,4.72,soffit,back,portrait('stoneBand',u,v));
    cap(a,b,4.72,back,arc?-.63:-.07,plate);

    if(a>=start && b<=end){
      panel(a,b,sill,top,screen,portrait('light',U,V));
      // Recessed LED modules in a dark folded surround, with a projecting
      // service rail above. The soffit picks up a little amber light.
      cap(a,b,sill,screen,.613,bronze);
      panel(a,b,soffit,sill,.613,black);
      cap(a,b,soffit,.613,back,uv('soffit',1,0,U,V));
      panel(a,b,soffit+.099,soffit+.139,.619,uv('amber'));
      cap(a,b,top,.617,screen,black);
      panel(a,b,top,top+.205,.617,black);
      cap(a,b,top+.205,back,.617,bronze);
    }else{
      panel(a,b,soffit,top+.205,back,uv('stone',0,(b-a)/15));
      if(a===0){
        // Tall ventilation slot on the north return, clear of the bridge.
        const l=start-6.09,r=start-3.25;
        panel(l,r,6.23,24.58,.213,uv('slots'));
        for(const t of [l,r]){
          panel(t-.076,t+.076,6.12,24.69,.302,plate);
          jamb(t-.076,6.12,24.69,back,.302,pewter);
          jamb(t+.076,6.12,24.69,.302,back,pewter);
        }
        for(const y of [6.23,12.35,18.47,24.58])panel(l,r,y-.07,y+.07,.254,steel);
      }
    }
  }
  for(const t of [start,end]){
    const left=t===start;
    const l=left?t-.15:t,r=l+.15;
    panel(l,r,soffit,top+.205,.617,black);
    jamb(left?l:r,soffit,top+.205,left?back:.617,left?.617:back,bronze);
    jamb(t,sill,top,left?.617:screen,left?screen:.617,reveal);
    cap(l,r,top+.205,back,.617,bronze);
    cap(l,r,soffit,.617,back,reveal);
  }

  // Repeated black clips along the top of the cabinets. Use bevels instead
  // of boxes so the silhouette survives a glancing street view.
  for(let i=0;i<35;i++){
    const t=start+(i+.5)*(end-start)/35,y=top+.205;
    const profile=[[-.36,0],[-.27,.105],[.27,.105],[.36,0]];
    const q=(j,d)=>point(t+profile[j][0],y+profile[j][1],d);
    face([0,1,2,3].map(j=>q(j,.559)),black);
    for(let j=1;j<4;j++)face([q(j-1,.559),q(j-1,.304),q(j,.304),q(j,.559)],reveal);
  }
  letters(face,point,run,uv);

  // The two straight edges already have seven and eight shop bays. Keep
  // their original glazing, signs and door openings visible. The glass
  // canopy is a separate streamed prop at the middle of the avenue wall.
  for(const [i,n,y] of [[4,7,4.65],[19,8,4.2]]){
    const {length:w,surface,cap,end}=strip(p[i],p[(i+1)%p.length]);
    const pitch=w/n;
    surface(0,w,y+.012,4.72,.046,portrait('stoneBand',0,1));
    surface(0,w,y+.025,y+.177,.282,pewter);
    cap(0,w,y+.025,.282,.045,black);
    cap(0,w,y+.177,.045,.282,silver);
    for(let j=0;j<n;j++){
      const t=pitch*j,u=t+pitch/2;
      if(j>0 && !(i===19 && j===4)){
        const l=t-.071,r=t+.071;
        surface(l,r,-.36,y+.025,.103,steel);
        end(l,-.36,y+.025,0,.103,bronze);
        end(r,-.36,y+.025,.103,0,bronze);
        surface(l+.027,r-.027,-.36,y+.025,.117,silver);
      }
      if(i===19 && abs(u-w/2)<3.24)continue;
      cap(u-.52,u+.52,y+.016,.214,.09,uv('lens'));
    }
    for(const t of [.08,w-.08]){
      surface(t-.08,t+.08,-.34,y+.025,.124,plate);
      end(t-.08,-.34,y+.025,0,.124,bronze);
      end(t+.08,-.34,y+.025,.124,0,bronze);
    }
  }
  // Below the smooth screen, follow each original chord at street level.
  // This keeps even the tightest part of the bend on its collision line.
  for(let i=5;i<19;i++){
    const {length:w,surface,cap}=strip(p[i],p[i+1]);
    const u=((i-5)%4)/4;
    surface(0,w,-.37,4.72,.047,portrait('rise',u,u+.25));
    surface(0,w,-.37,.27,.064,steel);
    cap(0,w,.27,.047,.064,silver);
    for(const y of [1.72,3.17])surface(0,w,y-.012,y+.012,.052,pewter);
    surface(0,.028,.27,4.72,.055,pewter);
  }

  // Secondary elevations are deliberately subdued. Return the metal trim
  // around each mitre, including the setback in the short south wall.
  for(let i=0;i<4;i++){
    const {length:w,surface,cap,p:q}=strip(p[i],p[i+1]);
    const count=Math.ceil(w/15);
    for(let j=0;j<count;j++){
      const l=w*j/count,r=w*(j+1)/count;
      for(const [y,Y] of [[4.72,16.52],[16.52,crown]])
        surface(l,r,y,Y,.087,uv('stone',0,(r-l)/15));
      surface(l,r,crown,lip,.087,uv('crown',0,(r-l)/87.6));
    }
    for(const y of [4.75,16.52,crown,lip-.083]){
      surface(0,w,y-.062,y+.062,.147,pewter);
      cap(0,w,y-.062,.147,.087,reveal);
      cap(0,w,y+.062,.087,.147,plate);
    }
    cap(0,w,lip,-.05,.087,plate);
    cap(0,w,4.72,.087,0,steel);
    const other=i===3?point:strip(p[i+1],p[i+2]).p;
    const d=i===3?back:.087;
    for(const [y,Y,c] of [[4.72,crown,plate],[crown,lip,bronze]])
      face([q(w,y,.087),q(w,Y,.087),other(0,Y,d),other(0,y,d)],c);
    if(i===0)for(const [y,Y,c] of [[4.72,crown,plate],[crown,lip,bronze]])
      face([point(run,y,back),point(run,Y,back),q(0,Y,.087),q(0,y,.087)],c);
  }

  // Terrace. The 2019 elevated view and an April 2024 visit show paving,
  // a circular timber platform and pools of light among low shrubs.
  // Keep everything flush with the existing worker roof and leave its
  // mechanical room untouched. The pavilion's present state is unknown.
  // https://commons.wikimedia.org/wiki/File:Namdaemun-ro,_Seoul_at_night.jpg
  // https://blog.naver.com/yuine15/223407690021
  const floor=high+.034,trough=0x5b554e;
  // Pull in the ends at both splayed corners. The path narrows beside the
  // worker's mechanical room and opens out again at the round platform.
  const garden=[
    [.24,north,6,-.18,-1.44,-2.68],
    [north,east,4,-.72,-1.44,-2.68],
    [east,59.4,2,-.18,-.78,-1.66],
    [59.4,run-.24,6,-.18,-1.44,-2.68],
  ];
  for(const [from,to,count,d,rim,inner] of garden){
    for(let i=0;i<count;i++){
      const n=d===-.72?6:1;
      for(let j=0;j<n;j++){
        const u=j/n,v=(j+1)/n;
        const a=from+(to-from)*(i+u)/count,b=from+(to-from)*(i+v)/count;
        cap(a,b,floor,inner,rim,uv('paving',0,1,u,v));
        // Clipped shrubs in a metal trough, with the lights set among them.
        const bed=floor+.46;
        cap(a,b,bed+.03,rim,d-.08,uv('planter',0,1,u,v));
        face([point(b,floor,rim),point(b,bed,rim),point(a,bed,rim),point(a,floor,rim)],trough);
        cap(a,b,bed,rim,rim+.07,pewter);
        if(i===0&&j===0)jamb(a,floor,bed,d-.08,rim,trough);
        if(i===count-1&&j===n-1)jamb(b,floor,bed,rim,d-.08,trough);
      }
    }
  }
  // Tile four corners around the round deck with a shared edge. Avoid
  // nearly coplanar overlays which would flicker from the upper floors.
  const deck=(a,r)=>point(63.4+cos(a)*r,floor,-6.68+sin(a)*r);
  const tex=(a,r,name)=>uv(name,.5+cos(a)*r,0,.5+sin(a)*r,0)[0];
  const outer=a=>4/max(abs(cos(a)),abs(sin(a)));
  for(let i=0;i<32;i++){
    const a=i*PI/16,b=(i+1)*PI/16,A=outer(a),B=outer(b);
    face([deck(0,0),deck(a,3.61),deck(b,3.61)],
      [tex(0,0,'timber'),tex(a,.5,'timber'),tex(b,.5,'timber')]);
    face([deck(a,3.61),deck(a,3.72),deck(b,3.72),deck(b,3.61)],bronze);
    face([deck(a,3.72),deck(a,A),deck(b,B),deck(b,3.72)],
      [tex(a,3.72/8,'paving'),tex(a,A/8,'paving'),tex(b,B/8,'paving'),tex(b,3.72/8,'paving')]);
  }
  for(const t of [67.4,72.4,77.4]){
    cap(t,t+5,floor,-5.08,-2.68,uv('paving'));
    cap(t,t+5,floor,-6.28,-5.08,uv('planter'));
  }
  roofGarden({face,strip,point,cap,uv,floor,north,x,z});
  rearWalls({strip,p,uv});
  const result=await finish(await png());
  assert.ok(result.tris<6700 && result.buffer.length<=182*1024,'Young Plaza finish budget');
  return result;
}

async function install(){
  const site=plazaSite();
  const asset=await makePlaza(site);
  installRetail(site,{
    id,name:'롯데영플라자 명동점',h:fixed(site.high),r:54,near:610,pre:100,ev:370,
    emissiveNight:.98,coll:[]
  },asset,null,'Lotte Young Plaza Myeongdong');
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) await install();

// Ssamzigil, 44 Insadong-gil. The two original volumes and their shopfronts
// stay in the worker. Only the rising arcade in the open court is added.
// The galleries, glass wing, board-clad screen and projecting shop bays are
// visible in the 2008 and 2011 photographs. The widths, rise, colours and
// fit to the sloping terrain are estimates. No photo or map tile in the GLB.
// https://commons.wikimedia.org/wiki/File:Seoul-Insadong-Ssamzie_Market-01.jpg
// https://commons.wikimedia.org/wiki/File:쌈지길.jpg
// Entrance study, Naver public posts 224233147910 (2026-03-29) and
// 224406067074 (2026-09-09). Red lettering, a yellow initial, dark brick,
// climbing foliage and open metal screens. The sign is original lettering.
// Passage width and beam fit are taken from the two in-game walls.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { displayAtlas, retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail } from './lib/retail-install.mjs';

const id='ssamzigil', x=608, z=-863;
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const mix=(a,b,t)=>a.map((u,i)=>u+t*(b[i]-u));
const plus=(a,b,t=1)=>a.map((u,i)=>u+t*b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const unit=([a,b],s=1/Math.hypot(a,b))=>[a*s,b*s];
const left=([a,b])=>[-b,a];
const local=([u,v])=>[fixed(u-x),fixed(v-z)];
const level=[36.87,37.29,38.71,39.01], pitch=3.87, width=1.98;
const graphite=0x343941, lead=0x59646c, dark=0x24272b, chrome=0x8d999e;
const cast=0xc1beb4, reveal=0x7c7a74, rim=0xd6d2c7;

// Counterpart of the courtyard in data/gwanghwamun/overture-insadong.json,
// 7b5dd379-5a23-4681-8573-7514c71c93e6. The four lines below come from the
// actual collision walls rather than that independent outline.
export function arcadeSite(){
  const raw=readFileSync('public/chunks/c_1_-2.bin');
  const {buildings}=decodeChunk(Uint8Array.from(raw).buffer);
  function corner(i,j){return Array.from(buildings[i].pts.slice(2*j,2*j+2));}
  const P=corner(84,3), Q=corner(84,0), b=corner(85,6), c=corner(85,5);
  for(const [p,q] of [[P,[601.6,-865.4]],[Q,[622.3,-844.2]],[b,[606.5,-875.3]],[c,[620.7,-856.1]]])
    assert.ok(Math.hypot(...delta(p,q))<.002,'review inner walls on c_1_-2');
  const intersect=(p,q)=>{
    const u=delta(q,p),v=delta(Q,P);
    return plus(p,u,cross(delta(P,p),v)/cross(u,v));
  };
  const poly=[intersect(b,corner(85,7)),b,c,intersect(c,corner(85,4))];
  const edges=poly.map((p,i)=>unit(delta(poly[(i+1)%4],p)));
  const inward=edges.map((e,i)=>left(unit(plus(edges[(i+3)%4],e),1/(1+dot(edges[(i+3)%4],e)))));
  const origin=JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
  const entrance=[corner(85,7),corner(85,8),corner(84,2)];
  return {x,z,dem:heightAt(x,z),poly,edges,inward,P,origin,entrance,fitHeight(){}};
}

// The same triangles serve the visible top and the walk surface. At a
// mitred corner the two long edges differ in length, so one plane per
// segment would leave a vertical jump across the seam.
function rampTriangle(plat,face,a,b,c,uv){
  const [u,y,v]=a;
  const p=[b[0]-u,b[2]-v], q=[c[0]-u,c[2]-v], k=cross(p,q);
  assert.ok(k<-.0001,'upward walk surface');
  const du=((b[1]-y)*q[1]-(c[1]-y)*p[1])/k;
  const dv=((c[1]-y)*p[0]-(b[1]-y)*q[0])/k;
  plat.push({pts:[a,b,c].map(([U,,V])=>local([U,V])),slope:[y,dv,z-v,du,x-u].map(fixed)});
  face([a,b,c],uv);
}

function length(a,b){return Math.hypot(...delta(a,b));}
function section(site,i,n){
  const {edges,poly,inward,dem}=site,j=(i+1)%4;
  const h=level[i]+n*pitch-dem,H=level[j]+(n+(j===0?1:0))*pitch-dem;
  const len=length(poly[j],poly[i]);
  const pos=(t,d)=>mix(plus(poly[i],inward[i],d),plus(poly[j],inward[j],d),t);
  const p=(t,y,d)=>{
    const [u,v]=pos(t,d);
    return [u,h+(H-h)*t+y,v];
  };
  return {i,n,h,H,len,pos,p,axis:edges[i],along:(a,b,d)=>length(pos(a,d),pos(b,d))};
}

// A narrow service opening lets the projecting signs of parcel 84 keep
// their blades and brackets between decks. Leave a solid rail around it.
function signPocket(site,s){
  const fromP=(t,d)=>dot(delta(s.pos(t,d),site.P),s.axis);
  const at=d=>(-8.45-fromP(0,d))/(fromP(1,d)-fromP(0,d));
  return [Math.min(at(0),at(.9))-.009,Math.max(at(0),at(.9))+.009];
}

function edge(mesh,a,b,lo,hi,c,flip=false){
  const at=([u,h,v],y)=>[u,h+y,v];
  const pts=[at(a,lo),at(b,lo),at(b,hi),at(a,hi)];
  mesh.face(flip?pts.reverse():pts,c);
}
function barrier(coll,s,a,b,d,D,low=0,high=1.1){
  const y=t=>s.h+(s.H-s.h)*t;
  coll.push({pts:[s.pos(a,d),s.pos(b,d),s.pos(b,D),s.pos(a,D)].map(local),
    low:fixed(y(a)+low),h:fixed(y(b)+high)});
}
function deck(site,mesh,s,plat,coll,start,atlas){
  const {i,n,p}=s;
  const notch=i===3 && n>=0;
  const [lo,hi]=signPocket(site,s), cut=.9;
  const spans=notch ? [[0,lo,0],[lo,hi,cut],[hi,1,0]]:[[start,1,0]];
  for(const [a,b,d] of spans){
    const u=p(a,0,d),v=p(a,0,width),w=p(b,0,width),q=p(b,0,d);
    const [a1,a0,b0,b1]=atlas.uv('walk',a,b,1,d/width);
    rampTriangle(plat,mesh.face,u,v,w,[a0,a1,b1]);
    rampTriangle(plat,mesh.face,u,w,q,[a0,b1,b0]);
    mesh.face([q,w,v,u].map(([x,y,z])=>[x,y-.235,z]),reveal);
    edge(mesh,u,q,-.235,0,cast,true);
    edge(mesh,v,w,-.235,-.048,cast);
    edge(mesh,v,w,-.048,0,rim);
  }
  if(notch){
    edge(mesh,p(lo,0,0),p(lo,0,cut),-.235,0,reveal,true);
    edge(mesh,p(hi,0,0),p(hi,0,cut),-.235,0,reveal);
    edge(mesh,p(lo,0,cut),p(hi,0,cut),0,1.04,lead);
    for(const t of [lo,hi]) edge(mesh,p(t,0,0),p(t,0,cut),0,1.04,graphite,t===lo);
    barrier(coll,s,lo,hi,0,cut);
  }
  if(start)edge(mesh,p(start,0,0),p(start,0,width),-.65,0,cast);
  // The ramp starts above the grade on the short south side. Close the
  // shallow wedge below it but leave the tall entrance arch open.
  if(n<0){
    edge(mesh,p(start,0,width),p(.52,0,width),-2.95,-.235,reveal);
    edge(mesh,p(.52,0,0),p(.52,0,width),-2.95,-.235,cast,true);
    barrier(coll,s,start+.075,.52,width-.08,width,-3);
    barrier(coll,s,.515,.52,0,width,-3,-.23);
  }
}

function railing(mesh,s,a,b,d,reverse=false){
  const {p,along}=s;
  const outward=reverse?-1:1, span=along(a,b,d);
  const bar=(lo,hi,base,head,depth,c)=>{
    const q=d+outward*depth/2, r=d-outward*depth/2;
    const u=p(lo,0,q),v=p(hi,0,q),w=p(hi,0,r),z=p(lo,0,r);
    edge(mesh,u,v,base,head,c,reverse);
    edge(mesh,z,w,base,head,graphite,!reverse);
    const ring=[p(lo,head,r),p(lo,head,q),p(hi,head,q),p(hi,head,r)];
    mesh.face(reverse?ring.reverse():ring,chrome);
    if(hi-lo>.1){
      const cap=[p(lo,base,r),p(hi,base,r),p(hi,base,q),p(lo,base,q)];
      mesh.face(reverse?cap.reverse():cap,dark);
    }else{
      edge(mesh,z,u,base,head,dark,reverse);
      edge(mesh,v,w,base,head,lead,reverse);
    }
  };
  const intervals=Math.max(1,Math.round(span/1.23)), step=(b-a)/intervals;
  bar(a,b,.98,1.045,.074,graphite);
  bar(a,b,.113,.155,.041,lead);
  for(let j=0;j<intervals;j++){
    const t=a+j*step;
    bar(t,t+.062*(b-a)/span,0,.98,.065,graphite);
    const bars=Math.max(2,Math.round(span/intervals/.14));
    for(let k=1;k<bars;k++){
      const u=t+k*step/bars, w=.022*(b-a)/span;
      edge(mesh,p(u,0,d),p(u+w,0,d),.155,.98,graphite);
      edge(mesh,p(u,0,d),p(u+w,0,d),.155,.98,dark,true);
      mesh.detail(()=>{
        edge(mesh,p(u+w*.5,0,d-.013),p(u+w*.5,0,d+.013),.155,.98,lead);
        edge(mesh,p(u+w*.5,0,d-.013),p(u+w*.5,0,d+.013),.155,.98,dark,true);
      });
    }
  }
}

// Two times of day in one material. Ceramic silhouettes, book spines and
// small paper shades are drawn in shop space, without a billboard camera
// or a second interior behind the existing ground-floor businesses.
function displays(){
  const a=displayAtlas(512,448);
  const pigments=[[126,66,47],[186,153,84],[65,110,109],[152,64,45],[208,193,164],
    [78,100,120],[147,150,93],[92,68,62],[174,96,83],[195,177,141]];
  const fade=(c,k,b=0)=>c.map(v=>Math.min(255,Math.max(0,Math.round(v*k+b))));
  const glow=(x,y)=>Math.max(0,1-x*x-y*y);
  for(let n=0;n<8;n++)a.cell('shop'+n,n%4*128,(n>>2)*128,128,128,(u,v,i,j)=>{
    const fx=n&2?1-u:u, t=fx*(n%3===1?6:5), col=Math.floor(t), f=t-col;
    const grain=((i*17171+j*2953+n*30211)^Math.imul(i+j,557))%17;
    let c=n&1?[184,153,116]:[155,149,130];
    let lit=.36+.48*glow((fx-.41)*1.5,(v-.33)*1.57);
    let lamp=0;
    if(v<.105)c=[66,56,48];
    if(fx<.074||fx>.936)c=[92,71,54];
    if(v>.20&&v<.83&&fx>.074&&fx<.936){
      const r=(v-.20)*5, row=Math.floor(r), y=r-row;
      if(row<3){
        if(y>.91){c=[129,85,55];lit=.7;}
        else if(y>.87){c=[222,178,109];lit=.82;}
        else{
          const seed=n*79+col*19+row*7, sx=(f-.5)*2;
          const ink=pigments[(seed+3)%pigments.length];
          if(n%3===0){
            // Three rows of stitched notebooks with cloth binding.
            const w=fx*27,B=Math.floor(w);
            if(y>.16+.22*Math.abs(Math.sin(11*B+seed))&&w-B<.87){
              c=pigments[(B+seed)%pigments.length];lit=y>.64&&y<.7?1.4:.92+(w-B)*.41;
            }
          }else{
            const bowl=(seed&1)===1, Y=(.87-y)/(bowl?.41:.76);
            let R=bowl?.29+.57*Math.sqrt(Math.max(0,Y)):.18+.47*glow(0,(Y-.38)*1.89);
            if(!bowl&&Y>.88)R=.25;
            if(Y>=0&&Y<1&&Math.abs(sx)<R){
              c=ink;lit=.75+.53*glow((sx+.22)*1.84,(Y-.73)*1.35);
              if(Y>.88&&Y<.96)lit*=.62;
              if(Y>.35&&Y<.71&&Math.abs(sx+.29)<.065)lit+=.5;
            }
          }
        }
      }
    }
    if(v>.82){c=n&1?[91,68,47]:[84,77,68];lit=.8;}
    for(const q of [.24,.74]){
      const l=Math.abs(fx-q), b=q<.5?.17:.215;
      if(l<.006&&v<b)c=[36,38,36];
      if(v>b-.066&&v<b&&l<.068+(v-b)*.64){c=[196,150,88];lit=.93;}
      if(v>=b&&v<b+.018&&l<.067)lamp=1;
      lamp+=.22*glow(l*4,(v-b-.15)*3.6);
    }
    const reflection=.52*u+.94*v+n*.2;
    const g=grain*.42+17*glow((reflection%1-.37)*10,0);
    const day=fade(mix(c,[102,141,158],.25),lit*.86+.08,g+lamp*85);
    const night=fade([c[0],c[1]*.84,c[2]*.67],.36*lit+lamp*.92,lamp*129+g*.13);
    return [day,night];
  });
  // Perimeter stains, expansion joints, the nib of a stone and a strip of
  // cleaner terrazzo along the handrail, all in the two existing UV sets.
  a.cell('walk',0,256,512,32,(u,v,i,j)=>{
    const g=((i*1451+j*9817+Math.imul(i,j)*3251)^(j*911))%19;
    const k=1-.32*Math.max(0,1-v*3)-.14*Math.max(0,(v-.78)*6);
    const seam=v>.91||v<.075||i%30 ? 0:-23;
    const strip=v>.945?29:v>.87&&v<.91?-19:0;
    return [fade([154,150,144],k,seam+strip+g-9),[1,1,1]];
  });
  // Dark running-bond entrance. A joint survives every other row even
  // at a distance. The green near the ends is the shade under the ivy.
  a.cell('brick',0,320,272,128,(u,v,i,j)=>{
    const r=Math.floor(v*32), t=u*30+.5*(r&1), q=Math.floor(t);
    const seed=Math.abs(Math.imul(q*257+r*10873,70801)%26);
    const seam=j%4===0&&r%2===0 || t-q<.07;
    const rough=((i*18731+j*911)^(i*j*143))%19;
    const mix=seed*.68+rough*.59+(seam?19:0);
    const damp=.32*glow(2*u,2*v)+.27*glow((1.1-u)*4,(v-.54)*2);
    const c=fade([78,70,65],1-damp,mix);
    return [c,[3,3,2]];
  });
  // Frosted glazing, reflected sky and warm light through bamboo shades.
  a.cell('gallery',272,320,240,128,(u,v,i,j)=>{
    const blind=1-.21*(j%7<2),band=.9-.22*glow((u-.54)*7,0),glint=.12*glow((u-v*.31)*6,0);
    const k=band*blind*(.81+.27*v+glint);
    const sky=fade([104,126,134],k);
    const evening=fade([232,161,92],.45*blind+.32*glow((.62-u)*4,(v-.2)*2)+(i%97===1?.085:0));
    return [sky,evening];
  });
  return a;
}

function storefronts(mesh,s,atlas,lo,hi,count){
  const {p,i,n,along}=s;
  const glass=mesh.swatch(0xf4dda9,[238,193,119]);
  const segment=(hi-lo)/count,u=1/along(0,1,.1);
  for(let j=0;j<count;j++){
    const a=lo+j*segment,b=a+segment,m=a+.024*u,M=b-.024*u;
    const seed=(j+2*(n+1)+i*5)%8;
    const left=p(m,.23,.068),right=p(M,.23,.068);
    // A vertical mullion at each jamb, stepped soffit and a small practical
    // lamp over the display. The texture stays fixed through a turn.
    const [lb,lt,rt,rb]=atlas.uv('shop'+seed);
    mesh.face([left,right,p(M,2.64,.068),p(m,2.64,.068)],[lb,rb,rt,lt]);
    mesh.pane([p(m,.23,.107),p(M,.23,.107),p(M,2.63,.107),p(m,2.63,.107)],seed%2?0xa0c5cd:0xb4c3b7);
    edge(mesh,p(a,0,.097),p(b,0,.097),.01,.235,graphite);
    edge(mesh,p(a,0,.095),p(b,0,.095),2.633,n===2?2.84:3.50,seed&2?lead:reveal);
    const post=a+segment*(j%2?.67:.31);
    for(const [t,w,c] of [[a,.089,dark],[post,.046,graphite]]){
      const v=t+w*u;
      edge(mesh,p(t,0,.157),p(v,0,.157),0,2.73,c);
      edge(mesh,p(t,0,.062),p(t,0,.157),.01,2.73,lead);
      edge(mesh,p(v,0,.157),p(v,0,.062),.01,2.73,dark);
    }
    mesh.face([p(a,2.675,.04),p(b,2.675,.04),p(b,2.675,.42),p(a,2.675,.42)],dark);
    edge(mesh,p(a,0,.42),p(b,0,.42),2.675,2.766,seed&1?0x804d32:lead);
    mesh.face([p(a,2.766,.04),p(a,2.766,.42),p(b,2.766,.42),p(b,2.766,.04)],reveal);
    mesh.detail(()=>{
      const t=post+.112*u;
      edge(mesh,p(t,0,.186),p(t+.032*u,0,.186),.82,1.44,chrome);
      edge(mesh,p(a+.19*u,0,.423),p(a+.59*u,0,.423),2.694,2.731,glass);
    });
  }
}

// Shop bays step up the east wall as the courtyard climbs. The south
// landing spans the lane, so no post, sign or wall continues across it.
function lowerShops(site,mesh,s,atlas){
  const {i,p,pos,len}=s, north=i===0, entry=i===3;
  // Two short display windows fit under the rising return. Stop before
  // the end of parcel 84 so its arcade stays open to Insadong-gil.
  const [bays,lo,hi]=entry?[2,.542,.711]:north?[3,.051,.952]:[7,.034,.965];
  const top=t=>Math.min(p(t,entry?-.33:-.54,.1)[1],north?35.61-site.dem:Infinity);
  const ground=t=>heightAt(...pos(t,.09))-site.dem;
  const at=(t,y,d)=>[pos(t,d)[0],y,pos(t,d)[1]];
  const bay=(hi-lo)/bays;
  for(let j=0;j<bays;j++){
    const a=lo+j*bay,b=a+bay, base=Math.max(ground(a),ground(b))+.12;
    const lintel=Math.min(top(a),top(b));
    const c=j%3===0?0x604434:j%3===1?0x48635b:0x3a4146;
    const lt=a+.13/len,rt=b-.14/len;
    const sl=(q,r,y,Y,d,mat)=>mesh.face([at(q,y,d),at(r,y,d),at(r,Y,d),at(q,Y,d)],mat);
    const [lb,LU,RU,rb]=atlas.uv('shop'+(entry?j:7-j));
    sl(lt,rt,base,lintel-.26,.083,[lb,rb,RU,LU]);
    mesh.pane([at(lt,base,.13),at(rt,base,.13),at(rt,lintel-.26,.13),at(lt,lintel-.26,.13)],0xb2cbcf);
    sl(lt,rt,base-.59,base,.122,reveal);
    sl(lt,rt,lintel-.26,lintel,.124,c);
    for(const t of [lt,lt+bay*.39,rt-.063/len]){
      sl(t,t+.063/len,base-.48,lintel-.239,.154,lead);
      mesh.face([at(t,base-.47,.054),at(t,base-.47,.154),at(t,lintel-.26,.154),at(t,lintel-.26,.054)],graphite);
    }
    const door=lt+bay*.36;
    if(!entry)sl(door-.022/len,door+.019/len,base+.80,base+1.52,.172,chrome);
    const head=Math.min(base+2.16,lintel-.46);
    sl(lt,rt,head,head+.05,.157,graphite);
    // Axes of the concrete structure, clear of the two shop sign bands.
    for(const t of j===bays-1?[a,b]:[a]){
      const l=t-.124/len,r=t+.124/len;
      for(const [a,b,d,D] of [[l,r,.33,.33],[r,r,.33,0],[l,l,0,.33]])
        mesh.face([at(a,base-.67,d),at(b,base-.67,D),at(b,lintel,D),at(a,lintel,d)],a===b?reveal:cast);
    }
    if(north)continue;
    const l=lt+.069*bay,r=rt-.069*bay;
    // Open niches for goods left just behind the glazing.
    sl(l,r,base+.62,base+.78,.245,c);
    mesh.face([at(l,base+.78,.084),at(l,base+.78,.245),at(r,base+.78,.245),at(r,base+.78,.084)],rim);
    for(let k=0;k<3;k++){
      const t=l+(r-l)*(.22+.27*k);
      const [u,v]=pos(t,.179);
      const y=base+.78,H=.24+((j*19+k*7)%9)*.035;
      // A faceted vase or a low fruit bowl. The inner lip is dark.
      const cols=[0xb2c8bd,0xc0855f,0x507a8b,0xefe0b9,0x90604a];
      const color=cols[(j*3+k)%cols.length];
      const dot=(a,R,h)=>[u+Math.cos(a)*R,y+h*H,v+Math.sin(a)*R];
      const profile=k===1?[[.052,0],[.109,.22],[.128,.55],[.103,.55],[.055,.27]]:
        [[.054,0],[.105,.46],[.047,.81],[.052,1],[.034,1],[.031,.8]];
      mesh.detail(()=>{
        for(let q=0;q<7;q++)for(let l=1;l<profile.length;l++){
          const a=q*2*Math.PI/7,b=(q+1)*2*Math.PI/7;
          mesh.face([dot(a,...profile[l-1]),dot(a,...profile[l]),dot(b,...profile[l]),dot(b,...profile[l-1])],
            l===profile.length-1?dark:l===profile.length-2?rim:color);
        }
      });
    }
  }
}

function shade(mesh,s){
  const {p}=s;
  const frames=[.24,.42,.60,.78];
  for(let i=0;i<frames.length;i++){
    const a=frames[i],b=frames[i+1];
    for(const d of [.27,1.83]){
      const q=p(a,0,d),r=p(a+.003,0,d);
      edge(mesh,q,r,0,2.47,lead);
      edge(mesh,q,r,0,2.47,graphite,true);
      edge(mesh,p(a,0,d-.04),p(a,0,d+.04),0,2.47,graphite);
      edge(mesh,p(a,0,d+.04),p(a,0,d-.04),0,2.47,lead);
    }
    const u=p(a,2.68,.069),v=p(a,2.46,2.15);
    edge(mesh,u,v,-.105,-.021,lead);
    edge(mesh,u,v,-.105,-.021,graphite,true);
    if(!b)continue;
    mesh.face([u,v,p(b,2.46,2.15),p(b,2.68,.069)],0x366959);
    mesh.face([p(a,2.659,.069),p(b,2.659,.069),p(b,2.439,2.15),p(a,2.439,2.15)],0x375647);
    edge(mesh,u,p(b,2.68,.069),-.021,0,0x324e40,true);
    if(i===0)edge(mesh,u,v,-.021,0,0x416252,true);
    if(i===frames.length-2)edge(mesh,p(b,2.68,.069),p(b,2.46,2.15),-.021,0,0x416252);
    edge(mesh,v,p(b,2.46,2.15),-.176,0,0x255148);
    edge(mesh,v,p(b,2.46,2.15),-.176,0,0x304f45,true);
  }
}

// Flat colours share the opaque atlas with the display cases. This leaves
// the second draw for the glazing, including the reflections on the return.
function arcadeSurfaces(atlas){
  const kit=retailMesh(id,x,z,{
    unitsPerMetre:800,meshopt:false,detailWithin:95,receiveShadow:true,
    roughness:.58,metallic:.07,single:true,panelOpacity:.23,
  });
  const colors=new Map();
  function swatch(c,night=[0,0,0]){
    if(!colors.has(c)){
      const i=colors.size, rgb=[c>>16,c>>8&255,c&255];
      atlas.cell(c,i%32*16,288+(i>>5)*16,16,16,()=>[rgb,night]);
      colors.set(c,atlas.uv(c,.5,.5,.5,.5));
    }
    return colors.get(c);
  }
  const face=(points,c)=>kit.face(points,Array.isArray(c)?c:swatch(c));
  return {...kit,face,swatch};
}
// Three bays share each load-bearing upright. Light travels through the
// lower wing and the slit in the upper one. No single solid wrap blocks
// the view back into the courtyard from upstairs.
function galleryWing(mesh,s,coll){
  const {n,p,along}=s, t=.727;
  const boards=n===1, d=width-.043;
  const count=boards?97:12, metre=1/along(0,1,d);
  const pane=(a,b,lo,hi,D,c)=>{
    const quad=[p(a,lo,D),p(b,lo,D),p(b,hi,D),p(a,hi,D)];
    mesh.pane(quad,c);
    mesh.pane(quad.reverse(),c);
  };
  const both=(a,b,lo,hi,D,c,C=c)=>{
    const u=p(a,0,D),v=p(b,0,D);
    edge(mesh,u,v,lo,hi,c);
    edge(mesh,u,v,lo,hi,C,true);
  };
  for(let j=0;j<count;j++){
    const a=j*t/count,b=(j+1)*t/count;
    if(boards){
      const timbers=[0x926548,0x846044,0x936e51,0xa47c59,0x86624e,0x775642,0x896044];
      const c=timbers[(j*19+j*j)%timbers.length], gap=.016*metre;
      const u=p(a,0,d),v=p(b-gap,0,d);
      const slit=j%23>9 && j%23<20;
      for(const [lo,hi] of slit?[[.013,1.33],[1.92,3.21]]:[[.013,3.21]]){
        edge(mesh,u,v,lo,hi,c);
        edge(mesh,p(a,0,d-.05),u,lo,hi,dark);
        edge(mesh,p(b,0,d-.056),p(a,0,d-.056),lo,hi,lead,true);
        edge(mesh,p(a,0,d-.059),p(b,0,d-.059),lo,hi,j%2?0x846954:0x775642,true);
      }
      if(j%23===10){
        const end=a+10*t/count;
        pane(a,end,1.36,1.89,d-.045,0x799aa1);
        both(a,end,1.31,1.36,d+.012,chrome,lead);
        both(a,end,1.89,1.93,d+.012,dark);
        for(const w of [a,a+5*t/count,end-.039*metre])
          both(w,w+.039*metre,1.34,1.91,d-.012,graphite);
      }
    }else{
      const front=p(a,0,d), back=p(a+.046*metre,0,d);
      pane(a,b,.086,3.565,d-.026,j%2?0x7595a0:0x729797);
      // The etched band is translucent too. Leave the middle clear.
      pane(a+.05*metre,b-.018*metre,.12,.82,d-.02,0xacb9ae);
      both(a,b,0,.095,d,graphite);
      both(a,b,3.52,3.64,d,lead);
      both(a,b,1.07,1.117,d+.019,chrome,lead);
      both(a,b,.848,.868,d+.008,0xd9dace);
      both(a,a+.046*metre,.022,3.64,d,graphite,lead);
      if(j%3===0){
        edge(mesh,p(a,0,d-.155),front,0,3.63,cast);
        edge(mesh,back,p(a+.046*metre,0,d-.155),0,3.63,reveal);
        both(a,a+.046*metre,0,3.63,d-.155,lead,cast);
      }
    }
  }
  if(boards){
    both(0,t,3.205,3.30,d,graphite,lead);
    mesh.face([p(0,3.26,.04),p(t,3.26,.04),p(t,3.26,width),p(0,3.26,width)],reveal);
    mesh.face([p(0,3.3,.04),p(0,3.3,width),p(t,3.3,width),p(t,3.3,.04)],0x676257);
  }
  barrier(coll,s,0,t,d-.11,width,0,boards?3.3:3.64);
  railing(mesh,s,t,1,d);
  barrier(coll,s,t,1,d-.035,width);
}


// Paper lights over the court. The two rows hang from the slab edge,
// clear of the walking surface, signs and balustrade. No runtime lights.
function paperShades(mesh,s,count){
  const colors=[0xe2b663,0xbe5850,0x6f9a73,0xdeb687,0xb5758e];
  const lights=[[213,123,47],[187,54,38],[81,125,55],[219,166,98],[172,77,93]];
  const lit=colors.map((c,i)=>mesh.swatch(c,lights[i]));
  const {p}=s;
  for(let j=0;j<count;j++){
    const t=(j+.68)/(count+.54), shade=(j*3+s.i*17+s.n)%5;
    const d=2.11, [u,y,v]=p(t,-.45,d);
    const a=(.18+(j*7%5)*.008),h=.176+(j*13%4)*.019;
    const at=(i,r,Y)=>[u+a*r*Math.cos(i*Math.PI/4),y+h*Y,v+a*r*Math.sin(i*Math.PI/4)];
    const rings=[[0,-1.1],[.36,-1.1],[.36,-.96],[.79,-.74],[1,-.23],[1,.23],[.79,.74],[.38,.96],[.38,1.12],[0,1.12]];
    const charcoal=0x51382b;
    for(let i=0;i<8;i++)for(let k=1;k<rings.length;k++){
      const A=at(i,...rings[k-1]),B=at(i,...rings[k]),C=at(i+1,...rings[k]),D=at(i+1,...rings[k-1]);
      const c=k<3||k>7?charcoal:lit[shade];
      mesh.face(k===1?[A,B,C]:k===9?[A,B,D]:[A,B,C,D],c);
    }
    const b=t+.031/s.len;
    for(const [a,D,e,E] of [[t,1.89,b,1.89],[t,d,b,d],[t,1.89,t,d]]){
      const top=a===e?-.17:-.15;
      const foot=a===e?-.125:-.289;
      edge(mesh,p(a,0,D),p(e,0,E),Math.min(top,foot),Math.max(top,foot),graphite);
      edge(mesh,p(e,0,E),p(a,0,D),Math.min(top,foot),Math.max(top,foot),lead);
    }
  }
}

function baseMasonry(mesh,s){
  const {p}=s;
  // The ramp is a retaining wall where it meets the sloping courtyard.
  // Horizontal block courses stop at the underside. The paved cut-through
  // below the high end of the ramp stays open to the street.
  const start=.008, end=.52, d=2.003, count=12;
  for(let i=0;i<count;i++){
    const a=start+(end-start)*i/count,b=a+(end-start)/count;
    const u=p(a,0,d),v=p(b-.00096,0,d);
    for(let j=0;j<6;j++){
      const top=-.245-j*.415;
      const palette=[0xa4a29a,0x8c918f,0x96928b,0xafada3,0x9b9e9d];
      edge(mesh,u,v,top-.397,top,palette[(i*3+j*7+i*j)%5]);
    }
  }
}

// A high passage between the northwest corner of #84 and #85. Keep the
// full width of the lane, including the turn behind the short outbuilding.
// Nothing lands on the paving and none of its collision reaches the doors.
function entryBridge(mesh,site,coll,atlas){
  const {entrance:[anchor,end,outer],poly,P,dem}=site;
  const axis=unit(delta(anchor,end)),normal=left(axis);
  const depth=q=>-dot(delta(q,anchor),normal);
  const along=q=>dot(delta(q,anchor),axis);
  const bound=(a,b,d)=>along(mix(a,b,(d-depth(a))/(depth(b)-depth(a))));
  const A=d=>bound(anchor,poly[1],d),B=d=>bound(outer,P,d);
  const front=3.18,back=7.02,Y=37.41-dem,H=47.87-dem;
  const p=(s,h,d=front)=>{
    const [u,v]=plus(plus(anchor,axis,s),normal,-d);
    return [u,h,v];
  };
  const l=A(front),r=B(front),w=r-l;
  assert.ok(w>8 && w<9 && Math.abs(depth(outer)-2.94)<.035);
  const plan=[p(l,Y),p(r,Y),p(B(back),Y,back),p(A(back),Y,back)];
  coll.push({pts:plan.map(([u,,v])=>local([u,v])),low:fixed(Y),h:fixed(H)});
  const skin=(q,Q,d,h,k,c,inset=false)=>{
    const pts=[p(q,h,d),p(Q,h,d),p(Q,k,d),p(q,k,d)];
    mesh.face(inset?pts.reverse():pts,c);
  };
  const horizontal=(q,Q,h,d,D,c,down=false)=>{
    const pts=[p(q,h,d),p(Q,h,d),p(Q,h,D),p(q,h,D)];
    mesh.face(down?pts.reverse():pts,c);
  };
  const slat=(q,Q,h,k,d,D,c)=>{
    skin(q,Q,d,h,k,c);
    horizontal(q,Q,k,d,D,lead);
    horizontal(q,Q,h,d,D,dark,true);
    for(const a of [q,Q]){
      const face=[p(a,h,d),p(a,h,D),p(a,k,D),p(a,k,d)];
      mesh.face(a===q?face.reverse():face,graphite);
    }
  };
  mesh.face(plan.slice().reverse(),reveal);
  mesh.face(plan.map(([u,,v])=>[u,H,v]),0x626f67);
  skin(A(back),B(back),back,Y,H,0x797776,true);
  skin(l,r,front,Y,H,graphite);
  // The adjacent shop hides the west third of the pier from street level.
  // Keep the lettering on the exposed masonry, clear of both glass returns.
  const border=l+5.32;
  for(const outside of [false,true]){
    const d=outside?front:back,start=A(d),end=B(d),shift=outside?-1:1;
    for(let i=0;i<3;i++){
      const y=Y+i*3.42;
      const m=outside?border-.03:start;
      skin(m,end,d+shift*.02,y,y+.38,cast,!outside);
      for(let n=0;n<4;n++){
        const a=m+n*(end-m)/4,b=a+(end-m)/4;
        const [lb,lt,rt,rb]=atlas.uv('gallery',n*.25,(n+1)*.25);
        skin(a,b,d+shift*.028,y+.38,y+3.42,outside?[lb,rb,rt,lt]:[lt,rt,rb,lb],!outside);
        skin(a,a+.092,d+shift*.063,y+.38,y+3.42,graphite,!outside);
      }
      skin(m,end,d+shift*.084,y+2.91,y+2.99,lead,!outside);
      skin(m,end,d+shift*.074,y+.69,y+.746,graphite,!outside);
    }
    skin(start,end,d+shift*.03,H-.2,H,rim,!outside);
  }
  for(let j=0;j<=18;j++){
    const a=border+(r-border-.083)*j/18;
    slat(a,a+(j%6===0?.082:.036),Y+.098,H-.097,front-.267,front-.104,
      j%3===0?0x544038:0x765b48);
  }
  slat(border,r,Y,Y+.142,front-.286,front+.015,cast);
  slat(border,r,H-.17,H,front-.305,front+.015,graphite);
  // The wall returns at the cut edge of the recessed glass.
  const s=front-.089;
  for(let j=0;j<5;j++){
    const h=Y+(H-Y)*j/5;
    const [lb,lt,rt,rb]=atlas.uv('brick');
    skin(l,border,s,h,h+(H-Y)/5,[lb,rb,rt,lt]);
  }
  slat(l,border,Y,Y+.133,s-.034,front+.012,lead);
  slat(l,border,H-.11,H,s-.045,front+.016,graphite);
  slat(border-.038,border+.082,Y+.133,H-.11,s-.028,front+.01,graphite);
  entryLetters(mesh,p,l+1.78,s,Y);
  ivy(mesh,p,l,s,Y);
  // Cross-beams and flush fixtures under the deep lintel.
  const lamp=mesh.swatch(0xffe3b0,[243,206,146]);
  for(const d of [3.35,4.98,6.43]){
    const a=A(d+.118),b=B(d);
    horizontal(a,b,Y-.073,d,d+.118,graphite,true);
    skin(a,b,d,Y-.073,Y,lead);
    skin(a,b,d+.118,Y-.073,Y,lead,true);
    for(let j=0;j<3;j++){
      const m=a+(b-a)*(j+.5)/3;
      horizontal(m-.39,m+.39,Y-.085,d+.015,d+.108,lamp,true);
    }
  }
}

// Raised strokes drawn in a local writing grid, with their own dark returns.
// From Insadong-gil the two ochre initials read first. The red name reads
// vertically from the top of the brick pier.
function entryLetters(mesh,p,l,s,y){
  const yellow=mesh.swatch(0xf8c73a,[214,128,15]);
  const coral=mesh.swatch(0xe44833,[189,42,21]);
  function line(u,v,x,z,w,d,material){
    const h=w*.5/Math.hypot(x-u,z-v),a=(v-z)*h,b=(x-u)*h;
    const outline=[[u-a,v-b],[x-a,z-b],[x+a,z+b],[u+a,v+b]];
    const at=t=>outline.map(([q,k])=>p(l+q,y+k,s-t));
    const pts=at(d),back=at(-.006);
    mesh.face(pts,material);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      mesh.face([pts[i],back[i],back[j],pts[j]],i===2?0x885632:0x542e25);
    }
  }
  const ch=[[[0,5,1.4,9],[1.4,9,2.72,5],[3.1,5,4.43,9],[4.43,9,5.81,5],
    [7.26,4.48,7.26,9.53],[7.24,7.21,9.55,7.21],
    [1,.24,7.2,.24],[1,3.18,7.2,3.18],[1,0,1,3.54],[7.2,0,7.2,3.54]],
    [[0,8.69,6.5,8.69],[3.16,8.67,-.12,1.54],[2.88,6.07,6.35,1.47],[8.5,0,8.5,9.58]],
    [[.06,9.16,5.31,9.16],[5.31,9.55,5.31,5.56],[8.23,5.16,8.23,9.83],
     [1.23,4.08,8.34,4.08],[8.27,4.52,8.27,2.28],[1.2,2.17,8.62,2.17],
     [1.42,2.32,1.42,.25],[.97,.28,8.89,.28]]];
  for(const [index,letter] of ch.entries()){
    const at=.72+(2-index)*1.49;
    for(const [i,[a,b,c,d]] of letter.entries())
      line(1.33+.113*a,at+.113*b,1.33+.113*c,at+.113*d,.112,.094+.005*(i%3),coral);
  }
  for(const u of [.62,1.92]){
    line(u,5.61,u+.68,7.83,.332,.157,yellow);
    line(u+.59,7.46,u+1.14,5.64,.31,.166,yellow);
  }
}

// A few shoots spill beyond the parapet. The dark and pale leaf planes
// share the day atlas and read as a single irregular line at street level.
function ivy(mesh,p,l,s,y){
  for(let j=0;j<12;j++){
    const h=j<5?4.54+j*.16:j<10?.27+(j-5)*.412:2.72+(j-10)*.99;
    const len=j<10?1.1+.68*(j*19%5):.59;
    let a=h;
    for(let i=0;i<7;i++){
      const b=h+.082*Math.sin(.69*i+j),z=10.53-len*i/7,Z=z-len/7;
      const at=(u,v,r)=>p(l+u,y+v,s-.063-j*.004-r);
      mesh.face([at(a,z,0),at(b,Z,0),at(b+.021,Z,0),at(a+.021,z,0)],0x543d27);
      for(const sign of [-1,1]){
        const shift=sign*.19*(.7+.1*((i+j)%5));
        const green=[0x667638,0x546530,0x82853b,0x354b27,0x435321];
        const base=at(a,z-.022,.01),end=at(a+shift,z-.252,.1);
        const side=at(a+shift,z-.081,.045),tip=at(a,z-.177,.083);
        const c=green[(j*7+i+(sign>0?3:0))%5];
        mesh.face(sign>0?[base,tip,end,side]:[base,side,end,tip],c);
      }
      a=b;
    }
  }
}
function gate(mesh,s,coll,end=1){
  const {p}=s;
  // The top walk terminates on the south terrace below the roof.
  const a=p(end,0,0),b=p(end,0,width);
  edge(mesh,a,b,-.235,1.075,cast,true);
  edge(mesh,a,b,-.235,1.075,reveal);
  barrier(coll,s,end-.023,end,0,width,0,1.075);
}

export async function arcade(site){
  const atlas=displays(),mesh=arcadeSurfaces(atlas),plat=[],coll=[],sections=[];
  const first=.008;
  for(let k=-1;k<=10;k++){
    const i=(k+4)%4,n=Math.floor(k/4),s=section(site,i,n);
    const start=k<0?first:0,d=width-.038;
    sections.push({...s,start});
    deck(site,mesh,s,plat,coll,start,atlas);
    if(i===3 && n>=0)galleryWing(mesh,s,coll);
    else{
      const a=n<0?first+.075:0;
      railing(mesh,s,a,1,d);
      barrier(coll,s,a,1,d-.035,width);
    }
    if(i===3){
      railing(mesh,s,.728,1,.046,true);
      barrier(coll,s,.726,1,0,.09);
      if(n>=0){
        const [lo,hi]=signPocket(site,s);
        storefronts(mesh,s,atlas,.03,lo-.012,4);
        storefronts(mesh,s,atlas,hi+.014,.72,2);
      }
    }else if(i===2){
      storefronts(mesh,s,atlas,.05,.68,2);
      railing(mesh,s,.70,1,.046,true);
      barrier(coll,s,.70,1,0,.09);
    }else if(i===1) storefronts(mesh,s,atlas,.042,.945,7);
    else storefronts(mesh,s,atlas,.094,.872,3);
    if(n===0&&i<2)lowerShops(site,mesh,s,atlas);
    if(n<0){baseMasonry(mesh,s);lowerShops(site,mesh,s,atlas);}
    if(i===1 && n<2)paperShades(mesh,s,n?6:10);
    if(i===0 && n===0)paperShades(mesh,s,4);
    if(k===9)shade(mesh,s);
    if(k===10)gate(mesh,s,coll);
  }
  entryBridge(mesh,site,coll,atlas);
  const model=await mesh.finish(await atlas.png());
  const definition={id,name:'쌈지길',gu:'종로구',h:fixed(50.26-site.dem),r:28,near:450,pre:125,ev:250,
    walkSlope:true,plat,coll,emissiveNight:1.02};
  return {definition,model,sections};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const site=arcadeSite(), {definition,model}=await arcade(site);
  installRetail(site,definition,model,null,'Ssamzigil');
}

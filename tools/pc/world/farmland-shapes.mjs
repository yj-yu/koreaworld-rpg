// A compact static rendering of public/nature/farmland-shapes.js. Source
// cross sections and field coordinates stay in metres. Fine optical detail
// is left to the site material. Orchard crowns and log racks are modelled
// estimates of the silhouettes on the browser's cutout sheets.
import {SECTIONS,strip} from '../../../public/nature/farmland-shapes.js';
import {TUNNEL,SPAN,SHED,BALE,SHADE,DIKE,FILM,HEDGE,PLANTING,
  leaves,blossom,ripe} from '../../../public/nature/farmland-plan.js';
import {PAN,STORE,making} from '../../../public/nature/salt-pans.js';
import {RACK,hung} from '../../../public/nature/drying-racks.js';
import {BARE,GREENS,PERSIMMON,NET,ROOF,dried} from '../../../public/nature/drying-sheds.js';
import {UNITS,POST} from '../../../public/nature/drying-paint.js';
import {siteStreams} from './site-geometry.mjs';

const {I}=strip();
const all=[0,1,2,3,4,5,6,7,8];
const fruit=[[.55,.05,.03],[.62,.50,.25],[.80,.34,.22],[.85,.25,.02]];
const wood=[.115,.095,.078],poles=[.13,.105,.08];
const frac=t=>t-Math.floor(t),mul=(a,t)=>a.map(v=>v*t),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const smooth=(a,b,t)=>{const f=Math.max(0,Math.min(1,(t-a)/(b-a)));return f*f*(3-2*f);};
// frmH from farmland-shapes.js. Retain float rounding for the greenhouse
// evening switch. The county's lit field is the only source of emission.
function draw(x,y) {
  const f=Math.fround;
  const a=frac(f(x*f(.1031))),b=frac(f(y*f(.103))),c=frac(f(x*f(.0973)));
  const d=f(f(f(a*f(b+33.33))+f(b*f(c+33.33)))+f(c*f(a+33.33)));
  return frac(f(f(f(a+d)+f(b+d))*f(c+d)));
}

function paint(p,day,a,h,i,end,u) {
  const k=p.kind,green=day>110 && day<290,n=draw(u+p.seed*50,a+h+9);
  if(k===TUNNEL) {
    const base=mul([.60,.62,.61],.92+.1*n);
    const c=green?mix(base,[.22,.30,.17],.22*smooth(1.4,.2,h)):base;
    return end?mul(c,.9):c;
  }
  if(k===SPAN) return mix(mul([.45,.50,.51],.9+.15*n),[.16,.26,.12],.3*smooth(3,.5,h));
  if(k===BALE) {
    const c=mix([.66,.68,.67],[.78,.79,.77],n);
    return mul(p.seed>.86?c.map((v,i)=>v*[.62,.82,.72][i]):c,.86+.14*smooth(0,.25,h));
  }
  if(k===SHED) {
    if(end) return h<.22*p.h?[.36,.35,.33]:h<.6*p.h?[.05,.045,.04]:[.42,.45,.47];
    if(i<2 || i>6) return h<.5?[.38,.37,.35]:[.075,.068,.061];
    return mul(p.seed<.4?[.15,.29,.47]:p.seed<.7?[.50,.54,.56]:
      p.seed<.85?[.20,.38,.26]:[.50,.22,.15],.8+.3*n);
  }
  if(k===SHADE) return mix([.070,.088,.135],[.125,.152,.215],n);
  if(k===NET) return i===0 || i===8?[.10,.11,.12]:[.02+.02*n,.021+.02*n,.024+.02*n];
  if(k===ROOF) return mul(p.seed<.4?[.10,.20,.36]:p.seed<.7?[.40,.43,.44]:[.12,.25,.16],.85+.23*n);
  if(k===DIKE) return mul(green?mul([.07,.11,.03],.7+.6*n):
    mix([.17,.13,.07],[.27,.21,.105],n),.75+.3*draw(u*.23,3));
  if(k===FILM) return mix(p.seed<.45?[.022+.05*n,.023+.05*n,.025+.05*n]:
    mul([.34,.36,.35],.8+.3*n),[.07,.15,.035],.22);
  if(k===PAN) {
    if(i<3 || i>5) return [.19,.165,.125];
    const bed=u>.7*p.l?[.045,.046,.050]:mix([.105,.090,.068],[.165,.145,.112],n);
    return making(day) && u>.7*p.l?mix(bed,[.6,.61,.62],n*.7):bed;
  }
  if(k===STORE) return end || i<2 || i>6?mul([.105,.078,.056],.7+.6*n):
    mul(p.seed<.5?[.155,.125,.100]:[.27,.29,.30],.82+.25*n);
  throw Error('Unknown field section');
}

// Regular hoops, shed walls and bales use the complete source strip.
// Subdivide a low row where it has to follow the terrain. Collinear
// points and the browser's collapsed end caps need no triangles here.
function profile(p,day) {
  if(p.kind===HEDGE) {
    const n=Math.max(1,Math.round(p.l/PLANTING[p.count][1]));
    const bare=Math.max(leaves(day),blossom(day))<.45;
    return {p,n,bare,vertices:bare?n*9:5*(2*n+1)};
  }
  if(p.kind===RACK) {
    const n=Math.max(1,Math.floor(p.l/POST)),load=p.count%BARE;
    const filled=p.lead?p.count<BARE:hung(day);
    return {p,n,load,filled,vertices:4*(n+UNITS[load].bars.length*(filled?2:1))};
  }
  if(p.kind===NET || p.kind===ROOF) {
    // Keep the source profile but leave both ends open above the aisles.
    const n=Math.ceil(p.l/6);
    return {p,n,section:all,open:true,vertices:(n+1)*(all.length+8)};
  }
  const section=p.kind===SHADE?[0,8]:p.kind===FILM || p.kind===DIKE?[0,2,4,6,8]:all;
  const n=section!==all?Math.ceil(p.l/12):p.kind===PAN?4:1;
  return {p,n,section,vertices:section.length*(n+1+(section===all?2:0))};
}

// A single drawing section, bounded even in dense uninterrupted farm belts.
// Retain entire rows at evenly spaced positions when exceeding the budget.
export const farmLimit=24576;
export function farmGeometry(pieces,{tx,tz,heightAt},day) {
  if(!pieces.length) return [];
  const rows=pieces.map(p=>profile(p,day));
  const total=rows.reduce((s,r)=>s+r.vertices,0);
  const cap=Math.min(total,farmLimit),part=siteStreams(cap,2*cap);
  const ox=tx*1000,oz=tz*1000;
  let v=0,t=0,target=0;
  function tri(a,b,c) {
    part.idx[t++]=a;part.idx[t++]=b;part.idx[t++]=c;
  }
  const roofs=new Set();
  for(const {p,n,section,vertices,bare,filled,load,open} of rows) {
    target+=vertices*cap/total;
    if(v+vertices>cap || v+vertices*.5>target || p.lead && !roofs.has(p.lead)) continue;
    if(open) roofs.add(p);
    const base=v,k=p.kind,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    // Use existing material slots for textile shade and a painted metal
    // roof. Higher site codes are already reserved by the rail layer.
    const finish=k===NET?SHADE:k===ROOF?STORE:k;
    const glow=k===SPAN?.8*p.lit:k===TUNNEL && draw(Math.floor(p.seed*97),3)>=.45?p.lit:0;
    const flexible=k===DIKE || k===FILM || k===SHADE || k===HEDGE || k===RACK && !p.lead;
    const across=flexible && k!==HEDGE && k!==RACK || k===PAN;
    function vertex(u,a,h,color,nx,ny,nz,end=false) {
      const d=u-p.l*.5,x=p.x+c*d+s*a,z=p.z-s*d+c*a;
      const y=flexible?heightAt(x,z):p.y+p.rise*d/p.l;
      const inv=1/Math.hypot(nx,ny,nz);
      part.pos[3*v]=x-ox; part.pos[3*v+1]=y+h; part.pos[3*v+2]=z-oz;
      part.norm[3*v]=(c*nx+s*nz)*inv;part.norm[3*v+1]=ny*inv;part.norm[3*v+2]=(c*nz-s*nx)*inv;
      part.col[3*v]=color[0];part.col[3*v+1]=color[1];part.col[3*v+2]=color[2];
      part.uv[2*v]=end?-100+a:u;part.uv[2*v+1]=across?a:h;
      part.finish[2*v]=15+finish;part.finish[2*v+1]=glow*(.35+.4*smooth(2.4,.6,h));
      v++;
    }
    function join(width) {
      const o=v-2*width;
      for(let j=o;j<o+width-1;j++) {
        tri(j,j+1,j+width);tri(j+1,j+width+1,j+width);
      }
    }
    function slat(a,b,y,h,col,offset=0) {
      const o=v;
      for(const [u,d] of [[a,y],[b,y],[b,h],[a,h]]) vertex(u,offset,d,col,0,0,1);
      tri(o,o+1,o+2);tri(o,o+2,o+3);
    }
    if(k===RACK) {
      const {bars,size}=UNITS[load];
      const colour=load===GREENS?[.165,.173,.059]:load===PERSIMMON?
        mix([.80,.24,.025],[.42,.105,.016],dried(day)):load?[.17,.17,.15]:[.315,.272,.20];
      for(let j=0;j<n;j++) slat((j+.5)*POST-.08,(j+.5)*POST+.08,0,p.h,poles);
      for(const y of bars) {
        slat(0,p.l,y-.06,y+.06,poles);
        if(filled) slat(0,p.l,y-size,y-.06,colour);
      }
    } else if(k===HEDGE && bare) {
      // Winter pruning leaves a visible trunk and two forked limbs.
      for(let j=0;j<n;j++) {
        const x=(j+.5)*p.l/n,h=p.h*(.87+.12*draw(j,p.seed*13));
        for(const q of [-1,0,1]) {
          const o=v,y=q?h*.36:0;
          vertex(x-.075,0,y,wood,0,1,0);vertex(x+.075,0,y,wood,0,1,0);
          vertex(x+q*.36*p.l/n,q*.17,h*(q?.82:1),wood,0,1,0);
          tri(o,o+1,o+2);
        }
      }
    } else if(k===HEDGE) {
      const blooming=blossom(day),mature=ripe(day,p.count);
      for(let j=0;j<=2*n;j++) {
        const u=p.l*j/(2*n),r=draw(j,p.seed*13),h=p.h*((j%2?.9:.65)+.13*r);
        const w=p.w*(j%2?.48:.33);
        for(let i=-2;i<=2;i++) {
          const a=Math.sign(i)*w*(Math.abs(i)===1?1:.34),f=draw(i+5,j+p.seed);
          let color=mix([.03,.07,.015],[.11,.19,.04],f);
          if(f>.42) color=mix(color,[.75,.62,.60],blooming);
          if(f>.93 && mature) color=fruit[p.count];
          const low=Math.abs(i)===2;
          vertex(u,a,low?.06:i?h*.73:h,low?wood:color,0,low?.25:1,i);
        }
        if(j) join(5);
      }
    } else {
      const shape=SECTIONS[k];
      function cut(u,end=0) {
        for(const i of section) {
          const [a,h]=shape[i],across=a*p.w,y=h*p.h;
          const left=shape[Math.max(0,i-1)],right=shape[Math.min(8,i+1)];
          const dy=(right[0]-left[0])*p.w+1e-4,dz=(left[1]-right[1])*p.h;
          vertex(u,across,y,paint(p,day,across,y,i,end,u),end,end?0:dy,end?0:dz,!!end);
        }
      }
      for(let j=0;j<=n;j++) {
        cut(p.l*j/n);
        if(j) join(section.length);
      }
      if(open) {
        for(let j=0;j<=n;j++) for(const side of [-1,1]) {
          const u=.08+j*(p.l-.16)/n;
          slat(u-.08,u+.08,0,p.h*shape[0][1],poles,side*(p.w*.5-.08));
        }
      } else if(section===all) {
        const ends=v-18;
        cut(0,-1);cut(p.l,1);
        for(let j=48;j<I.length;j+=3) {
          // The bale wraps around to the same vertex at the ground.
          if(k===BALE && (I[j+1]%9===8 || I[j+2]%9===8)) continue;
          tri(ends+I[j],ends+I[j+1],ends+I[j+2]);
        }
      }
    }
    if(v-base!==vertices) throw Error('Inconsistent farm row');
  }
  if(!v) return [];
  for(const key of ['pos','col','norm']) part[key]=part[key].subarray(0,3*v);
  for(const key of ['uv','finish']) part[key]=part[key].subarray(0,2*v);
  part.idx=part.idx.subarray(0,t);
  return [{key:'farmland',part}];
}

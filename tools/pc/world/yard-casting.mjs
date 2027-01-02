// Read the joined frusta and four raised bosses of the original temple
// bell. A different sculpt keeps its own finish. No world coordinates,
// second pivot, new collision or new source of ringing state.
import { Vector3 } from 'three';

const tau=Math.PI*2;
const sides=12, stride=sides+1, span=sides*6;
const sin=Math.sin,cos=Math.cos;
const close=(a,b,limit=.0015)=>Math.abs(a-b)<limit;
const point=(p,i)=>new Vector3().fromArray(p.getElement(i,[]));

function profile(p,indices,k) {
  // CylinderGeometry in yard-tools.js. Check topology before reading
  // positions so a neighbouring stone lantern cannot acquire a bell.
  const base=indices[k];
  if (k+9*span>indices.length || indices[k+1]!==base+stride ||
      base+18*stride>p.getCount()) return;
  let centre;
  const rings=[];
  for (let i=0;i<9;i++) {
    const j=base+2*i*stride;
    for (let s=0;s<sides;s++) {
      const u=k+i*span+s*6;
      for (const [l,step] of [0,stride,1,stride,stride+1,1].entries())
        if (indices[u+l]!==j+s+step) return;
    }
    for (const start of [j+stride,j]) {
      const a=point(p,start),b=point(p,start+sides/2);
      const o=a.clone().lerp(b,.5),r=a.distanceTo(b)/2;
      if (!(r>.065 && r<1.4)) return;
      if (!centre) centre=o;
      for (let s=0;s<=sides;s++) {
        const v=point(p,start+s);
        if (!close(v.x,centre.x+r*sin(s*tau/sides)) ||
            !close(v.z,centre.z+r*cos(s*tau/sides)) || !close(v.y,o.y)) return;
      }
      const last=rings.at(-1);
      if (start!==j && last) {
        if (!close(last.r,r) || !close(last.y,o.y)) return;
      } else {
        if (last && o.y-last.y<.025) return;
        rings.push({r,y:o.y});
      }
    }
  }
  const h=rings.at(-1).y-centre.y;
  if (!(h>1.5 && h<2.6 && rings[0].r>.33*h && rings[0].r<.52*h &&
      rings.at(-1).r<h*.09 && rings[5].r>rings[6].r)) return;
  return {centre,rings,h};
}

function bosses(prim,body) {
  const p=prim.getAttribute('POSITION'),n=prim.getAttribute('NORMAL');
  const {centre,h}=body, list=[];
  if (!n) return;
  for (let i=0;i+39<p.getCount();i++) {
    // SphereGeometry(7,4) duplicates both poles. Use the real poles
    // rather than the bounds of an odd number of longitude segments.
    if (n.getElement(i,[])[1]<.999 || n.getElement(i+32,[])[1]>-.999) continue;
    const high=point(p,i),low=point(p,i+32),c=high.clone().lerp(low,.5);
    const r=(high.y-low.y)/2,d=Math.hypot(c.x-centre.x,c.z-centre.z);
    if (!(r>.045*h && r<.075*h && d>h*.34 && d<h*.5 &&
        c.y>centre.y+h*.26 && c.y<centre.y+h*.35)) continue;
    let fit=true;
    for (let j=i;j<i+40;j++) {
      const off=point(p,j).sub(c).addScaledVector(point(n,j),-r);
      if (off.length()>.0015) {fit=false;break;}
    }
    if (!fit) continue;
    list.push({r,d,y:c.y,a:Math.atan2(centre.z-c.z,c.x-centre.x)});
    i+=39;
  }
  if (list.length!==4) return;
  list.sort((a,b)=>a.a-b.a);
  const first=list[0];
  if (list.every(({r,d,y,a},i)=>close(r,first.r)&&close(d,first.d)&&
      close(y,first.y)&&close(a,first.a+i*tau/4))) return list;
}

export function measureBell(prim) {
  const p=prim.getAttribute('POSITION'),indices=prim.getIndices()?.getArray();
  if (!indices || !p) return;
  let result;
  for (let k=0;k<indices.length;k+=3) {
    const fit=profile(p,indices,k);
    if (!fit) continue;
    const studs=bosses(prim,fit);
    if (!studs || result) return;
    const {rings,h}=fit;
    const band=rings[5].y-rings[4].y;
    const {r,d,y}=studs[0];
    if (!(band>h*.2 && band<h*.27 && y-1.54*r>rings[3].y &&
        y+1.54*r<rings[4].y && rings[6].y>rings[5].y+.28*band &&
        Math.abs(d-rings[4].r)<.19*r)) return;
    result={...fit,studs};
  }
  return result;
}

// Small foundry marks sit on top of the measured section. Dimensions
// below are fractions of a span or of a boss, never map positions.
// These are decorative interpretations, not surveyed inscriptions.
const field='#776e51', lip='#967849', worn='#b29a62', dark='#474333',
  patina='#456152', shade='#343d34';

function shell(fit,cast) {
  const {centre,rings}=fit;
  function radius(y) {
    const i=rings.findIndex(row=>row.y>=y);
    if (i<0) return rings.at(-1).r;
    if (!i) return rings[0].r;
    const a=rings[i-1],b=rings[i];
    return a.r+(b.r-a.r)*((y-a.y)/(b.y-a.y));
  }
  const count=192;
  let before;
  function row(i,t,depth,colour,lobes=0,relief=0) {
    const a=rings[i],b=rings[i+1],y=a.y+(b.y-a.y)*t;
    const r=radius(y)+depth;
    const strip=Array.from({length:count},(_,j)=>{
      const angle=j*tau/count,swell=.5+.5*cos(angle*lobes);
      const width=r+relief*swell;
      const pt=new Vector3(centre.x+width*cos(angle),y,centre.z-width*sin(angle));
      return cast.vertex(pt,colour,.96+.035*cos(angle*7+t)+.022*sin(angle*17-t)+swell*relief*9);
    });
    if (before) cast.join(before,strip,false,true);
    before=strip;
  }
  // Start inside the open mouth. The bottom edge rolls back into a
  // dark throat. Preserve the original cap at the shoulder.
  for (const i of [7,6,5,4,3,2,1]) row(i,0,-.087,shade);
  row(0,.19,-.09,dark);
  row(0,.04,-.078,patina);
  row(0,-.03,-.057,lip);
  row(0,-.045,-.012,field);
  row(0,-.015,.004,worn);
  row(0,.085,.011,lip);
  row(0,.3,.009,field);
  row(0,.6,.006,patina);
  row(0,.78,.016,worn);
  row(0,.92,.016,lip);
  row(1,0,.007,dark);
  for (const [t,d,c] of [[.06,.005,field],[.14,.009,lip],[.34,.006,patina],
       [.52,.005,dark],[.76,.006,field],[.88,.006,lip],[.93,.005,patina],[1,.005,dark]])
    row(1,t,d,c,32,t>.1 && t<.87?.014:0);
  row(2,.16,.011,lip);
  row(2,.33,.011,worn);
  row(2,.54,.005,patina);
  row(2,.84,.011,lip);
  row(3,0,.008,worn);
  row(3,.024,.005,dark);
  row(3,.08,.005,field);
  row(4,0,.005,field);
  row(4,.72,.005,field);
  row(5,0,.005,field);
  row(5,.62,.005,field);
  row(5,.7,.006,patina);
  row(5,.73,.013,lip);
  row(5,.76,.011,worn);
  row(5,.8,.006,dark);
  row(5,.95,.005,field,24,.009);
  row(6,0,.005,dark);
  row(6,.26,.016,lip);
  row(6,.45,.016,worn);
  row(6,.68,.007,patina);
  row(7,0,.009,field);
  row(7,.27,.011,lip,24,.008);
  row(7,.75,.01,field,24,.012);
  row(8,0,.009,dark);
  row(8,.64,.012,lip);
  row(8,.86,.017,worn);
  row(8,1,.009,dark);
  row(8,1.03,-.06,shade);
  return radius;
}

function decorate(fit,cast,radius) {
  const {centre,rings,studs}=fit;
  // Sweep inward in the tangent plane. Wrap the ornament back around
  // the bell so the rim never floats above its tapered wall.
  function stamp(a,y,scale,count,profile,boss=0,square=false) {
    const side=new Vector3(-sin(a),0,-cos(a)), axis=new Vector3(cos(a),0,-sin(a));
    function place(u,v,d,cap) {
      const r=radius(y+v);
      // Enclose the inscribed seven-sided sphere with spare wall
      // thickness even at the transition from border to central dome.
      const q=(1.024*scale)**2-u*u-v*v;
      const limit=boss && q>0 ? boss+Math.sqrt(q) : 0;
      const x=Math.max(limit,cap ? boss+d : Math.sqrt(r*r-u*u)+d);
      return centre.clone().setY(y+v).addScaledVector(axis,x).addScaledVector(side,u);
    }
    let prior;
    for (const [size,z,colour,wave=0,tips=0,cap=false] of profile) {
      if (!size) {
        cast.seal(prior,cast.vertex(place(0,0,z*scale,cap),colour),false);
        break;
      }
      const ids=Array.from({length:count},(_,i)=>{
        const phi=i*tau/count,c=cos(phi),s=sin(phi);
        const bud=.5+.5*cos(phi*8);
        const arc=scale*size*(1+wave*bud)/(square?(c**10+s**10)**.1:1);
        return cast.vertex(place(arc*c,arc*s,(z+tips*bud)*scale,cap),colour);
      });
      if (prior) cast.join(prior,ids,false,true);
      prior=ids;
    }
  }
  const belt=rings[5].y-rings[4].y;
  const level=rings[4].y+belt*.68;
  for (const {r,d,a,y} of studs) {
    // The centre covers the actual contact boss. Eight raised
    // petals catch the light between the two concentric border beads.
    stamp(a,y,r,96,[
      [1.53,.02,dark],[1.49,.12,lip],[1.45,.17,worn],[1.4,.15,lip],
      [1.38,.095,patina],[1.34,.091,dark],[1.26,.16,lip,.037],
      [1.08,.15,field,.147,.15],[.97,.21,worn,.18,.14],
      [.92,.23,lip,.13,.05],[.91,.48,patina,0,0,true],
      [.83,.67,lip,0,0,true],[.76,.726,worn,0,0,true],
      [.71,.76,dark,0,0,true],[.64,.822,lip,0,0,true],
      [.45,.952,worn,0,0,true],[.32,1.006,lip,0,0,true],
      [.16,1.034,worn,0,0,true],[0,1.043,worn,0,0,true]
    ],d);
    // Each panel holds three rows of three smaller bosses.
    stamp(a,level,belt*.451,80,[
      [1,.013,patina],[.985,.063,lip],[.963,.081,worn],[.94,.079,lip],
      [.92,.052,dark],[.89,.05,patina],[.87,.075,lip],
      [.85,.074,worn],[.83,.034,dark],[.81,.014,patina]
    ],0,true);
    for (let u=-1;u<=1;u++) for (let v=-1;v<=1;v++) {
      const h=level+v*belt*.234;
      stamp(a+u*.234*belt/radius(h),h,belt*.097,40,[
        [1,.045,dark],[.94,.154,patina],[.81,.19,lip,.09,.09],
        [.63,.185,field,.14,.16],[.57,.22,dark],
        [.52,.34,lip],[.44,.52,worn],[.3,.63,lip],[.14,.71,worn],[0,.74,worn]
      ]);
    }
  }
}

export function casting(node,cast) {
  const fit=measureBell(node.getMesh().listPrimitives()[0]);
  if (!fit) return 0;
  decorate(fit,cast,shell(fit,cast));
  return fit.studs.length;
}

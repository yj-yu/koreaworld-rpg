// Pairs of escalators on every flight between the street and the hall. One
// belt always runs into the station and the other always runs out of it.
// The steps are drawn with the passage around them: each vertex knows the
// way to the next step, and one shared phase moves them all.
import { measure, shift } from './metro-rail.js';

const {cos,ceil,floor,hypot,max,min,sign}=Math;
// Lanes keep to the right, as on the stairs of most Seoul stations.
export const LANE=.87, TREAD=.41;
// A real step is 0.4 m deep. The belt speed is a convenience of the game:
// real ones run at about 0.5 m/s.
export const PITCH=.4, SPEED=2.7;
// Farthest level run between two flights that one belt still crosses.
const LEVEL=2;
const SINK=.006;
export const phase={value:0};
export function turnBelts(dt) {
  phase.value=(phase.value+dt*SPEED/PITCH)%1;
}

// Join the flights of a route into belts. A belt runs on over the landings
// between two flights as one even slope. Only the first flight from the
// street keeps its own, which the canopy and the opening in the pavement
// share. Every sample of a belt carries it, so a part cut from the route
// still knows it. A slope that would meet something keeps its landings.
// Returns the measured route.
export function fitBelts(points,blocked=()=>false) {
  const out=[points[0]], belts=[];
  for(let i=1;i<points.length;i++) {
    if(!points[i].step) { out.push(points[i]); continue; }
    const a=points[i-1], way=sign(points[i].y-a.y);
    let last=i, first=0, gap=0;
    for(let j=i+1;j<points.length;j++) {
      const p=points[j],q=points[j-1];
      if(cos(p.yaw-a.yaw)<.9999) break;
      if(p.step) {
        if(sign(p.y-q.y)!==way) break;
        last=j; gap=0;
      } else {
        first ||= j-1;
        gap+=hypot(p.x-q.x,p.z-q.z);
        if(gap>LEVEL) break;
      }
    }
    // Samples no farther apart than a tread, also across the landings.
    const run=[a];
    for(let j=i;j<=last;j++) {
      const q=points[j-1],p=points[j], n=ceil(hypot(p.x-q.x,p.z-q.z)/.32);
      for(let k=1;k<n;k++) run.push({...p,x:q.x+(p.x-q.x)*k/n,z:q.z+(p.z-q.z)*k/n});
      run.push(p);
    }
    const at=p=>hypot(p.x-a.x,p.z-a.z);
    const start=i===1 && first && first<last?points[first]:a, end=points[last];
    const even=run.map(p=>{
      const u=(at(p)-at(start))/(at(end)-at(start));
      return u>0?start.y+(end.y-start.y)*min(1,u):p.y;
    });
    const straight=!run.some((p,k)=>blocked({...p,y:even[k]}) && !blocked(p));
    run.forEach((p,k)=>{
      if(straight) p.y=even[k];
      if(k) p.step=true;
    });
    belts.push({way,base:a,run});
    out.push(...run.slice(1));
    i=last;
  }
  const route=measure(out);
  route.belts=belts.map(({way,base,run})=>{
    const belt={from:base.d,to:run.at(-1).d,way,base};
    belt.runs=run.map(p=>hypot(p.x-base.x,p.z-base.z));
    belt.ys=run.map(p=>p.y); belt.ds=run.map(p=>p.d);
    belt.length=belt.runs.at(-1);
    run.forEach((p,k)=>{if(k) {p.belt=belt; p.run=belt.runs[k];}});
    return belt;
  });
  return route;
}

function along(from,to,v) {
  if(v<=from[0]) return to[0];
  for(let i=1;i<from.length;i++) if(v<=from[i])
    return to[i-1]+(to[i]-to[i-1])*(v-from[i-1])/((from[i]-from[i-1]) || 1);
  return to.at(-1);
}
const heightAt=(belt,s)=>along(belt.runs,belt.ys,s);
// A tread is level with the lower end of the slope beneath it.
const treadAt=(belt,s)=>min(heightAt(belt,s),heightAt(belt,s+PITCH));

// Height of the step under someone at d, against the straight slope.
export function stepUnder(belt,d,lane) {
  const s=along(belt.ds,belt.runs,d), u=phase.value;
  const k=floor(s/PITCH-lane*u);
  const a=treadAt(belt,k*PITCH), b=treadAt(belt,(k+lane)*PITCH);
  return a+(b-a)*u-heightAt(belt,s);
}

export const beltAt=(route,d)=>route.belts?.find(b=>d>b.from && d<b.to);
// The belt a walker is about to step on.
export const beltAhead=(route,d,way,reach)=>route.belts?.find(b=>{
  const gap=way>0?b.from-d:d-b.to;
  return gap>=0 && gap<reach;
});

// Distance along the route that the belt covers in dt. Steps keep their
// horizontal speed, so the walk along a slope is a little longer.
export function carry(belt,d,lane,dt) {
  const i=max(1,belt.ds.findIndex(v=>v>d));
  return lane*SPEED*dt*(belt.ds[i]-belt.ds[i-1])/((belt.runs[i]-belt.runs[i-1]) || 1);
}

// Fixed parts across both belts: [x, y, x, y, colour] between which the
// passage draws a strip. One solid newel stands between the belts.
export const balustrade=[];
for(const s of [-1,1]) {
  const inner=.46, outer=1.28;
  for(const [edge,out] of [[inner,-1],[outer,1]]) {
    const at=d=>s*(edge+out*d);
    balustrade.push([at(0),-.26,at(0),.07,0x59656d],[at(0),.07,at(.02),.075,0xe9bd3a],
      [at(.02),.075,at(.11),.075,0xaeb8bd],[at(.11),.075,at(.11),.115,0xf4ffff],
      [at(.11),.115,at(.11),.86,0xb7c1c5],[at(.07),.86,at(.07),.93,0x15191c],
      [at(.07),.93,at(.16),.93,0x262c30],[at(.16),.93,at(.16),.84,0x15191c]);
  }
  balustrade.push([s*1.44,.84,s*1.74,.84,0x8f9aa0]);
}
balustrade.push([-.30,.84,.30,.84,0x8f9aa0]);

// Moving steps between two positions on the belt. emit() receives four
// corners with the offset to the next step, their colour and the lane edge.
export function beltSteps(belt,lo,hi,emit) {
  const n=ceil(belt.length/PITCH-1e-6);
  const levels=Array.from({length:n+6},(_,i)=>treadAt(belt,(i-3)*PITCH)-SINK);
  for(const lane of [1,-1]) {
    const x=-lane*LANE;
    const corner=(k,edge,u,drop=0,inset=0)=>{
      const place=k=>{
        const s=max(0,min(belt.length,(k+edge)*PITCH+inset));
        const p=shift(belt.base,u,s);
        p.y=levels[k+3]+drop;
        return p;
      };
      const p=place(k),q=place(k+lane);
      p.glide=[q.x-p.x,q.y-p.y,q.z-p.z];
      p.u=u-x;
      return p;
    };
    const start=lane>0?-1:0;
    for(let k=start;k<=n+start;k++) {
      const middle=max(0,min(belt.length-1e-4,(k+.5)*PITCH));
      if(middle<lo || middle>=hi) continue;
      const l=x-TREAD-.05,r=x+TREAD+.05;
      emit([corner(k,0,l),corner(k,0,r),corner(k,1,r),corner(k,1,l)],k%2?0x7d878d:0x747e84,true);
      // The riser joins this step to the next one, which moves on its own.
      emit([corner(k,1,l),corner(k,1,r),corner(k+1,0,r),corner(k+1,0,l)],0x333b41);
      // Yellow lines along the front of the step and both of its sides.
      const line=(edge,from,to,end,a,b)=>emit([corner(k,edge,a,.003,from),corner(k,edge,b,.003,from),
        corner(k,end,b,.003,to),corner(k,end,a,.003,to)],0xf0bd32,true);
      if(belt.way<0) line(1,-.035,0,1,l,r);
      else line(0,0,.035,0,l,r);
      line(0,0,0,1,x-TREAD,x-TREAD+.03);
      line(0,0,0,1,x+TREAD-.03,x+TREAD);
    }
  }
}

// The steps of the first belt below a street entrance, for the lit scene
// that is seen through the opening in the pavement.
export function stepGeometry(T,belt) {
  const position=[],normal=[],uv=[],colour=[],glide=[],c=new T.Color();
  beltSteps(belt,0,Infinity,([a,b,d,e],hex,up)=>{
    c.setHex(hex);
    for(const p of [a,d,b,a,e,d]) {
      position.push(p.x,p.y,p.z);
      normal.push(0,up?1:0,up?0:belt.way<0?1:-1);
      uv.push(0,0);
      colour.push(c.r,c.g,c.b);
      glide.push(...p.glide);
    }
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
  return {geometry:g,glide};
}

// Move the vertices that carry an offset. Everything else stays put.
export function glideShader(shader) {
  shader.uniforms.beltPhase=phase;
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
    attribute vec3 glide;
    uniform float beltPhase;`).replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed+=glide*beltPhase;`);
}

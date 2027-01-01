// Small patches among the terrain trees. Heights, water and past fields
// all come from the active world. No additional land-cover download.
import { brush, random, reeds, sedge } from './paint.js';
const { abs, hypot, sin, cos, floor, PI, imul }=Math;
const tau=2*PI;
const size=96;
const seasonColors={
  autumn:[0xffd49e,0xffe4b8,0xf1d1a2],
  bare:  [0xf5dac0,0xfce8c8,0xe4d6ca],
  spring:[0xc9e195,0xe2f4b9,0xc3ce91],
  summer:[0x92d77d,0xc1df93,0xa3be89]
};

export function vegetation(g,x,y,z,rng,season,water,scale=1,kind) {
  const r=rng(),a=PI*rng(),tex=kind || (water || r<.22 ? reeds : r<.58 ? sedge : brush);
  const h=scale*(tex===sedge ? .93 : 1.72)*(.58+.6*rng());
  const w=h*(tex===sedge ? 1.16 : .78);
  const colors=seasonColors[season] || seasonColors.summer;
  const col=colors[tex===sedge?0:tex===reeds?1:2];
  for(let i=0;i<2;i++) {
    const t=a+i*PI/2;
    g.quad(x,y-.08,z,cos(t),sin(t),w,h,col,tex);
  }
}

function outcrop(g,x,y,z,rng,snow) {
  const a=rng()*tau,w=.31+rng()*.87,d=w*(.45+rng()*.34),h=w*(.22+rng()*.52);
  const point=(t,r,Y)=>[x+cos(t)*r*w,Y,z+sin(t)*r*d];
  const pts=[],top=[];
  for(let j=0;j<6;j++){
    const t=a+tau*j/6,r=.8+.32*rng();
    pts.push(point(t,r,y-.38));
    top.push(point(t+.14,r*.75,y+h*(.62+.38*rng())));
  }
  const foot=[0x756d5e,0x777568,0x6e655a][floor(rng()*3)];
  for(let i=0;i<6;i++) {
    const k=(i+1)%6;
    g.face(pts[k],pts[i],top[i],top[k],foot);
  }
  const color=snow ? 0xc5c6bd : 0x948a75;
  g.face(top[3],top[2],top[1],top[0],color);
  g.face(top[0],top[5],top[4],top[3],color);
}

// Fixed cells, with smaller draw distance and fewer blades at low detail.
// Unlike the line itself these cover the open area between both approaches.
export function meadows(visible,x,z,low) {
  if(abs(visible.distance)>2180) return;
  const radius=low?104:170;
  for(let i=floor((x-radius)/size);i<=floor((x+radius)/size);i++)
    for(let j=floor((z-radius)/size);j<=floor((z+radius)/size);j++) {
      const cx=size*(i+.5),cz=size*(j+.5),dist=hypot(cx-x,cz-z);
      if(dist<radius) visible.runs.push({
        cx,cz,dist,key:'grass/'+i+'/'+j,seed:imul(i,791939)^imul(j,749167)
      });
    }
}

export function meadow(env,owner,season,run,low,g,clearance) {
  const rng=random(run.seed),{cx,cz}=run;
  const {heightAt,coverAt}=env;
  // Use the same anchor and shape across quality changes.
  for(let j=0;j<(low?5:9);j++) {
    const x=cx+(rng()-.5)*79,z=cz+(rng()-.5)*79;
    const r=random(imul(run.seed,379)+imul(j,17551));
    const soil=coverAt(x,z);
    if(![1,2,10,11,12].includes(soil) || !clearance(env,owner,x,z,1))continue;
    const y=heightAt(x,z);
    const wet=soil===10 || coverAt(x+8,z)===3 || coverAt(x,z-8)===3;
    const slope=hypot(heightAt(x+3,z)-heightAt(x-3,z),heightAt(x,z+3)-heightAt(x,z-3))/6;
    const crag=!wet && (slope>.23 || soil===12 || y>180 && r()<.49);
    const kind=wet?reeds:crag?brush:soil===11 || r()<.46?sedge:r()<.5?brush:reeds;
    const count=(low?6:14)+(wet?10:0);
    const ang=r()*PI,u=cos(ang),v=sin(ang);
    for(let k=0;k<count;k++) {
      const t=(r()+r()-1)*8,p=(r()+r()-1)*(wet?4:2.8);
      const a=x+t*u-p*v,b=z+v*t+p*u;
      if(coverAt(a,b)!==soil || !clearance(env,owner,a,b,.6)) continue;
      const gy=heightAt(a,b);
      if(crag && k%3===0) outcrop(g,a,gy,b,r,season==='bare' && y>310 && r()<.35);
      else vegetation(g,a,gy,b,r,season,wet,(.68+r()*.46)*(crag ? .66 : 1),k%4?kind:sedge);
    }
  }
}

// Inner court at Brighten Square. The paving in the game is one surface
// at 22.1 m. The garden shapes and planting are estimated from the aerial
// photo and the courtyard views in the developer's history book, pp. 34, 49
// (PDF pages). All positions are relative to the officetel anchor.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';

const {sin,cos,PI}=Math;
const stone=0xc6c3b8,trim=0xebe7d9,bark=0x55493c;
const vertex=([x,z],y)=>[x,y,z];
const ring=(count,fn)=>Array.from({length:count},(_,i)=>fn(2*PI*i/count));
const circle=(x,z,r)=>ring(7,t=>[x+r*cos(t),z+r*sin(t)]);

export function brightenSquare(kit,site,coll) {
  const {face,roof,uv}=kit;
  const c=cos(site.ry),s=sin(site.ry);
  const datum=site.ground(site.x,site.z);
  const g=(u,v)=>site.ground(site.x+u*c+v*s,site.z+v*c-u*s)-datum;
  const fixed=p=>p.map(v=>+v.toFixed(3));
  const collision=(p,y,h)=>coll.push({pts:p.map(fixed),low:+y.toFixed(3),h:+h.toFixed(3),lift:false});
  const band=(p,y,q,h,tint)=>{
    for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length;
      face([vertex(p[i],y),vertex(q[i],h),vertex(q[j],h),vertex(p[j],y)],tint);
    }
  };
  // Irregular overlapping crowns, with shared normals and a darker
  // shaded underside. Reuse ring vertices in the compact base model.
  function leaves(u,v,y,r,seed){
    const shrubs=r<1.3,n=shrubs?7:10,rows=shrubs?2:3;
    const greens=[0x29472a,0x36532b,0x456432,0x55793b,0x709244,0x95a84f,0xb3b661];
    const rise=r*(shrubs?.63:.78);
    const tint=(x,h,z)=>{
      const t=(h-y)/rise;
      const variation=sin(11*x+3*z+5*h+seed);
      const k=Math.max(0,Math.min(6,Math.round(2.58+t*1.95+variation*1.57+.52*cos(seed))));
      const normal=new Vector3((x-u)/r,t+.23,(z-v)/r).normalize();
      return {color:greens[k],normal};
    };
    const outlines=Array.from({length:rows},(_,j)=>ring(n,a=>{
      const t=(j+1)/(rows+1),p=a+seed+j*.36;
      const w=r*sin(t*PI)*(1+.23*sin(17*p+19*seed)+.1*cos(8*p));
      return [u+w*cos(p),y+rise*(t*2-1+.15*sin(13*p)),v+w*sin(p)];
    }));
    const tip=[u+.05,y+rise,v-.11],lo=[u,y-rise,v];
    for(let i=0;i<n;i++){
      const k=(i+1)%n;
      face([outlines[0][i],outlines[0][k],lo],tint);
      for(let j=1;j<rows;j++)face([outlines[j-1][i],outlines[j][i],outlines[j][k],outlines[j-1][k]],tint);
      face([outlines.at(-1)[i],tip,outlines.at(-1)[k]],tint);
    }
  }
  function tree(u,v,y,i){
    const h=3.81+.84*sin(i+4);
    const trunk=circle(u,v,.14),joint=circle(u+.07,v,.108);
    band(trunk,y,joint,y+h,bark);
    collision(trunk,y,y+h);
    for(let k=0;k<3;k++){
      const t=k*2*PI/3+i,x=u+cos(t)*1.21,z=v+sin(t)*1.25;
      const H=y+h+.47+.53*sin(i+k*6.77);
      band(circle(u,v,.082),y+h*.52,circle(x,z,.061),H,bark);
      leaves(x,z,H,1.65+.23*cos(k+i),i+k);
    }
    leaves(u,v,y+h+1.52,1.79,i+6);
  }

  // Leave the three direct approaches open. The low pool is a decorative
  // reflecting surface. Its ledge follows the same contour as its collider.
  const beds=[
    [-6.4,43.6,3.6,5.48,.23], [0,58.7,5.41,3.23,.34],
    [18.73,38.37,4.16,2.99,-.13], [27.48,55.4,3.53,5.3,-.5],
    [11.62,49.86,3.5,3.42,.82],
  ];
  for(const [i,[x,z,w,d,turn]] of beds.entries()){
    const pool=i===4;
    const outline=(pad)=>ring(22,t=>{
      const r=1+.16*cos(t*3+i*.6)+.08*sin(2*t);
      const a=(w+pad)*r*cos(t),b=(d+pad)*r*sin(t);
      return [x+cos(turn)*a-sin(turn)*b,z+sin(turn)*a+cos(turn)*b];
    });
    const ground=g(x,z),top=ground+(pool?.18:.57);
    const edge=outline(0),banding=outline(-.065),inside=outline(-.55);
    for(const p of edge)assert.ok(Math.abs(g(...p)-ground)<.09);
    band(edge,ground-.18,edge,top-.17,0x78786d);
    band(edge,top-.17,edge,top-.055,stone);
    band(edge,top-.055,banding,top,trim);
    band(banding,top,inside,top,stone);
    band(inside,top,inside,top-.085,0x666657);
    if(!pool)roof(inside,top-.085,0x464b2e);
    collision(edge,ground-.18,top);
    if(pool){
      const water=([u,v])=>uv('water',.5+(u-x)/8,1,.5+(v-z)/8)[0];
      for(let j=0;j<inside.length;j++){
        const tri=[[x,z],inside[(j+1)%inside.length],inside[j]];
        face(tri.map(p=>vertex(p,top-.072)),tri.map(water));
      }
      continue;
    }
    for(let k=0;k<8;k++){
      const t=k*2*PI/8;
      const l=x+.54*w*cos(t),r=z+.51*d*sin(t);
      leaves(l,r,top+.23,.94+.22*sin(i*7+k),k+i);
    }
    const u=cos(turn)*(w>d?w*.4:0)-sin(turn)*(w>d?0:d*.38);
    const v=sin(turn)*(w>d?w*.4:0)+cos(turn)*(w>d?0:d*.38);
    tree(x+u,z+v,top-.09,i*7);
    tree(x-u,z-v,top-.09,i*7+3);
    for(const j of [1,8,15]){
      const a=edge[j],b=edge[j+1],back=outline(-.08);
      face([vertex(a,top-.25),vertex(a,top-.19),vertex(b,top-.19),vertex(b,top-.25)]
        .map(([u,y,v],k)=>[u+.27*(u-back[j+(k>1)][0]),y,v+.27*(v-back[j+(k>1)][1])]),uv('light'));
    }
  }
}

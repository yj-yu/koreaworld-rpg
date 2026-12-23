// Central group at Buyeo. Mound centres follow OSM outlines in KR
// tiles -7,285 and -6,285, except the last one: satellite imagery shows it
// about 23 m north-west of its mapped outline, at the tip of the clearing.
// Widths and rises are exterior estimates.
import {createHeritageBuilder,exportHeritageGlb,addBox,addQuad,addStrut,
  latLonToXZ,sampleDemPoints} from './heritage-park-kit.mjs';
import {markHeritageGlb} from './heritage-watermark.mjs';

const mounds=[
  [-38,16,10.6,10.1,4.6],[-3,15,9.65,9.5,4.4],[29,8,9.9,9.6,4.1],
  [-37,-11,9.35,9.1,3.7],[-1,-27,10.2,10.4,4.5],[21,-30,9.9,10.2,4.3],
  [1.5,-86,7.6,7.4,2.7]
];
// Edge of the clearing, compared with satellite imagery. Pines stand outside.
const glade=[[-70,40],[-70,-26],[-55,-28.5],[-45,-39.5],[-29,-57.5],[-11,-73.5],[-7,-89.5],
  [2,-97],[10,-95],[14,-83.5],[28,-62.5],[35,-25.5],[46,4],[60,30],[60,40]];
// Place the anchor 8 m down the slope, below all seven crowns.
const offset=8;
const id='buyeo-neungsanri-tombs';
export const neungsanri={
  id,name:'부여 왕릉원 (능산리 고분군)',enName:'Buyeo Royal Tombs (Neungsan-ri)',
  lat:36.2782513,lon:126.9441462,hx:52,hz:88,exR:80,metaR:94,tcR:87,yOff:0,maxSkirtY:-6.2,
  coll:[],
  notes:'Central group at Buyeo Royal Tombs. Seven mapped mounds from OpenStreetMap contributors (ODbL), KR tiles -7,285 and -6,285. Original geometry from scripts/lib/neungsanri.mjs. Sources https://ko.wikipedia.org/wiki/부여_왕릉원 and Wikimedia Commons Tombs in Neungsan-ri, Buyeo, Korea.jpg. The northernmost mound and the forest edge were moved to match satellite imagery. Mound sections, single trees, entrance details and low path lights are estimated. Exterior only.'
};

export async function buildNeungsanriTombs(){
  const [east,south]=latLonToXZ(neungsanri.lat,neungsanri.lon);
  const samples=[];
  for(let z=-110;z<=45;z+=5)for(let x=-60;x<=55;x+=5)samples.push([east+x,south+z-offset]);
  const grid=sampleDemPoints(samples);
  const datum=sampleDemPoints([[east,south]])[0];
  const terrain=(x,z)=>{
    const u=(x+60)/5,v=(z+110)/5,i=Math.floor(u),j=Math.floor(v);
    const row=k=>grid[24*k+i]*(1-u+i)+grid[24*k+i+1]*(u-i);
    return row(j)*(1-v+j)+row(j+1)*(v-j)-datum;
  };
  const b=createHeritageBuilder({matteOpts:{rough:.97,metal:0},emissive:[.86,.57,.24],seed:1477});
  const box=(...a)=>addBox(b,...a);
  const {PI,sin,cos,hypot}=Math;
  const bucket=b.buckets[0];
  // Share vertices, including interpolated surface normals, across courses.
  function vertex(x,y,z,rgb,nx,ny,nz){
    const k=bucket.pos.length/3,n=hypot(nx,ny,nz);
    bucket.pos.push(x,y,z);bucket.norm.push(nx/n,ny/n,nz/n);bucket.color.push(...rgb);
    return k;
  }
  const tri=(...v)=>bucket.idx.push(...v);
  const surface=(x,z)=>terrain(x,z)+.19;
  const turf=(x,z)=>.96+.055*sin(.46*x+.31*z)+.035*cos(.25*z-.34*x);
  const open=(x,z)=>{
    let inside=false;
    for(let i=0,j=glade.length-1;i<glade.length;j=i++){
      const [ax,az]=glade[i],[bx,bz]=glade[j];
      if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
    }
    return inside;
  };
  // Gentle falloff into the live DEM at the edge of the clearing.
  const lawn=[];
  for(let j=0;j<=19;j++){
    const row=[];
    for(let i=0;i<=14;i++){
      const z=-101.75+j*7.25,x=-53+i*7;
      const y=surface(x,z)-(j>=17?.09:0)-(j===0||j===19||i===0||i===14?.49:0)-(open(x,z)?0:.3);
      const c=turf(x,z),floor=open(x,z)?[.232,.237,.075]:[.075,.105,.036];
      row.push(vertex(x,y,z,floor.map(v=>v*c),terrain(x-1,z)-terrain(x+1,z),2,terrain(x,z-1)-terrain(x,z+1)));
      // Leave the forest floor beyond the first row of trees to the live terrain.
      if(i&&j&&[-1,0,1,2].some(p=>[-1,0,1,2].some(q=>open(x-p*7,z-q*7.25)))){
        const a=lawn[j-1];
        tri(a[i-1],row[i-1],row[i],a[i-1],row[i],a[i]);
      }
    }
    lawn.push(row);
  }
  neungsanri.coll.length=0;
  for(const [cx,cz,rx,rz,rise] of mounds){
    const y0=surface(cx,cz),n=24;
    const peak=vertex(cx,y0+rise,cz,[.356,.355,.118],0,1,0);
    let prev;
    for(const r of [.21,.4,.57,.73,.87,.97,1.055]){
      const ring=[];
      for(let k=0;k<n;k++){
        const a=k*2*PI/n,u=cos(a),v=sin(a),x=cx+rx*r*u,z=cz+rz*r*v;
        const slope=surface(x,z)-y0;
        const y=y0+rise*(1-r*r)+slope*r*r;
        const c=turf(x,z)*(1-.39*r*r);
        const dx=2*r*u*(rise-slope)/rx+.5*r*r*(terrain(x-1,z)-terrain(x+1,z));
        const dz=2*r*v*(rise-slope)/rz+.5*r*r*(terrain(x,z-1)-terrain(x,z+1));
        ring.push(vertex(x,y,z,[.341*c,.344*c,.111*c],dx,1,dz));
      }
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        if(prev)tri(prev[i],ring[j],ring[i],prev[i],prev[j],ring[j]);
        else tri(peak,ring[j],ring[i]);
      }
      prev=ring;
    }
    neungsanri.coll.push([cx-rx*.87,cx+rx*.87,cz-rz*.87-offset,cz+rz*.87-offset,y0+rise].map(n=>+n.toFixed(3)));
  }
  // Gravel visitor path across the foot of the slope, with short edging.
  const walk=x=>28.6-x*.071;
  const paving=(x,d,h=0)=>[x,terrain(x,walk(x)+d)+.273+h,walk(x)+d];
  for(let x=-50;x<42;x+=2){
    for(const [a,d,c] of [[-1.74,-1.53,0xb6ac92],[-1.53,1.53,0xd5c5a5],[1.53,1.74,0xb6ac92]])
      addQuad(b,paving(x,a),paving(x,d),paving(x+2,d),paving(x+2,a),c);
    for(const d of [-1.74,1.74])addQuad(b,paving(x,d),paving(x+2,d),paving(x+2,d,-.5),paving(x,d,-.5),0x918268);
  }
  // Low rope fence and recessed amber guides, no lighting on the tombs.
  for(let i=0;i<=23;i++){
    const x=-50+i*4,[,y,z]=paving(x,-2);
    box(x-.064,x+.064,y-.5,y+.72,z-.064,z+.064,0x544330);
    if(i)addStrut(b,paving(x-4,-2,.5),paving(x,-2,.5),.026,0xa89a79);
    if(i%3===1){
      box(x-.095,x+.095,y+.56,y+.69,z+.055,z+.087,0xffe4ac,2);
      box(x-.11,x+.11,y+.69,y+.745,z-.1,z+.109,0x362f25);
    }
  }
  // The east mound has a small dark entrance visible from the south.
  const y=surface(29,17.7);
  box(28.2,29.8,y-.46,y+1.44,15.1,17.71,0x272723);
  for(const u of [28.03,29.97])box(u-.18,u+.18,y-.5,y+1.58,15.25,17.83,0x8b877b);
  box(27.85,30.15,y+1.44,y+1.76,15,17.86,0xa7a18f);
  for(const x of [28.29,29,29.71])box(x-.034,x+.034,y-.16,y+1.44,17.7,17.76,0x443e34);
  for(const h of [.25,1.18])box(28.2,29.8,y+h,y+h+.065,17.7,17.78,0x544b3f);
  // Pine groups along the forest edge. Vary crown width and lean,
  // with dark undersides so the grove reads against the sunlit slope.
  function pine(x,z,i){
    const y=surface(x,z),h=7.4+2.65*sin(4*i),r=3.7+1.25*cos(7*i);
    const ring=[],base=[],stem=[];
    const tip=vertex(x+.6*sin(i),y+h,z,[.067,.161,.034],0,1,0);
    const neck=vertex(x,y+.32*h,z,[.014,.054,.019],0,-1,0);
    for(let k=0;k<6;k++){
      const u=cos(k*PI/3+i),v=sin(k*PI/3+i);
      ring.push(vertex(x+r*u,y+h*(.52+.11*sin(k+i)),z+r*v,[.028,.106+.03*sin(i),.03],u,.3,v));
      if(k%2===0){
        base.push(vertex(x+.28*u,y-.6,z+.28*v,[.071,.043,.017],u,0,v));
        stem.push(vertex(x+.16*u,y+h*.54,z+.16*v,[.103,.065,.031],u,0,v));
      }
    }
    for(let k=0;k<6;k++){
      const j=(k+1)%6;
      tri(tip,ring[j],ring[k],neck,ring[k],ring[j]);
    }
    for(let k=0;k<3;k++){
      const j=(k+1)%3;
      tri(base[k],stem[k],base[j],base[j],stem[k],stem[j]);
    }
  }
  // Forest closes in from both sides towards the northern mound.
  let trees=0;
  for(let j=0;j<18;j++)for(let i=0;i<15;i++){
    const x=-50+i*6.7+2.4*sin(i*5+j*3),z=-97+j*6.6+2.2*cos(i*3+j*7);
    if(open(x,z)||x>42)continue;
    const rim=[[9,0],[-9,0],[0,9],[7,7],[-7,7]].some(([u,v])=>open(x+u,z+v));
    if(rim)pine(x,z,trees++);
  }
  for(const bk of b.buckets)for(let i=2;i<bk.pos.length;i+=3)bk.pos[i]-=offset;
  const outPath='public/models/heroes/'+id+'.glb';
  const stats=await exportHeritageGlb(b,{prefix:'buyeo_neungsanri_tombs',outPath,quantum:.0035});
  stats.bytes=markHeritageGlb(id,outPath);
  return stats;
}

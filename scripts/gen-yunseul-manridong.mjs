// Seoul Station west, Mallidong Plaza. Run with --write or --check from the root.
// Public art by SoA. Seoul city describes a 25 m lens with a 4 m sunken bowl.
// https://news.seoul.go.kr/culture/archives/80059
// https://www.openstreetmap.org/way/1216346314 (art), /way/631259840 (plaza)
// Exterior and steel baffles: https://blog.naver.com/judy7173/223596348127
// Floor: https://blog.naver.com/juo__0/223463497352
// Night: https://blog.naver.com/239co2p/221009205193
// The reported module and lamp counts are design targets, not a survey:
// https://blog.naver.com/chrisarch/224516053004. Pitch, grades and individual
// seats are fitted estimates. Day caustics and mirror glints are baked here.
// No source images, planar reflection pass, live lights or runtime script.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { displayAtlas, retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail } from './lib/retail-install.mjs';

const id='yunseul-manridong';
const x=-832.82,z=1203.62,top=33.23,paving=32.08,floor=paving-4;
const tau=2*Math.PI,cell=.4,N=60,blades=16;
const [ex,ez]=[25.65,17.1].map(v=>v/Math.hypot(25.65,17.1));
// Local u goes across the park, v parallel to the neighbouring elevated walk.
const XZ=(u,v)=>[u*ex-v*ez,v*ex+u*ez];
const path='chunks/height_-1_1.bin';
const grades=[[-840,1200,33.3,26],[-830,1200,30.5,25.8],[-830,1210,30.7,25.6]];

export function yunseulSite(){
  const src=readFileSync('public/'+path);
  const t=decodeTerrainTile(Uint8Array.from(src).buffer);
  const {x0,z0,n,cell}=t;
  assert.ok(cell===10 && t.tx===-1 && t.tz===1);
  const before=t.heights.slice(),after=t.heights.slice();
  // Only three grid samples are changed. The fourth, (-840,1210), supports
  // the small occupied parcel to the southwest and must stay at 31.9 m.
  for(const [u,v,a,b] of grades){
    const j=(v-z0)/cell*n+(u-x0)/cell;
    assert.ok([a,b].includes(fixed(t.heights[j])) && !t.cover[j],'review plaza grade');
    before[j]=a;
    after[j]=b;
  }
  const encode=heights=>Buffer.from(encodeTerrainTile({...t,heights}));
  assert.ok(src.equals(encode(t.heights)),'lossy terrain rewrite');
  const sample=H=>(u,v)=>{
    const a=(u+x-x0)/cell,b=(v+z-z0)/cell,i=Math.floor(a),j=Math.floor(b);
    const p=a-i,q=b-j,k=j*n+i;
    return p+q<=1 ? H[k]*(1-p-q)+H[k+1]*p+H[k+n]*q :
      H[k+n+1]*(p+q-1)+H[k+n]*(1-p)+H[k+1]*(1-q);
  };
  const terrain=sample(after),original=sample(before);
  const origin=JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
  return {x,z,terrain,original,origin,dem:terrain(0,0),fitHeight(map){map.set(path,encode(after));}};
}

const clamp=(u,a=0,b=1)=>Math.min(b,Math.max(a,u));
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*clamp(t)));
const tint=(c,k)=>c.map(v=>Math.round(clamp(v*k,0,255)));
const peak=(v,w)=>Math.exp(-((v/w)**2));
function grain(i,j){
  let a=Math.imul(i+81,747796405)+Math.imul(j+43,2891336453);
  a=Math.imul(a^(a>>>17),2246822519);
  return ((a^(a>>>14))>>>0)/4294967296;
}

function seats(terrain){
  // Rectangular precast slabs are stepped in both directions. A taller bank
  // of seats at the uphill return clears the unchanged southwest terrain.
  const grid=[],all=[];
  for(let j=0;j<N;j++){
    grid[j]=[];
    for(let i=0;i<N;i++){
      const u=(i-29.5)*cell,v=(j-29.5)*cell;
      const r=Math.hypot(u,v);
      if(r>11.93)continue;
      const ceiling=Math.max(...[-.2,.2].flatMap(a=>[-.2,.2].map(b=>terrain(...XZ(u+a,v+b)))));
      const ripple=.15*Math.cos(1.2*u)+.19*Math.sin(v*1.4);
      const ring=Math.max(0,Math.round((r-3.12+ripple)/.56));
      const row=Math.max(ring,Math.ceil((ceiling+.075-floor)/.202));
      const h=floor+row*.202;
      assert.ok(h<=top-.63,'review upper stair '+h);
      grid[j][i]=h;
      all.push(h);
    }
  }
  assert.ok(all.length>=2780 && all.length<2850);
  return {grid,modules:all.length};
}

function atlas(grid){
  const {cell:tile,uv,png}=displayAtlas(256,512);

  function slab(u,v,t){
    const i=clamp(Math.floor(u/cell+30),0,N-1),j=clamp(Math.floor(v/cell+30),0,N-1);
    const y=grid[j][i]??paving,seed=Math.round(grain(i,j)*5)/5;
    const h=top-y;
    const w=v-.246*h+.04*u+.073*Math.sin(1.8*u+.64*v)+.095*Math.sin(.93*u-v*2);
    const d=w-Math.round(w/1.5)*1.5;
    const water=peak(d+.25,.19)+.67*peak(d-.19,.074)+.35*peak(d-.08,.12);
    const c=mix([80,82,86],[171,160,144],seed),k=t ? .81 : 1;
    const shade=.95+.05*Math.round(Math.cos(3.5*u+1.4*v));
    const day=mix(tint(c,shade),[253,234,197],Math.round(7*water*(.69+.41*seed))/7);
    const light=.63+.09*Math.round(3*peak(d,.51)+1.5*Math.cos(u*3+.12*v)**2);
    return [tint(day,k),tint(mix([189,124,60],[255,223,149],seed*.72+.21*light),k*light)];
  }
  tile('floor',0,0,184,184,(u,v,i,j)=>{
    const [day,night]=slab(u*24-12,v*24-12);
    const k=i%3===0||j%3===0 ? .81 : 1;
    return [tint(day,k),tint(night,k)];
  });
  // East-west plaza masonry. The warm pool is in the emissive atlas and
  // fades to zero before the joint to the unmodified terrain.
  tile('apron',0,184,164,164,(s,t,i,j)=>{
    const u=(s-.5)*38.4,v=(t-.5)*38.4,r=Math.hypot(u,v);
    const joint=i%5===0||j%3===0;
    const a=[196,190,178],b=[168,165,157],c=[137,134,126];
    const band=r<12.7 || Math.abs(r-17.85)<.116;
    const day=band?b:joint?mix(a,c,.39):tint(a,1+.017*Math.round(2*grain(Math.floor(i/5),Math.floor(j/3))-1));
    const spill=clamp(1-(r-12.07)/3.8),light=Math.round(spill*spill*16)/16;
    return [day,tint([134,88,41],light*(joint ? .77 : 1))];
  });
  for(let i=0;i<blades;i++){
    const center=(i-7.5)*1.5,L=Math.sqrt(12**2-center**2);
    // One directional floor return in each polished flank. The slight warp
    // suggests seams in the stainless surface, observed from the plaza.
    tile('mirror'+i,i%2*128,348+Math.floor(i/2)*20,128,20,(s,t,j)=>{
      const u=(s*2-1)*L;
      const ripple=.14*Math.sin(2*u+t*2)+.07*Math.cos(6*u+i)+.046*Math.sin(3.7*u+2*t);
      const b=slab(u+.28*(1-t),center+1.5*(t-.5)+ripple,true);
      const sky=clamp((.29-t+ripple*.38)*3.1);
      const k=(j%11===0 ? .71 : 1)*(.91+.17*Math.sin(4*u+i));
      return [tint(mix(b[0],[141,167,173],sky),k*1.34),tint(mix(b[1],[101,88,68],sky),k*1.25)];
    });
  }
  tile('lamp',244,0,12,20,()=>[[234,230,209],[255,212,124]]);
  tile('edge',244,20,12,20,()=>[[166,177,176],[178,114,56]]);
  tile('metal',184,0,56,16,(u,v)=>[tint([158,177,181],.77+.33*peak(v-.34,.21)),tint([104,74,35],.8*peak(v-.05,.23))]);
  tile('risers',184,16,56,12,(s,t)=>{
    const j=Math.floor(s*60),k=.75+.31*grain(j,77)+.15*t;
    return [tint([93,93,88],k),tint([178,123,62],k)];
  });
  return {uv,png};
}


function terraces(face,P,grid,uv){
  const u=i=>(i-N/2)*cell,t=i=>i/N;
  // Greedy horizontal spans preserve the stone joints in the atlas. Emit only
  // exposed risers, with a second merge along a run of equal-height steps.
  function run(a,b,key,emit){
    for(let i=a;i<b;){
      const v=key(i);
      let j=i+1;
      while(j<b && key(j)===v)j++;
      if(v!=null)emit(i,j,v);
      i=j;
    }
  }
  for(let j=0;j<N;j++){
    run(0,N,i=>grid[j][i],(l,r,h)=>{
      face([P(u(l),h,u(j)),P(u(l),h,u(j+1)),P(u(r),h,u(j+1)),P(u(r),h,u(j))],
        uv('floor',t(l),t(r),t(j),t(j+1)));
    });
  }
  for(const flip of [false,true]){
    const y=(i,j)=>flip?grid[i][j]:grid[j][i];
    for(let j=1;j<N;j++){
      run(0,N,i=>{
        const a=y(i,j-1),b=y(i,j);
        return a!=null&&b!=null&&a!==b?a+'|'+b:null;
      },(l,r)=>{
        const a=y(l,j-1),b=y(l,j);
        const q=(i,h)=>flip?P(u(j),h,u(i)):P(u(i),h,u(j));
        const points=[q(l,a),q(l,b),q(r,b),q(r,a)];
        face(flip?points.reverse():points,uv('risers',t(l),t(r)));
      });
    }
  }
}

function fringe(site,{face,pane},uv){
  // Fan triangles in the apron are also the game's exact walkable surfaces.
  // Outside the disc the three cut samples are covered out to intact grade.
  const {dem,original}=site,n=24,plat=[],pts=[];
  const rim=12.18;
  const point=(i,r)=>[r*Math.cos(tau*i/n),r*Math.sin(tau*i/n)];
  const V=([u,y,v])=>[x+u,y-dem,z+v];
  const radial=(i,r,y)=>{
    const [u,v]=point(i,r);
    return V([u,typeof y==='function'?y(u,v):y,v]);
  };
  function section(a,b,c){
    const tap=([u,,v])=>uv('apron',.5+(u-x)/38.4,0,.5+(v-z)/38.4)[0];
    face([a,b,c],[a,b,c].map(tap));
    const [p,q,r]=[a,b,c].map(([u,y,v])=>[u-x,y,v-z]);
    const dx=q[0]-p[0],dz=q[2]-p[2],ex=r[0]-p[0],ez=r[2]-p[2],det=dx*ez-dz*ex;
    const dy=q[1]-p[1],ey=r[1]-p[1],sx=(dy*ez-ey*dz)/det,sz=(dx*ey-ex*dy)/det;
    plat.push({pts:[p,q,r].map(([u,,v])=>[+u.toFixed(3),+v.toFixed(3)]),
      slope:[p[1]-p[0]*sx-p[2]*sz,sz,0,sx].map(fixed)});
  }
  const lip=u=>paving-.027*u,edge=(u,v)=>original(u,v)+.034;
  const rise=k=>u=>lip(u)+k;
  // The northwestern approach has a natural break of slope. Add one
  // intermediate support on the uphill spokes, clearing the actual tile.
  const inner=11.67,outer=19.02;
  const ridge=Array.from({length:n},(_,i)=>{
    if(i<8 || i>18)return;
    const r=i<12?13.54:15.55,k=(r-inner)/(outer-inner);
    const [,a]=radial(i,inner,lip),[,b]=radial(i,outer,edge);
    let y=0;
    for(let j=1;j<70;j++){
      const t=j/70,u=inner+t*(outer-inner);
      const gap=site.terrain(...point(i,u))+.027-dem-a-t*(b-a);
      y=Math.max(y,gap/Math.min(t/k,(1-t)/(1-k)));
    }
    const margin=i===12||i===13 ? .19 : i>=14&&i<=16 ? .103 : .054;
    return radial(i,r,dem+a+k*(b-a)+y+margin);
  });
  for(let i=0;i<n;i++){
    const j=i+1;
    const a=radial(i,inner,lip),b=radial(j,inner,lip),c=radial(j,outer,edge),d=radial(i,outer,edge);
    const e=ridge[i],f=ridge[j];
    if(e&&f){section(a,b,f);section(a,f,e);}
    else if(e||f)section(a,b,e||f);
    section(e||a,f||b,c);
    // The DEM uses the NE-to-SW diagonal in each 10 m square. Split the
    // exposed edge there and at grid lines to avoid a lip across the path.
    const cross=[0,1];
    for(const [p,q] of [[c[0],d[0]],[c[2],d[2]],[c[0]+c[2],d[0]+d[2]]]){
      if(Math.abs(q-p)<.0001)continue;
      for(let w=Math.ceil(Math.min(p,q)/10)*10;w<Math.max(p,q);w+=10){
        const t=(w-p)/(q-p);
        if(!cross.some(n=>Math.abs(t-n)<.004))cross.push(t);
      }
    }
    const arc=cross.sort((a,b)=>a-b).map(t=>{
      const u=c[0]+t*(d[0]-c[0]),v=c[2]+t*(d[2]-c[2]);
      return [u,edge(u-x,v-z)-dem,v];
    });
    for(let k=arc.length-2;k>0;k--){
      const [p,q,r]=arc.slice(k-1,k+2);
      const t=Math.hypot(q[0]-p[0],q[2]-p[2])/Math.hypot(r[0]-p[0],r[2]-p[2]);
      if(Math.abs(q[1]-p[1]-t*(r[1]-p[1]))<.021)arc.splice(k,1);
    }
    const lower=p=>[p[0],p[1]-.15,p[2]];
    for(let k=1;k<arc.length;k++){
      const m=arc[k-1],s=arc[k];
      section(e||a,m,s);
      face([lower(s),s,m,lower(m)],'#a8a59d');
    }
  }
  // Half-panel spacing keeps the curved glass rail just outside every
  // rectangular louver end, with no extra player collision polygons.
  for(let i=0;i<n;i+=.5){
    const j=i+.5;
    const marble='#a8a59d',pewter='#7e8b8d',brass='#928673',gasket='#425153';
    function wall(r,l,h,m){
      const q=[radial(i,r,l),radial(i,r,h),radial(j,r,h),radial(j,r,l)];
      if(m===null)pane(q,'#a8cbc7');
      else face(q,m);
    }
    function band(a,b,h,m){
      face([radial(i,a,h),radial(j,a,h),radial(j,b,h),radial(i,b,h)],m);
    }
    wall(inner,lip,floor-.1,uv('risers'));
    band(inner,12.32,rise(.105),marble);
    wall(12.32,rise(-.15),rise(.105),pewter);
    wall(rim,rise(.1),top-.02,null);
    wall(rim+.02,rise(.11),rise(.18),gasket);
    wall(rim+.012,top-.060,top-.03,'#678988');
    band(rim-.031,rim+.012,top-.03,'#a6c1b9');
    wall(rim+.018,rise(.24),rise(.255),brass);
    const lug=(idx,y)=>radial(idx,rim+.038,y);
    face([lug(i,rise(.14)),lug(i,top-.055),lug(i+.013,top-.055),lug(i+.013,rise(.14))],pewter);
    if(Number.isInteger(i))pts.push(point(i,12.44).map(v=>fixed(v)||0));
  }
  return {pts,plat};
}

function mirrors({face},P,uv){
  // The long axes face the retaining wall under Seoullo. Mirror both flanks.
  // A thin gasket, satin reveals, glazing returns and short end shoes give
  // the slats their section when viewed across the plaza at eye level.
  const widths=Array.from({length:blades},(_,i)=>Math.sqrt(12.04**2-((i-7.5)*1.5)**2));
  const sum=widths.reduce((a,b)=>a+b,0),edge='#829093',chrome='#adb5b3',charcoal='#38454d';
  let length=0,lights=0;
  for(const [i,L] of widths.entries()){
    const v=(i-7.5)*1.5;
    const q=(u,h,w)=>P(u,h,v+w);
    const cap=(a,b,h,d,D,c)=>face([q(a,h,d),q(a,h,D),q(b,h,D),q(b,h,d)],c);
    const side=(a,b,y,Y,d,c)=>face([q(a,y,d),q(a,Y,d),q(b,Y,d),q(b,y,d)],c);
    const end=(u,y,Y,d,D,c)=>face([q(u,y,d),q(u,Y,d),q(u,Y,D),q(u,y,D)],c);
    const low=top-1.33;
    const width=.158;
    cap(-L,L,top,-width,width,uv('metal'));
    cap(-L,L,low,width,-width,uv('edge'));
    for(const s of [-1,1]){
      const a=-L*s,b=L*s,d=-s*width;
      side(a,b,low,top-.16,d,uv('mirror'+i));
      side(a,b,top-.16,top-.087,d,charcoal);
      side(a,b,top-.087,top,d,chrome);
      end(b,top-.14,top,-s*width,s*width,chrome);
      const t=b-.15*s;
      const lip=paving-.027*XZ(t,v)[0];
      const y=lip-.085;
      // Keep the outer support solid. The apron meets each foot at a
      // different grade and the steel blade sits between the two gaskets.
      end(b,y,top-.14,-s*(width+.032),s*(width+.032),'#8b8c84');
      for(const d of [-1,1]){
        const o=width+.032;
        side(b-.15*s-.15*d,b-.15*s+.15*d,y,top-.14,-o*d,edge);
      }
      end(t-.15*s,y,top-.14,s*(width+.032),-s*(width+.032),charcoal);
    }
    length+=L;
    const n=Math.round(140*length/sum)-lights;
    for(let j=0;j<n;j++){
      const u=(2*(j+.5)/n-1)*L;
      cap(u-.31,u+.31,low-.018,.088,-.088,uv('lamp'));
    }
    lights+=n;
  }
  assert.equal(lights,140);
}

export async function yunseul(site){
  const {grid,modules}=seats(site.terrain);
  const {uv,png}=atlas(grid);
  const mesh=retailMesh(id,x,z,{unitsPerMetre:700,roughness:.28,metallic:.18,panelOpacity:.17});
  const P=(u,y,v)=>{
    const [a,b]=XZ(u,v);
    return [x+a,y-site.dem,z+b];
  };
  terraces(mesh.face,P,grid,uv);
  const {pts,plat}=fringe(site,mesh,uv);
  mirrors(mesh,P,uv);
  const model=await mesh.finish(await png());
  const definition={id,name:'윤슬, 서울을 비추는 만리동',h:fixed(top-site.dem),r:20,near:510,pre:130,ev:330,
    coll:[{pts}],walkableRoof:true,walkSlope:true,plat,emissiveNight:1.06};
  assert.ok(model.tris<9000 && model.buffer.length<=238*1024);
  console.log('Precast modules',modules);
  return {definition,model};
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const site=yunseulSite();
  const {definition,model}=await yunseul(site);
  installRetail(site,definition,model,null,'Yoonseul, Manridong Reflecting Seoul');
}

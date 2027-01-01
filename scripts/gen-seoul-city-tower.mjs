// Seoul Station east plaza, 110 Huam-ro. Run from the project root with --write or --check.
// Shape: https://www.openstreetmap.org/way/328442729 plus the game's rounded 91.1 m shell.
// Curtain wall, crest and refurbished lobby: https://drawingoffice.co.kr/building/154
// Plan and plaza approach: https://www.officefind.co.kr/남대문로5가581서울시티타워
// Forecourt and evening references: https://blog.naver.com/jujoom/224191591197
// and https://blog.naver.com/rktnco/224509005411. Bay pitch, soffit depths, rear
// treatment and which rooms are lit are interpretations. No photographs are shipped.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ShapeUtils, Vector2 } from 'three';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { displayAtlas, retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail } from './lib/retail-install.mjs';

const id='seoul-city-tower';
export function cityTowerSite(){
  const raw=readFileSync('public/chunks/c_-1_2.bin');
  const b=decodeChunk(Uint8Array.from(raw).buffer).buildings[320];
  assert.equal(createHash('sha256').update(JSON.stringify(b)).digest('hex'),
    'a49a6946e06d13a9b4103fa055a9cba754868012097a7aa7d715c9891a069f6c','review station parcel');
  const p=Array.from({length:b.pts.length/2},(_,i)=>[b.pts[2*i],b.pts[2*i+1]]);
  const mean=f=>p.reduce((s,v)=>s+f(...v),0)/p.length;
  const x=mean(u=>u),z=mean((_,v)=>v),dem=heightAt(x,z);
  const high=Math.min(0,mean(heightAt)-dem)+b.h;
  assert.ok(Math.abs(high+dem-131.689)<.005,'review worker roof and sloping street');
  return {p,x,z,dem,high,origin:JSON.parse(readFileSync('public/chunks/manifest.json')).origin,
    fitHeight(){}};
}

const floors=19;
function paint(){
  const {cell,uv,png}=displayAtlas(256,256);
  const tint=(rgb,k)=>rgb.map(v=>Math.min(255,Math.round(v*k)));
  const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  const peak=(u,m,w)=>Math.exp(-(((u-m)/w)**2));
  const off=[0,0,0];
  function sample(x,y){
    let i=Math.imul(x+17,747796405)+Math.imul(y+7,2891336453);
    i=Math.imul(i^(i>>>17),2246822519);
    return ((i^(i>>>14))>>>0)/4294967296;
  }
  // One coherent reflection across the curved wall. Rows of adjacent lights
  // share a circuit, while roller blinds and partitions vary between rooms.
  cell('office',0,0,256,194,(u,v,i,j)=>{
    const row=Math.floor(j/10),bay=Math.floor(i/7),a=i%7,b=j%10;
    const team=Math.floor((bay+row%4)/4),r=sample(team,row),q=sample(bay+40,row);
    const sky=peak(u,.57,.18),glint=peak(u,.61,.035);
    const returnShadow=u>.265-.04*v && u<.39+.035*v &&
      (v>.34+(bay%3)*.017 || v>.22&&u>.32&&u<.38);
    const rgb=returnShadow ? [18,36,59] :
      mix(mix([17,43,82],[26,108,178],sky),[129,194,231],glint*.46);
    let day=tint(rgb,(.96+.09*q)*(1.09-.2*v));
    const blind=b<Math.floor(5*q*q),lit=r>.47 && q>.075;
    let night=lit?tint(r>.8?[228,196,145]:[180,194,186],.66+.25*q):[8,15,24];
    if(blind){day=mix(day,[151,185,202],.085);night=tint(night,.58);}
    if(a===0){day=tint(day,.81);night=tint(night,.28);}
    if(b===1&&lit&&a>0&&a<6)night=tint(night,1.17);
    if(b===7 && lit && a>2 && q>.38)night=tint(night,.5);
    if(b>=8||b===0){day=tint(day,.84);night=tint(night,.1);}
    return [day,night];
  });
  cell('crown',0,194,256,21,(u,v,i,j)=>{
    const k=peak(u,.59,.14),light=(i%7===0 ? .66 : 1)*(j<3 ? .54 : j<5 ? .89 : 1);
    return [tint(mix([15,39,71],[50,140,203],k),light),
      tint(j===4?[153,172,178]:[27,41,56],light)];
  });
  cell('atrium',0,215,172,41,(u,v,i,j)=>{
    const a=i%42;
    const brass=[157,119,77],porcelain=[236,220,184];
    const interior=v<.24?brass:a<6?porcelain:a<13?[80,61,54]:[89,98,94];
    const pendant=peak(a,22,5)*peak(j,10,7);
    const beam=i%14===0;
    const sky=mix([28,46,55],[102,136,154],peak(u,.54,.32));
    return [tint(mix(sky,interior,.4+.29*pendant),beam ? .89 : 1),beam?[14,19,22]:
      mix(tint(interior,.56+.32*(1-v)),[255,221,161],pendant)];
  });
  // Light granite rainscreen, a honed reveal, and brushed champagne letters.
  cell('stone',172,215,44,41,(u,v,i,j)=>{
    const k=1-.12*(i%8===0||j%6===0)+.026*sample(i,j);
    return [tint([204,202,192],k),off];
  });
  cell('belt',216,215,23,41,(u,v,i,j)=>{
    const k=(i%9===0 ? .89 : 1)*(j===0||j===36 ? .76 : 1);
    return [tint(j>=10&&j<=19?[112,132,142]:[234,230,222],k),off];
  });
  cell('letter',239,215,8,9,()=>[[255,235,188],[145,124,83]]);
  cell('lamp',247,215,9,9,()=>[[232,221,204],[250,217,158]]);
  cell('entry',239,224,17,32,(u,v,i,j)=>{
    const day=mix([39,58,73],[110,128,135],(1-v)*.65+(u>.58 ? .16 : 0));
    const night=mix([77,57,48],[225,179,131],.85-.37*v);
    const rib=i===2||i===11;
    return j<4?[tint(day,1.18),tint(night,1.24)]:rib?[tint(day,.76),tint(night,.57)]:[day,night];
  });
  return {uv,png};
}


// Draw just the mixed-case letters on the west crown. Local +X runs against
// the survey order. The faces turn with the facade instead of floating on a
// plane tangent to the middle of the arc. Each letter has its own dark reveal.
function inscription(face,at,arcLength,y,material){
  function ellipse(x,y,rx,ry,a=0,b=360,n=16){
    return Array.from({length:n+(b-a<360?1:0)},(_,i)=>{
      const t=(a+(b-a)*i/n)*Math.PI/180;
      return [x+Math.cos(t)*rx,y+Math.sin(t)*ry];
    });
  }
  const ring=(rx,ry)=>ellipse(.34,.36,rx,ry);
  const glyph={
    S:[.69,[[.65,.77],[.58,.91],[.45,.99],[.23,.99],[.09,.91],[.03,.8],[.03,.69],
      [.09,.57],[.18,.51],[.47,.43],[.54,.37],[.55,.27],[.49,.17],[.39,.13],
      [.24,.13],[.13,.19],[.1,.3],[-.03,.27],[.02,.13],[.13,.04],[.25,0],[.42,0],
      [.58,.06],[.67,.2],[.68,.33],[.64,.44],[.53,.54],[.22,.62],[.16,.68],[.16,.78],
      [.23,.86],[.39,.88],[.49,.84],[.54,.74]]],
    e:[.66,[[.65,.33],[.12,.33],[.15,.22],[.21,.15],[.3,.11],[.4,.12],[.49,.16],[.53,.22],[.64,.18],
      [.56,.07],[.45,.01],[.28,0],[.15,.04],[.05,.14],[0,.29],[.01,.46],[.07,.6],[.18,.69],[.31,.73],
      [.45,.71],[.57,.62],[.64,.48]],[[.13,.43],[.52,.43],[.49,.53],[.42,.6],[.31,.62],[.21,.58],[.15,.51]]],
    o:[.68,ring(.34,.37),ring(.21,.255)],
    u:[.59,[[0,.71],[0,.25],[.04,.1],[.14,.02],[.3,0],[.4,.03],[.48,.11],[.48,.01],[.59,.01],
      [.59,.71],[.46,.71],[.46,.3],[.43,.2],[.36,.135],[.24,.12],[.16,.17],[.13,.26],[.13,.71]]],
    l:[.125,[[0,0],[.125,0],[.125,1],[0,1]]],
    C:[.87,[...ellipse(.47,.5,.47,.51,31,329),...ellipse(.47,.5,.327,.379,329,31)]],
    i:[.13,[[0,0],[.13,0],[.13,.71],[0,.71]]],
    t:[.37,[[0,.6],[.095,.6],[.095,.15],[.13,.04],[.23,0],[.36,.01],[.35,.12],[.26,.12],[.22,.16],
      [.22,.6],[.35,.6],[.35,.71],[.22,.71],[.22,.94],[.095,.88],[.095,.71],[0,.71]]],
    y:[.64,[[0,.71],[.27,-.01],[.22,-.13],[.18,-.16],[.05,-.16],[.06,-.27],[.2,-.27],[.28,-.23],
      [.34,-.15],[.65,.71],[.52,.71],[.33,.16],[.14,.71]]],
    T:[.76,[[0,.865],[.31,.865],[.31,0],[.45,0],[.45,.865],[.76,.865],[.76,.99],[0,.99]]],
    w:[.97,[[0,.71],[.21,0],[.35,0],[.485,.52],[.62,0],[.76,0],[.97,.71],
      [.84,.71],[.69,.17],[.55,.71],[.42,.71],[.28,.17],[.13,.71]]],
    r:[.36,[[0,0],[.13,0],[.13,.4],[.16,.52],[.23,.59],[.34,.59],[.37,.71],[.25,.72],
      [.16,.67],[.11,.59],[.11,.71],[0,.71]]],
    ' ':[.27],
  };
  const letters=Array.from('Seoul City Tower'),space=.11;
  const span=letters.reduce((n,c)=>n+glyph[c][0]+space,-space);
  const h=2.49;
  let cursor=arcLength*.535+h*span/2;
  function relief(...paths){
    const loops=paths.map((loop,i)=>{
      const v=loop.map(([x,y])=>new Vector2(x,y));
      if(ShapeUtils.isClockWise(v)!==(i>0))v.reverse();
      return v;
    });
    const verts=loops.flat(),p=({x,y:t},d)=>at(cursor-h*x,y+t*h,d);
    for(const tri of ShapeUtils.triangulateShape(loops[0],loops.slice(1)))
      face(tri.map(i=>p(verts[i],.88)),material);
    for(const loop of loops)for(const [i,a] of loop.entries()){
      const b=loop[(i+1)%loop.length];
      face([p(a,.88),p(a,.34),p(b,.34),p(b,.88)],'#755c40');
    }
  }
  for(const c of letters){
    const [w,...outline]=glyph[c];
    if(outline.length)relief(...outline);
    if(c==='i')relief([ [0,.865],[.13,.865],[.13,1],[0,1] ]);
    cursor-=h*(w+space);
  }
}


export async function makeCityTower({p,x,z,dem,high}){
  const {uv,png}=paint(),{face,strip,finish}=retailMesh(id,x,z,
    {unitsPerMetre:300,roughness:.31,metallic:.17});
  const pale='#e2e0d6',tin='#8d989e',bronze='#826545',dark='#2a333e',shadow='#45505b';
  const walls=p.map((v,i)=>strip(v,p[(i+1)%p.length]));
  // Bisectors give each pair of neighbours a common corner even at a
  // projecting belt. Keep the original survey vertices along the convex bow.
  const joints=walls.map(({dx,dz},i)=>{
    const prev=walls.at(i-1),den=1+dx*prev.dx+dz*prev.dz;
    const nx=(prev.dz+dz)/den,nz=-(prev.dx+dx)/den;
    return {nx,nz};
  });
  const panels=[];
  for(let k=0;k<p.length;k++){
    const a=p[k],b=p[(k+1)%p.length],A=joints[k],B=joints[(k+1)%p.length];
    const {length:w,dx,dz}=walls[k],bow=k>=11&&k<=18;
    const count=bow?Math.ceil(w/2.9):1;
    function point(t){
      // Cubic Hermite interpolation along the bow only. Incoming/outgoing
      // straight walls stop at the unaltered sharp ends of the curve.
      const tangent=(v,end)=>end?[dx,dz]:[-v.nz,v.nx];
      const [ux,uz]=tangent(A,k===11),[vx,vz]=tangent(B,k===18);
      const f=w*t*(1-t)*(1-t),g=-w*t*t*(1-t);
      const u=a[0]+w*t*dx+f*(ux-dx)+g*(vx-dx);
      const v=a[1]+w*t*dz+f*(uz-dz)+g*(vz-dz);
      const nx=t===0?A.nx:t===1?B.nx:dz;
      const nz=t===0?A.nz:t===1?B.nz:-dx;
      return (y,d)=>[u+nx*d,y,v+nz*d];
    }
    for(let i=0;i<count;i++){
      const l=point(i/count),r=point((i+1)/count);
      const surface=(lo,hi,d,c)=>face([l(lo,d),l(hi,d),r(hi,d),r(lo,d)],c);
      const cap=(y,d,D,c)=>face([l(y,d),r(y,d),r(y,D),l(y,D)],c);
      panels.push({k,bow,l,r,surface,cap,width:w/count});
    }
  }
  const bow=panels.filter(o=>o.bow);
  let L=0;
  for(const a of bow){a.s=L;L+=a.width;}
  function at(s,y,d){
    const a=bow.find(i=>s<i.s+i.width)||bow.at(-1);
    const t=(s-a.s)/a.width,b=a.r(y,d);
    return a.l(y,d).map((v,i)=>v+(b[i]-v)*t);
  }
  const ground=(x,y,z)=>heightAt(x,z)-dem;
  const terrace=6.56,sill=high-9.86,glazing=.135;
  // Surveyed against the live shop quads in c_-1_2, with 4 to 8 cm
  // clearance. Other faces continue down to their own terrain height.
  const shopTop={2:.66,3:4.97,4:6.38,5:5.89,6:5.34,19:-3.04};
  for(const {k,bow,l,r,s,width,surface,cap} of panels){
    const lightwell=k===19,slab=k===0||k===1||k===4||k===5||k===7||k===8||k===10;
    const office=!slab,withDoors=k===2||k===3||lightwell||k===6;
    const left=bow?s/L:lightwell ? .8 : k===3 ? .29 : k===2||k===6 ? .44 : .015;
    const right=bow?(s+width)/L:lightwell ? .98 : k===2 ? 1 : k===3 ? .985 : k===6 ? .56 : .265;
    const foot=q=>shopTop[k]??ground(...q(0,glazing))-.18;
    const y=foot(l),Y=foot(r),top=high-.035;
    const cladding=(lo,hi,c)=>face([
      l(lo??y,glazing),l(hi,glazing),r(hi,glazing),r(lo??Y,glazing)],c);
    if(bow){
      // Panel bottoms follow the hillside. Only the glass and its 20 cm
      // recessed plinth reach the pavement, never an artificial level pad.
      face([l(y,glazing),l(y+.53,glazing),r(Y+.53,glazing),r(Y,glazing)],shadow);
      // Level the interior transoms despite the variable curb elevations.
      const glass=uv('atrium',left,right,(terrace-y-.53)/15.1);
      glass[3]=uv('atrium',left,right,(terrace-Y-.53)/15.1)[3];
      face([l(y+.53,glazing),l(terrace,glazing),r(terrace,glazing),r(Y+.53,glazing)],glass);
      surface(terrace-.46,terrace,.24,dark);
      cap(terrace-.46,.24,glazing,shadow);
      cap(terrace,glazing,.24,tin);
    }else if(withDoors){
      const low=shopTop[k];
      surface(low,terrace,glazing,uv('atrium',0,Math.min(1,width/22)));
      surface(low,low+.085,.195,bronze);
      cap(low,.19,.014,dark);
    }else if(!slab){
      cladding(null,terrace,uv('stone'));
    }
    if(office){
      surface(terrace,sill,glazing,uv('office',left,right));
      for(let row=0;row<floors;row++){
        const y=terrace+(sill-terrace)*row/floors;
        if(row%2===0){
          surface(y,y+.37,.176,pale);
          if(bow)cap(y,.176,glazing,shadow);
        }else{
          surface(y,y+1.04,.284,uv('belt',0,Math.min(1,width/3)));
          if(bow){
            cap(y,.284,glazing,shadow);
            cap(y+1.04,glazing,.284,tin);
          }
        }
      }
      surface(sill,high-1.87,glazing,uv('crown',left,right));
      surface(sill,sill+.94,.343,pale);
      surface(sill+.46,sill+.71,.36,tin);
      cap(sill,.343,glazing,shadow);
      cap(sill+.94,glazing,.343,tin);
    }else{
      for(let floor=0;floor<9;floor++){
        const span=(high-1.87-terrace)/8;
        cladding(floor?terrace+span*(floor-1):null,terrace+span*floor,uv('stone',0,Math.min(1,width/7)));
      }
    }
    const rim=bow?1.02:.36;
    surface(high-1.87,top,rim,pale);
    surface(high-1.65,high-1.535,rim+.012,tin);
    cap(top,0,rim,tin);
    cap(high-1.87,rim,glazing,shadow);
  }
  // Slim vertical end frames on the long returns.
  for(const k of [2,3]){
    const {length:w,extrusion,surface}=walls[k];
    for(const t of [.39,w-.39]){
      extrusion(t-.33,t+.33,terrace,high-1.88,.126,.308,pale,tin);
      surface(t-.26,t-.18,terrace,high-1.88,.316,tin);
    }
  }
  // Terminate the two deep ends of the cornice against their return walls.
  for(const s of [0,L]){
    const q=[at(s,high-1.87,.36),at(s,high-.035,.36),at(s,high-.035,1.02),at(s,high-1.87,1.02)];
    face(s?q.reverse():q,pale);
  }
  const ribs=(s,w,y,Y,d,D,c,edge)=>{
    const a=s-w*.5,b=s+w*.5;
    face([at(a,y,D),at(a,Y,D),at(b,Y,D),at(b,y,D)],c);
    for(const t of [a,b]){
      const side=[at(t,y,d),at(t,Y,d),at(t,Y,D),at(t,y,D)];
      face(t===b?side.reverse():side,edge);
    }
  };
  for(let i=0;i<5;i++){
    const s=L*(.105+i*.196);
    ribs(s,.83,sill+.83,high-1.87,glazing,.682,pale,tin);
    ribs(s,.98,high-2.29,high-1.87,.14,.82,tin,shadow);
    ribs(s,.98,sill+.88,sill+1.13,.14,.74,pale,tin);
  }
  inscription(face,at,L,sill-.91,uv('letter'));


  // West entrance. Use a thin cantilever, bronze door stiles and translucent
  // light suggested in the texture. Nothing new is placed on the sidewalk.
  const middle=34.1,head=-2.72;
  for(let i=0;i<25;i++){
    const s=L*(i+.5)/25,foot=ground(...at(s,0,.195));
    ribs(s,.079,foot+.26,terrace-.45,glazing,.197,dark,shadow);
  }
  for(const a of bow){
    for(const y of [-1.7,1.57,4.15])a.surface(y,y+.096,.205,dark);
    a.surface(terrace-.82,terrace-.7,.161,uv('lamp'));
  }
  function panel(a,b,y,Y,d,c){
    face([at(a,y,d),at(a,Y,d),at(b,Y,d),at(b,y,d)],c);
  }
  for(let i=0;i<4;i++){
    const a=middle+(i-2)*1.45,b=a+1.45;
    const y=ground(...at(a,0,.21))+.07,Y=ground(...at(b,0,.21))+.07;
    const beam=-4.88;
    face([at(a,y,.212),at(a,beam,.212),at(b,beam,.212),at(b,Y,.212)],i%2?uv('entry'):uv('entry',1,0));
    panel(a,b,beam,beam+.16,.267,dark);
    panel(a,b,-7.67,-7.57,.238,bronze);
    panel(a,b,beam+.16,head,.22,uv('entry'));
    ribs(a+.044,.079,beam+.16,head,.212,.267,dark,shadow);
    panel(a+.08,b-.08,beam+.03,beam+.065,.27,uv('lamp'));
    for(const s of [a+.043,b-.043])ribs(s,.083,(s<b-.1?y:Y)-.04,beam+.01,.165,.265,dark,bronze);
    const s=i%2?a+.21:b-.21;
    ribs(s,.052,beam-2.41,beam-1.51,.225,.334,bronze,bronze);
    for(const y of [beam-2.36,beam-1.59])
      ribs(s,.084,y,y+.077,.21,.32,bronze,dark);
  }
  for(const s of [middle-3.04,middle+3.04]){
    ribs(s,.237,-7.96,head,.125,.367,dark,shadow);
    ribs(s,.078,-7.86,head,.362,.374,bronze,bronze);
  }
  const canopy=(s,y,d)=>at(middle+s,y,d);
  for(let i=-4;i<4;i++){
    const a=i*1.4,b=a+1.4;
    for(const [y,d,D,c] of [[head,2.61,.085,shadow],[head-.015,2.42,2.31,uv('lamp')],
        [head+.49,.085,2.61,tin]]){
      face([canopy(a,y,d),canopy(b,y,d),canopy(b,y,D),canopy(a,y,D)],c);
    }
    panel(middle+a,middle+b,head,head+.49,2.61,dark);
    panel(middle+a,middle+b,head+.405,head+.495,2.623,tin);
  }
  for(const s of [-5.6,5.6]){
    const q=[canopy(s,head,.085),canopy(s,head+.49,.085),canopy(s,head+.49,2.61),canopy(s,head,2.61)];
    face(s>0?q.reverse():q,dark);
  }
  // Frame the worker's Huam-ro doors, preserving the small directory plate.
  const north=walls[2],m=north.length/2;
  north.extrusion(m-4.82,m+4.82,1.15,1.52,.03,1.73,dark,tin,shadow);
  north.cap(m-4.7,m+4.7,1.138,1.5,1.37,uv('lamp'));
  for(const s of [m-4.59,m+4.59]){
    north.extrusion(s-.15,s+.15,ground(...north.p(s,0,.18))-.04,1.15,.03,.248,pale,tin);
    north.surface(s-.066,s+.066,-2.59,.85,.259,bronze);
  }
  for(let i=-7;i<=7;i++){
    const s=m+2.28*i;
    north.extrusion(s-.04,s+.04,1.55,terrace,.13,.206,shadow,tin);
  }
  const model=await finish(await png());
  assert.ok(model.tris<5800 && model.buffer.length<109*1024);
  return model;
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const site=cityTowerSite();
  installRetail(site,{
    id,name:'서울시티타워',h:fixed(site.high),r:41,near:680,pre:91,ev:380,
    coll:[],emissiveNight:1.14,
  },await makeCityTower(site),null,'Seoul City Tower');
}

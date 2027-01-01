// Overture pedestrian ring and retaining wall in overture-square.json.
// Photo reference for the direction of the opening, terrace lighting, cover
// and coping: https://commons.wikimedia.org/wiki/File:Nightview_of_the_Gwanghwamun_Square_2024.jpg
// No photo pixels. The square has no subsurface cut. Height, shade, pane
// divisions and step depths are estimates, compressed onto the playable DEM.
import assert from 'node:assert/strict';
import { heightAt } from '../bake-props.mjs';

const drift=1.70/75.96; // east rim from (-88.67,-608.96) to (-86.97,-533.00)
const at=(x,z)=>[x+drift*(z+570),z];
const ring=([l,r,a,b])=>[at(l,a),at(l,b),at(r,b),at(r,a)];
const steps=[
  [-105.14,-97.36,-602.5,-538.3],
  [-104.73,-98.82,-595.1,-539.4],
  [-104.32,-100.28,-587.7,-540.5],
  [-103.91,-101.74,-580.3,-541.6]
];
// The subway module already places exit 9 at the south end. Recess the
// middle of the slab around its 4 m canopy. One outline drives faces and feet.
const cover=[-100.41,-88.68,-537.44,-533.05], recess=[-96.42,-91.68,-536.28];
function surround() {
  const [l,r,a,b]=cover, [u,v,c]=recess;
  return [at(l,a),at(l,b),at(u,b),at(u,c),at(v,c),at(v,b),at(r,b),at(r,a)];
}
const riser=.102, rise=i=>.13+riser*(i+1);
const up=[0,1,0], east=[1,0,0], west=[-1,0,0], north=[0,0,-1], south=[0,0,1];
const mix=(a,b,t)=>a.map((x,j)=>x+t*(b[j]-x));

// Vertical profiles use the very same grid cuts as the walking surfaces.
function cuts(a,b) {
  const station=new Set([0,1]);
  for (const [u,v] of [[a[0],b[0]],[a[1],b[1]],[a[0]+a[1],b[0]+b[1]]]) {
    const top=Math.max(u,v);
    for (let t=Math.floor(Math.min(u,v)/10)*10+10;t<top;t+=10) station.add((t-u)/(v-u));
  }
  return [...station].sort((u,v)=>u-v);
}

export function madangLights() {
  const lamps=steps.map(([,x,a,b])=>({l:at(x,a)[0],h:at(x,b)[0],a,c:b,intensity:.38,range:1.44}));
  const outline=surround();
  for(const i of [1,5]) {
    const [l,z]=outline[i], [h]=outline[i+1];
    lamps.push({l,h,a:z-.08,c:z,intensity:.37,range:1.65});
  }
  return lamps;
}

function ribbons(add) {
  // Segmented ribbons share boundary vertices and have no unseen backs.
  return (a,b,profile,n,segments=cuts(a,b),panel=false)=>{
    let prev;
    for(const t of segments) {
      const [x,z]=mix(a,b,t);
      const row=profile.map(([dx,d,col])=>{
        const h=heightAt(x+dx,z);
        return add([x+dx,h+d,z],n,typeof col==='function'?col(t):col,panel?1:0);
      });
      if(prev)for(let i=1;i<row.length;i++) {
        add.face(prev[i-1],prev[i],row[i]);
        add.face(prev[i-1],row[i],row[i-1]);
      }
      prev=row;
    }
  };
}

function rim(add,glow,wall) {
  const [l,r,a,b,top]=wall;
  const crest=[l,r].flatMap(x=>cuts([x,a],[x,b]).map(t=>heightAt(x,a+(b-a)*t)));
  const cap=top-Math.max(...crest);
  assert(cap>1.12&&cap<1.21,'review the media wall height');
  const pane=[26,34,43], light=[228,211,173], steel=[103,108,113];
  const run=ribbons(add);
  const long=(u,v,profile,n,segments,panel=false)=>run([l,u],[l,v],profile,n,segments,panel);
  if(glow) long(b,a,[[.012,1.046,light],[.012,1.102,light]],west);
  else {
    // The wall just fits the existing collision envelope. The slight recess
    // keeps the vertical joints separate from the dark glass at oblique angles.
    long(a,b,[[r-l,.077,[60,59,56]],[r-l,cap,[144,138,131]]],east);
    long(b,a,[[0,.073,[41,40,39]],[0,.189,[100,101,101]]],west);
    long(b,a,[[0,.189,steel],[0,.222,[83,89,97]],[.027,.222,[32,35,40]]],west);
    long(b,a,[[.027,.982,[77,86,93]],[0,.982,[84,91,93]],[0,1.054,steel]],west);
    long(b,a,[[0,1.095,[101,105,107]],[.021,1.124,[193,186,168]]],[-.7,.714,0]);
    long(b,a,[[.021,1.124,[163,154,140]],[.048,1.124,[174,167,159]],[.048,1.113,[86,88,89]],
      [.084,1.113,[87,89,91]],[.084,cap,[203,197,187]]],up);
    long(b,a,[[.062,.17,[21,21,22]],[.062,1.103,[17,20,24]]],west);
  }
  const paneCount=28;
  for(let i=0;i<paneCount;i++) {
    const z=b-i*(b-a)/paneCount, end=b-(i+1)*(b-a)/paneCount;
    if(glow) {
      // Muted cool bands on the glass, no simulated ad or screen content.
      const shade=j=>Math.sin(j*.61)*.6+Math.cos(j*1.58)*.3+.09*Math.cos(j*.31);
      const tone=(m,v)=>t=>v.map(c=>Math.round(c+m*((1-t)*shade(i)+t*shade(i+1))));
      long(z,end,[[.024,.215,pane],[.024,.40,tone(13,[40,65,76])],[.024,.59,tone(23,[31,55,67])],
        [.024,.76,tone(17,[83,116,138])],[.024,.99,tone(16,[121,161,182])]],west,undefined,true);
      continue;
    }
    const tint=Math.round(5*Math.cos(i*1.42));
    long(z,z-.027,[[.084,cap,[110,106,99]],[r-l,cap,[106,102,94]]],up,[0,1]);
    long(z-.027,end,[[.084,cap,[203+tint,197+tint,187+tint]],[r-l,cap,[166+tint,161+tint,151+tint]]],up);
    long(z,z-.052,[[0,.222,[60,61,61]],[0,.982,[153,151,143]]],west,[0,1]);
    for(const [w,n] of [[z,south],[z-.052,north]]) {
      if(i===0 && n===south)continue; // The end plate already covers that face.
      const ends=n===north?[0,.025]:[.025,0];
      run([l+ends[0],w],[l+ends[1],w],[[0,.222,[27,28,31]],[0,.982,[81,86,90]]],n,[0,1]);
    }
  }
  if(glow)return;
  // Both transverse ends including a top bevel.
  for(const [z,n] of [[a,north],[b,south]]) {
    const line=n===north?[l,r]:[r,l];
    run([line[0],z],[line[1],z],[[0,.073,[52,51,49]],[0,cap,[142,137,124]]],n);
  }
}

export function madang({pave,stone,name,original,list,add,skip,X,Y,Z,square,fit,slope,well}) {
  const glow=name==='Square_Glow_Emissive';
  if(!pave&&!stone&&!glow)return;
  // In the reference, stone-edged planting pits break up the west walk.
  // Keep the existing trees and path, using a flush inset on the same DEM.
  if(stone) {
    let count=0;
    for(const [lx,lz] of square.treePts) {
      const x=X+lx,z=Z+lz,r=.89;
      if(x< -114||x> -106||z< -610||z> -532)continue;
      const squarePit=[[x-r,z-r],[x-r,z+r],[x+r,z+r],[x+r,z-r]];
      fit([squarePit],.144,(a,b,c)=>{
        const tri=[a,b,c].map(pt=>{
          const [u,,v]=pt,i=add(pt,slope(u,v),[185,174,148]);
          const dx=(u-x)/r,dz=(v-z)/r;
          well(i,count&1?dz:dx,count&1?-dx:dz);
          return i;
        });
        add.face(...tri);
      });
      count++;
    }
    assert.equal(count,8,'review west walk trees');
  }
  if(!pave){
    // Retire the imported upright posts, canopy, screen and transverse marks.
    // Keep the generated source footprint. It is the registration reference.
    let count=0;
    for(let i=0;i<list.length;i+=3) {
      const tri=[original[list[i]],original[list[i+1]],original[list[i+2]]];
      if(!tri.every(({xyz:[x,,z]})=>x>-106.5&&x<-86&&z>-609.5&&z< -532.1))continue;
      if(stone && ![100,149,67,3,11].includes(tri[0].col[0]))continue;
      skip.add(i); count++;
    }
    assert.equal(count,stone?1022:10,'review Haechi entrance geometry');
    const [l,r,a,b,top]=square.coll[0];
    rim(add,glow,[l+X,r+X,a+Z,b+Z,top+Y]);
  }

  // Top skins and their walk polygons use identical corners and heights.
  function platform(outline,d) {
    const pts=outline.map(([x,z])=>[+(x-X).toFixed(3),+(z-Z).toFixed(3)]);
    square.plat.push({pts,d:+d.toFixed(3)});
  }
  function deck(bounds,d,col,shade=false) {
    const pts=ring(bounds), tiles=[[pts[0],pts[1],pts[2]],[pts[0],pts[2],pts[3]]];
    fit(tiles,d,(a,b,c)=>{
      const ind=[a,b,c].map(pt=>{
        const [x,,z]=pt, u=(x-drift*(z+570)-bounds[0])/(bounds[1]-bounds[0]);
        const tint=shade ? col.map(k=>Math.round(k*(.72+.28*u))) : col;
        return add(pt,slope(x,z),tint,4.8,col[0]);
      });
      add.face(...ind);
    });
  }
  const run=ribbons(add);
  function sides(outline,d,base,step=true) {
    const normals=step?[west,south,east,north]:[west,south,east,south,west,south,east,north];
    // Lit bevels face the lower walk. Do not light the back of the subway.
    for(const [i,n] of normals.entries()) {
      const a=outline[(i+1)%outline.length], b=outline[i];
      const lamp=step?i===2:i===1||i===5;
      if(glow && lamp) {
        if(step)run(a,b,[[0,d-.051,[232,213,173]],[0,d-.015,[239,226,190]],[-.029,d,[239,230,206]],
          [-.075,d,[232,225,201]],[-.094,d-.014,[211,191,161]]],[.38,.925,0]);
        else run(a,b,[[0,d-.103,[229,201,142]],[0,d-.038,[242,224,184]]],n);
      }
      if(stone){
        const edge=lamp?(step?d-.047:d-.097):d-.027;
        run(a,b,[[0,base-.014,[54,52,48]],[0,edge,[129,128,124]]],n);
        if(!step||!lamp)run(a,b,[[0,lamp?d-.043:edge,[154,151,143]],[0,d,[220,219,206]]],n);
      }
    }
  }
  for(const [i,q] of steps.entries()) {
    const d=rise(i);
    if(pave) {
      platform(ring(q),d);
      // Hollow out the next tier instead of baking five overlapping slabs.
      const [l,r,a,b]=q, color=[229,227,222], next=steps[i+1];
      if(next) {
        const [u,v,c,f]=next;
        deck([l,r-.075,a,c],d,color);
        deck([l,r-.075,f,b],d,color);
        deck([l,u+.019,c,f],d,color);
        deck([v-.019,r-.075,c,f],d,color,true);
      } else deck([l,r-.075,a,b],d,color,true);
    } else sides(ring(q),d,d-riser);
  }
  // The cover sits in the south notch, by Admiral Yi. Keep its edge
  // traversable, with a clear central approach from the north.
  if(pave) {
    platform(surround(),.302);
    const [l,r,a,b]=cover, [u,v,c]=recess, n=.306;
    const coping=[144,146,144], tile=[72,81,88];
    // Keep every meeting edge split at the same stations. Otherwise the
    // 9 mm position grid can open hairline cracks around the return.
    const col=[l,l+n,u-n,u,v,v+n,r-n,r], row=[a,a+n,c-n,c,b-n,b];
    for(let j=0;j<row.length-1;j++) for(let i=0;i<col.length-1;i++) {
      const middle=i===3;
      if(middle&&j>=3)continue;
      const rim=i%2===0 || j===0 || j===(middle?2:4);
      deck([col[i],col[i+1],row[j],row[j+1]],.302,rim?coping:tile);
    }
  } else sides(surround(),.302,.13,false);
  if(pave) {
    // Replace transverse markers with longitudinal stone margins.
    deck([-97.34,-96.83,-602.5,-538.32],.146,[100,93,82]);
    deck([-89.24,-88.73,-602.5,-538.32],.146,[100,93,82]);
  }
}

// Along the ramp, turn the module across the path. Separate at actual
// stone joints so the next course can start on a different tile sample.
export function splitRamp(points,emit) {
  const first=Math.floor((Math.min(...points.map(v=>v[2]))+609)/4.8);
  let rest=points;
  for(let i=first;rest.length>=3;i++) {
    const z=-609+4.8*(i+1), left=[],right=[];
    for(let j=0;j<rest.length;j++) {
      const a=rest[j],b=rest[(j+1)%rest.length];
      if(a[2]<=z)left.push(a);
      if(a[2]>=z)right.push(a);
      if((a[2]-z)*(b[2]-z)<0) {
        const p=mix(a,b,(z-a[2])/(b[2]-a[2]));
        left.push(p);right.push(p);
      }
    }
    const phase=[1,3,4,2,3,1,2,4][i%8];
    for(let j=2;j<left.length;j++)emit([left[0],left[j-1],left[j]],phase);
    rest=right;
  }
}

// Both sides of a joint must gain the same vertices before quantization.
// Insert only the matching stations on the outer paving and use an interior
// fan, leaving all other boundary vertices unchanged.
export function alignRim(points,scale,emit) {
  const loop=[];
  for(let i=0;i<3;i++) {
    const a=points[i],b=points[(i+1)%3];
    loop.push(a);
    const lo=Math.max(-609,Math.min(a[2],b[2])),hi=Math.min(-532.68,Math.max(a[2],b[2]));
    if(hi<=lo)continue;
    const inserts=[];
    for(let j=Math.floor((lo+609)/4.8)+1;-609+j*4.8<hi;j++) {
      const z=-609+j*4.8, mid=mix(a,b,(z-a[2])/(b[2]-a[2]));
      if(mid[0]> -106.3 && mid[0]< -86.8)inserts.push(mid);
    }
    loop.push(...(a[2]>b[2]?inserts.reverse():inserts));
  }
  if(loop.length===3)return emit(points,scale);
  const center=points[0].map((v,k)=>(v+points[1][k]+points[2][k])/3);
  for(let i=0;i<loop.length;i++)emit([center,loop[i],loop[(i+1)%loop.length]],scale);
}

export function rampUV(x,z,k) {
  return [(z+609)/4.8,(x-drift*(z+570)+107)/4.8+(k-1)*.25];
}

// One wash in display space, softened when projected onto the ground.
function panelTint(t,w) {
  const lit=.48+.28*Math.cos(t*6.2+w*.7)+.19*Math.sin(t*17+w*1.2);
  const warm=.5+.48*Math.sin(t*8.5+w*.45);
  const dim=(.44+.56*Math.sin(Math.PI*w))*(.67+.33*lit);
  return mix([48,108,172],[169,81,128],warm).map(c=>Math.round(c*dim));
}

export function panelBounce(x,z,amount) {
  const t=(z+602)/68;
  if(t<=0 || t>=1 || x> -87.3 || x< -99)return [amount,amount,amount];
  const dx=Math.max(0,-87.83-x), spread=.65/(1+(dx/3.05)**2)**2;
  const fade=Math.min(1,t*22,(1-t)*22);
  return panelTint(t,.52).map((c,j)=>amount+spread*fade*(c/[145,128,184][j])**2);
}

// The same emissive batch drives the lamps, step lights and idle display.
// Reserve the first texels at solid white for all existing lamps. The wall
// has a broad wash of light only. No animation, text or imported imagery.
export async function panelLight(doc,p,pts,base,step,wall,Z) {
  const {default:sharp}=await import('sharp');
  const width=128,height=16, raw=Buffer.alloc(width*height*3,255);
  const [,,a,b]=wall;
  for(let y=0;y<height;y++)for(let x=8;x<width;x++) {
    const rgb=panelTint((x-8)/(width-9),y/(height-1));
    raw.set(rgb,(y*width+x)*3);
  }
  const uv=pts.flatMap(({q,scale})=>{
    if(!scale)return [0,0];
    const [x,y,z]=q.map((v,j)=>base[j]+v*step);
    return [Math.round(25+226*(z-Z-a)/(b-a)),Math.round(5+242*(y-heightAt(x,z)-.21)/.79)];
  });
  assert(uv.every(n=>n>=0&&n<=255));
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(p.getAttribute('POSITION').getBuffer())
    .setType('VEC2').setArray(new Uint8Array(uv)).setNormalized(true));
  const data=await sharp(raw,{raw:{width,height,channels:3}}).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toBuffer();
  const tex=doc.createTexture('Madang glass').setMimeType('image/jpeg').setImage(data);
  const mat=p.getMaterial();
  mat.setEmissiveTexture(tex);
  mat.getEmissiveTextureInfo().setWrapS(33071).setWrapT(33071);
}

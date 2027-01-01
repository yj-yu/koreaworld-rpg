// Baekhwajeong on the north face of Busosanseong. Compare Commons
// Busosanseong_022.jpg (from below) and Baekhwajeon_Pavilion.jpg (stairs).
import {execFileSync} from 'node:child_process';
import {NodeIO} from '@gltf-transform/core';
import {weld} from '@gltf-transform/functions';
import sharp from 'sharp';
import {addBox,addBlob,addPolyFrustum,addQuad,addStrut,addTri,createHeritageBuilder,
  exportHeritageGlb,latLonToXZ,sampleDemPoints} from './heritage-park-kit.mjs';
import {PNG} from 'pngjs';
import {finishStone} from './stone-grain.mjs';
import {tileCourses} from './tile-courses.mjs';
import {markHeritageGlb} from './heritage-watermark.mjs';

const id='buyeo-busosanseong-nakhwaam';
const {PI,cos,sin,hypot}=Math;
const ry=.46, deck=4.56, landing=3.3, R=2.08;
const rotate=(x,z)=>[x*cos(ry)+z*sin(ry),z*cos(ry)-x*sin(ry)];
const post=(i,r,y)=>[r*cos(i*PI/3),y,r*sin(i*PI/3)];
const surface=(pts,h)=>({pts:pts.map(([x,z])=>rotate(x,z).map(v=>+v.toFixed(4))),h:+h.toFixed(3)});
const rect=(a,d,l,r,h)=>surface([[a,l],[d,l],[d,r],[a,r]],h);
const hex=Array.from({length:6},(_,i)=>post(i,R,0));
const plat=[surface(hex.map(([x,,z])=>[x,z]),deck),rect(-1.32,1.32,3.6,5.74,landing)];
for(let k=0;k<6;k++)plat.push(rect(-.65,.65,1.8+k*.3,2.1+k*.3,deck-.18*(k+1)));
export const baekhwajeong={
  id,name:'부여 부소산성 백화정과 낙화암',enName:'Baekhwajeong and Nakhwaam, Busosanseong Fortress',
  lat:36.29216922,lon:126.91192823,ry,hx:16,hz:17,exR:47,metaR:29,tcR:26,
  maxSkirtY:-9,yOff:0,plat,
  coll:[[-9,9,-8,-2.15,3],[-6,-2.12,-2.15,3.6,3.25],[2.12,6,-2.15,3.6,3.25],
    [-1.17,1.17,-1.92,-1.65,5.3],[-1.17,-.66,1.65,1.93,5.3],[.66,1.17,1.65,1.93,5.3],
    ...[0,2,3,5].map(i=>[-1.04,1.04,1.72,1.9,5.1,ry+(1-i)*PI/3]),
    ...hex.map(([x,,z])=>[x-.15,x+.15,z-.15,z+.15,7.16].map(v=>+v.toFixed(3)))],
  notes:'Original geometry, painted motifs and lighting from scripts/lib/baekhwajeong.mjs. Centre from OpenStreetMap contributors (ODbL), game tile -12,282. References https://ko.wikipedia.org/wiki/백화정 and Wikimedia Commons Busosanseong_022.jpg, Baekhwajeon_Pavilion.jpg and 낙화암.jpg. Estimated scale, orientation, summit outcrop, pines, lighting and lettering. Only the crest of Nakhwaam is modelled.'
};

const red=0x9c4137,ochre=0xc47843,ink=0x392d29,green=0x237666,teal=0x439887;
const blue=0x245278,cream=0xf1d8a3,tile=0x484952,wood=0x98563a;
const frustum=(b,x,z,y,h,r,s,col,n=12)=>addPolyFrustum(b,{cx:x,cz:z,y0:y,y1:y+h,r0:r,r1:s,sides:n,hex:col,capBot:true,angleOff:0});
const bar=(b,a,d,r,c)=>addStrut(b,a,d,r,c);
const mix=(a,d,t)=>a.map((x,i)=>x+(d[i]-x)*t);

// Each hip rises above a curved eave. Keep the tile channels parallel
// within each panel and separate the soffit from the grey tile surface.
function roof(b,uv){
  const point=(i,t,r,dy=0)=>{
    const y=7.31+1.83*(1-r)**1.65+.35*((2*t-1)*r)**2+dy;
    return mix(post(i,3.59*r,y),post(i+1,3.59*r,y),t);
  };
  for(let i=0;i<6;i++){
    for(let j=0;j<12;j++){
      const u=j/12,v=(j+1)/12;
      for(let k=1;k<=6;k++){
        const r=k/6,s=k===1?.034:(k-1)/6;
        const corners=[[u,s],[v,s],[v,r],[u,r]];
        addQuad(b,...corners.map(([t,f])=>point(i,t,f)),0xffffff,1);
        for(const [t,f] of corners)uv.push((t-.5)*f*2.8,f*1.9);
        if(k>=4)addQuad(b,...corners.map(([t,f])=>point(i,t,f,-.22)),green);
      }
      for(const [lo,hi,col] of [[-.24,-.15,red],[-.15,-.095,cream],[-.095,0,tile]]){
        addQuad(b,point(i,u,1,lo),point(i,v,1,lo),point(i,v,1,hi),point(i,u,1,hi),col);
      }
      const t=(u+v)/2;
      bar(b,point(i,t,.59,-.3),point(i,t,1,-.25),.073,j%2?green:teal);
      const cap=(a,h)=>point(i,a,1.007,h);
      addQuad(b,cap(t-.015,-.305),cap(t+.015,-.305),cap(t+.015,-.19),cap(t-.015,-.19),cream);
    }
    for(let k=0;k<10;k++){
      const a=point(i,0,k/10,.056),d=point(i,0,(k+1)/10,.056);
      bar(b,a,d,.123,tile);
      bar(b,point(i,0,k/10,.155),point(i,0,(k+1)/10,.155),.049,0x82808a);
    }
    bar(b,point(i,0,.51,-.32),point(i,0,1,-.29),.137,red);
  }
  for(const [y,h,r,s,c] of [[9,.21,.32,.24,tile],[9.21,.09,.28,.26,0x68696e],
    [9.3,.19,.125,.19,tile],[9.49,.15,.19,.07,tile],[9.64,.19,.074,.018,tile]])
    frustum(b,0,0,y,h,r,s,c);
}

function pavilion(b,panels){
  // Six granite shoes and continuous vermilion posts supporting an open deck.
  frustum(b,0,0,deck-.26,.26,R,R,wood,6);
  frustum(b,0,0,7.02,.23,2.39,2.39,green,6);
  for(let i=0;i<6;i++){
    const [x,,z]=hex[i];
    frustum(b,x,z,2.31,.92,.215,.182,0xd0bea1);
    frustum(b,x,z,3.2,3.93,.147,.131,red,16);
    for(const [y,c] of [[6.63,blue],[6.7,teal],[6.77,ochre],[6.84,green],[6.91,red]])
      frustum(b,x,z,y,.07,.154,.154,c);
    const edge=(t,y,r=R)=>mix(post(i,r,y),post(i+1,r,y),t);
    const rail=(y,r,w,c,l=0,h=1)=>bar(b,edge(l,y,r),edge(h,y,r),w,c);
    rail(4.29,R,.157,red);
    for(const [y,c,w,r] of [[6.83,red,.097,R],[6.97,green,.122,R+.06],[7.11,red,.088,R+.17],[7.18,ochre,.043,R+.24]])
      rail(y,r,w,c);
    // Five lotus panels per bay. Leave the south bay open at the stair.
    for(const [l,h] of i===1?[[0,.18],[.82,1]]:[[0,1]]){
      rail(4.61,R,.084,red,l,h);
      rail(5.08,R,.072,red,l,h);
      const n=i===1?1:5;
      for(let j=0;j<n;j++){
        const a=l+(h-l)*j/n,d=l+(h-l)*(j+1)/n;
        panels(1,[edge(a,4.64),edge(d,4.64),edge(d,5.04),edge(a,5.04)]);
        bar(b,edge(d,4.6),edge(d,5.09),.057,red);
      }
    }
    // Painted bracket arms, radial ceiling beams and six floral coffers.
    for(let k=0;k<3;k++){
      bar(b,post(i,R-.24,6.86+k*.105),post(i,R+.33+k*.2,6.86+k*.105),.096,[teal,red,green][k]);
      rail(6.91+k*.1,R+.23+k*.14,.063,k===1?ochre:teal,-.102,.102);
    }
    bar(b,[0,6.96,0],post(i,R,6.96),.067,red);
    bar(b,post(i,.73,6.95),post(i+1,.73,6.95),.062,ochre);
    panels(2,[edge(.16,7.006,1.03),edge(.84,7.006,1.03),edge(.72,7.006,1.88),edge(.28,7.006,1.88)]);
    if(i===1||i===4){
      rail(6.79,R+.32,.13,ink,.085,.915);
      addQuad(b,edge(.08,6.46,R+.518),edge(.92,6.46,R+.518),edge(.92,7.105,R+.403),edge(.08,7.105,R+.403),ink);
      panels(0,[edge(.09,6.48,R+.53),edge(.91,6.48,R+.53),edge(.91,7.09,R+.42),edge(.09,7.09,R+.42)]);
    }
  }
  for(let i=-6;i<=6;i++){
    const z=i*.268,w=R-Math.abs(z)/Math.sqrt(3);
    addBox(b,-w,w,deck-.02,deck+.006,z-.13,z+.13,i%2?0x99583d:0xac6847);
  }
  for(let k=0;k<6;k++){
    const y=deck-.18*(k+1),z=1.8+k*.3;
    addBox(b,-.67,.67,y-.16,y,z,z+.306,wood);
  }
  for(const s of [-1,1]){
    bar(b,[s*.65,4.45,1.73],[s*.65,3.22,3.72],.117,red);
    bar(b,[s*.65,5.11,1.8],[s*.65,3.99,3.66],.068,red);
    bar(b,[s*.65,3.27,3.58],[s*.65,4.14,3.58],.087,red);
  }
}

function cliff(b,pine){
  const [east,south]=latLonToXZ(baekhwajeong.lat,baekhwajeong.lon);
  const points=[];
  for(let j=-20;j<=16;j+=2)for(let i=-18;i<=18;i+=2){
    const [x,z]=rotate(i,j);
    points.push([east+x,south+z]);
  }
  const dem=sampleDemPoints(points),datum=dem[10*19+9];
  function ground(x,z){
    const u=9+x/2,v=10+z/2,i=Math.floor(u),j=Math.floor(v);
    const row=k=>dem[k*19+i]*(1-u+i)+dem[k*19+i+1]*(u-i);
    return row(j)*(1-v+j)+row(j+1)*(v-j)-datum;
  }
  // Fractured ledges widen into the slope below the rock supporting the posts.
  const colors=[0x776b59,0x706658,0x887a61,0x8b816b,0x706655,0x9e906f];
  const n=36;
  let prev;
  for(const [r,h] of [[2.44,2.91],[3.4,2.74],[4.25,2.1],[5.4,1.93],[6.25,.1],[7.5,-.3],[8.1,-2.73],[9.5,-3.1],[10.1,-5.32],[11.4,-5.8],[12.2,-9.65]]){
    const row=[];
    for(let j=0;j<n;j++){
      const t=2*PI*j/n,l=r*(1+.086*sin(11*t)+.044*cos(9*t+h));
      const x=l*cos(t),z=l*(sin(t)-.16);
      const y=h===-9.65?h:h+.14*sin(j*7+r)+.11*cos(j*3-h);
      const a=[x,y,z];
      row.push(a);
    }
    if(!prev)for(let j=0;j<n;j++)addTri(b,[0,2.96,0],row[(j+1)%n],row[j],0x8f826c);
    if(prev)for(let j=0;j<n;j++){
      const k=(j+1)%n;
      addTri(b,prev[j],prev[k],row[k],colors[(j+Math.floor(r))%6]);
      addTri(b,prev[j],row[k],row[j],colors[(5*j+Math.floor(r))%6]);
    }
    prev=row;
  }
  // Angular spurs, joint shadows and small pockets of vegetation interrupt
  // the horizontal ledges below the pavilion.
  for(let j=0;j<19;j++){
    const angle=-PI*.5+(j-9)*.112;
    const x=8.1*cos(angle),z=8.1*sin(angle)-1.45;
    const high=-.86+.76*cos(j*4.9),d=.65+.56*sin(j*5);
    const pts=(y,f,lean)=>[[x-.82*f,y+.26,z+2],[x-.75*f+lean,y,z-d],
      [x+.32*f+lean,y-.17,z-d-.43],[x+.81*f+lean,y-.46,z-d+.24],[x+.75*f,y-.12,z+2]];
    const top=pts(high,.94,0),base=pts(-6.9,1.32,sin(j)*.82);
    for(let k=0;k<5;k++){
      const l=(k+1)%5;
      addQuad(b,top[k],base[k],base[l],top[l],colors[(k+j)%6]);
      if(k>0&&k<4)addTri(b,top[0],top[k],top[l],colors[(j+3)%6]);
    }
    if(j%4===0)addBlob(b,{x,y:high-.09,z,rx:.71,ry:.32,rz:.74,hex:0x536433,jit:.16,seed:49+j,sub:0});
  }
  // The stair joins an irregular stone landing, with the south end
  // disappearing into the rising DEM along the trail.
  addBox(b,-1.32,1.32,1.2,landing,3.53,5.74,0x97896f);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=(i-2)*.66,z=3.53+j*.736;
    addBox(b,x,x+.654,landing-.02,landing+.012,z,z+.731,colors[(i+2*j)%6]);
  }
  for(const side of [-1,1]){
    for(let j=0;j<11;j++){
      const x=side*(2.28+.59*j+.14*sin(j)),z=3.6-j*.75;
      const y=Math.max(ground(x,z),2.2-j*.31);
      addBlob(b,{x,y:y+.19,z,rx:1.04,ry:1.24+.53*cos(j*4),rz:1.57,
        jit:.23,hex:colors[(j+2)%6],seed:33+j*7+side,sub:1});
    }
    for(let j=0;j<9;j++){
      const x=side*(8.3+3*sin(j*4)+j*.36),z=8-j*2.55;
      pine(b,{x,z,y:Math.max(ground(x,z)-.15,-9.1),scale:1.11+.44*cos(j*3+side),
        leanX:-side*.68,leanZ:.32,seed:75+j*8+side});
    }
    for(let j=0;j<6;j++){
      const x=side*(1.57+.08*j),z=4.3+j*1.18,y=Math.max(ground(x,z),3.2);
      addBox(b,x-.081,x+.081,y-.41,y+1,z-.081,z+.081,0x654233);
      if(j){
        const u=x-side*.08,v=z-1.18;
        for(const lift of [.41,.9])bar(b,[u,Math.max(ground(u,v),3.2)+lift,v],[x,y+lift,z],.077,0x83543b);
      }
    }
  }
  // Leaning pine at the lookout, with spreading, tiered boughs.
  const trunk=[[4.2,1.4,2.9],[4.7,4.9,3.6],[4.54,6.5,4.6],[4.38,8.1,4.92],[3.58,9.8,5.1]];
  for(let i=1;i<trunk.length;i++){
    bar(b,trunk[i-1],trunk[i],.36-i*.046,0x53372a);
    for(let j=0;j<3;j++){
      const [x,y,z]=trunk[i],a=2.1*j+1.8*i;
      const tip=[x+1.61*cos(a),y+.66,z+1.35*sin(a)];
      bar(b,trunk[i],tip,.094,0x674430);
      addBlob(b,{x:tip[0],y:tip[1],z:tip[2],rx:1.24,ry:.53,rz:1.05,hex:0x39592c,sub:1,seed:i*5+j});
    }
  }
}

// Original motifs from concentric petals. The plaque is read right to left.
async function paint(){
  const petals=Array.from({length:8},(_,i)=>'<g transform="rotate('+45*i+')"><ellipse cy="-23" rx="12" ry="21" fill="#eeac8f" stroke="#fff0c4" stroke-width="2"/><ellipse cy="-26" rx="5" ry="13" fill="#cb5347"/></g>').join('');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">'+
    '<rect width="512" height="128" fill="#35291d"/><rect x="6" y="6" width="500" height="116" fill="#efdbab" stroke="#a05635" stroke-width="5"/>'+
    '<text x="256" y="99" text-anchor="middle" font-family="Noto Serif CJK KR" font-weight="bold" font-size="95" fill="#321f21">亭 花 百</text>'+
    '<rect y="128" width="512" height="256" fill="#257c71"/><rect y="256" width="512" height="128" fill="#1a594e"/>'+
    [192,320].map((y,i)=>'<g transform="translate(256 '+y+') scale('+(i?1.27:.99)+')">'+petals+'<circle r="13" fill="#e79d34" stroke="#a73d25" stroke-width="4"/></g>').join('')+'</svg>';
  return sharp(Buffer.from(svg)).png().toBuffer();
}

export async function buildBaekhwajeong(pine){
  const b=createHeritageBuilder({matteOpts:{rough:.9,metal:0},waterOpts:{rough:.88,metal:0}});
  const uv=[],art=[];
  const panels=(row,corners)=>{
    addQuad(b,...corners,0xffffff,2);
    const l=row===0?.002:.376,r=1-l,y=(128*row+1)/512,t=(128*row+127)/512;
    art.push(r,t,l,t,l,y,r,y);
  };
  cliff(b,pine);
  pavilion(b,panels);
  roof(b,uv);
  const outPath='public/models/heroes/'+id+'.glb';
  const stats=await exportHeritageGlb(b,{outPath,prefix:'baekhwajeong'});
  const io=new NodeIO(),doc=await io.read(outPath);

  finishStone(doc);
  const [body,tiles,sign]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
  // Coloured light ramps preserve vermilion and teal under the eaves.
  // Clamp the dark end so distant leaves never sample the bright end.
  const ramp=new PNG({width:128,height:4});
  const tones=[[1,.32,.18],[.26,.83,.67],[1,.71,.4],[.36,.52,.72]];
  for(let row=0;row<4;row++)for(let i=0;i<128;i++)
    ramp.data.set([...tones[row].map(v=>Math.round(255*(v*i/127)**(1/2.2))),255],4*(128*row+i));
  const light=doc.createTexture('Pavilion light').setImage(PNG.sync.write(ramp)).setMimeType('image/png');
  const mat=body.getMaterial().setExtras({receiveShadow:true}).setEmissiveTexture(light).setEmissiveFactor([.57,.44,.29]);
  mat.getEmissiveTextureInfo().setWrapS(33071).setWrapT(33071);
  const pos=body.getAttribute('POSITION'),wash=[];
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]),r=hypot(x,z);
    const [nx,ny,nz]=body.getAttribute('NORMAL').getElement(i,[]);
    const [red,green,blue]=body.getAttribute('COLOR_0').getElement(i,[]);
    const lit=y>3.1&&y<7.32&&r<3.65;
    const gain=lit?.73+.26*cos(3*x)*cos(2*z):.065+.46*Math.exp(-hypot(x,y-3.2,z-3)/2.8);
    const angle=Math.max(.17,.66+.28*ny+.24*nz-.18*nx);
    const row=r>4||y>7.5||y<1?3:red>green*2?0:green>red*1.3?1:2;
    const value=Math.min(1,gain*angle*Math.max(red,green,blue)*1.45);
    wash.push((.5+127*value)/128,(row+.5)/4);
  }
  body.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(doc.getRoot().listBuffers()[0])
    .setType('VEC2').setArray(new Float32Array(wash)));
  tileCourses(doc,tiles,uv);
  const tex=doc.createTexture('Baekhwajeong plaque and lotus').setImage(await paint()).setMimeType('image/png');
  sign.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(doc.getRoot().listBuffers()[0])
    .setType('VEC2').setArray(new Float32Array(art)));
  sign.getMaterial().setBaseColorTexture(tex).setEmissiveTexture(tex).setEmissiveFactor([.31,.22,.12]);
  for(const texture of doc.getRoot().listTextures()){
    if(texture===tex||texture===body.getMaterial().getEmissiveTexture())continue;
    texture.setImage(await sharp(texture.getImage()).png({palette:true,colours:128,dither:0}).toBuffer());
  }
  await doc.transform(weld());
  await io.write(outPath,doc);
  execFileSync('node_modules/.bin/gltfpack',['-i',outPath,'-o',outPath,'-kn','-km','-ke','-vp','16','-vt','16','-vn','8']);
  stats.bytes=markHeritageGlb(id,outPath);
  return stats;
}

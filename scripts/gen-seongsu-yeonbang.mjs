// Seongsu Yeonbang, 14-gil, Seongsui-ro. The two old factory ranges,
// uncovered beams, projecting galleries and end link follow project 17A08
// (2018) by FHHH FRIENDS. https://fhhhfriends.com/
// The brick return, steel crossing and patterned court were checked against
// street and court photographs published on 2026-11-22 and 2026-11-15
// https://blog.naver.com/PostView.naver?logNo=224487449436
// https://blog.naver.com/PostView.naver?logNo=224477992870
// The tall greenhouse is visible from inside and from the opposite walk
// in views published on 2026-10-09
// https://blog.naver.com/PostView.naver?logNo=224436340845
// Retain all four in-game lots. The east parcel fills part of the real
// court, so shorten the walks. Module count, night lights, openings,
// planting and stair location are estimates for the available space.
// node scripts/gen-seongsu-yeonbang.mjs --write | --check
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk, decodeTerrainTile, quadFlip } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { displayAtlas, retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail } from './lib/retail-install.mjs';

const id='seongsu-yeonbang';
const {abs,atan2,cos,floor,hypot,min,max,PI,round,sin,sqrt}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const frac=x=>x-floor(x);

export function factorySite(){
  const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
  const raw=readFileSync('public/chunks/c_13_5.bin');
  const {buildings}=decodeChunk(Uint8Array.from(raw).buffer);
  function lot(j,coords){
    const b=buildings[j];
    assert.deepEqual(Array.from(b.pts,v=>round(v*10)),coords,'review court edge '+j);
    return Array.from({length:b.pts.length/2},(_,i)=>[b.pts[2*i],b.pts[2*i+1]]);
  }
  const east=lot(371,[69754,27673,69880,27721,69836,27842,69708,27793]);
  const south=lot(372,[69634,27773,69598,27885,69457,27835,69473,27788,69478,27791,69505,27733]);
  const annex=lot(373,[69835,27853,69795,27965,69597,27891,69641,27774]);
  const p=lot(374,[69575,27477,69924,27613,69888,27714,69541,27579]);
  assert.deepEqual(buildings.slice(371,375).map(b=>[b.k,b.h,b.flags]),
    [[2,7,28],[6,12,36],[6,11.8,44],[3,11.8,4]]);
  const mean=i=>p.reduce((s,v)=>s+v[i],0)/p.length;
  const x=mean(0),z=mean(1),dem=heightAt(x,z);
  // All ground floors and existing rooftop collision remain active.
  return {p,east,south,annex,x,z,dem,origin,fitHeight(){}};
}

// The brick, handrails and paving do not emit light. Keep a single
// black sample for them and a separate, smaller row for the lit windows.
function factoryAtlas(){
  const {cell,uv,png}=displayAtlas(512,256,{paired:false});
  const black=[0,0,0],coord={};
  const hash=(i,j)=>{
    let h=Math.imul(i+813,1774153)^Math.imul(j-831,42793051);
    h=Math.imul(h^(h>>>13),19349663);
    return ((h^(h>>>16))&255)/255;
  };
  const shade=(rgb,k)=>rgb.map(c=>max(0,min(255,round(k*c))));
  function part(name,x,y,w,h,fn,channel=0){
    // Integrate across the texel to keep mortar lines and mullions
    // continuous as the camera approaches along the diagonals.
    const du=.25/(w-4),dv=.25/(h-4);
    cell(name,x,y,w,h,(u,v,i,j)=>{
      const a=fn(u-du,1-v-dv,i,j)[channel],b=fn(u+du,1-v-dv,i,j)[channel];
      const c=fn(u-du,1-v+dv,i,j)[channel],d=fn(u+du,1-v+dv,i,j)[channel];
      return [a.map((s,k)=>round((s+b[k]+c[k]+d[k])/4))];
    });
    const [[l,b],[,t],,[r]]=uv(name);
    return (u,v)=>[mix(l,r,u),mix(b,t,v)];
  }
  const dark=part('off',476,244,16,12,()=>[black])(.5,.5);
  const lit=part('on',492,244,16,12,()=>[[255,201,118]])(.5,.5);
  function tile(name,x,y,w,h,fn,glow){
    const base=part(name,x,y,w,h,fn);
    const emit=glow && part(name+'Glow',...glow,fn,1);
    const night=name==='lamp'?lit:dark;
    coord[name]=(u=.5,v=.5)=>[...base(u,v),...(emit?emit(u,v):night)];
  }
  // Hand laid running bond. Mortar and dark arrises survive a wet evening.
  function brick(cols,rows,clay){
    return (u,v,i,j)=>{
      const fx=u*cols+floor(v*rows)%2*.5,fy=v*rows;
      const x=frac(fx),y=frac(fy),m=hash(floor(fx),floor(fy));
      const grain=.948+.1*hash(i,j),bed=min(x*2.41,y);
      if(bed<.104)return [shade([168,148,130],grain*(.87+.28*m)),black];
      const shadow=bed<.176?.65:min((1-x)*2,1-y)<.099?1.163:1;
      const streak=.909+.088*hash(floor(u*29),3)+.055*hash(floor(u*33),floor(v*5));
      return [shade(clay,shadow*grain*streak*(.851+m*.352)),black];
    };
  }
  tile('bond',0,0,176,160,brick(10,22,[166,99,81]));
  tile('soot',176,0,88,160,brick(5,22,[130,77,66]));
  tile('rust',264,0,88,160,brick(5,22,[184,112,83]));
  const stone=(color)=>(u,v,i,j)=>{
    const salt=hash(i,j),run=hash(floor(u*38),floor(v*4)),lip=min(v,1-v,u,1-u);
    return [shade(color,(.852+.139*salt+.083*run)*(lip<.015?.69:lip<.038?1.05:1)),black];
  };
  tile('beam',400,176,32,48,stone([203,149,117]));
  tile('pier',432,176,32,48,stone([184,125,106]));
  tile('soffit',464,176,48,48,stone([124,115,100]));
  tile('board',352,112,80,64,(u,v,i,j)=>{
    const y=frac(v*8);
    const m=hash(5,floor(v*8)),g=hash(i,j);
    return [shade([154,108,73],(y<.1?.43:.8+.24*m)+g*.09+.084*sin(v*231+u*8)),black];
  });
  tile('grate',432,112,80,64,(u,v)=>{
    const bar=frac(u*18)<.22||frac(v*10)<.2;
    return [bar?[181,176,160]:[77,76,74],black];
  });
  // Each window has a separate transom, an interior and a reflected street.
  for(let n=0;n<8;n++)tile('pane'+n,(n%4)*88,160+floor(n/4)*48,88,48,(u,v,i,j)=>{
    const sky=n>=4,t=frac(u*3),g=hash(i,j),jamb=t<.049||t>.962;
    const shadeTop=sky?.766:.693;
    const bar=abs(v-shadeTop)<.014||(sky&&abs(v-.37)<.007);
    if(jamb||bar)return [shade(sky?[109,116,116]:[62,58,54],.78+.28*g),black];
    const x=frac(u+n*.257+v*.088),k=hash(floor(x*11),n);
    const glint=x<.026?.28:x<.383?.078:0;
    const sill=v<.08||v<.287&&k>.32;
    const rafter=sky&&abs(u-mix(.5,n%2?.15:.91,v))<.012;
    const light=!sky&&v>.844&&v<.877&&x<.418;
    const leaf=sky&&v<.48*k&&k>.4;
    const bulb=sky&&v>.44&&v<.69&&hypot(t-.5,v-.48-.12*k)<.043;
    const base=light||bulb?[249,221,166]:rafter?[85,94,91]:sill?[83,69,56]:
      leaf?[74,97,74]:sky?[124,151,165]:v>shadeTop?[99,104,105]:[73,82,84];
    const dim=light||bulb?1:sill?.24:rafter||leaf?.048:.58;
    const lit=[.29,.96,.18,.68,.54,.86,.48,.75][n];
    return [shade(base,.83+.128*g+glint+.241*v),
      shade(sky?[249,200,130]:[242,169,92],lit*dim*(.53+.42*k))];
  },[352+n%4*40,floor(n/4)*32,40,32]);
  // The arch and diamond repeat underfoot is UV mapped *after* the
  // rectangle is split along the landscape triangles.
  tile('terrazzo',352,64,160,48,(u,v,i,j)=>{
    const x=2*abs(frac(u*2)-.5),y=2*abs(v-.5);
    const k=hash(i,j),warm=u<.5;
    const ink=warm?[176,102,80]:[105,118,137];
    const fill=warm?[104,113,131]:[216,188,138];
    const rgb=y>.806?[209,172,95]:y>.721?[116,110,102]:x<.26&&y<.611?[218,215,201]:
      x<.58&&y<.69?ink:x+y<1.1?fill:[190,181,167];
    return [shade(rgb,.76+.38*k),black];
  });
  tile('gravel',352,224,36,32,(u,v,i,j)=>[shade([155,143,125],.61+.74*hash(i,j)),black]);
  tile('pavers',388,224,52,32,(u,v,i,j)=>{
    const d=min(frac(u*4),frac(v*3));
    return [shade([175,164,148],(.837+hash(i,j)*.208)*(d<.08?.407:1)),black];
  });
  // A mottled broadleaf canopy. Undersides sit in shade. Small
  // overlapping leaves break up the flat faces without alpha sorting.
  tile('canopy',352,176,48,48,(u,v,i,j)=>{
    const leaf=hash(floor(13*u+2*sin(22*v)),floor(11*v+sin(24*u)));
    const tone=.58+.44*v+.17*hash(i,j)+leaf*.44;
    return [shade(leaf>.81?[106,128,68]:leaf>.24?[74,106,65]:[42,74,50],tone),black];
  });
  const solid={
    lip:[204,183,157],rail:[186,181,166],iron:[72,67,59],dark:[52,46,41],
    shadow:[30,33,33],metal:[119,124,123],frame:[213,208,191],cap:[104,99,91],
    lamp:[255,219,150],leaf:[72,100,60],lime:[136,153,85],ivy:[51,80,53],
    ochre:[156,115,49],bark:[95,74,57],mulch:[74,62,50],roof:[114,112,102],
    slate:[102,114,127],grip:[209,164,87],wood:[137,94,65],red:[155,79,62],
  };
  Object.entries(solid).forEach(([key,rgb],i)=>
    tile(key,440+i%8*9,224+floor(i/8)*10,9,10,()=>[rgb]));
  return {png,coord};
}
// u runs southeast along the north range, v across the open yard.
// Walls run left to right as seen from outside, positive depth is out.
export async function factoryMesh({p,east,south,annex,x,z,dem}){
  const {face,detail,finish}=retailMesh(id,x,z,{
    single:true,meshopt:false,receiveShadow:true,unitsPerMetre:400,
    roughness:.69,metallic:.052,detailWithin:110,
  });
  const {coord,png}=factoryAtlas(),far=[],coll=[],plat=[],viewColl=[],viewWalls=[];
  const [dx,dz]=p[2].map((v,i)=>v-p[3][i]);
  const c=dx/hypot(dx,dz),s=dz/hypot(dx,dz);
  const ox=p[3][0],oz=p[3][1];
  const world=(u,h,v)=>[ox+u*c-v*s,h,oz+u*s+v*c];
  const xy=(u,v)=>{
    const [X,,Z]=world(u,0,v);
    return [fixed(X-x),fixed(Z-z)];
  };
  const rect=(l,r,a,b)=>[[l,a],[r,a],[r,b],[l,b]];
  const full=[[0,0],[1,0],[1,1],[0,1]];
  const put=(points,key,st)=>face(points,points.map((_,i)=>coord[key](...(st?st[i]:[]))));
  function strip(point,length){
    const poly=(vs,key,st)=>put(vs.map(a=>point(...a)),key,st);
    const quad=(l,r,y,h,d,k,st=full)=>poly([[l,y,d],[r,y,d],[r,h,d],[l,h,d]],k,st);
    function trim(l,r,y,h,a,b,k,t=k){
      quad(l,r,y,h,b,k);
      poly([[l,y,a],[l,y,b],[l,h,b],[l,h,a]],t);
      poly([[r,y,b],[r,y,a],[r,h,a],[r,h,b]],t);
      poly([[l,h,b],[r,h,b],[r,h,a],[l,h,a]],k);
      poly([[l,y,a],[r,y,a],[r,y,b],[l,y,b]],t);
    }
    // Raised stems and strokes have visible edge returns.
    function edge(l,y,r,h,d,D,w,key,side=key){
      const L=hypot(r-l,h-y),a=(y-h)*w/L/2,b=(r-l)*w/L/2;
      const q=[[l-a,y-b],[r-a,h-b],[r+a,h+b],[l+a,y+b]];
      poly(q.map(p=>[...p,D]),key,full);
      q.forEach((p,i)=>{
        const n=q[(i+1)%4];
        poly([[...p,d],[...n,d],[...n,D],[...p,D]],side);
      });
    }
    return {point,length,poly,quad,trim,edge};
  }
  const walls=p=>p.map(([X,Z],i)=>{
    const [a,b]=p[(i+1)%p.length],L=hypot(a-X,b-Z);
    return strip((u,y,v)=>[a+((X-a)*u+(b-Z)*v)/L,y,b+((Z-b)*u+(X-a)*v)/L],L);
  });
  const north=walls(p),back=walls(south),side=walls(annex),cross=walls(east);
  function endWall(right,v,width){
    return strip((u,y,d)=>world(right-u,y,v-d),width);
  }
  // Closed blocks, including the faces seen from underneath the canopies.
  function box(l,r,a,b,y,h,key,under=key){
    const wall=endWall(r,a,r-l);
    wall.trim(0,r-l,y,h,a-b,0,key,under);
    strip((u,y,d)=>world(l+u,y,b+d),r-l).quad(0,r-l,y,h,0,key);
  }
  // Reuse the rotated walk footprints for camera occlusion. Open railings
  // and low planters need a walking boundary without hiding the courtyard.
  function solid(l,r,a,b,y,h,sight=true){
    if(sight)viewColl.push(coll.length);
    coll.push({pts:rect(l,r,a,b).map(p=>xy(...p)),low:fixed(y),h:fixed(h)});
  }
  const pos=(u,v,h)=>world(u,h,v);
  function cap(l,r,a,b,y,key){
    put([pos(l,b,y),pos(r,b,y),pos(r,a,y),pos(l,a,y)],key,full);
  }
  function skyline(l,r,a,b,h,height,color){
    const [X,Z]=xy((l+r)/2,(a+b)/2);
    far.push(['b',X,h,Z,fixed(r-l),fixed(height),fixed(b-a),fixed(-atan2(s,c)),color]);
  }

  // Only the north factory supplies a distant silhouette. The other three
  // parcels retain their own massing and all their street elevations.
  const roof=11.94;
  skyline(-.03,36.9,-10.47,-.05,-.36,12.3,0x9d6552);
  skyline(2.1,20.9,-8.45,-.6,11.94,2.88,0x929c9c);
  put([3,2,1,0].map(i=>[p[i][0],roof,p[i][1]]),'roof',full);
  viewColl.push(coll.length);
  coll.push({pts:p.map(([X,Z])=>[fixed(X-x),fixed(Z-z)]),low:11.48,h:roof});

  function brick(w,l,r,y,h,d,tone='bond'){
    const n=max(1,round((r-l)/(tone==='bond'?2.26:1.13)));
    const rows=max(1,round((h-y)/1.725));
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++)
      w.quad(mix(l,r,i/n),mix(l,r,(i+1)/n),mix(y,h,j/rows),mix(y,h,(j+1)/rows),d,tone);
  }
  // The retained window pattern is set back inside brick breasts. A
  // coloured edge return catches the sun from either end of the yard.
  function windowBay(w,l,r,y,h,which){
    w.quad(l,r,y,h,.075,'iron');
    w.quad(l+.057,r-.057,y+.061,h-.051,.091,'pane'+which);
    w.trim(l-.071,r+.071,y-.083,y,.061,.219,'lip','iron');
    for(const [a,b] of [[l-.108,l+.024],[r-.024,r+.108]])
      w.trim(a,b,y,h,.046,.145,'iron','dark');
    w.quad(l,r,y+.676*(h-y),y+.676*(h-y)+.051,.126,'iron');
    detail(()=>{
      w.trim(l-.122,r+.122,h,h+.088,.05,.218,'pier','dark');
      w.trim((l+r)/2-.026,(l+r)/2+.026,y,h,.083,.144,'iron');
    });
  }
  const floors=[4.68,8.31];
  function galleryWall(w,n,top,base=4.342){
    const width=w.length/n;
    for(let i=0;i<n;i++){
      const a=i*width,b=a+width;
      for(let j=0;j<2;j++){
        const y=floors[j],h=j?top:floors[1],sill=y+((i+2*j)%3===1?.54:.055);
        const l=a+.31,r=b-.31;
        brick(w,a,b,j?y:base,h,.053);
        // Keep the projecting sign attached to a brick pier. Even its
        // rear 12 cm must clear the muntins on the second storey.
        const blade=w===north[2]&&i===1&&!j;
        if(blade){
          windowBay(w,l,4.44,sill,h-.51,2);
          windowBay(w,5.93,r,sill,h-.51,1);
        }else windowBay(w,l,r,sill,h-.51,(i+j*3)%4);
        if(!blade&&sill>y+.3)w.trim(l,r,y+.046,sill-.068,.078,.131,'soot');
        w.trim(b-.147,b+.011,j?y:base,h,.041,.236,'pier','soot');
      }
    }
    w.trim(-.074,w.length+.08,top-.165,top,-.055,.241,'cap','dark');
  }
  galleryWall(north[2],11,roof);
  galleryWall(back[5],4,12.45,4.836);
  // Stop short of the party wall and both high perpendicular shop signs.
  const eastFront=side[3],gapW=eastFront.length;
  galleryWall(strip((u,y,d)=>eastFront.point(u+.11,y,d),gapW-.55),6,13.52,4.55);
  const gate=north[3];
  brick(gate,0,gate.length,4.358,roof,.083);
  gate.trim(-.098,gate.length+.044,roof-.136,roof,-.015,.177,'cap');
  // Raised segmental arch spans the existing glazed shop on the road.
  // Leave the original shop entirely visible below the spring line.
  function arch(w,centre,r,y,half,rise,n){
    const arc=(i,t,d)=>{
      const angle=PI*(1-i/n);
      return [centre+(r+t)*cos(angle),y+(rise+t)*sin(angle),d];
    };
    for(let i=0;i<n;i++){
      const finish=i%3===1?'beam':'rust';
      w.poly([arc(i,0,.185),arc(i+1,0,.185),arc(i+1,half,.185),arc(i,half,.185)],finish,full);
      w.poly([arc(i,0,.08),arc(i+1,0,.08),arc(i+1,0,.185),arc(i,0,.185)],'dark');
      w.poly([arc(i,half,.185),arc(i+1,half,.185),arc(i+1,half,.08),arc(i,half,.08)],'lip');
    }
  }
  arch(gate,gate.length*.48,2.47,4.375,.32,1.69,25);
  // Recesses in the staggered screen of headers over the old arch.
  gate.quad(2.23,8.16,7.04,9.89,.105,'soot');
  detail(()=>{
    for(let i=0;i<15;i++)for(let j=0;j<10;j++){
      const l=2.333+.371*i+.179*(j%2),y=7.165+.258*j;
      gate.quad(l,l+.193,y,y+.106,.116,'shadow');
      gate.quad(l,l+.193,y,y+.026,.13,'beam');
    }
  });
  // This side of the south wing has an open ground storey in the game.
  // Its brick screen starts above it, with the west corner kept bare.
  const flanking=back[4];
  brick(flanking,0,flanking.length,4.82,12.45,.078);
  flanking.trim(-.04,flanking.length+.065,12.328,12.45,-.037,.167,'cap');
  for(let i=0;i<5;i++){
    const l=.403+i*1.1;
    flanking.quad(l,l+.803,10.88,11.56,.094,'soot');
    for(let j=0;j<4;j++)
      flanking.quad(l,l+.803,10.937+j*.149,11.01+j*.149,.129,'shadow');
  }
  // The rear service lane and the east end are visible from adjoining streets.
  for(const [w,n] of [[north[0],11],[north[1],3]]){
    const L=w.length;
    for(let i=0;i<n;i++){
      const a=i*L/n,b=(i+1)*L/n;
      brick(w,a,b,4.37,roof,.059);
      for(const y of floors)windowBay(w,a+.529,b-.529,y+.965,y+2.76,(i+1)%4);
    }
    w.trim(-.076,L+.072,roof-.13,roof,-.066,.191,'cap');
  }
  // An existing low shop closes the yard on the map. Keep the shop and
  // only fit the portion of its blank top wall facing the galleries.
  const closing=cross[3];
  brick(closing,0,closing.length,4.321,6.77,.053,'soot');
  for(let i=0;i<4;i++)windowBay(closing,.45+i*3.13,2.73+i*3.13,4.89,6.43,i);
  closing.trim(-.11,closing.length+.11,6.7,6.86,-.068,.23,'cap');
  // The greenhouse is a real pitched volume. The panes on each slope
  // return light differently from the upright row beneath the eaves.
  const lo=2.1,hi=20.9,deep=-8.45,near=-.6,mid=(deep+near)/2;
  const spring=13.57,ridge=14.82;
  function lantern(l,r,z,peak,orientation){
    const ends=orientation>0?[l,r]:[r,l];
    const point=(t,b)=>world(t,mix(spring,ridge,b),mix(z,mid,b));
    const [a,b]=ends;
    put([point(a,0),point(b,0),point(b,1),point(a,1)],'pane'+peak,full);
    const lip=orientation*.06;
    put([world(a,spring-.098,z+lip),world(b,spring-.098,z+lip),
      world(b,spring+.01,z+lip),world(a,spring+.01,z+lip)],'frame');
    const pane=[world(a,roof,z),world(b,roof,z),point(b,0),point(a,0)];
    put(pane,'pane'+peak,full);
    detail(()=>{
      const rib=(t,b)=>world(t,mix(spring,ridge,b)+.044,mix(z,mid,b)+lip*(1-b));
      for(const t of [l,(l+r)/2]){
        const e=orientation*.065;
        put([rib(t,0),rib(t+e,0),rib(t+e,1),rib(t,1)],'frame');
        put([world(t,roof,z+lip),world(t+e,roof,z+lip),rib(t+e,0),rib(t,0)],'frame');
      }
      put([rib(a,.51),rib(b,.51),rib(b,.526),rib(a,.526)],'metal');
    });
  }
  for(let j=0;j<10;j++){
    const l=mix(lo,hi,j/10),r=mix(lo,hi,(j+1)/10);
    lantern(l,r,near,4+j%4,1);
    lantern(l,r,deep,4+(j+3)%4,-1);
  }
  for(const [u,d] of [[lo,-1],[hi,1]]){
    const w=strip((v,y,r)=>world(u+d*r,y,mid-d*v),near-deep),t=near-mid;
    for(let i=0;i<4;i++){
      const a=-t+i*t/2,b=a+t/2;
      w.quad(a,b,roof,spring,0,'pane'+(i+4));
      w.trim(a-.048,a+.048,roof,ridge-abs(a)*1.25/t,0,.052,'frame');
    }
    w.poly([[-t,spring,0],[t,spring,0],[0,ridge,0]],'pane6',[[0,0],[1,0],[.5,1]]);
    w.trim(-t,t,spring-.065,spring+.04,-.021,.061,'iron');
    for(const e of [-1,1])w.edge(0,ridge,t*e,spring,-.023,.071,.094,'frame');
  }
  box(lo-.052,hi+.052,mid-.093,mid+.093,ridge-.049,ridge+.039,'metal');
  solid(lo,hi,deep,near,roof,spring);
  const [rx,rz]=xy(0,mid);
  for(const [a,b,dir] of [[deep,mid,1],[mid,near,-1]]){
    // The ridge is the first edge on each half. A walker can still
    // stand on the sloping glass while the end gable shields the camera.
    const m=dir*(ridge-spring)/(near-mid);
    viewColl.push(coll.length);
    coll.push({pts:rect(lo,hi,mid,dir>0?a:b).map(q=>xy(...q)),
      low:spring,h:ridge,fall:[fixed(ridge-spring),fixed(near-mid)]});
    plat.push({pts:rect(lo,hi,a,b).map(q=>xy(...q)),slope:[ridge,fixed(c*m),-rz,fixed(-s*m),-rx]});
  }
  function deck(l,r,a,b,y,depth,k){
    box(l,r,a,b,y-depth,y,'soffit','cap');
    cap(l,r,a,b,y+.004,k);
    solid(l,r,a,b,y-depth,y);
    plat.push({pts:rect(l,r,a,b).map(q=>xy(...q)),h:y});
  }
  const [floor2,floor3]=floors;
  const outer=2.22,opposite=12.51;
  // One gallery on the open brick side, two on the greenhouse side.
  for(const y of floors){
    deck(.27,23.18,-.013,outer,y,.218,'board');
    box(.27,23.18,outer-.09,outer+.038,y-.245,y+.006,'lip');
    box(.27,23.18,-.038,.01,y-.236,y,'iron');
  }
  deck(2.32,23.18,opposite,14.63,floor2,.217,'board');
  box(2.32,23.18,opposite-.047,opposite+.11,4.42,4.687,'lip');
  // The first southern parcel recedes from the line of the gallery.
  // A tapered infill covers this gap without sealing the passage beneath.
  const fill=[[2.32,14.63],[15.61,14.63],[15.61,14.74],[2.32,15.68]];
  put(fill.slice().reverse().map(q=>pos(...q,floor2)),'board',full);
  put(fill.map(q=>pos(...q,4.47)),'soffit',full);
  const wedge=fill.map(q=>xy(...q));
  viewColl.push(coll.length);
  coll.push({pts:wedge,h:floor2,low:4.47});
  plat.push({pts:wedge,h:floor2});
  deck(2.34,3.87,outer,opposite,floor2,.205,'grate');
  deck(20.61,23.18,outer,opposite,floor2,.182,'grate');
  // These trusses clear the existing blade at u=5.17. Leave the other
  // shopfronts open, including the small shop at the closed end.
  for(const u of [2.33,18.26,22.65]){
    const girder=[u-.17,u+.17,.101,opposite+1.92,4.186,4.457];
    box(...girder,'beam','pier');
    solid(...girder);
    for(const v of [1.91,opposite+.18]){
      const [X,,Z]=world(u,0,v);
      const base=heightAt(X,Z)-dem;
      const top=v<3?11.92:12.37;
      box(u-.18,u+.18,v-.183,v+.183,base-.13,top,'beam','pier');
      box(u-.22,u+.22,v-.225,v+.225,base-.09,base+.232,'soffit');
      solid(u-.179,u+.179,v-.183,v+.183,base-.12,top);
      for(const y of [4.17,8.12,11.81]){
        box(u-.198,u+.198,v-.201,v+.201,y-.171,y+.035,'pier');
      }
    }
  }
  // Exposed columns keep the courtyard open to the street.
  for(const u of [6.87,11.38,15.03]){
    const v=opposite+.18;
    box(u-.167,u+.167,v-.167,v+.167,-.19,12.34,'beam','pier');
    solid(u-.167,u+.167,v-.167,v+.167,-.19,12.34);
    box(u-.167,u+.167,opposite-.18,14.92,4.162,4.475,'beam','pier');
    box(u-.14,u+.14,opposite-.13,14.83,8.063,8.337,'beam','pier');
    if(u===15.03)continue;
    box(u-.14,u+.14,1.78,2.056,-.18,11.914,'beam','pier');
    solid(u-.14,u+.14,1.78,2.056,-.18,11.914);
  }
  box(2.15,22.82,opposite+.03,opposite+.35,8.061,8.321,'beam','pier');
  box(2.15,22.82,opposite+.031,opposite+.352,11.958,12.355,'beam','pier');
  box(2.16,22.84,1.747,2.091,11.533,11.919,'beam','pier');
  for(const u of [2.33,18.26,22.65,6.87,11.38]){
    box(u-.142,u+.142,.067,2.196,11.527,11.856,'beam','pier');
    box(u-.14,u+.14,opposite+.11,15.22,11.917,12.273,'beam','pier');
  }
  for(const v of [.593,opposite+1.3])for(let i=0;i<7;i++){
    const a=3.176+i*2.937;
    box(a,a+.809,v,v+.156,4.403,4.438,'metal','lamp');
  }

  // Continuous top and bottom rails. The upright pattern belongs to the
  // near index range, so it cannot shimmer from the end of the street.
  function rail(l,a,r,b,y,rise=0,sight=false){
    const L=hypot(r-l,b-a),dx=(r-l)/L,dz=(b-a)/L;
    const w=strip((u,h,d)=>world(l+dx*u-dz*d,h,a+dz*u+dx*d),L);
    const count=Math.ceil(L/1.4);
    function bar(u,r,H,D){
      w.quad(u,r,H,H+D,.013,'rail');
      w.poly([[r,H,-.013],[u,H,-.013],[u,H+D,-.013],[r,H+D,-.013]],'rail');
    }
    for(const [t,d] of [[.125,.048],[1.039,.066]]){
      for(const side of [1,-1]){
        const k=.029*side;
        const q=[[0,y+t,k],[L,y+rise+t,k],[L,y+rise+t+d,k],[0,y+t+d,k]];
        w.poly(side>0?q:q.reverse(),t>1?'rail':'metal');
      }
      w.poly([[0,y+t+d,.029],[L,y+rise+t+d,.029],[L,y+rise+t+d,-.029],[0,y+t+d,-.029]],'frame');
    }
    for(let i=0;i<=count;i++){
      const u=L*i/count,h=y+rise*i/count;
      w.trim(u-.025,u+.025,h-.046,h+1.045,-.025,.025,'rail','metal');
    }
    detail(()=>{
      const n=Math.ceil(L/count/.175);
      for(let i=0;i<count*n;i++)if(i%n){
        const u=L*i/(n*count),h=y+rise*i/(n*count);
        bar(u-.014,u+.014,h+.155,.895);
      }
    });
    if(!rise)solid(min(l,r)-.03,max(l,r)+.03,min(a,b)-.03,max(a,b)+.03,y,y+1.078,sight);
  }
  for(const [l,r] of [[.3,2.34],[3.87,16.015],[17.63,20.61]])rail(l,2.12,r,2.12,floor2);
  rail(.32,2.133,23.07,2.133,floor3);
  for(const y of floors)for(const u of [.34,23.13])rail(u,.23,u,outer,y);
  rail(3.87,opposite+.079,20.61,opposite+.079,floor2);
  for(const u of [2.39,3.814,20.67,23.084])rail(u,outer,u,opposite,floor2);
  rail(2.38,opposite,2.38,15.4,floor2);
  rail(23.13,opposite,23.13,14.38,floor2);

  // One straight flight in the open part of the court reaches both links.
  // Tread surfaces are exact in the simulation, even under a low frame rate.
  const start=8.82,run=.288,steps=25,stop=start+steps*run,edge=3.734;
  const base=.128,rise=(floor2-base)/steps;
  const [tx,tz]=xy(start,outer);
  const stair=rect(start,stop,outer,edge);
  plat.push({pts:stair.map(q=>xy(...q)),slope:[
    base+rise,s*rise/run,-tz,c*rise/run,-tx,rise,
  ]});
  for(let i=0;i<steps;i++){
    const u=start+i*run,h=base+(i+1)*rise;
    box(u,u+run,outer,edge,h-.226,h,'soffit','cap');
    cap(u,u+.047,outer,edge,h+.004,i%6===0?'grip':'lip');
    // Permit walking beneath the higher part of the stairs.
    // A rounded collider must stay just below the unrounded tread, or
    // a descending runner treats the rounded top as a roof and falls.
    solid(u+.003,u+run-.003,outer,edge,h-.226,h-.003);
  }
  for(const v of [outer+.061,edge-.056]){
    rail(start,v,stop,v,base+.127,floor2-base);
    // The outside rail crosses the view from below. The open inner
    // balustrade would shorten the view along the gallery.
    for(let i=0;i<5;i++){
      const u=start+i*5*run,h=base+i*5*rise;
      solid(u,u+5*run,v-.019,v+.019,h,h+5*rise+1.08,v>edge-.1);
    }
    const w=strip((u,h,d)=>world(start+u,h,v+d),stop-start);
    w.edge(0,base-.084,stop-start,floor2-.071,-.082,.082,.204,'iron','metal');
  }
  deck(stop,17.63,outer,edge,floor2,.213,'grate');
  rail(stop,edge-.056,17.63,edge-.056,floor2);
  rail(17.63,outer,17.63,edge,floor2,0,true);

  // Clip the court paving at DEM triangle boundaries, including the
  // diagonal of each 10 m square. A dense rectangular grid alone left
  // the shoes almost 4 cm above the paving at changes of grade.
  const terrain=decodeTerrainTile(Uint8Array.from(readFileSync('public/chunks/height_6_2.bin')).buffer);
  const {cell,x0,z0,n,heights,cover}=terrain;
  const lift=.033;
  function elevation(u,v){
    const [X,,Z]=world(u,0,v);
    return heightAt(X,Z)-dem;
  }
  function cut(poly,side){
    const out=[];
    if(!poly.length)return out;
    let p=poly.at(-1),a=side(p);
    for(const q of poly){
      const b=side(q);
      if(a*b<0)out.push(p.map((v,i)=>mix(v,q[i],a/(a-b))));
      if(b>=0)out.push(q);
      p=q;a=b;
    }
    return out;
  }
  function stonePanel(l,r,a,b,color,layer=lift){
    const points=rect(l,r,a,b).map(([u,v])=>{
      const [X,,Z]=world(u,0,v);
      return [X,Z,(u-l)/(r-l),(v-a)/(b-a)];
    });
    const cols=points.map(p=>floor((p[0]-x0)/cell));
    const rows=points.map(p=>floor((p[1]-z0)/cell));
    for(let i=min(...cols);i<=max(...cols);i++)for(let j=min(...rows);j<=max(...rows);j++){
      // This whole parcel is inland. Revisit the split and elevation
      // function if a future DEM moves a shoreline into the yard.
      assert.ok(i>=0&&i+1<n&&j>=0&&j+1<n&&!quadFlip(heights,cover,j*n+i,n));
      const dx=p=>p[0]-x0-i*cell,dz=p=>p[1]-z0-j*cell;
      let poly=cut(cut(points,dx),dz);
      poly=cut(cut(poly,p=>cell-dx(p)),p=>cell-dz(p));
      for(const sign of [1,-1]){
        const part=cut(poly,p=>sign*(dx(p)+dz(p)-cell));
        for(let k=2;k<part.length;k++){
          const P=part[0],Q=part[k],R=part[k-1];
          if(abs((Q[0]-P[0])*(R[1]-P[1])-(Q[1]-P[1])*(R[0]-P[0]))<.000018)continue;
          const tri=[P,Q,R];
          const unique=new Set(tri.map(([X,Z])=>[round((X-x)*400),round((Z-z)*400)].join()));
          if(unique.size<3)continue;
          put(tri.map(([X,Z])=>[X,heightAt(X,Z)-dem+layer,Z]),color,tri.map(p=>p.slice(2)));
        }
      }
    }
  }
  // A half-height sill eases the 33 mm change onto the original road.
  const main=[.452,23.17,.061,14.522];
  plat.push({pts:rect(.067,main[0],main[2],main[3]).map(q=>xy(...q)),d:.016});
  for(let j=0;j<10;j++)
    stonePanel(.067,main[0],mix(main[2],main[3],j/10),mix(main[2],main[3],(j+1)/10),'gravel',.016);
  plat.push({pts:rect(...main).map(q=>xy(...q)),d:lift});
  for(const [a,b,n,kind] of [
    [.061,2.795,10,'pavers'],[2.795,5.854,9,'gravel'],[5.854,8.894,6,'terrazzo'],
    [8.894,11.97,9,'gravel'],[11.97,14.522,10,'pavers'],
  ])for(let j=0;j<n;j++){
    const l=mix(main[0],main[1],j/n),r=mix(main[0],main[1],(j+1)/n);
    const k=kind==='gravel'&&!(j%3)?'pavers':kind;
    stonePanel(l,r,a,b,k);
  }

  // Curved drip edges, evergreen planting and individual light strings.
  // Planting ends well short of the stair, the shop thresholds, the
  // central axis and the sight lines from the two ends of the footbridge.
  const tones=['ivy','leaf','lime','leaf','ivy','ochre'];
  function crown(u,v,y,w,h,phase,n=6){
    const ring=(k)=>{
      const angle=phase+2*PI*(k%n)/n;
      const rad=w*(.89+.151*cos(angle*3.5+phase));
      return world(u+rad*cos(angle),y+.093*h*sin(angle*2),v+rad*sin(angle));
    };
    const top=world(u+w*.127*sin(phase),y+h,v+.163*w);
    const bottom=world(u,y-h*.86,v);
    for(let k=0;k<n;k++){
      const p=ring(k),q=ring(k+1);
      put([p,top,q],'canopy',[[0,.36],[.5,1],[1,.36]]);
      put([p,q,bottom],'canopy',[[0,.36],[1,.36],[.5,0]]);
    }
  }
  function patch(l,r,v,phase,tree){
    const m=(l+r)/2,w=.666,h=elevation(m,v);
    box(l,r,v-w,v+w,h-.096,h+.153,'mulch','cap');
    for(const t of [-1,1])
      box(l-.03,r+.03,v+t*w-.054,v+t*w+.054,h-.059,h+.191,'soffit');
    solid(l,r,v-w,v+w,h-.15,h+.73,false);
    const n=round((r-l)/.422);
    for(let j=0;j<n;j++){
      const u=mix(l+.25,r-.25,j/(n-1));
      const K=j+phase;
      crown(u,v+.27*cos(2.55*K),h+.545+.153*sin(K*4),.521,.457+cos(K*3)*.137,K);
      detail(()=>{
        crown(u-.124,v-.34*cos(2.55*K),h+.463,.346,.305,3*K);
        for(let k=0;k<7;k++){
          const angle=k*2.4+K,x=u+.2*sin(angle*5),z=v+.5*cos(angle*3);
          const a=world(x-.029,h+.366,z),b=world(x+.029,h+.375,z+.061);
          const c=world(x+.203*sin(angle),h+.98+.144*sin(angle+1.52),z+.14*cos(angle));
          put([a,b,c],tones[(k+K)%6]);
          put([b,a,c],tones[(k+K+1)%6]);
        }
      });
    }
    if(!tree)return;
    // Only the dense centre of each crown limits the view. Flying
    // and walking still use the original planter, not a solid canopy.
    const [X,Z]=xy(m,v),foot=fixed(h);
    viewWalls.push([X-.9,X+.9,Z-.9,Z+.9,foot+2.9,foot+5.83].map(fixed));
    const Y=h+2.763;
    box(m-.074,m+.077,v-.082,v+.076,h+.28,Y+.62,'bark');
    for(let j=0;j<6;j++){
      const a=j*2.4+phase,dx=.807*cos(a),dz=.807*sin(a),ht=Y+.31*j;
      const b=strip((u,y,d)=>world(m+dx*u-d*dz,y,v+dz*u+d*dx),1);
      b.edge(0,Y-1.265+j*.244,1,ht,-.045,.045,.106,'bark');
      crown(m+dx,v+dz,ht+.416,.881,.85,j+phase);
      detail(()=>{
        crown(m+dx*.64,v+dz*.96,ht+.861,.752,.653,j*11+phase);
        for(const t of [-1,1])crown(m+dx*1.51+dz*t*.39,v+dz*1.51-dx*t*.39,
            ht+.535+t*.144,.472,.321,j*11+phase+t,5);
      });
    }
  }
  patch(4.97,6.89,4.674,7,true);
  patch(11.55,14.11,4.87,12,false);
  patch(17.76,19.63,4.868,6,true);
  patch(4.87,8.69,10.225,19,true);
  patch(10.79,13.36,10.18,11,false);
  patch(16.59,19.29,10.171,53,true);
  detail(()=>{
    for(const u of [5.02,10.47,15.98,19.51]){
      const drop=(i)=>4.311-.501*sin(PI*i/12);
      for(let i=0;i<12;i++){
        const v=mix(outer,opposite,i/12),V=mix(outer,opposite,(i+1)/12);
        const h=drop(i),H=drop(i+1);
        const line=[[u-.016,h,v],[u+.016,h,v],[u+.016,H,V],[u-.016,H,V]].map(q=>world(...q));
        put(line,'iron');
        put(line.reverse(),'iron');
        if(i%2){
          box(u-.02,u+.02,v-.018,v+.018,h-.078,h,'iron');
          box(u-.054,u+.054,v-.053,v+.053,h-.185,h-.071,'lamp');
        }
      }
    }
    for(let j=0;j<22;j++){
      const u=4.36+j*.69,a=4.68+(j%5===0?.569:.165);
      crown(u,12.438,a,.351,.41,11+j);
      const m=1+j*7%5;
      for(let k=0;k<m;k++)crown(u-.112*sin(k*2),12.394,a-.282*(1+k),.233-.018*k,.278,k+13+j,5);
    }
  });

  const asset=await finish(await png());
  assert.ok(asset.tris<20000&&asset.buffer.length<1200*1024,
    'review court geometry '+asset.tris+' / '+asset.buffer.length);
  return {asset,coll,far,plat,viewColl,viewWalls};
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const site=factorySite();
  const {asset,coll,far,plat,viewColl,viewWalls}=await factoryMesh(site);
  installRetail(site,{
    id,name:'성수연방',gu:'성동구',r:43,h:14.82,
    near:458,pre:115,ev:236,emissiveNight:.674,walkableRoof:true,keepShopFronts:true,coll,plat,viewColl,viewWalls,
  },asset,far,'Seongsu Yeonbang',far.map(()=>-14));
}

// Janggi on the paving beside the park pond. The arrangement shows
// a possible position for the partly hidden board in the park photo.
import { footprint, workshop } from './north-display-kit.js';
import { spectators } from './north-janggi-spectators.js';
import { seated, pointing } from './north-janggi-coats.js';

const {hypot,sin,cos,PI,min,max,round}=Math;
const dx=11.765,dz=-14.2449,yaw=-150.7,radians=yaw*PI/180;
const c=cos(radians),s=sin(radians);
const blank=[481,6,0,0],linen=[404,15,103,105];
const white=0xffffff,graphite=0x555854;
const oak=0x9f6746,edge=0x623c2c;
const fs=.055,rs=.056;
const rank=i=>(i-4.5)*rs,file=i=>(i-4)*fs;

// Brush paths for the two sets. Character coordinates run from 0
// to f on a sixteen-point square, with a lift at each space.
const glyphs=[
  // 漢
  '1233 1637 1d49 52e2 7174 c1c4 5558e8e555 5aea 4cec 959b7d5e 9cde',
  // 士, 車, 馬, 象, 包, 兵
  '818d 15e5 3dcd',
  '828e 13e3 4549c9c545 4777c7 1beb',
  '3932d2 35c5 37c7 8289 39eadebe 3b2e 5b6d 8b9d abbb',
  '6236 53a374 4548d8d545 8588 885938 699aab9d8e6d 8a5b3b 9b6d3e b99b 9bbced',
  '4227 34d4dcbb 56a6a959 565dddfe',
  '444b 44b2 46d6 a6ab 2bdb 6c3e acde',
  // 楚
  '1373 4147 4416 4466 93e3 b1b7 b486 c4e6 28e8da 888d 8bcb 5a4d2e 4b8dde',
  // 卒
  '7183 24e4 655837 5869 b699 b8ca 1aea 8a8f'
];

const mark=(side,piece)=>[6+56*piece,side===0?5:66,49,49];
function* paint(T){
  const bytes=new Uint8Array(512*128*4).fill(255);
  function pigment(x,y,r,g,b){
    const k=((127-y)*512+x)*4;
    bytes[k]=min(255,max(0,r));
    bytes[k+1]=min(255,max(0,g));
    bytes[k+2]=min(255,max(0,b));
  }
  const fleck=(i,j)=>((i*73+j*67+i*j*3+22757)%73-36)*.524;
  const [x,y,w,h]=linen;
  for(let i=-3;i<w+3;i++)for(let j=-3;j<h+3;j++){
    const v=sin(i*11.74-j*.53)*2.21+cos(j*12+i)*3.2+fleck(i,j)*.695;
    const q=v+7*sin(i*.17+j*.136)+cos(i*.31-j*.79);
    pigment(x+i,y+j,181+q,180+q,173+q);
  }
  yield;
  // An incised ring separates the ink from the worn outer taper.
  for(let side=0;side<2;side++)for(let kind=0;kind<7;kind++){
    const [x,y]=mark(side,kind);
    const colour=side===0?[153,42,26]:[21,63,66];
    for(let i=-3;i<52;i++)for(let j=-3;j<52;j++){
      const d=hypot(i-24,j-24),groove=d>20.3&&d<21.6;
      const q=fleck(i,j)*.56+11*cos(i*.136+j*.48+sin(j))+(groove?-66:d>21.5?9:0);
      pigment(x+i,y+j,204+q,151+q,103+q);
    }
    const char=side===0?kind:kind===0?7:kind===6?8:kind;
    for(const path of glyphs[char].split(' ')){
      let a,b;
      for(let k=0;k<path.length;k+=2){
        const u=9+parseInt(path[k],16)*2,v=9+parseInt(path[k+1],16)*2;
        if(k){
          const n=hypot(u-a,v-b)+1;
          for(let i=0;i<=n;i++){
            const t=i/n,r=1.45+.29*sin(t*PI),p=round(a+(u-a)*t),q=round(b+(v-b)*t);
            for(let l=-2;l<=2;l++)for(let m=-2;m<=2;m++)if(l*l+m*m<r*r){
              const shade=fleck(p+l,q+m)*.467;
              pigment(x+p+l,y+q+m,colour[0]+shade,colour[1]+shade,colour[2]+shade);
            }
          }
        }
        a=u;b=v;
      }
    }
    if(kind%3===0)yield;
  }
  const map=new T.DataTexture(bytes,512,128);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
}

// Rows run from Han's edge to Cho's. After the exchange on both
// edge files each player has lost one chariot and two infantry. Two facing
// palaces and no river between them.
const han=[
  [1,4],[0,3],[1,5],[4,6],[4,1],[2,6],[0,2],[0,6],[2,1],[2,7],[3,3],[3,4],[3,6]
];
const cho=[
  [8,4],[9,3],[9,5],[9,8],[7,2],[7,6],[6,4],[9,6],[7,4],[7,7],[6,2],[5,4],[6,6]
];
const kinds=[0,1,1,2,3,3,4,4,5,5,6,6,6];
const tray=[[2,-.069],[6,.014],[6,.082]];

function board(kit){
  const {face,box}=kit;
  const w=.287,d=.261;
  box(0,.0038,0,2*w,.0068,2*d,0x968e81);
  face([-w,.0078,d],[w,.0078,d],[w,.0078,-d],[-w,.0078,-d],white,linen);
  // Two pressed folds in the flexible sheet.
  for(const [z,v] of [[-.003,.0007],[.002,-.0004]]){
    box(0,.0087,z,w*2,.0007,.002,v>0?0x91897e:0xc7c3b6);
  }
  const y=.0102;
  function line(a,b,x,z,width=.0019){
    const u=x-a,v=z-b,d=hypot(u,v),q=-v*width/d/2,r=u*width/d/2;
    face([a+q,y,b+r],[x+q,y,z+r],[x-q,y,z-r],[a-q,y,b-r],graphite);
  }
  for(let i=0;i<10;i++)line(rank(i),file(0),rank(i),file(8));
  for(let i=0;i<9;i++)line(rank(0),file(i),rank(9),file(i));
  for(const row of [0,7]){
    line(rank(row),file(3),rank(row+2),file(5));
    line(rank(row),file(5),rank(row+2),file(3));
  }
  for(const i of [2,3,6,7]){
    for(const j of (i===2||i===7?[1,7]:[0,2,4,6,8])){
      for(const a of [-1,1])for(const b of [-1,1])if(j+b>=0&&j+b<=8){
        const u=rank(i),v=file(j);
        line(u+a*.004,v+b*.004,u+a*.01,v+b*.004,.0015);
        line(u+a*.004,v+b*.004,u+a*.004,v+b*.01,.0015);
      }
    }
  }
}

function stone(kit,stamps,x,z,h,k,side,angle){
  const n=12,r=k===0?.025:k===1||k===6?.0187:.0223;
  const s=sin(angle),c=cos(angle),dy=.012+r*.523;
  const [u,v,w]=mark(side,k);
  function pt(i,t,y){
    const g=-i*2*PI/n;
    return [x+r*cos(g)*t,y+h,z+r*sin(g)*t];
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const a=pt(i,.922,dy),b=pt(j,.922,dy);
    kit.face(pt(i,.945,0),pt(j,.945,0),pt(j,1,.0031),pt(i,1,.0031),edge);
    kit.face(pt(i,1,.0031),pt(j,1,.0031),pt(j,1,dy-.003),pt(i,1,dy-.003),oak,null,.73);
    kit.face(pt(i,1,dy-.003),pt(j,1,dy-.003),b,a,0xd7a477);
    // Map the whole circular face to a single glyph, including the
    // triangular wedges around the edge. Turn the two sets to their owners.
    const tri=[[x,h+dy,z],a,b];
    for(const [index,[px,,pz]] of tri.entries()){
      const dx=(px-x)/r,dz=(pz-z)/r;
      stamps.push([kit.count+index,(u+w*(.5+.49*(c*dz-s*dx)))/512,
        1-(v+w*(.5-.49*(c*dx+s*dz)))/128]);
    }
    kit.face(...tri,null,white);
  }
}
function* position(kit,stamps){
  board(kit);
  for(let k=0;k<2;k++){
    for(const [i,[row,col]] of (k?cho:han).entries()){
      const j=sin(i*73+k*9);
      stone(kit,stamps,rank(row)+j*.0018,file(col)+.0014*cos(row+4*i),.0105,kinds[i],k,j*.142+k*PI);
      if(i%5===0)yield;
    }
    for(const [i,[piece,z]] of tray.entries()){
      const t=k?1:-1;
      stone(kit,stamps,t*(.328+.014*cos(i*7.66)),z*t,.001,piece,1-k,i*.71);
    }
    yield;
  }
}

export function createScenery({T,sites:[site],scene,collider}){
  const x=site.x+dx,z=site.z+dz,y=site.y;
  const blocks=[];
  function block(u,v,w,d,h,turn=0){
    blocks.push(footprint({x:x+c*u-s*v,y,z:z+s*u+c*v,angle:yaw+turn},w,-d,d,h));
  }
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let hand,table,crowd,gone=false;
  function watch(hour,pos,ms=performance.now()){
    if(!table)return;
    const game=globalThis.__game,wx=game?.weather?.mode,h=hour??game?.clockH?.()??12;
    const u=pos?pos.x-x:Infinity,v=pos?pos.z-z:Infinity,d2=u*u+v*v;
    const open=h>=8&&h<18&&wx!=='storm'&&wx!=='rain'&&wx!=='snow';
    if(open!==table.visible){
      // Leave room for somebody who is already standing among the seats.
      if(open&&pos&&blocks.some(b=>pos.x>b.x0-.46&&pos.x<b.x1+.46&&
        pos.z>b.z0-.46&&pos.z<b.z1+.46))return;
      table.visible=hand.visible=crowd.visible=open;
      if(open)collider?.addExtra(blocks);
      else collider?.removeExtra(blocks);
    }
    if(!open)return;
    const a=hand.morphTargetInfluences;
    // Pause over the cannon while the other player studies the move.
    const t=d2<42*42&&!reduced?.matches?min(1,max(0,.35+.83*cos(ms*.00112))):.44;
    a[0]=t*t*(3-2*t);
  }
  function* build(){
    const still=workshop(T,128,blank),stamps=[];
    yield* position(still,stamps);
    block(0,0,.366,.269,.042);
    for(let i=0;i<2;i++){
      const k=i?1:-1;
      still.place(k*.817,0,-k*.034,i*180);
      seated(still,i);
      block(k*.738,-k*.034,.342,.431,.87);
      yield;
    }
    const visitors=workshop(T,128,blank);
    yield* spectators(visitors,block);
    const arm=t=>{
      const a=workshop(T,128,blank);
      a.place(-.817,0,.034,0);
      pointing(a,t);
      return a.finish();
    };
    const map=yield* paint(T);
    const fixed=still.finish();
    const uv=fixed.getAttribute('uv');
    for(const [index,u,v] of stamps)uv.setXY(index,u,v);
    const start=arm(0),finish=arm(1);
    const p=finish.attributes.position,base=start.attributes.position;
    for(let i=0;i<p.array.length;i++)p.array[i]-=base.array[i];
    start.morphAttributes.position=[p];
    start.morphTargetsRelative=true;
    start.computeBoundingBox();start.computeBoundingSphere();
    finish.dispose();
    const material=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide});
    function place(geometry,name){
      const m=new T.Mesh(geometry,material);
      m.name=name;m.visible=false;m.position.set(x,y,z);m.rotation.y=-radians;
      m.updateMatrix();m.matrixAutoUpdate=false;
      m.castShadow=m.receiveShadow=true;
      scene.add(m);return m;
    }
    table=place(fixed,'KP Janggi by the pond');
    hand=place(start,'KP Janggi pointing hand');
    crowd=place(visitors.finish(),'KP Janggi spectators');
    watch(undefined,globalThis.__game?.st?.pos);
  }
  const job=build();
  const ready=globalThis.__koopWork?.run(job);
  if(!globalThis.__koopWork)while(!job.next().done){ /* source viewer */ }
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!table){job.return();return;}
    if(table.visible)collider?.removeExtra(blocks);
    for(const m of [table,hand,crowd]){
      scene.remove(m);globalThis.__koopRest?.discard(m.geometry);
      m.geometry.dispose();
    }
    table.material.map.dispose();table.material.dispose();
    table=hand=crowd=null;
  }};
}

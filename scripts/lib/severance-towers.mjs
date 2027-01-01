// Severance Hospital main building and Yonsei Cancer Center in Sinchon.
// No tower plan is mapped. The plans follow the shadow and roof outline on open
// satellite imagery (10 m pixels), so dimensions are estimates. Window grids,
// panels and lettering are estimates from photographs.
import { displayAtlas, retailMesh } from './myeong-retail.mjs';
import { signStrips } from './sign-strokes.mjs';
import { inset } from './hanok-roof.mjs';
import { arc, hash, pack } from './namsan-hotels.mjs';

const {min,max,floor,round,hypot}=Math;
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const ink=c=>c.map(v=>min(255,max(0,round(v))));
export const pair=(day,night)=>[ink(day),ink(night)];

// Neutral block letters on a 16 unit grid: [advance, strokes]. No emblem is copied.
const glyphs={
  한:[15,'21 61/03 83/34 54 65 56 36 25 34/b0 b7/b3 d3/28 2b bb'],국:[14,'21 a1 a4/06 c6/66 68/29 a9 ac'],거:[15,'11 71 64 2a/d0 db/94 d4'],래:[16,'11 61 65 15 1a 6a/90 9b/d0 db/95 d5'],소:[14,'61 16/61 b6/67 6a/0a ca'],
  서:[15,'41 17/41 77/d0 db/94 d4'],울:[14,'50 70 81 82 73 53 42 41 50/05 c5/65 67/18 a8 aa 1a 1c ac'],성:[15,'41 06/41 76/94 c4/c0 c6/57 87 99 8b 5b 49 57'],
  모:[14,'21 a1 a6 26 21/0a ca/66 6a'],대:[16,'71 11 19 79/a1 ab/d0 db/a5 d5'],학:[15,'21 61/03 83/34 54 65 56 36 25 34/b0 b6/b3 d3/18 b8 bb'],
  교:[14,'21 a1 a5/0a ca/46 4a/86 8a'],가:[15,'11 71 64 2a/b0 bb/b5 d5'],톨:[14,'90 20 24 94/22 92/64 66/06 c6/18 a8 aa 1a 1c ac'],릭:[14,'11 71 74 14 17 77/c0 c7/29 c9 cc'],
  세:[15,'41 08/41 79/57 97/a1 ab/d0 db'],브:[14,'21 26 a6 a1/24 a4/0a ca'],란:[15,'11 71 73 13 16 76/a0 a7/a3 d3/28 2b bb'],
  마:[15,'11 71 7a 1a 11/b0 bb/b5 d5'],포:[14,'21 a1/41 46/81 86/26 a6/66 6a/0a ca'],구:[14,'21 a1 a5/07 c7/67 6b'],청:[15,'40 60/12 82/52 16/52 86/d0 d6/a3 d3/57 87 99 8b 5b 49 57'],도:[14,'a1 21 26 a6/66 6a/0a ca'],봉:[14,'21 25 a5 a1/23 a3/65 67/07 c7/58 88 9a 8b 5b 4a 58'],
  우:[14,'50 70 81 84 75 55 44 41 50/07 c7/67 6b'],로:[14,'20 a0 a3 23 26 a6/66 6a/0a ca'],리:[14,'11 71 75 15 19 79/b0 bb'],은:[14,'50 70 81 82 73 53 42 41 50/05 c5/28 2b bb'],행:[16,'21 61/03 83/34 54 65 56 36 25 34/a0 a6/a3 d3/d0 d6/67 97 a8 aa 9b 6b 5a 58 67'],
  스:[14,'61 17/61 b7/0a ca'],병:[14,'11 15 65 61/13 63/b0 b6/82 b2/84 b4/67 97 a8 aa 9b 6b 5a 58 67'],
  원:[14,'31 51 62 63 54 34 23 22 31/06 86/46 48/c0 c9/97 c7/29 2b bb'],연:[14,'31 51 62 65 56 36 25 22 31/b0 b7/82 b2/84 b4/28 2b bb'],
  암:[15,'31 51 62 65 56 36 25 22 31/a0 a6/a3 d3/37 b7 bb 3b 37'],
  이:[14,'31 51 62 65 56 36 25 22 31/b0 bb'],목:[14,'21 a1 a4 24 21/64 66/06 c6/28 a8 ac'],동:[14,'a1 21 24 a4/64 66/06 c6/57 87 99 8b 5b 49 57'],화:[16,'21 61/03 83/34 54 65 66 57 37 26 25 34/47 4a/0a 8a/b0 bb/b5 d5'],의:[15,'31 51 62 64 55 35 24 22 31/09 89/c0 cb'],료:[14,'20 a0 a3 23 26 a6/46 4a/86 8a/0a ca'],북:[14,'21 25 a5 a1/23 a3/07 c7/67 68/29 a9 ac'],부:[14,'21 26 a6 a1/24 a4/08 c8/68 6c'],지:[15,'11 81/41 43 0a/43 8a/c0 cb'],방:[15,'11 15 65 61/13 63/b0 b6/b3 d3/57 87 99 8b 5b 49 57'],법:[14,'11 15 65 61/13 63/c0 c6/93 c3/37 3b bb b7/39 b9'],공:[14,'21 a1 a4/63 66/06 c6/57 87 99 8b 5b 49 57'],
  S:[11,'81 21 12 14 25 75 86 89 7a 1a'],E:[10,'91 11 1a 9a/15 75'],V:[11,'11 5a 91'],R:[11,'1a 11 71 82 84 75 15/55 9a'],
  A:[11,'1a 51 9a/27 77'],N:[11,'1a 11 9a 91'],C:[11,'81 21 12 19 2a 8a'],H:[11,'11 1a/91 9a/15 95'],O:[11,'21 71 82 89 7a 2a 19 12 21'],
  U:[11,'11 18 2a 7a 88 81'],P:[11,'1a 11 71 82 84 75 15'],I:[5,'21 2a'],T:[11,'11 91/51 5a'],L:[10,'11 1a 9a'],Y:[11,'11 55 91/55 5a'],관:[15,'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb'],악:[15,'31 51 62 64 55 35 24 22 31/a0 a6/a3 d3/28 a8 ac'],종:[14,'21 a1/61 25/61 a5/65 67/07 c7/58 88 9a 8b 5b 4a 58'],합:[15,'40 50/12 82/53 63 74 65 45 34 53/a0 a6/a3 d3/27 2b ab a7/29 a9'],사:[15,'41 08/44 79/a1 ab/a5 d5'],작:[15,'11 81/51 16/51 86/b0 b6/b3 d3/28 b8 bc'],회:[14,'21 61/03 83/34 54 65 66 57 37 26 25 34/47 4a/0a 8a/b0 bb'],K:[11,'11 1a/91 15 9a'],X:[11,'11 9a/91 1a'],B:[11,'1a 11 71 82 84 75 15/75 86 89 7a 1a'],M:[13,'1a 11 65 b1 ba'],G:[11,'81 21 12 19 2a 8a 86 56'],W:[13,'11 3a 65 9a b1'],D:[11,'11 61 83 88 6a 1a 11'],F:[10,'1a 11 91/15 75'],1:[8,'23 51 5a'],4:[11,'7a 71 17 97'],7:[11,'11 91 4a'],8:[11,'21 71 82 84 75 25 14 12 21/25 16 19 2a 7a 89 86 75'],' ':[7,''],
  금:[14,'21 a1 a5/07 c7/29 a9 ac 2c 29'],천:[15,'40 60/12 82/52 16/52 86/d0 d7/a3 d3/29 2c dc'],보:[14,'21 26 a6 a1/23 a3/66 6a/0a ca'],건:[15,'11 71 64 26/d0 d7/94 d4/29 2c dc'],
  용:[14,'50 70 81 82 73 53 42 41 50/45 47/85 87/07 c7/58 88 9a 8b 5b 4a 58'],산:[15,'41 06/41 76/b0 b7/b3 e3/28 2b cb'],
};
// Letters of aT Center and Kyung Hee University Medical Center.
Object.assign(glyphs,{
  농:[14,'21 25 a5/65 67/07 c7/57 88 99 8b 5b 49 57'],수:[14,'61 26/61 a6/08 c8/68 6c'],품:[14,'20 a0/41 44/81 84/23 a4/06 c6/66 68/28 a8 ac 2c 28'],
  유:[14,'50 70 81 83 74 54 43 41 50/06 c6/46 4b/86 8b'],통:[14,'a0 20 24 a4/22 92/64 66/06 c6/57 88 99 8b 5b 49 57'],
  경:[15,'11 71 65 26/83 b3/85 b5/b0 b7/57 88 99 8b 5b 49 57'],희:[15,'31 61/13 83/34 54 65 56 36 25 34/09 99/c0 cb'],
});
// Letters of Nakwon Arcade.
Object.assign(glyphs,{
  위:[14,'40 60 71 72 63 43 32 31 40/06 96/46 49/c0 cb'],버:[14,'11 18 68 61/14 64/85 b5/b0 bb'],폴:[14,'20 a0/41 43/81 83/23 a3/64 66/06 c6/18 a8 aa 1a 1c ac'],
  나:[15,'11 19 79/b0 bb/b5 d5'],  낙:[15,'11 15 75/a0 a6/a3 d3/28 a8 ac'],기:[14,'11 71 64 2a/c0 cb'],상:[15,'41 06/41 76/a0 a6/a3 d3/57 87 99 8b 5b 49 57'],하:[15,'21 61/03 83/34 54 65 66 57 37 26 25 34/b0 bb/b5 d5'],
  시:[14,'41 08/44 79/b0 bb'],장:[15,'11 81/51 16/51 86/b0 b6/b3 d3/57 87 99 8b 5b 49 57'],허:[15,'21 61/03 83/34 54 65 66 57 37 26 25 34/d0 db/a5 d5'],드:[14,'a1 21 26 a6/0a ca'],
  클:[14,'21 a1 a5/23 a3/06 c6/18 a8 aa 1a 1c ac'],식:[14,'41 06/41 76/b0 b6/28 a8 ac'],빌:[14,'10 15 65 60/12 62/b0 b6/18 b8 ba 1a 1c bc'],딩:[14,'71 11 15 75/b0 b6/57 87 99 8b 5b 49 57'],
});
// Letters of the buildings round Seoul Plaza.
Object.assign(glyphs,{
  J:[11,'81 88 7a 3a 18'],프:[14,'21 a1/41 46/81 86/26 a6/0a ca'],레:[16,'11 61 65 15 1a 6a/a0 ab/d0 db/75 a5'],센:[16,'41 06/41 76/a0 a7/d0 d7/74 a4/28 2b db'],터:[15,'71 11 1a 7a/15 65/d0 db/94 d4'],
});
// Letters of the buildings along Cheonggyecheon.
Object.assign(glyphs,{
  효:[14,'51 91/22 b2/53 83 94 85 55 44 53/47 4a/97 9a/0a da'],령:[15,'11 71 74 14 17 77/93 c3/95 c5/c0 c7/57 88 99 8b 5b 49 57'],
  예:[16,'31 51 62 65 56 36 25 22 31/a0 ab/d0 db/74 a4/77 a7'],험:[15,'21 61/03 83/34 54 65 56 36 25 34/d0 d6/a4 d4/38 d8 db 3b 38'],
});
// Letters of the towers at Hoehyeon junction.
Object.assign(glyphs,{더:[15,'71 11 19 79/d0 db/95 d5'],뷰:[14,'21 25 a5 a1/23 a3/07 c7/47 4c/87 8c']});
// Letters of the towers around Sungnyemun.
Object.assign(glyphs,{신:[14,'41 06/41 76/b0 b7/28 2b bb']});
// Letters of Gangdong-gu Office.
Object.assign(glyphs,{강:[15,'11 71 64 36/b0 b6/b3 d3/57 87 99 8b 5b 49 57'],제:[16,'11 71/41 09/44 79/a0 ab/d0 db/75 a5'],2:[9,'12 31 51 63 64 1b 7b']});
export const width=(text,k)=>[...text].reduce((s,c)=>s+glyphs[c][0],0)*k;
// Coverage of a text drawn into a picture: distance in grid units from the nearest stroke at column u, row v.
export function strokeDistance(text,u,v) {
  let best=99;
  for(const c of text) {
    const [step,lines]=glyphs[c];
    if(lines && u>-2 && u<step+2)for(const line of lines.split('/')) {
      const p=line.split(' ').map(t=>[parseInt(t[0],16),parseInt(t[1],16)]);
      for(let i=1;i<p.length;i++) {
        const [x,y]=p[i-1],dx=p[i][0]-x,dy=p[i][1]-y,t=max(0,min(1,((u-x)*dx+(v-y)*dy)/(dx*dx+dy*dy)));
        best=min(best,hypot(u-x-t*dx,v-y-t*dy));
      }
    }
    u-=step;
  }
  return best;
}

export function kit(site,extra=[],roughness=.42,rows=512,unitsPerMetre=170,{cols=512,...more}={}) {
  const {x,z}=site, atlas=displayAtlas(cols,rows), {cell,uv}=atlas;
  const plain=(name,i,day,night=[3,3,4])=>cell(name,cols-16-i*16,rows-16,14,14,()=>pair(day,night));
  plain('light',0,[214,218,222],[150,140,120]); plain('ink',1,[38,52,84],[190,206,240]);
  plain('soffit',2,[126,128,130],[20,18,15]); plain('pale',3,[214,216,214]); plain('grey',4,[132,138,144]);
  plain('dark',5,[44,48,54]); plain('hedge',6,[62,84,44]); plain('bloom',7,[122,74,48]); plain('line',8,[196,208,214],[8,9,12]);
  extra.forEach(([name,day,night],i)=>plain(name,9+i,day,night));
  const mesh=retailMesh(site.id,x,z,{unitsPerMetre,roughness,metallic:.06,receiveShadow:true,meshopt:false,single:true,...more});
  // Viewers read a wall from its far end to its start, so u runs backwards.
  const put=(side,l,r,y,Y,d,name,u=0,U=1,v=0,V=1)=>side.surface(l,r,y,Y,d,uv(name,U,u,1-v,1-V));
  const box=(side,l,r,y,Y,d,D,c)=>side.extrusion(l,r,y,Y,d,D,uv(c));
  // Repeat a drawing that is w by h metres.
  const tiled=(side,l,r,y,Y,d,name,w,h)=>{
    for(let a=l;a<r-.02;a+=w)for(let b=y;b<Y-.02;b+=h){
      const c=min(r,a+w),e=min(Y,b+h);
      const n=typeof name==='function'?name(a,b):name;
      put(side,a,c,b,e,d,n,0,(c-a)/w,0,(e-b)/h);
    }
  };
  const write=(at,text,k,y,ink,weight=.72)=>{ // at(metres from the left as seen, height)
    let u=0;
    for(const c of text){
      const [step,lines]=glyphs[c];
      if(lines)for(const line of lines.split('/'))for(const quad of signStrips(line,weight))
        mesh.face(quad.map(([a,b])=>at((u+a)*k,y+(11+b)*k)),Array.isArray(ink)?ink:uv(ink));
      u+=step;
    }
  };
  return {...mesh,...atlas,put,box,tiled,write,world:([a,b])=>[x+a,z+b]};
}

// White metal panels, 12 m by 4.4 m.
export const panels=(tone=[222,224,222])=>(u,v,i,j)=>{
  const joint=i%20===0||j%12===0;
  return pair(tone.map(c=>c*(.965+.05*hash(floor(i/20),floor(j/12)))*(joint?.8:1)),[5,5,6]);
};
// A band of windows, 12 m long. Some rooms are lit at night.
const ribbon=k=>(u,v,i,j)=>{
  const room=floor(i/10), blind=hash(room,k)>.62?.25+.5*hash(room,k+9):0, frame=i%10===0||j<1;
  let day=mix([98,124,154],[44,58,80],v);
  if(v<blind)day=mix(day,[206,212,214],.62);
  if(hash(room+7,k)>.8)day=mix(day,[120,156,196],.5);
  const lit=hash(room+40,k*3+1)>.52;
  return pair(frame?[70,78,90]:day,frame?[8,9,12]:lit?mix([236,226,198],[150,136,108],v):[9,12,18]);
};

export async function severance(site) {
  const k=kit(site), {cell,uv,png,strip,roof,face,put,box,tiled,write,world,detail}=k, {x,z}=site;
  cell('panel',0,0,124,64,panels());
  for(let n=0;n<4;n++)cell('ribbon'+n,128,n*34,124,32,ribbon(n));
  // Curtain wall behind the lattice: six bays, one floor.
  for(let n=0;n<3;n++)cell('lattice'+n,256,n*50,124,48,(u,v,i,j)=>{
    const bay=floor(i/20),bar=i%20<2||j%23<2, pane=mix([100,124,148],[50,62,80],v);
    const blind=hash(bay+n*7,floor(j/23))>.7;
    return pair(bar?[190,196,200]:blind?mix(pane,[186,194,200],.55):pane,
      bar?[12,12,14]:hash(bay+n*11,50)>.5&&j<34?mix([228,218,190],[140,124,96],v):[9,12,17]);
  });
  cell('lobby',384,0,124,60,(u,v,i,j)=>pair(i%12===0||j%30===0?[78,84,92]:mix([52,66,86],[30,38,50],v),
    i%12===0?[10,10,12]:mix([196,176,136],[90,78,58],v)));
  cell('rear',384,64,124,64,(u,v,i,j)=>{
    const win=j>16&&j<46&&i%20>2&&i%20<18, lit=hash(floor(i/20)+3,5)>.55;
    return pair(win?mix([92,112,136],[48,62,82],v):[216,218,216],win?(lit?[196,176,132]:[9,11,15]):[5,5,6]);
  });
  cell('roof',0,68,80,48,(u,v,i,j)=>pair(mix([146,146,140],[164,162,156],hash(i>>2,j>>2)),[4,4,4]));
  const {foot,sill,head,top,floors}=site.levels3, storey=(head-sill)/floors, n=10;
  const [L,M,R]=site.front.map(world), depth=site.depth;
  const outer=arc(R,M,L,n);                       // clockwise: east end to west end
  const len=hypot(L[0]-R[0],L[1]-R[1]), dx=(L[0]-R[0])/len, dz=(L[1]-R[1])/len;
  // Metres from the east end, and metres back from the chord of the front.
  const at=(s,d)=>[R[0]+dx*s-dz*d,R[1]+dz*s+dx*d];
  const bl=at(len,depth), br=at(0,depth);
  const lengths=outer.slice(1).map((p,i)=>hypot(p[0]-outer[i][0],p[1]-outer[i][1])), total=lengths.reduce((a,b)=>a+b);
  // Fractions along the front, from the right as seen.
  const edge={right:.035,split:.61,lattice:.915,left:.945};
  let run=0, seed=0;
  const pick=()=>'ribbon'+floor(hash(++seed,2)*4);
  outer.slice(1).forEach((p,i)=>{
    const side=strip(outer[i],p), l=side.length, a0=run, a1=run+l; run=a1;
    const cut=(f,g)=>[max(0,f*total-a0),min(l,g*total-a0)];
    const zone=(f,g,fn)=>{const [a,b]=cut(f,g);if(b-a>.05)fn(a,b);};
    // Parapet and frame.
    tiled(side,0,l,head,top,0,'panel',12,4.4);
    side.cap(0,l,sill,0,-6,uv('soffit'));
    zone(0,edge.right,(a,b)=>tiled(side,a,b,sill,head,0,'panel',12,4.4));
    zone(edge.left,1,(a,b)=>tiled(side,a,b,sill,head,0,'panel',12,4.4));
    zone(edge.lattice,edge.left,(a,b)=>{
      tiled(side,a,b,sill,head,-.7,()=>pick(),12,storey);
      for(let j=0;j<floors;j++)box(side,a,b,sill+j*storey,sill+j*storey+.9,-.7,-.35,'pale');
    });
    // Ribbon windows set back behind white spandrels.
    const row=(a,b,j)=>{
      const y=sill+j*storey, h=j===floors-1?.7:1.75;
      tiled(side,a,b,y,y+h,0,'panel',12,4.4);
      side.cap(a,b,y+h,-.45,0,uv('light'));
      tiled(side,a,b,y+h,y+storey,-.45,()=>pick(),12,storey-h);
    };
    zone(edge.right,edge.split,(a,b)=>{for(let j=0;j<floors;j++)row(a,b,j);});
    zone(edge.split,edge.lattice,(a,b)=>{
      for(const j of [0,1,floors-1])row(a,b,j);
      const y=sill+2*storey, Y=sill+(floors-1)*storey;
      tiled(side,a,b,y,Y,-.45,(s,t)=>'lattice'+floor(hash(round(a0+s),round(t))*3),12,storey);
      for(let j=2;j<floors-1;j++)box(side,a,b,sill+j*storey-.14,sill+j*storey+.14,-.45,.55,'pale');
      detail(()=>{for(let j=2;j<floors-1;j++)box(side,a,b,sill+(j+.5)*storey-.09,sill+(j+.5)*storey+.09,-.45,.5,'pale');});
      const step=(edge.lattice-edge.split)*total/17;
      for(let q=0;q<=17;q++){
        const s=edge.split*total+q*step-a0;
        if(s>=a-.01&&s<b-.01)box(side,s,s+.2,y,Y,-.45,.6,'pale');
      }
    });
    // Open floor over the podium: glass set back, round it the columns.
    tiled(side,0,l,foot,sill,-6,'lobby',12,sill-foot);
    box(side,l/2-.55,l/2+.55,foot,sill,-1.8,-.7,'grey');
    box(side,0,l,head+.5,head+.95,0,.55,'grey');   // rail that carries the name
  });
  // The dark shelf under the parapet and the roof edge.
  const ring=[...outer,bl,br];
  for(const [a,b,back] of [[L,bl,false],[bl,br,true],[br,R,false]]){
    const side=strip(a,b),l=side.length;
    tiled(side,0,l,head,top-2.4,0,'panel',12,4.4);
    side.surface(0,l,foot,sill,back?0:-.4,uv('lobby'));
    if(back)tiled(side,0,l,sill,head,0,'rear',12,storey);
    else{
      // Corner windows beside the front, one per floor, then plain panels.
      const front=a===L?[1.2,6.4]:[l-6.4,l-1.2];
      tiled(side,0,front[0],sill,head,0,'panel',12,4.4); tiled(side,front[1],l,sill,head,0,'panel',12,4.4);
      for(let j=0;j<floors;j++){
        const y=sill+j*storey;
        tiled(side,...front,y,y+1.5,0,'panel',12,4.4);
        side.cap(...front,y+1.5,-.4,0,uv('light'));
        put(side,...front,y+1.5,y+storey,-.4,pick(),0,.43);
      }
      for(const s of front)side.end(s,sill,head,...(s===front[0]?[0,-.4]:[-.4,0]),uv('grey'));
    }
  }
  roof(ring,top-2.4,uv('roof').slice(0,3));
  // Front parapet: a screen 2 m deep over the lower roof.
  for(let i=0;i<n;i++){
    const side=strip(outer[i],outer[i+1]);
    side.cap(0,side.length,top,-2,0,uv('light'));
    const back=strip(outer[i+1],outer[i]);
    back.surface(0,side.length,top-2.4,top,-2,uv('grey'));
  }
  // Plant rooms and the lift overrun.
  for(const [s,w,d,D,h] of [[34,26,8,24,5.2],[80,14,10,22,3.6]]){
    const q=[at(s,D),at(s,d),at(s+w,d),at(s+w,D)].reverse();
    q.forEach((p,i)=>{const side=strip(p,q[(i+1)%4]);tiled(side,0,side.length,top-2.4,top+h-2.4,0,'panel',12,4.4);});
    roof(q,top+h-2.4,uv('roof').slice(0,3));
  }
  // Lettering follows the curve, from the left of the front.
  const onFront=(m,y)=>{
    let s=total-m, i=0;
    while(i<n-1&&s>lengths[i])s-=lengths[i++];
    return strip(outer[i],outer[i+1]).p(s,y,.62);
  };
  const K=.36, y0=head+1.4;
  write((m,y)=>onFront(m+total*(1-edge.left)+3.2,y),'세브란스병원',K,y0,'ink');
  write((m,y)=>onFront(m+total*(1-edge.left)+5.4+width('세브란스병원',K),y),'SEVERANCE HOSPITAL',.29,y0+.2,'ink');
  const asset=await pack(k,png), local=p=>p.map(([u,v])=>[u-x,v-z]);
  return {asset,ring:local(ring),coll:[{pts:local([...outer.filter((_,i)=>i%2===0),bl,br]),low:foot-4,h:top}]};
}

export async function cancer(site) {
  const k=kit(site), {cell,uv,png,strip,roof,put,box,tiled,write,world,detail}=k, {x,z}=site;
  cell('panel',0,0,124,64,panels([206,211,218]));
  for(let n=0;n<3;n++)cell('field'+n,128,n*50,124,48,(u,v,i,j)=>{
    const bay=floor(i/8), line=j<2||j===30, mull=i%8===0;
    let day=j<30?mix([96,146,200],[46,84,142],v):mix([140,184,212],[108,156,194],v);
    if(j<30&&hash(bay,n)>.7)day=mix(day,[178,206,224],.6);
    const lit=j<30&&hash(floor(bay/2)+60,n*5)>.5;
    if(line)day=[206,216,222];else if(mull)day=mix(day,[190,206,216],.6);
    return pair(day,line||mull?[10,12,15]:lit?mix([226,226,206],[140,136,116],v):[8,12,20]);
  });
  cell('louvre',256,0,124,24,(u,v,i,j)=>pair(i%5<2?[66,74,84]:[30,36,44],[6,6,8]));
  // Podium: blue glass, and the tan screen with slim fins.
  for(let n=0;n<2;n++)cell('blue'+n,256,28+n*50,124,48,(u,v,i,j)=>{
    const slab=j<3||j===26, mull=i%12===0, day=mix([104,156,172],[56,100,118],v);
    return pair(slab?[186,204,204]:mull?[120,162,172]:mix(day,[150,196,204],.4*hash(floor(i/12),n)),
      slab||mull?[12,16,17]:hash(floor(i/12)+20,n*3)>.45?mix([220,214,180],[128,120,94],v):[8,14,18]);
  });
  for(let n=0;n<2;n++)cell('tan'+n,384,n*50,124,48,(u,v,i,j)=>{
    const slab=j<3, fin=i%6<2, wide=hash(floor(i/12)+n*9,4)>.45;
    return pair(slab?[200,196,180]:fin?[178,162,126]:wide?[136,122,92]:mix([106,150,156],[62,100,110],v),
      slab||fin?[20,16,10]:wide?[14,11,7]:[170,150,104]);
  });
  cell('base',384,104,124,48,(u,v,i,j)=>{
    const slit=i%14>4&&i%14<9&&j>12&&j<34;
    return pair(slit?[48,58,70]:[190,194,196].map(c=>c*(j%16===0?.86:1)),slit?[150,130,90]:[6,6,7]);
  });
  cell('roof',0,68,80,48,(u,v,i,j)=>pair(mix([140,142,138],[158,158,152],hash(i>>2,j>>2)),[4,4,4]));
  const {foot,sill,head,top,floors,ground}=site.levels3, storey=(head-sill)/floors, n=8;
  const [tip,L,M,R]=site.front.map(world), back=site.back.map(world);
  // Clockwise: east end, along the curved front, the west facet, then the rear.
  const curve=arc(R,M,L,n), front=[...curve,tip];
  const lengths=front.slice(1).map((p,i)=>hypot(p[0]-front[i][0],p[1]-front[i][1])), total=lengths.reduce((a,b)=>a+b);
  const right=.12, left=.968;
  let run=0, seed=0;
  front.slice(1).forEach((p,i)=>{
    const side=strip(front[i],p), l=side.length, a0=run; run+=l;
    const a=min(l,max(0,right*total-a0)), b=max(0,min(l,left*total-a0));
    const wall=(s,t,y,Y)=>{if(t-s>.05)tiled(side,s,t,y,Y,0,'panel',12,4.4);};
    wall(0,l,head,top); wall(0,a,foot,head); wall(b,l,foot,head);
    if(b-a>.05){
      wall(a,b,foot,foot+2.2); tiled(side,a,b,foot+2.2,foot+4.6,-.6,'louvre',12,2.4);
      side.cap(a,b,foot+2.2,-.6,0,uv('pale')); side.cap(a,b,foot+4.6,0,-.6,uv('soffit'));
      wall(a,b,foot+4.6,sill);
      // The big window stands back in its white frame.
      side.cap(a,b,sill,-1.1,0,uv('pale')); side.cap(a,b,head,0,-1.1,uv('soffit'));
      tiled(side,a,b,sill,head-1.9,-1.1,(s,t)=>'field'+floor(hash(round(a0+s),round(t)+4)*3),12,storey);
      tiled(side,a,b,head-1.9,head,-1.1,'louvre',12,1.9);
      if(a>0)side.end(a,sill,head,0,-1.1,uv('pale'));
      if(b<l)side.end(b,sill,head,-1.1,0,uv('pale'));
      detail(()=>{for(let j=0;j<floors;j++)box(side,a,b,sill+j*storey-.07,sill+j*storey+.07,-1.1,-.75,'line');});
    }
  });
  const ring=[...front,...back];
  for(let i=front.length-1;i<ring.length;i++){
    const side=strip(ring[i],ring[(i+1)%ring.length]), l=side.length;
    if(l>18){
      for(let y=foot,q=0;y<top-.1;y+=4.4,q++)
        tiled(side,0,l,y,min(top,y+4.4),0,q%2===1&&y<head?'louvre':'panel',12,4.4);
    }else tiled(side,0,l,foot,top,0,'panel',12,4.4);
  }
  roof(ring,top-.02,uv('roof').slice(0,3));
  for(let i=0;i<ring.length;i++){const side=strip(ring[i],ring[(i+1)%ring.length]);box(side,0,side.length,top-.02,top+.5,-.4,.06,'pale');}
  // Lettering at the left end of the curved front.
  const onFront=(m,y)=>{
    let s=total-lengths.at(-1)-m, i=0;
    while(i<n-1&&s>lengths[i])s-=lengths[i++];
    return strip(front[i],front[i+1]).p(s,y,.16);
  };
  write((m,y)=>onFront(m+1.2,y),'연세암병원',.24,head+3.4,'ink');
  write((m,y)=>onFront(m+2.6+width('연세암병원',.24),y),'YONSEI CANCER CENTER',.2,head+3.5,'ink');

  // Podium over the mapped lot.
  const lot=inset(site.lot.map(world),-.35), H=(foot-ground)/6;
  lot.forEach((p,i)=>{
    const side=strip(p,lot[(i+1)%lot.length]), l=side.length, kind=site.skins[i]??'tan', d=0;
    tiled(side,0,l,ground-8,ground+H,d,'base',12,H);
    for(let j=1;j<6;j++){
      const skin=(a,b,name)=>tiled(side,a,b,ground+j*H,ground+(j+1)*H,d,s=>name+(hash(round(s)+j,i)>.5?1:0),12,H);
      if(kind==='mix'){skin(0,l*.46,'tan');skin(l*.46,l,'blue');}
      else skin(0,l,kind);
    }
    box(side,0,l,foot-.1,foot+.9,-.1,d+.15,'line');
    if(l>14)for(let s=1.5;s+5<l;s+=6.4){
      const h=1.4+1.1*hash(round(s),i+3);
      box(side,s,s+5,foot+.05,foot+h,-2.6,-.9,hash(round(s),i)>.72?'bloom':'hedge');
    }
  });
  const asset=await pack(k,png), local=p=>p.map(([u,v])=>[u-x,v-z]);
  return {asset,ring:local(ring),coll:[
    {pts:local([...curve.filter((_,i)=>i%2===0),tip,...back]),low:foot-4,h:top},
  ]};
}

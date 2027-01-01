// 70 Yeoui-daero. The four slots remain visible between the stepped
// shoulders of the old stone tower. The corner display and double-height
// glazed arcade follow the 2025 refurbishment of the shopping frontage.
import {signStrips} from './sign-strokes.mjs';
import {office} from './yeouido-station-lobby.mjs';
import {stoneAtlas} from './yeouido-station-glazing.mjs';

const cx=-1.035,cz=.575;
const stone=0xb18c81,rose=0xd4a78c,pale=0xe9cdb1;
const bronze=0x806957,shadow=0x785447,ink=0x354148;
const first=9.16,crown=122.04;
const height=(crown-first)/28;
const level=n=>first+(n-2)*height;

// Chop the four corners on the lower floors. Above these, each new
// setback removes a full window bay from each outer run. The corner
// windows face the avenues on their own returns.
function profile(step){
  const plan=[],extent=20.92,pitch=3.88;
  for(let face=0;face<4;face++){
    const rotate=(x,z)=>{
      for(let n=0;n<face;n++)[x,z]=[-z,x];
      plan.push([cx+x,cz+z]);
    };
    const half=extent-Math.max(1,step)*pitch;
    const slot=face%2?1.45:1.54;
    rotate(-half,-extent);
    rotate(-slot,-extent);
    rotate(-slot,3.8-extent);
    rotate(slot,3.8-extent);
    rotate(slot,-extent);
    rotate(half,-extent);
    for(let n=1;n<=step;n++){
      rotate(half+(n-1)*pitch,-extent+n*pitch);
      if(n<step)rotate(half+n*pitch,-extent+n*pitch);
    }
  }
  return plan;
}

function retail(k){
  const portal=k.strip([-7.615,-20.59],[5.545,-20.59]);
  k.entrance(portal,'70','원센티널',bronze,pale);
  // The street entrance bridges the narrow central slot on the first
  // two storeys. The granite slot above it remains open to the sky.
  k.box([-2.69,.68,-20.56,-16.72],-2.42,first-.015,ink,0x646b66);
  for(const [i,w] of k.sides(k.outline).entries()){
    const l=w.length,n=Math.max(1,Math.round(l/1.99));
    const portalSide=i===17||i===21;
    for(let j=0;j<=n;j++){
      const s=l*j/n;
      if(portalSide && Math.abs(w.p(s,0)[0]-cx)<6.46)continue;
      const y=k.grade(w.p(s,0,.16));
      w.extrusion(s-.073,s+.073,y-.49,first-.15,.029,.219,bronze,pale);
      if(j%2===0)w.surface(s-.022,s+.022,y-.28,first-.35,.228,pale);
    }
    // Start the shop glass behind the two end jambs. The real ground
    // outline is skewed, so measure the opening in the portal frame.
    const at=x=>(x-w.p(0,0,.114)[0])/w.dx;
    const a=i===21?at(cx+6.3):0,b=i===17?at(cx-6.3):l;
    if(i<18||i>20){
      // One texture spans four bronze bays. Preserve the phase at
      // both ends, including the cut bays beside the corner display.
      const repeat=4*l/n;
      for(let j=0;j<n;j+=4){
        const start=j*l/n;
        const x=Math.max(a,start),X=Math.min(b,start+repeat);
        if(X-x<.012)continue;
        const u=(x-start)/repeat,v=(X-start)/repeat;
        w.surface(x,X,3.32,first-.43,.114,k.uv('arcade',u,v,.52,0));
        const base=t=>w.p(t,k.grade(w.p(t,0,.114))-.49,.114);
        k.face([base(x),w.p(x,3.32,.114),w.p(X,3.32,.114),base(X)],
          k.uv('arcade',u,v,1,.52));
      }
      for(const y of [3.37,6.11]){
        w.surface(a,b,y-.054,y+.054,.155,ink);
        k.detail(()=>w.cap(a,b,y-.054,.155,.107,shadow));
      }
    }
    // The continuous bronze edge laps the mullions and steps up
    // above the shop cornice, with its inside edge on the stone.
    w.extrusion(0,l,first-.47,first+.048,0,.237,bronze,pale);
    w.surface(0,l,first-.33,first-.22,.248,k.uv('light'));
  }
}

function display(k){
  // The refurbishment left the first row of punched windows and the
  // stone chamfer visible between the shop cornice and the display.
  const y=level(3)+.06,h=level(7)-.25;
  const radius=9.43;
  // The screen wraps towards the small lane opposite IFC, over a
  // chamfer in the stone. Do not copy advertising artwork or logos.
  const pt=(u,r)=>{
    const a=(u-1)*Math.PI/2;
    return [12.15+r*Math.cos(a),-12.4+r*Math.sin(a)];
  };
  const count=16;
  const plan=Array.from({length:count+1},(_,i)=>pt(i/count,radius));
  const inside=Array.from({length:count+1},(_,i)=>pt(i/count,radius-1.54));
  for(let i=0;i<count;i++){
    const w=k.strip(plan[i],plan[i+1]),l=w.length;
    w.surface(0,l,y+.17,h-.17,0,k.uv('display',i/count,(i+1)/count));
    for(const z of [y,h-.17])w.surface(0,l,z,z+.17,0,ink);
    w.cap(0,l,h,-1.54,0,ink);
    w.cap(0,l,y,0,-1.54,ink);
  }
  for(const end of [0,count]){
    const w=k.strip(plan[end],inside[end]);
    w.surface(0,w.length,y,h,0,ink);
    w.surface(w.length,0,y,h,0,ink);
  }
  k.volume([...plan,...inside.reverse()],y,h);

  // Curve the district lettering with the panel. The two short rules
  // beneath it are independent of the metal surround at the podium.
  const text=[
    '23 43 54 57 48 28 17 14 23/81 8a/63 83/67 87',
    '32 62 73 75 66 36 25 23 32/18 78/91 9a',
    '81 21 25 85/57 5a/1a 9a',
  ];
  const at=(a,b)=>{
    const [x,z]=pt(.5-a/(radius*Math.PI/2),radius+.096);
    return [x,(h+y)/2+b,z];
  };
  text.forEach((letter,i)=>{
    for(const part of letter.split('/'))for(const quad of signStrips(part,.55))
      k.face(quad.map(([u,v])=>at(2.04*(i-1)+.168*(u-5),.168*(v+5.5))),0x32283c);
  });
  for(const j of [-1,1]){
    const x=j*1.31;
    k.face([at(x-1.03,-1.37),at(x+1.03,-1.37),at(x+1.03,-1.22),at(x-1.03,-1.22)],0x563d59);
  }
}

function punched(k,w,n,start,row,seed){
  // Deep window jambs on the two storeys immediately above the shops.
  // Keep the lower band in the regular mesh so the opening reads from
  // the station while the narrow trim drops out at middle distance.
  const bay=w.length/n;
  for(let i=0;i<n;i++){
    const s=seed+i,t=9-row,a=i*bay,b=a+bay;
    const left=a+.16*bay,right=b-.16*bay;
    const low=start+.737,high=start+height-.56;
    const frame=(l,r,y,Y,c)=>w.surface(l,r,y,Y,.242,c);
    frame(a,b,start,low,stone);
    frame(a,b,high,start+height,rose);
    frame(a,left,low,high,stone);
    frame(right,b,low,high,stone);
    // Keep a dark metal frame behind the stone reveal on both near
    // ranges. The pane is set back from the face of the granite.
    w.surface(left,right,low,high,0,0x463e38);
    w.surface(left+.113,right-.113,low+.12,high-.123,.018,
      k.uv('granite',(s+.24)/12,(s+.76)/12,(t+.74)/10,(t+.24)/10));
    w.cap(left,right,low,0,.27,pale);
    w.cap(left,right,high,.242,0,shadow);
    w.end(left,low,high,.242,0,shadow);
    w.end(right,low,high,0,.242,bronze);
    k.detail(()=>{
      // These joints used to share a plane with the surrounding
      // granite. Give each its own depth after 1/180 m quantisation.
      w.surface(a,a+.046,start,start+height,.261,shadow);
      w.surface(left-.082,right+.082,high,high+.078,.268,pale);
      w.surface(left-.064,left,low,high,.268,pale);
      w.surface(left,right,low-.082,low,.27,bronze);
      w.surface(left+.082,right-.082,high-.171,high-.102,.037,ink);
    });
  }
}

function masonry(k){
  for(const [step,firstFloor,last] of [[0,3,7],[1,8,23],[2,24,27],[3,28,30]]){
    const y=level(firstFloor-1),h=level(last);
    const walls=k.tier(profile(step),y,h,0x82796d);
    const size=6+Math.max(0,2*step-1);
    for(const [i,w] of walls.entries()){
      const slot=i%size,side=Math.floor(i/size),l=w.length;
      const main=slot===0||slot===4;
      const n=main?Math.round(l/3.88):1;
      // The vertical reveal in the middle of each elevation is deeper
      // than the surrounding window returns and does not contain rooms.
      if(slot>0&&slot<4){
        w.surface(0,l,y,h,0,slot===2?0x452f27:0x825f54);
        for(let row=firstFloor;row<=last;row++)
          w.surface(0,l,level(row)-.068,level(row),.012,shadow);
        continue;
      }
      if(!step&&slot===5){
        // Solid chamfer beneath the first setback.
        w.surface(0,l,y,h,0,stone);
        for(let row=firstFloor;row<=last;row++)
          w.surface(0,l,level(row)-.05,level(row),.012,shadow);
        continue;
      }
      const seed=(3*side+slot+step)%(13-n);
      if(step===0){
        // Return the stone to the chamfer and to the centre slot. The
        // projecting window bands otherwise have open ends at both rows.
        // Only the last run on the south return projects beyond the
        // skew shop cornice. Tuck the soffit 17 mm into its bronze face.
        if(i===16){
          const fascia=k.strip(k.outline[9],k.outline[10]);
          const [x,,z]=fascia.p(0,y,.22);
          const cut=d=>{
            const t=w.p(0,y,d)[2];
            return [x+(t-z)*fascia.dx/fascia.dz,y,t];
          };
          k.face([cut(.242),w.p(l,y,.242),w.p(l,y),cut(0)],shadow);
        }
        w.end(0,y,level(4),0,.242,shadow);
        w.end(l,y,level(4),.242,0,shadow);
        for(let j=0;j<2;j++)punched(k,w,n,y+height*j,j,seed);
      }
      for(let f=Math.max(firstFloor,5);f<=last;f+=10){
        const rows=Math.min(last-f+1,10);
        const start=(side*7+firstFloor)%(11-rows);
        w.surface(0,l,level(f-1),level(f-1+rows),0,
          k.uv('granite',seed/12,(seed+n)/12,(start+rows)/10,start/10));
      }
      // Narrow projecting pink granite piers frame the inset glazing.
      const low=step===0?level(4):y;
      for(let j=0;j<=n;j++){
        const s=l*j/n;
        const lft=Math.max(0,s-.099),rgt=Math.min(l,s+.099);
        w.surface(lft,rgt,low,h,.071,rose);
        k.detail(()=>{
          w.end(lft,low,h,0,.071,shadow);
          w.end(rgt,low,h,.071,0,pale);
        });
      }
      if(!step){
        w.surface(0,l,level(4)-.11,level(4)+.18,.27,rose);
        w.surface(0,l,level(4)+.18,level(4)+.246,.27,shadow);
      }
      w.surface(0,l,h-.216,h,.114,stone);
      w.cap(0,l,h,0,.114,pale);
    }
  }
}

function drum(k,h){
  // Set the H towards IFC and leave an accessible crescent of roof on
  // the opposite side. Alternate dark vertical vanes on the drum.
  const top=h-2.45;
  const ring=k.circle(cx,cz,16.54,48);
  for(const [i,w] of k.tier(ring,crown,top,0x7b877c).entries()){
    const l=w.length;
    w.surface(0,l,crown,top,0,k.uv('louvre',(i%12)/12,(1+i%12)/12));
    w.surface(.026,.127,crown+.72,top-.48,.168,0x9c9d91);
    w.surface(0,l,crown,crown+.72,.071,stone);
    w.surface(0,l,top-.48,top,.048,bronze);
    w.surface(0,l,top-.37,top-.24,.071,k.uv('light'));
    k.detail(()=>{
      w.end(.026,crown+.72,top-.48,0,.168,bronze);
      w.end(.127,crown+.72,top-.48,.168,0,shadow);
      // The drum already has a lid inside this circle.
      w.cap(0,l,top,0,.201,pale);
    });
  }
  for(const w of k.sides(k.circle(cx,cz,16.17,32)))k.edge(w,0,w.length,top,.72);

  const x=cx+3.1,z=cz-4.8;
  const platform=k.helipad(x,z,12.52,12.52,top,h,0x74937e,{turn:true});
  k.volume(k.rect(...platform.slice(0,4)),top,h,0);
  k.box([-11.24,8.31,1.84,9.66],top,top+.31,ink,0x71977e);
  k.shed([-11.73,-6.28,-8.06,-1.16],top,top+2.27);
  for(const u of [-7.72,1.28]){
    k.plant(u,5.58,7.87,3.73,top+.31,1.36);
    k.volume(k.rect(u-3.935,u+3.935,3.715,7.445),top+.31,top+1.734);
  }
  for(const dz of [8.64,8.94]){
    k.box([-9,7.18,dz-.084,dz+.084],top+.31,top+.59,ink,0xc2c9bc);
  }
  return [x,z];
}

export function oneCentinel(site){
  const k=office(site,first,stoneAtlas);
  retail(k);
  display(k);
  masonry(k);
  const landing=drum(k,site.h);
  const proxy=(x,z,y,Y,c)=>k.proxy([cx-x,cx+x,cz-z,cz+z],y,Y,c);
  for(const [step,bottom,end] of [[1,6.5,23],[2,level(23),27],[3,level(27),30]]){
    const x=20.92,z=x-3.88*step;
    proxy(x,z,bottom,level(end),stone);
    proxy(z,x,bottom,level(end),stone);
    if(step>1)proxy(17,17,bottom,level(end),stone);
  }
  for(const [x,z] of [[16,6.25],[6.25,16],[12.72,12.72]])
    proxy(x,z,crown,131.55,ink);
  const [u,v]=landing;
  k.proxy([u-6.26,u+6.26,v-6.26,v+6.26],131.55,site.h,0x78988a);
  return k.finish(landing);
}

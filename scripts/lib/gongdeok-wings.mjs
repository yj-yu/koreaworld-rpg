// Cross-shaped floor plates wrap four short arcs of the central shaft.
// The outer bays terrace back over the last seven floors.
const gold=0xc3a168,edge=0x705235,light=0xe0ce98,bronze=0x57473b,stone=0xbcb6a8;
const R=14.21,H=7.03;
function plate(X,Z,reach){
  const pts=[],a=Math.asin(H/R),step=(Math.PI/2-2*a)/5;
  for(let j=0;j<4;j++){
    const rot=(u,v)=>{
      for(let i=0;i<j;i++)[u,v]=[-v,u];
      pts.push([X+u,Z+v]);
    };
    rot(reach,-H);
    rot(reach,H);
    for(let i=0;i<=5;i++){
      const angle=a+i*step;
      rot(R*Math.cos(angle),R*Math.sin(angle));
    }
  }
  return pts;
}

function trim(w,part,low,top){
  const {surface,length:l,extrusion:rib}=w;
  const n=part===0?4:2;
  for(let i=0;i<=n;i++){
    const p=l*i/n,width=(i===0||i===n)?.101:.047;
    rib(p-width,p+width,low,top,-.05,.21,edge,gold);
    surface(p-width*.55,p+width*.55,low,top,.218,light);
  }
  if(part===0){
    for(const x of [1.19,l-1.19]){
      rib(x-.22,x+.22,low,top,-.1,.38,bronze,gold);
      surface(x-.081,x+.081,low,top,.397,gold);
    }
  }
}

function band(k,w,part,low,top,count){
  const {surface,cap,length:l}=w;
  const end=part===0;
  if(!end){
    const u=part===1?0:l-2.19;
    surface(u,u+2.19,low+.05,top-.16,.022,k.uv('vent',.31,.72));
  }
  for(let i=1;i<=count;i++){
    const y=low+i*(top-low)/count;
    const a=end?-.24:part===1?-.35:l-2.35;
    const b=end?l+.24:part===1?2.35:l+.35;
    const d=end?.47:.59;
    if(!end||i%2===0||i===count){
      cap(a,b,y,-.026,d,light);
      surface(a,b,y-.156,y,d,gold);
    }
    k.detail(()=>{
      if(end&&i%2===1&&i!==count){
        cap(a,b,y,-.026,d,light);
        surface(a,b,y-.156,y,d,gold);
      }
      cap(a,b,y-.156,d,-.026,edge);
      if(!end){
        surface(0,l,y-.31,y-.16,.26,edge);
        surface(a,b,y-.32,y-.163,d-.18,gold);
      }
    });
  }
}

export function wings(k,X,Z){
  const {base,h}=k.site;
  const floor=n=>base+n*(h-6.7-base)/32;
  for(const [start,stop,reach] of [[0,25,24.35],[25,29,20.83],[29,32,16.25]]){
    const low=floor(start),top=floor(stop);
    const sides=k.tier(plate(X,Z,reach),low,top,stone);
    for(const [i,w] of sides.entries()){
      const j=i%8,arm=Math.floor(i/8),arc=j>=2&&j<=6;
      const a=arc?(j-2)/5*.24+arm*.25:.163*arm+(j===7?.173:0);
      const b=a+(arc?.24/5:(j===0?10:6)/32);
      w.surface(0,w.length,low,top,0,k.uv('gilt',a,b,1-start/32,1-stop/32));
      if(!arc){
        trim(w,j,low,top);
        band(k,w,j,low,top,stop-start);
      }else{
        w.surface(0,.077,low,top,.012,gold);
        w.surface(0,w.length,top-.16,top,.021,edge);
      }
    }
    for(const [x,z] of [[reach,H],[H,reach],[11.94,11.94]]){
      k.proxy([X-x,X+x,Z-z,Z+z],low,top,arcColor(x,z));
    }
  }
}
function arcColor(x,z){return x===z?0x766044:0x998767;}

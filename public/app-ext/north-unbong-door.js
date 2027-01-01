const glazed=0x4e6265,white=0xf7f0df,sill=0xc8bda8,steel=0x806f59;

export function doorway(k){
  // Shadow behind the transom, recessed glass and paired handles.
  k.box(0,1.693,6.224,4.292,3.347,.16,0x635c4e);
  for(let j=-2;j<=2;j++)k.box(.991*j,1.691,6.356,.097,3.253,.137,white);
  for(let j=0;j<4;j++){
    const a=(j-1.5)*.991;
    k.front(a,1.308,6.316,.891,2.467,glazed,null,.69);
    k.front(a,2.938,6.317,.904,.548,0x52636a);
    k.box(a,.273,6.36,.889,.415,.073,sill);
    for(const h of [.528,2.517,2.634,3.276]){
      k.box(a,h,6.378,.935,.075,.091,white);
    }
    if(j%3){
      k.box(.23*a,1.216,6.491,.035,.677,.048,steel);
      for(const h of [.944,1.493])k.box(.23*a,h,6.42,.046,.047,.155,sill);
    }
  }
  for(const s of [-1,1]){
    const u=s*2.351;
    k.box(u,1.703,6.452,.457,3.481,.678,white);
    k.box(u,.349,6.451,.507,.698,.765,0xaea594);
    k.front(u,2.174,6.805,.226,.431,steel);
    k.box(u,2.191,6.848,.189,.321,.163,0xfce8af);
    k.box(u,2.376,6.849,.252,.066,.234,steel);
  }
  k.box(0,3.423,7.149,5.611,.168,2.371,sill);
  k.box(0,3.556,7.153,5.712,.157,2.419,white);
  for(const x of [-1.621,0,1.621])k.box(x,3.32,7.529,.546,.061,.213,0xfff6dd);
}

// Match the front path rather than levelling the whole village.
export function landing(k,land,steps,x,z,h){
  const half=2.629,z0=z-6.19,top=h+.027;
  const d=.369,landing=2.237;
  const n=Math.max(1,Math.ceil((top-land.ground(x,z0-landing))/.166));
  const length=landing+n*d;
  const low=land.ground(x-half-n*d,z0);
  const rise=(top-.5*(low+land.ground(x,z0-length))-.034)/(n+1);
  steps.push({x,z:z0,half,top,landing,d,length,rise,sign:-1,returns:true});
  for(let j=0;j<=n;j++){
    const w=j?d:landing+.123,t=6.19+landing+j*d-w*.5;
    const y=.027-j*rise;
    const breadth=2*(half+j*d);
    k.box(0,y*.5-.409,t,breadth-.041,.816+y,w,0x9d9080);
    k.box(0,y-.03,t+.014,breadth,.062,w+.024,0xd7c9b6);
    if(!j)continue;
    // Continue each step round the corner so a diagonal exit
    // from the landing is no steeper than the way in.
    const len=landing+(j-1)*d;
    for(const s of [-1,1]){
      const u=s*(half+(j-.5)*d),v=6.19+len*.5;
      k.box(u,y*.5-.408,v,d-.034,.816+y,len,0x9d9080);
      k.box(u+s*.009,y-.03,v,d+.021,.062,len+.017,0xd7c9b6);
    }
  }
  for(const side of [-1,1])land.block(x+side*2.35,z0-.318,.474,.691,h+3.426);
}

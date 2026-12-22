// Hyundai 41 Tower. Narrow end bays, long stone bands and a recessed
// plant enclosure under the helipad. Dimensions below are in metres.
const limestone=0xd4cec1,edge=0xefe9da,shadow=0x766f65;
const seam=0xa6a093,steel=0x607885,silver=0xa8b2b6,slate=0x3d505e;
const shops=22.06,cornice=160.14,roof=163.11;
const outline=[-8.44,22.94,-21.91,28.74];

function lower(kit){
  const {base,rect,volume,proxy,sides,uv}=kit;
  const plan=[[-13.9,-32.03],[36.09,-32.03],[36.09,40.93],
    [-22.94,40.93],[-22.94,-9.81],[-13.9,-9.81]];
  volume(plan,base,shops);
  kit.roof(plan,shops,0x979688);
  proxy([-13.9,36.09,-32.03,40.93,base,shops,0xbaafa3],-9);
  proxy([-22.94,-13.9,-9.81,40.93,base,shops,0xbaafa3],-9);
  for(const [i,w] of sides(plan).entries()){
    const {length:l,surface,extrusion:rib}=w;
    const n=Math.max(2,Math.round(l/5.95));
    surface(0,l,base,shops,0,uv('studio',0,n/18,.75,0));
    for(let j=0;j<=n;j++){
      const x=j*l/n;
      rib(x-.23,x+.23,base,shops,-.044,.36,j%3?seam:limestone);
    }
    for(let j=1;j<=3;j++){
      const y=base+j*(shops-base)/3;
      rib(-.18,l+.18,y-.94,y,-.06,.56,limestone,edge,shadow);
      surface(.14,l-.14,y-.71,y-.58,.59,seam);
      if(i===1 || i===2)surface(.24,l-.24,y-.11,y-.04,.58,uv('liner'));
    }
    // Glazed retail floors with joint covers and a recessed strip
    // above each row of display windows. The street entrance carries
    // a single nameplate immediately above its glass doors.
    for(let k=0;k<n;k++){
      const x=(k+.5)*l/n;
      rib(x-.079,x+.079,base,shops,.02,.134,steel);
      for(let j=0;j<3;j++){
        const y=base+(shops-base)*j/3;
        const a=k*l/n+.26,b=(k+1)*l/n-.26;
        surface(a,b,y+2.82,y+2.95,.147,silver);
        surface(a,b,y+.12,y+.29,.147,slate);
        if((k+j+i)%4!==0)surface(a,b,y+3.16,y+3.24,.149,uv('liner'));
      }
    }
  }
  // Equipment stays well clear of the landings on the long terrace.
  for(const z of [-11.63,11.81]){
    kit.plant(29.17,z,7.82,4.09,shops,1.94);
    volume(rect(25.26,33.08,z-2.045,z+2.045),shops,shops+2.004);
  }
}

function ribbons(kit){
  const {rect,uv,nameplate,sides,volume,proxy}=kit;
  const ring=rect(...outline);
  volume(ring,shops,roof);
  proxy([...outline,shops,roof,0xbcbdb9],-14);
  kit.roof(ring,roof,0x99958c);
  for(const [i,w] of sides(ring).entries()){
    const {length:l,surface,extrusion:rib,cap}=w;
    const long=i%2,cols=long?32:20;
    const groups=long?1:3;
    const dx=(l-1.68)/groups;
    const start=i>=2?1:0,end=i>=2?1-cols/32:cols/32;
    surface(0,l,shops,roof,0,limestone);
    for(let k=0;k<groups;k++){
      const a=.84+k*dx,b=a+dx;
      const u=f=>start+(end-start)*f/groups;
      surface(a+.16,b-.16,shops+.23,cornice,.057,uv('office',u(k),u(k+1)));
      if(!long)rib(a-.16,a+.16,shops,cornice,.012,.214,seam,limestone);
    }
    for(const a of [0,l-.93])
      rib(a,a+.93,shops,roof,-.08,.23,limestone,edge,shadow);
    const pitch=(cornice-shops-.23)/36;
    for(let j=1;j<=36;j++){
      const y=cornice-pitch*(36-j);
      const h=j===36?.51:pitch*.397;
      rib(.53,l-.53,y-h,y,.031,.205,limestone,edge,shadow);
      surface(.92,l-.92,y-.19,y-.14,.218,seam);
      if(long && j%3===0){
        for(let t=1;t<=7;t++){
          const u=l*t/8;
          surface(u-.026,u+.026,y-h,y-.19,.22,seam);
        }
      }
      // Subdivide the band immediately below the crown into picture windows.
      if(j===36)for(let t=1;t<cols/4;t++){
        const x=.84+(l-1.68)*t*4/cols;
        rib(x-.23,x+.23,y-pitch+.04,y-h,.044,.157,limestone);
      }
    }
    rib(-.23,l+.23,roof-.44,roof,-.46,.45,edge,limestone,shadow);
    cap(.6,l-.6,roof-.451,.37,.31,uv('liner'));
    if(!long)nameplate(w,l/2,cornice+.23,.26,2.04,kit.site.sign);
    else nameplate(w,l*.79,cornice+.24,.26,2.09,'41');
  }
}

function equipment(kit){
  const {site:{landing:[x,z],h},rect,solid,block,volume,proxy,helipad,plant}=kit;
  const boxes=[[.42,14.02,-10.43,18.18],[-5.96,17.62,-17.04,-12.17],
    [-5.96,17.62,20.36,25.35]];
  solid(rect(...boxes[0]),roof,h-1.63,seam,0x899ca3);
  proxy([...boxes[0],roof,h,seam],0);
  for(const [a,b,c,d] of boxes.slice(1)){
    for(const u of [a+5.27,b-5.27]){
      plant(u,(c+d)/2,9.64,d-c,roof,1.35);
      volume(rect(u-4.82,u+4.82,c,d),roof,roof+1.414);
    }
  }
  for(const u of [-6.81,-.56,14.91,21.05])
    block(u-.16,u+.16,-20.1,26.93,roof,roof+.29,limestone);
  for(const v of [-19.84,-11.37,-2.89,9.74,19.12,26.83])
    block(-6.81,21.05,v-.16,v+.16,roof,roof+.28,limestone);
  // Shallow raised parapets and slotted plant screens around the
  // central riser. Keep the walking surface on the service deck clear.
  for(const [j,w] of kit.sides(rect(...outline)).entries()){
    const {length:l,extrusion:rib,surface}=w;
    const bays=j%2?9:6;
    rib(-.12,l+.12,roof,roof+.62,-.33,.14,seam,edge);
    surface(l,0,roof,roof+.62,-.33,limestone);
    for(let k=0;k<=bays;k++){
      const a=l*k/bays;
      rib(a-.16,a+.16,roof,roof+.73,-.49,.2,limestone,edge);
    }
    const corners=[[0,-.34],[l,-.34],[l,.14],[0,.14]].map(([a,b])=>{
      const [x,,z]=w.p(a,0,b);
      return [x,z];
    });
    volume(corners,roof,roof+.62);
  }
  for(const [i,w] of kit.sides(rect(...boxes[0])).entries()){
    const {length:l,extrusion:rib,surface}=w;
    const n=i%2?7:4;
    for(let j=0;j<n;j++){
      const a=l*j/n+.38,b=l*(j+1)/n-.38;
      surface(a,b,roof+.28,h-2.12,.058,kit.uv('vent'));
      rib(a-.22,b+.22,h-2.12,h-1.96,.03,.32,steel,silver);
    }
  }
  for(const v of [-8.4,13.96]){
    plant(x,v,8.58,3.45,h-1.63,1.16);
    volume(rect(x-4.29,x+4.29,v-1.725,v+1.725),h-1.63,h-.406);
  }
  const pad=helipad(x,z,11.74,12.47,h-1.63,h,0x407962);
  volume(rect(...pad.slice(0,4)),h-1.63,h,0);
}

export function hyundai41(kit){
  lower(kit);
  ribbons(kit);
  equipment(kit);
}

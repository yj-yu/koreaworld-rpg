// The two halves meet on the same vertical plane above the forecourt.
// Preserve the station path, the low shop on the east and both rear drives.
const limestone=0xd8d5c9,trim=0xb79765,dark=0x394348,slab=0x999e97;
const west=[[-53.7,2.4],[-43,-7],[-36,-14.3],[-20,-14.3],[-20,-10],
  [0,-10],[0,18.7],[-8,18.7],[-8,21.7],[-15,21.7],[-15,36.3],
  [-36.7,36.3],[-53.7,18.9]];
const east=[[0,-10],[3,-10],[3,-19.8],[17,-19.8],[20,-36.6],
  [36.3,-36.6],[40,-20.2],[53.9,-20.2],[53.9,-4.4],[42.2,-4.4],
  [37.7,.4],[37.7,14.55],[17.5,14.55],[15.5,18.7],[0,18.7]];

function rooms(k,w,low,y,j){
  const {surface,extrusion:rib,length:l}=w;
  const start=j%4/8,end=start+Math.min(11,Math.max(1,Math.round(l/2.6)))/24;
  surface(0,l,low,y,0,k.uv('hotel',start,end));
  for(const h of [low+.16,y-1.15,y-.36]){
    rib(-.024,l+.024,h-.2,h+.14,-.12,.19,dark,limestone);
  }
  if(l<5)return;
  const n=Math.max(1,Math.round(l/6));
  for(let i=0;i<n;i++){
    const a=i*l/n;
    rib(a-.16,a+.16,low,y-.38,-.075,.32,limestone);
    surface(a-.09,a+.09,low+.2,y-1.34,.34,trim);
  }
  k.detail(()=>{
    for(let i=1;i<6;i++){
      const h=low+i*(y-low)/6;
      surface(0,l,h-.21,h+.03,.1,limestone);
      w.cap(0,l,h+.03,0,.1,trim);
    }
  });
}

function support(k,u,v,low){
  const [a,b]=k.plan(u,v),y=k.grade(a,b);
  const plan=[a-.58,a+.58,b-.58,b+.58];
  k.box(plan,y-1.8,low,dark);
  k.proxy(plan,y-1.8,low,dark);
  k.block(a-.86,a+.86,b-.86,b+.86,low-.69,low-.07,slab);
  for(const w of k.sides(k.rect(...plan))){
    w.surface(.22,w.length-.22,y-.51,low-.23,.025,trim);
  }
}

// In the front elevation the central two bays are recessed behind a
// stone surround. Build this face once, across the shared panel joint.
function hall(k,low,y){
  const wall=k.strip(k.plan(8.54,18.7),k.plan(-7.98,18.7));
  const {length:l,extrusion:rib,surface}=wall;
  const corner=(u,v)=>{
    const [x,,z]=wall.p(u,0,v);
    return [x,z];
  };
  k.volume([corner(l,1.06),corner(l,0),corner(0,0),corner(0,1.06)],low,y+.2);
  const facade=0x8a8274;
  const frame=0x554938;
  const bottom=low+.31,top=y-2.69;
  rib(0,l,low+.02,bottom,-.2,1.06,facade);
  rib(0,l,top,y+.2,-.1,1.06,facade,limestone);
  for(const [a,b] of [[0,1.21],[l-1.21,l],[l/2-.52,l/2+.52]]){
    rib(a,b,bottom,top,-.15,1.06,facade);
    surface(a+.07,a+.17,bottom,top,1.08,limestone);
  }
  for(const [a,b] of [[1.21,l/2-.52],[l/2+.52,l-1.21]]){
    surface(a,b,bottom,top,.53,k.uv('lobby',0,.27,1,0));
    for(let j=1;j<6;j++){
      const t=bottom+j*(top-bottom)/6;
      rib(a,b,t-.097,t+.087,.5,.68,frame,trim);
      surface(a,b,t,t+.054,.69,trim);
    }
    for(let j=1;j<3;j++){
      const s=a+j*(b-a)/3;
      rib(s-.06,s+.06,bottom,top,.5,.73,trim);
    }
  }
  rib(l/2-.22,l/2+.22,bottom,y+.78,.95,1.41,limestone);
  k.nameplate(wall,l*.74,top+.7,1.2,1.37,'호텔');
  for(const w of [3.64,l-3.64])wall.cap(w-.76,w+.76,low-.034,.62,-.43,k.uv('light'));
}

export function hotel(k,low){
  const first=k.site.unit===101,y=k.site.base;
  const plan=first?west:east;
  const walls=k.tier(plan.map(p=>k.plan(...p)),low,y,slab);
  for(const [j,w] of walls.entries()){
    if(plan[j][0]===0&&plan[(j+1)%plan.length][0]===0)continue;
    rooms(k,w,low,y,j);
  }
  if(first)hall(k,low,y);
  const [x,z]=k.plan(...k.site.axis);
  const f=(l,r,n,s)=>k.proxy([x+l,x+r,z+n,z+s],-7,low,dark);
  f(-24.7,24.7,-7.1,7.1);
  f(-7.1,7.1,-24.7,24.7);
  const blocks=first?[[-53.7,-15,2.4,29],[-40,0,-10,18.7],[-36,-15,29,36]]:
    [[0,37.7,-10,14.55],[4,53.9,-20.2,-5],[20,36.3,-36.6,-20.2]];
  for(const [a,b,c,d] of blocks){
    const [l,t]=k.plan(a,c),[r,s]=k.plan(b,d);
    k.proxy([l,r,t,s],low,y,limestone);
  }
  const posts=first?[[-9.8,20.1],[-2,-8],[-2,16.9],[-45,21.4]]:
    [[8,16.9],[16,11.4],[5.3,-1.9],[36.5,-23]];
  for(const [u,v] of posts)support(k,u,v,low);
}

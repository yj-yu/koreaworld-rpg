// The stone setbacks terminate below a circular steel frame. The
// landing surface is square. Leave daylight between the radial ribs.
const {max,abs,cos,sin,PI}=Math;
const stone=0xdeceb1,white=0xf1e7ce,metal=0x908673,steel=0x586468,deck=0x89877c;
const fixed=n=>+n.toFixed(3);

function penthouse(kit,coll,plan,low,h){
  kit.roof(plan,h,deck);
  coll.push({pts:plan,low,h,lift:false});
  for(const {length:l,surface,extrusion:rib} of kit.sides(plan)){
    const n=max(1,Math.round(l/4.48));
    for(let j=0;j<n;j++){
      const a=l*j/n,b=l*(j+1)/n;
      surface(a,b,low,h,0,kit.uv('loft',j%3/8,(j%3+3)/8,.33,0));
      rib(a-.21,a+.21,low,h,-.22,.24,stone,white);
    }
    rib(l-.21,l+.21,low,h,-.22,.24,stone,white);
    rib(-.27,l+.27,h-.47,h,-.21,.38,stone,white,metal);
    surface(.24,l-.24,h-.69,h-.55,.134,metal);
    if(l>5.5){
      surface(.21,l-.21,low+.43,low+.77,.02,kit.uv('vent'));
      surface(.22,l-.22,h-.41,h-.34,.411,kit.uv('liner'));
    }
  }
}

function rim(kit,site,coll){
  const {h,landing:[x,z]}=site;
  const {strip,uv}=kit;
  const half=6.47,r=10.1,n=32;
  const ring=kit.circle(x,z,r,n);
  for(const [j,w] of kit.sides(ring).entries()){
    const {length:l,extrusion:rib,surface,p}=w;
    const lo=h-1.02,hi=h-.078;
    rib(-.043,l+.043,lo,hi,-.32,.08,stone,white,metal);
    surface(l,0,lo,hi,-.32,steel);
    surface(0,l,h-.89,h-.79,.104,metal);
    const beam=(s,low,high,width,depth)=>{
      const pts=[[-width,-depth],[width,-depth],[width,depth],[-width,depth]].map(([a,b])=>{
        const [u,,v]=s.p(s.length/2+a,0,b);
        return [fixed(u),fixed(v)];
      });
      coll.push({pts,low:fixed(low),h:fixed(high),lift:false});
    };
    const [a0,,b0]=p(0,0,-.12),[a1,,b1]=p(l,0,-.12);
    const wall=strip([a0,b0],[a1,b1]);
    beam(wall,lo,hi,l/2,.21);
    if(j%2)continue;
    const a=j*2*PI/n,dx=cos(a),dz=sin(a);
    const dist=half/max(abs(dx),abs(dz));
    const start=[x+(dist-.16)*dx,z+(dist-.16)*dz];
    const strut=strip(start,ring[j]);
    strut.extrusion(0,strut.length,h-.93,h-.27,-.126,.126,metal,white,steel);
    strut.surface(strut.length,0,h-.93,h-.27,-.126,steel);
    beam(strut,h-.93,h-.27,strut.length/2,.126);
    if(j%4===0)surface(0,.3,h-.64,h-.33,.12,uv('beacon'));
  }
}

export function steppedRoof(kit,site,coll,far,walls){
  const {roof:y,h,landing:[x,z]}=site;
  const {rect}=kit;
  const mid=fixed(y+5.92),high=fixed(h-2.05);
  const steps=[[-18.61,-6.93],[-6.48,-6.93],[-6.48,-1.58],[6.93,-1.58],
    [6.93,20.18],[-18.61,20.18]];
  penthouse(kit,coll,steps,y,mid);
  penthouse(kit,coll,rect(-18.24,-5.62,7.82,20.08),mid,high);
  far.push([-18.61,6.93,-1.58,20.18,y,mid,stone],
    [-18.24,-5.62,7.82,20.08,mid,high,stone],
    [x-9.78,x+9.78,z-9.78,z+9.78,high,h,white]);
  walls.push(-14,-14,0);
  for(const [u,v,w,d,b] of [[-12.5,1.81,7.24,4.6,mid],[1.43,11.89,5.33,6.86,mid],[5,-5.2,5.7,4.79,y]]){
    kit.plant(u,v,w,d,b,1.74);
    coll.push({pts:rect(u-w/2,u+w/2,v-d/2,v+d/2),low:b,h:fixed(b+1.804),lift:false});
  }
  const pad=kit.helipad(x,z,12.94,12.94,high,h,0xd7d7c8);
  coll.push({pts:rect(...pad.slice(0,4)),low:high,h,lift:0});
  rim(kit,site,coll);
}

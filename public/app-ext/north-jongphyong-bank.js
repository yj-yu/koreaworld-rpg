import {footprint} from './north-display-kit.js';
const {sin,cos,min,max,abs,floor,PI}=Math;

// Keep the cultivated strip level with the tile. Above it a shallow
// cut rises to the hut, then tapers back into the same ten metre grid.
const width=27,dx=1.8,n=30,rim=-12.8;
const rows=[0,.81,1.697,2.58,3.58,5.091,7.114,9.126,11.21,13.623,
  15.77,17.776,19.614,21.088,22.782,24.843,26.793,28.551];
export function ledge(site){
  const a=site.angle*PI/180,c=cos(a),s=sin(a),grid=[];
  let active=false;
  function* build(k,land){
    for(const [j,d]of rows.entries()){
      const line=[];
      for(let i=0;i<=n;i++){
        const x=i*dx-width,z=rim-d;
        const wobble=.15*sin(i*1.319)+.129*cos(i*4.36+j*2.41);
        const edge=min(i,n-i,rows.length-1-j);
        const t=min(1,edge*.249,max(0,d*.065+(d-1.18+wobble)*.296));
        const h=t*(1.471+.149*sin(.31*x)+.112*cos(d*.842+.145*x)+wobble*.446);
        const y=land.ground(x,z)+(edge&&j?h+.014:-.068);
        line.push([x,y,z]);
        if(i&&j){
          const old=grid[j-1],clay=j<5;
          const pigment=clay?(i%3?0xffb788:0xf9ba8f):j===5?0xbcc47f:0xb0d877;
          const u=13+16*((i*73+j*7)%5),v=7+11*((j*13+i)%4);
          const art=clay?[u,v,102,78]:[u+35,v+14,54,42];
          k.face(old[i-1],old[i],line[i],line[i-1],pigment,art,clay?.887:.986);
        }
      }
      grid.push(line);
      yield;
    }
    land.rise=read;
  }

  function read(x,z){
    const u=(x+width)/dx,v=rim-z,i=floor(u);
    if(!grid.length||i<0||i>=n||v<0||v>rows[rows.length-1])return;
    let j=0;
    while(v>rows[j+1])j++;
    if(!grid[j+1])return;
    const l=grid[j],h=grid[j+1],b=u-i,d=(v-rows[j])/(rows[j+1]-rows[j]);
    return l[i][1]*(1-max(b,d))+h[i+1][1]*min(b,d)
      +(d>b?h[i][1]:l[i+1][1])*abs(b-d);
  }
  const surface={...footprint(site,width,-42,rim,3.3),floor(X,Z){
    if(!active)return;
    const x=X-site.x,z=Z-site.z;
    const y=read(c*x+s*z,c*z-s*x);
    if(y!==undefined)return site.y+y;
  }};
  return {build,surface,open(){active=true;},clear(){active=false;grid.length=0;}};
}

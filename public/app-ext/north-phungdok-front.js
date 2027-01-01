import {gates} from './north-phungdok-walls.js';
import {stone} from './north-phungdok-paint.js';

const white=0xefe8d6;
function marker(k,x,h,z,j,block){
  k.place(x,h,z,0);
  k.box(0,.174,0,1.066,.361,.759,0xb6b0a6);
  k.box(0,1.049,0,.718,1.758,.35,white);
  k.box(0,1.941,0,.826,.128,.476,0xebe8dc);
  k.front(0,1.142,.202,.614,1.44,0xffffff,[350+30*j,130,28,104]);
  block(x,h-.166,z,.922,.65,2.166);
}
export function placards(k,homes,flats,block){
  for(const i of [1,3,9,14]){
    const [u,v,,b]=homes[i];
    marker(k,u+(gates[i]>0?-5.681:5.481),b-.547,v+9.455,+(i===9||i===1),block);
  }
  const [x,z,,h]=flats[1];
  k.place(x,h,z,0);
  k.box(-8.583,6.426,6.597,4.535,1.439,.13,0xb22420);
  k.front(-8.583,6.426,6.673,4.431,1.337,0xffffff,[414,130,96,29]);
}

export function* verge(k,homes,block,add,read){
  for(const [i,[x,z,,level]]of homes.entries()){
    const u=gates[i],h=level-.113;
    k.place(x,h,z,0);
    for(const j of [-1,1]){
      const l=j<0?-7.851:u+1.034,r=j<0?u-1.034:7.851;
      const f=9.659,n=Math.ceil((r-l)/2.558);
      const lip=t=>Math.max(-.682,read(x+t,z+f)-h+.188);
      for(let m=0;m<n;m++){
        const a=l+(r-l)*m/n,b=l+(r-l)*(m+1)/n,f1=lip(a),f2=lip(b);
        k.face([a,f1,f],[b,f2,f],[b,-.039,8.568],[a,-.039,8.568],
          m%2?0x95a455:0x96a551,[34,142,38,34]);
        k.face([a,-1.321,f],[b,-1.321,f],[b,f2,f],[a,f1,f],0xede4db,stone);
        k.face([a,f1,f+.067],[b,f2,f+.067],[b,f2,f-.063],[a,f1,f-.063],white);
        k.face([a,f1-.062,f+.067],[b,f2-.062,f+.067],[b,f2,f+.067],[a,f1,f+.067],white);
        add(x+a,x+b,z+8.568,z+f,(d,p)=>{
          const e=(p-a-x)/(b-a),q=1-d/(f-8.568);
          return h+(q>e?-.039*q+(1-q)*f1:f1*(1-e)+f2*(e-q)-.039*q);
        });
      }
      for(const a of [l,r])k.face([a,-1.34,f],[a,lip(a),f],[a,-.039,8.568],[a,-1.34,8.568],0xb9b5a4);
      // The short side returns separate the front beds from the back path.
      k.box(j*7.126,-.029,3.21,1.43,1.475,.166,0xe0d8c4);
      k.box(j*7.126,.748,3.21,1.51,.093,.233,white);
      block(x+j*7.126,h-.788,z+3.21,1.43,.166,1.62);
    }
    yield;
  }
}

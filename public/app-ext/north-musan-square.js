import {floor} from './north-musan-print.js';

// At the eastern edge of the crossing the pavement is 23 cm
// above the ground. The kerb itself slopes along the entire block.
const n=56,width=80.3/n;
export function kerb(height){
  return Array.from({length:n+1},(_,i)=>height(-40.8+width*i,36.96)+.226);
}

export function level(x,z,edge){
  if(x< -40.8||x>39.5||z< -48||z>36.96)return;
  if(z>33){
    const a=(x+40.8)/width,i=Math.max(0,Math.min(n-1,Math.floor(a)));
    const q=a-i,t=(z-33)/3.96;
    return .12+(edge[i]*(1-q)+edge[i+1]*q-.12)*t;
  }
  if(z>27.112&&z<31.17&&Math.abs(x)>7.99&&Math.abs(x)<33.49&&(x<21.13||x>24.04))return .258;
  if(x< -24.7&&x> -36.5&&z>0&&z<5.61)return .19;
  if(x>14.54&&x<30.66&&z< -3.43&&z> -16.52){
    if(Math.abs(x-22.6)<.911&&z< -4.4&&z> -15.73)return .265;
    return .229;
  }
  if(z>3.4)return .12;
  if(z> -19&&x> -36.5&&x<35)return .19;
  return .12;
}

export function* square(k,block,edge){
  k.box(-.65,-.09,-7.5,80.3,.42,81,0x65646a);
  for(let i=0;i<n;i++){
    const x=-40.8+width*i;
    k.face([x,edge[i],36.96],[x+width,edge[i+1],36.96],
      [x+width,.121,33],[x,.121,33],0x8a877f,null,.85);
  }
  k.box(-.74,.15,-7.82,71.52,.08,22.44,0xc7b9a6);
  k.box(-30.552,.144,4.49,11.83,.093,2.373,0xdcd7ca);
  for(let i=0;i<17;i++)for(let j=0;j<5;j++){
    const x=-36.5+i*4.204,z=-19+j*4.48;
    k.face([x,.194,z+4.48],[x+4.204,.194,z+4.48],
      [x+4.204,.194,z],[x,.194,z],0xeee8db,floor);
  }
  for(const sign of [-1,1]){
    const a=sign*8.56;
    k.box(a,1.322,27.392,.057,2.417,.061,0x888b8c);
    k.box(a,2.285,27.38,.788,.759,.064,0x244e84);
    k.box(a,1.782,27.384,.692,.237,.038,0x24537c);
    block(a,27.392,.085,.085,2.7);
    for(const [x,y,w,h] of [[-.119,2.277,.068,.506],[.045,2.497,.336,.071],
      [.045,2.287,.336,.074],[.183,2.39,.066,.202],[0,1.803,.36,.074]]){
      k.front(a+x,y,27.422,w,h,0xfcf7ee);
      k.front(a-x,y,27.336,w,h,0xfcf7ee);
    }
    for(let i=0;i<=10;i++)k.box(sign*(8.53+2.49*i),.127,23,.077,.008,5.62,0xe9e6dc);
    k.box(sign*20.98,.128,25.77,24.98,.009,.089,0xf7f6ed);
  }
  yield;
}

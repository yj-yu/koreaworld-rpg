// Align the paving with the door, then let the dirt track run parallel
// to the road. The small joints and grass are part of the post mesh.
export function paving(x,z){
  if(x>1.408&&x<3.514&&z>-.896&&z<2.36)return .036;
  return Math.abs(z-.111*x)<.84?.015:0;
}

export function approach(k,crown){
  const edge=x=>.111*x;
  const at=(x,z,lift=.014)=>[x,crown(x,z)+lift,z];
  const tone=[0xb6a385,0xb4a183,0xb9a688,0xb5a287];
  k.place(0,0,0,0);
  const left=[],right=[];
  for(let i=0;i<=36;i++){
    const x=i*.64-13.86,z=edge(x);
    const tip=Math.max(.074,Math.min(1,i/3,(36-i)/5));
    left.push(at(x,z-(.803+.071*Math.sin(i*42))*tip));
    right.push(at(x+.116*Math.cos(i*2.37),z+(.76+.163*Math.sin(i*7))*tip));
    if(i)k.face(left[i-1],right[i-1],right[i],left[i],tone[i%4]);
  }
  function slab(u,v,w,d,h,color){
    k.face(at(u,v,h),at(u,v+d,h),at(u+w,v+d,h),at(u+w,v,h),color);
  }
  slab(1.416,-.893,2.083,3.245,.022,0x8a8575);
  for(let i=0;i<3;i++)for(let j=0;j<5;j++){
    const x=1.424+i*.692,z=-.894+j*.647;
    slab(x,z,.665,.619,.036,[0xbeb9a6,0xc3bba9,0xb8b5a8][(i+j*2)%3]);
    slab(x+.161,z+.083,.267,.028,.043,0xb4af9f);
  }

  const tips=[0x6a7231,0x777a37,0x857e3e,0x60672f];
  for(let i=1;i<73;i++){
    const x=-12.18+i*.262,z=edge(x)+1.06+.277*Math.cos(i*2.44);
    if(x>1.268&&x<3.663)continue;
    for(let j=0;j<4;j++){
      const u=x+.059*Math.cos(i*j*47),v=z+.09*Math.sin(i+j);
      const h=crown(u,v)-.011,t=(i+j)*2.17,a=Math.cos(t),b=Math.sin(t);
      const p=[u-a*.028,h,v-b*.028],q=[u+a*.034,h,v+b*.034];
      const r=[u-b*.079,h+.125+.092*Math.sin(143*i+j),v+a*.105];
      k.face(p,q,r,null,tips[(i+j)%4]);
    }
  }
}

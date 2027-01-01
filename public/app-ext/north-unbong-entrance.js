const iron=0x525d59,tile=0xdbd8c9,lip=0xf6f1e7;

// A shaded porch. Two narrow doors under the projecting sill.
// The rear entrance has a shorter awning above a single door.
export function entrance(k,x,back){
  const z=back?4.759:4.766;
  const w=back?1.396:1.958;
  k.box(x,1.123,z+.031,w+.258,2.253,.158,0xd2c8b3);
  k.box(x,1.032,z+.121,w,2.108,.079,0x394946);
  const wood=back?0x875841:0x73452d;
  for(const s of [-1,1]){
    const u=x+s*w*.25;
    k.front(u,1.059,z+.166,w*.5-.049,2.005,wood);
    k.front(u,1.411,z+.183,w*.5-.203,.982,0x36453f);
    k.front(u,1.46,z+.188,w*.5-.241,.812,0x4c6269);
    k.front(u,1.344,z+.194,w*.5-.144,.045,wood);
    k.front(u,.444,z+.174,w*.5-.18,.49,0x835035);
    k.box(x+s*.111,1.086,z+.243,.034,.314,.064,0xc6c0a8);
  }
  k.box(x,2.288,z+.643,w+.695,.162,1.604,tile);
  k.box(x,2.402,z+.686,w+.777,.069,1.654,iron);
  k.box(x,2.163,z+.693,.417,.068,.224,lip);
  if(back)return;
  for(const s of [-1,1]){
    k.box(x+s*1.199,1.107,z+1.225,.187,2.25,.19,lip);
    k.box(x+s*1.199,.196,z+1.225,.234,.418,.246,0xa79c86);
  }
  // A small rack with three lift-up lids.
  for(let i=0;i<3;i++){
    const h=1.044+i*.208;
    k.box(x+1.547,h,z+.116,.433,.185,.197,i===1?0x467473:0x396063);
    k.box(x+1.547,h+.084,z+.143,.467,.038,.238,0x689492);
    k.front(x+1.547,h+.022,z+.223,.235,.046,0x254047);
  }
}

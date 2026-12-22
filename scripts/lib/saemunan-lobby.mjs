// Dress only the reserved fitted entrance. The shop sign planner owns
// the outer bays, and the shared canopy and door retain their colliders.
import assert from 'node:assert/strict';

const stone=0xd9d4c6,marble=0xeee6d6,grey=0x7e8c9a;
const brass=0xb8986e,bronze=0x84674a,black=0x26353f,blue=0x537589;

export function saemunanLobby(k,outline,porch){
  const {site,uv}=k;
  const {entrance:[i,mid],wing,ground,base}=site;
  const wall=k.strip(outline[i],outline[(i+1)%outline.length]);
  const {extrusion:rib,surface,cap}=wall;
  const y=ground(...porch)-ground(site.x,site.z);
  const top=base-.084;
  // Check the paving, including the slope across the Officia footprint.
  assert.ok(top-y>7.6,'clear the canopy and leave the glazed transom exposed');
  const light=uv('light');
  const beam=(w,h,t,d,c)=>rib(mid-w,mid+w,h,h+t,.27,d,c,stone,black);
  function pier(a,b,d,low){
    const ring=[[a,.12],[b,.12],[b,d],[a,d]].map(([s,t])=>{
      const [x,,z]=wall.p(s,0,t);
      return [x,z];
    });
    k.volume(ring,low,top);
  }
  function reveal(u,w,d,c,low){
    pier(u-w,u+w,wing==='C'?1.139:d,low);
    rib(u-w,u+w,low,top,.17,d,c,marble,black);
    surface(u-w+.042,u+w-.042,low+.12,low+.27,d+.025,grey);
  }
  const depth=wing==='C'?.98:wing==='O'?.65:.73;
  for(const sign of [-1,1]){
    const a=mid+sign*5.96;
    if(wing==='H'){
      reveal(a,.445,depth,stone,y-.6);
      for(let j=1;j<7;j++){
        const h=y+(top-y)*j/7;
        surface(a-.441,a+.441,h-.019,h+.019,depth+.023,grey);
      }
      const u=a-sign*.65;
      pier(u-.042,u+.042,.67,y-.27);
      rib(u-.042,u+.042,y-.27,top,.11,.67,grey);
      // Two slim, warm sconces either side of the entrance.
      rib(a-.14,a+.14,y+1.89,y+3.57,.68,.91,bronze,brass);
      surface(a-.093,a+.093,y+1.98,y+3.48,.93,light);
    }else if(wing==='C'){
      reveal(a,.43,depth,black,y-.64);
      for(let i=-2;i<=2;i++){
        const u=a+i*.146;
        rib(u-.039,u+.039,y-.38,top,.96,1.139,bronze,brass);
      }
      const u=a-sign*.59;
      pier(u-.094,u+.094,.8,y-.31);
      rib(u-.094,u+.094,y-.31,top,.18,.8,brass,marble);
      surface(u-.037,u+.037,y+.8,top-.29,.831,light);
    }else if(wing==='S'){
      for(let i=0;i<3;i++){
        const u=a-sign*.49*i;
        reveal(u,.078,depth+i*.106,i===1?blue:grey,y-.7);
        surface(u-.032,u+.032,y+.7,top-.06,depth+.023+i*.106,uv('liner'));
      }
    }else{
      reveal(a,.41,depth,0xc2a58c,y-.7);
      for(let i=0;i<3;i++){
        const u=a-sign*.54;
        const h=y+1.62+i*.21;
        rib(u-.63,u+.63,h,h+.118,.59,.761,brass,marble,bronze);
      }
    }
  }
  if(wing==='H'){
    beam(6.4,y+4.83,.77,.82,stone);
    beam(6.4,top-1.27,1.27,.82,stone);
    for(let i=-2;i<=2;i++){
      const u=mid+2.14*i;
      rib(u-.18,u+.18,y+5.5,top-.84,.18,.72,stone,marble);
    }
    // No commercial logo. Only the Saemunan-ro street number.
    k.nameplate(wall,mid+5.96,y+.94,.84,.34,'68');
  }else if(wing==='C'){
    const left=mid-5.47,right=mid+5.47;
    for(let i=-9;i<=9;i++){
      const u=mid+i*.548;
      rib(u-.061,u+.061,y+4.62,top,.16,.813,bronze,brass);
    }
    rib(left,right,top-.53,top,.12,1.09,black,brass);
    k.nameplate(wall,mid,top-1.97,1.122,.71,'CONCORDIAN');
    cap(left,right,top-.55,1.042,.94,light);
  }else if(wing==='S'){
    for(const d of [0,1,2])beam(5.24,top-1.17+d*.34,.139,.68+d*.187,grey);
    k.nameplate(wall,mid,top-2.68,.762,.97,'S타워');
  }else{
    for(let j=0;j<4;j++)beam(6.29,top-2.44+j*.592,.55,.91-j*.048,0xc1a78e);
    k.nameplate(wall,mid,top-1.63,1.039,.782,'OFFICIA');
    cap(mid-5.6,mid+5.6,top-2.47,.885,.63,light);
  }
}

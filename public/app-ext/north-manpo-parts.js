// Coordinates are in metres. Positive x faces the radiator, z is
// the passenger side. The right wheels sit lower on the verge.
export const sides=[-1,1],front=2.17,rear=-1.98,track=.939,radius=.503;
export const tyre=0x242427,bark=0x373433,band=0x454241,ink=0x262e31;
export const iron=0x586065,glint=0xa6a699,nickel=0xd5d3c4,rust=0x8a5738;
export const green=0x53645a,light=0x687869,moss=0x445247,deep=0x37423c;
export const lamp=0x9b3e29,amber=0xdf842b;
const tau=2*Math.PI;

// Lathe a profile across the axle or forward through the grille.
// Pole vertices need fans so they survive the packed position grid.
export function lathe(k,x,y,z,profile,n,along=false){
  function p(i,[d,r]){
    const a=tau*i/n,b=r*Math.sin(a);
    return [x+(along?d:b),y+r*Math.cos(a),z+(along?b:d)];
  }
  for(let j=1;j<profile.length;j++){
    const last=profile[j-1],next=profile[j];
    for(let i=0;i<n;i++){
      const a=p(i,last),b=p(i+1,last),c=p(i+1,next),d=p(i,next);
      if(!last[1])k.face(a,c,d,null,last[2]);
      else k.face(a,b,c,next[1]?d:null,last[2]);
    }
  }
}

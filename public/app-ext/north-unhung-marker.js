import {level} from './north-unhung-pots.js';
import {board} from './north-unhung-rubber.js';
import {sides} from './north-unhung-palette.js';

// A scalloped sign cut like the outline of a leaf. Set the two
// columns into the flat centre, so the reverse stays plain.
export function marker(k,block){
  const u=263.864,v=58.83,a=-34,h=level(u)-.031;
  k.place(u,h,v,a);
  k.box(0,.061,0,1.121,.173,.448,0xd8dfd4);
  k.box(0,.154,0,.912,.112,.257,0x496b94);
  k.box(0,.297,0,.227,.22,.119,0x34553a);
  const face=0x254c39,edge=0x4d7654;
  const rim=[[0,.303],[.224,.286],[.323,.376],[.419,.369],
    [.487,.469],[.432,.574],[.521,.635],[.537,.774],
    [.43,.811],[.471,.911],[.428,1.042],[.331,1.049],
    [.349,1.099],[.284,1.226],[.173,1.19],[.114,1.323],
    [.019,1.37],[0,1.37]];
  const f=.052,c=.822;
  for(const d of sides){
    for(let j=1;j<rim.length;j++){
      const [x,y]=rim[j-1],[t,z]=rim[j];
      const A=[x*d,y,f],B=[t*d,z,f],C=[t*d,z,-f],D=[x*d,y,-f];
      k.face(A,B,[0,c,f],null,face);k.face(D,C,[0,c,-f],null,face);
      k.face(A,D,C,B,edge);
    }
  }
  k.front(0,.795,f+.004,.618,.754,0xffffff,board);
  block(u,h,v,1.113,.439,1.372,a);
}

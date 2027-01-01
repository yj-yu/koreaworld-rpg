// Three short aprons link the edges of the existing pavements with
// the two canal paths and the doors. Coordinates and elevations in
// the local bridge frame are sampled from the near road worker.
import {mud,chalk} from './north-sindo-paint.js';

const yard=[[-11.5,6.64,1.94],[-10.5,5.94,1.93],[-9.5,5.61,1.93],[-8,5.45,1.94],
  [-4,5.24,2],[0,5,2.06],[3,4.82,2.11],[6,4.64,2.15],[8,4.53,2.3],
  [10,4.41,2.47],[12,4.3,2.66]];
const west=[[-12,-5.02,1.33],[-10,-4.88,1.41],[-8,-4.73,1.51],[-6.36,-4.61,1.55]];
const east=[[6.36,-4.61,2.123],[9,-4.75,2.17],[10,-4.8,2.13],[12,-4.93,2.04]];

export function layAprons(kit,ground){
  const slabs=[];
  function lay(points,run){
    let last;
    const d=Math.sign(run);
    for(let j=1;j<points.length;j++){
      const [x,z,h]=points[j-1],[u,v,y]=points[j];
      const n=Math.ceil((u-x)/1.04);
      for(let k=last?1:0;k<=n;k++){
        const t=k/n,f=x+(u-x)*t,w=z+(v-z)*t-.091*d;
        const a=[f,h+(y-h)*t-.012,w],b=[f,ground(f,w+run)+(d>0 ? .063:.047),w+run];
        if(last){
          const [l,r]=last;
          kit.face(l,a,b,r,d>0?0xe1dace:0xc7b899,d>0?chalk:mud,.927);
          slabs.push([l,a,b,r]);
        }
        last=[a,b];
      }
    }
  }
  lay(yard,1.333);
  lay(west,-2.878);
  lay(east,-2.536);
  // The rounded end of the road collider extends a few metres
  // beyond the west abutment. Feather the joint across the worn
  // carriageway instead of leaving a step at the end of the deck.
  const rows=[
    [-11.83,1.37,1.385,1.503,1.581,1.627],
    [-10.75,1.526,1.58,1.637,1.681,1.719],
    [-9.419,1.586,1.744,1.761,1.762,1.783],
    [-8.4,1.627,1.751,1.761,1.765,1.803],
    [-7.401,1.716,1.76,1.761,1.766,1.799],
    [-5.994,1.751,1.761,1.761,1.761,1.761],
  ];
  const width=[-3.25,-2.122,0,1.476,2.713];
  for(let i=1;i<rows.length;i++)for(let j=1;j<width.length;j++){
    const at=(i,j)=>[rows[i][0],rows[i][j+1],width[j]];
    const quad=[at(i-1,j-1),at(i,j-1),at(i,j),at(i-1,j)];
    kit.face(...quad,0xa6a8b0,chalk);
    slabs.push(quad);
  }
  // The outside edge follows the ground. Use the very same diagonal
  // as the drawn triangles under each foot, including at the turn.
  return (x,z)=>{
    for(const [a,b,c,d] of slabs){
      if(x<a[0]||x>b[0])continue;
      const s=(x-a[0])/(b[0]-a[0]);
      const t=(z-a[2]-s*(b[2]-a[2]))/(d[2]-a[2]);
      if(t<0||t>1)continue;
      return t<=s?a[1]*(1-s)+b[1]*(s-t)+c[1]*t
        :a[1]*(1-t)+c[1]*s+d[1]*(t-s);
    }
  };
}

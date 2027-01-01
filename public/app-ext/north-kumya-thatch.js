import {wood} from './north-kumya-paint.js';

// Wind the straw around a short ridge. Vary the fringe without
// opening seams between the bundles at the hips.
export function* thatch(k,r,bark){
  const straw=[0xd2a25a,0xe8c07b,0xb48448,0xe5b574,0xcfa05c];
  const {cos,sin,PI}=Math,n=24,rows=[];
  for(let i=0;i<n;i++){
    const a=2*PI*(i+3)/n,c=cos(a),s=sin(a);
    const m=1/Math.max(Math.abs(c),Math.abs(s));
    const spoke=(d,h)=>[c*(.43+d*1.241)*m,h,s*d*1.488*m];
    const v=.97+r()*.046,y=3.789+r()*.107;
    rows.push([spoke(.952,y+.119),spoke(v,y),spoke(.958,y+.28),
      spoke(.596,4.531),spoke(.537,4.586),spoke(.074,4.998)]);
  }
  for(let i=0;i<n;i++){
    const a=rows[i],b=rows[(i+1)%n],tone=straw[i%5];
    k.face(a[0],b[0],b[1],a[1],bark);
    k.face(a[1],b[1],b[2],a[2],tone,wood,.482);
    k.face(a[2],a[3],b[3],b[2],tone,wood,.724);
    k.face(a[3],a[4],b[4],b[3],bark);
    k.face(a[4],a[5],b[5],b[4],tone,wood,.823);
    k.face(a[5],b[5],[0,5.068,0],null,tone);
    k.face(a[0],b[0],[0,4.56,0],null,0x725339,wood,.618);
    for(let j=0;j<4;j++){
      const d=j*.25;
      const pt=(t,h,lift)=>[0,1,2].map(axis=>axis===1?h:
        (a[1][axis]*(1-t)+b[1][axis]*t)*lift);
      const h=3.574+.212*r(),t=d+.196*r(),m=.996+.053*r();
      k.face(pt(d,a[1][1]+.083,.981),pt(d+.229,b[1][1]+.083,.982),
        pt(t+.108,h+.016,m),pt(t,h,m),straw[(i+j)%5],wood,.716);
    }
    if(i%6===0)yield;
  }
  k.box(0,5.034,0,1.182,.126,.195,0xba9459,wood);
}

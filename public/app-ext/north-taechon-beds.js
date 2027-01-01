import {rail} from './north-taechon-paint.js';
import {lamp,panel,banner,crossing} from './north-taechon-lamps.js';

// Gaps lead from the crossing and the eight doorways to the road.
// In particular the west footpath comes closer to the kerb.
export const strips=[
  [[-74,-66.6],[-62,-38.1],[-33.7,-12.1],[-7.8,22.2],[26.5,48],[56,93]],
  [[-72,-31.3],[-27,-8.4],[-4.1,12.7],[16.8,35.3],[39.7,50],[55,91]]
];
const post=0xeee8da,iron=0x276144;
function bed(k,ground,hit,a,b,side){
  const v=side*8.593,w=side>0?2.187:3.17;
  const n=Math.round((b-a)/2.641);
  const edge=v+side*w;
  let old;
  for(let j=0;j<=n;j++){
    const x=a+(b-a)*j/n,g=ground(x,v);
    k.place(x,g,v,0);
    k.box(0,.136,0,.189,.625,.208,post);
    k.box(0,.444,0,.213,.063,.222,0xf4f0e4);
    const p=[x,g+.094,v],q=[x,ground(x,edge)+.088,edge];
    if(old){
      const [l,r]=old,raise=([i,h,z],d)=>[i,h+d,z];
      k.place(0,0,0,0);
      k.face(l,p,q,r,j%2?0x597733:0x61813a);
      k.face(raise(p,-.236),raise(l,-.236),l,p,0x8b9080);
      k.face(raise(r,-.224),raise(q,-.224),q,r,0x858975);
      k.face(l,p,raise(p,.278),raise(l,.278),iron,rail);
    }
    if(j===0||j===n){
      k.place(0,0,0,0);
      k.face([x,g-.156,v],[x,q[1]-.248,edge],q,p,0x767c65);
    }
    old=[p,q];
  }
  // One narrow contact per run. Both pavements remain open.
  hit((a+b)*.5,ground((a+b)*.5,v)-.38,v,b-a+.18,.202,.99);
}

export function* avenue(k,ground,hit,trees,planters){
  for(const [i,beds]of strips.entries()){
    const side=i?1:-1,mid=i?9.73:-10.27;
    for(const [a,b]of beds){
      bed(k,ground,hit,a,b,side);
      const n=Math.max(1,Math.round((b-a)/6.72)),step=(b-a)/n;
      for(let j=0;j<n;j++){
        const x=a+step*(j+.5);
        const place=(u,d,w,l,h,turn=0)=>{
          const v=mid+side*d,y=ground(u,v);
          hit(u,y,v,w,l,h,turn);
          k.place(u,y,v,turn);
        };
        if(j===0&&b-a>9){
          place(x,0,.48,.48,5.41);
          lamp(k);
        }else{
          const v=mid+side*.03,y=ground(x,v);
          hit(x,y,v,.29,.29,3.24);
          trees.push([x,y,v]);
        }
        if(j===n-1)continue;
        const u=x+step*.5;
        if(j===0&&(i?b===35.3:b===22.2)){
          place(u,0,1.34,.455,3.18,90*side);
          panel(k,i);
        }else if((j+i)%3===1){
          place(u,.067,.32,.32,3.1,side*21);
          banner(k,i+j);
        }else{
          const v=side*8.93,y=ground(u,v);
          planters.push([u,y,v]);
          hit(u,y,v,1.033,.68,.92);
        }
      }
      if(a===55||a===56){
        const u=a+1,turn=i?90:-90;
        placeCrossing(k,ground,hit,u,mid,turn);
      }
      yield;
    }
  }
}
function placeCrossing(k,ground,hit,u,v,turn){
  const y=ground(u,v);
  k.place(u,y,v,turn);
  hit(u,y,v,.281,.281,2.956);
  crossing(k);
}

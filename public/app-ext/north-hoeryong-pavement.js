// Hoeryong, north side of route 83. The margin in front of the shops
// is shared by the pavement, the riders, the tree strip and the steps.
import {pavers,grass} from './north-hoeryong-paint.js';

const {abs,floor,min,max}=Math;
export const sill=.334,wall=-16.57;
const edge=-7.16,back=-17.44,lip=-8.54;
export function paving(land){
  // The municipal pavement under the lawn reaches .26 m above the
  // ground. Sample the same crossfall at the two ends of each panel.
  const ys=[];
  for(let i=0;i<=84;i++)ys.push(land(i*3-132,-10.25)+.337);
  const cross=v=>(-v-10.25)*.009;
  const at=(u,v)=>{
    const t=(u+132)/3,i=min(83,max(0,floor(t)));
    return ys[i]+(ys[i+1]-ys[i])*(t-i)+cross(v);
  };
  // Two tapered landings meet the raised kerb on route 83 and the
  // lower footpath behind it. Keep the floor on the rendered diagonal.
  const ends=[[-138,-132],[120,126]].map(([low,high])=>{
    const west=low<0,last=west?low:high;
    const side=[edge,-10.43,-10.77,-11.16,-12.99,back];
    const start=side.map(v=>at(west?high:low,v));
    const heights=[.272,.267,.203,.132,.118,.107].map((h,i)=>land(last,side[i])+h);
    const left=west?heights:start,right=west?start:heights;
    const sample=(u,v)=>{
      let j=0;
      while(j+2<side.length&&v<side[j+1])j++;
      const a=(u-low)/6,b=(side[j]-v)/(side[j]-side[j+1]);
      return left[j]*(1-max(a,b))+right[j]*max(0,a-b)+
        right[j+1]*min(a,b)+left[j+1]*max(0,b-a);
    };
    return {low,high,last,side,sample};
  });
  function height(u,v){
    if(abs(u)<=9.999&&v>=wall-8.08&&v<=wall)return sill;
    if(u<-138||u>126||v<back||v>edge)return;
    if(u<-132||u>120)return ends[u<0?0:1].sample(u,v);
    if(abs(u)<3.62&&v<=-14.43)return v<=-15.21?sill:v<=-14.82?sill-.108:sill-.216;
    return at(u,v);
  }
  return {at,height,ends};
}

export function* pavement(k,deck){
  const {at}=deck;
  function panel(u,v,d,fill,art){
    const p=(x,z)=>[x,at(x,z),z];
    k.face(p(u,v),p(u+3,v),p(u+3,d),p(u,d),fill,art);
  }
  const stone=0xcebea6;
  for(let u=-132;u<120;u+=3){
    panel(u,edge,edge-.095,0xc3c0b5);
    panel(u,edge-.095,lip+.1,0x909464,grass);
    panel(u,lip+.1,lip,0xe1d8c5);
    panel(u,lip,-12.99,stone,pavers);
    panel(u,-12.99,back,stone,pavers);
    for(const v of [edge,back]){
      const a=at(u,v),b=at(u+3,v);
      k.face([u,a-.55,v],[u+3,b-.55,v],[u+3,b,v],[u,a,v],0x767570,null,.57);
    }
    if(u%30===0)yield;
  }
  for(const {low,high,last,side,sample}of deck.ends){
    const pt=(u,v,h=0)=>[u,sample(u,v)+h,v];
    for(let j=0;j+1<side.length;j++){
      const a=side[j],b=side[j+1];
      const art=[pavers[0],pavers[1],pavers[2],pavers[3]*(a-b)/4.45];
      k.face(pt(low,a),pt(high,a),pt(high,b),pt(low,b),stone,art);
      k.face(pt(last,a,-.48),pt(last,b,-.48),pt(last,b),pt(last,a),0x737472);
    }
    for(const v of [edge,back]){
      k.face(pt(low,v,-.5),pt(high,v,-.5),pt(high,v),pt(low,v),0x737472);
    }
  }
  for(let j=0;j<3;j++){
    const y=sill-j*.108,v=-15.21+j*.39,d=j?.39:1.36;
    k.box(0,y-.203,v-d/2,7.24,.406,d,0x929293);
    k.front(0,y-.032,v+.006,7.24,.049,0xd9d4be);
  }
}

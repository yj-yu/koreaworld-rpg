import {tile,ends,timber} from './north-chilbo-paint.js';

// A second ridge turns over the end bay of the veranda.
export function bonnet(k,{n,w,lip,h,sign,slate,stone,post,x,y,z}){
  const u=n<7?0:-sign*(w-2.782);
  k.place(x+u,y+h,z+lip+.573,0);
  const line=[[-.071,2.984,.385],[.024,2.407,.328],[.268,1.834,.416],
    [.517,1.299,.611],[.729,.744,.897],[1,0,1.433]];
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const at=(j,v,t=0)=>[s*line[j][1],line[j][2]+t,v];
      const a=at(i,.521),b=at(i+1,.521);
      const c=at(i+1,-4.874),d=at(i,-4.874);
      const l=line[i][0],r=line[i+1][0];
      const art=[4,4+(1-r)*86,174,(r-l)*86];
      k.face(a,d,c,b,slate,art);
      k.face(at(i,.52,-.152),at(i+1,.52,-.152),b,a,0x69442d);
      k.face(at(i,.52,-.143),at(i,-.84,-.143),at(i+1,-.84,-.143),at(i+1,.52,-.143),0xad804d,timber);
      k.face(at(i,.195,-.087),at(i+1,.195,-.087),[b[0],-.137,.195],[a[0],-.137,.195],stone);
      if(!i){
        k.face(at(i,.521,-.157),at(i,-4.874,-.157),d,a,0xdcd0bc,ends);
      }
    }
    k.box(s*2.39,-.189,-.437,.231,.316,1.982,0x745039);
    k.box(s*1.499,-.159,.06,.123,.263,.153,post);
    k.front(s*.676,.395,.204,.268,.323,0xfff5d8,[333,76,36,28]);
  }
  k.box(0,.019,.183,5.375,.226,.371,0x724f38);
  k.front(0,.823,.212,.338,.351,0xe9d4ae,[333,76,36,28]);
  k.box(0,1.486,-2.209,.254,.19,5.552,0x584b41);
  k.box(0,1.602,.524,.234,.336,.292,0x493933);
}

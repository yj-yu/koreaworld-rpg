// Two sheet-metal wings drain to a low seam above the middle leg.
// Model the folded edges on both sides. The back faces the fields.
const red=0x9a553b,oxide=0x754434,clay=0xc87d53;
const width=3.76;
export function* wings(k){
  const sheet=(u,v,z,d,lo,hi,tone)=>{
    const p=(x,h,z)=>[x,2.432+Math.abs(x)*.049+h,z];
    const a=p(u,lo,z),b=p(v,lo,z),c=p(u,lo,d),e=p(v,lo,d);
    const f=p(u,hi,z),g=p(v,hi,z),h=p(u,hi,d),i=p(v,hi,d);
    k.face(f,h,i,g,tone);
    k.face(a,b,e,c,oxide);
    k.face(c,e,i,h,tone,null,.7);
    k.face(b,a,f,g,tone,null,.7);
    k.face(a,c,h,f,tone);
    k.face(e,b,g,i,tone);
  };
  for(const dir of [-1,1]){
    const a=dir<0?-width:0,b=a+width;
    sheet(a,b,-1.014,1.014,-.045,.014,0xb87554);
    sheet(a,b,-.082,.082,-.222,-.042,red);
    sheet(a,b,-.102,.102,-.227,-.203,oxide);
    for(const edge of [-1.01,1.01])sheet(a,b,edge-.022,edge+.022,-.079,.028,clay);
    for(let j=1;j<=5;j++){
      const x=dir*width*j/5;
      k.box(x,2.44+Math.abs(x)*.049,0,.033,.075,2.038,j===5?clay:red);
    }
    k.box(dir*2.48,2.45,0,.147,.064,2.014,oxide);
    yield;
  }
  k.box(0,2.441,0,.211,.099,2.089,0xc78b60);
  for(const x of [-.061,.061])k.box(x,2.292,0,.024,.221,.269,oxide);
}

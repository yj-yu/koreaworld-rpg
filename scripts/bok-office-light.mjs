// Procedural glazing, stone and reflected light for the Seoul head office.
// No photographs, fetched fonts, advertisements or moving textures.
import sharp from 'sharp';

export const pane = n => [2+(n%5)*50,2+Math.floor(n/5)*56,48,54];
export const fin = n => [258+(n%6)*42,2+Math.floor(n/6)*56,40,54];
export const
  badge=[2,226,245,60], letters=[258,226,250,60], hall=[2,290,250,122],
  door=[258,290,120,122], slats=[386,290,122,122],
  spill=[3,421,121,86], plain=[134,422,114,84], line=[264,424,110,80],
  graze=[387,420,121,88];

export function officeSheet(night) {
  sharp.concurrency(1);
  let out='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">';
  const pal=(d,n)=>night?n:d;
  const rect=(x,y,w,h,day,n) => {out+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+pal(day,n)+'"/>';};
  function shade(x,y,w,h,day,n) {
    const id='g'+x+'_'+y;
    out+='<defs><linearGradient id="'+id+'" x2="0" y2="1">';
    pal(day,n).forEach((v,i,a)=>{out+='<stop offset="'+i/(a.length-1)+'" stop-color="#'+v+'"/>';});
    out+='</linearGradient></defs>';
    const ref='url(#'+id+')';
    rect(x,y,w,h,ref,ref);
  }
  rect(0,0,512,512,'#3b454b','#070909');
  for(let k=0;k<2;k++)for(let i=0;i<(k?24:20);i++){
    const [x,y,w,h]=(k?fin:pane)(i), a=x+2, b=y+2;
    const on=i%5<2, warm=(i%5===1)!==!!k;
    rect(x,y,w,h,'#202833','#030508');
    const sky=k?['3e4e59','586775','6e7b82','354754']:['414852','4d5967','56616c','2d4148'];
    const grey=k?['28333f','3a515c','516674','34434b']:['313a44','434e55','354049','21313a'];
    const day=i%2 ? sky:grey;
    const lit=warm?['967958','d8bb96','706258','453529']:['929ca7','b3c1c6','415064','25303b'];
    shade(a,b,w-4,h-4,day,on?lit:['0e161b','202b39','152333','0b121c']);
    if(k){
      // Ceramic spandrels and their thin horizontal reveals. Each
      // mullion sits behind a projecting fin in the building model.
      rect(a,b+39,w-4,10,'#384957','#0a111b');
      rect(a,b+40,w-4,1,'#84919a','#202637');
      rect(a+16,b,2,39,'#20292b','#060809');
      rect(a+18,b,1,39,'#9eacb4','#1b2024');
    }
    for(let j=0;j<2;j++){
      // Low-E glass retains a continuous street reflection.
      if (k&&!on)continue;
      if((i+j)%3===0)continue;
      rect(a+3+j*(k?17:21),b+10+i%4,7+i%5,1.7,on?'#989681':'#586061',on?'#ffebc9':'#354452');
      const level=b+(k?35:46);
      rect(a+4+j*(k?16:19),level-5,7,7,'#39444b',on?'#342c23':'#131a21');
      rect(a+1+j*(k?16:19),level,13,2,'#596164','#191d1e');
    }
    if(!k&&i%4===2) for(let j=0;j<6;j++)rect(a,b+j*2,w-5,1.4,'#848886','#232c38');
    if(!k){
      rect(a,b+43,w-4,1,'#747e83','#161c26');
      rect(a,b+45,w-4,2,'#323b3f','#151b24');
    }
  }
  function title([x,y,w,h],label,size,u,ink,glow) {
    for (const [dx,dy,color] of [[1.8,3.5,pal('#42403c','#19181a')],[0,0,pal(ink,glow)]]) {
      out+='<text font-family="Noto Sans CJK KR, sans-serif" font-size="'+size+'" font-weight="700" x="'+(x+u+dx)+'" y="'+(y+h*.71+dy)+'" fill="'+color+'">'+label+'</text>';
    }
  }
  rect(0,224,254,64,'#c5c2ba','#29241f');
  for(let i=0;i<3;i++)rect(0,237+i*16,254,.6,'#aaa69e','#211d1b');
  for(const [x,y,r,ink]of [[34,258,20,'#564738'],[33,255,19,'#ede1d2'],[33,255,16,'#ad916b']])
    out+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+pal(ink,'#947355')+'"/>';
  title(badge,'한국은행',44,59,'#f6d9aa','#e4ac71');
  rect(256,224,256,64,'#434f5b','#1e2e3a');
  title(letters,'BANK OF KOREA',28,10,'#e2e4df','#ebebe3');
  for(let k=0;k<2;k++){
    const [x,y,w,h]=k?door:hall;
    const n=k?2:5,u=w/n;
    for(let i=0;i<n;i++){
      const a=x+i*u;
      shade(a,y,u,h,['536069','898676','7f8c8a','495c66','34414b'],['765836','d7b985','d8aa71','866849','3d3025']);
      rect(a+.7,y+26,u-2,2,'#898f88','#e5c692');
      for(const v of [12,22])rect(a+4,y+v,u-12,2.2,'#e2dcbb','#ffedce');
      rect(a+u*.49,y+1,3,h*.74,'#5d615e','#b28d67');
      rect(a+8,y+78,u-11,15,'#5f5f59','#513c29');
      rect(a+6,y+76,u-9,3,'#b5ad99','#eac492');
      rect(a+.3,y,3,h,'#29343b','#151418');
      rect(a+4,y,1,h,'#8f948b','#785936');
      rect(a,y+36,u,2.5,'#313b41','#281f19');
      rect(a,y+107,u,3,'#383d3e','#2e241f');
      if(k)rect(a+(i?9:u-8),y+60,2,38,'#efe1c4','#9d8561');
    }
  }
  rect(...slats,'#404144','#100f0d');
  for(let i=0;i<19;i++)rect(386,292+i*6.3,122,1.8,'#827b71','#171b1c');
  shade(0,416,128,96,['f4f2ef','faf9f8','fffefd'],['211a14','3e2b1d','926640','c4925d']);
  rect(128,416,128,96,'#fbfaf8','#17171a');
  rect(256,416,128,96,'#ede5c6','#ffe2a7');
  shade(384,416,128,96,['dfddd5','fffefd','e1dfdc'],['79583d','372a1f','1f1c17','171619']);
  // Hairline joints become the edge shadow of each course, not vinyl decals.
  for(let y=0;y<5;y++) for(let x=0;x<6;x++) {
    const i=(x+y*3)%7;
    rect(128+21.33*x,416+y*19.2,21.3,19,'#'+(241+i).toString(16).repeat(3),'#17171a');
  }
  return sharp(Buffer.from(out+'</svg>'),{density:144}).resize(512,512).removeAlpha()
    .png({palette:true,colours:160,dither:0,effort:6}).toBuffer();
}

// Letter tiles fit the changing slope of the arch. White margin at
// the right also supplies unprinted faces, including both little cars.
export const tile=i=>[3+56*i,3,50,50];
export const sign=i=>[3+66*i,66,60,60];
export const paper=[487,36,0,0];
const azure='#0755b3',red='#c82730',gold='#ffbe08',ink='#193146',white='#fffef3';

export function paint(T){
  const sheet=document.createElement('canvas');
  sheet.width=448;sheet.height=112;
  const p=sheet.getContext('2d');
  p.scale(.875,.875);
  p.fillStyle='#fff';p.fillRect(0,0,512,128);
  const disk=(x,y,r,color)=>{
    p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fillStyle=color;p.fill();
  };
  const stroke=(points,size,col,fill)=>{
    p.beginPath();p.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)p.lineTo(...points[i]);
    if(fill){p.closePath();p.fillStyle=fill;p.fill();}
    if(size){p.lineWidth=size;p.strokeStyle=col;p.stroke();}
  };
  const text=(word,x,y,h,col)=>{
    p.fillStyle=col;p.textAlign='center';p.textBaseline='middle';
    p.font='900 '+h+'px "Noto Sans CJK KR","Malgun Gothic",sans-serif';
    p.fillText(word,x,y,h+3);
  };
  for(const [i,ch] of [...'어린이교통공원'].entries()){
    const x=28+56*i;
    text(ch,x+1,30,46,'#c3cbd2');
    text(ch,x,28,46,i<3?red:i<5?'#ebaa00':azure);
  }
  stroke(Array.from({length:10},(_,j)=>{
    const a=Math.PI*j/5,b=j%2?11:23;
    return [420+Math.sin(a)*b,28-Math.cos(a)*b];
  }),1,'#bf3337',red);
  p.lineCap=p.lineJoin='round';
  // Two wheel pictures, a cyclist on the left, a small car on the right.
  for(let j=0;j<2;j++){
    p.save();p.translate(33+j*66,96);
    disk(0,0,30,'#c8edfb');disk(17,-13,6,gold);
    for(const x of [-13,13]){
      disk(x,10,j?6:9,ink);disk(x,10,j?3:6,white);
    }
    if(!j){
      stroke([[-13,10],[-7,-2],[0,10],[-13,10]],2,azure);
      stroke([[0,10],[9,-4],[13,10]],2,azure);
      stroke([[6,-5],[10,-5]],2,red);
      stroke([[-7,0],[0,3],[3,9]],4,ink);
      stroke([[-7,0],[-3,-10]],7,red);
      stroke([[-3,-10],[2,-4],[6,-5]],3,red);
      disk(-1,-15,5,'#ffa374');
      stroke([[-6,-15],[-4,-19],[0,-20],[5,-17]],3,azure);
    }else{
      stroke([[-20,6],[-19,-3],[-13,-5],[-7,-14],[7,-14],[14,-4],[21,-2],[21,6]],1,red,red);
      stroke([[-10,-5],[-6,-12],[-1,-12],[-1,-5]],0,null,white);
      stroke([[2,-5],[2,-12],[6,-12],[11,-5]],0,null,white);
      disk(19,0,2,gold);
    }
    p.restore();
  }
  p.fillStyle=azure;
  for(const x of [135,201])p.fillRect(x,66,60,60);
  stroke([[165,71],[192,119],[138,119]],0,null,white);
  disk(168,87,3.7,ink);
  stroke([[166,93],[163,102],[154,110]],4,ink);
  stroke([[163,100],[169,103],[172,110]],4,ink);
  stroke([[173,101],[166,93],[159,94],[156,99]],3,ink);
  for(let i=-3;i<=3;i++)stroke([[165+5*i,114],[165+6*i,116]],3,ink);
  text('P',231,96,47,white);
  stroke([[298,68],[326,121],[270,121]],4,ink,gold);
  stroke([[298,85],[298,102]],6,ink);disk(298,112,3,ink);
  disk(363,96,30,red);p.fillStyle=white;p.fillRect(342,91,42,10);
  const tex=new T.CanvasTexture(sheet);
  tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;
  return tex;
}

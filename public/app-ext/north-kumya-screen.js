// Diamond holes through the brickwork, with a darker return in
// the opening. The canvas also contains the distant crop rows.
export const screen=[201,67,45,55];
export function lattice(g){
  const [x,y,w,h]=screen;
  const box=(a,b,c,d)=>{
    g.beginPath();g.moveTo(x+a-c,y+b);g.lineTo(x+a,y+b-d);
    g.lineTo(x+a+c,y+b);g.lineTo(x+a,y+b+d);g.closePath();g.fill();
  };
  for(let i=0;i<6;i++){
    const b=y+i*h/6;
    g.fillStyle=i%2?'#deb388':'#dfa376';g.fillRect(x,b,w,h/6);
    g.fillStyle='#b07a55';g.fillRect(x,b,w,.81);
  }
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    const a=(i+.5)*w/4,b=(j+.5)*h/2;
    g.fillStyle='#724532';box(a,b,4.91,12.1);
    g.save();g.globalCompositeOperation='destination-out';box(a,b+2.1,3.96,9.18);g.restore();
  }
}

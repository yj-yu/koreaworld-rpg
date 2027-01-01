// One locally drawn cutout sheet. Coordinates are in canvas pixels, top down.
// The mesh is an estimate based on the Imjingak and Paju fence photographs.
export const mesh = [9, 9, 500, 368], loops = [9, 406, 500, 118];
export const warning = [536, 6, 478, 294], boundary = [536, 323, 478, 206];
export const reeds = [9, 558, 307, 452], brush = [342, 558, 316, 452], sedge = [679, 558, 310, 452];
export const plain = [1014, 1002, 1, 1];

export function random(seed) {
  let state = seed | 0;
  return () => {
    state = Math.imul(state, 1664525) + 1013904223 | 0;
    return (state >>> 0)/4294967296;
  };
}

export function paint(T, canvas = document.createElement('canvas')) {
  const rng = random(8543);
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d');
  function area([x,y,w,h], draw) {
    c.save();
    c.translate(x,y);
    c.beginPath();
    c.rect(-2,-2,w+4,h+4);
    c.clip();
    draw(w,h);
    c.restore();
  }
  function stroke(color, width, ...xy) {
    c.beginPath();
    c.moveTo(xy[0],xy[1]);
    for (let i=2;i<xy.length;i+=2) c.lineTo(xy[i],xy[i+1]);
    c.strokeStyle=color;
    c.lineWidth=width;
    c.stroke();
  }
  function label(txt,x,y,size,w,color) {
    c.fillStyle=color;
    c.textAlign='center';
    c.font='bold '+size+'px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    c.fillText(txt,x,y,w);
  }
  function oxide(w,h) {
    for(let i=0;i<1350;i++) {
      const x=rng()*w,y=i%3?rng()*h:h*rng()**4;
      c.fillStyle=rng()<.75?'rgba(52,28,8,.28)':'rgba(242,228,171,.21)';
      c.fillRect(x,y,1+rng()*5,1+rng()*5);
    }
  }
  area(mesh,(w,h)=>{
    for (let j=-8;j<28;j++) for (const s of [-1,1]) {
      const x=j*25;
      stroke('#545051',2.55,x+s*h*.47,-2,x-s*2,h+3);
      stroke('#ccbf99',.89,x+.6+s*h*.47,-2,x+.6-s*2,h+3);
    }
    for (const y of [2,31,h-28,h-3]) {
      stroke('#39352c',3,-3,y,w+3,y);
      stroke('#968b70',1.3,-3,y-1,w+3,y-1);
    }
    for (let x=10;x<w;x+=44) for (const y of [3,h-3])
      stroke('#373127',2,x,y-9,x+8,y+9,x+7,y-8,x+11,y+11);
  });
  area(loops,(w,h)=>{
    for (let i=-1;i<=5;i++){
      for (const [color,r] of [['#484338',2.8],['#bda887',1.1]]) {
        c.strokeStyle=color;c.lineWidth=r;c.beginPath();
        c.ellipse(w*i/5,h/2,70,50,-.29,0,Math.PI*2);
        c.stroke();
      }
      for(let j=0;j<12;j++) {
        const a=2*Math.PI*j/12, x=w*i/5+70*Math.cos(a), y=h/2+50*Math.sin(a)-16*Math.cos(a);
        stroke('#363327',1.8,x-4,y+7,x,y,x-1,y-6,x+5,y+6);
      }
    }
    for(const y of [h*.41,h*.62]) stroke('#514837',3,-3,y,w+3,y);
  });
  area(warning,(w,h)=>{
    c.beginPath();c.moveTo(5,5);c.lineTo(w-5,5);c.lineTo(w/2,h-6);c.closePath();
    c.fillStyle='#a81e23';c.fill();c.lineWidth=8;c.strokeStyle='#ffedd0';c.stroke();c.clip();
    label('지뢰',w/2,116,105,240,'#fff6da');
    label('MINE',w/2,183,65,142,'#fff1d5');
    for (const x of [45,w-45]) {
      c.fillStyle='#452c22';c.fillRect(x-5,23,10,10);
      c.fillStyle='#b99463';c.fillRect(x-4,23,7,7);
    }
    oxide(w,h);
  });
  area(boundary,(w,h)=>{
    c.fillStyle='#cdaa53';c.fillRect(-3,-3,w+6,h+6);
    c.strokeStyle='#544927';c.lineWidth=5;c.strokeRect(7,7,w-14,h-14);
    label('군사분계선',w/2,99,74,w-38,'#29291d');
    label('MILITARY DEMARCATION LINE',w/2,158,36,w-38,'#272619');
    for(let x=2;x<w;x+=rng()*12+2) {
      c.fillStyle='rgba(109,55,22,.63)';
      c.fillRect(x,0,6+7*rng(),2+32*rng()**4);
      c.fillRect(x,h-6,6+11*rng(),-30*rng()**6);
    }
    oxide(w,h);
  });
  area(reeds,(w,h)=>{
    // A reed head leans with its stem. The fine awns end in a soft point.
    for(let i=0;i<26;i++) {
      const x=w*(.14+rng()*.69), y=h*(.14+rng()*.58);
      const d=(x-w/2)*.26+20*rng();
      stroke(i%3?'#ccb181':'#877447',2.8,x-d,h+3,x-d*.65,(h+y)*.5,x,y);
      for(let s=-1;s<=1;s+=2) {
        const q=y+(h-y)*(.31+.42*rng());
        stroke('#b7a26b',4,x-d*.6,q,x+s*22,q-40,x+s*37,q-47);
      }
      for(let j=0;j<19;j++){
        const t=j/19, a=9*(1-t)*(j%2?1:-1), f=x+10*t, v=y-t*46;
        stroke(j%2?'#edd7a5':'#c4ab7d',2.6,f,v,f+a,v-12);
      }
    }
  });
  area(brush,(w,h)=>{
    for(let i=0;i<10;i++){
      const x=w*(.4+rng()*.2), a=w*(rng()-.5)*.85,y=h*(.12+rng()*.42);
      stroke('#5b4634',4.6,x,h+3,x+a*.28,h*.71,x+a*.56,h*.48,x+a,y);
      for(let j=0;j<17;j++) {
        const t=rng(),q=x+a*t,b=h+(y-h)*t,d=(j%2?-1:1)*(rng()*25+19);
        stroke(i%2?'#816142':'#735034',2.6,q,b,q+d,b-36,q+d+7,b-65);
        stroke('#a18159',1.4,q+d,b-33,q+d+16,b-53);
      }
    }
  });
  area(sedge,(w,h)=>{
    for(let i=0;i<123;i++) {
      const p=(rng()-.5),x=w*(.5+p*.45),d=w*p*.43,y=h*(.08+.7*rng());
      c.fillStyle=['#aba064','#9e964b','#817e43','#cec080'][i%4];
      c.beginPath();c.moveTo(x-5,h);c.quadraticCurveTo(x,y+62,x+d,y);
      c.quadraticCurveTo(x+5,y+64,x+6,h);c.fill();
    }
  });
  c.fillStyle='#fff';c.fillRect(1000,980,24,44);
  const texture = new T.CanvasTexture(canvas);
  texture.name='DMZ wire, markers and reeds';
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

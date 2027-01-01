import {source} from './north-kimchaek-kit.js';

export const sprig=[351,37,153,113];
function line(g,x,y,u,v,w,col){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
  g.strokeStyle=col;g.lineWidth=w;g.stroke();
}

// Pointed leaves with a central vein and three pairs of ribs.
// Paint both halves separately so the fold shows in the sun.
function leaf(g,x,y,a,d,w,t){
  g.save();g.translate(x,y);g.rotate(a);
  for(const s of [-1,1]){
    g.beginPath();g.moveTo(0,0);
    g.bezierCurveTo(-.042*d,w*s,d*.67,1.64*w*s,d,0);
    g.lineTo(d*.47,.039*d);g.closePath();
    const v=Math.round(s>0?t*.83:t);
    g.fillStyle='rgb('+v+','+v+','+Math.round(v*.956)+')';
    g.fill();
    for(const j of [.23,.44,.65]){
      line(g,d*j,.46,d*(j+.176),s*w*.68,.716,'#fff8df46');
    }
  }
  line(g,0,0,d*.69,.45,.91,'#fff0d78a');
  g.restore();
}

export function* foliage(g){
  const r=source(907);
  g.clearRect(347,34,164,122);
  line(g,428,150,428,65,2.136,'#796b52');
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const u=428+s*(43-i*6.16),v=113-i*17;
      line(g,428,v+18,u,v,1.653,'#a89880');
      for(let j=0;j<5;j++){
        const a=-1.59+s*(j*.516-.082);
        const x=u-s*(j<1||j>3?14:0),y=v+(j%2)*8;
        line(g,u,v,x,y,1.53,'#b5aea2');
        leaf(g,x,y,a,19+r()*11,5.5+r()*3.6,158+93*r());
      }
    }
    yield;
  }
  for(let j=0;j<9;j++)leaf(g,427,60+j*8.3,-.436-j%2*2.29,
    21+r()*10,7+r()*3.9,169+r()*84);
}

// The last two leaves turn down over a low cluster of fruit.
export function spurs(k,crop){
  const {sin,cos}=Math;
  for(const [i,[x,y,z]]of crop.entries()){
    for(const s of [-1,1]){
      const a=i*2.41+s*(i%2?.977:1.583),c=cos(a),b=sin(a);
      const l=.192+.057*cos(i*.73),w=.058+.014*sin(i*2);
      const point=(u,h,v)=>[x+c*u-b*v,y+h,z+b*u+c*v];
      const stem=point(0,0,0),tip=point(l,.052*cos(a)-.04,0);
      const col=i%5?0x679143:0xb4a03a;
      for(const side of [-1,1]){
        const mid=point(l*.55,.069+.042*sin(i),0);
        const out=point(l*.478,.014+.047*sin(i),side*w);
        k.face(stem,mid,out,null,col,null,.887);
        k.face(out,mid,tip,null,col,null,.914);
      }
    }
  }
}

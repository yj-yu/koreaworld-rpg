import {clusters} from './north-changsonggak-bloom.js';

export const blank=[508,122,0,0],name=[3,2,366,119],notice=[379,4,47,49];
export const relief=[436,3,58,57];

// Gilt letters over smoked timber. The small plaque is illegible
// in the surviving views. Represent its margins and lines only.
export function* paint(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=128;
  const g=canvas.getContext('2d');
  const band=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  band('#ffffff',0,0,512,128);
  band('#2b190e',0,0,372,124);
  band('#aa733b',4,4,363,115);
  band('#3e1f13',7,7,357,109);
  for(let i=0;i<19;i++)band(i%3?'#482316':'#30180f',9,10+5.65*i,352,1.125);
  g.font='900 92px "Nanum Myeongjo","Noto Serif KR",serif';
  g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<3;i++){
    for(const [d,c]of [[4,'#1b110e'],[2,'#b17b42'],[0,'#f7dda5']]){
      g.fillStyle=c;
      g.fillText('창성각'[i],77+111*i+d,60+d);
    }
  }
  band('#642322',377,1,51,55);
  band('#c79d74',379,3,47,51);
  band('#98382c',380,4,45,49);
  for(let j=0;j<6;j++)band('#e8c8a3',385,9+7*j,34-3*(j%3),j?1.3:3);
  flower(g,band);
  yield* clusters(g);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// The large panels have pale reliefs. Use a flower for the
// uncertain central motif, bevelled along the same diagonal.
function flower(g,band){
  band('#b5aea2',434,1,62,61);
  band('#eee8e0',437,4,56,55);
  band('#d7d1c8',439,6,52,51);
  for(let r=0;r<2;r++){
    for(let j=0;j<10;j++){
      const a=(j+.5*r)*Math.PI/5;
      for(const [d,c]of [[1.63,'#aaa79f'],[-1,'#fffaf0'],[0,r?'#e2dcd6':'#d5cec6']]){
        g.fillStyle=c;
        const t=r?7.3:14.6;
        g.beginPath();
        g.ellipse(465+d+Math.cos(a)*t,31+d+Math.sin(a)*t,r?5:8,r?2.3:3.7,a,0,2*Math.PI);
        g.fill();
      }
    }
  }
  g.fillStyle='#faf2df';
  g.beginPath();g.arc(465,31,3.54,0,2*Math.PI);g.fill();
}

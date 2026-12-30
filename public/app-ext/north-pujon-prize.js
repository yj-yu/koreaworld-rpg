// The head the picker turns is large enough to see the veins. Roll
// the margins of each blade back over the smaller leaves at the heart.
const {sin,cos,PI}=Math;
const green=[0x53843f,0x497334,0x528341,0x679141];
const heart=[0x96b94e,0xa1bf59,0x80a044,0x98b44b];

export function* prize(k){
  const ivory=0xe3edaa;
  for(let i=0;i<17;i++){
    const a=2.399963*i,c=cos(a),s=sin(a);
    const outer=1-i/18;
    const height=.371+.061*sin(i*.4)-.108*outer**3;
    const rim=outer>.65?green[i%4]:heart[i%4];
    const vein=outer>.75?0x99b65b:0xc1d879;
    function point(t,w,lift=0){
      const width=.034+(.074+.034*outer)*sin(t*PI*.931)**.83;
      const curl=.37-.572*outer;
      const d=t*t*t;
      const h0=sin(t*1.671);
      const b=outer*.151;
      const mid=.009+b*h0+.034*sin(t*PI)-curl*.204*d;
      const wave=.007*sin(w*9+i*2+t*11)+.0035*cos(t*37+w*4);
      const margin=Math.abs(w)**2;
      const u=mid-(.029+.045*t)*margin-.013*Math.min(1,Math.abs(w)*4)+lift;
      const h=-.169+t*height-.048*d*margin+wave*(.56*d+margin);
      const z=w*width*(1.117-.181*d)+.0023*sin(t*23+i);
      return [c*u-s*z,h,s*u+c*z];
    }
    for(let j=0;j<8;j++){
      const t=j/8,u=(j+1)/8;
      const tint=j<2?ivory:j<4?vein:j<7?rim:i%2?rim:vein;
      for(let b=0;b<8;b++){
        const l=(b-4)/4,r=(b-3)/4;
        k.face(point(t,l),point(t,r),point(u,r),point(u,l),tint,null,b%2?.77:.863);
      }
      const v=.321*(1-t)+.012,w=.321*(1-u)+.012;
      k.face(point(t,-v,.004),point(t,v,.004),point(u,w,.004),point(u,-w,.004),j<5?0xebeecc:vein);
      if(j>1&&j<7)for(const side of [-1,1]){
        const q=.034*side;
        k.face(point(t,q,.005),point(t+.116,q,.005),
          point(u+.093,side*.741,.007),null,j<4?ivory:vein);
      }
    }
    if(i%4===3)yield;
  }
  k.barrel(0,0,[[-.193,.032,0xefe8c4],[-.182,.045,0xebe1bd],[-.146,.062,ivory]],11);
}

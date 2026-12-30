// The outer rosette and the pale heart are painted separately so
// that the folded upright leaves can wrap the same broad rosette.
export function* leaves({g,rect,line,disc,rand}){
  function head(x,y,r,n=11){
    for(let i=0;i<n;i++){
      const a=i*6.283185/n+.16*rand(),sn=Math.sin(a),cs=Math.cos(a);
      const tint=i%2?'#598442':'#749842';
      for(let j=0;j<8;j++){
        const b=j/9;
        disc(tint,x+cs*r*b,y+sn*r*b,r*(.163+rand()*.082));
      }
      line('#b9ce74',r*.035,x,y,x+cs*r*.824,y+sn*r*.824);
    }
    for(let j=0;j<18;j++){
      const a=j*2.4,b=(1-j*.052)*.302;
      disc(j<12?'#86a948':'#b7d564',x+r*b*Math.cos(a),y+r*b*Math.sin(a),r*.182);
    }
    disc('#d8e887',x,y,r*.098);
  }
  head(39,187,29);
  yield;
  for(let i=0;i<6;i++)head(150+20*i,199+7*rand(),10.71+rand()*2,7);
  for(let i=0;i<4;i++)head(151+i*30,180+6*rand(),14.36,8);
  yield;
  for(let j=0;j<56;j++){
    const y=216-j;
    const w=3.2+15.7*Math.sin(j/56*Math.PI)**.635;
    const a=106-w,b=106+w;
    rect('#93b948',a,y,w*2,1.34);
    disc('#739d45',a,y,1+rand()*1.88);disc('#84a841',b,y,1+rand()*1.96);
  }
  for(const s of [-1,1]){
    for(let j=0;j<8;j++){
      const y=211-j*5.6;
      line('#c3da79',.97,106,y,106+s*(11+rand()*4),y-7-rand()*5);
    }
    for(let j=0;j<56;j++){
      const a=160+rand()*52,w=2+(a-160)*rand()*.38;
      line(j%3?'#445938':'#566d3d',1.61,297,a,297+w*s,a+rand()*4);
    }
  }
  line('#36502f',2.3,297,159,297,217);
  line('#dfe985',2.31,106,217,106,169);
  line('#f6f5c4',4.17,106,217,106,202);
}

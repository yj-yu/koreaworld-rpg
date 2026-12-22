// Two distinct sets of mullions. UV1 follows the same windows as UV0,
// so a raised blind and the light behind it never shift to the next bay.
const {abs,min,max,exp,floor,round}=Math;
const reflect=(v,w)=>exp(-(v*v)/(w*w));
const lit=(rgb,k)=>rgb.map(q=>max(0,min(255,round(q*k))));
const mix=(a,b,t)=>a.map((q,i)=>round(q*(1-t)+b[i]*t));
const dark=[1,3,5];
function vary(a,b){
  let v=Math.imul(930037,a+397)^Math.imul(1066723,b+59);
  v=Math.imul(v^(v>>>14),0x45d9f3b);
  return ((v^(v>>>16))>>>0)/4294967296;
}

export function mokdongWindows(broadcast){
  return cell=>{
    const sy=broadcast?16:9,levels=broadcast?20:36,cols=32,sx=13;
    const sky=broadcast?[132,194,205]:[117,148,192];
    const deep=broadcast?[21,59,73]:[25,44,70];
    const steel=broadcast?[156,182,186]:[196,198,188];
    cell('office',0,0,4+cols*sx,4+levels*sy,(u,v,i,j)=>{
      const col=floor(i/sx),row=floor(j/sy),x=i%sx,y=j%sy;
      const pane=vary(col+80,row);
      const group=vary(floor((col+row%3)/(broadcast?4:3)),row);
      const blind=pane>.81?(pane-.81)*4.5:.035;
      const a=u+(pane-.5)*.006;
      const cloud=.24*reflect(a-.27,.14)+.18*reflect(a-.73,.08);
      const shine=.11*reflect(a-.598,.014);
      const photo=.93+.13*pane;
      let day=lit(mix(deep,sky,cloud+shine+.55-.39*v),photo);
      // The opposite skyline is lower than the broadcast centre.
      const edge=a<.15?.72:a<.31?.61:a<.56?.77:a<.62?.56:a<.78?.46:.65;
      if(v>edge){
        const reflection=(i%8<=1 || j%6===0)?[116,142,152]:deep;
        day=mix(day,reflection,.37);
      }
      const on=group>(broadcast?.6:.68) && pane>.075;
      let night=on?lit(group>.813?[238,190,124]:[166,204,222],.67+.27*pane):[4,10,16];
      if(y/sy<blind){
        day=mix(day,steel,.29);
        night=lit(night,.41);
      }
      if(y===2 && x>1 && x<11)night=lit(night,1.29);
      if(x>5 && y>sy*.51 && group<.795)night=lit(night,.54);
      if(x===0 || x===12){day=lit(day,x===0?.56:.79);night=dark;}
      if(y===0 || y===sy-1)return [lit(steel,y===0?.64:.47),dark];
      if(broadcast){
        if(y>=12)return [mix(day,deep,.49),[3,8,10]];
        if(y===10 || y===11)return [mix(day,steel,.38),lit(night,.33)];
      }else if(y===7)return [lit(steel,.88),dark];
      return [day,night];
    });
    // Blue-green studio glazing with the pairs of round openings on
    // the north wing. The same texture doubles as the shop clerestory.
    cell('studio',0,330,364,80,(u,v,i,j)=>{
      const a=i%20,b=j%19,k=vary(floor(i/20),floor(j/19));
      const trim=a===0 || b===0 || (!broadcast && (a===5 || a===15));
      const glow=k>.64?[124,145,146]:[9,18,20];
      if(trim)return [[59,81,87],dark];
      const dx=abs(a-9.5)-4.7;
      const r=Math.hypot(dx,b-9);
      if(broadcast && r<3.14 && floor(i/20)%3!==1){
        if(r>=2.41)return [[149,164,171],dark];
        return [[26,46,60],lit(glow,.45)];
      }
      if(!broadcast){
        const store=lit(k>.52?[222,187,129]:[145,176,177],.51+.39*k);
        const reflection=.6-.24*v+.31*reflect(u-.68,.16)+(a<5?.12:0);
        const interior=b<3 || b>13 || (b>=7 && (a+k*7)%12<5);
        const glass=mix(deep,sky,reflection);
        return [lit(glass,interior?.84:.99),lit(store,interior?.21:k>.38?.83:.29)];
      }
      return [lit(mix(deep,sky,.69-.21*v+.14*k),a===1?.86:1),lit(glow,b>14?.16:.81)];
    });
    cell('beacon',366,330,54,80,()=>[[147,34,27],[255,56,36]]);
  };
}

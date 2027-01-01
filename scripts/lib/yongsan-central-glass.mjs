// Paired living rooms have a broad fixed pane and a narrow opening
// sash. Keep the tint, curtain height and light per room, even at night.
const {min,max,round,floor,exp}=Math;
const tone=(v,t)=>v.map(n=>max(0,min(255,round(n*t))));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const shadow=[17,27,39],sky=[137,165,190],dark=[3,4,6];
const frame=[210,204,196],grey=[94,96,108],grain=[12,17,22];
function rand(x,y){
  const t=Math.imul(x+41,663608941)^Math.imul(y+113,347617);
  const z=Math.imul(t^(t>>>11),101631743);
  return ((z^(z>>>15))>>>0)/4294967296;
}

export function homeGlass(wing){
  const key=Number(wing)*179;
  return cell=>cell('office',0,0,388,388,(u,v,i,j)=>{
    const x=i%16,y=j%16,col=floor(i/16),row=floor(j/16);
    const narrow=col>=18,seed=rand(col+key,row),room=rand(floor(col/2),row+key);
    const side=narrow?4:1;
    if(x<side||x>=16-side||y<2||y>13){
      const rim=x===side-1||y===14;
      return [tone(narrow?grey:frame,(.96+.062*seed)*(rim?.82:1)),dark];
    }
    const glint=exp(-((u-.27)**2)/.006)*.16+.22*exp(-((u-.617)**2)/.00071);
    const horizon=u<.13?.53:u<.38?.65:u<.61?.49:.70;
    const t=.37+.108*seed+glint+.25*(.75-v)-(v>horizon?.14:0);
    let day=mix(shadow,sky,t);
    let night=room>.57&&seed>.082?tone(room>.69?[255,200,151]:[211,227,245],.66+.33*seed):grain;
    const split=col%2?10:5;
    if(x===side||x===15-side||y===13)return [tone(day,.53),dark];
    if(x===split||y===10)return [mix(day,grey,.5),tone(night,.19)];
    if(y<3+floor(10*seed**3)){
      day=mix(day,frame,.24);night=tone(night,.38);
    }else if(y===4&&x>side+1&&x<14-side)night=tone(night,1.42);
    if(y>10){day=tone(day,.8);night=tone(night,.32);}
    if((col%2?x>split:x<split)&&room<.81)night=tone(night,.44);
    return [day,night];
  });
}

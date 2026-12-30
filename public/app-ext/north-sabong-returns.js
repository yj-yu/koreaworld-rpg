import {rod} from './north-moorings.js';
import {wood,lamp} from './north-sabong-prints.js';

const pale=0xe1dac7,grey=0x576665,beige=0xb4a78d,pipe=0x8e8574;
const sides=[-1,1];
function reveal(k,x,y,z,w,i){
  const h=1.55;
  const trim=i%7?grey:0x775447;
  k.box(x,y-.065,z,w+.137,.124,.249,pale);
  for(const t of sides)k.front(x+t*w*.495,y+.769,z+.031,.068,h,trim);
  k.front(x,y+.794,z+.03,.064,h,trim);
  k.front(x,y+1.552,z+.032,w+.081,.07,beige);
  k.front(x,y+1.17,z+.034,w,.048,pale);
  if(i%5===1){
    for(const d of sides){
      const a=x+w*.454*d,b=y+1.129;
      k.face([a,y+.052,z],[a-d*.14,y+.052,z],[a-d*.317,b,z],[a,b,z],
        i%3===0?0xdbcbb7:0xb4c5bc);
    }
  }else if(i%7===2){
    k.front(x,y+1.374,z+.018,w*.932,.31,0x7d8480);
  }
}
function service(k,x,depth){
  k.box(x,1.289,5.673,1.329,2.439,.14,pale);
  k.box(x,1.321,5.761,1.116,2.265,.088,0x506e67);
  k.front(x,1.704,5.811,.902,1.091,0x313a41);
  for(let j=-1;j<=1;j++){
    k.front(x+j*.298,.702,5.821,.213,.712,0x445b55);
    k.front(x+j*.298,1.709,5.818,.031,1.134,grey);
    k.front(x,1.691+j*.279,5.823,.966,.037,grey);
  }
  k.box(x-.457,1.046,5.849,.065,.254,.082,0xceac67);
  for(const d of sides)rod(k,[x+.688*d,2.324,5.663],[x+.688*d,2.69,6.512],.031,grey);
  k.box(x,2.71,6.091,1.803,.111,1.137,grey);
  k.box(x,2.647,6.614,1.869,.132,.154,beige);
  k.box(x,2.613,5.893,.328,.097,.146,pale,lamp);
  k.box(x,-.063,(5.521+depth)*.5,1.774,.29,depth-5.521,0xa69d88);
  k.box(x,.086,6.037,1.618,.242,.917,0xbcb19c);
  k.box(x,.116,6.476,1.639,.166,.059,0x918772);
}
function empty(k,x,z,y){
  const tone=0xb8916b;
  k.box(x,y+.033,z,.661,.061,.431,tone,wood);
  for(const d of sides){
    for(const s of sides)k.box(x+.286*d,y+.186,z+.174*s,.044,.337,.046,0x826240);
    for(let i=0;i<3;i++){
      k.box(x,y+.106+i*.106,z+.212*d,.665,.085,.032,pale,wood);
      k.box(x+.319*d,y+.106+i*.106,z,.036,.096,.409,pale,wood);
    }
  }
}

export function* backDoors(k,steps,block){
  const a=-1.219518,r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const x=-5.4043,z=19.661;
  const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  k.place(x,0,z,a);
  for(const j of [-1,0,1]){
    const u=j*19.064;
    service(k,u,(26.827-z-s*u)/c);
    for(const d of sides){
      for(let t=0;t<3;t++){
        const v=u+1.577*d;
        reveal(k,v,1.039+t*3.1,5.761,1.658,5+t-j);
        for(const p of sides)reveal(k,u+6.106*d+p*1.656,1.065+t*3.1,5.76,1.716,t+5+j+p+d);
      }
      yield;
    }
    const p=u+2.749;
    k.box(p,4.731,5.708,.114,9.412,.156,pipe);
    for(let i=0;i<5;i++)k.box(p,.668+i*2.068,5.694,.18,.119,.221,grey);
    if(j>=0){
      for(let i=0;i<(j?3:1);i++)empty(k,p+1.09,6.026,i*.366);
      const [b,h]=at(p+1.09,6.026);
      block(b,0,h,.673,.46,j?1.106:.37,a);
    }
    yield;
  }
  for(const d of sides){
    k.place(...end(d),a-d*90);
    for(let t=0;t<3;t++)for(const p of sides)reveal(k,p*2.596,.926+t*3.115,0,1.639,4+t+d+p);
    k.box(0,.147,0,11.138,.542,.048,0x877568);
    k.box(d*4.862,4.715,.026,.128,9.461,.143,pipe);
    yield;
  }
  function end(d){
    const [x,z]=at(d*28.764,0);
    return [x,0,z];
  }
  k.place(0,0,0,0);
  steps.unshift((u,v)=>{
    if(v<24||v>26.83)return;
    const p=(u-x)*c+(v-z)*s,q=(v-z)*c-(u-x)*s;
    const dx=Math.abs(p-Math.round(p/19.064)*19.064);
    if(q<5.521||Math.abs(p)>20||dx>.887)return;
    return q<6.508&&dx<.809?.207:.082;
  });
}

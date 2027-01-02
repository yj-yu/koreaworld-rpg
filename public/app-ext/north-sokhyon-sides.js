import {deep,ink,paint,hot,rubber,pearl} from './north-sokhyon-paint.js';
import {doors} from './north-sokhyon-skirts.js';

export function sides(k,gl){
  for(const f of [-1,1]){
    k.box(-.071,2.906,f*1.196,10.502,.171,.093,deep);
    k.box(-.072,2.983,f*1.199,10.502,.049,.092,paint);
    const panes=(x,r,n)=>{
      for(let i=0;i<n;i++){
        const left=x+(r-x)*i/n,w=(r-x)/n,u=left+w*.5;
        gl.front(u,2.208,f*1.228,w,1.255,i%2?0x3d6574:0x4a697a);
        k.box(left,2.211,f*1.207,.063,1.269,.082,deep);
        k.box(u,2.557,f*1.213,w,.039,.075,ink);
        k.box(u,2.821,f*1.207,w,.041,.083,rubber);
        k.box(u,2.71,f*1.211,.032,.265,.072,ink);
        if(i%3===2)k.box(u+.029,2.671,f*1.207,.063,.058,.081,pearl);
      }
      k.box(r,2.211,f*1.207,.061,1.269,.082,deep);
    };
    if(f>0){
      panes(-3.955,-1.518,2);panes(-.20,4.01,3);
      k.box(-5.253,2.208,1.194,.154,1.287,.106,ink);
      k.box(5.147,2.208,1.194,.086,1.287,.106,ink);
    }else panes(-5.28,5.15,9);
    // The forward fork of the white sweep passes below the glass.
    const ribbon=(x,y,w,X,Y,W,col)=>{
      const p=f*1.258;
      k.face([x-w,y,p],[x+w,y,p],[X+W,Y,p],[X-W,Y,p],col);
    };
    if(f>0){
      ribbon(3.141,1.519,.179,3.174,2.2,.123,paint);
      ribbon(3.174,2.2,.123,3.351,2.609,.126,paint);
      ribbon(3.351,2.609,.126,3.624,2.958,.181,paint);
      ribbon(3.174,2.2,.121,2.977,2.623,.102,paint);
      ribbon(2.977,2.623,.102,2.664,2.958,.121,paint);
      ribbon(3.116,1.311,.118,3.141,1.52,.179,paint);
    }
  }
  for(const [j,x] of doors.entries()){
    const w=[.609,.649,.55][j];
    for(const d of [-1,1]){
      k.box(x+w*d,1.558,1.2,.067,2.616,.088,deep);
      const u=x+w*.5*d;
      gl.front(u,1.714,1.214,w,2.083,0x183d49);
      k.box(u,.451,1.207,w,.364,.064,ink);
      k.box(x+.018*d,1.741,1.22,.027,2.207,.055,rubber);
      k.box(u,1.377,1.207,w,.085,.055,deep);
      k.box(u,2.797,1.207,w,.091,.064,ink);
      k.box(u,.652,1.207,w,.088,.069,deep);
      k.box(u,.358,1.24,w-.068,.011,.024,pearl);
      k.box(u,1.536,1.193,.035,.433,.034,hot);
    }
    k.box(x,.252,1.197,2*w,.062,.167,pearl);
  }
}

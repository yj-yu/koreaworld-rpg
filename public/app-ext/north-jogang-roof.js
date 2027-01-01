const shell=[0x74746d,0x827c70,0x696961],soot=0x4c4d47,ridge=0x9b9486;
export function gables(m,i,a,b,H,rise,lime,near){
  const {face,block}=m,T=H+rise,L=a+.422,R=b+.46,G=4.27;
  for(const s of [-1,1]){
    // Main gable and two long slopes. Give the eaves a dark return.
    face([[a*s,H,b*s],[a*s,H,-b*s],[a*s,T,0]],lime);
    const p=(x,z,h=0)=>[s*x,T-z*rise/b+h,s*z];
    const sheet=(x,z,u,t,h,col,thin=false)=>face([
      p(x,t,h),p(u,t,h),p(u,z,h),p(x,z,h)],col,thin);
    sheet(-L,0,L,R,0,shell[i]);
    face([p(-L,0,-.106),p(L,0,-.106),p(L,R,-.106),p(-L,R,-.106)],soot);
    face([p(-L,R,-.107),p(L,R,-.107),p(L,R),p(-L,R)],ridge);
    for(const sign of [-1,1]){
      const x=L*sign,q=[p(x,R,-.113),p(x,0,-.113),p(x,0),p(x,R)];
      face(sign>0?q:q.reverse(),0xc3bdb0);
    }
    // The front cross gable grows out of the two valleys.
    const f=(u,z,l=0)=>[s*u,T-u*rise/G+l,z];
    const q=[f(0,0),f(0,R+.23),f(G,R+.23),f(G,b)];
    face(s>0?q:q.reverse(),shell[i]);
    const edge=[f(0,R+.23,-.173),f(G,R+.23,-.173),f(G,R+.23),f(0,R+.23)];
    face(s>0?edge:edge.reverse(),0xb7b4a8);
    const back=[f(0,b-.012,-.012),f(0,R+.23,-.174),f(G,R+.23,-.174),f(G,b,-.012)];
    face(s>0?back.reverse():back,soot);
    if(!near)continue;
    // Thin horizontal laps and stains keep the large rafters readable.
    for(let j=1;j<18;j++){
      const v=R*j/18;
      sheet(-L,v,L,v+.029,.017,0x50504a,true);
      const u=G*v/b;
      const band=[f(u,v,.019),f(u,R+.206,.019),f(u+.022,R+.206,.019),f(u+.022,v,.019)];
      face(s>0?band:band.reverse(),0x55554e,true);
    }
    for(let n=0;n<58;n++){
      const x=-L+.084+n*(L*2-.168)/57;
      sheet(x-.024,.091,x+.024,R-.019,.031,0x999489,true);
      const k=(n*11+i*13+(s<0?4:0))%19;
      if(k<7){
        const t=.284+.741*k;
        sheet(x-.118,t,x+.161,t+.23+.06*(n%3),.053,n%2?0x606059:0x8d897e,true);
      }
    }
    const v=a*s;
    for(const t of [-1,0,1])block(v,H+.62+t*.164,0,.082,.072,1.005,soot,true);
  }
  face([[-G,H,b],[G,H,b],[0,T,b]],lime);
  block(0,T-.039,0,L*2+.09,.129,.27,ridge);
  block(0,T-.066,(R+.23)*.5,.198,.131,R+.337,0x898376);
  for(const s of [-1,1])block(0,H+.704+.183*s,b+.027,.89,.066,.072,0x7f827d);
  if(!near)return;
  for(let n=0;n<5;n++){
    const x=-3+n*1.42+i*.117;
    const h=.133+((i+2*n)%5)*.095;
    face([[x,H-h,b+.026],[x+.186,H-h*.713,b+.026],[x+.438,H+.006,b+.026],
      [x+.063,H+.052,b+.026]],0xc0c1b7,true);
  }
  // A few short bands of drying maize lie on one sunny slope.
  if(i===1)return;
  for(let n=0;n<29;n++){
    const x=(i?1:-1)*(5.063+n*.097),z=2.61+((n*17+i)%5)*.096;
    const p=(u,v)=>[x+u,T-v*rise/b+.082,v];
    face([p(-.042,z+.334),p(.042,z+.334),p(.036,z),p(-.028,z)],n%4?0xbe8c3d:0xe0ad51,true);
  }
}

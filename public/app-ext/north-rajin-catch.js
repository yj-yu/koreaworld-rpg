const squid=[286,31,27,56],maize=[320,31,26,56];

// The old thirteen pickets use seven repeats and six of the same
// seven. The freed space in the fence sheet holds both colours.
export function paintCatch(paint){
  const {cos,sin,abs,round,floor}=Math;
  const grain=t=>abs(t-round(t));
  paint(squid,(u,v,g)=>{
    const a=u-.5,vane=abs(a);
    if(v<0||v>1)return;
    if(v<.663){
      const edge=v<.114?.104+v*2.88:.461-.213*v+.063*sin((v-.134)*8.5);
      if(vane>edge+.024*cos(37*v))return;
      const seam=vane<.061?18:0;
      const flare=vane>edge*.76?-16:9;
      const light=g*.83+flare+seam-24*vane+11*cos(23*a+v*4.26);
      if(v<.127||vane>edge*.947)return [211+g,170+g,147+g];
      return [243+light,224+light,211+light];
    }
    if(v<.746){
      if(vane>.233)return;
      if(vane>.106&&vane<.181&&v>.686&&v<.724)return [63,36,27];
      return [185+g,117+g,96+g];
    }
    const tip=(v-.745)/.255,t=a-.039*sin(25*v);
    if(abs(t)>.193+.211*tip||grain(t*(13-5.56*tip)+.179*sin(27*v))>.439-.246*tip)return;
    return [203+g,132+g,97+g];
  });
  paint(maize,(u,v,g)=>{
    const layer=floor(v*3),d=v*3-layer;
    const n=u*6+.212*(layer%2)+.228*sin(8*d+layer);
    const cob=floor(n),a=grain(n);
    const light=cos((cob+3*layer)*2.745)*25+g;
    const edge=a>.306+.122*sin(3.142*d)||d<.067||d>.977;
    const rib=grain(d*9+.165*(cob%2))<.13?-21:0;
    const k=light+rib-53*a+(edge?-53:0);
    if((cob+4*layer)%7===0)return [252+k,220+k,139+k];
    return [251+k,179+k,76+k];
  });
}

export {squid,maize};

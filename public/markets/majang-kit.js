// What Majang meat market is drawn with: one list of pieces, two draws. The first holds everything solid, the second the glass and the soft shade under things.
//   A piece is a box or a round thing: P x y z yaw, S width height depth and the size of its top, C colour and picture, D picture size, tilt and kind (see box()).
//   Its picture is a field of majang/pictures.webp (meat, rooms and cattle rendered from our own models, scripts/markets/majang-pictures.py). Letters are panes of the
//   second draw: each reads its shape from majang/letters.webp, distance fields that stay sharp from close by; raised ones have real depth. Only what can be seen is sent.
//   Behind the shop fronts stands a flat picture that the shader reads as a real room: walls, tables and lamps move behind the door frame as one walks past.
const { sin, cos, PI, min, max, hypot, round } = Math;
export const lin = h => [h >> 16, h >> 8, h].map(v => { v = (v & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
// how a piece is painted
export const M = { plain: 0, lamp: 1, meat: 2, room: 3, slats: 4, crate: 5, steel: 6, foam: 7, flex: 8, grass: 10, brick: 11, screen: 12, picture: 13, floor: 14, wood: 15, wall: 16, lump: 17, plate: 18, fan: 19, lit: 20 };
export const PICS = ['none', 'beef', 'pork', 'loose', 'heap', 'offal', 'screen', 'field', 'bright', 'white', 'glazed', 'passage', 'wall', 'herd', 'tree'];
const CAP = 5200, GLASS = 3200;

/** the pieces of the market. at(): where the next ones stand; box(): one piece; all measures in metres, x right, y up, z towards the lane */
export function pile() {
  const solid = [], clear = []; let F = [0, 0, 0, 0];
  const put = (list, x, y, z, turn, S, C, D, far) => { const a = F[3]; list.push({ P: [F[0] + x * cos(a) + z * sin(a), F[1] + y, F[2] - x * sin(a) + z * cos(a), a + turn], S, C, D, far: far || 14 + max(S[0], S[1], S[2]) * 34 }); return H; };
  const H = {
    solid, clear, get frame() { return F; },
    at(x, y, z, yaw) { F = [x, y, z, yaw]; return H; },
    /** top: size of the top, boxes keep their back. m, mh: metres of the picture across and up. round 1: standing, 2: lying along x. tilt: forward, about the lower back edge */
    box(col, x, y, z, w, h, d, { kind = M.plain, pic = 'none', top = 1, tilt = 0, round: r = 0, m = w, mh = 0, turn = 0, far = 0, add = 0, flags = 0 } = {}) { return put(solid, x, y, z, turn, [w, h, d, top], [...lin(col), PICS.indexOf(pic)], [m, mh || add, tilt, kind + 32 * r + 128 * flags], far); },
    /** one letter, x: its middle, y: its lower edge. cell: where it lies on the sheet, m: metres of one point of the sheet, s: how far it is squeezed. flags 2 raised, 4 lit, 16 white edge */
    letter(x, y, z, w, h, turn, ink, cell, m, s, flags, deep, far) { const e = deep ? .1 : 0; return put(clear, x + sin(turn) * deep / 2, y - e, z + cos(turn) * deep / 2, turn, [w + 2 * e, h + 2 * e, deep || .003, s], [...lin(ink), m], [cell[0], cell[1], 0, 3 + 128 * flags], far); },
    /** a pane. kind 0 glass, 1 clear sheet hanging, 2 shade on the floor (soft edges) */
    pane(x, y, z, w, h, { tilt = 0, turn = 0, kind = 0, a = .2, col = 0xdfeef0, far = 34 } = {}) { return put(clear, x, y, z, turn, [w, h, .012, 1], [...lin(col), a], [1, 1, tilt, kind], far); },
    shade(x, z, w, d, a = .55) { return put(clear, x, .035, z, 0, [w, .004, d, 1], [0, 0, 0, a], [1, 1, 0, 2], 40); },
    /** a piece of the floor between two cross lines: corner heights over the origin's, along: metres on the lane, wet: how much water stands there, warm: pink light of the cases */
    floor(x, z, yaw, len, wide, corners, along, off, wet, warm) { solid.push({ P: [x, 0, z, yaw], S: [len, 0, wide, 1], C: [along, off, wet, warm], D: [corners[0], corners[1], corners[2], M.floor], H: corners[3], far: 9e3 }); return H; },
  };
  return H;
}

const HEAD = `attribute vec4 iP,iS,iC,iD; varying vec3 vCol,vSize,vEye,vIn,vLen; varying vec2 vUv2; varying float vRound,vLamp; flat varying vec4 vD; flat varying float vPic,vKind,vFlag,vSeed,vTop;
float gRound,gKind; vec3 turnY(vec3 q,float a){float c=cos(a),s=sin(a);return vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z);}`;
const NORMAL = `gRound=mod(floor(iD.w/32.),4.); gKind=mod(iD.w,32.); bool up=normal.y>.5; vec3 on=normal; float ti=gRound>2.5||gKind==14.?0.:iD.z;
if(gRound>.5&&gRound<2.5&&!up)on=normalize(vec3(position.x,(1.-iS.w)*.5*iS.x/iS.y,position.z)); if(gRound<.5&&!up&&on.z>.5)on=normalize(vec3(0.,(1.-iS.w)*iS.z,iS.y)); if(gRound>1.5&&gRound<2.5)on=vec3(on.y,on.x,on.z);
{float c=cos(ti),s=sin(ti);on=vec3(on.x,c*on.y-s*on.z,s*on.y+c*on.z);} vec3 objectNormal=turnY(on,iP.w);`;
const BEGIN = `vec3 b=position; bool box=gRound<.5||gRound>2.5; if(gKind==17.){float an=atan(b.z,b.x)*2.+iP.x*9.+iP.z*7.;b.xz*=.86+.2*sin(an)+.1*sin(an*1.5+1.7);} if(box){b.x=sign(b.x);b.z=sign(b.z);} b.xz*=.5; float nTop=mix(1.,iS.w,b.y); vec3 q;
if(gKind==14.){int c=(b.x<0.?0:1)+(b.z<0.?0:2);q=vec3(b.x*iS.x,(c==0?iD.x:c==1?iD.y:c==2?iD.z:iS.y)-(b.y<.5?.3:0.),b.z*iS.z);}
else if(box)q=vec3(b.x*iS.x,b.y*iS.y,((b.z+.5)*nTop-.5)*iS.z); else q=vec3(b.x*iS.x*nTop,b.y*iS.y,b.z*iS.z*nTop);
if(gRound>1.5&&gRound<2.5)q=vec3((b.y-.5)*iS.y,b.x*iS.x+iS.x*.5,b.z*iS.z);
if(gKind==17.)q*=uOpen; {float c=cos(ti),s=sin(ti),z0=q.z+iS.z*.5;q.yz=vec2(c*q.y-s*z0,s*q.y+c*z0-iS.z*.5);}
vec3 transformed=turnY(q,iP.w)+iP.xyz; vEye=turnY(cameraPosition-uAt-iP.xyz,-iP.w); vIn=q; vRound=gRound; vKind=gKind; vFlag=floor(iD.w/128.); vD=iD; vPic=iC.w; vCol=iC.rgb; vSize=iS.xyz; vTop=up?1.:0.; float hi=transformed.y-iP.y; vLamp=.16*(1.-smoothstep(60.,61.,hi)); vSeed=fract(iP.x*1.37+iP.z*.71);
vUv2=up?vec2(b.x+.5,.5-b.z):uv; vLen=vec3(up?iS.x:abs(normal.x)>.5?iS.z:iS.x,up?iS.z:iS.y,normal.z);`;
const FHEAD = `uniform sampler2D uPics; uniform vec4 uR[15]; uniform float uNight,uOpen; varying vec3 vCol,vSize,vEye,vIn,vLen; varying vec2 vUv2; varying float vRound,vLamp; flat varying vec4 vD; flat varying float vPic,vKind,vFlag,vSeed,vTop;
float h21(vec2 p){p=mod(p,251.);p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 pic(int i,vec2 u,vec2 dx,vec2 dy){vec4 r=uR[i];u=clamp(fract(u),.004,.996);return textureGrad(uPics,r.xy+vec2(u.x,1.-u.y)*r.zw,dx*r.zw*vec2(1.,-1.),dy*r.zw*vec2(1.,-1.)).rgb;}
vec3 rgb24(float v){vec3 c=vec3(floor(v/65536.),mod(floor(v/256.),256.),mod(v,256.))/255.;return pow(c,vec3(2.2));}
float gRough=.75,gMetal=0.; vec3 gGlow=vec3(0.);`;
const MAP = `{ vec2 uv0=vUv2; vec3 c=vCol; float k=floor(vKind+.5); int pi=int(vPic+.5); vec2 at=uv0*vLen.xy; float dirt=vn(at*3.+vSeed*40.)*.6+vn(at*11.+vSeed*9.)*.4;
if(k==14.){ // asphalt: grains, patches, oil, water that runs to the middle, the faded yellow line, a strip of concrete along the shops
  vec2 g=vec2(vCol.x+vIn.x,vCol.y+vIn.z); float px=fwidth(g.x)+fwidth(g.y); float big=vn(g*.35)*.6+vn(g*1.3+7.)*.4,fine=mix(vn(g*46.),.5,smoothstep(.01,.05,px)); float v=abs(g.y);
  c=vec3(.105,.106,.108)*(.72+.6*big)*(.78+.46*fine); float patchy=smoothstep(.62,.66,vn(floor(g*vec2(.21,.5))+3.)); c*=1.-.22*patchy;
  float crack=smoothstep(.022,.0,abs(vn(g*.9+11.)-.5)*.16)*smoothstep(.5,.7,vn(g*.23)); c*=1.-.45*crack*(1.-smoothstep(.01,.04,px));
  float ed=v-3.28+.05*(vn(vec2(g.x*2.,3.))-.5); float con=smoothstep(-.02,.02,ed); vec3 cc=vec3(.2,.198,.19)*(.62+.6*vn(g*2.1))*(.9+.2*fine); cc*=1.-.5*smoothstep(.985,1.,abs(fract(g.x/1.8)*2.-1.)); c=mix(c,cc,con);
  float yl=smoothstep(.075,.06,abs(v-2.72+.0))*smoothstep(.22,.55,vn(g*vec2(1.6,5.))+.25*vn(g*9.)); c=mix(c,vec3(.45,.27,.03)*(.55+.5*big),yl*.75*(1.-con));
  float wetb=vn(g*vec2(.33,.6)+20.)*.65+vn(g*1.7+5.)*.35,wet=smoothstep(.66-vCol.z*.32,.78-vCol.z*.32,wetb); c*=1.-.45*wet; gRough=mix(.92,.42,wet*.85); c=mix(c,c*vec3(1.1,.6,.55),.3*smoothstep(.7,.9,vn(g*1.1+31.))*con);
  gGlow+=c*vec3(1.,.98,.94)*uOpen*.12*smoothstep(1.2,3.4,v); gGlow+=vec3(1.,.42,.56)*vPic*.02*smoothstep(3.6,1.7,abs(v-2.2)+1.4)*uOpen*(.4+.9*wet)*mix(.6,1.6,uNight); }
else if(k==3.){ // a room behind the front: the ray meets its walls, floor or back, and the picture is read as the camera of the render saw that point
  vec3 e=vec3(vEye.x,vEye.y,vEye.z),p=vec3(vIn.x,vIn.y,vIn.z),d=normalize(p-e); vec3 lo=vec3(-2.,0.,-3.6),hi=vec3(2.,2.72,0.); p.x*=4./vSize.x; vec3 t=mix((lo-p)/d,(hi-p)/d,step(0.,d)); float f=d.z<-.01?min(min(t.x,t.y),t.z):0.; if(pi==10)f=min(f,.0);
  vec3 h=p+d*max(f,0.)*.8; float z=4.2/(4.2-h.z); vec2 u=vec2(h.x*z/4.+.5,((h.y-1.6)*z+1.6)/2.58); vec2 g=vec2(p.x/4.+.5,p.y/2.58); if(pi==11){if(g.x<.29)u=g;else u.x=max(u.x,.3);}else if(fract(vSeed*7.)>.5)u.x=1.-u.x; vec3 r=pic(pi,clamp(u,.004,.996),dFdx(g),dFdy(g)); if(pi==11)r*=2.1; r*=mix(vec3(1.),vec3(1.06,.98,.86),step(.6,fract(vSeed*13.))); float on=mix(.13,1.,uOpen); c=r*.12; gGlow+=r*vCol*on*mix(1.05,.74,uNight); gRough=.6; }
else if(k==8.){ // a signboard: the printed sheet in its frame, the strip for the telephone, years of rain and dust. The letters are drawn on it by the second draw
  vec2 p=at,s=vSize.xy; float old=mod(vFlag,16.)/15.,soft=max(fwidth(at.x),.0012)*.75; if(vLen.z<.5||vTop>.5){c=mix(c*.5,vec3(.3),.5);gRough=.5;} else { vec3 base=c; float metal=vD.y; if(metal>.5){float w=sin(p.x*78.),px=fwidth(p.x)*78.;base*=mix(.72+.3*w,.8,smoothstep(1.,3.,px));}
    if(vD.x>0.)base=mix(rgb24(vD.z),base,smoothstep(-soft,soft,p.y-s.y*vD.x));
    // the sheet greys and yellows, water leaves drips under the upper edge, dust lies along the lower one, seams and the tubes behind it show
    float drip=smoothstep(.55,.95,vn(vec2(p.x*9.+vSeed*50.,p.y*.8)))*smoothstep(0.,1.,p.y/s.y),grime=vn(p*vec2(1.7,2.6)+vSeed*30.); vec3 lum=vec3(dot(base,vec3(.3,.6,.1))); base=mix(base,lum*vec3(.93,.91,.85)+.015,old*.34); base*=1.-old*(.3*drip+.26*grime+.32*smoothstep(.09,0.,p.y)+.16*smoothstep(.05,0.,s.y-p.y)); base*=1.-.12*old*smoothstep(.012,0.,abs(fract(p.x/1.22+vSeed)-.5)*1.22);
    float e=min(min(p.x,s.x-p.x),min(p.y,s.y-p.y)),bz=max(.014,fwidth(at.x)); base=mix(base,dot(base,vec3(.33))<.06?base*.6+.02:vec3(.42,.43,.44),smoothstep(bz,bz*.6,e)); c=base; gRough=metal>.5?.38:.42; gMetal=metal*.4; float tube=.82+.18*cos((p.y/s.y-.5)*5.); gGlow+=base*tube*mix(.05,mix(.62,.5,uNight),uOpen)*(1.-old*.4)*step(.05,dot(base,vec3(.33))); } }
else if(k==2.||k==17.){ // meat, under pink tubes
  vec2 sz=vec2(vD.x,vD.y>0.?vD.y:vLen.y),g=at/sz; if(k==17.)g=(vIn.xz+vec2(0.,vIn.y*.8))/sz; float sh=k==17.?vSeed*3.:floor(vSeed*8.)/8.; if(vTop>.5||k==17.){vec3 r=pic(pi,g+vec2(sh,k==17.?vSeed*7.:0.),dFdx(g),dFdy(g)); if(k==2.)r=mix(vec3(.04,.22,.09)*(.6+.8*dirt),r,uOpen); r=pow(r,vec3(1.,1.32,1.3))*vec3(1.05,.86,.84); c=r*vCol; if(k==17.)c*=.4+.6*smoothstep(0.,.75,vTop+uv0.y); gRough=.55; } else c=vCol*vec3(.35);
  gGlow+=k==2.?c*vec3(1.55,.66,1.05)*1.05*uOpen:c*vec3(1.,.93,.9)*.1; }
else if(k==20.){c*=.9;gGlow+=c*vec3(1.,.36,.66)*1.05*uOpen;}
else if(k==1.){gGlow+=c*mix(1.5,2.6,uNight)*uOpen;}
else if(k==12.){vec2 g=uv0;c=vTop<.5&&vLen.z>.5?pic(6,g,dFdx(g),dFdy(g)):vec3(.2);gGlow+=c*mix(.55,.8,uNight)*uOpen*step(.5,vLen.z);gRough=.3;}
else if(k==13.){vec2 g=vec2(at.x/vD.x,uv0.y);if(vLen.z>.5){vec3 q=pic(pi,vec2(g.x*(1.-step(1.,vD.x/vSize.x)*0.)+vD.y,g.y),dFdx(g),dFdy(g));float f=vFlag/16.;c*=mix(q,q*.35+vec3(dot(q,vec3(.35,.5,.15)))*.5+vec3(.30,.215,.2),f);gGlow+=c*mix(.03,mix(.5,.34,uNight),uOpen);}else c*=.3;c*=.84+.22*dirt;}
else if(k==4.){float f=fract(at.y/.075),px=fwidth(at.y)/.075;c*=mix(.62+.5*smoothstep(0.,.25,f)*smoothstep(1.,.7,f),.95,smoothstep(.3,1.,px));c*=.75+.4*dirt;c*=1.-.35*smoothstep(.35,0.,at.y);gRough=.5;gMetal=.25;}
else if(k==5.){if(vTop<.5){float n=max(1.,floor(vSize.y/.2+.5));vec2 g=vec2(uv0.x*(vLen.x>.45?6.:4.),fract(uv0.y*n));float hole=smoothstep(.12,.2,abs(fract(g.x)-.5)<.36&&g.y>.2&&g.y<.8&&abs(g.y-.5)>.05?1.:0.),far=smoothstep(.4,1.2,fwidth(uv0.x)*6.);c*=mix(1.-.72*hole,.62,far);c*=.75+.3*smoothstep(0.,.1,g.y)*smoothstep(1.,.9,g.y);}else{c*=.28+.72*step(.43,max(abs(uv0.x-.5),abs(uv0.y-.5)));}c*=.8+.25*dirt;gRough=.55;}
else if(k==6.){c*=.78+.3*dirt;gRough=.34;gMetal=.55;}
else if(k==7.){c*=.93+.1*vn(at*90.);if(vTop<.5)c*=1.-.35*smoothstep(.02,.0,abs(uv0.y-.76)*vSize.y);c*=1.-.25*smoothstep(.25,0.,uv0.y)*dirt;}
else if(k==10.){float n=vn(at*vec2(150.,60.));c*=.45+n;gGlow+=c*vec3(1.,.7,.75)*.3*uOpen;}
else if(k==11.){vec2 g=at/vec2(.215,.075);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g);float px=max(fwidth(g.x),fwidth(g.y)),j=min(smoothstep(.02,.06,min(f.x,1.-f.x)),smoothstep(.06,.14,min(f.y,1.-f.y)));vec3 b=c*(.75+.5*h21(floor(g)));c=mix(mix(vec3(.3,.29,.27),b,j),c*.9,smoothstep(.4,1.2,px))*(.8+.3*dirt);}
else if(k==16.){vec2 g=at/vec2(.3,.2),f=fract(g);float px=max(fwidth(g.x),fwidth(g.y)),j=smoothstep(.012,.03,min(min(f.x,1.-f.x)*1.5,min(f.y,1.-f.y)));c*=mix(mix(.55,1.,j),.95,smoothstep(.2,.7,px))*(.78+.3*dirt);c*=1.-.3*smoothstep(.5,0.,at.y);gRough=.35;}
else if(k==15.){float n=vn(vec2(at.x*2.,at.y*40.));c*=.7+.45*n;gRough=.5;}
else if(k==18.){gRough=.4;c*=.86+.18*dirt;if(vLen.z>.5||abs(vLen.z)<.5)gGlow+=c*mix(.5,.42,uNight)*uOpen;}
else if(k==19.){vec2 q=(uv0-.5)*2.;float r=length(q),a=atan(q.y,q.x);if(vTop>.5){float w=smoothstep(.35,.2,abs(fract(r*7.)-.5))+smoothstep(.3,.1,abs(fract(a*3.82)-.5));c=mix(vec3(.05,.055,.06)+.12*smoothstep(.3,.7,abs(fract(a*.4775+r*.25)-.5)*2.)*step(r,.86),c,clamp(1.-w,0.,1.)*0.+step(.9,r)+step(r,.16));c+=.1*(1.-clamp(w,0.,1.))*0.+.16*smoothstep(.36,.5,abs(fract(r*7.)-.5))*(1.-smoothstep(.04,.1,fwidth(r)));}gRough=.4;}
else {c*=.8+.28*dirt;c*=1.-.25*smoothstep(.12,0.,at.y)*(1.-vTop);}
if(k!=14.&&k!=3.&&k!=8.&&k!=1.&&k!=12.)gGlow+=c*vec3(1.,.985,.96)*uOpen*vLamp; if(vRound<.5&&k!=14.&&k!=3.&&vTop<.5)c*=.9+.1*uv0.y; diffuseColor.rgb=c; }`;
const LETTER = `varying vec3 vCol,vSize,vIn,vWn,vTo,vEye,vLen; varying vec2 vUv2; flat varying vec4 vD; flat varying float vPic,vSeed,vTop,vFlag,vThin; uniform float uNight,uOpen; uniform sampler2D uWords; uniform vec2 uWs;
// how far inside a stroke a point of the letter's face is, in metres; outside below 0
float ink(vec2 p){vec2 c=vec2(mod(vD.x,2048.),floor(vD.x/2048.)),s=vec2(mod(vD.y,256.),floor(vD.y/256.)),q=vec2(p.x/vThin,-p.y)/vPic+s*.5,o=max(max(-q+.5,q-s+.5),0.);q=clamp(q,vec2(.5),s-.5);return ((textureLod(uWords,(c+q)/uWs,0.).r-.5)*2.*PAD-length(o))*vPic;}
vec4 letter(inout vec3 col,inout vec3 add){ vec2 p=(vUv2-.5)*vSize.xy; float raised=mod(floor(vFlag/2.),2.),lit=mod(floor(vFlag/4.),2.),edge=mod(floor(vFlag/16.),2.),deep=raised*vSize.z,soft=max(length(vec2(dFdx(p.x),dFdy(p.y)))*.6,.0006); float d=ink(p); vec3 c=vCol; float a=smoothstep(-soft,soft,d);
if(edge>.5){float w=min(.03,vPic*2.4);c=mix(vec3(.86),c,a);a=smoothstep(-soft,soft,d+w);}
if(deep>0.){ vec3 e=vIn-vEye; vec2 go=-e.xy/min(e.z,-1e-3)*deep; go*=min(1.,.24/max(length(go),1e-4)); float side=0.,h=0.; if(length(go)>soft)for(int i=1;i<=10;i++){float t=float(i)/10.;if(ink(p+go*t)>0.){side=1.;h=t;break;}}
  vec3 wall=vCol*(lit>.5?.55:.34)*(1.-.45*h); vec2 q=p+go; float sh=lit>.5?0.:.55*smoothstep(-.05,.012,ink(q+vec2(-.018,.035))),halo=lit>.5?exp(min(ink(q),0.)*17.)*mix(.45,.75,uNight)*(dot(vCol,vec3(.33))<.05?2.:1.)*uOpen:0.; vec3 shine=dot(vCol,vec3(.33))<.05?vec3(1.,.62,.12):vCol,under=mix(vec3(0.),shine,lit); float ua=max(sh,halo*.6);
  float bevel=smoothstep(.0,.012,d); c=mix(c*.78,c,bevel)*(.9+.14*clamp(p.y/vSize.y*2.+.5,0.,1.)); float body=max(a,side); vec3 b=mix(wall,c,a); add=(lit>.5?mix(wall*.35,vCol*mix(1.15,1.35,uNight),a)*uOpen*body+shine*halo*(1.-body):vec3(0.)); float al=mix(ua,1.,body); c=mix(under,b,body); return vec4(c,al); }
add=c*mix(.03,mix(.5,.42,uNight),uOpen); return vec4(c,a*(.93-.1*vSeed)); }
`;

/** the two meshes for a list of pieces. choose(x, z) sends what can be seen from there */
export function meshes(K, H, sheet, signs, pics, words, origin) {
  const { THREE } = K, uni = v => ({ value: v });
  const part = (r, [w, h]) => r ? [r[0] / w, r[1] / h, r[2] / w, r[3] / h] : [0, 0, 0, 0];      // plain numbers: the bundle has no Vector4
  const uR = new Float32Array(PICS.flatMap(k => part(sheet.pictures[k], sheet.pictures.size)));
  const U = { uPics: uni(pics), uWords: uni(words), uR: uni(uR), uWs: uni(signs.size), uNight: uni(0), uOpen: uni(1), uAt: uni(new THREE.Vector3(...origin)) };
  // twelve sides and a lid: a round thing as it is, a box when its corners are pulled out (four sides then have no width)
  const p = [], n = [], u = [], ix = []; const SIDES = 12, a = k => (k + .5) * PI * 2 / SIDES;
  for (let k = 0; k < SIDES; k++) { const i = p.length / 3, A = a(k - 1), B = a(k), m = k * PI * 2 / SIDES; for (const [t, y, s] of [[A, 0, 1], [B, 0, 0], [B, 1, 0], [A, 1, 1]]) { p.push(cos(t), y, sin(t)); n.push(round(cos(m) * 1e3) / 1e3, 0, round(sin(m) * 1e3) / 1e3); u.push(s, y); } ix.push(i, i + 2, i + 1, i, i + 3, i + 2); }
  const i0 = p.length / 3; for (let k = 0; k < SIDES; k++) { p.push(cos(a(k)), 1, sin(a(k))); n.push(0, 1, 0); u.push(cos(a(k)) / 2 + .5, sin(a(k)) / 2 + .5); } for (let k = 1; k < SIDES - 1; k++) ix.push(i0, i0 + k + 1, i0 + k);
  function stock(list, cap, base) {
    const g = Object.assign(new THREE.BufferGeometry(), { isInstancedBufferGeometry: true, instanceCount: 0 }); base(g);      // the bundle has no instanced classes: marks do
    const A = ['iP', 'iS', 'iC', 'iD'].map(k => { const b = Object.assign(new THREE.BufferAttribute(new Float32Array(cap * 4), 4), { isInstancedBufferAttribute: true, meshPerAttribute: 1 }); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; });
    const N = list.length, W = new Float32Array(N * 17); list.forEach((b, i) => { W.set([b.P[0] - origin[0], b.D[3] === M.floor ? 0 : b.P[1] - origin[1], b.P[2] - origin[2], b.P[3]], i * 17); W.set(b.S, i * 17 + 4); W.set(b.C, i * 17 + 8); W.set(b.D, i * 17 + 12); if (b.H !== undefined) { W[i * 17 + 5] = b.H - origin[1]; for (let e = 12; e < 15; e++) W[i * 17 + e] -= origin[1]; } W[i * 17 + 16] = b.far; });
    return { g, get count() { return g.instanceCount; }, total: N, choose(x, z, sorted) {
      const X = x - origin[0], Z = z - origin[2], [P, S, C, D] = A.map(q => q.array); let pick = [], far = 1;
      for (; far > .25; far *= .85) { pick = []; for (let i = 0; i < N * 17; i += 17) { const a = W[i] - X, b = W[i + 2] - Z, r = W[i + 16] > 8e3 ? 260 : W[i + 16] * far, d = a * a + b * b; if (d < r * r) pick.push(sorted ? [i, d] : i); } if (pick.length <= cap) break; }
      if (sorted) pick = pick.sort((a, b) => b[1] - a[1]).map(q => q[0]); const k = min(pick.length, cap);
      for (let o = 0; o < k; o++) for (let e = 0, i = pick[o]; e < 4; e++) { P[o * 4 + e] = W[i + e]; S[o * 4 + e] = W[i + 4 + e]; C[o * 4 + e] = W[i + 8 + e]; D[o * 4 + e] = W[i + 12 + e]; }
      for (const q of A) { q.clearUpdateRanges(); q.addUpdateRange(0, k * 4); q.needsUpdate = true; } g.instanceCount = k; return k; } };
  }
  const base = g => { g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2)); g.setIndex(ix); };
  // panes and letters: a front and a lid, four triangles
  const flat = g => { const put = (k, v, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), n)), c = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; put('position', [-.7, 0, .7, .7, 0, .7, .7, 1, .7, -.7, 1, .7, ...c.flatMap(([x, z]) => [x * .7, 1, z * .7])], 3); put('normal', [...Array(4).fill([0, 0, 1]), ...Array(4).fill([0, 1, 0])].flat(), 3); put('uv', [0, 0, 1, 0, 1, 1, 0, 1, ...c.flatMap(([x, z]) => [x / 2 + .5, .5 - z / 2])], 2); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); };
  const solid = stock(H.solid, CAP, base), clear = stock(H.clear, GLASS, flat);
  const m = new THREE.MeshStandardMaterial({ roughness: .75, metalness: 0, envMapIntensity: .7 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'uniform float uOpen; uniform vec3 uAt;\n' + HEAD + '\n' + s.vertexShader.replace('#include <beginnormal_vertex>', NORMAL).replace('#include <begin_vertex>', BEGIN).replace('#include <project_vertex>', `#include <project_vertex>\n if(gKind==14.){vec4 n2=projectionMatrix*vec4(mvPosition.xyz*.985,1.);gl_Position.z=n2.z/n2.w*gl_Position.w;} // the asphalt lies on the paving of the map: drawn a hand nearer\n`);
    s.fragmentShader = FHEAD + '\n' + s.fragmentShader.replace('#include <map_fragment>', MAP).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlow;'); };
  m.customProgramCacheKey = () => 'majang-solid';
  const gl = new THREE.MeshStandardMaterial({ roughness: .06, metalness: 0, envMapIntensity: 1.3, transparent: true, depthWrite: false });
  gl.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'uniform float uOpen; uniform vec3 uAt;\n' + HEAD.replace('varying float vRound,vLamp;', 'flat varying float vThin;') + 'varying vec3 vWn,vTo;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', NORMAL).replace('#include <begin_vertex>', BEGIN.replace('vRound=gRound;', 'vThin=gKind==3.?iS.w:1.;').replace('nTop=mix(1.,iS.w,b.y)', 'nTop=gKind==3.?1.:mix(1.,iS.w,b.y)').replace(/float hi=.*?; vLamp=.*?; /, '') + 'vWn=objectNormal; vTo=cameraPosition-uAt-transformed;');
    s.fragmentShader = LETTER.replaceAll('PAD', signs.pad.toFixed(1)) + s.fragmentShader
      .replace('#include <map_fragment>', `float kG=mod(floor(vD.w+.5),32.),alpha; vec3 gInk=vec3(0.),gAdd=vec3(0.); if(kG>2.5){if(vLen.z<.5)discard;vec4 l=letter(gInk,gAdd);diffuseColor.rgb=l.rgb;alpha=l.a;if(alpha<.004)discard;} else if(kG>1.5){vec2 e=abs(vUv2-.5)*2.;alpha=vPic*smoothstep(1.,.35,e.x)*smoothstep(1.,.35,e.y);diffuseColor.rgb=vec3(0.);} else {float fr=pow(1.-abs(dot(normalize(vWn),normalize(vTo))),4.);vec2 p=vUv2*vSize.xy;
float st=smoothstep(.05,.0,abs(fract(p.x*.42+p.y*.33+vSeed+dot(normalize(vTo).xz,vec2(.7,.3))*1.3)-.5)-.07);float e=min(min(p.x,vSize.x-p.x),min(p.y,vSize.y-p.y));alpha=vPic*(.4+.35*st)+fr*.55+.35*smoothstep(.012,.0,e);
if(kG>.5){float w=sin(p.x*34.+sin(p.x*7.+vSeed*20.)*2.);alpha=.2+.22*w*w*w*w+.1*step(.93,w);} diffuseColor.rgb=vCol*.55; if(kG<.5)diffuseColor.rgb+=.08*st;} diffuseColor.a=alpha;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kG>2.5?.45:kG>1.5?1.:kG>.5?.3:.06;').replace('#include <opaque_fragment>', 'outgoingLight=kG>2.5?reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+reflectedLight.directSpecular*.4+reflectedLight.indirectSpecular*.4+gAdd:kG>1.5?vec3(0.):reflectedLight.indirectDiffuse*1.6+reflectedLight.indirectSpecular*.5;\n#include <opaque_fragment>'); };
  gl.customProgramCacheKey = () => 'majang-clear';
  const show = (s, mat, name, order) => { const o = new THREE.Mesh(s.g, mat); o.name = name; o.position.set(...origin); o.frustumCulled = false; o.receiveShadow = true; o.renderOrder = order; o.raycast = () => {}; return o; };
  return { solid: show(solid, m, 'majang-shops', 0), clear: show(clear, gl, 'majang-glass', 3), U, stats: { solid, clear }, choose(x, z) { solid.choose(x, z); clear.choose(x, z, true); } };
}
/** a distance between the ends of a line */
export const span = (a, b) => hypot(b[0] - a[0], b[1] - a[1]);

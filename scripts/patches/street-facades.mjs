import { officeInterior } from '../../src/window-interior.js';

// Run through exterior-finishes.mjs. All changes are made in the build asset.
// A bay is the unit of variation, including across a world grid boundary.
// Tint, window proportions, room depth and the reflected skyline are estimates.
function between(pair, left, right, code) {
  const s = pair[1], a = s.indexOf(left), b = s.indexOf(right, a + left.length);
  if (a < 0 || b < 0) throw Error('Unexpected facade shader near ' + left);
  pair[1] = s.slice(0,a + left.length) + code.trim().replace(/^ +/gm,'') + s.slice(b);
}

// Approximation for vertical glazing. Project the reflected direction onto
// a parallel plane, so the same sky moves across several panes. Fade detail
// below pixel size. No additional texture, reflection pass or per-frame work.
const glaze = `
vec3 skyGlass(vec3 eye,vec3 N,vec3 pos,vec3 tint,float fr,float aa,float level){
  float facing=clamp(dot(eye,N),.24,1.);
  vec2 tangent=vec2(N.z,-N.x);
  float u=dot(pos.xz-eye.xz*(23./facing),tangent)/21.;
  float h=level*3.35-eye.y*(23./facing);
  float seed=fract(floor(u)*.618+.23);
  float top=10.+seed*34.;
  float sky=S(top-.6,top+.6,h);
  float strip=fract(h/(3.1+.7*seed));
  float slab=1.-S(.24,.36,abs(strip-.55));
  float post=1.-S(.35,.49,abs(fract(u*12.)-.5));
  float detail=aa*S(.34,.72,facing);
  float panes=mix(.53,slab*post,detail);
  float tower=(.42-.26*panes)*(.71+.51*seed);
  float horizon=mix(.38,1.,S(0.,37.,h));
  float l=mix(horizon,mix(tower,horizon,sky),aa);
  return mix(uSkyTint,tint,.54)*(.158+fr*.23)*l*(1.-.98*uNight);
}
`;

// Curtain glass uses the other two channels in the existing roughness map.
// The opposite frontage is an estimate at 28 m. Keep the horizon at street
// level while the eye moves, soften fine detail and bow each pane slightly.
const street = `
#ifdef USE_ROUGHNESSMAP
vec2 glassUV(vec3 eye,vec3 N,vec3 pos,vec2 pu,float storey){
  float facing=max(.25,dot(eye,N));
  vec2 tangent=vec2(N.z,-N.x);
  float u=dot(pos.xz-eye.xz*(28./facing),tangent);
  float y=(storey+pu.y)*3.8-eye.y*(28./facing);
  vec2 uv=vec2(u+435.75,y+6.)+(pu-.5)*vec2(.24,.13);
  uv*=vec2(1./112.,1./56.);
  uv.y=clamp(uv.y,.044,.93);
  return uv;
}
vec3 skyGlass(vec2 sky,vec3 tint,float fr){
  vec3 sun=mix(uSkyTint,tint,.41)*(.21+.13*fr)*(.03+.97*sky.r*sky.r);
  vec3 lights=mix(vec3(1.,.59,.28),vec3(.41,.75,1.),sky.r);
  vec3 night=lights*(.26+.16*fr)*sky.g*sky.g+vec3(.002,.005,.011)*sky.r;
  return mix(sun,night,uNight);
}
#else
${glaze.trim()}
#endif
`;

// The live strip contains display RGB. Use the centre of the actual capture
// and an upright cylinder 38 m around it to approximate parallax without a
// second depth map. Reach is horizontal, so a facade keeps its reflection
// over its full height. The strip ends 45 degrees above and below the
// horizon: a ray steeper than 27 degrees is compressed into the remaining
// rows instead of falling back. Either cut left a band of reflecting storeys
// that followed the centre up and down a tower.
// The reflection used to fade between 16 and 36 m for every pane, which
// swept on and off the windows of the street being walked. Now the fade
// depends on where the mirrored ray leads:
// - away from the centre, as on a facade seen at a glancing angle along a
//   street. The strip shows the distance in that direction at about its true
//   size, so the pane keeps its reflection out to 150 m. Beyond the cylinder
//   the ray is cut at three times the pane's own distance.
// - back past the centre, as on a facade that faces it. The strip there is
//   filled by whatever stands next to the centre, which a distant pane would
//   show many times too large. These panes fade out between 16 and 70 m.
// One texel of the strip covers about four pixels in a pane close to the eye,
// and plain bilinear sampling shows that as blocks and stairs. Panes within
// 24 m read a cubic B-spline instead: four bilinear taps, kept on one face.
export const localReflection = `
uniform vec3 uBlockEye;
uniform float uBlockMix;
vec3 smoothBlock(sampler2D panorama,vec2 uv,float id){
  vec2 size=vec2(textureSize(panorama,0));
  vec2 at=uv*size-.5,f=fract(at);
  at-=f;
  vec2 far=(1.+3.*f*(1.+f)-2.*f*f*f)/6.;
  vec2 low=at-.5+(.6666667-.5*f*f*(2.-f))/(1.-far);
  vec2 high=at+1.5+f*f*f/(6.*far);
  low.x=max(low.x,id*size.y+.5);
  high.x=min(high.x,(id+1.)*size.y-.5);
  low/=size;high/=size;
  return mix(mix(textureLod(panorama,low,0.).rgb,textureLod(panorama,vec2(high.x,low.y),0.).rgb,far.x),
    mix(textureLod(panorama,vec2(low.x,high.y),0.).rgb,textureLod(panorama,high,0.).rgb,far.x),far.y);
}
vec3 streetReflection(sampler2D panorama,vec3 fallback,vec3 pos,vec3 normal,float pane){
  if(uBlockMix<.01 || pane<.01)return fallback;
  vec3 offset=pos-uBlockEye;
  float reach=dot(offset.xz,offset.xz);
  if(reach>22500.)return fallback;
  vec3 eye=normalize(cameraPosition-pos);
  vec3 ray=reflect(-eye,normal);
  float a=max(.0001,dot(ray.xz,ray.xz));
  float b=dot(offset.xz,ray.xz);
  float span=sqrt(reach);
  float away=smoothstep(0.,.35,b/max(.001,sqrt(a)*span));
  float weight=pane*mix(1.-smoothstep(16.,70.,span),1.-smoothstep(60.,150.,span),away);
  if(weight<.004)return fallback;
  float back=min(b,0.);
  float wall=max(1444.,(reach-back*back/a)*mix(1.1142,9.,away*smoothstep(36.,60.,span)));
  vec3 hit=offset+ray*((sqrt(b*b+a*(wall-reach))-b)/a);
  bool x=abs(hit.x)>abs(hit.z);
  float m=x?hit.x:hit.z;
  float id=(x?0.:2.)+step(m,0.);
  vec2 coord=vec2((x?hit.z:-hit.x)*sign(m),hit.y)/max(.001,abs(m));
  float steep=max(0.,abs(coord.y)-.5);
  coord.y=sign(coord.y)*(min(abs(coord.y),.5)+.5*steep/(.5+steep));
  vec2 uv=.5+.5*clamp(coord,vec2(-.995),vec2(.995));
  uv.x=(uv.x+id)*.25;
  vec3 rgb=span<24.?smoothBlock(panorama,uv,id):textureLod(panorama,uv,0.).rgb;
  float fresnel=1.-clamp(dot(eye,normal),0.,1.);
  vec3 tint=mix(vec3(.69,.86,.96),vec3(1.),fresnel);
  vec3 local=tint*rgb*rgb*(.46+.62*fresnel);
  return mix(fallback,local,weight*.83);
}`;

export function applyStreetFacades({ wall, px, ui }, section) {
  ui.hk.find(h => h[0] === 'wall')[1]='r01-wall-detail-v7-t45';
  ui.hk.find(h => h[0] === 'glass')[1]='seoul-parallax-glass-v4-t45';
  section(wall[0], 'dayGlass', localReflection + officeInterior + glaze);
  section(px[0], 'dayGlass', 'uniform sampler2D uBlock;' + localReflection + officeInterior + street);
  between(wall[1], 'wWs=step(1e-5,wfw.x)*step(1e-5,wfw.y);','if(wWs>.5)',`
    w1=t45Sample(wCl.x,wCl.y,wCl.z+203);
    w2=t45Sample(wCl.x,wCl.y,wCl.z-83);
  `);
  // With an untagged wall use the same neutral seed everywhere. Taking the
  // block or ambient occlusion from a fragment can split a lit window.
  between(wall[5], 'if(wFc>.01&&wWs>.5){','float il=r11Lit', 'int wSd=wCl.x;');
  between(wall[1], 'int wA=1;', 'ivec4 wCl=', 'vec3 wLight=vec3(0.);float wTrim=0.;vec3 sillProfile=vec3(0.);');
  between(wall[1], 'wWm=gMk*wFc;', '{float fF=S(.14,.46', `
    float edgeX=min(wFu.x,1.-wFu.x);
    float frame=wA==0?.07:wA==1?.21:wA==2?.02:wA==3||wA==6?.12:wA==4?.24:wA==7?.18:.09;
    float sill=wA==7?.24:wA==0?.16:wA==1||wA==4?.23:wA==3?.41:wA==5?.20:.24;
    float lintel=wA==7?.92:wA==0?.90:wA==1?.80:wA==3?.82:wA==6?.76:wA==5?.84:.79;
    float span=lintel-sill;
    float yd=wFu.y-sill;
    float salt=fract(float(wCl.x)*.618+.27);
    float clear=1.-S(.06,.2,max(wfw.x,wfw.y));
    if(wOv<.5&&wA!=4&&wA!=3&&isR<.5)wlC*=mix(.93,1.07,fract(salt*4.3));
    if(wWm>.5){
      // Glass has no masonry courses. Without this the frame bars carried the relief of the brick around them.
      wQb=wQt=0.;
      float y=yd/span;
      float paneY=min(yd,lintel-wFu.y);
      float shade=1.-S(.01,.11,min(paneY,edgeX-frame));
      // Recess the glass behind the outer opening. The offset is in bay
      // units, capped at grazing angles. Sills catch more light than heads.
      vec2 slope=vec2(dot(wEye,wT),wEye.y)/max(.35,dot(wEye,rN));
      vec2 inset=wFu-slope*(wA==0?.023:.046);
      vec2 margin=vec2(min(inset.x,1.-inset.x)-frame,min(inset.y-sill,lintel-inset.y));
      vec2 fw=max(wfw*.52,vec2(.002));
      float gap=min(margin.x,margin.y);
      float width=margin.x<margin.y?fw.x:fw.y;
      float jamb=1.-S(.007-width,.007+width,gap);
      float resolved=1.-S(.018,.076,max(wfw.x,wfw.y));
      float face=margin.y<margin.x?(inset.y<.5?.90:.42):.72;
      float reveal=jamb*resolved;
      // Glass colour per building (estimated shares): mostly clear float glass, some
      // bronze, and green reflective coating on a few, as on older office blocks.
      float coat=fract(salt*7.7);
      vec3 deepTone=coat<.13?vec3(.047,.105,.1):coat<.25?vec3(.085,.07,.055):vec3(.058,.066,.074);
      vec3 paleTone=coat<.13?vec3(.33,.5,.51):coat<.25?vec3(.46,.42,.37):vec3(.41,.46,.51);
      gBs=mix(gBs,deepTone,.85);
      skT=mix(skT,paleTone,.85);
      vec3 wSk=mix(skT,mix(vec3(dot(uSkyTint,vec3(.3,.59,.11))),uSkyTint,.54),.50);
      float az=clamp(.22+wFr*.76,0.,.94);
      vec3 view=mix(gBs*(.66+.77*w1),wSk*(.38+.87*wFr)*(.62+.56*S(-.16,.4,-wEye.y))*(1.-uNight*.42),az)*shd;
      wLight=skyGlass(wEye,rN,vR01W,skT,wFr,clear,fl+wFu.y)*(.85+.25*w2);
      if(uWallRough>.5&&clear>.01){
        // Project the opposing elevation in metres. A slight pane bow bends
        // the reflection at its edges without bending the frame or the sign.
        float facing=max(.25,dot(wEye,rN));
        vec2 projected=r03(vR01L.xz,wT.xz,112.);
        vec2 at=vec2(projected.x+projected.y,(fl+wFu.y)*3.35);
        vec2 ray=vec2(dot(wEye,wT),wEye.y);
        vec2 bow=vec2(wFu.x-.5,y-.5);
        vec2 hit=at-ray*(24./facing)+bow*(.15+dot(bow,bow)*.32);
        vec2 probeUV=(hit+vec2(435.75,6.))/vec2(112.,56.);
        probeUV.y=clamp(probeUV.y,.035,.947);
        float footprint=clamp(max(wfw.x,wfw.y)*6./facing,.32,4.);
        vec2 blur=footprint/vec2(112.,56.);
        vec2 tower=surfaceRead(tR01Data,vec3(probeUV,2.),vec2(blur.x,0.),vec2(0.,blur.y)).rb;
        float sky=tower.r*tower.r;
        vec3 reflected=mix(uSkyTint,skT,.38)*(.025+.31*sky)*(.6+1.35*wFr);
        vec3 lit=vec3(1.,.65,.33)*tower.g*tower.g*.096;
        wLight=mix(wLight,mix(reflected,lit,uNight),clear*.86);
        view*=1.-clear*(1.-uNight)*(.31-.22*sky);
      }
      if(uCladding>.5)wLight=streetReflection(tR01BrickA,wLight,vR01W,rN,clear);
      if(clear>.01){
        // A dark rubber gasket, the brushed sill and a narrow opening light.
        // The bar follows the bay, not a coarse world-space coordinate.
        float aw=clamp(wfw.y*.48,.002,.1);
        float line=y-.245;
        float transom=(wA==0||wA==7||wA==5||wA==6||wA==2)?1.:0.;
        float bar=transom*(1.-S(max(0.,.012-aw),.012+aw,abs(line)*span))*min(1.,.015/aw);
        float seal=1.-S(.002,.018+aw,min(paneY,edgeX-frame));
        float opening=step(.78,w1)*(1.-S(-.02,.02,line))*transom;
        float light=1.-S(0.,.018+aw,abs(line*span-.014));
        float cover=fract(w2*7.31+w1*3.7);
        float blind=step(cover,wCl.w==1?.61:.34);
        float endY=mix(.86,.25,fract(cover*1.67));
        // Offset recessed blinds separately from the metal frame.
        float innerY=y-.071*slope.y;
        float height=S(endY-.016-aw,endY+aw,innerY);
        float slats=step(.82,fract(innerY*23.))*(1.-S(.15,.5,wfw.y*23./span));
        float pull=1.-S(.005,.017+aw,abs(innerY-endY)*span);
        vec3 fabric=mix(vec3(.34,.37,.37),vec3(.61,.55,.46),fract(w1*5.3));
        float shut=blind*height;
        // What hangs in front of the room lamps after dark. Read by the nightRoom section.
        vec3 lace=fabric*(1.10-.17*slats-.60*pull);
        view=mix(view,fabric*(1.-.24*slats-.48*pull)*(1.-uNight*.6),
          shut*.74*(1.-.65*wFr)*clear);
        // Homes: about one window in five has curtains parted by hand, one in four obscured glass, whole or only its
        // lower half. Shares and colours are estimated.
        if(wCl.w!=1&&(wA==1||wA==3||wA==4)){
          float pick=fract(cover*17.3),thin=1.-S(.012,.05,wfw.x),veil=0.;
          vec3 cloth=vec3(0.);
          if(cover>.34&&cover<.56){
            float x=wFu.x-.05*slope.x;
            float part=(.5-frame)*.75*pick*S(.2,.4,pick);
            float fold=sin(x*155.+3.*sin(x*21.+w1*9.));
            veil=S(part-aw,part+.006+aw,abs(x-.5));
            cloth=mix(pick<.35?vec3(.50,.47,.41):pick<.7?vec3(.57,.56,.53):vec3(.31,.33,.35),vec3(.46,.39,.33),step(.86,w2))*(1.+.16*fold*thin)*(.74+.26*y);
          }else if(cover>.56&&cover<.80){
            veil=pick<.62?1.:1.-S(.5-aw,.5+aw,y);
            cloth=mix(vec3(.30,.345,.335),vec3(.40,.425,.42),w1)*(.80+.28*y);
          }
          view=mix(view,cloth*(1.-uNight*.6),veil*.80*(1.-.65*wFr)*clear);
          wLight*=1.-.45*veil*clear*step(.56,cover);
          shut=max(shut,veil);
          if(veil>.0)lace=cloth*mix(vec3(1.2),vec3(2.2,2.02,2.),step(.56,cover));
          // Small panes face the houses opposite, not the open sky.
          float grey=.5*clear*(1.-uNight);
          vec3 lum=vec3(.3,.59,.11);
          view=mix(view,vec3(dot(view,lum))*vec3(.99,1.01,1.),grey);
          wLight=mix(wLight,vec3(dot(wLight,lum))*vec3(.99,1.01,1.),grey);
        }
        wCov=vec4(lace,shut);
        wNr=clear*S(.32,.7,uNight);
        wAa=.004+.6*max(wfw.x,wfw.y);
        float head=S(.62,.95,innerY);
        float corner=S(.32,.48,abs(wFu.x-.5-.09*slope.x));
        float openRoom=(1.-shut)*resolved*(1.-wFr)*(1.-uNight);
        view*=1.-.34*shade*clear;
        view*=1.+openRoom*(.53*head-.37*corner-.16);
        if(uTrace>1.5 && openRoom>.01){
          vec2 size=vec2(1.-2.*frame,span);
          vec2 uv=(wFu-vec2(frame,sill))/size;
          vec3 light=officeInterior(uv,slope/size,w2,max(.003,aw));
          vec3 roomTone=mix(vec3(.087,.105,.126),vec3(.22,.19,.15),w1);
          view=mix(view,light*roomTone,openRoom*.64);
          view*=1.-openRoom*.39*S(.74,.95,y);
        }
        // Shops and small offices by day: every floor is one tenant, so its blinds share one cloth. What stands behind clear
        // glass differs along the floor: mostly nothing, else chair backs, a monitor, a plant or a blind let down over one sash.
        // Blinds hang exactly where the night picture has them. After dark this fades out. Shares and colours are estimated.
        float sun=clear*(1.-uNight);
        if(sun>.01&&(wA==0||wA==2||wA==5||wA==6||wA==7)){
        float tenant=t45Sample(wCl.x,-71,wCl.z),item=t45Sample(wCl.x,wCl.y,wCl.z+601),free=(1.-shut)*sun;
        vec2 mb=(abs(wqX)+abs(wqY))/max(wfw,vec2(1e-6)),pa=max(abs(wqX)+abs(wqY),vec2(.002));
        bool small=(wA==2||wA==6)&&wCl.z<8;
        float see=1.-.6*wFr;
        // True angle in metres: the capped slope of the reveals would bend straight rows of lamps.
        vec2 way=vec2(dot(wEye,wT),wEye.y)/max(.06,dot(wEye,rN));
        // Two or three blinds side by side, with a slit between them.
        float slit=abs(fract(wFu.x*4.)-.5)*mb.x*.25,cut=(1.-S(.006,.010+pa.x,slit))*min(1.,.02/pa.x)*step(.4,fract(tenant*5.7));
        // roller blinds are plain cloth, the others keep their slats
        float dye=fract(tenant*7.31),roll=step(.45,fract(tenant*13.7));
        vec3 own=dye<.36?vec3(.62,.62,.59):dye<.62?vec3(.56,.50,.40):dye<.84?vec3(.36,.38,.39):vec3(.13,.18,.23);
        view=mix(view,own*(1.-.26*slats*(1.-roll)-.45*pull)*(.80+.24*y)*(1.-.5*cut),shut*sun*.88*see);
        if(tenant<.40){
        // Lamps on the ceiling, seen from the street through clear glass: tubes, or small square panels on some floors.
        float rise=max(-way.y,.02),d=(.95-wFu.y)*3.35/rise;
        vec2 at=vec2((wU-way.x*d)*.55,d*.52+tenant*9.);
        vec2 soft=vec2(pa.x+pa.y*abs(way.x)/rise,pa.y/rise)*vec2(.55,.52)+.012;
        vec2 lamp=tenant<.14?vec2(.10,.09):vec2(.34,.06),box=clamp((lamp-abs(fract(at)-.5))/soft+.5,0.,1.)*min(vec2(1.),2.*lamp/soft);
        float roof=(1.-S(5.,7.,d))*step(.02,-way.y)*free;
        view=mix(view,vec3(.21,.215,.21)*(1.-.07*d),roof*.8*see);
        wLight*=1.-.35*free;
        wLight+=vec3(.30,.315,.32)*box.x*box.y*roof*see;
        }
        // Things stand along the wall in steps of 2.4 m, seen through whichever pane is in front: the position in metres is
        // steady close up, a bay width taken from derivatives is not. It moves with the eye by the distance from the pane.
        if(wCl.w==1&&free>.01){
        vec2 at=vec2(wU,yd*3.35)-slope*.34;
        float place=floor(at.x/2.4),what=t45Sample(wCl.x,int(place),wCl.z+777),vary=fract(what*977.3),fine=max(pa.x,pa.y),solid=0.;
        vec2 q=vec2(at.x-(place+.5)*2.4-(vary-.5)*1.3,at.y);
        vec3 thing=vec3(0.);
        if(what<.20){
        // The back of an office chair.
        solid=clamp(.5-(length(max(abs(q)-vec2(.13,.18+.10*vary),0.))-.09)/fine,0.,1.);
        thing=(what<.12?vec3(.075,.08,.088):vec3(.15,.165,.19))*(.8+.35*S(.0,.35,q.y));
        }else if(what<.34){
        // A monitor on a desk at the window.
        float d=max(abs(q.x)-.27,abs(q.y-.29)-.165),leg=max(abs(q.x)-.035,q.y-.2);
        solid=clamp(.5-min(d,leg)/fine,0.,1.);
        thing=what<.28?vec3(.055,.058,.063):vec3(.28,.29,.295);
        }else if(what<.42){
        // A pot plant.
        q.y=(q.y-.16-.16*vary)*.8;
        float leaf=abs(sin(atan(q.y,q.x)*3.5+vary*9.)),len=length(q);
        solid=clamp(.5-(len-(.20+.16*vary)*(.45+.55*sqrt(leaf)))/fine,0.,1.);
        thing=mix(vec3(.045,.075,.035),vec3(.13,.19,.075),leaf*S(.02,.3,len))*(.8+.5*S(-.2,.3,q.y));
        }else if(small&&wCl.z<6&&what>.94&&t45Sample(wCl.x,-71,-9)<.3){
        // Now and then an older small building has a few cartons left at the window.
        float x=q.x/.45+.5*step(.5,vary),col=floor(x),n=fract(vary*37.7+col*.383),lay=.26+.09*fract(n*5.);
        float level=floor(at.y/lay),h=fract(n*17.3+level*.37),gap=(.40+.10*h-abs(x-col-.5))*.45,rung=fract(at.y/lay)*lay;
        solid=clamp((lay*floor(1.+n*2.4)-at.y)/fine+.5,0.,1.)*clamp(gap/fine+.5,0.,1.)*step(-1.5,col)*step(col,.5);
        thing=(h<.75?vec3(.33,.245,.16)*(.8+.4*h):vec3(.42,.42,.40))*(1.-.45*(1.-S(.004,.012+fine,min(rung,lay-rung))));
        }
        if(item>.42&&item<.55){
        // One roller blind let down in front of one sash only.
        float drop=(yd-span*mix(.15,.75,fract(item*61.7)))*3.35,lean=step(.485,item)*2.-1.;
        float cloth=clamp(drop/fine+.5,0.,1.)*clamp(((wFu.x-.5)*lean*mb.x-.02)/fine+.5,0.,1.);
        thing=mix(thing,own*(.72+.2*y)*(1.-.4*(1.-S(.012,.02+fine,drop))),cloth);
        solid=max(solid,cloth);
        }
        solid*=free;
        view=mix(view,thing,solid*.92*see);
        wLight*=1.-.5*solid;
        }
        if(small&&item>.90){
        // One sash pushed aside: no pane there, so no reflection either.
        float gapW=.12+2.*(item-.90),gone=clamp((gapW-(wFu.x-frame))*mb.x/pa.x+.5,0.,1.)*S(-.01,.01,line)*sun;
        view*=1.-.45*gone*(1.-shut);
        wLight*=1.-.93*gone;
        }else if(item>.78&&item<.86){
        // a pane replaced later, with glass from another batch
        vec3 batch=item<.82?vec3(1.06,.98,.88):vec3(.80,.97,.95);
        view*=mix(vec3(1.),batch,free);
        wLight*=mix(vec3(1.),batch,free);
        }
        }
        // Glass sits behind the projecting head. Occlusion falls off into
        // the reveal and is independent of the street reflection.
        float hood=(1.-S(.008,.095+aw,lintel-wFu.y))*resolved;
        float sideShade=S(.34,.49,abs(wFu.x-.5))*resolved;
        float occlusion=(.57*hood+.25*sideShade)*(1.-.74*uNight);
        view*=1.-occlusion;
        wLight*=(1.-.65*shut*clear)*(1.-occlusion);
        wLight*=mix(.70,1.18,w2);
        view=mix(view,vec3(.026,.032,.037),max(bar,seal*.8)*clear);
        view+=vec3(.12,.128,.125)*light*transom*clear;
        wLight*=1.-.63*max(bar,seal)*clear;
        wLight*=1.-.6*opening*clear;
        // The sides of the opening are the wall itself, in the shades of the drawn reveals (facade-relief.js), so
        // that windows do not change from black outlines to pale stone where the drawn parts take over.
        view=mix(view,wlC*face,jamb*resolved);
        float joined=0.;
        #ifndef FACADE_RELIEF
        // The joinery of facade-relief.js in short: frame and sash in metres, with the same finish and the insect
        // screen on the same side, so a window keeps its look where the drawn parts take over. Thin bars melt into their mean.
        {
          vec2 mp=abs(wqX)+abs(wqY),mb=mp/max(wfw,vec2(1e-6)),q=margin*mb,pa=max(mp,vec2(.001));
          bool sashes=wA!=0&&wA!=5&&wA!=7;
          float pick=t45Sample(wCl.x,-53,-59);
          vec3 tone=(!sashes?pick>.3:wA==2||wA==6?pick>.6:pick>.9)?vec3(.05,.053,.058)
          :sashes&&(wA==2||wA==6?pick<.25:pick<.5)?vec3(.7,.69,.66)
          :sashes&&wA!=2&&wA!=6&&pick>=.68?vec3(.105,.068,.045):vec3(.36,.37,.38);
          vec2 edge=clamp((vec2(sashes?.094:.045)-q)/pa+.5,0.,1.)*clamp(q/pa+.5,0.,1.)*min(vec2(1.),.13/pa);
          float at=wA==3?.13:wA==5?.1667:0.,off=(abs(inset.x-.5)-at)*mb.x,d=abs(off);
          float post=clamp((.028-d)/pa.x+.5,0.,1.)*min(1.,.056/pa.x);
          if(wA==1)post=max(post,clamp((.026-abs(inset.y-.64)*mb.y)/pa.y+.5,0.,1.)*min(1.,.052/pa.y));
          float solid=1.-(1.-edge.x)*(1.-edge.y)*(1.-post);
          float open=clamp(min(q.x/pa.x,q.y/pa.y)+.5,0.,1.);
          solid*=open;
          if(sashes){
            float run=wqX.x*dFdx(vMapUv.x)+wqY.x*dFdy(vMapUv.x),x=run<0.?1.-inset.x:inset.x;
            float behind=clamp((.5-at-x)*mb.x/pa.x+.5,0.,1.)*open;
            // the front sash shades the pane behind it
            view*=1.-.45*behind*(1.-S(.02,.12,(.5-at-x)*mb.x))*clear;
            float net=w2<.78?behind*clear:0.;
            view=mix(view,vec3(.075,.08,.085),.45*net);
            wLight*=1.-.6*net;
            // groove between the outer frame and the sash
            float groove=1.-S(.004,.006+pa.x,abs(min(q.x,q.y)-.042));
            tone*=1.-.55*groove*min(1.,.012/pa.x);
            tone*=mix(1.,.72,behind*(1.-edge.x)*(1.-edge.y)*S(0.,.02,-off));
          }
          view=mix(view,tone*(1.-.4*hood),solid);
          wRg=mix(wRg,.5,solid);
          joined=solid;
          wLight*=1.-solid;
        }
        #endif
        wTrim=max(max(reveal,joined),max(bar,seal*.77)*clear);
        wLight*=1.-reveal;
        wWm*=1.-.985*wTrim;
      }
      diffuseColor.rgb=view;
    }else{
      if(isR<.5&&clear>.001){
        float fx=max(wfw.x,.003),fy=max(wfw.y,.003);
        float col=edgeX-frame;
        float vert=S(-.05,.0,yd)*(1.-S(span,span+.045,yd));
        float post=1.-S(.001,.04+fx,abs(col));
        float line=1.-S(.001,.024+fy,min(abs(yd),abs(wFu.y-lintel)));
        float within=S(-.025,.012,col);
        // One profile per real opening. Below the edge the exposed metal
        // folds down, with a narrower highlight and a shaded underside.
        float apron=S(-.033-fx,-.019+fx,col);
        float ym=-yd;
        float lip=apron*(1.-S(.035,.088+fy,ym))*S(.016,.038,ym);
        float cap=apron*(1.-S(.006,.012+.5*fy,abs(ym-.012)))*min(1.,.016/fy);
        float cornerRun=1.-S(.006,.058+fx,abs(col+.009));
        // Water leaves the sill at its ends: a dark run there, of another length under every window (estimated).
        float wetEdge=S(.015,.055,ym)*(1.-S(.06,.22+.55*w2*w2,ym));
        sillProfile=vec3(cap,lip,cornerRun*wetEdge)*clear;
        wTrim=max(wTrim,cap*clear);
        float pocket=max(post*vert,line*within);
        float middle=within*step(0.,yd)*step(wFu.y,lintel);
        wTrim=max(wTrim,max(middle*.3,pocket*.5)*clear);
        float relief=1.-.37*pocket;
        wlC=mix(wlC,wlC*relief,clear);
        wlC=mix(wlC,vec3(.054,.065,.074),middle*clear*.3);
        if(wA==6||wA==5||wA==1){
          float seam=1.-S(.004,.018+fy,abs(wFu.y-.055));
          float lit=1.-S(.006,.022+fx,abs(col+.051));
          wlC*=1.+((wA==6?.21:0.)*lit-.33*seam)*clear;
        }
      }
      diffuseColor.rgb=wlC;
    }
  `);
  section(wall[5],'dayReflection','totalEmissiveRadiance+=wLight*(1.-wLod);');
  applyCurtainGlass(px,section);
}


// Keep the existing parallax room and light/duty logic. A darker insulated
// panel backs the slab. An exterior pane continues over it.
function applyCurtainGlass(px,section) {
  // Remap only the standard roughness read. Its green channel is constant.
  // Hardware derivatives filter the projected frontage. Keep the frame
  // highlights separate so a dark window never tints its metal trim.
  between(px[1], 'gSm=.36,gWm=0.;','#ifdef USE_MAP',`
    vec3 gReflect=vec3(0.),gTrim=vec3(0.);
    vec2 paneTilt=vec2(0.);
    float glassDust=0.;
    #ifdef USE_ROUGHNESSMAP
    vec2 gProbeUV=vRoughnessMapUv;
    vec4 gTint=vec4(0.);
    #define vRoughnessMapUv gProbeUV
    #endif`);
  px[1][1]=px[1][1].replace('#endif#ifdef USE_MAP','#endif\n#ifdef USE_MAP');
  between(px[1], '}else if(gs==1){','}else if(gs==2){',`
    float gy=max(gFw.y*.5,.012);
    float sill=fl==0.?.052:.18;
    sm=S(sill-gy,sill+gy,pu.y)*(1.-S(.941-gy,.941+gy,pu.y));
    sh=1.-.18*S(.82,.94,pu.y);
    spC=vec3(.039,.077,.089);
    glT=vec3(.053,.154,.156);
    skT=vec3(.31,.58,.60);
    gSr=.28;
    gSm=.24;
  `);
  // Green glass takes its cue from Donhwamun-ro 26. Dark seals and two
  // aluminium rails at the spandrel, estimated from 2020 street photos.
  // https://commons.wikimedia.org/?curid=93069238
  // https://commons.wikimedia.org/?curid=93069252
  // Projected line coverage is the intersection of two intervals divided
  // by pixel width. At grazing angles the storeys still resolve after the
  // vertical seals fade. Keep the two axes independent and occlude lit rooms.
  between(px[1], '}gPm=mix(mm*sm,.68,gLod)*gWm;', '}}}\n#endif',`
    float light=fract(float(t45Cell(vMapUv).x)*.7+fl*.618);
    vec3 gSk=mix(skT,mix(vec3(dot(uSkyTint,vec3(.3,.59,.11))),uSkyTint,.52),.46)*skB;
    vec3 pane=mix(glT,gSk*(.62+.56*S(-.16,.4,-gEye.y)),clamp(.22+gFr*.76,0.,.94))*sh;
    vec3 steel=spC*(.92+.12*light);
    // The pressure bow displaces only the reflection. The mullions,
    // blinds and interiors stay aligned with the original storey grid.
    vec2 bay=floor(gUV);
    float variation=pxH(bay+vec2(13.4,5.1));
    vec2 bow=pu-.5;
    paneTilt=bow*(.003+.011*dot(bow,bow))*(.62+variation)*(1.-gLod);
    pane*=mix(vec3(.86,.89,.96),vec3(1.07,1.058,1.03),variation);
    if(uTrace>1.5){
      float floorTone=pxH(vec2(bay.y,17.));
      float grey=dot(pane,vec3(.25,.6,.15));
      float elevation=pxH(vec2(floor(vPxW.y/3.8),floor(vPxW.x*.016)+floor(vPxW.z*.016)));
      pane=mix(pane,vec3(grey),.26+.16*floorTone);
      pane*=mix(vec3(.86,.93,.97),vec3(1.1,1.045,.94),elevation);
      vec2 strip=min(pu,1.-pu);
      float gasket=1.-S(.006,.02+gFw.x,strip.x);
      float headShadow=S(.82,.99,pu.y);
      float shade=(1.-gLod)*(1.-S(.04,.16,max(gFw.x,gFw.y)));
      pane*=1.-shade*(.29*headShadow+.46*gasket);
    }
    #ifdef USE_ROUGHNESSMAP
    gProbeUV=glassUV(gEye,gN,vPxW,pu,fl)+paneTilt*vec2(.31,.60);
    gTint=vec4(skT,gFr);
    gReflect=vec3(1.);
    #else
    gReflect=skyGlass(gEye,gN,vPxW,skT,gFr,aa,fl+pu.y);
    #endif
    gReflect*=(.8+.25*light)*(1.-gLod);
    if(gs==1){
      vec3 pitch=max(gFw.xyy,vec3(.002));
      vec3 width=vec3(.09,.022,.022);
      vec3 dist=abs(pu.xyy-(fl==0.?vec3(0.,.035,.775):vec3(0.,.055,.195)));
      vec3 cover=max(vec3(0.),min(min(width,pitch),.5*(width+pitch)-min(dist,1.-dist)))/pitch;
      vec2 detail=1.-S(vec2(.18,.09),vec2(.46,.27),gFw);
      float joint=cover.x*detail.x;
      float rails=(cover.y+cover.z)*detail.y;
      float open=(1.-joint)*(1.-rails);
      gPm*=open;
      diffuseColor.rgb=mix(steel,pane,gPm)*(1.-.60*joint)+vec3(.26,.266,.252)*rails;
      gReflect*=1.27*mix(.74,1.,gPm)*mix(.14,1.,open);
      gTrim=vec3(.078,.083,.084)*rails*(1.-.96*uNight);
    }else{
      float top=1.-S(.0,.058,abs(pu.y-.965));
      float frame=1.-S(.002,.017+gFw.y*.5,abs(pu.y-.27));
      float mullion=1.-S(.001,.021+gFw.x*.5,min(pu.x,1.-pu.x));
      float fine=1.-S(.05,.18,max(gFw.x,gFw.y));
      float bar=frame*fine*min(1.,.02/max(.001,gFw.y));
      float seal=max(mullion*min(1.,.052/max(.001,gFw.x)),top)*fine;
      gPm*=1.-.9*bar;
      steel=mix(steel,vec3(.056,.065,.067),bar*.74);
      float edge=1.-S(.001,.022+gFw.y*.5,abs(pu.y-.285));
      diffuseColor.rgb=mix(steel,pane,gPm)*(1.-.4*seal)+vec3(.106,.11,.114)*(edge*.8+top*.37)*fine;
      gReflect*=mix(.15,1.,gPm)*(1.-.75*max(seal,bar));
    }
    // Brushed metal cap, gasket and contact shade on the existing grid.
    // Work from the bay rather than a new world grid to avoid double frames.
    float closeUp=1.-S(.022,.093,max(gFw.x,gFw.y));
    if(closeUp>.001){
      if(uTrace>1.5){
        // Narrow deposits collect under the top seal and above the sill.
        float run=pxH(vec2(floor(pu.x*28.),variation));
        float film=S(.60,.94,run)*(1.-S(.18,.8,1.-pu.y))*(1.-S(.009,.035,gFw.x));
        glassDust=(.22*film+.51*(1.-S(.0,.086,abs(pu.y-.28)))+.18*(1.-pu.y))*gPm*closeUp;
        paneTilt+=vec2(pu.x-.5,.5-pu.y)*(.018*variation*closeUp);
      }
      float edgeX=pu.x<.5?pu.x:pu.x-1.;
      float post=gs==1?.045:gs==2?.028:gs==4?.024:.058;
      float border=abs(edgeX)-post;
      float px=max(.002,gFw.x*.48);
      float rubber=1.-S(.005,.011+px,abs(border));
      float bevel=1.-S(.003,.011+px,abs(edgeX+post-.014));
      float shadow=(1.-S(.012,.066,border))*S(-.003,.012,border);
      float rail=1.-S(.001,.016+gFw.y*.42,abs(pu.y-.949));
      float lip=max(rubber*min(1.,.012/px),rail);
      float visible=max(lip,bevel*min(1.,.01/px))*closeUp;
      float block=(.5*shadow+.62*lip)*closeUp;
      diffuseColor.rgb*=1.-block;
      diffuseColor.rgb+=vec3(.205,.217,.22)*bevel*closeUp*min(1.,.01/px);
      gPm*=1.-.95*visible;
      // Reveal the aluminium return on the side facing the camera.
      float facing=dot(gEye.xz,vec2(gN.z,-gN.x));
      float returnWidth=.012+.037*abs(facing);
      float side=S(.0,.01,border)*(1.-S(returnWidth,returnWidth+px,border));
      side*=closeUp*S(-.13,.09,sign(edgeX)*facing);
      float seat=1.-S(.012,.09,1.-pu.y);
      float recess=closeUp*seat*(1.-rail);
      // Partly drawn roller shades one layer behind the exposed glass.
      // Mask off the opaque slab, top rail and the night room schedule.
      float blindEnd=.17+.65*fract(variation*5.19);
      // Back wall sits behind the mullions. A shared floor shade keeps
      // adjacent bays related while vertical partitions move with parallax.
      float facingRoom=max(.32,dot(gN,gEye));
      float sideRay=dot(gEye.xz,vec2(gN.z,-gN.x))/facingRoom;
      float backX=pu.x-.38*sideRay;
      float recessLight=S(.03,.23,min(backX,1.-backX));
      float room=closeUp*gPm*(1.-gFr)*(1.-uNight);
      if(uTrace>1.5 && room>.01){
        // Adjacent half-bays share the same office behind their mullion.
        vec2 coord=gUV*vec2(.5,1.);
        vec2 slope=vec2(sideRay,gEye.y/facingRoom);
        float seed=pxH(floor(coord)+vec2(9.71,7.5));
        vec3 interior=officeInterior(fract(coord),slope,seed,max(px,gFw.y));
        diffuseColor.rgb*=mix(vec3(1.),interior,.75*room);
      }else{
        diffuseColor.rgb*=1.-room*(1.-recessLight)*.31;
      }
      float screenY=pu.y-.097*gEye.y/max(.32,dot(gN,gEye));
      float cover=S(blindEnd-gFw.y,blindEnd+gFw.y+.004,screenY);
      float curtain=step(.62,variation)*step(.5,abs(fl))*gPm*(1.-uNight)*closeUp*(1.-gFr);
      float weighted=curtain*cover;
      float hem=1.-S(.004,.014+gFw.y,abs(screenY-blindEnd));
      vec3 fabric=mix(vec3(.15,.166,.165),vec3(.27,.244,.202),light);
      diffuseColor.rgb=mix(diffuseColor.rgb,fabric*(1.-.58*hem),weighted*.61);
      gReflect*=1.-weighted*.31;
      diffuseColor.rgb*=1.-.46*recess;
      diffuseColor.rgb=mix(diffuseColor.rgb,steel*.43,side);
      gReflect*=1.-block;
      gReflect*=1.-max(.8*side,.52*recess);
    }
  `);
  section(px[2], 'sharedGlass', `
    #ifdef USE_ROUGHNESSMAP
    #undef vRoughnessMapUv
    gReflect*=skyGlass(texelRoughness.rb,gTint.rgb,gTint.a);
    #endif
    vec3 paneN=normalize(vPxN);
    paneN=normalize(paneN+vec3(paneN.z*paneTilt.x,paneTilt.y,-paneN.x*paneTilt.x));
    gReflect=streetReflection(uBlock,gReflect,vPxW,paneN,gWm*gPm*(1.-gLod));
    roughnessFactor+=.14*glassDust;
    if(uTrace>1.5){
      float lum=dot(gReflect,vec3(.21,.72,.07));
      gReflect=mix(gReflect,vec3(lum),.22*(1.-uNight)*gPm);
    }
    gReflect*=1.-.47*glassDust;
    gReflect+=gTrim;`);
  between(px[4], 'vec2 pBlk=floor(vPxW.xz*.04);', 'float cLt=r11Lit',`
    int pSd=tgd?wCl.x:int(pBlk.x)*37+int(pBlk.y)*97,pBay=int(floor(vMapUv.x*uRS.x));
  `);
  between(px[4], 'float dz=clamp(hp.z/uRD,0.,1.);','vec3 rc;',`
    float h1=t45Sample(pSd,pBay,pRow+203),h2=t45Sample(pSd,pBay,pRow-83),h3=t45Sample(pSd,pBay,pRow+97),cl=0.;
  `);
  // Use the hit on the existing interior box for a recessed entrance.
  // Keep the original window schedule. A dim edge light makes the sill
  // readable after closing, without turning every office light back on.
  between(px[4], 'ib=step(1.-bd,lu.y);','if(ib>.5)rc=',`
    if(tgd&&pRow==0&&d2<19600.){
      float face=1.-S(.01,.06,1.-dz);
      float u=mix(dz,hp.x,face);
      float stone=.62+.23*h1;
      float cut=1.-S(.003,.016,abs(fract(u*4.)-.5));
      float slot=1.-S(.016,.044,abs(hp.y-.875));
      float base=1.-S(.22,.235,hp.y);
      float inner=S(.11,.16,u)*(1.-S(.84,.89,u));
      float panel=(1.-S(.25,.28,abs(hp.y-.5)))*face*inner;
      float wall=S(.005,.055,hp.y)*(1.-S(.94,.99,hp.y));
      vec3 block=mix(vec3(.33,.28,.23),vec3(.49,.51,.5),h2);
      block*=stone*(1.-.81*panel-.11*cut-.38*base);
      rc=mix(rc,block,wall);
      float wash=1.-S(.02,.4,abs(hp.y-.875));
      float reveal=(.43*slot+.07*wash)*(1.-cut*.33)+.044*base*inner;
      vec3 warm=mix(vec3(1.,.65,.38),vec3(1.,.89,.72),h1);
      gReflect+=warm*(reveal*wall+cl*.17+(.24-.14*nP)*rc.r)*pm*(1.2-.2*nP)*(1.-S(6400.,19600.,d2));
      // Lobbies stay lit after dark, warmer and stronger than the rooms above them (level by eye).
      float dusk=S(.5,.95,uNight);
      cLt=max(cLt,dusk);
      lt=mix(lt,warm*.85,dusk);
      ib=0.;
    }
  `);
  between(px[4], '}else{float rv=.56+.62*','totalEmissiveRadiance=lt*cLt*rv', 't45Sample(pSd,pBay,pRow+203);');
  section(px[4],'dayReflection','totalEmissiveRadiance+=gReflect;');
}

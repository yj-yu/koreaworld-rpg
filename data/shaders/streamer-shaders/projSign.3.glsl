vec3 psEm=vec3(0.);float psNf=0.;
#ifdef USE_LIGHTMAP
psNf=clamp((lightMapIntensity-.06)*.22,0.,1.);
#endif
{
  float pr=step(.5,vPk.z)*step(vPk.z,1.05)*step(vPk.x,1.05),hz=step(vPk.z,.5);
  float brk=step(vPs.x,.355)*step(abs(vPs.z),.03)*(step(vPs.y,.075)+step(.925,vPs.y));
  if(max(pr,hz)>.5&&brk<.5){
    float hP=fract(vPh*7.13),hA=fract(vPh*19.31),hB=fract(vPh*31.73),hS=fract(vPh*47.17),ltP=step(.88,hP);
    vec3 bc=(hP<.18?vec3(.042,.048,.058):hP<.33?vec3(.095,.058,.036):hP<.48?vec3(.032,.058,.102):hP<.61?vec3(.034,.082,.060):hP<.72?vec3(.125,.048,.040):hP<.81?vec3(.068,.080,.060):hP<.88?vec3(.115,.090,.064):vec3(.42,.39,.34))*(.9+.18*fract(vPh*13.9));
    vec3 accC=hA<.3?vec3(.7,.48,.18):hA<.56?vec3(.26,.46,.68):hA<.78?vec3(.1,.52,.34):vec3(.62,.28,.18);
    if(abs(vPs.z)<.12){
      diffuseColor.rgb=mix(vec3(.11,.12,.14),bc*.75,.28)*(.86+.24*vPs.y);
    }else{
      float fz=vPs.z<0.?-1.:1.,sW=vPk.x*.6,sH=vPk.y,rx=(vPs.x-.15)/.6,px=(fz>0.?rx:1.-rx)*sW,py=vPs.y*sH,fw=max(fwidth(px),fwidth(py)),r=.032;
      float dE=pN(pN(px,sW-px),pN(py,sH-py)),pan=pS(r-fw,r+fw,dE);
      vec3 panC=bc*(1.-.2*pS(sH-.12,sH-r,py))*(.88+.12*pS(r,r+.045,dE))*(1.+sin(py*95.)*.036*(1.-pS(.25,.95,fwidth(py)*95.))*(1.-ltP));
      vec3 fc=mix(mix(vec3(.12,.13,.15),vec3(.045,.05,.058),ltP)*(.88+.22*vPs.y),panC,pan);
      int wi=(pr>.5&&sH<1.95)?24+int(floor(fract(vPh*23.1)*8.)):int(floor(fract(vPh*23.1)*32.));
      float sn=wi<24?4.:3.,isMed=wi<6||(wi>=24&&wi<26)?1.:0.,hasB=step(.54,hB)*step(pr>.5?2.1:2.4,pr>.5?sH:sW),ch,st,bSp,acc=0.,bH=fract(hB*5.7);
      pV og,sv,bo;
      if(pr>.5){
        ch=pN(.34,(sH-.24)/(sn*1.18+hasB*1.24));st=ch*1.18;bSp=ch*1.24;
        float x0=.5*(sW-ch),y0=.5*(sH+sn*st-.18*ch+hasB*bSp);
        bo=pV(x0,y0-ch);og=pV(x0,y0-hasB*bSp-ch);sv=pV(0.,-st);
        acc=max(hasB,step(.45,hA))*pan*pS(-fw,fw,pN(px-.09,sW-.09-px))*pS(-fw,fw,.012-abs(py-(hasB>.5?y0-bSp+.08*ch:.095)));
      }else{
        float pw=max(.6,sW-.14),mw=pw*.74;
        ch=clamp(sH*.44,.36,.56);st=ch*1.18;bSp=ch*1.22;
        float tw=sn*st-.18*ch+hasB*bSp;if(tw>mw){float k=mw/tw;ch*=k;st*=k;bSp*=k;tw=mw;}
        float hasA=step(.42,hA),x0=hS<.72?.5*(sW-tw):.08+max(.12,pw*.06),y0=.5*(sH-ch)+hasA*.045;
        bo=pV(x0,y0);og=pV(x0+hasB*bSp,y0);sv=pV(st,0.);
        acc=hasA*pan*pS(-fw,fw,pN(px-.14,sW-.14-px))*pS(-fw,fw,.013-abs(py-max(.09,y0-.11)));
      }
      fc=mix(fc,accC*(.78+.22*vPs.y),acc*.85);
      float farF=1.-pS(.18,.55,fw/max(ch,.05)),aa=clamp(fw/max(ch,.05)*.75,.008,.16),d0=9.,dS=9.,dD=9.,isB=0.;
      vec3 vn=normalize(vPv);pV po=clamp(pV(-vn.x*fz,-vn.y)/max(vn.z*fz,.38),pV(-1.4),pV(1.4))*.028;
      for(int i=0;i<4;i++){
        pV q=pV(px,py)+(i==0?pV(0.):i==1?po*.5:i==2?po:pV(-.022,.028));
        int ci=int(clamp(floor((pr>.5?og.y+ch-q.y:q.x-og.x)/st+.09),0.,sn-1.));
        pV lp=(q-(og+sv*float(ci)))/ch;
        float dT=lp.x>-.45&&lp.x<1.45&&lp.y>-.45&&lp.y<1.45?pG(lp,(PW[wi*2+(ci>>1)]>>((ci&1)*12))&4095):9.,dB=9.;
        if(hasB>.5){\
pV bp=(q-bo)/ch;\
if(bp.x>-.45&&bp.x<1.45&&bp.y>-.45&&bp.y<1.45)dB=isMed>.5?pN(pL(bp,pV(.5,.18),pV(.5,.82)),pL(bp,pV(.18,.5),pV(.82,.5))):bH<.55?pN(pR(bp,pV(.5),.34),length(bp-pV(.5))-.07):abs(abs(bp.x-.5)+abs(bp.y-.5)-.35)*.707-.042;\
}
        float d=pN(dT,dB);
        if(i==0){d0=d;isB=step(dB,dT-.001);}else if(i<3)dS=pN(dS,d);else dD=d;
      }
      float g=(1.-pS(-aa,aa,d0))*pan*farF,ge=(1.-pS(-aa,aa,dS))*(1.-g)*pan*farF,gd=(1.-pS(-.02-aa,.045+aa,dD))*(1.-max(g,ge))*pan*farF,hl=exp(-max(d0,0.)*12.5)*(1.-g*.65)*pan*farF;
      float hSty=(1.-ltP)*step(.74,fract(vPh*11.3));
      vec3 ltC=ltP>.5?(hA<.35?vec3(.028,.088,.06):vec3(.032,.036,.042)):(hSty>.5?vec3(.84,.74,.5):(hS>.68?vec3(.95,.88,.7):vec3(.9,.9,.88)));
      vec3 faceC=mix(ltC,isMed>.5?vec3(.12,.68,.44):mix(ltC,accC*1.35,.55),isB);
      fc=mix(mix(fc*(1.-gd*.48*(1.-psNf*.65)),ltP>.5?vec3(.02):mix(vec3(.36,.39,.44),vec3(.44,.36,.24),hSty),ge),faceC+.06*vPs.y*(1.-psNf*.7),g);
      diffuseColor.rgb=fc;
      vec3 ledC=mix(ltC*1.12,isMed>.5?vec3(.18,.95,.62):mix(vec3(1.,.92,.76),accC*1.5,.6),isB),hlC=hSty>.5?vec3(1.,.78,.42):mix(vec3(.88,.93,1.),vec3(1.,.86,.62),step(.5,hS));
      psEm=mix(panC*.045*pan+hl*hlC*mix(.22,.42,hSty)+g*ledC*mix(1.05,.62,hSty)+acc*accC*.36,panC*(.34+.18*vPs.y)*pan*(1.-g*.88)+hl*vec3(1.,.86,.6)*.18+acc*accC*.25,ltP)*mix(.14,1.,step(.08,fract(vPh*59.3)));
    }
  }
}

// The face adjustments a person saves for a citizen, applied to the realistic
// face. Every control moves the same measured features that the browser's
// faces are made of (public/people/faces.js), so an edited citizen stays one
// of the same people. Ground contact, eye level, reach, age and identity never
// change. How far one full step goes is an estimate, judged by eye.
export const features=Object.freeze([
  ['jaw','턱 너비','Jaw width'],['chin','턱 길이','Chin length'],['malar','광대','Cheekbones'],
  ['fullness','볼살','Cheek fullness'],['jawAngle','턱선 각도','Jaw angle'],['chinDepth','턱끝 돌출','Chin profile'],
  ['brow','눈썹 높이','Brow height'],['arch','눈썹 곡선','Brow arch'],['browWeight','눈썹 두께','Brow thickness'],
  ['gap','눈 사이','Eye spacing'],['eye','눈 크기','Eye size'],['tilt','눈꼬리','Eye tilt'],
  ['fold','눈꺼풀','Lid crease'],['underEye','눈 밑 볼륨','Lower lid'],['iris','홍채 크기','Iris size'],
  ['irisShade','홍채 색조','Iris tone'],
  ['bridge','콧대','Nose bridge'],['tip','코끝','Nose tip'],['alar','콧볼','Nose width'],
  ['noseLength','코 길이','Nose length'],['noseAngle','코끝 각도','Tip angle'],
  ['mouth','입 너비','Mouth width'],['lip','입술 두께','Lip fullness'],['smile','입꼬리','Mouth corners'],
  ['lipRatio','윗입술과 아랫입술','Lip balance'],['cupid','입술 산','Cupid’s bow'],
  ['flush','생기','Blush'],['tint','입술색','Lip colour'],['liner','눈매','Eyeliner'],
  ['freckles','주근깨','Freckles'],['warmth','피부 색조','Undertone'],['contour','음영','Contour']
]);
export function checkSculpt(values) {
  if (!values || typeof values!=='object' || Array.isArray(values)) throw Error('Expected face adjustments');
  for(const [key,v] of Object.entries(values))
    if (!features.some(f=>f[0]===key) || !Number.isFinite(v) || v< -1 || v>1) throw Error('Invalid face adjustment '+key);
  return values;
}

// One full step of a control in the features of the face packs.
export const shapes=Object.freeze({
  jaw:{jawWidth:.6,jawDrop:.15},chin:{chinHeight:.6},malar:{cheekBone:.6},fullness:{cheekFull:.6,faceFull:.2},
  jawAngle:{jawDrop:.5},chinDepth:{chinForward:.6},brow:{browHeight:.7},arch:{browTilt:.4},
  gap:{eyeApart:.6},eye:{eyeSize:.5,eyeOpen:.3},tilt:{eyeTilt:.6,eyeSlant:.3},underEye:{eyeBag:.6},
  bridge:{noseBridge:.6},tip:{noseOut:.5,noseVolume:.25},alar:{noseWidth:.6,nostrils:.3},
  noseLength:{noseLength:.6},noseAngle:{noseTip:.6},mouth:{mouthWidth:.6},lip:{lipUpper:.5,lipLower:.5},
  smile:{mouthTilt:.5},lipRatio:{lipUpper:.35,lipLower:-.35},cupid:{cupid:.6},contour:{temple:-.25,cheekBone:.2}
});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);

// look: what lookFrom() of public/people/wardrobe.js returns. The given look
// stays as it was. Colours in it are linear light.
export function applySculpt(look,values={}) {
  checkSculpt(values);
  const s=key=>values[key]??0,face={...look.face},out={...look,face};
  for (const [key,move] of Object.entries(shapes)) if (s(key))
    for (const [name,k] of Object.entries(move)) face[name]=clamp((face[name]??0)+k*s(key),-.95,.95);
  if (s('smile')>0) out.mood={...look.mood,smile:clamp((look.mood?.smile??0)+.3*s('smile'),0,1)};
  if (s('arch') || s('browWeight')) out.brows={...look.brows,up:clamp((look.brows?.up??0)+.3*s('arch'),-1,1),
    density:clamp((look.brows?.density??.9)+.3*s('browWeight'),.35,1.4)};
  if (s('fold')) out.crease=clamp((look.crease??.5)+.45*s('fold'),0,1);
  if (s('iris')) out.irisSize=clamp((look.irisSize??0)+.6*s('iris'),-1,1);
  if (s('irisShade') && look.iris) out.iris=mix(look.iris,s('irisShade')<0?[.036,.091,.102]:[.323,.171,.051],.6*Math.abs(s('irisShade')));
  if (s('flush') || s('freckles')) out.cheek={...look.cheek,blush:clamp((look.cheek?.blush??0)+.5*s('flush'),0,2),
    freckles:clamp((look.cheek?.freckles??0)+.9*s('freckles'),0,1)};
  if (s('tint')) out.lips=mix(look.lips??[1,1,1],s('tint')>0?[1.03,.48,.50]:[1,1,1],.8*Math.abs(s('tint')));
  if (s('liner')) {
    out.makeup=clamp((look.makeup??0)+.4*s('liner'),0,1.2);
    out.lashes=clamp((look.lashes??1)+.35*s('liner'),.5,1.9);
  }
  if (s('warmth') && look.skin) out.skin=look.skin.map((v,i)=>v*(1+(s('warmth')>0?[.03,.0,-.13]:[.02,-.05,.05])[i]*Math.abs(s('warmth'))));
  return out;
}

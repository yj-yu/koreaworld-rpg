// Generic yard figures. The short sleeves, navy pinafore, dark
// shorts and red neckerchiefs follow the school photographs.
const white=0xf7f4e9,fold=0xe2e6ec,blue=0x263955,navy=0x1c2a44;
const red=0xea3930,lip=0xb4242c,sole=0xe4d5bc,hair=0x241d22;

function uniform(k,i){
  const skirt=i===1;
  k.barrel(0,0,[[-.074,.106,navy],[.052,.122,blue],[.08,.127,fold],
    [.213,.125,white],[.328,.164,fold],[.367,.101,white],[.389,.074]],10);
  for(const s of [-1,1]){
    k.face([0,.29,.134],[.084*s,.25,.129],[.111*s,.36,.063],[.055*s,.371,.067],white);
    k.face([0,.246,.152],[.028*s,.254,.148],[.093*s,.358,.104],[.072*s,.374,.084],red);
    k.face([0,.241,.146],[.009*s,.155+.026*s,.154],[.044*s,.178+.028*s,.148],
      [.017*s,.25,.141],s<0?red:lip);
    k.face([0,.223,-.137],[.109*s,.331,-.114],[.064*s,.383,-.08],
      [0,.386,-.087],s<0?lip:red);
    if(skirt){
      k.face([.079*s,.061,.111],[.109*s,.063,.077],[.131*s,.339,.089],[.102*s,.347,.119],blue);
      k.face([.076*s,.065,-.11],[.109*s,.063,-.078],[.127*s,.338,-.09],[.106*s,.351,-.12],blue);
    }
  }
  k.box(0,.244,.152,.05,.047,.033,red);
  if(skirt){
    for(let i=0;i<22;i++){
      const pt=(j,top)=>{
        const a=j*Math.PI/11;
        const r=top?.128:j%2?.219:.194;
        return [r*Math.cos(a),top?.081:-.206,r*Math.sin(a)*.818];
      };
      k.face(pt(i,false),pt(i+1,false),pt(i+1,true),pt(i,true),i%2?blue:navy,null,.84);
    }
  }else{
    k.barrel(0,0,[[.053,.127,0x3e3432],[.084,.129]],10);
    k.box(0,.067,.124,.047,.032,.019,0x9f8860);
  }
}

function face(k,i,skin){
  k.barrel(0,0,[[-.078,.047,skin],[.034,.054,skin],[.052,.082,skin],
    [.127,.107,skin],[.194,.103,hair],[.233,.081,hair],[.253,.044]],10);
  for(const s of [-1,1]){
    k.box(.039*s,.122,.097,.014,.016,.009,hair);
    k.box(.039*s,.145,.091,.032,.008,.009,hair);
    k.box(.096*s,.112,.008,.029,.046,.034,skin);
    k.box(.084*s,.163,-.009,.042,.07,.102,hair);
    if(i){
      k.barrel(.099*s,-.074,[[-.049,.026,hair],[.063,.052,hair],[.117,.048,red],
        [.14,.043,hair],[.168,.025]],7);
      k.box(.129*s,.129,-.077,.051,.043,.029,red);
    }
  }
  k.box(0,.082,.097,.023,.007,.003,0xb66a58);
  k.box(0,.123,-.066,.156,.143,.09,hair);
  k.box(-.026,.177,.074,.104,.043,.048,hair);
}

export function* pupil(k,add,i){
  const name=part=>add(i+part),skin=i?0xebb790:0xdfa47b;
  name('coat');
  uniform(k,i);
  k.barrel(0,0,[[.364,.056,skin],[.429,.049]],8);
  name('face');face(k,i,skin);
  yield;
  for(const s of [-1,1]){
    name('arm'+s);
    k.barrel(0,0,[[-.247,.042,skin],[-.148,.047,fold],[-.125,.072,white],
      [.015,.074,fold],[.042,.039]],7);
    name('fore'+s);
    k.barrel(0,0,[[-.207,.032,skin],[-.059,.045,skin],[.022,.04]],7);
    name('hand'+s);
    k.barrel(0,0,[[-.042,.029,skin],[-.013,.048,skin],[.021,.045,skin],[.039,.026]],7);
    name('thigh'+s);
    k.barrel(0,0,[[-.346,.051,skin],[-.217,.062,blue],[-.201,.085,blue],[.009,.082]],7);
    name('knee'+s);
    k.barrel(0,0,[[-.315,.038,white],[-.187,.052,blue],[-.172,.052,white],
      [-.15,.052,skin],[-.077,.055,skin],[.019,.044]],7);
    name('shoe'+s);
    k.box(0,.018,.041,.104,.036,.191,sole);
    k.box(0,.062,.021,.106,.076,.16,navy);
    k.box(0,.043,.107,.1,.045,.068,blue);
    k.box(0,.098,.062,.086,.019,.046,white);
  }
  yield;
}

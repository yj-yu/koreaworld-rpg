import {rings,arm} from './north-arm-poses.js';
import {frame,portrait} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';

const apron=0xb62629,cloth=0xf8f4ec,blue=0x3e5665,ink=0x2b2828;
const skin=0xe3a682,side=[-1,1];
function cap(k,winter){
  if(winter){
    rings(k,[[0,.05,-.019,.118,.139],[0,.081,-.019,.122,.147,0x81706b],
      [0,.136,-.026,.115,.119,0x574b48],[0,.187,-.037,.063,.072,0x695953]],12);
    return;
  }
  rings(k,[[0,.061,-.009,.113,.126],[0,.089,-.009,.116,.131,apron],
    [0,.157,-.018,.126,.147,cloth],[0,.176,-.02,.107,.127,apron],
    [0,.185,-.02,.104,.124,cloth]],14);
  k.face([-.122,.082,.069],[-.079,.049,.185],[.079,.049,.185],[.122,.082,.069],apron);
}

function trousers(k,s,c){
  const x=.104*s;
  rings(k,[[x,.062,.01,.078,.078],[x,.184,.011,.071,.081,c],
    [x,.473,.012,.079,.092,c],[.094*s,.876,-.017,.102,.119,c]],7);
  rings(k,[[x,0,.066,.071,.139],[x,.038,.071,.073,.139,ink],
    [x,.082,.053,.07,.124,0x3d3836],[x,.122,.008,.061,.068,ink]],9);
}

export function vendor(k,winter){
  const shirt=winter?blue:cloth;
  for(const s of side)trousers(k,s,0x373342);
  rings(k,[[0,.794,0,.179,.133],[0,.921,0,.171,.127,shirt],
    [0,1.039,0,.144,.107,shirt],[0,1.171,.029,.184,.141,shirt],
    [0,1.292,.039,.194,.144,shirt],[0,1.343,.053,.085,.096,cloth],
    [0,1.413,.061,.067,.068,skin]],10);
  k.face([-.187,.73,.151],[.187,.73,.151],[.158,1.047,.141],[-.158,1.047,.141],apron);
  k.face([-.158,1.041,.144],[.158,1.041,.144],[.131,1.269,.194],[-.131,1.269,.194],apron);
  for(const s of side){
    rod(k,[s*.111,1.249,.177],[s*.122,1.346,.046],.019,apron);
    const x=.184*s;
    arm(k,[x,1.286,.042],[.142*s,.971,.548],s,shirt,skin);
  }
  k.box(.068,1.193,.203,.071,.031,.007,0xf4e1c4);
  const head=frame(k,[0,1.487,.079],3,-.12);
  portrait(head,skin,0);cap(head,winter);
}

export function customer(k,cold){
  const wool=cold?0x535764:0x8aa2b4,waist=cold?.93:.598;
  for(const s of side){
    if(cold)trousers(k,s,0x3c414c);
    else{
      const x=.106*s;
      rings(k,[[x,.077,.344,.063,.067],[x,.339,.354,.071,.075,0x243141],
        [x,.489,.362,.081,.091,0x293642]],8);
      rod(k,[x,.479,.373],[x,.56,-.032],.097,0x293642);
      rings(k,[[x,0,.422,.064,.134],[x,.053,.417,.069,.136,ink],
        [x,.111,.37,.066,.084,0x464039]],8);
    }
  }
  const upper=frame(k,[0,waist,0]);
  rings(upper,[[0,-.103,0,.194,.112],[0,.099,0,.176,.129,wool],
    [0,.219,.023,.167,.113,wool],[0,.389,.039,.208,.13,wool],
    [0,.453,.056,.197,.123,wool],[0,.523,.062,.068,.081,skin]],10);
  const head=frame(upper,[0,.581,.093],cold?8:18,cold?-.052:-.189);
  portrait(head,0xd69b73,cold?2:1);
  if(cold){
    cap(head,true);
    rings(upper,[[0,.41,.079,.125,.128],[0,.476,.078,.128,.134,0x96453b],
      [0,.498,.079,.109,.12,0xb6604e]],9);
  }
  for(const s of side){
    const target=cold?[s*.134,1.126,.456]:[s*.154,s>0?.967:.863,.544];
    arm(k,[s*.18,waist+.419,.058],target,s,wool,cold?0x372f39:skin);
  }
  if(!cold)rod(k,[.156,.972,.56],[.053,.89,.618],.009,0xdaceb7);
}

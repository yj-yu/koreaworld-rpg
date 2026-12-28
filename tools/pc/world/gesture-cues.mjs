// The native gesture indices and durations follow the authored recipes.
import { GESTURES } from '../../../public/people/gestures.js';

export const actions=['talk_hand','talk_both','wave_small','wave','point','give','take',
  'think','laugh','surprise','v_sign','hips','cheer','high_five','reach','beckon',
  'thumb_up','shrug','big_heart','smile_hair','hug','tears',
  'phone','photo','selfie','text','call','touch','pick_up','bow','bow_deep','lean_knees',
  'watch','stretch','flyer'];
// A flyer stays in the same grip between offers. Its parameter blends
// the source cup and give gestures instead of restarting an arm clip.
export const cues=Object.fromEntries(actions.map((name,i)=>[name,[i+1,name==='flyer'?0:GESTURES[name].seconds]]));

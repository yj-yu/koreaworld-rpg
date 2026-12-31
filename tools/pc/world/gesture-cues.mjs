// The native gesture indices and durations follow the authored recipes.
import { GESTURES } from '../../../public/people/gestures.js';

export const actions=['talk_hand','talk_both','wave_small','wave','point','give','take',
  'think','laugh','surprise','v_sign','hips','cheer','high_five','reach','beckon',
  'thumb_up','shrug','big_heart','smile_hair','hug','tears',
  'phone','photo','selfie','text','call','touch','pick_up','bow','bow_deep','lean_knees',
  'watch','stretch','flyer','snack','map_point','reassure','umbrella'];
// Keep the paper in one grip. The offer parameter moves that same
// arm out towards the passer and back between offers.
export const cues=Object.fromEntries(actions.map((name,i)=>[name,[i+1,name==='flyer'?0:GESTURES[name].seconds]]));

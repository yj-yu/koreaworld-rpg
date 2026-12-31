// The native gesture indices and durations follow the authored recipes.
import { GESTURES } from '../../../public/people/gestures.js';
import '../../../public/people/contact-moves.js';

export const actions=['talk_hand','talk_both','wave_small','wave','point','give','take',
  'think','laugh','surprise','v_sign','hips','cheer','high_five','reach','beckon',
  'thumb_up','shrug','big_heart','smile_hair','hug','tears',
  'phone','photo','selfie','text','call','touch','pick_up','bow','bow_deep','lean_knees',
  'watch','stretch','flyer','snack','map_point','reassure','umbrella',
  'knocked_down','on_stretcher','by_fallen','cover_head','calm_down','tumble','bumped'];
// Keep the paper in one grip. The offer parameter moves that same
// arm out towards the passer and back between offers.
// The last value bounds the local pose clock. Street helpers wait
// up to 90 s and peacemakers 40 s, with time to lower their arms.
const clocks={knocked_down:2,by_fallen:91,calm_down:41,tumble:9,bumped:1.4};
export const cues=Object.fromEntries(actions.map((name,i)=>
  [name,[i+1,name==='flyer'?0:GESTURES[name].seconds,clocks[name]??6]]));

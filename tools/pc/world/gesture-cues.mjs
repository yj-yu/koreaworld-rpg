// The native gesture indices and durations follow the authored recipes.
import { GESTURES } from '../../../public/people/gestures.js';

export const actions=['talk_hand','talk_both','wave_small','wave','point','give','take',
  'think','laugh','surprise','v_sign','hips','cheer','high_five','reach','beckon',
  'thumb_up','shrug','big_heart','smile_hair','hug','tears'];
export const cues=Object.fromEntries(actions.map((name,i)=>[name,[i+1,GESTURES[name].seconds]]));

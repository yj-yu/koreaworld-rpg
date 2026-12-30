// The body all figures share: where its joints are when it stands upright with hanging arms, and the numbers of its parts. Metres at size 1, feet at y = 0,
// +z ahead, +x to the left of the person. ESTIMATED: a body of 1.62 m, seven and a half heads tall; tasks.js scales it from 1.22 m (a child) to 1.72 m.
export const TALL = 1.62;
export const HIP = .82;
export const KNEE = .44;
export const ANKLE = .08;
export const HIP_X = .085; // of the hip joints from the middle
export const BACK = 1.08; // where an old back is round
export const NECK = 1.37;
export const SHOULDER = 1.3;
export const SHOULDER_X = .175;
export const ELBOW = 1.03;
export const HAND = .75; // middle of the palm

/** Parts a corner can belong to. SIDES of one kind follow each other: left, right */
export const PELVIS = 0;
export const TRUNK = 1;
export const HEAD = 2;
export const ARM = 3;
export const FOREARM = 5;
export const THIGH = 7;
export const SHIN = 9;
export const FOOT = 11;
export const TOOL = 13; // in the right hand: its corners are counted from the palm
export const GROUND = 14; // goes along with the person, but does not bend: a stool, a basket

/**
 * A part and how far a corner follows its joint, 0 to 1: the ring round a knee turns half as far as the shin, so that the leg does not break there.
 * Both are kept in one number
 */
export const follows = (part, share = 1) => part + share / 2;

/** The numbers of a pose: heights in metres, angles in radians. Left and right: raise of the upper arm ahead, out to the side, bend of the elbow */
export const CHANNELS = [
  'pRoot', 'pBend', 'pTwist', 'pHunch', // height of the hip joints (0: as the legs carry them), bow from the hips, turn of the trunk, round back
  'pNod', 'pLook', 'pSplay', 'pFold', // head down, head aside, knees apart, shins crossed
  'pThighL', 'pKneeL', 'pThighR', 'pKneeR',
  'pRaiseL', 'pOutL', 'pElbowL', 'pTool', // pTool: how far the tool points ahead, 0 straight down
  'pRaiseR', 'pOutR', 'pElbowR', 'pSwing', // pSwing: how far it points to the left
];
export const KEYS = 4; // poses of a loop

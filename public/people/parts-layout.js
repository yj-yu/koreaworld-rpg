// Numbers shared by the worker that builds people and the shaders that draw them.
export const KINDS = ['skin', 'eyes', 'lash', 'cloth', 'hair', 'teeth', 'prop'];
export const SLOTS = 16;             // rows of settings one person may use: the face first, then one per material
export const FAR_BONES = 27;         // the 23 joints of the recordings and the four skirt helpers
export const BRIGHT = 1.28;          // point colours go a little above one
// Clothes whose colour may differ between people who share one shape. look.dye names the piece: { top: 'coat', bottom: 'jeans', shoes: 'derby' }
export const DYES = ['top', 'bottom', 'shoes'];

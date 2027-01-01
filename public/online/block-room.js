// Optional Together transport. The slot is shared with other activities.
// Leave it unused until somebody explicitly starts or joins a street game.
let current = null;
export const blockLink = () => current;
export function connectBlock(link) { current = link; }
export const blockToken = /^([hj])[0-9a-z]{15}$/;
export const filmToken = /^[uy][0-9a-z]{15}$/;
export const radioToken = /^[fg][0-9a-z]{15}$/;

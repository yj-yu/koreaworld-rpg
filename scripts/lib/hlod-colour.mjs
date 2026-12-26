// A distant building has no dark window recesses. Use the same sRGB
// correction whether a slab is installed or the whole skyline is baked.
export const channels = hex => [1, 3, 5].map(o => parseInt(hex.slice(o, o + 2), 16) / 255);
export const hlodByte = (value, dim = .86) => Math.max(0, Math.min(255, Math.round(value * dim * 255)));

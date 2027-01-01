// What Safari's WebGPU does differently, read from WebKit's source (branches 7622 to 7624, Source/WebGPU, December 2026).
// Every browser on an iPhone is WebKit.
//
// 1. A draw whose arguments the graphics chip wrote (drawIndexedIndirect) is checked at every use: one extra draw looks at the
//    arguments, another one at every index, and on Apple's chips the render pass is cut in two each time, so all its pictures go
//    out to memory and come back (RenderPassEncoder.mm: clampIndirectIndexBufferToValidValues, splitRenderPass). The
//    cluster store of cull/pool.js draws all walls and ground that way, in the world, the depth of the occluders and the shadows, and
//    writes its index buffers new for every view, so nothing of it is ever known to be valid. An ordinary indexed draw is checked once.
// 2. Shaders are built one after the other in the same queue as everything else, and the page talks to that queue through 2 MB
//    of shared memory (RemoteGPUProxy.cpp). Ten shader texts fill it. After that the page stands still until a shader is done.
const agent = globalThis.navigator?.userAgent || '', asked = new URLSearchParams(globalThis.location?.search || '');
export const isWebKit = (ua = agent) => /AppleWebKit\//.test(ua) && !/Chrom(?:e|ium)\/|Android/.test(ua);

// Whether the card chooses what is drawn. ?cull=0 or 1 decides it by hand.
export const cardCulls = (ua = agent, by = asked.get('cull')) => by ? by !== '0' : !isWebKit(ua);
// Shaders under way at a time.
export const atOnce = (ua = agent) => isWebKit(ua) ? 2 : Infinity;

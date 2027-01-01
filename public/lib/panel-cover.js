// Does something that is open hide the whole game canvas?
//
// The big map is an opaque canvas that usually lies over the full window. The 3D picture behind it cannot be seen then, yet it
// was drawn sixty times a second. The loop asks here and, while the answer is yes, draws as it does behind the loading screen:
// a picture now and then, so that tiles and shaders keep going up.
//
// covers(): the elements that are open now (others false or null). With none the answer is no at once, so the first frame after
// closing draws. A canvas is taken as painted opaque, which its owner must know before handing it over (map.bigPainted). Any
// other element needs an opaque background colour. Layout and style are read, not assumed, at most every `every` ms: an element
// that is still fading in, or leaves a strip of the game free (the map dragged to its edge shows the blurred street) hides nothing.
export function panelCover(canvas, covers, { every = 250, view = globalThis } = {}) {
  let at = -Infinity, was = false;
  const solid = el => {
    if (el.tagName !== 'CANVAS') {
      const colour = /rgba?\(([^)]+)\)/.exec(view.getComputedStyle(el).backgroundColor);
      if (!colour) return false;
      const part = colour[1].split(/[\s,/]+/).filter(Boolean);
      if (part.length > 3 && !(parseFloat(part[3]) >= 1)) return false;
    }
    // Nothing above it may make it see-through either.
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const s = view.getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 1) return false;
    }
    return true;
  };
  const over = (a, b) => a.left <= b.left + .5 && a.top <= b.top + .5 && a.right >= b.right - .5 && a.bottom >= b.bottom - .5;
  return now => {
    let open = null;
    for (const el of covers()) if (el) (open ||= []).push(el);
    if (!open) { at = -Infinity; return (was = false); }
    if (now - at < every) return was;
    at = now;
    const box = canvas.getBoundingClientRect();
    return (was = open.some(el => over(el.getBoundingClientRect(), box) && solid(el)));
  };
}

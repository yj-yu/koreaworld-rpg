// Work of a theme that goes on between two looks. A theme is asked twice a second and may take a millisecond or two each time; what needs a hundred
// milliseconds, as the shapes of people and animals do, would then be ready only after half a minute, when the player has long left the village.
// Here the same small steps follow each other GAP ms apart, so that at most one of them falls into a frame at 60 frames a second and most frames have none.
export const GAP = 25;

/** step(): does one small piece, answers whether there is more to do. Answers { go(), stop() }: go() may be called at every look */
export function between(step, gap = GAP) {
  let timer = null;
  const next = () => {
    timer = null;
    if (step()) go();
  };
  function go() {
    timer ??= setTimeout(next, gap);
  }
  return {
    go,
    stop() {
      clearTimeout(timer);
      timer = null;
    },
  };
}

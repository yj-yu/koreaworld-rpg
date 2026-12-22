// These draw buffers are repacked from slot zero on each pass. A new
// prefix replaces even an unrendered batch. Sparse source slots (such as
// parked cars) must keep their own update ranges.
export function uploadPrefix(attr, count) {
  if (!count) return;
  attr.clearUpdateRanges();
  if (count < attr.count) attr.addUpdateRange(0, count * attr.itemSize);
  attr.needsUpdate = true;
}

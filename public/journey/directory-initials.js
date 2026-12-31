// Directory keys separate normalized fields with '|'. NFKC turns keyboard
// initials such as ㄱ into leading jamo in the range U+1100 to U+1112.
function matches(key, term) {
  scan: for (let i = 0; i <= key.length - term.length; i++) {
    for (let k = 0; k < term.length; k++) {
      const unit = key.charCodeAt(i + k), wanted = term.charCodeAt(k);
      if (unit === 124) continue scan;
      if (unit === wanted) continue;
      if (wanted < 0x1100 || wanted > 0x1112 || unit < 0xac00 || unit > 0xd7a3 ||
          Math.floor((unit - 0xac00) / 588) !== wanted - 0x1100) continue scan;
    }
    return true;
  }
  return false;
}

// Extract only initial-bearing words from a fresh array of normalized terms.
// The caller still uses its existing substring and English lookup for the rest.
// No per-row index or translation is needed for a Korean initial query.
export function extractInitials(terms) {
  let initials;
  for (let i = terms.length - 1; i >= 0; i--) {
    if (!/[\u1100-\u1112]/.test(terms[i]) || terms[i].includes('|')) continue;
    (initials ??= []).push(terms[i]);
    terms.splice(i, 1);
  }
  if (!initials) return null;
  return key => {
    for (const term of initials) if (!matches(key, term)) return false;
    return true;
  };
}

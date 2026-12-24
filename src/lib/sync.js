// Keeps a device and an account the same. Pure, so every case is covered by `npm test`.
// Data is held as rows by key. `base` is what both sides last agreed on, which is what tells
// something deleted here from something added there.

// The database hands objects back with their keys in another order, so order must not count.
const sorted = (_, v) =>
  v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v;
export const same = (a, b) => JSON.stringify(a, sorted) === JSON.stringify(b, sorted);

// `join` settles a row that changed on both sides. The account's version wins unless told otherwise.
export const merge = ({ base = {}, local, remote, join = (_mine, theirs) => theirs }) => {
  const rows = {};
  const push = [];
  const drop = [];
  for (const key of new Set([...Object.keys(remote), ...Object.keys(local), ...Object.keys(base)])) {
    const [b, l, r] = [base[key], local[key], remote[key]];
    let kept;
    if (same(l, b)) kept = r;
    else if (same(r, b)) kept = l;
    else kept = l && r ? join(l, r) : (l ?? r); // removed on one side, changed on the other: keep it
    if (kept) rows[key] = kept;
    if (same(kept, r)) continue;
    if (kept) push.push(kept);
    else drop.push(r);
  }
  return { rows, push, drop };
};

// What changed on this device since the last agreement.
export const changes = (base = {}, local) => ({
  push: Object.keys(local).filter((k) => !same(local[k], base[k])).map((k) => local[k]),
  drop: Object.keys(base).filter((k) => !(k in local)).map((k) => base[k]),
});

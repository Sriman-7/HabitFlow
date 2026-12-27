function same(a: any, b: any): boolean {
  if (a === b) return true;
  return (
    !!a &&
    !!b &&
    typeof a === "object" &&
    typeof b === "object" &&
    Array.isArray(a) === Array.isArray(b) &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((k) => Object.hasOwn(b, k) && same(a[k], b[k]))
  );
}
export function merge(base: any, mine: any, theirs: any, key = ""): any {
  if (same(mine, base)) return theirs;
  if (same(theirs, base) || same(mine, theirs)) return mine;
  if (key === "habits" && [base, mine, theirs].every(Array.isArray)) {
    const map = (a: any[]) => Object.fromEntries(a.map((h) => [h.id, h]));
    return Object.values(merge(map(base), map(mine), map(theirs)));
  }
  if (
    [base, mine, theirs].every(
      (v) => v && typeof v === "object" && !Array.isArray(v),
    )
  ) {
    const keys = new Set([
      ...Object.keys(base),
      ...Object.keys(mine),
      ...Object.keys(theirs),
    ]);
    return Object.fromEntries(
      [...keys]
        .map((k) => [k, merge(base[k], mine[k], theirs[k], k)])
        .filter(([, v]) => v !== undefined),
    );
  }
  throw Error("Conflicting changes on another device");
}

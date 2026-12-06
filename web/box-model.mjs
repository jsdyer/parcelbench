export const keys = ["weight", "length", "width", "height"];

// Use grams and millimetres so equality at a fee boundary is exact.
export function parseBox(values) {
  const numbers = keys.map((key,i) => {
    const raw = String(values[key]);
    if (!(i ? /^\d*(?:\.\d{0,1})?$/ : /^\d*(?:\.\d{0,3})?$/).test(raw)) return NaN;
    const n = Number(raw);
    return n > 0 && n <= (i ? 200 : 30) ? n : NaN;
  });
  return numbers.every(Number.isFinite) ? numbers : null;
}
export const fragment = box => "#box=" + box.join(",");
export function fromHash(hash) {
  if (!hash.startsWith("#box=")) return null;
  const fields = hash.slice(5).split(",");
  return fields.length === 4 ? parseBox(Object.fromEntries(keys.map((k,i) => [k,fields[i]]))) : null;
}

export function compare([weight,...sides], count) {
  const [a,b,c] = sides.map(x => Math.round(x*10)).sort((x,y) => y-x);
  const girthPlusLength = a+2*(b+c);
  const overLimit = a > 2000 || girthPlusLength > 3000 || weight > 30;
  const oversize = a > 1000 || b > 760;
  const cube = a*b*c;
  const rates = [5000,6000].map(factor => {
    const scale = Math.round(weight*1000)*factor;
    return {factor, space:cube/(1000*factor), driver:cube===scale ? "tie" : cube>scale ? "volume" : "weight"};
  });
  return {volume:cube/1000, longest:a/10, second:b/10, combined:girthPlusLength/10,
    rates, oversize, overLimit, charges:overLimit ? null : oversize ? [21*count,30*count] : [0,0]};
}

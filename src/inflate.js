// Minimal raw-DEFLATE decoder (about 1 KB minified). The small bookmarklet
// carries the game compressed and unpacks it with this, so it works on older
// iPads and browsers that lack DecompressionStream.
export function inflate(src) {
  let pos = 0, bitBuf = 0, bitCnt = 0;
  const out = [];
  const bit = () => {
    if (!bitCnt) { bitBuf = src[pos++]; bitCnt = 8; }
    const b = bitBuf & 1; bitBuf >>= 1; bitCnt--; return b;
  };
  const bits = (n, base) => { let v = 0; for (let i = 0; i < n; i++) v |= bit() << i; return v + base; };
  const tree = (lens) => {
    const cnt = new Uint16Array(16), sym = new Uint16Array(lens.length), offs = new Uint16Array(16);
    for (const l of lens) cnt[l]++;
    cnt[0] = 0;
    for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + cnt[i - 1];
    lens.forEach((l, i) => { if (l) sym[offs[l]++] = i; });
    return { cnt, sym };
  };
  const decode = (t) => {
    let sum = 0, cur = 0, len = 0;
    do { cur = 2 * cur + bit(); len++; sum += t.cnt[len]; cur -= t.cnt[len]; } while (cur >= 0);
    return t.sym[sum + cur];
  };
  const LB = [], LE = [], DB = [], DE = [];
  for (let i = 0, b = 3; i < 28; i++) { LE[i] = i < 8 ? 0 : (i - 4) >> 2; LB[i] = b; b += 1 << LE[i]; }
  LE[28] = 0; LB[28] = 258;
  for (let i = 0, b = 1; i < 30; i++) { DE[i] = i < 4 ? 0 : (i - 2) >> 1; DB[i] = b; b += 1 << DE[i]; }
  const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

  let last;
  do {
    last = bit();
    const type = bits(2, 0);
    if (type === 0) {
      bitCnt = 0;
      const len = src[pos] | (src[pos + 1] << 8);
      pos += 4;
      for (let i = 0; i < len; i++) out.push(src[pos++]);
      continue;
    }
    let lt, dt;
    if (type === 1) {
      const l = [];
      for (let i = 0; i < 288; i++) l[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8;
      lt = tree(l);
      dt = tree(new Array(30).fill(5));
    } else {
      const hlit = bits(5, 257), hdist = bits(5, 1), hclen = bits(4, 4);
      const cl = new Array(19).fill(0);
      for (let i = 0; i < hclen; i++) cl[ORDER[i]] = bits(3, 0);
      const ct = tree(cl);
      const lens = [];
      while (lens.length < hlit + hdist) {
        const s = decode(ct);
        if (s < 16) lens.push(s);
        else if (s === 16) { const p = lens[lens.length - 1]; for (let n = bits(2, 3); n--;) lens.push(p); }
        else for (let n = s === 17 ? bits(3, 3) : bits(7, 11); n--;) lens.push(0);
      }
      lt = tree(lens.slice(0, hlit));
      dt = tree(lens.slice(hlit));
    }
    for (;;) {
      const s = decode(lt);
      if (s === 256) break;
      if (s < 256) { out.push(s); continue; }
      const len = bits(LE[s - 257], LB[s - 257]);
      const d = decode(dt);
      const dist = bits(DE[d], DB[d]);
      for (let i = 0; i < len; i++) out.push(out[out.length - dist]);
    }
  } while (!last);
  return new Uint8Array(out);
}

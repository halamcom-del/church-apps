/* =========================================================================
   교회 공간·비품 1.0 — qr (QR코드 만들기. 바이트 모드, 오류 보정 M, 1~40판)
   인터넷 없이 그립니다. ISO/IEC 18004 차례: 자료 → 오류 보정 → 배치 → 가리개 고르기
   ========================================================================= */
(function (root) {
  'use strict';
  var SP = root.SP;
  var ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
  var BLK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
  function raw(v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; } return r; }
  function dataLen(v) { return Math.floor(raw(v) / 8) - ECC[v] * BLK[v]; }
  function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; }
  function divisor(n) { var r = [], root2 = 1, i, j; for (i = 0; i < n - 1; i++) r.push(0); r.push(1); for (i = 0; i < n; i++) { for (j = 0; j < n; j++) { r[j] = mul(r[j], root2); if (j + 1 < n) r[j] ^= r[j + 1]; } root2 = mul(root2, 2); } return r; }
  function remainder(d, g) { var r = g.map(function () { return 0; }); d.forEach(function (b) { var f = b ^ r.shift(); r.push(0); g.forEach(function (c, i) { r[i] ^= mul(c, f); }); }); return r; }

  function codewords(bytes, v) {
    var bits = [], put = function (x, n) { for (var i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); }, cap = dataLen(v) * 8; put(4, 4); put(bytes.length, v < 10 ? 8 : 16); for (var i = 0; i < bytes.length; i++) put(bytes[i], 8);
    put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8); for (var p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) put(p, 8);
    var data = []; for (i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    var nb = BLK[v], el = ECC[v], tot = Math.floor(raw(v) / 8), ns = nb - tot % nb, sl = Math.floor(tot / nb), g = divisor(el), blocks = [], k = 0;
    for (i = 0; i < nb; i++) { var d = data.slice(k, k + sl - el + (i < ns ? 0 : 1)); k += d.length; var e = remainder(d, g); if (i < ns) d.push(-1); blocks.push(d.concat(e)); }
    var out = []; for (i = 0; i < blocks[0].length; i++) blocks.forEach(function (b) { if (b[i] !== -1) out.push(b[i]); }); return out;
  }
  function align(v) { if (v === 1) return []; var n = Math.floor(v / 7) + 2, size = v * 4 + 17, step = v === 32 ? 26 : Math.ceil((size - 13) / (n * 2 - 2)) * 2, r = [6]; for (var p = size - 7; r.length < n; p -= step) r.splice(1, 0, p); return r; }
  var MASK = [function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; }, function (x) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; }, function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }, function (x, y) { return x * y % 2 + x * y % 3 === 0; }, function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }];

  /* opt.mask를 주면 그 가리개만 씀(시험용). 너무 길면 null */
  function make(text, opt) {
    opt = opt || {}; var bytes = new TextEncoder().encode(text), v = 1; while (v <= 40 && dataLen(v) * 8 < 4 + (v < 10 ? 8 : 16) + bytes.length * 8) v++; if (v > 40) return null;
    var n = v * 4 + 17, m = [], f = [], x, y, i; for (y = 0; y < n; y++) { m.push(new Array(n).fill(false)); f.push(new Array(n).fill(false)); }
    var set = function (a, b, d) { m[b][a] = !!d; f[b][a] = true; };
    for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var d = Math.max(Math.abs(dx), Math.abs(dy)), a = c[0] + dx, b = c[1] + dy; if (a >= 0 && a < n && b >= 0 && b < n) set(a, b, d !== 2 && d !== 4); } });
    var al = align(v), last = al.length - 1; al.forEach(function (a, p) { al.forEach(function (b, q) { if ((p === 0 && q === 0) || (p === 0 && q === last) || (p === last && q === 0)) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
    var format = function (mask) { var d = mask, r = d, j; for (j = 0; j < 10; j++) r = (r << 1) ^ ((r >>> 9) * 0x537); var b = (d << 10 | r) ^ 0x5412, bit = function (k) { return (b >>> k) & 1; }; /* 보정 M = 00 */
      for (j = 0; j <= 5; j++) set(8, j, bit(j)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (j = 9; j < 15; j++) set(14 - j, 8, bit(j)); for (j = 0; j < 8; j++) set(n - 1 - j, 8, bit(j)); for (j = 8; j < 15; j++) set(8, n - 15 + j, bit(j)); set(8, n - 8, true); };
    format(0); if (v >= 7) { var r = v; for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); var b = v << 12 | r; for (i = 0; i < 18; i++) { var d = (b >>> i) & 1, a = n - 11 + i % 3, c = Math.floor(i / 3); set(a, c, d); set(c, a, d); } }
    var cw = codewords(bytes, v), k = 0; for (var right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (var vert = 0; vert < n; vert++) for (var j = 0; j < 2; j++) { x = right - j; y = ((right + 1) & 2) === 0 ? n - 1 - vert : vert; if (!f[y][x] && k < cw.length * 8) { m[y][x] = ((cw[k >>> 3] >>> (7 - (k & 7))) & 1) === 1; k++; } } }
    var flip = function (q) { for (var yy = 0; yy < n; yy++) for (var xx = 0; xx < n; xx++) if (!f[yy][xx] && MASK[q](xx, yy)) m[yy][xx] = !m[yy][xx]; }, best = opt.mask, low = Infinity;
    if (best == null) for (i = 0; i < 8; i++) { flip(i); format(i); var s = penalty(m, n); if (s < low) { low = s; best = i; } flip(i); } flip(best); format(best); return { size: n, version: v, mask: best, m: m };
  }
  function penalty(m, n) {
    var s = 0, dark = 0, x, y, t, line = function (get) { for (var a = 0; a < n; a++) { var run = 1, str = get(a, 0) ? '1' : '0'; for (var b = 1; b < n; b++) { var c = get(a, b); str += c ? '1' : '0'; if (c === get(a, b - 1)) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; } str = '0000' + str + '0000'; for (var p = str.indexOf('1011101'); p >= 0; p = str.indexOf('1011101', p + 1)) { if (str.slice(p - 4, p) === '0000') s += 40; if (str.slice(p + 7, p + 11) === '0000') s += 40; } } };
    line(function (a, b) { return m[a][b]; }); line(function (a, b) { return m[b][a]; }); for (y = 0; y < n; y++) for (x = 0; x < n; x++) { t = m[y][x]; if (t) dark++; if (x < n - 1 && y < n - 1 && t === m[y][x + 1] && t === m[y + 1][x] && t === m[y + 1][x + 1]) s += 3; }
    return s + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  }
  function svg(text) { var q = make(text); if (!q) return ''; var p = ''; for (var y = 0; y < q.size; y++) for (var x = 0; x < q.size; x++) if (q.m[y][x]) { var w = 1; while (x + w < q.size && q.m[y][x + w]) w++; p += 'M' + x + ' ' + y + 'h' + w + 'v1h-' + w + 'z'; x += w; } var z = q.size + 8; return '<svg class="qr" viewBox="-4 -4 ' + z + ' ' + z + '" shape-rendering="crispEdges" role="img" aria-label="QR코드"><path fill="#fff" d="M-4-4h' + z + 'v' + z + 'h-' + z + 'z"/><path fill="#000" d="' + p + '"/></svg>'; }
  SP.QR = { make: make, svg: svg };
})(typeof window !== 'undefined' ? window : globalThis);

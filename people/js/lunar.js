/* =========================================================================
   교인 명부 1.0 — lunar (음력 ↔ 양력, 1912~2100년)
   한 해를 다섯 자리 16진수로: 아래 13비트는 달마다 큰달(30일)인지, 그 위는 윤달 번호.
   한국 시각으로 초하루와 중기를 셈한 표이며, 설날·추석·윤달을 견주어 확인했습니다. 만드는 법은 CLAUDE.md.
   ========================================================================= */
(function (root) {
  'use strict';
  var CD = root.CD = root.CD || {}, FROM = 1912, TO = 2100, BASE = -21137; /* 1912년 설날의 날짜 번호(1970-01-01 = 0) */
  var T = '00b2500a4b0b29b00aad0056a04b6900ba90fb5200d9200d250ba4d00956002b5095ad006d400da905d9200e920cd260052700a570b2b600ada006d406ea9007490f69300a930052b0ca5b0096d00b6a09b5400ba400b4905a9300a950f52b0052d00aad0b56a00db200da407d4900d4a11a9500a96005560cab500ad5006d208ea500ea500e4a06c9600a9b0f5560056a00b590b75200752007250964b00a4b112ab002ad0056b0cb6900da900d9209b2500d2515a4d00a56002b60d5ad006d400da90bd9200e9200d2606a5600a57112b600b5a006d40aec90074900693095270052b00a5b0555a0036a0fb5500ba400b490ba9300a950052d06a5d00aad135aa005d200da50bd4a00d4a00a950952d0055600ab5055aa006d20cea500ea500e4a0ac9600c9b0055a06ad500b69177520075200b250d64b00a4b004ab0a55b0056d00b6905b5200d920fd2500d2500a4d0b4ad002b6005b506da900ea911d9200e9200d260ca5600a57004d6086b5006d500ec906e92006930f52b0052b00a5b0b55a0056a00b550974900b4911a9300a950052d0caad00ab5005aa08ba500da500d4a07a9500c950f52e0055600ab50b5b2006d200ea509e4a0064a10c9700cab0055a0cad500b690075208ea500b250064b07497004ab';
  var start = [], n = BASE;
  function info(y) { var v = parseInt(T.substr((y - FROM) * 5, 5), 16); return { big: v & 8191, leap: v >> 13 }; }
  for (var y = FROM; y <= TO; y++) { start.push(n); var f = info(y); for (var i = 0; i < (f.leap ? 13 : 12); i++) n += f.big >> i & 1 ? 30 : 29; } start.push(n);
  function has(y) { return y >= FROM && y <= TO; }
  function iso(k) { var d = new Date(k * 864e5), p = function (x) { return (x < 10 ? '0' : '') + x; }; return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()); }
  function slot(f, m, leap) { return m - 1 + (f.leap && (m > f.leap || (leap && m === f.leap)) ? 1 : 0); }
  function monthLen(y, m, leap) { var f = info(y); return f.big >> slot(f, m, leap && f.leap === m) & 1 ? 30 : 29; }
  /* 그해에 윤달이 없으면 평달로, 30일이 없는 달이면 그믐(29일)으로 */
  function toSolar(y, m, d, leap) { if (!has(y) || m < 1 || m > 12 || d < 1 || d > 30) return ''; var f = info(y), s = slot(f, m, leap && f.leap === m), k = start[y - FROM]; for (var i = 0; i < s; i++) k += f.big >> i & 1 ? 30 : 29; return iso(k + Math.min(d, f.big >> s & 1 ? 30 : 29) - 1); }
  function fromSolar(s) {
    var p = s.split('-'), k = Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5), y = +p[0]; if (y < FROM || y > TO) return null; if (k < start[y - FROM]) y--; if (y < FROM) return null; var f = info(y), r = k - start[y - FROM];
    for (var i = 0; i < 13; i++) { var L = f.big >> i & 1 ? 30 : 29; if (r < L) { var lp = f.leap && i === f.leap; return { y: y, m: f.leap && i >= f.leap ? i : i + 1, d: r + 1, leap: !!lp }; } r -= L; } return null;
  }
  CD.Lunar = { FROM: FROM, TO: TO, has: has, toSolar: toSolar, fromSolar: fromSolar, leapOf: function (y) { return has(y) ? info(y).leap : 0; }, monthLen: monthLen };
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
   교회력(Liturgical Year) — 목회 앱 패밀리 공통 모듈
   - 부활절: 그레고리력 계산(익명 알고리즘)
   - 모드: 'creation' 창조절 포함(기장식), 'general' 일반 교회력, 'fixed' 고정색
   - 결과: 절기 이름 · 몇째 주 · 색 · 다음 절기까지 남은 날 · 1년 리본
   classic script: window.Liturgy 로 노출 (file:// 에서도 동작)
   ========================================================================= */
(function (root) {
  'use strict';

  var DAY = 86400000;
  var ORD = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째', '아홉째', '열째',
    '열한째', '열두째', '열셋째', '열넷째', '열다섯째', '열여섯째', '열일곱째', '열여덟째', '열아홉째', '스무째'];

  /* band: 머리띠 배경(흰 글자 대비 4.5:1 이상), tint: 리본·밝은 표면용 */
  var SEASONS = {
    advent:    { name: '대림절',          band: '#3A2C6E', tint: '#A796E6', soft: '#ECE8F8' },
    christmas: { name: '성탄절',          band: '#7A5A10', tint: '#F2D27A', soft: '#F6EFD9' },
    epiphany:  { name: '주현절',          band: '#2E6646', tint: '#7FC49A', soft: '#E3F0E8' },
    lent:      { name: '사순절',          band: '#5B2468', tint: '#C08AD0', soft: '#F0E5F3' },
    holyweek:  { name: '고난주간',        band: '#6E1F3A', tint: '#E08AA0', soft: '#F5E3E8' },
    easter:    { name: '부활절',          band: '#7A5A10', tint: '#F2D27A', soft: '#F6EFD9' },
    pentecost: { name: '성령강림절',      band: '#A3302A', tint: '#F08A7A', soft: '#F8E4E1' },
    afterpent: { name: '성령강림절 후',   band: '#2E6646', tint: '#7FC49A', soft: '#E3F0E8' },
    creation:  { name: '창조절',          band: '#3F6326', tint: '#A9CC7A', soft: '#E8F0DD' }
  };

  function d0(y, m, d) { return new Date(y, m, d); }
  function strip(dt) { return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()); }
  function add(dt, n) { var r = new Date(dt.getTime()); r.setDate(r.getDate() + n); return r; }
  function diff(a, b) { return Math.round((strip(a) - strip(b)) / DAY); }

  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return d0(y, month - 1, day);
  }

  function advent1(y) {
    var xmas = d0(y, 11, 25);
    var back = xmas.getDay() || 7;          /* 성탄 직전 주일 = 대림 넷째 주일 */
    return add(xmas, -back - 21);
  }

  function sundayOnOrAfter(dt) { return add(dt, (7 - dt.getDay()) % 7); }
  function sundayOnOrBefore(dt) { return add(dt, -dt.getDay()); }

  /* 교회력 1년(대림 첫 주일 ~ 다음 대림 전날)의 절기 구간 */
  function yearSegments(ly, mode) {
    var start = advent1(ly);
    var end = add(advent1(ly + 1), -1);
    var y = ly + 1;
    var E = easter(y);
    var segs = [
      { key: 'advent', from: start, to: d0(ly, 11, 24) },
      { key: 'christmas', from: d0(ly, 11, 25), to: d0(y, 0, 5) },
      { key: 'epiphany', from: d0(y, 0, 6), to: add(E, -47) },
      { key: 'lent', from: add(E, -46), to: add(E, -8) },
      { key: 'holyweek', from: add(E, -7), to: add(E, -1) },
      { key: 'easter', from: E, to: add(E, 48) },
      { key: 'pentecost', from: add(E, 49), to: add(E, 55) }
    ];
    if (mode === 'general') {
      segs.push({ key: 'afterpent', from: add(E, 56), to: end });
    } else {
      var cre = sundayOnOrAfter(d0(y, 8, 1));
      segs.push({ key: 'afterpent', from: add(E, 56), to: add(cre, -1) });
      segs.push({ key: 'creation', from: cre, to: end });
    }
    return { start: start, end: end, segs: segs };
  }

  function liturgicalYearOf(dt) {
    var y = dt.getFullYear();
    return strip(dt) >= advent1(y) ? y : y - 1;
  }

  function weekLabel(key, n) {
    var ord = ORD[n - 1] || (n + '째');
    if (key === 'holyweek') return '고난주간';
    if (key === 'pentecost') return '성령강림절';
    if (key === 'christmas') return n === 1 ? '성탄절' : '성탄절 ' + ord + ' 주';
    if (key === 'epiphany') return n === 1 ? '주현절' : '주현절 후 ' + ORD[n - 2] + ' 주';
    return SEASONS[key].name + ' ' + ord + ' 주';
  }

  /* 다음 큰 절기(오늘 포함)까지 남은 날 */
  function nextFeast(dt) {
    var t = strip(dt), y = t.getFullYear();
    var list = [];
    [y, y + 1].forEach(function (yy) {
      var E = easter(yy);
      list.push({ name: '성탄', date: d0(yy, 11, 25) });
      list.push({ name: '부활절', date: E });
      list.push({ name: '성령강림절', date: add(E, 49) });
      list.push({ name: '사순절', date: add(E, -46) });
      list.push({ name: '대림절', date: advent1(yy) });
    });
    list = list.filter(function (x) { return x.date >= t; }).sort(function (a, b) { return a.date - b.date; });
    var n = list[0];
    return { name: n.name, date: n.date, days: diff(n.date, t) };
  }

  function seasonOf(dt, mode) {
    dt = strip(dt || new Date());
    mode = mode || 'creation';
    var ly = liturgicalYearOf(dt);
    var yr = yearSegments(ly, mode);
    var seg = yr.segs.filter(function (s) { return dt >= s.from && dt <= s.to; })[0] || yr.segs[0];
    var weekStart = seg.key === 'lent' ? sundayOnOrAfter(seg.from) : sundayOnOrBefore(seg.from);
    var n = Math.floor(diff(dt, weekStart) / 7) + 1;
    var s = SEASONS[seg.key];
    var label = seg.key === 'lent' && dt < weekStart ? '사순절 시작' : weekLabel(seg.key, n);
    var nf = nextFeast(dt);
    var countdown = nf.days === 0 ? '오늘은 ' + nf.name + (nf.name === '성탄' ? '절' : '') : nf.name + '까지 ' + nf.days + '일';
    var total = diff(yr.end, yr.start) + 1;
    return {
      key: seg.key,
      name: s.name,
      week: n,
      label: label,
      band: s.band, tint: s.tint, soft: s.soft,
      countdown: countdown,
      next: nf,
      ribbon: yr.segs.map(function (x) {
        return { key: x.key, name: SEASONS[x.key].name, tint: SEASONS[x.key].tint,
          from: diff(x.from, yr.start) / total, to: (diff(x.to, yr.start) + 1) / total };
      }),
      marker: diff(dt, yr.start) / total
    };
  }

  var api = { seasonOf: seasonOf, easter: easter, advent1: advent1, SEASONS: SEASONS, yearSegments: yearSegments };
  root.Liturgy = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

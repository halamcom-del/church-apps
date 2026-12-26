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

  /* ---------------------------------------------------------------- 2.1 특별한 날 · 전례색 · 성서정과 */
  function nearestSunday(dt) { var w = dt.getDay(); return w === 0 ? dt : (w <= 3 ? add(dt, -w) : add(dt, 7 - w)); }
  function nthSunday(y, m, n) { return add(sundayOnOrAfter(d0(y, m, 1)), 7 * (n - 1)); }
  function lastSunday(y, m) { return sundayOnOrBefore(d0(y, m + 1, 0)); }
  /* 달력 한 해(1~12월)의 교회력 큰 날 + 한국 교회 기념 주일. kind: feast | korean */
  function specialDays(y) {
    var E = easter(y), list = [
      { key: 'newyear', name: '신년감사주일', date: sundayOnOrAfter(d0(y, 0, 1)), kind: 'korean' },
      { key: 'epiphany', name: '주현절', date: d0(y, 0, 6), kind: 'feast' },
      { key: 'transfiguration', name: '산상변모주일', date: add(E, -49), kind: 'feast' },
      { key: 'march1', name: '삼일절 기념주일', date: nearestSunday(d0(y, 2, 1)), kind: 'korean' },
      { key: 'ash', name: '재의 수요일', date: add(E, -46), kind: 'feast' },
      { key: 'palm', name: '종려주일', date: add(E, -7), kind: 'feast' },
      { key: 'goodfriday', name: '성금요일', date: add(E, -2), kind: 'feast' },
      { key: 'easter', name: '부활절', date: E, kind: 'feast' },
      { key: 'children', name: '어린이주일', date: nthSunday(y, 4, 1), kind: 'korean' },
      { key: 'parents', name: '어버이주일', date: nthSunday(y, 4, 2), kind: 'korean' },
      { key: 'ascension', name: '승천일', date: add(E, 39), kind: 'feast' },
      { key: 'pentecost', name: '성령강림절', date: add(E, 49), kind: 'feast' },
      { key: 'trinity', name: '삼위일체주일', date: add(E, 56), kind: 'feast' },
      { key: 'firstfruits', name: '맥추감사주일', date: nthSunday(y, 6, 1), kind: 'korean' },
      { key: 'liberation', name: '광복절 기념주일', date: nearestSunday(d0(y, 7, 15)), kind: 'korean' },
      { key: 'reformation', name: '종교개혁주일', date: lastSunday(y, 9), kind: 'korean' },
      { key: 'thanksgiving', name: '추수감사주일', date: nthSunday(y, 10, 3), kind: 'korean' },
      { key: 'christking', name: '왕이신 그리스도 주일', date: add(advent1(y), -7), kind: 'feast' },
      { key: 'advent', name: '대림절 첫 주일', date: advent1(y), kind: 'feast' },
      { key: 'bible', name: '성서주일', date: nthSunday(y, 11, 2), kind: 'korean' },
      { key: 'christmaseve', name: '성탄 전야', date: d0(y, 11, 24), kind: 'feast' },
      { key: 'christmas', name: '성탄절', date: d0(y, 11, 25), kind: 'feast' },
      { key: 'yearend', name: '송구영신예배', date: d0(y, 11, 31), kind: 'feast' }
    ];
    return list.sort(function (a, b) { return a.date - b.date; });
  }
  function specialsOn(dt) {
    dt = strip(dt);
    return specialDays(dt.getFullYear()).filter(function (x) { return diff(x.date, dt) === 0; });
  }
  /* 오늘부터 days일 안의 특별한 날 (오늘 포함) */
  function upcomingSpecials(dt, days) {
    dt = strip(dt || new Date());
    var y = dt.getFullYear();
    return specialDays(y).concat(specialDays(y + 1)).map(function (x) { x.days = diff(x.date, dt); return x; })
      .filter(function (x) { return x.days >= 0 && x.days <= days; });
  }
  /* 가·나·다해: 대림절에 시작하는 교회력 한 해를 그 끝나는 해 기준으로 3년 주기 */
  function cycleOf(dt) {
    var end = liturgicalYearOf(strip(dt)) + 1, m = end % 3;
    var c = m === 1 ? 'A' : m === 2 ? 'B' : 'C';
    return { code: c, name: { A: '가해', B: '나해', C: '다해' }[c], year: end };
  }
  /* 성서정과(RCL) 날 이름표. 정해진 본문이 없는 평범한 주일은 null */
  function rclKey(dt) {
    dt = strip(dt);
    var y = dt.getFullYear(), m = dt.getMonth(), dd = dt.getDate(), w = dt.getDay(), E = easter(y);
    var de = diff(dt, E), ad = advent1(y);
    if (m === 11 && (dd === 24 || dd === 25)) return 'christmas';
    if (m === 0 && dd === 6) return 'epiphany';
    if (de === -46) return 'ash-wednesday';
    if (de === -3) return 'maundy-thursday';
    if (de === -2) return 'good-friday';
    if (de === 39) return 'ascension';
    if (w !== 0) return null;
    var da = diff(dt, ad);
    if (da >= 0 && da <= 21) return 'advent-' + (da / 7 + 1);
    if (da === -7) return 'christ-king';
    if (m === 11 && dd >= 26 || m === 0 && dd === 1) return 'christmas-1';
    if (de === -49) return 'transfiguration';
    if (de >= -42 && de <= -14) return 'lent-' + ((de + 49) / 7);
    if (de === -7) return 'palm-sunday';
    if (de === 0) return 'easter';
    if (de >= 7 && de <= 42) return 'easter-' + (de / 7 + 1);
    if (de === 49) return 'pentecost';
    if (de === 56) return 'trinity';
    if (de < -49) {
      var j6 = d0(y, 0, 6);
      if (dt > j6) { var n = Math.ceil(diff(dt, j6) / 7); if (n <= 5) return 'epiphany-' + n; }
    }
    return null;
  }
  /* 전례색: purple 보라 · white 흰색 · green 초록 · red 빨강 */
  var COLORS = { purple: { name: '보라', hex: '#6D3FB0' }, white: { name: '흰색', hex: '#C9A227' }, green: { name: '초록', hex: '#2E7D4F' }, red: { name: '빨강', hex: '#B3261E' } };
  function liturgicalColor(dt, mode) {
    dt = strip(dt);
    var k = rclKey(dt), sp = specialsOn(dt).map(function (x) { return x.key; });
    if (sp.indexOf('march1') >= 0 || sp.indexOf('liberation') >= 0 || sp.indexOf('reformation') >= 0) return 'red';
    if (k === 'palm-sunday' || k === 'pentecost' || k === 'good-friday') return 'red';
    if (k === 'epiphany' || k === 'epiphany-1' || k === 'transfiguration' || k === 'trinity' || k === 'christ-king' || k === 'maundy-thursday' || k === 'ascension') return 'white';
    var key = seasonOf(dt, mode).key;
    return { advent: 'purple', christmas: 'white', epiphany: 'green', lent: 'purple', holyweek: 'purple', easter: 'white', pentecost: 'red', afterpent: 'green', creation: 'green' }[key] || 'green';
  }

  var api = { seasonOf: seasonOf, easter: easter, advent1: advent1, SEASONS: SEASONS, yearSegments: yearSegments,
    liturgicalYearOf: liturgicalYearOf, weekLabel: weekLabel, specialDays: specialDays, specialsOn: specialsOn, upcomingSpecials: upcomingSpecials,
    cycleOf: cycleOf, rclKey: rclKey, COLORS: COLORS, liturgicalColor: liturgicalColor };
  root.Liturgy = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

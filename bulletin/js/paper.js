/* =========================================================================
   주보 만들기 1.0 — paper (A4 반 접는 4면 주보의 HTML)
   미리보기와 인쇄가 같은 HTML·같은 CSS(css/paper.css, mm·pt 단위)를 씁니다.
   면 순서: 1 표지 · 2 예배 순서 · 3 소식과 기도 · 4 섬기는 이와 교회 안내
   ========================================================================= */
(function (root) {
  'use strict';
  var WB = root.WB, esc = WB.esc, br = WB.br;
  var PAGE_NAME = { 1: '1면 표지', 2: '2면 예배 순서', 3: '3면 소식과 기도', 4: '4면 섬김과 안내' };
  /* 터잡기: A4 가로 한 장의 앞면은 [4면 | 1면], 뒷면은 [2면 | 3면] */
  var SIDES = [[4, 1], [2, 3]];

  /* ------------------------------------------------------------ 절기 표지 그림: 도형만으로 그린 선 그림 */
  function art(key, band, tint, soft) {
    var W = 1000, H = 760, g = [];
    function p(d, o) { o = o || {}; g.push('<path d="' + d + '" fill="' + (o.fill || 'none') + '" stroke="' + (o.stroke === undefined ? band : o.stroke) + '" stroke-width="' + (o.w || 5) + '" stroke-linecap="round" stroke-linejoin="round"' + (o.op ? ' opacity="' + o.op + '"' : '') + '/>'); }
    function c(x, y, r, o) { o = o || {}; g.push('<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (o.fill || 'none') + '" stroke="' + (o.stroke === undefined ? band : o.stroke) + '" stroke-width="' + (o.w || 5) + '"' + (o.op ? ' opacity="' + o.op + '"' : '') + '/>'); }
    function rays(cx, cy, r1, r2, n, a0, a1, w) { for (var i = 0; i < n; i++) { var a = (a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180, L = i % 2 ? r2 : r2 * 0.86; p('M' + (cx + r1 * Math.cos(a)).toFixed(1) + ' ' + (cy + r1 * Math.sin(a)).toFixed(1) + 'L' + (cx + L * Math.cos(a)).toFixed(1) + ' ' + (cy + L * Math.sin(a)).toFixed(1), { stroke: tint, w: w || 5 }); } }
    function hill(y, h, fill, op) { p('M-250 ' + (y + h) + 'L0 ' + y + 'C250 ' + (y - h) + ' 420 ' + (y - h) + ' 620 ' + (y - h * 0.3) + 'S900 ' + (y - h * 0.6) + ' 1000 ' + (y - h * 0.35) + 'L1100 ' + (y - h * 0.1) + 'L1250 ' + (y + h * 0.1) + 'V1100H-250Z', { fill: fill, stroke: 'none', op: op }); }
    function cross(x, y, s, w) { p('M' + x + ' ' + y + 'V' + (y + s) + 'M' + (x - s * 0.3) + ' ' + (y + s * 0.3) + 'H' + (x + s * 0.3), { w: w || 14 }); }
    if (key === 'advent') {
      [[260, 330], [420, 270], [580, 270], [740, 330]].forEach(function (x, i) {
        g.push('<rect x="' + (x[0] - 34) + '" y="' + x[1] + '" width="68" height="' + (610 - x[1]) + '" rx="8" fill="' + (i < 3 ? band : tint) + '"/>');
        p('M' + x[0] + ' ' + x[1] + 'v-26', { w: 5 });
        p('M' + x[0] + ' ' + (x[1] - 112) + 'C' + (x[0] + 34) + ' ' + (x[1] - 66) + ' ' + (x[0] + 26) + ' ' + (x[1] - 26) + ' ' + x[0] + ' ' + (x[1] - 26) + 'S' + (x[0] - 34) + ' ' + (x[1] - 66) + ' ' + x[0] + ' ' + (x[1] - 112) + 'Z', { fill: tint, stroke: 'none' });
      });
      p('M150 640C330 600 670 600 850 640', { w: 10 });
      [200, 300, 400, 500, 600, 700, 800].forEach(function (x, i) { p('M' + x + ' ' + (626 - (i > 1 && i < 5 ? 12 : 4)) + 'c18 -26 46 -30 60 -20c-10 22 -34 34 -60 20Z', { fill: soft, w: 4 }); });
    } else if (key === 'christmas' || key === 'epiphany') {
      hill(690, 130, tint, 0.45); hill(740, 90, band, 0.9);
      p('M500 70L528 236L640 264L528 292L500 520L472 292L360 264L472 236Z', { fill: band, stroke: 'none' });
      rays(500, 264, 150, 236, 13, 180, 360, 4); c(500, 264, 262, { stroke: tint, w: 3, op: 0.7 });
      [[170, 160], [260, 330], [760, 340], [850, 170], [690, 110]].forEach(function (x) { p('M' + x[0] + ' ' + (x[1] - 18) + 'v36M' + (x[0] - 18) + ' ' + x[1] + 'h36', { w: 5 }); });
    } else if (key === 'lent') {
      c(500, 330, 230, { fill: soft, stroke: 'none' }); hill(650, 150, tint, 0.5); hill(730, 100, band, 0.92); cross(500, 180, 380);
    } else if (key === 'holyweek') {
      c(500, 370, 215, { w: 7 }); c(500, 370, 188, { stroke: tint, w: 6 });
      for (var i = 0; i < 18; i++) { var a = i * 20 * Math.PI / 180, q = i % 2 ? 1 : -1; p('M' + (500 + 200 * Math.cos(a)).toFixed(1) + ' ' + (370 + 200 * Math.sin(a)).toFixed(1) + 'L' + (500 + 262 * Math.cos(a + q * 0.12)).toFixed(1) + ' ' + (370 + 262 * Math.sin(a + q * 0.12)).toFixed(1), { w: 7 }); }
      cross(500, 250, 240, 12);
    } else if (key === 'easter') {
      c(500, 560, 190, { fill: tint, stroke: 'none' }); rays(500, 560, 225, 470, 19, 180, 360, 7); hill(700, 120, soft); hill(740, 90, band, 0.95); cross(500, 360, 260, 13);
    } else if (key === 'pentecost') {
      p('M500 90C640 260 700 360 700 470A200 200 0 0 1 300 470C300 390 340 330 390 280C400 340 430 370 460 380C430 280 450 170 500 90Z', { fill: band, stroke: 'none' });
      p('M505 330C590 420 610 470 600 530A100 100 0 0 1 402 530C396 480 430 450 450 420C465 450 485 460 500 462C490 410 492 370 505 330Z', { fill: tint, stroke: 'none' });
      [[180, 260], [240, 150], [760, 150], [830, 270]].forEach(function (x) { p('M' + x[0] + ' ' + (x[1] - 44) + 'c30 38 30 74 0 84c-30 -10 -30 -46 0 -84Z', { fill: tint, stroke: 'none' }); });
      p('M170 700C360 660 640 660 830 700', { w: 5, stroke: tint });
    } else if (key === 'creation') {
      c(700, 250, 105, { fill: tint, stroke: 'none' }); hill(560, 190, soft); hill(660, 150, tint, 0.7); hill(740, 110, band, 0.95);
      [240, 300, 360].forEach(function (x, i) { p('M' + x + ' 600V' + (380 + i * 26), { w: 6 }); [0, 1, 2, 3].forEach(function (n) { var y = 400 + i * 26 + n * 34; p('M' + x + ' ' + (y + 26) + 'c4 -26 22 -34 36 -34c0 20 -14 34 -36 34c-4 -26 -22 -34 -36 -34c0 20 14 34 36 34Z', { fill: band, stroke: 'none' }); }); });
    } else {
      c(500, 330, 250, { fill: soft, stroke: 'none' });
      p('M500 660V230', { w: 9 });
      [[560, 1, 1], [560, -1, 1], [450, 1, 0.85], [450, -1, 0.85], [345, 1, 0.65], [345, -1, 0.65]].forEach(function (x, i) { var y = x[0], d = x[1], s = x[2]; p('M500 ' + y + 'c' + (d * 40 * s) + ' ' + (-90 * s) + ' ' + (d * 130 * s) + ' ' + (-120 * s) + ' ' + (d * 190 * s) + ' ' + (-108 * s) + 'c' + (-d * 10 * s) + ' ' + (70 * s) + ' ' + (-d * 90 * s) + ' ' + (120 * s) + ' ' + (-d * 190 * s) + ' ' + (108 * s) + 'Z', { fill: i % 2 ? tint : band, stroke: 'none' }); });
      p('M500 250c-34 -50 -30 -100 0 -140c30 40 34 90 0 140Z', { fill: band, stroke: 'none' });
      p('M260 672C400 648 600 648 740 672', { w: 7 });
    }
    return '<svg class="bp-art" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + g.join('') + '</svg>';
  }

  /* ------------------------------------------------------------ 면 하나 */
  function h2(t) { return '<h2 class="bp-h"><span>' + t + '</span></h2>'; }
  function textsHtml(items) {
    var list = items.filter(function (x) { return x.text || x.lines.length; });
    if (!list.length) return '';
    return '<section class="bp-sec bp-texts">' + h2('함께 읽는 글') + list.map(function (x) {
      return '<div class="bp-text"><h3>' + esc(x.title) + '</h3>' + (x.text ? '<p>' + br(x.text) + '</p>' : '') + x.lines.map(function (l) { return '<div class="bp-line ' + l.who + '"><i>' + WB.roleLabel(l.who) + '</i><span>' + br(l.text) + '</span></div>'; }).join('') + '</div>';
    }).join('') + '</section>';
  }
  function prayersHtml(b) {
    var p = WB.livePrayers(b); if (!p.length) return '';
    return '<section class="bp-sec">' + h2('함께 기도합니다') + '<ul class="bp-pray">' + p.map(function (x) { return '<li>' + br(x.text.trim()) + '</li>'; }).join('') + '</ul></section>';
  }
  function dutiesHtml(b) {
    var d = WB.liveDuties(b); if (!d.length) return '';
    return '<section class="bp-sec">' + h2('섬기는 분') + '<table class="bp-duty"><thead><tr><th></th><th>이번 주 <small>' + esc(WB.shortMD(b.date)) + '</small></th><th>다음 주 <small>' + esc(WB.shortMD(WB.addDays(b.date, 7))) + '</small></th></tr></thead><tbody>' +
      d.map(function (x) { return '<tr><th>' + esc(x.role) + '</th><td>' + esc(x.now) + '</td><td>' + esc(x.next) + '</td></tr>'; }).join('') + '</tbody></table></section>';
  }
  function infoHtml(s) {
    var out = '', sv = s.services.filter(function (v) { return v.name.trim() || v.time.trim(); });
    if (sv.length) out += '<section class="bp-sec">' + h2('예배와 모임') + '<table class="bp-serv"><tbody>' + sv.map(function (v) { return '<tr><th>' + esc(v.name) + '</th><td>' + esc(v.time) + '</td><td>' + esc(v.place) + '</td></tr>'; }).join('') + '</tbody></table></section>';
    var links = s.links.filter(function (l) { return WB.safeUrl(l.url); });
    if (s.info.trim() || links.length) out += '<section class="bp-sec">' + h2('안내') + (s.info.trim() ? '<p class="bp-info">' + br(s.info.trim()) + '</p>' : '') + links.map(function (l) { return '<p class="bp-info">' + (l.label ? esc(l.label) + '  ' : '') + esc(l.url.replace(/^https?:\/\//i, '')) + '</p>'; }).join('') + '</section>';
    return out;
  }
  function churchFoot(s) {
    var t = [s.address, s.phone].map(function (x) { return x.trim(); }).filter(Boolean).join('   ');
    return '<footer class="bp-church"><b>' + esc([s.line, s.church].filter(Boolean).join(' ')) + '</b>' + (s.pastor.trim() ? '<span>담임 ' + esc(s.pastor) + '</span>' : '') + (t ? '<span>' + esc(t) + '</span>' : '') + '</footer>';
  }
  function noLabel(no) { no = String(no || '').trim(); return !no ? '' : /호$/.test(no) ? no : (/^제/.test(no) ? '' : '제') + no + '호'; }

  function cover(db, b, ss, season) {
    var s = db.settings, img = b.coverId && db.images[b.coverId];
    return '<div class="bp-body bp-cover"><div class="cv-top"><span>' + esc(WB.fmtLong(b.date)) + '</span><span>' + esc(noLabel(b.no)) + '</span></div>' +
      '<div class="cv-name">' + (s.line.trim() ? '<small>' + esc(s.line) + '</small>' : '') + '<b>' + esc(s.church || '교회 이름') + '</b></div>' +
      '<div class="cv-pic' + (img ? ' photo' : '') + '">' + (img ? '<img src="' + esc(img) + '" alt="">' : art(ss.key, ss.band, ss.tint, ss.soft)) + '</div>' +
      '<div class="cv-season">' + esc(season) + '</div><div class="cv-serv">' + esc(b.name) + '</div>' +
      '<div class="cv-word">' + (b.series.trim() ? '<small>' + esc(b.series) + '</small>' : '') + (b.sermonTitle.trim() ? '<b>' + esc(b.sermonTitle) + '</b>' : '') + '<span>' + esc([b.sermonText, b.preacher].map(function (x) { return x.trim(); }).filter(Boolean).join('  |  ')) + '</span></div>' +
      (b.verse.trim() ? '<p class="cv-verse">' + br(b.verse.trim()) + '</p>' : '') +
      (s.motto.trim() ? '<div class="cv-motto">' + esc(s.motto) + '</div>' : '') + '</div>';
  }
  function order(b, items) {
    /* 줄 사이: 이만큼까지 넉넉히 벌리고, 자리가 모자라면 CSS가 알아서 좁힘(글자를 자르지는 않음) */
    var n = items.length, extra = items.reduce(function (a, x) { return a + x.songs.length; }, 0), ideal = n * 12 + extra * 6;
    var stand = items.some(function (x) { return x.stand; });
    var when = [WB.timeKo(b.start), b.place.trim(), b.leader.trim() ? '인도 ' + b.leader.trim() : ''].filter(Boolean).join('  |  ');
    return '<header class="bp-title"><b>' + esc(b.name) + '</b><span>' + esc(when) + '</span></header>' +
      '<div class="bp-order" style="--ideal:' + ideal + 'mm">' + items.map(function (x) {
        return '<div class="o-row"><span class="o-t">' + (x.stand ? '<sup>*</sup>' : '') + esc(x.title) + '</span><i class="o-dot"></i>' + (x.detail ? '<span class="o-d">' + esc(x.detail) + '</span><i class="o-dot"></i>' : '') + '<span class="o-p">' + esc(x.person) + '</span></div>' +
          x.songs.map(function (g) { return '<div class="o-song">' + esc(g) + '</div>'; }).join('');
      }).join('') + (n ? '' : '<p class="bp-empty">예배 순서가 비어 있습니다</p>') + '</div>' + (stand ? '<p class="o-note">* 표에는 함께 일어섭니다</p>' : '');
  }
  /* 면별 HTML. 넘침은 자르지 않고 app이 재서 알립니다 */
  function page(db, b, n) {
    var mode = WB.modeOf(db), ss = WB.seasonFor(b.date, mode), L = b.layout, items = WB.publicItems(b), inner = '';
    function here(k) { return L.place[k] === n; }
    if (n === 1) inner = cover(db, b, ss, WB.seasonLabel(b, mode));
    else {
      var ads = n === 3 ? WB.liveAds(b) : [], bits = [], texts = here('texts') ? textsHtml(items) : '';
      if (n === 2) bits.push(order(b, items));
      if (n === 3) bits.push('<section class="bp-sec">' + h2('교회 소식') + (ads.length ? '<ol class="bp-ads">' + ads.map(function (a) { return '<li>' + br(a.text.trim()) + '</li>'; }).join('') + '</ol>' : '<p class="bp-empty">이번 주 광고가 없습니다</p>') + '</section>');
      bits.push(texts);
      if (here('prayers')) bits.push(prayersHtml(b));
      if (here('duties')) bits.push(dutiesHtml(b));
      if (here('info')) bits.push(infoHtml(db.settings));
      if (n === 4) bits.push(churchFoot(db.settings));
      inner = '<div class="bp-body">' + bits.join('') + '</div>';
    }
    return '<article class="bp bp' + n + (db.settings.printFont === 'sans' ? ' sans' : '') + (L.tight[n] ? ' tight' : '') + '" data-page="' + n + '" style="--bt:' + WB.STEPS[L.step[n]] + 'pt;--acc:' + ss.band + ';--accs:' + ss.soft + '">' + inner + '</article>';
  }
  function sheet(db, b, side) { return '<div class="sheet4" data-side="' + (side + 1) + '">' + SIDES[side].map(function (n) { return '<div class="half">' + page(db, b, n) + '</div>'; }).join('') + '</div>'; }
  function a4(db, b) { return sheet(db, b, 0) + sheet(db, b, 1); }
  function a5(db, b) { return [1, 2, 3, 4].map(function (n) { return '<div class="sheet5">' + page(db, b, n) + '</div>'; }).join(''); }
  /* 종이 크기는 인쇄 종류마다 다르게 */
  function pageCss(kind) {
    return kind === 'a4' ? '@page { size: A4 landscape; margin: 0; }' : kind === 'a5' ? '@page { size: 148mm 210mm; margin: 0; }' : '@page { size: A4 portrait; margin: 13mm 12mm; }';
  }

  /* ------------------------------------------------------------ 넘침 맞추기
     measure(b) → {1:넘친 px, 2:…}. 재는 일은 화면(app)이 하고 순서만 여기서 정함 */
  function autofit(b, measure) {
    var did = [], over = measure(b);
    function pages() { return [1, 2, 3, 4].filter(function (n) { return over[n] > 0; }); }
    function moved(k, to) { var was = b.layout.place[k], before = pages().length; b.layout.place[k] = to; var o = measure(b), left = [1, 2, 3, 4].filter(function (n) { return o[n] > 0; }).length; if (left < before) { over = o; return true; } b.layout.place[k] = was; return false; }
    function squeeze(max) {
      pages().forEach(function (n) {
        if (!b.layout.tight[n]) { b.layout.tight[n] = true; over = measure(b); did.push(n + '면 줄 사이를 좁힘'); }
        while (over[n] > 0 && b.layout.step[n] < max) { b.layout.step[n]++; over = measure(b); did.push(n + '면 글자를 ' + WB.STEP_LABEL[b.layout.step[n]]); }
      });
    }
    squeeze(1);
    if (over[2] > 0 && b.layout.place.texts === 2) { if (moved('texts', 4)) did.push('함께 읽는 글을 4면으로'); else if (moved('texts', 3)) did.push('함께 읽는 글을 3면으로'); }
    if (over[3] > 0 && b.layout.place.prayers === 3 && moved('prayers', 4)) did.push('기도제목을 4면으로');
    if (over[4] > 0 && b.layout.place.duties === 4 && moved('duties', 3)) did.push('섬기는 분을 3면으로');
    squeeze(3);
    var last = {}; did.forEach(function (t) { var m = /^(\d)면 글자/.exec(t); if (m) last[m[1]] = t; });
    return { did: did.filter(function (t) { var m = /^(\d)면 글자/.exec(t); return !m || last[m[1]] === t; }), left: pages() };
  }

  WB.Paper = { PAGE_NAME: PAGE_NAME, SIDES: SIDES, art: art, page: page, sheet: sheet, a4: a4, a5: a5, pageCss: pageCss, autofit: autofit, noLabel: noLabel };
})(typeof window !== 'undefined' ? window : globalThis);

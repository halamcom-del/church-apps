/* =========================================================================
   절기 설교 플래너 1.1 — reports (옵시디언 마크다운 · 단톡 문구 · 캘린더 · A4 인쇄 · 예배 순서 예정표)
   내부 메모(연구 메모·찬양 메모)는 단톡 문구에 넣지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var LP = root.LP, esc = LP.esc;

  function yq(s) { return '"' + String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'; }
  function cell(s) { return String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>'); }
  function lines(s) { return String(s || '').split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean); }
  function dayName(db, p) {
    var inf = LP.dayInfo(p.date, LP.modeOf(db));
    return [inf.name || inf.label].concat(inf.specials.map(function (x) { return x.name; })).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(' · ');
  }

  /* ---------------------------------------------------------- 옵시디언 */
  function markdown(db, plans, title) {
    var L = ['---', 'title: ' + yq(title || '설교 계획'), 'created: ' + LP.todayISO(), 'tags:', '  - 설교계획', '  - 교회력', '---', '',
      '# ' + (title || '설교 계획'), '', '> [!info] ' + (db.settings.church ? db.settings.church + ' · ' : '') + plans.length + '편 · ' + LP.todayISO() + ' 기준', '',
      '| 날짜 | 교회력 | 예배 | 제목 | 본문 | 시리즈 | 상태 |', '|---|---|---|---|---|---|---|'];
    plans.forEach(function (p) {
      var s = LP.seriesOf(db, p);
      L.push('| ' + [LP.fmtShort(p.date) + ' (' + LP.WD[LP.parseISO(p.date).getDay()] + ')', dayName(db, p), p.worshipType, p.title || '(제목 미정)', p.scripture, s ? '[[' + s.name + ']]' : '', LP.statusLabel(p.status)].map(cell).join(' | ') + ' |');
    });
    plans.forEach(function (p) {
      var s = LP.seriesOf(db, p), inf = LP.dayInfo(p.date, LP.modeOf(db)), pr = LP.progress(p);
      L.push('', '## ' + p.date + ' ' + (p.title || '(제목 미정)'), '');
      L.push('- 교회력: ' + dayName(db, p) + ' · ' + inf.cycleName + ' · 전례색 ' + inf.colorName);
      L.push('- 예배: ' + p.worshipType + (p.preacher ? ' · 설교 ' + p.preacher : ''));
      if (p.scripture) L.push('- 본문: ' + p.scripture);
      if (s) L.push('- 시리즈: [[' + s.name + ']]');
      L.push('- 상태: ' + LP.statusLabel(p.status) + ' · 준비 ' + pr.done + '/' + pr.total);
      if (p.bigIdea) L.push('', '> [!abstract] 핵심 메시지', '> ' + lines(p.bigIdea).join('\n> '));
      if (inf.rcl) L.push('', '> [!note] 성서정과 (' + inf.cycleName + ')', '> 구약 ' + inf.rcl.ot + ' · 시편 ' + inf.rcl.psalm + ' · 서신 ' + inf.rcl.epistle + ' · 복음 ' + inf.rcl.gospel);
      if (p.notes) L.push('', '### 연구 메모', '', p.notes);
      if (p.music) L.push('', '### 찬양 메모', '', p.music);
      L.push('', LP.CHECKS.map(function (c) { return '- [' + (p.checks[c.k] ? 'x' : ' ') + '] ' + c.label; }).join('\n'));
    });
    return L.join('\n') + '\n';
  }

  /* ---------------------------------------------------------- 단톡 문구 */
  function shareText(db, plans, heading) {
    var L = [heading || '설교 계획 안내'];
    if (db.settings.church) L[0] = db.settings.church + ' · ' + L[0];
    L.push('');
    plans.forEach(function (p) {
      var d = LP.parseISO(p.date);
      L.push('▶ ' + (d.getMonth() + 1) + '/' + d.getDate() + '(' + LP.WD[d.getDay()] + ') ' + p.worshipType + ' — ' + dayName(db, p));
      L.push('   ' + (p.title || '제목은 곧 알려 드립니다') + (p.scripture ? ' · ' + p.scripture : '') + (p.preacher && p.preacher !== db.settings.preacher ? ' · ' + p.preacher : ''));
    });
    L.push('', '함께 기도로 준비해 주세요.');
    return L.join('\n');
  }

  /* ---------------------------------------------------------- 캘린더 */
  function icsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function ics(db, plans) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//church-apps//sermon-planner//KO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:설교 계획'];
    var stamp = LP.now().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    plans.forEach(function (p) {
      var ds = p.date.replace(/-/g, ''), de = LP.addDays(p.date, 1).replace(/-/g, '');
      L.push('BEGIN:VEVENT', 'UID:' + p.id + '@sermon-planner', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + ds, 'DTEND;VALUE=DATE:' + de,
        'SUMMARY:' + icsEsc(p.worshipType + ' · ' + (p.title || '설교')), 'DESCRIPTION:' + icsEsc([dayName(db, p), p.scripture, p.preacher].filter(Boolean).join('\n')), 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.join('\r\n') + '\r\n';
  }

  /* ---------------------------------------------------------- A4 인쇄 */
  function printHtml(db, plans, title) {
    var rows = plans.map(function (p) {
      var inf = LP.dayInfo(p.date, LP.modeOf(db)), s = LP.seriesOf(db, p), pr = LP.progress(p);
      return '<tr><td class="nw">' + esc(LP.fmtShort(p.date)) + ' (' + LP.WD[LP.parseISO(p.date).getDay()] + ')</td>' +
        '<td><span class="lc" style="background:' + inf.colorHex + '"></span>' + esc(dayName(db, p)) + '</td><td>' + esc(p.worshipType) + '</td>' +
        '<td><b>' + esc(p.title || '(제목 미정)') + '</b>' + (p.bigIdea ? '<br><small>' + esc(p.bigIdea) + '</small>' : '') + '</td><td>' + esc(p.scripture) + '</td>' +
        '<td>' + esc(s ? s.name : '') + '</td><td class="nw">' + esc(LP.statusLabel(p.status)) + ' ' + pr.done + '/' + pr.total + '</td></tr>';
    }).join('');
    var legend = ['purple', 'white', 'green', 'red'].map(function (k) { var c = root.Liturgy.COLORS[k]; return '<span><span class="lc" style="background:' + c.hex + '"></span>' + c.name + '</span>'; }).join(' ');
    return '<h1>' + esc(title || '설교 계획') + '</h1><p class="pmeta">' + esc([db.settings.church, plans.length + '편', '출력 ' + LP.fmtDate(LP.todayISO())].filter(Boolean).join(' · ')) + ' · 전례색 ' + legend + '</p>' +
      '<table class="plan-table"><thead><tr><th>날짜</th><th>교회력</th><th>예배</th><th>제목 · 핵심</th><th>본문</th><th>시리즈</th><th>준비</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  /* ---------------------------------------------------------- 예배 순서 예정표 (1.1)
     이름·찬송 번호·본문·제목만. 메모·찬양 메모·가사는 넣지 않습니다. */
  function hymnList(a) { return a.length ? a.join(' · ') + '장' : ''; }
  function orderShareText(db, plans, heading) {
    var L = [(db.settings.church ? db.settings.church + ' · ' : '') + (heading || '예배 순서 예정표'), ''];
    plans.forEach(function (p) {
      var d = LP.parseISO(p.date), o = LP.orderSummary(p);
      L.push('▶ ' + (d.getMonth() + 1) + '/' + d.getDate() + '(' + LP.WD[d.getDay()] + ') ' + p.worshipType + ' — ' + dayName(db, p));
      var who = [o.leader ? '사회 ' + o.leader : '', o.prayer ? '대표기도 ' + o.prayer : '', o.offering ? '봉헌기도 ' + o.offering : '', o.choir ? '찬양 ' + o.choir : ''].filter(Boolean);
      if (who.length) L.push('   ' + who.join(' · '));
      var num = [o.hymns.length ? '찬송 ' + hymnList(o.hymns) : '', o.responsive.length ? '교독문 ' + o.responsive.join(' · ') + '번' : ''].filter(Boolean);
      if (num.length) L.push('   ' + num.join(' · '));
      L.push('   설교: ' + (p.title || '제목은 곧 알려 드립니다') + (p.scripture ? ' · ' + p.scripture : '') + (p.preacher ? ' · ' + p.preacher : ''));
    });
    L.push('', '맡으신 분들께 감사드립니다. 바뀐 것이 있으면 알려 주세요.');
    return L.join('\n');
  }
  function orderPrintHtml(db, plans, title) {
    var rows = plans.map(function (p) {
      var inf = LP.dayInfo(p.date, LP.modeOf(db)), o = LP.orderSummary(p);
      return '<tr><td><b class="nw">' + esc(LP.fmtShort(p.date)) + ' (' + LP.WD[LP.parseISO(p.date).getDay()] + ')</b><br><span class="lc" style="background:' + inf.colorHex + '"></span><small>' + esc(dayName(db, p)) + '</small></td>' +
        '<td>' + esc(o.leader) + '</td><td>' + esc(o.prayer) + '</td><td>' + esc(o.offering) + '</td>' +
        '<td class="nw">' + esc(hymnList(o.hymns)) + (o.responsive.length ? '<br><small>교독문 ' + esc(o.responsive.join(' · ')) + '번</small>' : '') + '</td>' +
        '<td>' + esc(p.scripture) + '</td><td><b>' + esc(p.title || '(제목 미정)') + '</b>' + (p.preacher ? '<br><small>' + esc(p.preacher) + '</small>' : '') + '</td></tr>';
    }).join('');
    return '<h1>' + esc(title || '예배 순서 예정표') + '</h1><p class="pmeta">' + esc([db.settings.church, plans.length + '번', '출력 ' + LP.fmtDate(LP.todayISO())].filter(Boolean).join(' · ')) + '</p>' +
      '<table class="plan-table order-table"><thead><tr><th>날짜 · 절기</th><th>사회</th><th>대표기도</th><th>봉헌기도</th><th>찬송</th><th>본문</th><th>설교 제목</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function filename(base, ext) { return String(base).replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) + '.' + ext; }

  LP.Reports = { markdown: markdown, shareText: shareText, ics: ics, printHtml: printHtml, filename: filename, dayName: dayName, orderShareText: orderShareText, orderPrintHtml: orderPrintHtml };
})(typeof window !== 'undefined' ? window : globalThis);

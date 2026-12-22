/* =========================================================================
   교육부서 운영 1.0 — reports (단톡 공지 · A4 · 영수증 모음 · CSV · 옵시디언 · 캘린더 · 백업)
   밖으로 나가는 글에는 전화번호를 넣지 않습니다(칸에 적힌 번호 모양도 지움).
   ========================================================================= */
(function (root) {
  'use strict';
  var ED = root.ED, esc = ED.esc, won = ED.won, BOM = '\uFEFF';

  function safeName(s) { return String(s).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '').replace(/\s+/g, '-').slice(0, 80) || '교육부서'; }
  function org(db) { return [db.settings.church, db.settings.mode === 'dept' ? ED.deptLabel(db, db.settings.dept) : '교육부서'].filter(Boolean).join(' '); }
  function names(db, ev, k) { return ev.slots.filter(function (s) { return s.role === k && s.state !== 'no'; }).map(function (s) { return ED.slotWho(db, s); }).filter(Boolean); }
  function place(ev) { return [ED.whenText(ev) + (ED.timeText(ev) ? ' ' + ED.timeText(ev) : ''), ev.place].filter(Boolean).join(' · '); }

  /* ---------------------------------------------------------- 단톡방
     kind: 'news' 행사 안내 · 'check' 준비 점검(교사 단톡방) */
  function chatText(db, o) {
    o = o || {}; var sc = ED.scope(db, o.dept), days = o.days || 30, evs = o.event ? [o.event] : ED.upcoming(sc.events, days), idx = ED.bookings(db), L = [];
    var who = o.dept && o.dept !== 'all' && db.settings.mode !== 'dept' ? [db.settings.church, ED.deptLabel(db, o.dept)].filter(Boolean).join(' ') : org(db);
    if (o.kind === 'check') {
      L.push('[' + who + '] 준비 점검 · ' + ED.fmtMD(ED.todayISO()));
      evs.forEach(function (ev) {
        var tasks = ED.sortedTasks(ev).filter(function (t) { return !t.done && (!t.due || t.due <= ED.addDays(ED.todayISO(), days)); }), open = ev.slots.filter(function (s) { return ED.slotIssues(db, ev, s, idx).open; });
        L.push('', '■ ' + ED.eventTitle(ev) + ' (' + ED.dday(ev.start) + ')', place(ev));
        tasks.slice(0, 8).forEach(function (t) { L.push('- ' + (t.due ? ED.fmtShort(t.due) + '까지 ' : '') + t.text); });
        if (tasks.length > 8) L.push('- 그 밖에 ' + (tasks.length - 8) + '가지');
        if (open.length) L.push('함께하실 분을 찾습니다: ' + countRoles(open));
        if (o.names) { var on = ev.slots.filter(function (s) { return !ED.slotIssues(db, ev, s, idx).open; }); if (on.length) L.push('맡은 분: ' + on.map(function (s) { return ED.roleLabel(s.role) + ' ' + ED.slotWho(db, s); }).join(', ')); }
      });
    } else {
      L.push('[' + who + '] ' + (o.event ? '행사 안내' : '다가오는 행사 안내'));
      evs.forEach(function (ev) {
        L.push('', '■ ' + ED.eventTitle(ev), '언제: ' + ED.whenText(ev) + (ED.timeText(ev) ? ' ' + ED.timeText(ev) : '')); if (ev.place) L.push('어디서: ' + ev.place); if (ev.dept !== 'edu' && !o.dept) L.push('대상: ' + ED.deptLabel(db, ev.dept)); if (ev.desc) L.push(ev.desc.trim());
        if (o.names) { var on = ev.slots.filter(function (s) { return !ED.slotIssues(db, ev, s, idx).open; }); if (on.length) L.push('맡은 분: ' + on.map(function (s) { return ED.roleLabel(s.role) + ' ' + ED.slotWho(db, s); }).join(', ')); }
      });
    }
    if (!evs.length) L.push('', '앞으로 ' + days + '일 안에 잡힌 행사가 없습니다.');
    if (db.settings.pastor) L.push('', db.settings.pastor + ' 드림');
    return ED.scrub(L.join('\n'));
  }
  function countRoles(slots) { var m = {}, ks = []; slots.forEach(function (s) { if (!m[s.role]) { m[s.role] = 0; ks.push(s.role); } m[s.role]++; }); return ks.map(function (k) { return ED.roleLabel(k) + (m[k] > 1 ? ' ' + m[k] + '명' : ''); }).join(', '); }

  /* ---------------------------------------------------------- A4 */
  function head(db, title, sub) { return '<header class="rep-head"><div><h1>' + esc(title) + '</h1><p>' + esc([org(db), sub].filter(Boolean).join(' · ')) + '</p></div><p class="rep-by">' + esc(ED.fmtMD(ED.todayISO())) + (db.settings.pastor ? '<br>' + esc(db.settings.pastor) : '') + '</p></header>'; }
  var SHORT = /^(부서|담당|상태|확인|역할|맡은 분|영수증)$/;   /* 인쇄 때 줄을 바꾸지 않을 짧은 칸 */
  function table(cols, rows, cls) { return '<table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' + cols.map(function (c) { return '<th' + (c[0] === '>' ? ' class="n"' : '') + '>' + esc(c.replace(/^>/, '')) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr' + (r.total ? ' class="total"' : '') + '>' + (r.cells || r).map(function (v, i) { return '<td' + (cols[i][0] === '>' ? ' class="n"' : SHORT.test(cols[i]) ? ' class="s"' : '') + '>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; }
  function none(t) { return '<p class="muted">' + t + '</p>'; }
  function opsHtml(db, evs, idx) {
    return '<h2>다가오는 행사와 준비</h2>' + (evs.length ? table(['날짜', '행사', '장소', '담당', '>준비', '>사람', '상태'], evs.map(function (e) { var p = ED.progress(e), q = ED.eventPeople(db, e, idx); return [ED.whenText(e) + (ED.timeText(e) ? ' ' + ED.timeText(e) : ''), ED.eventTitle(e) + ' (' + ED.deptLabel(db, e.dept) + ')', e.place, e.leader, p.done + '/' + p.total, (q.need - q.open) + '/' + q.need, ED.labelIn(ED.STATUSES, e.status)]; })) : none('다가오는 행사가 없습니다.'));
  }
  function closeHtml(db, y, dept) {
    var list = ED.ofYear(ED.scope(db, dept).budgets, y), t = ED.sum(list), money = function (s) { return [won(s.planned), won(s.requested), won(s.spent), won(s.left), s.label]; };
    if (!list.length) return '<h2>' + y + ' 결산</h2>' + none('적힌 예산이 없습니다.');
    var rows = ED.byDept(db, list).map(function (d) { return [d.label].concat(money(d.s)); }); rows.push({ total: true, cells: ['합계'].concat(money(t)) });
    var warn = list.filter(function (b) { return ED.useState(b.planned, b.spent).level === 'over'; }), miss = list.filter(ED.receiptMissing), un = list.filter(ED.unsettled), li = function (a, f) { return '<ul>' + a.map(function (b) { return '<li>' + esc(ED.deptLabel(db, b.dept) + ' · ' + b.title + ' · ' + f(b)) + '</li>'; }).join('') + '</ul>'; };
    return '<h2>' + y + ' 결산 (부서별)</h2>' + table(['부서', '>편성', '>청구', '>쓴 돈', '>남은 돈', '>사용률'], rows) +
      (warn.length ? '<h3>예산을 넘은 항목</h3>' + li(warn, function (b) { return won(b.planned) + ' → ' + won(b.spent); }) : '') + (miss.length ? '<h3>영수증이 없는 지출</h3>' + li(miss, function (b) { return won(b.spent); }) : '') + (un.length ? '<h3>정산 전 (청구·승인)</h3>' + li(un, function (b) { return ED.labelIn(ED.BSTATUSES, b.status) + ' ' + won(b.requested); }) : '') +
      '<h2>' + y + ' 예산 항목</h2>' + table(['부서', '분류', '항목', '>편성', '>쓴 돈', '>남은 돈', '상태', '영수증'], list.map(function (b) { return [ED.deptLabel(db, b.dept), b.category, b.title, won(b.planned), won(b.spent), won(b.planned - b.spent), ED.labelIn(ED.BSTATUSES, b.status), b.spent ? (ED.hasReceipt(b) ? '있음' : '없음') : '']; }));
  }
  function sign(n) { return (n > 0 ? '+' : '') + n; }
  function nextHtml(db, y, dept) {
    var rows = ED.nextRows(db, y, dept), s = ED.nextSum(rows); if (!rows.length) return '<h2>' + (y + 1) + ' 예산안</h2>' + none('적힌 예산이 없습니다.');
    var out = rows.map(function (r) { return [ED.deptLabel(db, r.dept), r.category, r.title + (r.src ? '' : ' (새 항목)'), won(r.prev), won(r.spent), won(r.amount), (r.diff > 0 ? '+' : '') + won(r.diff), sign(r.pct) + '%']; }); out.push({ total: true, cells: ['합계', '', '', won(s.prev), '', won(s.next), (s.diff > 0 ? '+' : '') + won(s.diff), sign(s.pct) + '%'] });
    return '<h2>' + (y + 1) + ' 예산안 (전년 대비 ' + sign(s.pct) + '%)</h2>' + table(['부서', '분류', '항목', '>' + y + ' 편성', '>' + y + ' 쓴 돈', '>' + (y + 1) + ' 안', '>차이', '>비율'], out);
  }
  function rosterHtml(db, evs, idx) {
    return '<h2>봉사자 배정</h2>' + (evs.length ? evs.map(function (e) { return '<h3>' + esc(ED.eventTitle(e) + ' · ' + place(e)) + '</h3>' + (e.slots.length ? table(['역할', '하는 일', '맡은 분', '날짜', '확인', '살필 것'], e.slots.map(function (s) { var r = ED.slotIssues(db, e, s, idx); return [ED.roleLabel(s.role), s.note, ED.slotWho(db, s) || '아직 없음', s.days.length ? s.days.map(ED.fmtShortW).join(', ') : ED.isMulti(e) ? '모든 날' : '', s.volId ? ED.labelIn(ED.CONFIRMS, s.state) : '', r.text.join(' / ')]; })) : none('정해 둔 자리가 없습니다.')); }).join('') : none('다가오는 행사가 없습니다.'));
  }
  /* kind: ops(전체) · close(결산·새해) · roster(배정표) */
  function reportHtml(db, o) {
    o = o || {}; var y = o.year || db.settings.fiscalYear, dept = o.dept, evs = ED.upcoming(ED.scope(db, dept).events, o.days), idx = ED.bookings(db), k = o.kind || 'ops';
    var title = { ops: '교육부서 운영 보고', close: y + ' 결산과 ' + (y + 1) + ' 예산안', roster: '봉사자 배정표' }[k];
    return ED.scrub('<div class="rep">' + head(db, title, dept && dept !== 'all' ? ED.deptLabel(db, dept) : y + ' 회계연도') + (k !== 'close' && k !== 'roster' ? opsHtml(db, evs, idx) : '') + (k !== 'roster' ? closeHtml(db, y, dept) + nextHtml(db, y, dept) : '') + (k !== 'close' ? rosterHtml(db, evs, idx) : '') + '<footer class="rep-foot">교육부서 운영</footer></div>');
  }

  /* ---------------------------------------------------------- 영수증 모음 (photos: {id: dataURL}) */
  function isPhoto(v) { return typeof v === 'string' && v.length < 12e6 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v); }
  function receiptList(db, o) { o = o || {}; return ED.scope(db, o.dept).budgets.filter(function (b) { return (o.id ? b.id === o.id : b.year === (o.year || db.settings.fiscalYear)) && (!o.eventId || b.eventId === o.eventId) && b.photos.length; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.title.localeCompare(b.title, 'ko'); }); }
  function receiptsHtml(db, photos, o) {
    var list = receiptList(db, o), total = 0, cards = '';
    var rows = list.map(function (b, i) {
      total += b.spent;
      b.photos.forEach(function (p, j) { var u = photos[p.id], no = (i + 1) + (b.photos.length > 1 ? '-' + (j + 1) : ''); cards += '<figure><figcaption><b>' + no + '</b> ' + esc(ED.scrub(b.title)) + ' · ' + esc(won(b.spent)) + (b.date ? ' · ' + esc(ED.fmtShort(b.date)) : '') + '</figcaption>' + (isPhoto(u) ? '<img src="' + u + '" alt="영수증 ' + no + '">' : '<p class="muted">이 기기에 사진이 없습니다</p>') + '</figure>'; });
      return [String(i + 1), b.date ? ED.fmtShort(b.date) : '', ED.deptLabel(db, b.dept), b.category, ED.scrub(b.title), won(b.spent), b.photos.length + '장'];
    });
    rows.push({ total: true, cells: ['', '', '', '', '합계', won(total), ''] });
    return '<div class="rep">' + head(db, '영수증 모음', (o && o.id) || (o && o.eventId) ? '' : ((o && o.year) || db.settings.fiscalYear) + ' 회계연도') + (list.length ? table(['번호', '날짜', '부서', '분류', '항목', '>금액', '사진'], rows) + '<div class="receipts">' + cards + '</div>' : none('사진을 붙인 지출이 없습니다.')) + '<footer class="rep-foot">교육부서 운영</footer></div>';
  }

  /* ---------------------------------------------------------- CSV (엑셀에서 수식으로 읽히지 않게) */
  function csvCell(v) {
    if (typeof v === 'number') return isFinite(v) ? String(v) : '';
    var s = String(v == null ? '' : v); if (/^[\s\u200b\ufeff]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) || s[0] === "'" ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function csv(rows) { return BOM + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n'; }
  function budgetCSV(db, y, dept) {
    var list = ED.ofYear(ED.scope(db, dept).budgets, y), t = ED.sum(list);
    return ED.scrub(csv([['회계연도', '부서', '분류', '항목', '행사', '편성액', '청구액', '쓴 돈', '남은 돈', '사용률(%)', '상태', '영수증', '쓴 날', '메모']].concat(list.map(function (b) { var e = ED.byId(db.events, b.eventId); return [b.year, ED.deptLabel(db, b.dept), b.category, b.title, e ? ED.eventTitle(e) : '', b.planned, b.requested, b.spent, b.planned - b.spent, ED.useState(b.planned, b.spent).rate, ED.labelIn(ED.BSTATUSES, b.status), ED.hasReceipt(b) ? '있음' : '없음', b.date, b.memo]; }), [['합계', '', '', '', '', t.planned, t.requested, t.spent, t.left, t.rate, '', '', '', '']])));
  }
  function nextCSV(db, y, dept) { var rows = ED.nextRows(db, y, dept), s = ED.nextSum(rows); return ED.scrub(csv([['부서', '분류', '항목', y + ' 편성', y + ' 쓴 돈', (y + 1) + ' 예산안', '차이', '비율(%)', '메모']].concat(rows.map(function (r) { return [ED.deptLabel(db, r.dept), r.category, r.title, r.prev, r.spent, r.amount, r.diff, r.pct, r.memo]; }), [['합계', '', '', s.prev, '', s.next, s.diff, s.pct, '']]))); }
  function rosterCSV(db, dept) {
    var idx = ED.bookings(db), rows = [['날짜', '행사', '부서', '역할', '하는 일', '맡은 분', '맡은 날', '확인', '살필 것']];
    ED.upcoming(ED.scope(db, dept).events).forEach(function (e) { e.slots.forEach(function (s) { rows.push([ED.isMulti(e) ? e.start + ' ~ ' + e.end : e.start, ED.eventTitle(e), ED.deptLabel(db, e.dept), ED.roleLabel(s.role), s.note, ED.slotWho(db, s), s.days.join(' '), s.volId ? ED.labelIn(ED.CONFIRMS, s.state) : '', ED.slotIssues(db, e, s, idx).text.join(' / ')]); }); });
    return ED.scrub(csv(rows));
  }
  /* 연락처는 켰을 때만 */
  function volunteerCSV(db, withPhone, dept) {
    var idx = ED.bookings(db), h = ['이름', '부서', '할 수 있는 역할', '못 오는 날', '최근 1년 맡은 횟수', '지금 함께함']; if (withPhone) h.push('연락처');
    var out = csv([h].concat(ED.scope(db, dept).volunteers.map(function (v) { var r = [v.name, ED.deptLabel(db, v.dept), v.roles.map(ED.roleLabel).join(' '), v.off.join(' '), ED.workload(idx, v.id, ED.todayISO()).count, v.active ? '예' : '쉼']; if (withPhone) r.push(v.phone); return r; })));
    return withPhone ? out : ED.scrub(out);
  }

  /* ---------------------------------------------------------- 옵시디언 */
  function yq(s) { return '"' + String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\s+/g, ' ') + '"'; }
  function cell(s) { return String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' '); }
  function mdTable(h, rows) { return ['| ' + h.join(' | ') + ' |', '|' + h.map(function () { return '---'; }).join('|') + '|'].concat(rows.map(function (r) { return '| ' + r.map(cell).join(' | ') + ' |'; })); }
  function wiki(s) { return '[[' + String(s).replace(/[\[\]|#^\r\n]/g, ' ').trim() + ']]'; }
  /* kind: ops(전체) · meeting(회의록) · close(결산) */
  function markdown(db, o) {
    o = o || {}; var y = o.year || db.settings.fiscalYear, k = o.kind || 'ops', sc = ED.scope(db, o.dept), evs = ED.upcoming(sc.events), idx = ED.bookings(db), list = ED.ofYear(sc.budgets, y), t = ED.sum(list), rows = ED.nextRows(db, y, o.dept), ns = ED.nextSum(rows);
    var title = { ops: '교육부서 운영 노트', meeting: '교육부서 회의록', close: y + ' 교육부서 결산' }[k], L = ['---', 'title: ' + yq(title + ' ' + ED.todayISO()), 'date: ' + ED.todayISO(), 'type: ' + { ops: 'ops-report', meeting: 'meeting', close: 'closeout' }[k], 'church: ' + yq(db.settings.church), 'tags: [교육부서, ' + (k === 'meeting' ? '회의록' : '운영') + ', 결산, 예산]', '---', '', '# ' + title, '', '> [!info] ' + org(db) + ' · ' + y + ' 회계연도 · ' + ED.fmtMD(ED.todayISO()), ''];
    if (k !== 'close') {
      L.push('## 다가오는 행사', ''); if (!evs.length) L.push('- 없음', '');
      evs.forEach(function (e) {
        var p = ED.progress(e); L.push('### ' + ED.eventTitle(e), '- ' + place(e) + ' · ' + ED.deptLabel(db, e.dept) + ' · ' + ED.labelIn(ED.STATUSES, e.status) + (e.leader ? ' · 담당 ' + e.leader : ''), '- 준비 ' + p.done + '/' + p.total, '');
        ED.sortedTasks(e).filter(function (x) { return k === 'ops' || !x.done; }).forEach(function (x) { L.push('- [' + (x.done ? 'x' : ' ') + '] ' + x.text + (x.due ? ' (' + ED.fmtShort(x.due) + ')' : '')); }); if (e.tasks.length) L.push('');
        if (k === 'ops' && e.slots.length) { L.push.apply(L, mdTable(['역할', '맡은 분', '확인', '살필 것'], e.slots.map(function (s) { return [ED.roleLabel(s.role) + (s.note ? ' · ' + s.note : ''), ED.slotWho(db, s) || '아직 없음', s.volId ? ED.labelIn(ED.CONFIRMS, s.state) : '', ED.slotIssues(db, e, s, idx).text.join(' / ')]; }))); L.push(''); }
      });
    }
    L.push('## ' + y + ' 결산', '', '> [!summary] 편성 ' + won(t.planned) + ' · 쓴 돈 ' + won(t.spent) + ' · 남은 돈 ' + won(t.left) + ' · ' + t.label, '');
    if (list.length) { L.push.apply(L, mdTable(['부서', '편성', '청구', '쓴 돈', '남은 돈', '사용률'], ED.byDept(db, list).map(function (d) { return [d.label, won(d.s.planned), won(d.s.requested), won(d.s.spent), won(d.s.left), d.s.label]; }))); L.push(''); }
    var box = function (kind, name, a, f) { if (a.length) L.push('> [!' + kind + '] ' + name, a.map(function (b) { return '> - ' + cell(ED.deptLabel(db, b.dept) + ' · ' + b.title + ' · ' + f(b)); }).join('\n'), ''); };
    box('danger', '예산을 넘은 항목', list.filter(function (b) { return ED.useState(b.planned, b.spent).level === 'over'; }), function (b) { return won(b.planned) + ' → ' + won(b.spent); });
    box('warning', '영수증이 없는 지출', list.filter(ED.receiptMissing), function (b) { return won(b.spent); });
    box('todo', '정산 전', list.filter(ED.unsettled), function (b) { return ED.labelIn(ED.BSTATUSES, b.status); });
    L.push('## ' + (y + 1) + ' 예산안', '', '> [!abstract] ' + won(ns.prev) + ' → ' + won(ns.next) + ' (' + sign(ns.pct) + '%)', '');
    if (rows.length) { L.push.apply(L, mdTable(['부서', '분류', '항목', y + ' 편성', (y + 1) + ' 안', '차이'], rows.map(function (r) { return [ED.deptLabel(db, r.dept), r.category, r.title, won(r.prev), won(r.amount), won(r.diff)]; }))); L.push(''); }
    if (k === 'meeting') L.push('## 이야기 나눈 것과 정한 것', '', '- ', '- ', '- ', '', '## 이어서 할 일', '', '- [ ] ', '');
    L.push('## 연결', '', '- ' + wiki('교육부서'), '- ' + wiki(y + ' 교육부서 결산'), '- ' + wiki((y + 1) + ' 교육부서 예산안'));
    return ED.scrub(L.join('\n')) + '\n';
  }

  /* ---------------------------------------------------------- 캘린더 */
  function icsEsc(s) { return ED.scrub(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n'); }
  function bytes(c) { var n = c.codePointAt(0); return n < 0x80 ? 1 : n < 0x800 ? 2 : n < 0x10000 ? 3 : 4; }
  function fold(line) { var out = '', n = 0; Array.from(line).forEach(function (c) { var b = bytes(c); if (n + b > 74) { out += '\r\n '; n = 1; } out += c; n += b; }); return out; }
  function ics(db, events) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//church-apps//edu-ops//KO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:교육부서 행사'], st = ED.nowIso().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z'), d8 = function (s) { return s.replace(/-/g, ''); };
    events.forEach(function (e) {
      L.push('BEGIN:VEVENT', 'UID:' + e.id + '@edu-ops', 'DTSTAMP:' + st);
      if (ED.isMulti(e) || !e.time) L.push('DTSTART;VALUE=DATE:' + d8(e.start), 'DTEND;VALUE=DATE:' + d8(ED.addDays(e.end, 1)));
      else { L.push('DTSTART:' + d8(e.start) + 'T' + e.time.replace(':', '') + '00'); L.push(e.endTime && e.endTime > e.time ? 'DTEND:' + d8(e.start) + 'T' + e.endTime.replace(':', '') + '00' : 'DURATION:PT1H'); }
      L.push('SUMMARY:' + icsEsc(ED.eventTitle(e) + ' (' + ED.deptLabel(db, e.dept) + ')')); if (e.place) L.push('LOCATION:' + icsEsc(e.place));
      if (ED.isMulti(e) && ED.timeText(e)) L.push('DESCRIPTION:' + icsEsc('시간 ' + ED.timeText(e)));
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR'); return L.map(fold).join('\r\n') + '\r\n';
  }

  /* ---------------------------------------------------------- 백업 봉투 (사진 포함, 잠금 제외) */
  function backupObj(db, photos) {
    var o = JSON.parse(JSON.stringify(db)); o.exportedAt = ED.nowIso(); o.settings.lock = { enabled: false, hash: '', salt: '', after: 5 }; o.photos = {};
    db.budgets.forEach(function (b) { b.photos.forEach(function (p) { if (photos && isPhoto(photos[p.id])) o.photos[p.id] = photos[p.id]; }); });
    return o;
  }
  function isBackup(o) { return ED.isObj(o) && o.app === 'edu-ops' && Array.isArray(o.events) && Array.isArray(o.budgets); }
  function readBackup(o) {
    if (!isBackup(o)) return null; var db = ED.normalize(o), ph = {}, src = ED.isObj(o.photos) ? o.photos : {}, lost = 0;
    db.budgets.forEach(function (b) { b.photos = b.photos.filter(function (p) { var ok = Object.prototype.hasOwnProperty.call(src, p.id) && isPhoto(src[p.id]); if (ok) ph[p.id] = src[p.id]; else lost++; return ok; }); });
    return { db: db, photos: ph, lost: lost };
  }

  ED.Reports = { safeName: safeName, org: org, place: place, names: names, chatText: chatText, reportHtml: reportHtml, receiptList: receiptList, receiptsHtml: receiptsHtml, isPhoto: isPhoto, csvCell: csvCell, budgetCSV: budgetCSV, nextCSV: nextCSV, rosterCSV: rosterCSV, volunteerCSV: volunteerCSV,
    markdown: markdown, ics: ics, backupObj: backupObj, isBackup: isBackup, readBackup: readBackup };
})(typeof window !== 'undefined' ? window : globalThis);

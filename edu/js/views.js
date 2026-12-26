/* =========================================================================
   교육부서 운영 1.0 — views (화면 HTML 문자열)
   모든 사용자·파일 자료는 esc()를 거칩니다.
   data-act = 누름, data-act-change = 값 바뀜, data-bind = 적는 대로 저장, data-photo = 사진을 나중에 채움
   ========================================================================= */
(function (root) {
  'use strict';
  var ED = root.ED, esc = ED.esc, I = ED.icon, won = ED.won;
  var A = function () { return ED.App; };
  function lead(db) { return db.settings.mode === 'dept'; }

  /* ================================================================ 작은 조각 */
  function sectionHead(t, aside) { return '<div class="sec-head"><h2>' + t + '</h2>' + (aside || '') + '</div>'; }
  function empty(icon, title, text, btn) { return '<div class="empty panel">' + I(icon, 'lg') + '<b>' + title + '</b><p>' + text + '</p>' + (btn || '') + '</div>'; }
  function field(label, html, cls) { return '<label class="field' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span>' + html + '</label>'; }
  function inp(name, val, o) { o = o || {}; return '<input class="input' + (o.cls ? ' ' + o.cls : '') + '" type="' + (o.type || 'text') + '" name="' + name + '" value="' + esc(val) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.list ? ' list="' + o.list + '"' : '') + ' autocomplete="off"' + (o.mode ? ' inputmode="' + o.mode + '"' : '') + (o.focus ? ' autofocus' : '') + '>'; }
  function money(name, val, ph) { return '<span class="money-wrap"><input class="input money" type="text" inputmode="numeric" name="' + name + '" value="' + (val ? ED.comma(val) : '') + '" placeholder="' + (ph || '0') + '" autocomplete="off"><i>원</i></span>'; }
  function area(name, val, ph, rows) { return '<textarea class="textarea" name="' + name + '" rows="' + (rows || 3) + '" placeholder="' + esc(ph || '') + '">' + esc(val) + '</textarea>'; }
  function select(name, list, cur, attr) { return '<select class="select"' + (name ? ' name="' + name + '"' : '') + (attr || '') + '>' + list.map(function (o) { return '<option value="' + esc(o.k) + '"' + (String(o.k) === String(cur) ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join('') + '</select>'; }
  function radios(name, list, cur) { return '<div class="chips">' + list.map(function (o) { return '<label class="chip"><input type="radio" name="' + name + '" value="' + esc(o.k) + '"' + (o.k === cur ? ' checked' : '') + '>' + esc(o.label) + '</label>'; }).join('') + '</div>'; }
  function checks(name, list, cur) { return '<div class="chips">' + list.map(function (o) { return '<label class="chip"><input type="checkbox" data-multi name="' + name + '" value="' + esc(o.k) + '"' + (cur.indexOf(o.k) >= 0 ? ' checked' : '') + '>' + esc(o.label) + '</label>'; }).join('') + '</div>'; }
  function toggle(name, title, small, on, attr) { return '<label class="toggle-row"><span><b>' + title + '</b>' + (small ? '<small>' + small + '</small>' : '') + '</span><span class="switch"><input type="checkbox"' + (name ? ' name="' + name + '"' : '') + (on ? ' checked' : '') + (attr || '') + '><span></span></span></label>'; }
  function seg(act, cur, opts) { return '<div class="seg" role="group">' + opts.map(function (o) { return '<button type="button" data-act="' + act + '" data-v="' + esc(o.v) + '" aria-pressed="' + (String(o.v) === String(cur)) + '">' + esc(o.label) + '</button>'; }).join('') + '</div>'; }
  function chipRow(act, cur, opts) { return '<div class="chips scroll" role="group">' + opts.map(function (o) { return '<button class="chip" type="button" data-act="' + act + '" data-v="' + esc(o.k) + '" aria-pressed="' + (o.k === cur) + '">' + esc(o.label) + (o.n != null ? ' <b>' + o.n + '</b>' : '') + '</button>'; }).join('') + '</div>'; }
  function navRow(href, icon, title, meta) { return '<li><a class="item" href="' + href + '"><span class="ico">' + I(icon) + '</span><span class="main"><span class="title">' + title + '</span><span class="meta">' + meta + '</span></span><span class="end">' + I('right') + '</span></a></li>'; }
  function actRow(act, icon, title, meta, extra) { return '<li><button class="item" type="button" data-act="' + act + '"' + (extra || '') + '><span class="ico">' + I(icon) + '</span><span class="main"><span class="title">' + title + '</span><span class="meta">' + meta + '</span></span><span class="end">' + I('right') + '</span></button></li>'; }
  function dateBlock(iso) { var d = ED.parseISO(iso); return '<span class="date-block"><b>' + d.getDate() + '</b><small>' + (d.getMonth() + 1) + '월 ' + ED.WD[d.getDay()] + '</small></span>'; }
  function tag(cls, t) { return '<span class="tag ' + cls + '">' + esc(t) + '</span>'; }
  function statusTag(ev) { var s = ED.infoIn(ED.STATUSES, ev.status); return tag(s.cls, s.label); }
  function bTag(b) { var s = ED.infoIn(ED.BSTATUSES, b.status); return tag(s.cls, s.label); }
  function bar(pct, cls, label) { return '<span class="meter ' + (cls || '') + '" role="img" aria-label="' + esc(label || pct + '%') + '"><i style="width:' + Math.max(0, Math.min(100, Math.round(pct) || 0)) + '%"></i></span>'; }
  function depts(db) { return ED.shownDepts(db).map(function (d) { return { k: d.k, label: d.label }; }); }
  function deptField(db, cur) { if (lead(db)) return '<input type="hidden" name="dept" value="' + esc(db.settings.dept) + '">'; var L = depts(db); if (cur && !L.some(function (d) { return d.k === cur; })) L.push({ k: cur, label: ED.deptLabel(db, cur) }); return field('부서', select('dept', L, cur || ED.defaultDept(db))); }
  function deptChips(db, act, cur, list) {
    if (lead(db)) return '';
    var L = db.settings.depts.filter(function (d) { return list.some(function (x) { return x.dept === d.k; }); }); if (L.length < 2 && cur === 'all') return '';
    return chipRow(act, cur, [{ k: 'all', label: '모든 부서' }].concat(L));
  }

  /* ================================================================ 머리띠 */
  function band(title, back, aside) {
    var app = A();
    return '<header class="band bar-band">' + (back ? '<a class="icon-btn" href="' + back + '" aria-label="뒤로">' + I('left') + '</a>' : '') + '<h1>' + title + '</h1>' + (aside != null ? aside : (app.seasonFixed ? '' : '<span class="lit">' + esc(app.season.label) + '</span>')) + '</header>';
  }
  function homeBand(btn) {
    var app = A(), s = app.season, db = app.db, x = db.settings;
    return '<header class="band home-band"><div class="hm-top"><span>' + esc([x.church, lead(db) ? ED.deptLabel(db, x.dept) : ''].filter(Boolean).join(' · ') || '교육부서') + '</span>' + (app.seasonFixed ? '' : '<span class="lit">' + esc(s.label) + '</span>') + '</div>' +
      (btn ? board(db) + '<button class="band-btn" type="button" data-act="new-event">' + I('plus') + '행사 만들기</button>' : '<h1>교육부서 운영</h1>') + '</header>';
  }
  /* 현황판: 앞으로 4주 일정과 올해 예산 */
  function board(db) {
    var t = ED.todayISO(), from = ED.addDays(t, -ED.parseISO(t).getDay()), evs = ED.scope(db).events, h = '';
    for (var i = 0; i < 28; i++) {
      var d = ED.addDays(from, i), on = evs.filter(function (e) { return e.start <= d && e.end >= d; }), dt = ED.parseISO(d).getDate();
      var c = (on.length ? 'ev' : '') + (d === t ? ' now' : '') + (d < t ? ' past' : ''), txt = (dt === 1 || !i ? '<small>' + (ED.parseISO(d).getMonth() + 1) + '월</small>' : '') + dt;
      h += on.length ? '<a class="' + c + '" href="' + (on.length > 1 ? '#/events' : '#/e/' + esc(on[0].id)) + '" aria-label="' + esc(ED.fmtMD(d) + ' ' + on.map(ED.eventTitle).join(', ')) + '">' + txt + '</a>' : '<span class="' + c + '"' + (d === t ? ' aria-label="오늘 ' + dt + '일"' : '') + '>' + txt + '</span>';
    }
    var y = db.settings.fiscalYear, m = ED.sum(ED.ofYear(ED.scope(db).budgets, y)), r = m.planned ? Math.round(m.spent / m.planned * 100) : 0;
    return '<section class="board"><h1>앞으로 4주</h1><div class="bd-cal"><b>일</b><b>월</b><b>화</b><b>수</b><b>목</b><b>금</b><b>토</b>' + h + '</div>' +
      (m.planned ? '<a class="bd-money" href="#/budget"><span><b>' + y + '년 예산 ' + r + '% 씀</b><small>남은 돈 ' + ED.won(m.planned - m.spent) + '</small></span><i class="bd-bar"><i style="width:' + Math.min(100, r) + '%"></i></i></a>' : '') + '</section>';
  }
  function page(head, body, cls) { return head + '<main class="view' + (cls ? ' ' + cls : '') + '">' + body + '</main>'; }
  function addBtn(act, label, extra) { return '<button class="band-add" type="button" data-act="' + act + '"' + (extra || '') + '>' + I('plus', 'sm') + label + '</button>'; }

  /* ================================================================ 처음 화면 */
  function onboarding() {
    var db = A().db;
    return '<div class="onboard"><div class="ob-mark">' + I('flag', 'lg') + '</div><h2>교육부서 일을 한곳에서</h2><p>행사 준비, 예산과 영수증, 봉사자 배정을 챙겨 드립니다. 모든 기록은 이 기기 안에만 저장되고, 인터넷이 없어도 열립니다.</p>' +
      '<form class="panel ob-form" data-form="onboard"><div class="field"><span>어떻게 쓰시나요</span>' + radios('mode', [{ k: 'all', label: '전체를 맡은 교역자' }, { k: 'dept', label: '한 부서 담당' }], 'all').replace('class="chips"', 'class="chips" data-ob-mode') + '</div>' +
      '<div class="ob-dept" hidden>' + field('맡은 부서', select('dept', depts(db).filter(function (d) { return d.k !== 'edu'; }), 'elementary')) + '</div>' +
      field('이름과 직분', inp('pastor', db.settings.pastor, { ph: '예: 홍길동 전도사' })) + field('교회 이름', inp('church', db.settings.church, { ph: '예: 예시교회' })) +
      '<button class="btn primary block" type="submit">시작하기</button></form>' +
      '<div class="ob-alt"><button class="btn" type="button" data-act="sample">' + I('eye') + '예시로 둘러보기</button><label class="btn file-btn">' + I('inbox') + '받은 부서 파일·백업 열기<input type="file" accept=".json,application/json" data-act-change="open-file" hidden></label></div></div>';
  }

  /* ================================================================ 홈 */
  function dueText(x) { return x.days < 0 ? (-x.days) + '일 지남' : x.days === 0 ? '오늘까지' : x.days === 1 ? '내일까지' : ED.fmtShortW(x.task.due) + '까지'; }
  function taskRow(ev, t, o) {
    o = o || {}; var d = t.due ? ED.daysBetween(ED.todayISO(), t.due) : null, cls = t.done || d == null ? '' : d < 0 ? 'late' : d <= 1 ? 'soon' : '';
    var when = t.done ? (t.doneAt ? ED.fmtShort(t.doneAt) + ' 마침' : '마침') : t.due ? dueText({ task: t, days: d }) + (o.event || t.lead == null ? '' : ' · ' + ED.leadLabel(t.lead)) : '기한 없음';
    return '<li class="task-row ' + cls + (t.done ? ' done' : '') + '"><label class="check big"><input type="checkbox" data-act-change="task" data-id="' + esc(ev.id) + '" data-sub="' + esc(t.id) + '"' + (t.done ? ' checked' : '') + ' aria-label="' + esc(t.text) + ' 마침"><span></span></label>' +
      (o.event ? '<a class="task-main" href="#/e/' + esc(ev.id) + '">' : '<button class="task-main" type="button" data-act="edit-task" data-id="' + esc(ev.id) + '" data-sub="' + esc(t.id) + '">') + '<b>' + esc(t.text) + '</b><small><em>' + esc(when) + '</em>' + (o.event ? ' · ' + esc(ED.eventTitle(ev)) : '') + '</small>' + (o.event ? '</a>' : '</button>') + '</li>';
  }
  function peopleText(p) { return [p.open ? '정할 자리 ' + p.open + '곳' : '', p.clash ? '날짜가 겹치는 분 ' + p.clash + '명' : ''].filter(Boolean).join(' · '); }
  function eventRow(db, ev, idx) {
    var p = ED.progress(ev), q = ED.eventPeople(db, ev, idx);
    return '<li><a class="item ev-item" href="#/e/' + esc(ev.id) + '">' + dateBlock(ev.start) + '<span class="main"><span class="title">' + esc(ED.eventTitle(ev)) + '</span><span class="meta">' + esc([lead(db) ? '' : ED.deptLabel(db, ev.dept), ED.isMulti(ev) ? ED.nights(ev) : '', ED.timeText(ev), ev.place].filter(Boolean).join(' · ')) + '</span>' +
      '<span class="ev-facts">' + (p.total ? '<span>준비 ' + p.done + '/' + p.total + '</span>' : '') + (q.need ? '<span' + (ev.status !== 'done' && (q.open || q.clash) ? ' class="warn"' : '') + '>사람 ' + (q.need - q.open) + '/' + q.need + (ev.status !== 'done' && q.clash ? ' · 겹침 ' + q.clash : '') + '</span>' : '') + '</span></span>' +
      '<span class="end col">' + statusTag(ev) + (ev.status !== 'done' ? '<b class="dday">' + ED.dday(ev.start) + '</b>' : '') + '</span></a></li>';
  }
  function home() {
    var app = A(), db = app.db, s = db.settings, out = [];
    if (!s.onboarded && !ED.hasData(db)) return homeBand(false) + '<main class="view">' + onboarding() + '</main>';
    var t = ED.today(db), idx = ED.bookings(db), n = app.ui.allTasks ? t.tasks.length : 6;
    if (!s.church && !s.pastor && ED.hasData(db)) out.push('<a class="notice" href="#/settings">' + I('edit') + '<span>교회 이름과 담당자 이름을 적어 주세요. 문자와 보고서에 들어갑니다.</span>' + I('right') + '</a>');
    out.push(root.Family ? Family.tipHtml('edu', I, ED.now()) : '');
    out.push(sectionHead('오늘 할 일', t.tasks.length ? '<span class="count">' + (t.late ? '지난 것 ' + t.late + ' · ' : '') + '이번 주까지 ' + t.tasks.length + '</span>' : ''));
    out.push(t.tasks.length ? '<ul class="list panel tasks">' + t.tasks.slice(0, n).map(function (x) { return taskRow(x.ev, x.task, { event: true }); }).join('') + '</ul>' + (t.tasks.length > 6 ? '<button class="btn ghost" type="button" data-act="all-tasks">' + (app.ui.allTasks ? '접기' : '모두 보기 (' + t.tasks.length + ')') + '</button>' : '')
      : '<div class="panel calm">' + I('check', 'lg') + '<span>이번 주까지 챙길 준비가 없습니다.</span></div>');
    if (t.people.length) out.push(sectionHead('봉사자를 정해 주세요') + '<ul class="list panel">' + t.people.slice(0, 4).map(function (x) { return '<li><a class="item" href="#/e/' + esc(x.ev.id) + '?to=people"><span class="ico due">' + I('users') + '</span><span class="main"><span class="title">' + esc(ED.eventTitle(x.ev)) + '</span><span class="meta wrap">' + esc(ED.fmtShortW(x.ev.start) + ' · ' + peopleText(x.p)) + '</span></span><span class="end">' + I('right') + '</span></a></li>'; }).join('') + '</ul>');
    if (t.receipts.length) out.push(sectionHead('영수증을 챙겨 주세요', t.receipts.length > 3 ? '<a class="link" href="#/budget?f=todo">모두 ' + t.receipts.length + '건</a>' : '') + '<ul class="list panel">' + t.receipts.slice(0, 3).map(function (b) { return '<li><a class="item" href="#/b/' + esc(b.id) + '"><span class="ico due">' + I('receipt') + '</span><span class="main"><span class="title">' + esc(b.title) + '</span><span class="meta">' + esc([lead(db) ? '' : ED.deptLabel(db, b.dept), won(b.spent), b.date ? ED.fmtShort(b.date) : ''].filter(Boolean).join(' · ')) + '</span></span><span class="end">' + I('right') + '</span></a></li>'; }).join('') + '</ul>');
    if (t.finish.length) out.push(sectionHead('끝난 행사 마무리') + '<ul class="list panel">' + t.finish.slice(0, 3).map(function (e) { return '<li class="item flat"><span class="main"><a class="title" href="#/e/' + esc(e.id) + '">' + esc(ED.eventTitle(e)) + '</a><span class="meta">' + esc(ED.relDay(e.end)) + '에 끝났습니다</span></span><span class="end"><button class="btn" type="button" data-act="event-done" data-id="' + esc(e.id) + '">완료로</button></span></li>'; }).join('') + '</ul>');
    out.push(sectionHead('다가오는 행사', t.upcoming.length > 4 ? '<a class="link" href="#/events">모두 ' + t.upcoming.length + '건</a>' : ''));
    out.push(t.next.length ? '<ul class="list panel">' + t.next.map(function (e) { return eventRow(db, e, idx); }).join('') + '</ul>' : empty('calendar', '잡힌 행사가 없습니다', '위의 "행사 만들기"를 누르고 성탄 발표회나 성경학교 같은 틀을 고르면 준비 일정이 저절로 채워집니다.'));
    if (root.Family && Family.backupDue(s.lastBackupAt, ED.hasData(db), ED.now())) out.push('<button class="notice warn" type="button" data-act="' + (s.lock.enabled ? 'backup-enc' : 'backup') + '">' + I('alert') + '<span>' + (s.lastBackupAt ? '마지막 백업이 ' + ED.relDay(s.lastBackupAt) + '입니다' : '아직 백업한 적이 없습니다') + '. 눌러서 백업 파일을 받아 두세요.</span>' + I('download') + '</button>');
    if (app.installPrompt) out.push('<button class="notice" type="button" data-act="install">' + I('install') + '<span>홈 화면에 설치하면 앱처럼 바로 열립니다</span>' + I('right') + '</button>');
    out.push('<p class="saved-note">' + I('lock', 'sm') + ' 모든 기록은 ' + esc(app.storeLabel()) + '에만 저장됩니다</p>');
    return homeBand(true) + '<main class="view hm">' + out.join('') + '</main>';
  }

  /* ================================================================ 행사 목록 */
  function events() {
    var app = A(), db = app.db, u = app.ui.events, all = ED.scope(db).events, sc = ED.scope(db, u.dept).events, t = ED.todayISO(), idx = ED.bookings(db);
    var f = { next: function (e) { return e.status !== 'done' && e.end >= t; }, past: function (e) { return e.status === 'done' || e.end < t; } }[u.tab];
    var q = u.q.trim().toLowerCase(), list = sc.filter(f).filter(function (e) { return !q || (e.title + ' ' + e.place + ' ' + e.leader).toLowerCase().indexOf(q) >= 0; }).sort(ED.byStart); if (u.tab === 'past') list.reverse();
    var month = '', html = '';
    list.forEach(function (e) { var m = e.start.slice(0, 7); if (m !== month) { html += (month ? '</ul>' : '') + '<h3 class="month">' + m.slice(0, 4) + '년 ' + Number(m.slice(5)) + '월</h3><ul class="list panel">'; month = m; } html += eventRow(db, e, idx); });
    return page(band('행사', '', addBtn('new-event', '만들기')), seg('events-tab', u.tab, [{ v: 'next', label: '다가오는 ' + sc.filter(function (e) { return e.status !== 'done' && e.end >= t; }).length }, { v: 'past', label: '지난 행사' }]) + deptChips(db, 'events-dept', u.dept, all) +
      (all.length > 6 ? '<div class="search">' + I('search') + '<input class="input" id="events-q" type="search" value="' + esc(u.q) + '" placeholder="행사·장소·담당 찾기" aria-label="행사 찾기"></div>' : '') +
      (list.length ? html + '</ul>' : empty('calendar', u.tab === 'next' ? '다가오는 행사가 없습니다' : '지난 행사가 없습니다', u.tab === 'next' ? '틀을 고르면 "8주 전, 4주 전, 1주 전"에 할 일이 저절로 잡힙니다.' : '행사를 마치면 여기에 모입니다.', u.tab === 'next' ? '<button class="btn primary" type="button" data-act="new-event">' + I('plus') + '행사 만들기</button>' : '')));
  }

  /* ================================================================ 행사 한 건 */
  function slotRow(db, ev, s, idx) {
    var r = ED.slotIssues(db, ev, s, idx), who = ED.slotWho(db, s), id = ' data-id="' + esc(ev.id) + '" data-sub="' + esc(s.id) + '"';
    return '<li class="slot' + (r.open ? ' open' : '') + '"><div class="slot-top"><button class="slot-role" type="button" data-act="edit-slot"' + id + '><b>' + esc(ED.roleLabel(s.role)) + '</b><small>' + esc([s.note, s.days.length ? s.days.map(ED.fmtShortW).join(', ') : ''].filter(Boolean).join(' · ') || '눌러서 고치기') + '</small></button>' +
      '<button class="btn' + (who && !r.open ? '' : ' primary') + ' slot-who" type="button" data-act="pick-vol"' + id + '>' + (who ? esc(who) : I('userplus', 'sm') + '정하기') + '</button></div>' +
      (r.text.length ? '<p class="slot-warn">' + I('alert', 'sm') + '<span>' + r.text.map(esc).join('<br>') + '</span></p>' : '') +
      (who ? '<div class="slot-state"><div class="seg" role="group" aria-label="' + esc(who) + ' 확인">' + ED.CONFIRMS.map(function (c) { return '<button type="button" class="c-' + c.k + '" data-act="slot-state"' + id + ' data-v="' + c.k + '" aria-pressed="' + (s.state === c.k) + '">' + c.label + '</button>'; }).join('') + '</div>' + (s.sentAt ? '<small>' + esc(ED.fmtShort(s.sentAt)) + ' 문자</small>' : '') + '</div>' : '') + '</li>';
  }
  function budgetRow(db, b, o) {
    o = o || {}; var u = ED.useState(b.planned, b.spent), miss = ED.receiptMissing(b), ev = o.event ? null : ED.byId(db.events, b.eventId);
    return '<li><a class="item b-item" href="#/b/' + esc(b.id) + '"><span class="main"><span class="title">' + esc(b.title) + '</span><span class="meta">' + esc([lead(db) ? '' : ED.deptLabel(db, b.dept), b.category, ev ? ED.eventTitle(ev) : ''].filter(Boolean).join(' · ')) + '</span>' +
      '<span class="b-money"><span>' + (b.planned ? '편성 ' + esc(won(b.planned)) : '편성 금액을 적어 주세요') + '</span>' + (b.spent ? '<b>' + esc(won(b.spent)) + ' 씀</b>' : '') + '</span>' + (b.spent ? bar(b.planned ? u.rate : 100, u.level, '사용률 ' + u.rate + '%') : '') +
      '<span class="tags">' + bTag(b) + (u.level === 'over' ? tag('urgent', u.label) : u.level === 'warn' && b.spent ? tag('due', u.label) : '') + (miss ? tag('due', '영수증 없음') : b.photos.length ? tag('ok', '사진 ' + b.photos.length + '장') : b.remotePhoto ? tag('ok', '담당자에게 사진 있음') : '') + '</span></span><span class="end">' + I('right') + '</span></a></li>';
  }
  function eventView(ev) {
    var db = A().db, idx = ED.bookings(db), p = ED.progress(ev), q = ED.eventPeople(db, ev, idx), bs = db.budgets.filter(function (b) { return b.eventId === ev.id; }), bt = ED.sum(bs), id = ' data-id="' + esc(ev.id) + '"', T = ED.sortedTasks(ev), showDone = A().ui.showDone;
    var doneT = T.filter(function (t) { return t.done; }), openT = T.filter(function (t) { return !t.done; }), texts = ED.textTargets(db, ev);
    return page(band(esc(ED.eventTitle(ev)), '#/events', '<button class="icon-btn" type="button" data-act="event-more"' + id + ' aria-label="더 보기">' + I('more') + '</button>'),
      '<section class="panel ev-head"><div class="ev-when">' + dateBlock(ev.start) + '<div><b>' + esc(ED.whenText(ev)) + '</b><span>' + esc([ED.nights(ev), ED.timeText(ev), ev.place].filter(Boolean).join(' · ') || '시간·장소를 적어 주세요') + '</span></div><strong>' + (ev.status === 'done' ? '' : ED.dday(ev.start)) + '</strong></div>' +
      '<p class="ev-sub">' + esc([ED.deptLabel(db, ev.dept), ev.leader ? '담당 ' + ev.leader : ''].filter(Boolean).join(' · ')) + '</p>' + (ev.desc ? '<p class="ev-desc">' + esc(ev.desc) + '</p>' : '') +
      seg('ev-status', ev.status, ED.STATUSES.map(function (s) { return { v: s.k, label: s.label }; })).replace(/data-act="ev-status"/g, 'data-act="ev-status"' + id) +
      '<button class="btn" type="button" data-act="edit-event"' + id + '>' + I('edit') + '날짜·시간·장소 고치기</button></section>' +
      sectionHead('준비할 일', p.total ? '<span class="count">' + p.done + '/' + p.total + '</span>' : '') + (p.total ? bar(p.pct, 'ok', '준비 ' + p.pct + '%') : '') +
      '<section class="panel">' + (openT.length ? '<ul class="list tasks">' + openT.map(function (t) { return taskRow(ev, t); }).join('') + '</ul>' : '<p class="calm small">' + (p.total ? '준비를 모두 마쳤습니다.' : '할 일을 적어 보세요.') + '</p>') +
      (doneT.length ? '<button class="fold" type="button" data-act="show-done">' + (showDone ? '마친 일 접기' : '마친 일 ' + doneT.length + '가지 보기') + I('down', 'sm') + '</button>' + (showDone ? '<ul class="list tasks">' + doneT.map(function (t) { return taskRow(ev, t); }).join('') + '</ul>' : '') : '') +
      '<form class="add-row" data-form="add-task"' + id + '><input class="input" name="text" placeholder="할 일 더하기" aria-label="할 일" autocomplete="off" maxlength="200"><button class="btn" type="submit">' + I('plus') + '더하기</button></form></section>' +
      '<div id="ev-people"></div>' + sectionHead('맡은 분', q.need ? '<span class="count">' + (q.need - q.open) + '/' + q.need + (q.ok ? ' · 가능 ' + q.ok : '') + '</span>' : '') +
      '<section class="panel">' + (ev.slots.length ? '<ul class="list slots">' + ev.slots.map(function (s) { return slotRow(db, ev, s, idx); }).join('') + '</ul>' : '<p class="calm small">필요한 역할을 더해 주세요.</p>') +
      '<div class="pad acts"><button class="btn" type="button" data-act="add-slot"' + id + '>' + I('plus') + '역할 더하기</button>' + (texts.length ? '<button class="btn primary" type="button" data-act="text-all"' + id + '>' + I('message') + '한 분씩 문자 보내기</button>' : '') + '</div></section>' +
      sectionHead('예산', bs.length ? '<span class="count">' + esc(won(bt.spent)) + ' / ' + esc(won(bt.planned)) + '</span>' : '') + (bs.length ? '<ul class="list panel">' + bs.map(function (b) { return budgetRow(db, b, { event: true }); }).join('') + '</ul>' : '') +
      '<button class="btn" type="button" data-act="new-budget" data-event="' + esc(ev.id) + '">' + I('plus') + '이 행사의 지출 항목 더하기</button>' +
      sectionHead('알리기와 메모') + '<section class="panel form-panel">' + field('주보에 실을 한 줄 (선택)', '<input class="input" data-bind="ev.bulletin" data-id="' + esc(ev.id) + '" value="' + esc(ev.bulletin) + '" maxlength="200" placeholder="예: 신청은 각 부서 선생님께">') + '<p class="hint">주보 만들기로 보낼 때 이 한 줄만 함께 나갑니다.</p>' +
      field('나만 보는 메모', '<textarea class="textarea" rows="3" data-bind="ev.memo" data-id="' + esc(ev.id) + '" placeholder="단톡 공지·보고서·주보로 나가지 않습니다">' + esc(ev.memo) + '</textarea>') + (lead(db) ? '<p class="hint">교역자에게 보내는 부서 파일에는 함께 들어갑니다.</p>' : '') +
      '<button class="btn" type="button" data-act="chat-event"' + id + '>' + I('share') + '단톡방에 이 행사 알리기</button></section>');
  }

  /* ================================================================ 예산 */
  function yearPick(db, y) { return '<label class="year-pick"><span class="sr-only">회계연도</span>' + select('', ED.years(db).map(function (v) { return { k: v, label: v + '년' }; }), y, ' data-act-change="year"') + '</label>'; }
  var BF = [{ k: 'all', label: '전체' }, { k: 'todo', label: '챙길 것' }].concat(ED.BSTATUSES);
  function todoB(b) { return ED.receiptMissing(b) || ED.unsettled(b) || ED.useState(b.planned, b.spent).level === 'over'; }
  function sumCard(t) {
    return '<section class="panel sum-card"><div class="sum3"><div><span>편성</span><b>' + won(t.planned) + '</b></div><div><span>쓴 돈</span><b>' + won(t.spent) + '</b></div><div class="' + (t.left < 0 ? 'neg' : '') + '"><span>' + (t.left < 0 ? '넘은 돈' : '남은 돈') + '</span><b>' + won(Math.abs(t.left)) + '</b></div></div>' + bar(t.rate, t.level, '사용률 ' + t.rate + '%') + '<p class="hint">' + esc(['사용률 ' + t.rate + '%', t.over ? '넘은 항목 ' + t.over : '', t.missing ? '영수증 없음 ' + t.missing : '', t.unsettled ? '정산 전 ' + t.unsettled : ''].filter(Boolean).join(' · ')) + '</p></section>';
  }
  function budget() {
    var app = A(), db = app.db, u = app.ui.budget, y = db.settings.fiscalYear, all = ED.ofYear(ED.scope(db).budgets, y), head = band('예산', '', yearPick(db, y) + addBtn('new-budget', '항목'));
    var top = seg('budget-tab', u.tab, [{ v: 'list', label: '지출' }, { v: 'close', label: '결산' }, { v: 'next', label: (y + 1) + ' 예산안' }]) + deptChips(db, 'budget-dept', u.dept, u.tab === 'next' ? ED.nextRows(db, y) : all), sc = ED.ofYear(ED.scope(db, u.dept).budgets, y);
    if (u.tab === 'next') return page(head, top + nextView(db, y, u));
    if (!all.length) return page(head, top + empty('wallet', y + '년 예산이 없습니다', '항목을 하나씩 더하거나, 행사를 만들 때 예산 항목을 함께 넣을 수 있습니다.', '<button class="btn primary" type="button" data-act="new-budget">' + I('plus') + '첫 항목 더하기</button>'));
    if (u.tab === 'close') return page(head, top + closeView(db, y, sc, u));
    var q = u.q.trim().toLowerCase(), list = sc.filter(function (b) { return u.f === 'all' || (u.f === 'todo' ? todoB(b) : b.status === u.f); }).filter(function (b) { var e = ED.byId(db.events, b.eventId); return !q || (b.title + ' ' + b.category + ' ' + b.memo + ' ' + (e ? e.title : '')).toLowerCase().indexOf(q) >= 0; });
    return page(head, top + sumCard(ED.sum(sc)) + chipRow('budget-f', u.f, BF.map(function (f) { return { k: f.k, label: f.label, n: f.k === 'all' ? sc.length : sc.filter(function (b) { return f.k === 'todo' ? todoB(b) : b.status === f.k; }).length }; })) +
      (sc.length > 8 ? '<div class="search">' + I('search') + '<input class="input" id="budget-q" type="search" value="' + esc(u.q) + '" placeholder="항목·행사·메모 찾기" aria-label="예산 찾기"></div>' : '') +
      (list.length ? '<ul class="list panel">' + list.map(function (b) { return budgetRow(db, b); }).join('') + '</ul>' : '<div class="panel calm">' + I('check', 'lg') + '<span>' + (u.f === 'todo' ? '챙길 것이 없습니다.' : '해당하는 항목이 없습니다.') + '</span></div>'));
  }
  function closeView(db, y, list, u) {
    var t = ED.sum(list), grp = function (title, a, icon) { return a.length ? sectionHead(title, '<span class="count">' + a.length + '건</span>') + '<ul class="list panel">' + a.map(function (b) { return budgetRow(db, b); }).join('') + '</ul>' : ''; };
    return sumCard(t) + (lead(db) ? '' : sectionHead('부서마다') + '<ul class="list panel">' + ED.byDept(db, list).map(function (d) { return '<li><button class="item b-item" type="button" data-act="close-dept" data-v="' + esc(d.k) + '"><span class="main"><span class="title">' + esc(d.label) + '</span><span class="b-money"><span>편성 ' + esc(won(d.s.planned)) + '</span><b>' + esc(won(d.s.spent)) + ' 씀</b></span>' + bar(d.s.rate, d.s.level, '사용률 ' + d.s.rate + '%') + '<span class="meta">남은 돈 ' + esc(won(d.s.left)) + ' · ' + esc(d.s.label) + '</span></span><span class="end">' + I('right') + '</span></button></li>'; }).join('') + '</ul>') +
      grp('예산을 넘은 항목', list.filter(function (b) { return ED.useState(b.planned, b.spent).level === 'over'; })) + grp('영수증이 없는 지출', list.filter(ED.receiptMissing)) + grp('정산 전 (청구·승인)', list.filter(ED.unsettled)) +
      sectionHead('내보내기') + '<div class="share-grid"><button class="btn" type="button" data-act="print" data-v="close">' + I('print') + '결산 보고서</button><button class="btn" type="button" data-act="print-receipts">' + I('receipt') + '영수증 모음</button><button class="btn" type="button" data-act="csv" data-v="budget">' + I('download') + '엑셀용 CSV</button><button class="btn" type="button" data-act="budget-tab" data-v="next">' + I('right') + (y + 1) + ' 예산안</button></div>';
  }
  function diffText(d, p) { return d === 0 ? '전년과 같음' : (d > 0 ? '+' : '−') + won(Math.abs(d)) + ' (' + (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p) + '%)'; }
  function nextView(db, y, u) {
    var rows = ED.nextRows(db, y, u.dept), s = ED.nextSum(rows), last = '';
    if (!rows.length) return empty('wallet', (y + 1) + ' 예산안', y + '년 예산 항목이 있으면 그대로 옮겨 와 고칠 수 있습니다. 새 항목을 바로 적어도 됩니다.', '<button class="btn primary" type="button" data-act="new-plan">' + I('plus') + '새 항목 적기</button>');
    return '<section class="panel sum-card"><div class="sum3 two"><div><span>' + y + ' 편성</span><b>' + won(s.prev) + '</b></div><div><span>' + (y + 1) + ' 안</span><b id="next-total">' + won(s.next) + '</b></div></div><p class="next-diff ' + (s.diff > 0 ? 'up' : s.diff < 0 ? 'down' : '') + '" id="next-diff">' + esc(diffText(s.diff, s.pct)) + '</p>' +
      '<form class="bulk" data-form="bulk-next"><span>모든 항목을 전년보다</span><input class="input" name="pct" inputmode="text" value="' + esc(u.pct) + '" placeholder="5" aria-label="비율"><span>%</span><button class="btn" type="submit">적용</button><button class="btn ghost" type="button" data-act="next-reset">전년대로</button></form><p class="hint">줄이려면 -5처럼 적습니다.</p></section>' +
      rows.map(function (r) {
        var h = ''; if (r.dept !== last && !lead(db)) h = '<h3 class="month">' + esc(ED.deptLabel(db, r.dept)) + '</h3>'; last = r.dept;
        return h + '<section class="panel next-row" data-row="' + esc(r.id) + '"><div class="nr-top"><span><b>' + esc(r.title) + '</b><small>' + esc(r.category) + ' · ' + (r.src ? '전년 ' + esc(won(r.prev)) + (r.spent ? ', 쓴 돈 ' + esc(won(r.spent)) : '') : '새해에 새로 넣은 항목') + '</small></span>' + (r.src ? '' : '<button class="icon-btn" type="button" data-act="plan-del" data-id="' + esc(r.id) + '" aria-label="' + esc(r.title) + ' 지우기">' + I('trash') + '</button>') + '</div>' +
          '<div class="nr-edit">' + (r.prev ? '<button class="btn" type="button" data-act="next-step" data-id="' + esc(r.id) + '" data-v="-5">−5%</button>' : '') + '<span class="money-wrap"><input class="input money" inputmode="numeric" value="' + ED.comma(r.amount) + '" data-act-change="next-amount" data-id="' + esc(r.id) + '" aria-label="' + esc(r.title) + ' ' + (y + 1) + '년 금액"><i>원</i></span>' + (r.prev ? '<button class="btn" type="button" data-act="next-step" data-id="' + esc(r.id) + '" data-v="5">+5%</button>' : '') + '</div><small class="nr-diff ' + (r.diff > 0 ? 'up' : r.diff < 0 ? 'down' : '') + '">' + esc(r.src ? diffText(r.diff, r.pct) : '새 항목') + '</small></section>';
      }).join('') +
      '<button class="btn" type="button" data-act="new-plan">' + I('plus') + '새해에만 있는 항목 더하기</button><div class="share-grid"><button class="btn" type="button" data-act="print" data-v="close">' + I('print') + '예산안 인쇄</button><button class="btn" type="button" data-act="csv" data-v="next">' + I('download') + '엑셀용 CSV</button></div>' +
      '<section class="panel form-panel"><b>' + (y + 1) + ' 회계연도 시작</b><p class="hint">위 금액을 ' + (y + 1) + '년 편성액으로 옮기고, 앱이 보는 해를 ' + (y + 1) + '년으로 바꿉니다. ' + y + '년 기록은 그대로 남습니다. 0원인 항목은 옮기지 않습니다.</p><button class="btn primary" type="button" data-act="start-year">' + (y + 1) + '년 시작하기</button></section>';
  }
  function budgetView(b) {
    var app = A(), db = app.db, u = ED.useState(b.planned, b.spent), id = ' data-id="' + esc(b.id) + '"', i = ED.BSTATUSES.map(function (s) { return s.k; }).indexOf(b.status), ev = ED.byId(db.events, b.eventId), nx = ED.BSTATUSES[i + 1], line = function (l, v, cls) { return '<div class="' + (cls || '') + '"><dt>' + l + '</dt><dd>' + v + '</dd></div>'; };
    return page(band(esc(b.title), '#/budget', '<button class="icon-btn" type="button" data-act="budget-more"' + id + ' aria-label="더 보기">' + I('more') + '</button>'),
      '<section class="panel b-head"><ol class="bsteps">' + ED.BSTATUSES.map(function (s, k) { return '<li class="' + (k < i ? 'done' : k === i ? 'cur' : '') + '"><button type="button" data-act="b-status"' + id + ' data-v="' + s.k + '"' + (k === i ? ' aria-current="step"' : '') + '><span>' + (k < i ? I('check', 'sm') : k + 1) + '</span>' + s.label + '</button></li>'; }).join('') + '</ol>' +
      (nx ? '<button class="btn primary block" type="button" data-act="b-status"' + id + ' data-v="' + nx.k + '">' + { requested: '청구했어요', approved: '승인받았어요', settled: '정산을 마쳤어요' }[nx.k] + '</button>' : '') + '</section>' +
      '<section class="panel pad"><dl class="b-lines">' + line('편성', b.planned ? esc(won(b.planned)) : '아직 없음') + line('청구', b.requested ? esc(won(b.requested)) : '아직 없음') + line('쓴 돈', b.spent ? esc(won(b.spent)) + (b.date ? ' <small>' + esc(ED.fmtShortW(b.date)) + '</small>' : '') : '아직 없음') + line(u.left < 0 ? '넘은 돈' : '남은 돈', esc(won(Math.abs(u.left))), 'total' + (u.left < 0 ? ' neg' : '')) + '</dl>' + (b.spent ? bar(b.planned ? u.rate : 100, u.level) + '<p class="hint">사용률 ' + esc(u.label) + '</p>' : '') + '<button class="btn" type="button" data-act="edit-budget"' + id + '>' + I('edit') + '금액·내용 고치기</button></section>' +
      sectionHead('영수증', b.photos.length ? '<span class="count">' + b.photos.length + '장</span>' : '') +
      '<section class="panel form-panel">' + (ED.receiptMissing(b) ? '<p class="slot-warn">' + I('alert', 'sm') + '<span>돈을 썼는데 영수증이 없습니다.</span></p>' : '') + (b.photos.length ? '<div class="photos">' + b.photos.map(function (p, k) { return '<button type="button" data-act="photo-open"' + id + ' data-sub="' + esc(p.id) + '" aria-label="영수증 ' + (k + 1) + ' 크게 보기"><img data-photo="' + esc(p.id) + '" alt="영수증 ' + (k + 1) + '"></button>'; }).join('') + '</div>' : '') +
      '<div class="share-grid"><button class="btn primary" type="button" data-act="photo-add"' + id + ' data-v="camera">' + I('camera') + '영수증 찍기</button><button class="btn" type="button" data-act="photo-add"' + id + ' data-v="file">' + I('image') + '사진 고르기</button></div>' + toggle('', '종이 영수증을 냈습니다', '사진 없이 종이로 냈으면 켜 주세요', b.receipt, ' data-act-change="receipt"' + id) + (b.remotePhoto ? '<p class="hint">부서 담당자의 기기에 영수증 사진이 있습니다.</p>' : '') +
      '<p class="hint">사진은 이 기기와 백업 파일에만 있습니다. 부서 파일에는 "사진 있음" 표시만 들어갑니다.</p>' + (b.photos.length ? '<button class="btn" type="button" data-act="print-receipts"' + id + '>' + I('print') + 'A4로 인쇄</button>' : '') + '</section>' +
      ((ev || b.memo) ? sectionHead('함께 보기') + (ev ? '<ul class="list panel">' + eventRow(db, ev) + '</ul>' : '') + (b.memo ? '<p class="panel pad memo">' + esc(b.memo) + '</p>' : '') : ''));
  }

  /* ================================================================ 봉사자 */
  function volunteerRow(db, v, idx) {
    var w = ED.workload(idx, v.id, ED.todayISO());
    return '<li><a class="item" href="#/v/' + esc(v.id) + '"><span class="av">' + esc(v.name.slice(0, 1)) + '</span><span class="main"><span class="title">' + esc(v.name) + (v.active ? '' : ' ' + tag('rest', '쉼')) + '</span><span class="meta">' + esc([lead(db) ? '' : ED.deptLabel(db, v.dept), v.roles.map(ED.roleLabel).join('·') || '역할을 정해 주세요'].filter(Boolean).join(' · ')) + '</span></span><span class="end"><small>' + (w.count ? w.count + '번' : '아직') + '</small>' + I('right') + '</span></a></li>';
  }
  function people() {
    var app = A(), db = app.db, u = app.ui.people, all = ED.scope(db).volunteers, sc = ED.scope(db, u.dept).volunteers, idx = ED.bookings(db), q = u.q.trim().toLowerCase();
    var head = band('봉사자', '', addBtn('new-vol', '더하기')), top = seg('people-tab', u.tab, [{ v: 'list', label: '명단 ' + all.length }, { v: 'matrix', label: '배정표' }]);
    if (u.tab === 'matrix') return page(head, top + matrix(db, u, idx), app.wide ? 'wide' : '');
    var list = sc.filter(function (v) { return (!u.role || v.roles.indexOf(u.role) >= 0) && (!q || (v.name + ' ' + v.memo + ' ' + v.phone).toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return (b.active ? 1 : 0) - (a.active ? 1 : 0) || a.name.localeCompare(b.name, 'ko'); });
    if (!all.length) return page(head, top + empty('users', '봉사자 명단이 비어 있습니다', '이름과 할 수 있는 역할을 적어 두면, 행사마다 겹치지 않게 골고루 추천해 드립니다.', '<button class="btn primary" type="button" data-act="new-vol">' + I('userplus') + '첫 봉사자 더하기</button>'));
    return page(head, top + deptChips(db, 'people-dept', u.dept, all) + '<div class="toolbar"><div class="search">' + I('search') + '<input class="input" id="people-q" type="search" value="' + esc(u.q) + '" placeholder="이름 찾기" aria-label="이름 찾기"></div>' + select('', [{ k: '', label: '모든 역할' }].concat(ED.ROLES), u.role, ' data-act-change="people-role" aria-label="역할로 거르기"') + '</div>' +
      (list.length ? '<ul class="list panel">' + list.map(function (v) { return volunteerRow(db, v, idx); }).join('') + '</ul><p class="hint center">오른쪽 숫자는 최근 1년 동안 맡은 횟수입니다.</p>' : '<div class="panel calm"><span>찾는 분이 없습니다.</span></div>'));
  }
  function cellOf(db, e, s, idx) { var r = ED.slotIssues(db, e, s, idx), who = ED.slotWho(db, s); return { cls: r.open ? 'open' : r.off.length || r.doubles.length ? 'clash' : s.state === 'yes' ? 'yes' : 'ask', who: r.open ? (r.declined ? who + ' 어려움' : '아직 없음') : who, sub: r.off.length ? '못 오는 날' : r.doubles.length ? '겹침' : r.open ? '' : ED.labelIn(ED.CONFIRMS, s.state) }; }
  function matrix(db, u, idx) {
    var evs = ED.upcoming(ED.scope(db, u.dept).events).filter(function (e) { return e.slots.length; }), chips = deptChips(db, 'people-dept', u.dept, ED.scope(db).events);
    if (!evs.length) return chips + empty('calendar', '배정할 행사가 없습니다', '행사에 필요한 역할을 더하면 여기에 한눈에 보입니다.');
    var legend = '<p class="legend"><span class="mx yes">가능</span><span class="mx ask">확인 전</span><span class="mx clash">겹침·못 오는 날</span><span class="mx open">아직 없음</span></p>', link = function (e, s, c, role) { return '<a class="mx ' + c.cls + '" href="#/e/' + esc(e.id) + '?to=people">' + (role ? '<small>' + esc(ED.roleLabel(s.role)) + '</small>' : '') + '<b>' + esc(c.who) + '</b>' + (c.sub && c.cls === 'clash' ? '<em>' + c.sub + '</em>' : '') + '</a>'; };
    var out = '<div class="share-grid"><button class="btn" type="button" data-act="print" data-v="roster">' + I('print') + '배정표 인쇄</button><button class="btn" type="button" data-act="csv" data-v="roster">' + I('download') + '엑셀용 CSV</button></div>';
    if (!A().wide) return chips + legend + evs.map(function (e) { return '<section class="panel mx-card"><a class="mx-head" href="#/e/' + esc(e.id) + '"><b>' + esc(ED.eventTitle(e)) + '</b><small>' + esc(ED.whenText(e)) + '</small></a><div class="mx-grid">' + e.slots.map(function (s) { return link(e, s, cellOf(db, e, s, idx), true); }).join('') + '</div></section>'; }).join('') + out;
    var roles = ED.ROLES.filter(function (r) { return evs.some(function (e) { return e.slots.some(function (s) { return s.role === r.k; }); }); });
    return chips + legend + '<div class="mx-wrap panel"><table class="mx-table"><thead><tr><th>행사</th>' + roles.map(function (r) { return '<th>' + r.label + '</th>'; }).join('') + '</tr></thead><tbody>' + evs.map(function (e) { return '<tr><th><a href="#/e/' + esc(e.id) + '">' + esc(ED.eventTitle(e)) + '<small>' + esc(ED.isMulti(e) ? ED.fmtShortW(e.start) + '~' + ED.fmtShortW(e.end) : ED.fmtShortW(e.start)) + '</small></a></th>' + roles.map(function (r) { return '<td>' + e.slots.filter(function (s) { return s.role === r.k; }).map(function (s) { return link(e, s, cellOf(db, e, s, idx)); }).join('') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' + out;
  }
  function volunteerView(v) {
    var db = A().db, id = ' data-id="' + esc(v.id) + '"', idx = ED.bookings(db), t = ED.todayISO(), w = ED.workload(idx, v.id, t), books = [];
    db.events.forEach(function (e) { e.slots.forEach(function (s) { if (s.volId === v.id) books.push({ e: e, s: s }); }); });
    var up = books.filter(function (b) { return b.e.end >= t && b.e.status !== 'done'; }).sort(function (a, b) { return ED.byStart(a.e, b.e); }), past = books.filter(function (b) { return up.indexOf(b) < 0; }).sort(function (a, b) { return ED.byStart(b.e, a.e); }).slice(0, 12);
    var row = function (b) { var r = ED.slotIssues(db, b.e, b.s, idx); return '<li><a class="item" href="#/e/' + esc(b.e.id) + '?to=people">' + dateBlock(b.e.start) + '<span class="main"><span class="title">' + esc(ED.eventTitle(b.e)) + '</span><span class="meta wrap">' + esc([ED.roleLabel(b.s.role), b.s.note].filter(Boolean).join(' · ')) + '</span>' + (b.e.end >= t && r.text.length ? '<span class="meta wrap due-text">' + esc(r.text.join(' / ')) + '</span>' : '') + '</span><span class="end">' + tag(b.s.state === 'yes' ? 'ok' : b.s.state === 'no' ? 'urgent' : 'rest', ED.labelIn(ED.CONFIRMS, b.s.state)) + '</span></a></li>'; };
    return page(band(esc(v.name), '#/people', '<button class="icon-btn" type="button" data-act="vol-more"' + id + ' aria-label="더 보기">' + I('more') + '</button>'),
      '<section class="panel pad vol-head"><div class="vh-top"><span class="av lg">' + esc(v.name.slice(0, 1)) + '</span><div><b>' + esc(v.name) + '</b><span>' + esc(ED.deptLabel(db, v.dept)) + (v.active ? '' : ' · 지금은 쉼') + '</span><span>최근 1년 ' + w.count + '번' + (w.last ? ' · 마지막 ' + esc(ED.fmtShort(w.last)) : '') + '</span></div></div>' + (v.phone ? '<div class="share-grid"><a class="btn" href="tel:' + esc(ED.phoneDigits(v.phone)) + '">' + I('phone') + '전화</a><a class="btn" href="sms:' + esc(ED.phoneDigits(v.phone)) + '">' + I('message') + '문자</a></div>' : '<p class="hint">연락처를 적으면 문자를 바로 보낼 수 있습니다.</p>') +
      '<div class="tags">' + (v.roles.length ? v.roles.map(function (r) { return tag('new', ED.roleLabel(r)); }).join('') : tag('due', '할 수 있는 역할을 정해 주세요')) + '</div><button class="btn" type="button" data-act="edit-vol"' + id + '>' + I('edit') + '이름·역할·연락처 고치기</button></section>' +
      sectionHead('못 오는 날') + '<section class="panel form-panel">' + (v.off.length ? '<div class="chips">' + v.off.map(function (d) { return '<button class="chip" type="button" data-act="off-del"' + id + ' data-v="' + d + '" aria-label="' + esc(ED.fmtMD(d)) + ' 지우기">' + esc(ED.fmtShortW(d)) + I('x', 'sm') + '</button>'; }).join('') + '</div>' : '') + '<form class="off-form" data-form="add-off"' + id + '>' + field('부터', inp('from', '', { type: 'date' })) + field('까지 (하루면 비워 두기)', inp('to', '', { type: 'date' })) + '<button class="btn" type="submit">' + I('plus') + '못 오는 날 더하기</button></form></section>' +
      sectionHead('맡은 행사', '<span class="count">' + up.length + '건</span>') + (up.length ? '<ul class="list panel">' + up.map(row).join('') + '</ul>' : '<div class="panel calm small">앞으로 맡은 행사가 없습니다.</div>') + (past.length ? sectionHead('지난 섬김') + '<ul class="list panel">' + past.map(row).join('') + '</ul>' : '') +
      sectionHead('메모') + '<section class="panel form-panel"><textarea class="textarea" rows="2" data-bind="vol.memo"' + id + ' aria-label="메모" placeholder="나만 보는 메모">' + esc(v.memo) + '</textarea></section>');
  }

  /* ================================================================ 더보기 */
  function more() {
    var app = A(), db = app.db;
    return page(band('더보기', ''), '<ul class="list panel">' + navRow('#/exchange', 'send', lead(db) ? '교역자에게 보내기' : '부서 파일 주고받기', lead(db) ? '우리 부서 기록을 파일로 보내고 받기' : '부서 담당자의 기록을 받아 합치기') + navRow('#/export', 'share', '내보내기', '단톡 공지 · 보고서 인쇄 · 영수증 모음 · 엑셀 · 캘린더') + actRow('to-bulletin', 'church', '주보 만들기로 행사 보내기', '행사 소식을 주보 광고로') + actRow('to-finance', 'wallet', '교회 재정으로 지출 보내기', '청구·정산한 지출을 회계 담당자에게') + actRow('to-space', 'calendar', '공간·비품으로 장소 신청하기', '행사 장소와 시각을 관리하는 분에게') + '</ul>' +
      '<ul class="list panel">' + navRow('#/templates', 'message', '문자 문구', '봉사자에게 보내는 문구') + (lead(db) ? '' : navRow('#/depts', 'layers', '부서', '이름 바꾸기 · 더하기 · 숨기기')) + navRow('#/settings', 'sliders', '설정', '쓰는 방법 · 회계연도 · 글자 크기 · 잠금') + navRow('#/data', 'database', '데이터', '백업 · 복원 · 초안 옮기기') + navRow('#/help', 'help', '도움말', '자주 묻는 질문') + '</ul>' +
      (app.installPrompt ? '<ul class="list panel">' + actRow('install', 'install', '홈 화면에 설치', '앱처럼 열고, 인터넷 없이도 씁니다') + '</ul>' : '') + (root.Family ? Family.listHtml('edu', I) : '') + '<p class="saved-note">교육부서 운영 ' + esc(app.VERSION) + '</p>');
  }
  function exchange() {
    var db = A().db, open = '<label class="btn block file-btn primary">' + I('inbox') + '받은 부서 파일 열기<input type="file" accept=".json,application/json" data-act-change="open-file" hidden></label>';
    var note = '<p class="hint">파일에는 그 부서의 행사·예산·봉사자(연락처 포함)와 행사 메모가 들어갑니다. <b>영수증 사진은 들어가지 않고</b> "사진 있음" 표시만 갑니다. 담당자에게 직접 보내고, 여러 사람이 있는 방에는 올리지 마세요.</p>';
    if (lead(db)) { var k = db.settings.dept; return page(band('교역자에게 보내기', '#/more'), '<section class="panel form-panel"><b>' + esc(ED.deptLabel(db, k)) + ' 기록 보내기</b>' + note + '<button class="btn primary block" type="button" data-act="send-dept" data-v="' + esc(k) + '">' + I('send') + '파일 만들어 보내기</button>' + (db.sync[k] ? '<p class="hint">마지막으로 주고받은 날: ' + esc(ED.fmtMD(db.sync[k])) + '</p>' : '') + '</section>' + sectionHead('받기') + '<section class="panel form-panel"><p class="hint">교역자가 보낸 우리 부서 파일을 열면, 바뀐 것을 먼저 보여 드리고 합칩니다.</p>' + open + '</section>'); }
    return page(band('부서 파일 주고받기', '#/more'), '<section class="panel form-panel"><p class="hint">부서 담당자가 보낸 <b>.edudept.json</b> 파일을 여세요. 무엇이 바뀌는지 먼저 보여 드리고, 합친 뒤에도 되돌릴 수 있습니다. 그 부서 기록만 바뀝니다.</p>' + open + '</section>' + sectionHead('부서에 보내기') + note + '<ul class="list panel">' + ED.shownDepts(db).filter(function (d) { return d.k !== 'edu'; }).map(function (d) { var sc = ED.scope(db, d.k); return actRow('send-dept', 'send', esc(d.label), esc('행사 ' + sc.events.length + ' · 예산 ' + sc.budgets.length + ' · 봉사자 ' + sc.volunteers.length + (db.sync[d.k] ? ' · 마지막 ' + ED.fmtShort(db.sync[d.k]) : '')), ' data-v="' + esc(d.k) + '"'); }).join('') + '</ul>');
  }
  function exportView() {
    var app = A(), db = app.db, u = app.ui.exp, y = db.settings.fiscalYear, opts = { kind: u.kind, days: u.days, names: u.names, dept: u.dept };
    return page(band('내보내기', '#/more'), (lead(db) ? '' : field('어느 부서', select('', [{ k: 'all', label: '모든 부서' }].concat(depts(db)), u.dept, ' data-act-change="exp-dept"'))) +
      sectionHead('단톡방 공지') + '<section class="panel form-panel">' + seg('exp-kind', u.kind, [{ v: 'news', label: '행사 안내' }, { v: 'check', label: '준비 점검' }]) + seg('exp-days', u.days, [{ v: 7, label: '7일' }, { v: 14, label: '14일' }, { v: 30, label: '30일' }, { v: 60, label: '60일' }]) + toggle('', '맡은 분 이름도 넣기', '교사 단톡방에 올릴 때만 켜 주세요', u.names, ' data-act-change="exp-names"') + '<pre class="report-pre">' + esc(ED.Reports.chatText(db, opts)) + '</pre><div class="share-grid"><button class="btn primary" type="button" data-act="chat-share">' + I('share') + '카톡 등으로</button><button class="btn" type="button" data-act="chat-copy">' + I('copy') + '복사</button></div><p class="hint">전화번호와 메모, 예산은 넣지 않습니다.</p></section>' +
      sectionHead('A4 인쇄 · PDF', '<span class="count">' + y + ' 회계연도</span>') + '<ul class="list panel">' + actRow('print', 'print', '운영 보고서', '행사 준비 · 결산 · 새해 예산안 · 배정표', ' data-v="ops"') + actRow('print', 'chart', '결산과 새해 예산안', '부서별·항목별 표', ' data-v="close"') + actRow('print', 'users', '봉사자 배정표', '행사마다 맡은 분과 확인 상태', ' data-v="roster"') + actRow('print-receipts', 'receipt', '영수증 모음', '번호·항목·금액과 함께 사진 인쇄') + '</ul>' +
      sectionHead('파일') + '<ul class="list panel">' + actRow('csv', 'download', '예산 CSV', '엑셀에서 바로 열기', ' data-v="budget"') + actRow('csv', 'download', '새해 예산안 CSV', y + 1 + '년 안과 전년 비교', ' data-v="next"') + actRow('csv-vol', 'download', '봉사자 명단 CSV', '연락처를 넣을지 물어봅니다') + actRow('ics', 'calendar', '캘린더 파일 (.ics)', '다가오는 행사를 휴대폰 캘린더에') + actRow('md', 'file', '옵시디언 노트 (.md)', '운영 노트 · 회의록 · 결산') + '</ul>');
  }
  function templates() {
    var t = A().db.settings.templates;
    return page(band('문자 문구', '#/more'), '<p class="hint pad">{이름} {행사} {역할} {날짜} {시간} {장소} {교회} {담당} 은 보낼 때 알맞게 바뀝니다.</p>' + Object.keys(ED.SMS).map(function (k) { return '<section class="panel form-panel">' + field(ED.SMS_LABELS[k], '<textarea class="textarea" rows="6" data-bind="tpl.' + k + '" data-id="">' + esc(t[k]) + '</textarea>') + '<button class="btn ghost" type="button" data-act="tpl-reset" data-v="' + k + '">처음 문구로</button></section>'; }).join(''));
  }
  function deptsView() {
    var db = A().db;
    return page(band('부서', '#/more'), '<ul class="list panel depts">' + db.settings.depts.map(function (d) { var used = ED.deptInUse(db, d.k); return '<li><input class="input" data-bind="dept.label" data-id="' + esc(d.k) + '" value="' + esc(d.label) + '" maxlength="20" aria-label="부서 이름"><button class="btn" type="button" data-act="dept-hide" data-v="' + esc(d.k) + '" aria-pressed="' + d.hidden + '">' + (d.hidden ? '다시 보이기' : '숨기기') + '</button>' + (!used && d.k.indexOf('d') === 0 && d.k[1] === '_' ? '<button class="icon-btn" type="button" data-act="dept-del" data-v="' + esc(d.k) + '" aria-label="' + esc(d.label) + ' 지우기">' + I('trash') + '</button>' : '') + '</li>'; }).join('') + '</ul><form class="add-row" data-form="add-dept"><input class="input" name="label" placeholder="새 부서 이름" aria-label="새 부서 이름" maxlength="20" autocomplete="off"><button class="btn" type="submit">' + I('plus') + '더하기</button></form><p class="hint">숨긴 부서의 기록은 지워지지 않습니다. 고르는 목록에서만 빠집니다.</p>');
  }
  function settings() {
    var db = A().db, s = db.settings, b = function (k, v, ph) { return '<input class="input" data-bind="settings.' + k + '" data-id="" value="' + esc(v) + '" placeholder="' + esc(ph) + '">'; };
    return page(band('설정', '#/more'), sectionHead('쓰는 방법') + '<section class="panel form-panel">' + seg('set-mode', s.mode, [{ v: 'all', label: '전체를 맡은 교역자' }, { v: 'dept', label: '한 부서 담당' }]) + (s.mode === 'dept' ? field('맡은 부서', select('', depts(db), s.dept, ' data-act-change="set-dept"')) + '<p class="hint">이 부서 것만 보이고, 새로 만드는 것도 모두 이 부서로 들어갑니다.</p>' : '<p class="hint">모든 부서를 보고, 담당자가 보낸 부서 파일을 합칩니다.</p>') + field('이름과 직분', b('pastor', s.pastor, '예: 홍길동 전도사')) + field('교회 이름', b('church', s.church, '예: 예시교회')) + '</section>' +
      sectionHead('회계연도') + '<section class="panel form-panel">' + field('지금 보는 해', select('', yearList(db), s.fiscalYear, ' data-act-change="year"')) + '<div class="field"><span>한 해가 시작되는 달</span>' + seg('set-fy', s.fyStart, [{ v: 1, label: '1월' }, { v: 12, label: '12월' }, { v: 3, label: '3월' }]) + '</div><p class="hint">12월을 고르면 12월에 하는 행사 예산은 다음 해 회계연도로 들어갑니다.</p></section>' +
      sectionHead('보기') + '<section class="panel form-panel"><div class="field"><span>글자 크기</span>' + seg('set-font', s.fontScale, [{ v: 1, label: '보통' }, { v: 1.12, label: '크게' }, { v: 1.25, label: '아주 크게' }, { v: 1.4, label: '가장 크게' }]) + '</div><div class="field"><span>화면</span>' + seg('set-theme', s.theme, [{ v: 'auto', label: '밝게' }, { v: 'dark', label: '어둡게' }, { v: 'device', label: '기기 설정' }]) + '</div><div class="field"><span>교회력 표시</span>' + seg('set-season', s.seasonMode, [{ v: 'creation', label: '창조절 포함' }, { v: 'general', label: '일반' }, { v: 'fixed', label: '숨기기' }]) + '</div></section>' +
      sectionHead('잠금') + '<section class="panel form-panel">' + toggle('', 'PIN으로 잠그기', '봉사자 연락처와 예산이 있으니 켜 두기를 권합니다', s.lock.enabled, ' data-act-change="lock-toggle"') + (s.lock.enabled ? '<div class="field"><span>다른 앱에 다녀온 뒤 잠그기</span>' + seg('set-lock-after', s.lock.after, [{ v: 1, label: '1분' }, { v: 5, label: '5분' }, { v: 15, label: '15분' }, { v: 60, label: '1시간' }]) + '</div><button class="btn" type="button" data-act="change-pin">PIN 바꾸기</button>' : '') + '</section>');
  }
  function yearList(db) { var c = ED.fiscalYearOf(ED.todayISO(), db.settings.fyStart), L = ED.years(db); [c - 1, c + 1].forEach(function (y) { if (L.indexOf(y) < 0) L.push(y); }); return L.sort(function (a, b) { return b - a; }).map(function (y) { return { k: y, label: y + '년' }; }); }
  function data() {
    var app = A(), db = app.db, s = db.settings, ph = db.budgets.reduce(function (n, b) { return n + b.photos.length; }, 0), plain = '<button class="btn' + (s.lock.enabled ? '' : ' primary') + '" type="button" data-act="backup">' + I('download') + '백업 파일 받기</button>', enc = '<button class="btn' + (s.lock.enabled ? ' primary' : '') + '" type="button" data-act="backup-enc">' + I('lock') + '암호 걸어 백업</button>';
    return page(band('데이터', '#/more'), '<section class="panel data-sum"><div><b>' + db.events.length + '</b><span>행사</span></div><div><b>' + db.budgets.length + '</b><span>예산</span></div><div><b>' + db.volunteers.length + '</b><span>봉사자</span></div><div><b>' + ph + '</b><span>영수증 사진</span></div></section><p class="hint">' + I('database', 'sm') + ' 저장 위치: ' + esc(app.storeLabel()) + (s.lastBackupAt ? ' · 마지막 백업 ' + esc(ED.fmtMD(s.lastBackupAt)) : ' · 백업한 적 없음') + '</p>' +
      sectionHead('백업') + '<section class="panel form-panel"><div class="share-grid">' + (s.lock.enabled ? enc + plain : plain + enc) + '</div><button class="btn" type="button" data-act="backup-share">' + I('share') + '백업 파일 보내기 (내 드라이브·메일)</button><p class="hint">영수증 사진까지 모두 들어갑니다. 사진이 많으면 파일이 커집니다. 연락처가 들어 있으니 남에게 맡길 때는 암호를 걸어 주세요.</p></section>' +
      sectionHead('불러오기') + '<section class="panel form-panel"><label class="btn file-btn">' + I('upload') + '백업·부서 파일 열기<input type="file" accept=".json,application/json" data-act-change="open-file" hidden></label><p class="hint">예전 초안(한 파일짜리 운영 보드)에서 받은 JSON도 열립니다. 손대지 않은 예시 기록은 빼고 옮깁니다.</p><button class="btn" type="button" data-act="persist">' + I('database') + '이 기기에 오래 보관 요청</button></section>' +
      sectionHead('그 밖') + '<section class="panel form-panel"><button class="btn" type="button" data-act="sample">' + I('eye') + '예시 기록 불러오기</button><button class="btn danger" type="button" data-act="reset">' + I('trash') + '모든 기록 지우기</button></section>');
  }
  var FAQ = [
    ['행사 날짜를 바꾸면 준비 일정은요?', '아직 안 끝난 일의 기한이 함께 옮겨집니다. 직접 정한 기한도 같은 날수만큼 옮깁니다. 이미 마친 일은 그대로 둡니다.'],
    ['수련회처럼 여러 날이면?', '행사를 만들 때 끝나는 날을 적으세요. 봉사자가 겹치는지, 못 오는 날인지를 하루하루 살핍니다. 첫날만 맡는 분은 역할을 눌러 맡은 날을 고르면 됩니다.'],
    ['봉사자는 어떤 순서로 추천하나요?', '그 역할을 할 수 있고, 그날 비어 있는 분 가운데 최근 1년 동안 적게 맡은 분부터 보여 드립니다. 횟수가 같으면 오래 쉰 분이 먼저입니다. 겹쳐도 막지는 않고 알려만 드립니다.'],
    ['부서 담당자와 어떻게 함께 쓰나요?', '담당자는 설정에서 "한 부서 담당"을 고르고 자기 휴대폰에 적습니다. 더보기 → 교역자에게 보내기로 파일을 보내면, 교역자는 "부서 파일 주고받기"에서 엽니다. 무엇이 바뀌는지 먼저 보고 합칩니다. 그 부서 것만 바뀌고, 같은 항목은 나중에 고친 쪽을 씁니다.'],
    ['영수증 사진은 어디에 있나요?', '찍은 기기와 그 기기의 백업 파일에만 있습니다. 부서 파일에는 들어가지 않습니다. 사진이 필요하면 담당자가 "영수증 모음"을 인쇄하거나 PDF로 저장해 드리세요.'],
    ['사용률 색은 무슨 뜻인가요?', '편성액의 85%를 쓰면 노랑 "주의", 편성액을 넘으면 빨강 "초과"입니다.'],
    ['새해 예산은 어떻게 시작하나요?', '예산 탭의 새해 예산안에서 금액을 정한 뒤 맨 아래 "시작하기"를 누르세요. 새해 편성액으로 옮겨지고, 지난해 기록은 남습니다. 위쪽 연도에서 언제든 지난해를 볼 수 있습니다.'],
    ['단톡 공지에 전화번호가 나가나요?', '아니요. 장소나 설명 칸에 적은 번호도 지우고 내보냅니다. 메모와 예산도 나가지 않습니다.'],
    ['다른 휴대폰으로 옮기려면?', '더보기 → 데이터 → 백업 파일 받기. 그 파일을 새 휴대폰에서 "백업·부서 파일 열기"로 여세요.'],
    ['PIN을 잊으면?', '되찾을 수 없습니다. 백업 파일이 있으면 잠금 화면에서 기록을 지운 뒤 복원할 수 있습니다.']
  ];
  function help() { return page(band('도움말', '#/more'), '<section class="panel faq">' + FAQ.map(function (f) { return '<details><summary>' + esc(f[0]) + I('down') + '</summary><p>' + esc(f[1]) + '</p></details>'; }).join('') + '</section>'); }

  ED.Views = { home: home, events: events, eventView: eventView, budget: budget, budgetView: budgetView, people: people, volunteerView: volunteerView, more: more, exchange: exchange, exportView: exportView, templates: templates, depts: deptsView, settings: settings, data: data, help: help,
    field: field, inp: inp, money: money, area: area, select: select, radios: radios, checks: checks, toggle: toggle, deptField: deptField, tag: tag, diffText: diffText };
})(typeof window !== 'undefined' ? window : globalThis);

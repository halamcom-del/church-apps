/* =========================================================================
   교육부서 운영 1.0 — app (상태 · 라우터 · 이벤트 · 시트 · 사진 · 파일 · 잠금 · PWA)
   ========================================================================= */
(function (root) {
  'use strict';
  var ED = root.ED, esc = ED.esc, I = ED.icon, V = ED.Views, R = ED.Reports, X = ED.Exchange, S = ED.Store, F = V.field;
  var VERSION = '1.3.0';

  var App = ED.App = {
    VERSION: VERSION, db: ED.emptyDB(), season: null, seasonFixed: false, installPrompt: null, wide: false, route: { name: 'home', id: '', q: {} },
    ui: { allTasks: false, showDone: false, events: { tab: 'next', dept: 'all', q: '' }, budget: { tab: 'list', dept: 'all', f: 'all', q: '', pct: '' }, people: { tab: 'list', dept: 'all', role: '', q: '' }, exp: { kind: 'news', days: 30, names: false, dept: 'all' } }
  };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  App.storeLabel = function () { var m = S.mode(); return m === 'indexeddb' ? '이 기기' : m === 'localstorage' ? '이 기기 (브라우저 저장소)' : '임시 메모리(창을 닫으면 사라짐)'; };
  function save() { S.save(App.db); }
  function flush() { return S.flush(App.db).catch(function () {}); }
  function snapshot() { return JSON.stringify(App.db); }
  function restoreSnap(s) { var lock = App.db.settings.lock; App.db = ED.normalize(JSON.parse(s)); App.db.settings.lock = lock; flush(); applyLook(); render(); toast('되돌렸습니다'); }
  function withUndo(msg, fn) { var snap = snapshot(), r = fn(); flush(); render(); toast(typeof msg === 'function' ? msg(r) : msg, '되돌리기', function () { restoreSnap(snap); }); return r; }

  /* ---------------------------------------------------------------- toast */
  var toastTimer = null;
  function toast(msg, label, fn) {
    var el = $('#toast'); el.innerHTML = '<span>' + esc(msg) + '</span>' + (label ? '<button type="button" id="toast-act">' + esc(label) + '</button>' : ''); el.classList.add('show');
    if (label) $('#toast-act').onclick = function () { el.classList.remove('show'); fn(); };
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, label ? 7000 : 3200);
  }
  App.toast = toast;

  /* ---------------------------------------------------------------- look */
  function applyLook() {
    var s = App.db.settings, html = document.documentElement, dark = s.theme === 'dark' || (s.theme === 'device' && root.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    html.setAttribute('data-theme', dark ? 'dark' : 'light'); html.style.setProperty('--fs', s.fontScale);
    App.season = root.Liturgy.seasonOf(ED.now(), s.seasonMode === 'general' ? 'general' : 'creation'); App.seasonFixed = s.seasonMode === 'fixed';
    /* 앱 색은 css/face.css가 정하고, 절기 색은 작은 표시에만 */
    html.style.setProperty('--lit', App.season.band);
    html.style.setProperty('--lit-tint', App.season.tint);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#5A2413' : '#9A3D22');
  }

  /* ---------------------------------------------------------------- router */
  function decode(s) { try { return decodeURIComponent(s); } catch (e) { return ''; } }
  function parseRoute() {
    var h = (location.hash || '#/').replace(/^#\/?/, ''), qi = h.indexOf('?'), q = {};
    if (qi >= 0) { h.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[p[0]] = decode(p[1] || ''); }); h = h.slice(0, qi); }
    var p = h.split('/'); return { name: p[0] || 'home', id: decode(p[1] || ''), q: q };
  }
  function go(hash) { if (location.hash === hash) render(true); else location.hash = hash; }
  App.go = go;
  var TABS = [['home', '#/', 'home', '홈'], ['events', '#/events', 'calendar', '행사'], ['budget', '#/budget', 'wallet', '예산'], ['people', '#/people', 'users', '봉사자'], ['more', '#/more', 'more', '더보기']];
  var TAB_OF = { home: 'home', events: 'events', e: 'events', budget: 'budget', b: 'budget', people: 'people', v: 'people' };
  var ROUTES = { home: V.home, events: V.events, budget: V.budget, people: V.people, more: V.more, exchange: V.exchange, 'export': V.exportView, templates: V.templates, depts: V.depts, settings: V.settings, data: V.data, help: V.help };
  function renderTabbar() {
    var cur = TAB_OF[App.route.name] || 'more', n = ED.today(App.db).late;
    $('#tabbar').innerHTML = TABS.map(function (t) { return '<a href="' + t[1] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + I(t[2]) + '<span>' + t[3] + '</span>' + (t[0] === 'home' && n ? '<b class="dot" aria-label="기한이 지난 일 ' + n + '가지">' + (n > 99 ? '99+' : n) + '</b>' : '') + '</a>'; }).join('');
    if (navigator.setAppBadge) { try { var p = n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  }
  function render(top) {
    App.route = parseRoute(); var r = App.route, db = App.db, html, o;
    if (r.name === 'e') { o = ED.byId(ED.scope(db).events, r.id); if (!o) return go('#/events'); html = V.eventView(o); }
    else if (r.name === 'b') { o = ED.byId(ED.scope(db).budgets, r.id); if (!o) return go('#/budget'); html = V.budgetView(o); }
    else if (r.name === 'v') { o = ED.byId(ED.scope(db).volunteers, r.id); if (!o) return go('#/people'); html = V.volunteerView(o); }
    else {
      if (r.name === 'budget' && r.q.f === 'todo') { Object.assign(App.ui.budget, { tab: 'list', f: 'todo', dept: 'all', q: '' }); history.replaceState(null, '', '#/budget'); }
      html = (Object.prototype.hasOwnProperty.call(ROUTES, r.name) ? ROUTES[r.name] : V.home)();
    }
    var y = root.scrollY; $('#app').innerHTML = html; renderTabbar(); hydrate();
    var h1 = $('#app h1'); document.title = (r.name === 'home' || !h1 ? '' : h1.textContent + ' · ') + '교육부서 운영';
    var to = top && r.q.to === 'people' && $('#ev-people');
    if (to) { to.scrollIntoView(); root.scrollBy(0, -64); } else root.scrollTo(0, top ? 0 : y);
  }
  App.render = render;
  function hydrate(el) {
    var imgs = $$('img[data-photo]', el); if (!imgs.length) return Promise.resolve();
    return S.getPhotos(imgs.map(function (i) { return i.getAttribute('data-photo'); })).then(function (m) { imgs.forEach(function (i) { var u = m[i.getAttribute('data-photo')]; if (u) i.src = u; else i.classList.add('none'); }); });
  }

  /* ---------------------------------------------------------------- sheet */
  var sheetSubmit = null;
  function openSheet(title, body, onSubmit, o) {
    o = o || {}; var d = $('#sheet');
    d.innerHTML = '<form method="dialog" class="sheet-form" novalidate><div class="sheet-head"><h2>' + title + '</h2><button class="icon-btn" type="button" data-close aria-label="닫기">' + I('x') + '</button></div><div class="sheet-body">' + body + (onSubmit ? '<div class="sheet-actions">' + (o.extra || '') + '<button class="btn primary block' + (o.danger ? ' danger-fill' : '') + '" type="submit">' + (o.ok || '저장') + '</button></div>' : '') + '</div></form>';
    sheetSubmit = onSubmit || null; if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); } d.scrollTop = 0;
    setTimeout(function () { var f = $('[autofocus]', d); if (f) f.focus(); }, 60); return d;
  }
  function closeSheet() { var d = $('#sheet'); if (d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } sheetSubmit = null; }
  function later(fn) { setTimeout(fn, 40); }
  function formData(form) {
    var o = {};
    $$('input, select, textarea', form).forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') { if (el.hasAttribute('data-multi')) { o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); } else o[el.name] = el.checked; }
      else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; } else o[el.name] = el.value;
    });
    return o;
  }
  function confirmSheet(title, text, ok, fn, danger) { openSheet(title, '<p class="confirm-text">' + text + '</p>', function () { later(fn); }, { ok: ok, danger: danger }); }
  function btn(act, icon, label, data, cls) { return '<button class="btn block' + (cls ? ' ' + cls : '') + '" type="button" data-sheet-act="' + act + '"' + (data || '') + '>' + I(icon) + label + '</button>'; }
  function did(id, sub) { return ' data-id="' + esc(id) + '"' + (sub ? ' data-sub="' + esc(sub) + '"' : ''); }

  /* ---------------------------------------------------------------- 공유·파일·인쇄 */
  function copyText(text) {
    function fb() { var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; ($('#sheet').open ? $('#sheet') : document.body).appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); return ok; }
    if (navigator.clipboard && root.isSecureContext) return navigator.clipboard.writeText(text).then(function () { return true; }, fb);
    return Promise.resolve(fb());
  }
  function copied(ok) { toast(ok ? '복사했습니다. 카톡에 붙여 넣으세요' : '복사하지 못했습니다'); return ok; }
  function shareText(title, text) {
    if (navigator.share) return navigator.share({ title: title, text: text }).then(function () { return true; }, function (e) { return e && e.name === 'AbortError' ? false : copyText(text).then(copied); });
    return copyText(text).then(copied);
  }
  function download(text, name, mime) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  function shareFile(text, name, mime) {
    try { var f = new File([text], name, { type: mime }); if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: name }).then(function () { return true; }, function (e) { if (e && e.name === 'AbortError') return false; download(text, name, mime); toast('파일로 저장했습니다: ' + name); return true; }); } catch (e) {}
    download(text, name, mime); toast('파일로 저장했습니다: ' + name); return Promise.resolve(true);
  }
  function printHtml(html) {
    var p = $('#printRoot'); p.innerHTML = html; document.body.classList.add('printing');
    Promise.all($$('img', p).map(function (i) { return i.decode ? i.decode().catch(function () {}) : null; })).then(function () { setTimeout(function () { root.print(); }, 80); });
  }
  root.addEventListener('afterprint', function () { document.body.classList.remove('printing'); $('#printRoot').innerHTML = ''; });
  function readFile(f) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(f, 'utf-8'); }); }

  /* ---------------------------------------------------------------- 시트: 행사 */
  function dateRow(ev) { return '<div class="row2">' + F('시작하는 날', V.inp('start', ev.start, { type: 'date' })) + F('끝나는 날', V.inp('end', ev.end, { type: 'date' })) + '</div><div class="row2">' + F('시작 시각', V.inp('time', ev.time, { type: 'time' })) + F('끝 시각', V.inp('endTime', ev.endTime, { type: 'time' })) + '</div>' + F('장소', V.inp('place', ev.place, { ph: '예: 본당, 교육관' })) + F('담당', V.inp('leader', ev.leader, { ph: '이름과 직분' })); }
  function wireDates(d, days) {
    var a = $('[name="start"]', d), b = $('[name="end"]', d), len = days, prev = a.value;
    if (a.value && b.value) len = function () { return ED.daysBetween(prev, b.value) + 1; };
    a.addEventListener('change', function () { if (!ED.isDate(a.value)) return; var n = typeof len === 'function' ? len() : (typeof days === 'function' ? days() : days); b.value = ED.addDays(a.value, Math.max(1, n) - 1); prev = a.value; });
  }
  function newEventSheet() {
    var db = App.db, cur = 'blank';
    var body = '<div class="field"><span>어떤 행사인가요</span><div class="tpl-grid">' + ED.TEMPLATES.map(function (t) { return '<label class="tpl"><input type="radio" name="tpl" value="' + t.k + '">' + I(t.icon) + '<b>' + esc(t.label) + '</b><small>' + esc(t.hint) + '</small></label>'; }).join('') + '</div></div><div class="ne-rest" hidden>' +
      F('행사 이름', V.inp('title', '')) + V.deptField(db, App.ui.events.dept !== 'all' ? App.ui.events.dept : '') + dateRow({ start: '', end: '', time: '', endTime: '', place: '', leader: '' }) +
      '<div class="ne-opts">' + V.toggle('tasks', '준비할 일 넣기', '<span id="ne-t"></span>', true) + V.toggle('slots', '필요한 역할 넣기', '<span id="ne-s"></span>', true) + V.toggle('budget', '예산 항목 넣기', '<span id="ne-b"></span>', false) + '</div></div>';
    var d = openSheet('행사 만들기', body, function (f) {
      if (!f.tpl) { toast('어떤 행사인지 골라 주세요'); return false; } if (!ED.isDate(f.start)) { toast('시작하는 날을 골라 주세요'); return false; } if (f.end && f.end < f.start) { toast('끝나는 날이 시작하는 날보다 빠릅니다'); return false; }
      var snap = snapshot(), r = ED.createEvent(db, f.tpl, f, { tasks: f.tasks, slots: f.slots, budget: f.budget, clamp: true }); flush(); go('#/e/' + r.ev.id);
      toast('행사를 만들었습니다' + (r.late ? '. 기한이 이미 지난 ' + r.late + '가지는 오늘까지로 두었습니다' : ''), '되돌리기', function () { restoreSnap(snap); });
    }, { ok: '만들기' });
    $('.sheet-actions', d).hidden = true;
    wireDates(d, function () { return ED.tplOf(cur).days; });
    $$('[name="tpl"]', d).forEach(function (r) {
      r.addEventListener('change', function () {
        var old = ED.tplOf(cur), t = ED.tplOf(r.value), ti = $('[name="title"]', d), a = $('[name="start"]', d), b = $('[name="end"]', d); cur = t.k;
        if (!ti.value || ti.value === old.label) ti.value = t.k === 'blank' ? '' : t.label;
        if (!a.value || a.value === ED.suggestDate(old.k)) a.value = ED.suggestDate(t.k);
        b.value = a.value ? ED.addDays(a.value, t.days - 1) : '';
        $('.ne-rest', d).hidden = false; $('.sheet-actions', d).hidden = false; $('.ne-opts', d).hidden = t.k === 'blank';
        $('#ne-t').textContent = t.tasks.length + '가지를 날짜에서 거꾸로 세어 잡습니다'; $('#ne-s').textContent = t.roles.map(function (x) { return ED.roleLabel(x[0]); }).filter(function (x, i, l) { return l.indexOf(x) === i; }).join(', '); $('#ne-b').textContent = t.budget.map(function (x) { return x[1]; }).join(', ') + ' (금액은 빈칸)';
        $('.ne-rest', d).scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    });
  }
  function editEventSheet(ev) {
    var db = App.db, d = openSheet('행사 고치기', F('행사 이름', V.inp('title', ev.title)) + V.deptField(db, ev.dept) + dateRow(ev) + F('안내 글 (선택)', V.area('desc', ev.desc, '단톡 공지에 함께 나갑니다')) + '<p class="hint">날짜를 바꾸면 아직 안 끝난 준비 기한도 함께 옮겨집니다.</p>', function (f) {
      if (!ED.isDate(f.start)) { toast('시작하는 날을 골라 주세요'); return false; } if (f.end && f.end < f.start) { toast('끝나는 날이 시작하는 날보다 빠릅니다'); return false; }
      withUndo(function (n) { return '고쳤습니다' + (n ? ' · 준비 기한 ' + n + '가지도 옮겼습니다' : ''); }, function () {
        var n = 0; if (f.start !== ev.start || (f.end || f.start) !== ev.end) n = ED.moveEvent(ev, f.start, f.end || f.start);
        ED.setDept(db, 'event', ev, f.dept); ev.title = f.title.trim(); ev.time = ED.normTime(f.time); ev.endTime = ED.normTime(f.endTime); ev.place = f.place.trim(); ev.leader = f.leader.trim(); ev.desc = f.desc; ED.touch(ev); return n;
      });
    });
    wireDates(d);
  }
  function taskSheet(ev, t) {
    openSheet('할 일 고치기', F('할 일', V.inp('text', t.text)) + F('언제까지', V.inp('due', t.due, { type: 'date' })) + (t.lead != null ? '<p class="hint">지금은 "' + esc(ED.leadLabel(t.lead)) + '"으로 잡혀 있습니다. 날짜를 직접 고르면 그 날짜로 둡니다.</p>' : ''), function (f) {
      if (!f.text.trim()) { toast('할 일을 적어 주세요'); return false; }
      t.text = f.text.trim(); if (f.due !== t.due) { t.due = ED.isDate(f.due) ? f.due : ''; t.lead = null; } ED.touch(ev); flush(); render(); toast('고쳤습니다');
    }, { extra: '<button class="btn danger" type="button" data-sheet-act="task-del"' + did(ev.id, t.id) + '>' + I('trash') + '지우기</button>' });
  }
  function slotSheet(ev, s) {
    var days = ED.eventDays(ev), cur = s ? s.days : [];
    openSheet(s ? '역할 고치기' : '역할 더하기', F('역할', V.select('role', ED.ROLES, s ? s.role : 'teacher')) + F('하는 일 (선택)', V.inp('note', s ? s.note : '', { ph: '예: 1반, 접수, 귀가 지도' })) + (s ? '' : F('몇 분', V.select('n', [1, 2, 3, 4, 5, 6].map(function (n) { return { k: n, label: n + '명' }; }), 1))) + (days.length > 1 ? '<div class="field"><span>맡는 날 (고르지 않으면 모든 날)</span>' + V.checks('days', days.map(function (x) { return { k: x, label: ED.fmtShortW(x) }; }), cur) + '</div>' : ''), function (f) {
      var dd = (f.days || []).slice().sort(); if (dd.length === days.length) dd = [];
      if (s) { s.role = f.role; s.note = f.note.trim(); s.days = dd; ED.touch(ev); flush(); render(); toast('고쳤습니다'); }
      else withUndo('역할을 더했습니다', function () { for (var i = 0; i < Number(f.n || 1); i++) ev.slots.push({ id: ED.uid('s'), role: f.role, note: f.note.trim(), volId: '', who: '', days: dd.slice(), state: 'ask', sentAt: '', declined: [] }); ED.touch(ev); });
    }, { ok: s ? '저장' : '더하기', extra: s ? '<button class="btn danger" type="button" data-sheet-act="slot-del"' + did(ev.id, s.id) + '>' + I('trash') + '이 자리 지우기</button>' : '' });
  }
  function pickSheet(ev, s) {
    var db = App.db, L = ED.candidates(db, ev, s), dept = db.settings.mode === 'dept', rec = L.filter(function (c) { return c.ok; }), top = rec.slice(0, 3), rest = L.filter(function (c) { return top.indexOf(c) < 0; });
    var row = function (c) { var why = [c.declined ? '이 자리는 어렵다고 하심' : '', c.off.length ? '못 오는 날' : '', c.doubles.length ? '겹침: ' + ED.eventTitle(c.doubles[0].ev) : '', c.fits ? '' : '역할에 없음'].filter(Boolean).join(' · '); return '<li><button class="item' + (c.v.id === s.volId ? ' on' : '') + '" type="button" data-sheet-act="assign"' + did(ev.id, s.id) + ' data-v="' + esc(c.v.id) + '"><span class="av">' + esc(c.v.name.slice(0, 1)) + '</span><span class="main"><span class="title">' + esc(c.v.name) + '</span><span class="meta wrap">' + esc([dept ? '' : ED.deptLabel(db, c.v.dept), c.count ? '최근 1년 ' + c.count + '번' : '최근 1년 맡은 적 없음'].filter(Boolean).join(' · ')) + '</span>' + (why ? '<span class="meta wrap due-text">' + esc(why) + '</span>' : '') + '</span><span class="end">' + (c.v.id === s.volId ? I('check') : '') + '</span></button></li>'; };
    openSheet(esc(ED.roleLabel(s.role)) + (s.note ? ' · ' + esc(s.note) : ''), '<p class="hint">' + esc(ED.eventTitle(ev) + ' · ' + (s.days.length ? s.days.map(ED.fmtShortW).join(', ') : ED.whenText(ev))) + '</p>' +
      (s.volId ? btn('unassign', 'x', '이 자리 비우기', did(ev.id, s.id)) : '') + (top.length ? '<h3 class="month">추천 (비어 있고, 적게 맡으신 순)</h3><ul class="list panel">' + top.map(row).join('') + '</ul>' : '') + (rest.length ? '<h3 class="month">' + (top.length ? '다른 분' : '명단') + '</h3><ul class="list panel">' + rest.map(row).join('') + '</ul>' : '') + (L.length ? '' : '<p class="confirm-text">봉사자 명단이 비어 있습니다.</p>') + btn('new-vol-here', 'userplus', '새 봉사자 더하기', did(ev.id, s.id)), null);
  }
  function assignTo(ev, s, volId) { withUndo(function () { var r = ED.slotIssues(App.db, ev, s), v = ED.byId(App.db.volunteers, volId); return volId ? (v ? v.name : '') + '님으로 정했습니다' + (r.text.length ? '. 겹치는 날이 있으니 확인해 주세요' : '') : '자리를 비웠습니다'; }, function () { ED.assign(ev, s, volId); }); }

  /* 한 분씩 문자 */
  var textCtx = null;
  function textSheet(ev, key) {
    var db = App.db, T = ED.textTargets(db, ev); key = key || (ED.daysBetween(ED.todayISO(), ev.start) <= 3 ? 'remind' : 'ask'); textCtx = { ev: ev, key: key };
    openSheet('한 분씩 문자 보내기', '<div class="seg" role="group">' + Object.keys(ED.SMS_LABELS).map(function (k) { return '<button type="button" data-sheet-act="text-key" data-v="' + k + '" aria-pressed="' + (k === key) + '">' + ED.SMS_LABELS[k] + '</button>'; }).join('') + '</div>' +
      F('문구', '<textarea class="textarea" rows="6" id="text-tpl">' + esc(db.settings.templates[key]) + '</textarea>') + '<p class="hint">{이름} {역할} 같은 칸은 분마다 알맞게 바뀝니다. "보내기"를 누르면 문자 앱이 열리고, 보낸 분에 표시가 남습니다.</p><ul class="list panel text-list">' + T.map(function (t) {
        var sent = t.slots.map(function (s) { return s.sentAt; }).sort().pop(); return '<li class="item flat' + (sent ? ' sent' : '') + '"><span class="main"><span class="title">' + esc(t.v.name) + '</span><span class="meta wrap">' + esc(t.slots.map(function (s) { return ED.roleLabel(s.role); }).join('·') + (sent ? ' · ' + ED.fmtShort(sent) + ' 보냄' : '')) + '</span></span><span class="end">' + (t.v.phone ? '<button class="btn" type="button" data-sheet-act="text-send" data-id="' + esc(t.v.id) + '">' + I('message', 'sm') + (sent ? '또 보내기' : '보내기') + '</button>' : '<small>연락처 없음</small>') + '</span></li>'; }).join('') + '</ul>', null);
  }
  function sendText(volId, el) {
    var c = textCtx, db = App.db, t = ED.textTargets(db, c.ev).filter(function (x) { return x.v.id === volId; })[0]; if (!t) return;
    var body = ED.fill(($('#text-tpl') || {}).value || db.settings.templates[c.key], ED.smsVars(db, c.ev, t)); location.href = 'sms:' + ED.phoneDigits(t.v.phone) + '?&body=' + encodeURIComponent(body);
    t.slots.forEach(function (s) { s.sentAt = ED.nowIso(); }); ED.touch(c.ev); flush(); el.closest('li').classList.add('sent'); el.innerHTML = I('check', 'sm') + '보냄';
  }
  function eventMore(ev) { openSheet(esc(ED.eventTitle(ev)), '<div class="sheet-list">' + btn('chat-ev', 'share', '단톡방에 알리기', did(ev.id)) + btn('ics-ev', 'calendar', '휴대폰 캘린더에 넣기', did(ev.id)) + btn('bulletin-ev', 'church', '주보 만들기로 보내기', did(ev.id)) + btn('receipts-ev', 'receipt', '이 행사 영수증 모음 인쇄', did(ev.id)) + btn('ev-del', 'trash', '이 행사 지우기', did(ev.id), 'danger') + '</div>', null); }

  /* ---------------------------------------------------------------- 시트: 예산 */
  function eventOptions(db, cur) { return [{ k: '', label: '행사와 잇지 않음' }].concat(ED.scope(db).events.slice().sort(function (a, b) { return ED.byStart(b, a); }).slice(0, 80).map(function (e) { return { k: e.id, label: ED.fmtShort(e.start) + ' ' + ED.eventTitle(e) }; })).concat(cur && !ED.byId(ED.scope(db).events, cur) ? [{ k: cur, label: '다른 부서 행사' }] : []); }
  function catList(db) { var L = ED.CATEGORIES.slice(); db.budgets.forEach(function (b) { if (L.indexOf(b.category) < 0) L.push(b.category); }); return '<datalist id="dl-cat">' + L.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>'; }
  function budgetSheet(b, pre) {
    var db = App.db, ev = pre && ED.byId(db.events, pre), o = b || { title: '', dept: ev ? ev.dept : App.ui.budget.dept !== 'all' ? App.ui.budget.dept : '', category: '', planned: 0, requested: 0, spent: 0, date: '', eventId: pre || '', memo: '' };
    openSheet(b ? '금액·내용 고치기' : '예산 항목 더하기', F('무엇에 쓰나요', V.inp('title', o.title, { ph: '예: 성경학교 교재', focus: !b })) + V.deptField(db, o.dept) + F('분류', V.inp('category', o.category, { list: 'dl-cat', ph: '고르거나 적기' })) + catList(db) + F('편성액', V.money('planned', o.planned)) + (b ? '<div class="row2">' + F('청구액', V.money('requested', o.requested)) + F('쓴 돈', V.money('spent', o.spent)) + '</div>' + F('쓴 날', V.inp('date', o.date, { type: 'date' })) : '') + F('행사', V.select('eventId', eventOptions(db, o.eventId), o.eventId)) + F('메모', V.area('memo', o.memo, '', 2)), function (f) {
      if (!f.title.trim()) { toast('무엇에 쓰는지 적어 주세요'); return false; }
      if (b) { withUndo('고쳤습니다', function () { ED.setDept(db, 'budget', b, f.dept); b.title = f.title.trim(); b.category = f.category.trim() || '기타'; ['planned', 'requested', 'spent'].forEach(function (k) { b[k] = ED.amount(f[k]); }); b.date = ED.isDate(f.date) ? f.date : ''; b.eventId = f.eventId; b.memo = f.memo; ED.touch(b); }); return; }
      var y = ev && ev.id === f.eventId ? ED.fiscalYearOf(ev.start, db.settings.fyStart) : db.settings.fiscalYear;
      withUndo(y === db.settings.fiscalYear ? '항목을 더했습니다' : y + '년 예산에 더했습니다', function () { db.budgets.push(ED.touch(ED.normBudget({ id: ED.uid('b'), year: y, dept: f.dept || ED.defaultDept(db), category: f.category, title: f.title, eventId: f.eventId, planned: f.planned, memo: f.memo, createdAt: ED.nowIso() }))); });
    }, { ok: b ? '저장' : '더하기' });
  }
  function statusSheet(b, st) {
    var L = ED.BSTATUSES.map(function (s) { return s.k; }), back = L.indexOf(st) < L.indexOf(b.status), done = function (o) { withUndo(ED.labelIn(ED.BSTATUSES, st) + '(으)로 바꿨습니다', function () { ED.setBudgetStatus(b, st, o); }); };
    if (st === b.status) return; if (back || st === 'approved' || st === 'planned') return done();
    if (st === 'requested') return openSheet('청구', F('청구한 금액', V.money('requested', b.requested || b.planned)), function (f) { done({ requested: f.requested }); }, { ok: '청구로 바꾸기' });
    openSheet('정산', F('실제로 쓴 금액', V.money('spent', b.spent || b.requested || b.planned)) + F('쓴 날', V.inp('date', b.date || ED.todayISO(), { type: 'date' })) + V.toggle('receipt', '종이 영수증을 냈습니다', '사진은 저장한 뒤 바로 붙일 수 있습니다', b.receipt), function (f) { done({ spent: f.spent, date: f.date, receipt: f.receipt }); }, { ok: '정산 마치기' });
  }
  function planSheet() {
    var db = App.db, y = db.settings.fiscalYear + 1;
    openSheet(y + '년 새 항목', F('무엇에 쓰나요', V.inp('title', '', { focus: true })) + V.deptField(db, App.ui.budget.dept !== 'all' ? App.ui.budget.dept : '') + F('분류', V.inp('category', '', { list: 'dl-cat' })) + catList(db) + F('금액', V.money('amount', 0)), function (f) {
      if (!f.title.trim()) { toast('무엇에 쓰는지 적어 주세요'); return false; }
      withUndo('새해 항목을 더했습니다', function () { db.plans.push(ED.touch(ED.normPlan({ id: ED.uid('np'), year: y, dept: f.dept || ED.defaultDept(db), category: f.category, title: f.title, amount: f.amount }))); });
    }, { ok: '더하기' });
  }
  function patchNext(id) {
    var db = App.db, y = db.settings.fiscalYear, rows = ED.nextRows(db, y, App.ui.budget.dept), s = ED.nextSum(rows), r = rows.filter(function (x) { return x.id === id; })[0], el = $$('[data-row]').filter(function (x) { return x.getAttribute('data-row') === id; })[0];
    $('#next-total').textContent = ED.won(s.next); var nd = $('#next-diff'); nd.textContent = V.diffText(s.diff, s.pct); nd.className = 'next-diff ' + (s.diff > 0 ? 'up' : s.diff < 0 ? 'down' : '');
    if (el && r) { $('input', el).value = ED.comma(r.amount); var d = $('.nr-diff', el); d.textContent = r.src ? V.diffText(r.diff, r.pct) : '새 항목'; d.className = 'nr-diff ' + (r.diff > 0 ? 'up' : r.diff < 0 ? 'down' : ''); }
  }

  /* ---------------------------------------------------------------- 영수증 사진 */
  function addPhotos(b, camera) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; if (camera) inp.setAttribute('capture', 'environment'); else inp.multiple = true;
    inp.onchange = function () {
      var files = Array.prototype.slice.call(inp.files || [], 0, 12); if (!files.length) return; toast('사진을 저장하는 중…');
      Promise.all(files.map(function (f) { return shrink(f).catch(function () { return null; }); })).then(function (urls) {
        var map = {}, bad = urls.filter(function (u) { return !u; }).length; urls.forEach(function (u) { if (u) map[ED.uid('ph')] = u; }); var ids = Object.keys(map); if (!ids.length) { toast('사진을 읽지 못했습니다'); return; }
        return S.putPhotos(map).then(function () { withUndo('영수증 ' + ids.length + '장을 붙였습니다' + (bad ? ' (' + bad + '장은 읽지 못함)' : ''), function () { var cur = ED.byId(App.db.budgets, b.id); if (!cur) return; ids.forEach(function (id) { cur.photos.push({ id: id, at: ED.nowIso() }); }); ED.touch(cur); }); }, function () { toast('저장 공간이 모자라 사진을 넣지 못했습니다'); });
      });
    };
    inp.click();
  }
  /* 긴 쪽 1200px JPEG. 아주 긴 영수증은 글자가 읽히도록 2000px까지 */
  function shrink(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, long = Math.max(w, h), short = Math.min(w, h), k = Math.min(1, (long / short > 2 ? 2000 : 1200) / long), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        try { var u = c.toDataURL('image/jpeg', 0.8); if (R.isPhoto(u)) res(u); else rej(new Error('img')); } catch (e) { rej(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('img')); }; img.src = url;
    });
  }
  function photoSheet(b, id) { var d = openSheet('영수증', '<div class="photo-big"><img data-photo="' + esc(id) + '" alt="영수증"></div><button class="btn danger" type="button" data-sheet-act="photo-del"' + did(b.id, id) + '>' + I('trash') + '이 사진 지우기</button>', null); hydrate(d); }
  function printReceipts(o) { var db = App.db, L = R.receiptList(db, o); if (!L.length) { toast('사진을 붙인 지출이 없습니다'); return; } var ids = []; L.forEach(function (b) { b.photos.forEach(function (p) { ids.push(p.id); }); }); S.getPhotos(ids).then(function (m) { printHtml(R.receiptsHtml(db, m, o)); }); }

  /* ---------------------------------------------------------------- 시트: 봉사자 */
  function volSheet(v, slotCtx) {
    var db = App.db, o = v || { name: '', dept: App.ui.people.dept !== 'all' ? App.ui.people.dept : slotCtx ? slotCtx.ev.dept : '', roles: slotCtx ? [slotCtx.s.role] : [], phone: '', active: true };
    openSheet(v ? '봉사자 고치기' : '봉사자 더하기', F('이름과 직분', V.inp('name', o.name, { ph: '예: 홍길동 집사', focus: !v })) + V.deptField(db, o.dept) + F('연락처', V.inp('phone', o.phone, { type: 'tel', mode: 'tel', ph: '010-0000-0000' })) + '<div class="field"><span>할 수 있는 역할</span>' + V.checks('roles', ED.ROLES, o.roles) + '</div>' + (v ? V.toggle('active', '지금 함께하고 있어요', '끄면 추천에서 빠집니다', o.active) : ''), function (f) {
      if (!f.name.trim()) { toast('이름을 적어 주세요'); return false; }
      if (v) { withUndo('고쳤습니다', function () { ED.setDept(db, 'volunteer', v, f.dept); v.name = f.name.trim(); v.phone = f.phone.trim(); v.roles = f.roles || []; v.active = !!f.active; ED.touch(v); }); return; }
      withUndo(f.name.trim() + '님을 더했습니다', function () { var n = ED.touch(ED.normVolunteer({ id: ED.uid('v'), name: f.name, dept: f.dept || ED.defaultDept(db), phone: f.phone, roles: f.roles, createdAt: ED.nowIso() })); db.volunteers.push(n); if (slotCtx) ED.assign(slotCtx.ev, slotCtx.s, n.id); });
    }, { ok: v ? '저장' : '더하기' });
  }

  /* ---------------------------------------------------------------- 부서 파일·주보 만들기 */
  function sendDept(k) {
    var db = App.db, p = X.pack(db, k); if (!p.events.length && !p.budgets.length && !p.volunteers.length && !p.deleted.length && !p.plans.length) { toast(ED.deptLabel(db, k) + '에 보낼 기록이 없습니다'); return; }
    openSheet(esc(ED.deptLabel(db, k)) + ' 파일 보내기', '<p class="confirm-text">행사 ' + p.events.length + '건, 예산 ' + p.budgets.length + '건, 봉사자 ' + p.volunteers.length + '명이 들어갑니다.</p><p class="hint">봉사자 연락처와 행사 메모가 들어 있습니다. 받을 분에게만 직접 보내세요. 영수증 사진은 빠지고 "사진 있음" 표시만 들어갑니다.</p>', function () {
      shareFile(JSON.stringify(p), X.fileName(db, k), 'application/json').then(function (ok) { if (!ok) return; db.sync[k] = p.sentAt; flush(); render(); toast(ED.deptLabel(db, k) + ' 파일을 만들었습니다'); });
    }, { ok: '파일 만들기' });
  }
  function openDeptFile(obj) {
    var r = X.read(obj); if (r.error) { toast(r.error); return; }
    var db = App.db, p = r.pkg;
    if (!db.settings.onboarded && !ED.hasData(db)) {
      return openSheet('받은 부서 파일', '<p class="confirm-text"><b>' + esc(p.deptLabel || '한 부서') + '</b> 파일입니다' + (p.from ? ' (' + esc(p.from) + ')' : '') + '. 이 휴대폰을 어떻게 쓰시나요?</p>' + V.radios('mode', [{ k: 'dept', label: '이 부서 담당' }, { k: 'all', label: '전체를 맡은 교역자' }], 'dept') + F('내 이름과 직분', V.inp('pastor', '', { ph: '예: 홍길동 집사' })), function (f) {
        var pv = X.preview(db, p); if (pv.newDept) { db.settings.depts.push({ k: pv.dept, label: pv.label, hidden: false }); }
        db.settings.mode = f.mode; db.settings.dept = f.mode === 'dept' ? pv.dept : ''; db.settings.pastor = f.pastor.trim(); db.settings.onboarded = true; flush(); later(function () { mergeSheet(X.preview(db, p)); });
      }, { ok: '다음' });
    }
    mergeSheet(X.preview(db, p));
  }
  var KIND_LABEL = { event: '행사', budget: '예산', volunteer: '봉사자', plan: '새해 예산안' };
  function mergeSheet(pv) {
    if (pv.wrongDept) { openSheet('다른 부서 파일', '<p class="confirm-text">이 파일은 <b>' + esc(pv.label) + '</b> 것입니다. 이 휴대폰은 <b>' + esc(ED.deptLabel(App.db, App.db.settings.dept)) + '</b> 담당으로 되어 있어 합치지 않습니다.</p>', null); return; }
    var n = { new: pv.count('new'), changed: pv.count('changed'), conflict: pv.count('conflict'), same: pv.count('same') + pv.count('kept'), gone: pv.count('gone') }, of = function (s) { return pv.items.filter(function (i) { return i.state === s; }); };
    var li = function (i, extra) { return '<li><b>' + esc(i.title) + '</b><small>' + KIND_LABEL[i.kind] + (extra ? ' · ' + esc(extra) : '') + '</small></li>'; }, group = function (t, a, f, open) { return a.length ? '<details class="mg"' + (open ? ' open' : '') + '><summary>' + t + ' <b>' + a.length + '</b>' + I('down', 'sm') + '</summary><ul>' + a.slice(0, 100).map(f).join('') + '</ul></details>' : ''; }, d = function (i) { return X.diff(i.kind, i.mine, i.x); };
    var nothing = !n.new && !n.changed && !n.conflict && !pv.deletions.length;
    var body = '<p class="confirm-text"><b>' + esc(pv.label) + '</b>' + (pv.from ? ' · ' + esc(pv.from) : '') + ' · ' + esc(ED.fmtMD(pv.sentAt)) + '에 만든 파일</p>' + (pv.newDept ? '<p class="slot-warn">' + I('alert', 'sm') + '<span>이 앱에 없던 부서입니다. 합치면 부서 목록에 더합니다.</span></p>' : '') +
      '<div class="mg-sum"><span class="tag new">새로 ' + n.new + '</span><span class="tag due">바뀜 ' + n.changed + '</span><span class="tag rest">그대로 ' + n.same + '</span>' + (n.conflict ? '<span class="tag urgent">양쪽에서 고침 ' + n.conflict + '</span>' : '') + (pv.deletions.length ? '<span class="tag urgent">지움 ' + pv.deletions.length + '</span>' : '') + '</div>' + (nothing ? '<p class="calm small">바뀐 것이 없습니다.</p>' : '') +
      (n.conflict ? '<h3 class="month">양쪽에서 고친 항목: 어느 것을 쓸까요</h3>' + of('conflict').slice(0, 100).map(function (i) { return '<div class="mg-c"><b>' + esc(i.title) + '</b><small>' + KIND_LABEL[i.kind] + ' · ' + esc(d(i)) + '</small>' + V.radios('w:' + esc(i.kind + ':' + i.id), [{ k: 'file', label: '받은 것' + (i.win === 'file' ? ' (더 새것)' : '') }, { k: 'mine', label: '내 것' + (i.win === 'mine' ? ' (더 새것)' : '') }], i.win) + '</div>'; }).join('') : '') +
      group('새로 들어오는 것', of('new'), function (i) { return li(i, i.kind === 'event' ? ED.fmtShortW(i.x.start) : i.kind === 'budget' ? ED.won(i.x.planned) : i.kind === 'plan' ? ED.won(i.x.amount) : ''); }, true) + group('바뀌는 것', of('changed'), function (i) { return li(i, d(i)); }, true) + group('내 쪽이 더 새것이라 그대로 둠', of('kept'), function (i) { return li(i, d(i)); }) +
      (pv.deletions.length ? group('담당자가 지운 것', pv.deletions, function (i) { return li(i); }, true) + V.toggle('del', '여기서도 지우기', pv.delDefault ? '위 목록이 지워집니다. 되돌릴 수 있습니다' : '개수가 많아 꺼 두었습니다. 목록을 살펴보고 켜 주세요', pv.delDefault) : '') + (n.gone ? '<p class="hint">여기서 이미 지운 ' + n.gone + '건은 다시 넣지 않습니다.</p>' : '') +
      (pv.foreign ? '<p class="hint">다른 부서 것 ' + pv.foreign + '건은 받지 않습니다.</p>' : '') + (pv.bad ? '<p class="hint">읽을 수 없는 ' + pv.bad + '건은 뺐습니다.</p>' : '');
    openSheet('부서 파일 합치기', body, function (f) {
      var win = {}; Object.keys(f).forEach(function (k) { if (k.indexOf('w:') === 0) win[k.slice(2)] = f[k]; });
      withUndo(function (r) { return r.added || r.changed || r.deleted ? '합쳤습니다: 새로 ' + r.added + ', 바뀜 ' + r.changed + (r.deleted ? ', 지움 ' + r.deleted : '') : '바뀐 것이 없습니다'; }, function () { return X.apply(App.db, pv, { win: win, del: !!f.del }); });
    }, { ok: nothing ? '확인' : '합치기' });
  }
  function bulletinSheet(only) {
    var db = App.db, L = only ? [only] : ED.upcoming(ED.scope(db).events, 60); if (!L.length) { toast('앞으로 60일 안에 보낼 행사가 없습니다'); return; }
    var near = !!(root.Family && Family.here());
    openSheet('주보 만들기로 보내기', '<p class="confirm-text">행사 이름·부서·날짜·장소와 "주보에 실을 한 줄"만 나갑니다. 봉사자·예산·메모는 나가지 않습니다.</p><ul class="list panel pick-list">' + L.map(function (e) { return '<li><label class="item"><span class="check big"><input type="checkbox" data-multi name="ids" value="' + esc(e.id) + '"' + (only || e.start <= ED.addDays(ED.todayISO(), 35) ? ' checked' : '') + '><span></span></span><span class="main"><span class="title">' + esc(ED.eventTitle(e)) + '</span><span class="meta wrap">' + esc(ED.whenText(e)) + '</span><span class="meta wrap">' + (e.bulletin ? esc(e.bulletin) : '주보 한 줄 없음') + '</span></span></label></li>'; }).join('') + '</ul>', function (f) {
      var pick = L.filter(function (e) { return (f.ids || []).indexOf(e.id) >= 0; }); if (!pick.length) { toast('보낼 행사를 골라 주세요'); return false; }
      var pkg = X.eventsPack(db, pick);
      if (near && Family.sendFrom('edu', 'bulletin', pkg)) { toast('행사 ' + pick.length + '건을 보냈습니다. 주보 만들기를 열면 받습니다', '열기', function () { location.href = '../bulletin/'; }); return; }
      shareFile(JSON.stringify(pkg), R.safeName('교육부행사-' + ED.todayISO()) + '.events.json', 'application/json');
    }, { ok: near ? '이 기기의 주보 만들기로 보내기' : '파일로 보내기 (.events.json)' });
  }

  function spaceSheet() {
    var db = App.db, L = ED.upcoming(ED.scope(db).events, 180); if (!L.length) { toast('앞으로 여섯 달 안에 보낼 행사가 없습니다'); return; }
    var near = !!(root.Family && Family.here());
    openSheet('장소 예약 신청하기', '<p class="confirm-text">행사 이름·부서·장소·날짜와 시각만 나갑니다. 공간을 맡은 분이 받아서 확정하고, 같은 행사를 다시 보내도 두 번 들어가지 않습니다.</p><ul class="list panel pick-list">' + L.map(function (e) { return '<li><label class="item"><span class="check big"><input type="checkbox" data-multi name="ids" value="' + esc(e.id) + '"' + (e.place ? ' checked' : '') + '><span></span></span><span class="main"><span class="title">' + esc(ED.eventTitle(e)) + '</span><span class="meta wrap">' + esc(ED.whenText(e)) + '</span><span class="meta wrap">' + (e.place ? esc(e.place) : '장소를 아직 적지 않음') + '</span></span></label></li>'; }).join('') + '</ul>', function (f) {
      var pick = L.filter(function (e) { return (f.ids || []).indexOf(e.id) >= 0; }); if (!pick.length) { toast('보낼 행사를 골라 주세요'); return false; }
      var pkg = X.bookingPack(db, pick);
      if (near && Family.sendFrom('edu', 'space', pkg)) { toast('행사 ' + pick.length + '건을 신청했습니다. 공간·비품 앱을 열면 받습니다', '열기', function () { location.href = '../space/'; }); return; }
      shareFile(JSON.stringify(pkg), R.safeName('교육부장소신청-' + ED.todayISO()) + '.booking.json', 'application/json');
    }, { ok: near ? '이 기기의 공간·비품으로 보내기' : '파일로 보내기 (.booking.json)' });
  }

  function financeSheet() {
    var db = App.db, L = X.spendable(db); if (!L.length) { toast('청구하거나 정산한 지출이 없습니다'); return; }
    var near = !!(root.Family && Family.here());
    openSheet('교회 재정으로 보내기', '<p class="confirm-text">항목 이름·부서·행사 이름·금액·날짜만 나갑니다. 메모와 영수증 사진은 나가지 않습니다. 회계 쪽에서는 "청구"로 받고, 같은 것을 다시 보내도 두 번 들어가지 않습니다.</p><ul class="list panel pick-list">' + L.map(function (b) { return '<li><label class="item"><span class="check big"><input type="checkbox" data-multi name="ids" value="' + esc(b.id) + '" checked><span></span></span><span class="main"><span class="title">' + esc(b.title) + '</span><span class="meta wrap">' + esc([ED.deptLabel(db, b.dept), ED.labelIn(ED.BSTATUSES, b.status), ED.won(X.spendAmt(b))].filter(Boolean).join(' · ')) + '</span></span></label></li>'; }).join('') + '</ul>', function (f) {
      var pick = L.filter(function (b) { return (f.ids || []).indexOf(b.id) >= 0; }); if (!pick.length) { toast('보낼 지출을 골라 주세요'); return false; }
      var pkg = X.spendPack(db, pick);
      if (near && Family.sendFrom('edu', 'finance', pkg)) { toast('지출 ' + pick.length + '건을 보냈습니다. 교회 재정을 열면 받습니다', '열기', function () { location.href = '../finance/'; }); return; }
      shareFile(JSON.stringify(pkg), R.safeName('교육부지출-' + ED.todayISO()) + '.spend.json', 'application/json');
    }, { ok: near ? '이 기기의 교회 재정으로 보내기' : '파일로 보내기 (.spend.json)' });
  }

  /* ---------------------------------------------------------------- 잠금 */
  var hiddenAt = 0, locked = false;
  function showLock() {
    if (!App.db.settings.lock.enabled) return; locked = true; closeSheet();
    var el = $('#lock'); el.hidden = false; document.body.classList.add('is-locked');
    el.innerHTML = '<div class="lock-box"><div class="lock-mark">' + I('lock', 'lg') + '</div><h2>교육부서 운영</h2><p>PIN을 입력해 주세요</p><form id="lock-form" autocomplete="off"><input class="input pin" id="pin-in" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" aria-label="PIN" autocomplete="off"><button class="btn primary block" type="submit">열기</button></form><p class="lock-msg" id="lock-msg" role="alert"></p><button class="btn ghost" type="button" id="pin-forgot">PIN을 잊었어요</button></div>';
    setTimeout(function () { var p = $('#pin-in'); if (p) p.focus(); }, 50);
    $('#lock-form').onsubmit = function (e) {
      e.preventDefault(); e.stopPropagation();
      ED.Security.verifyPin($('#pin-in').value, App.db.settings.lock).then(function (ok) {
        if (ok) { locked = false; el.hidden = true; el.innerHTML = ''; document.body.classList.remove('is-locked'); }
        else { $('#lock-msg').textContent = 'PIN이 맞지 않습니다'; $('#pin-in').value = ''; var b = $('.lock-box'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
      });
    };
    $('#pin-forgot').onclick = function () {
      $('#lock-msg').innerHTML = 'PIN은 이 기기에만 있어 되찾을 수 없습니다. 백업 파일이 있다면 모든 기록을 지운 뒤 복원할 수 있습니다. <button class="btn danger" type="button" id="pin-wipe">모든 기록 지우기</button>';
      $('#pin-wipe').onclick = function () { if (!root.confirm('이 기기의 교육부서 운영 기록과 영수증 사진을 모두 지웁니다. 되돌릴 수 없습니다. 계속할까요?')) return; App.db = ED.emptyDB(); flush().then(function () { return S.cleanPhotos(App.db); }).then(function () { location.reload(); }); };
    };
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); if (S.hasPending()) flush(); }
    else if (hiddenAt && App.db.settings.lock.enabled && !locked && Date.now() - hiddenAt > App.db.settings.lock.after * 60000) showLock();
  });
  function pinSheet() {
    if (!ED.Security.available()) { toast('이 브라우저에서는 잠금을 쓸 수 없습니다. https 주소에서 열어 주세요'); return; }
    var p = function (n, f) { return '<input class="input pin" type="password" name="' + n + '" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="new-password"' + (f ? ' autofocus' : '') + '>'; };
    openSheet('PIN 정하기', '<p class="confirm-text">숫자 4~8자리. 잊으면 되찾을 수 없으니 꼭 기억해 두세요.</p>' + F('새 PIN', p('a', true)) + F('한 번 더', p('b')), function (f) {
      if (!/^\d{4,8}$/.test(f.a || '')) { toast('숫자 4~8자리로 정해 주세요'); return false; } if (f.a !== f.b) { toast('두 번 입력한 PIN이 다릅니다'); return false; }
      ED.Security.hashPin(f.a).then(function (r) { App.db.settings.lock = { enabled: true, hash: r.hash, salt: r.salt, after: App.db.settings.lock.after || 5 }; flush(); render(); toast('PIN 잠금을 켰습니다'); });
    }, { ok: 'PIN 저장' });
  }
  function verifySheet(title, then) { openSheet(title, F('지금 PIN', '<input class="input pin" type="password" name="p" inputmode="numeric" maxlength="8" autocomplete="off" autofocus>'), function (f) { ED.Security.verifyPin(f.p || '', App.db.settings.lock).then(function (ok) { if (ok) later(then); else toast('PIN이 맞지 않습니다'); }); }, { ok: '확인' }); }

  /* ---------------------------------------------------------------- 백업·복원 */
  function backupName(e) { return '교육부서-' + (e ? '암호백업-' : '백업-') + ED.todayISO() + '.json'; }
  function withBackup(fn) { return S.allPhotos(App.db).then(function (m) { return fn(R.backupObj(App.db, m)); }).then(function (ok) { if (ok !== false) { App.db.settings.lastBackupAt = ED.nowIso(); flush(); render(); } }, function () { toast('백업 파일을 만들지 못했습니다'); }); }
  function plainBackup(share) { var run = function () { withBackup(function (o) { var t = JSON.stringify(o); if (share) return shareFile(t, backupName(), 'application/json'); download(t, backupName(), 'application/json'); toast('백업 파일을 저장했습니다'); }); }; if (App.db.settings.lock.enabled) confirmSheet('암호 없는 백업', '이 파일은 누구나 열어 볼 수 있습니다. 잠금을 쓰고 계시니 "암호 걸어 백업"을 권합니다.', '그래도 암호 없이 받기', run); else run(); }
  function encBackup() {
    if (!ED.Security.available()) { toast('이 브라우저에서는 암호 백업을 쓸 수 없습니다. https 주소에서 열어 주세요'); return; }
    openSheet('암호 걸어 백업', '<p class="confirm-text">비밀번호를 잊으면 이 백업은 누구도 열 수 없습니다. 6자 이상으로 정해 주세요.</p>' + F('비밀번호', '<input class="input" type="password" name="a" autocomplete="new-password" autofocus>') + F('한 번 더', '<input class="input" type="password" name="b" autocomplete="new-password">'), function (f) {
      if ((f.a || '').length < 6) { toast('6자 이상으로 정해 주세요'); return false; } if (f.a !== f.b) { toast('두 번 입력한 비밀번호가 다릅니다'); return false; }
      withBackup(function (o) { return ED.Security.encryptJSON(o, f.a).then(function (env) { download(JSON.stringify(env), backupName(true), 'application/json'); toast('암호 백업을 저장했습니다'); }); });
    }, { ok: '암호 백업 저장' });
  }
  function counts(db) { return '행사 ' + db.events.length + ', 예산 ' + db.budgets.length + ', 봉사자 ' + db.volunteers.length; }
  function replaceWith(next, msg, photos) {
    var run = function () {
      var snap = snapshot(), cur = App.db; S.putPhotos(photos || {}).then(function () { next.settings.lock = cur.settings.lock; next.settings.onboarded = true; App.db = next; flush(); applyLook(); go('#/'); toast(msg, '되돌리기', function () { restoreSnap(snap); }); }, function () { toast('저장 공간이 모자라 사진을 넣지 못했습니다. 기록은 그대로입니다'); });
    };
    if (!ED.hasData(App.db)) return run();
    confirmSheet('파일 내용으로 바꾸기', '지금 기록: ' + counts(App.db) + '<br>파일: ' + counts(next) + '<br><br>지금 기록을 파일 내용으로 바꿉니다. 바로 뒤에는 되돌릴 수 있습니다.', '바꾸기', run, true);
  }
  function openObj(obj) {
    if (ED.Security.isEncrypted(obj)) {
      openSheet('암호 백업 열기', F('백업할 때 정한 비밀번호', '<input class="input" type="password" name="pass" autocomplete="off" autofocus>'), function (f) { ED.Security.decryptJSON(obj, f.pass || '').then(function (p) { later(function () { openObj(p); }); }, function () { toast('비밀번호가 맞지 않습니다'); }); }, { ok: '열기' }); return;
    }
    if (ED.isObj(obj) && obj.format === X.FORMAT) return openDeptFile(obj);
    var b = R.readBackup(obj); if (b) return replaceWith(b.db, '복원했습니다' + (b.lost ? ' (사진 ' + b.lost + '장은 파일에 없었습니다)' : ''), b.photos);
    var d = ED.Draft.convert(obj);
    if (d) { if (d.allSample) { toast('손대지 않은 예시 기록만 있어 옮길 것이 없습니다'); return; } return replaceWith(d.db, '초안 기록을 옮겼습니다: ' + counts(d.db) + (d.skipped ? ' (예시 ' + d.skipped + '건은 뺌)' : '')); }
    toast('교육부서 운영에서 여는 파일이 아닙니다');
  }
  function openFile(file) { readFile(file).then(function (t) { var o; try { o = JSON.parse(t.replace(/^\uFEFF/, '')); } catch (e) { toast('파일을 읽지 못했습니다'); return; } openObj(o); }, function () { toast('파일을 읽지 못했습니다'); }); }
  function loadSample() { var run = function () { var snap = snapshot(), lock = App.db.settings.lock; App.db = ED.Sample.build(); App.db.settings.lock = lock; flush(); applyLook(); go('#/'); toast('예시를 불러왔습니다 (모두 가상)', '되돌리기', function () { restoreSnap(snap); }); }; if (ED.hasData(App.db)) confirmSheet('예시 기록', '지금 기록을 가상의 예시로 바꿉니다. 바로 뒤에는 되돌릴 수 있습니다.', '예시 불러오기', run, true); else run(); }

  /* ---------------------------------------------------------------- click */
  function find(kind, id) { return ED.byId(App.db[ED.LISTS[kind]], id); }
  function subOf(list, id) { return ED.byId(list, id); }
  function chatOpts() { var u = App.ui.exp; return { kind: u.kind, days: u.days, names: u.names, dept: u.dept }; }
  function icsSave(evs) { if (!evs.length) { toast('다가오는 행사가 없습니다'); return; } download(R.ics(App.db, evs), '교육부서-행사.ics', 'text/calendar;charset=utf-8'); toast('캘린더 파일을 저장했습니다. 열면 캘린더에 들어갑니다'); }
  function setUi(o, k, v) { o[k] = v; render(); }
  function onClick(e) {
    var sa = e.target.closest('[data-sheet-act]'); if (sa) return onSheetAct(sa);
    if (e.target.closest('[data-close]')) { closeSheet(); return; }
    var el = e.target.closest('[data-act]'); if (!el) return;
    var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub'), v = el.getAttribute('data-v'), db = App.db, s = db.settings, u = App.ui, y = s.fiscalYear, x;
    switch (act) {
      /* 행사 */
      case 'new-event': newEventSheet(); break;
      case 'all-tasks': u.allTasks = !u.allTasks; render(); break;
      case 'show-done': u.showDone = !u.showDone; render(); break;
      case 'events-tab': setUi(u.events, 'tab', v); break;
      case 'events-dept': setUi(u.events, 'dept', v); break;
      case 'edit-event': if ((x = find('event', id))) editEventSheet(x); break;
      case 'event-more': if ((x = find('event', id))) eventMore(x); break;
      case 'event-done': if ((x = find('event', id))) withUndo('완료로 바꿨습니다', function () { x.status = 'done'; ED.touch(x); }); break;
      case 'ev-status': if ((x = find('event', id)) && x.status !== v) withUndo(ED.labelIn(ED.STATUSES, v) + '(으)로 바꿨습니다', function () { x.status = v; ED.touch(x); }); break;
      case 'edit-task': if ((x = find('event', id)) && subOf(x.tasks, sub)) taskSheet(x, subOf(x.tasks, sub)); break;
      case 'add-slot': if ((x = find('event', id))) slotSheet(x, null); break;
      case 'edit-slot': if ((x = find('event', id)) && subOf(x.slots, sub)) slotSheet(x, subOf(x.slots, sub)); break;
      case 'pick-vol': if ((x = find('event', id)) && subOf(x.slots, sub)) pickSheet(x, subOf(x.slots, sub)); break;
      case 'slot-state': { x = find('event', id); var sl = x && subOf(x.slots, sub); if (!sl) return; sl.state = v; ED.touch(x); save(); render(); if (v === 'no') toast('다른 분을 정해 볼까요?', '추천 보기', function () { pickSheet(x, sl); }); break; }
      case 'text-all': if ((x = find('event', id))) textSheet(x); break;
      case 'chat-event': if ((x = find('event', id))) shareText(ED.eventTitle(x), R.chatText(db, { event: x })); break;
      /* 예산 */
      case 'new-budget': budgetSheet(null, el.getAttribute('data-event') || ''); break;
      case 'edit-budget': if ((x = find('budget', id))) budgetSheet(x); break;
      case 'budget-more': if ((x = find('budget', id))) openSheet(esc(x.title), '<div class="sheet-list">' + btn('b-edit', 'edit', '금액·내용 고치기', did(id)) + (x.photos.length ? btn('b-print', 'print', '영수증 인쇄', did(id)) : '') + btn('b-del', 'trash', '이 항목 지우기', did(id), 'danger') + '</div>', null); break;
      case 'b-status': if ((x = find('budget', id))) statusSheet(x, v); break;
      case 'budget-tab': u.budget.tab = v; render(true); break;
      case 'budget-dept': setUi(u.budget, 'dept', v); break;
      case 'budget-f': setUi(u.budget, 'f', v); break;
      case 'close-dept': u.budget.dept = v; u.budget.tab = 'list'; u.budget.f = 'all'; render(true); break;
      case 'photo-add': if ((x = find('budget', id))) addPhotos(x, v === 'camera'); break;
      case 'photo-open': if ((x = find('budget', id))) photoSheet(x, sub); break;
      case 'next-step': if (ED.stepNext(db, y, id, Number(v))) { save(); patchNext(id); } break;
      case 'next-reset': confirmSheet('전년대로', '고친 금액을 모두 ' + y + '년 편성액으로 돌립니다.', '돌리기', function () { withUndo('전년대로 돌렸습니다', function () { ED.resetNext(db, y, u.budget.dept); }); }); break;
      case 'new-plan': planSheet(); break;
      case 'plan-del': if (find('plan', id)) withUndo('지웠습니다', function () { ED.remove(db, 'plan', id); }); break;
      case 'start-year': confirmSheet((y + 1) + '년 시작하기', (y + 1) + ' 예산안 금액을 새 편성액으로 옮깁니다. ' + y + '년 기록은 그대로 남습니다.', '시작하기', function () { withUndo(function (r) { return (y + 1) + '년을 시작했습니다. 항목 ' + r.added + '건' + (r.skipped ? ' (0원이거나 이미 옮긴 ' + r.skipped + '건은 뺌)' : ''); }, function () { var r = ED.startYear(db, y); u.budget.tab = 'list'; return r; }); }); break;
      /* 봉사자 */
      case 'new-vol': volSheet(null); break;
      case 'edit-vol': if ((x = find('volunteer', id))) volSheet(x); break;
      case 'vol-more': if ((x = find('volunteer', id))) openSheet(esc(x.name), '<div class="sheet-list">' + btn('v-edit', 'edit', '고치기', did(id)) + btn('v-active', 'clock', x.active ? '잠시 쉼으로 (추천에서 빼기)' : '다시 함께하기', did(id)) + btn('v-del', 'trash', '명단에서 지우기', did(id), 'danger') + '</div>', null); break;
      case 'off-del': if ((x = find('volunteer', id))) withUndo('지웠습니다', function () { x.off = x.off.filter(function (d) { return d !== v; }); ED.touch(x); }); break;
      case 'people-tab': setUi(u.people, 'tab', v); break;
      case 'people-dept': setUi(u.people, 'dept', v); break;
      /* 내보내기·주고받기 */
      case 'send-dept': sendDept(v); break;
      case 'to-bulletin': bulletinSheet(null); break; case 'to-finance': financeSheet(); break; case 'to-space': spaceSheet(); break;
      case 'exp-kind': setUi(u.exp, 'kind', v); break;
      case 'exp-days': setUi(u.exp, 'days', Number(v)); break;
      case 'chat-share': shareText('교육부서 안내', R.chatText(db, chatOpts())); break;
      case 'chat-copy': copyText(R.chatText(db, chatOpts())).then(copied); break;
      case 'print': printHtml(R.reportHtml(db, { kind: v, dept: curDept() })); break;
      case 'print-receipts': printReceipts(id ? { id: id } : { dept: curDept() }); break;
      case 'csv': { var k = { budget: ['예산-' + y, function () { return R.budgetCSV(db, y, curDept()); }], next: [(y + 1) + '-예산안', function () { return R.nextCSV(db, y, curDept()); }], roster: ['봉사자배정', function () { return R.rosterCSV(db, curDept()); }] }[v]; download(k[1](), '교육부서-' + k[0] + '.csv', 'text/csv;charset=utf-8'); toast('CSV 파일을 저장했습니다'); break; }
      case 'csv-vol': openSheet('봉사자 명단 CSV', V.toggle('phone', '연락처 넣기', '남에게 보낼 파일이면 꺼 두세요', false), function (f) { download(R.volunteerCSV(db, f.phone, u.exp.dept), '교육부서-봉사자.csv', 'text/csv;charset=utf-8'); toast('명단을 저장했습니다'); }, { ok: '저장하기' }); break;
      case 'ics': icsSave(ED.upcoming(ED.scope(db, u.exp.dept).events)); break;
      case 'md': openSheet('옵시디언 노트', '<div class="field"><span>어떤 노트</span>' + V.radios('kind', [{ k: 'ops', label: '운영 노트' }, { k: 'meeting', label: '회의록' }, { k: 'close', label: '결산' }], 'ops') + '</div><p class="hint">메모와 전화번호는 들어가지 않습니다.</p>', function (f) { download(R.markdown(db, { kind: f.kind, dept: u.exp.dept }), '교육부서-' + { ops: '운영노트', meeting: '회의록', close: '결산' }[f.kind] + '-' + ED.todayISO() + '.md', 'text/markdown;charset=utf-8'); toast('노트를 저장했습니다'); }, { ok: '.md 저장' }); break;
      /* 설정 */
      case 'tpl-reset': s.templates[v] = ED.SMS[v]; save(); render(); toast('처음 문구로 되돌렸습니다'); break;
      case 'dept-hide': s.depts.forEach(function (d) { if (d.k === v) d.hidden = !d.hidden; }); save(); render(); break;
      case 'dept-del': if (!ED.deptInUse(db, v)) withUndo('부서를 지웠습니다', function () { s.depts = s.depts.filter(function (d) { return d.k !== v; }); }); break;
      case 'set-mode': s.mode = v; if (v === 'dept' && !s.dept) s.dept = (ED.shownDepts(db).filter(function (d) { return d.k !== 'edu'; })[0] || s.depts[0]).k; save(); render(); break;
      case 'set-fy': s.fyStart = Number(v); s.fiscalYear = ED.fiscalYearOf(ED.todayISO(), s.fyStart); save(); render(); break;
      case 'set-font': s.fontScale = Number(v); save(); applyLook(); render(); break;
      case 'set-theme': s.theme = v; save(); applyLook(); render(); break;
      case 'set-season': s.seasonMode = v; save(); applyLook(); render(); break;
      case 'set-lock-after': s.lock.after = Number(v); save(); render(); break;
      case 'change-pin': verifySheet('PIN 바꾸기', pinSheet); break;
      case 'backup': plainBackup(false); break;
      case 'backup-share': plainBackup(true); break;
      case 'backup-enc': encBackup(); break;
      case 'persist': S.persist().then(function (r) { toast(r ? '이 기기에 오래 보관하도록 요청했습니다' : '이 브라우저는 요청을 받지 않았습니다. 홈 화면에 설치하면 더 안전합니다'); }); break;
      case 'sample': loadSample(); break;
      case 'reset': openSheet('모든 기록 지우기', '<p class="confirm-text">행사·예산·봉사자와 영수증 사진을 모두 지웁니다. 먼저 백업 파일을 받아 두세요. 계속하려면 아래에 <b>삭제</b>라고 적어 주세요.</p><input class="input" name="w" autocomplete="off" aria-label="삭제라고 적기" autofocus>', function (f) {
        if ((f.w || '').trim() !== '삭제') { toast('"삭제"라고 적어 주세요'); return false; }
        var snap = snapshot(), keep = s; App.db = ED.emptyDB(); ['church', 'pastor', 'mode', 'dept', 'depts', 'fyStart', 'templates', 'theme', 'fontScale', 'seasonMode', 'lock'].forEach(function (k2) { App.db.settings[k2] = keep[k2]; }); App.db.settings.onboarded = true; flush(); go('#/');
        toast('모두 지웠습니다', '되돌리기', function () { restoreSnap(snap); }); setTimeout(function () { S.cleanPhotos(App.db); }, 20000);
      }, { ok: '모두 지우기', danger: true }); break;
      case 'install': if (App.installPrompt) { App.installPrompt.prompt(); App.installPrompt.userChoice.then(function () { App.installPrompt = null; render(); }); } break;
    }
  }
  /* 지금 화면에서 고른 부서 */
  function curDept() { var n = App.route.name; return n === 'budget' ? App.ui.budget.dept : n === 'people' ? App.ui.people.dept : n === 'export' ? App.ui.exp.dept : 'all'; }
  function onSheetAct(el) {
    var act = el.getAttribute('data-sheet-act'), id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub'), v = el.getAttribute('data-v'), db = App.db, x;
    if (act === 'text-key') { textSheet(textCtx.ev, v); return; } if (act === 'text-send') { sendText(id, el); return; }
    closeSheet();
    switch (act) {
      case 'assign': case 'unassign': if ((x = find('event', id)) && subOf(x.slots, sub)) assignTo(x, subOf(x.slots, sub), act === 'assign' ? v : ''); break;
      case 'new-vol-here': if ((x = find('event', id)) && subOf(x.slots, sub)) later(function () { volSheet(null, { ev: x, s: subOf(x.slots, sub) }); }); break;
      case 'task-del': if ((x = find('event', id))) withUndo('할 일을 지웠습니다', function () { x.tasks = x.tasks.filter(function (t) { return t.id !== sub; }); ED.touch(x); }); break;
      case 'slot-del': if ((x = find('event', id))) withUndo('자리를 지웠습니다', function () { x.slots = x.slots.filter(function (t) { return t.id !== sub; }); ED.touch(x); }); break;
      case 'chat-ev': if ((x = find('event', id))) shareText(ED.eventTitle(x), R.chatText(db, { event: x })); break;
      case 'ics-ev': if ((x = find('event', id))) icsSave([x]); break;
      case 'bulletin-ev': if ((x = find('event', id))) later(function () { bulletinSheet(x); }); break;
      case 'receipts-ev': if ((x = find('event', id))) { var b0 = db.budgets.filter(function (b) { return b.eventId === id && b.photos.length; })[0]; printReceipts({ eventId: id, year: b0 ? b0.year : 0 }); } break;
      case 'ev-del': if ((x = find('event', id))) later(function () { confirmSheet('행사 지우기', '"' + esc(ED.eventTitle(x)) + '"의 준비 목록과 맡은 분이 함께 지워집니다. 예산 항목은 남습니다.', '지우기', function () { var snap = snapshot(); ED.remove(App.db, 'event', id); flush(); go('#/events'); toast('행사를 지웠습니다', '되돌리기', function () { restoreSnap(snap); }); }, true); }); break;
      case 'b-edit': if ((x = find('budget', id))) later(function () { budgetSheet(x); }); break;
      case 'b-print': printReceipts({ id: id }); break;
      case 'b-del': { var s1 = snapshot(); ED.remove(db, 'budget', id); flush(); go('#/budget'); toast('항목을 지웠습니다', '되돌리기', function () { restoreSnap(s1); }); break; }
      case 'photo-del': if ((x = find('budget', id))) withUndo('사진을 지웠습니다', function () { x.photos = x.photos.filter(function (p) { return p.id !== sub; }); ED.touch(x); }); break;
      case 'v-edit': if ((x = find('volunteer', id))) later(function () { volSheet(x); }); break;
      case 'v-active': if ((x = find('volunteer', id))) withUndo(x.active ? '쉼으로 바꿨습니다' : '다시 함께합니다', function () { x.active = !x.active; ED.touch(x); }); break;
      case 'v-del': { var s2 = snapshot(); ED.remove(db, 'volunteer', id); flush(); go('#/people'); toast('명단에서 지웠습니다. 맡은 자리는 비워 두었습니다', '되돌리기', function () { restoreSnap(s2); }); break; }
    }
  }

  /* ---------------------------------------------------------------- 입력 */
  function applyBind(el) {
    var p = el.getAttribute('data-bind').split('.'), k = p[1], id = el.getAttribute('data-id'), db = App.db, v = el.value, x;
    if (p[0] === 'settings') db.settings[k] = v;
    else if (p[0] === 'tpl') db.settings.templates[k] = v;
    else if (p[0] === 'dept') { if (!v.trim()) return; db.settings.depts.forEach(function (d) { if (d.k === id) d.label = v.trim().slice(0, 20); }); }
    else if (p[0] === 'ev') { if (!(x = find('event', id))) return; x[k] = v; ED.touch(x); }
    else if (p[0] === 'vol') { if (!(x = find('volunteer', id))) return; x[k] = v; ED.touch(x); }
    else return;
    save();
  }
  /* 금액 칸: 적는 동안 쉼표. 커서 오른쪽 숫자 개수를 지켜 자리를 맞춤 */
  function commaInput(el) { var right = el.value.slice(el.selectionStart).replace(/\D/g, '').length, d = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 12); el.value = d.replace(/\B(?=(\d{3})+$)/g, ','); var i = el.value.length; while (i > 0 && right > 0) { i--; if (/\d/.test(el.value[i])) right--; } try { el.setSelectionRange(i, i); } catch (e) {} }
  var SEARCH = { 'events-q': 'events', 'budget-q': 'budget', 'people-q': 'people' }, composing = false;
  function runSearch(el) { App.ui[SEARCH[el.id]].q = el.value; var pos = el.selectionStart, id = el.id; render(); var q = $('#' + id); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} } }
  function onInput(e) {
    var el = e.target; if (!el.classList) return;
    if (el.classList.contains('money')) commaInput(el);
    if (SEARCH[el.id]) { if (!composing) runSearch(el); return; }
    if (el.hasAttribute('data-bind')) applyBind(el);
  }
  function onChange(e) {
    var el = e.target, db = App.db, s = db.settings, act = el.getAttribute('data-act-change'), id = el.getAttribute('data-id'), x;
    if (el.closest('[data-ob-mode]')) { $('.ob-dept').hidden = el.value !== 'dept'; return; }
    if (!act || el.closest('#sheet')) return;
    if (act === 'open-file') { if (el.files[0]) openFile(el.files[0]); el.value = ''; }
    else if (act === 'task') { x = find('event', id); var t = x && subOf(x.tasks, el.getAttribute('data-sub')); if (!t) return; var on = el.checked; withUndo(on ? '마쳤습니다: ' + t.text : '다시 할 일로 두었습니다', function () { t.done = on; t.doneAt = on ? ED.todayISO() : ''; ED.touch(x); }); }
    else if (act === 'year') { s.fiscalYear = Number(el.value); save(); render(); }
    else if (act === 'next-amount') { if (ED.setNext(db, s.fiscalYear, id, el.value)) { save(); patchNext(id); } }
    else if (act === 'receipt') { if (!(x = find('budget', id))) return; x.receipt = el.checked; ED.touch(x); save(); render(); }
    else if (act === 'people-role') setUi(App.ui.people, 'role', el.value);
    else if (act === 'exp-dept') setUi(App.ui.exp, 'dept', el.value);
    else if (act === 'exp-names') setUi(App.ui.exp, 'names', el.checked);
    else if (act === 'set-dept') { s.dept = el.value; save(); render(); }
    else if (act === 'lock-toggle') { if (el.checked) { el.checked = false; pinSheet(); } else { el.checked = true; verifySheet('잠금 끄기', function () { App.db.settings.lock = { enabled: false, hash: '', salt: '', after: App.db.settings.lock.after }; flush(); render(); toast('잠금을 껐습니다'); }); } }
  }
  function onSubmit(e) {
    var form = e.target, db = App.db;
    if (form.closest('#sheet')) { e.preventDefault(); var fn = sheetSubmit; if (!fn) { closeSheet(); return; } var r = fn(formData(form)); if (r !== false && sheetSubmit === fn) closeSheet(); return; }
    var kind = form.getAttribute('data-form'); if (!kind) return; e.preventDefault(); var f = formData(form), id = form.getAttribute('data-id'), x;
    if (kind === 'onboard') { var s = db.settings; s.church = f.church.trim(); s.pastor = f.pastor.trim(); s.mode = f.mode === 'dept' ? 'dept' : 'all'; s.dept = s.mode === 'dept' ? f.dept : ''; s.onboarded = true; flush(); S.persist(); render(true); toast('준비되었습니다. 첫 행사를 만들어 볼까요?', '행사 만들기', newEventSheet); }
    else if (kind === 'add-task') { if (!f.text.trim() || !(x = find('event', id))) return; x.tasks.push({ id: ED.uid('t'), text: f.text.trim(), due: '', lead: null, done: false, doneAt: '' }); ED.touch(x); save(); render(); var i = $('[data-form="add-task"] input'); if (i) i.focus(); toast('더했습니다. 할 일을 누르면 기한을 정할 수 있습니다'); }
    else if (kind === 'bulk-next') { var p = Number(String(f.pct).replace(/[%\s+]/g, '').replace(/−/g, '-')); if (f.pct === '' || !isFinite(p) || p < -100 || p > 1000) { toast('비율을 숫자로 적어 주세요. 예: 5, -10'); return; } App.ui.budget.pct = String(p); withUndo(function (n) { return n + '개 항목을 전년보다 ' + p + '%로 맞췄습니다'; }, function () { return ED.bulkNext(db, db.settings.fiscalYear, p, App.ui.budget.dept); }); }
    else if (kind === 'add-off') { if (!(x = find('volunteer', id))) return; if (!ED.isDate(f.from)) { toast('날짜를 골라 주세요'); return; } var to = ED.isDate(f.to) && f.to >= f.from ? f.to : f.from; if (ED.daysBetween(f.from, to) > 92) { toast('한 번에 석 달까지 넣을 수 있습니다'); return; } withUndo('못 오는 날을 더했습니다', function () { for (var d = f.from; d <= to; d = ED.addDays(d, 1)) if (x.off.indexOf(d) < 0) x.off.push(d); x.off.sort(); ED.touch(x); }); }
    else if (kind === 'add-dept') { if (!f.label.trim()) return; ED.addDept(db, f.label); save(); render(); toast('부서를 더했습니다'); }
  }

  /* ---------------------------------------------------------------- PWA */
  function setupPWA() {
    root.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.installPrompt = e; if (App.route.name === 'home' && !$('#sheet').open) render(); });
    root.addEventListener('appinstalled', function () { App.installPrompt = null; toast('홈 화면에 설치했습니다'); });
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      function ask(w) { toast('새 버전이 준비되었습니다', '업데이트', function () { w.postMessage('skipWaiting'); }); }
      if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
      reg.addEventListener('updatefound', function () { var w = reg.installing; if (w) w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
    }).catch(function () {});
    /* 처음 설치 때(전에 맡은 것이 없을 때)는 다시 불러오지 않음 */
    var had = !!navigator.serviceWorker.controller, reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (!had) { had = true; return; } if (reloading) return; reloading = true; flush().then(function () { location.reload(); }); });
  }

  /* ---------------------------------------------------------------- boot */
  function boot() {
    document.addEventListener('click', onClick); document.addEventListener('input', onInput); document.addEventListener('change', onChange); document.addEventListener('submit', onSubmit);
    document.addEventListener('compositionstart', function () { composing = true; }); document.addEventListener('compositionend', function (e) { composing = false; if (SEARCH[e.target.id]) runSearch(e.target); });
    $('#sheet').addEventListener('click', function (e) { if (e.target === $('#sheet')) closeSheet(); }); $('#sheet').addEventListener('close', function () { sheetSubmit = null; });
    root.addEventListener('hashchange', function () { closeSheet(); render(true); });
    if (root.matchMedia) { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyLook); var wq = matchMedia('(min-width: 860px)'); App.wide = wq.matches; wq.addEventListener('change', function (e) { App.wide = e.matches; render(); }); }
    root.addEventListener('pagehide', function () { if (S.hasPending()) flush(); });
    S.on(function (k) { if (k === 'error') toast('저장하지 못했습니다. 저장 공간을 확인하고 백업 파일을 받아 두세요.'); });
    S.load().then(function (r) {
      App.db = r.data; applyLook(); if (App.db.settings.lock.enabled) showLock(); render(true);
      if (r.source === 'draft') { flush(); toast('초안 기록을 옮겼습니다: ' + counts(App.db) + (r.draft.skipped ? ' (예시 ' + r.draft.skipped + '건은 뺌)' : '')); }
      if (r.source === 'saved') S.cleanPhotos(App.db);
      setupPWA(); var day = ED.todayISO(); setInterval(function () { if (ED.todayISO() !== day && !$('#sheet').open) { day = ED.todayISO(); applyLook(); render(); } }, 60000);
    });
  }
  App._test = { openObj: openObj, onClick: onClick, mergeSheet: mergeSheet };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

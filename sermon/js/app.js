/* =========================================================================
   설교 워크벤치 2.1 — app (상태 · 라우터 · 이벤트 · 시트 · 파일 · PWA)
   ========================================================================= */
(function (root) {
  'use strict';
  var SB = root.SB, R = SB.Reports, B = SB.Bible, esc = SB.esc, I = SB.icon, V = SB.Views;
  var VERSION = '2.2.0';
  var APP_COLOR = { band: '#7A2335', tint: '#D98A98', soft: '#F6E6E9' };
  var WIDE_Q = '(min-width: 1100px)';

  var wide = root.matchMedia && matchMedia(WIDE_Q).matches;
  var App = SB.App = {
    VERSION: VERSION, wide: wide, db: SB.emptyDB(), season: null, seasonFixed: false, installPrompt: null,
    ui: { step: 'info', list: { q: '', type: '', status: '', series: '' }, exp: { type: 'md', appendix: true, notes: true, passage: true }, year: 0, wordQ: '', installDismissed: false },
    route: { name: 'home', id: '' }
  };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  App.storeLabel = function () { var m = SB.Store.mode(); return m === 'indexeddb' ? '이 기기 (IndexedDB)' : m === 'localstorage' ? '이 기기 (브라우저 저장소)' : '임시 메모리 — 창을 닫으면 사라짐'; };
  function save() { App.db.updatedAt = SB.now().toISOString(); SB.Store.save(App.db); }
  function flush() { return SB.Store.flush(App.db).catch(function () { toast('저장하지 못했습니다. 백업 파일을 받아 두세요.'); }); }
  function snapshot() { return JSON.stringify(App.db); }
  function restoreSnap(s) { App.db = SB.normalize(JSON.parse(s)); flush(); applyLook(); render(); toast('되돌렸습니다'); }
  App.save = save;

  /* ---------------------------------------------------------------- toast */
  var toastTimer = null;
  function toast(msg, actionLabel, fn) {
    var el = $('#toast');
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (actionLabel ? '<button type="button" id="toast-act">' + esc(actionLabel) + '</button>' : '');
    el.classList.add('show');
    if (actionLabel) $('#toast-act').onclick = function () { el.classList.remove('show'); fn(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, actionLabel ? 7000 : 2800);
  }
  App.toast = toast;

  /* ---------------------------------------------------------------- look */
  function applyLook() {
    var s = App.db.settings, html = document.documentElement;
    var dark = s.theme === 'dark' || (s.theme === 'auto' && root.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    html.setAttribute('data-theme', dark ? 'dark' : 'light');
    html.style.setProperty('--fs', s.fontScale);
    App.season = root.Liturgy.seasonOf(SB.now(), s.seasonMode === 'general' ? 'general' : 'creation');
    App.seasonFixed = s.seasonMode === 'fixed';
    var c = App.seasonFixed ? APP_COLOR : App.season;
    html.style.setProperty('--season', c.band);
    html.style.setProperty('--season-tint', c.tint);
    html.style.setProperty('--season-soft', c.soft);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', c.band);
  }

  /* ---------------------------------------------------------------- router */
  function parseRoute() {
    var h = (location.hash || '#/').replace(/^#\/?/, ''), q = '';
    var qi = h.indexOf('?'); if (qi >= 0) { q = h.slice(qi + 1); h = h.slice(0, qi); }
    var k = h.indexOf('/');
    var name = k < 0 ? h : h.slice(0, k), rest = k < 0 ? '' : h.slice(k + 1);
    return { name: name || 'home', id: decodeURIComponent(rest), q: q };
  }
  function go(hash) { if (location.hash === hash) render(true); else location.hash = hash; }
  App.go = go;

  var TABS = [['home', '#/', 'home', '홈'], ['sermons', '#/sermons', 'book', '설교'], ['plan', '#/plan', 'calendar', '계획'], ['library', '#/library', 'map', '서재'], ['more', '#/more', 'more', '더보기']];
  var TAB_OF = { home: 'home', sermons: 'sermons', s: 'sermons', export: 'sermons', plan: 'plan', library: 'library' };
  function renderTabbar() {
    var cur = TAB_OF[App.route.name] || 'more';
    $('#tabbar').innerHTML = TABS.map(function (t) {
      return '<a href="' + t[1] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + I(t[2]) + '<span>' + t[3] + '</span></a>';
    }).join('');
  }

  var lastSermon = '';
  function render(scrollTop) {
    App.route = parseRoute();
    var r = App.route, db = App.db, html;
    if (r.name === 's' || r.name === 'export') {
      var p = SB.byId(db.projects, r.id);
      if (!p) return go('#/sermons');
      if (r.name === 's') {
        if (lastSermon !== p.id) { lastSermon = p.id; App.ui.step = /^(info|text|words|trad|write|share)$/.test(r.q) ? r.q : defaultStep(p); }
        if (db.settings.lastProjectId !== p.id) { db.settings.lastProjectId = p.id; save(); }
        html = V.editor(p);
      } else {
        var t = /t=(\w+)/.exec(r.q); if (t) App.ui.exp.type = t[1];
        html = V.exportView(p);
      }
    } else {
      var fn = { home: V.home, sermons: V.sermons, plan: V.plan, library: V.library, more: V.more, settings: V.settings, data: V.data, help: V.help }[r.name] || V.home;
      html = fn();
    }
    var y = root.scrollY;
    $('#app').innerHTML = html;
    renderTabbar();
    var h1 = $('#app h1');
    document.title = (r.name === 'home' || !h1 ? '' : h1.textContent + ' · ') + '설교 워크벤치';
    root.scrollTo(0, scrollTop ? 0 : y);
  }
  function defaultStep(p) { return { idea: 'info', study: 'text', draft: 'write', ready: 'write', preached: 'share' }[p.status] || 'info'; }
  App.render = render;
  function refresh() { render(false); }
  App.refresh = refresh;

  /* ---------------------------------------------------------------- sheet */
  var sheetSubmit = null;
  function openSheet(title, body, onSubmit, opts) {
    opts = opts || {};
    var d = $('#sheet');
    d.innerHTML = '<form method="dialog" class="sheet-form" novalidate><div class="sheet-head"><h2>' + title + '</h2>' +
      '<button class="icon-btn" type="button" data-close aria-label="닫기">' + I('x') + '</button></div><div class="sheet-body">' + body +
      (onSubmit ? '<div class="sheet-actions">' + (opts.extra || '') + '<button class="btn primary block" type="submit">' + (opts.ok || '저장') + '</button></div>' : '') + '</div></form>';
    sheetSubmit = onSubmit;
    if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
    setTimeout(function () { var f = $('[autofocus]', d); if (f) f.focus(); }, 60);
    return d;
  }
  function closeSheet() { var d = $('#sheet'); if (d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } sheetSubmit = null; }
  App.openSheet = openSheet; App.closeSheet = closeSheet;
  function formData(form) {
    var o = {};
    $$('input, select, textarea', form).forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') { o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); }
      else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value;
    });
    return o;
  }
  function confirmSheet(title, text, ok, danger) {
    return new Promise(function (res) {
      var done = false;
      openSheet(title, '<p class="confirm-text">' + text + '</p>', function () { done = true; res(true); }, { ok: ok || '확인' });
      var btn = $('#sheet button[type="submit"]');
      if (danger && btn) btn.classList.add('danger-fill');
      $('#sheet').addEventListener('close', function h() { $('#sheet').removeEventListener('close', h); if (!done) res(false); });
    });
  }
  App.confirm = confirmSheet;

  /* ---------------------------------------------------------------- 공유·파일 */
  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove();
      return ok;
    }
    if (navigator.clipboard && root.isSecureContext) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(); });
    return Promise.resolve(fallback());
  }
  function shareText(title, text) {
    if (navigator.share) {
      return navigator.share({ title: title, text: text }).then(function () { return true; }, function (e) { if (e && e.name === 'AbortError') return false; return copyText(text).then(function (ok) { toast(ok ? '복사했습니다. 카톡에 붙여 넣으세요' : '복사하지 못했습니다'); return ok; }); });
    }
    return copyText(text).then(function (ok) { toast(ok ? '복사했습니다. 카톡에 붙여 넣으세요' : '복사하지 못했습니다'); return ok; });
  }
  function download(text, filename, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 800);
  }
  function shareFile(text, filename, mime) {
    try {
      var file = new File([text], filename, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: filename }).then(function () { return true; }, function () { return false; });
      }
    } catch (e) {}
    download(text, filename, mime); toast('파일로 저장했습니다: ' + filename);
    return Promise.resolve(true);
  }
  function safeName(s) { return String(s).replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) || '설교'; }
  function printHtml(inner, cls) {
    $('#printRoot').className = 'print-root ' + (cls || '');
    $('#printRoot').innerHTML = inner;
    document.body.classList.add('printing');
    setTimeout(function () { root.print(); }, 80);
  }
  root.addEventListener('afterprint', function () { document.body.classList.remove('printing'); });
  function readFile(file) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(file, 'utf-8'); });
  }

  /* ---------------------------------------------------------------- 백업·복원·가져오기 */
  function backupObj() { var o = JSON.parse(JSON.stringify(App.db)); o.exportedAt = SB.now().toISOString(); return o; }
  function backupName() { return '설교워크벤치-백업-' + SB.todayISO() + '.json'; }
  function isBackup(o) { return !!(o && typeof o === 'object' && (o.app === 'sermon-workbench' || (Array.isArray(o.projects) && (o.version === 1 || o.settings)))); }
  /* 절기 설교 플래너(5호)에서 온 계획 */
  function takePlans(pkg) {
    var snap = snapshot(), res = SB.mergePlans(App.db, pkg);
    App.db.settings.onboarded = true;
    flush();
    var msg = [res.added ? '새 설교 ' + res.added + '편' : '', res.updated ? '맞춘 설교 ' + res.updated + '편' : ''].filter(Boolean).join(' · ') || '이미 맞춰져 있습니다';
    toast('플래너에서 받음: ' + msg, res.added + res.updated ? '되돌리기' : '', function () { restoreSnap(snap); });
    if (res.ids.length === 1) go('#/s/' + res.ids[0]); else go('#/sermons');
  }
  function sendToPlanner() {
    var list = SB.planWindow(App.db);
    if (!list.length) { toast('앞으로 3달 안에 보낼 설교가 없습니다'); return; }
    var pkg = SB.planPack(App.db, list);
    if (typeof Family !== 'undefined' && Family.here() && Family.send('planner', pkg)) {
      toast(list.length + '편을 보냈습니다. 절기 플래너를 열면 받습니다', '열기', function () { location.href = '../planner/'; });
      return;
    }
    shareFile(JSON.stringify(pkg), '설교준비-플래너로-' + SB.todayISO() + '.plan.json', 'application/json');
  }
  function doRestore(obj) {
    if (SB.isPlanPack(obj)) { takePlans(obj); return; }
    if (R.isPackage(obj)) { importPackage(obj); return; }
    if (!isBackup(obj)) { toast('설교 워크벤치 백업 파일이 아닙니다'); return; }
    var next = SB.normalize(obj), cur = App.db;
    confirmSheet('백업에서 복원', '지금 기록(설교 ' + cur.projects.length + '편)을 백업 내용(설교 ' + next.projects.length + '편)으로 바꿉니다.' + (obj.version === 1 ? '<br><small>1.0 버전 백업을 2.0 형식으로 옮깁니다. 예배 이름 몇 가지는 일반 이름으로 바뀝니다.</small>' : ''), '복원하기').then(function (ok) {
      if (!ok) return;
      var snap = snapshot();
      next.settings.onboarded = true;
      App.db = next; flush(); applyLook(); go('#/');
      toast('복원했습니다', '되돌리기', function () { restoreSnap(snap); });
    });
  }
  function importPackage(pkg) {
    var snap = snapshot(), res = R.merge(App.db, pkg);
    App.db.settings.onboarded = true;
    flush();
    var msg = (res.added ? '새 설교 ' + res.added + '편' : '') + (res.updated ? (res.added ? ' · ' : '') + '고친 설교 ' + res.updated + '편' : '') || '이미 있는 설교입니다';
    toast((pkg.from ? pkg.from + '에게서 받은 ' : '') + msg, '되돌리기', function () { restoreSnap(snap); });
    if (res.ids.length === 1) go('#/s/' + res.ids[0]); else go('#/sermons');
  }
  function handleFiles(files) {
    Promise.all(files.map(readFile)).then(function (txts) {
      var objs = [];
      txts.forEach(function (t) { try { objs.push(JSON.parse(t)); } catch (e) {} });
      if (!objs.length) { toast('파일을 읽지 못했습니다 (JSON이 아님)'); return; }
      var plans = objs.filter(SB.isPlanPack);
      if (plans.length) { takePlans(plans[0]); return; }
      var pkgs = objs.filter(R.isPackage);
      if (pkgs.length) {
        var all = { format: R.FORMAT, v: 1, from: pkgs[0].from, projects: [].concat.apply([], pkgs.map(function (p) { return p.projects; })) };
        importPackage(all);
      } else doRestore(objs[0]);
    }, function () { toast('파일을 읽지 못했습니다'); });
  }

  /* ---------------------------------------------------------------- 새 설교 · 시리즈 */
  function newSermonSheet(date) {
    var db = App.db, d = date || SB.nextSundayISO(SB.addDays(SB.todayISO(), 1));
    openSheet('새 설교', V.field('본문', '<input class="input" name="scripture" placeholder="예: 창 22:1-14" list="dl-books2" autocomplete="off" autofocus>') +
      '<datalist id="dl-books2">' + B.BOOKS.map(function (b) { return '<option value="' + b.name + ' ">'; }).join('') + '</datalist>' +
      V.field('제목 <em>(나중에 정해도 됩니다)</em>', '<input class="input" name="title" autocomplete="off">') +
      V.field('설교일', '<input class="input" type="date" name="date" value="' + d + '">') +
      '<div class="field"><span>예배</span><div class="chips">' + SB.allTypes(db).map(function (t, i) { return '<label class="chip"><input type="checkbox" name="types" value="' + esc(t) + '"' + (i === 0 ? ' checked' : '') + '>' + esc(t) + '</label>'; }).join('') + '</div></div>' +
      (SB.allSeries(db).length ? V.field('시리즈 <em>(선택)</em>', '<select class="select" name="series"><option value="">없음</option>' + SB.allSeries(db).map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select>') : ''),
      function (f) {
        var p = SB.newProject(db, { scripture: (f.scripture || '').trim(), title: (f.title || '').trim(), date: f.date, worshipTypes: f.types && f.types.length ? f.types : ['주일예배'], series: f.series || '' });
        var r = B.parseRef(p.scripture); if (r) p.scripture = B.formatRef(r);
        db.projects.push(p); flush();
        lastSermon = ''; setTimeout(function () { go('#/s/' + p.id); }, 20);
        var same = SB.sameText(db, p);
        if (same.length) setTimeout(function () { toast('이 본문은 ' + SB.fmtShort(same[0].date) + '에도 설교했습니다', '열기', function () { go('#/s/' + same[0].id); }); }, 300);
      }, { ok: '만들기' });
  }
  function seriesSheet() {
    var db = App.db, start = SB.nextSundayISO(SB.addDays(SB.todayISO(), 1));
    openSheet('시리즈 계획 세우기', '<p class="confirm-text">한 권을 차례로 설교할 때, 주마다 본문을 나눠 설교 자리를 한꺼번에 만듭니다. 만든 뒤 하나씩 고치면 됩니다.</p>' +
      V.field('시리즈 이름', '<input class="input" name="name" placeholder="예: 빌립보서 강해 · 기쁨의 편지" autofocus>') +
      '<div class="row2">' + V.field('성경', '<select class="select" name="book">' + B.BOOKS.map(function (b) { return '<option value="' + b.n + '"' + (b.n === 50 ? ' selected' : '') + '>' + b.name + ' (' + b.chapters + (b.n === 19 ? '편' : '장') + ')</option>'; }).join('') + '</select>') +
      V.field('시작 장', '<input class="input" name="from" type="number" min="1" value="1" inputmode="numeric">') + '</div>' +
      '<div class="row2">' + V.field('한 번에', '<select class="select" name="per"><option value="0">반 장씩 (같은 장 두 번)</option><option value="1" selected>한 장씩</option><option value="2">두 장씩</option><option value="3">세 장씩</option></select>') +
      V.field('몇 번', '<select class="select" name="count">' + [4, 5, 6, 8, 10, 12, 16, 20, 26, 52].map(function (n) { return '<option' + (n === 8 ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select>') + '</div>' +
      '<div class="row2">' + V.field('첫 설교일', '<input class="input" type="date" name="date" value="' + start + '">') +
      V.field('예배', '<select class="select" name="type">' + SB.allTypes(db).map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select>') + '</div>' +
      '<p class="hint">책 끝에 닿으면 거기서 멈춥니다. 매주 같은 요일로 잡힙니다.</p>',
      function (f) {
        var b = B.BOOKS[Number(f.book) - 1], ch = Math.max(1, Math.min(b.chapters, parseInt(f.from, 10) || 1)), per = Number(f.per), n = Number(f.count);
        var name = (f.name || '').trim() || b.name + ' 강해', made = [], half = 0, sep = b.n === 19 ? '편' : '장';
        for (var i = 0; i < n && ch <= b.chapters; i++) {
          var ref;
          if (per === 0) { ref = b.name + ' ' + ch + sep + (half ? ' (후반)' : ' (전반)'); if (half) ch++; half = 1 - half; }
          else { var end = Math.min(b.chapters, ch + per - 1); ref = b.name + ' ' + ch + (end > ch ? '-' + end : '') + sep; ch = end + 1; }
          var p = SB.newProject(db, { scripture: ref, date: SB.addDays(f.date, i * 7), worshipTypes: [f.type], series: name });
          p.title = ''; made.push(p);
        }
        if (!made.length) { toast('만들 수 있는 설교가 없습니다'); return false; }
        var snap = snapshot();
        db.projects = db.projects.concat(made); flush();
        toast(name + ' · 설교 ' + made.length + '편을 만들었습니다', '되돌리기', function () { restoreSnap(snap); });
        setTimeout(function () { go('#/plan'); }, 20);
      }, { ok: '만들기' });
  }

  /* ---------------------------------------------------------------- 편집 도우미 */
  function curP(id) { return SB.byId(App.db.projects, id); }
  function touch(p) { p.updatedAt = SB.now().toISOString(); }
  var LISTS = { words: SB.word, haggadah: SB.tradition, crossRefs: SB.crossRef };
  function listOf(p, kind) { return kind === 'points' ? p.sermon.points : kind === 'questions' ? p.passage.questions : p[kind]; }
  function focusLast(sel) { setTimeout(function () { var all = $$(sel); if (all.length) { all[all.length - 1].focus(); all[all.length - 1].scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, 60); }
  function deleteWithUndo(msg, fn) { var snap = snapshot(); fn(); flush(); toast(msg, '되돌리기', function () { restoreSnap(snap); }); }
  function findRefs(p) {
    var main = B.parseRef(p.scripture), have = p.crossRefs.map(function (r) { return B.parseRef(r.ref); }).filter(Boolean), added = 0;
    var text = [p.passage.structure, p.sermon.intro, p.sermon.illustrations, p.sermon.conclusion, p.bigIdea]
      .concat(p.sermon.points.map(function (x) { return x.title + ' ' + x.text + ' ' + x.note; }), p.words.map(function (w) { return w.note; }), p.haggadah.map(function (h) { return h.content + ' ' + h.insight; }), p.passage.questions.map(function (q) { return q.q + ' ' + q.answer; })).join('\n');
    B.findRefs(text).forEach(function (r) {
      if (main && B.overlaps(main, r) && main.book.n === r.book.n && main.ch === r.ch) return;
      if (have.some(function (h) { return h.book.n === r.book.n && h.ch === r.ch && h.v1 === r.v1; })) return;
      have.push(r); p.crossRefs.push(SB.crossRef({ ref: B.formatRef(r), note: '원고에서 찾음' })); added++;
    });
    return added;
  }
  function autoQuestions(p) {
    var pts = p.sermon.points.filter(function (x) { return x.title.trim(); });
    var L = ['1. 오늘 본문(' + (p.scripture || '말씀') + ')에서 마음에 남은 한 구절은 무엇인가요?'];
    pts.forEach(function (x) { L.push((L.length + 1) + '. "' + x.title.trim().replace(/^[0-9.\s]+/, '') + '" — 이 말씀이 요즘 내 삶의 어디에 닿나요?'); });
    L.push((L.length + 1) + '. 이번 한 주 실천할 한 가지를 정하고 서로 기도해 줍시다.');
    return L.join('\n');
  }

  /* ---------------------------------------------------------------- click */
  function onClick(e) {
    var t = e.target;
    if (t.closest('[data-close]')) { closeSheet(); return; }
    var sa = t.closest('[data-sheet-act]');
    if (sa) { onSheetAct(sa); return; }
    var b = t.closest('[data-act]');
    if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id'), sub = b.getAttribute('data-sub'), v = b.getAttribute('data-v'), db = App.db, s = db.settings, p = id ? curP(id) : null;
    switch (act) {
      case 'open': go('#/s/' + id); break;
      case 'new': newSermonSheet(b.getAttribute('data-date')); break;
      case 'pulpit': if (p) SB.Pulpit.open(p); break;
      case 'install': if (App.installPrompt) { App.installPrompt.prompt(); App.installPrompt.userChoice.then(function () { App.installPrompt = null; refresh(); }); } break;
      case 'load-sample': {
        var snap = snapshot(), smp = SB.Sample.build(), had = db.projects.length;
        smp.projects.forEach(function (x) { if (!SB.byId(db.projects, x.id)) db.projects.push(x); });
        if (!s.onboarded) { s.preacher = s.preacher || ''; s.onboarded = true; }
        flush(); go('#/'); render(true);
        toast(had ? '예시 설교를 더했습니다' : '예시 설교를 넣었습니다. 둘러본 뒤 지워도 됩니다', '되돌리기', function () { restoreSnap(snap); });
        break;
      }
      case 'pick-restore': { var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.onchange = function () { if (inp.files[0]) handleFiles([inp.files[0]]); }; inp.click(); break; }
      case 'take-plans': { var box = typeof Family !== 'undefined' && Family.peek('sermon'); if (box) { Family.clear('sermon'); takePlans(box); } break; }
      case 'to-planner': sendToPlanner(); break;
      case 'backup': {
        var txt = JSON.stringify(backupObj(), null, 1);
        shareFile(txt, backupName(), 'application/json').then(function (ok) { if (ok) { s.lastBackupAt = SB.now().toISOString(); save(); if (App.route.name === 'home' || App.route.name === 'data') refresh(); } });
        break;
      }
      case 'reset':
        confirmSheet('모든 기록 지우기', '설교 ' + db.projects.length + '편과 설정을 모두 지웁니다. 지우기 전에 백업 파일을 받아 두시길 권합니다.', '모두 지우기', true).then(function (ok) {
          if (!ok) return; var snap = snapshot(); App.db = SB.emptyDB(); flush(); applyLook(); go('#/');
          toast('모두 지웠습니다', '되돌리기', function () { restoreSnap(snap); });
        });
        break;
      case 'list-status': App.ui.list.status = v; refresh(); break;
      case 'list-clear': App.ui.list = { q: '', type: '', status: '', series: '' }; refresh(); break;
      case 'list-series-go': App.ui.list = { q: '', type: '', status: '', series: v }; go('#/sermons'); break;
      case 'book-go': App.ui.list = { q: v, type: '', status: '', series: '' }; go('#/sermons'); break;
      case 'year': App.ui.year = (App.ui.year || Number(SB.todayISO().slice(0, 4))) + Number(v); refresh(); break;
      case 'step': App.ui.step = v; render(true); break;
      case 'open-step': if (p) { lastSermon = p.id; App.ui.step = v; if (location.hash === '#/s/' + p.id) render(true); else go('#/s/' + p.id); } break;
      case 'step-move': { var i = 0; V.STEPS.forEach(function (x, k) { if (x.v === App.ui.step) i = k; }); App.ui.step = V.STEPS[Math.max(0, Math.min(V.STEPS.length - 1, i + Number(v)))].v; render(true); break; }
      case 'status': p.status = v; touch(p); save(); refresh(); break;
      case 'add-type':
        openSheet('예배 이름 더하기', V.field('예배 이름', '<input class="input" name="t" placeholder="예: 청년부 예배" autofocus>'), function (f) {
          var nm = (f.t || '').trim(); if (!nm) return false;
          if (p.worshipTypes.indexOf(nm) < 0) p.worshipTypes.push(nm); touch(p); save(); refresh();
        }, { ok: '더하기' });
        break;
      case 'dup': { var c = SB.duplicateProject(p); db.projects.push(c); flush(); lastSermon = ''; go('#/s/' + c.id); toast('복제했습니다. 날짜를 확인하세요'); break; }
      case 'del':
        deleteWithUndo('"' + (p.title || p.scripture || '설교') + '"를 지웠습니다', function () { db.projects = db.projects.filter(function (x) { return x.id !== id; }); });
        go('#/sermons');
        break;
      case 'edit-text': App.ui.editText = App.ui.editText === id ? '' : id; refresh(); if (App.ui.editText) setTimeout(function () { var t = $('.passage-input'); if (t) t.focus(); }, 50); break;
      case 'q-add': p.passage.questions.push(SB.question({})); touch(p); save(); refresh(); focusLast('.q-q'); break;
      case 'q-del': p.passage.questions = p.passage.questions.filter(function (q) { return q.id !== sub; }); touch(p); save(); refresh(); break;
      case 'word-add': p.words.push(SB.word({})); touch(p); save(); refresh(); focusLast('.wcard .orig'); break;
      case 'pal': {
        var w = SB.WORD_PALETTE.filter(function (x) { return x.original === v; })[0];
        if (p.words.some(function (x) { return x.original === v; })) { toast('이미 카드가 있습니다'); break; }
        p.words.push(SB.word({ original: w.original, translit: w.translit, strong: w.strong, meaning: w.meaning })); touch(p); save(); refresh();
        toast(w.original + ' 카드를 더했습니다 · 절과 메모를 적어 보세요');
        break;
      }
      case 'trad-add': p.haggadah.push(SB.tradition({})); touch(p); save(); refresh(); focusLast('.wcard select'); break;
      case 'ref-add': p.crossRefs.push(SB.crossRef({})); touch(p); save(); refresh(); focusLast('[data-bind="r.ref"]'); break;
      case 'point-add': p.sermon.points.push(SB.point({})); touch(p); save(); refresh(); focusLast('.pt-title'); break;
      case 'item-del': {
        var kind = b.getAttribute('data-kind'), list = listOf(p, kind), item = SB.byId(list, sub), idx = list.indexOf(item);
        var label = { words: '원어 카드', haggadah: '전승', crossRefs: '교차 구절', points: '대지' }[kind];
        var empty = !item || Object.keys(item).every(function (k) { return k === 'id' || !item[k]; });
        if (empty) { list.splice(idx, 1); touch(p); save(); refresh(); break; }
        deleteWithUndo(label + '를 지웠습니다', function () { list.splice(idx, 1); touch(p); });
        refresh();
        break;
      }
      case 'move': { var l2 = listOf(p, b.getAttribute('data-kind')), it = SB.byId(l2, sub); if (SB.moveItem(l2, l2.indexOf(it), Number(v))) { touch(p); save(); refresh(); } break; }
      case 'find-refs': { var n = findRefs(p); if (n) { touch(p); save(); refresh(); } toast(n ? '교차 구절 ' + n + '개를 찾아 더했습니다' : '새로 찾은 성경 구절이 없습니다'); break; }
      case 'calibrate': SB.Pulpit.calSheet(); break;
      case 'auto-questions': {
        var draft = autoQuestions(p);
        var apply = function () { p.share.questions = draft; touch(p); save(); refresh(); toast('질문 초안을 만들었습니다. 다듬어 주세요'); };
        if (p.share.questions.trim()) confirmSheet('질문 초안', '지금 적힌 질문을 대지로 만든 초안으로 바꿀까요?', '바꾸기').then(function (ok) { if (ok) apply(); });
        else apply();
        break;
      }
      case 'mark-preached': p.status = 'preached'; touch(p); save(); refresh(); toast('수고하셨습니다. 걸린 시간과 돌아보기를 남겨 두세요'); break;
      case 'series-plan': seriesSheet(); break;
      case 'exp-type': App.ui.exp.type = v; history.replaceState(null, '', '#/export/' + encodeURIComponent(App.route.id)); refresh(); break;
      case 'exp-copy': copyText(V.exportText(p, App.ui.exp.type)).then(function (ok) { toast(ok ? '복사했습니다' : '복사하지 못했습니다'); }); break;
      case 'exp-share': shareText(p.title || '설교', V.exportText(p, App.ui.exp.type)); break;
      case 'exp-md': download(R.markdown(p, s.cpm), R.filename(p, 'md'), 'text/markdown;charset=utf-8'); toast('저장했습니다: ' + R.filename(p, 'md')); break;
      case 'do-print': printHtml(R.printHtml(p, s.cpm, App.ui.exp), 'print-sermon'); break;
      case 'do-print-handout': printHtml(R.handoutHtml(p, s.church), 'print-sermon'); break;
      case 'send-file': { var pkg = R.pack([p], s.preacher); shareFile(JSON.stringify(pkg), safeName(p.date + ' ' + (p.title || p.scripture)) + '.sermon.json', 'application/json'); break; }
      case 'export-all-md': {
        var all = db.projects.slice().sort(function (a, b2) { return a.date.localeCompare(b2.date); }).map(function (x) { return R.markdown(x, s.cpm); }).join('\n\n');
        download(all, '설교-모음-' + SB.todayISO() + '.md', 'text/markdown;charset=utf-8'); toast('설교 ' + db.projects.length + '편을 한 파일로 저장했습니다');
        break;
      }
      case 'theme': s.theme = v; save(); applyLook(); refresh(); break;
      case 'font': s.fontScale = Number(v); save(); applyLook(); refresh(); break;
      case 'season-mode': s.seasonMode = v; save(); applyLook(); refresh(); break;
      case 'pulpit-theme': s.pulpit.theme = v; save(); refresh(); break;
    }
  }
  function onSheetAct(el) {
    var a = el.getAttribute('data-sheet-act'), v = el.getAttribute('data-v');
    if (SB.Pulpit.calAct(a, v)) return;
  }

  /* ---------------------------------------------------------------- input binding */
  var reviewTimer = null;
  function applyBind(el) {
    var parts = el.getAttribute('data-bind').split('.'), kind = parts[0], key = parts[1], id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub');
    var val = el.type === 'checkbox' ? el.checked : el.value, db = App.db, obj = null, p = null;
    if (kind === 'settings') obj = db.settings;
    else {
      p = curP(id); if (!p) return;
      obj = kind === 'p' ? p : kind === 'ps' ? p.passage : kind === 'sm' ? p.sermon : kind === 'share' ? p.share : kind === 'after' ? p.after :
        kind === 'pt' ? SB.byId(p.sermon.points, sub) : kind === 'q' ? SB.byId(p.passage.questions, sub) :
        kind === 'w' ? SB.byId(p.words, sub) : kind === 'h' ? SB.byId(p.haggadah, sub) : kind === 'r' ? SB.byId(p.crossRefs, sub) : null;
      touch(p);
    }
    if (!obj) return;
    if (key === 'tags') val = SB.splitTags(val);
    if (key === 'targetMinutes' || key === 'minutes') val = Math.max(0, Math.min(180, parseInt(val, 10) || 0));
    if (kind === 'p' && key === 'date' && !SB.parseISO(val)) return;
    obj[key] = val;
    save();
    if (!p) return;
    if (kind === 'p' && key === 'scripture') updateRefLine(p);
    if (kind === 'p' && key === 'title') { var h = $('.bar-band h1'); if (h) h.textContent = p.title || '제목 없는 설교'; }
    if (kind === 'ps' && key === 'text') { var vp = $('#verse-preview'); if (vp) vp.innerHTML = p.passage.text ? V.versesHtml(p) : ''; }
    if (kind === 'sm' || kind === 'pt') {
      var st = $('#stats'); if (st) st.innerHTML = V.statsHtml(p);
      clearTimeout(reviewTimer); reviewTimer = setTimeout(function () { var rv = $('#review'); if (rv) rv.innerHTML = V.reviewHtml(p); }, 500);
    }
    if (kind === 'p' && key === 'status') refresh();
  }
  function updateRefLine(p) {
    var el = $('#ref-line'); if (!el) return;
    var r = B.parseRef(p.scripture);
    el.innerHTML = !p.scripture ? '' : r ? '<span class="ref-ok">' + I('check') + esc(B.formatRef(r)) + (r.book.nt ? ' · 신약' : ' · 구약') + '</span>' : '<span class="ref-warn">' + I('alert') + '성경 이름을 알아보지 못했습니다 (예: 창 22:1-14)</span>';
  }
  function keepFocus(id) { var n = $('#' + id); if (n) { var pos = n.value.length; n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } }
  function onInput(e) {
    var el = e.target;
    if (el.id === 'list-q') { App.ui.list.q = el.value; refresh(); keepFocus('list-q'); return; }
    if (el.id === 'word-q') { App.ui.wordQ = el.value; refresh(); keepFocus('word-q'); return; }
    if (el.hasAttribute('data-act-change') && el.type === 'range') { var cv = $('#cpm-val'); if (cv) cv.textContent = el.value + '자'; return; }
    if (el.hasAttribute('data-bind') && el.type !== 'checkbox' && el.tagName !== 'SELECT') applyBind(el);
  }
  function onChange(e) {
    var el = e.target;
    if (el.closest('#sheet')) return;
    if (el.hasAttribute('data-bind')) {
      applyBind(el);
      var b = el.getAttribute('data-bind');
      if (b === 'p.date' || b === 'p.targetMinutes' || b === 'p.series' || b === 'p.scripture' || b === 'r.ref' || b === 'w.verse' || b === 'w.original' || b === 'settings.targetMinutes') refresh();
      return;
    }
    var act = el.getAttribute('data-act-change');
    if (!act) return;
    var db = App.db, id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub'), p = id ? curP(id) : null;
    switch (act) {
      case 'list-type': App.ui.list.type = el.value; refresh(); break;
      case 'list-series': App.ui.list.series = el.value; refresh(); break;
      case 'p-type': {
        var v = el.value, has = p.worshipTypes.indexOf(v);
        if (el.checked && has < 0) p.worshipTypes.push(v);
        if (!el.checked && has >= 0) { if (p.worshipTypes.length === 1) { el.checked = true; toast('예배를 하나는 골라 주세요'); return; } p.worshipTypes.splice(has, 1); }
        touch(p); save(); break;
      }
      case 'q-done': { var q = SB.byId(p.passage.questions, sub); q.done = el.checked; touch(p); save(); refresh(); break; }
      case 'exp-appendix': App.ui.exp.appendix = el.checked; refresh(); break;
      case 'exp-notes': App.ui.exp.notes = el.checked; refresh(); break;
      case 'exp-passage': App.ui.exp.passage = el.checked; refresh(); break;
      case 'cpm': db.settings.cpm = SB.clampCpm(el.value); save(); toast('분당 ' + db.settings.cpm + '자로 계산합니다'); break;
      case 'restore': case 'import': { var files = Array.prototype.slice.call(el.files); el.value = ''; if (files.length) handleFiles(files); break; }
    }
  }
  function onSubmit(e) {
    var form = e.target;
    if (form.closest('#sheet')) {
      e.preventDefault();
      var fn = sheetSubmit;
      if (!fn) { closeSheet(); return; }
      var r = fn(formData(form));
      if (r !== false) { if (sheetSubmit === fn) closeSheet(); }
      return;
    }
    if (form.getAttribute('data-form') === 'onboard') {
      e.preventDefault();
      var f = formData(form), st = App.db.settings;
      st.preacher = (f.preacher || '').trim(); st.church = (f.church || '').trim(); st.targetMinutes = parseInt(f.target, 10) || 25;
      st.onboarded = true;
      flush(); SB.Store.persist(); render(true);
      toast('준비되었습니다. 다음 설교부터 만들어 보세요', '새 설교', function () { newSermonSheet(); });
    }
  }

  /* ---------------------------------------------------------------- PWA */
  function setupPWA() {
    root.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.installPrompt = e; if (App.route.name === 'home' || App.route.name === 'more') refresh(); });
    root.addEventListener('appinstalled', function () { App.installPrompt = null; toast('홈 화면에 설치했습니다'); });
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      function ask(w) { toast('새 버전이 준비되었습니다', '업데이트', function () { w.postMessage('skipWaiting'); }); }
      if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var w = reg.installing;
        w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); });
      });
    }).catch(function () {});
    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (reloading) return; reloading = true; flush().then(function () { location.reload(); }); });
  }

  /* ---------------------------------------------------------------- boot */
  function boot() {
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
    document.addEventListener('submit', onSubmit);
    $('#sheet').addEventListener('click', function (e) { if (e.target === $('#sheet')) closeSheet(); });
    if (root.matchMedia) matchMedia(WIDE_Q).addEventListener('change', function (e) { App.wide = wide = e.matches; if (App.route.name === 's') refresh(); });
    root.addEventListener('hashchange', function () { closeSheet(); if (SB.Pulpit.isOpen()) SB.Pulpit.close(); render(true); });
    if (root.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { applyLook(); });
    root.addEventListener('pagehide', function () { if (SB.Store.hasPending()) SB.Store.flush(App.db); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && SB.Store.hasPending()) SB.Store.flush(App.db);
      if (!document.hidden && App.route.name === 'home') refresh(); /* 플래너 우편함 확인 */
    });
    SB.Store.on(function (kind) { if (kind === 'error') toast('저장하지 못했습니다. 저장 공간을 확인하고 백업 파일을 받아 두세요.'); });
    SB.Pulpit.boot();

    SB.Store.load().then(function (res) {
      App.db = res.data;
      applyLook();
      render(true);
      if (res.migrated) { flush(); toast('1.0 버전 기록(설교 ' + App.db.projects.length + '편)을 2.0으로 옮겼습니다'); }
      setupPWA();
      setInterval(function () { var before = App.season && App.season.label; applyLook(); if (App.season.label !== before) refresh(); }, 60 * 60 * 1000);
    });
  }

  App._test = { applyBind: applyBind, doRestore: doRestore, importPackage: importPackage, takePlans: takePlans, findRefs: findRefs, autoQuestions: autoQuestions, refresh: refresh };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

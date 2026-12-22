/* =========================================================================
   절기 설교 플래너 1.2 — app (상태 · 라우터 · 이벤트 · 시트 · 파일 · PWA)
   ========================================================================= */
(function (root) {
  'use strict';
  var LP = root.LP, R = LP.Reports, esc = LP.esc, I = LP.icon, V = LP.Views;
  var VERSION = '1.2.0';
  var APP_COLOR = { band: '#34508F', tint: '#9DB0E0', soft: '#E6EBF6' };

  var App = LP.App = {
    VERSION: VERSION, db: LP.emptyDB(), season: null, seasonFixed: false, installPrompt: null,
    ui: { list: { q: '', type: '', status: '', series: '', past: false }, exp: 'quarter', ordWeeks: 4, ordType: '주일예배', year: 0, back: '#/plans', installDismissed: false },
    route: { name: 'home', id: '' }
  };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  App.storeLabel = function () { var m = LP.Store.mode(); return m === 'indexeddb' ? '이 기기 (IndexedDB)' : m === 'localstorage' ? '이 기기 (브라우저 저장소)' : '임시 메모리 — 창을 닫으면 사라짐'; };
  function save() { App.db.updatedAt = LP.now().toISOString(); LP.Store.save(App.db); }
  function flush() { return LP.Store.flush(App.db).catch(function () { toast('저장하지 못했습니다. 백업 파일을 받아 두세요.'); }); }
  function snapshot() { return JSON.stringify(App.db); }
  function restoreSnap(s) { App.db = LP.normalize(JSON.parse(s)); flush(); applyLook(); render(); toast('되돌렸습니다'); }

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
    App.season = root.Liturgy.seasonOf(LP.now(), s.seasonMode === 'general' ? 'general' : 'creation');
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

  var TABS = [['home', '#/', 'home', '홈'], ['year', '#/year', 'calendar', '한 해'], ['plans', '#/plans', 'list', '계획'], ['series', '#/series', 'layers', '시리즈'], ['more', '#/more', 'more', '더보기']];
  var TAB_OF = { home: 'home', year: 'year', plans: 'plans', p: 'plans', series: 'series' };
  function renderTabbar() {
    var cur = TAB_OF[App.route.name] || 'more';
    $('#tabbar').innerHTML = TABS.map(function (t) {
      return '<a href="' + t[1] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + I(t[2]) + '<span>' + t[3] + '</span></a>';
    }).join('');
  }
  var prevHash = '#/plans';
  function render(scrollTop) {
    App.route = parseRoute();
    var r = App.route, db = App.db, html;
    if (r.name === 'p') {
      var p = LP.byId(db.plans, r.id);
      if (!p) return go('#/plans');
      App.ui.back = prevHash;
      html = V.editor(p);
    } else if (r.name === 'series' && r.id) {
      var s = LP.byId(db.series, r.id);
      if (!s) return go('#/series');
      html = V.seriesDetail(s);
    } else {
      var fn = { home: V.home, year: V.year, plans: V.plans, series: V.seriesList, export: V.exportView, exchange: V.exchange, more: V.more, settings: V.settings, data: V.data, help: V.help }[r.name] || V.home;
      html = fn();
      prevHash = location.hash || '#/';
    }
    var y = root.scrollY;
    $('#app').innerHTML = html;
    renderTabbar();
    var h1 = $('#app h1');
    document.title = (r.name === 'home' || !h1 ? '' : h1.textContent + ' · ') + '절기 설교 플래너';
    root.scrollTo(0, scrollTop ? 0 : y);
    if (r.name === 'year' && scrollTop) { var cur = $('.yday.this'); if (cur) cur.scrollIntoView({ block: 'center' }); }
  }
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
    function viaCopy() { return copyText(text).then(function (ok) { toast(ok ? '복사했습니다. 카톡에 붙여 넣으세요' : '복사하지 못했습니다'); return ok; }); }
    if (navigator.share) return navigator.share({ title: title, text: text }).then(function () { return true; }, function (e) { return e && e.name === 'AbortError' ? false : viaCopy(); });
    return viaCopy();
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
      if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: filename }).then(function () { return true; }, function () { return false; });
    } catch (e) {}
    download(text, filename, mime); toast('파일로 저장했습니다: ' + filename);
    return Promise.resolve(true);
  }
  function printHtml(inner) {
    $('#printRoot').className = 'print-root print-plan';
    $('#printRoot').innerHTML = inner;
    document.body.classList.add('printing');
    setTimeout(function () { root.print(); }, 80);
  }
  root.addEventListener('afterprint', function () { document.body.classList.remove('printing'); });
  function readFile(file) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(file, 'utf-8'); }); }

  /* ---------------------------------------------------------------- 백업·복원·주고받기 */
  function backupName() { return '절기플래너-백업-' + LP.todayISO() + '.json'; }
  function doBackup() {
    var o = JSON.parse(JSON.stringify(App.db)); o.exportedAt = LP.now().toISOString();
    shareFile(JSON.stringify(o, null, 1), backupName(), 'application/json').then(function (ok) {
      if (ok) { App.db.settings.lastBackupAt = LP.now().toISOString(); save(); if (App.route.name === 'home' || App.route.name === 'data') refresh(); }
    });
  }
  function isBackup(o) { return !!(o && typeof o === 'object' && (o.app === 'sermon-planner' || Array.isArray(o.plans) || LP.isV1(o))); }
  function doRestore(obj) {
    if (LP.isPack(obj)) { takePack(obj); return; }
    if (!isBackup(obj)) { toast('절기 설교 플래너 백업 파일이 아닙니다'); return; }
    var next = LP.normalize(obj), cur = App.db;
    confirmSheet('백업에서 복원', '지금 기록(계획 ' + cur.plans.length + '편)을 백업 내용(계획 ' + next.plans.length + '편 · 시리즈 ' + next.series.length + '개)으로 바꿉니다.' + (LP.isV1(obj) ? '<br><small>초안 형식의 백업을 옮깁니다. 교회 고유 예배 이름은 일반 이름으로 바뀝니다.</small>' : ''), '복원하기').then(function (ok) {
      if (!ok) return;
      var snap = snapshot();
      next.settings.onboarded = true;
      if (LP.isV1(obj)) { next.settings.preacher = cur.settings.preacher; next.settings.church = cur.settings.church; }
      App.db = next; flush(); applyLook(); go('#/');
      toast('복원했습니다', '되돌리기', function () { restoreSnap(snap); });
    });
  }
  function takePack(pkg) {
    var snap = snapshot(), res = LP.mergePack(App.db, pkg);
    App.db.settings.onboarded = true;
    flush();
    var msg = [res.added ? '새 계획 ' + res.added + '편' : '', res.updated ? '맞춘 계획 ' + res.updated + '편' : ''].filter(Boolean).join(' · ') || '이미 맞춰져 있습니다';
    toast((pkg.from === 'sermon' ? '설교 워크벤치에서 받음: ' : '받음: ') + msg, res.added + res.updated ? '되돌리기' : '', function () { restoreSnap(snap); });
    if (res.ids.length === 1) go('#/p/' + res.ids[0]); else go('#/plans');
    return res;
  }
  function handleFiles(files) {
    Promise.all(files.map(readFile)).then(function (txts) {
      var objs = [];
      txts.forEach(function (t) { try { objs.push(JSON.parse(t)); } catch (e) {} });
      if (!objs.length) { toast('파일을 읽지 못했습니다 (JSON이 아님)'); return; }
      doRestore(objs[0]);
    }, function () { toast('파일을 읽지 못했습니다'); });
  }
  function sendPlans() {
    var t = LP.todayISO();
    return LP.plansBetween(App.db, LP.addDays(t, -7), LP.addDays(t, 91));
  }

  /* ---------------------------------------------------------------- 새 계획 · 시리즈 */
  function newPlanSheet(date, type, seriesId) {
    var db = App.db, d = date || LP.nextSundayISO(LP.addDays(LP.todayISO(), 1)), inf = LP.dayInfo(d, LP.modeOf(db));
    openSheet('새 설교 계획',
      '<p class="sheet-day" id="new-day">' + esc(LP.fmtDate(d) + ' · ' + V.dayLine(inf) + ' · ' + inf.cycleName) + '</p>' +
      '<div class="row2">' + V.field('날짜', '<input class="input" type="date" name="date" value="' + d + '" id="new-date">') +
      V.field('예배', '<select class="select" name="type">' + LP.allTypes(db).map(function (x) { return '<option' + (x === (type || '주일예배') ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>') + '</div>' +
      V.field('제목 <em>(나중에 정해도 됩니다)</em>', '<input class="input" name="title" autocomplete="off" autofocus>') +
      V.field('본문', '<input class="input" name="scripture" autocomplete="off" placeholder="비워 두면 성서정과 복음서를 넣습니다">') +
      (db.series.length ? V.field('시리즈 <em>(선택)</em>', '<select class="select" name="series"><option value="">없음</option>' + db.series.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === seriesId ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>') : ''),
      function (f) {
        if (!LP.isISO(f.date)) { toast('날짜를 골라 주세요'); return false; }
        var p = LP.newPlan(db, { date: f.date, worshipType: f.type, title: (f.title || '').trim(), scripture: (f.scripture || '').trim(), seriesId: f.series || '' });
        if (!p.scripture) { var r = LP.dayInfo(p.date, LP.modeOf(db)).rcl; if (r) p.scripture = r.gospel; }
        db.plans.push(p); flush();
        setTimeout(function () { go('#/p/' + p.id); }, 20);
      }, { ok: '만들기' });
  }
  function seriesPlanSheet() {
    var db = App.db, start = LP.nextSundayISO(LP.addDays(LP.todayISO(), 1));
    openSheet('시리즈 계획 세우기', '<p class="confirm-text">같은 요일에 이어지는 설교 자리를 한꺼번에 만듭니다. 만든 뒤 한 편씩 제목과 본문을 채우면 됩니다.</p>' +
      V.field('시리즈 이름', '<input class="input" name="name" placeholder="예: 사순절, 십자가로 걷다" autofocus>') +
      '<div class="row2">' + V.field('첫 날', '<input class="input" type="date" name="start" value="' + start + '">') +
      V.field('몇 번', '<select class="select" name="count">' + [3, 4, 5, 6, 7, 8, 10, 12].map(function (n) { return '<option' + (n === 6 ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select>') + '</div>' +
      '<div class="row2">' + V.field('예배', '<select class="select" name="type">' + LP.allTypes(db).map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select>') +
      V.field('간격', '<select class="select" name="every"><option value="7" selected>매주</option><option value="14">격주</option></select>') + '</div>' +
      '<div class="field"><span>색</span><div class="swatches">' + LP.SERIES_COLORS.map(function (c, i) { return '<label class="swatch" style="--c:' + c + '"><input type="radio" name="color" value="' + c + '"' + (i === db.series.length % LP.SERIES_COLORS.length ? ' checked' : '') + '><span></span></label>'; }).join('') + '</div></div>' +
      V.field('설명 <em>(선택)</em>', '<input class="input" name="note" placeholder="예: 사순절 주일마다 복음서의 십자가 장면">') +
      '<label class="check-row"><input type="checkbox" name="rcl" value="1" checked><span>그날 성서정과 복음서를 본문에 넣기</span></label>',
      function (f) {
        var name = (f.name || '').trim();
        if (!name) { toast('시리즈 이름을 적어 주세요'); return false; }
        var res = LP.makeSeriesPlans(db, { name: name, color: f.color, note: f.note, start: f.start, count: f.count, every: f.every, worshipType: f.type });
        if (f.rcl && f.rcl.length) res.plans.forEach(function (p) { var r = LP.dayInfo(p.date, LP.modeOf(db)).rcl; if (r) p.scripture = r.gospel; });
        var snap = snapshot();
        db.series.push(res.series); db.plans = db.plans.concat(res.plans); flush();
        toast(name + ' · ' + res.plans.length + '편을 만들었습니다', '되돌리기', function () { restoreSnap(snap); });
        setTimeout(function () { go('#/series/' + res.series.id); }, 20);
      }, { ok: '만들기' });
  }
  function seriesEditSheet(s) {
    openSheet('시리즈 고치기', V.field('이름', '<input class="input" name="name" value="' + esc(s.name) + '">') +
      '<div class="field"><span>색</span><div class="swatches">' + LP.SERIES_COLORS.map(function (c) { return '<label class="swatch" style="--c:' + c + '"><input type="radio" name="color" value="' + c + '"' + (c === s.color ? ' checked' : '') + '><span></span></label>'; }).join('') + '</div></div>' +
      V.field('설명', '<input class="input" name="note" value="' + esc(s.note) + '">'),
      function (f) { s.name = (f.name || '').trim() || s.name; s.color = f.color || s.color; s.note = f.note || ''; save(); refresh(); });
  }

  /* ---------------------------------------------------------------- 연속 강해 나누기 (1.1) */
  function expoSheet() {
    var db = App.db, start = LP.nextSundayISO(LP.addDays(LP.todayISO(), 1)), def = '마가복음', b = LP.bibleBook(def);
    function books(ot) { return LP.BIBLE.filter(function (x) { return x.ot === ot; }).map(function (x) { return '<option' + (x.name === def ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join(''); }
    openSheet('연속 강해 나누기', '<div id="expo"><p class="confirm-text">성경 한 권을 장별로 나누어 이어지는 설교 자리를 만듭니다. 아래 미리보기를 보고 만드세요.</p>' +
      '<div class="row2">' + V.field('성경', '<select class="select" name="book" id="expo-book"><optgroup label="구약">' + books(true) + '</optgroup><optgroup label="신약">' + books(false) + '</optgroup></select>') +
      '<div class="field"><span>장 범위</span><div class="expo-range"><input class="input" type="number" inputmode="numeric" name="from" id="expo-from" min="1" max="' + b.chapters + '" value="1" aria-label="시작 장"><span>–</span>' +
      '<input class="input" type="number" inputmode="numeric" name="to" id="expo-to" min="1" max="' + b.chapters + '" value="' + b.chapters + '" aria-label="끝 장"></div></div></div>' +
      '<div class="row2">' + V.field('첫 날', '<input class="input" type="date" name="start" value="' + start + '">') +
      V.field('예배', '<select class="select" name="type">' + LP.allTypes(db).map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select>') + '</div>' +
      '<div class="row2">' + V.field('설교 한 편에', '<select class="select" name="per"><option value="1" selected>1장씩</option><option value="2">2장씩</option><option value="3">3장씩</option><option value="custom">편수를 직접 정하기</option></select>') +
      V.field('모두 몇 편', '<input class="input" type="number" inputmode="numeric" name="total" min="1" max="' + LP.MAX_SPLIT + '" placeholder="직접 정할 때" id="expo-total" disabled>') + '</div>' +
      V.field('시리즈 이름 <em>(선택)</em>', '<input class="input" name="name" placeholder="비워 두면 &quot;마가복음 강해&quot;">') +
      '<label class="check-row"><input type="checkbox" name="skipFeasts" value="1" checked><span>절기 주일 건너뛰기 <small class="hint">성탄절·종려주일·부활절·성령강림절, 한국 교회 기념 주일</small></span></label>' +
      '<label class="check-row"><input type="checkbox" name="skipExisting" value="1" checked><span>이미 같은 예배 계획이 있는 날 건너뛰기</span></label>' +
      '<div id="expo-preview" class="expo-preview" aria-live="polite"></div></div>',
      function (f) {
        var o = expoOpts(f), split = LP.splitBook(db, o);
        if (split.error) { toast(split.error); return false; }
        if (!split.items.length) { toast('만들 설교가 없습니다'); return false; }
        var res = LP.makeExpository(db, o, split), snap = snapshot();
        db.series.push(res.series); db.plans = db.plans.concat(res.plans); flush();
        toast(res.series.name + ' · ' + res.plans.length + '편을 만들었습니다', '되돌리기', function () { restoreSnap(snap); });
        setTimeout(function () { go('#/series/' + res.series.id); }, 20);
      }, { ok: '미리보기대로 만들기' });
    expoPreview();
  }
  function expoOpts(f) {
    return { book: f.book, from: f.from, to: f.to, start: f.start, worshipType: f.type, per: f.per === 'custom' ? 1 : Number(f.per) || 1,
      total: f.per === 'custom' ? Number(f.total) || 0 : 0, skipFeasts: !!(f.skipFeasts && f.skipFeasts.length), skipExisting: !!(f.skipExisting && f.skipExisting.length), name: f.name };
  }
  function expoPreview() {
    var box = $('#expo-preview'), form = $('#sheet form'); if (!box || !form) return;
    var f = formData(form), tot = $('#expo-total');
    if (tot) tot.disabled = f.per !== 'custom';
    var res = LP.splitBook(App.db, expoOpts(f));
    if (res.error) { box.innerHTML = '<p class="hint">' + esc(res.error) + '</p>'; return; }
    var rows = res.items.map(function (x) { return { date: x.date, html: '<b>' + esc(x.scripture) + '</b>' }; })
      .concat(res.skipped.map(function (x) { return { date: x.date, skip: 1, html: '<s>건너뜀</s> ' + esc(x.reason) }; }))
      .sort(function (a, b) { return a.date.localeCompare(b.date); });
    var last = res.items.length ? res.items[res.items.length - 1].date : '';
    box.innerHTML = '<p class="expo-sum"><b>' + res.items.length + '편</b>' + (last ? ' · ' + esc(LP.fmtShort(res.items[0].date)) + ' – ' + esc(LP.fmtShort(last)) : '') + (res.skipped.length ? ' · 건너뛴 날 ' + res.skipped.length + '번' : '') + '</p>' +
      (res.capped ? '<p class="hint warn-text">한 번에 ' + LP.MAX_SPLIT + '편까지 만듭니다. 나머지는 이어서 다시 나누세요.</p>' : '') +
      '<ol class="expo-list">' + rows.map(function (r) { var d = LP.parseISO(r.date); return '<li' + (r.skip ? ' class="skip"' : '') + '><span>' + LP.fmtShort(r.date) + ' ' + LP.WD[d.getDay()] + '</span>' + r.html + '</li>'; }).join('') + '</ol>';
  }

  /* ---------------------------------------------------------------- 편집 도우미 */
  function curP(id) { return LP.byId(App.db.plans, id); }
  function touch(p) { p.updatedAt = LP.now().toISOString(); }
  function deleteWithUndo(msg, fn) { var snap = snapshot(); fn(); flush(); toast(msg, '되돌리기', function () { restoreSnap(snap); }); }

  /* ---------------------------------------------------------------- click */
  function onClick(e) {
    var t = e.target;
    if (t.closest('[data-close]')) { closeSheet(); return; }
    var b = t.closest('[data-act]');
    if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id'), v = b.getAttribute('data-v'), db = App.db, s = db.settings, p = id ? curP(id) : null;
    switch (act) {
      case 'new-plan': newPlanSheet(b.getAttribute('data-date'), b.getAttribute('data-type'), b.getAttribute('data-series')); break;
      case 'install': if (App.installPrompt) { App.installPrompt.prompt(); App.installPrompt.userChoice.then(function () { App.installPrompt = null; refresh(); }); } break;
      case 'load-sample': {
        var snap = snapshot(), smp = LP.Sample.build(), had = db.plans.length;
        smp.series.forEach(function (x) { if (!LP.byId(db.series, x.id)) db.series.push(x); });
        smp.plans.forEach(function (x) { if (!LP.byId(db.plans, x.id)) db.plans.push(x); });
        smp.settings.types.forEach(function (x) { if (s.types.indexOf(x) < 0) s.types.push(x); });
        s.onboarded = true;
        flush(); go('#/'); render(true);
        toast(had ? '예시 계획을 더했습니다' : '예시 계획을 넣었습니다. 둘러본 뒤 지워도 됩니다', '되돌리기', function () { restoreSnap(snap); });
        break;
      }
      case 'pick-restore': { var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.onchange = function () { if (inp.files[0]) handleFiles([inp.files[0]]); }; inp.click(); break; }
      case 'backup': doBackup(); break;
      case 'reset':
        confirmSheet('모든 기록 지우기', '계획 ' + db.plans.length + '편과 시리즈, 설정을 모두 지웁니다. 지우기 전에 백업 파일을 받아 두시길 권합니다.', '모두 지우기', true).then(function (ok) {
          if (!ok) return; var snap = snapshot(); App.db = LP.emptyDB(); flush(); applyLook(); go('#/');
          toast('모두 지웠습니다', '되돌리기', function () { restoreSnap(snap); });
        });
        break;
      case 'year-move': App.ui.year = (App.ui.year || LP.currentYear()) + Number(v); render(true); break;
      case 'year-today': App.ui.year = 0; render(true); break;
      case 'jump': e.preventDefault(); { var el = document.getElementById(v); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } break;
      case 'list-status': App.ui.list.status = v; refresh(); break;
      case 'list-past': App.ui.list.past = !App.ui.list.past; refresh(); break;
      case 'list-clear': App.ui.list = { q: '', type: '', status: '', series: '', past: false }; refresh(); break;
      case 'status': if (p) { LP.setStatus(p, v); touch(p); save(); refresh(); } break;
      case 'rcl-apply': {
        if (!p) break;
        var r = LP.dayInfo(p.date, LP.modeOf(db)).rcl;
        if (LP.applyRcl(p, r, v)) { touch(p); save(); refresh(); toast(v === 'all' ? '성서정과 네 본문을 넣었습니다' : '본문에 넣었습니다'); }
        break;
      }
      case 'plan-del': if (p) { deleteWithUndo('계획을 지웠습니다', function () { db.plans.splice(db.plans.indexOf(p), 1); }); go(App.ui.back || '#/plans'); } break;
      case 'plan-dup': if (p) {
        var c = LP.plan(JSON.parse(JSON.stringify(p))); c.id = LP.uid('pl'); c.date = LP.addDays(p.date, 7); c.status = 'idea'; c.checks = LP.plan({}).checks; c.sermonRef = ''; c.title = p.seriesId ? '' : p.title; c.order = LP.copyOrder(p.order);
        db.plans.push(c); flush(); go('#/p/' + c.id); toast(LP.fmtShort(c.date) + '로 복제했습니다');
      } break;
      case 'plan-share': if (p) shareText(p.title || '설교 안내', R.shareText(db, [p], '설교 안내')); break;
      case 'plan-send': if (p) sendTo([p]); break;
      case 'plan-bulletin': if (p) { flush(); sendToBulletin([p]); } break;
      case 'bulletin-near': sendToBulletin(LP.bulletinPlans(db)); break;
      case 'bulletin-file': sendToBulletin(LP.bulletinPlans(db), 'file'); break;
      case 'send-near': sendTo(sendPlans(), 'near'); break;
      case 'send-file': sendTo(sendPlans(), 'file'); break;
      case 'take-mailbox': { var box = root.Family && Family.peek('planner'); if (box) { Family.clear('planner'); takePack(box); } break; }
      case 'series-plan': seriesPlanSheet(); break;
      case 'expo-plan': expoSheet(); break;
      case 'ord-template': if (p) { p.order = LP.fromTemplate(v, p); touch(p); flush(); refresh(); toast('순서를 만들었습니다. 번호와 맡은 분을 적으세요'); } break;
      case 'ord-copy': if (p) {
        var src = LP.lastOrderPlan(db, p); if (!src) break;
        p.order = LP.copyOrder(src.order); if (!p.leader) p.leader = src.leader; touch(p); flush(); refresh();
        toast(LP.fmtShort(src.date) + ' 순서를 복사했습니다. 찬송 번호는 새로 적으세요');
      } break;
      case 'ord-add': if (p) { p.order.push(LP.orderItem({ kind: 'other' })); touch(p); save(); refresh(); } break;
      case 'ord-up': case 'ord-down': if (p) {
        var oi = ordIndex(p, b), to = act === 'ord-up' ? oi - 1 : oi + 1;
        if (oi >= 0 && to >= 0 && to < p.order.length) { var mv = p.order.splice(oi, 1)[0]; p.order.splice(to, 0, mv); touch(p); save(); refresh(); }
      } break;
      case 'ord-del': if (p) { var di = ordIndex(p, b); if (di >= 0) deleteWithUndo('순서 하나를 뺐습니다', function () { p.order.splice(di, 1); touch(p); }); refresh(); } break;
      case 'ord-clear': if (p && p.order.length) { deleteWithUndo('예배 순서를 비웠습니다', function () { p.order = []; touch(p); }); refresh(); } break;
      case 'ord-weeks': App.ui.ordWeeks = Number(v) || 4; refresh(); break;
      case 'ord-print': printHtml(R.orderPrintHtml(db, V.orderPlans(db), V.orderTitle())); break;
      case 'ord-share': shareText(V.orderTitle(), R.orderShareText(db, V.orderPlans(db), V.orderTitle())); break;
      case 'prep-pace': s.prepPace = v === 'early' ? 'early' : 'normal'; save(); refresh(); break;
      case 'series-edit': { var se = LP.byId(db.series, id); if (se) seriesEditSheet(se); break; }
      case 'series-del': {
        var sd = LP.byId(db.series, id); if (!sd) break;
        confirmSheet('시리즈 지우기', '"' + esc(sd.name) + '" 시리즈를 지웁니다. 안에 있던 계획은 그대로 남고 시리즈만 풀립니다.', '지우기', true).then(function (ok) {
          if (!ok) return;
          deleteWithUndo('시리즈를 지웠습니다', function () { db.series.splice(db.series.indexOf(sd), 1); db.plans.forEach(function (x) { if (x.seriesId === sd.id) x.seriesId = ''; }); });
          go('#/series');
        });
        break;
      }
      case 'exp-range': App.ui.exp = v; refresh(); break;
      case 'exp-share': shareText(V.rangeTitle(App.ui.exp), R.shareText(db, V.rangePlans(db, App.ui.exp), V.rangeTitle(App.ui.exp))); break;
      case 'exp-md': { var md = R.markdown(db, V.rangePlans(db, App.ui.exp), V.rangeTitle(App.ui.exp)), fn = R.filename(V.rangeTitle(App.ui.exp) + ' ' + LP.todayISO(), 'md'); download(md, fn, 'text/markdown;charset=utf-8'); toast('저장했습니다: ' + fn); break; }
      case 'exp-print': printHtml(R.printHtml(db, V.rangePlans(db, App.ui.exp), V.rangeTitle(App.ui.exp))); break;
      case 'exp-ics': { var fi = R.filename(V.rangeTitle(App.ui.exp), 'ics'); shareFile(R.ics(db, V.rangePlans(db, App.ui.exp)), fi, 'text/calendar'); break; }
      case 'type-add': {
        var inpt = $('#type-new'), name = (inpt && inpt.value || '').trim();
        if (!name) { toast('예배 이름을 적어 주세요'); break; }
        if (LP.allTypes(db).indexOf(name) >= 0) { toast('이미 있는 이름입니다'); break; }
        s.types.push(name); save(); refresh(); toast('"' + name + '"을(를) 더했습니다');
        break;
      }
      case 'type-del': { var i = s.types.indexOf(v); if (i >= 0) { s.types.splice(i, 1); save(); refresh(); toast('"' + v + '"을(를) 목록에서 뺐습니다. 이미 쓴 계획은 그대로입니다'); } break; }
      case 'theme': s.theme = v; save(); applyLook(); refresh(); break;
      case 'font': s.fontScale = Number(v); save(); applyLook(); refresh(); break;
      case 'season-mode': s.seasonMode = v; save(); applyLook(); refresh(); break;
    }
  }
  /* 주보 만들기(7호)로: 같은 기기면 우편함, 아니면 파일 */
  function sendToBulletin(list, how) {
    if (!list.length) { toast('앞으로 4주 안에 제목이나 순서를 적은 계획이 없습니다'); return; }
    var pkg = LP.servicePack(App.db, list);
    if (how !== 'file' && root.Family && Family.here() && Family.sendFrom('planner', 'bulletin', pkg)) {
      toast(list.length + '번 예배를 보냈습니다. 주보 만들기를 열면 받습니다', '열기', function () { location.href = '../bulletin/'; });
      return;
    }
    shareFile(JSON.stringify(pkg), R.filename(list.length === 1 ? list[0].date + ' ' + list[0].worshipType : '예배순서-' + LP.todayISO(), 'service.json'), 'application/json');
  }
  function sendTo(list, how) {
    var db = App.db;
    if (!list.length) { toast('보낼 계획이 없습니다'); return; }
    var pkg = LP.pack(db, list);
    var near = root.Family && Family.here();
    if (how === 'near' || (!how && near)) {
      if (Family.send('sermon', pkg)) {
        db.settings.lastSentAt = LP.now().toISOString(); save();
        toast(list.length + '편을 보냈습니다. 설교 워크벤치를 열면 받습니다', '열기', function () { location.href = '../sermon/'; });
        return;
      }
    }
    var name = (list.length === 1 ? list[0].date + ' ' + (list[0].title || '설교') : '설교계획-' + LP.todayISO()) + '.plan.json';
    shareFile(JSON.stringify(pkg), R.filename(name.replace(/\.plan\.json$/, ''), 'plan.json'), 'application/json').then(function (ok) { if (ok) { db.settings.lastSentAt = LP.now().toISOString(); save(); } });
  }

  /* ---------------------------------------------------------------- input binding */
  function applyBind(el) {
    var parts = el.getAttribute('data-bind').split('.'), kind = parts[0], key = parts[1], id = el.getAttribute('data-id');
    var val = el.value, db = App.db, obj = null, p = null;
    if (kind === 'settings') obj = db.settings;
    else if (kind === 'o') {
      p = curP(id); if (!p) return;
      var oid = el.getAttribute('data-oid'); obj = p.order.filter(function (x) { return x.id === oid; })[0]; if (!obj) return;
      if (key === 'num') { var dg = val.replace(/\D/g, '').slice(0, 4); if (dg !== val) el.value = dg; val = dg; }
      if (key === 'kind' && !LP.orderKind(val)) return;
      touch(p); obj[key] = val; save(); return;
    }
    else { p = curP(id); if (!p) return; obj = p; touch(p); }
    if (kind === 'p' && key === 'date' && !LP.isISO(val)) return;
    obj[key] = val;
    save();
    if (p && key === 'title') { var h = $('.bar-band h1'); if (h) h.textContent = p.title || '제목 미정'; }
  }
  function ordIndex(p, b) { var oid = b.getAttribute('data-oid'); for (var i = 0; i < p.order.length; i++) if (p.order[i].id === oid) return i; return -1; }
  function keepFocus(id) { var n = $('#' + id); if (n) { var pos = n.value.length; n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } }
  function onInput(e) {
    var el = e.target;
    if (el.id === 'list-q') { App.ui.list.q = el.value; refresh(); keepFocus('list-q'); return; }
    if (el.closest('#expo')) { expoPreview(); return; }
    if (el.hasAttribute('data-bind') && el.tagName !== 'SELECT' && el.type !== 'date') applyBind(el);
  }
  function onChange(e) {
    var el = e.target;
    if (el.id === 'new-date') {
      var day = $('#new-day'); if (day && LP.isISO(el.value)) { var inf = LP.dayInfo(el.value, LP.modeOf(App.db)); day.textContent = LP.fmtDate(el.value) + ' · ' + V.dayLine(inf) + ' · ' + inf.cycleName; }
      return;
    }
    if (el.closest('#expo')) {
      if (el.id === 'expo-book') { var bk = LP.bibleBook(el.value), fr = $('#expo-from'), tt = $('#expo-to'); if (bk) { fr.max = tt.max = bk.chapters; fr.value = 1; tt.value = bk.chapters; } }
      expoPreview(); return;
    }
    if (el.closest('#sheet')) return;
    if (el.hasAttribute('data-bind')) {
      applyBind(el);
      var b = el.getAttribute('data-bind');
      if (b === 'p.date' || b === 'p.seriesId' || b === 'p.worshipType' || b === 'p.scripture' || b === 'o.kind') refresh();
      else if (b === 'o.num') { var wp = curP(el.getAttribute('data-id')), wb = $('.ord-warn-box'); if (wp && wb) wb.innerHTML = V.orderWarn(wp); }
      return;
    }
    var act = el.getAttribute('data-act-change');
    if (!act) return;
    var id = el.getAttribute('data-id'), p = id ? curP(id) : null;
    switch (act) {
      case 'list-type': App.ui.list.type = el.value; refresh(); break;
      case 'list-series': App.ui.list.series = el.value; refresh(); break;
      case 'check': if (p) { p.checks[el.getAttribute('data-v')] = el.checked; touch(p); save(); refresh(); } break;
      case 'prep-done': if (p) { if (el.checked) LP.setStatus(p, 'done'); else p.status = 'draft'; touch(p); save(); refresh(); } break;
      case 'ord-type': App.ui.ordType = el.value; refresh(); break;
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
      st.preacher = (f.preacher || '').trim(); st.church = (f.church || '').trim(); st.onboarded = true;
      flush(); LP.Store.persist(); render(true);
      toast('준비되었습니다. 이번 주일 계획부터 만들어 보세요');
    }
  }
  function onKey(e) {
    if (e.key === 'Enter' && e.target.id === 'type-new') { e.preventDefault(); var btn = $('[data-act="type-add"]'); if (btn) btn.click(); }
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
    document.addEventListener('keydown', onKey);
    $('#sheet').addEventListener('click', function (e) { if (e.target === $('#sheet')) closeSheet(); });
    root.addEventListener('hashchange', function () { closeSheet(); render(true); });
    if (root.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { applyLook(); });
    root.addEventListener('pagehide', function () { if (LP.Store.hasPending()) LP.Store.flush(App.db); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && LP.Store.hasPending()) LP.Store.flush(App.db);
      if (!document.hidden && App.route.name === 'home') refresh(); /* 우편함 확인 */
    });
    LP.Store.on(function (kind) { if (kind === 'error') toast('저장하지 못했습니다. 저장 공간을 확인하고 백업 파일을 받아 두세요.'); });

    LP.Store.load().then(function (res) {
      App.db = res.data;
      applyLook();
      render(true);
      if (res.migrated) { flush(); toast('초안 기록(계획 ' + App.db.plans.length + '편)을 옮겼습니다'); }
      setupPWA();
      setInterval(function () { var before = App.season && App.season.label; applyLook(); if (App.season.label !== before) refresh(); }, 60 * 60 * 1000);
    });
  }

  App._test = { applyBind: applyBind, doRestore: doRestore, takePack: takePack, refresh: refresh, sendTo: sendTo };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

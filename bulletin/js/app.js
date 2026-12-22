/* =========================================================================
   주보 만들기 1.0 — app (상태 · 라우터 · 이벤트 · 시트 · 미리보기 · 인쇄 · 파일 · PWA)
   주소가 #/v/… 로 시작하면 "받은 주보 읽기"로만 열립니다. 이때는 저장소를 열지 않고,
   이 기기의 주보도 보이지 않으며, 서비스 워커도 등록하지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var WB = root.WB, R = WB.Reports, X = WB.Exchange, esc = WB.esc, I = WB.icon, V = WB.Views, Paper = WB.Paper;
  var VERSION = '1.0.0';
  var APP_COLOR = { band: '#46525E', tint: '#B4C0CC', soft: '#E9EDF1' };
  var SHARE_DEFAULT = { prayers: false, duties: false, people: true, texts: true };

  var App = WB.App = {
    VERSION: VERSION, db: WB.emptyDB(), season: null, seasonFixed: false, installPrompt: null, incoming: null, reader: false,
    ui: { q: '', allTodo: false, pg: '1', libQ: '', libCat: '', share: Object.assign({}, SHARE_DEFAULT), shareFor: '', md: { inside: false, prayers: false, duties: false }, sheet: null },
    route: { name: 'home', id: '', sub: '' }
  };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  App.storeLabel = function () { var m = WB.Store.mode(); return m === 'indexeddb' ? '이 기기' : m === 'localstorage' ? '이 기기(브라우저 저장소)' : '임시 메모리(창을 닫으면 사라짐)'; };
  function save() { WB.Store.save(App.db); }
  function flush() { return WB.Store.flush(App.db).then(function () { return true; }, function () { toast('저장하지 못했습니다. 백업 파일을 받아 두세요.'); return false; }); }
  function snapshot() { return JSON.stringify(App.db); }
  function restoreSnap(s) { App.db = WB.normalize(JSON.parse(s)); var p = flush(); applyLook(); render(); toast('되돌렸습니다'); return p; }
  function undoable(msg, fn) { var snap = snapshot(); fn(); flush(); toast(msg, '되돌리기', function () { restoreSnap(snap); }); }

  /* ---------------------------------------------------------------- toast */
  var toastTimer = null;
  function toast(msg, actionLabel, fn) {
    var el = $('#toast');
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (actionLabel ? '<button type="button" id="toast-act">' + esc(actionLabel) + '</button>' : '');
    el.classList.add('show');
    if (actionLabel) $('#toast-act').onclick = function () { el.classList.remove('show'); fn(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, actionLabel ? 8000 : 3200);
  }
  App.toast = toast;

  /* ---------------------------------------------------------------- look */
  function applyLook() {
    var s = App.db.settings, html = document.documentElement;
    var dark = s.theme === 'dark' || (s.theme === 'auto' && root.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    html.setAttribute('data-theme', dark ? 'dark' : 'light');
    html.style.setProperty('--fs', s.fontScale);
    App.season = root.Liturgy.seasonOf(WB.now(), WB.modeOf(App.db));
    App.seasonFixed = s.seasonMode === 'fixed';
    var c = App.seasonFixed ? APP_COLOR : App.season;
    html.style.setProperty('--season', c.band);
    html.style.setProperty('--season-tint', c.tint);
    html.style.setProperty('--season-soft', c.soft);
    var meta = $('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', c.band);
  }

  /* ---------------------------------------------------------------- router */
  function parseHash(hash) {
    var p = String(hash || '#/').replace(/^#\/?/, '').split('?')[0].split('/');
    function d(x) { try { return decodeURIComponent(x || ''); } catch (e) { return ''; } }
    return { name: p[0] || 'home', id: d(p[1]), sub: d(p[2]) };
  }
  function isReader(hash) { return /^#\/v\//.test(hash || ''); }
  function go(hash) { if (location.hash === hash) render(true); else location.hash = hash; }
  App.go = go;
  function curB(id) { return WB.byId(App.db.bulletins, id); }

  var TABS = [['home', '#/', 'home', '홈'], ['list', '#/list', 'file', '주보'], ['run', '#/run', 'clock', '순서지'], ['library', '#/library', 'book', '글 모음'], ['more', '#/more', 'more', '더보기']];
  var TAB_OF = { home: 'home', list: 'list', b: 'list', out: 'list', phone: 'list', chat: 'list', run: 'run', library: 'library' };
  function renderTabbar() {
    var cur = TAB_OF[App.route.name] || 'more';
    $('#tabbar').innerHTML = TABS.map(function (t) { return '<a href="' + t[1] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + I(t[2]) + '<span>' + t[3] + '</span></a>'; }).join('');
  }
  function runTarget(id) { var db = App.db; return (id && curB(id)) || WB.focus(db) || WB.upcoming(db)[0] || WB.past(db)[0] || null; }
  /* 주소 → 화면 HTML. 없는 주보면 null */
  function view(r) {
    var b;
    if (r.name === 'b' || r.name === 'out' || r.name === 'phone' || r.name === 'chat') {
      b = curB(r.id); if (!b) return null;
      if ((r.name === 'phone' || r.name === 'chat') && App.ui.shareFor !== b.id) { App.ui.share = Object.assign({}, SHARE_DEFAULT); App.ui.shareFor = b.id; }
      return r.name === 'b' ? V.editor(b, r.sub) : V[r.name](b);
    }
    if (r.name === 'run') return V.run(runTarget(r.id));
    var fn = { home: V.home, list: V.list, library: V.library, receive: V.receive, exchange: V.receive, more: V.more, church: V.church, settings: V.settings, data: V.data, help: V.help }[r.name] || V.home;
    return fn();
  }
  var lastHash = '', after = null;
  function render(scrollTop) {
    if (App.reader || !App.season) return;   /* 자료를 읽기 전에는 그리지 않음 */
    if (isReader(location.hash)) { showReader(true); return; }
    document.body.classList.remove('reader-mode');
    var r = App.route = parseHash(location.hash), html = view(r);
    if (html == null) { toast('그 주보를 찾지 못했습니다'); return go('#/list'); }
    var y = root.scrollY, same = lastHash === location.hash, keep = {};
    if (same) ['ad-new', 'pr-new'].forEach(function (id) { var e = $('#' + id); if (e) keep[id] = e.value; });
    var openBox = same ? $$('#app details').map(function (d) { return d.open; }) : [];
    $('#app').innerHTML = html;
    Object.keys(keep).forEach(function (id) { var e = $('#' + id); if (e) e.value = keep[id]; });
    $$('#app details').forEach(function (d, i) { if (openBox[i]) d.open = true; });
    lastHash = location.hash;
    renderTabbar();
    var h1 = $('#app h1');
    document.title = (r.name === 'home' || !h1 ? '' : h1.textContent + ' · ') + '주보 만들기';
    mountPreviews();
    root.scrollTo(0, scrollTop ? 0 : y);
    if (after) { var f = after; after = null; f(); }
  }
  App.render = render;
  function refresh() { render(false); }

  /* ---------------------------------------------------------------- 받은 주보 읽기 */
  function showReader(inApp) {
    var hash = location.hash;
    document.body.classList.add('reader-mode');
    $('#tabbar').innerHTML = '';
    $('#app').innerHTML = '<div class="boot"><p>주보를 여는 중…</p></div>';
    var bar = inApp ? '<div class="reader-back"><button class="btn" type="button" data-act="reader-back">' + I('left') + '만들던 화면으로</button><span>받는 분에게 보이는 화면입니다</span></div>' : '';
    return WB.Share.decode(hash.replace(/^#\/v\//, '')).then(function (c) {
      if (location.hash !== hash) return;
      $('#app').innerHTML = bar + WB.Reader.html(c);
      document.title = [c.church, c.name].filter(Boolean).join(' · ') || '주보';
      root.scrollTo(0, 0);
    }, function (e) {
      if (location.hash !== hash) return;
      $('#app').innerHTML = bar + WB.Reader.errorHtml(e.message); document.title = '주보';
    });
  }

  /* ---------------------------------------------------------------- 미리보기: 종이를 그대로 줄여서 보여 줌 */
  function overflow(b) {
    var box = $('#measure'), out = {};
    box.innerHTML = [1, 2, 3, 4].map(function (n) { return Paper.page(App.db, b, n); }).join('');
    $$('.bp', box).forEach(function (el) {
      var body = $('.bp-body', el), d = body.scrollHeight - body.clientHeight;
      out[el.getAttribute('data-page')] = d > 2 ? d : 0;
    });
    box.innerHTML = '';
    return out;
  }
  function mountPreviews() {
    $$('.pv').forEach(function (pv) {
      var b = curB(pv.getAttribute('data-id')), pg = pv.getAttribute('data-pg');
      if (!b || !pv.offsetParent) { pv.innerHTML = ''; return; }
      pv.innerHTML = '<div class="pv-in">' + (pg === 'all' ? Paper.a4(App.db, b) : Paper.page(App.db, b, Number(pg))) + '</div>';
      scalePreview(pv);
    });
    var r = App.route, b = (r.name === 'b' || r.name === 'out') && curB(r.id), fit = $('#fit'), mini = $('#fit-mini');
    if (b && fit) { var over = overflow(b); fit.innerHTML = r.name === 'out' && ![1, 2, 3, 4].some(function (n) { return over[n]; }) ? '' : V.fitBox(b, over); }
    if (b && mini && mini.offsetParent) { var o2 = overflow(b), bad = [1, 2, 3, 4].filter(function (n) { return o2[n]; }); mini.innerHTML = bad.length ? '<a class="fit bad" href="#/b/' + esc(b.id) + '/print">' + I('alert') + '<span>' + bad.join('면, ') + '면 글이 넘칩니다. 미리보기에서 맞추세요</span></a>' : ''; }
  }
  function scalePreview(pv) {
    var inn = $('.pv-in', pv); if (!inn) return;
    inn.style.transform = 'none';
    var k = Math.min(pv.getAttribute('data-pg') === 'all' ? 1 : 1.15, pv.clientWidth / inn.offsetWidth);
    inn.style.transform = 'scale(' + k + ')';
    inn.style.left = Math.max(0, (pv.clientWidth - inn.offsetWidth * k) / 2) + 'px';
    pv.style.height = Math.ceil(Math.max(inn.offsetHeight, inn.scrollHeight) * k) + 'px'; /* 넘친 글도 종이 밖으로 보이게 */
  }
  /* 적는 동안: 화면을 다시 그리지 않고 옆 미리보기·시간·남은 것만 고침 */
  var softTimer = null;
  function soft() {
    clearTimeout(softTimer);
    softTimer = setTimeout(function () {
      var r = App.route, b = r.name === 'b' && curB(r.id);
      $$('[data-note]').forEach(function (n) {
        var k = n.getAttribute('data-note'), id = n.getAttribute('data-sub'), o = k === 'url' ? WB.byId(App.db.settings.links, id) : b && WB.byId(b.ads, id);
        if (o) n.hidden = k === 'url' ? !o.url.trim() || !!WB.safeUrl(o.url) : !(o.until && o.until < b.date);
      });
      if (!b) return;
      var h = $('.bar-band h1'), sl = $('.season-line b');
      if (h) h.textContent = WB.shortMD(b.date) + ' ' + b.name;
      if (sl) sl.textContent = WB.seasonLabel(b, WB.modeOf(App.db));
      var rd = WB.readiness(App.db, b), pc = $('.pct-btn'), sc = $('#sched');
      if (pc) pc.innerHTML = rd.pct >= 100 ? I('check', 'sm') + '준비됨' : '남은 것 ' + rd.todo.length;
      if (sc) sc.outerHTML = V.schedLine(b);
      mountPreviews();
    }, 350);
  }

  /* ---------------------------------------------------------------- sheet */
  var sheetSubmit = null;
  function openSheet(title, body, onSubmit, opts) {
    opts = opts || {};
    var d = $('#sheet');
    d.innerHTML = '<form method="dialog" class="sheet-form" novalidate><div class="sheet-head"><h2>' + title + '</h2><button class="icon-btn" type="button" data-close aria-label="닫기">' + I('x') + '</button></div><div class="sheet-body">' + body +
      (onSubmit ? '<div class="sheet-actions"><button class="btn primary block" type="submit">' + (opts.ok || '저장') + '</button></div>' : '') + '</div></form>';
    sheetSubmit = onSubmit || null; App.ui.sheet = opts.state || null;
    if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
    d.scrollTop = 0;
    if (opts.focus) setTimeout(function () { focusOn(opts.focus); }, 60);
    return d;
  }
  function closeSheet() { var d = $('#sheet'); if (d.open) { if (d.close) d.close(); else { d.removeAttribute('open'); onSheetClosed(); } } sheetSubmit = null; }
  function onSheetClosed() { if ($('#sheet').open) return; if (App.ui.sheet) { App.ui.sheet = null; refresh(); } }
  function focusOn(id) { var el = $('#' + id); if (!el) return; try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } el.scrollIntoView({ block: 'center' }); }
  function formData(form) { var o = {}; $$('input, select, textarea', form).forEach(function (el) { if (el.name) o[el.name] = el.type === 'checkbox' ? el.checked : el.value; }); return o; }
  function confirmSheet(title, text, ok, danger) {
    return new Promise(function (res) {
      var done = false, d = openSheet(title, '<p class="confirm-text">' + text + '</p>', function () { done = true; }, { ok: ok || '확인' });
      if (danger) $('button[type="submit"]', d).classList.add('danger-fill');
      d.addEventListener('close', function h() { if (d.open) return; d.removeEventListener('close', h); res(done); });
    });
  }
  function itemSheet(b, x, focus) { openSheet(esc(WB.titleOf(x)), V.itemSheet(b, x), null, { state: { kind: 'item', id: b.id, sub: x.id }, focus: focus }); }
  function repaintItem(b, x, focus) {
    var d = $('#sheet'), y = d.scrollTop, op = $$('details', d).map(function (e) { return e.open; });
    itemSheet(b, x); $$('details', d).forEach(function (e, i) { if (op[i]) e.open = true; }); d.scrollTop = y; if (focus) focusOn(focus);
  }

  /* ---------------------------------------------------------------- 공유·파일·인쇄 */
  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); return ok;
    }
    if (navigator.clipboard && root.isSecureContext) return navigator.clipboard.writeText(text).then(function () { return true; }, fallback);
    return Promise.resolve(fallback());
  }
  function sayCopied(ok) { toast(ok ? '복사했습니다. 카톡에 붙여 넣으세요' : '복사하지 못했습니다'); return ok; }
  function shareText(title, text) {
    function viaCopy() { return copyText(text).then(sayCopied); }
    if (navigator.share) return navigator.share({ title: title, text: text }).then(function () { return true; }, function (e) { return e && e.name === 'AbortError' ? false : viaCopy(); });
    return viaCopy();
  }
  function download(text, filename, mime) {
    var url = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain;charset=utf-8' })), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 800);
    toast('파일로 저장했습니다: ' + filename);
  }
  function shareFile(text, filename, mime) {
    try {
      var file = new File([text], filename, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: filename }).then(function () { return true; }, function (e) { if (e && e.name === 'AbortError') return false; download(text, filename, mime); return true; });
    } catch (e) {}
    download(text, filename, mime);
    return Promise.resolve(true);
  }
  function readFile(file) { return new Promise(function (res, rej) { if (file.size > 40e6) { rej(new Error('big')); return; } var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(file, 'utf-8'); }); }

  /* 인쇄: @page 크기를 종류에 맞게 넣고 #printRoot만 찍음 */
  var oldTitle = '';
  function preparePrint(b, kind) {
    $('#pageStyle').textContent = '@media print { ' + Paper.pageCss(kind) + ' }';
    $('#printRoot').innerHTML = kind === 'run' ? R.runsheet(App.db, b) : kind === 'a5' ? Paper.a5(App.db, b) : Paper.a4(App.db, b);
    if (!document.body.classList.contains('printing')) oldTitle = document.title;
    document.title = R.filename(b.date + ' ' + b.name + (kind === 'run' ? ' 순서지' : ' 주보'), 'x').slice(0, -2);
    document.body.classList.add('printing');
  }
  function printNow(b, kind) {
    preparePrint(b, kind);
    var imgs = $$('#printRoot img').map(function (m) { return m.decode ? m.decode().catch(function () {}) : null; });
    Promise.all(imgs).then(function () { setTimeout(function () { root.print(); }, 80); });
  }
  function print(b, kind) {
    if (kind === 'run') { printNow(b, kind); return; }
    var over = overflow(b);
    if (![1, 2, 3, 4].some(function (n) { return over[n]; })) { printNow(b, kind); return; }
    openSheet('인쇄하기 전에', V.fitBox(b, over), function () { setTimeout(function () { printNow(b, kind); }, 60); }, { ok: '그대로 인쇄하기' });
  }
  function onAfterPrint() { if (!document.body.classList.contains('printing')) return; document.body.classList.remove('printing'); document.title = oldTitle; $('#printRoot').innerHTML = ''; $('#pageStyle').textContent = ''; }
  function onBeforePrint() { /* Ctrl+P로 바로 인쇄할 때도 종이 모양으로 */
    if (document.body.classList.contains('printing') || App.reader) return;
    var r = App.route, b = r.name === 'run' ? runTarget(r.id) : r.name === 'b' || r.name === 'out' ? curB(r.id) : null;
    if (b) preparePrint(b, r.name === 'run' ? 'run' : 'a4');
  }

  /* 맞추기 */
  function autoFit(b) {
    var snap = snapshot(), r = Paper.autofit(b, overflow); touch(b); flush(); closeSheet(); refresh();
    toast((r.did.length ? (r.left.length ? '줄여 보았습니다: ' : '맞췄습니다: ') + r.did.join(', ') : '') + (r.left.length ? (r.did.length ? '. ' : '') + r.left.join('면, ') + '면은 아직 넘칩니다. 광고나 글을 줄여 주세요' : ''), '되돌리기', function () { restoreSnap(snap); });
  }
  function relayout(b, fn, msg) { undoable(msg, function () { fn(b.layout); touch(b); }); closeSheet(); refresh(); }

  /* ---------------------------------------------------------------- 백업·복원·받기 */
  function doBackup() {
    var o = JSON.parse(snapshot()); o.exportedAt = WB.now().toISOString();
    shareFile(JSON.stringify(o), '주보만들기-백업-' + WB.todayISO() + '.json', 'application/json').then(function (ok) { if (!ok) return; App.db.settings.lastBackupAt = WB.now().toISOString(); save(); if (App.route.name === 'home' || App.route.name === 'data') refresh(); });
  }
  function isBackup(o) { return !!(o && typeof o === 'object' && ((o.app === 'bulletin-maker' && Array.isArray(o.bulletins)) || WB.V1.is(o))); }
  function takeObject(o) {
    if (X.isPackage(o)) {
      var n = X.read(o); if (!n || !n.list.length) { toast('파일에 받을 내용이 없습니다'); return; }
      openIncoming({ norm: n, mail: false, pkg: o }); return;
    }
    if (!isBackup(o)) { toast('주보 만들기에서 여는 파일이 아닙니다'); return; }
    var v1 = WB.V1.is(o) ? WB.V1.migrate(o) : null, next = v1 ? v1.db : WB.normalize(o), cur = App.db;
    if (v1 && !v1.any) { toast('초안 백업에 직접 적은 내용이 없습니다'); return; }
    confirmSheet('백업에서 복원', '지금 기록(주보 ' + cur.bulletins.length + '개)을 백업 내용(주보 ' + next.bulletins.length + '개, 내 글 ' + next.library.length + '개)으로 바꿉니다.' + (v1 ? '<br>한 파일짜리 초안의 백업을 옮깁니다.' : ''), '복원하기').then(function (ok) {
      if (!ok) return;
      var snap = snapshot(); next.settings.onboarded = true; App.db = next; flush(); applyLook(); go('#/');
      toast('복원했습니다', '되돌리기', function () { restoreSnap(snap); });
    });
  }
  function handleFile(file) { readFile(file).then(function (t) { var o; try { o = JSON.parse(t); } catch (e) { toast('파일을 읽지 못했습니다. 다른 앱에서 보낸 파일이나 백업 파일을 골라 주세요'); return; } takeObject(o); }, function () { toast('파일을 읽지 못했습니다'); }); }
  function openIncoming(inc) { App.incoming = Object.assign({ on: null, targetId: '' }, inc); go('#/receive'); }
  function applyIncoming() {
    var inc = App.incoming; if (!inc || !inc.plan) return Promise.resolve(null);
    var snap = snapshot(), from = inc.norm.from, res = X.apply(App.db, inc.norm, inc.plan, inc.on);
    App.db.settings.onboarded = true;
    /* 저장이 끝난 뒤에만 우편함을 비움 */
    return flush().then(function (ok) {
      if (!ok) { App.db = WB.normalize(JSON.parse(snap)); refresh(); return null; }
      if (inc.mail) Family.clearFrom(from, 'bulletin');
      App.incoming = null;
      go(res.ids.length === 1 ? '#/b/' + res.ids[0] + (from === 'edu' ? '/news' : '/order') : '#/');
      toast(X.FROM[from].app + '에서 ' + res.done + '가지를 넣었습니다', '되돌리기', function () { restoreSnap(snap); if (inc.mail && !Family.peekFrom(from, 'bulletin')) Family.sendFrom(from, 'bulletin', inc.pkg); if (App.route.name === 'home') refresh(); });
      return res;
    });
  }

  /* 표지 사진: 긴 쪽 1400px 아래로 줄여 이 기기에만 저장 */
  function setCover(b, file) {
    if (!/^image\//.test(file.type)) { toast('사진 파일을 골라 주세요'); return; }
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      var data = c.toDataURL('image/jpeg', 0.84); URL.revokeObjectURL(url);
      if (!WB.isImage(data)) { toast('이 사진은 쓸 수 없습니다. 다른 사진을 골라 주세요'); return; }
      undoable('표지 사진을 넣었습니다', function () { var id = WB.uid('im'); App.db.images[id] = data; b.coverId = id; touch(b); pruneImages(); });
      refresh();
    };
    im.onerror = function () { URL.revokeObjectURL(url); toast('사진을 읽지 못했습니다. JPG나 PNG 사진을 골라 주세요'); };
    im.src = url;
  }
  function pruneImages() { var used = {}; App.db.bulletins.forEach(function (b) { if (b.coverId) used[b.coverId] = 1; }); Object.keys(App.db.images).forEach(function (k) { if (!used[k]) delete App.db.images[k]; }); }

  /* ---------------------------------------------------------------- 새 주보 */
  function newSheet() { openSheet('새 주보', V.field('날짜 <em>(비워 두면 예배마다 다음 날짜로)</em>', '<input class="input" type="date" id="new-date">') + '<div id="new-choices">' + V.newChoices('') + '</div>'); }
  function addBulletin(b, msg) {
    var same = App.db.bulletins.filter(function (x) { return x.date === b.date && x.name === b.name; })[0];
    function put() { var snap = snapshot(); App.db.bulletins.push(b); App.db.settings.onboarded = true; flush(); closeSheet(); go('#/b/' + b.id + '/info'); toast(msg, '되돌리기', function () { restoreSnap(snap); }); }
    if (!same) { put(); return; }
    confirmSheet('같은 주보가 있습니다', esc(WB.fmtDate(b.date) + ' ' + b.name) + ' 주보가 이미 있습니다. 그래도 하나 더 만들까요?', '하나 더 만들기').then(function (ok) { if (ok) put(); else go('#/b/' + same.id + '/info'); });
  }
  function goto(b, code, itemId) {
    var c = WB.readiness(App.db, b).checks.filter(function (x) { return x.code === code && (x.item || '') === (itemId || ''); })[0]; if (!c) return;
    closeSheet();
    after = function () { if (c.item) { var x = WB.byId(b.items, c.item); if (x) itemSheet(b, x, c.focus); } else if (c.focus) focusOn(c.focus); };
    go(c.route || '#/b/' + b.id + '/' + c.tab);
  }

  /* ---------------------------------------------------------------- 편집 도우미 */
  function touch(b) { b.updatedAt = WB.now().toISOString(); }
  function moveIn(list, id, d) { var i = list.map(function (x) { return x.id; }).indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= list.length) return false; list.splice(j, 0, list.splice(i, 1)[0]); return true; }
  function dropIn(list, id) { var i = list.map(function (x) { return x.id; }).indexOf(id); if (i >= 0) list.splice(i, 1); }
  function refocus(act, sub) { var el = $$('[data-act="' + act + '"]').filter(function (x) { return x.getAttribute('data-sub') === sub; })[0]; if (el && el.disabled) el = el.parentNode.querySelector('.icon-btn:not(:disabled)'); if (el) el.focus(); }
  /* 새 광고·기도 칸에 적고 단추를 안 누른 글도 잃지 않도록 */
  function addDraft(b, id, list, make, max) {
    var el = $('#' + id), v = el ? el.value.trim() : ''; if (!v) return false;
    if (list.length >= max) { toast('더 넣을 수 없습니다. 지난 것을 지워 주세요'); return false; }
    list.push(make({ text: v })); el.value = ''; touch(b); return true;
  }
  function commitDrafts() {
    var r = App.route, b = r.name === 'b' && curB(r.id); if (!b) return;
    var a = addDraft(b, 'ad-new', b.ads, WB.ad, WB.LIMIT.ads), p = addDraft(b, 'pr-new', b.prayers, WB.prayer, WB.LIMIT.prayers);
    if (a || p) save();
  }

  /* ---------------------------------------------------------------- click */
  function onClick(e) {
    var t = e.target; if (!t.closest) return;
    var lv = t.closest('[data-lv]'); if (lv) { WB.Live.act(lv.getAttribute('data-lv'), lv.getAttribute('data-v')); return; }
    if (t.closest('[data-close]')) { closeSheet(); return; }
    var el = t.closest('[data-act]'); if (!el) return;
    act(el.getAttribute('data-act'), { id: el.getAttribute('data-id'), v: el.getAttribute('data-v'), sub: el.getAttribute('data-sub'), line: el.getAttribute('data-line'), date: el.getAttribute('data-date'), code: el.getAttribute('data-code'), item: el.getAttribute('data-item'), pg: el.getAttribute('data-pg'), el: el });
  }
  function act(name, a) {
    var db = App.db, s = db.settings, b = a.id ? curB(a.id) : null, v = a.v, x = b && a.sub ? WB.byId(b.items, a.sub) : null, n;
    switch (name) {
      /* 홈·새 주보 */
      case 'continue': if (b) { var td = WB.readiness(db, b).todo[0]; if (td) goto(b, td.code, td.item); else go('#/b/' + b.id + '/print'); } break;
      case 'goto': if (b) goto(b, a.code, a.item); break;
      case 'check': if (b) openSheet('남은 것', V.checkList(b)); break;
      case 'all-todo': App.ui.allTodo = true; refresh(); break;
      case 'new': newSheet(); break;
      case 'create': { var nb = WB.fromTemplate(db, v, WB.isISO(a.date) ? a.date : WB.defaultDate(db, v)); addBulletin(nb, WB.shortMD(nb.date) + ' 주보를 만들었습니다'); break; }
      case 'copy-last': if (b) { var c = WB.copyForNext(b, WB.isISO(a.date) ? a.date : undefined); addBulletin(c, WB.shortMD(c.date) + ' 주보를 만들었습니다. 찬송 번호와 설교 칸은 비워 두었습니다'); } break;
      case 'dup': if (b) { var d = WB.duplicate(b); addBulletin(d, '복제했습니다'); } break;
      case 'del': if (b) { undoable('주보를 지웠습니다', function () { dropIn(db.bulletins, b.id); pruneImages(); }); go('#/list'); } break;
      case 'install': if (App.installPrompt) { App.installPrompt.prompt(); App.installPrompt.userChoice.then(function () { App.installPrompt = null; refresh(); }); } break;
      case 'load-sample': {
        var snap = snapshot(), smp = WB.Sample.build(), empty = !db.bulletins.length && !s.church;
        smp.bulletins.forEach(function (y) { if (!curB(y.id)) db.bulletins.push(y); });
        if (empty) { var keep = { theme: s.theme, fontScale: s.fontScale, seasonMode: s.seasonMode }; db.settings = Object.assign(smp.settings, keep); }
        db.settings.onboarded = true; flush(); go('#/');
        toast('예시 주보를 넣었습니다', '되돌리기', function () { restoreSnap(snap); });
        break;
      }
      case 'clear-sample': undoable('예시를 지웠습니다', function () {
        db.bulletins = db.bulletins.filter(function (y) { return !y.sample; });
        if (s.church === '예시교회') { var e = WB.emptyDB().settings; ['church', 'motto', 'address', 'phone', 'pastor', 'leader', 'place', 'info', 'services', 'line', 'links'].forEach(function (k) { s[k] = e[k]; }); if (!db.bulletins.length) s.onboarded = false; }
      }); go('#/'); break;
      case 'pick-file': { var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.onchange = function () { if (inp.files[0]) handleFile(inp.files[0]); }; inp.click(); break; }
      case 'backup': doBackup(); break;
      case 'reset': confirmSheet('모든 기록 지우기', '주보 ' + db.bulletins.length + '개와 글 모음, 교회 정보를 모두 지웁니다. 지우기 전에 백업 파일을 받아 두시길 권합니다.', '모두 지우기', true).then(function (ok) {
        if (!ok) return; var sn = snapshot(); App.db = WB.emptyDB(); App.incoming = null; flush(); applyLook(); go('#/'); toast('모두 지웠습니다', '되돌리기', function () { restoreSnap(sn); });
      }); break;

      /* 예배 순서 */
      case 'fill-order': if (b) { undoable('순서를 넣었습니다', function () { b.items = WB.templateItems(v); touch(b); }); refresh(); } break;
      case 'item': if (x) itemSheet(b, x); break;
      case 'item-up': case 'item-down': if (x && moveIn(b.items, x.id, name === 'item-up' ? -1 : 1)) { touch(b); save(); refresh(); refocus(name, a.sub); } break;
      case 'item-add': if (b) openSheet('어떤 순서를 더할까요', V.kindPicker(b, a.sub)); break;
      case 'item-new': if (b) {
        if (b.items.length >= WB.LIMIT.items) { toast('순서는 ' + WB.LIMIT.items + '가지까지 넣을 수 있습니다'); break; }
        var it = WB.item({ kind: v }), at = b.items.length;
        if (x) at = b.items.indexOf(x) + 1; else if (at && b.items[at - 1].kind === 'benediction' && v !== 'benediction') at--;
        b.items.splice(at, 0, it); touch(b); save(); itemSheet(b, it, 'i-title');
      } break;
      case 'item-dup': if (x) { var y = WB.clone(x); y.id = ''; y.lines.forEach(function (l) { l.id = ''; }); y = WB.item(y); b.items.splice(b.items.indexOf(x) + 1, 0, y); touch(b); save(); itemSheet(b, y, 'i-title'); } break;
      case 'item-del': if (x) { undoable('"' + WB.titleOf(x) + '" 순서를 지웠습니다', function () { dropIn(b.items, x.id); touch(b); }); closeSheet(); } break;
      case 'item-stand': if (x) { x.stand = v === '1'; touch(b); save(); repaintItem(b, x); } break;
      case 'line-add': if (x && x.lines.length < WB.LIMIT.lines) { x.lines.push({ id: WB.uid('ln'), who: v, text: '' }); if (!x.text && x.lines.length === 1) x.textOn = true; touch(b); save(); repaintItem(b, x); var ls = $$('#sheet .line-row textarea'); if (ls.length) ls[ls.length - 1].focus(); } break;
      case 'line-del': if (x) { dropIn(x.lines, a.line); touch(b); save(); repaintItem(b, x); } break;
      case 'item-lib': if (x) { App.ui.libQ = ''; App.ui.libCat = ''; openSheet('글 모음에서 고르기', '<div class="search">' + I('search') + '<input class="input" id="lib-q" type="search" data-pick="1" placeholder="글 찾기" aria-label="글 찾기"></div><div id="lib-list" class="stack">' + V.libraryList(true) + '</div>', null, { state: { kind: 'pick', id: b.id, sub: x.id } }); } break;
      case 'lib-pick': { var st = App.ui.sheet, pb = st && curB(st.id), px = pb && WB.byId(pb.items, st.sub), tx = WB.Library.get(db, v); if (!px || !tx) break; px.text = px.text.trim() && px.text.trim() !== tx.text.trim() ? px.text.replace(/\s+$/, '') + '\n\n' + tx.text : tx.text; px.textOn = true; touch(pb); save(); itemSheet(pb, px); break; }

      /* 소식·섬김 */
      case 'ad-add': if (b && addDraft(b, 'ad-new', b.ads, WB.ad, WB.LIMIT.ads)) { b.skip.ads = false; save(); refresh(); focusOn('ad-new'); } else focusOn('ad-new'); break;
      case 'pr-add': if (b && addDraft(b, 'pr-new', b.prayers, WB.prayer, WB.LIMIT.prayers)) { b.skip.prayers = false; save(); refresh(); focusOn('pr-new'); } else focusOn('pr-new'); break;
      case 'ad-up': case 'ad-down': if (b && moveIn(b.ads, a.sub, name === 'ad-up' ? -1 : 1)) { touch(b); save(); refresh(); refocus(name, a.sub); } break;
      case 'ad-del': if (b) { undoable('광고를 지웠습니다', function () { dropIn(b.ads, a.sub); touch(b); }); refresh(); } break;
      case 'pr-del': if (b) { undoable('기도제목을 지웠습니다', function () { dropIn(b.prayers, a.sub); touch(b); }); refresh(); } break;
      case 'skip': if (b) { b.skip[v] = !b.skip[v]; touch(b); save(); refresh(); } break;
      case 'du-add': if (b && b.duties.length < WB.LIMIT.duties) { b.duties.push(WB.duty({})); touch(b); save(); refresh(); n = $$('[data-bind="d.role"]'); if (n.length) n[n.length - 1].focus(); } break;
      case 'du-default': if (b) { b.duties = WB.defaultDuties(); touch(b); save(); refresh(); } break;
      case 'du-del': if (b) { undoable('한 줄을 지웠습니다', function () { dropIn(b.duties, a.sub); touch(b); }); refresh(); } break;
      case 'cover-del': if (b) { undoable('절기 그림으로 바꾸었습니다', function () { b.coverId = ''; touch(b); pruneImages(); }); refresh(); } break;

      /* 미리보기·인쇄 */
      case 'pg': App.ui.pg = v; refresh(); break;
      case 'pv-pg': { var pv = $('.ed-aside .pv'); if (pv) { pv.setAttribute('data-pg', v); $$('.ed-aside .seg button').forEach(function (q) { q.setAttribute('aria-pressed', String(q.getAttribute('data-v') === v)); }); mountPreviews(); } break; }
      case 'fit-auto': if (b) autoFit(b); break;
      case 'fit-step': if (b) { n = Number(a.pg); relayout(b, function (L) { L.step[n] = Math.max(-1, Math.min(3, L.step[n] + Number(v))); }, n + '면 글자 크기를 바꾸었습니다'); } break;
      case 'fit-tighten': if (b) relayout(b, function (L) { L.tight[Number(v)] = true; }, v + '면 줄 사이를 좁혔습니다'); break;
      case 'fit-move': if (b) { n = v.split(':'); relayout(b, function (L) { L.place[n[0]] = Number(n[1]); }, n[1] + '면으로 옮겼습니다'); } break;
      case 'print': if (b) print(b, v); break;
      case 'live': if (b) { if (!WB.Live.open(b)) toast('예배 순서를 먼저 채워 주세요'); } break;

      /* 보내기 */
      case 'chat-share': if (b) shareText(b.name, R.chat(db, b, App.ui.share)); break;
      case 'chat-copy': if (b) copyText(R.chat(db, b, App.ui.share)).then(sayCopied); break;
      case 'save-md': if (b) download(R.markdown(db, b, App.ui.md), R.filename(b.date + ' ' + b.name + ' 주보', 'md'), 'text/markdown;charset=utf-8'); break;
      case 'save-txt': if (b) download('\uFEFF' + R.plain(db, b, App.ui.md), R.filename(b.date + ' ' + b.name + ' 주보', 'txt')); break;
      case 'file-share': if (b) shareFile(WB.Share.standalone(phonePack(b)), R.filename(b.date + ' ' + b.name + ' 휴대폰주보', 'html'), 'text/html'); break;
      case 'link-share': case 'link-copy': if (b) sendLink(b, name === 'link-share'); break;
      case 'link-open': if (b) { flush(); WB.Share.encode(rawPack(b)).then(function (p) { if (p.length > WB.Share.MAX_LINK) { toast('내용이 너무 길어 주소로 열 수 없습니다. 파일로 보내세요'); return; } App.ui.readerFrom = location.hash; go('#/v/' + p); }); } break;
      case 'reader-back': go(App.ui.readerFrom || '#/'); break;

      /* 글 모음 */
      case 'lib-cat': App.ui.libCat = v; refresh(); break;
      case 'lib-copy': { var lt = WB.Library.get(db, v); if (lt) copyText(lt.text).then(function (ok) { toast(ok ? '복사했습니다' : '복사하지 못했습니다'); }); break; }
      case 'lib-edit': libSheet(v ? WB.Library.get(db, v) : null); break;
      case 'lib-del': undoable('글을 지웠습니다', function () { dropIn(db.library, v); }); refresh(); break;

      /* 받기 */
      case 'take-mail': { var w = X.waiting().filter(function (q) { return q.from === v; })[0]; if (w) openIncoming({ norm: w.norm, mail: true, pkg: w.pkg }); break; }
      case 'rcv-apply': applyIncoming(); break;
      case 'rcv-cancel': App.incoming = null; refresh(); break;
      case 'rcv-done': if (App.incoming && App.incoming.mail) Family.clearFrom(App.incoming.norm.from, 'bulletin'); App.incoming = null; go('#/'); break;

      /* 교회 정보·설정 */
      case 'sv-add': if (s.services.length < WB.LIMIT.services) { s.services.push(WB.svcTime({})); save(); refresh(); n = $$('[data-bind="v.name"]'); n[n.length - 1].focus(); } break;
      case 'sv-del': undoable('예배 시간을 지웠습니다', function () { dropIn(s.services, v); }); refresh(); break;
      case 'lk-add': if (s.links.length < WB.LIMIT.links) { s.links.push(WB.link({})); save(); refresh(); n = $$('[data-bind="k.label"]'); n[n.length - 1].focus(); } break;
      case 'lk-del': undoable('주소를 지웠습니다', function () { dropIn(s.links, v); }); refresh(); break;
      case 'theme': s.theme = v; save(); applyLook(); refresh(); break;
      case 'font': s.fontScale = Number(v); save(); applyLook(); refresh(); break;
      case 'season-mode': s.seasonMode = v; save(); applyLook(); refresh(); break;
      case 'print-font': s.printFont = v; save(); refresh(); break;
    }
  }
  function rawPack(b) { return WB.Share.pack(App.db, b, App.ui.share); }
  function phonePack(b) { return WB.Share.clean(rawPack(b)); }
  function sendLink(b, share) {
    WB.Share.encode(rawPack(b)).then(function (p) {
      if (p.length > WB.Share.MAX_LINK) { toast('내용이 너무 길어 주소로 보낼 수 없습니다. 파일로 보내세요'); return; }
      var url = WB.Share.linkFor(location.href, p);
      function out() { if (share) shareText(b.name, WB.fmtDate(b.date) + ' ' + b.name + ' 주보\n' + url); else copyText(url).then(sayCopied); }
      if (url.length <= WB.Share.LONG_LINK) { out(); return; }
      confirmSheet('주소가 깁니다', '함께 읽는 글이나 광고가 많아 주소가 ' + url.length.toLocaleString() + '자입니다. 메신저에 따라 주소가 잘려 열리지 않을 수 있습니다. "파일로 보내기"가 안전합니다.', '그래도 주소로').then(function (ok) { if (ok) out(); });
    }, function () { toast('주소를 만들지 못했습니다. 파일로 보내세요'); });
  }
  function libSheet(t) {
    var mine = t && WB.byId(App.db.library, t.id), cats = WB.Library.CATS.slice(); if (t && cats.indexOf(t.cat) < 0) cats.push(t.cat);
    openSheet(mine ? '글 고치기' : '새 글', V.field('제목', '<input class="input" name="title" id="lib-title" value="' + esc(t ? t.title : '') + '" placeholder="예: 우리 교회 봉헌기도" autocomplete="off">') + V.field('종류', '<select class="select" name="cat">' + cats.map(function (c) { return '<option' + (t && t.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>') +
      V.field('글', '<textarea class="textarea" name="text" rows="9">' + esc(t ? t.text : '') + '</textarea>', '성경, 찬송 가사, 요즘 번역의 신조는 교회가 쓸 권리가 있는지 확인한 뒤에 넣으세요.'), function (f) {
      if (!f.title.trim() || !f.text.trim()) { toast('제목과 글을 모두 적어 주세요'); return false; }
      if (mine) Object.assign(mine, { title: f.title.trim(), cat: f.cat, text: f.text }); else App.db.library.push(WB.libItem({ title: f.title, cat: f.cat, text: f.text }));
      App.ui.libQ = ''; App.ui.libCat = ''; flush(); refresh(); toast('글 모음에 넣었습니다');
    }, { focus: t ? '' : 'lib-title' });
  }

  /* ---------------------------------------------------------------- input binding */
  function applyBind(el) {
    var p = el.getAttribute('data-bind').split('.'), kind = p[0], key = p[1], id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub'), val = el.value, db = App.db, s = db.settings, o = null, b = id ? curB(id) : null;
    if (kind === 's') o = s; else if (kind === 'v') o = WB.byId(s.services, sub); else if (kind === 'k') o = WB.byId(s.links, sub);
    else if (!b) return; else if (kind === 'b') o = b;
    else if (kind === 'i') o = WB.byId(b.items, sub); else if (kind === 'a') o = WB.byId(b.ads, sub); else if (kind === 'p') o = WB.byId(b.prayers, sub); else if (kind === 'd') o = WB.byId(b.duties, sub);
    else if (kind === 'l') { o = WB.byId(b.items, sub); o = o && WB.byId(o.lines, el.getAttribute('data-line')); }
    if (!o || (!(key in o))) return;
    if (key === 'date' && !WB.isISO(val)) return;
    if (key === 'until' && val && !WB.isISO(val)) return;
    if (key === 'start' && !(val = WB.normTime(val, ''))) return;
    if (key === 'target' || key === 'min') val = WB.int(val, 0, 600, 0);
    if (key === 'num') { val = val.replace(/\D/g, '').slice(0, 4); if (val !== el.value) el.value = val; }
    if (key === 'songs') val = WB.parseSongs(val);
    if (kind === 'i' && key === 'kind') { var was = WB.kindOf(o.kind); if (!WB.kindOf(val)) return; if (o.title.trim() === was.label) o.title = WB.kindOf(val).label; }
    if (kind === 'i' && key === 'text') { if (val.trim() && !o.text.trim()) { o.textOn = true; var sw = $('#sheet [data-v="textOn"]'); if (sw) sw.checked = true; } }
    o[key] = val; if (b) touch(b); save(); soft();
  }
  function onInput(e) {
    var el = e.target;
    if (el.id === 'list-q') { App.ui.q = el.value; $('#list-res').innerHTML = V.listResults(); return; }
    if (el.id === 'lib-q') { App.ui.libQ = el.value; $('#lib-list').innerHTML = V.libraryList(!!el.getAttribute('data-pick')); return; }
    if (el.hasAttribute('data-bind') && el.tagName !== 'SELECT' && el.type !== 'date' && el.type !== 'time') applyBind(el);
  }
  function onChange(e) {
    var el = e.target, bind = el.getAttribute('data-bind');
    if (el.id === 'new-date') { $('#new-choices').innerHTML = V.newChoices(WB.isISO(el.value) ? el.value : ''); return; }
    if (bind) {
      applyBind(el);
      if (bind === 'i.kind') { var ib = curB(el.getAttribute('data-id')), ix = ib && WB.byId(ib.items, el.getAttribute('data-sub')); if (ix) repaintItem(ib, ix); }
      return;
    }
    var name = el.getAttribute('data-act-change'); if (!name) return;
    var id = el.getAttribute('data-id'), v = el.getAttribute('data-v'), b = id ? curB(id) : null, x = b && el.getAttribute('data-sub') ? WB.byId(b.items, el.getAttribute('data-sub')) : null;
    switch (name) {
      case 'item-pub': if (x) { x[v] = el.checked; if (v === 'pub' && el.checked) x.pre = false; touch(b); save(); if (v !== 'textOn') repaintItem(b, x); else soft(); } break;
      case 'ad-repeat': if (b) { var ad = WB.byId(b.ads, el.getAttribute('data-sub')); if (ad) { ad.repeat = el.checked; touch(b); save(); } } break;
      case 'cover': if (b && el.files[0]) { var f = el.files[0]; el.value = ''; setCover(b, f); } break;
      case 'open-file': if (el.files[0]) { var g = el.files[0]; el.value = ''; handleFile(g); } break;
      case 'fit-tight': if (b) { b.layout.tight[Number(v)] = el.checked; touch(b); save(); refresh(); } break;
      case 'fit-place': if (b) relayout(b, function (L) { L.place[v] = Number(el.value); }, el.value + '면으로 옮겼습니다'); break;
      case 'share-opt': App.ui.share[v] = el.checked; refresh(); break;
      case 'md-opt': App.ui.md[v] = el.checked; break;
      case 'run-pick': go('#/run/' + el.value); break;
      case 'rcv': if (App.incoming) { if (el.checked) App.incoming.on[v] = 1; else delete App.incoming.on[v]; refresh(); } break;
      case 'rcv-target': if (App.incoming) { App.incoming.targetId = el.value; App.incoming.on = null; refresh(); } break;
    }
  }
  function onSubmit(e) {
    var form = e.target; e.preventDefault();
    if (form.closest('#sheet')) { var fn = sheetSubmit; if (!fn) { closeSheet(); return; } if (fn(formData(form)) !== false && sheetSubmit === fn) closeSheet(); return; }
    if (form.getAttribute('data-form') === 'onboard') {
      var f = formData(form), s = App.db.settings; s.church = f.church.trim(); s.pastor = f.pastor.trim(); s.onboarded = true;
      flush(); WB.Store.persist(); render(true); toast('준비되었습니다. 이번 주 주보부터 만들어 보세요');
    }
  }
  function onKey(e) { if (WB.Live.key(e)) return; if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.closest('#sheet') && !sheetSubmit) { e.preventDefault(); e.target.blur(); } }

  /* ---------------------------------------------------------------- PWA */
  function setupPWA() {
    root.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.installPrompt = e; if (App.route.name === 'home' || App.route.name === 'more') refresh(); });
    root.addEventListener('appinstalled', function () { App.installPrompt = null; toast('홈 화면에 설치했습니다'); });
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      function ask(w) { toast('새 버전이 준비되었습니다', '업데이트', function () { w.postMessage('skipWaiting'); }); }
      if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
      reg.addEventListener('updatefound', function () { var w = reg.installing; w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
    }).catch(function () {});
    var had = !!navigator.serviceWorker.controller, reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (!had) { had = true; return; } if (reloading) return; reloading = true; flush().then(function () { location.reload(); }); });
  }

  /* ---------------------------------------------------------------- boot */
  function bootReader() {
    App.reader = true;
    showReader(false);
    root.addEventListener('hashchange', function () { if (isReader(location.hash)) showReader(false); else location.reload(); });
  }
  function boot() {
    $('#readerStyle').textContent = WB.Reader.CSS;
    WB.Reader.wire(document);
    if (isReader(location.hash)) { bootReader(); return; }
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
    document.addEventListener('submit', onSubmit);
    document.addEventListener('keydown', onKey);
    $('#sheet').addEventListener('click', function (e) { if (e.target === $('#sheet')) closeSheet(); });
    $('#sheet').addEventListener('close', onSheetClosed);
    root.addEventListener('hashchange', function () { commitDrafts(); if (WB.Live.isOpen()) WB.Live.close(); closeSheet(); render(true); });
    var rz = null; root.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(mountPreviews, 150); });
    root.addEventListener('beforeprint', onBeforePrint);
    root.addEventListener('afterprint', onAfterPrint);
    if (root.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyLook);
    root.addEventListener('pagehide', function () { commitDrafts(); if (WB.Store.hasPending()) WB.Store.flush(App.db).catch(function () {}); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && WB.Store.hasPending()) WB.Store.flush(App.db).catch(function () {});
      if (!document.hidden && !$('#sheet').open && (App.route.name === 'home' || (App.route.name === 'receive' && !App.incoming))) refresh(); /* 우편함 확인 */
    });
    WB.Store.on(function (kind) { if (kind === 'error') toast('저장하지 못했습니다. 저장 공간을 확인하고 백업 파일을 받아 두세요.'); });
    WB.Store.load().then(function (res) {
      App.db = res.data; applyLook(); render(true);
      if (res.migrated) { flush(); toast('초안에서 적은 주보 ' + App.db.bulletins.length + '개를 옮겼습니다'); }
      setupPWA();
      setInterval(function () { var was = App.season.label; applyLook(); if (App.season.label !== was && App.route.name === 'home') refresh(); }, 3600000);
    });
  }
  App._test = { act: act, applyBind: applyBind, view: view, parseHash: parseHash, isReader: isReader, takeObject: takeObject, openIncoming: openIncoming, applyIncoming: applyIncoming, applyLook: applyLook, render: render, isBackup: isBackup };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

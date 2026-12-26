/* =========================================================================
   교회 공간·비품 1.0 — app (상태 · 라우터 · 이벤트 · 시트 · 사진 · 인쇄 · 링크 · PWA)
   ========================================================================= */
(function (root) {
  'use strict';
  var SP = root.SP, esc = SP.esc, I = SP.icon, V = SP.Views, R = SP.Reports, X = SP.Exchange, S = SP.Store, F = V.field;
  var VERSION = '1.0.0';

  var App = SP.App = {
    VERSION: VERSION, db: SP.emptyDB(), season: null, seasonFixed: false, installPrompt: null, recv: null, route: { name: 'home', id: '' },
    ui: { day: SP.todayISO(), space: '', whole: false, itab: 'out', iq: '', old: false, ym: SP.todayISO().slice(0, 7), fixAll: false, tk: 's', tp: {}, ts: 'mid', allTodo: false }
  };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  App.storeLabel = function () { var m = S.mode(); return m === 'indexeddb' ? '이 기기' : m === 'localstorage' ? '이 기기 (브라우저 저장소)' : '임시 메모리(창을 닫으면 사라짐)'; };
  function save() { S.save(App.db); }
  function flush() { return S.flush(App.db).catch(function () {}); }
  function snapshot() { return JSON.stringify(App.db); }
  function restoreSnap(s) { App.db = SP.normalize(JSON.parse(s)); flush(); applyLook(); render(); toast('되돌렸습니다'); }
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
    App.season = root.Liturgy.seasonOf(SP.now(), s.seasonMode === 'general' ? 'general' : 'creation'); App.seasonFixed = s.seasonMode === 'fixed';
    /* 앱 색은 css/face.css가 정하고, 절기 색은 작은 표시에만 */
    html.style.setProperty('--lit', App.season.band); html.style.setProperty('--lit-tint', App.season.tint);
    var meta = $('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', dark ? '#0E1A21' : '#9BD8F7');
  }

  /* ---------------------------------------------------------------- router */
  function decode(s) { try { return decodeURIComponent(s); } catch (e) { return ''; } }
  function parseRoute() { var p = (location.hash || '#/').replace(/^#\/?/, '').split('?')[0].split('/'); return { name: p[0] || 'home', id: decode(p[1] || '') }; }
  function go(hash) { if (location.hash === hash) render(true); else location.hash = hash; }
  App.go = go;
  var TABS = [['home', '#/', 'home', '오늘'], ['cal', '#/cal', 'calendar', '예약'], ['items', '#/items', 'box', '비품'], ['cars', '#/cars', 'car', '차량'], ['more', '#/more', 'more', '더보기']];
  var ROUTES = { home: V.home, cal: V.cal, items: V.items, cars: V.cars, spaces: V.spaces, fixes: V.fixesView, tags: V.tagsView, more: V.more, settings: V.settings, data: V.data, help: V.help };
  var ONE = { b: ['books', 'bookView', 'cal'], i: ['items', 'itemView', 'items'], l: ['loans', 'loanView', 'items'], c: ['cars', 'carView', 'cars'], r: ['trips', 'tripView', 'cars'], s: ['spaces', 'spaceView', 'spaces'] };
  function renderTabbar() {
    var n = App.route.name, cur = { home: 'home', cal: 'cal', b: 'cal', items: 'items', i: 'items', l: 'items', cars: 'cars', c: 'cars', r: 'cars', get: 'home' }[n] || 'more';
    $('#tabbar').innerHTML = TABS.map(function (t) { return '<a href="' + t[1] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + I(t[2]) + '<span>' + t[3] + '</span></a>'; }).join('');
  }
  /* 이름표를 이 기기의 기록에서 찾으면 그 화면으로, 아니면 신청서로 */
  function openTag(code) {
    var t = X.readTag(code), db = App.db, L; if (!t) { App.recv = { code: code, error: '이름표를 읽지 못했습니다.' }; return ''; } L = t.kind === 's' ? db.spaces : t.kind === 'i' ? db.items : db.cars;
    if (SP.byId(L, t.id)) return '#/' + t.kind + '/' + t.id; if (!App.recv || App.recv.code !== code) App.recv = { code: code, pack: X.tagAsk(t), kind: t.kind === 's' ? 'space' : t.kind === 'i' ? 'item' : 'car', tag: t }; return '';
  }
  function render(top) {
    App.route = parseRoute(); var r = App.route, db = App.db, html, o, to, full = false, guest = false;
    if (SP.has(ONE, r.name)) { o = SP.byId(db[ONE[r.name][0]], r.id); if (!o) return go('#/' + ONE[r.name][2]); html = V[ONE[r.name][1]](o); }
    else if (r.name === 'door') { o = SP.byId(db.spaces, r.id); if (!o) return go('#/spaces'); html = V.doorScreen({ church: db.settings.church, name: o.name, until: '', rows: X.doorRows(db, o.id, 14) }, o.id); full = true; }
    else if (r.name === 'show') { if (!App.recv || App.recv.code !== r.id) openCode(r.id); full = !!(App.recv && App.recv.door); html = full ? V.doorScreen(App.recv.door, '') : V.getView(); guest = true; }
    else if (r.name === 't') { to = openTag(r.id); if (to) { location.replace(to); return; } html = V.askView(); guest = true; }
    else if (r.name === 'ask') { if (!App.recv || App.recv.code !== r.id) openCode(r.id); html = V.askView(); guest = true; }
    else if (r.name === 'get') { if (!App.recv || App.recv.code !== r.id) openCode(r.id); html = App.recv && App.recv.req ? V.requestView(App.recv.req) : V.getView(); }
    else html = (SP.has(ROUTES, r.name) ? ROUTES[r.name] : V.home)();
    var y = root.scrollY; document.body.classList.toggle('guest', guest && !SP.hasData(db)); document.body.classList.toggle('full', full); $('#app').innerHTML = html; renderTabbar(); var h1 = $('#app h1'); document.title = (r.name === 'home' || !h1 ? '' : h1.textContent + ' · ') + '교회 공간·비품'; root.scrollTo(0, top ? 0 : y); hydrate($('#app')); doorTimer(full); if ($('#clash') && r.name !== 'home') askClash();
  }
  App.render = render;
  /* 문 앞 화면: 1분마다 새로 그리고, 화면이 꺼지지 않게 */
  var beat = null, lock = null;
  function wake() { if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(function (w) { if (beat) lock = w; else w.release(); }, function () {}); }
  function doorTimer(on) { if (on && !beat) { beat = setInterval(function () { if (App.route.name === 'door' || App.route.name === 'show') render(); }, 30000); wake(); } else if (!on && beat) { clearInterval(beat); beat = null; if (lock) { lock.release().catch(function () {}); lock = null; } } }

  /* ---------------------------------------------------------------- sheet */
  var sheetSubmit = null;
  function openSheet(title, body, onSubmit, o) {
    o = o || {}; var d = $('#sheet'); d.oninput = d.onchange = null;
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
  function readFile(f) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(f, 'utf-8'); }); }

  function printHtml(html, land) { if (!html) return; $('#pageStyle').textContent = '@page { size: A4 ' + (land ? 'landscape' : 'portrait') + '; margin: 12mm; }'; $('#printRoot').innerHTML = html; document.body.classList.add('printing'); setTimeout(function () { root.print(); }, 80); }
  root.addEventListener('afterprint', function () { document.body.classList.remove('printing'); $('#printRoot').innerHTML = ''; $('#pageStyle').textContent = ''; });

  /* ---------------------------------------------------------------- 사진 */
  function hydrate(el) { var L = $$('[data-photo]', el).filter(function (i) { return !i.src; }); if (!L.length) return; S.getPhotos(L.map(function (i) { return i.getAttribute('data-photo'); })).then(function (m) { L.forEach(function (i) { var u = m[i.getAttribute('data-photo')]; if (u) i.src = u; else i.alt = '사진 없음'; }); }); }
  function picsOf(id, sub) { var l = SP.byId(App.db.loans, id), f; if (l) return sub ? (SP.byId(l.backs, sub) || {}).pics : l.pics; f = SP.byId(App.db.fixes, id); return f ? f.pics : null; }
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
  function addPhotos(id, sub, then) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true;
    inp.onchange = function () {
      var files = Array.prototype.slice.call(inp.files || [], 0, 8); if (!files.length) return; toast('사진을 저장하는 중…');
      Promise.all(files.map(function (f) { return shrink(f).catch(function () { return null; }); })).then(function (urls) {
        var map = {}; urls.forEach(function (u) { if (u) map[SP.uid('ph')] = u; }); var ids = Object.keys(map); if (!ids.length) { toast('사진을 읽지 못했습니다'); return; }
        return S.putPhotos(map).then(function () { var L = picsOf(id, sub); if (!L) return; ids.forEach(function (p) { if (L.length < 12) L.push({ id: p, at: SP.nowIso() }); }); flush(); render(); toast('사진 ' + ids.length + '장을 넣었습니다'); if (then) then(); }, function () { toast('저장 공간이 모자라 사진을 넣지 못했습니다'); });
      });
    }; inp.click();
  }

  /* ---------------------------------------------------------------- 예약 */
  function fromForm(f, old) { var b = SP.book(Object.assign({}, old ? JSON.parse(JSON.stringify(old)) : {}, { spaceId: f.spaceId, title: f.title, dept: f.dept, who: f.who, phone: f.phone, date: f.date, start: f.start, endDate: f.endDate, end: f.end, people: f.people, setup: f.setup, pre: f.pre, post: f.post, memo: f.memo, plan: V.readPlan(f) })); return b; }
  /* 날짜를 고치면 끝나는 날도 함께 옮김 */
  function linkDates(d, on) { var a = $('[name="date"]', d), z = $('[name="endDate"]', d), was = a && a.value; if (!a || !z) return; a.addEventListener('change', function () { if (SP.isDate(a.value) && SP.isDate(was) && SP.isDate(z.value)) z.value = SP.shiftDays(z.value, SP.dayNo(a.value) - SP.dayNo(was)); was = a.value; if (on) on(); }); }
  var MIN = [0, 10, 20, 30, 60, 90, 120].map(function (n) { return { k: n, label: n ? n + '분' : '없음' }; });
  function bookSheet(b, preset) {
    var db = App.db, o = b || SP.book(Object.assign({ date: SP.todayISO(), start: '10:00', end: '12:00' }, preset || {})), items = db.items.filter(function (i) { return SP.usable(i) || o.plan.some(function (p) { return p.id === i.id; }); }), many = b && b.series && SP.seriesAfter(db, b).length > 1, mn = function (v) { return MIN.some(function (m) { return m.k === v; }) ? MIN : MIN.concat([{ k: v, label: v + '분' }]); };
    var d = openSheet(b ? '예약 고치기' : '예약 넣기', F('공간', V.select('spaceId', SP.sortedSpaces(db).concat(SP.byId(db.spaces, o.spaceId) && SP.byId(db.spaces, o.spaceId).off ? [SP.byId(db.spaces, o.spaceId)] : []).map(function (s) { return { k: s.id, label: s.name + (s.cap ? ' (' + s.cap + '명)' : '') }; }).concat([{ k: '', label: '공간 없이 비품만' }]), o.spaceId)) + F('모임 이름', V.inp('title', o.title, { ph: '예: 구역장 모임', max: 80 })) + V.timeFields(o) + '<div id="clash" class="warn-b" aria-live="polite" hidden></div>' + (b ? '' : V.repeatFields()) + F('부서', V.inp('dept', o.dept, { max: 40, attr: ' list="dl-dept"' })) + deptList(db) + V.planFields(items, o.plan) +
      '<details class="more-f"' + (o.who || o.memo || o.people || o.pre || o.post || o.setup ? ' open' : '') + '><summary>더 적기' + I('down') + '</summary><div class="row2">' + F('신청한 분', V.inp('who', o.who, { max: 40 })) + F('연락처', V.inp('phone', o.phone, { type: 'tel', max: 30 })) + '</div>' + F('자리 배치', V.select('setup', SP.SETUPS.map(function (s) { return { k: s.k, label: s.label + (s.help ? ' · ' + s.help : '') }; }), o.setup)) + '<div class="row2">' + F('준비 시간', V.select('pre', mn(o.pre), o.pre)) + F('정리 시간', V.select('post', mn(o.post), o.post)) + '</div>' + F('인원', V.inp('people', o.people || '', { type: 'number', attr: ' min="0" inputmode="numeric"' })) + F('메모', V.area('memo', o.memo, '', 2)) + '</details>' + (many ? '<div class="field"><span>반복 예약입니다</span>' + V.radios('scope', [{ k: 'one', label: '이번만 고치기' }, { k: 'after', label: '이번부터 뒤로 모두' }], 'one') + '</div>' : ''),
      function (f) {
        if (!f.title.trim() && !f.dept.trim()) { toast('모임 이름이나 부서를 적어 주세요'); return false; } if (!SP.isDate(f.date) || !SP.isTime(f.start) || !SP.isTime(f.end)) { toast('날짜와 시간을 골라 주세요'); return false; } var n = fromForm(f, b); if (!n.spaceId && !n.plan.length) { toast('공간이나 비품을 골라 주세요'); return false; } var L;
        if (!b) { L = SP.spread(n, f.freq, Number(f.count) || 1); return tryAdd(L); } L = f.scope === 'after' ? SP.seriesAfter(db, b) : [b]; var gap = SP.dayNo(n.date) - SP.dayNo(b.date), len = SP.dayNo(n.endDate) - SP.dayNo(n.date);
        var next = L.map(function (x) { var y = JSON.parse(JSON.stringify(x)); Object.assign(y, { spaceId: n.spaceId, title: n.title, dept: n.dept, who: n.who, phone: n.phone, start: n.start, end: n.end, people: n.people, setup: n.setup, pre: n.pre, post: n.post, memo: n.memo, plan: n.plan }); y.date = SP.shiftDays(x.date, gap); y.endDate = SP.shiftDays(y.date, len); return SP.touch(SP.book(y)); });
        var bad = next.filter(function (y) { return SP.live(y) && SP.clashes(db, y, function (z) { return L.indexOf(z) >= 0; }).some(function (c) { return c.hard && !c.buf; }); }), put = function () { withUndo(L.length > 1 ? L.length + '번을 고쳤습니다' : '고쳤습니다', function () { L.forEach(function (x, i) { db.books[db.books.indexOf(x)] = next[i]; }); }); };
        if (bad.length) later(function () { confirmSheet('겹치는 예약이 있습니다', esc(bad.map(SP.whenText).slice(0, 4).join(', ')) + (bad.length > 4 ? ' 밖에 ' + (bad.length - 4) + '번' : '') + '이 다른 예약과 겹칩니다. 그대로 둘까요?', '겹쳐도 저장', put); }); else put();
      }, { ok: b ? '고치기' : '넣기' });
    var check = function () { var f = formData(d), box = $('#clash', d); if (!SP.isDate(f.date) || !SP.isTime(f.start) || !SP.isTime(f.end)) return; var n = fromForm(f, b), L = b ? [n] : SP.spread(n, f.freq, Number(f.count) || 1), h = V.clashHtml(db, L[0]); if (L.length > 1) { var bad = L.filter(function (x) { return SP.clashes(db, x).some(function (c) { return c.hard; }); }); h = '<p class="rp-t">' + esc(SP.repeatText(n.date, f.freq)) + ' ' + L.length + '번, ' + esc(SP.fmtMD(L[L.length - 1].date)) + '까지</p>' + (bad.length ? '<p>' + I('alert', 'sm') + '<span>' + bad.length + '번이 겹칩니다: ' + esc(bad.slice(0, 4).map(function (x) { return SP.fmtMD(x.date); }).join(', ')) + (bad.length > 4 ? ' …' : '') + '</span></p>' : '') + (bad.indexOf(L[0]) < 0 ? h : ''); } box.innerHTML = h; box.hidden = !h; };
    linkDates(d, check); d.oninput = check; d.onchange = check; check();
  }
  function deptList(db) { var seen = {}; db.books.concat(db.loans, db.trips).forEach(function (b) { if (b.dept) seen[b.dept] = 1; }); return '<datalist id="dl-dept">' + Object.keys(seen).slice(0, 60).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'; }
  /* 새 예약: 겹치는 날이 있으면 빼고 넣을지 물어봄 */
  function tryAdd(L) {
    var db = App.db, bad = L.filter(function (x) { return SP.clashes(db, x).some(function (c) { return c.hard && !c.buf; }); }), put = function (M) { App.ui.day = M[0].date; withUndo(M.length > 1 ? M.length + '번을 예약했습니다' : '예약했습니다', function () { M.forEach(function (b) { App.db.books.push(b); }); }); if (App.route.name !== 'home') go('#/cal'); }; if (!bad.length) { put(L); return; }
    App.pend = { all: L, good: L.filter(function (x) { return bad.indexOf(x) < 0; }), put: put };
    later(function () { openSheet('겹치는 예약이 있습니다', '<div class="warn-b">' + (L.length === 1 ? V.clashHtml(db, L[0]) : '<p>' + I('alert', 'sm') + '<span>' + L.length + '번 가운데 ' + bad.length + '번: ' + esc(bad.slice(0, 6).map(function (x) { return SP.fmtMD(x.date); }).join(', ')) + '</span></p>') + '</div><div class="sheet-list">' + (App.pend.good.length ? btn('pend-good', 'check', '겹치는 ' + bad.length + '번은 빼고 ' + App.pend.good.length + '번 예약') : '') + btn('pend-back', 'edit', '시간이나 공간 바꾸기') + btn('pend-all', 'alert', '겹쳐도 그대로 넣기') + '</div>', null); });
  }
  function scopeSheet(b, title, text, ok, fn) { var L = SP.seriesAfter(App.db, b); if (L.length < 2) return confirmSheet(title, text, ok, function () { fn([b]); }, true); openSheet(title, '<p class="confirm-text">' + text + '</p>' + V.radios('scope', [{ k: 'one', label: '이번만' }, { k: 'after', label: '이번부터 ' + L.length + '번 모두' }], 'one'), function (f) { later(function () { fn(f.scope === 'after' ? L : [b]); }); }, { ok: ok, danger: true }); }
  /* 함께 온 반복 신청(같은 묶음의 아직 기다리는 것들) */
  function asksWith(b) { return b.series ? App.db.books.filter(function (x) { return x.series === b.series && x.status === 'ask'; }).sort(SP.byTime) : [b]; }
  function approve(b) {
    var db = App.db, L = asksWith(b), bad = L.filter(function (x) { return SP.clashes(db, x, function (y) { return L.indexOf(y) >= 0; }).some(function (c) { return c.hard && !c.buf; }); }), run = function (skip) { withUndo(function () { return '승인했습니다. 답을 보내 주세요'; }, function () { L.forEach(function (x) { if (skip && bad.indexOf(x) >= 0) { x.status = 'no'; x.why = '이미 다른 모임이 있습니다'; } else { x.status = 'ok'; x.why = ''; } SP.touch(x); }); }); setTimeout(function () { answerSheet(L); }, 250); };
    if (!bad.length) return run(false); if (L.length === 1) return confirmSheet('겹치는 예약이 있습니다', '이미 확정된 예약과 같은 시간입니다. 그래도 승인할까요?', '겹쳐도 승인', function () { run(false); }, true);
    openSheet('겹치는 날이 있습니다', '<p class="confirm-text">' + L.length + '번 가운데 ' + bad.length + '번이 확정된 예약과 겹칩니다: ' + esc(bad.slice(0, 5).map(function (x) { return SP.fmtMD(x.date); }).join(', ')) + '</p>' + V.radios('how', [{ k: 'skip', label: '겹치는 날은 빼고 승인' }, { k: 'all', label: '모두 승인' }], 'skip'), function (f) { later(function () { run(f.how !== 'all'); }); }, { ok: '승인' });
  }
  function rejectSheet(L) { openSheet('돌려보내기', F('까닭 (답에 들어갑니다)', V.inp('why', '', { ph: '예: 그 시간에 결혼식이 있습니다', focus: true })) + '<div class="chips">' + ['이미 다른 모임이 있습니다', '공사 중입니다', '시간을 옮겨 다시 신청해 주세요'].map(function (w) { return '<button class="chip" type="button" data-fill="' + w + '">' + w + '</button>'; }).join('') + '</div>', function (f) { withUndo('돌려보냈습니다. 답을 보내 주세요', function () { L.forEach(function (x) { x.status = 'no'; x.why = SP.line(f.why, 200); SP.touch(x); }); }); setTimeout(function () { answerSheet(L); }, 250); }, { ok: '돌려보내기' }); }
  function answerSheet(L) { App.ans = R.answerText(App.db, L); openSheet('답 보내기', '<p class="memo ans">' + esc(App.ans) + '</p><div class="sheet-list">' + btn('ans-share', 'share', '카톡으로 보내기', '', 'primary') + btn('ans-copy', 'copy', '글만 복사') + '</div>', null); }
  function answerOf(b) { var L = b.series && b.src ? App.db.books.filter(function (x) { return x.series === b.series && x.src === b.src; }).sort(SP.byTime) : [b]; answerSheet(L); }
  function taskSheet(b) { var v = function (w) { return b.tasks.filter(function (t) { return t.when === w; }).map(function (t) { return t.text; }).join('\n'); }, fresh = !b.tasks.length; openSheet('할 일', '<p class="confirm-text">한 줄에 하나씩 적습니다. 세팅지에 그대로 인쇄됩니다.</p>' + F('쓰기 전', V.area('pre', fresh ? SP.TASKS.pre.join('\n') : v('pre'), '', 5)) + F('쓴 뒤', V.area('post', fresh ? SP.TASKS.post.join('\n') : v('post'), '', 5)) + F('맡은 분', V.inp('staff', b.staff, { max: 60 })), function (f) { withUndo('적었습니다', function () { var was = b.tasks, mk = function (w) { return SP.lines(f[w]).map(function (x) { var h = was.filter(function (t) { return t.when === w && t.text === x; })[0]; return h || SP.task({ text: x, when: w }); }); }; b.tasks = mk('pre').concat(mk('post')).slice(0, 40); b.staff = SP.line(f.staff, 60); SP.touch(b); }); }); }

  /* ---------------------------------------------------------------- 공간 · 비품 · 수리 */
  function spaceSheet(s) {
    var db = App.db, o = s || SP.space({}), par = db.spaces.filter(function (x) { return x !== s && !(s && kids(db, s.id)[x.id]); }).map(function (x) { return { k: x.id, label: x.name }; });
    openSheet(s ? '공간 고치기' : '공간 더하기', F('이름', V.inp('name', o.name, { ph: '예: 세미나실', focus: !s, max: 40 })) + '<div class="row2">' + F('건물', V.inp('building', o.building, { ph: '예: 교육관', max: 30 })) + F('층', V.inp('floor', o.floor, { ph: '예: 2층', max: 20 })) + '</div><div class="row2">' + F('몇 명까지', V.inp('cap', o.cap || '', { type: 'number', attr: ' min="0" inputmode="numeric"' })) + F('보통 자리', V.select('setup', SP.SETUPS.map(function (x) { return { k: x.k, label: x.label }; }), o.setup)) + '</div>' + F('갖춘 것', V.inp('amen', o.amen, { ph: '예: 피아노, 화면, 칠판' })) + (par.length ? F('품은 공간 (칸막이로 나뉜 방일 때)', V.select('parentId', [{ k: '', label: '없음' }].concat(par), o.parentId)) : '') + F('메모', V.area('note', o.note, '예: 열쇠는 사무실에 있습니다', 2)) + (s ? V.toggle('off', '이제 쓰지 않음', '목록과 신청서에서 빠집니다. 지난 기록은 남습니다', o.off) : ''), function (f) {
      if (!f.name.trim()) { toast('이름을 적어 주세요'); return false; } var n = SP.space(Object.assign({}, o, f, { id: o.id })); SP.touch(n); withUndo(s ? '고쳤습니다' : '더했습니다', function () { if (s) db.spaces[db.spaces.indexOf(s)] = n; else db.spaces.push(n); });
    }, { extra: s && !db.books.some(function (b) { return b.spaceId === s.id; }) ? btn('space-del', 'trash', '지우기', did(s.id), 'danger ghost') : '' });
  }
  function kids(db, id) { var out = {}, go2 = function (p) { db.spaces.forEach(function (x) { if (x.parentId === p && !out[x.id]) { out[x.id] = 1; go2(x.id); } }); }; go2(id); return out; }
  function itemSheet(i) {
    var db = App.db, o = i || SP.item({}); openSheet(i ? '비품 고치기' : '비품 더하기', F('이름', V.inp('name', o.name, { ph: '예: 무선 마이크', focus: !i, max: 60 })) + '<div class="row2">' + F('모두 몇 개', V.inp('total', o.total, { type: 'number', attr: ' min="0" inputmode="numeric"' })) + F('갈래', V.select('cat', SP.CATS.map(function (c) { return { k: c, label: c }; }), i ? o.cat : '음향')) + '</div>' + F('두는 곳', V.inp('loc', o.loc, { ph: '예: 방송실 선반', max: 60 })) + (i ? F('상태', V.select('status', SP.ITEM_ST, o.status)) : '') + F('메모', V.area('note', o.note, '', 2)), function (f) {
      if (!f.name.trim()) { toast('이름을 적어 주세요'); return false; } var n = SP.touch(SP.item(Object.assign({}, o, f, { id: o.id }))); withUndo(i ? '고쳤습니다' : '더했습니다', function () { if (i) db.items[db.items.indexOf(i)] = n; else { db.items.push(n); App.ui.itab = 'all'; } });
    }, { extra: i && !db.loans.some(function (l) { return l.itemId === i.id; }) ? btn('item-del', 'trash', '지우기', did(i.id), 'danger ghost') : '' });
  }
  function lendSheet(i) {
    var db = App.db, n = SP.inNow(db, i), t = SP.todayISO(), a = SP.nowAbs(); var fut = SP.freeAt(db, i.id, a, a + 1440 * 7); openSheet(esc(i.name) + ' 빌려주기', '<p class="confirm-text">지금 ' + n + '개 있습니다.' + (fut.free < n ? ' 이번 주 다른 모임에서 쓰기로 한 것을 빼면 <b>' + Math.max(0, fut.free) + '개</b>입니다.' : '') + '</p><div class="row2">' + F('몇 개', V.inp('qty', 1, { type: 'number', attr: ' min="1" max="' + n + '" inputmode="numeric"' })) + F('돌려받을 날', V.inp('due', SP.shiftDays(t, 1), { type: 'date' })) + '</div>' + F('빌리는 부서', V.inp('dept', '', { max: 40, attr: ' list="dl-dept"' })) + deptList(db) + '<div class="row2">' + F('빌리는 분', V.inp('who', '', { max: 40 })) + F('연락처', V.inp('phone', '', { type: 'tel', max: 30 })) + '</div>' + F('메모', V.inp('memo', '', {})), function (f) {
      var q = Number(f.qty); if (!(q >= 1)) { toast('몇 개인지 적어 주세요'); return false; } if (q > n) { toast('지금 있는 것은 ' + n + '개입니다'); return false; } if (!f.dept.trim() && !f.who.trim()) { toast('빌리는 부서나 분을 적어 주세요'); return false; } if (f.due < t) { toast('돌려받을 날을 오늘이나 그 뒤로 골라 주세요'); return false; }
      var l; withUndo('빌려주었습니다. 나갈 때 사진을 찍어 두면 좋습니다', function () { l = SP.lend(db, Object.assign({}, f, { itemId: i.id, outAt: SP.nowIso() })); }); go('#/l/' + l.id);
    }, { ok: '빌려주기' });
  }
  function backSheet(l) {
    var db = App.db, i = SP.byId(db.items, l.itemId), q = SP.outQty(l); openSheet(esc(i.name) + ' 돌려받기', F('몇 개 (나가 있는 것 ' + q + '개)', V.inp('qty', q, { type: 'number', attr: ' min="1" max="' + q + '" inputmode="numeric"' })) + '<div class="field"><span>상태</span>' + V.radios('cond', SP.CONDS, 'ok') + '</div>' + F('메모', V.inp('memo', '', { ph: '예: 받침대 나사 하나 빠짐' })) + '<p class="hint">"고장·파손"이면 수리 목록에 올라가고, "없어짐"이면 보유 수가 줄어듭니다.</p>', function (f) { if (!(Number(f.qty) >= 1)) { toast('몇 개인지 적어 주세요'); return false; } var r; withUndo(function () { return r.qty + '개를 돌려받았습니다' + (r.fix ? '. 수리 목록에 올렸습니다' : ''); }, function () { r = SP.giveBack(db, l, f); }); go('#/l/' + l.id); }, { ok: '돌려받기' });
  }
  function fixSheet(f, kind, target) {
    var db = App.db, o = f || SP.fix({ kind: kind, target: target }), L = [{ k: 'etc:', label: '그 밖' }].concat(SP.sortedSpaces(db, true).map(function (s) { return { k: 'space:' + s.id, label: s.name }; }), db.items.map(function (i) { return { k: 'item:' + i.id, label: i.name }; }), db.cars.map(function (c) { return { k: 'car:' + c.id, label: c.name }; }));
    var d = openSheet(f ? '수리' : '수리 요청', F('무엇이 고장 났나요', V.inp('title', o.title, { ph: '예: 온풍기가 안 켜짐', focus: !f, max: 100 })) + F('어디', V.select('at', L, o.kind + ':' + o.target)) + '<div class="field"><span>얼마나 급한가요</span>' + V.radios('level', SP.LEVELS, o.level) + '</div>' + (f ? '<div class="field"><span>지금</span>' + V.radios('status', SP.FIX_ST, o.status) + '</div>' : '') + '<div class="row2">' + F('맡은 분', V.inp('who', o.who, { max: 40 })) + F('비용(원)', V.inp('cost', o.cost ? SP.comma(o.cost) : '', { mode: 'numeric', max: 14 })) + '</div>' + F('메모', V.area('memo', o.memo, '', 2)) + (f ? V.shots(f.id, '', f.pics, '사진') : ''), function (v) {
      if (!v.title.trim()) { toast('무엇이 고장 났는지 적어 주세요'); return false; } var a = v.at.split(':'); withUndo(f ? '고쳤습니다' : '수리 목록에 올렸습니다', function () { var n = f || o; n.title = SP.line(v.title, 100); n.kind = a[0]; n.target = a[1] || ''; n.level = v.level; n.who = SP.line(v.who, 40); n.cost = SP.int(String(v.cost).replace(/\D/g, ''), 0, 999999999, 0); n.memo = SP.memo(v.memo, 1500).trim(); if (!f) { db.fixes.push(n); if (n.kind === 'item') { var it = SP.byId(db.items, n.target); if (it && it.status === 'ok') it.status = 'check'; } } if (f && v.status !== f.status) SP.setFix(db, f, v.status); SP.touch(n); });
    }, { ok: f ? '저장' : '올리기', extra: f ? btn('fix-del', 'trash', '지우기', did(f.id), 'danger ghost') : '' }); hydrate(d);
  }

  /* ---------------------------------------------------------------- 차량 */
  function carSheet(c) { var db = App.db, o = c || SP.car({}); openSheet(c ? '차량 고치기' : '차량 더하기', F('이름', V.inp('name', o.name, { ph: '예: 승합차', focus: !c, max: 40 })) + '<div class="row2">' + F('차량 번호', V.inp('plate', o.plate, { max: 20 })) + F('몇 인승', V.inp('seats', o.seats || '', { type: 'number', attr: ' min="0" inputmode="numeric"' })) + '</div>' + F('지금 거리 (km)', V.inp('km', o.km || '', { type: 'number', attr: ' min="0" inputmode="numeric"' })) + F('메모', V.area('note', o.note, '예: 열쇠는 사무실, 정기검사 5월', 2)) + (c ? V.toggle('off', '이제 쓰지 않음', '', o.off) : ''), function (f) { if (!f.name.trim()) { toast('이름을 적어 주세요'); return false; } var n = SP.touch(SP.car(Object.assign({}, o, f, { id: o.id }))); withUndo(c ? '고쳤습니다' : '더했습니다', function () { if (c) db.cars[db.cars.indexOf(c)] = n; else db.cars.push(n); }); }, { extra: c && !db.trips.some(function (t) { return t.carId === c.id; }) ? btn('car-del', 'trash', '지우기', did(c.id), 'danger ghost') : '' }); }
  function tripSheet(t, carId) {
    var db = App.db, o = t || SP.trip({ carId: carId || (db.cars.filter(function (c) { return !c.off; })[0] || {}).id, date: SP.todayISO(), start: '09:00', end: '11:00' }), mk = function (f) { return SP.trip(Object.assign({}, JSON.parse(JSON.stringify(o)), f, { id: o.id })); };
    var d = openSheet(t ? '운행 고치기' : '운행 넣기', F('차량', V.select('carId', db.cars.filter(function (c) { return !c.off || c.id === o.carId; }).map(function (c) { return { k: c.id, label: c.name + (c.seats ? ' (' + c.seats + '인승)' : '') }; }), o.carId)) + F('무슨 일로', V.inp('title', o.title, { ph: '예: 어르신 모셔 오기', max: 80 })) + V.timeFields(o) + '<div id="clash" class="warn-b" aria-live="polite" hidden></div><div class="row2">' + F('운전하실 분', V.inp('driver', o.driver, { max: 40, attr: ' list="dl-drv"' })) + F('인원', V.inp('people', o.people || '', { type: 'number', attr: ' min="0" inputmode="numeric"' })) + '</div><datalist id="dl-drv">' + Object.keys(db.trips.reduce(function (m, x) { if (x.driver) m[x.driver] = 1; return m; }, {})).slice(0, 40).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist><div class="row2">' + F('가는 곳', V.inp('place', o.place, { max: 60 })) + F('부서', V.inp('dept', o.dept, { max: 40, attr: ' list="dl-dept"' })) + '</div>' + deptList(db) + '<div class="row2">' + F('신청한 분', V.inp('who', o.who, { max: 40 })) + F('연락처', V.inp('phone', o.phone, { type: 'tel', max: 30 })) + '</div>' + F('메모', V.area('memo', o.memo, '', 2)), function (f) {
      if (!f.title.trim() && !f.dept.trim()) { toast('무슨 일로 쓰는지 적어 주세요'); return false; } if (!SP.isDate(f.date) || !SP.isTime(f.start) || !SP.isTime(f.end)) { toast('날짜와 시간을 골라 주세요'); return false; } var n = SP.touch(mk(f)), put = function () { withUndo(t ? '고쳤습니다' : '운행을 넣었습니다', function () { if (t) db.trips[db.trips.indexOf(t)] = n; else db.trips.push(n); }); };
      if (SP.live(n) && SP.tripClash(db, n).some(function (c) { return c.hard; })) later(function () { confirmSheet('겹치는 운행이 있습니다', '같은 시간에 이 차나 운전하실 분이 이미 정해져 있습니다. 그대로 둘까요?', '겹쳐도 저장', put); }); else put();
    }, { ok: t ? '고치기' : '넣기' });
    var check = function () { var f = formData(d), b = $('#clash', d), h; if (!SP.isDate(f.date) || !SP.isTime(f.start) || !SP.isTime(f.end)) return; h = V.tripWarn(db, mk(f)); b.innerHTML = h; b.hidden = !h; }; linkDates(d, check); d.oninput = check; d.onchange = check; check();
  }
  function kmFields(o, last) { return '<div class="row2">' + F('출발할 때 (km)', V.inp('kmOut', o.kmOut || last || '', { type: 'number', attr: ' min="0" inputmode="numeric"' })) + F('도착했을 때 (km)', V.inp('kmIn', o.kmIn || '', { type: 'number', attr: ' min="0" inputmode="numeric"' })) + '</div>' + F('주유한 돈 (했으면)', V.inp('fuel', o.fuel ? SP.comma(o.fuel) : '', { mode: 'numeric', max: 12 })); }
  function badKm(f) { if (!(Number(f.kmIn) > 0)) { toast('도착했을 때 거리를 적어 주세요'); return true; } if (Number(f.kmOut) > 0 && Number(f.kmIn) < Number(f.kmOut)) { toast('도착 거리가 출발 거리보다 작습니다'); return true; } return false; }
  function kmSheet(t) { openSheet('거리·주유 적기', kmFields(t, SP.carKm(App.db, t.carId)) + F('운전하신 분', V.inp('driver', t.driver, { max: 40 })) + F('메모', V.area('memo', t.memo, '예: 앞바퀴 바람이 조금 빠져 있음', 2)), function (f) { if (badKm(f)) return false; withUndo('적었습니다', function () { SP.closeTrip(App.db, t, f); }); }); }
  /* 운전하신 분이 이름표를 비춰 자기 휴대폰에서 적어 보냄 */
  function logSheet(tag) { var a = App.db.settings.asker; openSheet(esc(tag.name) + ' 운행 기록', kmFields({}) + F('운전하신 분', V.inp('driver', a.who, { max: 40 })) + F('무슨 일로', V.inp('title', '', { max: 80 })) + F('가신 곳', V.inp('place', '', { max: 60 })) + F('차에 이상이 있었나요', V.inp('memo', '', { ph: '없으면 비워 두세요' })), function (f) { if (badKm(f)) return false; a.who = SP.line(f.driver, 40); save(); var n = SP.fromAbs(SP.nowAbs()); shareLink(X.tripPack(Object.assign({}, f, { car: tag.id, carName: tag.name, date: n.date, start: SP.fromAbs(SP.nowAbs() - 60).date === n.date ? SP.fromAbs(SP.nowAbs() - 60).time : '00:00', end: n.time, fuel: SP.int(String(f.fuel).replace(/\D/g, ''), 0, 99999999, 0), dept: a.dept })), '차량 운행 기록', tag.name + ' ' + SP.fmtMD(n.date) + ' ' + (f.driver || ''), 'get/'); }, { ok: '보내기' }); }

  /* ---------------------------------------------------------------- 링크 */
  function shareLink(pack, title, line, path) {
    if (location.protocol === 'file:') { toast('파일로 연 앱에서는 링크를 만들 수 없습니다. 인터넷 주소에서 열어 주세요'); return Promise.resolve(false); }
    return X.encode(pack).then(function (c) { var t = '[' + title + '] ' + line + '\n' + X.linkFor(location.href, path + c); return shareText(title, t).then(function (ok) { return { ok: ok, text: t }; }); });
  }
  function openCode(code) {
    App.recv = { code: code, error: '', pack: null };
    X.decode(code).then(function (o) {
      var p; if (App.route.name !== 'home' && App.recv.code !== code) return; if ((p = X.readAsk(o))) { App.recv.pack = p; App.recv.kind = p.spaces.length ? 'space' : p.items.length ? 'item' : 'car'; } else if ((p = X.readDoor(o))) App.recv.door = p; else if ((p = X.readRequest(o))) App.recv.req = p; else if ((p = X.readTrip(o))) App.recv.trip = p; else App.recv.error = '교회 공간·비품에서 보낸 링크가 아닙니다.';
      /* 링크 종류에 맞는 화면으로 */
      var want = App.recv.pack ? 'ask' : App.recv.door ? 'show' : App.recv.error ? '' : 'get'; if (want && App.route.name !== want) { location.replace('#/' + want + '/' + code); return; } render(); if (App.recv.trip) tripRecv(App.recv.trip);
    }, function (e) { App.recv.error = e.message; render(); });
  }
  function tripRecv(p) { var t = p.rec; if (!App.db.cars.length) { App.recv.error = '이 기기에는 차량 기록이 없습니다. 차량을 관리하는 기기에서 열어 주세요.'; render(); return; } openSheet('운행 기록이 왔습니다', V.kv([['차량', esc(p.carName)], ['날짜', esc(SP.fmtMD(t.date))], ['운전', esc(t.driver)], ['거리', (t.kmOut ? SP.comma(t.kmOut) + ' → ' : '') + SP.comma(t.kmIn) + ' km'], ['주유', t.fuel ? SP.comma(t.fuel) + '원' : ''], ['용건', esc(t.title)], ['메모', esc(t.memo)]]), function () { var r; withUndo(function () { return r.k === 'nocar' ? '차량을 찾지 못했습니다' : r.k === 'filled' ? '예약한 운행에 거리를 채웠습니다' : '운행 기록에 넣었습니다'; }, function () { r = X.takeTrip(App.db, p); }); App.recv = null; location.replace(r.trip ? '#/r/' + r.trip.id : '#/cars'); }, { ok: '운행 기록에 넣기' }); }
  function pasteLink() { openSheet('받은 링크 열기', '<p class="confirm-text">카톡에서 받은 글을 통째로 붙여 넣으세요.</p>' + V.area('t', '', '받은 글을 여기에 붙여 넣으세요', 4, ' autofocus'), function (f) { var m = String(f.t).match(/#\/(get|ask|show)\/([bz][A-Za-z0-9_-]+)/); if (!m) { toast('신청 링크를 찾지 못했습니다'); return false; } App.recv = null; later(function () { go('#/' + m[1] + '/' + m[2]); }); }, { ok: '열기' }); }
  function askLink() { var db = App.db; if (!SP.sortedSpaces(db).length && !db.items.length && !db.cars.length) { toast('공간이나 비품을 먼저 더해 주세요'); return; } shareLink(X.askPack(db), (db.settings.church ? db.settings.church + ' ' : '') + '공간·비품·차량 신청', '아래를 눌러 적어 주세요. 앱을 깔지 않아도 열립니다.', 'ask/'); }
  /* 신청서에서: 찬 시간이면 알려 줌 */
  function askClash() { var f = $('[data-form="ask"]'), box = $('#clash'), r = App.recv; if (!f || !r || !r.pack) return; if (f.setAttribute && !f._on) { f._on = 1; linkDates(f, askClash); } var v = formData(f), p = r.pack, h = ''; if (r.kind === 'space' && SP.isDate(v.date) && SP.isTime(v.start) && SP.isTime(v.end)) { var b = SP.book(v), g = SP.range(b), L = X.busyAt(p, v.target, g[0], g[1]); if (L.length) h = '<p>' + I('alert', 'sm') + '<span>이미 찬 시간입니다: ' + esc(L.slice(0, 3).map(function (x) { return SP.fromAbs(x.a).time + '~' + SP.fromAbs(x.z).time; }).join(', ')) + '. 다른 시간이나 장소를 골라 주세요.</span></p>'; } box.innerHTML = h; box.hidden = !h; }
  function sendAsk(f) {
    var r = App.recv, p = r.pack, k = r.kind, a = App.db.settings.asker; if (!f.title.trim()) { toast(k === 'car' ? '무슨 일로 쓰는지 적어 주세요' : '무슨 모임인지 적어 주세요'); return; } if (!SP.isDate(f.date) || !SP.isTime(f.start) || !SP.isTime(f.end)) { toast('날짜와 시간을 골라 주세요'); return; } if (f.date < SP.todayISO()) { toast('지난 날짜입니다'); return; } if (!f.dept.trim() && !f.who.trim()) { toast('부서나 이름을 적어 주세요'); return; } var plan = V.readPlan(f); if (k === 'item' && !plan.length) { toast('빌릴 비품의 수를 적어 주세요'); return; }
    var L = k === 'car' ? p.cars : p.spaces, t = SP.byId(L, f.target) || (k === 'item' ? null : L[0]), b = SP.book(f), q = X.request(Object.assign({}, f, { kind: k === 'car' ? 'car' : 'space', target: t ? t.id : '', targetName: t ? t.name : '', endDate: b.endDate, plan: k === 'car' ? [] : plan, freq: f.freq || '', count: Number(f.count) || 1 }));
    a.who = SP.line(f.who, 40); a.dept = SP.line(f.dept, 40); a.phone = SP.line(f.phone, 30); App.db.mine = App.db.mine.concat([SP.mine({ ref: q.ref, title: f.title, when: SP.whenText(b), place: t ? t.name : '비품' })]).slice(-20); flush();
    var line = [t ? t.name : '비품', SP.whenText(b), f.title, f.dept || f.who].filter(Boolean).join(' / ') + (f.freq ? ' / ' + SP.repeatText(b.date, f.freq) + ' ' + (Number(f.count) || 1) + '번' : ''); shareLink(q, k === 'car' ? '차량 신청' : k === 'item' ? '비품 신청' : '공간 신청', line, 'get/').then(function (z) { if (!z) return; r.sent = z; render(true); });
  }
  function bulletinSheet() {
    var db = App.db, t = SP.todayISO(), W = SP.weekOf(t), sun = SP.parseISO(t).getDay() === 0 ? t : SP.shiftDays(W[0], 7), end = SP.shiftDays(sun, 6), L = db.books.filter(function (b) { return b.status === 'ok' && b.spaceId && b.date >= sun && b.date <= end; }).sort(SP.byTime); if (!L.length) { toast(SP.fmtMD(sun) + '부터 한 주 동안 확정된 모임이 없습니다'); return; }
    openSheet('주보로 모임 장소 보내기', '<p class="confirm-text">' + esc(SP.fmtMD(sun)) + ' 주보에 실을 한 주 모임입니다. 모임 이름·시간·장소만 갑니다.</p><div class="goods">' + L.map(function (b) { return '<label class="tk"><input type="checkbox" name="ids" data-multi value="' + esc(b.id) + '"' + (b.notice && !/예배$|기도회$/.test(b.title) ? ' checked' : '') + '><span>' + esc(SP.fmtMD(b.date) + ' ' + b.start + ' ' + R.what(b) + ' / ' + SP.spaceName(db, b.spaceId)) + '</span></label>'; }).join('') + '</div>', function (f) {
      var ids = f.ids || []; if (!ids.length) { toast('실을 모임을 골라 주세요'); return false; } L.forEach(function (b) { b.notice = ids.indexOf(b.id) >= 0; }); flush(); var p = X.placesPack(db, L.filter(function (b) { return b.notice; }), sun, end);
      if (root.Family && Family.here() && Family.sendFrom('space', 'bulletin', p)) toast('주보 만들기에 넣어 두었습니다', '주보 열기', function () { location.href = '../bulletin/'; }); else shareFile(JSON.stringify(p), '모임장소-' + sun + '.places.json', 'application/json');
    }, { ok: '보내기' });
  }

  /* ---------------------------------------------------------------- 파일 */
  function counts(db) { return '공간 ' + db.spaces.length + ', 예약 ' + db.books.length + ', 비품 ' + db.items.length + ', 대여 ' + db.loans.length; }
  function replaceWith(next, msg, photos) {
    var run = function () { var snap = snapshot(); S.putPhotos(photos || {}).then(function () { next.settings.onboarded = true; App.db = next; flush(); applyLook(); go('#/'); toast(msg, '되돌리기', function () { restoreSnap(snap); }); }, function () { toast('저장 공간이 모자라 사진을 넣지 못했습니다. 기록은 그대로입니다'); }); };
    if (!SP.hasData(App.db)) return run(); confirmSheet('파일 내용으로 바꾸기', '지금 기록: ' + counts(App.db) + '<br>파일: ' + counts(next) + '<br><br>지금 기록을 파일 내용으로 바꿉니다. 바로 뒤에는 되돌릴 수 있습니다.', '바꾸기', run, true);
  }
  function eduSheet(p, mail) { var db = App.db; openSheet('교육부서 행사 장소 신청', '<ul class="list panel">' + p.asks.map(function (a) { var m = X.matchSpace(db, a.place); return '<li class="item flat"><span class="main"><span class="title">' + esc(a.title || a.dept) + '</span><span class="meta wrap">' + esc(SP.fmtMD(a.date) + (a.start ? ' ' + a.start : '') + ' · ' + (a.place || '장소 안 적음')) + (m ? '' : ' <b class="due-text">맞는 공간 없음</b>') + '</span></span></li>'; }).join('') + '</ul><p class="hint">신청으로 들어갑니다. 맞는 공간이 없는 것은 들어간 뒤에 골라 주세요.</p>', function () { var r; withUndo(function () { return r.added + '건을 신청함에 넣었습니다' + (r.same ? ' (이미 있던 ' + r.same + '건)' : ''); }, function () { r = X.takeBooking(db, p); }); if (mail && root.Family) Family.clearFrom('edu', 'space'); go('#/'); }, { ok: '신청함에 넣기' }); }
  function openObj(o) {
    var p; if ((p = X.readBooking(o))) return eduSheet(p); if ((p = X.readRequest(o))) { App.recv = { code: 'file', req: p }; go('#/get/file'); return; } if ((p = X.readTrip(o))) return tripRecv(p);
    var b = R.readBackup(o); if (b) return replaceWith(b.db, '복원했습니다' + (b.lost ? ' (사진 ' + b.lost + '장은 파일에 없었습니다)' : ''), b.photos); var dr = SP.Draft.convert(o); if (dr) { if (dr.allSample) { toast('손대지 않은 예시만 있어 옮길 것이 없습니다'); return; } return replaceWith(dr.db, '초안 기록을 옮겼습니다: ' + counts(dr.db)); } toast('이 앱에서 여는 파일이 아닙니다');
  }
  function openFile(file) { readFile(file).then(function (t) { var o; try { o = JSON.parse(t.replace(/^\uFEFF/, '')); } catch (e) { toast('파일을 읽지 못했습니다'); return; } openObj(o); }, function () { toast('파일을 읽지 못했습니다'); }); }
  function loadSample() { var run = function () { var snap = snapshot(), s = App.db.settings; App.db = SP.Sample.build(); ['theme', 'fontScale', 'seasonMode'].forEach(function (k) { App.db.settings[k] = s[k]; }); flush(); applyLook(); go('#/'); toast('예시를 불러왔습니다 (모두 가상)', '되돌리기', function () { restoreSnap(snap); }); }; if (SP.hasData(App.db)) confirmSheet('예시 기록', '지금 기록을 가상의 예시로 바꿉니다. 바로 뒤에는 되돌릴 수 있습니다.', '예시 불러오기', run, true); else run(); }

  /* ---------------------------------------------------------------- 인쇄 */
  function tagOf(kind, x) { return { kind: kind, name: x.name, sub: kind === 's' ? '쓰고 싶으시면 비춰 주세요' : kind === 'i' ? (x.loc ? '제자리: ' + x.loc : '빌릴 때·돌려줄 때 비춰 주세요') : '운행 신청 · 거리 적기', svg: SP.QR.svg(X.linkFor(location.href, 't/' + X.tagCode(kind, x, App.db.settings.church))) }; }
  function noQR() { if (location.protocol !== 'file:') return false; toast('QR은 인터넷 주소에서 연 앱에서만 만들 수 있습니다'); return true; }
  function doPrint(v, id) {
    var db = App.db, u = App.ui, L; if (v === 'week') return printHtml(R.weekHtml(db, u.day), true); if (v === 'setup') return printHtml(R.setupHtml(db, SP.byId(db.books, id))); if (v === 'loans') return printHtml(R.loansHtml(db)); if (v === 'fixes') return printHtml(R.fixesHtml(db)); if (v === 'car') return printHtml(R.carHtml(db, SP.byId(db.cars, id), u.ym), true);
    if (v === 'tags') { if (noQR()) return; L = (u.tk === 's' ? SP.sortedSpaces(db) : u.tk === 'c' ? db.cars.filter(function (c) { return !c.off; }) : db.items.filter(function (i) { return i.status !== 'retire'; })).filter(function (x) { return u.tp[x.id] !== false; }); if (!L.length) { toast('인쇄할 것을 골라 주세요'); return; } printHtml(R.tagsHtml(db, L.map(function (x) { return tagOf(u.tk, x); }), u.ts)); }
  }
  function doorPrintSheet(s) { openSheet('문 앞 안내 인쇄', V.radios('mode', [{ k: 'day', label: '하루' }, { k: 'week', label: '한 주' }], 'week') + F('날짜', V.inp('date', SP.todayISO(), { type: 'date' })) + V.toggle('qr', 'QR 신청서 넣기', '비추면 이 방의 신청서가 열립니다', location.protocol !== 'file:') + '<p class="hint">모임 이름과 부서만 나옵니다. 신청한 분과 연락처는 나오지 않습니다.</p>', function (f) { if (!SP.isDate(f.date)) { toast('날짜를 골라 주세요'); return false; } later(function () { printHtml(R.doorHtml(App.db, s, f.date, f.mode, f.qr && location.protocol !== 'file:' ? tagOf('s', s).svg : '')); }); }, { ok: '인쇄' }); }
  function tagSheet(kind, x) { if (noQR()) return; var t = tagOf(kind, x); App.ui.tk = kind; openSheet('QR 이름표', '<div class="qr-one">' + t.svg + '<b>' + esc(x.name) + '</b><p class="hint">휴대폰 카메라로 비춰 보세요.</p></div>' + F('크기', V.select('ts', [{ k: 'big', label: '크게' }, { k: 'mid', label: '보통' }, { k: 'small', label: '작게' }], 'big')), function (f) { later(function () { printHtml(R.tagsHtml(App.db, [t], f.ts)); }); }, { ok: '한 장 인쇄' }); }

  /* ---------------------------------------------------------------- click */
  function find(id) { var db = App.db; return SP.byId(db.books, id) || SP.byId(db.items, id) || SP.byId(db.loans, id) || SP.byId(db.cars, id) || SP.byId(db.trips, id) || SP.byId(db.spaces, id) || SP.byId(db.fixes, id); }
  function drop(k, x, to) { withUndo('지웠습니다', function () { App.db[k] = App.db[k].filter(function (y) { return y !== x; }); if (to) go(to); }); }
  function onClick(e) {
    var fl = e.target.closest('[data-fill]'); if (fl) { $('#sheet [name="why"]').value = fl.getAttribute('data-fill'); return; }
    var sa = e.target.closest('[data-sheet-act]'); if (sa) return onSheetAct(sa); if (e.target.closest('[data-close]')) { closeSheet(); return; }
    var el = e.target.closest('[data-act]'); if (!el || el.disabled) return; var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub'), v = el.getAttribute('data-v'), db = App.db, s = db.settings, u = App.ui, x = id ? find(id) : null, y; if (id && !x) return;
    switch (act) {
      case 'all-todo': u.allTodo = true; render(); break; case 'ask-link': askLink(); break; case 'paste-link': pasteLink(); break; case 'take-edu': y = X.waiting(); if (y) eduSheet(y, true); break;
      /* 예약 */
      case 'book-new': if (!db.spaces.length && !db.items.length) { spaceSheet(null); break; } bookSheet(null, x ? { spaceId: x.id, date: SP.todayISO(), start: '10:00', end: '12:00', setup: x.setup } : { spaceId: u.space || (SP.sortedSpaces(db)[0] || {}).id, date: SP.isDate(v) ? v : SP.todayISO(), start: '10:00', end: '12:00' }); break;
      case 'week': u.day = SP.shiftDays(u.day, Number(v)); render(); break; case 'day': u.day = v; u.whole = false; render(); break; case 'whole': u.whole = !u.whole; render(); break; case 'week-text': shareText('이번 주 모임 장소', R.weekText(db, u.day)); break;
      case 'approve': approve(x); break; case 'reject': rejectSheet(asksWith(x)); break; case 'answer': answerOf(x); break; case 'book-edit': bookSheet(x); break; case 'tasks': taskSheet(x); break;
      case 'book-copy': y = JSON.parse(JSON.stringify(x)); ['id', 'series', 'src', 'status', 'why', 'createdAt', 'updatedAt', 'sample'].forEach(function (k) { delete y[k]; }); y.date = SP.shiftDays(x.date, 7); y.endDate = SP.shiftDays(x.endDate, 7); y.tasks = []; bookSheet(null, y); break;
      case 'book-off': scopeSheet(x, '예약 취소', '"' + esc(R.what(x)) + '" 예약을 취소합니다. 기록은 남습니다.', '예약 취소', function (L) { withUndo(L.length > 1 ? L.length + '번을 취소했습니다' : '취소했습니다', function () { L.forEach(function (b) { b.status = 'off'; SP.touch(b); }); }); }); break;
      case 'book-del': drop('books', x, '#/cal'); break; case 'lend-plan': withUndo(function (r) { return '비품 ' + r.length + '가지를 내주었습니다'; }, function () { return SP.lendPlan(db, x); }); break;
      /* 비품 */
      case 'itab': u.itab = v; render(true); break; case 'old-items': u.old = !u.old; render(); break; case 'item-new': itemSheet(null); break; case 'item-edit': itemSheet(x); break; case 'lend': lendSheet(x); break; case 'back': backSheet(x); break;
      case 'back-pick': y = db.loans.filter(function (l) { return l.itemId === id && SP.isOut(l); }); if (y.length === 1) backSheet(y[0]); else openSheet('어느 것을 돌려받나요', '<div class="sheet-list">' + y.map(function (l) { return btn('back-one', 'down', esc(([l.dept, l.who].filter(Boolean).join(' ') || '빌린 분 안 적음') + ' · ' + SP.outQty(l) + '개'), did(l.id)); }).join('') + '</div>', null); break;
      case 'late-text': y = db.loans.filter(function (l) { return SP.isOut(l) && (l === x || (l.dept === x.dept && l.who === x.who && l.due <= x.due)); }); shareText('비품 반납 안내', R.lateText(db, y)); break;
      case 'loan-more': openSheet('대여 고치기', F('돌려받을 날', V.inp('due', x.due, { type: 'date' })) + '<div class="row2">' + F('빌린 부서', V.inp('dept', x.dept, { max: 40 })) + F('빌린 분', V.inp('who', x.who, { max: 40 })) + '</div>' + F('연락처', V.inp('phone', x.phone, { type: 'tel', max: 30 })) + F('메모', V.area('memo', x.memo, '', 2)), function (f) { if (!SP.isDate(f.due)) { toast('날짜를 골라 주세요'); return false; } withUndo('고쳤습니다', function () { x.due = f.due; x.dept = SP.line(f.dept, 40); x.who = SP.line(f.who, 40); x.phone = SP.line(f.phone, 30); x.memo = SP.memo(f.memo, 500).trim(); SP.touch(x); }); }); break;
      case 'loan-del': confirmSheet('대여 기록 지우기', '이 대여 기록을 지웁니다.' + (SP.isOut(x) ? ' 아직 돌려받지 않은 것도 있는 것으로 셈합니다.' : ''), '지우기', function () { drop('loans', x, '#/items'); }, true); break;
      case 'photo-add': y = $('#sheet').open; if (y) closeSheet(); addPhotos(id, sub, y ? function () { fixSheet(SP.byId(App.db.fixes, id)); } : null); break; case 'photo': hydrate(openSheet('사진', '<div class="photo-big"><img data-photo="' + esc(v) + '" alt="사진"></div>' + btn('photo-del', 'trash', '이 사진 지우기', did(id, sub) + ' data-v="' + esc(v) + '"', 'danger'), null)); break;
      /* 공간·수리·이름표 */
      case 'space-new': spaceSheet(null); break; case 'space-edit': spaceSheet(x); break; case 'door-print': doorPrintSheet(x); break; case 'door-send': shareLink(X.doorPack(db, id, 28), x.name + ' 문 앞 화면', '태블릿에서 여세요. 4주 치 일정입니다.', 'show/'); break; case 'full': y = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (y.requestFullscreen) y.requestFullscreen().catch(function () {}); else toast('이 브라우저에서는 홈 화면에 설치하면 꽉 차게 보입니다'); break;
      case 'fix': fixSheet(x); break; case 'fix-new': fixSheet(null, v, id || ''); break; case 'fix-all': u.fixAll = !u.fixAll; render(); break; case 'tag-one': tagSheet(v, x); break; case 'tk': u.tk = v; render(); break; case 'print': doPrint(v, id); break;
      /* 차량 */
      case 'car-new': carSheet(null); break; case 'car-edit': carSheet(x); break; case 'month': y = new Date(Number(u.ym.slice(0, 4)), Number(u.ym.slice(5)) - 1 + Number(v), 1); u.ym = SP.isoOf(y).slice(0, 7); render(); break; case 'trip-new': if (!db.cars.length) carSheet(null); else tripSheet(null, id); break; case 'trip-edit': tripSheet(x); break; case 'trip-km': kmSheet(x); break;
      case 'trip-ok': y = function () { withUndo('승인했습니다. 답을 보내 주세요', function () { x.status = 'ok'; x.why = ''; SP.touch(x); }); setTimeout(function () { answerSheet([x]); }, 250); }; if (SP.tripClash(db, x).some(function (c) { return c.hard; })) confirmSheet('겹치는 운행이 있습니다', '같은 시간에 이 차나 운전하실 분이 이미 정해져 있습니다. 그래도 승인할까요?', '겹쳐도 승인', y, true); else y(); break;
      case 'trip-no': rejectSheet([x]); break; case 'trip-answer': answerSheet([x]); break; case 'trip-off': confirmSheet('운행 취소', '이 운행을 취소합니다. 기록은 남습니다.', '운행 취소', function () { withUndo('취소했습니다', function () { x.status = 'off'; SP.touch(x); }); }, true); break; case 'trip-del': drop('trips', x, '#/cars'); break;
      /* 신청서·받기 */
      case 'ask-kind': y = $('[data-form="ask"]'); App.recv.keep = y ? Object.assign({}, formData(y), { target: '' }) : null; App.recv.kind = v; render(); break; case 'ask-resend': shareText('신청', App.recv.sent.text); break; case 'ask-again': App.recv.sent = null; App.recv.keep = null; render(true); break; case 'log-open': if (App.recv && App.recv.tag) logSheet(App.recv.tag); break;
      case 'take-req': if (!App.recv || !App.recv.req) break; y = App.recv.req; var res; if (y.kind === 'car' && !db.cars.length) { toast('이 기기에는 차량이 없습니다. 관리하는 기기에서 열어 주세요'); break; } withUndo('신청함에 넣었습니다', function () { res = X.takeRequest(db, y); s.onboarded = true; App.recv = null; location.replace(res.list[0] ? '#/' + (y.kind === 'car' ? 'r/' : 'b/') + res.list[0].id : '#/'); }); break;
      /* 내보내기 */
      case 'to-bulletin': bulletinSheet(); break; case 'csv': openSheet('엑셀로 받기', '<div class="sheet-list">' + btn('csv-books', 'calendar', '예약') + btn('csv-items', 'box', '비품') + btn('csv-loans', 'up', '대여 기록') + btn('csv-trips', 'car', '차량 운행') + '</div><p class="hint">예약과 대여 파일에는 연락처가 들어 있습니다.</p>', null); break; case 'ics': download(R.ics(db), '공간예약-' + SP.todayISO() + '.ics', 'text/calendar;charset=utf-8'); toast('달력 파일을 저장했습니다'); break;
      /* 설정·데이터 */
      case 'set-font': s.fontScale = Number(v); save(); applyLook(); render(); break; case 'set-theme': s.theme = v; save(); applyLook(); render(); break; case 'set-season': s.seasonMode = v; save(); applyLook(); render(); break;
      case 'backup': case 'backup-share': S.allPhotos(db).then(function (m) { var t = JSON.stringify(R.backupObj(db, m)), nm = '공간비품-백업-' + SP.todayISO() + '.json', fin = function (ok) { if (ok === false) return; s.lastBackupAt = SP.nowIso(); flush(); render(); }; if (act === 'backup') { download(t, nm, 'application/json'); toast('백업 파일을 저장했습니다'); fin(true); } else shareFile(t, nm, 'application/json').then(fin); }); break;
      case 'persist': S.persist().then(function (r) { toast(r ? '이 기기에 오래 보관하도록 요청했습니다' : '이 브라우저는 요청을 받지 않았습니다. 홈 화면에 설치하면 더 안전합니다'); }); break; case 'sample': loadSample(); break;
      case 'reset': openSheet('모든 기록 지우기', '<p class="confirm-text">공간·예약·비품·차량 기록과 사진을 모두 지웁니다. 먼저 백업 파일을 받아 두세요. 계속하려면 아래에 <b>삭제</b>라고 적어 주세요.</p><input class="input" name="w" autocomplete="off" aria-label="삭제라고 적기" autofocus>', function (f) { if ((f.w || '').trim() !== '삭제') { toast('"삭제"라고 적어 주세요'); return false; } var snap = snapshot(), n = SP.emptyDB(); n.settings = JSON.parse(JSON.stringify(s)); App.db = n; flush(); go('#/'); toast('모두 지웠습니다', '되돌리기', function () { restoreSnap(snap); }); }, { ok: '모두 지우기', danger: true }); break;
      case 'install': if (App.installPrompt) { App.installPrompt.prompt(); App.installPrompt.userChoice.then(function () { App.installPrompt = null; render(); }); } break;
    }
  }
  function onSheetAct(el) {
    var P = App.pend, act = el.getAttribute('data-sheet-act'), id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub') || '', v = el.getAttribute('data-v'), db = App.db, x = id ? find(id) : null; closeSheet(); if ((id && !x) || (/^pend/.test(act) && !P)) return;
    switch (act) {
      case 'pend-good': P.put(P.good); break; case 'pend-all': P.put(P.all); break; case 'pend-back': later(function () { bookSheet(null, P.all[0]); }); break; case 'ans-share': shareText('신청 답', App.ans); break; case 'ans-copy': copyText(App.ans).then(copied); break;
      case 'space-del': withUndo('지웠습니다', function () { db.spaces = db.spaces.filter(function (y) { return y !== x; }); db.spaces.forEach(function (y) { if (y.parentId === x.id) y.parentId = ''; }); go('#/spaces'); }); break; case 'item-del': withUndo('지웠습니다', function () { db.items = db.items.filter(function (y) { return y !== x; }); db.books.forEach(function (b) { b.plan = b.plan.filter(function (p) { return p.id !== x.id; }); }); go('#/items'); }); break; case 'car-del': drop('cars', x, '#/cars'); break; case 'fix-del': drop('fixes', x); break;
      case 'back-one': later(function () { backSheet(x); }); break; case 'photo-del': withUndo('사진을 지웠습니다', function () { var L = picsOf(id, sub); if (L) L.forEach(function (p, i) { if (p.id === v) L.splice(i, 1); }); }); break;
      case 'csv-books': download(R.booksCSV(db), '공간예약-' + SP.todayISO() + '.csv', 'text/csv;charset=utf-8'); break; case 'csv-items': download(R.itemsCSV(db), '비품-' + SP.todayISO() + '.csv', 'text/csv;charset=utf-8'); break; case 'csv-loans': download(R.loansCSV(db), '대여-' + SP.todayISO() + '.csv', 'text/csv;charset=utf-8'); break; case 'csv-trips': download(R.tripsCSV(db), '차량운행-' + SP.todayISO() + '.csv', 'text/csv;charset=utf-8'); break;
    }
  }

  /* ---------------------------------------------------------------- 입력 */
  var composing = false;
  function runSearch(el) { App.ui.iq = el.value; var pos = el.selectionStart; render(); var q = $('#item-q'); q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} }
  function isSearch(el) { return el.id === 'item-q'; }
  function onInput(e) { var el = e.target, k; if (!el.getAttribute) return; if (isSearch(el)) { if (!composing) runSearch(el); return; } if ((k = el.getAttribute('data-bind'))) { App.db.settings[k] = SP.line(el.value, 60); save(); } else if (el.closest('[data-form="ask"]')) askClash(); }
  function onChange(e) {
    var el = e.target, s = App.db.settings, u = App.ui, act = el.getAttribute('data-act-change'), b, t; if (!act) { if (el.closest('[data-form="ask"]')) askClash(); return; }
    if (act === 'open-file') { if (el.files[0]) openFile(el.files[0]); el.value = ''; } else if (act === 'cal-space') { u.space = el.value; render(); } else if (act === 'set-from') { s.from = Number(el.value); save(); } else if (act === 'set-to') { s.to = Number(el.value); save(); }
    else if (act === 'task') { b = SP.byId(App.db.books, el.getAttribute('data-id')); t = b && SP.byId(b.tasks, el.getAttribute('data-sub')); if (t) { t.done = el.checked; save(); } } else if (act === 'tag-pick') { u.tp[el.value] = el.checked; } else if (act === 'tag-size') { u.ts = el.value; }
  }
  function onSubmit(e) {
    var form = e.target, db = App.db; if (form.closest('#sheet')) { e.preventDefault(); var fn = sheetSubmit; if (!fn) { closeSheet(); return; } var r = fn(formData(form)); if (r !== false && sheetSubmit === fn) closeSheet(); return; }
    var kind = form.getAttribute('data-form'); if (!kind) return; e.preventDefault(); var f = formData(form), s = db.settings;
    if (kind === 'onboard') { s.church = SP.line(f.church, 60); s.me = SP.line(f.me, 40); s.onboarded = true; (f.rooms || []).forEach(function (n) { db.spaces.push(SP.space({ name: n, setup: /예배실/.test(n) ? 'worship' : '' })); }); flush(); S.persist(); render(true); toast('준비되었습니다. 예약을 넣거나 신청 링크를 보내 보세요'); }
    else if (kind === 'ask') sendAsk(f);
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
    document.addEventListener('compositionstart', function () { composing = true; }); document.addEventListener('compositionend', function (e) { composing = false; if (isSearch(e.target)) runSearch(e.target); });
    $('#sheet').addEventListener('click', function (e) { if (e.target === $('#sheet')) closeSheet(); }); $('#sheet').addEventListener('close', function () { sheetSubmit = null; });
    root.addEventListener('hashchange', function () { closeSheet(); render(true); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { if (beat) { wake(); render(); } } else if (S.hasPending()) flush(); });
    if (root.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyLook);
    root.addEventListener('pagehide', function () { if (S.hasPending()) flush(); });
    S.on(function (k) { if (k === 'error') toast('저장하지 못했습니다. 저장 공간을 확인하고 백업 파일을 받아 두세요.'); });
    S.load().then(function (r) {
      App.db = r.data; applyLook(); render(true); if (r.source === 'draft') { flush(); toast('초안 기록을 옮겼습니다: ' + counts(App.db)); } S.cleanPhotos(App.db);
      setupPWA(); setInterval(function () { if (App.route.name === 'home' && !$('#sheet').open && document.visibilityState !== 'hidden') { applyLook(); render(); } }, 60000);
    });
  }
  App._test = { openObj: openObj, hydrate: hydrate };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

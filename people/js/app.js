/* =========================================================================
   교인 명부 1.0 — app (상태 · 라우터 · 이벤트 · 시트 · 잠금 · 파일 · PWA)
   ========================================================================= */
(function (root) {
  'use strict';
  var CD = root.CD, esc = CD.esc, I = CD.icon, V = CD.Views, R = CD.Reports, X = CD.Exchange, W = CD.Words, S = CD.Store, F = V.field;
  var VERSION = '1.0.0';

  var App = CD.App = {
    VERSION: VERSION, db: CD.emptyDB(), season: null, seasonFixed: false, installPrompt: null, imp: null, opened: null, route: { name: 'home', id: '' },
    ui: { q: '', rq: '', lview: 'home', let: '', area: null, ym: CD.todayISO().slice(0, 7), cday: '', chk: '' }
  };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  App.storeLabel = function () { var m = S.mode(); return m === 'indexeddb' ? '이 기기' : m === 'localstorage' ? '이 기기 (브라우저 저장소)' : '임시 메모리(창을 닫으면 사라짐)'; };
  function save() { S.save(App.db); }
  function flush() { return S.flush(App.db).catch(function () {}); }
  function snapshot() { return JSON.stringify(App.db); }
  function restoreSnap(s) { var lock = App.db.settings.lock; App.db = CD.normalize(JSON.parse(s)); App.db.settings.lock = lock; flush(); applyLook(); render(); toast('되돌렸습니다'); }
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
    App.season = root.Liturgy.seasonOf(CD.now(), s.seasonMode === 'general' ? 'general' : 'creation'); App.seasonFixed = s.seasonMode === 'fixed';
    /* 앱 색은 css/face.css가 정하고, 절기 색은 작은 표시에만 */
    html.style.setProperty('--lit', App.season.band); html.style.setProperty('--lit-tint', App.season.tint);
    var meta = $('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', dark ? '#2A141C' : '#F6B9C6');
  }
  /* ---------------------------------------------------------------- router */
  function decode(s) { try { return decodeURIComponent(s); } catch (e) { return ''; } }
  function parseRoute() { var p = (location.hash || '#/').replace(/^#\/?/, '').split('?')[0].split('/'); return { name: p[0] || 'home', id: decode(p[1] || '') }; }
  function go(hash) { if (location.hash === hash) render(true); else location.hash = hash; }
  App.go = go;
  var TABS = [['home', '#/', 'home', '챙기기'], ['list', '#/list', 'users', '명부'], ['cal', '#/cal', 'calendar', '달력'], ['share', '#/share', 'send', '보내기'], ['more', '#/more', 'more', '더보기']];
  var ROUTES = { home: V.home, list: V.list, cal: V.cal, share: V.share, 'import': V.imp, check: V.check, recv: V.recv, more: V.more, settings: V.settings, data: V.data, help: V.help };
  function renderTabbar() { var n = App.route.name, cur = { home: 'home', list: 'list', p: 'list', h: 'list', cal: 'cal', share: 'share' }[n] || 'more'; $('#tabbar').innerHTML = TABS.map(function (t) { return '<a href="' + t[1] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + I(t[2]) + '<span>' + t[3] + '</span></a>'; }).join(''); }
  function render(top) {
    App.route = parseRoute(); var r = App.route, db = App.db, html, o; if (r.name === 'p' || r.name === 'h') { o = CD.byId(r.name === 'p' ? db.people : db.homes, r.id); if (!o) return go('#/list'); html = r.name === 'p' ? V.personView(o) : V.homeView(o); } else html = (CD.has(ROUTES, r.name) ? ROUTES[r.name] : V.home)(); if (r.name !== 'recv') App.opened = null;
    var y = root.scrollY; $('#app').innerHTML = html; renderTabbar(); var h1 = $('#app h1'); document.title = (r.name === 'home' || !h1 ? '' : h1.textContent + ' · ') + '교인 명부'; root.scrollTo(0, top ? 0 : y);
  }
  App.render = render;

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

  /* ---------------------------------------------------------------- 잠금 */
  var hiddenAt = 0, locked = false;
  function showLock() {
    if (!App.db.settings.lock.enabled) return; locked = true; closeSheet();
    var el = $('#lock'); el.hidden = false; document.body.classList.add('is-locked');
    el.innerHTML = '<div class="lock-box"><div class="lock-mark">' + I('lock', 'lg') + '</div><h2>교인 명부</h2><p>PIN을 입력해 주세요</p><form id="lock-form" autocomplete="off"><input class="input pin" id="pin-in" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" aria-label="PIN" autocomplete="off"><button class="btn primary block" type="submit">열기</button></form><p class="lock-msg" id="lock-msg" role="alert"></p><button class="btn ghost" type="button" id="pin-forgot">PIN을 잊었어요</button></div>';
    setTimeout(function () { var p = $('#pin-in'); if (p) p.focus(); }, 50);
    $('#lock-form').onsubmit = function (e) {
      e.preventDefault(); e.stopPropagation();
      CD.Security.verifyPin($('#pin-in').value, App.db.settings.lock).then(function (ok) {
        if (ok) { locked = false; el.hidden = true; el.innerHTML = ''; document.body.classList.remove('is-locked'); }
        else { $('#lock-msg').textContent = 'PIN이 맞지 않습니다'; $('#pin-in').value = ''; var b = $('.lock-box'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
      });
    };
    $('#pin-forgot').onclick = function () {
      $('#lock-msg').innerHTML = 'PIN은 이 기기에만 있어 되찾을 수 없습니다. 백업 파일이 있다면 모든 기록을 지운 뒤 복원할 수 있습니다. <button class="btn danger" type="button" id="pin-wipe">모든 기록 지우기</button>';
      $('#pin-wipe').onclick = function () { if (!root.confirm('이 기기의 교인 명부와 목양 메모를 모두 지웁니다. 되돌릴 수 없습니다. 계속할까요?')) return; App.db = CD.emptyDB(); flush().then(function () { location.reload(); }); };
    };
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); if (S.hasPending()) flush(); }
    else if (hiddenAt && App.db.settings.lock.enabled && !locked && Date.now() - hiddenAt > App.db.settings.lock.after * 60000) showLock();
  });
  function pinSheet() {
    if (!CD.Security.available()) { toast('이 브라우저에서는 잠금을 쓸 수 없습니다. https 주소에서 열어 주세요'); return; }
    var p = function (n, f) { return '<input class="input pin" type="password" name="' + n + '" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="new-password"' + (f ? ' autofocus' : '') + '>'; };
    openSheet('PIN 정하기', '<p class="confirm-text">숫자 4~8자리. 잊으면 되찾을 수 없으니 꼭 기억해 두세요.</p>' + F('새 PIN', p('a', true)) + F('한 번 더', p('b')), function (f) {
      if (!/^\d{4,8}$/.test(f.a || '')) { toast('숫자 4~8자리로 정해 주세요'); return false; } if (f.a !== f.b) { toast('두 번 입력한 PIN이 다릅니다'); return false; }
      CD.Security.hashPin(f.a).then(function (r) { App.db.settings.lock = { enabled: true, hash: r.hash, salt: r.salt, after: App.db.settings.lock.after || 5 }; flush(); render(); toast('PIN 잠금을 켰습니다'); });
    }, { ok: 'PIN 저장' });
  }
  function verifySheet(title, then) { openSheet(title, F('지금 PIN', '<input class="input pin" type="password" name="p" inputmode="numeric" maxlength="8" autocomplete="off" autofocus>'), function (f) { CD.Security.verifyPin(f.p || '', App.db.settings.lock).then(function (ok) { if (ok) later(then); else toast('PIN이 맞지 않습니다'); }); }, { ok: '확인' }); }

  /* ---------------------------------------------------------------- 백업·복원 */
  function backupName(e) { return '교인명부-' + (e ? '암호백업-' : '백업-') + CD.todayISO() + '.json'; }
  function backed() { App.db.settings.lastBackupAt = CD.nowIso(); flush(); render(); }
  function plainBackup() { confirmSheet('암호 없는 백업', '이 파일은 누구나 열어 교인 정보와 목양 메모를 볼 수 있습니다. "암호 걸어 백업"을 권합니다.', '그래도 암호 없이 받기', function () { download(JSON.stringify(R.backupObj(App.db)), backupName(), 'application/json'); backed(); toast('백업 파일을 저장했습니다'); }); }
  var PASS = function (n, f) { return '<input class="input" type="password" name="' + n + '" autocomplete="new-password"' + (f ? ' autofocus' : '') + '>'; };
  function passOk(f) { if ((f.a || '').length < 6) { toast('6자 이상으로 정해 주세요'); return false; } if (f.a !== f.b) { toast('두 번 입력한 암호가 다릅니다'); return false; } return true; }
  function secure() { if (CD.Security.available()) return true; toast('이 브라우저에서는 암호를 걸 수 없습니다. https 주소에서 열어 주세요'); return false; }
  function encBackup() { if (!secure()) return; openSheet('암호 걸어 백업', '<p class="confirm-text">암호를 잊으면 이 백업은 누구도 열 수 없습니다. 6자 이상으로 정해 주세요.</p>' + F('암호', PASS('a', true)) + F('한 번 더', PASS('b')), function (f) { if (!passOk(f)) return false; CD.Security.encryptJSON(R.backupObj(App.db), f.a).then(function (env) { download(JSON.stringify(env), backupName(true), 'application/json'); backed(); toast('암호 백업을 저장했습니다'); }); }, { ok: '암호 백업 저장' }); }

  /* ---------------------------------------------------------------- 가정 · 교인 */
  function dl(id, list) { return '<datalist id="' + id + '">' + list.slice(0, 200).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'; }
  function used(list, k) { var o = {}; list.forEach(function (x) { if (x[k]) o[x[k]] = 1; }); return Object.keys(o).sort(function (a, b) { return a.localeCompare(b, 'ko', { numeric: true }); }); }
  function areaFields(o) { return '<div class="row2">' + F('교구', V.inp('district', o.district, { max: 30, attr: ' list="dl-dist"', ph: '예: 1교구' })) + F('목장·구역', V.inp('group', o.group, { max: 30, attr: ' list="dl-grp"', ph: '예: 믿음목장' })) + '</div>' + dl('dl-dist', used(App.db.homes, 'district')) + dl('dl-grp', used(App.db.homes, 'group')); }
  function orderList() { return dl('dl-ord', CD.ORDERS.concat(used(App.db.people, 'order')).filter(function (x, i, a) { return a.indexOf(x) === i; })); }
  function visField(name, cur, home) { return F('어디까지 실을까요', V.select(name, (home ? [] : [{ k: 'home', label: '가정과 같이' }]).concat(CD.VIS), cur)); }
  function homeSheet(h) {
    var db = App.db, o = h || CD.home(App.ui.area || {}); openSheet(h ? '가정 고치기' : '가정 더하기', (h ? '' : F('세대주 이름', V.inp('who', '', { focus: true, max: 40 })) + '<div class="row2">' + F('직분', V.inp('order', '', { max: 20, attr: ' list="dl-ord"' })) + F('휴대폰', V.inp('hp', '', { type: 'tel', max: 30 })) + '</div>' + orderList()) + areaFields(o) + F('주소', V.inp('address', o.address, { max: 160 })) + '<div class="row2">' + F('집 전화', V.inp('phone', o.phone, { type: 'tel', max: 30 })) + F('가정 이름 (비우면 세대주 이름)', V.inp('name', o.name, { max: 40 })) + '</div>' + visField('vis', o.vis, true), function (f) {
      if (!h && !f.who.trim()) { toast('세대주 이름을 적어 주세요'); return false; } var n = CD.touch(CD.home(Object.assign({}, o, { name: f.name, district: f.district, group: f.group, address: f.address, phone: f.phone, vis: f.vis }))); withUndo(h ? '고쳤습니다' : '더했습니다. 식구를 이어서 적어 주세요', function () { if (h) db.homes[db.homes.indexOf(h)] = n; else { var p = CD.person({ name: f.who, order: f.order, phone: f.hp, rel: '세대주', homeId: n.id }); n.headId = p.id; db.homes.push(n); db.people.push(p); } }); if (!h) go('#/h/' + n.id);
    }, { ok: h ? '저장' : '더하기', extra: h ? btn('home-del', 'trash', '가정 지우기', did(h.id), 'danger ghost') : '' });
  }
  function dayHint(d, name) { var on = function () { var f = formData(d), l = f.cal !== 's', v = f[name] || '', s = CD.looseDay(v, l), el = $('#day-hint', d), nx; if (!v.trim()) { el.textContent = '해를 모르면 월과 일만 적어도 됩니다.'; return; } if (!s) { el.textContent = '날짜로 읽지 못했습니다. 1955-3-5처럼 적어 주세요.'; return; } nx = CD.nextOf({ date: s, lunar: l, leap: f.cal === 'y' }); el.textContent = CD.dayText({ date: s, lunar: l, leap: f.cal === 'y' }) + (nx ? ' → 다음은 양력 ' + CD.fmtLong(nx.iso) : ''); }; d.oninput = on; d.onchange = on; on(); }
  function readDay(f, name) { var l = f.cal !== 's', s = CD.looseDay(f[name], l); if ((f[name] || '').trim() && !s) { toast('날짜를 읽지 못했습니다. 1955-3-5처럼 적어 주세요'); return null; } return { date: s, lunar: l, leap: f.cal === 'y' }; }
  function personSheet(p, hid) {
    var db = App.db, o = p || CD.person({ homeId: hid, rel: (function (m) { return !m.length ? '세대주' : m.some(function (x) { return x.rel === '배우자'; }) ? '자녀' : '배우자'; })(CD.family(db, hid || '-')) }), d = openSheet(p ? '교인 고치기' : '식구 더하기', '<div class="row2">' + F('이름', V.inp('name', p ? o.name : '', { focus: !p, max: 40 })) + F('직분', V.inp('order', o.order, { max: 20, attr: ' list="dl-ord"' })) + '</div>' + orderList() + F('관계', V.select('rel', CD.RELS.map(function (r) { return { k: r, label: r }; }), o.rel)) + V.dayIn('birth', { label: '생일', date: o.birth, lunar: o.lunar, leap: o.leap }) + F('휴대폰', V.inp('phone', o.phone, { type: 'tel', max: 30 })) +
      '<details class="more-f"' + (p ? ' open' : '') + '><summary>더 적기' + I('down') + '</summary>' + F('상태', V.select('state', CD.STATES, o.state)) + F('부서·봉사', V.inp('dept', o.dept, { max: 60 })) + '<div class="row2">' + F('등록한 날', V.inp('joined', o.joined, { type: 'date' })) + F('세례 받은 날', V.inp('baptized', o.baptized, { type: 'date' })) + '</div>' + F('가정', V.select('homeId', [{ k: '', label: '가정 없음' }].concat(db.homes.map(function (h) { return { k: h.id, label: CD.homeName(db, h) + (h.group ? ' (' + h.group + ')' : '') }; }).sort(function (a, b) { return a.label.localeCompare(b.label, 'ko'); })), o.homeId)) + visField('vis', o.vis) + '</details>', function (f) {
        if (!f.name.trim()) { toast('이름을 적어 주세요'); return false; } var b = readDay(f, 'birth'); if (!b) return false; var n = CD.touch(CD.person(Object.assign({}, o, { name: f.name, order: f.order, rel: f.rel, birth: b.date, lunar: b.lunar, leap: b.leap, phone: f.phone, state: f.state, dept: f.dept, joined: f.joined, baptized: f.baptized, homeId: f.homeId, vis: f.vis })));
        withUndo(p ? '고쳤습니다' : '더했습니다', function () { if (p) db.people[db.people.indexOf(p)] = n; else db.people.push(n); if (p && p.homeId && p.homeId !== n.homeId) { var old = CD.byId(db.homes, p.homeId); if (old && old.headId === p.id) old.headId = (CD.family(db, old.id)[0] || { id: '' }).id; } var h = CD.byId(db.homes, n.homeId); if (h && (n.rel === '세대주' || !h.headId)) CD.setHead(db, h, n.id); if (h && h.headId === n.id && !CD.live(n)) { var q = CD.family(db, h.id).filter(CD.live)[0]; if (q) h.headId = q.id; } }); if (p && p.state !== 'gone' && n.state === 'gone' && n.homeId) later(function () { daySheet(null, 'h', n.homeId, { kind: 'memorial', title: '고 ' + CD.called(n), date: CD.todayISO() }); toast('추모일을 적어 두시겠어요?'); });
      }, { ok: p ? '저장' : '더하기', extra: p ? btn('person-del', 'trash', '이분 지우기', did(p.id), 'danger ghost') : '' }); dayHint(d, 'birth');
  }
  function daySheet(x, own, oid, pre) {
    var db = App.db, o = x || CD.day(Object.assign({ own: own, oid: oid, kind: own === 'h' ? 'wedding' : 'office' }, pre || {})), K = CD.KINDS.filter(function (k) { return k.k !== 'birth' && (o.own === 'p' ? k.k !== 'wedding' && k.k !== 'baptism' : k.k !== 'office' && k.k !== 'baptism'); }), d = openSheet(x ? '기념일 고치기' : '기념일 더하기', '<div class="field"><span>무슨 날인가요</span>' + V.radios('kind', K, o.kind) + '</div>' + F('이름 (추모일이면 어느 분인지)', V.inp('title', o.title, { ph: '예: 고 홍길동 장로', max: 60 })) + V.dayIn('date', { label: '날짜', date: o.date, lunar: o.lunar, leap: o.leap }, '예: 1998-5-23') + F('메모', V.inp('memo', o.memo, {})), function (f) {
      var b = readDay(f, 'date'); if (!b) return false; if (!b.date) { toast('날짜를 적어 주세요'); return false; } if (f.kind === 'memorial' && !f.title.trim()) { toast('어느 분의 추모일인지 적어 주세요'); return false; } var n = CD.touch(CD.day(Object.assign({}, o, b, { kind: f.kind, title: f.title, memo: f.memo }))); withUndo(x ? '고쳤습니다' : '적어 두었습니다', function () { if (x) db.days[db.days.indexOf(x)] = n; else db.days.push(n); });
    }, { ok: x ? '저장' : '더하기', extra: x ? btn('day-del', 'trash', '지우기', did(x.id), 'danger ghost') : '' }); dayHint(d, 'date');
  }
  function careSheet(c, own, oid) { var db = App.db, o = c || CD.care({ own: own, oid: oid, how: own === 'h' ? 'visit' : 'call' }); openSheet(c ? '기록 고치기' : '연락·심방 적기', F('날짜', V.inp('at', o.at, { type: 'date' })) + '<div class="field"><span>어떻게</span>' + V.radios('how', CD.HOWS, o.how) + '</div>' + F('나눈 이야기 (나만 봅니다)', V.area('note', o.note, '예: 무릎이 아프셔서 병원에 다니심', 4)), function (f) { if (!CD.isDate(f.at)) { toast('날짜를 골라 주세요'); return false; } withUndo('적어 두었습니다', function () { var n = CD.touch(CD.care(Object.assign({}, o, f))); if (c) db.care[db.care.indexOf(c)] = n; else db.care.push(n); }); }, { ok: '저장', extra: c ? btn('care-del', 'trash', '지우기', did(c.id), 'danger ghost') : '' }); }
  function memoSheet(x) { openSheet('목양 메모', '<p class="confirm-text">이 기기와 백업 파일에만 남습니다. 인쇄물과 보내는 파일에는 들어가지 않습니다.</p>' + V.area('memo', x.memo, '기도 제목, 가정 형편, 조심할 일', 8, ' autofocus aria-label="목양 메모"'), function (f) { withUndo('적어 두었습니다', function () { x.memo = CD.memo(f.memo, 4000).trim(); CD.touch(x); }); }); }

  /* ---------------------------------------------------------------- 챙기기 */
  function event(key, iso) { return CD.between(App.db, iso, iso).filter(function (x) { return x.e.key === key; })[0]; }
  function reach(e) { var db = App.db; if (e.own === 'p') return [CD.byId(db.people, e.oid)].filter(Boolean); return CD.family(db, e.oid).filter(function (p) { return CD.live(p) && (p.rel === '세대주' || p.rel === '배우자' || p.id === CD.byId(db.homes, e.oid).headId); }); }
  function nim(p) { return CD.called(p) + (/어린이|학생/.test(p.order) ? '' : '님'); }
  function evSheet(x) {
    var e = x.e, P = reach(e), c = x.done; openSheet(esc(e.name), V.kv([[CD.kindLabel(e.kind), esc(CD.fmtLong(x.iso) + ' · ' + CD.dayWord(x.iso))], ['본디 날짜', e.lunar || e.date.slice(0, 4) !== '0000' ? esc(CD.dayText(e)) : ''], ['몇 번째', esc([CD.countText(e.kind, x.n), CD.bigText(e.kind, x.n)].filter(Boolean).join(' · '))], ['이름', esc(e.title || '')]]) + P.filter(function (p) { return p.phone; }).map(function (p) { return '<a class="btn block" href="tel:' + esc(CD.digits(p.phone)) + '">' + I('phone') + esc(nim(p)) + ' 전화</a>'; }).join('') + btn('ev-words', e.kind === 'memorial' ? 'message' : 'gift', e.kind === 'memorial' ? '위로 글 만들기' : '축하 글 만들기', did(e.key, x.iso)) + btn('ev-open', 'users', e.own === 'h' ? '가정 보기' : '교인 보기', did(e.key, x.iso), 'ghost') + (c ? '<p class="hint">' + esc(CD.fmtMD(c.at)) + '에 ' + CD.label(CD.HOWS, c.how) + '로 챙겼습니다.</p>' + btn('ev-undo', 'x', '챙김 표시 지우기', did(e.key, x.iso), 'ghost') : '<div class="field"><span>챙기셨으면 어떻게 하셨는지</span>' + V.radios('how', CD.HOWS, 'msg') + '</div>' + F('적어 둘 이야기 (나만 봅니다)', V.inp('note', '', {}))), c ? null : function (f) { withUndo('챙긴 것으로 적었습니다', function () { CD.mark(App.db, e, x.iso, f); }); }, { ok: '챙겼어요' });
  }
  /* o = {kind, name, title, n, phones, key, iso} */
  function wordsSheet(o) {
    var w = App.w = { i: 0, o: o }, text = function (f) { return W.make({ kind: o.kind, name: o.name, title: o.title, n: o.n, tone: f.tone || 'warm', i: w.i, verse: !!f.verse, by: f.by ? App.db.settings.me : '' }); }, d = openSheet(o.kind === 'memorial' ? '위로 글' : o.kind === 'hello' ? '안부 글' : '축하 글', V.radios('tone', W.TONES, 'warm') + V.area('text', text({ by: true }), '', 7, ' aria-label="보낼 글"') + btn('w-next', 'layers', '다른 글로', '', 'ghost') + (o.kind === 'hello' || o.kind === 'baptism' || o.kind === 'office' || o.kind === 'etc' ? '' : V.toggle('verse', '말씀 넣기', '개역한글', false)) + V.toggle('by', '내 이름 넣기', esc(App.db.settings.me || '설정에서 이름을 적어 주세요'), !!App.db.settings.me) + '<div class="share-grid">' + btn('w-share', 'share', '카톡으로', '', 'primary') + btn('w-copy', 'copy', '복사') + '</div>' + (o.phones || []).map(function (p) { return btn('w-sms', 'message', esc(p.name) + ' 문자', ' data-v="' + esc(p.phone) + '"'); }).join(''), null);
    w.redo = function () { var a = $('[name="text"]', d); if (a) a.value = text(formData(d)); }; w.get = function () { var a = $('[name="text"]', d); return a ? a.value || a.textContent : ''; }; d.onchange = function (e) { if (e.target.name !== 'text') w.redo(); };
  }
  function sent() { var o = App.w && App.w.o; if (!o) return; if (o.key) { var x = event(o.key, o.iso); if (x && !x.done) toast('보내셨으면 기록해 둘까요?', '챙겼어요', function () { withUndo('챙긴 것으로 적었습니다', function () { CD.mark(App.db, x.e, x.iso, { how: 'msg' }); }); }); } else if (o.pid) toast('보내셨으면 기록해 둘까요?', '적기', function () { withUndo('적어 두었습니다', function () { App.db.care.push(CD.care({ own: 'p', oid: o.pid, how: 'msg' })); }); }); }
  function phonesOf(P) { return P.filter(function (p) { return /^01/.test(CD.digits(p.phone)); }).map(function (p) { return { name: nim(p), phone: CD.digits(p.phone) }; }); }
  function evWords(x) { var P = reach(x.e), nm = x.e.kind === 'birth' || x.e.kind === 'baptism' || x.e.kind === 'office' ? CD.called(P[0]) : P.map(nim).join(', ') || x.e.name; if (/어린이|학생/.test((P[0] || {}).order) && x.e.own === 'p') nm = P[0].name; wordsSheet({ kind: x.e.kind, name: nm, title: x.e.title, n: x.n, phones: phonesOf(P), key: x.e.key, iso: x.iso }); }

  /* ---------------------------------------------------------------- 보내기 · 인쇄 */
  function months(cur) { var out = [], y = +cur.slice(0, 4), m = +cur.slice(5) - 1; for (var i = -1; i < 12; i++) { var d = new Date(y, m + i, 1), k = CD.isoOf(d).slice(0, 7); out.push({ k: k, label: d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월' }); } return out; }
  function listTextSheet() {
    var t = CD.todayISO(), sun = CD.addDays(t, -CD.parseISO(t).getDay()), text = function (f) { var r = f.span === 'next' ? [CD.addDays(sun, 7), CD.addDays(sun, 13)] : f.span === 'month' ? R.monthRange(t.slice(0, 7)) : [sun, CD.addDays(sun, 6)]; return R.listText(App.db, r[0], r[1], { memorial: !!f.memorial, count: !!f.count, kinds: ['birth', 'wedding', 'memorial'] }) || '그동안 알릴 날이 없습니다.'; };
    var d = openSheet('생일·기념일 알림 글', V.radios('span', [{ k: 'week', label: '이번 주' }, { k: 'next', label: '다음 주' }, { k: 'month', label: '이달' }], 'week') + V.toggle('memorial', '추모일도 넣기', '가족의 뜻을 여쭌 뒤에 넣어 주세요', false) + V.toggle('count', '결혼 몇 주년인지 넣기', '', false) + V.area('text', text({}), '', 10, ' aria-label="알림 글"') + '<p class="hint">비공개인 분은 빠졌습니다. 나이는 넣지 않습니다.</p><div class="share-grid">' + btn('w-share', 'share', '카톡으로', '', 'primary') + btn('w-copy', 'copy', '복사') + '</div>', null);
    App.w = { get: function () { var a = $('[name="text"]', d); return a ? a.value : ''; } }; d.onchange = function (e) { if (e.target.name !== 'text') $('[name="text"]', d).value = text(formData(d)); };
  }
  function areaOpts(all) { var A = CD.areas(App.db), D = {}, out = all ? [{ k: '', label: '모두' }] : []; A.forEach(function (a) { if (a.district && !D[a.district]) { D[a.district] = 1; if (all) out.push({ k: a.district + '\u0001', label: a.district + ' 전체' }); } if (a.group) out.push({ k: a.district + '\u0001' + a.group, label: [a.district, a.group].filter(Boolean).join(' ') + ' (' + a.people + '명)' }); }); return out; }
  function areaKey() { var a = App.ui.area; return a && a.group ? a.district + '\u0001' + a.group : ''; }
  function toArea(k) { var p = String(k || '').split('\u0001'); return { district: p[0] || '', group: p[1] || '' }; }
  function bookSheet() { openSheet('주소록 인쇄', F('누구를', V.select('area', areaOpts(true), '')) + '<div class="field"><span>연락처</span>' + V.radios('phone', [{ k: 'full', label: '모두 보이기' }, { k: 'mask', label: '가운데 가리기' }, { k: 'none', label: '빼기' }], 'full') + '</div>' + V.toggle('address', '주소 넣기', '', true) + V.toggle('birth', '생일 넣기', '월과 일만', false) + '<p class="hint">"주소록에 실음"으로 정한 분만 나옵니다.</p>', function (f) { later(function () { printHtml(R.bookHtml(App.db, Object.assign(toArea(f.area), { phone: f.phone, address: f.address, birth: f.birth }))); }); }, { ok: '인쇄' }); }
  function calSheet() { openSheet('한 달 생일 달력', F('어느 달', V.select('ym', months(App.ui.ym), App.ui.ym)) + V.toggle('wedding', '결혼기념일 넣기', '', true) + V.toggle('memorial', '추모일 넣기', '', false) + V.toggle('wall', '벽에 붙일 것', '주소록에 싣기로 한 분만', true), function (f) { later(function () { printHtml(R.calHtml(App.db, f.ym, { kinds: ['birth'].concat(f.wedding ? ['wedding'] : [], f.memorial ? ['memorial'] : []), memorial: f.memorial, need: f.wall ? 'all' : 'lead' }), true); }); }, { ok: '인쇄' }); }
  function shareSheet() {
    if (!secure()) return; var A = areaOpts(true); if (A.length < 2) { toast('가정에 교구나 목장을 먼저 적어 주세요'); return; }
    openSheet('암호 건 명단 보내기', F('누구를', V.select('area', A.slice(1), areaKey())) + V.toggle('address', '주소 넣기', '', false) + V.toggle('birth', '생일 넣기', '월과 일만', true) + F('파일 암호 (6자 이상)', PASS('a')) + F('한 번 더', PASS('b')) + '<p class="hint">비공개인 분은 빠집니다. 암호는 파일과 함께 보내지 말고 전화로 알려 주세요.</p>', function (f) {
      if (!passOk(f)) return false; var p = X.sharePack(App.db, Object.assign(toArea(f.area), { address: f.address, birth: f.birth })); if (!p.rows.length) { toast('보낼 수 있는 분이 없습니다. 가정의 공개 범위를 살펴봐 주세요'); return false; }
      CD.Security.encryptJSON(p, f.a).then(function (env) { env.title = p.title; return shareFile(JSON.stringify(env), R.safeName(p.title + ' 명단') + '.people.json', 'application/json'); }).then(function (ok) { if (ok) toast(p.rows.length + '명을 보냈습니다. 암호는 따로 알려 주세요'); });
    }, { ok: '암호 걸어 보내기' });
  }
  function flockSheet(k) {
    var db = App.db, A = areaOpts(false); if (!A.length) { toast('가정에 목장을 먼저 적어 주세요'); return; } if (k == null) k = areaKey(); if (!k) { openSheet('어느 목장인가요', F('목장', V.select('area', A, '')), function (f) { later(function () { flockSheet(f.area); }); }, { ok: '다음' }); return; }
    var o = toArea(k), L = X.inArea(db, o), near = root.Family && Family.here(); if (!L.length) { toast('보낼 수 있는 분이 없습니다'); return; }
    openSheet(esc(o.group) + ' 식구 보내기', '<p class="confirm-text">이름, 직분, 연락처, 생일과 결혼기념일(월·일), 가정 이름, 등록일만 갑니다. 목양 메모와 주소는 가지 않습니다.</p><div class="goods">' + L.map(function (p) { return '<label class="tk"><input type="checkbox" name="ids" data-multi value="' + esc(p.id) + '" checked><span>' + esc(CD.called(p)) + '</span></label>'; }).join('') + '</div>' + (near ? V.radios('to', [{ k: 'here', label: '이 기기의 목장 수첩' }, { k: 'file', label: '파일로 목자에게' }], 'file') : '') + F('파일 암호 (6자 이상)', PASS('a')) + F('한 번 더', PASS('b')), function (f) {
      if (!(f.ids || []).length) { toast('보낼 분을 골라 주세요'); return false; } var p = X.flockPack(db, Object.assign({ ids: f.ids }, o)); if (f.to === 'here') { if (Family.sendFrom('people', 'mokjang', p)) toast('목장 수첩에 넣어 두었습니다', '열기', function () { location.href = '../mokjang/'; }); return; }
      if (!passOk(f)) return false; if (!secure()) return false; CD.Security.encryptJSON(p, f.a).then(function (env) { env.format = 'mokjang-encrypted'; env.app = 'mokjang-notebook'; return shareFile(JSON.stringify(env), R.safeName(o.group + ' 식구') + '.mokjang.json', 'application/json'); }).then(function (ok) { if (ok) toast('보냈습니다. 목자가 목장 수첩의 데이터에서 엽니다'); });
    }, { ok: '보내기' });
  }
  function visSheet() { var db = App.db, L = db.homes.slice().sort(function (a, b) { return CD.homeName(db, a).localeCompare(CD.homeName(db, b), 'ko'); }); if (!L.length) { toast('가정을 먼저 더해 주세요'); return; } openSheet('어디까지 실을지', V.radios('vis', CD.VIS, 'all') + '<div class="sheet-list">' + btn('vis-all', 'check', '모두 고르기 / 풀기') + '</div><div class="goods">' + L.map(function (h) { return '<label class="tk"><input type="checkbox" name="ids" data-multi value="' + esc(h.id) + '"><span>' + esc(CD.homeName(db, h)) + ' <small>' + esc(CD.VIS.filter(function (v) { return v.k === h.vis; })[0].short) + '</small></span></label>'; }).join('') + '</div>', function (f) { var ids = f.ids || []; if (!ids.length) { toast('가정을 골라 주세요'); return false; } withUndo(ids.length + '가정을 바꾸었습니다', function () { db.homes.forEach(function (h) { if (ids.indexOf(h.id) >= 0) { h.vis = f.vis; CD.touch(h); } }); }); }, { ok: '고른 가정 바꾸기' }); }

  /* ---------------------------------------------------------------- 엑셀 가져오기 */
  function setSheet(rows) { rows = (rows || []).filter(function (r) { return r.join(''); }); if (!rows.length) { toast('읽을 줄이 없습니다'); return; } var g = CD.Importer.guess(rows); if (!g) { g = { head: 0, map: { name: 0 } }; toast('칸 이름을 찾지 못했습니다. 아래에서 칸을 맞춰 주세요'); } App.imp = { rows: rows, g: g, over: false }; reImp(); go('#/import'); }
  function reImp() { var m = App.imp; m.res = CD.Importer.read(m.rows, m.g); m.n = CD.Importer.plan(App.db, m.res); }
  function readSheet(file) { var r = new FileReader(); r.onload = function () { CD.Sheet.readBytes(r.result).then(setSheet, function (e) { toast(e.message); }); }; r.onerror = function () { toast('파일을 읽지 못했습니다'); }; r.readAsArrayBuffer(file); }

  /* ---------------------------------------------------------------- 파일 열기 */
  function counts(db) { return '가정 ' + db.homes.length + ', 교인 ' + db.people.length; }
  function replaceWith(next, msg) { var run = function () { var snap = snapshot(), cur = App.db; next.settings.lock = cur.settings.lock; next.settings.onboarded = true; if (!next.got.length) next.got = cur.got; App.db = next; flush(); applyLook(); go('#/'); toast(msg, '되돌리기', function () { restoreSnap(snap); }); }; if (!CD.hasData(App.db)) return run(); confirmSheet('파일 내용으로 바꾸기', '지금 기록: ' + counts(App.db) + '<br>파일: ' + counts(next) + '<br><br>지금 기록을 파일 내용으로 바꿉니다. 바로 뒤에는 되돌릴 수 있습니다.', '바꾸기', run, true); }
  function familySheet(p, mail) { openSheet('정착한 새가족', '<ul class="list panel">' + p.members.map(function (m) { return '<li class="item flat"><span class="main"><span class="title">' + esc(m.name) + '</span><span class="meta wrap">' + esc([m.rel, m.phone, m.group].filter(Boolean).join(' · ')) + '</span></span></li>'; }).join('') + '</ul><p class="hint">이미 있는 분은 빈칸만 채웁니다.</p>', function () { var n; withUndo(function () { return n.added.length + '명을 넣었습니다' + (n.filled.length ? ' (이미 있던 분 ' + n.filled.length + '명)' : ''); }, function () { n = X.takeFamily(App.db, p); App.db.settings.onboarded = true; }); if (mail && root.Family) Family.clearFrom('newcomer', 'people'); var q = n.added[0] || n.filled[0]; if (q) go('#/h/' + q.homeId); }, { ok: '명부에 넣기' }); }
  function unlock(env, then) { openSheet('암호가 걸린 파일', F('받은 암호', '<input class="input" type="password" name="pass" autocomplete="off" autofocus>'), function (f) { CD.Security.decryptJSON(env, f.pass || '').then(function (o) { later(function () { closeSheet(); then(o); }); }, function () { toast('암호가 맞지 않습니다'); }); return false; }, { ok: '열기' }); }
  function openObj(o, env) {
    var p; if (CD.Security.isEncrypted(o)) { if (!secure()) return; return unlock(o, function (x) { openObj(x, o); }); }
    if ((p = X.readShare(o))) { App.opened = p; App.ui.rq = ''; App.db.settings.onboarded = App.db.settings.onboarded || !CD.hasData(App.db); if (env && !App.db.got.some(function (g) { return g.env.data === env.data; })) { App.db.got = App.db.got.filter(function (g) { return g.name !== p.title; }).concat([CD.got({ name: p.title, env: env })]).slice(-12); save(); } if (App.route.name === 'recv' && App.route.id) render(true); else go('#/recv/open'); return; }
    if ((p = X.readFamily(o))) return familySheet(p); var b = R.readBackup(o); if (b) return replaceWith(b, '복원했습니다: ' + counts(b)); var d = CD.Draft.convert(o); if (d) { if (d.allSample) { toast('손대지 않은 예시만 있어 옮길 것이 없습니다'); return; } return replaceWith(d.db, '초안 기록을 옮겼습니다: ' + counts(d.db)); } toast('이 앱에서 여는 파일이 아닙니다');
  }
  function openFile(file) { readFile(file).then(function (t) { var o; try { o = JSON.parse(t.replace(/^\uFEFF/, '')); } catch (e) { toast('파일을 읽지 못했습니다'); return; } openObj(o); }, function () { toast('파일을 읽지 못했습니다'); }); }
  function loadSample() { var run = function () { var snap = snapshot(), s = App.db.settings; App.db = CD.Sample.build(); ['theme', 'fontScale', 'seasonMode', 'lock'].forEach(function (k) { App.db.settings[k] = s[k]; }); flush(); applyLook(); go('#/'); toast('예시를 불러왔습니다 (모두 가상)', '되돌리기', function () { restoreSnap(snap); }); }; if (CD.hasData(App.db)) confirmSheet('예시 기록', '지금 기록을 가상의 예시로 바꿉니다. 바로 뒤에는 되돌릴 수 있습니다.', '예시 불러오기', run, true); else run(); }

  /* ---------------------------------------------------------------- click */
  function find(id) { var db = App.db; return CD.byId(db.people, id) || CD.byId(db.homes, id) || CD.byId(db.days, id) || CD.byId(db.care, id) || CD.byId(db.got, id); }
  function isHome(x) { return App.db.homes.indexOf(x) >= 0; }
  function onClick(e) {
    var sa = e.target.closest('[data-sheet-act]'); if (sa) return onSheetAct(sa); if (e.target.closest('[data-close]')) { closeSheet(); return; }
    var el = e.target.closest('[data-act]'); if (!el || el.disabled || locked) return; var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub'), v = el.getAttribute('data-v'), db = App.db, s = db.settings, u = App.ui, x, y; if (act === 'ev') { x = event(id, sub); if (x) evSheet(x); return; } x = id ? find(id) : null; if (id && !x) return;
    switch (act) {
      case 'take-family': y = X.waiting(); if (y) familySheet(y, true); break;
      case 'home-new': homeSheet(null); break; case 'home-edit': homeSheet(x); break; case 'person-new': personSheet(null, id); break; case 'person-edit': personSheet(x); break; case 'memo': memoSheet(x); break; case 'day-new': daySheet(null, isHome(x) ? 'h' : 'p', id); break; case 'day-edit': daySheet(x); break; case 'care-new': careSheet(null, isHome(x) ? 'h' : 'p', id); break; case 'care': careSheet(x); break;
      case 'words': wordsSheet({ kind: 'hello', name: /어린이|학생/.test(x.order) ? x.name : CD.called(x), phones: phonesOf([x]), pid: x.id }); break; case 'print-home': printHtml(R.homeHtml(db, x)); break;
      case 'lview': u.lview = v; u.let = ''; u.area = null; render(true); break; case 'let': u.let = v; render(); break; case 'area': u.area = CD.areas(db)[Number(v)] || null; render(true); break; case 'area-off': u.area = null; render(true); break;
      case 'month': y = new Date(+u.ym.slice(0, 4), +u.ym.slice(5) - 1 + Number(v), 1); if (y.getFullYear() < 1950 || y.getFullYear() > 2090) break; u.ym = CD.isoOf(y).slice(0, 7); u.cday = ''; render(); break; case 'cday': u.cday = u.cday === v ? '' : v || ''; render(); break; case 'chk': u.chk = v; render(); break;
      case 'list-text': listTextSheet(); break; case 'print-book': bookSheet(); break; case 'print-cal': calSheet(); break; case 'share-area': shareSheet(); break; case 'flock': flockSheet(); break; case 'vis-bulk': visSheet(); break;
      case 'csv': confirmSheet('엑셀로 받기', '교인의 연락처와 주소가 그대로 들어 있고 암호가 없는 파일입니다. 다 쓰면 지워 주세요.', '받기', function () { download(R.peopleCSV(App.db), '교인명부-' + CD.todayISO() + '.csv', 'text/csv;charset=utf-8'); toast('저장했습니다. 엑셀에서 열립니다'); }); break; case 'ics': download(R.ics(db, {}), '교인기념일-' + CD.todayISO() + '.ics', 'text/calendar;charset=utf-8'); toast('달력 파일을 저장했습니다'); break;
      case 'sheet-paste': openSheet('복사해 붙여 넣기', '<p class="confirm-text">엑셀에서 칸 이름이 있는 첫 줄까지 골라 복사한 뒤 붙여 넣으세요.</p>' + V.area('t', '', '여기에 붙여 넣기', 8, ' autofocus aria-label="붙여 넣은 명단"'), function (f) { if (!f.t.trim()) { toast('붙여 넣은 글이 없습니다'); return false; } setSheet(CD.Sheet.fromText(f.t)); }, { ok: '읽기' }); break; case 'sheet-form': download('\uFEFF세대주,이름,관계,직분,생년월일,음양,휴대폰,주소,교구,목장,부서,등록일,세례일,결혼기념일\r\n홍길동,홍길동,세대주,집사,1970-03-05,음,010-0000-0000,예시시 가나동 1,1교구,믿음목장,찬양팀,2001-05-06,2002-04-07,1998-05-23\r\n', '교인명부-양식.csv', 'text/csv;charset=utf-8'); toast('양식을 저장했습니다'); break;
      case 'imp-over': App.imp.over = v === '1'; render(); break; case 'imp-off': App.imp = null; render(true); break; case 'imp-go': if (!App.imp) break; y = App.imp; App.imp = null; withUndo(function (n) { return '새로 ' + n.add + '명, 이미 있던 분 ' + n.fix + '명을 읽었습니다'; }, function () { s.onboarded = true; return CD.Importer.apply(db, y.res, y.over); }); go('#/list'); break;
      case 'recv-open': unlock(x.env, function (o) { openObj(o, x.env); }); break; case 'recv-del': withUndo('지웠습니다', function () { db.got = db.got.filter(function (g) { return g !== x; }); }); break; case 'recv-print': if (App.opened) printHtml(R.shareHtml(App.opened)); break;
      case 'set-font': s.fontScale = Number(v); save(); applyLook(); render(); break; case 'set-theme': s.theme = v; save(); applyLook(); render(); break; case 'set-season': s.seasonMode = v; save(); applyLook(); render(); break; case 'set-ahead': s.ahead = Number(v); save(); render(); break; case 'set-lock-after': s.lock.after = Number(v); save(); render(); break; case 'change-pin': verifySheet('PIN 바꾸기', pinSheet); break;
      case 'backup': plainBackup(); break; case 'backup-enc': encBackup(); break; case 'persist': S.persist().then(function (r) { toast(r ? '이 기기에 오래 보관하도록 요청했습니다' : '이 브라우저는 요청을 받지 않았습니다. 홈 화면에 설치하면 더 안전합니다'); }); break; case 'sample': loadSample(); break;
      case 'reset': openSheet('모든 기록 지우기', '<p class="confirm-text">가정·교인·기념일·목양 메모를 모두 지웁니다. 먼저 백업 파일을 받아 두세요. 계속하려면 아래에 <b>삭제</b>라고 적어 주세요.</p><input class="input" name="w" autocomplete="off" aria-label="삭제라고 적기" autofocus>', function (f) { if ((f.w || '').trim() !== '삭제') { toast('"삭제"라고 적어 주세요'); return false; } var snap = snapshot(), n = CD.emptyDB(); n.settings = JSON.parse(JSON.stringify(s)); App.db = n; flush(); go('#/'); toast('모두 지웠습니다', '되돌리기', function () { restoreSnap(snap); }); }, { ok: '모두 지우기', danger: true }); break;
      case 'install': if (App.installPrompt) { App.installPrompt.prompt(); App.installPrompt.userChoice.then(function () { App.installPrompt = null; render(); }); } break;
    }
  }
  function onSheetAct(el) {
    var act = el.getAttribute('data-sheet-act'), id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub'), db = App.db, w = App.w, x, t; if (act === 'w-next') { if (w) { w.i++; w.redo(); } return; } if (act === 'vis-all') { var C = $$('#sheet [name="ids"]'), on = C.some(function (c) { return !c.checked; }); C.forEach(function (c) { c.checked = on; }); return; }
    if (/^w-/.test(act)) { if (!w) return; t = w.get(); closeSheet(); if (act === 'w-share') shareText('교인 명부', t).then(function (ok) { if (ok) sent(); }); else if (act === 'w-copy') copyText(t).then(copied).then(function (ok) { if (ok) sent(); }); else { location.href = 'sms:' + el.getAttribute('data-v') + (/iP(hone|ad)/.test(navigator.userAgent || '') ? '&' : '?') + 'body=' + encodeURIComponent(t); sent(); } return; }
    closeSheet(); if (/^ev-/.test(act)) { x = event(id, sub); if (!x) return; if (act === 'ev-words') later(function () { evWords(x); }); else if (act === 'ev-open') go('#/' + x.e.own + '/' + x.e.oid); else withUndo('표시를 지웠습니다', function () { db.care = db.care.filter(function (c) { return c !== x.done; }); }); return; } x = id ? find(id) : null; if (!x) return;
    switch (act) {
      case 'home-del': confirmSheet('가정 지우기', esc(CD.homeName(db, x)) + '의 주소와 기념일을 지웁니다. 식구는 "가정이 없는 분"으로 남습니다.', '지우기', function () { withUndo('지웠습니다', function () { CD.dropHome(db, x); }); go('#/list'); }, true); break;
      case 'person-del': confirmSheet('교인 지우기', esc(x.name) + '님의 정보, 기념일, 연락 기록을 모두 지웁니다. 옮기셨거나 별세하셨다면 지우지 말고 "상태"를 바꾸는 쪽이 좋습니다.', '지우기', function () { var h = x.homeId; withUndo('지웠습니다', function () { CD.dropPerson(db, x); }); go(h ? '#/h/' + h : '#/list'); }, true); break;
      case 'day-del': withUndo('지웠습니다', function () { db.days = db.days.filter(function (y) { return y !== x; }); }); break; case 'care-del': withUndo('지웠습니다', function () { db.care = db.care.filter(function (y) { return y !== x; }); }); break;
    }
  }

  /* ---------------------------------------------------------------- 입력 */
  var composing = false;
  function runSearch(el) { App.ui[el.id === 'recv-q' ? 'rq' : 'q'] = el.value; var pos = el.selectionStart, id = el.id; render(); var q = $('#' + id); if (!q) return; q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} }
  function isSearch(el) { return el.id === 'list-q' || el.id === 'recv-q'; }
  function onInput(e) { var el = e.target, k; if (!el.getAttribute) return; if (isSearch(el)) { if (!composing) runSearch(el); return; } if ((k = el.getAttribute('data-bind'))) { App.db.settings[k] = CD.line(el.value, 60); save(); } }
  function onChange(e) {
    var el = e.target, s = App.db.settings, act = el.getAttribute('data-act-change'), k; if (!act) return;
    if (act === 'open-file') { if (el.files[0]) openFile(el.files[0]); el.value = ''; } else if (act === 'sheet-file') { if (el.files[0]) readSheet(el.files[0]); el.value = ''; } else if (act === 'show') { s.show[el.getAttribute('data-k')] = el.checked; save(); }
    else if (act === 'imp-map') { if (!App.imp) return; k = el.getAttribute('data-k'); if (el.value === '') delete App.imp.g.map[k]; else App.imp.g.map[k] = Number(el.value); reImp(); render(); }
    else if (act === 'lock-toggle') { if (el.checked) { el.checked = false; pinSheet(); } else { el.checked = true; verifySheet('잠금 끄기', function () { App.db.settings.lock = { enabled: false, hash: '', salt: '', after: App.db.settings.lock.after }; flush(); render(); toast('잠금을 껐습니다'); }); } }
  }
  function onSubmit(e) {
    var form = e.target; if (form.closest('#sheet')) { e.preventDefault(); var fn = sheetSubmit; if (!fn) { closeSheet(); return; } var r = fn(formData(form)); if (r !== false && sheetSubmit === fn) closeSheet(); return; }
    var kind = form.getAttribute('data-form'); if (!kind) return; e.preventDefault(); var f = formData(form), s = App.db.settings;
    if (kind === 'onboard') { s.me = CD.line(f.me, 40); s.church = CD.line(f.church, 60); s.onboarded = true; flush(); S.persist(); render(true); toast('준비되었습니다. 가정을 더하거나 엑셀 명단을 가져오세요'); } else if (kind === 'hsearch') { App.ui.q = f.q || ''; go('#/list'); }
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
    if (root.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyLook);
    root.addEventListener('pagehide', function () { if (S.hasPending()) flush(); });
    S.on(function (k) { if (k === 'error') toast('저장하지 못했습니다. 저장 공간을 확인하고 백업 파일을 받아 두세요.'); });
    S.load().then(function (r) { App.db = r.data; applyLook(); if (App.db.settings.lock.enabled) showLock(); render(true); if (r.source === 'draft') { flush(); toast('초안 기록을 옮겼습니다: ' + counts(App.db)); } setupPWA(); });
  }
  App._test = { openObj: openObj, setSheet: setSheet };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

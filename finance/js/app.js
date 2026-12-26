/* =========================================================================
   교회 재정 1.0 — app (상태 · 라우터 · 이벤트 · 시트 · 사진 · 파일 · 잠금 · PWA)
   ========================================================================= */
(function (root) {
  'use strict';
  var FN = root.FN, esc = FN.esc, I = FN.icon, V = FN.Views, R = FN.Reports, X = FN.Exchange, S = FN.Store, F = V.field;
  var VERSION = '1.0.2';

  var App = FN.App = {
    VERSION: VERSION, db: FN.emptyDB(), season: null, seasonFixed: false, installPrompt: null, wide: false, route: { name: 'home', id: '', q: {} },
    ui: { allTodo: false, moreCounts: false, slot: 0, cat: 'tithe', personYear: 0, ledger: { month: FN.todayISO().slice(0, 7), fund: '', kind: 'all', q: '' }, spend: { f: 'all', q: '', more: false }, people: { q: '' }, bank: { tab: 'open' }, budget: { tab: 'now', kind: 'out', pct: '' }, rec: { year: FN.now().getMonth() < 6 ? FN.now().getFullYear() - 1 : FN.now().getFullYear(), rows: 'month' }, rep: { range: 'week' } }
  };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  App.storeLabel = function () { var m = S.mode(); return m === 'indexeddb' ? '이 기기' : m === 'localstorage' ? '이 기기 (브라우저 저장소)' : '임시 메모리(창을 닫으면 사라짐)'; };
  function save() { S.save(App.db); }
  function flush() { return S.flush(App.db).catch(function () {}); }
  function snapshot() { return JSON.stringify(App.db); }
  function restoreSnap(s) { var lock = App.db.settings.lock; App.db = FN.normalize(JSON.parse(s)); App.db.settings.lock = lock; flush(); applyLook(); render(); toast('되돌렸습니다'); }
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
    App.season = root.Liturgy.seasonOf(FN.now(), s.seasonMode === 'general' ? 'general' : 'creation'); App.seasonFixed = s.seasonMode === 'fixed';
    /* 앱 색은 css/face.css가 정하고, 절기 색은 작은 표시에만 */
    html.style.setProperty('--lit', App.season.band);
    html.style.setProperty('--lit-tint', App.season.tint);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#2B1B45' : '#4F2D82');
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
  var TABS = [['home', '#/', 'home', '홈'], ['counts', '#/counts', 'coins', '계수'], ['ledger', '#/ledger', 'passbook', '장부'], ['spend', '#/spend', 'receipt', '지출'], ['more', '#/more', 'more', '더보기']];
  var CTABS = [['home', '#/', 'coins', '계수'], ['more', '#/more', 'more', '더보기']];
  var ROUTES = { home: V.home, counts: V.counts, ledger: V.ledger, spend: V.spend, people: V.people, names: V.names, bank: V.bank, budget: V.budget, pledges: V.pledges, receipts: V.receipts, reports: V.reports, close: V.close, funds: V.funds, cats: V.cats, more: V.more, exchange: V.exchange, log: V.log, settings: V.settings, data: V.data, help: V.help };
  var COUNTER_OK = { home: 1, counts: 1, c: 1, more: 1, settings: 1, data: 1, help: 1 };
  function renderTabbar() {
    var one = App.db.settings.mode === 'counter', n = App.route.name, cur = one ? (n === 'home' || n === 'c' || n === 'counts' ? 'home' : 'more') : n === 'c' ? 'counts' : n === 'x' ? 'spend' : { home: 1, counts: 1, ledger: 1, spend: 1 }[n] ? n : 'more', todo = one ? 0 : FN.todo(App.db).length;
    $('#tabbar').innerHTML = (one ? CTABS : TABS).map(function (t) { return '<a href="' + t[1] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + I(t[2]) + '<span>' + t[3] + '</span>' + (t[0] === 'home' && todo ? '<b class="dot" aria-label="챙길 일 ' + todo + '가지">' + todo + '</b>' : '') + '</a>'; }).join('');
  }
  function render(top) {
    App.route = parseRoute(); var r = App.route, db = App.db, html, o; if (db.settings.mode === 'counter' && !COUNTER_OK[r.name]) return go('#/');
    if (r.name === 'c') { o = FN.byId(db.counts, r.id); if (!o) return go('#/counts'); html = V.countView(o); } else if (r.name === 'x') { o = FN.byId(db.exps, r.id); if (!o) return go('#/spend'); html = V.expView(o); } else if (r.name === 'p') { o = FN.byId(db.people, r.id); if (!o) return go('#/people'); html = V.personView(o); }
    else {
      if (r.name === 'spend' && FN.has({ ask: 1, ok: 1, proof: 1 }, r.q.f || '')) { App.ui.spend.f = r.q.f; App.ui.spend.q = ''; history.replaceState(null, '', '#/spend'); } if (r.name === 'ledger' && /^20\d{2}-(0[1-9]|1[0-2])$/.test(r.q.m || '')) { App.ui.ledger.month = r.q.m; App.ui.ledger.kind = 'all'; App.ui.ledger.q = ''; history.replaceState(null, '', '#/ledger'); }
      html = (FN.has(ROUTES, r.name) ? ROUTES[r.name] : V.home)();
    }
    var y = root.scrollY; $('#app').innerHTML = html; renderTabbar(); hydrate(); var h1 = $('#app h1'); document.title = (r.name === 'home' || !h1 ? '' : h1.textContent + ' · ') + '교회 재정'; root.scrollTo(0, top ? 0 : y);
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


  /* ---------------------------------------------------------------- 공통 조각 */
  function whyField(ph) { return F('까닭', V.inp('why', '', { ph: ph || '예: 금액을 잘못 적음', max: 200, focus: true })); }
  function needWhy(f) { if ((f.why || '').trim()) return true; toast('까닭을 적어 주세요'); return false; }
  function closedMsg(d) { toast(FN.fy(App.db, d) + '년은 마감했습니다. 고치려면 연말 마감에서 풀어 주세요'); return false; }
  function peopleList(db) { return '<datalist id="dl-people">' + db.people.filter(function (p) { return p.active; }).map(function (p) { return '<option value="' + esc(p.name) + '">' + esc([p.no ? p.no + '번' : '', p.group].filter(Boolean).join(' ')) + '</option>'; }).join('') + '</datalist>'; }
  /* 적은 글 → 명부의 사람 또는 이름 그대로 */
  function resolve(db, q) { var r = FN.findPerson(db, q); return r.hit ? { who: r.hit.id, guest: '' } : { who: '', guest: FN.text(q, 40), many: r.many.length }; }
  function catWire(d) { var c = $('[name="cat"]', d), f = $('[name="fund"]', d); if (c && f) c.addEventListener('change', function () { var k = FN.byId(App.db.cats, c.value); if (k) f.value = k.fund; }); }

  /* ---------------------------------------------------------------- 헌금 */
  function giveSheet(g, pre, then) {
    var db = App.db, o = g || Object.assign({ date: FN.lastSunday(), svc: db.settings.services[0], cat: App.ui.cat, who: '', guest: '', amt: 0, method: 'bank', note: '' }, pre || {}), c = FN.byId(db.cats, o.cat) || FN.catsOf(db, 'in', '')[0];
    var d = openSheet(g ? '헌금 고치기' : '헌금 적기', '<div class="row2">' + F('날짜', V.inp('date', o.date, { type: 'date' })) + F('금액', V.money('amt', o.amt, { focus: !g && !o.amt })) + '</div>' + F('드린 분 (비우면 무기명)', V.inp('who', g ? (g.who ? FN.personName(db, g.who) : g.guest) : o.guest || (o.who ? FN.personName(db, o.who) : ''), { list: 'dl-people', ph: '이름이나 봉투 번호' })) + peopleList(db) + F('항목', V.select('cat', V.catOpts(db, 'in', c.id), c.id)) + '<div class="row2">' + F('예배', V.select('svc', V.svcOpts(db, o.svc, '예배 없음'), o.svc)) + F('방법', V.select('method', FN.METHODS, o.method)) + '</div>' + F('기금', V.select('fund', V.fundOpts(db, o.fund || c.fund), o.fund || c.fund)) + F('메모', V.inp('note', o.note, { max: 200 })) + (g ? whyField() : ''), function (f) {
      if (!FN.isDate(f.date)) { toast('날짜를 골라 주세요'); return false; } if (!FN.amount(f.amt)) { toast('금액을 적어 주세요'); return false; } if (FN.isClosed(db, f.date) || (g && FN.isClosed(db, g.date))) return closedMsg(g ? g.date : f.date);
      var w = g && f.who === (g.who ? FN.personName(db, g.who) : g.guest) ? { who: g.who, guest: g.guest } : resolve(db, f.who), patch = { date: f.date, svc: f.svc, cat: f.cat, fund: f.fund, method: f.method, note: f.note, amt: f.amt, who: w.who, guest: w.guest };
      if (g) { if (!needWhy(f)) return false; withUndo(function (r) { return r && r.length ? '고쳤습니다. 고친 기록에 남았습니다' : '바뀐 것이 없습니다'; }, function () { return FN.editGive(db, g.id, patch, f.why); }); return; }
      withUndo((w.many ? '같은 이름이 여럿이라 명부와 잇지 않았습니다' : f.who && !w.who ? '적었습니다. 명부에 없는 이름입니다' : '적었습니다'), function () { var n = FN.touch(FN.normGive(Object.assign({ id: FN.uid('g'), createdAt: FN.nowIso() }, patch))); db.gives.push(n); if (then) then(n); });
    }, { ok: g ? '고치기' : '적기' }); catWire(d);
  }
  function rowSheet(k, id) {
    var db = App.db, x = FN.byId(k === 'give' ? db.gives : db.moves, id); if (!x) return; var closed = FN.rowClosed(db, k, x), logs = db.logs.filter(function (l) { return l.ref === id; }), info = k === 'give' ? [['날짜', FN.fmtMD(x.date)], ['드린 분', FN.whoOf(db, x)], ['항목', FN.catName(db, x.cat)], ['예배', x.svc], ['방법', FN.labelIn(FN.METHODS, x.method)], ['기금', FN.fundName(db, x.fund)], ['메모', x.note]] : [['날짜', FN.fmtMD(x.date)], ['어디서', FN.fundName(db, x.from)], ['어디로', FN.fundName(db, x.to)], ['메모', x.note]];
    openSheet(k === 'give' ? '헌금' : '기금 옮김', '<p class="x-amt"><b>' + FN.won(x.amt) + '</b></p><dl class="b-lines">' + info.filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' + (x['void'] ? '<p class="slot-warn">' + I('ban', 'sm') + '<span>' + esc(FN.fmtMD(x['void'].at)) + ' 취소: ' + esc(x['void'].why) + '</span></p>' : '') + (closed ? '<p class="hint">마감한 해라 고칠 수 없습니다.</p>' : '<div class="sheet-list">' + (x['void'] ? btn('row-restore', 'check', '되살리기', did(id, k)) : (k === 'give' ? btn('give-edit', 'edit', '고치기', did(id)) : '') + btn('row-void', 'ban', '취소하기', did(id, k), 'danger')) + '</div>') + logs.map(function (l) { return '<p class="hint">' + esc(FN.fmtDot(l.at) + ' ' + l.act + ': ' + l.what + (l.why ? ' (' + l.why + ')' : '')) + '</p>'; }).join(''), null);
  }
  function voidSheet(k, id) { openSheet('취소하기', '<p class="confirm-text">잔액에서 빠지고 "취소한 것"에 남습니다. 지워지지는 않습니다.</p>' + whyField('예: 두 번 적음'), function (f) { if (!needWhy(f)) return false; withUndo('취소했습니다', function () { return FN.voidRow(App.db, k, id, f.why); }); }, { ok: '취소하기', danger: true }); }
  function svcSheet(date, svc, bank) { var db = App.db, L = db.gives.filter(function (g) { return !g['void'] && g.date === date && g.svc === svc && (g.method === 'bank') === bank; }); openSheet(esc(FN.fmtShortW(date) + ' ' + (svc || '헌금')), '<p class="x-amt"><b>' + FN.won(FN.sum(L)) + '</b><small>' + L.length + '건' + (bank ? ' · 계좌이체' : '') + '</small></p><ul class="list panel">' + L.sort(function (a, b) { return b.amt - a.amt; }).map(function (g) { return '<li><button class="item" type="button" data-sheet-act="row-open" data-id="' + esc(g.id) + '" data-sub="give"><span class="main"><span class="title">' + esc(FN.whoOf(db, g)) + '</span><span class="meta">' + esc(FN.catName(db, g.cat)) + '</span></span><b class="num">' + FN.comma(g.amt) + '</b></button></li>'; }).join('') + '</ul>', null); }
  function moveSheet() { var db = App.db, fo = V.fundOpts(db, ''); openSheet('기금끼리 옮기기', F('날짜', V.inp('date', FN.todayISO(), { type: 'date' })) + '<div class="row2">' + F('어디서', V.select('from', fo, fo[0].k)) + F('어디로', V.select('to', fo, fo[1] ? fo[1].k : '')) + '</div>' + F('금액', V.money('amt', 0)) + F('까닭', V.inp('note', '', { ph: '예: 건축기금 적립' })), function (f) { if (f.from === f.to) { toast('서로 다른 기금을 골라 주세요'); return false; } if (!FN.amount(f.amt) || !FN.isDate(f.date)) { toast('날짜와 금액을 적어 주세요'); return false; } if (!f.note.trim()) { toast('까닭을 적어 주세요'); return false; } if (FN.isClosed(db, f.date)) return closedMsg(f.date); withUndo('옮겼습니다', function () { db.moves.push(FN.touch(FN.normMove(Object.assign({ id: FN.uid('m'), createdAt: FN.nowIso() }, f)))); FN.log(db, '기금 옮김', '', FN.fundName(db, f.from) + ' → ' + FN.fundName(db, f.to) + ' ' + FN.won(FN.amount(f.amt)), f.note); }); }, { ok: '옮기기' }); }

  /* ---------------------------------------------------------------- 계수 */
  function countSheet(c) {
    var db = App.db, s = db.settings, sun = FN.lastSunday();
    openSheet(c ? '날짜와 예배 고치기' : '계수 시작', F('날짜', V.inp('date', c ? c.date : sun, { type: 'date' })) + V.group('예배', V.radios('svc', V.svcOpts(db, c ? c.svc : ''), c ? c.svc : s.services[0])) + (c ? '' : F(s.mode === 'counter' ? '세는 분' : '첫째 분', V.inp('a', s.mode === 'counter' ? s.me : '', { list: 'dl-c2', ph: '예: 홍길동 집사' })) + (s.mode === 'counter' ? '' : F('둘째 분', V.inp('b', '', { list: 'dl-c2' })) + '<p class="hint">서로 가족이 아닌 두 분이 함께, 돌아가며 세는 것이 좋습니다.</p>') + '<datalist id="dl-c2">' + s.counters.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'), function (f) {
      if (!FN.isDate(f.date)) { toast('날짜를 골라 주세요'); return false; } if (FN.isClosed(db, f.date)) return closedMsg(f.date);
      var had = db.counts.filter(function (x) { return x !== c && x.date === f.date && x.svc === f.svc; })[0]; if (had) { toast('이미 있는 계수입니다', '열기', function () { go('#/c/' + had.id); }); return false; }
      if (c) { c.date = f.date; c.svc = f.svc; FN.touch(c); flush(); render(); toast('고쳤습니다'); return; } var n = FN.newCount(db, f); App.ui.slot = 0; flush(); go('#/c/' + n.id);
    }, { ok: c ? '고치기' : '시작하기' });
  }
  function patchCount(c, note) {
    var s = c.sheets[App.ui.slot], i = FN.sheetInfo(s); if (note) { var o = $('#sub-' + note); if (o) o.textContent = FN.comma(note * s.cash[note]); } var t = $('#ct-sum'); if (t) t.textContent = FN.won(i.counted); var q = $('#slot-' + App.ui.slot); if (q) q.textContent = FN.won(i.counted); $('#ct-foot').innerHTML = V.countFoot(App.db, c);
  }
  function postSheet(c) {
    var db = App.db, m = FN.compare(db, c), i = FN.sheetInfo(c.sheets[FN.pickOf(c)]), w = []; if (FN.isClosed(db, c.date)) return closedMsg(c.date);
    if (!m.ready) w.push('한 분만 세었습니다.'); else if (!m.same) w.push('두 분이 센 것이 ' + m.diffs.length + '곳 다릅니다.'); if (i.diff) w.push('센 돈과 봉투 합계가 ' + FN.won(Math.abs(i.diff)) + ' 다릅니다. 장부에는 봉투 합계가 올라갑니다.'); var both = c.sheets[0].items.length && c.sheets[1].items.length;
    openSheet('장부에 올리기', '<p class="x-amt"><b>' + FN.won(i.items) + '</b><small>' + c.sheets[FN.pickOf(c)].items.length + '건</small></p>' + (both ? V.group('어느 분의 봉투 내역을 올릴까요', V.radios('pick', [0, 1].map(function (k) { return { k: String(k), label: (c.sheets[k].by || (k ? '둘째 분' : '첫째 분')) + ' ' + FN.won(FN.sheetInfo(c.sheets[k]).items) }; }), String(c.pick))) : '') + (w.length ? '<p class="slot-warn">' + I('alert', 'sm') + '<span>' + w.join('<br>') + '</span></p>' + whyField('예: 100원짜리 하나 모자람') : ''), function (f) { if (w.length && !needWhy(f)) return false; if (both) c.pick = Number(f.pick) || 0; withUndo(function (r) { return r ? '장부에 ' + r.length + '건을 올렸습니다' : '올리지 못했습니다'; }, function () { return FN.postCount(db, c, f.why); }); }, { ok: '올리기' });
  }
  function countMore(c) { var done = c.state === 'done'; openSheet(esc(c.svc) + ' 계수', '<div class="sheet-list">' + btn('count-print', 'print', '계수서 인쇄', did(c.id)) + (App.db.settings.mode === 'counter' ? '' : btn('count-send', 'send', '이 계수를 파일로 보내기', did(c.id))) + (done ? (FN.isClosed(App.db, c.date) ? '' : btn('count-reopen', 'edit', '다시 열어 고치기', did(c.id))) : btn('count-edit', 'edit', '날짜와 예배 고치기', did(c.id)) + btn('count-del', 'trash', '이 계수 지우기', did(c.id), 'danger')) + '</div>', null); }
  function sendCount(c) {
    var slot = App.ui.slot, s = c.sheets[slot]; if (!FN.sheetInfo(s).started) { slot = 1 - slot; s = c.sheets[slot]; } if (!FN.sheetInfo(s).started) { toast('먼저 세어 주세요'); return; } var ok = FN.Security.available();
    openSheet('계수 파일 보내기', '<p class="x-amt"><b>' + FN.won(FN.sheetInfo(s).counted) + '</b><small>' + esc((s.by || '이름 없음') + ' · 봉투 ' + s.items.length + '개') + '</small></p><p class="confirm-text">봉투에 적힌 이름과 금액이 들어 있습니다. 회계에게만 직접 보내세요.</p>' + (ok ? F('암호 (회계와 미리 정한 숫자나 글자)', '<input class="input" name="p" type="text" autocomplete="off" maxlength="40" autofocus placeholder="4자 이상, 비우면 암호 없이">') : ''), function (f) {
      var p = (f.p || '').trim(); if (p && p.length < 4) { toast('암호는 4자 이상으로 적어 주세요'); return false; } var pk = X.countPack(App.db, c, slot), name = X.countFile(c, s.by);
      (p ? FN.Security.encryptJSON(pk, p) : Promise.resolve(pk)).then(function (o) { return shareFile(JSON.stringify(o), name, 'application/json'); }).then(function (r) { if (r) { c.sentAt = FN.nowIso(); save(); } });
    }, { ok: '파일 만들기' });
  }
  function openCountFile(p) {
    if (p.error) { toast(p.error); return; } var db = App.db, r = X.countPlan(db, p), i = FN.sheetInfo(r.sheet);
    if (r.done) { openSheet('이미 올린 계수', '<p class="confirm-text">' + esc(FN.fmtMD(p.date) + ' ' + p.svc) + ' 계수는 장부에 올렸거나 마감한 해의 것입니다. 바꾸려면 그 계수를 다시 열어 주세요.</p>', null); return; }
    openSheet('계수 파일 받기', '<p class="x-amt"><b>' + FN.won(i.counted) + '</b><small>' + esc(FN.fmtMD(p.date) + ' ' + p.svc + (p.by ? ' · ' + p.by : '')) + '</small></p><dl class="b-lines"><div><dt>봉투</dt><dd>' + r.sheet.items.length + '개 · ' + FN.won(i.items) + '</dd></div>' + (r.unknown ? '<div><dt>명부에 없는 이름</dt><dd>' + r.unknown + '건</dd></div>' : '') + (r.odd ? '<div><dt>항목을 몰라 첫 항목으로 둔 것</dt><dd>' + r.odd + '건</dd></div>' : '') + '</dl>' + (r.count ? r.slot < 0 ? V.group('두 자리가 모두 차 있습니다. 어느 분 것을 바꿀까요', V.radios('slot', [0, 1].map(function (k) { return { k: String(k), label: r.count.sheets[k].by || (k ? '둘째 분' : '첫째 분') }; }), '1')) : '<p class="hint">' + (r.again ? esc(p.by) + ' 님이 전에 보낸 것을 이 파일로 바꿉니다.' : '이 예배 계수의 ' + (r.slot ? '둘째' : '첫째') + ' 분 자리에 넣습니다.') + '</p>' : '<p class="hint">새 계수를 만들어 넣습니다.</p>'), function (f) { var slot = r.slot < 0 ? Number(f.slot) || 0 : r.slot, c; withUndo('계수를 받았습니다', function () { c = X.countApply(db, r, slot); App.ui.slot = slot; }); go('#/c/' + c.id); }, { ok: '받기' });
  }

  /* ---------------------------------------------------------------- 지출 */
  function linesHtml(L) { return L.map(function (l, i) { return '<div class="ln"><input class="input" name="lt' + i + '" value="' + esc(l.text) + '" placeholder="' + (i ? '내용' : '예: 조명 줄 4개') + '" maxlength="100" autocomplete="off" aria-label="내역 ' + (i + 1) + '">' + V.money('la' + i, l.amt, { attr: ' aria-label="내역 ' + (i + 1) + ' 금액"' }) + '</div>'; }).join(''); }
  function expSheet(x, pre, then) {
    var db = App.db, o = x || Object.assign({ date: FN.todayISO(), title: '', cat: 'x-etc', amt: 0, lines: [], payee: '', acct: '', by: '', method: 'bank', note: '', state: pre ? 'paid' : 'ask' }, pre || {}), c = FN.byId(db.cats, o.cat) || FN.catsOf(db, 'out', '')[0], L = o.lines.length ? o.lines.concat([{ text: '', amt: 0 }]) : [], pays = {}; db.exps.forEach(function (q) { if (q.payee) pays[q.payee] = 1; });
    var d = openSheet(x ? '지출 고치기' : '지출 적기', (x ? '' : V.group('어떤 지출인가요', V.radios('st', [{ k: 'ask', label: '앞으로 쓸 돈 (결의)' }, { k: 'paid', label: '이미 쓴 돈' }], o.state === 'paid' ? 'paid' : 'ask'))) + F('무엇에 쓰나요', V.inp('title', o.title, { ph: '예: 성탄 장식 재료', max: 100, focus: !x })) + '<div class="row2">' + F('금액', V.money('amt', o.amt)) + F(x && x.state === 'paid' ? '지급한 날' : '날짜', V.inp('date', x && x.state === 'paid' ? x.paidAt : o.date, { type: 'date' })) + '</div><div class="row2">' + F('항목', V.select('cat', V.catOpts(db, 'out', c.id), c.id)) + F('기금', V.select('fund', V.fundOpts(db, o.fund || c.fund), o.fund || c.fund)) + '</div>' + F('받는 곳', V.inp('payee', o.payee, { list: 'dl-pay', ph: '예: 예시상회', max: 60 })) + '<datalist id="dl-pay">' + Object.keys(pays).slice(-60).map(function (p) { return '<option value="' + esc(p) + '">'; }).join('') + '</datalist>' +
      '<details class="mg"' + (L.length ? ' open' : '') + '><summary>내역 나누어 적기·계좌·메모' + I('down', 'sm') + '</summary><div class="mg-in"><div id="lns">' + linesHtml(L.length ? L : [{ text: '', amt: 0 }, { text: '', amt: 0 }]) + '</div><button class="btn ghost" type="button" id="ln-add">' + I('plus', 'sm') + '한 줄 더</button><p class="hint">내역을 적으면 금액은 내역의 합계가 됩니다.</p>' + F('청구한 분', V.inp('by', o.by, { max: 40 })) + F('받는 계좌', V.inp('acct', o.acct, { ph: '은행과 계좌번호', max: 60 })) + F('지급 방법', V.select('method', FN.METHODS, o.method)) + F('메모', V.area('note', o.note, '', 2)) + '</div></details>' + (x && x.state === 'paid' ? whyField() : ''), function (f) {
        var lines = [], i; for (i = 0; ('lt' + i) in f; i++) if (f['lt' + i].trim() || FN.amount(f['la' + i])) lines.push({ text: f['lt' + i], amt: FN.amount(f['la' + i]) }); var amt = lines.length ? lines.reduce(function (n, l) { return n + l.amt; }, 0) : FN.amount(f.amt);
        if (!f.title.trim()) { toast('무엇에 쓰는지 적어 주세요'); return false; } if (!amt) { toast('금액을 적어 주세요'); return false; } if (!FN.isDate(f.date)) { toast('날짜를 골라 주세요'); return false; }
        var p = { title: f.title, amt: amt, lines: lines, cat: f.cat, fund: f.fund, payee: f.payee, by: f.by, acct: f.acct, method: f.method, note: f.note };
        if (x) { if (x.state === 'paid') { if (!needWhy(f)) return false; p.paidAt = f.date; if (FN.isClosed(db, f.date)) return closedMsg(f.date); } else p.date = f.date; withUndo(function (r) { return r && r.length ? '고쳤습니다' : r ? '바뀐 것이 없습니다' : '고치지 못했습니다'; }, function () { return FN.editExp(db, x.id, p, f.why); }); return; }
        var paid = f.st === 'paid'; if (paid && FN.isClosed(db, f.date)) return closedMsg(f.date); var snap = snapshot(), n = FN.addExp(db, Object.assign(p, { date: f.date, state: paid ? 'paid' : 'ask', paidAt: paid ? f.date : '', okAt: paid ? f.date : '' })); if (then) then(n); flush(); if (then) render(); else go('#/x/' + n.id); toast(paid ? '지출을 적었습니다. 영수증을 붙여 주세요' : '지출결의를 만들었습니다', '되돌리기', function () { if (!then) location.replace('#/spend'); restoreSnap(snap); });
      }, { ok: x ? '고치기' : '적기' });
    catWire(d); $('#ln-add', d).onclick = function () { var n = $$('.ln', d).length, t = document.createElement('div'); t.innerHTML = linesHtml(new Array(n + 1).fill({ text: '', amt: 0 })); $('#lns', d).appendChild(t.lastChild); };
  }
  function stepSheet(x, st) {
    var db = App.db; if (x.state === st || x['void']) return; var L = ['no', 'ask', 'ok', 'paid'], back = L.indexOf(st) < L.indexOf(x.state) && st !== 'no', done = function (o, msg) { withUndo(msg, function () { return FN.setExpState(db, x, st, o); }); };
    if (st === 'no') return openSheet('돌려보내기', whyField('예: 견적서가 필요함'), function (f) { if (!needWhy(f)) return false; done({ why: f.why }, '돌려보냈습니다'); }, { ok: '돌려보내기' });
    if (back) { if (x.state === 'paid') return openSheet('지급 되돌리기', '<p class="confirm-text">장부에서 빠지고 잔액이 다시 늘어납니다.</p>' + whyField('예: 아직 보내지 않음'), function (f) { if (!needWhy(f)) return false; done({ why: f.why }, '되돌렸습니다'); }, { ok: '되돌리기' }); return done({}, FN.labelIn(FN.XSTATES, st) + '(으)로 되돌렸습니다'); }
    if (st === 'ok') return openSheet('승인', F('승인한 분', V.inp('okBy', x.okBy || db.settings.pastor, { ph: '예: 홍길동 장로' })) + F('승인한 날', V.inp('okAt', FN.todayISO(), { type: 'date' })), function (f) { done({ okBy: f.okBy, okAt: FN.isDate(f.okAt) ? f.okAt : '' }, '승인했습니다'); }, { ok: '승인' });
    if (st === 'ask') return done({}, '다시 청구로 두었습니다');
    openSheet('지급', '<p class="x-amt"><b>' + FN.won(x.amt) + '</b><small>' + esc([x.payee, x.acct].filter(Boolean).join(' · ')) + '</small></p>' + (x.state === 'ask' ? '<p class="slot-warn">' + I('alert', 'sm') + '<span>아직 승인하지 않은 지출입니다.</span></p>' : '') + F('지급한 날', V.inp('paidAt', FN.todayISO(), { type: 'date' })) + F('지급 방법', V.select('method', FN.METHODS, x.method)), function (f) { if (!FN.isDate(f.paidAt)) { toast('날짜를 골라 주세요'); return false; } if (FN.isClosed(db, f.paidAt)) return closedMsg(f.paidAt); done(f, '지급했습니다. 장부에 올랐습니다'); }, { ok: '지급했어요' });
  }
  function spendSheet(p) {
    var db = App.db, plan = X.spendPlan(db, p), nw = plan.filter(function (q) { return q.on; }).length, lab = { 'new': '', same: '이미 받음', changed: '금액이 바뀜', locked: '금액이 다르지만 이미 승인·지급함' }, co = V.catOpts(db, 'out', ''), edu = co.filter(function (c) { return c.k === 'x-edu' || /교육/.test(c.label); })[0] || co[0];
    openSheet('교육부서 지출 받기', '<p class="confirm-text">청구로 들어옵니다. 승인과 지급은 여기서 합니다.</p><ul class="list panel pick-list">' + plan.map(function (q, i) { return '<li><label class="item"><span class="check big"><input type="checkbox" name="s' + i + '"' + (q.on ? ' checked' : ' disabled') + '><span></span></span><span class="main"><span class="title">' + esc(q.r.title) + '</span><span class="meta wrap">' + esc([q.r.dept, q.r.event, FN.fmtShort(q.r.date), lab[q.state]].filter(Boolean).join(' · ')) + '</span></span><b class="num">' + FN.comma(q.r.amt) + '</b></label></li>'; }).join('') + '</ul>' + F('어느 항목으로 적을까요', V.select('cat', co, edu.k)), function (f) { var on = plan.map(function (q, i) { return !!f['s' + i]; }); withUndo(function (n) { return n ? '지출 ' + n + '건을 받았습니다' : '받은 것이 없습니다'; }, function () { return X.spendApply(db, plan, on, f.cat); }); if (root.Family) Family.clearFrom('edu', 'finance'); go('#/spend'); }, { ok: nw ? '받기' : '확인' });
  }

  /* ---------------------------------------------------------------- 영수증 사진 */
  function addPhotos(b, camera) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; if (camera) inp.setAttribute('capture', 'environment'); else inp.multiple = true;
    inp.onchange = function () {
      var files = Array.prototype.slice.call(inp.files || [], 0, 12); if (!files.length) return; toast('사진을 저장하는 중…');
      Promise.all(files.map(function (f) { return shrink(f).catch(function () { return null; }); })).then(function (urls) {
        var map = {}, bad = urls.filter(function (u) { return !u; }).length; urls.forEach(function (u) { if (u) map[FN.uid('ph')] = u; }); var ids = Object.keys(map); if (!ids.length) { toast('사진을 읽지 못했습니다'); return; }
        return S.putPhotos(map).then(function () { withUndo('영수증 ' + ids.length + '장을 붙였습니다' + (bad ? ' (' + bad + '장은 읽지 못함)' : ''), function () { var cur = FN.byId(App.db.exps, b.id); if (!cur) return; ids.forEach(function (id) { cur.photos.push({ id: id, at: FN.nowIso() }); }); FN.touch(cur); }); }, function () { toast('저장 공간이 모자라 사진을 넣지 못했습니다'); });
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
  /* ---------------------------------------------------------------- 명부 */
  function personSheet(p, name, then) {
    var db = App.db, o = p || { name: name || '', no: FN.nextNo(db), group: '', addr: '', note: '', active: true };
    openSheet(p ? '교인 고치기' : '교인 더하기', F('이름과 직분', V.inp('name', o.name, { ph: '예: 홍길동 집사', focus: !p, max: 40 })) + '<div class="row2">' + F('봉투 번호', V.inp('no', o.no, { mode: 'numeric', max: 12 })) + F('소속', V.inp('group', o.group, { ph: '예: 1남선교회', max: 40 })) + '</div>' + F('주소 (기부금 영수증에 들어감)', V.inp('addr', o.addr, { max: 200 })) + F('메모', V.area('note', o.note, '', 2)) + (p ? V.toggle('active', '지금 함께하고 있어요', '', o.active) : '') + '<p class="hint">주민등록번호는 적지 마세요. 적어도 저장하지 않습니다.</p>', function (f) {
      if (!f.name.trim()) { toast('이름을 적어 주세요'); return false; } var no = f.no.trim(), dup = no && db.people.filter(function (q) { return q !== p && q.no === no; })[0]; if (dup) { toast(no + '번은 ' + dup.name + ' 님이 쓰고 있습니다'); return false; }
      withUndo(p ? '고쳤습니다' : f.name.trim() + ' 님을 더했습니다', function () { if (p) { p.name = FN.text(f.name, 40); p.no = FN.text(no, 12); p.group = FN.text(f.group, 40); p.addr = FN.text(f.addr, 200); p.note = FN.text(f.note, 300); p.active = !!f.active; FN.touch(p); } else { var n = FN.touch(FN.normPerson(Object.assign({ id: FN.uid('p') }, f, { active: true }))); db.people.push(n); if (then) then(n); } });
    }, { ok: p ? '저장' : '더하기', extra: p && !db.gives.some(function (g) { return g.who === p.id; }) ? btn('person-del', 'trash', '명부에서 지우기', did(p.id), 'danger') : '' });
  }
  function pastePeople() { openSheet('한꺼번에 넣기', '<p class="confirm-text">한 줄에 한 분씩, 번호 · 이름 · 소속 · 주소 차례로 적거나 엑셀에서 복사해 붙이세요. 번호는 없어도 됩니다.</p>' + V.area('t', '', '12\t홍길동 집사\t1남선교회\t예시시 …', 8), function (f) { var L = FN.parsePeople(f.t); if (!L.length) { toast('넣을 이름이 없습니다'); return false; } withUndo(function (r) { return r.added + '명을 더했습니다' + (r.same ? ' (이미 있는 ' + r.same + '명은 뺌)' : ''); }, function () { return FN.addPeople(App.db, L); }); }, { ok: '넣기' }); }
  function linkName(name) {
    var db = App.db, key = FN.nameKey(name), L = db.people.filter(function (p) { return FN.nameKey(p.name) === key; }).concat(FN.suggest(db, name.slice(0, 1), 8)).filter(function (p, i, a) { return a.indexOf(p) === i; });
    openSheet('“' + esc(name) + '” 잇기', (L.length ? '<ul class="list panel">' + L.map(function (p) { return '<li><button class="item" type="button" data-sheet-act="name-to" data-id="' + esc(p.id) + '" data-v="' + esc(name) + '"><span class="env-no">' + esc(p.no || '-') + '</span><span class="main"><span class="title">' + esc(p.name) + '</span><span class="meta">' + esc(p.group) + '</span></span></button></li>'; }).join('') + '</ul>' : '') + F('명부에서 찾기', V.inp('q', '', { list: 'dl-people', ph: '이름이나 번호' })) + peopleList(db) + btn('name-new', 'userplus', '새 교인으로 더하기', ' data-v="' + esc(name) + '"'), function (f) { var r = FN.findPerson(db, f.q); if (!r.hit) { toast('명부에서 한 분을 찾지 못했습니다'); return false; } nameTo(name, r.hit.id); }, { ok: '이 분과 잇기' });
  }
  function nameTo(name, id) { var db = App.db; withUndo(function (n) { return n + '건을 ' + FN.personName(App.db, id) + ' 님과 이었습니다'; }, function () { var n = 0; db.gives.forEach(function (g) { if (g.guest && FN.bare(g.guest) === FN.bare(name) && !g['void'] && !FN.isClosed(db, g.date)) { g.who = id; g.guest = ''; FN.touch(g); n++; } }); db.counts.forEach(function (c) { c.sheets.forEach(function (s) { s.items.forEach(function (i) { if (i.guest && FN.bare(i.guest) === FN.bare(name)) { i.who = id; i.guest = ''; } }); }); }); if (n) FN.log(db, '이름 이음', id, '"' + name + '" ' + n + '건 → ' + FN.personName(db, id), ''); return n; }); }

  /* ---------------------------------------------------------------- 통장 */
  function takeBank(rows) {
    if (!rows.length) { toast('읽을 줄이 없습니다'); return; } var m = FN.BankFile.guess(rows); if (m) return bankPreview(FN.BankFile.build(rows, m));
    var hi = 0, w = 0; rows.slice(0, 25).forEach(function (r, i) { var n = r.filter(Boolean).length; if (n > w) { w = n; hi = i; } }); var o = rows[hi].map(function (c, i) { return { k: i, label: (i + 1) + '번째 칸: ' + String(c || '(빈칸)').slice(0, 16) }; }), no = [{ k: -1, label: '없음' }].concat(o);
    openSheet('어느 칸인지 알려 주세요', '<p class="confirm-text">머리줄을 알아보지 못했습니다.</p>' + F('날짜', V.select('date', o, 0)) + F('들어온 돈', V.select('in', no, -1)) + F('나간 돈', V.select('out', no, -1)) + F('내용', V.select('text', no, -1)), function (f) { if (f['in'] === '-1' && f.out === '-1') { toast('들어온 돈이나 나간 돈 칸을 골라 주세요'); return false; } var b = FN.BankFile.build(rows, { head: hi - 1, date: +f.date, 'in': +f['in'], out: +f.out, amt: -1, kind: -1, text: +f.text < 0 ? [] : [+f.text] }); later(function () { bankPreview(b); }); }, { ok: '다음' });
  }
  function bankPreview(b) {
    var L = b.rows, i = 0, o = 0; if (!L.length) { toast('날짜와 금액이 있는 줄을 찾지 못했습니다'); return; } L.forEach(function (r) { if (r.amt > 0) i += r.amt; else o -= r.amt; }); var d = L.map(function (r) { return r.date; }).sort();
    openSheet('거래내역 넣기', '<dl class="b-lines"><div><dt>기간</dt><dd>' + FN.fmtDot(d[0]) + ' ~ ' + FN.fmtDot(d[d.length - 1]) + '</dd></div><div><dt>줄</dt><dd>' + L.length + '줄</dd></div><div><dt>들어온 돈</dt><dd class="in">' + FN.won(i) + '</dd></div><div><dt>나간 돈</dt><dd class="out">' + FN.won(o) + '</dd></div></dl><p class="hint">맞는지 보고 넣으세요. 짝이 분명한 줄은 저절로 잇습니다.' + (b.bad ? ' 날짜가 없는 ' + b.bad + '줄은 뺐습니다.' : '') + '</p>', function () { withUndo(function (r) { return r.add.added + '줄을 넣고 ' + r.n + '줄을 이었습니다' + (r.add.same ? ' (이미 있던 ' + r.add.same + '줄은 뺌)' : ''); }, function () { var r = FN.BankFile.add(App.db, L), n = FN.autoMatch(App.db); App.ui.bank.tab = 'open'; return { add: r, n: n }; }); go('#/bank'); }, { ok: '넣기' });
  }
  function bankPick(b) { var db = App.db, used = FN.linked(db), L = FN.ledgerSide(db).filter(function (s) { return !used[s.k + ':' + s.id] && s.amt * b.amt > 0 && Math.abs(FN.daysBetween(s.date, b.date)) <= 31; }).sort(function (x, y) { return Math.abs(FN.daysBetween(x.date, b.date)) - Math.abs(FN.daysBetween(y.date, b.date)); }).slice(0, 80); if (!L.length) { toast('이을 만한 장부 줄이 없습니다'); return; } openSheet('장부에서 찾기', '<p class="confirm-text">' + esc(b.text) + ' <b>' + FN.won(b.amt) + '</b><br>여럿을 골라 합계를 맞출 수도 있습니다.</p><ul class="list panel pick-list">' + L.map(function (s) { return '<li><label class="item"><span class="check big"><input type="checkbox" data-multi name="l" value="' + s.k + ':' + esc(s.id) + '"><span></span></span><span class="main"><span class="title">' + esc(s.text) + '</span><span class="meta">' + FN.fmtShortW(s.date) + '</span></span><b class="num">' + FN.comma(Math.abs(s.amt)) + '</b></label></li>'; }).join('') + '</ul>', function (f) { var pick = (f.l || []), t = 0; if (!pick.length) { toast('줄을 골라 주세요'); return false; } L.forEach(function (s) { if (pick.indexOf(s.k + ':' + s.id) >= 0) t += s.amt; }); if (t !== b.amt) { toast('고른 합계가 ' + FN.won(t) + '이라 통장과 맞지 않습니다'); return false; } linkBank(b, pick.map(function (p) { var i = p.indexOf(':'); return { k: p.slice(0, i), id: p.slice(i + 1) }; })); }, { ok: '잇기' }); }
  function linkBank(b, links) { withUndo('이었습니다', function () { b.links = links; b.skip = ''; links.forEach(function (l) { if (l.k === 'count') { var c = FN.byId(App.db.counts, l.id); if (c) c.bankAt = b.date; } }); }); }
  function bankAdd(b) { var db = App.db, live = function (k) { return function (n) { FN.byId(App.db.banks, b.id).links = [{ k: k, id: n.id }]; }; }; if (FN.isClosed(db, b.date)) return closedMsg(b.date); if (b.amt > 0) { var hit = db.people.filter(function (p) { var k = FN.nameKey(p.name); return k.length > 1 && FN.bare(b.text).indexOf(k) >= 0; }), it = /이자/.test(b.text), cat = it && FN.byId(db.cats, 'interest') ? 'interest' : App.ui.cat; giveSheet(null, { date: b.date, amt: b.amt, method: 'bank', svc: '', cat: cat, who: hit.length === 1 ? hit[0].id : '', guest: '', note: hit.length === 1 ? '' : b.text }, live('give')); } else expSheet(null, { date: b.date, amt: -b.amt, title: b.text, method: 'bank', state: 'paid' }, live('exp')); }

  /* ---------------------------------------------------------------- 기금·항목·예산·작정 */
  function fundSheet(f0) { var db = App.db; openSheet(f0 ? '기금 이름' : '기금 더하기', F('이름', V.inp('name', f0 ? f0.name : '', { ph: '예: 장학기금', max: 30, focus: true })) + (f0 ? V.toggle('hidden', '고르는 목록에서 숨기기', '기록과 잔액은 그대로 남습니다', f0.hidden) : ''), function (f) { if (!f.name.trim()) { toast('이름을 적어 주세요'); return false; } withUndo('저장했습니다', function () { if (f0) { f0.name = FN.text(f.name, 30); f0.hidden = !!f.hidden; } else db.funds.push({ id: FN.uid('f'), name: FN.text(f.name, 30), opening: 0, hidden: false }); }); }); }
  function catSheet(c) { var db = App.db, o = c || { kind: 'in', name: '', fund: db.funds[0].id, deduct: true, hidden: false }; openSheet(c ? '항목 고치기' : '항목 더하기', (c ? '' : V.radios('kind', [{ k: 'in', label: '헌금·수입' }, { k: 'out', label: '지출' }], 'in')) + F('이름', V.inp('name', o.name, { max: 30, focus: !c })) + F('보통 어느 기금', V.select('fund', V.fundOpts(db, o.fund), o.fund)) + (o.kind === 'in' ? V.toggle('deduct', '기부금 영수증에 넣기', '참가비·식대처럼 값을 치른 돈은 끄세요', o.deduct) : '') + (c ? V.toggle('hidden', '고르는 목록에서 숨기기', '지난 기록은 그대로입니다', o.hidden) : ''), function (f) { if (!f.name.trim()) { toast('이름을 적어 주세요'); return false; } withUndo('저장했습니다', function () { if (c) { if (c.kind === 'in' && c.deduct !== !!f.deduct) FN.log(db, '항목 바꿈', c.id, c.name + ' 영수증에 ' + (f.deduct ? '넣음' : '안 넣음'), ''); c.name = FN.text(f.name, 30); c.fund = f.fund; c.deduct = c.kind === 'in' && !!f.deduct; c.hidden = !!f.hidden; } else db.cats.push({ id: FN.uid('k'), kind: f.kind === 'out' ? 'out' : 'in', name: FN.text(f.name, 30), fund: f.fund, deduct: f.kind !== 'out' && !!f.deduct, hidden: false }); }); }); }
  function budgetSet(id) { var db = App.db, y = db.settings.year, c = FN.byId(db.cats, id); if (db.closes[y]) return closedMsg(FN.yearRange(y, db.settings.fyStart).to); openSheet(esc(c.name) + ' ' + y + '년 예산', F('금액', V.money('amt', (db.budgets[y] || {})[id] || 0, { focus: true })), function (f) { withUndo('예산을 적었습니다', function () { var b = db.budgets[y] = db.budgets[y] || {}, was = b[id] || 0, n = FN.amount(f.amt); if (n) b[id] = n; else delete b[id]; if (was && was !== n) FN.log(db, '예산 고침', id, y + '년 ' + c.name + ' ' + FN.won(was) + ' → ' + FN.won(n), ''); }); }); }
  function pledgeSheet(p) { var db = App.db, o = p || { year: FN.now().getFullYear(), who: '', fund: db.funds[1] ? db.funds[1].id : db.funds[0].id, label: '', target: 0 }; openSheet(p ? '작정 고치기' : '작정 더하기', F('누구의 작정인가요 (비우면 온 교회)', V.inp('who', o.who ? FN.personName(db, o.who) : '', { list: 'dl-people', ph: '이름이나 봉투 번호' })) + peopleList(db) + '<div class="row2">' + F('기금', V.select('fund', V.fundOpts(db, o.fund), o.fund)) + F('해', V.inp('year', o.year, { mode: 'numeric', max: 4 })) + '</div>' + F('작정한 금액', V.money('target', o.target)) + F('이름 (선택)', V.inp('label', o.label, { ph: '예: 2027 선교 작정', max: 60 })), function (f) { var w = f.who.trim() ? FN.findPerson(db, f.who).hit : null; if (f.who.trim() && !w) { toast('명부에서 한 분을 찾지 못했습니다'); return false; } if (!FN.amount(f.target)) { toast('금액을 적어 주세요'); return false; } withUndo('저장했습니다', function () { var n = FN.normPledge({ id: p ? p.id : FN.uid('d'), who: w ? w.id : '', fund: f.fund, year: Number(f.year), target: f.target, label: f.label }); if (p) Object.assign(p, n); else db.pledges.push(n); }); }, { extra: p ? btn('pledge-del', 'trash', '지우기', did(p.id), 'danger') : '' }); }

  /* ---------------------------------------------------------------- 영수증·보고 */
  function printRec(list, again) {
    var db = App.db, y = App.ui.rec.year; if (!list.length) return; if (!db.settings.church) { toast('설정에서 교회 이름을 먼저 적어 주세요'); return; }
    openSheet('기부금 영수증 인쇄', '<p class="confirm-text">' + list.length + '명 · ' + FN.won(list.reduce(function (n, r) { return n + r.total; }, 0)) + (again ? '<br>이미 발급한 번호 그대로 다시 냅니다.' : '') + '</p>' + F('발급일', V.inp('day', FN.todayISO(), { type: 'date' })) + '<p class="hint">일련번호를 매기고 발급 명세에 적습니다. 인쇄한 뒤 주민등록번호를 손으로 적고 도장을 찍어 주세요. 앞면 양식만 인쇄하니, 뒷면 작성방법은 홈택스 서식을 함께 보세요.</p>', function (f) { list.forEach(function (r) { if (!r.issued || r.changed) r.issued = FN.issueReceipt(db, r, y); }); flush(); render(); var day = FN.isDate(f.day) ? f.day : FN.todayISO(); printHtml(list.map(function (r) { return R.receiptHtml(db, r, y, { rows: App.ui.rec.rows, day: day }); }).join('')); }, { ok: '인쇄하기' });
  }
  function bulletinSheet() {
    var db = App.db, sun = FN.lastSunday(), near = !!(root.Family && Family.here());
    openSheet('헌금 보고를 주보로', '<p class="confirm-text">항목별 합계만 나갑니다. 헌금하신 분의 이름, 건수, 한 분씩의 금액은 보내지 않습니다.</p><div class="row2">' + F('이날부터', V.inp('a', FN.addDays(sun, -6), { type: 'date' })) + F('이날까지', V.inp('b', sun, { type: 'date' })) + '</div>', function (f) {
      if (!FN.isDate(f.a) || !FN.isDate(f.b) || f.a > f.b) { toast('기간을 확인해 주세요'); return false; } var p = X.offeringPack(db, f.a, f.b); if (!p.reports.length) { toast('그 기간에 적은 헌금이 없습니다'); return false; }
      if (near && Family.sendFrom('finance', 'bulletin', p)) { toast(FN.won(p.reports[0].total) + ' 보고를 보냈습니다. 주보 만들기를 열면 받습니다', '열기', function () { location.href = '../bulletin/'; }); return; } shareFile(JSON.stringify(p), '헌금보고-' + f.b + '.offering.json', 'application/json');
    }, { ok: near ? '이 기기의 주보 만들기로 보내기' : '파일로 보내기' });
  }

  /* ---------------------------------------------------------------- 잠금 */
  var hiddenAt = 0, locked = false;
  function showLock() {
    if (!App.db.settings.lock.enabled) return; locked = true; closeSheet();
    var el = $('#lock'); el.hidden = false; document.body.classList.add('is-locked');
    el.innerHTML = '<div class="lock-box"><div class="lock-mark">' + I('lock', 'lg') + '</div><h2>교회 재정</h2><p>PIN을 입력해 주세요</p><form id="lock-form" autocomplete="off"><input class="input pin" id="pin-in" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" aria-label="PIN" autocomplete="off"><button class="btn primary block" type="submit">열기</button></form><p class="lock-msg" id="lock-msg" role="alert"></p><button class="btn ghost" type="button" id="pin-forgot">PIN을 잊었어요</button></div>';
    setTimeout(function () { var p = $('#pin-in'); if (p) p.focus(); }, 50);
    $('#lock-form').onsubmit = function (e) {
      e.preventDefault(); e.stopPropagation();
      FN.Security.verifyPin($('#pin-in').value, App.db.settings.lock).then(function (ok) {
        if (ok) { locked = false; el.hidden = true; el.innerHTML = ''; document.body.classList.remove('is-locked'); }
        else { $('#lock-msg').textContent = 'PIN이 맞지 않습니다'; $('#pin-in').value = ''; var b = $('.lock-box'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
      });
    };
    $('#pin-forgot').onclick = function () {
      $('#lock-msg').innerHTML = 'PIN은 이 기기에만 있어 되찾을 수 없습니다. 백업 파일이 있다면 모든 기록을 지운 뒤 복원할 수 있습니다. <button class="btn danger" type="button" id="pin-wipe">모든 기록 지우기</button>';
      $('#pin-wipe').onclick = function () { if (!root.confirm('이 기기의 교회 재정 기록과 영수증 사진을 모두 지웁니다. 되돌릴 수 없습니다. 계속할까요?')) return; App.db = FN.emptyDB(); flush().then(function () { return S.cleanPhotos(App.db); }).then(function () { location.reload(); }); };
    };
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); if (S.hasPending()) flush(); }
    else if (hiddenAt && App.db.settings.lock.enabled && !locked && Date.now() - hiddenAt > App.db.settings.lock.after * 60000) showLock();
  });
  function pinSheet() {
    if (!FN.Security.available()) { toast('이 브라우저에서는 잠금을 쓸 수 없습니다. https 주소에서 열어 주세요'); return; }
    var p = function (n, f) { return '<input class="input pin" type="password" name="' + n + '" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="new-password"' + (f ? ' autofocus' : '') + '>'; };
    openSheet('PIN 정하기', '<p class="confirm-text">숫자 4~8자리. 잊으면 되찾을 수 없으니 꼭 기억해 두세요.</p>' + F('새 PIN', p('a', true)) + F('한 번 더', p('b')), function (f) {
      if (!/^\d{4,8}$/.test(f.a || '')) { toast('숫자 4~8자리로 정해 주세요'); return false; } if (f.a !== f.b) { toast('두 번 입력한 PIN이 다릅니다'); return false; }
      FN.Security.hashPin(f.a).then(function (r) { App.db.settings.lock = { enabled: true, hash: r.hash, salt: r.salt, after: App.db.settings.lock.after || 5 }; flush(); render(); toast('PIN 잠금을 켰습니다'); });
    }, { ok: 'PIN 저장' });
  }
  function verifySheet(title, then) { openSheet(title, F('지금 PIN', '<input class="input pin" type="password" name="p" inputmode="numeric" maxlength="8" autocomplete="off" autofocus>'), function (f) { FN.Security.verifyPin(f.p || '', App.db.settings.lock).then(function (ok) { if (ok) later(then); else toast('PIN이 맞지 않습니다'); }); }, { ok: '확인' }); }

  /* ---------------------------------------------------------------- 백업·복원 */
  function backupName(e) { return '교회재정-' + (e ? '암호백업-' : '백업-') + FN.todayISO() + '.json'; }
  function withBackup(fn) { return S.allPhotos(App.db).then(function (m) { return fn(R.backupObj(App.db, m)); }).then(function (ok) { if (ok !== false) { App.db.settings.lastBackupAt = FN.nowIso(); flush(); render(); } }, function () { toast('백업 파일을 만들지 못했습니다'); }); }
  function plainBackup(share) { var run = function () { withBackup(function (o) { var t = JSON.stringify(o); if (share) return shareFile(t, backupName(), 'application/json'); download(t, backupName(), 'application/json'); toast('백업 파일을 저장했습니다'); }); }; if (App.db.settings.lock.enabled) confirmSheet('암호 없는 백업', '이 파일은 누구나 열어 볼 수 있습니다. 잠금을 쓰고 계시니 "암호 걸어 백업"을 권합니다.', '그래도 암호 없이 받기', run); else run(); }
  function encBackup() {
    if (!FN.Security.available()) { toast('이 브라우저에서는 암호 백업을 쓸 수 없습니다. https 주소에서 열어 주세요'); return; }
    openSheet('암호 걸어 백업', '<p class="confirm-text">비밀번호를 잊으면 이 백업은 누구도 열 수 없습니다. 6자 이상으로 정해 주세요.</p>' + F('비밀번호', '<input class="input" type="password" name="a" autocomplete="new-password" autofocus>') + F('한 번 더', '<input class="input" type="password" name="b" autocomplete="new-password">'), function (f) {
      if ((f.a || '').length < 6) { toast('6자 이상으로 정해 주세요'); return false; } if (f.a !== f.b) { toast('두 번 입력한 비밀번호가 다릅니다'); return false; }
      withBackup(function (o) { return FN.Security.encryptJSON(o, f.a).then(function (env) { download(JSON.stringify(env), backupName(true), 'application/json'); toast('암호 백업을 저장했습니다'); }); });
    }, { ok: '암호 백업 저장' });
  }
  function counts(db) { return '헌금 ' + db.gives.length + ', 지출 ' + db.exps.length + ', 교인 ' + db.people.length; }
  function replaceWith(next, msg, photos) {
    var run = function () {
      var snap = snapshot(), cur = App.db; S.putPhotos(photos || {}).then(function () { next.settings.lock = cur.settings.lock; next.settings.onboarded = true; App.db = next; flush(); applyLook(); go('#/'); toast(msg, '되돌리기', function () { restoreSnap(snap); }); }, function () { toast('저장 공간이 모자라 사진을 넣지 못했습니다. 기록은 그대로입니다'); });
    };
    if (!FN.hasData(App.db)) return run();
    confirmSheet('파일 내용으로 바꾸기', '지금 기록: ' + counts(App.db) + '<br>파일: ' + counts(next) + '<br><br>지금 기록을 파일 내용으로 바꿉니다. 바로 뒤에는 되돌릴 수 있습니다.', '바꾸기', run, true);
  }
  function openObj(obj) {
    if (FN.Security.isEncrypted(obj)) {
      openSheet('암호가 걸린 파일', F('파일을 만들 때 정한 암호', '<input class="input" type="password" name="pass" autocomplete="off" autofocus>'), function (f) { FN.Security.decryptJSON(obj, f.pass || '').then(function (p) { later(function () { openObj(p); }); }, function () { toast('암호가 맞지 않습니다'); }); }, { ok: '열기' }); return;
    }
    var q; if ((q = X.readCount(obj))) return openCountFile(q); if ((q = X.readSpend(obj))) { if (q.list.length) spendSheet(q); else toast('받을 지출이 없습니다'); return; }
    if ((q = X.readSetup(App.db, obj))) { if (q.error) { toast(q.error); return; } return confirmSheet('계수 준비 파일', '예배 ' + q.services.length + '가지와 헌금 항목 ' + q.cats.length + '가지를 회계와 똑같이 맞춥니다.', '맞추기', function () { withUndo('맞췄습니다', function () { X.setupApply(App.db, q); if (!App.db.settings.onboarded) { App.db.settings.mode = 'counter'; App.db.settings.onboarded = true; } }); }); }
    var b = R.readBackup(obj); if (b) return replaceWith(b.db, '복원했습니다' + (b.lost ? ' (사진 ' + b.lost + '장은 파일에 없었습니다)' : ''), b.photos);
    var d = FN.Draft.convert(obj);
    if (d) { if (d.allSample) { toast('손대지 않은 예시 기록만 있어 옮길 것이 없습니다'); return; } return replaceWith(d.db, '초안 기록을 옮겼습니다: ' + counts(d.db) + (d.skipped ? ' (예시 ' + d.skipped + '건은 뺌)' : '')); }
    toast('교회 재정에서 여는 파일이 아닙니다');
  }
  function openFile(file) { readFile(file).then(function (t) { var o; try { o = JSON.parse(t.replace(/^\uFEFF/, '')); } catch (e) { toast('파일을 읽지 못했습니다'); return; } openObj(o); }, function () { toast('파일을 읽지 못했습니다'); }); }
  function loadSample() { var run = function () { var snap = snapshot(), lock = App.db.settings.lock; App.db = FN.Sample.build(); App.db.settings.lock = lock; flush(); applyLook(); go('#/'); toast('예시를 불러왔습니다 (모두 가상)', '되돌리기', function () { restoreSnap(snap); }); }; if (FN.hasData(App.db)) confirmSheet('예시 기록', '지금 기록을 가상의 예시로 바꿉니다. 바로 뒤에는 되돌릴 수 있습니다.', '예시 불러오기', run, true); else run(); }

  /* ---------------------------------------------------------------- click */
  function find(list, id) { return FN.byId(App.db[list], id); }
  function setUi(o, k, v) { o[k] = v; render(); }
  function csvSave(t, n) { download(t, R.safeName(n) + '.csv', 'text/csv;charset=utf-8'); toast('파일을 저장했습니다. 엑셀에서 열립니다'); }
  function onClick(e) {
    var sa = e.target.closest('[data-sheet-act]'); if (sa) return onSheetAct(sa); if (e.target.closest('[data-close]')) { closeSheet(); return; }
    var el = e.target.closest('[data-act]'); if (!el || el.disabled) return; var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub'), v = el.getAttribute('data-v'), db = App.db, s = db.settings, u = App.ui, y = s.year, x, c;
    switch (act) {
      case 'all-todo': u.allTodo = !u.allTodo; render(); break;
      case 'new-count': countSheet(null); break; case 'new-give': giveSheet(null); break; case 'new-exp': expSheet(null); break;
      case 'ledger-add': openSheet('무엇을 적을까요', '<div class="sheet-list">' + btn('go-give', 'plus', '헌금') + btn('go-exp', 'receipt', '지출') + btn('go-move', 'swap', '기금끼리 옮기기') + '</div>', null); break; case 'new-move': moveSheet(); break;
      case 'svc-open': svcSheet(el.getAttribute('data-date'), v, el.getAttribute('data-bank') === '1'); break; case 'row-open': rowSheet(el.getAttribute('data-k'), id); break;
      /* 계수 */
      case 'more-counts': u.moreCounts = true; render(); break; case 'slot': u.slot = Number(v); render(); break;
      case 'note-step': if ((c = find('counts', id)) && c.state !== 'done') { var sh = c.sheets[u.slot], n = Math.max(0, (sh.cash[v] || 0) + Number(el.getAttribute('data-n'))); sh.cash[v] = n; FN.touch(c); var i = $('input[data-count="cash"][data-v="' + v + '"]'); if (i) i.value = n || ''; save(); patchCount(c, Number(v)); } break;
      case 'item-del': if ((c = find('counts', id)) && c.state !== 'done') withUndo('뺐습니다', function () { c.sheets[u.slot].items = c.sheets[u.slot].items.filter(function (q) { return q.id !== sub; }); FN.touch(c); }); break;
      case 'fill-loose': if ((c = find('counts', id)) && c.state !== 'done') { var p = FN.pickOf(c), d = FN.sheetInfo(c.sheets[p]).diff, k = FN.byId(db.cats, 'sunday') || FN.catsOf(db, 'in', '')[0]; if (d > 0) withUndo(k.name + ' ' + FN.won(d) + '을 넣었습니다', function () { c.sheets[p].items.push(FN.normItem({ id: FN.uid('i'), cat: k.id, amt: d })); FN.touch(c); u.slot = p; }); } break;
      case 'count-post': if ((c = find('counts', id))) postSheet(c); break; case 'count-send': if ((c = find('counts', id))) sendCount(c); break; case 'count-more': if ((c = find('counts', id))) countMore(c); break; case 'count-print': if ((c = find('counts', id))) printHtml(R.countHtml(db, c)); break;
      /* 장부 */
      case 'month': { var dm = FN.parseISO(u.ledger.month + '-01'); dm.setMonth(dm.getMonth() + Number(v)); u.ledger.month = FN.isoOf(dm).slice(0, 7); render(); break; } case 'ledger-kind': setUi(u.ledger, 'kind', v); break;
      /* 지출 */
      case 'spend-f': u.spend.more = false; setUi(u.spend, 'f', v); break; case 'spend-more': setUi(u.spend, 'more', true); break; case 'exp-step': if ((x = find('exps', id))) stepSheet(x, v); break; case 'exp-edit': if ((x = find('exps', id))) expSheet(x); break;
      case 'exp-more': if ((x = find('exps', id))) { var cl = FN.rowClosed(db, 'exp', x); openSheet(esc(x.title), '<div class="sheet-list">' + btn('voucher', 'print', '결의서 인쇄', did(id)) + btn('exp-copy', 'copy', '같은 내용으로 새로 적기', did(id)) + (cl ? '' : x['void'] ? btn('row-restore', 'check', '되살리기', did(id, 'exp')) : btn('row-void', 'ban', '취소하기', did(id, 'exp'), 'danger')) + '</div>', null); } break;
      case 'voucher': voucher(id); break; case 'no-proof': if ((x = find('exps', id))) openSheet('영수증이 없는 까닭', F('까닭', V.inp('w', x.noReceipt, { ph: '예: 자동이체라 영수증 없음', focus: true, max: 100 })), function (f) { withUndo('적었습니다', function () { x.noReceipt = FN.text(f.w, 100); FN.touch(x); }); }); break;
      case 'photo-add': if ((x = find('exps', id))) addPhotos(x, v === 'camera'); break; case 'photo-open': if ((x = find('exps', id))) photoSheet(x, sub); break; case 'photos-print': printReceipts(); break; case 'spend-box': if ((x = X.waitingSpend())) spendSheet(x); break;
      /* 명부 */
      case 'new-person': personSheet(null); break; case 'edit-person': if ((x = find('people', id))) personSheet(x); break; case 'people-paste': pastePeople(); break; case 'person-print': if ((x = find('people', id))) printHtml(R.personHtml(db, x, Number(v))); break; case 'name-link': linkName(v); break;
      /* 통장 */
      case 'bank-tab': setUi(u.bank, 'tab', v); break; case 'bank-paste': openSheet('거래내역 붙여 넣기', '<p class="confirm-text">엑셀에서 머리줄(거래일, 입금, 출금…)까지 함께 복사해 붙이세요.</p>' + V.area('t', '', '', 8), function (f) { later(function () { takeBank(FN.BankFile.fromText(f.t)); }); }, { ok: '다음' }); break;
      case 'bank-link': if ((x = find('banks', id))) linkBank(x, [{ k: el.getAttribute('data-k'), id: sub }]); break; case 'bank-pick': if ((x = find('banks', id))) bankPick(x); break; case 'bank-add': if ((x = find('banks', id))) bankAdd(x); break;
      case 'bank-skip': if ((x = find('banks', id))) openSheet('넘기기', '<p class="confirm-text">장부에 적지 않아도 되는 줄이면 까닭을 적고 넘기세요. 감사 자료에 남습니다.</p>' + whyField('예: 교회 계좌끼리 옮긴 돈'), function (f) { if (!needWhy(f)) return false; withUndo('넘겼습니다', function () { x.skip = FN.text(f.why, 100); }); }, { ok: '넘기기' }); break;
      case 'bank-undo': if ((x = find('banks', id))) withUndo('풀었습니다', function () { x.links.forEach(function (l) { if (l.k === 'count') { var q = find('counts', l.id); if (q) q.bankAt = ''; } }); x.links = []; x.skip = ''; }); break;
      /* 예산·작정·기금 */
      case 'budget-tab': u.budget.tab = v; render(true); break; case 'budget-kind': setUi(u.budget, 'kind', v); break; case 'budget-set': budgetSet(id); break; case 'plan-print': printHtml(R.planHtml(db, y)); break;
      case 'plan-apply': confirmSheet((y + 1) + '년 예산으로 정하기', '이 금액을 ' + (y + 1) + '년 예산으로 옮깁니다.' + (db.budgets[y + 1] ? ' 이미 적은 ' + (y + 1) + '년 예산은 이 금액으로 바뀝니다.' : ''), '정하기', function () { withUndo(function (n) { return (y + 1) + '년 예산 ' + n + '개 항목을 정했습니다'; }, function () { return FN.applyPlan(db, y); }); }); break;
      case 'new-pledge': pledgeSheet(null); break; case 'edit-pledge': if ((x = find('pledges', id))) pledgeSheet(x); break; case 'new-fund': fundSheet(null); break; case 'edit-fund': fundSheet(find('funds', id)); break; case 'new-cat': catSheet(null); break; case 'edit-cat': catSheet(find('cats', id)); break;
      /* 기부금 영수증 */
      case 'rec-rows': setUi(u.rec, 'rows', v); break; case 'rec-all': printRec(FN.receiptList(db, u.rec.year), false); break; case 'rec-one': { var r1 = FN.receiptList(db, u.rec.year).filter(function (q) { return q.p.id === id; }); printRec(r1, r1[0] && r1[0].issued && !r1[0].changed); break; }
      case 'rec-register': if (!db.receipts.some(function (r) { return r.year === u.rec.year; })) { toast('아직 발급한 영수증이 없습니다'); break; } printHtml(R.registerHtml(db, u.rec.year)); break; case 'rec-csv': csvSave(R.receiptsCSV(db, u.rec.year), '기부금영수증-' + u.rec.year); break;
      /* 보고서·마감 */
      case 'rep-range': setUi(u.rep, 'range', v); break; case 'rep-print': x = V.ranges(db)[u.rep.range]; printHtml(R.periodHtml(db, x.from, x.to, x.title)); break; case 'rep-share': x = V.ranges(db)[u.rep.range]; shareText(x.title, R.summaryText(db, x.from, x.to, x.title)); break; case 'md': x = V.ranges(db)[u.rep.range]; download(R.markdown(db, x.from, x.to, x.title), R.safeName(x.title + '-' + x.to) + '.md', 'text/markdown;charset=utf-8'); toast('노트를 저장했습니다'); break;
      case 'assembly': printHtml(R.assemblyHtml(db, y)); break; case 'audit': printHtml(R.auditHtml(db, y)); break; case 'ledger-print': x = FN.yearRange(y, s.fyStart); printHtml(R.ledgerHtml(db, { from: x.from, to: x.to, fund: '' })); break; case 'csv': if (v === 'ledger') csvSave(R.ledgerCSV(db, y), '교회재정-장부-' + y); else csvSave(R.summaryCSV(db, y), '교회재정-결산-' + y); break;
      case 'to-bulletin': bulletinSheet(); break; case 'setup-send': shareFile(JSON.stringify(X.setupPack(db)), '계수준비.count-setup.json', 'application/json'); break;
      case 'close-year': openSheet(y + '년 마감', '<p class="confirm-text">' + y + '년 기록을 잠그고 <b>' + FN.won(FN.yearSummary(db, y).close) + '</b>을 새해로 넘깁니다. 마감하기 전에 백업을 받아 두세요.</p>' + F('마감하는 분', V.inp('by', s.treasurer, { max: 40 })), function (f) { withUndo(y + '년을 마감했습니다', function () { FN.closeYear(db, y, f.by); s.year = y; }); }, { ok: '마감하기' }); break;
      case 'reopen-year': openSheet('마감 풀기', '<p class="confirm-text">' + y + '년 기록을 다시 고칠 수 있게 됩니다. 풀었다는 것이 기록에 남습니다.</p>' + whyField('예: 빠진 지출을 적어야 함'), function (f) { if (!needWhy(f)) return false; withUndo('마감을 풀었습니다', function () { return FN.reopenYear(db, y, f.why); }); }, { ok: '풀기', danger: true }); break;
      /* 설정·데이터 */
      case 'set-mode': s.mode = v; save(); render(); break; case 'set-fy': if (Object.keys(db.closes).length) { toast('마감한 해가 있어 바꿀 수 없습니다'); break; } s.fyStart = Number(v); s.year = FN.fy(db, FN.todayISO()); save(); render(); break;
      case 'set-font': s.fontScale = Number(v); save(); applyLook(); render(); break; case 'set-theme': s.theme = v; save(); applyLook(); render(); break; case 'set-season': s.seasonMode = v; save(); applyLook(); render(); break;
      case 'set-lock-after': s.lock.after = Number(v); save(); render(); break; case 'change-pin': verifySheet('PIN 바꾸기', pinSheet); break;
      case 'backup': plainBackup(false); break; case 'backup-share': plainBackup(true); break; case 'backup-enc': encBackup(); break;
      case 'persist': S.persist().then(function (r) { toast(r ? '이 기기에 오래 보관하도록 요청했습니다' : '이 브라우저는 요청을 받지 않았습니다. 홈 화면에 설치하면 더 안전합니다'); }); break; case 'sample': loadSample(); break;
      case 'reset': openSheet('모든 기록 지우기', '<p class="confirm-text">장부·계수·지출·명부와 영수증 사진을 모두 지웁니다. 먼저 백업 파일을 받아 두세요. 계속하려면 아래에 <b>삭제</b>라고 적어 주세요.</p><input class="input" name="w" autocomplete="off" aria-label="삭제라고 적기" autofocus>', function (f) {
        if ((f.w || '').trim() !== '삭제') { toast('"삭제"라고 적어 주세요'); return false; } var snap = snapshot(), n = FN.emptyDB(); ['church', 'pastor', 'treasurer', 'me', 'regNo', 'addr', 'law', 'mode', 'services', 'counters', 'fyStart', 'theme', 'fontScale', 'seasonMode', 'lock'].forEach(function (k2) { n.settings[k2] = s[k2]; }); n.settings.onboarded = true; App.db = n; flush(); go('#/'); toast('모두 지웠습니다', '되돌리기', function () { restoreSnap(snap); }); setTimeout(function () { S.cleanPhotos(App.db); }, 20000);
      }, { ok: '모두 지우기', danger: true }); break;
      case 'install': if (App.installPrompt) { App.installPrompt.prompt(); App.installPrompt.userChoice.then(function () { App.installPrompt = null; render(); }); } break;
    }
  }
  function onSheetAct(el) {
    var act = el.getAttribute('data-sheet-act'), id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub'), v = el.getAttribute('data-v'), db = App.db, c = find('counts', id), x = find('exps', id); closeSheet();
    switch (act) {
      case 'go-give': later(function () { giveSheet(null); }); break; case 'go-exp': later(function () { expSheet(null); }); break; case 'go-move': later(moveSheet); break;
      case 'row-open': later(function () { rowSheet(sub, id); }); break; case 'give-edit': later(function () { giveSheet(find('gives', id)); }); break; case 'row-void': later(function () { voidSheet(sub, id); }); break;
      case 'row-restore': withUndo(function (r) { return r ? '되살렸습니다' : '계수를 다시 연 헌금은 계수에서 다시 올려 주세요'; }, function () { return FN.restoreRow(db, sub, id, ''); }); break;
      case 'count-print': printHtml(R.countHtml(db, c)); break; case 'count-send': later(function () { sendCount(c); }); break; case 'count-edit': later(function () { countSheet(c); }); break;
      case 'count-reopen': later(function () { openSheet('다시 열어 고치기', '<p class="confirm-text">이 계수로 올린 헌금을 모두 취소하고 계수를 다시 엽니다. 고친 뒤 다시 올리면 됩니다.</p>' + whyField(), function (f) { if (!needWhy(f)) return false; withUndo('다시 열었습니다', function () { return FN.reopenCount(db, c, f.why); }); }, { ok: '다시 열기' }); }); break;
      case 'count-del': later(function () { confirmSheet('계수 지우기', '아직 장부에 올리지 않은 계수입니다. 세어 적은 것이 지워집니다.', '지우기', function () { var snap = snapshot(); db.counts = db.counts.filter(function (q) { return q.id !== id; }); flush(); go(db.settings.mode === 'counter' ? '#/' : '#/counts'); toast('지웠습니다', '되돌리기', function () { restoreSnap(snap); }); }, true); }); break;
      case 'voucher': voucher(id); break; case 'exp-copy': later(function () { expSheet(null, { title: x.title, cat: x.cat, fund: x.fund, amt: x.amt, lines: x.lines.map(function (l) { return { text: l.text, amt: l.amt }; }), payee: x.payee, acct: x.acct, by: x.by, method: x.method, state: 'ask' }); }); break;
      case 'photo-del': if (x) withUndo('사진을 지웠습니다', function () { x.photos = x.photos.filter(function (p) { return p.id !== sub; }); FN.touch(x); }); break;
      case 'person-del': { var sn = snapshot(); db.people = db.people.filter(function (p) { return p.id !== id; }); db.pledges = db.pledges.filter(function (p) { return p.who !== id; }); db.counts.forEach(function (q) { q.sheets.forEach(function (s) { s.items.forEach(function (i) { if (i.who === id) { i.who = ''; i.guest = '이름 모름'; } }); }); }); flush(); go('#/people'); toast('명부에서 지웠습니다', '되돌리기', function () { restoreSnap(sn); }); break; }
      case 'name-to': nameTo(v, id); break; case 'name-new': later(function () { personSheet(null, v, function (n) { nameTo(v, n.id); }); }); break;
      case 'pledge-del': withUndo('지웠습니다', function () { db.pledges = db.pledges.filter(function (p) { return p.id !== id; }); }); break;
    }
  }
  function voucher(id) { var x = find('exps', id); if (!x) return; S.getPhotos(x.photos.map(function (p) { return p.id; })).then(function (m) { printHtml(R.voucherHtml(App.db, x, m)); }); }
  function printReceipts() { var db = App.db, L = db.exps.filter(function (x) { return !x['void'] && x.photos.length && FN.fy(db, x.paidAt || x.date) === db.settings.year; }).sort(function (a, b) { return a.no < b.no ? -1 : 1; }), ids = []; if (!L.length) { toast(db.settings.year + '년 지출에 붙인 사진이 없습니다'); return; } L.forEach(function (x) { x.photos.forEach(function (p) { ids.push(p.id); }); }); S.getPhotos(ids).then(function (m) { printHtml(R.photosHtml(db, L, m)); }); }

  /* ---------------------------------------------------------------- 입력 */
  /* 금액 칸: 적는 동안 쉼표. 커서 오른쪽 숫자 개수를 지켜 자리를 맞춤 */
  function commaInput(el) { var right = el.value.slice(el.selectionStart).replace(/\D/g, '').length, d = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 12); el.value = d.replace(/\B(?=(\d{3})+$)/g, ','); var i = el.value.length; while (i > 0 && right > 0) { i--; if (/\d/.test(el.value[i])) right--; } try { el.setSelectionRange(i, i); } catch (e) {} }
  var SEARCH = { 'ledger-q': 'ledger', 'spend-q': 'spend', 'people-q': 'people' }, composing = false;
  function runSearch(el) { App.ui[SEARCH[el.id]].q = el.value; var pos = el.selectionStart, id = el.id; render(); var q = $('#' + id); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} } }
  function onInput(e) {
    var el = e.target, c, k; if (!el.classList) return; if (el.classList.contains('money')) commaInput(el); if (SEARCH[el.id]) { if (!composing) runSearch(el); return; }
    if ((k = el.getAttribute('data-count')) && (c = find('counts', el.getAttribute('data-id'))) && c.state !== 'done') {
      var s = c.sheets[App.ui.slot]; if (k === 'by') s.by = FN.text(el.value, 40); else if (k === 'check') s.check = FN.amount(el.value); else { var n = el.value.replace(/\D/g, '').slice(0, 5); if (n !== el.value) el.value = n; s.cash[el.getAttribute('data-v')] = Number(n) || 0; } FN.touch(c); save(); patchCount(c, k === 'cash' ? Number(el.getAttribute('data-v')) : 0); return;
    }
    if (el.id === 'env-who') { envHint(el.value); return; }
    if ((k = el.getAttribute('data-bind'))) { k = k.split('.'); var t = App.db.settings; if (k[0] === 'list') t[k[1]] = el.value.split('\n').map(function (x) { return FN.text(x, 30); }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }); else t[k[1]] = k[1] === 'regNo' ? el.value : FN.noRRN(el.value); if (k[1] === 'services' && !t.services.length) t.services = FN.SERVICES.slice(0, 1); save(); }
  }
  function envHint(q) { var h = $('#env-hint'); if (!h) return; q = q.trim(); if (!q || App.db.settings.mode === 'counter') { h.textContent = ''; return; } var r = FN.findPerson(App.db, q); if (r.hit) { h.innerHTML = I('check', 'sm') + '<b>' + esc(r.hit.name) + '</b>' + (r.hit.no ? ' ' + esc(r.hit.no) + '번' : '') + (r.hit.group ? ' · ' + esc(r.hit.group) : ''); return; } var L = r.many.length ? r.many : FN.suggest(App.db, q, 4); h.innerHTML = L.length ? L.map(function (p) { return '<button type="button" class="chip" data-env="' + esc(p.id) + '">' + esc(p.name) + (p.no ? ' ' + esc(p.no) + '번' : '') + '</button>'; }).join('') : '<span>명부에 없는 이름입니다. 그대로 적고 나중에 이을 수 있습니다.</span>'; }
  function onChange(e) {
    var el = e.target, db = App.db, s = db.settings, act = el.getAttribute('data-act-change'), id = el.getAttribute('data-id'), x; if (el.name === 'cat' && el.closest('.env-form')) App.ui.cat = el.value; if (!act || el.closest('#sheet')) return;
    if (act === 'open-file') { if (el.files[0]) openFile(el.files[0]); el.value = ''; }
    else if (act === 'bank-file') { if (el.files[0]) el.files[0].arrayBuffer().then(FN.BankFile.readBytes).then(takeBank, function (er) { openSheet('파일을 열지 못했습니다', '<p class="confirm-text">' + esc(er.message) + '</p>', null); }); el.value = ''; }
    else if (act === 'year') { s.year = Number(el.value); save(); render(); } else if (act === 'rec-year') setUi(App.ui.rec, 'year', Number(el.value)); else if (act === 'person-year') { App.ui.personYear = Number(el.value); render(); } else if (act === 'ledger-fund') setUi(App.ui.ledger, 'fund', el.value);
    else if (act === 'receipt') { if ((x = find('exps', id))) { x.receipt = el.checked; FN.touch(x); save(); render(); } } else if (act === 'plan-amt') { FN.setPlan(db, s.year, id, el.value); save(); render(); } else if (act === 'opening') { if (FN.setOpening(db, id, el.value)) { save(); render(); toast('처음 잔액을 적었습니다'); } }
    else if (act === 'lock-toggle') { if (el.checked) { el.checked = false; pinSheet(); } else { el.checked = true; verifySheet('잠금 끄기', function () { App.db.settings.lock = { enabled: false, hash: '', salt: '', after: App.db.settings.lock.after }; flush(); render(); toast('잠금을 껐습니다'); }); } }
  }
  function onSubmit(e) {
    var form = e.target, db = App.db; if (form.closest('#sheet')) { e.preventDefault(); var fn = sheetSubmit; if (!fn) { closeSheet(); return; } var r = fn(formData(form)); if (r !== false && sheetSubmit === fn) closeSheet(); return; }
    var kind = form.getAttribute('data-form'); if (!kind) return; e.preventDefault(); var f = formData(form), s = db.settings, c;
    if (kind === 'onboard') { s.church = FN.text(f.church, 60); s.mode = f.mode === 'counter' ? 'counter' : 'all'; if (s.mode === 'counter') s.me = FN.text(f.me, 60); else s.treasurer = FN.text(f.me, 60); s.onboarded = true; flush(); S.persist(); render(true); toast(s.mode === 'counter' ? '준비되었습니다' : '준비되었습니다. 기금마다 지금 남은 돈부터 적어 주세요', s.mode === 'counter' ? '' : '적으러 가기', function () { go('#/funds'); }); }
    else if (kind === 'add-item') {
      if (!(c = find('counts', form.getAttribute('data-id'))) || c.state === 'done') return; var amt = FN.amount(f.amt); if (!amt) { toast('금액을 적어 주세요'); $('[name="amt"]', form).focus(); return; } var q = f.who.trim(), no = /^\d+$/.test(q) ? q : '', w = q ? resolve(db, q) : { who: '', guest: '' }; if (s.mode === 'counter') w = { who: '', guest: no ? '' : q }; else if (no && !w.who) w.guest = no + '번 봉투';
      if (w.many) { toast('같은 이름이 여럿입니다. 아래에서 골라 주세요'); return; } c.sheets[App.ui.slot].items.push(FN.normItem({ id: FN.uid('i'), who: w.who, guest: w.guest || (s.mode === 'counter' && no ? no + '번 봉투' : ''), no: no, cat: f.cat, amt: amt, method: f.check ? 'check' : 'cash' })); FN.touch(c); save(); var y = root.scrollY; render(); root.scrollTo(0, y); var i = $('#env-who'); if (i) i.focus({ preventScroll: true });
    }
    else if (kind === 'bulk-plan') { var p = Number(String(f.pct).replace(/[%\s+]/g, '').replace(/−/g, '-')); if (f.pct === '' || !isFinite(p) || p < -100 || p > 1000) { toast('비율을 숫자로 적어 주세요. 예: 3, -5'); return; } App.ui.budget.pct = String(p); withUndo(function (n) { return n + '개 항목을 맞췄습니다 (만 원 단위)'; }, function () { return FN.bulkPlan(db, s.year, App.ui.budget.kind, p); }); }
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
    document.addEventListener('click', onClick); document.addEventListener('click', function (e) { var b = e.target.closest('[data-env]'); if (!b) return; var p = FN.byId(App.db.people, b.getAttribute('data-env')), w = $('#env-who'); if (p && w) { w.value = p.no || p.name; envHint(w.value); var a = $('.env-form [name="amt"]'); if (a) a.focus(); } }); document.addEventListener('input', onInput); document.addEventListener('change', onChange); document.addEventListener('submit', onSubmit);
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
      setupPWA(); var day = FN.todayISO(); setInterval(function () { if (FN.todayISO() !== day && !$('#sheet').open) { day = FN.todayISO(); applyLook(); render(); } }, 60000);
    });
  }
  App._test = { openObj: openObj, onClick: onClick, takeBank: takeBank, printHtml: printHtml };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

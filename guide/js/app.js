/* =========================================================================
   목장 교안 1.0 — app (상태 · 라우터 · 이벤트 · 시트 · 모임 진행 · 인쇄 · 파일 · PWA)
   ========================================================================= */
(function (root) {
  'use strict';
  var MG = root.MG, esc = MG.esc, I = MG.icon, V = MG.Views, R = MG.Reports, X = MG.Exchange, S = MG.Store, F = V.field;
  var VERSION = '1.0.1';

  var App = MG.App = {
    VERSION: VERSION, db: MG.emptyDB(), season: null, seasonFixed: false, installPrompt: null, recv: null, route: { name: 'home', id: '' },
    ui: { q: '', tab: 'qs', out: '', seed: null, bank: { step: 'all', theme: '모두', q: '' }, pick: { step: 'all', theme: '모두', q: '' } }
  };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  App.storeLabel = function () { var m = S.mode(); return m === 'indexeddb' ? '이 기기' : m === 'localstorage' ? '이 기기 (브라우저 저장소)' : '임시 메모리(창을 닫으면 사라짐)'; };
  function save() { S.save(App.db); }
  function flush() { return S.flush(App.db).catch(function () {}); }
  function snapshot() { return JSON.stringify(App.db); }
  function restoreSnap(s) { App.db = MG.normalize(JSON.parse(s)); flush(); applyLook(); render(); toast('되돌렸습니다'); }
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
    App.season = root.Liturgy.seasonOf(MG.now(), s.seasonMode === 'general' ? 'general' : 'creation'); App.seasonFixed = s.seasonMode === 'fixed';
    /* 앱 색은 css/face.css가 정하고, 절기 색은 작은 표시에만 */
    html.style.setProperty('--lit', App.season.band); html.style.setProperty('--lit-tint', App.season.tint);
    var meta = $('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', dark ? '#17150F' : '#FFD43B');
  }

  /* ---------------------------------------------------------------- router */
  function decode(s) { try { return decodeURIComponent(s); } catch (e) { return ''; } }
  function parseRoute() { var p = (location.hash || '#/').replace(/^#\/?/, '').split('?')[0].split('/'); return { name: p[0] || 'home', id: decode(p[1] || '') }; }
  function go(hash) { if (location.hash === hash) render(true); else location.hash = hash; }
  App.go = go;
  var TABS = [['home', '#/', 'home', '홈'], ['guides', '#/guides', 'layers', '교안'], ['bank', '#/bank', 'card', '질문'], ['more', '#/more', 'more', '더보기']];
  var ROUTES = { home: V.home, guides: V.guides, 'new': V.newView, bank: V.bank, reviews: V.reviews, more: V.more, settings: V.settings, data: V.data, help: V.help };
  function renderTabbar() {
    var n = App.route.name, cur = { home: 'home', guides: 'guides', g: 'guides', out: 'guides', 'new': 'guides', get: 'home', bank: 'bank' }[n] || 'more';
    $('#tabbar').innerHTML = TABS.map(function (t) { return '<a href="' + t[1] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + I(t[2]) + '<span>' + t[3] + '</span></a>'; }).join('');
  }
  /* 비워 둔 줄은 그 화면을 떠날 때 치움 */
  function tidy() { App.db.guides.forEach(function (g) { ['acts', 'prays'].forEach(function (k) { g[k] = g[k].filter(function (x) { return x.text.trim(); }); }); }); }
  function render(top) {
    App.route = parseRoute(); var r = App.route, db = App.db, html, g; if (!(r.name === 'g' && App.ui.tab === 'pray')) tidy();
    if (r.name === 'g' || r.name === 'out') { g = MG.byId(db.guides, r.id); if (!g) return go('#/guides'); html = r.name === 'g' ? V.guideView(g) : V.outView(g); }
    else if (r.name === 'live') { if (!db.live) return go('#/'); html = V.live(); }
    else if (r.name === 'get') { if (!App.recv || App.recv.code !== r.id) openCode(r.id); html = V.getView(); }
    else html = (MG.has(ROUTES, r.name) ? ROUTES[r.name] : V.home)();
    var y = root.scrollY; document.body.classList.toggle('living', r.name === 'live'); $('#app').innerHTML = html; renderTabbar(); var h1 = $('#app h1'); document.title = (r.name === 'home' || !h1 ? '' : h1.textContent + ' · ') + '목장 교안'; root.scrollTo(0, top ? 0 : y);
    if (r.name === 'live') liveOn(); else liveOff(); if ($('#paper')) preview($('#paper'));
  }
  App.render = render;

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
  function readFile(f) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(f, 'utf-8'); }); }


  /* ---------------------------------------------------------------- 종이에 맞추기 · 인쇄 */
  /* 한 면(.pg)마다: 글자를 줄여 넣고, 자리가 남으면 적는 줄을 넓힘. 넘치면 false */
  function fitPage(pg) {
    var inn = $('.pg-in', pg), ok = function () { return inn.scrollHeight <= inn.clientHeight + 1; }, set = function (z, w) { pg.style.setProperty('--z', z.toFixed(2)); pg.style.setProperty('--wl', w.toFixed(1) + 'mm'); }, z, w; pg.classList.remove('tight');
    for (z = 1.2; z > .84; z -= .04) { set(z, 7); if (ok()) { for (w = 7.5; w <= 12; w += .5) { set(z, w); if (!ok()) { set(z, w - .5); break; } } return true; } }
    pg.classList.add('tight'); for (z = 1; z > .6; z -= .03) { set(z, 6); if (ok()) return true; } return false;
  }
  function paperHtml(g, k) { return k === 'member' ? R.memberHtml(App.db, g) : k === 'fold' ? R.foldHtml(App.db, g) : R.leaderHtml(App.db, g); }
  /* 화면 밖에서 맞춘 뒤 돌려줌 */
  function fitted(g, k) { var m = $('#measure'); m.innerHTML = paperHtml(g, k); var ok = $$('.pg', m).map(fitPage).every(Boolean), h = m.innerHTML; m.innerHTML = ''; return { html: h, ok: ok }; }
  function preview(el) {
    var g = MG.byId(App.db.guides, el.getAttribute('data-id')), k = el.getAttribute('data-v'), f = fitted(g, k); el.innerHTML = '<div class="pv ' + k + '">' + f.html + '</div>'; var inn = el.firstChild, z = Math.min(1, el.clientWidth / inn.offsetWidth); inn.style.transform = 'scale(' + z + ')'; el.style.height = Math.ceil(inn.offsetHeight * z) + 'px';
    if (!f.ok) { $('#fit-note').innerHTML = '글이 많아 종이를 넘칩니다. 말씀 요약을 줄이거나 질문 하나를 쉬게 해 주세요.'; $('#fit-note').className = 'due-text'; }
  }
  function printGuide(g, k) {
    var f = fitted(g, k); if (!f.ok) toast('글이 많아 일부가 잘릴 수 있습니다'); $('#pageStyle').textContent = '@page { size: A4 ' + (k === 'fold' ? 'landscape' : 'portrait') + '; margin: ' + (k === 'leader' ? '14mm' : '0') + '; }';
    $('#printRoot').innerHTML = f.html; document.body.classList.add('printing'); setTimeout(function () { root.print(); }, 80);
  }
  root.addEventListener('afterprint', function () { document.body.classList.remove('printing'); $('#printRoot').innerHTML = ''; $('#pageStyle').textContent = ''; });

  /* ---------------------------------------------------------------- 모임 진행 */
  var beat = null, turn = null, lock = null, saved = 0;
  function liveNow() { var L = App.db.live, g = MG.byId(App.db.guides, L.gid), D = MG.deck(g); return { L: L, g: g, D: D, c: D[Math.min(L.i, D.length - 1)] }; }
  function buzz(p) { if (App.db.settings.buzz && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }
  function wake() { if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(function (w) { if (App.route.name === 'live') lock = w; else w.release(); }, function () {}); }
  function liveOn() { liveTick(); if (beat) return; wake(); beat = setInterval(liveTick, 1000); }
  function liveOff() { if (!beat) return; clearInterval(beat); beat = null; turn = null; if (lock) { lock.release().catch(function () {}); lock = null; } if (App.db.live) flush(); }
  function liveTick() {
    if (!App.db.live || App.route.name !== 'live') return; var n = liveNow(), k = n.c.step, L = n.L; if (n.c.t !== 'end') { var was = L.ms[k]; MG.tick(L, k); var lim = MG.stepIn(n.g, k).min * 6e4; if (lim && was < lim && L.ms[k] >= lim) buzz([200, 120, 200]); } else L.last = MG.now().getTime();
    var left = MG.stepIn(n.g, k).min * 6e4 - L.ms[k], el = $('#lv-left'); if (el) { el.textContent = L.paused ? '멈춤' : left >= 0 ? MG.clock(left) + ' 남음' : MG.clock(-left) + ' 넘음'; el.className = left < 0 ? 'over' : ''; }
    $$('[data-prog]').forEach(function (u) { var q = u.getAttribute('data-prog'), m = MG.stepIn(n.g, q).min * 6e4; u.style.width = (m ? Math.min(100, L.ms[q] / m * 100) : 0) + '%'; }); turnDraw();
    if (++saved % 15 === 0) save();
  }
  /* 한 사람 시간: 누르면 시작, 다시 누르면 다음 분. 끝나고 1분이 지나면 저절로 멈춤 */
  function turnDraw() {
    var b = $('#lv-turn'); if (!b) return; var s = App.db.settings.turn, left = turn ? s * 1000 - (MG.now().getTime() - turn.at) : 0; if (turn && left < -6e4) turn = null; if (turn && left <= 0 && !turn.rang) { turn.rang = true; buzz(300); }
    b.className = 'turn' + (!turn ? '' : left <= 0 ? ' over' : ' run'); b.innerHTML = I('clock') + '<span><b>' + (turn ? (left < 0 ? '+' + MG.clock(-left) : MG.clock(left)) : MG.clock(s * 1000)) + '</b><small>' + (turn ? '눌러서 다음 분' : '한 분 시간') + '</small></span>';
  }
  function liveGo(d) { var n = liveNow(), j = n.L.i + d; if (j < 0 || j >= n.D.length) return; if (n.c.t !== 'end') MG.tick(n.L, n.c.step); n.L.i = j; turn = null; save(); render(true); var c = $('#lv-card'); if (c) { c.scrollTop = 0; c.focus({ preventScroll: true }); } }
  function startLive(g) {
    var begin = function () { MG.startLive(App.db, g.id); flush(); go('#/live'); }, L = App.db.live; if (!MG.countQs(g)) { toast('질문을 먼저 넣어 주세요'); return; }
    if (L && L.gid === g.id) return openSheet('하던 모임이 있습니다', '<div class="sheet-list">' + btn('live-resume', 'play', '이어서 하기') + btn('live-restart', 'clock', '처음부터 다시', did(g.id)) + '</div>', null); if (L) return confirmSheet('하던 모임이 있습니다', '"' + esc(MG.byId(App.db.guides, L.gid).title || '다른 교안') + '" 모임을 그만두고 새로 시작할까요? 걸린 시간은 남지 않습니다.', '새로 시작', begin); begin();
  }
  function reviewSheet(g, r, live) {
    var s = App.db.settings, o = r || { date: live ? MG.todayISO() : g.date <= MG.todayISO() ? g.date : MG.todayISO(), cell: s.cell, by: s.me, mins: {}, good: live ? live.good : [], memo: '' }; if (live) MG.STEPS.forEach(function (t) { o.mins[t.k] = Math.round(live.ms[t.k] / 6e4); });
    openSheet('모임 돌아보기', '<div class="field"><span>단계마다 걸린 시간 (분)</span><div class="mins">' + g.steps.map(function (t) { return '<label class="s-' + t.k + '"><span>' + esc(MG.stepOf(t.k).name) + '</span><input class="input" name="m_' + t.k + '" inputmode="numeric" maxlength="3" value="' + (o.mins[t.k] || '') + '" placeholder="계획 ' + t.min + '"></label>'; }).join('') + '</div></div><div class="field"><span>이야기가 잘 나온 질문</span><div class="goods">' + g.steps.map(function (t) { return MG.onQs(t).map(function (q) { return '<label class="gd"><input type="checkbox" name="good" data-multi value="' + esc(q.id) + '"' + (o.good.indexOf(q.id) >= 0 ? ' checked' : '') + '>' + I('star') + '<span>' + esc(q.text) + '</span></label>'; }).join(''); }).join('') + '</div></div>' + F('다음에 기억할 것', V.area('memo', o.memo, '예: 두 번째 질문이 어려웠다', 3)) + '<p class="hint">목원의 이름이나 나눈 이야기는 적지 마세요. 그것은 목장 수첩에 적습니다.</p><div class="row2">' + F('모임 날짜', V.inp('date', o.date, { type: 'date' })) + F('목장', V.inp('cell', o.cell, { max: 40 })) + '</div>', function (f) {
      var n = MG.review({ id: r ? r.id : '', date: f.date, cell: f.cell, by: o.by, mins: { open: f.m_open, word: f.m_word, life: f.m_life, pray: f.m_pray }, good: f.good || [], memo: f.memo, at: r ? r.at : '' });
      if (r) g.reviews[g.reviews.indexOf(r)] = n; else g.reviews.push(n); if (live) App.db.live = null; flush(); App.ui.tab = 'check'; go('#/g/' + g.id); toast('돌아보기를 남겼습니다'); if (!r) setTimeout(function () { reviewMenu(g, n, true); }, 250);
    });
  }
  function reviewMenu(g, r, fresh) { openSheet(fresh ? '남겼습니다. 이어서 할 일' : '돌아보기', '<div class="sheet-list">' + (g.src ? btn('rv-link', 'link', '교역자에게 링크로 보내기', did(g.id, r.id)) + btn('rv-file', 'file', '교역자에게 파일로 보내기', did(g.id, r.id)) : '') + btn('rv-book', 'send', '목장 수첩으로 보내기', did(g.id, r.id)) + (fresh ? btn('talk-after', 'message', '단톡에 해 볼 일 보내기', did(g.id)) : btn('rv-edit', 'edit', '고치기', did(g.id, r.id)) + btn('rv-del', 'trash', '지우기', did(g.id, r.id), 'danger')) + '</div>', null); }

  /* ---------------------------------------------------------------- 보내기 · 받기 */
  function shareLink(pack, title, line) {
    if (location.protocol === 'file:') { toast('파일로 연 앱에서는 링크를 만들 수 없습니다. 파일로 보내 주세요'); return; }
    return X.encode(pack).then(function (c) { var u = X.linkFor(location.href, c); return shareText(title, '[' + title + '] ' + line + '\n' + u); });
  }
  function toBook(g, r) {
    var p = X.meetingPack(g, r); if (root.Family && Family.here() && Family.sendFrom('guide', 'mokjang', p)) toast('목장 수첩에 넣어 두었습니다', '수첩 열기', function () { location.href = '../mokjang/'; });
    else shareFile(JSON.stringify(p), R.fileName(g, '모임') + '.meeting.json', 'application/json');
  }
  function openCode(code) {
    App.recv = { code: code, pack: null, error: '' };
    X.decode(code).then(function (o) { var g = X.readGuide(o); if (g) { App.recv.pack = g; render(); return; } if (X.readReview(o)) { App.recv = null; location.replace('#/'); setTimeout(function () { openObj(o); }, 150); return; } App.recv.error = '목장 교안에서 보낸 링크가 아닙니다.'; App.recv.pack = null; render(); }, function (e) { App.recv.error = e.message; render(); });
  }
  function pasteLink() { openSheet('받은 링크 열기', '<p class="confirm-text">카톡에서 받은 글을 통째로 붙여 넣어도 됩니다.</p>' + V.area('t', '', '받은 글을 여기에 붙여 넣으세요', 4, ' autofocus'), function (f) { var m = String(f.t).match(/#\/get\/([bz][A-Za-z0-9_-]+)/) || String(f.t).trim().match(/^([bz][A-Za-z0-9_-]{40,})$/); if (!m) { toast('교안 링크를 찾지 못했습니다'); return false; } App.recv = null; later(function () { go('#/get/' + m[1]); }); }, { ok: '열기' }); }
  function takeRecv(how) { var p = App.recv.pack, s = App.db.settings, snap = snapshot(), g; if (!s.onboarded) { s.mode = 'lead'; s.onboarded = true; if (p.church && !s.church) s.church = p.church; } g = X.takeGuide(App.db, p, how); App.recv = null; App.ui.tab = 'qs'; flush(); S.persist(); location.replace('#/g/' + g.id); toast(how === 'replace' ? '새 판으로 바꿨습니다' : '교안을 받았습니다', '되돌리기', function () { restoreSnap(snap); }); }
  function counts(db) { return '교안 ' + db.guides.length + '개, 우리 질문 ' + db.bank.length + '개, 돌아보기 ' + MG.reviewsOf(db).length + '개'; }
  function replaceWith(next, msg) {
    var run = function () { var snap = snapshot(); next.settings.onboarded = true; App.db = next; flush(); applyLook(); go('#/'); toast(msg, '되돌리기', function () { restoreSnap(snap); }); };
    if (!MG.hasData(App.db)) return run(); confirmSheet('파일 내용으로 바꾸기', '지금 기록: ' + counts(App.db) + '<br>파일: ' + counts(next) + '<br><br>지금 기록을 파일 내용으로 바꿉니다. 바로 뒤에는 되돌릴 수 있습니다.', '바꾸기', run, true);
  }
  function openObj(o) {
    var q; if ((q = X.readGuide(o))) { App.recv = { code: 'file', pack: q, error: '' }; go('#/get/file'); return; }
    if ((q = X.readSermon(o))) { App.ui.seed = q; go('#/new'); return; }
    if ((q = X.readReview(o))) { var d = MG.emptyDB(); d.guides = App.db.guides; var has = d.guides.some(function (g) { return g.id === q.src || g.src === q.src; }); if (!has) { toast('이 돌아보기에 맞는 교안이 이 기기에 없습니다'); return; } return confirmSheet('돌아보기 받기', '<b>' + esc([q.review.cell, q.review.by].filter(Boolean).join(' ') || '목장') + '</b>의 ' + esc(MG.fmtMD(q.review.date)) + ' 모임 돌아보기를 "' + esc(q.title || '교안') + '"에 넣습니다.', '넣기', function () { withUndo('돌아보기를 넣었습니다', function () { var r = X.takeReview(App.db, q); if (r.guide) { App.ui.tab = 'check'; go('#/g/' + r.guide.id); } }); }); }
    var b = R.readBackup(o); if (b) return replaceWith(b, '복원했습니다'); var dr = MG.Draft.convert(o); if (dr) { if (dr.allSample) { toast('손대지 않은 예시만 있어 옮길 것이 없습니다'); return; } return replaceWith(dr.db, '초안 기록을 옮겼습니다: ' + counts(dr.db)); } toast('목장 교안에서 여는 파일이 아닙니다');
  }
  function openFile(file) { readFile(file).then(function (t) { var o; try { o = JSON.parse(t.replace(/^\uFEFF/, '')); } catch (e) { toast('파일을 읽지 못했습니다'); return; } openObj(o); }, function () { toast('파일을 읽지 못했습니다'); }); }
  function loadSample() { var run = function () { var snap = snapshot(), s = App.db.settings; App.db = MG.Sample.build(); ['theme', 'fontScale', 'seasonMode'].forEach(function (k) { App.db.settings[k] = s[k]; }); flush(); applyLook(); go('#/'); toast('예시를 불러왔습니다 (모두 가상)', '되돌리기', function () { restoreSnap(snap); }); }; if (MG.hasData(App.db)) confirmSheet('예시 기록', '지금 기록을 가상의 예시로 바꿉니다. 바로 뒤에는 되돌릴 수 있습니다.', '예시 불러오기', run, true); else run(); }

  /* ---------------------------------------------------------------- 질문 시트 */
  function refineHtml(text, skip) {
    var c = MG.checkQ(text), u = MG.usedBefore(App.db, text, skip, .62)[0]; if (text.trim().length < 4) return '';
    return c.map(function (x) { return '<div class="rf"><p>' + I('alert', 'sm') + '<span>' + esc(x.why) + '</span></p>' + (x.split && x.tips.length > 1 ? '<button class="btn" type="button" data-split>첫 질문만 남기고, 나머지는 "이어서 물을 말"로</button>' : x.tips.map(function (t) { return '<button class="tip" type="button" data-tip="' + esc(t) + '"><small>이렇게 바꾸기</small>' + esc(t) + '</button>'; }).join('')) + '</div>'; }).join('') + (u ? '<div class="rf"><p>' + I('clock', 'sm') + '<span>' + esc(MG.fmtMD(u.g.date)) + ' "' + esc(u.g.title || '교안') + '"에서 비슷하게 물었습니다: ' + esc(u.q.text) + '</span></p></div>' : '') || '<p class="fine">' + I('check', 'sm') + '답이 열린 질문입니다</p>';
  }
  function qSheet(g, f, step) {
    var q = f ? f.q : MG.question({ text: '' }, step), k = f ? f.step.k : step;
    var d = openSheet(f ? '질문 고치기' : '질문 쓰기', '<label class="field"><span>질문</span><textarea class="textarea q-text" name="text" id="qt" rows="3" maxlength="400" placeholder="예: 요즘 내 삶에서 빛이 필요한 곳은 어디인가요?"' + (f ? '' : ' autofocus') + '>' + esc(q.text) + '</textarea></label><div id="refine" aria-live="polite" data-skip="' + esc(q.id) + '">' + refineHtml(q.text, q.id) + '</div><div class="field"><span>질문 갈래</span>' + V.radios('tag', MG.TAGS.map(function (t) { return { k: t, label: t }; }), q.tag) + '<small class="hint" id="tag-help">' + esc(MG.TAG_HELP[q.tag]) + '</small></div>' + F('단계', V.select('step', MG.STEPS.map(function (s) { return { k: s.k, label: s.name }; }), k)) +
      '<details class="more-f"' + (q.tip || q.expect || q.care || q.more.length ? ' open' : '') + '><summary>목자에게만 보이는 도움말' + I('down') + '</summary>' + F('도움말', V.area('tip', q.tip, '예: 목자가 먼저 짧게 답해 주세요', 2)) + F('나올 만한 답', V.area('expect', q.expect, '', 2)) + F('조심할 점', V.area('care', q.care, '', 2)) + F('이어서 물을 말 (한 줄에 하나)', V.area('more', q.more.join('\n'), '', 2)) + '</details>', function (v) {
        if (!v.text.trim()) { toast('질문을 적어 주세요'); return false; } var n = MG.question({ id: q.id, text: v.text, tag: v.tag, tip: v.tip, expect: v.expect, care: v.care, more: v.more, off: q.off }, v.step), t = MG.stepIn(g, v.step);
        if (f && f.step.k === v.step) f.step.qs[f.i] = n; else { if (f) f.step.qs.splice(f.i, 1); t.qs.push(n); } MG.touch(g); flush(); render(); toast(f ? '고쳤습니다' : '더했습니다');
      }, { ok: f ? '고치기' : '더하기', extra: f ? '<div class="share-grid">' + btn('q-off', q.off ? 'eye' : 'minus', q.off ? '다시 쓰기' : '이번엔 쉬기', did(g.id, q.id)) + btn('q-keep', 'star', '질문 모음에 담기', did(g.id, q.id)) + '</div>' + btn('q-del', 'trash', '지우기', did(g.id, q.id), 'danger ghost') : '' });
    var tm; $('#qt', d).addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { var b = $('#refine'); if (b) b.innerHTML = refineHtml($('#qt').value, b.getAttribute('data-skip')); }, 350); }); $$('[name="tag"]', d).forEach(function (r) { r.addEventListener('change', function () { $('#tag-help').textContent = MG.TAG_HELP[r.value]; }); });
  }
  function pickHtml(g, k) { var L = V.bankList(App.db, App.ui.pick, k).filter(function (b) { return !g.steps.some(function (s) { return s.qs.some(function (q) { return MG.alike(q.text, b.text) >= .9; }); }); }); return L.length ? '<ul class="list panel">' + L.map(function (b) { return V.bankRow(App.db, b, g.id + '/' + k); }).join('') + '</ul>' : '<p class="hint">이 주제에는 남은 질문이 없습니다. 다른 주제를 골라 보세요.</p>'; }
  function pickSheet(g, k) {
    var u = App.ui.pick, th = MG.themeOf(g.date); u.q = ''; u.theme = '모두'; var opts = V.themeOpts(); opts.sort(function (a, b) { return (b.k === th) - (a.k === th); }); if (th !== '누구나') u.theme = th; if (pickHtml(g, k)[1] === 'p') u.theme = '모두';
    var d = openSheet(esc(MG.stepOf(k).name) + ' 질문 고르기', F('주제', V.select('theme', opts, u.theme)) + '<div id="pick">' + pickHtml(g, k) + '</div>', null); $('[name="theme"]', d).addEventListener('change', function (e) { u.theme = e.target.value; $('#pick').innerHTML = pickHtml(g, k); });
  }
  function bankSheet(b) { var o = b || { step: 'life', tag: '나눔', theme: '우리 목장', text: '', easy: false }; openSheet(b ? '질문 고치기' : '질문 더하기', F('질문', V.area('text', o.text, '', 3, ' autofocus maxlength="400"')) + F('단계', V.select('step', MG.STEPS.map(function (s) { return { k: s.k, label: s.name }; }), o.step)) + '<div class="field"><span>갈래</span>' + V.radios('tag', MG.TAGS.map(function (t) { return { k: t, label: t }; }), o.tag) + '</div>' + F('주제', V.select('theme', ['우리 목장'].concat(MG.THEMES).map(function (t) { return { k: t, label: t }; }), o.theme)) + V.toggle('easy', '새가족도 편한 질문', '', o.easy), function (f) { if (!f.text.trim()) { toast('질문을 적어 주세요'); return false; } var n = MG.bankItem(Object.assign({ id: b ? b.id : '' }, f)), L = App.db.bank; withUndo(b ? '고쳤습니다' : '더했습니다', function () { if (b) L[L.indexOf(b)] = n; else L.unshift(n); }); }, { extra: b ? btn('bank-del', 'trash', '지우기', did(b.id), 'danger ghost') : '' }); }
  function wordSheet(g, w) {
    var o = w || { term: '', mean: '', ref: '' }, d = openSheet(w ? '낱말 고치기' : '낱말 더하기', F('낱말', '<input class="input" name="term" list="dl-w" value="' + esc(o.term) + '" maxlength="40" autocomplete="off"' + (w ? '' : ' autofocus') + '>') + '<datalist id="dl-w">' + MG.WORDS.map(function (x) { return '<option value="' + esc(x.term) + '">'; }).join('') + '</datalist>' + F('쉬운 풀이', V.area('mean', o.mean, '', 3)) + F('성경 구절', V.inp('ref', o.ref, { max: 60 })), function (f) { if (!f.term.trim()) { toast('낱말을 적어 주세요'); return false; } var n = MG.word(Object.assign({ id: w ? w.id : '' }, f)); withUndo('적었습니다', function () { if (w) g.words[g.words.indexOf(w)] = n; else g.words.push(n); MG.touch(g); }); }, { extra: w ? btn('word-del', 'trash', '지우기', did(g.id, w.id), 'danger ghost') : '' });
    $('[name="term"]', d).addEventListener('input', function (e) { var h = MG.WORDS.filter(function (x) { return x.term === e.target.value.trim(); })[0]; if (h && !$('[name="mean"]', d).value.trim()) { $('[name="mean"]', d).value = h.mean; $('[name="ref"]', d).value = h.ref; } });
  }

  /* ---------------------------------------------------------------- click */
  function gOf(el) { return MG.byId(App.db.guides, el.getAttribute('data-id')); }
  function addGuide(g) { App.db.guides.push(g); App.ui.tab = 'qs'; flush(); location.replace('#/g/' + g.id); }
  function onClick(e) {
    var t = e.target.closest('[data-tip]'); if (t) { $('#qt').value = t.getAttribute('data-tip'); $('#qt').dispatchEvent(new Event('input')); $('#qt').focus(); return; }
    if (e.target.closest('[data-split]')) { var P = MG.checkQ($('#qt').value).filter(function (c) { return c.split; })[0]; if (P) { $('#qt').value = P.tips[0]; var m = $('#sheet [name="more"]'); m.value = P.tips.slice(1).concat(MG.lines(m.value)).join('\n'); $('#sheet .more-f').open = true; $('#qt').dispatchEvent(new Event('input')); } return; }
    var sa = e.target.closest('[data-sheet-act]'); if (sa) return onSheetAct(sa); if (e.target.closest('[data-close]')) { closeSheet(); return; }
    var el = e.target.closest('[data-act]'); if (!el || el.disabled) return; var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub'), v = el.getAttribute('data-v'), db = App.db, s = db.settings, u = App.ui, g = id ? gOf(el) : null, x;
    switch (act) {
      case 'fix': u.tab = v; go('#/g/' + id); break; case 'tab': u.tab = v; render(true); break; case 'out': u.out = v; render(); break;
      case 'take-sermon': u.seed = X.waitingSermon(); go('#/new'); break; case 'paste-link': pasteLink(); break;
      case 'new-blank': addGuide(MG.guide({ date: $('[name="date"]').value, preacher: s.mode === 'make' ? s.me : '', target: s.target })); u.tab = 'word'; break;
      case 'copy-pick': openSheet('전에 쓴 교안 베끼기', '<ul class="list panel">' + MG.sorted(db).map(function (q) { return '<li><button class="item" type="button" data-sheet-act="copy"' + did(q.id) + '><span class="main"><span class="title">' + esc(q.title || '제목 없는 교안') + '</span><span class="meta wrap">' + esc(MG.fmtShort(q.date) + ' · ' + q.ref) + '</span></span></button></li>'; }).join('') + '</ul>', null); break; case 'copy': copyIt(g); break;
      case 'guide-del': confirmSheet('교안 지우기', '"' + esc(g.title || '제목 없는 교안') + '"과 돌아보기 ' + g.reviews.length + '개를 지웁니다.', '지우기', function () { var snap = snapshot(); db.guides = db.guides.filter(function (q) { return q !== g; }); if (db.live && db.live.gid === id) db.live = null; flush(); go('#/guides'); toast('지웠습니다', '되돌리기', function () { restoreSnap(snap); }); }, true); break;
      /* 질문 */
      case 'q-edit': qSheet(g, MG.findQ(g, sub)); break; case 'q-new': qSheet(g, null, sub); break; case 'q-bank': pickSheet(g, sub); break;
      case 'q-move': if (MG.moveQ(g, sub, Number(v))) { save(); render(); var b = $('[data-act="q-move"][data-v="' + v + '"][data-sub="' + sub + '"]'); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); } } break;
      case 'min': x = MG.stepIn(g, sub); x.min = Math.max(0, Math.min(240, x.min + Number(v))); MG.touch(g); save(); render(); break;
      case 'li-add': g[v].push(MG.item('', v === 'acts' ? 'a' : 'p')); render(); x = $$('[data-li="' + v + '"]').pop(); if (x) x.focus(); break; case 'li-del': withUndo('뺐습니다', function () { g[v] = g[v].filter(function (q) { return q.id !== sub; }); MG.touch(g); }); break; case 'word': wordSheet(g, sub ? MG.byId(g.words, sub) : null); break;
      /* 은행 */
      case 'bank-step': u.bank.step = v; render(); break; case 'bank-theme': u.bank.theme = v; render(); break; case 'bank-new': bankSheet(null); break;
      case 'bank-open': x = MG.byId(MG.bank(db), id); openSheet('이 질문으로', '<p class="big-q">' + esc(x.text) + '</p><div class="sheet-list">' + MG.sorted(db).filter(function (q) { return q.date >= MG.todayISO(); }).slice(-3).reverse().map(function (q) { return btn('bank-take', 'plus', '"' + esc(q.title || '제목 없는 교안') + '"에 넣기', did(x.id, q.id + '/' + x.step)); }).join('') + btn('bank-copy', 'copy', '복사', did(x.id)) + (x.mine ? btn('bank-edit', 'edit', '고치기', did(x.id)) : '') + '</div>', null); break;
      /* 모임 */
      case 'live': startLive(g); break; case 'live-resume': go('#/live'); break; case 'live-go': liveGo(Number(v)); break; case 'live-turn': turn = { at: MG.now().getTime() }; turnDraw(); break;
      case 'live-star': x = liveNow(); if (x.c.t === 'q') { var gi = x.L.good.indexOf(x.c.q.id); if (gi >= 0) x.L.good.splice(gi, 1); else x.L.good.push(x.c.q.id); save(); render(); if (gi < 0) toast('잘 된 질문으로 표시했습니다'); } break;
      case 'live-pause': x = liveNow(); if (x.c.t !== 'end') MG.tick(x.L, x.c.step); x.L.paused = !x.L.paused; x.L.last = MG.now().getTime(); save(); liveTick(); break; case 'live-size': x = [0.85, 1, 1.2, 1.4]; s.liveScale = x[(x.indexOf(s.liveScale) + 1) % 4]; save(); render(); break;
      case 'live-finish': x = liveNow(); reviewSheet(x.g, null, x.L); break; case 'review-new': reviewSheet(g, null); break; case 'review-menu': reviewMenu(g, MG.byId(g.reviews, sub)); break;
      /* 나눠 주기 */
      case 'send-link': shareLink(X.guidePack(db, g), '목장 교안', MG.fmtMD(g.date) + ' ' + g.title + (g.ref ? ' (' + g.ref + ')' : '')); break; case 'send-file': shareFile(JSON.stringify(X.guidePack(db, g)), R.fileName(g) + '.guide.json', 'application/json'); break;
      case 'talk-share': shareText('목장 모임', v === '1' ? R.weekText(g) : R.shareText(db, g)); break; case 'talk-copy': copyText(v === '1' ? R.weekText(g) : R.shareText(db, g)).then(copied); break;
      case 'md-save': download(R.markdown(g), R.fileName(g) + '.md', 'text/markdown;charset=utf-8'); toast('노트를 저장했습니다'); break; case 'md-copy': copyText(R.markdown(g)).then(copied); break; case 'print': printGuide(g, v); break; case 'to-book': toBook(g, null); break;
      /* 받기 */
      case 'get-add': takeRecv('add'); break; case 'get-replace': takeRecv('replace'); break; case 'open-out': location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); break;
      /* 설정·데이터 */
      case 'set-mode': s.mode = v; save(); render(); break; case 'set-font': s.fontScale = Number(v); save(); applyLook(); render(); break; case 'set-theme': s.theme = v; save(); applyLook(); render(); break; case 'set-season': s.seasonMode = v; save(); applyLook(); render(); break;
      case 'backup': case 'backup-share': x = JSON.stringify(R.backupObj(db)); var nm = '목장교안-백업-' + MG.todayISO() + '.json', fin = function (ok) { if (ok === false) return; s.lastBackupAt = MG.nowIso(); flush(); render(); }; if (act === 'backup') { download(x, nm, 'application/json'); toast('백업 파일을 저장했습니다'); fin(true); } else shareFile(x, nm, 'application/json').then(fin); break;
      case 'persist': S.persist().then(function (r) { toast(r ? '이 기기에 오래 보관하도록 요청했습니다' : '이 브라우저는 요청을 받지 않았습니다. 홈 화면에 설치하면 더 안전합니다'); }); break; case 'sample': loadSample(); break;
      case 'reset': openSheet('모든 기록 지우기', '<p class="confirm-text">교안·우리 질문·돌아보기를 모두 지웁니다. 먼저 백업 파일을 받아 두세요. 계속하려면 아래에 <b>삭제</b>라고 적어 주세요.</p><input class="input" name="w" autocomplete="off" aria-label="삭제라고 적기" autofocus>', function (f) { if ((f.w || '').trim() !== '삭제') { toast('"삭제"라고 적어 주세요'); return false; } var snap = snapshot(), n = MG.emptyDB(); n.settings = JSON.parse(JSON.stringify(s)); App.db = n; flush(); go('#/'); toast('모두 지웠습니다', '되돌리기', function () { restoreSnap(snap); }); }, { ok: '모두 지우기', danger: true }); break;
      case 'install': if (App.installPrompt) { App.installPrompt.prompt(); App.installPrompt.userChoice.then(function () { App.installPrompt = null; render(); }); } break;
    }
  }
  function copyIt(g) { var c = MG.copyGuide(g, g.date >= MG.todayISO() ? MG.addDays(g.date, 7) : MG.todayISO()); addGuide(c); App.ui.tab = 'word'; toast('베꼈습니다. 날짜와 제목을 고쳐 주세요'); }
  function onSheetAct(el) {
    var act = el.getAttribute('data-sheet-act'), id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub') || '', db = App.db, g = gOf(el), r = g && MG.byId(g.reviews, sub), f = g && MG.findQ(g, sub), b, p; closeSheet();
    switch (act) {
      case 'copy': copyIt(g); break; case 'live-resume': go('#/live'); break; case 'live-restart': MG.startLive(db, id); flush(); go('#/live'); break;
      case 'q-off': withUndo(f.q.off ? '다시 씁니다' : '이번 모임에서는 쉽니다. 인쇄와 진행에서 빠집니다', function () { f.q.off = !f.q.off; MG.touch(g); }); break; case 'q-del': withUndo('지웠습니다', function () { f.step.qs.splice(f.i, 1); MG.touch(g); }); break;
      case 'q-keep': if (MG.bank(db).some(function (q) { return MG.alike(q.text, f.q.text) >= .9; })) { toast('이미 질문 모음에 있습니다'); break; } withUndo('질문 모음에 담았습니다', function () { db.bank.unshift(MG.bankItem({ text: f.q.text, tag: f.q.tag, step: f.step.k })); }); break;
      case 'bank-take': p = sub.split('/'); g = MG.byId(db.guides, p[0]); b = MG.byId(MG.bank(db), id); withUndo('"' + MG.stepOf(p[1]).name + '"에 넣었습니다', function () { MG.stepIn(g, p[1]).qs.push(MG.question({ text: b.text, tag: b.tag, tip: MG.STEP_TIP[p[1]] }, p[1])); MG.touch(g); }); break;
      case 'bank-copy': copyText(MG.byId(MG.bank(db), id).text).then(copied); break; case 'bank-edit': later(function () { bankSheet(MG.byId(db.bank, id)); }); break; case 'bank-del': withUndo('지웠습니다', function () { db.bank = db.bank.filter(function (q) { return q.id !== id; }); }); break;
      case 'word-del': withUndo('지웠습니다', function () { g.words = g.words.filter(function (w) { return w.id !== sub; }); MG.touch(g); }); break;
      case 'rv-link': shareLink(X.reviewPack(db, g, r), '모임 돌아보기', [r.cell, MG.fmtMD(r.date), g.title].filter(Boolean).join(' ')); break; case 'rv-file': shareFile(JSON.stringify(X.reviewPack(db, g, r)), R.fileName(g, (r.cell || '목장') + '-돌아보기') + '.guide-review.json', 'application/json'); break;
      case 'rv-book': toBook(g, r); break; case 'rv-edit': later(function () { reviewSheet(g, r); }); break; case 'rv-del': withUndo('지웠습니다', function () { g.reviews.splice(g.reviews.indexOf(r), 1); }); break; case 'talk-after': shareText('목장 모임', R.weekText(g)); break;
    }
  }

  /* ---------------------------------------------------------------- 입력 */
  var composing = false;
  function runSearch(el) { if (el.id === 'guide-q') App.ui.q = el.value; else App.ui.bank.q = el.value; var pos = el.selectionStart, id = el.id; render(); var q = $('#' + id); q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} }
  function isSearch(el) { return el.id === 'guide-q' || el.id === 'bank-q'; }
  function onInput(e) {
    var el = e.target, k, g, x; if (!el.getAttribute) return; if (isSearch(el)) { if (!composing) runSearch(el); return; }
    if ((k = el.getAttribute('data-g')) && (g = gOf(el))) { if (k === 'date') { if (!MG.isDate(el.value)) return; g.date = el.value; } else g[k] = MG.memo(el.value, 3000); MG.touch(g); save(); if (k === 'title') $('.bar-band h1').textContent = el.value || '제목 없는 교안'; }
    else if ((k = el.getAttribute('data-li')) && (g = gOf(el))) { x = MG.byId(g[k], el.getAttribute('data-sub')); if (x) { x.text = MG.memo(el.value, 300); MG.touch(g); save(); } }
    else if ((k = el.getAttribute('data-bind'))) { App.db.settings[k] = MG.memo(el.value, 60); save(); }
  }
  function onChange(e) {
    var el = e.target, s = App.db.settings, act = el.getAttribute('data-act-change'), g; if (!act) return;
    if (act === 'open-file') { if (el.files[0]) openFile(el.files[0]); el.value = ''; } else if (act === 'target') { g = gOf(el); withUndo('시간을 ' + el.value + '분에 맞게 나눴습니다', function () { MG.setTarget(g, el.value); }); }
    else if (act === 'set-target') { s.target = Number(el.value); save(); } else if (act === 'set-turn') { s.turn = Number(el.value); save(); } else if (act === 'set-buzz') { s.buzz = el.checked; save(); if (s.buzz) buzz(120); }
  }
  function onSubmit(e) {
    var form = e.target, db = App.db; if (form.closest('#sheet')) { e.preventDefault(); var fn = sheetSubmit; if (!fn) { closeSheet(); return; } var r = fn(formData(form)); if (r !== false && sheetSubmit === fn) closeSheet(); return; }
    var kind = form.getAttribute('data-form'); if (!kind) return; e.preventDefault(); var f = formData(form), s = db.settings;
    if (kind === 'onboard') { s.mode = f.mode === 'lead' ? 'lead' : 'make'; s.me = MG.line(f.me, 60); s.church = MG.line(f.church, 60); s.cell = MG.line(f.cell, 40); s.onboarded = true; flush(); S.persist(); render(true); toast(s.mode === 'lead' ? '준비되었습니다. 받은 링크를 열어 보세요' : '준비되었습니다. 첫 교안을 만들어 보세요'); }
    else if (kind === 'draft') { if (!f.title.trim() && !f.ref.trim()) { toast('제목이나 본문을 적어 주세요'); return; } var seed = App.ui.seed || {}; var g = MG.makeDraft(db, { title: f.title, ref: f.ref, date: f.date, preacher: f.preacher, summary: f.summary, series: seed.series, core: seed.core, questions: MG.lines(f.questions), sermonRef: seed.sermonRef }); if (seed.sermonRef && root.Family) Family.clearFrom('sermon', 'guide'); App.ui.seed = null; addGuide(g); toast('초안을 만들었습니다. 우리 목장 말로 다듬어 주세요'); }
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
    /* 모임 진행: 방향키와 옆으로 밀기 */
    document.addEventListener('keydown', function (e) { if (App.route.name !== 'live' || $('#sheet').open || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); liveGo(1); } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); liveGo(-1); } });
    var tx = null; document.addEventListener('touchstart', function (e) { tx = e.touches.length === 1 && e.target.closest('#lv-card') ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true }); document.addEventListener('touchend', function (e) { if (!tx) return; var dx = e.changedTouches[0].clientX - tx.x, dy = e.changedTouches[0].clientY - tx.y; tx = null; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) liveGo(dx < 0 ? 1 : -1); }, { passive: true });
    document.addEventListener('visibilitychange', function () { if (App.route.name !== 'live') return; if (document.visibilityState === 'visible') { liveTick(); wake(); } else flush(); });
    if (root.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyLook); var rz; root.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if ($('#paper') && !document.body.classList.contains('printing')) preview($('#paper')); }, 200); });
    root.addEventListener('pagehide', function () { if (S.hasPending() || App.route.name === 'live') flush(); });
    S.on(function (k) { if (k === 'error') toast('저장하지 못했습니다. 저장 공간을 확인하고 백업 파일을 받아 두세요.'); });
    S.load().then(function (r) {
      App.db = r.data; applyLook(); render(true); if (r.source === 'draft') { flush(); toast('초안 기록을 옮겼습니다: ' + counts(App.db)); }
      setupPWA(); var day = MG.todayISO(); setInterval(function () { if (MG.todayISO() !== day && App.route.name === 'home' && !$('#sheet').open) { day = MG.todayISO(); applyLook(); render(); } }, 60000);
    });
  }
  App._test = { openObj: openObj, fitted: fitted, liveTick: liveTick };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

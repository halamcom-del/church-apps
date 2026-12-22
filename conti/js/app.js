/* =========================================================================
   찬양 콘티 2.4 — app (상태 · 라우터 · 이벤트 · 시트 · 공유 · PWA)
   ========================================================================= */
(function (root) {
  'use strict';
  var PC = root.PC, M = PC.Music, R = PC.Reports, esc = PC.esc, I = PC.icon, V = PC.Views;
  var VERSION = '2.4.0';
  var APP_COLOR = { band: '#8A5A12', tint: '#E0B062', soft: '#F6ECDB' };

  var wide = root.matchMedia && matchMedia('(min-width: 900px)').matches;
  var App = PC.App = {
    VERSION: VERSION, wide: wide, db: PC.emptyDB(), season: null, seasonFixed: false, installPrompt: null, recv: null,
    ui: {
      openItems: {}, pickQ: '', pickTag: '', songQ: '', songTag: '', songSort: 'title', songMode: wide ? 'both' : 'edit', previewKey: '', songLyrics: false,
      exp: { type: 'summary', titles: true, sections: false, shape: false, chords: true, chordMode: '' }, usage: 'year', installDismissed: false
    },
    route: { name: 'home', id: '' }
  };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  App.storeLabel = function () { var m = PC.Store.mode(); return m === 'indexeddb' ? '이 기기 (IndexedDB)' : m === 'localstorage' ? '이 기기 (브라우저 저장소)' : '임시 메모리 — 창을 닫으면 사라짐'; };
  function save() { App.db.updatedAt = PC.now().toISOString(); PC.Store.save(App.db); }
  function flush() { return PC.Store.flush(App.db).catch(function () { toast('저장하지 못했습니다. 백업 파일을 받아 두세요.'); }); }
  function snapshot() { return JSON.stringify(App.db); }
  function restoreSnap(s) { App.db = PC.normalize(JSON.parse(s)); flush(); applyLook(); render(); toast('되돌렸습니다'); }
  App.save = save;

  /* ---------------------------------------------------------------- toast */
  var toastTimer = null;
  function toast(msg, actionLabel, fn) {
    var el = $('#toast');
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (actionLabel ? '<button type="button" id="toast-act">' + esc(actionLabel) + '</button>' : '');
    el.classList.add('show');
    if (actionLabel) $('#toast-act').onclick = function () { el.classList.remove('show'); fn(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, actionLabel ? 6000 : 2800);
  }
  App.toast = toast;

  /* ---------------------------------------------------------------- look */
  function applyLook() {
    var s = App.db.settings, html = document.documentElement;
    var dark = s.theme === 'dark' || (s.theme === 'auto' && root.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    html.setAttribute('data-theme', dark ? 'dark' : 'light');
    html.style.setProperty('--fs', s.fontScale);
    App.season = root.Liturgy.seasonOf(PC.now(), s.seasonMode === 'general' ? 'general' : 'creation');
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
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var k = h.indexOf('/');
    var name = k < 0 ? h : h.slice(0, k), rest = k < 0 ? '' : h.slice(k + 1);
    return { name: name || 'home', id: name === 'r' ? rest : decodeURIComponent(rest) };
  }
  function go(hash) { if (location.hash === hash) render(true); else location.hash = hash; }
  App.go = go;

  var TABS = [['home', '#/', 'home', '홈'], ['sets', '#/sets', 'list', '콘티'], ['songs', '#/songs', 'music', '곡'], ['team', '#/team', 'users', '팀'], ['more', '#/more', 'more', '더보기']];
  var TAB_OF = { home: 'home', sets: 'sets', set: 'sets', export: 'sets', stage: 'sets', songs: 'songs', song: 'songs', team: 'team', r: 'home' };
  function renderTabbar() {
    var cur = TAB_OF[App.route.name] || 'more';
    $('#tabbar').innerHTML = TABS.map(function (t) {
      return '<a href="' + t[1] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + I(t[2]) + '<span>' + t[3] + '</span></a>';
    }).join('');
  }

  function render(scrollTop) {
    App.route = parseRoute();
    var r = App.route, db = App.db, html;
    if (r.name === 'set' || r.name === 'export' || r.name === 'stage') {
      var set = PC.byId(db.sets, r.id);
      if (!set) return go('#/sets');
      if (r.name === 'set') html = V.setEditor(set);
      else if (r.name === 'export') html = V.exportView(set);
      else html = V.band('bar', '가사 화면', '#/set/' + esc(set.id), '<span class="season-chip">' + esc(set.name) + '</span>') + '<main class="view stage-view">' + PC.Stage.view(set) + '</main>';
    } else if (r.name === 'song') {
      var song = PC.byId(db.songs, r.id);
      if (!song) return go('#/songs');
      if (App.ui.previewSong !== song.id) { App.ui.previewSong = song.id; App.ui.previewKey = ''; }
      html = V.songEditor(song);
    } else if (r.name === 'r') {
      if (!App.recv || App.recv.payload !== r.id) startReceive(r.id);
      html = V.receive(App.recv);
    } else {
      var fn = V[r.name];
      if (!fn || /^(band|field|seg|empty|keyOptions|picker|exportText|rangeOf|datalists|setEditor|songEditor|exportView|receive|EXPORTS|songPreviewSheet|av)$/.test(r.name)) fn = V.home;
      html = fn();
    }
    var y = root.scrollY;
    $('#app').innerHTML = html;
    renderTabbar();
    var h1 = $('#app h1');
    document.title = (r.name === 'home' || !h1 ? '' : h1.textContent + ' · ') + '찬양 콘티';
    root.scrollTo(0, scrollTop ? 0 : y);
    if (r.name === 'stage') PC.Stage.send();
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
  App.openSheet = openSheet; App.closeSheet = closeSheet;
  function formData(form) {
    var o = {};
    $$('input, select, textarea', form).forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') { if (el.value && el.value !== 'on') { o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); } else o[el.name] = el.checked; }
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
    var blob = text instanceof Blob ? text : new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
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
  function safeName(s) { return String(s).replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) || '찬양콘티'; }
  function printHtml(inner, cls) {
    $('#printRoot').className = cls || '';
    $('#printRoot').innerHTML = inner;
    document.body.classList.add('printing');
    setTimeout(function () { root.print(); }, 80);
  }
  root.addEventListener('afterprint', function () { document.body.classList.remove('printing'); });
  function readFile(file) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(file, 'utf-8'); });
  }
  function standaloneHtml(title, inner) {
    var css = '';
    try { css = $$('link[rel="stylesheet"]').length ? '' : ''; } catch (e) {}
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + PRINT_CSS + '</style></head><body><div id="printRoot">' + inner + '</div></body></html>' + css;
  }
  var PRINT_CSS = 'body{font-family:"Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#111;margin:0;padding:12mm}' +
    'h1{font-size:22pt;margin:0 0 4pt}h2{font-size:16pt;margin:0 0 2pt}.pmeta{color:#555;font-size:10pt;margin:0 0 10pt}.pnote,.pteam{font-size:10.5pt;margin:4pt 0}.pcopy{font-size:8.5pt;color:#777;margin-top:8pt}' +
    'table{border-collapse:collapse;width:100%;font-size:10.5pt}th,td{border:1px solid #bbb;padding:4pt 6pt;text-align:left;vertical-align:top}th{background:#f1ece4}' +
    '.pg{page-break-after:always}.pg:last-child{page-break-after:auto}.two-col .csheet{columns:2;column-gap:10mm}' +
    '.sec{break-inside:avoid;margin:0 0 8pt}.sec-label{font-size:9.5pt;margin:0 0 2pt;color:#555;font-weight:600}.sec-label b{display:inline-block;min-width:16pt;margin-right:4pt;padding:0 3pt;border:1px solid #888;border-radius:3pt;text-align:center;color:#111}.sec-label small{color:#999}' +
    '.ln{display:flex;flex-wrap:wrap;align-items:flex-end;font-size:12pt;line-height:1.25;min-height:1.2em}.ln.gap{min-height:6pt}.ln.cmt{color:#777;font-style:italic;font-size:10pt}.ln.instr{gap:6pt}' +
    '.sg{display:inline-flex;flex-direction:column;white-space:pre}.ch{font-style:normal;font-weight:700;font-size:10.5pt;color:#8A5A12;padding-right:4pt;white-space:pre}.lyrics-only .ch{display:none}.bar{color:#aaa}' +
    '.ptrans td{font-size:9.5pt;color:#555;font-style:italic;border-top:0;border-bottom:0}.ptr{color:#555;font-style:italic}' +
    '.lyr-pg h1{font-size:20pt}.lyr-song{break-inside:avoid-page;margin:0 0 14pt}.lyr-song h2{font-size:15pt;border-bottom:1px solid #ccc;padding-bottom:2pt;margin:0 0 6pt}' +
    '.lyr-sec{break-inside:avoid;margin:0 0 7pt}.lyr-sec h4{font-size:9.5pt;color:#666;margin:0 0 1pt;font-weight:600}.lyr-sec h4 small{color:#999}.lyr-sec p{font-size:13.5pt;line-height:1.5;margin:0}.lyr-sec p.gap{height:5pt}' +
    '.lyr-trans{font-size:10pt;color:#666;font-style:italic;margin:0 0 6pt}';

  /* ---------------------------------------------------------------- 백업·복원 */
  function backupObj() { var o = JSON.parse(JSON.stringify(App.db)); o.exportedAt = PC.now().toISOString(); return o; }
  function markBackup() { App.db.settings.lastBackupAt = PC.now().toISOString(); save(); }
  function backupName() { return '찬양콘티-백업-' + PC.todayISO() + '.json'; }
  function doRestore(obj) {
    if (PC.Share.isPackage(obj)) { receivePackage(obj); return; }
    if (!obj || typeof obj !== 'object' || !(obj.app === 'praise-conti' || Array.isArray(obj.songs) || Array.isArray(obj.sets))) { toast('찬양 콘티 백업 파일이 아닙니다'); return; }
    var next = PC.normalize(obj), cur = App.db;
    confirmSheet('백업에서 복원', '지금 기록(곡 ' + cur.songs.length + '개, 콘티 ' + cur.sets.length + '개)을 백업 내용(곡 ' + next.songs.length + '개, 콘티 ' + next.sets.length + '개)으로 바꿉니다.' + (obj.version !== 2 ? '<br><small>1.0 버전 백업을 2.0 형식으로 옮깁니다.</small>' : ''), '복원하기').then(function (ok) {
      if (!ok) return;
      var snap = snapshot();
      next.settings.onboarded = true;
      App.db = next; flush(); applyLook(); go('#/');
      toast('복원했습니다', '되돌리기', function () { restoreSnap(snap); });
    });
  }
  function handleRestoreFile(file) {
    readFile(file).then(function (txt) {
      var obj; try { obj = JSON.parse(txt); } catch (e) { toast('파일을 읽지 못했습니다 (JSON이 아님)'); return; }
      doRestore(obj);
    });
  }

  /* ---------------------------------------------------------------- 받기 */
  function startReceive(payload) {
    App.recv = { payload: payload, loading: true };
    PC.Share.decode(payload).then(function (pkg) {
      if (!App.recv || App.recv.payload !== payload) return;
      if (!PC.Share.isPackage(pkg)) throw new Error('콘티 주소가 아닙니다.');
      App.recv = { payload: payload, pkg: pkg };
      if (App.route.name === 'r') refresh();
    }).catch(function (e) {
      if (!App.recv || App.recv.payload !== payload) return;
      App.recv = { payload: payload, error: e && e.message ? e.message : '콘티를 열 수 없습니다.' };
      if (App.route.name === 'r') refresh();
    });
  }
  function receivePackage(pkg) { App.recv = { payload: '__file__', pkg: pkg }; go('#/r/__file__'); }
  function saveReceived(play) {
    var st = App.recv; if (!st || !st.pkg) return;
    var res = PC.Share.merge(App.db, st.pkg);
    if (!App.db.settings.onboarded) App.db.settings.onboarded = true;
    flush(); App.recv = null;
    toast('콘티를 저장했습니다' + (res.added ? ' · 새 곡 ' + res.added + '개' : ''));
    history.replaceState(null, '', '#/set/' + res.set.id);
    render(true);
    if (play) PC.Player.open(res.set);
  }
  function openLinkSheet() {
    openSheet('받은 콘티 열기', '<p class="confirm-text">카톡으로 받은 메시지를 통째로 붙여 넣어도 됩니다. 주소만 찾아서 엽니다.</p>' +
      '<textarea class="textarea" name="link" rows="4" placeholder="https://…#/r/…" autofocus></textarea>' +
      '<label class="btn file-btn">' + I('upload') + '콘티 파일(.json) 고르기<input type="file" accept=".json,application/json" data-sheet-file="restore" hidden></label>', function (f) {
      var t = (f.link || '').trim(), p = PC.Share.extractPayload(t) || (/^[zb][A-Za-z0-9_\-]{20,}$/.test(t) ? t : '');
      if (!p) { toast('콘티 주소를 찾지 못했습니다'); return false; }
      setTimeout(function () { go('#/r/' + p); }, 30);
    }, { ok: '열기' });
  }

  /* ---------------------------------------------------------------- 보내기 */
  function shareSetSheet(set) {
    var db = App.db, pkg = PC.Share.pack(db, set);
    openSheet('팀에 보내기', '<p class="confirm-text">주소를 만드는 중…</p>', null);
    PC.Share.encode(pkg).then(function (payload) {
      var base = location.protocol === 'file:' ? '' : location.href;
      var link = base ? PC.Share.linkFor(base, payload) : '';
      App._share = { set: set, link: link, pkg: pkg };
      var noSongs = set.items.filter(function (it) { return !PC.byId(db.songs, it.songId); }).length;
      var body = '<p class="confirm-text"><b>' + esc(set.name) + '</b> · ' + set.items.length + '곡과 코드·가사가 주소 하나에 들어갑니다. 받은 사람은 주소를 누르면 미리 보고 저장할 수 있습니다.</p>' +
        (link ? '<div class="share-link"><code>' + esc(link.slice(0, 64)) + '…</code><small>' + link.length.toLocaleString() + '자' + (link.length > 7000 ? ' · 길어서 일부 앱에서 잘릴 수 있습니다. 파일로 보내기를 권합니다' : '') + '</small></div>' :
          '<div class="notice warn">' + I('alert') + '<span>지금은 파일(file://)로 열려 있어 주소를 만들 수 없습니다. 인터넷 주소(GitHub Pages 등)에 올린 뒤에는 링크로 보낼 수 있습니다. 지금은 파일로 보내 주세요.</span></div>') +
        '<label class="toggle-row"><span><b>요약 글도 함께</b><small>곡 순서·키·섬기는 사람을 메시지에 적어 보냅니다</small></span><span class="switch"><input type="checkbox" id="share-sum" checked><span></span></span></label>' +
        (noSongs ? '<p class="hint">곡 정보가 없는 항목 ' + noSongs + '개는 제목 없이 갑니다.</p>' : '') +
        '<div class="share-grid">' + (link ? '<button class="btn primary" type="button" data-sheet-act="share-link">' + I('share') + '카톡 등으로 보내기</button>' +
        '<button class="btn" type="button" data-sheet-act="copy-link">' + I('copy') + '주소 복사</button>' : '') +
        '<button class="btn' + (link ? '' : ' primary') + '" type="button" data-sheet-act="share-file">' + I('file') + '파일로 보내기</button></div>' +
        (PC.servers(db, set).some(function (x) { return x.phone; }) ? '<button class="btn block team-bulk-btn" type="button" data-sheet-act="team-bulk-from-share">' + I('message') + '섬기는 분께 한 분씩 문자</button>' : '') +
        '<button class="btn block team-bulk-btn" type="button" data-sheet-act="to-bulletin">' + I('file') + '주보 만들기로 곡 순서 보내기</button><p class="hint">주보에는 곡 제목과 찬송가 번호만 갑니다.</p>' +
        '<p class="hint">받는 사람도 이 앱을 같은 주소에서 엽니다. 서버에 아무것도 올라가지 않습니다.</p>';
      $('#sheet .sheet-body').innerHTML = body;
    }, function () { $('#sheet .sheet-body').innerHTML = '<p class="confirm-text">주소를 만들지 못했습니다. 파일로 보내 주세요.</p><button class="btn primary" type="button" data-sheet-act="share-file">' + I('file') + '파일로 보내기</button>'; App._share = { set: set, pkg: pkg }; });
  }
  /* 주보 만들기(7호)로: 같은 기기면 우편함, 아니면 파일 */
  function sendToBulletin(set) {
    var pkg = PC.Share.songsPack(App.db, [set]);
    if (!pkg.sets[0].songs.length) { toast('콘티에 곡을 먼저 넣어 주세요'); return; }
    if (typeof Family !== 'undefined' && Family.here() && Family.sendFrom('conti', 'bulletin', pkg)) {
      closeSheet();
      toast('곡 순서를 보냈습니다. 주보 만들기를 열면 받습니다', '열기', function () { location.href = '../bulletin/'; });
      return;
    }
    shareFile(JSON.stringify(pkg), safeName(set.date + ' ' + set.name) + '.songs.json', 'application/json');
  }
  function markSent(set) { if (!set || set.received) return; set.sentAt = PC.now().toISOString(); save(); }

  /* 섬기는 분께 한 분씩 문자 (파트·곡·주소가 사람마다 들어감) */
  var teamCtx = null;
  function teamBulkSheet(set) {
    var db = App.db, me = db.settings.me.name, list = PC.servers(db, set).filter(function (x) { return !me || x.name !== me; }), ok = list.filter(function (x) { return x.phone; });
    if (!ok.length) { toast('팀 화면에서 팀원 연락처를 먼저 적어 주세요'); return; }
    openSheet('한 분씩 문자', '<p class="confirm-text">주소를 만드는 중…</p>', null);
    $('#sheet').addEventListener('close', function h() { $('#sheet').removeEventListener('close', h); refresh(); });
    var done = function (link) {
      teamCtx = { set: set, link: link };
      var miss = list.length - ok.length;
      $('#sheet .sheet-body').innerHTML = '<p class="confirm-text"><b>' + esc(set.name) + '</b>에 섬기는 ' + ok.length + '명. 이름 옆 "보내기"를 누르면 그분 파트와 곡 목록' + (link ? ', 콘티 주소' : '') + '가 들어간 문자 창이 열립니다.</p>' +
        V.field('문구', '<textarea class="textarea" rows="5" id="team-tpl">' + esc(db.settings.teamMsg) + '</textarea>') +
        '<p class="hint">{이름} {파트} {날짜} {예배} {곡} {메모} {말씀} {주소}는 사람마다 바뀝니다. 고친 문구는 다음에도 씁니다.' + (link ? '' : ' 지금은 파일로 열려 있어 주소는 빠집니다.') + '</p>' +
        '<ul class="list panel bulk-list">' + ok.map(function (x) {
          return '<li class="item">' + V.av(x.name) + '<span class="main"><span class="title">' + esc(x.name) + '</span><span class="meta">' + esc((x.roles.join(' · ') || '섬김') + ' · ' + x.phone) + '</span></span>' +
            '<span class="end"><button class="btn sm" type="button" data-sheet-act="team-send" data-v="' + esc(x.name) + '">' + I('message', 'sm') + '보내기</button></span></li>';
        }).join('') + '</ul>' + (miss ? '<p class="hint">연락처가 없는 ' + miss + '명(' + esc(list.filter(function (x) { return !x.phone; }).map(function (x) { return x.name; }).join(', ')) + ')은 빠졌습니다. 팀 화면에서 번호를 적을 수 있습니다.</p>' : '');
    };
    if (location.protocol === 'file:') { done(''); return; }
    PC.Share.encode(PC.Share.pack(db, set)).then(function (payload) { done(PC.Share.linkFor(location.href, payload)); }, function () { done(''); });
  }
  function teamSend(el) {
    var db = App.db, c = teamCtx; if (!c) return;
    var x = PC.servers(db, c.set).filter(function (y) { return y.name === el.getAttribute('data-v'); })[0];
    if (!x || !x.phone) return;
    var tpl = ($('#team-tpl') || {}).value;
    if (tpl && tpl.trim() && tpl !== db.settings.teamMsg) db.settings.teamMsg = tpl;
    var text = PC.teamMessage(db, c.set, x, c.link, tpl);
    markSent(c.set);
    el.closest('li').classList.add('sent');
    el.innerHTML = I('check', 'sm') + '보냄';
    location.href = 'sms:' + x.phone.replace(/[^\d+]/g, '') + '?&body=' + encodeURIComponent(text);
  }
  function jumpTo(sel, focus) {
    setTimeout(function () {
      var el = $(sel); if (!el) return;
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (focus && el.focus) setTimeout(function () { el.focus({ preventScroll: true }); }, 250);
    }, 40);
  }

  function shareMessage() {
    var c = App._share, withSum = $('#share-sum') ? $('#share-sum').checked : true;
    return (withSum ? R.summary(App.db, c.set) + '\n\n' : '🎵 ' + c.set.name + ' 콘티\n') + '▶ 콘티 열기 (코드·가사 포함)\n' + c.link;
  }

  /* ---------------------------------------------------------------- 콘티 조작 */
  function curSet(id) { return PC.byId(App.db.sets, id); }
  function touchSet(set) { set.updatedAt = PC.now().toISOString(); }
  function findItem(set, itemId) { return set ? set.items.filter(function (x) { return x.id === itemId; })[0] : null; }
  function createSet() {
    var set = PC.newSet(App.db);
    App.db.sets.push(set); App.db.settings.onboarded = true; flush();
    go('#/set/' + set.id);
    setTimeout(function () { addSongSheet(set); }, 120);
  }
  function addItem(set, song) {
    var it = PC.normalizeItem({ songId: song.id, key: PC.keyFor(App.db, set, song) || '', capo: 'auto' });
    set.items.push(it); touchSet(set); save();
    return it;
  }
  function addSongSheet(set) {
    App.ui.pickQ = ''; App.ui.pickTag = '';
    openSheet('곡 넣기 · ' + esc(set.name), '<div id="picker" data-set="' + esc(set.id) + '">' + V.picker(set) + '</div>', null);
  }
  function refreshPicker(keepFocus) {
    var box = $('#picker'); if (!box) return;
    var set = curSet(box.getAttribute('data-set')); if (!set) return;
    var q = $('#pick-q'), pos = q ? q.selectionStart : 0;
    box.innerHTML = V.picker(set);
    if (keepFocus) { var n = $('#pick-q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }
  }
  function roleSheet(set) {
    var used = {}; set.team.forEach(function (t) { used[t.role] = 1; });
    openSheet('자리 추가', '<div class="chips">' + PC.ROLES.map(function (r) {
      return '<label class="chip"><input type="checkbox" name="roles" value="' + esc(r) + '"' + (used[r] ? '' : '') + '><span>' + esc(r) + (used[r] ? ' ✓' : '') + '</span></label>';
    }).join('') + '</div>' + V.field('다른 자리', '<input class="input" name="other" placeholder="예: 바이올린, 찬양대">'), function (f) {
      var list = (f.roles || []).slice(); if ((f.other || '').trim()) list.push(f.other.trim());
      if (!list.length) { toast('자리를 골라 주세요'); return false; }
      list.forEach(function (r) {
        var who = '';
        App.db.people.forEach(function (p) { if (!who && p.roles.indexOf(r) >= 0 && !set.team.some(function (t) { return t.name === p.name; })) who = ''; });
        set.team.push({ role: r, name: who });
      });
      touchSet(set); save(); refresh();
    }, { ok: '추가' });
  }
  function songToSetSheet(song) {
    var up = PC.upcomingSets(App.db);
    openSheet('어느 콘티에 넣을까요', (up.length ? '<ul class="panel list">' + up.map(function (s) {
      var has = s.items.some(function (it) { return it.songId === song.id; });
      return '<li><button class="item" type="button" data-sheet-act="to-set" data-id="' + esc(s.id) + '" data-song="' + esc(song.id) + '"' + (has ? ' disabled' : '') + '><span class="ico">' + I('list') + '</span><span class="main"><span class="title">' + esc(s.name) + '</span><span class="meta">' + esc(PC.fmtShort(s.date) + ' · ' + s.items.length + '곡' + (has ? ' · 이미 들어 있음' : '')) + '</span></span></button></li>';
    }).join('') + '</ul>' : '<p class="hint">다가오는 콘티가 없습니다.</p>') +
      '<button class="btn" type="button" data-sheet-act="to-new-set" data-song="' + esc(song.id) + '">' + I('plus') + '새 콘티를 만들어 넣기</button>', null);
  }
  function personSheet(p) {
    var isNew = !p;
    p = p || { id: PC.uid('p'), name: '', roles: [], phone: '', note: '' };
    openSheet(isNew ? '팀원 추가' : '팀원', V.field('이름', '<input class="input" name="name" value="' + esc(p.name) + '" autocomplete="off"' + (isNew ? ' autofocus' : '') + '>') +
      '<div class="field"><span>파트 (여러 개)</span><div class="chips">' + PC.ROLES.map(function (r) {
        return '<label class="chip"><input type="checkbox" name="roles" value="' + esc(r) + '"' + (p.roles.indexOf(r) >= 0 ? ' checked' : '') + '><span>' + esc(r) + '</span></label>';
      }).join('') + '</div></div>' +
      V.field('연락처', '<input class="input" name="phone" type="tel" inputmode="tel" value="' + esc(p.phone) + '" placeholder="010-0000-0000">') +
      V.field('메모', '<input class="input" name="note" value="' + esc(p.note) + '">'), function (f) {
      if (!(f.name || '').trim()) { toast('이름을 적어 주세요'); return false; }
      p.name = f.name.trim(); p.roles = f.roles || []; p.phone = (f.phone || '').trim(); p.note = (f.note || '').trim();
      if (isNew) App.db.people.push(PC.normalizePerson(p));
      save(); refresh(); toast(isNew ? p.name + '님을 추가했습니다' : '저장했습니다');
    }, { extra: isNew ? '' : '<button class="btn danger" type="button" data-sheet-act="person-del" data-id="' + esc(p.id) + '">' + I('trash') + '삭제</button>' });
  }
  function newSong(seed) {
    seed = seed || {};
    var s = PC.normalizeSong({ title: seed.title || '새 곡', originalKey: seed.key || 'G', time: '4/4', chordpro: seed.chordpro || '', createdAt: PC.now().toISOString(), updatedAt: PC.now().toISOString() });
    App.db.songs.push(s); App.db.settings.onboarded = true; flush();
    return s;
  }
  function importSongs(songs, after) {
    if (!songs.length) { toast('곡을 찾지 못했습니다. ChordPro나 코드·가사 텍스트인지 확인해 주세요'); return; }
    var names = {}; App.db.songs.forEach(function (s) { names[PC.normTitle(s.title)] = 1; });
    var fresh = songs.filter(function (s) { return !names[PC.normTitle(s.title)]; });
    var skip = songs.length - fresh.length;
    if (!fresh.length) { toast('같은 제목의 곡이 이미 있습니다'); return; }
    confirmSheet('곡 가져오기', fresh.length + '곡을 추가합니다' + (skip ? ' (같은 제목 ' + skip + '곡은 건너뜀)' : '') + '.<br><small>' + esc(fresh.slice(0, 8).map(function (s) { return s.title + ' · ' + s.originalKey; }).join(', ') + (fresh.length > 8 ? ' …' : '')) + '</small>', '추가하기').then(function (ok) {
      if (!ok) return;
      var snap = snapshot();
      App.db.songs = App.db.songs.concat(fresh); App.db.settings.onboarded = true; flush();
      if (fresh.length === 1) go('#/song/' + fresh[0].id); else go('#/songs');
      toast(fresh.length + '곡을 추가했습니다', '되돌리기', function () { restoreSnap(snap); });
      if (after) after();
    });
  }
  function deleteWithUndo(msg, fn) {
    var snap = snapshot();
    fn(); flush();
    toast(msg, '되돌리기', function () { restoreSnap(snap); });
  }
  function tempSet(song) {
    return PC.normalizeSet({ id: 'tmp', name: song.title, date: PC.todayISO(), items: [{ songId: song.id, capo: 'auto' }] });
  }
  function rerenderPreview(song) {
    var box = $('.cp-preview'); if (!box) return;
    var sheet = $('.sv-sheet', box);
    var pk = App.ui.previewKey && M.isMinorKey(App.ui.previewKey) === M.isMinorKey(song.originalKey) ? App.ui.previewKey : song.originalKey;
    if (sheet) sheet.outerHTML = V.songPreviewSheet(song, pk);
    $$('[data-act="chord-mode"]', box).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === App.db.settings.view.chordMode)); });
  }

  /* ---------------------------------------------------------------- 내보내기 */
  function exportPayload(set) {
    var db = App.db, t = App.ui.exp.type, base = safeName(set.date + ' ' + set.name);
    if (t === 'slides') return { text: V.exportText(db, set, t), file: base + ' 가사.txt', mime: 'text/plain;charset=utf-8' };
    if (t === 'md') return { text: R.markdown(db, set), file: base + '.md', mime: 'text/markdown;charset=utf-8' };
    if (t === 'cho') return { text: R.chordproBundle(db, set), file: base + '.cho', mime: 'text/plain;charset=utf-8' };
    if (t === 'print') return { text: standaloneHtml(set.name, R.printHtml(db, set, App.ui.exp)), file: base + ' 악보.html', mime: 'text/html;charset=utf-8', share: R.summary(db, set) };
    if (t === 'lyrics') return { text: standaloneHtml(set.name + ' 가사', R.lyricsHtml(db, set)), file: base + ' 가사만.html', mime: 'text/html;charset=utf-8', share: R.lyricsText(db, set) };
    return { text: R.summary(db, set), file: base + ' 요약.txt', mime: 'text/plain;charset=utf-8' };
  }
  function usageRange() { return V.rangeOf(App.ui.usage); }

  /* ---------------------------------------------------------------- click */
  function onClick(e) {
    var sa = e.target.closest('[data-sheet-act]');
    if (sa) return onSheetAct(sa, e);
    if (e.target.closest('[data-close]')) { closeSheet(); return; }
    var el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type !== 'button')) return;
    var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), db = App.db, d = el.dataset;
    var set = id ? curSet(id) : null;
    switch (act) {
      case 'go': go(d.href); break;
      case 'new-set': createSet(); break;
      case 'open-set': go('#/set/' + id); break;
      case 'open-song': go('#/song/' + id); break;
      case 'open-link': openLinkSheet(); break;
      case 'play-set': if (set && set.items.length) PC.Player.open(set, d.sub); break;
      case 'stage-set': go('#/stage/' + id); break;
      case 'share-set': if (set) shareSetSheet(set); break;
      case 'team-bulk': if (set) teamBulkSheet(set); break;
      case 'goto-word': if (location.hash !== '#/set/' + id) go('#/set/' + id); jumpTo('#set-scripture', true); break;
      case 'goto-team': {
        if (location.hash !== '#/set/' + id) go('#/set/' + id);
        jumpTo('#team-sec');
        setTimeout(function () { var e = Array.prototype.slice.call(document.querySelectorAll('.team-rows input')).filter(function (x) { return !x.value; })[0]; if (e) e.focus({ preventScroll: true }); }, 300);
        break;
      }
      case 'goto-warn': {
        if (location.hash !== '#/set/' + id) go('#/set/' + id);
        setTimeout(function () {
          var w = $('.si-warn.urgent, .si-warn.due') || $('.si-warn'); if (!w) return;
          var li = w.closest('.song-item');
          if (li && !li.classList.contains('open')) { var t = li.querySelector('[data-act="toggle-item"]'); if (t) t.click(); }
          if (li) jumpTo('#' + li.id);
        }, 60);
        break;
      }
      case 'add-to-set': { var s0 = PC.byId(db.songs, d.song); if (set && s0) { addItem(set, s0); refresh(); toast('"' + s0.title + '"을(를) ' + set.name + '에 넣었습니다'); } break; }
      case 'toggle-item': App.ui.openItems[d.sub] = !App.ui.openItems[d.sub]; refresh(); break;
      case 'trans-kind': {   /* 2.3 넘어가기 방법: 같은 것을 다시 누르면 지움 */
        var ti = findItem(set, d.sub); if (!ti) return;
        ti.trans.kind = ti.trans.kind === d.v ? '' : d.v;
        touchSet(set); save(); refresh(); break;
      }
      case 'goto-trans': jumpTo('#tr-' + d.sub); setTimeout(function () { var x = $('#tr-' + d.sub + ' input'); if (x) x.focus({ preventScroll: true }); }, 400); break;
      case 'chord-mode': { db.settings.view.chordMode = d.v; save(); var sg0 = App.route.name === 'song' ? PC.byId(db.songs, App.route.id) : null; if (sg0) rerenderPreview(sg0); else refresh(); break; }
      case 'song-lyrics': { App.ui.songLyrics = !App.ui.songLyrics; el.setAttribute('aria-pressed', String(App.ui.songLyrics)); var sg1 = PC.byId(db.songs, App.route.id); if (sg1) rerenderPreview(sg1); break; }
      case 'view-chordmode': db.settings.view.chordMode = d.v; save(); refresh(); break;
      case 'exp-chordmode': App.ui.exp.chordMode = d.v; refresh(); break;
      case 'move-item': {
        var k = set.items.findIndex(function (x) { return x.id === d.sub; }), j = k + Number(d.v);
        if (k < 0 || j < 0 || j >= set.items.length) return;
        var tmp = set.items[k]; set.items[k] = set.items[j]; set.items[j] = tmp;
        touchSet(set); save(); refresh(); break;
      }
      case 'key-step': {
        var it = findItem(set, d.sub); if (!it) return;
        it.key = M.transposeKey(PC.itemInfo(db, it, {}).target, Number(d.v));
        PC.rememberKey(db, set, it); touchSet(set); save(); refresh(); break;
      }
      case 'play-key': if (!PC.Audio.playKey(d.v)) toast('이 브라우저는 소리를 낼 수 없습니다'); break;
      case 'del-item': {
        var it2 = findItem(set, d.sub), sg = it2 ? PC.byId(db.songs, it2.songId) : null;
        deleteWithUndo('"' + (sg ? sg.title : '곡') + '"을(를) 뺐습니다', function () { set.items = set.items.filter(function (x) { return x.id !== d.sub; }); touchSet(set); refresh(); });
        break;
      }
      case 'add-song': if (set) addSongSheet(set); break;
      case 'add-role': if (set) roleSheet(set); break;
      case 'del-role': set.team.splice(Number(d.sub), 1); touchSet(set); save(); refresh(); break;
      case 'dup-set': { var c = PC.duplicateSet(db, set); db.sets.push(c); flush(); go('#/set/' + c.id); toast('복제했습니다. 날짜를 확인해 주세요'); break; }
      case 'del-set':
        confirmSheet('콘티 삭제', esc(set.name) + ' (' + esc(PC.fmtShort(set.date)) + ') 콘티를 삭제합니다. 곡은 곡 목록에 그대로 남습니다.', '삭제', true).then(function (ok) {
          if (!ok) return;
          deleteWithUndo('콘티를 삭제했습니다', function () { db.sets = db.sets.filter(function (s) { return s.id !== id; }); go('#/sets'); });
        }); break;

      case 'new-song': { var ns = newSong({ title: App.ui.songQ.trim() || '' }); if (!App.ui.songQ.trim()) ns.title = ''; save(); App.ui.songMode = wide ? 'both' : 'edit'; go('#/song/' + ns.id); setTimeout(function () { var t = $('[data-bind="song.title"]'); if (t) t.focus(); }, 80); break; }
      case 'song-sort': App.ui.songSort = d.v; refresh(); break;
      case 'song-tag': App.ui.songTag = d.v; refresh(); break;
      case 'paste-song':
        openSheet('붙여 넣어 새 곡', V.field('제목', '<input class="input" name="title" autocomplete="off" autofocus>') +
          V.field('원곡 키', '<select class="select" name="key">' + M.MAJOR_KEYS.concat(M.MINOR_KEYS).map(function (k) { return '<option' + (k === 'G' ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>') +
          V.field('코드·가사', '<textarea class="textarea mono" name="body" rows="10" placeholder="ChordPro([G]가사) 또는 위 줄 코드, 아래 줄 가사"></textarea>'), function (f) {
          if (!(f.body || '').trim()) { toast('코드·가사를 붙여 넣어 주세요'); return false; }
          var got = R.importSongs(f.body, f.title || '붙여 넣은 곡')[0];
          var s1 = newSong({ title: (f.title || '').trim() || (got ? got.title : '붙여 넣은 곡'), key: f.key, chordpro: got ? got.chordpro : f.body });
          if (got) { s1.bpm = got.bpm; s1.ccli = got.ccli; s1.copyright = got.copyright; s1.artist = got.artist; }
          save(); setTimeout(function () { go('#/song/' + s1.id); }, 30);
        }, { ok: '만들기' }); break;
      case 'play-song': { var s2 = PC.byId(db.songs, id); if (s2) PC.Player.open(tempSet(s2), null, true); break; }
      case 'song-to-set': { var s3 = PC.byId(db.songs, id); if (s3) songToSetSheet(s3); break; }
      case 'fix-key': { var s4 = PC.byId(db.songs, id); s4.originalKey = M.normKeyName(d.v); s4.updatedAt = PC.now().toISOString(); save(); refresh(); break; }
      case 'song-mode': App.ui.songMode = d.v; refresh(); break;
      case 'transpose-song': {
        var s5 = PC.byId(db.songs, id), to = d.v;
        confirmSheet('원곡 키 바꾸기', esc(s5.title) + '의 코드를 ' + esc(s5.originalKey) + '에서 ' + esc(to) + '로 다시 적습니다. 2줄 형식으로 적은 곡은 ChordPro 형식([G]가사)으로 바뀝니다.', '바꾸기').then(function (ok) {
          if (!ok) return;
          var snap = snapshot(), ch = M.parseChart(s5.chordpro);
          s5.chordpro = M.chartToChordPro({ meta: {}, sections: ch.sections }, M.rawDiff(s5.originalKey, to), M.preferFlat(to)).trim();
          s5.originalKey = to; s5.updatedAt = PC.now().toISOString(); App.ui.previewKey = '';
          flush(); refresh(); toast('원곡 키를 ' + to + '로 바꿨습니다', '되돌리기', function () { restoreSnap(snap); });
        }); break;
      }
      case 'add-link': { var s6 = PC.byId(db.songs, id); s6.links.push({ label: '', url: '' }); save(); refresh(); setTimeout(function () { var all = $$('[data-bind="link.url"]'); if (all.length) all[all.length - 1].focus(); }, 50); break; }
      case 'del-link': { var s7 = PC.byId(db.songs, id); s7.links.splice(Number(d.sub), 1); save(); refresh(); break; }
      case 'export-song': { var s8 = PC.byId(db.songs, id); download(R.songChordPro(s8), safeName(s8.title) + '.cho', 'text/plain;charset=utf-8'); toast('저장했습니다'); break; }
      case 'del-song': {
        var s9 = PC.byId(db.songs, id), used = db.sets.filter(function (s) { return s.items.some(function (it) { return it.songId === id; }); }).length;
        confirmSheet('곡 삭제', esc(s9.title) + '을(를) 삭제합니다.' + (used ? '<br>이 곡이 들어 있는 콘티 ' + used + '개에서는 "삭제된 곡"으로 남습니다.' : ''), '삭제', true).then(function (ok) {
          if (!ok) return;
          deleteWithUndo('곡을 삭제했습니다', function () { db.songs = db.songs.filter(function (s) { return s.id !== id; }); go('#/songs'); });
        }); break;
      }

      case 'set-inst': db.settings.me.instrument = d.v; save(); refresh(); break;
      case 'add-person': personSheet(null); break;
      case 'edit-person': personSheet(PC.byId(db.people, id)); break;

      case 'export-type': App.ui.exp.type = d.v; refresh(); break;
      case 'exp-per': db.settings.perSlide = Number(d.v); save(); refresh(); break;
      case 'export-share': { var p1 = exportPayload(set); if (App.ui.exp.type === 'print' || App.ui.exp.type === 'lyrics' || App.ui.exp.type === 'cho') shareFile(p1.text, p1.file, p1.mime); else shareText(set.name, p1.text); break; }
      case 'export-copy': { var p2 = exportPayload(set); copyText(p2.share || p2.text).then(function (ok) { toast(ok ? '복사했습니다' : '복사하지 못했습니다. 파일로 저장해 주세요'); }); break; }
      case 'export-file': { var p3 = exportPayload(set); download(p3.text, p3.file, p3.mime); toast('저장했습니다: ' + p3.file); break; }
      case 'export-print': {
        var t = App.ui.exp.type;
        if (t === 'print') printHtml(R.printHtml(db, set, App.ui.exp));
        else if (t === 'lyrics') printHtml(R.lyricsHtml(db, set), 'lyr-print');
        else printHtml('<h1>' + esc(set.name) + '</h1><pre class="print-pre">' + esc(exportPayload(set).text) + '</pre>');
        break;
      }

      case 'usage-range': App.ui.usage = d.v; refresh(); break;
      case 'usage-csv': { var r1 = usageRange(); download(R.usageCSV(db, r1[0], r1[1]), '찬양사용보고-' + r1[0] + '_' + r1[1] + '.csv', 'text/csv;charset=utf-8'); toast('CSV를 저장했습니다. 엑셀에서 열 수 있습니다'); break; }
      case 'usage-share': { var r2 = usageRange(); shareText('찬양 사용 보고', R.usageText(db, r2[0], r2[1])); break; }
      case 'usage-copy': { var r3 = usageRange(); copyText(R.usageText(db, r3[0], r3[1])).then(function (ok) { toast(ok ? '복사했습니다' : '복사하지 못했습니다'); }); break; }
      case 'usage-print': { var r4 = usageRange(); printHtml(R.mdToHtml(R.usageText(db, r4[0], r4[1]))); break; }

      case 'set-font': db.settings.fontScale = Number(d.v); save(); applyLook(); refresh(); break;
      case 'set-theme': db.settings.theme = d.v; save(); applyLook(); refresh(); break;
      case 'set-season': db.settings.seasonMode = d.v; save(); applyLook(); refresh(); break;
      case 'view-size': db.settings.view.size = Number(d.v); save(); refresh(); break;

      case 'stage-window': PC.Stage.openWindow(); break;
      case 'stage-here': PC.Stage.here(); break;
      case 'stage-black': PC.Stage.black(); break;
      case 'stage-step': PC.Stage.step(Number(d.v)); break;
      case 'stage-go': PC.Stage.go(Number(d.slide)); break;
      case 'stage-per': db.settings.perSlide = Number(d.v); save(); refresh(); break;

      case 'recv-save': saveReceived(d.v === 'play'); break;

      case 'backup': download(JSON.stringify(backupObj(), null, 1), backupName(), 'application/json'); markBackup(); toast('백업 파일을 저장했습니다'); break;
      case 'backup-share': shareFile(JSON.stringify(backupObj()), backupName(), 'application/json').then(function (ok) { if (ok) markBackup(); }); break;
      case 'export-all': if (!db.songs.length) { toast('곡이 없습니다'); break; } download(db.songs.map(function (s) { return R.songChordPro(s); }).join('\n{new_song}\n\n'), '찬양콘티-모든곡-' + PC.todayISO() + '.cho', 'text/plain;charset=utf-8'); toast(db.songs.length + '곡을 저장했습니다'); break;
      case 'persist': PC.Store.persist().then(function (r) { toast(r ? '이 기기에서 기록을 오래 보관하도록 요청했습니다' : '이 브라우저는 요청을 받지 않았습니다. 홈 화면에 설치하면 더 안전합니다'); }); break;
      case 'sample':
        (db.songs.length || db.sets.length ? confirmSheet('샘플 데이터', '지금 기록을 샘플 기록(직접 지은 예시 곡 6곡, 가상 팀원)으로 바꿉니다. 아래 "되돌리기"로 복구할 수 있습니다.', '샘플 불러오기') : Promise.resolve(true)).then(function (ok) {
          if (!ok) return;
          var snap = snapshot();
          App.db = PC.normalize(PC.Sample.build()); App.db.settings.onboarded = true;
          flush(); applyLook(); go('#/');
          toast('샘플을 불러왔습니다 (가상 팀·예시 곡)', '되돌리기', function () { restoreSnap(snap); });
        }); break;
      case 'reset':
        openSheet('모든 기록 지우기', '<p class="confirm-text">이 기기의 곡·콘티·팀원 기록을 모두 지웁니다. 지우기 전에 백업 파일을 저장해 두세요. 계속하려면 아래에 <b>삭제</b>라고 적어 주세요.</p>' +
          '<input class="input" name="w" autocomplete="off" autofocus>', function (f) {
          if ((f.w || '').trim() !== '삭제') { toast('"삭제"라고 적어 주세요'); return false; }
          var snap = snapshot();
          App.db = PC.emptyDB(); flush(); applyLook(); go('#/');
          toast('모두 지웠습니다', '되돌리기', function () { restoreSnap(snap); });
        }, { ok: '모두 지우기' }); break;
      case 'install':
        if (App.installPrompt) { App.installPrompt.prompt(); App.installPrompt.userChoice.then(function () { App.installPrompt = null; refresh(); }); } break;
    }
  }

  function onSheetAct(el) {
    var act = el.getAttribute('data-sheet-act'), id = el.getAttribute('data-id'), db = App.db, d = el.dataset;
    switch (act) {
      case 'pick-tag': App.ui.pickTag = d.v; refreshPicker(false); break;
      case 'pick-song': {
        var set = curSet($('#picker').getAttribute('data-set')), song = PC.byId(db.songs, id);
        if (!set || !song) return;
        if (set.items.some(function (it) { return it.songId === song.id; })) { toast('이미 들어 있는 곡입니다'); return; }
        addItem(set, song); refreshPicker(false); toast('"' + song.title + '" 넣음 · 지금 ' + set.items.length + '곡');
        if (App.route.name === 'set') refresh();
        break;
      }
      case 'pick-new': {
        var set2 = curSet(id), s = newSong({ title: App.ui.pickQ.trim() || '새 곡' });
        addItem(set2, s); closeSheet(); App.ui.songMode = wide ? 'both' : 'edit'; go('#/song/' + s.id);
        toast('콘티에 넣고 곡 편집을 엽니다. 코드·가사를 적어 주세요');
        break;
      }
      case 'to-set': { var st = curSet(id), sg = PC.byId(db.songs, d.song); addItem(st, sg); closeSheet(); toast('"' + sg.title + '"을(를) ' + st.name + '에 넣었습니다', '콘티 열기', function () { go('#/set/' + st.id); }); refresh(); break; }
      case 'to-new-set': { var ns = PC.newSet(db); db.sets.push(ns); addItem(ns, PC.byId(db.songs, d.song)); closeSheet(); flush(); go('#/set/' + ns.id); break; }
      case 'person-del': closeSheet(); deleteWithUndo('팀원을 삭제했습니다', function () { db.people = db.people.filter(function (p) { return p.id !== id; }); refresh(); }); break;
      case 'share-link': { var sl = App._share.set; shareText(sl.name + ' 콘티', shareMessage()).then(function (ok) { if (ok) { markSent(sl); refresh(); } }); break; }
      case 'copy-link': { var sc = App._share.set; copyText(shareMessage()).then(function (ok) { toast(ok ? '복사했습니다. 카톡에 붙여 넣으세요' : '복사하지 못했습니다'); if (ok) { markSent(sc); refresh(); } }); break; }
      case 'to-bulletin': if (App._share) sendToBulletin(App._share.set); break;
      case 'share-file': { var c = App._share; Promise.resolve(shareFile(JSON.stringify(c.pkg), safeName(c.set.date + ' ' + c.set.name) + '.conti.json', 'application/json')).then(function (ok) { if (ok !== false) { markSent(c.set); refresh(); } }); break; }
      case 'team-bulk-from-share': { var sb = App._share.set; closeSheet(); setTimeout(function () { teamBulkSheet(sb); }, 60); break; }
      case 'team-send': teamSend(el); break;
    }
  }

  /* ---------------------------------------------------------------- input binding */
  function applyBind(el) {
    var parts = el.getAttribute('data-bind').split('.'), kind = parts[0], key = parts[1], id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub');
    var val = el.type === 'checkbox' ? el.checked : el.value, db = App.db, obj = null, set = null, song = null;
    if (kind === 'set' || kind === 'item' || kind === 'team' || kind === 'trans') {
      set = curSet(id); if (!set) return;
      obj = kind === 'set' ? set : kind === 'item' ? findItem(set, sub) : kind === 'trans' ? (findItem(set, sub) || {}).trans : set.team[Number(sub)];
      touchSet(set);
    } else if (kind === 'song' || kind === 'link') {
      song = PC.byId(db.songs, id); if (!song) return;
      obj = kind === 'song' ? song : song.links[Number(sub)];
      song.updatedAt = PC.now().toISOString();
    } else if (kind === 'me') obj = db.settings.me;
    else if (kind === 'settings') obj = db.settings;
    if (!obj) return;
    if (kind === 'song' && key === 'bpm') val = PC.Music.clamp(parseInt(val, 10) || 0, 0, 300);
    if (kind === 'song' && key === 'tags') val = PC.splitTags(val);
    if (kind === 'set' && key === 'date' && !val) return;
    obj[key] = val;
    save();
    if (kind === 'song' && (key === 'chordpro')) rerenderPreview(song);
  }
  function onInput(e) {
    var el = e.target;
    if (el.id === 'song-q') { App.ui.songQ = el.value; var pos = el.selectionStart; refresh(); var n = $('#song-q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } return; }
    if (el.id === 'pick-q') { App.ui.pickQ = el.value; refreshPicker(true); return; }
    if (el.hasAttribute('data-bind') && el.type !== 'checkbox' && el.tagName !== 'SELECT') applyBind(el);
  }
  function onChange(e) {
    var el = e.target;
    if (el.hasAttribute('data-sheet-file')) { var f0 = el.files[0]; el.value = ''; if (f0) { closeSheet(); handleRestoreFile(f0); } return; }
    if (el.closest('#sheet')) return;
    if (el.hasAttribute('data-bind')) {
      applyBind(el);
      var b = el.getAttribute('data-bind');
      if (b === 'set.date' || b === 'set.leader' || b === 'item.form' || b === 'trans.text' || b === 'song.bpm' || b === 'song.time' || b === 'song.form') refresh();
      return;
    }
    var act = el.getAttribute('data-act-change');
    if (!act) return;
    var db = App.db, id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub'), set = id ? curSet(id) : null, v = db.settings.view;
    switch (act) {
      case 'item-key': { var it = findItem(set, sub); it.key = el.value; PC.rememberKey(db, set, it); touchSet(set); save(); refresh(); break; }
      case 'item-capo': { var it2 = findItem(set, sub); it2.capo = el.value === 'auto' ? 'auto' : Number(el.value); touchSet(set); save(); refresh(); break; }
      case 'song-key': { var s = PC.byId(db.songs, id); s.originalKey = M.normKeyName(el.value); s.updatedAt = PC.now().toISOString(); App.ui.previewKey = ''; save(); refresh(); break; }
      case 'preview-key': App.ui.previewKey = el.value; refresh(); break;
      case 'view-chords': v.chords = el.checked; save(); break;
      case 'view-shape': v.shape = el.checked; save(); break;
      case 'view-twocol': v.twoCol = el.checked; save(); break;
      case 'slide-titles': db.settings.slideTitles = el.checked; save(); break;
      case 'exp-titles': App.ui.exp.titles = el.checked; refresh(); break;
      case 'exp-sections': App.ui.exp.sections = el.checked; refresh(); break;
      case 'exp-shape': App.ui.exp.shape = el.checked; refresh(); break;
      case 'exp-chords': App.ui.exp.chords = el.checked; refresh(); break;
      case 'restore': if (el.files[0]) handleRestoreFile(el.files[0]); el.value = ''; break;
      case 'import-songs': {
        var files = Array.prototype.slice.call(el.files); el.value = '';
        Promise.all(files.map(function (f) { return readFile(f).then(function (t) { return R.importSongs(t, f.name.replace(/\.[^.]+$/, '')); }); }))
          .then(function (lists) { importSongs([].concat.apply([], lists)); }, function () { toast('파일을 읽지 못했습니다'); });
        break;
      }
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
      st.team = (f.team || '').trim(); st.me.name = (f.name || '').trim(); st.me.instrument = f.inst || 'vocal';
      st.onboarded = true;
      if (st.me.name) App.db.people.push(PC.normalizePerson({ name: st.me.name, roles: [({ vocal: '인도', guitar: '어쿠스틱 기타', keys: '건반', bass: '베이스', drums: '드럼', media: '자막·방송' })[st.me.instrument] || '인도'] }));
      flush(); PC.Store.persist(); render(true);
      toast('준비되었습니다. 곡을 먼저 넣어 보세요', '곡 추가', function () { go('#/songs'); });
    }
  }

  /* ---------------------------------------------------------------- PWA */
  function setupPWA() {
    root.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.installPrompt = e; if (App.route.name === 'home') refresh(); });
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
    if (root.matchMedia) matchMedia('(min-width: 900px)').addEventListener('change', function (e) { App.wide = wide = e.matches; if (App.route.name === 'song') refresh(); });
    root.addEventListener('hashchange', function () { closeSheet(); if (PC.Player.isOpen()) PC.Player.close(); render(true); });
    if (root.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { applyLook(); });
    root.addEventListener('pagehide', function () { if (PC.Store.hasPending()) PC.Store.flush(App.db); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && PC.Store.hasPending()) PC.Store.flush(App.db); });
    PC.Store.on(function (kind) { if (kind === 'error') toast('저장하지 못했습니다. 저장 공간을 확인하고 백업 파일을 받아 두세요.'); });
    PC.Player.boot();

    PC.Store.load().then(function (res) {
      App.db = res.data;
      applyLook();
      render(true);
      if (res.migrated) { flush(); toast('1.0 버전 기록을 2.0으로 옮겼습니다'); }
      setupPWA();
      setInterval(function () { var before = App.season && App.season.label; applyLook(); if (App.season.label !== before) refresh(); }, 60 * 60 * 1000);
    });
  }

  App._test = { applyBind: applyBind, doRestore: doRestore, refresh: refresh, saveReceived: saveReceived, startReceive: startReceive };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

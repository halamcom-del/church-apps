/* =========================================================================
   주보 만들기 1.0 — views (화면 HTML 문자열)
   모든 사용자 입력·받은 자료는 esc()를 거칩니다.
   data-act = 누름, data-act-change = 값 바뀜, data-bind = 적는 즉시 저장
   data-bind 앞말: s 설정 · b 주보 · i 순서 · l 대화 줄 · a 광고 · p 기도 · d 섬김 · v 예배 시간 · k 주소
   ========================================================================= */
(function (root) {
  'use strict';
  var WB = root.WB, esc = WB.esc, I = WB.icon;
  var A = function () { return WB.App; };
  function mode() { return WB.modeOf(A().db); }

  /* ================================================================ 작은 조각 */
  function sec(title, aside) { return '<div class="sec-head"><h2>' + title + '</h2>' + (aside || '') + '</div>'; }
  function empty(icon, title, text, btn) { return '<div class="empty">' + I(icon, 'lg') + '<b>' + title + '</b><p>' + text + '</p>' + (btn || '') + '</div>'; }
  function field(label, html, hint) { return '<label class="field"><span>' + label + '</span>' + html + (hint ? '<small class="hint">' + hint + '</small>' : '') + '</label>'; }
  function at(bind, id, sub, fid) { return ' data-bind="' + bind + '"' + (id ? ' data-id="' + esc(id) + '"' : '') + (sub ? ' data-sub="' + esc(sub) + '"' : '') + (fid ? ' id="' + fid + '"' : ''); }
  function input(attr, val, ph, type, extra) { return '<input class="input" type="' + (type || 'text') + '"' + attr + ' value="' + esc(val) + '" placeholder="' + esc(ph || '') + '" autocomplete="off"' + (extra || '') + '>'; }
  function area(attr, val, ph, rows, extra) { return '<textarea class="textarea" rows="' + (rows || 3) + '"' + attr + ' placeholder="' + esc(ph || '') + '"' + (extra || '') + '>' + esc(val) + '</textarea>'; }
  function btn(act, icon, label, cls, extra) { return '<button class="btn ' + (cls || '') + '" type="button" data-act="' + act + '"' + (extra || '') + '>' + (icon ? I(icon) : '') + label + '</button>'; }
  function idAt(id, v) { return ' data-id="' + esc(id) + '"' + (v != null ? ' data-v="' + esc(v) + '"' : ''); }
  function seg(act, cur, opts, extra) { return '<div class="seg" role="group">' + opts.map(function (o) { return '<button type="button" data-act="' + act + '" data-v="' + esc(o.v) + '"' + (extra || '') + ' aria-pressed="' + (String(o.v) === String(cur)) + '">' + esc(o.label) + '</button>'; }).join('') + '</div>'; }
  function toggle(act, v, on, title, hint, extra) { return '<label class="toggle-row"><span><b>' + title + '</b>' + (hint ? '<small>' + hint + '</small>' : '') + '</span><span class="switch"><input type="checkbox" data-act-change="' + act + '" data-v="' + esc(v) + '"' + (on ? ' checked' : '') + (extra || '') + '><span></span></span></label>'; }
  function row(href, icon, title, meta) { return '<li><a class="item" href="' + esc(href) + '"><span class="ico">' + I(icon) + '</span><span class="main"><span class="title">' + title + '</span><span class="meta wrap">' + meta + '</span></span><span class="end">' + I('right') + '</span></a></li>'; }
  function btnRow(act, icon, title, meta, extra) { return '<li><button class="item" type="button" data-act="' + act + '"' + (extra || '') + '><span class="ico">' + I(icon) + '</span><span class="main"><span class="title">' + title + '</span><span class="meta wrap">' + meta + '</span></span><span class="end">' + I('right') + '</span></button></li>'; }
  function dateBlock(iso) { var d = WB.parseISO(iso); return '<span class="date-block"><b>' + d.getDate() + '</b><small>' + (d.getMonth() + 1) + '월 ' + WB.WD[d.getDay()] + '</small></span>'; }
  function pctBar(p) { return '<span class="meter' + (p >= 100 ? ' ok' : '') + '" role="img" aria-label="준비 ' + p + '%"><i style="width:' + p + '%"></i></span>'; }

  /* ================================================================ 머리띠 */
  function band(kind, title, back, aside) {
    var app = A(), s = app.season, db = app.db;
    if (kind === 'home') {
      return '<header class="band home-band"><div class="band-top"><span class="who">' + esc(db.settings.church || '우리 교회') + '</span><span class="app-name">주보 만들기</span></div>' +
        '<h1>' + esc(app.seasonFixed ? '주보 만들기' : s.label) + '</h1><p class="sub">' + esc(WB.fmtMD(WB.todayISO())) + (app.seasonFixed ? '' : ' · ' + esc(s.countdown)) + '</p>' +
        (app.seasonFixed ? '' : '<div class="ribbon" role="img" aria-label="교회력 한 해 중 오늘의 위치: ' + esc(s.label) + '">' + s.ribbon.map(function (r) { return '<i style="left:' + (r.from * 100).toFixed(2) + '%;width:' + ((r.to - r.from) * 100).toFixed(2) + '%;background:' + r.tint + '"></i>'; }).join('') + '<b style="left:' + (s.marker * 100).toFixed(2) + '%"></b></div>') + '</header>';
    }
    return '<header class="band bar-band">' + (back ? '<a class="icon-btn" href="' + esc(back) + '" aria-label="뒤로">' + I('left') + '</a>' : '') + '<h1>' + title + '</h1>' + (aside != null ? aside : app.seasonFixed ? '' : '<span class="season-chip">' + esc(s.label) + '</span>') + '</header>';
  }
  function page(head, body, cls) { return head + '<main class="view' + (cls ? ' ' + cls : '') + '">' + body + '</main>'; }

  /* ================================================================ 다른 앱에서 온 것 */
  function mailNotices() {
    return WB.Exchange.waiting().map(function (w) {
      return btn('take-mail', 'inbox', '<span><b>' + esc(w.app) + '에서 ' + esc(w.what) + ' ' + w.count + '건이 왔습니다.</b> 눌러서 무엇이 들어가는지 보세요.</span>' + I('right'), 'notice', ' data-v="' + w.from + '"').replace('class="btn notice"', 'class="notice"');
    }).join('');
  }

  /* ================================================================ 처음 화면 · 홈 */
  function onboarding() {
    return '<div class="onboard"><div class="ob-mark">' + I('file', 'lg') + '</div><h2>주보 만들기에 오신 것을 환영합니다</h2>' +
      '<p>예배 순서와 광고를 한 번만 적으면 접는 종이 주보, 휴대폰 주보, 방송실 순서지가 함께 만들어집니다. 적은 내용은 이 기기에만 저장됩니다.</p>' +
      '<form class="panel ob-form" data-form="onboard">' + field('교회 이름', '<input class="input" name="church" placeholder="예: 예시교회" autocomplete="organization">') + field('설교자 <em>(나중에 적어도 됩니다)</em>', '<input class="input" name="pastor" placeholder="예: 정다온 목사" autocomplete="off">') +
      '<button class="btn primary block" type="submit">시작하기</button></form><div class="ob-alt">' + btn('load-sample', 'eye', '예시 주보로 둘러보기', 'ghost') + btn('pick-file', 'upload', '백업 파일 불러오기', 'ghost') + '</div></div>';
  }
  function todoRow(b, c) { return '<li><button class="todo" type="button" data-act="goto"' + idAt(b.id) + ' data-code="' + c.code + '" data-item="' + esc(c.item || '') + '"><span>' + esc(c.label) + '</span><em>적기</em>' + I('right', 'sm') + '</button></li>'; }
  function bulletinItem(b) {
    var r = WB.readiness(A().db, b);
    return '<li><a class="item" href="#/b/' + esc(b.id) + '/info">' + dateBlock(b.date) + '<span class="main"><span class="title">' + esc(b.name) + (b.sample ? ' <span class="tag">예시</span>' : '') + '</span><span class="meta">' + esc(b.sermonTitle || '설교 제목 없음') + ' · ' + esc(WB.seasonLabel(b, mode())) + '</span></span><span class="end"><span class="tag ' + (r.pct >= 100 ? 'ok' : 'due') + '">' + (r.pct >= 100 ? '준비됨' : r.pct + '%') + '</span></span></a></li>';
  }
  function home() {
    var app = A(), db = app.db, out = [];
    if (!db.settings.onboarded && !db.bulletins.length) return band('home') + '<main class="view">' + mailNotices() + onboarding() + '</main>';
    var sun = WB.nextSundayISO(), b = WB.focus(db), last = WB.lastOf(db, '주일예배', sun);
    if (b) {
      var r = WB.readiness(db, b), all = r.todo.length === 0, n = app.ui.allTodo ? 99 : 4;
      out.push('<section class="panel next-card"><div class="nc-top"><span class="tag season">' + esc(WB.relDay(b.date)) + '</span><span class="nc-date">' + esc(WB.fmtDate(b.date)) + '</span></div><h2 class="nc-title">' + esc(b.name) + ' 주보</h2>' +
        '<p class="nc-ref">' + esc([b.sermonTitle, b.sermonText].filter(Boolean).join(' · ') || WB.seasonLabel(b, mode())) + '</p>' +
        '<div class="nc-progress">' + pctBar(r.pct) + '<span>' + (all ? '다 준비되었습니다' : '남은 것 ' + r.todo.length + '가지') + '</span></div>' +
        (all ? '<a class="btn primary big" href="#/b/' + esc(b.id) + '/print">' + I('print') + '미리보고 인쇄하기</a>' : btn('continue', 'pen', '이어서 만들기', 'primary big', idAt(b.id))) +
        (all ? '' : '<ul class="todos">' + r.todo.slice(0, n).map(function (c) { return todoRow(b, c); }).join('') + '</ul>' + (r.todo.length > n ? btn('all-todo', 'down', '남은 것 모두 보기 (' + r.todo.length + ')', 'ghost') : '')) +
        '<div class="nc-actions"><a class="btn" href="#/b/' + esc(b.id) + '/print">' + I('eye') + '미리보기</a><a class="btn" href="#/out/' + esc(b.id) + '">' + I('share') + '인쇄·보내기</a></div></section>');
    } else {
      out.push('<section class="panel next-card"><div class="nc-top"><span class="tag season">' + esc(WB.relDay(sun)) + '</span><span class="nc-date">' + esc(WB.fmtDate(sun)) + '</span></div><h2 class="nc-title">이번 주 주보가 아직 없습니다</h2>' +
        (last ? '<p class="nc-ref">' + esc(WB.shortMD(last.date)) + ' 주보의 순서와 매주 싣는 광고를 그대로 가져와 시작합니다.</p>' + btn('copy-last', 'copy', '지난 주보에서 시작', 'primary big', idAt(last.id)) + btn('new', 'plus', '다른 예배 틀로 시작', '') :
          '<p class="nc-ref">예배 틀을 고르면 순서가 바로 만들어집니다.</p>' + btn('create', 'plus', '주일 낮 예배 주보 만들기', 'primary big', ' data-v="sunday" data-date="' + sun + '"') + btn('new', 'list', '다른 예배 고르기', '')) + '</section>');
    }
    if (db.bulletins.some(function (x) { return x.sample; })) out.push('<div class="notice sample-note">' + I('eye') + '<span>예시 주보를 보고 있습니다. 이름은 모두 지어낸 것입니다.</span>' + btn('clear-sample', '', '예시 지우기', 'sm') + '</div>');
    out.push(mailNotices());
    if (root.Family) out.push(Family.tipHtml('bulletin', I, WB.now()));
    var up = WB.upcoming(db).filter(function (x) { return x !== b; });
    if (up.length) out.push(sec('다른 예배 주보') + '<ul class="list panel">' + up.slice(0, 5).map(bulletinItem).join('') + '</ul>');
    if (b) out.push('<div class="plan-actions">' + btn('new', 'plus', '새 주보', '') + '<a class="btn" href="#/list">' + I('list') + '지난 주보</a></div>');
    var lb = db.settings.lastBackupAt, real = db.bulletins.some(function (x) { return !x.sample; });
    if (root.Family && Family.backupDue(lb, real, WB.now())) out.push(btn('backup', 'alert', '<span>' + (lb ? '마지막 백업이 ' + esc(WB.relDay(lb.slice(0, 10))) + '입니다' : '아직 백업한 적이 없습니다') + '. 눌러서 백업 파일을 받아 두세요.</span>' + I('download'), 'notice').replace('class="btn notice"', 'class="notice warn"'));
    if (app.installPrompt) out.push(btn('install', 'install', '<span>홈 화면에 설치하면 앱처럼 바로 열립니다</span>' + I('right'), 'notice').replace('class="btn notice"', 'class="notice"'));
    out.push('<p class="saved-note">적은 내용은 ' + esc(app.storeLabel()) + '에만 저장됩니다</p>');
    return band('home') + '<main class="view">' + out.join('') + '</main>';
  }

  /* ================================================================ 주보 목록 */
  function listResults() {
    var db = A().db, q = A().ui.q.trim().toLowerCase(), hit = function (b) { return !q || [b.name, b.date, b.sermonTitle, b.sermonText, b.preacher, b.no].join(' ').toLowerCase().indexOf(q) >= 0; };
    var up = WB.upcoming(db).filter(hit), old = WB.past(db).filter(hit);
    return (up.length ? sec('다가오는 예배', '<span class="count">' + up.length + '개</span>') + '<ul class="list panel">' + up.map(bulletinItem).join('') + '</ul>' : '') +
      (old.length ? sec('지난 주보', '<span class="count">' + old.length + '개</span>') + '<ul class="list panel">' + old.slice(0, 80).map(bulletinItem).join('') + '</ul>' : '') +
      (!up.length && !old.length ? (q ? empty('search', '찾는 주보가 없습니다', '다른 말로 찾아 보세요.') : empty('file', '아직 주보가 없습니다', '새 주보를 눌러 예배 틀을 고르세요.')) : '');
  }
  function list() {
    return page(band('bar', '주보', ''), '<div class="toolbar"><div class="search">' + I('search') + '<input class="input" id="list-q" type="search" placeholder="날짜, 설교 제목으로 찾기" aria-label="주보 찾기" value="' + esc(A().ui.q) + '"></div>' + btn('new', 'plus', '새 주보', 'primary') + '</div><div id="list-res" class="stack">' + listResults() + '</div>');
  }
  /* 새 주보 시트의 고르기 목록. picked = 직접 고른 날짜(없으면 예배마다 알맞은 날) */
  function newChoices(picked) {
    var db = A().db, seen = {}, last = [];
    db.bulletins.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).forEach(function (b) { var t = WB.normType(b.type) + (WB.normType(b.type) === '특별 예배' ? b.name : ''); if (!seen[t] && last.length < 4) { seen[t] = 1; last.push(b); } });
    return (last.length ? '<h3 class="sub-h">지난 주보에서 시작</h3><ul class="list pick">' + last.map(function (b) { var d = picked || WB.nextDateFor(b); return btnRow('copy-last', 'copy', esc(b.name), esc(WB.shortMD(b.date)) + ' 주보를 복사해 ' + esc(WB.shortMD(d)) + ' 주보로', idAt(b.id) + ' data-date="' + (picked || '') + '"'); }).join('') + '</ul>' : '') +
      '<h3 class="sub-h">예배 틀에서 시작</h3><ul class="list pick">' + WB.TEMPLATES.map(function (t) { return btnRow('create', 'file', esc(t.label), esc(WB.shortMD(picked || WB.defaultDate(db, t.v)) + ' · ' + t.hint), ' data-v="' + t.v + '" data-date="' + (picked || '') + '"'); }).join('') + '</ul>';
  }

  /* ================================================================ 주보 편집 */
  var TABS = [['info', '기본'], ['order', '순서'], ['news', '소식'], ['duty', '섬김'], ['print', '미리보기']];
  function editor(b, tab) {
    var i = 0; TABS.forEach(function (t, n) { if (t[0] === tab) i = n; }); tab = TABS[i][0];
    var r = WB.readiness(A().db, b), body = { info: tabInfo, order: tabOrder, news: tabNews, duty: tabDuty, print: tabPrint }[tab](b);
    var nav = '<div class="step-nav">' + (i ? '<a class="btn" href="#/b/' + esc(b.id) + '/' + TABS[i - 1][0] + '">' + I('left') + TABS[i - 1][1] + '</a>' : '<span></span>') + (i < 4 ? '<a class="btn primary" href="#/b/' + esc(b.id) + '/' + TABS[i + 1][0] + '">다음: ' + TABS[i + 1][1] + I('right') + '</a>' : '<a class="btn primary" href="#/out/' + esc(b.id) + '">인쇄·보내기' + I('right') + '</a>') + '</div>';
    return band('bar', esc(WB.shortMD(b.date) + ' ' + b.name), '#/', '<button class="pct-btn" type="button" data-act="check"' + idAt(b.id) + ' aria-label="준비 ' + r.pct + '%, 남은 것 보기">' + (r.pct >= 100 ? I('check', 'sm') + '준비됨' : '남은 것 ' + r.todo.length) + '</button>') +
      '<div class="steptabs-wrap"><nav class="steptabs" aria-label="주보 편집">' + TABS.map(function (t) { return '<a href="#/b/' + esc(b.id) + '/' + t[0] + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[1] + '</a>'; }).join('') + '</nav></div>' +
      '<main class="view ed-view' + (tab === 'print' ? ' ed-print' : '') + '"><div class="ed-main">' + body + nav + '</div>' + (tab === 'print' ? '' : '<aside class="ed-aside" aria-label="주보 미리보기">' + asidePreview(b, { order: '2', news: '3', duty: '4' }[tab] || '1') + '</aside>') + '</main>';
  }
  function asidePreview(b, pg) { return seg('pv-pg', pg, [{ v: '1', label: '1면' }, { v: '2', label: '2면' }, { v: '3', label: '3면' }, { v: '4', label: '4면' }]) + '<div class="pv" data-id="' + esc(b.id) + '" data-pg="' + pg + '"></div><div id="fit-mini"></div>'; }

  function tabInfo(b) {
    var ss = WB.seasonFor(b.date, mode()), img = b.coverId && A().db.images[b.coverId], id = b.id;
    var types = WB.WORSHIP_TYPES.indexOf(b.type) < 0 ? [b.type].concat(WB.WORSHIP_TYPES) : WB.WORSHIP_TYPES;
    return '<section class="panel form-panel">' + field('설교 제목', input(at('b.sermonTitle', id, '', 'f-sermonTitle'), b.sermonTitle, '예: 문을 여는 기쁨')) + field('설교 본문', input(at('b.sermonText', id, '', 'f-sermonText'), b.sermonText, '예: 누가복음 1:39-55'), '장과 절만 적습니다. 설교와 성경 봉독 순서에 저절로 들어갑니다.') +
      '<div class="row2">' + field('설교자', input(at('b.preacher', id, '', 'f-preacher'), b.preacher, '예: 정다온 목사')) + field('인도자', input(at('b.leader', id, '', 'f-leader'), b.leader, '예: 김예시 장로')) + '</div></section>' +
      sec('언제, 어디서') + '<section class="panel form-panel"><div class="row2">' + field('날짜', input(at('b.date', id), b.date, '', 'date')) + field('시작 시각', input(at('b.start', id), b.start, '', 'time')) + '</div>' +
      '<p class="season-line"><b>' + esc(WB.seasonLabel(b, mode())) + '</b>' + (b.seasonName.trim() ? '' : ' <small>날짜로 정해집니다</small>') + '</p>' +
      field('예배 이름', input(at('b.name', id), b.name, '예: 주일 낮 예배')) + '<div class="row2">' + field('장소', input(at('b.place', id), b.place, '예: 본당')) + field('주보 호수', input(at('b.no', id), b.no, '예: 51')) + '</div></section>' +
      '<details class="panel more-box"><summary>표지 꾸미기와 그 밖의 칸' + I('down') + '</summary><div class="form-panel">' +
      '<div class="cover-pick"><div class="cover-thumb">' + (img ? '<img src="' + esc(img) + '" alt="고른 표지 사진">' : WB.Paper.art(ss.key, ss.band, ss.tint, ss.soft)) + '</div><div><b>' + (img ? '내 사진 표지' : '절기 그림 표지') + '</b><small class="hint">' + (img ? '휴대폰 주보에는 사진이 들어가지 않습니다.' : '날짜에 맞는 그림이 저절로 들어갑니다.') + '</small><div class="btns"><label class="btn file-btn">' + I('upload') + '사진 고르기<input type="file" accept="image/*" data-act-change="cover"' + idAt(id) + ' hidden></label>' + (img ? btn('cover-del', '', '절기 그림으로', '', idAt(id)) : '') + '</div></div></div>' +
      field('표지 글귀', area(at('b.verse', id), b.verse, '표지 아래에 넣을 짧은 글', 2), '성경 구절을 옮겨 적을 때는 교회에서 쓰는 번역의 사용 조건을 확인하세요.') + field('시리즈 이름', input(at('b.series', id), b.series, '예: 누가복음 함께 읽기')) + field('절기 이름 바꾸기', input(at('b.seasonName', id), b.seasonName, ss.label)) +
      '<div class="row2">' + field('예배 종류', '<select class="select"' + at('b.type', id) + '>' + types.map(function (t) { return '<option' + (t === b.type ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>', '다른 앱에서 순서를 받을 때 이 이름으로 짝을 찾습니다.') + field('목표 시간(분)', input(at('b.target', id), b.target, '', 'number', ' min="0" max="600" inputmode="numeric"')) + '</div>' +
      '<div class="btns">' + btn('dup', 'copy', '이 주보 복제', '', idAt(id)) + btn('del', 'trash', '주보 지우기', 'danger', idAt(id)) + '</div></div></details>';
  }

  function schedLine(b) {
    var s = WB.schedule(b);
    return '<div class="sched' + (s.over ? ' over' : '') + '" id="sched"><b>' + s.start + ' ~ ' + WB.dayMark(s.endDay) + s.end + '</b><span>모두 ' + s.total + '분' + (s.target ? ' · ' + esc(WB.diffLabel(s)) : '') + '</span></div>';
  }
  function tabOrder(b) {
    if (!b.items.length) return empty('list', '예배 순서가 비어 있습니다', '틀을 고르면 순서가 한 번에 들어갑니다.') + '<ul class="list panel">' + WB.TEMPLATES.filter(function (t) { return t.items.length; }).map(function (t) { return btnRow('fill-order', 'file', esc(t.label), esc(t.hint), idAt(b.id, t.v)); }).join('') + '</ul>' + btn('item-add', 'plus', '하나씩 직접 더하기', 'block', idAt(b.id));
    var sc = WB.schedule(b), pub = 0;
    return schedLine(b) + '<ol class="ord panel">' + b.items.map(function (x, i) {
      if (x.pub) pub++;
      var det = [WB.detailOf(b, x)].concat(x.songs.map(WB.songLabel)).filter(Boolean).join(' / '), k = WB.kindOf(x.kind), need = x.pub && ((k.num && !x.num && !x.ref.trim()) || (x.kind === 'praise' && !x.songs.length && !x.ref.trim()));
      return '<li class="ord-row' + (x.pub ? '' : ' in') + '"><button class="ord-main" type="button" data-act="item"' + idAt(b.id) + ' data-sub="' + esc(x.id) + '"><span class="ord-t"><b>' + (x.pub ? pub : '·') + '</b><small>' + sc.rows[i].start + '</small></span><span class="main"><span class="title">' + esc(WB.titleOf(x)) + (x.stand ? ' <span class="tag">기립</span>' : '') + (x.pub ? '' : ' <span class="tag rest">안에서만</span>') + '</span><span class="meta wrap">' + (need ? '<span class="need">' + (k.num ? '번호를 적어 주세요' : '곡을 적어 주세요') + '</span>' : '') + esc([det, WB.personOf(b, x)].filter(Boolean).join(' · ')) + '</span></span></button>' +
        '<span class="ord-mv"><button class="icon-btn" type="button" data-act="item-up"' + idAt(b.id) + ' data-sub="' + esc(x.id) + '" aria-label="' + esc(WB.titleOf(x)) + ' 위로"' + (i ? '' : ' disabled') + '>' + I('up') + '</button><button class="icon-btn" type="button" data-act="item-down"' + idAt(b.id) + ' data-sub="' + esc(x.id) + '" aria-label="' + esc(WB.titleOf(x)) + ' 아래로"' + (i < b.items.length - 1 ? '' : ' disabled') + '>' + I('down') + '</button></span></li>';
    }).join('') + '</ol>' + btn('item-add', 'plus', '순서 더하기', 'block', idAt(b.id)) + '<p class="hint pad-x">줄을 누르면 고칠 수 있습니다. "안에서만"은 방송실 순서지에만 나오고 주보와 단톡 글에는 나오지 않습니다.</p>';
  }
  /* 순서 하나를 고치는 시트 */
  function itemSheet(b, x) {
    var k = WB.kindOf(x.kind), id = b.id, sub = x.id, ap = WB.autoPerson(b, x), ar = WB.autoRef(b, x);
    var refName = { reading: '성경 본문', sermon: '설교 제목', hymn: '찬송 제목', responsive: '교독문 제목', choir: '곡 이름', praise: '덧붙일 말', creed: '무엇으로 고백하나요' }[x.kind] || '내용';
    return '<div class="row2">' + field('순서 이름', input(at('i.title', id, sub, 'i-title'), x.title, k.label)) + field('종류', '<select class="select"' + at('i.kind', id, sub) + '>' + WB.KINDS.map(function (o) { return '<option value="' + o.k + '"' + (o.k === x.kind ? ' selected' : '') + '>' + o.label + '</option>'; }).join('') + '</select>') + '</div>' +
      (k.num ? '<div class="row2 num-row">' + field(x.kind === 'hymn' ? '찬송가 몇 장' : '교독문 몇 번', input(at('i.num', id, sub, 'i-num'), x.num, '번호', 'text', ' inputmode="numeric" maxlength="4"')) + field(refName, input(at('i.ref', id, sub, 'i-ref'), x.ref, '적지 않아도 됩니다')) + '</div>' : x.kind === 'praise' ? field('부를 곡 <em>한 줄에 하나씩</em>', area(at('i.songs', id, sub, 'i-ref'), x.songs.map(WB.songLabel).join('\n'), '곡 이름', 4)) : field(refName, input(at('i.ref', id, sub, 'i-ref'), x.ref, ar || ''), ar ? '비워 두면 "' + esc(ar) + '"이(가) 들어갑니다.' : '')) +
      field('맡은 분', input(at('i.person', id, sub, 'i-person'), x.person, ap || '이름'), ap ? '비워 두면 "' + esc(ap) + '"(으)로 나옵니다.' : '') +
      '<div class="row2">' + field('걸리는 시간(분)', input(at('i.min', id, sub), x.min, '', 'number', ' min="0" max="600" inputmode="numeric"')) + '<div class="field"><span>일어서나요</span>' + seg('item-stand', x.stand ? 1 : 0, [{ v: 0, label: '앉아서' }, { v: 1, label: '일어서서' }], idAt(id) + ' data-sub="' + esc(sub) + '"') + '</div></div>' +
      '<div class="toggles">' + toggle('item-pub', 'pub', x.pub, '주보에 보이기', '끄면 방송실 순서지에만 나옵니다', idAt(id) + ' data-sub="' + esc(sub) + '"') + (x.pub ? '' : toggle('item-pub', 'pre', x.pre, '예배 시작 전에 하는 일', '시작 시각보다 앞으로 계산합니다', idAt(id) + ' data-sub="' + esc(sub) + '"')) + '</div>' +
      '<details class="more-box"' + (x.say || x.cue ? ' open' : '') + '><summary>인도자 멘트와 방송 신호 <small>주보에 나오지 않음</small>' + I('down') + '</summary><div class="form-panel">' + field('인도자 멘트', area(at('i.say', id, sub), x.say, '인도자가 할 말', 2)) + field('방송 신호', area(at('i.cue', id, sub), x.cue, '자막, 마이크, 조명, 영상', 2)) + '</div></details>' +
      '<details class="more-box"' + (x.text || x.lines.length ? ' open' : '') + '><summary>함께 읽는 글' + I('down') + '</summary><div class="form-panel">' + field('글', area(at('i.text', id, sub), x.text, '여기에 붙여 넣거나 글 모음에서 고르세요', 5)) + btn('item-lib', 'book', '글 모음에서 고르기', '', idAt(id) + ' data-sub="' + esc(sub) + '"') +
      '<div class="lines">' + x.lines.map(function (l) { return '<div class="line-row"><select class="select" aria-label="누가 읽나요" data-bind="l.who" data-id="' + esc(id) + '" data-sub="' + esc(sub) + '" data-line="' + esc(l.id) + '">' + WB.ROLES.map(function (o) { return '<option value="' + o.k + '"' + (o.k === l.who ? ' selected' : '') + '>' + o.label + '</option>'; }).join('') + '</select><textarea class="textarea" rows="1" aria-label="읽을 말" data-bind="l.text" data-id="' + esc(id) + '" data-sub="' + esc(sub) + '" data-line="' + esc(l.id) + '">' + esc(l.text) + '</textarea><button class="icon-btn" type="button" data-act="line-del" data-id="' + esc(id) + '" data-sub="' + esc(sub) + '" data-line="' + esc(l.id) + '" aria-label="이 줄 지우기">' + I('x') + '</button></div>'; }).join('') + '</div>' +
      '<div class="btns">' + WB.ROLES.map(function (o) { return btn('line-add', 'plus', o.label + ' 줄', 'sm', idAt(id, o.k) + ' data-sub="' + esc(sub) + '"'); }).join('') + '</div>' + toggle('item-pub', 'textOn', x.textOn, '이 글을 주보에 싣기', '끄면 순서만 나옵니다', idAt(id) + ' data-sub="' + esc(sub) + '"') + '</div></details>' +
      '<div class="btns item-tools">' + btn('item-dup', 'copy', '복제', '', idAt(id) + ' data-sub="' + esc(sub) + '"') + btn('item-add', 'plus', '바로 아래에 더하기', '', idAt(id) + ' data-sub="' + esc(sub) + '"') + btn('item-del', 'trash', '지우기', 'danger', idAt(id) + ' data-sub="' + esc(sub) + '"') + '</div><button class="btn primary block" type="button" data-close>다 적었습니다</button>';
  }
  function kindPicker(b, after) { return '<div class="kind-grid">' + WB.KINDS.map(function (k) { return btn('item-new', '', k.label, '', idAt(b.id, k.k) + ' data-sub="' + esc(after || '') + '"'); }).join('') + '</div>'; }

  function skipBtn(b, k, label) { return b.skip[k] ? '<p class="skip-note">' + I('check', 'sm') + '이번 주는 없음으로 두었습니다. ' + btn('skip', '', '되돌리기', 'sm ghost', idAt(b.id, k)) + '</p>' : btn('skip', 'check', label, 'ghost', idAt(b.id, k)); }
  function tabNews(b) {
    var id = b.id;
    return sec('광고', '<span class="count">주보에 ' + WB.liveAds(b).length + '개</span>') +
      (b.ads.length ? '<ul class="cards">' + b.ads.map(function (a, i) {
        var old = a.until && a.until < b.date;
        return '<li class="panel card' + (old ? ' old' : '') + '">' + area(at('a.text', id, a.id), a.text, '광고 내용', 2, ' aria-label="' + (i + 1) + '번 광고"') + '<p class="need" data-note="until" data-sub="' + esc(a.id) + '"' + (old ? '' : ' hidden') + '>날짜가 지나 주보에는 나오지 않습니다</p>' +
          '<div class="card-row"><label class="until"><span>이날까지만</span>' + input(at('a.until', id, a.id), a.until, '', 'date') + '</label><span class="card-tools"><button class="icon-btn" type="button" data-act="ad-up"' + idAt(id) + ' data-sub="' + esc(a.id) + '" aria-label="위로"' + (i ? '' : ' disabled') + '>' + I('up') + '</button><button class="icon-btn" type="button" data-act="ad-down"' + idAt(id) + ' data-sub="' + esc(a.id) + '" aria-label="아래로"' + (i < b.ads.length - 1 ? '' : ' disabled') + '>' + I('down') + '</button><button class="icon-btn" type="button" data-act="ad-del"' + idAt(id) + ' data-sub="' + esc(a.id) + '" aria-label="광고 지우기">' + I('trash') + '</button></span></div>' +
          toggle('ad-repeat', 'repeat', a.repeat, '매주 싣기', '다음 주보를 만들 때 그대로 옵니다', idAt(id) + ' data-sub="' + esc(a.id) + '"') + '</li>';
      }).join('') + '</ul>' : '') +
      '<section class="panel form-panel">' + field('새 광고', area(' id="ad-new"', '', '예: 다음 주일 예배 뒤 부서별 모임이 있습니다.', 2)) + '<div class="btns">' + btn('ad-add', 'plus', '광고 더하기', 'primary', idAt(id)) + (WB.liveAds(b).length ? '' : skipBtn(b, 'ads', '이번 주는 광고 없음')) + '</div></section>' +
      sec('기도제목', '<span class="count">' + WB.livePrayers(b).length + '개</span>') + '<p class="hint pad-x">이름이나 병명은 본인에게 물어본 뒤에 적으세요. 휴대폰 주보와 단톡 글에는 따로 켜기 전에는 나오지 않습니다.</p>' +
      (b.prayers.length ? '<ul class="cards">' + b.prayers.map(function (p, i) { return '<li class="panel card one">' + area(at('p.text', id, p.id), p.text, '기도제목', 1, ' aria-label="' + (i + 1) + '번 기도제목"') + '<button class="icon-btn" type="button" data-act="pr-del"' + idAt(id) + ' data-sub="' + esc(p.id) + '" aria-label="기도제목 지우기">' + I('trash') + '</button></li>'; }).join('') + '</ul>' : '') +
      '<section class="panel form-panel">' + field('새 기도제목', area(' id="pr-new"', '', '예: 새로 등록한 가정이 잘 자리 잡도록', 2)) + '<div class="btns">' + btn('pr-add', 'plus', '기도제목 더하기', 'primary', idAt(id)) + (WB.livePrayers(b).length ? '' : skipBtn(b, 'prayers', '이번 주는 없음')) + '</div></section>';
  }
  function tabDuty(b) {
    var id = b.id, nx = WB.addDays(b.date, 7);
    return '<p class="hint pad-x">이번 주에 적은 이름은 예배 순서의 "맡은 분"에도 들어갑니다. 다음 주 이름은 다음 주보를 만들 때 이번 주 칸으로 옮겨집니다.</p>' +
      (b.duties.length ? '<ul class="cards">' + b.duties.map(function (d) { return '<li class="panel card duty"><div class="duty-role">' + input(at('d.role', id, d.id), d.role, '맡은 일', 'text', ' aria-label="맡은 일"') + '<button class="icon-btn" type="button" data-act="du-del"' + idAt(id) + ' data-sub="' + esc(d.id) + '" aria-label="' + esc(d.role) + ' 줄 지우기">' + I('trash') + '</button></div><div class="row2">' + field('이번 주 ' + WB.shortMD(b.date), input(at('d.now', id, d.id), d.now, '이름')) + field('다음 주 ' + WB.shortMD(nx), input(at('d.next', id, d.id), d.next, '이름')) + '</div></li>'; }).join('') + '</ul>' : empty('users', '섬기는 분 표가 비어 있습니다', '아래에서 한 줄씩 더하거나 기본 표를 넣으세요.', btn('du-default', 'list', '기본 표 넣기', '', idAt(id)))) +
      '<div class="btns">' + btn('du-add', 'plus', '한 줄 더하기', '', idAt(id)) + (b.duties.some(function (d) { return d.next.trim(); }) ? '' : skipBtn(b, 'duties', '다음 주 칸은 비워 둠')) + '</div>';
  }

  /* ================================================================ 미리보기와 맞추기 */
  var PLACES = { texts: ['함께 읽는 글', [2, 3, 4]], prayers: ['기도제목', [2, 3, 4]], duties: ['섬기는 분', [2, 3, 4]], info: ['교회 안내', [3, 4]] };
  function tabPrint(b) {
    var pg = A().ui.pg;
    return '<div id="fit"></div>' + seg('pg', pg, [{ v: '1', label: '1면' }, { v: '2', label: '2면' }, { v: '3', label: '3면' }, { v: '4', label: '4면' }, { v: 'all', label: '인쇄 모양' }]) +
      '<div class="pv" data-id="' + esc(b.id) + '" data-pg="' + esc(pg) + '"></div>' + (pg === 'all' ? '<p class="hint center">A4 한 장의 앞면과 뒷면입니다. 접으면 1면이 표지가 됩니다.</p>' : fitTools(b, Number(pg))) +
      '<div class="plan-actions">' + btn('print', 'print', 'A4 접는 주보 인쇄', 'primary', idAt(b.id, 'a4')) + btn('print', 'file', 'A5 차례대로 (PDF)', '', idAt(b.id, 'a5')) + '</div>' + printGuide();
  }
  function fitTools(b, n) {
    var id = b.id, st = b.layout.step[n];
    return '<section class="panel form-panel fit-tools"><div class="fit-row"><span>' + n + '면 글자</span><span class="stepper"><button class="btn" type="button" data-act="fit-step"' + idAt(id, 1) + ' data-pg="' + n + '" aria-label="글자 작게"' + (st >= 3 ? ' disabled' : '') + '>가−</button><b>' + WB.STEP_LABEL[st] + '</b><button class="btn" type="button" data-act="fit-step"' + idAt(id, -1) + ' data-pg="' + n + '" aria-label="글자 크게"' + (st <= -1 ? ' disabled' : '') + '>가＋</button></span></div>' +
      toggle('fit-tight', n, b.layout.tight[n], '줄 사이 좁게', '', idAt(id)) +
      (n > 1 ? Object.keys(PLACES).filter(function (k) { return b.layout.place[k] === n; }).map(function (k) { return '<label class="fit-row"><span>' + PLACES[k][0] + ' 싣는 곳</span><select class="select" data-act-change="fit-place"' + idAt(id, k) + '>' + PLACES[k][1].map(function (p) { return '<option value="' + p + '"' + (p === n ? ' selected' : '') + '>' + p + '면</option>'; }).join('') + '</select></label>'; }).join('') : '') + '</section>';
  }
  function printGuide() { return '<section class="panel guide"><b>접는 주보를 인쇄할 때</b><ol><li>용지는 A4, 방향은 가로로 둡니다.</li><li>양면 인쇄를 켜고 <b>짧은 쪽으로 넘기기</b>를 고릅니다.</li><li>배율은 100%(실제 크기), 여백은 없음 또는 기본으로 둡니다.</li><li>한 장만 먼저 뽑아 반으로 접어 확인합니다.</li></ol></section>'; }
  function fitBox(b, over) {
    var bad = [1, 2, 3, 4].filter(function (n) { return over[n] > 0; });
    if (!bad.length) return '<div class="fit ok">' + I('check') + '<span>네 면에 글이 모두 들어갑니다</span></div>';
    var sug = [];
    if (over[2] > 0 && b.layout.place.texts === 2 && WB.publicItems(b).some(function (x) { return x.text || x.lines.length; })) sug.push(btn('fit-move', '', '함께 읽는 글을 4면으로', '', idAt(b.id, 'texts:4')));
    if (over[3] > 0 && b.layout.place.prayers === 3 && WB.livePrayers(b).length) sug.push(btn('fit-move', '', '기도제목을 4면으로', '', idAt(b.id, 'prayers:4')));
    if (over[4] > 0 && b.layout.place.duties === 4 && WB.liveDuties(b).length) sug.push(btn('fit-move', '', '섬기는 분을 3면으로', '', idAt(b.id, 'duties:3')));
    return '<div class="fit bad" role="alert"><p>' + I('alert') + '<span><b>' + bad.join('면, ') + '면 글이 종이를 넘칩니다.</b> 이대로 인쇄하면 아래가 잘릴 수 있습니다.</span></p>' + btn('fit-auto', 'spark', '알아서 맞추기', 'primary block', idAt(b.id)) +
      '<div class="btns">' + bad.map(function (n) { return (b.layout.step[n] < 3 ? btn('fit-step', '', n + '면 글자 작게', '', idAt(b.id, 1) + ' data-pg="' + n + '"') : '') + (b.layout.tight[n] ? '' : btn('fit-tighten', '', n + '면 줄 사이 좁게', '', idAt(b.id, n))); }).join('') + sug.join('') + '</div></div>';
  }

  /* ================================================================ 인쇄·보내기 */
  function out(b) {
    var u = A().ui.md, id = b.id;
    return page(band('bar', '인쇄·보내기', '#/b/' + esc(id) + '/print'), '<p class="lead">' + esc(WB.fmtDate(b.date) + ' ' + b.name) + '</p><div id="fit"></div>' +
      sec('종이 주보') + '<ul class="list panel">' + btnRow('print', 'print', 'A4 접는 주보 인쇄', '한 장 양면, 반으로 접어 4면', idAt(id, 'a4')) + btnRow('print', 'file', 'A5로 차례대로', 'PDF로 저장해 화면으로 볼 때', idAt(id, 'a5')) + '</ul>' + printGuide() +
      sec('교우들에게') + '<ul class="list panel">' + row('#/phone/' + id, 'phone', '휴대폰 주보', '주소나 파일로 보내면 큰 글씨로 열립니다') + row('#/chat/' + id, 'message', '단톡방 글', '순서와 광고를 글로 보냅니다') + '</ul>' +
      sec('예배팀에게') + '<ul class="list panel">' + row('#/run/' + id, 'clock', '방송실·인도자 순서지', '시각, 멘트, 방송 신호가 모두 들어갑니다') + '</ul>' +
      sec('기록으로 남기기') + '<section class="panel form-panel"><div class="toggles">' + toggle('md-opt', 'inside', u.inside, '멘트와 방송 신호 넣기', '안에서만 보는 내용이 들어갑니다') + toggle('md-opt', 'prayers', u.prayers, '기도제목 넣기') + toggle('md-opt', 'duties', u.duties, '섬기는 분 넣기') + '</div><div class="btns">' + btn('save-md', 'download', '옵시디언 노트 (.md)', '', idAt(id)) + btn('save-txt', 'download', '글 파일 (.txt)', '', idAt(id)) + '</div></section>');
  }
  function shareSwitches(b, chat) {
    var u = A().ui.share, np = WB.livePrayers(b).length, nd = WB.liveDuties(b).length;
    return '<section class="panel form-panel toggles">' + toggle('share-opt', 'prayers', u.prayers, '기도제목 넣기', np ? np + '개. 이름이 있는지 꼭 보고 켜세요' : '적은 기도제목이 없습니다') + toggle('share-opt', 'duties', u.duties, '섬기는 분 넣기', nd ? '이번 주와 다음 주 이름' : '적은 이름이 없습니다') + toggle('share-opt', 'people', u.people, '순서 맡은 분 이름 넣기') + (chat ? '' : toggle('share-opt', 'texts', u.texts, '함께 읽는 글 넣기')) + '</section>';
  }
  function phone(b) {
    var app = A(), u = app.ui.share, c = WB.Share.clean(WB.Share.pack(app.db, b, u)), can = WB.Share.canLink(), id = b.id;
    var has = ['교회 이름과 날짜', '설교 제목과 본문', '예배 순서 ' + c.items.length + '가지', c.ads.length ? '광고 ' + c.ads.length + '개' : '', c.prayers.length ? '기도제목 ' + c.prayers.length + '개' : '', c.duties.length ? '섬기는 분' : '', '교회 안내'].filter(Boolean);
    var not = ['멘트와 방송 신호', '"안에서만" 순서', c.prayers.length ? '' : '기도제목', c.duties.length ? '' : '섬기는 분', '표지 사진'].filter(Boolean);
    return page(band('bar', '휴대폰 주보', '#/out/' + esc(id)), '<div class="two-col"><div class="ed-main">' + '<section class="panel inc"><p><b>들어가는 것</b> ' + esc(has.join(', ')) + '</p><p><b>빠지는 것</b> ' + esc(not.join(', ')) + '</p></section>' + shareSwitches(b) +
      '<section class="panel form-panel">' + (can ? btn('link-share', 'send', '주소로 보내기', 'primary block', idAt(id)) + btn('link-copy', 'copy', '주소 복사', 'block', idAt(id)) : '<div class="fit bad"><p>' + I('alert') + '<span><b>여기서는 주소로 보낼 수 없습니다.</b> 인터넷에 올린 앱 주소(https)에서 열어야 받는 분도 열 수 있습니다. 아래 파일로 보내세요.</span></p></div>') +
      btn('file-share', 'share', '파일로 보내기 (.html)', can ? 'block' : 'primary block', idAt(id)) + btn('link-open', 'eye', '받는 분 화면으로 열어 보기', 'ghost', idAt(id)) + '<p class="hint" id="link-note">주보 내용은 주소 안에 담겨 가고 서버에 올라가지 않습니다. 주소나 파일을 받은 사람은 누구나 볼 수 있고, 보낸 뒤에는 거둘 수 없습니다.</p></section></div>' +
      '<div class="phone-frame" tabindex="0" aria-label="휴대폰 주보 미리보기">' + WB.Reader.html(c) + '</div></div>', 'wide');
  }
  function chat(b) {
    var u = A().ui.share, id = b.id;
    return page(band('bar', '단톡방 글', '#/out/' + esc(id)), shareSwitches(b, true) + '<pre class="report-pre" tabindex="0">' + esc(WB.Reports.chat(A().db, b, u)) + '</pre><div class="plan-actions">' + btn('chat-share', 'send', '보내기', 'primary', idAt(id)) + btn('chat-copy', 'copy', '복사', '', idAt(id)) + '</div>');
  }

  /* ================================================================ 방송실·인도자 순서지 */
  function run(b) {
    var db = A().db;
    if (!b) return page(band('bar', '순서지', ''), empty('clock', '보여 줄 주보가 없습니다', '주보를 먼저 만들면 시각이 계산된 순서지가 나옵니다.', btn('new', 'plus', '새 주보', 'primary')));
    var others = WB.upcoming(db).concat(WB.past(db).slice(0, 8)); if (others.indexOf(b) < 0) others.push(b);
    var sc = WB.schedule(b);
    return page(band('bar', '순서지', ''), (others.length > 1 ? field('어느 예배', '<select class="select" data-act-change="run-pick">' + others.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x === b ? ' selected' : '') + '>' + esc(WB.shortMD(x.date) + ' ' + x.name) + '</option>'; }).join('') + '</select>') : '') +
      schedLine(b) + '<div class="plan-actions">' + btn('live', 'play', '진행 모드 시작', 'primary', idAt(b.id)) + btn('print', 'print', 'A4로 인쇄', '', idAt(b.id, 'run')) + '</div>' +
      (b.items.length ? '<ol class="run panel">' + b.items.map(function (x, i) {
        var r = sc.rows[i], det = [WB.detailOf(b, x)].concat(x.songs.map(WB.songLabel)).filter(Boolean).join(' / ');
        return '<li><button type="button" data-act="item"' + idAt(b.id) + ' data-sub="' + esc(x.id) + '"><span class="run-t"><b>' + r.start + '</b><small>' + (r.startDay ? WB.dayMark(r.startDay) : '') + r.min + '분</small></span><span class="main"><span class="title">' + esc(WB.titleOf(x)) + (x.stand ? ' <span class="tag">기립</span>' : '') + (x.pub ? '' : ' <span class="tag rest">안에서만</span>') + '</span><span class="meta wrap">' + esc([det, WB.personOf(b, x)].filter(Boolean).join(' · ')) + '</span>' +
          (x.say.trim() ? '<span class="cue"><b>멘트</b> ' + esc(x.say) + '</span>' : '') + (x.cue.trim() ? '<span class="cue"><b>방송</b> ' + esc(x.cue) + '</span>' : '') + '</span></button></li>';
      }).join('') + '</ol><p class="hint pad-x">줄을 누르면 시간과 멘트, 방송 신호를 고칠 수 있습니다. 이 내용은 회중에게 나가지 않습니다.</p>' : empty('list', '예배 순서가 비어 있습니다', '순서를 먼저 채워 주세요.', '<a class="btn" href="#/b/' + esc(b.id) + '/order">순서 채우기</a>')));
  }

  /* ================================================================ 글 모음 */
  function textCard(t, pick) {
    return '<details class="panel text-card"><summary><span><b>' + esc(t.title) + '</b><small>' + esc(t.cat + ' · ' + (t.mine ? '내가 넣은 글' : t.from)) + '</small></span>' + I('down') + '</summary><p>' + WB.br(t.text) + '</p><div class="btns">' + (pick ? btn('lib-pick', 'check', '이 글 넣기', 'primary', ' data-v="' + esc(t.id) + '"') : btn('lib-copy', 'copy', '복사', '', ' data-v="' + esc(t.id) + '"') + btn('lib-edit', 'edit', t.mine ? '고치기' : '내 글로 만들어 고치기', '', ' data-v="' + esc(t.id) + '"') + (t.mine ? btn('lib-del', 'trash', '지우기', 'danger', ' data-v="' + esc(t.id) + '"') : '')) + '</div></details>';
  }
  function libraryList(pick) { var u = A().ui, l = WB.Library.find(A().db, u.libQ, u.libCat); return l.length ? l.map(function (t) { return textCard(t, pick); }).join('') : empty('book', '맞는 글이 없습니다', '다른 말로 찾거나 새 글을 넣어 보세요.'); }
  function library() {
    var u = A().ui;
    return page(band('bar', '글 모음', ''), '<div class="toolbar"><div class="search">' + I('search') + '<input class="input" id="lib-q" type="search" placeholder="글 찾기" aria-label="글 찾기" value="' + esc(u.libQ) + '"></div>' + btn('lib-edit', 'plus', '새 글', 'primary') + '</div>' +
      '<div class="chips">' + [''].concat(WB.Library.CATS).map(function (c) { return '<button class="chip" type="button" data-act="lib-cat" data-v="' + esc(c) + '" aria-pressed="' + (c === u.libCat) + '">' + (c || '모두') + '</button>'; }).join('') + '</div><div id="lib-list" class="stack">' + libraryList() + '</div>' +
      '<p class="hint pad-x">앱에 든 글은 오래된 사도신경과 주기도문, 그리고 새로 쓴 짧은 글입니다. 요즘 번역의 성경과 신조, 찬송 가사, 교독문은 저작권 때문에 넣지 않았습니다. 교회가 허락받은 글은 "새 글"로 넣어 쓰세요.</p>');
  }

  /* ================================================================ 다른 앱에서 받기 */
  function receive() {
    var app = A(), inc = app.incoming, F = WB.Exchange.FROM;
    if (inc) {
      var p = WB.Exchange.plan(app.db, inc.norm, { targetId: inc.targetId }); inc.plan = p;
      if (!inc.on) inc.on = WB.Exchange.defaults(p);
      var n = 0;
      var body = p.entries.map(function (e) {
        return '<section class="panel rcv"><h3>' + (e.isNew ? '새 주보 ' : '') + esc(WB.shortMD(e.date) + ' ' + e.name) + '</h3>' +
          (e.changes.length ? '<ul>' + e.changes.map(function (c) { var k = WB.Exchange.keyOf(e, c), on = !!inc.on[k]; if (on) n++; return '<li><label class="rcv-row"><input type="checkbox" data-act-change="rcv" data-v="' + esc(k) + '"' + (on ? ' checked' : '') + '><span><b>' + esc(c.label) + '</b>' + (c.was ? '<span class="was"><i>지금</i> ' + esc(c.was) + '</span>' : '') + '<span class="to"><i>' + (c.was ? '바꾸면' : '넣을 것') + '</i> ' + esc(c.to) + '</span>' + (c.mode === 'replace' && !c.untouched ? '<em>이미 적은 글입니다. 바꾸려면 표시하세요</em>' : '') + '</span></label></li>'; }).join('') + '</ul>' : '') +
          (e.same ? '<p class="hint">이미 같은 것 ' + e.same + '가지는 그대로 둡니다.</p>' : '') + (e.late ? '<p class="hint">날짜가 지난 행사 ' + e.late + '개는 뺐습니다.</p>' : '') + (!e.changes.length && !e.same ? '<p class="hint">넣을 것이 없습니다.</p>' : '') + '</section>';
      }).join('');
      var ups = inc.norm.from === 'edu' ? WB.upcoming(app.db) : [], cur = p.entries[0] && p.entries[0].targetId;
      return page(band('bar', '받은 내용 확인', '#/receive', btn('rcv-cancel', '', '나중에', 'band-add')), '<p class="lead">' + esc(F[inc.norm.from].app) + '에서 온 ' + esc(F[inc.norm.from].what) + '입니다. 넣을 것만 표시해 두고 아래 단추를 누르세요.</p>' +
        (ups.length > 1 ? field('어느 주보의 광고로', '<select class="select" data-act-change="rcv-target">' + ups.map(function (b) { return '<option value="' + esc(b.id) + '"' + (b.id === cur ? ' selected' : '') + '>' + esc(WB.shortMD(b.date) + ' ' + b.name) + '</option>'; }).join('') + '</select>') : '') + body +
        (p.total ? '<div class="stick">' + btn('rcv-apply', 'check', n ? '표시한 ' + n + '가지 넣기' : '표시한 것이 없습니다', 'primary block', n ? '' : ' disabled') + '</div>' : '<section class="panel form-panel"><p>이미 모두 들어 있습니다. 더 할 일이 없습니다.</p>' + btn('rcv-done', 'check', '확인', 'primary block') + '</section>'));
    }
    var mail = mailNotices();
    return page(band('bar', '다른 앱에서 받기', '#/more'), (mail || '<p class="hint pad-x">지금 와 있는 것이 없습니다.</p>') + sec('파일로 받기') + '<section class="panel form-panel"><label class="btn primary block file-btn">' + I('upload') + '받은 파일 열기<input type="file" accept=".json,application/json" data-act-change="open-file" hidden></label><p class="hint">같은 기기에서 쓰는 앱끼리는 보내기만 하면 이 화면과 홈에 바로 나타납니다. 다른 기기라면 파일을 받아서 여세요.</p></section>' +
      sec('무엇을 받나요') + '<ul class="list panel plain"><li><b>절기 설교 플래너</b><span>예배 순서, 맡은 분, 설교 제목과 본문</span></li><li><b>찬양 콘티</b><span>부를 곡 이름을 경배와 찬양 순서에</span></li><li><b>교육부서 운영</b><span>행사 소식을 광고에</span></li></ul>');
  }

  /* ================================================================ 교회 정보 */
  function church() {
    var s = A().db.settings;
    return page(band('bar', '교회 정보', '#/more'), '<section class="panel form-panel">' + field('교회 이름', input(at('s.church', '', '', 'f-church'), s.church, '예: 예시교회')) + field('교회 이름 위 작은 글 <em>(교단, 지역)</em>', input(at('s.line'), s.line, '적지 않아도 됩니다')) + field('표어', input(at('s.motto'), s.motto, '표지 맨 아래에 나옵니다')) +
      '<div class="row2">' + field('담임 목회자', input(at('s.pastor'), s.pastor, '새 주보의 설교자')) + field('평소 인도자', input(at('s.leader'), s.leader, '새 주보의 인도자')) + '</div><div class="row2">' + field('예배 장소', input(at('s.place'), s.place, '예: 본당')) + field('전화', input(at('s.phone'), s.phone, '010-0000-0000', 'tel')) + '</div>' + field('주소', input(at('s.address'), s.address, '4면 맨 아래에 나옵니다')) + field('안내 글', area(at('s.info'), s.info, '예: 새로 오신 분은 1층 안내석에서 도와드립니다.', 3)) + '</section>' +
      sec('예배와 모임 시간') + (s.services.length ? '<ul class="cards">' + s.services.map(function (v) { return '<li class="panel card duty"><div class="duty-role">' + input(at('v.name', '', v.id), v.name, '예배 이름', 'text', ' aria-label="예배 이름"') + '<button class="icon-btn" type="button" data-act="sv-del" data-v="' + esc(v.id) + '" aria-label="지우기">' + I('trash') + '</button></div><div class="row2">' + input(at('v.time', '', v.id), v.time, '예: 주일 오전 11시', 'text', ' aria-label="시간"') + input(at('v.place', '', v.id), v.place, '장소', 'text', ' aria-label="장소"') + '</div></li>'; }).join('') + '</ul>' : '') + btn('sv-add', 'plus', '예배 시간 더하기', 'block') +
      sec('인터넷 주소') + (s.links.length ? '<ul class="cards">' + s.links.map(function (l) { return '<li class="panel card duty"><div class="duty-role">' + input(at('k.label', '', l.id), l.label, '예: 온라인 예배', 'text', ' aria-label="주소 이름"') + '<button class="icon-btn" type="button" data-act="lk-del" data-v="' + esc(l.id) + '" aria-label="지우기">' + I('trash') + '</button></div>' + input(at('k.url', '', l.id), l.url, 'https://', 'url', ' aria-label="인터넷 주소" inputmode="url"') + '<p class="need" data-note="url" data-sub="' + esc(l.id) + '"' + (l.url.trim() && !WB.safeUrl(l.url) ? '' : ' hidden') + '>https:// 로 시작하는 주소만 쓸 수 있습니다</p>' + '</li>'; }).join('') + '</ul>' : '') + (s.links.length < WB.LIMIT.links ? btn('lk-add', 'plus', '주소 더하기', 'block') : ''));
  }

  /* ================================================================ 더보기 */
  function more() {
    var app = A();
    return page(band('bar', '더보기', ''), '<ul class="list panel">' + row('#/church', 'church', '교회 정보', '이름, 표어, 예배 시간, 주소') + row('#/receive', 'inbox', '다른 앱에서 받기', '예배 순서, 찬양 곡, 교육부서 행사') + row('#/settings', 'sliders', '설정', '글자 크기, 화면 색, 주보 글씨체') + row('#/data', 'database', '데이터', '백업, 복원, 예시') + row('#/help', 'help', '도움말', '자주 묻는 질문') + '</ul>' +
      (app.installPrompt ? '<ul class="list panel">' + btnRow('install', 'install', '홈 화면에 설치', '인터넷 없이도 앱처럼 엽니다') + '</ul>' : '') + (root.Family ? Family.listHtml('bulletin', I) : '') + '<p class="saved-note">주보 만들기 ' + esc(app.VERSION) + ' · 피클 목회 앱 7호</p>');
  }
  function settings() {
    var s = A().db.settings;
    return page(band('bar', '설정', '#/more'), '<section class="panel form-panel"><div class="field"><span>글자 크기</span>' + seg('font', s.fontScale, [{ v: 1, label: '보통' }, { v: 1.12, label: '크게' }, { v: 1.25, label: '아주 크게' }, { v: 1.4, label: '가장 크게' }]) + '</div><div class="field"><span>화면</span>' + seg('theme', s.theme, [{ v: 'auto', label: '기기 설정' }, { v: 'light', label: '밝게' }, { v: 'dark', label: '어둡게' }]) + '</div><div class="field"><span>교회력</span>' + seg('season-mode', s.seasonMode, [{ v: 'creation', label: '창조절 포함' }, { v: 'general', label: '일반' }, { v: 'fixed', label: '앱 색 고정' }]) + '</div></section>' +
      sec('종이 주보') + '<section class="panel form-panel"><div class="field"><span>제목 글씨체</span>' + seg('print-font', s.printFont, [{ v: 'serif', label: '명조' }, { v: 'sans', label: '고딕' }]) + '</div><p class="hint">기기에 있는 글씨체를 씁니다. 글자 크기는 주보마다 미리보기에서 고릅니다.</p></section>');
  }
  function data() {
    var app = A(), db = app.db, s = db.settings;
    return page(band('bar', '데이터', '#/more'), '<section class="panel data-sum three"><div><b>' + db.bulletins.length + '</b><span>주보</span></div><div><b>' + db.library.length + '</b><span>내 글</span></div><div><b>' + Object.keys(db.images).length + '</b><span>표지 사진</span></div></section><p class="hint pad-x">저장 위치: ' + esc(app.storeLabel()) + (s.lastBackupAt ? ' · 마지막 백업 ' + esc(WB.relDay(s.lastBackupAt.slice(0, 10))) : '') + '</p>' +
      sec('백업') + '<section class="panel form-panel">' + btn('backup', 'download', '백업 파일 받기', 'primary block') + '<label class="btn block file-btn">' + I('upload') + '백업에서 복원<input type="file" accept=".json,application/json" data-act-change="open-file" hidden></label><p class="hint">백업에는 기도제목과 이름이 그대로 들어 있습니다. 믿을 수 있는 곳에 두세요. 한 파일짜리 초안에서 받은 백업도 열립니다.</p></section>' +
      sec('처음으로') + '<section class="panel form-panel">' + btn('load-sample', 'eye', '예시 주보 넣기', 'block') + (db.bulletins.some(function (b) { return b.sample; }) ? btn('clear-sample', 'x', '예시 지우기', 'block') : '') + btn('reset', 'trash', '모든 기록 지우기', 'danger block') + '</section>');
  }
  function help() {
    var faq = [
      ['매주 가장 빠르게 만드는 방법은?', '홈에서 "지난 주보에서 시작"을 누르세요. 날짜와 호수가 다음으로 넘어가고 찬송 번호와 설교 칸은 비워집니다. 다음 주로 적어 둔 섬김이는 이번 주로 옮겨지고, "매주 싣기"를 켠 광고는 그대로 옵니다. 남은 것 목록을 위에서부터 누르면 됩니다.'],
      ['접는 주보가 거꾸로 나옵니다', '양면 인쇄에서 "짧은 쪽으로 넘기기"를 고르세요. "긴 쪽으로 넘기기"로 뽑으면 뒷면이 거꾸로 나옵니다. 양면이 안 되는 프린터는 1쪽을 먼저 뽑고, 종이를 짧은 쪽으로 뒤집어 넣은 뒤 2쪽을 뽑으세요.'],
      ['글이 넘친다고 나옵니다', '미리보기에서 "알아서 맞추기"를 누르세요. 줄 사이를 좁히고 글자를 조금 줄이고, 그래도 넘치면 묶음을 다른 면으로 옮깁니다. 글을 몰래 자르지는 않습니다. 글자가 너무 작아졌다면 광고를 줄이는 편이 읽기 좋습니다.'],
      ['휴대폰 주보는 어디에 저장되나요?', '어디에도 올라가지 않습니다. 주보 내용이 주소 뒤쪽에 담겨 받는 분 휴대폰에서 바로 펼쳐집니다. 그래서 보낸 뒤에 고친 내용은 새 주소로 다시 보내야 합니다. 주소를 가진 사람은 누구나 볼 수 있으니 이름과 기도제목은 살펴보고 넣으세요.'],
      ['주소로 보내기가 안 보입니다', '인터넷에 올린 앱 주소(https)에서 열었을 때만 보입니다. 파일로 연 앱에서는 "파일로 보내기"를 쓰세요. 받는 분이 파일을 누르면 같은 화면이 열립니다.'],
      ['"안에서만"은 무엇인가요?', '방송 점검처럼 회중에게 보일 필요가 없는 순서입니다. 멘트와 방송 신호도 마찬가지로 방송실·인도자 순서지와 진행 모드에만 나옵니다. 종이 주보, 휴대폰 주보, 단톡 글에는 나오지 않습니다.'],
      ['다른 앱에서 순서를 받으려면?', '절기 설교 플래너, 찬양 콘티, 교육부서 운영에서 주보 만들기로 보내면 홈에 알림이 나옵니다. 누르면 무엇이 들어가는지 먼저 보여 주고, 이미 적은 글은 표시해야만 바뀝니다. 다시 받아도 두 번 들어가지 않습니다.'],
      ['찬송가 가사나 성경 본문은 왜 없나요?', '저작권이 있는 글이라 앱에 담지 않았습니다. 번호와 장절만 적으면 되고, 교회가 쓸 수 있는 글은 글 모음에 직접 넣어 두고 쓰세요.'],
      ['다른 컴퓨터로 옮기려면?', '더보기 → 데이터 → 백업 파일 받기. 그 파일을 새 기기에서 "백업에서 복원"으로 여세요.']
    ];
    return page(band('bar', '도움말', '#/more'), '<section class="panel faq">' + faq.map(function (f) { return '<details><summary>' + esc(f[0]) + I('down') + '</summary><p>' + esc(f[1]) + '</p></details>'; }).join('') + '</section>');
  }
  function checkList(b) { var r = WB.readiness(A().db, b); return '<div class="nc-progress">' + pctBar(r.pct) + '<span>' + r.done + ' / ' + r.total + '</span></div>' + (r.todo.length ? '<ul class="todos">' + r.todo.map(function (c) { return todoRow(b, c); }).join('') + '</ul>' : '<p>빠진 것이 없습니다. 미리보기를 확인하고 인쇄하세요.</p>'); }

  WB.Views = { TABS: TABS, band: band, home: home, list: list, listResults: listResults, newChoices: newChoices, editor: editor, itemSheet: itemSheet, kindPicker: kindPicker, fitBox: fitBox, out: out, phone: phone, chat: chat, run: run, library: library, libraryList: libraryList,
    receive: receive, church: church, more: more, settings: settings, data: data, help: help, checkList: checkList, schedLine: schedLine, field: field, seg: seg, input: input, area: area };
})(typeof window !== 'undefined' ? window : globalThis);

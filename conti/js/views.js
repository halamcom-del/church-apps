/* =========================================================================
   찬양 콘티 2.4 — views (화면 HTML 문자열)
   모든 사용자 입력은 esc()를 거칩니다.
   data-act = 클릭 동작, data-act-change = 값 바뀜 동작, data-bind = 입력 즉시 저장
   ========================================================================= */
(function (root) {
  'use strict';
  var PC = root.PC, M = PC.Music, esc = PC.esc, I = PC.icon, R = PC.Reports;
  var A = function () { return PC.App; };

  /* ================================================================ 작은 조각 */
  function sectionHead(title, aside) { return '<div class="sec-head"><h2>' + title + '</h2>' + (aside || '') + '</div>'; }
  function empty(icon, title, text, btn) { return '<div class="empty">' + I(icon, 'lg') + '<b>' + title + '</b><p>' + text + '</p>' + (btn || '') + '</div>'; }
  function field(label, html, cls) { return '<label class="field' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span>' + html + '</label>'; }
  function attrs(bind, id, sub) { return ' data-bind="' + bind + '" data-id="' + esc(id) + '"' + (sub != null ? ' data-sub="' + esc(sub) + '"' : ''); }
  function input(bind, id, val, ph, type, extra, sub) {
    return '<input class="input" type="' + (type || 'text') + '"' + attrs(bind, id, sub) + ' value="' + esc(val) + '" placeholder="' + esc(ph || '') + '"' + (extra || '') + '>';
  }
  function textarea(bind, id, val, ph, rows, cls) {
    return '<textarea class="textarea' + (cls ? ' ' + cls : '') + '" rows="' + (rows || 3) + '"' + attrs(bind, id) + ' placeholder="' + esc(ph || '') + '">' + esc(val) + '</textarea>';
  }
  function seg(act, cur, opts, extra) {
    return '<div class="seg" role="group">' + opts.map(function (o) {
      return '<button type="button" data-act="' + act + '" data-v="' + esc(o.v) + '"' + (extra || '') + ' aria-pressed="' + (String(o.v) === String(cur)) + '">' + esc(o.label) + '</button>';
    }).join('') + '</div>';
  }
  function toggle(act, on, title, sub, extra) {
    return '<label class="toggle-row"><span><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><span class="switch"><input type="checkbox" data-act-change="' + act + '"' + (on ? ' checked' : '') + (extra || '') + '><span></span></span></label>';
  }
  function keyOptions(cur, minor) {
    var list = minor ? M.MINOR_KEYS : M.MAJOR_KEYS;
    var c = M.normKeyName(cur);
    if (list.indexOf(c) < 0) list = list.concat([c]);
    return list.map(function (k) { return '<option value="' + k + '"' + (k === c ? ' selected' : '') + '>' + k + '</option>'; }).join('');
  }
  function keyList(cur, list) { var c = M.normKeyName(cur); return list.map(function (k) { return '<option value="' + k + '"' + (k === c ? ' selected' : '') + '>' + k + '</option>'; }).join(''); }
  function av(name, cls) { return '<span class="av' + (cls ? ' ' + cls : '') + '" style="background:' + PC.avatarColor(name) + '" aria-hidden="true">' + esc(PC.initials(name)) + '</span>'; }
  function keyChip(k, cls) { return '<span class="kchip' + (cls ? ' ' + cls : '') + '">' + esc(k) + '</span>'; }
  function dday(iso) {
    var n = PC.daysBetween(PC.todayISO(), iso);
    return n === 0 ? '오늘' : n > 0 ? 'D-' + n : PC.relDay(iso);
  }
  function dateBlock(iso) {
    var d = PC.parseISO(iso);
    return '<span class="date-block"><b>' + d.getDate() + '</b><small>' + PC.WD[d.getDay()] + '</small></span>';
  }

  /* ================================================================ 머리띠 */
  function band(kind, title, back, aside) {
    var app = A(), s = app.season, db = app.db;
    if (kind === 'home') {
      return '<header class="stg-head"><div class="stg-top"><span><b>찬양 콘티</b> ' + esc(db.settings.team || db.settings.church || '') + '</span>' +
        (app.seasonFixed ? '' : '<span class="lit">' + esc(s.label) + '</span>') + '</div></header>';
    }
    return '<header class="band bar-band">' +
      (back ? '<a class="icon-btn" href="' + back + '" aria-label="뒤로">' + I('left') + '</a>' : '') +
      '<h1>' + title + '</h1>' + (aside || '<span class="season-chip">' + esc(app.seasonFixed ? '' : s.label) + '</span>') + '</header>';
  }
  function page(head, body, cls) { return head + '<main class="view' + (cls ? ' ' + cls : '') + '">' + body + '</main>'; }

  /* ================================================================ 처음 화면 */
  function onboarding() {
    return '<div class="onboard">' +
      '<div class="ob-mark">' + I('music', 'lg') + '</div>' +
      '<h2>찬양 콘티에 오신 것을 환영합니다</h2>' +
      '<p>콘티를 짜면 곡마다 인도 키로 코드를 바꿔 주고, 기타 카포를 계산하고, 팀원에게 링크 하나로 보낼 수 있습니다. 예배 때는 큰 글씨 악보와 가사 화면을 띄웁니다. 모든 기록은 이 기기 안에만 저장됩니다.</p>' +
      '<form class="panel ob-form" data-form="onboard">' +
      field('찬양팀 이름', '<input class="input" name="team" placeholder="예: 은혜교회 찬양팀" autocomplete="off">') +
      field('내 이름', '<input class="input" name="name" placeholder="예: 홍길동" autocomplete="name">') +
      '<div class="field"><span>내 파트</span><div class="chips" role="radiogroup">' + PC.INSTRUMENTS.slice(1).map(function (o, i) {
        return '<label class="chip"><input type="radio" name="inst" value="' + o.v + '"' + (i === 0 ? ' checked' : '') + '><span>' + o.label + '</span></label>';
      }).join('') + '</div></div>' +
      '<button class="btn primary block" type="submit">시작하기</button>' +
      '</form>' +
      '<div class="ob-alt"><button class="btn" data-act="sample" type="button">' + I('eye') + '샘플로 먼저 둘러보기</button>' +
      '<button class="btn" data-act="open-link" type="button">' + I('link') + '받은 콘티 주소 열기</button></div>' +
      '<p class="hint center">팀원이라면 인도자가 보낸 콘티 링크를 그냥 누르면 됩니다. 곡과 코드가 함께 들어옵니다.</p>' +
      '</div>';
  }

  /* ================================================================ 홈 */
  /* 2.1 예배 준비: 다섯 칸 진행 막대 + 다음 할 일 한 줄 */
  function readyStrip(db, set) {
    var r = PC.readiness(db, set), n = r.next;
    return '<div class="ready-strip' + (n ? '' : ' all') + '"><span class="rs-bar" role="img" aria-label="예배 준비 ' + r.done + '/' + r.total + '">' +
      r.checks.map(function (c) { return '<i class="' + (c.ok ? 'ok' : '') + '"></i>'; }).join('') + '</span>' +
      '<span class="rs-text">' + (n ? '<b>준비 ' + r.done + '/' + r.total + '</b> 다음: ' + esc(n.label) : '<b>준비 끝</b> 팀에도 보냈습니다') + '</span>' +
      (n ? (n.k === 'sent' ? '' : '<button class="btn sm" type="button" data-act="' + n.act + '" data-id="' + esc(set.id) + '">' + esc(n.btn) + '</button>') : I('check', 'sm')) + '</div>';
  }
  function readyPanel(db, set) {
    var r = PC.readiness(db, set);
    return '<section class="panel ready-panel" aria-label="예배 준비">' +
      '<div class="rp-head"><b>예배 준비</b><span class="count">' + r.done + '/' + r.total + '</span></div><ol>' +
      r.checks.map(function (c, i) {
        var cur = r.next && r.next.k === c.k;
        return '<li class="' + (c.ok ? 'ok' : cur ? 'cur' : '') + '"><span class="rp-dot">' + (c.ok ? I('check', 'xs') : i + 1) + '</span>' +
          '<span class="rp-main"><b>' + esc(c.label) + '</b><small>' + esc(c.ok ? c.done : c.todo) + '</small></span>' +
          (c.ok ? '' : '<button class="btn sm' + (cur ? ' primary' : '') + '" type="button" data-act="' + c.act + '" data-id="' + esc(set.id) + '">' + esc(c.btn) + '</button>') + '</li>';
      }).join('') + '</ol></section>';
  }

  function setCard(db, set, big) {
    var f = PC.flowCheck(db, set);
    var keys = f.infos.map(function (inf) { return keyChip(inf.target); }).join('<span class="arrow">' + I('right', 'xs') + '</span>');
    return '<article class="panel set-card' + (big ? ' big' : '') + '">' +
      '<button class="set-card-head" data-act="open-set" data-id="' + esc(set.id) + '" type="button">' + dateBlock(set.date) +
      '<span class="main"><span class="title">' + esc(set.name) + (set.received ? ' <span class="tag new">받은 콘티</span>' : '') + '</span>' +
      '<span class="meta">' + esc([dday(set.date), set.leader ? '인도 ' + set.leader : '', set.items.length + '곡', f.seconds ? PC.fmtDur(f.seconds) : ''].filter(Boolean).join(' · ')) + '</span></span>' + I('right', 'sm') + '</button>' +
      (set.items.length ? '<ol class="mini-songs">' + f.infos.map(function (inf, i) {
        return '<li><span class="n">' + (i + 1) + '</span><span class="t">' + esc(inf.song.title) + (inf.isNew ? ' <span class="tag new">새 곡</span>' : '') + '</span>' + keyChip(inf.target, 'sm') + '</li>';
      }).join('') + '</ol><div class="keyflow" aria-label="키 흐름">' + keys + '</div>' : '<p class="hint pad-x">아직 곡이 없습니다. 콘티를 열어 곡을 넣어 주세요.</p>') +
      (big && !set.received ? readyStrip(db, set) : '') +
      (big && set.items.length ? '<div class="set-actions">' +
        '<button class="btn primary" data-act="play-set" data-id="' + esc(set.id) + '" type="button">' + I('play') + '연주 모드</button>' +
        '<button class="btn" data-act="stage-set" data-id="' + esc(set.id) + '" type="button">' + I('screen') + '가사 화면</button>' +
        '<button class="btn" data-act="share-set" data-id="' + esc(set.id) + '" type="button">' + I('share') + '팀에 보내기</button></div>' : '') +
      '</article>';
  }
  /* 키 글자 옆에서 'D-5'가 D 키로 읽히지 않게 말로 적는다 */
  function whenText(iso) { var n = -PC.daysAgo(iso); return n === 0 ? '오늘' : n === 1 ? '내일' : n > 0 ? n + '일 뒤' : -n + '일 전'; }
  /* 홈의 첫 덩어리: 다음 예배 곡 목록. 키를 멀리서도 보이게 크게 */
  function setlist(db, set) {
    var f = PC.flowCheck(db, set), id = ' data-id="' + esc(set.id) + '"';
    return '<section class="setlist"><button class="stl-open" type="button" data-act="open-set"' + id + '><span class="main"><h1>' + esc(set.name) + '</h1>' +
      '<p>' + esc([PC.fmtMD(set.date), set.leader ? '인도 ' + set.leader : '', f.seconds ? PC.fmtDur(f.seconds) : ''].filter(Boolean).join(' · ')) + (set.received ? ' <span class="tag new">받은 콘티</span>' : '') + '</p></span>' +
      '<span class="stl-dday">' + esc(whenText(set.date)) + '</span></button>' +
      (set.items.length ? '<ol class="stl">' + f.infos.map(function (inf, i) {
        return '<li><span class="n">' + (i + 1) + '</span><span class="t">' + esc(inf.song.title) + (inf.isNew || inf.bpm ? '<small>' + [inf.isNew ? '처음 부르는 곡' : '', inf.bpm ? inf.bpm + ' BPM' : ''].filter(Boolean).join(' · ') + '</small>' : '') + '</span><span class="k" aria-label="키 ' + esc(inf.target) + '">' + esc(inf.target) + '</span></li>';
      }).join('') + '</ol><div class="stl-acts"><button class="btn primary" type="button" data-act="play-set"' + id + '>' + I('play') + '연주 시작</button>' +
        '<button class="btn" type="button" data-act="stage-set"' + id + '>' + I('screen') + '가사 화면</button><button class="btn" type="button" data-act="share-set"' + id + '>' + I('share') + '팀에 보내기</button></div>'
        : '<div class="stl-acts"><button class="btn primary" type="button" data-act="open-set"' + id + '>' + I('plus') + '곡 넣기</button></div>') +
      (set.received ? '' : readyStrip(db, set)) + '</section>';
  }
  function home() {
    var app = A(), db = app.db;
    if (!db.settings.onboarded && !db.songs.length && !db.sets.length) return page(band('home'), onboarding(), 'stg');
    var h = [], up = PC.upcomingSets(db), next = up[0];
    if (next) {
      h.push(setlist(db, next));
      if (up.length > 1) h.push(sectionHead('그다음 예배', '<a class="link" href="#/sets">모든 콘티</a>') + up.slice(1, 3).map(function (s) { return setCard(db, s, false); }).join(''));
    } else {
      h.push('<div class="panel calm">' + I('music', 'lg') + '<b>다가오는 콘티가 없습니다</b><p>지난 콘티를 복제하거나 새로 만들어 보세요.</p>' +
        '<button class="btn primary" data-act="new-set" type="button">' + I('plus') + '새 콘티</button></div>');
    }
    var fresh = db.sets.filter(function (s) { return s.received && PC.daysAgo(s.received.at.slice(0, 10)) <= 7 && s !== next; });
    if (fresh.length) h.push('<button class="notice" data-act="open-set" data-id="' + esc(fresh[0].id) + '" type="button">' + I('inbox') + '<span><b>' + esc(fresh[0].received.from || '팀') + '님이 보낸 콘티</b> ' + esc(fresh[0].name + ' · ' + PC.fmtShort(fresh[0].date)) + (fresh.length > 1 ? ' 외 ' + (fresh.length - 1) + '개' : '') + '</span>' + I('right', 'sm') + '</button>');

    var sug = PC.suggest(db, next, app.season.key, 3).filter(function (x) { return x.score > 0; });
    if (sug.length && db.songs.length > 3) {
      h.push(sectionHead(app.seasonFixed ? '이번 주에 어울리는 곡' : esc(app.season.name) + '에 어울리는 곡', '<span class="count">부른 이력 기준</span>'));
      h.push('<ul class="panel list">' + sug.map(function (x) {
        return '<li class="row-split"><button class="item" data-act="open-song" data-id="' + esc(x.song.id) + '" type="button"><span class="ico">' + I('music') + '</span><span class="main"><span class="title">' + esc(x.song.title) + '</span><span class="meta">' + esc(x.why) + '</span></span></button>' +
          (next ? '<button class="icon-btn" data-act="add-to-set" data-id="' + esc(next.id) + '" data-song="' + esc(x.song.id) + '" type="button" aria-label="' + esc(next.name) + ' 콘티에 넣기">' + I('plus') + '</button>' : '') + '</li>';
      }).join('') + '</ul>');
    }
    var past = PC.pastSets(db).slice(0, 3);
    if (past.length) {
      h.push(sectionHead('지난 예배', '<a class="link" href="#/sets">더 보기</a>'));
      h.push('<ul class="panel list">' + past.map(setRow).join('') + '</ul>');
    }
    h.push((typeof Family !== 'undefined' ? Family.tipHtml('conti', I) : ''));
    var lb = db.settings.lastBackupAt;
    if (db.songs.length >= 5 && (!lb || PC.daysAgo(lb.slice(0, 10)) > 14)) {
      h.push('<button class="notice warn" data-act="backup" type="button">' + I('database') + '<span><b>' + (lb ? '백업한 지 ' + PC.daysAgo(lb.slice(0, 10)) + '일 지났습니다.' : '아직 백업 파일이 없습니다.') + '</b> 곡과 콘티는 이 기기에만 있습니다. 누르면 바로 백업 파일을 저장합니다.</span>' + I('download', 'sm') + '</button>');
    }
    if (app.installPrompt && !app.ui.installDismissed) {
      h.push('<div class="notice">' + I('install') + '<span><b>홈 화면에 설치하면</b> 예배당 와이파이가 없어도 열립니다.</span><button class="btn sm primary" data-act="install" type="button">설치</button></div>');
    }
    return page(band('home'), h.join(''), 'stg');
  }

  /* ================================================================ 콘티 목록 */
  function setRow(s) {
    var db = A().db;
    var titles = s.items.map(function (it) { var so = PC.byId(db.songs, it.songId); return so ? so.title : '?'; });
    return '<li><button class="item" data-act="open-set" data-id="' + esc(s.id) + '" type="button">' + dateBlock(s.date) +
      '<span class="main"><span class="title">' + esc(s.name) + (s.received ? ' <span class="tag new">받음</span>' : '') + '</span>' +
      '<span class="meta">' + esc((s.leader ? s.leader + ' · ' : '') + (titles.length ? titles.join(', ') : '곡 없음')) + '</span></span>' + I('right', 'sm') + '</button></li>';
  }
  function sets() {
    var db = A().db, h = [];
    h.push('<div class="toolbar"><button class="btn primary" data-act="new-set" type="button">' + I('plus') + '새 콘티</button>' +
      '<button class="btn" data-act="open-link" type="button">' + I('link') + '받은 주소 열기</button></div>');
    var up = PC.upcomingSets(db), past = PC.pastSets(db);
    if (!up.length && !past.length) h.push(empty('list', '콘티가 없습니다', '새 콘티를 만들거나, 인도자에게 받은 콘티 주소를 열어 보세요.'));
    if (up.length) { h.push('<p class="month">다가오는 예배</p><ul class="panel list">' + up.map(setRow).join('') + '</ul>'); }
    var lastM = '';
    var buf = [];
    past.forEach(function (s) {
      var m = s.date.slice(0, 7);
      if (m !== lastM) { if (buf.length) h.push('<ul class="panel list">' + buf.join('') + '</ul>'); buf = []; lastM = m; h.push('<p class="month">' + m.slice(0, 4) + '년 ' + Number(m.slice(5)) + '월</p>'); }
      buf.push(setRow(s));
    });
    if (buf.length) h.push('<ul class="panel list">' + buf.join('') + '</ul>');
    return page(band('bar', '콘티'), h.join(''));
  }

  /* ================================================================ 콘티 편집 */
  function itemCard(db, set, it, i, inf, open, warnFor) {
    var song = inf.song, minor = M.isMinorKey(inf.origKey);
    var capoOpts = '<option value="auto"' + (it.capo === 'auto' ? ' selected' : '') + '>자동 · ' + esc(M.capoLabel(M.bestCapo(inf.target).capo, M.bestCapo(inf.target).form)) + '</option>' +
      [0, 1, 2, 3, 4, 5, 6, 7].map(function (n) {
        var f = ''; M.capoSuggestions(inf.target).forEach(function (s) { if (s.capo === n) f = s.form; });
        return '<option value="' + n + '"' + (it.capo === n ? ' selected' : '') + '>' + (n ? '카포 ' + n + (f ? ' · ' + f + '폼' : ' · ' + M.transposeKey(inf.target, -n) + '폼') : '카포 없음') + '</option>';
      }).join('');
    var warns = warnFor[it.id] || [];
    return '<li class="song-item' + (open ? ' open' : '') + '" id="it-' + esc(it.id) + '">' +
      '<div class="si-head"><span class="si-no">' + (i + 1) + '</span>' +
      '<button class="si-title" data-act="toggle-item" data-sub="' + esc(it.id) + '" type="button" aria-expanded="' + open + '"><b>' + esc(song.title) + '</b><small>' + esc([inf.origKey !== inf.target ? '원곡 ' + inf.origKey + ' ' + M.diffLabel(inf.diff) : '원곡 키', inf.bpm ? inf.bpm + ' BPM' : '', inf.time, PC.fmtDur(inf.seconds)].filter(Boolean).join(' · ')) + '</small></button>' +
      '<div class="si-move"><button class="icon-btn sm" data-act="move-item" data-id="' + esc(set.id) + '" data-sub="' + esc(it.id) + '" data-v="-1" type="button" aria-label="위로"' + (i === 0 ? ' disabled' : '') + '>' + I('up', 'sm') + '</button>' +
      '<button class="icon-btn sm" data-act="move-item" data-id="' + esc(set.id) + '" data-sub="' + esc(it.id) + '" data-v="1" type="button" aria-label="아래로"' + (i === set.items.length - 1 ? ' disabled' : '') + '>' + I('down', 'sm') + '</button></div></div>' +
      '<div class="si-keys"><div class="keybox"><button class="icon-btn" data-act="key-step" data-id="' + esc(set.id) + '" data-sub="' + esc(it.id) + '" data-v="-1" type="button" aria-label="반음 내리기">' + I('minus') + '</button>' +
      '<select class="select key-select" data-act-change="item-key" data-id="' + esc(set.id) + '" data-sub="' + esc(it.id) + '" aria-label="인도 키">' + keyOptions(inf.target, minor) + '</select>' +
      '<button class="icon-btn" data-act="key-step" data-id="' + esc(set.id) + '" data-sub="' + esc(it.id) + '" data-v="1" type="button" aria-label="반음 올리기">' + I('plus') + '</button></div>' +
      '<select class="select capo-select" data-act-change="item-capo" data-id="' + esc(set.id) + '" data-sub="' + esc(it.id) + '" aria-label="기타 카포">' + capoOpts + '</select>' +
      '<button class="icon-btn" data-act="play-key" data-v="' + esc(inf.target) + '" type="button" aria-label="' + esc(inf.target) + ' 시작음 듣기" title="시작음">' + I('tuning') + '</button></div>' +
      warns.map(function (w) { return '<p class="si-warn ' + w.level + '">' + I('alert', 'xs') + esc(w.text) + '</p>'; }).join('') +
      '<div class="si-body">' +
      '<div class="row2">' + field('송폼', input('item.form', set.id, it.form, song.form || 'I - V1 - C - V2 - C - O', 'text', ' autocomplete="off"', it.id)) +
      field('이 곡 인도 <em>(다르면)</em>', input('item.leader', set.id, it.leader, set.leader || '인도자', 'text', ' list="people-list" autocomplete="off"', it.id)) + '</div>' +
      field('멘트·연주 메모', input('item.note', set.id, it.note, '예: 2절은 건반만, 후렴 반복은 인도자 신호', 'text', ' autocomplete="off"', it.id)) +
      (inf.chartHas ? '<div class="si-sheet">' + R.sheetHtml(inf.chart, { semis: inf.semis, flat: inf.flat, numKey: inf.dispKey, mode: db.settings.view.chordMode, sections: M.resolveForm(inf.chart, inf.formList).sections }) + '</div>' : '<p class="hint">이 곡에는 아직 코드·가사가 없습니다. <a class="link" href="#/song/' + esc(song.id) + '">곡 편집</a></p>') +
      '<div class="si-actions"><button class="btn sm" data-act="play-set" data-id="' + esc(set.id) + '" data-sub="' + esc(it.id) + '" type="button">' + I('play', 'sm') + '이 곡부터 연주</button>' +
      (song.id ? '<a class="btn sm" href="#/song/' + esc(song.id) + '">' + I('edit', 'sm') + '곡 편집</a>' : '') +
      '<button class="btn sm danger" data-act="del-item" data-id="' + esc(set.id) + '" data-sub="' + esc(it.id) + '" type="button">' + I('trash', 'sm') + '빼기</button></div>' +
      '</div></li>';
  }
  function setEditor(set) {
    var app = A(), db = app.db, f = PC.flowCheck(db, set), open = app.ui.openItems;
    var warnFor = {}, general = [];
    f.warnings.forEach(function (w) { if (w.itemId) (warnFor[w.itemId] = warnFor[w.itemId] || []).push(w); else general.push(w); });
    var h = [];
    if (set.received) h.push('<div class="notice info">' + I('inbox') + '<span><b>' + esc(set.received.from || '팀') + '님이 보낸 콘티</b> · ' + esc(PC.fmtShort(set.received.at.slice(0, 10))) + ' 받음. 고치면 내 기기에만 반영됩니다.</span></div>');
    h.push('<div class="big-actions">' +
      '<button class="bigbtn primary" data-act="play-set" data-id="' + esc(set.id) + '" type="button"' + (set.items.length ? '' : ' disabled') + '>' + I('play') + '<span>연주 모드</span></button>' +
      '<button class="bigbtn" data-act="stage-set" data-id="' + esc(set.id) + '" type="button"' + (set.items.length ? '' : ' disabled') + '>' + I('screen') + '<span>가사 화면</span></button>' +
      '<button class="bigbtn" data-act="share-set" data-id="' + esc(set.id) + '" type="button">' + I('share') + '<span>팀에 보내기</span></button>' +
      '<a class="bigbtn" href="#/export/' + esc(set.id) + '">' + I('file') + '<span>내보내기</span></a></div>');
    if (!set.received && set.date >= PC.todayISO()) h.push(readyPanel(db, set));

    h.push('<section class="panel form-panel">' +
      '<div class="row2">' + field('예배', input('set.name', set.id, set.name, '주일 2부 예배', 'text', ' list="service-list" autocomplete="off"')) +
      field('날짜', input('set.date', set.id, set.date, '', 'date')) + '</div>' +
      '<div class="row2">' + field('인도', input('set.leader', set.id, set.leader, '인도자 이름', 'text', ' list="people-list" autocomplete="off"')) +
      field('말씀', input('set.scripture', set.id, set.scripture, '예: 시편 100편', 'text', ' id="set-scripture"')) + '</div>' +
      field('주제 <em>(곡 추천에 쓰입니다)</em>', input('set.theme', set.id, set.theme, '예: 감사, 십자가, 성령')) +
      field('메모', textarea('set.memo', set.id, set.memo, '리허설 시간, 전달 사항', 2)) +
      '</section>');

    h.push(sectionHead('곡 <span class="count">' + set.items.length + '곡 · ' + PC.fmtDur(f.seconds) + '</span>', '<button class="btn sm primary" data-act="add-song" data-id="' + esc(set.id) + '" type="button">' + I('plus', 'sm') + '곡 넣기</button>'));
    if (set.items.length) {
      h.push(flowPanel(f, set));
      general.forEach(function (w) { h.push('<p class="flow-note ' + w.level + '">' + I('alert', 'xs') + esc(w.text) + '</p>'); });
      h.push('<ol class="song-list">' + set.items.map(function (it, i) { return (i ? transRow(set, it, f.moves[i]) : '') + itemCard(db, set, it, i, f.infos[i], !!open[it.id], warnFor); }).join('') + '</ol>');
    } else {
      h.push(empty('music', '아직 곡이 없습니다', '곡 넣기를 누르면 이번 절기와 주제에 맞는 곡을 먼저 보여 드립니다.', '<button class="btn primary" data-act="add-song" data-id="' + esc(set.id) + '" type="button">' + I('plus') + '곡 넣기</button>'));
    }

    var sv = PC.servers(db, set), withPhone = sv.filter(function (x) { return x.phone && x.name !== db.settings.me.name; }).length;
    h.push('<div id="team-sec"></div>' + sectionHead('섬기는 사람', '<span class="sec-btns">' + (withPhone ? '<button class="btn sm" data-act="team-bulk" data-id="' + esc(set.id) + '" type="button">' + I('message', 'sm') + '한 분씩 문자</button>' : '') +
      '<button class="btn sm" data-act="add-role" data-id="' + esc(set.id) + '" type="button">' + I('plus', 'sm') + '자리 추가</button></span>'));
    h.push(set.team.length ? '<ul class="panel rows team-rows">' + set.team.map(function (t, i) {
      return '<li class="edit-row"><span class="role">' + esc(t.role) + '</span>' + input('team.name', set.id, t.name, '이름', 'text', ' list="people-list" autocomplete="off"', i) +
        '<button class="icon-btn" data-act="del-role" data-id="' + esc(set.id) + '" data-sub="' + i + '" type="button" aria-label="' + esc(t.role) + ' 자리 빼기">' + I('x', 'sm') + '</button></li>';
    }).join('') + '</ul>' : '<p class="hint">인도·건반·기타·드럼처럼 이번 예배에 누가 섬기는지 적어 두면 단톡방 요약에 함께 나갑니다.</p>');

    h.push('<div class="share-grid foot-actions">' +
      '<button class="btn" data-act="dup-set" data-id="' + esc(set.id) + '" type="button">' + I('copy') + '복제해서 새 콘티</button>' +
      '<button class="btn danger" data-act="del-set" data-id="' + esc(set.id) + '" type="button">' + I('trash') + '이 콘티 삭제</button></div>');
    h.push('<p class="saved-note">적는 즉시 저장됩니다</p>');
    h.push(datalists(db));
    return page(band('bar', esc(set.name), '#/sets', '<span class="season-chip">' + esc(dday(set.date)) + '</span>'), h.join(''));
  }
  /* 2.3 콘티 흐름 점검: 곡마다 키·빠르기 막대, 곡 사이 키 이동(+2)·빠르기 급변·전환 메모 */
  var MOVE_TIP = { same: '같은 키', ok: '자연스러운 이동', down: '키가 내려감', jump: '키가 크게 올라감', far: '멀리 떨어진 키' };
  function moveLabel(mv) { return mv.semis === 0 ? '=' : (mv.semis > 0 ? '+' : '') + mv.semis; }
  function flowPanel(f, set) {
    var maxB = Math.max.apply(null, f.infos.map(function (i) { return i.bpm || 0; }).concat([60]));
    var cols = f.infos.map(function (inf, i) {
      var mv = f.moves[i], h = inf.bpm ? Math.round(10 + 44 * inf.bpm / maxB) : 6, step = '';
      if (mv) {
        var warnKey = mv.level === 'down' || mv.level === 'jump' || mv.level === 'far';
        step = '<button type="button" class="fstep ' + mv.level + (mv.tempoJump ? ' tempo' : '') + (mv.note ? ' noted' : '') + '" data-act="goto-trans" data-sub="' + esc(mv.itemId) + '"' +
          ' title="' + esc(MOVE_TIP[mv.level] + (mv.tempoJump ? ' · 빠르기 급변' : '') + (mv.note ? ' · ' + mv.note : '')) + '">' +
          '<b>' + esc(moveLabel(mv)) + '</b>' + (warnKey || mv.tempoJump ? '<i class="fdot" aria-hidden="true"></i>' : '') +
          (mv.note ? '<small>' + esc(PC.TRANS_LABEL[mv.trans.kind] || '메모') + '</small>' : '') + '</button>';
      }
      return step + '<span class="fcol' + (mv && mv.tempoJump ? ' tj' : '') + '"><em>' + (i + 1) + '</em>' + keyChip(inf.target, 'sm') +
        '<span class="fbar"><i style="height:' + h + 'px"></i></span><small>' + (inf.bpm || '—') + '</small></span>';
    }).join('');
    var far = f.moves.filter(function (m) { return m && (m.level === 'far' || m.level === 'jump' || m.level === 'down'); }).length;
    var tj = f.moves.filter(function (m) { return m && m.tempoJump; }).length;
    var noted = f.moves.filter(function (m) { return m && m.note; }).length;
    return '<section class="panel flow" aria-label="콘티 흐름: 곡마다 키와 빠르기">' +
      '<div class="flow-row">' + cols + '</div>' +
      '<p class="flow-legend">' + (far || tj ? I('alert', 'xs') + esc([far ? '키 이동 살필 곳 ' + far : '', tj ? '빠르기 급변 ' + tj : ''].filter(Boolean).join(' · ')) : I('check', 'xs') + '키와 빠르기 흐름이 자연스럽습니다') +
      (noted ? ' · 전환 메모 ' + noted + '곳' : '') + '<span class="hint"> 막대 = BPM · 숫자를 누르면 넘어가기 칸으로</span></p>' +
      '</section>';
  }
  /* 곡과 곡 사이: 키 이동·연결 코드·전환 종류(바로 연결·패드·기도·말씀)·메모 */
  function transRow(set, it, mv) {
    if (!mv) return '';
    var warnKey = mv.level === 'down' || mv.level === 'jump' || mv.level === 'far';
    return '<li class="trans-row' + (warnKey || mv.tempoJump ? ' warn' : '') + (mv.note ? ' noted' : '') + '" id="tr-' + esc(it.id) + '">' +
      '<div class="tr-head">' + I('down', 'xs') +
      '<span class="tr-move ' + mv.level + '">' + esc(mv.from) + ' → ' + esc(mv.to) + ' <b>' + esc(moveLabel(mv)) + '</b></span>' +
      (mv.bpmFrom && mv.bpmTo ? '<span class="tr-bpm' + (mv.tempoJump ? ' warn' : '') + '">' + mv.bpmFrom + '→' + mv.bpmTo + ' BPM</span>' : '') +
      '<span class="tr-con">연결 코드 <b>' + esc(mv.connect) + '</b></span></div>' +
      '<div class="tr-kinds" role="group" aria-label="넘어가기 방법">' + PC.TRANS_KINDS.map(function (k) {
        return '<button class="chip sm" type="button" data-act="trans-kind" data-id="' + esc(set.id) + '" data-sub="' + esc(it.id) + '" data-v="' + k.v + '" aria-pressed="' + (it.trans.kind === k.v) + '">' + esc(k.label) + '</button>';
      }).join('') + '</div>' +
      input('trans.text', set.id, it.trans.text, '전환 메모 (예: 건반 패드 4마디, 짧은 기도)', 'text', ' autocomplete="off" aria-label="전환 메모"', it.id) +
      '</li>';
  }
  function datalists(db) {
    var names = {};
    db.people.forEach(function (p) { names[p.name] = 1; });
    db.sets.forEach(function (s) { if (s.leader) names[s.leader] = 1; s.team.forEach(function (t) { if (t.name) names[t.name] = 1; }); });
    if (db.settings.me.name) names[db.settings.me.name] = 1;
    return '<datalist id="people-list">' + Object.keys(names).sort().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
      '<datalist id="service-list">' + PC.SERVICES.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>';
  }

  /* ================================================================ 곡 고르기 (시트 본문) */
  function picker(set) {
    var app = A(), db = app.db, q = app.ui.pickQ, tag = app.ui.pickTag;
    var inSet = {}; set.items.forEach(function (it) { inSet[it.songId] = 1; });
    var h = '<div class="search">' + I('search') + '<input class="input" id="pick-q" type="search" placeholder="제목·가사·태그로 찾기" value="' + esc(q) + '" autocomplete="off"></div>';
    var tags = PC.allTags(db);
    if (tags.length) h += '<div class="chips scroll-x">' + ['전체'].concat(tags).map(function (t) {
      var v = t === '전체' ? '' : t;
      return '<button class="chip" type="button" data-sheet-act="pick-tag" data-v="' + esc(v) + '" aria-pressed="' + (v === tag) + '">' + esc(t) + '</button>';
    }).join('') + '</div>';
    if (!q && !tag) {
      var sug = PC.suggest(db, set, app.season.key, 4).filter(function (x) { return x.score > 0; });
      if (sug.length) h += '<p class="pick-cap">' + I('spark', 'xs') + '추천 · 주제·절기·부른 이력 기준</p><ul class="panel list">' + sug.map(function (x) { return pickRow(db, set, x.song, inSet, x.why); }).join('') + '</ul>';
    }
    var list = PC.searchSongs(PC.songsSorted(db, 'title').list, q, tag);
    h += '<p class="pick-cap">' + (q || tag ? '찾은 곡 ' + list.length + '개' : '모든 곡 ' + list.length + '개') + '</p>';
    h += list.length ? '<ul class="panel list">' + list.map(function (s) { return pickRow(db, set, s, inSet); }).join('') + '</ul>' :
      '<p class="hint">찾는 곡이 없습니다.</p>';
    h += '<button class="btn" type="button" data-sheet-act="pick-new" data-id="' + esc(set.id) + '">' + I('plus') + (q ? '"' + esc(q) + '" 새 곡으로 만들기' : '새 곡 만들기') + '</button>';
    return h;
  }
  function pickRow(db, set, s, inSet, why) {
    var st = PC.songStats(db, s.id), k = PC.keyFor(db, set, s) || s.originalKey;
    var meta = why || [k + (k !== s.originalKey ? ' (' + set.leader + ' 키)' : ''), s.bpm ? s.bpm + ' BPM' : '', st.last ? PC.relDay(st.last) + ' 부름' : '아직 안 부름'].filter(Boolean).join(' · ');
    return '<li><button class="item" type="button" data-sheet-act="pick-song" data-id="' + esc(s.id) + '"' + (inSet[s.id] ? ' aria-pressed="true"' : '') + '>' +
      '<span class="ico">' + I(inSet[s.id] ? 'check' : 'music') + '</span><span class="main"><span class="title">' + esc(s.title) + '</span><span class="meta">' + esc(meta) + '</span></span>' +
      '<span class="end">' + (inSet[s.id] ? '<span class="tag ok">들어감</span>' : I('plus', 'sm')) + '</span></button></li>';
  }

  /* ================================================================ 곡 라이브러리 */
  function songs() {
    var app = A(), db = app.db, ui = app.ui;
    var sorted = PC.songsSorted(db, ui.songSort), list = PC.searchSongs(sorted.list, ui.songQ, ui.songTag);
    var h = [];
    h.push('<div class="toolbar"><div class="search">' + I('search') + '<input class="input" id="song-q" type="search" placeholder="제목·가사·태그" value="' + esc(ui.songQ) + '" autocomplete="off"></div>' +
      '<button class="btn primary" data-act="new-song" type="button">' + I('plus') + '<span class="hide-sm">새 곡</span></button></div>');
    h.push(seg('song-sort', ui.songSort, [{ v: 'title', label: '가나다' }, { v: 'recent', label: '최근 부른' }, { v: 'often', label: '자주 부른' }, { v: 'rest', label: '오래 쉰' }]));
    var tags = PC.allTags(db);
    if (tags.length) h.push('<div class="chips scroll-x">' + ['전체'].concat(tags).map(function (t) {
      var v = t === '전체' ? '' : t;
      return '<button class="chip" type="button" data-act="song-tag" data-v="' + esc(v) + '" aria-pressed="' + (v === ui.songTag) + '">' + esc(t) + '</button>';
    }).join('') + '</div>');
    if (!db.songs.length) {
      h.push(empty('music', '곡이 없습니다', '새 곡을 만들거나 ChordPro·텍스트 파일을 가져오세요. 위에 코드, 아래 가사인 2줄 형식도 그대로 읽습니다.',
        '<label class="btn file-btn">' + I('upload') + '파일 가져오기<input type="file" accept=".cho,.chopro,.chordpro,.pro,.crd,.txt,text/plain" multiple data-act-change="import-songs" hidden></label>'));
    } else if (!list.length) {
      h.push(empty('search', '찾는 곡이 없습니다', '다른 낱말로 찾아보세요.'));
    } else {
      h.push('<ul class="panel list">' + list.map(function (s) {
        var st = sorted.stats[s.id];
        return '<li><button class="item" data-act="open-song" data-id="' + esc(s.id) + '" type="button">' + keyChip(s.originalKey, 'lg') +
          '<span class="main"><span class="title">' + esc(s.title) + '</span><span class="meta">' + esc([s.artist && s.artist.indexOf('예시 곡') < 0 ? s.artist : '', s.bpm ? s.bpm + ' BPM' : '', s.tags.slice(0, 3).map(function (t) { return '#' + t; }).join(' ')].filter(Boolean).join(' · ')) + '</span></span>' +
          '<span class="end stat"><b>' + (st.last ? PC.relDay(st.last) : '—') + '</b><small>' + (st.year ? '1년 ' + st.year + '번' : '안 부름') + '</small></span></button></li>';
      }).join('') + '</ul>');
      h.push('<div class="share-grid"><label class="btn file-btn">' + I('upload') + '파일 가져오기<input type="file" accept=".cho,.chopro,.chordpro,.pro,.crd,.txt,text/plain" multiple data-act-change="import-songs" hidden></label>' +
        '<button class="btn" data-act="paste-song" type="button">' + I('copy') + '붙여 넣어 새 곡</button></div>');
    }
    return page(band('bar', '곡'), h.join(''));
  }

  /* ================================================================ 곡 편집 */
  function songEditor(song) {
    var app = A(), db = app.db, ui = app.ui, minor = M.isMinorKey(song.originalKey);
    var chart = M.parseChart(song.chordpro);
    var pk = ui.previewKey && M.isMinorKey(ui.previewKey) === minor ? ui.previewKey : song.originalKey;
    var semis = M.rawDiff(song.originalKey, pk), flat = M.preferFlat(pk);
    var st = PC.songStats(db, song.id), uses = PC.songUses(db, song.id, { until: '9999-12-31' });
    var metaKey = chart.meta.key && M.parseKey(chart.meta.key) ? M.normKeyName(chart.meta.key) : '';
    var h = [];
    h.push('<div class="big-actions three">' +
      '<button class="bigbtn primary" data-act="play-song" data-id="' + esc(song.id) + '" type="button">' + I('play') + '<span>연주 모드</span></button>' +
      '<button class="bigbtn" data-act="song-to-set" data-id="' + esc(song.id) + '" type="button">' + I('plus') + '<span>콘티에 넣기</span></button>' +
      '<button class="bigbtn" data-act="play-key" data-v="' + esc(song.originalKey) + '" type="button">' + I('tuning') + '<span>시작음</span></button></div>');
    h.push('<section class="panel form-panel">' +
      field('제목', input('song.title', song.id, song.title, '곡 제목')) +
      field('아티스트·출처', input('song.artist', song.id, song.artist, '예: 작사·작곡, 음반')) +
      '<div class="row3">' + field('원곡 키', '<select class="select" data-act-change="song-key" data-id="' + esc(song.id) + '"><optgroup label="장조">' + keyList(song.originalKey, M.MAJOR_KEYS) + '</optgroup><optgroup label="단조">' + keyList(song.originalKey, M.MINOR_KEYS) + '</optgroup></select>') +
      field('BPM', input('song.bpm', song.id, song.bpm || '', '76', 'number', ' inputmode="numeric" min="30" max="260"')) +
      field('박자', input('song.time', song.id, song.time, '4/4', 'text', ' list="time-list"')) + '</div>' +
      field('기본 송폼', input('song.form', song.id, song.form, 'I - V1 - C - V2 - C - B - C×2 - O')) +
      field('태그 <em>(쉼표로 나눔 · 추천에 쓰입니다)</em>', input('song.tags', song.id, song.tags.join(', '), '예: 경배, 감사, 성탄')) +
      '</section>');

    if (metaKey && metaKey !== song.originalKey) h.push('<div class="notice warn">' + I('alert') + '<span>악보에 적힌 키({key: ' + esc(metaKey) + '})와 원곡 키(' + esc(song.originalKey) + ')가 다릅니다. 코드는 원곡 키 기준으로 계산합니다.</span><button class="btn sm" data-act="fix-key" data-id="' + esc(song.id) + '" data-v="' + esc(metaKey) + '" type="button">' + esc(metaKey) + '로 맞추기</button></div>');

    h.push(sectionHead('코드·가사'));
    var modes = [{ v: 'edit', label: '편집' }, { v: 'preview', label: '미리보기' }];
    if (app.wide) modes.push({ v: 'both', label: '나란히' });
    else if (ui.songMode === 'both') ui.songMode = 'edit';
    h.push(seg('song-mode', ui.songMode, modes));
    var editor = '<div class="cp-edit">' + textarea('song.chordpro', song.id, song.chordpro, '{section: V1}\n[G]주의 이름 [D]높이며\n\n또는 위에 코드, 아래 가사:\nG        D\n주의 이름 높이며', 16, 'mono') +
      '<details class="cp-help"><summary>' + I('help', 'sm') + '적는 법</summary><ul>' +
      '<li><code>[G]가사</code> 처럼 코드를 대괄호에 넣어 가사 앞에 둡니다.</li>' +
      '<li>위 줄에 코드, 아래 줄에 가사를 적는 2줄 형식도 그대로 읽습니다.</li>' +
      '<li><code>{section: V1}</code> <code>[Chorus]</code> <code>## 후렴</code> 으로 섹션을 나눕니다. V=벌스, C=코러스, B=브릿지, P=프리코러스, I=인트로, O=아웃트로, T=간주</li>' +
      '<li><code>{c: 점점 작게}</code> 는 연주 메모로 회색 글씨가 됩니다.</li>' +
      '<li>코드는 언제나 <b>원곡 키</b>로 적습니다. 인도 키는 콘티에서 고릅니다.</li></ul></details></div>';
    var preview = '<div class="cp-preview panel"><div class="cp-tools"><label class="mini-field">미리 듣는 키 <select class="select sm" data-act-change="preview-key">' + keyOptions(pk, minor) + '</select></label>' +
      (pk !== song.originalKey ? '<button class="btn sm" data-act="transpose-song" data-id="' + esc(song.id) + '" data-v="' + esc(pk) + '" type="button">원곡을 ' + esc(pk) + '로 바꾸기</button>' : '') + '</div>' +
      '<div class="cp-tools">' + seg('chord-mode', db.settings.view.chordMode, M.CHORD_MODES) +
      '<button class="chip" type="button" data-act="song-lyrics" aria-pressed="' + !!ui.songLyrics + '">가사만</button></div>' +
      songPreviewSheet(song, pk) + '</div>';
    h.push('<div class="cp-wrap mode-' + esc(ui.songMode) + '">' + (ui.songMode !== 'preview' ? editor : '') + (ui.songMode !== 'edit' ? preview : '') + '</div>');

    h.push(sectionHead('메모·저작권'));
    h.push('<section class="panel form-panel">' + field('곡 메모', textarea('song.memo', song.id, song.memo, '연주 포인트, 편곡 아이디어', 2)) +
      '<div class="row2">' + field('CCLI 곡 번호', input('song.ccli', song.id, song.ccli, '예: 1234567', 'text', ' inputmode="numeric"')) + field('저작권 표기', input('song.copyright', song.id, song.copyright, '예: © 2020 ○○ Music')) + '</div>' +
      '<div class="field"><span>참고 링크 <em>(유튜브·악보)</em></span>' + song.links.map(function (l, i) {
        return '<div class="link-row">' + input('link.url', song.id, l.url, 'https://', 'url', ' inputmode="url"', i) +
          (/^https?:\/\//.test(l.url) ? '<a class="icon-btn" href="' + esc(l.url) + '" target="_blank" rel="noopener" aria-label="링크 열기">' + I('link') + '</a>' : '') +
          '<button class="icon-btn" data-act="del-link" data-id="' + esc(song.id) + '" data-sub="' + i + '" type="button" aria-label="링크 지우기">' + I('x', 'sm') + '</button></div>';
      }).join('') + '<button class="btn sm" data-act="add-link" data-id="' + esc(song.id) + '" type="button">' + I('plus', 'sm') + '링크 추가</button></div></section>');

    h.push(sectionHead('부른 기록', '<span class="count">' + (st.total ? '모두 ' + st.total + '번' : '') + '</span>'));
    var lk = Object.keys(song.leaderKeys);
    if (lk.length) h.push('<div class="chips">' + lk.map(function (n) { return '<span class="chip static">' + esc(n) + ' · ' + esc(song.leaderKeys[n]) + '</span>'; }).join('') + '</div><p class="hint">인도자별로 마지막에 쓴 키를 기억해 두고, 콘티에 넣을 때 그 키로 시작합니다.</p>');
    h.push(uses.length ? '<ul class="panel list">' + uses.slice(0, 12).map(function (u) {
      var inf = PC.itemInfo(db, u.item, {});
      return '<li><button class="item" data-act="open-set" data-id="' + esc(u.set.id) + '" type="button">' + dateBlock(u.date) + '<span class="main"><span class="title">' + esc(u.set.name) + '</span><span class="meta">' + esc([u.set.leader, PC.relDay(u.date)].filter(Boolean).join(' · ')) + '</span></span>' + keyChip(inf.target) + '</button></li>';
    }).join('') + '</ul>' : '<p class="hint">아직 콘티에 넣은 적이 없습니다.</p>');

    h.push('<div class="share-grid foot-actions"><button class="btn" data-act="export-song" data-id="' + esc(song.id) + '" type="button">' + I('download') + '.cho 파일로 저장</button>' +
      '<button class="btn danger" data-act="del-song" data-id="' + esc(song.id) + '" type="button">' + I('trash') + '이 곡 삭제</button></div>');
    h.push('<datalist id="time-list"><option value="4/4"><option value="3/4"><option value="6/8"><option value="2/4"><option value="12/8"></datalist>');
    return page(band('bar', esc(song.title), '#/songs', '<span class="season-chip">' + esc(song.originalKey) + (song.bpm ? ' · ' + song.bpm : '') + '</span>'), h.join(''));
  }

  /* 곡 미리보기 악보 (코드 표기·가사만 반영) */
  function songPreviewSheet(song, pk) {
    var app = A(), chart = M.parseChart(song.chordpro);
    return '<div class="sv-sheet' + (app.ui.songLyrics ? ' lyr' : '') + '">' + R.sheetHtml(chart, { semis: M.rawDiff(song.originalKey, pk), flat: M.preferFlat(pk), chords: !app.ui.songLyrics, numKey: M.normKeyName(pk), mode: app.db.settings.view.chordMode }) + '</div>';
  }

  /* ================================================================ 팀 */
  function team() {
    var db = A().db, me = db.settings.me, h = [];
    h.push(sectionHead('나'));
    h.push('<section class="panel form-panel">' + field('내 이름', input('me.name', 'me', me.name, '이름', 'text', ' autocomplete="name"')) +
      '<div class="field"><span>내 파트 <em>(연주 모드 기본 보기가 바뀝니다)</em></span>' + '<div class="chips">' + PC.INSTRUMENTS.slice(1).map(function (o) { return '<button class="chip" type="button" data-act="set-inst" data-v="' + o.v + '" aria-pressed="' + (o.v === me.instrument) + '">' + o.label + '</button>'; }).join('') + '</div>' + '</div>' +
      '<p class="hint">' + ({ guitar: '기타: 카포가 있는 곡은 카포 폼(손 모양) 코드로 먼저 보여 줍니다.', keys: '건반: 실제 키 코드로 보여 줍니다.', bass: '베이스: 실제 키 코드로, 슬래시 베이스음까지 그대로 보여 줍니다.', drums: '드럼: 가사·송폼·BPM 위주로 보기 좋게 코드를 숨깁니다.', vocal: '인도·싱어: 코드와 가사를 함께 보여 줍니다.', media: '자막·방송: 가사만 보여 주고, 가사 화면 송출을 바로 열 수 있습니다.' }[me.instrument] || '파트를 고르면 연주 모드가 그 파트에 맞춰 열립니다.') + '</p></section>');
    h.push(sectionHead('팀원 <span class="count">' + db.people.length + '명</span>', '<button class="btn sm primary" data-act="add-person" type="button">' + I('userplus', 'sm') + '추가</button>'));
    if (!db.people.length) h.push('<p class="hint">팀원을 적어 두면 콘티의 "섬기는 사람"에서 이름을 골라 넣을 수 있습니다.</p>');
    else h.push('<ul class="panel list">' + db.people.map(function (p) {
      var served = db.sets.filter(function (s) { return s.date <= PC.todayISO() && (s.leader === p.name || s.team.some(function (t) { return t.name === p.name; })); });
      return '<li><button class="item" data-act="edit-person" data-id="' + esc(p.id) + '" type="button">' + av(p.name) + '<span class="main"><span class="title">' + esc(p.name) + '</span><span class="meta">' + esc((p.roles.join(' · ') || '파트 미정') + (PC.lastServed(db, p.name) ? ' · 최근 ' + PC.fmtShort(PC.lastServed(db, p.name)) : '') + (p.phone ? '' : ' · 번호 없음')) + '</span></span><span class="end stat"><b>' + served.length + '번</b><small>섬김</small></span></button></li>';
    }).join('') + '</ul>');
    var leaders = {};
    db.songs.forEach(function (s) { Object.keys(s.leaderKeys).forEach(function (n) { (leaders[n] = leaders[n] || []).push(s.title + ' ' + s.leaderKeys[n]); }); });
    if (Object.keys(leaders).length) {
      h.push(sectionHead('인도자별 키'));
      h.push('<ul class="panel list">' + Object.keys(leaders).map(function (n) {
        return '<li class="item static">' + av(n) + '<span class="main"><span class="title">' + esc(n) + '</span><span class="meta">' + esc(leaders[n].join(' · ')) + '</span></span></li>';
      }).join('') + '</ul>');
    }
    return page(band('bar', '팀'), h.join(''));
  }

  /* ================================================================ 더보기 */
  function more() {
    var app = A(), rows = [
      ['#/usage', 'chart', '사용 보고 · 통계', '많이 부른 곡, 쉬고 있는 곡, CCLI 보고서'],
      ['open-link', 'link', '받은 콘티 열기', '카톡으로 받은 주소를 붙여 넣기'],
      ['#/settings', 'sliders', '설정', '글자 크기, 화면, 연주 모드 기본값, 가사 화면'],
      ['#/data', 'database', '데이터 · 백업', '백업·복원, 곡 파일 가져오기·내보내기'],
      ['#/help', 'help', '도움말', '사용법, 발 페달, 방송실 연결']
    ];
    var h = '<ul class="panel list">' + rows.map(function (r) {
      var isAct = r[0].charAt(0) !== '#';
      return '<li>' + (isAct ? '<button class="item" data-act="' + r[0] + '" type="button">' : '<a class="item" href="' + r[0] + '">') + '<span class="ico">' + I(r[1]) + '</span><span class="main"><span class="title">' + r[2] + '</span><span class="meta">' + r[3] + '</span></span>' + I('right', 'sm') + (isAct ? '</button>' : '</a>') + '</li>';
    }).join('') + '</ul>' + (typeof Family !== 'undefined' ? Family.listHtml('conti', I) : '') + '<p class="saved-note">찬양 콘티 ' + esc(app.VERSION) + ' · 저장 위치: ' + esc(app.storeLabel()) + '</p>';
    return page(band('bar', '더보기'), h);
  }

  /* ================================================================ 내보내기 */
  var EXPORTS = [
    { v: 'summary', label: '단톡방 요약', hint: '카카오톡 찬양팀 방에 붙여 넣는 짧은 글' },
    { v: 'slides', label: '방송실 가사', hint: '송폼 순서대로 가사만. PPT·ProPresenter에 붙이면 빈 줄마다 한 장' },
    { v: 'print', label: '인쇄 A4', hint: '첫 장 콘티 표 + 곡마다 코드 악보. 긴 곡은 2단' },
    { v: 'lyrics', label: '가사만 A4', hint: '곡 제목과 송폼 순서 가사만(코드 없음). 싱어·회중용. 이어 반복되는 섹션은 ×2로 줄입니다' },
    { v: 'md', label: '옵시디언', hint: '노트 앱용 마크다운(YAML·표·chordpro 블록)' },
    { v: 'cho', label: 'ChordPro', hint: '다른 악보 앱(OnSong, SongBook 등)으로 옮기는 파일' }
  ];
  function exportView(set) {
    var app = A(), db = app.db, o = app.ui.exp, h = [];
    var cur = EXPORTS.filter(function (e) { return e.v === o.type; })[0] || EXPORTS[0];
    h.push('<div class="chips">' + EXPORTS.map(function (e) { return '<button class="chip" type="button" data-act="export-type" data-v="' + e.v + '" aria-pressed="' + (e.v === cur.v) + '">' + e.label + '</button>'; }).join('') + '</div>');
    h.push('<p class="hint">' + cur.hint + '</p>');
    if (cur.v === 'slides') h.push('<section class="panel form-panel"><div class="field"><span>한 화면에 몇 줄</span>' + seg('exp-per', db.settings.perSlide, [{ v: 1, label: '1줄' }, { v: 2, label: '2줄' }, { v: 3, label: '3줄' }, { v: 4, label: '4줄' }]) + '</div>' +
      toggle('exp-titles', o.titles, '곡 제목 넣기', '각 곡 첫 장 위에 ■ 제목') + toggle('exp-sections', o.sections, '섹션 이름 넣기', '[코러스] 같은 표시') + '</section>');
    if (cur.v === 'print') h.push('<section class="panel form-panel">' + toggle('exp-shape', o.shape, '기타 카포 폼으로 인쇄', '카포 곡은 손 모양 코드로') + toggle('exp-chords', o.chords, '코드 넣기', '끄면 가사만') +
      '<div class="field"><span>코드 표기</span>' + seg('exp-chordmode', o.chordMode, M.CHORD_MODES) + '</div><p class="hint">숫자: G키에서 C → 4, D/F# → 5/7 · 도레미: 솔키 으뜸음을 도로 읽음(D7 → 솔7)</p></section>');
    var text = exportText(db, set, cur.v);
    h.push('<div class="report-actions">' +
      '<button class="btn primary" data-act="export-share" data-id="' + esc(set.id) + '" type="button">' + I('share') + '공유</button>' +
      '<button class="btn" data-act="export-copy" data-id="' + esc(set.id) + '" type="button">' + I('copy') + '복사</button>' +
      '<button class="btn" data-act="export-file" data-id="' + esc(set.id) + '" type="button">' + I('download') + '파일</button>' +
      '<button class="btn" data-act="export-print" data-id="' + esc(set.id) + '" type="button">' + I('print') + '인쇄</button></div>');
    if (cur.v === 'print') h.push('<div class="print-preview panel">' + R.printHtml(db, set, o) + '</div>');
    else if (cur.v === 'lyrics') h.push('<div class="print-preview panel lyr-preview">' + R.lyricsHtml(db, set) + '</div>');
    else h.push('<pre class="report-pre">' + esc(text) + '</pre>');
    return page(band('bar', '내보내기', '#/set/' + esc(set.id), '<span class="season-chip">' + esc(set.name) + '</span>'), h.join(''));
  }
  function exportText(db, set, type) {
    var o = A().ui.exp;
    if (type === 'slides') return R.slidesText(db, set, { perSlide: db.settings.perSlide, titles: o.titles, sections: o.sections });
    if (type === 'md') return R.markdown(db, set);
    if (type === 'cho') return R.chordproBundle(db, set);
    if (type === 'print') return R.summary(db, set);
    if (type === 'lyrics') return R.lyricsText(db, set);
    return R.summary(db, set);
  }

  /* ================================================================ 사용 보고 */
  function rangeOf(v) {
    var t = PC.todayISO(), y = Number(t.slice(0, 4));
    if (v === 'month') return [t.slice(0, 8) + '01', t];
    if (v === '3m') return [PC.addDays(t, -91), t];
    if (v === 'lastyear') return [(y - 1) + '-01-01', (y - 1) + '-12-31'];
    return [y + '-01-01', t];
  }
  function usageView() {
    var app = A(), db = app.db, r = rangeOf(app.ui.usage), rows = PC.usage(db, r[0], r[1]), h = [];
    var setsIn = db.sets.filter(function (s) { return s.date >= r[0] && s.date <= r[1] && s.date <= PC.todayISO(); });
    var newSongs = rows.filter(function (x) { return !PC.songUses(db, x.song.id, { until: PC.addDays(r[0], -1) }).length; });
    h.push(seg('usage-range', app.ui.usage, [{ v: 'month', label: '이번 달' }, { v: '3m', label: '3개월' }, { v: 'year', label: '올해' }, { v: 'lastyear', label: '작년' }]));
    h.push('<section class="panel data-sum four"><div><b>' + setsIn.length + '</b><span>예배</span></div><div><b>' + rows.length + '</b><span>부른 곡</span></div><div><b>' + newSongs.length + '</b><span>새로 부른 곡</span></div><div><b>' + rows.reduce(function (n, x) { return n + x.count; }, 0) + '</b><span>모두 몇 번</span></div></section>');
    if (rows.length) {
      var max = rows[0].count;
      h.push(sectionHead('많이 부른 곡'));
      h.push('<ul class="panel bars">' + rows.slice(0, 10).map(function (x) {
        return '<li><button type="button" data-act="open-song" data-id="' + esc(x.song.id) + '"><span class="bl">' + esc(x.song.title) + '</span><span class="bt"><i style="width:' + Math.max(6, Math.round(x.count / max * 100)) + '%"></i></span><b>' + x.count + '</b></button></li>';
      }).join('') + '</ul>');
      var ks = PC.keyStats(db, r[0], r[1] > PC.todayISO() ? PC.todayISO() : r[1]);
      if (ks.length) h.push('<p class="hint">많이 쓴 키: ' + ks.slice(0, 6).map(function (k) { return esc(k.key) + ' ' + k.count + '번'; }).join(' · ') + '</p>');
    } else h.push(empty('chart', '이 기간에 부른 곡이 없습니다', '지난 예배의 콘티가 쌓이면 여기에 통계가 나옵니다.'));
    var rest = db.songs.filter(function (s) { var st = PC.songStats(db, s.id); return st.last && PC.daysAgo(st.last) > 90; });
    if (rest.length) {
      h.push(sectionHead('석 달 넘게 쉬고 있는 곡'));
      h.push('<div class="chips">' + rest.map(function (s) { return '<button class="chip" type="button" data-act="open-song" data-id="' + esc(s.id) + '">' + esc(s.title) + '</button>'; }).join('') + '</div>');
    }
    h.push(sectionHead('저작권 사용 보고'));
    h.push('<section class="panel form-panel">' + field('교회 CCLI 라이선스 번호', input('settings.ccliLicense', 'settings', db.settings.ccliLicense, '있다면 적어 두세요', 'text', ' inputmode="numeric"')) +
      '<p class="hint">기간 안에 실제로 드린 예배의 곡과 횟수를 표로 만듭니다. 곡마다 CCLI 번호를 적어 두면 보고서에 함께 나갑니다.</p>' +
      '<div class="report-actions"><button class="btn primary" data-act="usage-csv" type="button">' + I('download') + 'CSV</button><button class="btn" data-act="usage-share" type="button">' + I('share') + '공유</button><button class="btn" data-act="usage-copy" type="button">' + I('copy') + '복사</button><button class="btn" data-act="usage-print" type="button">' + I('print') + '인쇄</button></div></section>');
    return page(band('bar', '사용 보고 · 통계', '#/more'), h.join(''));
  }

  /* ================================================================ 설정 */
  function settings() {
    var db = A().db, s = db.settings, v = s.view, h = [];
    h.push(sectionHead('팀'));
    h.push('<section class="panel form-panel">' + field('찬양팀 이름', input('settings.team', 'settings', s.team, '예: 은혜교회 찬양팀')) + field('교회 이름', input('settings.church', 'settings', s.church, '예: 은혜교회')) + '</section>');
    h.push(sectionHead('보기'));
    h.push('<section class="panel form-panel">' +
      '<div class="field"><span>글자 크기</span>' + seg('set-font', s.fontScale, [{ v: 1, label: '보통' }, { v: 1.12, label: '크게' }, { v: 1.25, label: '아주 크게' }, { v: 1.4, label: '가장 크게' }]) + '</div>' +
      '<div class="field"><span>화면</span>' + seg('set-theme', s.theme, [{ v: 'auto', label: '무대 (어둡게)' }, { v: 'light', label: '밝게' }, { v: 'device', label: '기기 설정' }]) + '</div>' +
      '<div class="field"><span>교회력 표시</span>' + seg('set-season', s.seasonMode, [{ v: 'creation', label: '창조절 포함' }, { v: 'general', label: '일반' }, { v: 'fixed', label: '숨기기' }]) + '</div>' +
      '<p class="hint">첫 화면 위쪽에 지금 절기를 작게 보여 줍니다. 절기에 맞는 곡 추천도 이 설정을 따릅니다.</p></section>');
    h.push(sectionHead('연주 모드 기본값'));
    h.push('<section class="panel form-panel">' +
      toggle('view-chords', v.chords, '코드 보기', '끄면 가사만') +
      toggle('view-shape', v.shape, '기타 카포 폼', '카포 곡은 손 모양 코드로') +
      '<div class="field"><span>코드 표기</span>' + seg('view-chordmode', v.chordMode, M.CHORD_MODES) + '</div>' +
      '<p class="hint">숫자: 키 기준 도수(G키 C → 4, Em → 6m, D/F# → 5/7) · 도레미: 키의 으뜸음을 도로(G키 D7 → 솔7, Em → 라m). 곡 화면·연주 모드·인쇄에 함께 쓰입니다.</p>' +
      toggle('view-twocol', v.twoCol, '넓은 화면은 2단', '태블릿 가로·PC에서 악보를 두 줄로') +
      '<div class="field"><span>악보 글자</span>' + seg('view-size', v.size, [{ v: 0.85, label: '작게' }, { v: 1, label: '보통' }, { v: 1.2, label: '크게' }, { v: 1.45, label: '아주 크게' }]) + '</div></section>');
    h.push(sectionHead('가사 화면'));
    h.push('<section class="panel form-panel"><div class="field"><span>한 화면에 몇 줄</span>' + seg('exp-per', s.perSlide, [{ v: 1, label: '1줄' }, { v: 2, label: '2줄' }, { v: 3, label: '3줄' }, { v: 4, label: '4줄' }]) + '</div>' +
      toggle('slide-titles', s.slideTitles, '곡 첫 화면에 제목 띄우기', '') + '</section>');
    return page(band('bar', '설정', '#/more'), h.join(''));
  }

  /* ================================================================ 데이터 */
  function data() {
    var app = A(), db = app.db, s = db.settings, h = [];
    h.push('<section class="panel data-sum four"><div><b>' + db.songs.length + '</b><span>곡</span></div><div><b>' + db.sets.length + '</b><span>콘티</span></div><div><b>' + db.people.length + '</b><span>팀원</span></div><div><b>' + db.sets.filter(function (x) { return x.received; }).length + '</b><span>받은 콘티</span></div></section>');
    h.push('<p class="hint">마지막 백업: ' + (s.lastBackupAt ? esc(s.lastBackupAt.slice(0, 10)) + ' (' + PC.daysAgo(s.lastBackupAt.slice(0, 10)) + '일 전)' : '없음') + ' · 저장 위치: ' + esc(app.storeLabel()) + '</p>');
    h.push(sectionHead('백업'));
    h.push('<div class="share-grid"><button class="btn primary" data-act="backup" type="button">' + I('download') + '백업 파일 저장</button>' +
      '<button class="btn" data-act="backup-share" type="button">' + I('share') + '백업 파일 보내기</button>' +
      '<label class="btn file-btn">' + I('upload') + '백업에서 복원<input type="file" accept=".json,application/json" data-act-change="restore" hidden></label></div>');
    h.push('<p class="hint">복원은 지금 기록을 백업 파일 내용으로 바꿉니다. 1.0에서 만든 백업도 그대로 열립니다. 콘티 파일(.conti.json)을 고르면 그 콘티만 받아 옵니다.</p>');
    h.push(sectionHead('곡 파일'));
    h.push('<div class="share-grid"><label class="btn file-btn">' + I('upload') + 'ChordPro·텍스트 가져오기<input type="file" accept=".cho,.chopro,.chordpro,.pro,.crd,.txt,text/plain" multiple data-act-change="import-songs" hidden></label>' +
      '<button class="btn" data-act="export-all" type="button">' + I('download') + '모든 곡 .cho로 저장</button></div>');
    h.push(sectionHead('기타'));
    h.push('<div class="share-grid"><button class="btn" data-act="persist" type="button">' + I('lock') + '저장 공간 보호 요청</button>' +
      '<button class="btn" data-act="sample" type="button">' + I('eye') + '샘플 데이터 불러오기</button>' +
      '<button class="btn danger" data-act="reset" type="button">' + I('trash') + '모든 기록 지우기</button></div>');
    return page(band('bar', '데이터 · 백업', '#/more'), h.join(''));
  }

  /* ================================================================ 도움말 */
  function help() {
    var qa = [
      ['"예배 준비 3/5"는 무엇인가요?', '다가오는 콘티마다 곡 정하기, 악보·송폼 점검, 섬기는 사람, 말씀·주제, 팀에 보내기 다섯 가지를 살펴서 안 된 것 중 첫 번째를 "다음"으로 알려 줍니다. 옆 버튼을 누르면 바로 그 일을 할 수 있습니다.'],
      ['팀원마다 따로 문자를 보내려면?', '콘티의 "섬기는 사람" 옆 <b>한 분씩 문자</b>를 누르세요. 이름마다 "보내기"를 누르면 그분 파트(예: 건반으로)와 곡 목록, 콘티 주소가 들어간 문자 창이 열립니다. 팀 화면에서 팀원 연락처를 적어 두어야 목록에 나옵니다.'],
      ['"새 곡" 표시는?', '이 기기에 기록된 지난 예배에서 한 번도 부르지 않은 곡입니다. 한 예배에 새 곡이 두 곡 이상이면 회중이 따라 부르기 어려울 수 있어 알려 드립니다.'],
      ['팀원에게 콘티를 어떻게 보내나요?', '콘티 화면의 "팀에 보내기"를 누르면 주소가 만들어집니다. 카톡에 붙여 보내면, 팀원은 주소를 누르기만 하면 됩니다. 곡의 코드·가사까지 주소 안에 들어 있어 서버가 필요 없습니다. 팀원은 "내 콘티로 저장"을 눌러 자기 휴대폰에 담고, 자기 파트(기타면 카포 폼)로 연주 모드를 엽니다.'],
      ['인도 키를 바꾸면 코드는요?', '곡의 코드는 원곡 키로 저장되어 있고, 콘티에서 고른 인도 키에 맞춰 화면·인쇄·내보내기에서 바뀝니다. 원본은 건드리지 않습니다.'],
      ['카포는 어떻게 정해지나요?', 'G·A·C·D·E(단조는 Am·Em·Dm) 오픈 코드 모양을 기준으로 카포 0~5칸 중 치기 쉬운 것을 고릅니다. 예) Bb → G폼 카포 3. 콘티의 카포 칸에서 직접 바꿀 수 있습니다.'],
      ['가사 화면은 어떻게 띄우나요?', '방송실 PC에서 콘티를 열고 "가사 화면"을 누르면 조종 화면이 뜹니다. "화면 창 열기"로 새 창을 띄워 프로젝터 쪽 모니터로 옮긴 뒤 두 번 눌러 전체 화면으로 만드세요. 조종 화면에서 가사 칸을 누르거나 → ← 키로 넘깁니다. B 키는 검은 화면입니다.'],
      ['발 페달로 넘길 수 있나요?', '네. 블루투스 페이지 넘김 페달은 보통 키보드처럼 동작합니다. 연주 모드에서 PageDown·↓는 아래로, 끝에 닿으면 다음 곡으로, PageUp·↑는 반대로 움직입니다. ← →는 곡을 바로 넘깁니다.'],
      ['메트로놈과 시작음은?', '연주 모드 아래 메트로놈 버튼은 곡 BPM으로 딸깍 소리를 냅니다. "카운트인"은 한 마디만 세고 멈춥니다. 시작음 버튼은 인도 키의 으뜸음과 화음을 들려 줍니다. 처음 한 번은 화면을 눌러야 소리가 납니다(브라우저 정책).'],
      ['곡 추천은 무엇을 보나요?', '콘티의 주제·말씀 낱말과 지금 절기(대림절이면 #대림 #기다림 등)를 곡 태그와 맞춰 보고, 최근 3주 안에 부른 곡은 뒤로, 한두 달 쉰 곡은 앞으로 올립니다.'],
      ['콘티 흐름 점검은 어떻게 보나요?', '콘티 화면 "곡" 아래에 곡마다 키와 빠르기(BPM) 막대가 나옵니다. 곡 사이 숫자(+2, -3)는 키가 몇 반음 움직이는지입니다. 점이 붙은 곳은 키가 내려가거나 멀리 떨어진 키(5도권 3칸 이상), 빠르기가 40 넘게 바뀌는 곳입니다. 곡과 곡 사이 칸에서 "바로 연결·패드·기도·말씀"을 고르고 메모를 적으면 연주 모드·인쇄·단톡방 요약에 함께 나갑니다. 연결 코드는 다음 곡 키의 딸림 7화음(G로 가면 D7)입니다.'],
      ['가사만 크게 보거나 인쇄하려면?', '연주 모드 위쪽 "가사만"을 누르면 코드가 숨고 가사가 커집니다. 곡 화면 미리보기에도 "가사만"이 있습니다. 싱어용 종이는 내보내기 → "가사만 A4"에서 인쇄하세요.'],
      ['자동 스크롤 빠르기는?', '곡 길이와 BPM으로 한 곡이 끝날 때쯤 끝까지 내려가도록 맞춥니다. − + 로 조절하면 그 콘티의 그 곡에 기억됩니다. 악보를 한 번 누르거나 스페이스(페달)를 누르면 잠깐 멈춥니다.'],
      ['숫자·도레미 코드는?', '설정 또는 연주 모드 보기 설정에서 "코드 표기"를 숫자나 도레미로 바꿉니다. 숫자는 키 기준 도수(1 4 5 6m), 도레미는 키의 으뜸음을 도로 읽습니다(G키 D7 → 솔7). 7·maj7·sus 같은 꼬리와 슬래시 베이스(5/7, 솔/시)도 그대로 둡니다.'],
      ['흐름 점검 경고는 꼭 따라야 하나요?', '아닙니다. 키가 내려가거나 크게 뛰는 곳, 같은 키가 세 곡 넘게 이어지는 곳, 지난주에도 부른 곡을 알려 드릴 뿐입니다. 판단은 인도자의 몫입니다.'],
      ['기록은 어디에 저장되나요?', '이 기기의 브라우저 안(IndexedDB)에만 저장됩니다. 휴대폰을 바꾸기 전에 데이터 · 백업에서 백업 파일을 받아 두세요.'],
      ['홈 화면에 설치하려면?', '안드로이드 크롬: 메뉴 → 홈 화면에 추가(또는 설치). 아이폰 사파리: 공유 버튼 → 홈 화면에 추가. 설치하면 예배당 와이파이 없이도 열립니다.']
    ];
    return page(band('bar', '도움말', '#/more'), '<div class="panel faq">' + qa.map(function (x) { return '<details><summary>' + esc(x[0]) + I('down', 'sm') + '</summary><p>' + esc(x[1]) + '</p></details>'; }).join('') + '</div>');
  }

  /* ================================================================ 받은 콘티 */
  function receive(st) {
    var db = A().db, h = [];
    if (!st || st.loading) return page(band('bar', '받은 콘티', '#/'), '<div class="calm">' + I('inbox', 'lg') + '<p>콘티를 여는 중…</p></div>');
    if (st.error) return page(band('bar', '받은 콘티', '#/'), empty('alert', '콘티를 열 수 없습니다', esc(st.error), '<button class="btn" data-act="open-link" type="button">' + I('link') + '주소 다시 붙여 넣기</button>'));
    var pkg = st.pkg, pv = PC.Share.preview(db, pkg), set = PC.normalizeSet(pkg.set);
    h.push('<section class="panel recv"><p class="recv-from">' + I('inbox', 'sm') + esc((pkg.from || '누군가') + '님이 보낸 콘티') + (pkg.team ? ' · ' + esc(pkg.team) : '') + '</p>' +
      '<h2>' + esc(set.name) + '</h2><p class="meta">' + esc(PC.fmtDate(set.date) + (set.leader ? ' · 인도 ' + set.leader : '') + (set.scripture ? ' · ' + set.scripture : '')) + '</p>' +
      '<ol class="recv-songs">' + set.items.map(function (it) {
        var s = pkg.songs.filter(function (x) { return x.id === it.songId; })[0] || { title: '(곡 정보 없음)' };
        var e = pv.map[it.songId], label = !e ? '' : e.action === 'add' ? '<span class="tag new">새 곡</span>' : e.action === 'update' ? '<span class="tag due">새 버전</span>' : '<span class="tag ok">이미 있음</span>';
        return '<li><b>' + esc(s.title) + '</b> ' + keyChip(it.key || s.originalKey || '') + ' ' + label + (it.note ? '<small>↳ ' + esc(it.note) + '</small>' : '') + '</li>';
      }).join('') + '</ol>' +
      (pv.existingSet ? '<p class="hint">이미 받은 콘티입니다. 저장하면 새로 받은 내용으로 바뀝니다.</p>' : '') +
      '<p class="hint">곡 ' + pv.added + '개는 내 곡 목록에 새로 들어가고' + (pv.updated ? ', ' + pv.updated + '개는 보낸 사람의 새 버전으로 바뀝니다' : '') + '. 내 기기에만 저장됩니다.</p>' +
      '<div class="sheet-actions"><button class="btn primary block" data-act="recv-save" data-v="play" type="button">' + I('play') + '저장하고 연주 모드로</button>' +
      '<button class="btn block" data-act="recv-save" type="button">' + I('download') + '내 콘티로 저장</button></div></section>');
    return page(band('bar', '받은 콘티', '#/'), h.join(''));
  }

  PC.Views = {
    band: band, field: field, seg: seg, empty: empty, keyOptions: keyOptions, picker: picker, exportText: exportText, EXPORTS: EXPORTS, rangeOf: rangeOf,
    home: home, sets: sets, setEditor: setEditor, songs: songs, songEditor: songEditor, team: team, more: more,
    exportView: exportView, usage: usageView, songPreviewSheet: songPreviewSheet, settings: settings, data: data, help: help, receive: receive, datalists: datalists, av: av
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
   설교 워크벤치 2.3 — views (화면 HTML 문자열)
   모든 사용자 입력은 esc()를 거칩니다.
   data-act = 클릭 동작, data-act-change = 값 바뀜 동작, data-bind = 입력 즉시 저장
   ========================================================================= */
(function (root) {
  'use strict';
  var SB = root.SB, esc = SB.esc, I = SB.icon, R = SB.Reports, B = SB.Bible;
  var A = function () { return SB.App; };

  /* ================================================================ 작은 조각 */
  function sectionHead(title, aside) { return '<div class="sec-head"><h2>' + title + '</h2>' + (aside || '') + '</div>'; }
  function empty(icon, title, text, btn) { return '<div class="empty">' + I(icon, 'lg') + '<b>' + title + '</b><p>' + text + '</p>' + (btn || '') + '</div>'; }
  function field(label, html, cls) { return '<label class="field' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span>' + html + '</label>'; }
  function attrs(bind, id, sub) { return ' data-bind="' + bind + '" data-id="' + esc(id) + '"' + (sub != null ? ' data-sub="' + esc(sub) + '"' : ''); }
  function input(bind, id, val, ph, sub, extra, type) {
    return '<input class="input" type="' + (type || 'text') + '"' + attrs(bind, id, sub) + ' value="' + esc(val) + '" placeholder="' + esc(ph || '') + '"' + (extra || '') + '>';
  }
  function textarea(bind, id, val, ph, rows, sub, cls) {
    return '<textarea class="textarea' + (cls ? ' ' + cls : '') + '" rows="' + (rows || 3) + '"' + attrs(bind, id, sub) + ' placeholder="' + esc(ph || '') + '">' + esc(val) + '</textarea>';
  }
  function seg(act, cur, opts, extra) {
    return '<div class="seg" role="group">' + opts.map(function (o) {
      return '<button type="button" data-act="' + act + '" data-v="' + esc(o.v) + '"' + (extra || '') + ' aria-pressed="' + (String(o.v) === String(cur)) + '">' + esc(o.label) + '</button>';
    }).join('') + '</div>';
  }
  function toggle(act, on, title, sub) {
    return '<label class="toggle-row"><span><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><span class="switch"><input type="checkbox" data-act-change="' + act + '"' + (on ? ' checked' : '') + '><span></span></span></label>';
  }
  function dateBlock(iso) {
    var d = SB.parseISO(iso);
    return '<span class="date-block"><b>' + d.getDate() + '</b><small>' + (d.getMonth() + 1) + '월 ' + SB.WD[d.getDay()] + '</small></span>';
  }
  function statusTag(p) {
    var cls = { idea: 'rest', study: 'new', draft: 'due', ready: 'ok', preached: '' }[p.status];
    return '<span class="tag ' + cls + '">' + esc(SB.statusLabel(p.status)) + '</span>';
  }
  function stepDots(p) {
    var idx = SB.STATUS.map(function (s) { return s.v; }).indexOf(p.status);
    return '<span class="steps" aria-label="진행: ' + esc(SB.statusLabel(p.status)) + '">' + SB.STATUS.map(function (s, i) { return '<i class="' + (i <= idx ? 'on' : '') + '"></i>'; }).join('') + '</span>';
  }
  function cpm() { return A().db.settings.cpm; }
  function seasonLabel(iso) { try { return root.Liturgy.seasonOf(SB.parseISO(iso), A().db.settings.seasonMode === 'general' ? 'general' : 'creation').label; } catch (e) { return ''; } }
  function dirAttr(s) { return SB.isHebrew(s) ? ' dir="rtl" lang="he"' : SB.isGreek(s) ? ' lang="grc"' : ''; }

  /* ================================================================ 머리띠 */
  function band(kind, title, back, aside) {
    var app = A(), s = app.season, db = app.db;
    if (kind === 'home') {
      var next = SB.nextSermon(db);
      var ribbon = s.ribbon.map(function (r) {
        return '<i style="left:' + (r.from * 100).toFixed(2) + '%;width:' + ((r.to - r.from) * 100).toFixed(2) + '%;background:' + r.tint + '" title="' + esc(r.name) + '"></i>';
      }).join('') + '<b style="left:' + (s.marker * 100).toFixed(2) + '%"></b>';
      var labels = ['대림', '성탄', '사순', '부활', s.ribbon.some(function (r) { return r.key === 'creation'; }) ? '창조절' : '성령강림 후'];
      return '<header class="band home-band">' +
        '<div class="band-top"><span class="who">' + esc(db.settings.church || db.settings.preacher || '말씀 준비') + '</span><span class="app-name">설교 워크벤치</span></div>' +
        '<h1>' + esc(app.seasonFixed ? '설교 워크벤치' : s.label) + '</h1>' +
        '<p class="sub">' + esc(SB.fmtMD(SB.todayISO())) + (app.seasonFixed ? '' : ' · ' + esc(s.countdown)) + '</p>' +
        (app.seasonFixed ? '' : '<div class="ribbon" role="img" aria-label="교회력 한 해 중 오늘의 위치: ' + esc(s.label) + '">' + ribbon + '</div><div class="ribbon-labels" aria-hidden="true">' + labels.map(function (l) { return '<span>' + l + '</span>'; }).join('') + '</div>') +
        (next ? '' : '<button class="band-btn" data-act="new" type="button">' + I('plus') + '다음 설교 준비하기</button>') +
        '</header>';
    }
    return '<header class="band bar-band">' +
      (back ? '<a class="icon-btn" href="' + back + '" aria-label="뒤로">' + I('left') + '</a>' : '') +
      '<h1>' + title + '</h1>' + (aside != null ? aside : '<span class="season-chip">' + esc(app.seasonFixed ? '' : s.label) + '</span>') + '</header>';
  }
  function page(head, body, cls) { return head + '<main class="view' + (cls ? ' ' + cls : '') + '">' + body + '</main>'; }

  /* ================================================================ 처음 화면 */
  function onboarding() {
    return '<div class="onboard">' +
      '<div class="ob-mark">' + I('book', 'lg') + '</div>' +
      '<h2>설교 워크벤치에 오신 것을 환영합니다</h2>' +
      '<p>본문 연구부터 원어·전승, 원고와 예상 시간, 강단 모드까지 한 곳에서 준비합니다. 모든 기록은 이 기기 안에만 저장되고, 인터넷이 없어도 열립니다.</p>' +
      '<form class="panel ob-form" data-form="onboard">' +
      field('설교자 이름', '<input class="input" name="preacher" placeholder="예: 홍길동 목사" autocomplete="name">') +
      field('교회·공동체 이름 <em>(선택)</em>', '<input class="input" name="church" placeholder="예: 은혜교회" autocomplete="organization">') +
      field('보통 설교 시간', '<select class="select" name="target">' + [15, 20, 25, 30, 35, 40].map(function (m) { return '<option value="' + m + '"' + (m === 25 ? ' selected' : '') + '>' + m + '분</option>'; }).join('') + '</select>') +
      '<button class="btn primary block" type="submit">시작하기</button></form>' +
      '<div class="ob-alt"><button class="btn ghost" type="button" data-act="load-sample">' + I('eye') + '예시 설교로 둘러보기</button>' +
      '<button class="btn ghost" type="button" data-act="pick-restore">' + I('upload') + '백업 파일 불러오기</button></div>' +
      '</div>';
  }

  /* ================================================================ 홈 */
  function sermonItem(p, opts) {
    opts = opts || {};
    var st = SB.sermonStats(p, cpm());
    return '<li><a class="item sermon-item" href="#/s/' + esc(p.id) + '">' + dateBlock(p.date) +
      '<span class="main"><span class="title">' + esc(p.title || '제목 없는 설교') + '</span>' +
      '<span class="meta">' + esc([p.scripture, p.worshipTypes.join('·'), p.series].filter(Boolean).join(' · ')) + '</span>' +
      (opts.step ? '<span class="meta next-step">' + I('right') + esc(SB.nextStep(p, cpm())) + '</span>' : '') + '</span>' +
      '<span class="end">' + statusTag(p) + (st.total.seconds >= 60 ? '<small class="mins">' + Math.round(st.total.seconds / 60) + '분</small>' : '') + '</span></a></li>';
  }
  function nextStepBtn(p) {
    var n = SB.nextStepInfo(p, cpm());
    var attr = n.step === 'pulpit' ? ' data-act="pulpit" data-id="' + esc(p.id) + '"' : ' data-act="open-step" data-id="' + esc(p.id) + '" data-v="' + n.step + '"';
    return '<button class="nc-step" type="button"' + attr + '>' + I('spark') + '<span>' + esc(n.text) + '</span>' + I('right', 'sm') + '</button>';
  }
  /* 2.1 원고 다듬기 */
  function reviewHtml(p) {
    var r = SB.reviewManuscript(A().db, p);
    if (r.total < 80) return '<p class="hint">원고가 조금 쌓이면 긴 문장, 자주 쓴 말, 대지 균형, 전에 쓴 예화와 겹치는지 살펴 드립니다.</p>';
    var head = '<div class="rv-head"><b>원고 다듬기</b><span class="count">문장 ' + r.sentences + '개 · 평균 ' + r.avgLen + '자</span></div>';
    if (!r.items.length) return head + '<p class="rv-ok">' + I('check', 'sm') + '긴 문장이나 입버릇, 겹치는 예화가 보이지 않습니다.</p>';
    return head + '<ul class="rv-list">' + r.items.map(function (it) {
      var more = '';
      if (it.list) more = '<ul class="rv-sub">' + it.list.map(function (x) { return '<li><span class="tag">' + esc(x.label) + '</span>' + esc(x.snippet) + ' <small>' + x.len + '자</small></li>'; }).join('') + '</ul>';
      if (it.projectId) more = '<a class="link" href="#/s/' + esc(it.projectId) + '">그 설교 열기</a>';
      return '<li class="' + it.level + '">' + I(it.level === 'warn' ? 'alert' : 'note', 'sm') + '<div><p>' + esc(it.text) + '</p>' + more + '</div></li>';
    }).join('') + '</ul>';
  }

  function home() {
    var app = A(), db = app.db;
    var box = typeof Family !== 'undefined' && Family.peek('sermon');
    var boxNote = box && box.items && box.items.length ? '<button class="notice" type="button" data-act="take-plans">' + I('inbox') + '<span><b>절기 설교 플래너에서 ' + box.items.length + '편이 왔습니다.</b> 눌러서 설교 준비 칸으로 받습니다.</span>' + I('right') + '</button>' : '';
    if (!db.settings.onboarded) return page(band('bar', '설교 워크벤치', '', ''), boxNote + onboarding());
    var up = SB.upcoming(db), next = up[0], out = [];
    if (next) {
      var st = SB.sermonStats(next, cpm());
      var pct = st.target ? Math.min(100, Math.round(st.ratio * 100)) : 0;
      out.push('<section class="panel next-card">' +
        '<div class="nc-top"><span class="tag season">' + esc(SB.dday(next.date)) + '</span><span class="nc-date">' + esc(SB.fmtDate(next.date)) + ' · ' + esc(next.worshipTypes.join('·')) + '</span></div>' +
        '<h2 class="nc-title">' + esc(next.title || '제목 없는 설교') + '</h2>' +
        '<p class="nc-ref">' + esc(next.scripture || '본문을 아직 정하지 않았습니다') + (next.series ? ' · ' + esc(next.series) : '') + '</p>' +
        (next.bigIdea ? '<p class="nc-idea">' + esc(next.bigIdea) + '</p>' : '') +
        '<div class="nc-progress"><div class="meter" role="img" aria-label="목표 시간 대비 원고 ' + pct + '%"><i style="width:' + pct + '%"></i></div>' +
        '<span>' + esc(st.totalText) + (st.target ? ' / ' + next.targetMinutes + '분' : '') + '</span></div>' +
        nextStepBtn(next) + seedHint(next, 'nc-seed') +
        '<div class="nc-actions"><a class="btn primary" href="#/s/' + esc(next.id) + '">' + I('pen') + '이어서 준비</a>' +
        '<button class="btn" type="button" data-act="pulpit" data-id="' + esc(next.id) + '">' + I('play') + '강단 모드</button></div>' +
        '</section>');
    } else {
      if (!db.projects.length) out.push(empty('book', '아직 설교가 없습니다', '위의 "다음 설교 준비하기"로 본문부터 정하거나, 예시 설교로 둘러보세요.', '<button class="btn" type="button" data-act="load-sample">' + I('eye') + '예시 설교 넣기</button>'));
    }
    out.push(seedBar());
    var due = SB.reflectionDue(db);
    if (due) out.push('<button class="notice reflect" type="button" data-act="open-step" data-id="' + esc(due.id) + '" data-v="share">' + I('pen') + '<span><b>' + esc(SB.fmtMD(due.date)) + ' 설교를 돌아보세요.</b> "' + esc(due.title || due.scripture) + '" 실제 걸린 시간과 한 줄 돌아보기를 남기면 다음 설교 준비에 도움이 됩니다.</span>' + I('right') + '</button>');
    var recv = db.projects.filter(function (p) { return p.received && SB.daysAgo(p.received.at.slice(0, 10)) <= 7; });
    if (recv.length) out.push('<a class="notice" href="#/sermons">' + I('inbox') + '<span>받은 설교 ' + recv.length + '편이 있습니다 · ' + esc(recv[0].received.from || '보낸 사람') + '</span>' + I('right') + '</a>');
    if (boxNote) out.push(boxNote);
    out.push((typeof Family !== 'undefined' ? Family.tipHtml('sermon', I) : ''));
    var lb = db.settings.lastBackupAt;
    if (db.projects.length >= 3 && (!lb || SB.daysAgo(lb.slice(0, 10)) > 14)) out.push('<button class="notice warn" type="button" data-act="backup">' + I('alert') + '<span>' + (lb ? '마지막 백업이 ' + SB.relDay(lb.slice(0, 10)) + '입니다' : '아직 백업한 적이 없습니다') + '. 지금 백업 파일을 받아 두세요.</span>' + I('download') + '</button>');
    if (app.installPrompt && !app.ui.installDismissed) out.push('<button class="notice" type="button" data-act="install">' + I('install') + '<span>홈 화면에 설치하면 앱처럼 바로 열립니다</span>' + I('right') + '</button>');
    var rest = up.slice(1, 6);
    if (next) out.push(sectionHead('다가오는 설교', '<button class="link" type="button" data-act="new">+ 새 설교</button>'));
    if (next) out.push(rest.length ? '<ul class="list panel">' + rest.map(function (p) { return sermonItem(p, { step: true }); }).join('') + '</ul>' : '<p class="hint pad">' + (next ? '그다음 설교는 아직 없습니다. <a class="link" href="#/plan">계획</a>에서 몇 주 앞을 잡아 두면 편합니다.' : '') + '</p>');
    var past = SB.past(db).slice(0, 3);
    if (past.length) {
      out.push(sectionHead('지난 설교', '<a class="link" href="#/sermons">모두 보기</a>'));
      out.push('<ul class="list panel">' + past.map(function (p) { return sermonItem(p); }).join('') + '</ul>');
    }
    out.push('<p class="saved-note">' + I('lock') + ' 모든 기록은 ' + esc(app.storeLabel()) + '에만 저장됩니다</p>');
    return band('home') + '<main class="view">' + out.join('') + '</main>';
  }

  /* ================================================================ 설교 목록 */
  function sermons() {
    var app = A(), db = app.db, u = app.ui.list;
    var list = SB.filterProjects(db.projects, { q: u.q, type: u.type, status: u.status, series: u.series });
    var t = SB.todayISO();
    var upc = list.filter(function (p) { return p.date >= t && p.status !== 'preached'; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
    var pst = list.filter(function (p) { return upc.indexOf(p) < 0; }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    var series = SB.allSeries(db);
    var head = '<div class="toolbar"><label class="search">' + I('search') + '<input class="input" id="list-q" type="search" value="' + esc(u.q) + '" placeholder="제목·본문·원어·원고 검색" aria-label="설교 검색"></label></div>' +
      '<div class="filters"><select class="select" data-act-change="list-type" aria-label="예배 종류"><option value="">모든 예배</option>' + SB.allTypes(db).map(function (x) { return '<option' + (x === u.type ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' +
      (series.length ? '<select class="select" data-act-change="list-series" aria-label="시리즈"><option value="">모든 시리즈</option>' + series.map(function (x) { return '<option' + (x === u.series ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '') + '</div>' +
      '<div class="chips status-chips">' + [{ v: '', label: '전체' }].concat(SB.STATUS).map(function (s) { return '<button type="button" class="chip" data-act="list-status" data-v="' + s.v + '" aria-pressed="' + (u.status === s.v) + '">' + esc(s.label) + '</button>'; }).join('') + '</div>';
    var body;
    if (!db.projects.length) body = empty('book', '아직 설교가 없습니다', '새 설교를 만들거나 예시 설교로 둘러보세요.', '<button class="btn primary" type="button" data-act="new">' + I('plus') + '새 설교</button>');
    else if (!list.length) body = empty('search', '찾는 설교가 없습니다', '검색어나 거르기를 바꿔 보세요.', '<button class="btn" type="button" data-act="list-clear">거르기 지우기</button>');
    else {
      body = (upc.length ? sectionHead('준비 중', '<span class="count">' + upc.length + '편</span>') + '<ul class="list panel">' + upc.map(function (p) { return sermonItem(p, { step: true }); }).join('') + '</ul>' : '');
      var month = '';
      if (pst.length) {
        body += sectionHead('지난 설교', '<span class="count">' + pst.length + '편</span>');
        var chunks = [], cur = null;
        pst.forEach(function (p) {
          var m = p.date.slice(0, 7);
          if (m !== month) { month = m; cur = { m: m, items: [] }; chunks.push(cur); }
          cur.items.push(p);
        });
        body += chunks.map(function (c) { return '<p class="month">' + c.m.slice(0, 4) + '년 ' + Number(c.m.slice(5)) + '월</p><ul class="list panel">' + c.items.map(function (p) { return sermonItem(p); }).join('') + '</ul>'; }).join('');
      }
    }
    return page(band('bar', '설교', '', '<button class="icon-btn" type="button" data-act="new" aria-label="새 설교">' + I('plus') + '</button>'), head + body);
  }

  /* ================================================================ 설교 편집 */
  var STEPS = [
    { v: 'info', label: '개요' }, { v: 'text', label: '본문' }, { v: 'words', label: '원어' },
    { v: 'trad', label: '전승' }, { v: 'write', label: '원고' }, { v: 'share', label: '나눔' }
  ];
  function editor(p) {
    var app = A(), step = app.ui.step || 'info';
    var tabs = '<nav class="steptabs" aria-label="준비 단계">' + STEPS.map(function (s, i) {
      return '<button type="button" data-act="step" data-v="' + s.v + '" aria-pressed="' + (s.v === step) + '"><b>' + (i + 1) + '</b>' + s.label + '</button>';
    }).join('') + '</nav>';
    var body = ({ info: stepInfo, text: stepText, words: stepWords, trad: stepTrad, write: stepWrite, share: stepShare })[step](p);
    var aside = app.wide && (step === 'write' || step === 'share' || step === 'words' || step === 'trad') ? '<aside class="ed-aside">' + passageAside(p) + '</aside>' : '';
    var nav = '<div class="step-nav">' + (step !== 'info' ? '<button class="btn ghost" type="button" data-act="step-move" data-v="-1">' + I('left') + STEPS[stepIndex(step) - 1].label + '</button>' : '<span></span>') +
      (step !== 'share' ? '<button class="btn ghost" type="button" data-act="step-move" data-v="1">' + STEPS[stepIndex(step) + 1].label + I('right') + '</button>' : '') + '</div>';
    var actions = '<button class="icon-btn" type="button" data-act="seed-pick" data-id="' + esc(p.id) + '" aria-label="씨앗 꺼내 쓰기" title="씨앗 꺼내 쓰기">' + I('spark') + '</button>' +
      '<button class="icon-btn" type="button" data-act="pulpit" data-id="' + esc(p.id) + '" aria-label="강단 모드" title="강단 모드">' + I('play') + '</button>' +
      '<a class="icon-btn" href="#/export/' + esc(p.id) + '" aria-label="내보내기" title="내보내기">' + I('share') + '</a>';
    return band('bar', esc(p.title || '제목 없는 설교'), '#/sermons', '<span class="bar-actions">' + actions + '</span>') +
      '<div class="steptabs-wrap">' + tabs + '</div>' +
      '<main class="view ed-view' + (aside ? ' has-aside' : '') + '"><div class="ed-main">' + body + nav + '</div>' + aside + '</main>';
  }
  function stepIndex(v) { for (var i = 0; i < STEPS.length; i++) if (STEPS[i].v === v) return i; return 0; }
  function passageAside(p) {
    var ps = p.passage;
    return '<div class="panel aside-card"><p class="label">' + esc(p.scripture || '본문') + (ps.translation ? ' · ' + esc(ps.translation) : '') + '</p>' +
      (p.bigIdea ? '<p class="aside-idea">' + esc(p.bigIdea) + '</p>' : '') +
      (ps.text ? '<div class="verses sm">' + versesHtml(p) + '</div>' : '<p class="hint">본문 단계에서 성경 본문을 붙여 넣으면 여기에 함께 보입니다.</p>') + '</div>';
  }
  function versesHtml(p) {
    var byVerse = {};
    p.words.forEach(function (w) { if (w.verse) (byVerse[w.verse] = byVerse[w.verse] || []).push(w); });
    return SB.parseVerses(p.passage.text).map(function (v) {
      var ws = v.num != null && byVerse[String(v.num)] ? byVerse[String(v.num)] : [];
      return '<p>' + (v.num != null ? '<sup class="vn">' + v.num + '</sup>' : '') + esc(v.text) +
        ws.map(function (w) { return ' <span class="wbadge"' + dirAttr(w.original) + ' title="' + esc(w.meaning) + '">' + esc(w.original || w.translit) + '</span>'; }).join('') + '</p>';
    }).join('');
  }

  function stepInfo(p) {
    var db = A().db, r = B.parseRef(p.scripture), same = SB.sameText(db, p);
    var refNote = p.scripture ? (r ? '<span class="ref-ok">' + I('check') + esc(B.formatRef(r)) + (r.book.nt ? ' · 신약' : ' · 구약') + '</span>' : '<span class="ref-warn">' + I('alert') + '성경 이름을 알아보지 못했습니다 (예: 창 22:1-14)</span>') : '';
    var types = SB.allTypes(db);
    return '<section class="panel form-panel">' +
      field('설교 제목', input('p.title', p.id, p.title, '예: 모리아로 가는 길', null, ' autocomplete="off"')) +
      field('본문', input('p.scripture', p.id, p.scripture, '예: 창 22:1-14 · 시편 23편 · 요 3:16', null, ' autocomplete="off" list="dl-books"') + '<span class="ref-line" id="ref-line">' + refNote + '</span>') +
      (same.length ? '<div class="notice same-text">' + I('clock') + '<span>이 본문으로 ' + same.slice(0, 3).map(function (x) { return '<a href="#/s/' + esc(x.id) + '">' + esc(SB.fmtShort(x.date) + ' ' + (x.title || '')) + '</a>'; }).join(', ') + '에 설교했습니다.</span></div>' : '') +
      seedHint(p, 'notice seed-note') +
      '<div class="row2">' + field('설교일', input('p.date', p.id, p.date, '', null, '', 'date')) +
      field('목표 시간', '<select class="select"' + attrs('p.targetMinutes', p.id) + '>' + [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60].map(function (m) { return '<option value="' + m + '"' + (m === p.targetMinutes ? ' selected' : '') + '>' + m + '분</option>'; }).join('') + '</select>') + '</div>' +
      '<p class="hint season-line">' + I('sun') + esc(SB.fmtDate(p.date)) + ' · 교회력 ' + esc(seasonLabel(p.date)) + '</p>' +
      '<div class="field"><span>예배 <em>(여럿 고를 수 있음)</em></span><div class="chips">' + types.map(function (t) {
        return '<label class="chip"><input type="checkbox" data-act-change="p-type" data-id="' + esc(p.id) + '" value="' + esc(t) + '"' + (p.worshipTypes.indexOf(t) >= 0 ? ' checked' : '') + '>' + esc(t) + '</label>';
      }).join('') + '<button class="chip add-chip" type="button" data-act="add-type" data-id="' + esc(p.id) + '">+ 직접</button></div></div>' +
      field('한 문장 요지 <em>(이 설교가 꼭 남길 한 문장)</em>', textarea('p.bigIdea', p.id, p.bigIdea, '예: 하나님은 내려놓는 자리에서 먼저 준비하신 것을 보게 하신다.', 2)) +
      '<div class="row2">' + field('시리즈', input('p.series', p.id, p.series, '예: 창세기 강해', null, ' list="dl-series" autocomplete="off"')) +
      field('설교자', input('p.preacher', p.id, p.preacher, '', null, ' autocomplete="off"')) + '</div>' +
      field('태그 <em>(쉼표로 구분)</em>', input('p.tags', p.id, p.tags.join(', '), '예: 믿음, 시험')) +
      '<div class="field"><span>준비 단계</span>' + seg('status', p.status, SB.STATUS, ' data-id="' + esc(p.id) + '"') + '</div>' +
      '</section>' +
      (p.received ? '<p class="hint">' + I('inbox') + ' ' + esc(p.received.from || '다른 사람') + '에게서 받은 설교 · ' + esc(SB.fmtShort(p.received.at.slice(0, 10))) + '</p>' : '') +
      '<div class="ed-tools"><button class="btn" type="button" data-act="dup" data-id="' + esc(p.id) + '">' + I('copy') + '복제</button>' +
      '<button class="btn danger" type="button" data-act="del" data-id="' + esc(p.id) + '">' + I('trash') + '삭제</button></div>' + datalists();
  }
  function datalists() {
    return '<datalist id="dl-books">' + B.BOOKS.map(function (b) { return '<option value="' + b.name + ' ">'; }).join('') + '</datalist>' +
      '<datalist id="dl-series">' + SB.allSeries(A().db).map(function (s) { return '<option value="' + esc(s) + '">'; }).join('') + '</datalist>' +
      '<datalist id="dl-trans">' + ['개역한글', '개역개정', '새번역', '공동번역', '쉬운성경', '현대인의성경', '사역(직접 옮김)', 'BHS', 'NA28', 'LXX', 'ESV', 'NIV'].map(function (s) { return '<option value="' + s + '">'; }).join('') + '</datalist>';
  }

  function stepText(p) {
    var ps = p.passage, editing = !ps.text || A().ui.editText === p.id;
    var qs = ps.questions.map(function (q, i) {
      return '<li class="q-item' + (q.done ? ' done' : '') + '"><label class="q-check"><input type="checkbox" data-act-change="q-done" data-id="' + esc(p.id) + '" data-sub="' + esc(q.id) + '"' + (q.done ? ' checked' : '') + ' aria-label="질문 ' + (i + 1) + ' 끝냄"></label>' +
        '<div class="grow">' + textarea('q.q', p.id, q.q, '질문', 1, q.id, 'q-q') + textarea('q.answer', p.id, q.answer, '찾은 답·메모', 1, q.id, 'q-a') + '</div>' +
        '<button class="icon-btn" type="button" data-act="q-del" data-id="' + esc(p.id) + '" data-sub="' + esc(q.id) + '" aria-label="질문 삭제">' + I('x') + '</button></li>';
    }).join('');
    var doneN = ps.questions.filter(function (q) { return q.done; }).length;
    return '<section class="panel form-panel">' +
      '<div class="row2">' + field('본문', '<input class="input" value="' + esc(p.scripture) + '" readonly tabindex="-1" aria-readonly="true">') + field('역본', input('ps.translation', p.id, ps.translation, '예: 개역한글', null, ' list="dl-trans"')) + '</div>' +
      (editing ? field('성경 본문 <em>(절 번호와 함께 붙여 넣기: "1 … 2 …")</em>', textarea('ps.text', p.id, ps.text, '1 태초에 …\n2 …', 6, null, 'passage-input')) :
        '<div class="field"><span>성경 본문</span><div class="verses" id="verse-preview">' + versesHtml(p) + '</div></div>') +
      '<div class="text-tools">' + (ps.text ? '<button class="btn" type="button" data-act="edit-text">' + I(editing ? 'check' : 'edit') + (editing ? '다 붙여 넣었어요' : '본문 고치기') + '</button>' : '') + '</div>' +
      '<p class="hint">' + I('lock') + ' 개역개정·새번역 등은 저작권이 있는 번역입니다. 내 설교 준비용으로만 쓰고, 공유할 때는 역본을 꼭 적어 주세요.</p>' +
      (editing ? '<div class="verses" id="verse-preview">' + (ps.text ? versesHtml(p) : '<p class="hint">본문을 붙여 넣으면 절별로 나뉘어 보입니다. 원어 카드에 절을 적으면 여기에 배지로 표시됩니다.</p>') + '</div>' : '') +
      '</section>' +
      sectionHead('본문 구조', '<span class="count">들여쓰기로 교차대구도 그릴 수 있어요</span>') +
      '<section class="panel form-panel">' + textarea('ps.structure', p.id, ps.structure, "A  …(1-2절)\n  B  …\nA' …", 5, null, 'mono') + '</section>' +
      sectionHead('주해 질문', '<span class="count">' + doneN + ' / ' + ps.questions.length + '</span>') +
      '<section class="panel"><ul class="list q-list">' + qs + '</ul><div class="pad"><button class="btn block" type="button" data-act="q-add" data-id="' + esc(p.id) + '">' + I('plus') + '질문 더하기</button></div></section>' + datalists();
  }

  function stepWords(p) {
    var cards = p.words.map(function (w, i) {
      return '<article class="panel wcard">' +
        '<div class="wc-head"><input class="input orig"' + attrs('w.original', p.id, w.id) + dirAttr(w.original) + ' value="' + esc(w.original) + '" placeholder="원어 (חֶסֶד · ἀγάπη)" aria-label="원어">' +
        '<span class="wc-tools">' + (i > 0 ? '<button class="icon-btn" type="button" data-act="move" data-v="-1" data-kind="words" data-id="' + esc(p.id) + '" data-sub="' + esc(w.id) + '" aria-label="위로">' + I('up') + '</button>' : '') +
        '<button class="icon-btn" type="button" data-act="item-del" data-kind="words" data-id="' + esc(p.id) + '" data-sub="' + esc(w.id) + '" aria-label="원어 카드 삭제">' + I('trash') + '</button></span></div>' +
        '<div class="wc-grid">' + field('음역', input('w.translit', p.id, w.translit, 'chesed', w.id)) + field("Strong's", input('w.strong', p.id, w.strong, 'H2617', w.id)) + field('절', input('w.verse', p.id, w.verse, '9', w.id, ' inputmode="numeric"')) + '</div>' +
        field('문법·품사', input('w.grammar', p.id, w.grammar, '예: 동사 칼 완료 3인칭 남성 단수', w.id)) +
        field('사전 의미', input('w.meaning', p.id, w.meaning, '', w.id)) +
        field('본문에서의 의미 · 메모', textarea('w.note', p.id, w.note, '', 2, w.id)) + '</article>';
    }).join('');
    var pal = function (lang, title) {
      return '<p class="label">' + title + '</p><div class="chips palette">' + SB.WORD_PALETTE.filter(function (w) { return w.lang === lang; }).map(function (w) {
        var used = p.words.some(function (x) { return x.original === w.original; });
        return '<button type="button" class="chip pal' + (used ? ' used' : '') + '" data-act="pal" data-id="' + esc(p.id) + '" data-v="' + esc(w.original) + '" title="' + esc(w.meaning + ' · ' + w.strong) + '"><span' + dirAttr(w.original) + '>' + esc(w.original) + '</span><small>' + esc(w.meaning.split(',')[0]) + '</small></button>';
      }).join('') + '</div>';
    };
    return sectionHead('원어 카드', '<span class="count">' + p.words.length + '개</span>') +
      (cards || '<div class="panel calm">' + I('quote', 'lg') + '<p>본문의 핵심 낱말을 카드로 정리합니다. 아래 자주 쓰는 낱말을 누르거나 직접 더하세요.</p></div>') +
      '<button class="btn block" type="button" data-act="word-add" data-id="' + esc(p.id) + '">' + I('plus') + '원어 카드 직접 더하기</button>' +
      sectionHead('자주 쓰는 낱말', '<span class="count">누르면 카드가 생깁니다</span>') +
      '<section class="panel pad">' + pal('he', '히브리어') + pal('grc', '헬라어') + '</section>';
  }

  function stepTrad(p) {
    var trads = p.haggadah.map(function (h) {
      return '<article class="panel wcard">' +
        '<div class="wc-head"><select class="select"' + attrs('h.type', p.id, h.id) + ' aria-label="전승 종류">' + SB.TRADITION_TYPES.concat(SB.TRADITION_TYPES.indexOf(h.type) < 0 ? [h.type] : []).map(function (t) { return '<option' + (t === h.type ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>' +
        '<button class="icon-btn" type="button" data-act="item-del" data-kind="haggadah" data-id="' + esc(p.id) + '" data-sub="' + esc(h.id) + '" aria-label="전승 삭제">' + I('trash') + '</button></div>' +
        field('출처', input('h.source', p.id, h.source, '예: 창세기 랍바 56장', h.id)) +
        field('전승 내용 요약', textarea('h.content', p.id, h.content, '', 2, h.id)) +
        field('본문과 견주어 · 신학적 통찰', textarea('h.insight', p.id, h.insight, '', 2, h.id)) + '</article>';
    }).join('');
    var refs = p.crossRefs.map(function (r) {
      var pr = B.parseRef(r.ref);
      return '<li class="xref"><div class="grow">' + input('r.ref', p.id, r.ref, '예: 히 11:17-19', r.id, ' list="dl-books" aria-label="교차 구절"') +
        '<small class="' + (pr || !r.ref ? 'ref-ok' : 'ref-warn') + '">' + (pr ? esc(B.formatRef(pr)) : r.ref ? '성경 이름을 확인하세요' : '') + '</small>' +
        input('r.note', p.id, r.note, '연결 메모', r.id) + '</div>' +
        '<button class="icon-btn" type="button" data-act="item-del" data-kind="crossRefs" data-id="' + esc(p.id) + '" data-sub="' + esc(r.id) + '" aria-label="교차 구절 삭제">' + I('x') + '</button></li>';
    }).join('');
    return sectionHead('전승 비교', '<span class="count">미드라시 · 타르굼 · 교부 · 주석</span>') +
      (trads || '<div class="panel calm">' + I('book', 'lg') + '<p>유대 전승, 70인역, 교부와 종교개혁자, 현대 주석이 이 본문을 어떻게 읽었는지 적고 본문과 견주어 봅니다.</p></div>') +
      '<button class="btn block" type="button" data-act="trad-add" data-id="' + esc(p.id) + '">' + I('plus') + '전승 더하기</button>' +
      sectionHead('교차 구절', '<button class="link" type="button" data-act="find-refs" data-id="' + esc(p.id) + '">원고에서 찾기</button>') +
      '<section class="panel"><ul class="list xref-list">' + refs + '</ul><div class="pad"><button class="btn block" type="button" data-act="ref-add" data-id="' + esc(p.id) + '">' + I('plus') + '교차 구절 더하기</button></div></section>' + datalists();
  }

  function statsHtml(p) {
    var st = SB.sermonStats(p, cpm()), plan = SB.targetPlan(p), tgt = st.target;
    var pct = tgt ? Math.min(100, st.ratio * 100) : 0;
    var state = !tgt ? '' : st.ratio > 1.15 ? 'over' : st.ratio >= 0.85 ? 'ok' : 'under';
    var msg = !tgt ? '' : state === 'over' ? '목표보다 ' + SB.formatDuration(st.over) + ' 깁니다' : state === 'ok' ? '목표 시간에 맞습니다' : '목표까지 ' + SB.fmtNum(st.charsToTarget) + '자 (' + SB.formatDuration(-st.over) + ')';
    var maxSec = Math.max.apply(null, st.sections.map(function (x) { return Math.max(x.seconds, plan[x.key] || 0); }).concat([1]));
    return '<div class="stats-top"><div><span class="label">예상 설교 시간</span><b class="big-time">' + esc(st.totalText) + '</b>' +
      '<small>' + SB.fmtNum(st.total.withoutSpaces) + '자 (공백 빼고) · 분당 ' + st.cpm + '자</small></div>' +
      (tgt ? '<div class="target ' + state + '"><span class="label">목표 ' + p.targetMinutes + '분</span><b>' + Math.round(st.ratio * 100) + '%</b></div>' : '') + '</div>' +
      (tgt ? '<div class="meter ' + state + '"><i style="width:' + pct.toFixed(1) + '%"></i></div><p class="stats-msg ' + state + '">' + esc(msg) + '</p>' : '') +
      '<ul class="sec-bars">' + st.sections.map(function (x) {
        var w = (x.seconds / maxSec * 100).toFixed(1), pw = plan[x.key] ? (plan[x.key] / maxSec * 100).toFixed(1) : 0;
        return '<li><span>' + esc(x.label) + '</span><span class="bar"><i style="width:' + w + '%"></i>' + (pw ? '<em style="left:' + pw + '%" title="권장 ' + SB.formatDuration(plan[x.key]) + '"></em>' : '') + '</span><small>' + SB.formatDuration(x.seconds) + '</small></li>';
      }).join('') + '</ul>' +
      '<p class="hint">세로 선은 권장 배분(서론 10% · 대지 70% · 예화 10% · 결론 10%)입니다. <button class="link" type="button" data-act="calibrate">내 말 속도 재기</button></p>';
  }
  function stepWrite(p) {
    var s = p.sermon, tp = SB.templateOf(p.template), ph = (tp && tp.ph) || {};
    var pts = s.points.map(function (pt, i) {
      return '<article class="panel point" id="pt-' + esc(pt.id) + '"><div class="pt-head"><span class="pt-no">' + (i + 1) + '</span>' +
        '<input class="input pt-title"' + attrs('pt.title', p.id, pt.id) + ' value="' + esc(pt.title) + '" placeholder="' + esc(pt.hint || '대지 ' + (i + 1) + ' 제목') + '" aria-label="대지 ' + (i + 1) + ' 제목">' +
        '</div>' +
        textarea('pt.text', p.id, pt.text, '대지 원고', 6, pt.id, 'manu') +
        '<div class="pt-foot"><label class="pt-note">' + I('note') + input('pt.note', p.id, pt.note, '강단 메모 (회중에게 읽지 않는 짧은 메모)', pt.id) + '</label>' +
        '<span class="wc-tools">' + (i > 0 ? '<button class="icon-btn" type="button" data-act="move" data-v="-1" data-kind="points" data-id="' + esc(p.id) + '" data-sub="' + esc(pt.id) + '" aria-label="위로">' + I('up') + '</button>' : '') +
        (i < s.points.length - 1 ? '<button class="icon-btn" type="button" data-act="move" data-v="1" data-kind="points" data-id="' + esc(p.id) + '" data-sub="' + esc(pt.id) + '" aria-label="아래로">' + I('down') + '</button>' : '') +
        '<button class="icon-btn" type="button" data-act="item-del" data-kind="points" data-id="' + esc(p.id) + '" data-sub="' + esc(pt.id) + '" aria-label="대지 삭제">' + I('trash') + '</button></span>' + '</div></article>';
    }).join('');
    return '<section class="panel stats" id="stats">' + statsHtml(p) + '</section>' +
      '<section class="panel review" id="review" aria-live="polite">' + reviewHtml(p) + '</section>' +
      seedLine(p) +
      sectionHead('서론') + '<section class="panel">' + textarea('sm.intro', p.id, s.intro, ph.intro || '회중의 삶에서 본문으로 들어가는 길', 5, null, 'manu') + '</section>' +
      sectionHead('본론', '<span class="count">대지 ' + s.points.length + '개</span>') + pts +
      '<button class="btn block" type="button" data-act="point-add" data-id="' + esc(p.id) + '">' + I('plus') + '대지 더하기</button>' +
      sectionHead('예화 · 적용') + '<section class="panel">' + textarea('sm.illustrations', p.id, s.illustrations, ph.illustrations || '이번 주 삶으로 가져갈 것', 4, null, 'manu') + '</section>' +
      sectionHead('결론') + '<section class="panel">' + textarea('sm.conclusion', p.id, s.conclusion, ph.conclusion || '', 4, null, 'manu') + '</section>';
  }

  function stepShare(p) {
    var done = p.status === 'preached';
    return sectionHead('목장 나눔', '<a class="link" href="#/export/' + esc(p.id) + '?t=handout">나눔지 보내기</a>') +
      '<section class="panel form-panel">' +
      field('나눔 질문 <em>(한 줄에 하나)</em>', textarea('share.questions', p.id, p.share.questions, '1. …\n2. …', 4)) +
      field('목자에게 전할 말 <em>(선택)</em>', textarea('share.memo', p.id, p.share.memo, '예: 2번 질문은 처음 오신 분께는 건너뛰어도 좋습니다.', 2)) +
      '<button class="btn" type="button" data-act="auto-questions" data-id="' + esc(p.id) + '">' + I('spark') + '대지로 질문 초안 만들기</button>' +
      '</section>' +
      sectionHead('설교 후 돌아보기', '<span class="count">' + I('lock') + ' 나만 봄</span>') +
      '<section class="panel form-panel">' +
      (done && p.deliveries.length ? '' : '<button class="btn primary block" type="button" data-act="mark-preached" data-id="' + esc(p.id) + '">' + I('check') + '설교를 마쳤어요</button>') +
      field('돌아보기', textarea('after.reflection', p.id, p.after.reflection, '회중의 반응, 다음에 고칠 점, 기억할 것', 3)) + '</section>' +
      sectionHead('전한 곳', '<span class="count">' + (p.deliveries.length ? p.deliveries.length + '번' : '아직 없음') + '</span>') +
      deliveriesHtml(p) +
      '<button class="btn block" type="button" data-act="dv-add" data-id="' + esc(p.id) + '">' + I('plus') + (p.deliveries.length ? '다른 곳에서 또 전했어요' : '전한 곳 적기') + '</button>' +
      '<p class="hint">' + I('lock') + ' 돌아보기와 전한 곳은 나만 봅니다. 설교 파일로 보낼 때 빠집니다.</p>';
  }
  /* 2.3 전한 곳: 기록마다 카드 하나. 같은 곳에서 전에 전했으면 알림 */
  function placeOptions() { return '<datalist id="dl-places">' + SB.knownPlaces(A().db).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'; }
  function typeSelect(bind, id, cur, sub, name) {
    var types = SB.allTypes(A().db); if (cur && types.indexOf(cur) < 0) types.push(cur);
    return '<select class="select"' + (bind ? attrs(bind, id, sub) : ' name="' + name + '"') + ' aria-label="예배">' + types.map(function (t) { return '<option' + (t === cur ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>';
  }
  function warnHtml(list) {
    return list.length ? '<p class="dv-warn">' + I('alert', 'sm') + '<span>' + list.slice(0, 2).map(function (w) { return esc(SB.placeWarningText(w)); }).join('<br>') + '</span></p>' : '';
  }
  function deliveriesHtml(p) {
    var db = A().db;
    return SB.deliveriesOf(p).map(function (d, i) {
      var warns = SB.placeWarnings(db, p, d.place, d.id).filter(function (w) { return w.delivery.date <= d.date; });
      return '<article class="panel dv-card"><div class="dv-head"><b>' + (i + 1) + '</b><span>' + esc(SB.fmtDate(d.date)) + '</span>' +
        '<button class="icon-btn" type="button" data-act="item-del" data-kind="deliveries" data-id="' + esc(p.id) + '" data-sub="' + esc(d.id) + '" aria-label="이 기록 지우기">' + I('trash') + '</button></div>' +
        '<div class="row2">' + field('날짜', input('d.date', p.id, d.date, '', d.id, '', 'date')) + field('걸린 시간 (분)', input('d.minutes', p.id, d.minutes || '', '예: 24', d.id, ' inputmode="numeric"', 'number')) + '</div>' +
        '<div class="row2">' + field('장소 (교회·기관)', input('d.place', p.id, d.place, '예: 예시교회 본당', d.id, ' list="dl-places" autocomplete="off"')) + field('예배', typeSelect('d.worshipType', p.id, d.worshipType, d.id)) + '</div>' +
        warnHtml(warns) +
        field('메모', input('d.note', p.id, d.note, '예: 2부 · 통역 있음 · 어르신이 많음', d.id)) + '</article>';
    }).join('') + placeOptions();
  }
  /* 2.3 씨앗: 홈 막대, 설교 화면 알림, 고르기 목록 */
  function seedBar() {
    var db = A().db, n = db.seeds.length, rv = SB.seedsToRevisit(db).length;
    return '<div class="seed-bar"><button class="btn primary seed-add" type="button" data-act="seed-add">' + I('plus') + '씨앗 적기</button>' +
      '<a class="btn" href="#/seeds">' + I('inbox') + '<span>씨앗함 <b>' + n + '</b>' + (rv ? '<small> · 다시 볼 것 ' + rv + '</small>' : '') + '</span></a></div>';
  }
  function seedHint(p, cls) {
    var m = SB.matchingSeeds(A().db, p);
    if (!m.length) return '';
    return '<button class="' + cls + '" type="button" data-act="seed-pick" data-id="' + esc(p.id) + '">' + I('spark') + '<span>이 본문에 맞는 씨앗 <b>' + m.length + '개</b>가 씨앗함에 있습니다 · 꺼내 쓰기</span>' + I('right', 'sm') + '</button>';
  }
  function seedLine(p) {
    var n = SB.suggestSeeds(A().db, p).filter(function (x) { return x.score > 0 && !x.used; }).length;
    return '<div class="seed-line"><button class="btn ghost" type="button" data-act="seed-pick" data-id="' + esc(p.id) + '">' + I('spark') + '씨앗함에서 꺼내 쓰기' + (n ? ' · 어울리는 씨앗 ' + n + '개' : '') + '</button></div>';
  }
  function kindTag(s) { return '<span class="tag sd-k k-' + esc(s.kind) + '">' + esc(SB.seedKindLabel(s.kind)) + '</span>'; }
  function seedMeta(s) {
    return [s.ref, s.tags.map(function (t) { return '#' + t; }).join(' '), SB.relDay(String(s.createdAt).slice(0, 10)), s.usedIn.length ? '설교 ' + s.usedIn.length + '편에 씀' : ''].filter(Boolean).join(' · ');
  }
  function seedPickList(p, q) {
    var db = A().db, all = SB.suggestSeeds(db, p), toks = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (toks.length) { var ok = SB.filterSeeds(db.seeds, { q: q }); all = all.filter(function (x) { return ok.indexOf(x.seed) >= 0; }); }
    function row(x) {
      var tg = SB.seedTarget(p, x.seed);
      return '<li class="sd-row">' + kindTag(x.seed) + '<div class="sd-body"><p>' + esc(x.seed.text) + '</p><small>' + esc([x.seed.ref].concat(x.why).filter(Boolean).join(' · ')) + '</small></div>' +
        (x.used ? '<span class="tag ok">넣음</span>' : '<button class="btn sm" type="button" data-sheet-act="seed-into" data-id="' + esc(p.id) + '" data-v="' + esc(x.seed.id) + '" title="' + esc(tg.label) + '에 넣기">넣기<small>→ ' + esc(tg.label) + '</small></button>') + '</li>';
    }
    var top = all.filter(function (x) { return x.score > 0 && !x.used; }), rest = all.filter(function (x) { return top.indexOf(x) < 0; }).slice(0, 30);
    if (!all.length) return '<p class="hint">' + (toks.length ? '찾는 씨앗이 없습니다.' : '씨앗함이 비어 있습니다. 떠오른 생각을 먼저 담아 두세요.') + '</p>';
    return (top.length ? '<p class="label">이 설교에 어울리는 씨앗</p><ul class="sd-rows">' + top.map(row).join('') + '</ul>' : '') +
      (rest.length ? '<p class="label">' + (top.length ? '다른 씨앗' : '최근 씨앗') + '</p><ul class="sd-rows">' + rest.map(row).join('') + '</ul>' : '');
  }

  /* ================================================================ 계획 */
  function plan() {
    var db = A().db, t = SB.todayISO(), start = SB.nextSundayISO(t), out = [];
    var weeks = [];
    for (var i = -1; i < 12; i++) {
      var sun = SB.addDays(start, i * 7), from = SB.addDays(sun, -6);
      var items = db.projects.filter(function (p) { return p.date >= from && p.date <= sun; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
      weeks.push({ sun: sun, items: items });
    }
    out.push('<div class="plan-actions"><button class="btn primary" type="button" data-act="series-plan">' + I('layers') + '시리즈 계획 세우기</button><button class="btn" type="button" data-act="new">' + I('plus') + '설교 하나</button></div>');
    out.push(sectionHead('앞으로 12주', '<span class="count">주일 기준</span>'));
    out.push('<ol class="weeks panel">' + weeks.map(function (w) {
      var season = seasonLabel(w.sun), past = w.sun < t;
      return '<li class="week' + (past ? ' past' : '') + (w.sun === start ? ' this' : '') + '"><div class="wk-date"><b>' + SB.fmtShort(w.sun) + '</b><small>' + esc(season.replace(/ 주$/, '')) + '</small></div><div class="wk-items">' +
        w.items.map(function (p) { return '<a class="wk-item" href="#/s/' + esc(p.id) + '">' + statusTag(p) + '<span><b>' + esc(p.title || p.scripture || '제목 없음') + '</b><small>' + esc(SB.fmtShort(p.date) + ' ' + SB.WD[SB.parseISO(p.date).getDay()] + ' · ' + p.worshipTypes.join('·') + (p.scripture && p.title ? ' · ' + p.scripture : '')) + '</small></span></a>'; }).join('') +
        (past ? '' : '<button class="wk-add" type="button" data-act="new" data-date="' + w.sun + '" aria-label="' + SB.fmtShort(w.sun) + ' 설교 더하기">' + I('plus') + (w.items.length ? '' : '비어 있음') + '</button>') + '</div></li>';
    }).join('') + '</ol>');
    var series = SB.allSeries(db);
    if (series.length) {
      out.push(sectionHead('시리즈'));
      out.push('<ul class="list panel">' + series.map(function (s) {
        var ps = db.projects.filter(function (p) { return p.series === s; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
        var done = ps.filter(function (p) { return p.status === 'preached'; }).length;
        return '<li><button class="item" type="button" data-act="list-series-go" data-v="' + esc(s) + '"><span class="ico">' + I('layers') + '</span><span class="main"><span class="title">' + esc(s) + '</span><span class="meta">' + ps.length + '편 · 전함 ' + done + ' · ' + esc(SB.fmtShort(ps[0].date)) + '–' + esc(SB.fmtShort(ps[ps.length - 1].date)) + '</span></span><span class="end">' + I('right') + '</span></button></li>';
      }).join('') + '</ul>');
    }
    return page(band('bar', '설교 계획', ''), out.join(''));
  }

  /* ================================================================ 서재 */
  function library() {
    var app = A(), db = app.db, u = app.ui, year = u.year || Number(SB.todayISO().slice(0, 4));
    var cov = SB.coverage(db), ys = SB.yearStats(db, year), out = [];
    out.push(sectionHead('성경 66권 지도', '<span class="count">' + cov.books + '권 · 구약 ' + cov.ot + ' · 신약 ' + cov.nt + '</span>'));
    var max = Math.max.apply(null, Object.keys(cov.counts).map(function (k) { return cov.counts[k]; }).concat([1]));
    out.push('<section class="panel pad bible-map">' + B.GROUPS.map(function (g) {
      return '<div class="bm-group"><p class="label">' + g.name + '</p><div class="bm-cells">' + B.BOOKS.slice(g.from - 1, g.to).map(function (b) {
        var n = cov.counts[b.n] || 0, lv = n ? Math.ceil(n / max * 4) : 0;
        return '<button type="button" class="bm lv' + lv + '" data-act="book-go" data-v="' + esc(b.name) + '" title="' + esc(b.name) + ' · ' + n + '편" aria-label="' + esc(b.name) + ' ' + n + '편">' + esc(b.abbr) + '</button>';
      }).join('') + '</div></div>';
    }).join('') + '<p class="hint">색이 진할수록 많이 설교한 책입니다. 누르면 그 책의 설교만 봅니다.</p></section>');
    out.push(sectionHead(year + '년 설교', '<span class="yr">' + '<button class="icon-btn" type="button" data-act="year" data-v="-1" aria-label="이전 해">' + I('left') + '</button><button class="icon-btn" type="button" data-act="year" data-v="1" aria-label="다음 해">' + I('right') + '</button></span>'));
    var mmax = Math.max.apply(null, ys.months.concat([1]));
    out.push('<section class="panel pad year-card"><div class="data-sum three"><div><b>' + ys.count + '</b><span>전한 설교</span></div><div><b>' + (ys.avgMinutes ? ys.avgMinutes + '분' : '—') + '</b><span>평균 시간</span></div><div><b>' + Object.keys(ys.byType).length + '</b><span>예배 종류</span></div></div>' +
      '<div class="months" role="img" aria-label="달마다 설교 수">' + ys.months.map(function (m, i) { return '<span><i style="height:' + (m / mmax * 100).toFixed(0) + '%"></i><small>' + (i + 1) + '</small></span>'; }).join('') + '</div>' +
      (ys.count ? '<div class="chips">' + Object.keys(ys.byType).map(function (k) { return '<span class="tag">' + esc(k) + ' ' + ys.byType[k] + '</span>'; }).join('') + '</div>' : '') + '</section>');
    var th = SB.timeHabit(db);
    if (th.count) {
      var d = th.avgDiff, ad = Math.abs(d);
      out.push(sectionHead('목표와 실제 시간', '<span class="count">최근 ' + th.count + '편</span>'));
      out.push('<section class="panel pad time-habit"><p class="th-big ' + (ad < 1 ? 'ok' : d > 0 ? 'over' : 'under') + '">' + (ad < 1 ? '목표 시간에 잘 맞춥니다' : '목표보다 평균 ' + ad + '분 ' + (d > 0 ? '길게' : '짧게') + ' 전했습니다') + '</p>' +
        '<ul class="th-rows">' + th.rows.slice(0, 6).map(function (r) {
          var x = r.diff, p = r.project;
          return '<li><a href="#/s/' + esc(p.id) + '">' + esc(SB.fmtShort(r.date) + ' ' + (p.title || p.scripture) + (r.delivery.place ? ' · ' + r.delivery.place : '')) + '</a><span>' + r.minutes + '분 / ' + r.target + '분</span><b class="' + (x > 0 ? 'over' : x < 0 ? 'under' : 'ok') + '">' + (x > 0 ? '+' : '') + x + '</b></li>';
        }).join('') + '</ul>' +
        (d >= 2 ? '<p class="hint">원고를 목표보다 약 ' + Math.round(d) + '분 짧게(분당 ' + cpm() + '자 기준 ' + SB.fmtNum(Math.round(d * cpm())) + '자) 잡아 보세요. 강단에서는 원고보다 길어지기 쉽습니다.</p>' : '') + '</section>');
    }
    var places = SB.placeStats(db);
    if (places.length) {
      var total = places.reduce(function (n, x) { return n + x.count; }, 0);
      out.push(sectionHead('전한 곳', '<span class="count">' + places.length + '곳 · 모두 ' + total + '번</span>'));
      out.push('<section class="panel pad places"><ul class="th-rows">' + places.slice(0, u.allPlaces ? 200 : 8).map(function (x) {
        return '<li><button class="link" type="button" data-act="place-go" data-v="' + esc(x.place) + '">' + esc(x.place) + '</button><span>마지막 ' + esc(x.last) + '</span><b>' + x.count + '번</b></li>';
      }).join('') + '</ul>' + (places.length > 8 && !u.allPlaces ? '<button class="btn ghost block" type="button" data-act="places-all">' + places.length + '곳 모두 보기</button>' : '') +
        '<p class="hint">설교의 "나눔" 단계 → 전한 곳에 적은 기록입니다. 누르면 그곳에서 전한 설교만 봅니다.</p></section>');
    }
    var words = {};
    db.projects.forEach(function (p) { p.words.forEach(function (w) { if (!w.original) return; var k = w.original; (words[k] = words[k] || { w: w, ps: [] }).ps.push(p); }); });
    var wq = (u.wordQ || '').toLowerCase(), keys = Object.keys(words).filter(function (k) { var w = words[k].w; return !wq || [k, w.translit, w.strong, w.meaning].join(' ').toLowerCase().indexOf(wq) >= 0; });
    out.push(sectionHead('내 원어 단어장', '<span class="count">' + Object.keys(words).length + '개</span>'));
    out.push('<label class="search">' + I('search') + '<input class="input" id="word-q" type="search" value="' + esc(u.wordQ || '') + '" placeholder="원어·음역·Strong·뜻" aria-label="단어장 검색"></label>');
    out.push(keys.length ? '<ul class="list panel wordbook">' + keys.map(function (k) {
      var x = words[k];
      return '<li class="wb"><span class="wb-orig"' + dirAttr(k) + '>' + esc(k) + '</span><span class="main"><span class="title">' + esc(x.w.meaning || '—') + '</span><span class="meta">' + esc([x.w.translit, x.w.strong].filter(Boolean).join(' · ')) + '</span>' +
        '<span class="wb-links">' + x.ps.map(function (p) { return '<a href="#/s/' + esc(p.id) + '">' + esc(p.scripture || p.title) + '</a>'; }).join('') + '</span></span></li>';
    }).join('') + '</ul>' : '<p class="hint pad">원어 카드를 만들면 설교를 넘나들며 여기에 모입니다.</p>');
    return page(band('bar', '서재', ''), out.join(''));
  }

  /* ================================================================ 2.3 설교 씨앗함 */
  function seedItem(s, revisit) {
    return '<li class="sd-item"><button class="sd-main" type="button" data-act="seed-edit" data-v="' + esc(s.id) + '">' + kindTag(s) +
      '<span class="sd-body"><span class="sd-text">' + esc(s.text) + '</span><small>' + esc(seedMeta(s)) + '</small></span></button>' +
      '<span class="sd-acts">' + (revisit ? '<button class="btn sm ghost" type="button" data-act="seed-seen" data-v="' + esc(s.id) + '">봤어요</button>' : '') +
      '<button class="btn sm" type="button" data-act="seed-to" data-v="' + esc(s.id) + '">설교에</button></span></li>';
  }
  function seeds() {
    var app = A(), db = app.db, u = app.ui.seeds, list = SB.filterSeeds(db.seeds, u), books = SB.seedBooks(db), tags = SB.seedTags(db), out = [];
    var filtered = !!(u.q || u.kind || u.book || u.tag);
    out.push('<button class="btn primary block" type="button" data-act="seed-add">' + I('plus') + '씨앗 적기</button>');
    if (db.seeds.length) {
      out.push('<div class="toolbar"><label class="search">' + I('search') + '<input class="input" id="seed-q" type="search" value="' + esc(u.q) + '" placeholder="씨앗 찾기 (글·구절·태그)" aria-label="씨앗 찾기"></label></div>');
      out.push('<div class="chips status-chips">' + [{ v: '', label: '전체' }].concat(SB.SEED_KINDS).map(function (k) { return '<button type="button" class="chip" data-act="seed-kind" data-v="' + k.v + '" aria-pressed="' + (u.kind === k.v) + '">' + esc(k.label) + '</button>'; }).join('') + '</div>');
      if (books.length || tags.length) out.push('<div class="filters">' +
        (books.length ? '<select class="select" data-act-change="seed-book" aria-label="성경"><option value="">모든 성경</option>' + books.map(function (b) { return '<option value="' + b.n + '"' + (String(b.n) === String(u.book) ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select>' : '') +
        (tags.length ? '<select class="select" data-act-change="seed-tag" aria-label="태그"><option value="">모든 태그</option>' + tags.map(function (t) { return '<option' + (t === u.tag ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>' : '') + '</div>');
    }
    var rv = filtered ? [] : SB.seedsToRevisit(db);
    if (rv.length) {
      out.push(sectionHead('이번 주 다시 보기', '<span class="count">2주 넘게 안 본 씨앗</span>'));
      out.push('<ul class="list panel sd-list revisit">' + rv.map(function (x) { return seedItem(x, true); }).join('') + '</ul>');
    }
    if (!db.seeds.length) out.push(empty('spark', '씨앗함이 비어 있습니다', '길에서, 심방 중에, 책을 읽다 떠오른 한 줄을 담아 두세요. 설교를 준비할 때 본문과 태그에 맞춰 꺼내 드립니다.', ''));
    else if (!list.length) out.push(empty('search', '찾는 씨앗이 없습니다', '검색어나 거르기를 바꿔 보세요.', '<button class="btn" type="button" data-act="seed-clear">거르기 지우기</button>'));
    else {
      out.push(sectionHead(filtered ? '찾은 씨앗' : '모든 씨앗', '<span class="count">' + list.length + '개</span>'));
      out.push('<ul class="list panel sd-list">' + list.map(function (x) { return seedItem(x, false); }).join('') + '</ul>');
    }
    out.push('<p class="saved-note">' + I('lock') + ' 씨앗은 백업에 들어가고, 설교 파일로 보낼 때는 빠집니다(설교에 넣은 글만 갑니다)</p>');
    return page(band('bar', '설교 씨앗함', '#/', '<button class="icon-btn" type="button" data-act="seed-add" aria-label="씨앗 적기">' + I('plus') + '</button>'), out.join(''));
  }

  /* ================================================================ 내보내기 */
  var EXPORTS = [
    { v: 'md', label: '옵시디언' }, { v: 'print', label: 'A4 인쇄' }, { v: 'text', label: '원고 글' },
    { v: 'handout', label: '목장 나눔지' }, { v: 'bulletin', label: '주보 요약' }, { v: 'file', label: '설교 파일' }
  ];
  function exportText(p, t) {
    var db = A().db;
    if (t === 'md') return R.markdown(p, cpm());
    if (t === 'text') return R.manuscript(p);
    if (t === 'handout') return R.handout(p, db.settings.church);
    if (t === 'bulletin') return R.bulletin(p);
    return '';
  }
  function exportView(p) {
    var u = A().ui.exp, t = u.type, body, acts;
    if (t === 'print') {
      body = '<div class="toggles panel pad">' + toggle('exp-appendix', u.appendix, '부록 넣기', '구조·질문·원어·전승·교차 구절') + toggle('exp-notes', u.notes, '강단 메모 넣기') + toggle('exp-passage', u.passage, '성경 본문 넣기') + '</div>' +
        '<div class="paper">' + R.printHtml(p, cpm(), u) + '</div>';
      acts = '<button class="btn primary" type="button" data-act="do-print" data-id="' + esc(p.id) + '">' + I('print') + '인쇄 · PDF</button>';
    } else if (t === 'file') {
      body = '<div class="panel pad"><p class="confirm-text">설교 전체(본문·원어·전승·원고·나눔 질문)를 파일 하나로 보냅니다. 받는 사람이 설교 워크벤치에서 <b>데이터 → 설교 파일 가져오기</b>로 열면 그대로 들어갑니다.</p><p class="hint">' + I('lock') + ' 설교 후 돌아보기는 빠집니다.</p></div>';
      acts = '<button class="btn primary" type="button" data-act="send-file" data-id="' + esc(p.id) + '">' + I('share') + '파일 보내기</button>';
    } else {
      body = '<pre class="report-pre">' + esc(exportText(p, t)) + '</pre>' + (t === 'handout' ? '<div class="paper">' + R.handoutHtml(p, A().db.settings.church) + '</div>' : '');
      acts = '<button class="btn primary" type="button" data-act="exp-share" data-id="' + esc(p.id) + '">' + I('share') + '보내기</button>' +
        '<button class="btn" type="button" data-act="exp-copy" data-id="' + esc(p.id) + '">' + I('copy') + '복사</button>' +
        (t === 'md' ? '<button class="btn" type="button" data-act="exp-md" data-id="' + esc(p.id) + '">' + I('download') + '.md 저장</button>' : '') +
        (t === 'handout' ? '<button class="btn" type="button" data-act="do-print-handout" data-id="' + esc(p.id) + '">' + I('print') + '인쇄</button>' : '');
    }
    return page(band('bar', '내보내기', '#/s/' + esc(p.id), '<span class="season-chip">' + esc(p.title || p.scripture) + '</span>'),
      '<div class="chips exp-types">' + EXPORTS.map(function (e) { return '<button type="button" class="chip" data-act="exp-type" data-v="' + e.v + '" aria-pressed="' + (e.v === t) + '">' + e.label + '</button>'; }).join('') + '</div>' +
      '<div class="exp-actions">' + acts + '</div>' + body);
  }

  /* ================================================================ 더보기 */
  function more() {
    var app = A(), db = app.db;
    var rows = [
      ['#/seeds', 'spark', '설교 씨앗함', '떠오른 생각·예화·본문·질문 ' + db.seeds.length + '개'],
      ['#/library', 'map', '서재', '66권 지도 · 해마다 설교 · 전한 곳 · 원어 단어장'],
      ['#/settings', 'sliders', '설정', '설교자 · 말 속도 · 글자 크기 · 색'],
      ['#/data', 'database', '데이터', '백업 · 복원 · 설교·플래너 파일 가져오기'],
      ['#/help', 'help', '도움말', '자주 묻는 질문']
    ];
    return page(band('bar', '더보기', ''),
      '<ul class="list panel">' + rows.map(function (r) { return '<li><a class="item" href="' + r[0] + '"><span class="ico">' + I(r[1]) + '</span><span class="main"><span class="title">' + r[2] + '</span><span class="meta">' + r[3] + '</span></span><span class="end">' + I('right') + '</span></a></li>'; }).join('') + '</ul>' +
      '<ul class="list panel"><li><button class="item" type="button" data-act="to-planner"><span class="ico">' + I('calendar') + '</span><span class="main"><span class="title">절기 설교 플래너로 보내기</span><span class="meta">앞으로 3달 설교의 제목·본문·준비 단계 (원고는 보내지 않음)</span></span><span class="end">' + I('right') + '</span></button></li>' +
      '<li><button class="item" type="button" data-act="calibrate"><span class="ico">' + I('timer') + '</span><span class="main"><span class="title">내 말 속도 재기</span><span class="meta">지금 분당 ' + db.settings.cpm + '자 · 15초/30초 소리 내어 읽기</span></span><span class="end">' + I('right') + '</span></button></li>' +
      (app.installPrompt ? '<li><button class="item" type="button" data-act="install"><span class="ico">' + I('install') + '</span><span class="main"><span class="title">홈 화면에 설치</span><span class="meta">앱처럼 열고, 인터넷 없이도 씁니다</span></span></button></li>' : '') + '</ul>' +
      (typeof Family !== 'undefined' ? Family.listHtml('sermon', I) : '') +
      '<p class="saved-note">설교 워크벤치 ' + esc(app.VERSION) + ' · 피클 목회 앱 3호</p>');
  }
  function settings() {
    var s = A().db.settings;
    return page(band('bar', '설정', '#/more'),
      '<section class="panel form-panel">' +
      field('설교자', '<input class="input"' + attrs('settings.preacher', '') + ' value="' + esc(s.preacher) + '" placeholder="새 설교에 자동으로 들어갑니다">') +
      field('교회·공동체', '<input class="input"' + attrs('settings.church', '') + ' value="' + esc(s.church) + '" placeholder="목장 나눔지 머리에 들어갑니다">') +
      '</section>' +
      sectionHead('말 속도와 시간') +
      '<section class="panel form-panel"><div class="field"><span>분당 글자 수 (공백 빼고) <b id="cpm-val">' + s.cpm + '자</b></span><input type="range" class="range" min="' + SB.CPM_MIN + '" max="' + SB.CPM_MAX + '" step="5" value="' + s.cpm + '" data-act-change="cpm" aria-label="분당 글자 수"></div>' +
      '<p class="hint">보통 한국어 설교는 분당 280~360자입니다. 천천히 또박또박이면 낮게, 빠르면 높게.</p>' +
      '<button class="btn" type="button" data-act="calibrate">' + I('timer') + '소리 내어 읽고 재기</button>' +
      field('새 설교 기본 목표 시간', '<select class="select"' + attrs('settings.targetMinutes', '') + '>' + [10, 15, 20, 25, 30, 35, 40, 45, 50].map(function (m) { return '<option value="' + m + '"' + (m === s.targetMinutes ? ' selected' : '') + '>' + m + '분</option>'; }).join('') + '</select>') +
      '</section>' +
      sectionHead('보기') +
      '<section class="panel form-panel"><div class="field"><span>화면</span>' + seg('theme', s.theme, [{ v: 'auto', label: '기기 설정' }, { v: 'light', label: '밝게' }, { v: 'dark', label: '어둡게' }]) + '</div>' +
      '<div class="field"><span>글자 크기</span>' + seg('font', s.fontScale, [{ v: 1, label: '보통' }, { v: 1.12, label: '크게' }, { v: 1.25, label: '아주 크게' }, { v: 1.4, label: '가장 크게' }]) + '</div>' +
      '<div class="field"><span>색</span>' + seg('season-mode', s.seasonMode, [{ v: 'creation', label: '교회력(창조절)' }, { v: 'general', label: '교회력(일반)' }, { v: 'fixed', label: '앱 색 고정' }]) + '</div></section>' +
      sectionHead('강단 모드') +
      '<section class="panel form-panel"><div class="field"><span>바탕</span>' + seg('pulpit-theme', s.pulpit.theme, [{ v: 'light', label: '밝게' }, { v: 'sepia', label: '종이' }, { v: 'dark', label: '어둡게' }]) + '</div>' +
      '<p class="hint">강단 모드에서 글자 크기는 A− / A+ 로 바꾸며, 마지막 크기를 기억합니다.</p></section>');
  }
  function data() {
    var app = A(), db = app.db, s = db.settings;
    var words = db.projects.reduce(function (n, p) { return n + p.words.length; }, 0);
    var chars = db.projects.reduce(function (n, p) { return n + SB.sermonStats(p, s.cpm).total.withoutSpaces; }, 0);
    return page(band('bar', '데이터', '#/more'),
      '<section class="panel data-sum"><div><b>' + db.projects.length + '</b><span>설교</span></div><div><b>' + db.seeds.length + '</b><span>씨앗</span></div><div><b>' + words + '</b><span>원어 카드</span></div><div><b>' + (chars > 9999 ? Math.round(chars / 1000) + '천' : SB.fmtNum(chars)) + '</b><span>원고 글자</span></div></section>' +
      '<p class="hint">' + I('lock') + ' 저장 위치: ' + esc(app.storeLabel()) + (s.lastBackupAt ? ' · 마지막 백업 ' + esc(SB.relDay(s.lastBackupAt.slice(0, 10))) : '') + '</p>' +
      sectionHead('백업') +
      '<section class="panel form-panel"><button class="btn primary block" type="button" data-act="backup">' + I('download') + '백업 파일 받기</button>' +
      '<label class="btn block file-btn">' + I('upload') + '백업에서 복원<input type="file" accept=".json,application/json" data-act-change="restore" hidden></label>' +
      '<p class="hint">휴대폰과 노트북을 함께 쓰신다면 백업 파일로 옮기세요. 1.0 버전 백업도 그대로 열립니다.</p></section>' +
      sectionHead('설교 파일') +
      '<section class="panel form-panel"><label class="btn block file-btn">' + I('inbox') + '설교·플래너 파일 가져오기 (.json)<input type="file" accept=".json,application/json" data-act-change="import" multiple hidden></label>' +
      '<button class="btn block" type="button" data-act="export-all-md">' + I('file') + '모든 설교를 옵시디언 노트로 (한 파일)</button></section>' +
      sectionHead('처음으로') +
      '<section class="panel form-panel"><button class="btn block" type="button" data-act="load-sample">' + I('eye') + '예시 설교 넣기</button>' +
      '<button class="btn danger block" type="button" data-act="reset">' + I('trash') + '모든 기록 지우기</button></section>');
  }
  function help() {
    var faq = [
      ['설교 씨앗함은 무엇인가요?', '길을 걷다, 심방하다 떠오른 생각·예화·본문·질문을 한 줄로 담아 두는 곳입니다. 홈의 "씨앗 적기"를 누르고 한 줄 적으면 끝. "창 22:8"처럼 구절을 적으면 본문으로, "#감사"처럼 적으면 태그로 알아봅니다. 설교를 준비할 때 위쪽 반짝이 단추(씨앗 꺼내 쓰기)를 누르면 같은 본문·같은 책·같은 태그의 씨앗부터 보여 주고, "넣기"를 누르면 예화는 예화·적용에, 질문은 주해 질문에, 본문은 교차 구절에, 생각은 빈 대지 원고에 들어갑니다.'],
      ['한 설교를 여러 곳에서 전했어요', '설교의 "나눔" 단계 아래 "전한 곳"에 날짜·장소·예배·걸린 시간을 기록마다 적습니다. 같은 곳에서 이 설교(또는 같은 본문 설교)를 전에 전했다면 "이 곳에서 ○○에 이미 전한 설교입니다"라고 알려 드립니다. 서재 → 전한 곳에서 장소별 횟수를 봅니다.'],
      ['설교 틀은 무엇인가요?', '새 설교를 만들 때 빈 설교·3대지·강해·이야기·장례·결혼·심방·새벽 중 하나를 고르면 대지 수와 대지 안내, 목표 시간, 예배 이름을 알맞게 채워 줍니다. 대지 안내는 흐린 글씨라 그대로 두거나 제목을 적으면 됩니다.'],
      ['"원고 다듬기"는 무엇을 보나요?', '원고 단계의 시간 막대 아래에서 80자가 넘는 긴 문장, "정말·그런데·그래서" 같은 자주 쓰는 말, 대지마다 원고 길이가 크게 다른 곳, 빈 결론을 알려 줍니다. 전에 쓴 설교의 예화·서론·결론과 비슷한 문단이 있으면 그 설교도 알려 드립니다. 고칠지 말지는 설교자가 정합니다.'],
      ['지난 설교 돌아보기 알림은?', '최근 3주 안에 전한 설교에 실제 걸린 시간도, 돌아보기도 없으면 홈에서 알려 드립니다. 적어 두면 서재의 "목표와 실제 시간"에서 내가 목표보다 길게 혹은 짧게 전하는 습관을 볼 수 있습니다.'],
      ['인터넷이 없어도 되나요?', '네. 한 번 열면 기기에 저장되어 비행기 모드에서도 열립니다. 기록도 기기 안에만 있습니다.'],
      ['다른 기기로 옮기려면?', '더보기 → 데이터 → 백업 파일 받기. 그 파일을 다른 기기에서 "백업에서 복원"으로 여세요.'],
      ['예상 시간은 어떻게 계산하나요?', '원고의 공백을 뺀 글자 수를 분당 글자 수로 나눕니다. "내 말 속도 재기"로 내 속도를 재면 더 정확합니다.'],
      ['강단 모드 단축키', '← → 대지 이동 · Space 타이머 시작/멈춤 · + − 글자 크기 · T 바탕 바꾸기 · Esc 닫기. 강단 모드에서는 화면이 꺼지지 않습니다(지원 기기).'],
      ['성경 본문은 어디서 가져오나요?', '쓰시는 성경 앱이나 사이트에서 복사해 붙여 넣으세요. 저작권이 있는 번역은 개인 준비용으로만 쓰세요.'],
      ['목자들에게 나눔 질문을 보내려면?', '설교 편집의 "나눔" 단계에서 질문을 적고 내보내기 → 목장 나눔지 → 보내기. 카톡에 그대로 붙습니다.'],
      ['동료 목회자에게 설교를 보내려면?', '내보내기 → 설교 파일. 받는 분은 데이터 → 설교 파일 가져오기로 엽니다. 개인 돌아보기는 빠집니다.'],
      ['옵시디언에 넣으려면?', '내보내기 → 옵시디언 → .md 저장. 볼트 폴더에 넣으면 성경 구절·태그·시리즈가 링크로 이어집니다.']
    ];
    return page(band('bar', '도움말', '#/more'), '<section class="panel faq">' + faq.map(function (f) { return '<details><summary>' + esc(f[0]) + I('down') + '</summary><p>' + esc(f[1]) + '</p></details>'; }).join('') + '</section>');
  }

  SB.Views = { reviewHtml: reviewHtml, seeds: seeds, seedPickList: seedPickList, warnHtml: warnHtml, typeSelect: typeSelect, placeOptions: placeOptions, kindTag: kindTag,
    band: band, home: home, sermons: sermons, editor: editor, plan: plan, library: library, exportView: exportView, more: more, settings: settings, data: data, help: help,
    statsHtml: statsHtml, versesHtml: versesHtml, field: field, seg: seg, EXPORTS: EXPORTS, exportText: exportText, STEPS: STEPS, dirAttr: dirAttr
  };
})(typeof window !== 'undefined' ? window : globalThis);

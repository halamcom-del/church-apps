/* =========================================================================
   절기 설교 플래너 1.2 — views (화면 HTML 문자열)
   모든 사용자 입력은 esc()를 거칩니다.
   data-act = 클릭 동작, data-act-change = 값 바뀜 동작, data-bind = 입력 즉시 저장
   ========================================================================= */
(function (root) {
  'use strict';
  var LP = root.LP, esc = LP.esc, I = LP.icon, R = LP.Reports;
  var A = function () { return LP.App; };
  function mode() { return LP.modeOf(A().db); }
  function info(iso) { return LP.dayInfo(iso, mode()); }
  function pace() { return A().db.settings.prepPace; }

  /* ================================================================ 작은 조각 */
  function sectionHead(title, aside) { return '<div class="sec-head"><h2>' + title + '</h2>' + (aside || '') + '</div>'; }
  function empty(icon, title, text, btn) { return '<div class="empty">' + I(icon, 'lg') + '<b>' + title + '</b><p>' + text + '</p>' + (btn || '') + '</div>'; }
  function field(label, html, cls) { return '<label class="field' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span>' + html + '</label>'; }
  function attrs(bind, id) { return ' data-bind="' + bind + '" data-id="' + esc(id) + '"'; }
  function input(bind, id, val, ph, extra, type) { return '<input class="input" type="' + (type || 'text') + '"' + attrs(bind, id) + ' value="' + esc(val) + '" placeholder="' + esc(ph || '') + '"' + (extra || '') + '>'; }
  function textarea(bind, id, val, ph, rows) { return '<textarea class="textarea" rows="' + (rows || 3) + '"' + attrs(bind, id) + ' placeholder="' + esc(ph || '') + '">' + esc(val) + '</textarea>'; }
  function seg(act, cur, opts, extra) {
    return '<div class="seg" role="group">' + opts.map(function (o) {
      return '<button type="button" data-act="' + act + '" data-v="' + esc(o.v) + '"' + (extra || '') + ' aria-pressed="' + (String(o.v) === String(cur)) + '">' + esc(o.label) + '</button>';
    }).join('') + '</div>';
  }
  function row(href, icon, title, meta) { return '<li><a class="item" href="' + href + '"><span class="ico">' + I(icon) + '</span><span class="main"><span class="title">' + title + '</span><span class="meta">' + meta + '</span></span><span class="end">' + I('right') + '</span></a></li>'; }
  function btnRow(act, icon, title, meta) { return '<li><button class="item" type="button" data-act="' + act + '"><span class="ico">' + I(icon) + '</span><span class="main"><span class="title">' + title + '</span><span class="meta">' + meta + '</span></span><span class="end">' + I('right') + '</span></button></li>'; }
  function dateBlock(iso) {
    var d = LP.parseISO(iso);
    return '<span class="date-block"><b>' + d.getDate() + '</b><small>' + (d.getMonth() + 1) + '월 ' + LP.WD[d.getDay()] + '</small></span>';
  }
  function dot(inf) { return '<i class="lc" style="background:' + inf.colorHex + '" title="전례색 ' + esc(inf.colorName) + '"></i>'; }
  function statusTag(p) { return '<span class="tag st-' + p.status + '">' + esc(LP.statusLabel(p.status)) + '</span>'; }
  function meter(p) { var pr = LP.progress(p); return '<span class="pmeter" role="img" aria-label="준비 ' + pr.done + '/' + pr.total + '">' + LP.CHECKS.map(function (c) { return '<i class="' + (p.checks[c.k] ? 'on' : '') + '"></i>'; }).join('') + '</span>'; }
  function dayLine(inf) {
    var names = [inf.name || inf.label].concat(inf.specials.map(function (x) { return x.name; })).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    return names.join(' · ');
  }
  function planItem(p, opts) {
    opts = opts || {};
    var inf = info(p.date), s = LP.seriesOf(A().db, p), late = LP.lateness(p, pace());
    return '<li><a class="item plan-item" href="#/p/' + esc(p.id) + '">' + dateBlock(p.date) +
      '<span class="main"><span class="title">' + esc(p.title || '제목 미정') + '</span>' +
      '<span class="meta">' + dot(inf) + esc([opts.noDay ? '' : dayLine(inf), p.worshipType, p.scripture].filter(Boolean).join(' · ')) + '</span>' +
      (s ? '<span class="meta ser"><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>' : '') +
      (late ? '<span class="meta late ' + late.level + '">' + I('alert', 'sm') + esc(late.text) + '</span>' : '') + '</span>' +
      '<span class="end">' + statusTag(p) + meter(p) + '</span></a></li>';
  }

  /* ================================================================ 머리띠 */
  /* 한 해 교회력 둥근 달력. 맨 위가 대림절, 시계 방향으로 한 해 */
  function pt(r, f) { var a = f * 2 * Math.PI - Math.PI / 2; return (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1); }
  function wheel(s) {
    var seen = {}, arcs = s.ribbon.map(function (r) {
      var g = .0022, a = r.from + g, b = r.to - g, mid = (r.from + r.to) / 2, x = Math.cos(mid * 2 * Math.PI - Math.PI / 2), now = s.marker >= r.from && s.marker < r.to;
      if (b <= a) return '';
      var p = pt(117, mid).split(' '), name = !seen[r.name] && r.to - r.from > .025 ? '<text x="' + p[0] + '" y="' + (Number(p[1]) + 5) + '" text-anchor="' + (x > .3 ? 'start' : x < -.3 ? 'end' : 'middle') + '"' + (now ? ' class="on"' : '') + '>' + esc(r.name) + '</text>' : '';
      seen[r.name] = 1;
      return '<path d="M' + pt(94, a) + 'A94 94 0 ' + (b - a > .5 ? 1 : 0) + ' 1 ' + pt(94, b) + '" stroke="' + r.tint + '"/>' + name;
    }).join('');
    return '<a class="wheel" href="#/year" aria-label="오늘은 ' + esc(s.label) + ', ' + esc(s.countdown) + '. 한 해 보기"><svg viewBox="-182 -140 364 280" aria-hidden="true">' + arcs +
      '<circle class="hub" cx="' + pt(94, s.marker).split(' ')[0] + '" cy="' + pt(94, s.marker).split(' ')[1] + '" r="9"/></svg>' +
      '<span class="wh-in"><b>' + esc(s.label) + '</b><small>' + esc(s.countdown) + '</small></span></a>';
  }
  function yearStrip(s) {
    return '<span class="year-strip" aria-hidden="true">' + s.ribbon.map(function (r) { return '<i style="left:' + (r.from * 100).toFixed(2) + '%;width:' + ((r.to - r.from) * 100).toFixed(2) + '%;background:' + r.tint + '"></i>'; }).join('') + '<b style="left:' + (s.marker * 100).toFixed(2) + '%"></b></span>';
  }
  function band(kind, title, back, aside) {
    var app = A(), s = app.season, db = app.db;
    if (kind === 'home') {
      var cy = root.Liturgy.cycleOf(LP.now());
      return '<header class="band home-band"><div class="hm-top"><span>' + esc(db.settings.church || db.settings.preacher || '절기 설교 플래너') + '</span><span>' + esc(LP.fmtMD(LP.todayISO())) + '</span></div>' +
        wheel(s) + '<p class="sub">교회력 ' + cy.year + '년 ' + esc(cy.name) + '</p></header>';
    }
    return '<header class="band bar-band">' +
      (back ? '<a class="icon-btn" href="' + back + '" aria-label="뒤로">' + I('left') + '</a>' : '') +
      '<h1>' + title + '</h1>' + (aside != null ? aside : (app.seasonFixed ? '' : '<span class="lit">' + esc(s.label) + '</span>')) + yearStrip(s) + '</header>';
  }
  function page(head, body, cls) { return head + '<main class="view' + (cls ? ' ' + cls : '') + '">' + body + '</main>'; }

  /* ================================================================ 처음 화면 */
  function onboarding() {
    return '<div class="onboard">' +
      '<div class="ob-mark">' + I('calendar', 'lg') + '</div>' +
      '<h2>절기 설교 플래너에 오신 것을 환영합니다</h2>' +
      '<p>교회력과 성서정과(가·나·다해)를 따라 한 해 설교와 예배를 미리 계획합니다. 모든 기록은 이 기기 안에만 저장되고, 인터넷이 없어도 열립니다.</p>' +
      '<form class="panel ob-form" data-form="onboard">' +
      field('설교자 이름', '<input class="input" name="preacher" placeholder="예: 홍길동 목사" autocomplete="name">') +
      field('교회·공동체 이름 <em>(선택)</em>', '<input class="input" name="church" placeholder="예: 은혜교회" autocomplete="organization">') +
      '<button class="btn primary block" type="submit">시작하기</button></form>' +
      '<div class="ob-alt"><button class="btn ghost" type="button" data-act="load-sample">' + I('eye') + '예시 계획으로 둘러보기</button>' +
      '<button class="btn ghost" type="button" data-act="pick-restore">' + I('upload') + '백업 파일 불러오기</button></div>' +
      '</div>';
  }

  /* ================================================================ 홈 */
  function home() {
    var app = A(), db = app.db, out = [];
    var box0 = root.Family && Family.peek('planner');
    if (!db.settings.onboarded && !db.plans.length) return band('home') + '<main class="view hm">' + (box0 && box0.items && box0.items.length ? '<button class="notice" type="button" data-act="take-mailbox">' + I('inbox') + '<span><b>설교 워크벤치에서 ' + box0.items.length + '편이 왔습니다.</b> 눌러서 계획으로 받습니다.</span>' + I('right') + '</button>' : '') + onboarding() + '</main>';
    var t = LP.todayISO(), sun = LP.nextSundayISO(t), inf = info(sun);
    var todays = LP.plansOn(db, t).filter(function (p) { return t !== sun; });
    var focus = todays.length ? t : sun, finf = info(focus), fplans = LP.plansOn(db, focus);
    var r = finf.rcl;
    out.push('<section class="panel next-card day-card">' +
      '<div class="nc-top"><span class="tag season">' + esc(LP.dday(focus)) + '</span><span class="nc-date">' + esc(LP.fmtDate(focus)) + '</span></div>' +
      '<h2 class="nc-title">' + dot(finf) + esc(dayLine(finf)) + '</h2>' +
      '<p class="nc-ref">' + esc(finf.cycleName + ' · 전례색 ' + finf.colorName) + (r ? ' · 복음 ' + esc(r.gospel) : '') + '</p>' +
      (fplans.length ? '<ul class="dc-plans">' + fplans.map(function (p) {
        return '<li><a href="#/p/' + esc(p.id) + '"><span class="dc-type">' + esc(p.worshipType) + '</span><b>' + esc(p.title || '제목 미정') + '</b><small>' + esc(p.scripture || '본문 미정') + '</small><span class="dc-end">' + statusTag(p) + meter(p) + '</span></a></li>';
      }).join('') + '</ul>' : '<p class="nc-idea">이 날의 설교 계획이 아직 없습니다.' + (r ? ' 성서정과 본문(' + esc(r.gospel) + ')으로 시작해 보세요.' : '') + '</p>') +
      '<div class="nc-actions">' + (fplans.length ? '<a class="btn primary" href="#/p/' + esc(fplans[0].id) + '">' + I('pen') + '계획 열기</a>' : '<button class="btn primary" type="button" data-act="new-plan" data-date="' + focus + '">' + I('plus') + '계획 만들기</button>') +
      '<a class="btn" href="#/year">' + I('calendar') + '한 해 보기</a></div></section>');

    var box = root.Family && Family.peek('planner');
    if (box && box.items && box.items.length) out.push('<button class="notice" type="button" data-act="take-mailbox">' + I('inbox') + '<span><b>설교 워크벤치에서 ' + box.items.length + '편이 왔습니다.</b> 눌러서 계획에 합칩니다.</span>' + I('right') + '</button>');
    var late = db.plans.filter(function (p) { return LP.lateness(p, pace()); }).sort(LP.byDate);
    if (late.length) {
      out.push(sectionHead('준비를 서두를 설교', '<span class="count">' + late.length + '편</span>'));
      out.push('<ul class="list panel">' + late.slice(0, 4).map(function (p) { return planItem(p); }).join('') + '</ul>');
    }
    var specials = root.Liturgy.upcomingSpecials(LP.now(), 70).filter(function (x) { return x.days > 0; }).slice(0, 5);
    if (specials.length) {
      out.push(sectionHead('다가오는 특별한 날', '<span class="count">10주 안</span>'));
      out.push('<ul class="list panel specials">' + specials.map(function (x) {
        var iso = LP.isoOf(x.date), ps = LP.plansOn(db, iso), p = ps[0];
        return '<li>' + (p ? '<a class="item" href="#/p/' + esc(p.id) + '">' : '<button class="item" type="button" data-act="new-plan" data-date="' + iso + '"' + (x.date.getDay() ? ' data-type="특별 예배"' : '') + '>') +
          dateBlock(iso) + '<span class="main"><span class="title">' + dot(info(iso)) + esc(x.name) + '</span><span class="meta">' + esc(LP.relDay(iso)) + ' · ' + (p ? esc((p.title || '제목 미정') + (ps.length > 1 ? ' 외 ' + (ps.length - 1) + '편' : '')) : '아직 계획 없음') + '</span></span>' +
          '<span class="end">' + (p ? statusTag(p) : '<span class="tag add">' + I('plus', 'sm') + '만들기</span>') + '</span>' + (p ? '</a>' : '</button>') + '</li>';
      }).join('') + '</ul>');
    }
    var gaps = LP.emptySundays(db, 8);
    if (db.plans.length && gaps.length) {
      out.push(sectionHead('주일예배 계획이 빈 날', '<span class="count">8주 안 ' + gaps.length + '번</span>'));
      out.push('<div class="gap-chips">' + gaps.map(function (d) { var x = info(d); return '<button class="chip" type="button" data-act="new-plan" data-date="' + d + '">' + dot(x) + LP.fmtShort(d) + ' <small>' + esc(x.name || x.label) + '</small></button>'; }).join('') + '</div>');
    }
    var lb = db.settings.lastBackupAt;
    if (db.plans.length >= 3 && (!lb || LP.daysAgo(lb.slice(0, 10)) > 14)) out.push('<button class="notice warn" type="button" data-act="backup">' + I('alert') + '<span>' + (lb ? '마지막 백업이 ' + LP.relDay(lb.slice(0, 10)) + '입니다' : '아직 백업한 적이 없습니다') + '. 눌러서 백업 파일을 받아 두세요.</span>' + I('download') + '</button>');
    if (app.installPrompt && !app.ui.installDismissed) out.push('<button class="notice" type="button" data-act="install">' + I('install') + '<span>홈 화면에 설치하면 앱처럼 바로 열립니다</span>' + I('right') + '</button>');
    if (!db.plans.length) out.push(empty('calendar', '아직 계획이 없습니다', '위의 "계획 만들기"로 이번 주일부터 시작하거나, 예시 계획으로 둘러보세요.', '<button class="btn" type="button" data-act="load-sample">' + I('eye') + '예시 계획 넣기</button>'));
    out.push('<p class="saved-note">' + I('lock') + ' 모든 기록은 ' + esc(app.storeLabel()) + '에만 저장됩니다</p>');
    return band('home') + '<main class="view hm">' + out.join('') + '</main>';
  }

  /* ================================================================ 한 해 */
  function year() {
    var app = A(), db = app.db, y = app.ui.year || LP.currentYear(), yd = LP.yearDays(y, mode()), t = LP.todayISO();
    var head = '<div class="year-nav"><button class="icon-btn" type="button" data-act="year-move" data-v="-1" aria-label="지난 해">' + I('left') + '</button>' +
      '<div><b>교회력 ' + y + '년 · ' + esc(yd.cycleName) + '</b><small>' + esc(LP.fmtDate(yd.start)) + ' – ' + esc(LP.fmtDate(yd.end)) + '</small></div>' +
      '<button class="icon-btn" type="button" data-act="year-move" data-v="1" aria-label="다음 해">' + I('right') + '</button></div>' +
      (y !== LP.currentYear() ? '<button class="btn block" type="button" data-act="year-today">' + I('calendar') + '올해로</button>' : '') +
      '<div class="season-jump">' + yd.groups.map(function (g, i) { return '<a href="#yg-' + i + '" data-act="jump" data-v="yg-' + i + '"><i style="background:' + g.tint + '"></i>' + esc(g.name) + '</a>'; }).join('') + '</div>';
    var body = yd.groups.map(function (g, gi) {
      return '<section class="year-sec" id="yg-' + gi + '"><div class="sec-head"><h2><i class="sdot" style="background:' + g.tint + '"></i>' + esc(g.name) + '</h2><span class="count">' + LP.fmtShort(g.days[0].iso) + ' – ' + LP.fmtShort(g.days[g.days.length - 1].iso) + '</span></div>' +
        '<ol class="panel ydays">' + g.days.map(function (d) {
          var ps = LP.plansOn(db, d.iso), past = d.iso < t, isNext = d.iso === LP.nextSundayISO(t);
          return '<li class="yday' + (past ? ' past' : '') + (isNext ? ' this' : '') + (d.sunday ? '' : ' weekday') + '"><div class="yd-date"><b>' + LP.fmtShort(d.iso) + '</b><small>' + LP.WD[LP.parseISO(d.iso).getDay()] + '</small></div>' +
            '<div class="yd-main"><p class="yd-name">' + dot(d) + esc(dayLine(d)) + '</p>' + (d.rcl ? '<p class="yd-rcl">' + esc(d.rcl.gospel) + '</p>' : '') +
            (ps.length ? '<div class="yd-plans">' + ps.map(function (p) { return '<a class="yd-plan st-' + p.status + '" href="#/p/' + esc(p.id) + '"><b>' + esc(p.title || '제목 미정') + '</b><small>' + esc(p.worshipType + (p.scripture ? ' · ' + p.scripture : '')) + '</small></a>'; }).join('') + '</div>' : '') + '</div>' +
            (past ? '' : '<button class="icon-btn yd-add" type="button" data-act="new-plan" data-date="' + d.iso + '"' + (d.sunday ? '' : ' data-type="특별 예배"') + ' aria-label="' + LP.fmtShort(d.iso) + ' 계획 더하기">' + I('plus') + '</button>') + '</li>';
        }).join('') + '</ol></section>';
    }).join('');
    return page(band('bar', '한 해', ''), head + body);
  }

  /* ================================================================ 계획표 */
  function plans() {
    var app = A(), db = app.db, u = app.ui.list;
    var list = LP.filterPlans(db, u);
    var head = '<div class="toolbar"><label class="search">' + I('search') + '<input class="input" id="list-q" type="search" value="' + esc(u.q) + '" placeholder="제목·본문·절기 검색" aria-label="계획 검색"></label></div>' +
      '<div class="filters"><select class="select" data-act-change="list-type" aria-label="예배"><option value="">모든 예배</option>' + LP.allTypes(db).map(function (x) { return '<option' + (x === u.type ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' +
      (db.series.length ? '<select class="select" data-act-change="list-series" aria-label="시리즈"><option value="">모든 시리즈</option>' + db.series.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === u.series ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' : '') + '</div>' +
      '<div class="chips status-chips">' + [{ v: '', label: '전체' }].concat(LP.STATUS).map(function (s) { return '<button type="button" class="chip" data-act="list-status" data-v="' + s.v + '" aria-pressed="' + (u.status === s.v) + '">' + esc(s.label) + '</button>'; }).join('') +
      '<button type="button" class="chip" data-act="list-past" aria-pressed="' + !!u.past + '">지난 계획도</button></div>';
    var body;
    if (!db.plans.length) body = empty('calendar', '아직 계획이 없습니다', '"새 계획"으로 시작하거나 예시 계획으로 둘러보세요.', '<button class="btn primary" type="button" data-act="new-plan">' + I('plus') + '새 계획</button>');
    else if (!list.length) body = empty('search', '찾는 계획이 없습니다', '검색어나 거르기를 바꿔 보세요.', '<button class="btn" type="button" data-act="list-clear">거르기 지우기</button>');
    else {
      var groups = [], cur = null;
      list.forEach(function (p) { var m = p.date.slice(0, 7); if (!cur || cur.m !== m) { cur = { m: m, items: [] }; groups.push(cur); } cur.items.push(p); });
      body = groups.map(function (g) { return sectionHead(Number(g.m.slice(0, 4)) + '년 ' + Number(g.m.slice(5)) + '월', '<span class="count">' + g.items.length + '편</span>') + '<ul class="list panel">' + g.items.map(function (p) { return planItem(p); }).join('') + '</ul>'; }).join('');
    }
    return page(band('bar', '설교 계획', '', '<button class="band-add" type="button" data-act="new-plan">' + I('plus') + '새 계획</button>'), head + body);
  }

  /* ================================================================ 시리즈 */
  function seriesList() {
    var db = A().db, out = [];
    out.push('<div class="plan-actions"><button class="btn primary" type="button" data-act="series-plan">' + I('layers') + '시리즈 계획 세우기</button>' +
      '<button class="btn" type="button" data-act="expo-plan">' + I('book') + '연속 강해 나누기</button></div>');
    if (!db.series.length) out.push(empty('layers', '아직 시리즈가 없습니다', '"시리즈 계획 세우기"로 여러 주의 설교 자리를 한 번에 만들거나, "연속 강해 나누기"로 성경 한 권을 장별로 나눕니다.', ''));
    else out.push('<ul class="series-cards">' + db.series.map(function (s) {
      var st = LP.seriesStats(db, s), pct = st.count ? Math.round(st.done / st.count * 100) : 0;
      return '<li><a class="panel series-card" href="#/series/' + esc(s.id) + '" style="--sc:' + s.color + '"><b>' + esc(s.name) + '</b>' +
        '<span class="meta">' + st.count + '편' + (st.count ? ' · ' + esc(LP.fmtShort(st.from)) + ' – ' + esc(LP.fmtShort(st.to)) : '') + '</span>' +
        (s.note ? '<span class="note">' + esc(s.note) + '</span>' : '') +
        '<span class="sbar" role="img" aria-label="진행 ' + pct + '%"><i style="width:' + pct + '%"></i></span><small>지난·완료 ' + st.done + ' / ' + st.count + '</small></a></li>';
    }).join('') + '</ul>');
    var none = db.plans.filter(function (p) { return !p.seriesId && p.date >= LP.todayISO(); }).sort(LP.byDate);
    if (none.length) { out.push(sectionHead('시리즈에 묶이지 않은 계획', '<span class="count">' + none.length + '편</span>')); out.push('<ul class="list panel">' + none.slice(0, 8).map(function (p) { return planItem(p); }).join('') + '</ul>'); }
    return page(band('bar', '시리즈', ''), out.join(''));
  }
  function seriesDetail(s) {
    var db = A().db, st = LP.seriesStats(db, s);
    return page(band('bar', esc(s.name), '#/series', '<button class="icon-btn" type="button" data-act="series-edit" data-id="' + esc(s.id) + '" aria-label="시리즈 고치기">' + I('edit') + '</button>'),
      '<section class="panel pad series-head" style="--sc:' + s.color + '"><p>' + (s.note ? esc(s.note) : '<span class="hint">시리즈 설명이 없습니다.</span>') + '</p><p class="meta">' + st.count + '편 · 지난·완료 ' + st.done + '</p></section>' +
      '<div class="plan-actions"><button class="btn" type="button" data-act="new-plan" data-series="' + esc(s.id) + '" data-date="' + (st.to ? LP.addDays(st.to, 7) : '') + '">' + I('plus') + '이 시리즈에 한 편 더</button></div>' +
      (st.count ? '<ul class="list panel">' + st.plans.map(function (p) { return planItem(p); }).join('') + '</ul>' : empty('calendar', '아직 계획이 없습니다', '"한 편 더"로 더하세요.', '')) +
      '<button class="btn danger block" type="button" data-act="series-del" data-id="' + esc(s.id) + '">' + I('trash') + '시리즈 지우기 (계획은 남김)</button>');
  }

  /* ================================================================ 계획 편집 */
  function editor(p) {
    var db = A().db, inf = info(p.date), r = inf.rcl, types = LP.allTypes(db);
    if (types.indexOf(p.worshipType) < 0) types = types.concat([p.worshipType]);
    var dayCard = '<section class="panel day-info" style="--lc:' + inf.colorHex + '"><div class="di-top"><span class="tag season">' + esc(LP.dday(p.date)) + '</span><span>' + esc(LP.fmtDate(p.date)) + '</span></div>' +
      '<p class="di-name">' + dot(inf) + esc(dayLine(inf)) + '</p><p class="di-meta">' + esc(inf.season + ' · ' + inf.cycleName + ' · 전례색 ' + inf.colorName) + '</p></section>';
    var basics = '<section class="panel form-panel">' +
      '<div class="row2">' + field('날짜', input('p.date', p.id, p.date, '', '', 'date')) +
      field('예배', '<select class="select"' + attrs('p.worshipType', p.id) + '>' + types.map(function (x) { return '<option' + (x === p.worshipType ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>') + '</div>' +
      '<div class="field"><span>준비 단계</span>' + seg('status', p.status, LP.STATUS.map(function (s) { return { v: s.v, label: s.label }; }), ' data-id="' + esc(p.id) + '"') + '</div>' +
      field('제목', input('p.title', p.id, p.title, '나중에 정해도 됩니다')) +
      field('본문', input('p.scripture', p.id, p.scripture, '예: 누가복음 1:26-38')) +
      '<div class="row2">' + field('설교자', input('p.preacher', p.id, p.preacher, db.settings.preacher || '설교자')) +
      field('시리즈', '<select class="select"' + attrs('p.seriesId', p.id) + '><option value="">없음</option>' + db.series.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === p.seriesId ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>') + '</div>' +
      '</section>';
    var rcl = sectionHead('성서정과 <small>' + esc(inf.cycleName) + '</small>') + (r ? '<section class="panel rcl">' + LP.Lectionary.PARTS.map(function (x) {
      var used = p.scripture.indexOf(r[x.k]) >= 0;
      return '<div class="rcl-row"><span class="rl">' + x.label + '</span><span class="rt">' + esc(r[x.k]) + '</span><button class="btn small' + (used ? ' done' : '') + '" type="button" data-act="rcl-apply" data-id="' + esc(p.id) + '" data-v="' + x.k + '"' + (used ? ' disabled' : '') + '>' + (used ? I('check', 'sm') + '넣음' : '넣기') + '</button></div>';
    }).join('') + (r.note ? '<p class="hint">' + esc(r.note) + '</p>' : '') +
      '<button class="btn block" type="button" data-act="rcl-apply" data-id="' + esc(p.id) + '" data-v="all">' + I('book') + '네 본문을 모두 본문 칸에</button></section>'
      : '<p class="hint pad">' + (inf.sunday ? '이 주일은 큰 절기가 아니어서 여기 담긴 성서정과 본문이 없습니다. 본문을 자유롭게 정하세요.' : '평일 예배입니다. 본문을 자유롭게 정하세요.') + '</p>');
    var checks = prepSection(p) + orderSection(p);
    var notes = sectionHead('메모') + '<section class="panel form-panel">' +
      field('핵심 메시지 <em>(한 문장)</em>', textarea('p.bigIdea', p.id, p.bigIdea, '이 설교로 꼭 전하고 싶은 한 문장', 2)) +
      field('연구 메모', textarea('p.notes', p.id, p.notes, '원어, 배경, 참고할 책…', 4)) +
      field('찬양·찬송 메모', textarea('p.music', p.id, p.music, '찬양팀에 알릴 곡, 특송…', 2)) + '</section>';
    var acts = '<section class="panel form-panel editor-acts">' +
      '<button class="btn block" type="button" data-act="plan-send" data-id="' + esc(p.id) + '">' + I('send') + '설교 워크벤치로 보내기</button>' +
      '<button class="btn block" type="button" data-act="plan-bulletin" data-id="' + esc(p.id) + '">' + I('send') + '주보 만들기로 보내기</button>' +
      '<button class="btn block" type="button" data-act="plan-share" data-id="' + esc(p.id) + '">' + I('message') + '안내 문구 보내기 (카톡)</button>' +
      '<button class="btn block" type="button" data-act="plan-dup" data-id="' + esc(p.id) + '">' + I('copy') + '다음 주로 복제</button>' +
      '<button class="btn danger block" type="button" data-act="plan-del" data-id="' + esc(p.id) + '">' + I('trash') + '이 계획 지우기</button></section>';
    return page(band('bar', esc(p.title || '제목 미정'), A().ui.back || '#/plans'), '<div class="editor-cols"><div>' + dayCard + basics + rcl + '</div><div>' + checks + notes + acts + '</div></div>');
  }
  /* 예배 준비: 거꾸로 세는 일정과 체크를 한곳에 */
  function prepSection(p) {
    var sch = LP.prepSchedule(p, pace()), done = sch.filter(function (x) { return x.done; }).length;
    var rows = sch.map(function (x) {
      var d = LP.parseISO(x.due), when = (d.getMonth() + 1) + '/' + d.getDate() + ' ' + LP.WD[d.getDay()] + ' · D-' + x.offset;
      var badge = x.done ? '' : x.overdue ? '<span class="tag late-tag">늦음</span>' : x.today ? '<span class="tag today-tag">오늘</span>' : '';
      return '<label class="check-row prep-row' + (x.overdue ? ' overdue' : '') + (x.today ? ' due-today' : '') + '"><input type="checkbox" data-act-change="' + (x.k === 'rehearsal' ? 'prep-done' : 'check') + '" data-id="' + esc(p.id) + '" data-v="' + x.k + '"' + (x.done ? ' checked' : '') + '>' +
        '<span class="pr-main"><span>' + esc(x.label) + '</span><small>' + esc(when) + '</small></span>' + badge + '</label>';
    }).join('');
    return sectionHead('예배 준비 <small>거꾸로 세는 일정</small>', '<span class="count">' + done + ' / ' + sch.length + '</span>') +
      '<section class="panel checks">' + rows + '<p class="hint prep-hint">설교일에서 거꾸로 센 마감일입니다 (' + (pace() === 'early' ? '여유 있게' : '기본') + '). 마지막 줄을 체크하면 준비 단계가 "완료"가 됩니다. 더보기 → 설정 → 준비 일정에서 바꿉니다.</p></section>';
  }
  /* 최근 4주 안에 부른 찬송 알림 */
  function orderWarn(p) {
    var reps = LP.hymnRepeats(A().db, p, 4);
    return reps.length ? '<div class="ord-warn" role="note">' + I('alert', 'sm') + '<div><b>최근 4주 안에 부른 찬송</b><ul>' + reps.map(function (r) {
      return '<li>' + esc(r.num) + '장 — ' + r.uses.map(function (u) { return '<a href="#/p/' + esc(u.id) + '">' + esc(LP.fmtShort(u.date) + ' ' + u.worshipType) + '</a>'; }).join(', ') + '</li>';
    }).join('') + '</ul></div></div>' : '';
  }
  /* 예배 순서 · 담당자 */
  function orderSection(p) {
    var db = A().db, o = p.order || [], pid = esc(p.id);
    var head = sectionHead('예배 순서 · 담당자', o.length ? '<span class="count">' + o.length + '개</span>' : '');
    var leader = '<div class="field"><span>사회</span>' + input('p.leader', p.id, p.leader, '예: 김예시 장로') + '</div>';
    if (!o.length) {
      var prev = LP.lastOrderPlan(db, p), rec = LP.templateFor(p.worshipType);
      return head + '<section class="panel form-panel order-empty">' + leader +
        '<p class="hint">예배 순서와 맡은 분을 적어 두면 "예배 순서 예정표"(인쇄·카톡)로 나갑니다. 찬송은 번호만 적습니다.</p>' +
        '<div class="ord-start">' + LP.ORDER_TEMPLATES.map(function (t) {
          return '<button class="btn' + (t.v === rec ? ' primary' : '') + '" type="button" data-act="ord-template" data-id="' + pid + '" data-v="' + t.v + '">' + I('list') + t.label + ' 순서로 시작</button>';
        }).join('') +
        (prev ? '<button class="btn" type="button" data-act="ord-copy" data-id="' + pid + '">' + I('copy') + '지난 순서 복사 <small>' + esc(LP.fmtShort(prev.date) + ' ' + prev.worshipType) + '</small></button>' : '') +
        '<button class="btn ghost" type="button" data-act="ord-add" data-id="' + pid + '">' + I('plus') + '빈 순서 하나</button></div></section>';
    }
    var warn = '<div class="ord-warn-box" aria-live="polite">' + orderWarn(p) + '</div>';
    var kinds = LP.ORDER_KINDS;
    var rows = o.map(function (x, i) {
      var k = LP.orderKind(x.kind), at = ' data-id="' + pid + '" data-oid="' + esc(x.id) + '"';
      var ph = x.kind === 'sermon' ? (p.title || '설교 제목') : x.kind === 'reading' ? (p.scripture || '본문') : '내용 (선택)';
      return '<li class="ord-row k-' + x.kind + '"><div class="ord-top"><span class="ord-no">' + (i + 1) + '</span>' +
        '<select class="select ord-kind" data-bind="o.kind"' + at + ' aria-label="' + (i + 1) + '번째 순서 종류">' + kinds.map(function (c) { return '<option value="' + c.k + '"' + (c.k === x.kind ? ' selected' : '') + '>' + esc(c.label) + '</option>'; }).join('') + '</select>' +
        (k && k.num ? '<label class="ord-num"><input class="input" inputmode="numeric" pattern="[0-9]*" maxlength="4" data-bind="o.num"' + at + ' value="' + esc(x.num) + '" aria-label="' + esc(k.label) + ' 번호"><span>' + k.num + '</span></label>' : '') +
        '<span class="ord-move"><button class="icon-btn" type="button" data-act="ord-up"' + at + ' aria-label="위로"' + (i ? '' : ' disabled') + '>' + I('up') + '</button>' +
        '<button class="icon-btn" type="button" data-act="ord-down"' + at + ' aria-label="아래로"' + (i < o.length - 1 ? '' : ' disabled') + '>' + I('down') + '</button>' +
        '<button class="icon-btn" type="button" data-act="ord-del"' + at + ' aria-label="이 순서 빼기">' + I('x') + '</button></span></div>' +
        '<div class="ord-bot"><input class="input" data-bind="o.text"' + at + ' value="' + esc(x.text) + '" placeholder="' + esc(ph) + '" aria-label="내용">' +
        '<input class="input" data-bind="o.person"' + at + ' value="' + esc(x.person) + '" placeholder="맡은 분" aria-label="맡은 분"></div></li>';
    }).join('');
    return head + '<section class="panel form-panel order-panel">' + leader + warn + '<ol class="ord-list">' + rows + '</ol>' +
      '<div class="ord-tools"><button class="btn" type="button" data-act="ord-add" data-id="' + pid + '">' + I('plus') + '순서 더하기</button>' +
      '<button class="btn ghost" type="button" data-act="ord-clear" data-id="' + pid + '">' + I('trash') + '순서 비우기</button></div>' +
      '<p class="hint">찬송가 장·교독문은 번호만 적습니다(가사는 적지 않습니다).</p></section>';
  }

  /* ================================================================ 내보내기 */
  var RANGES = [{ v: 'next4', label: '다가오는 4주' }, { v: 'quarter', label: '3달' }, { v: 'year', label: '교회력 한 해' }, { v: 'all', label: '전체' }];
  function rangePlans(db, v) {
    var t = LP.todayISO(), Li = root.Liturgy;
    if (v === 'next4') return LP.plansBetween(db, t, LP.addDays(t, 28));
    if (v === 'quarter') return LP.plansBetween(db, t, LP.addDays(t, 91));
    if (v === 'year') { var y = A().ui.year || LP.currentYear(); return LP.plansBetween(db, LP.isoOf(Li.advent1(y - 1)), LP.addDays(LP.isoOf(Li.advent1(y)), -1)); }
    return db.plans.slice().sort(LP.byDate);
  }
  function rangeTitle(v) {
    if (v === 'year') { var y = A().ui.year || LP.currentYear(); return '교회력 ' + y + '년 설교 계획'; }
    return { next4: '다가오는 4주 설교 계획', quarter: '앞으로 3달 설교 계획', all: '설교 계획 전체' }[v];
  }
  function exportView() {
    var app = A(), db = app.db, v = app.ui.exp, list = rangePlans(db, v);
    return page(band('bar', '내보내기', '#/more'),
      '<div class="field"><span>어느 기간을</span>' + seg('exp-range', v, RANGES) + '</div>' +
      '<p class="hint">' + esc(rangeTitle(v)) + ' · ' + list.length + '편</p>' +
      (list.length ? '<ul class="list panel">' +
        btnRow('exp-share', 'message', '단톡방 안내 문구', '날짜·절기·예배·제목·본문만 (메모는 빠짐)') +
        btnRow('exp-md', 'file', '옵시디언 노트 (.md)', '표 + 한 편씩 · 체크리스트 · 성서정과') +
        btnRow('exp-print', 'print', 'A4로 인쇄 · PDF', '교역자 회의·당회 보고용 표') +
        btnRow('exp-ics', 'calendar', '캘린더 파일 (.ics)', '구글·애플·아웃룩 캘린더에 종일 일정으로') +
        '</ul>' : empty('calendar', '이 기간에 계획이 없습니다', '기간을 바꿔 보세요.', '')) + orderExport());
  }
  /* 예배 순서 예정표 (N주) · 찬송 사용 횟수 */
  function orderPlans(db) {
    var u = A().ui, t = LP.todayISO();
    return LP.plansBetween(db, t, LP.addDays(t, u.ordWeeks * 7 - 1)).filter(function (p) { return p.worshipType === u.ordType; });
  }
  function orderTitle() { var u = A().ui; return '예배 순서 예정표 · ' + u.ordType + ' ' + u.ordWeeks + '주'; }
  function orderExport() {
    var app = A(), db = app.db, u = app.ui, list = orderPlans(db), t = LP.todayISO();
    var types = LP.allTypes(db).filter(function (x) { return x === u.ordType || db.plans.some(function (p) { return p.worshipType === x; }); });
    if (types.indexOf(u.ordType) < 0) types.unshift(u.ordType);
    var withOrder = list.filter(function (p) { return (p.order && p.order.length) || p.leader; }).length;
    var counts = LP.hymnCounts(db, LP.addDays(t, -364), LP.addDays(t, 28)).slice(0, 12);
    return sectionHead('예배 순서 예정표') +
      '<section class="panel form-panel"><div class="row2"><div class="field"><span>몇 주</span>' + seg('ord-weeks', u.ordWeeks, [{ v: 4, label: '4주' }, { v: 5, label: '5주' }]) + '</div>' +
      field('예배', '<select class="select" data-act-change="ord-type">' + types.map(function (x) { return '<option' + (x === u.ordType ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>') + '</div>' +
      '<p class="hint">' + list.length + '번 중 순서·담당자를 적은 것 ' + withOrder + '번 · 사회·대표기도·봉헌기도·찬송 번호·본문·설교 제목만 나갑니다 (메모는 빠짐).</p></section>' +
      (list.length ? '<ul class="list panel">' + btnRow('ord-print', 'print', '예정표 A4로 인쇄 · PDF', '날짜·절기 / 사회 / 대표기도 / 봉헌기도 / 찬송 / 본문 / 설교 제목') +
        btnRow('ord-share', 'message', '예정표 단톡방 문구', '이름과 번호만') + '</ul>' : '<p class="hint pad">이 기간에 ' + esc(u.ordType) + ' 계획이 없습니다.</p>') +
      sectionHead('많이 부른 찬송', '<span class="count">지난 1년 + 다가오는 4주</span>') +
      (counts.length ? '<section class="panel pad"><ol class="hymn-counts">' + counts.map(function (c) { return '<li><b>' + esc(c.num) + '장</b><span>' + c.count + '번</span><small>마지막 ' + esc(LP.fmtShort(c.last)) + '</small></li>'; }).join('') + '</ol></section>'
        : '<p class="hint pad">예배 순서에 찬송 번호를 적으면 여기서 많이 부른 찬송을 셉니다.</p>');
  }

  /* ================================================================ 설교 워크벤치와 주고받기 */
  function exchange() {
    var app = A(), db = app.db, t = LP.todayISO(), up = LP.plansBetween(db, LP.addDays(t, -7), LP.addDays(t, 91));
    var near = !!(root.Family && Family.here()), box = root.Family && Family.peek('planner');
    return page(band('bar', '다른 앱과 주고받기', '#/more'),
      '<p class="hint pad">계획한 설교를 <b>설교 워크벤치</b>(3호)로 보내면 설교 준비 칸이 만들어집니다. 워크벤치에서 준비한 설교를 받으면 제목·본문과 준비 단계가 이곳 계획에 맞춰집니다.</p>' +
      sectionHead('보내기', '<span class="count">앞으로 3달 ' + up.length + '편</span>') +
      '<section class="panel form-panel">' +
      (near ? '<button class="btn primary block" type="button" data-act="send-near">' + I('send') + '이 기기의 설교 워크벤치로 바로 보내기</button>' : '') +
      '<button class="btn block" type="button" data-act="send-file">' + I('share') + '파일로 보내기 (.plan.json)</button>' +
      '<p class="hint">' + (near ? '바로 보내기는 같은 휴대폰·같은 브라우저의 설교 워크벤치가 다음에 열릴 때 받습니다. ' : '') + '파일은 다른 기기나 동료 목회자에게 보낼 때 씁니다. 연구 메모·찬양 메모는 보내지 않습니다.</p></section>' +
      sectionHead('받기') +
      '<section class="panel form-panel">' +
      (box && box.items && box.items.length ? '<button class="btn primary block" type="button" data-act="take-mailbox">' + I('inbox') + '설교 워크벤치에서 온 ' + box.items.length + '편 받기</button>' : '') +
      '<label class="btn block file-btn">' + I('upload') + '파일에서 받기 (.plan.json)<input type="file" accept=".json,application/json" data-act-change="import" hidden></label>' +
      '<p class="hint">설교 워크벤치 → 계획 → "플래너로 보내기"로 만든 파일을 고르세요.</p></section>' +
      (near ? '<a class="btn block" href="../sermon/">' + I('book') + '설교 워크벤치 열기</a>' : '') +
      sectionHead('주보 만들기로 보내기', '<span class="count">앞으로 4주 ' + LP.bulletinPlans(db).length + '번</span>') +
      '<section class="panel form-panel">' +
      (near ? '<button class="btn primary block" type="button" data-act="bulletin-near">' + I('send') + '이 기기의 주보 만들기로 바로 보내기</button>' : '') +
      '<button class="btn block" type="button" data-act="bulletin-file">' + I('share') + '파일로 보내기 (.service.json)</button>' +
      '<p class="hint">설교 제목·본문, 예배 순서와 맡은 분이 갑니다. 핵심 메시지와 메모는 보내지 않습니다.</p></section>');
  }

  /* ================================================================ 더보기 */
  function familyHtml(current) {
    var list = root.Family ? Family.others(current) : [];
    if (!list.length) return '';
    return sectionHead('다른 교회 앱') + '<ul class="list panel family">' + list.map(function (a) {
      return '<li><a class="item" href="' + a.href + '"><img class="fam-ico" src="' + a.icon + '" alt=""><span class="main"><span class="title">' + esc(a.name) + '</span><span class="meta">' + esc(a.who) + '</span></span><span class="end">' + I('right') + '</span></a></li>';
    }).join('') + '</ul>';
  }
  function more() {
    var app = A();
    return page(band('bar', '더보기', ''),
      '<ul class="list panel">' +
      row('#/export', 'share', '내보내기', '단톡 문구 · 옵시디언 · A4 인쇄 · 캘린더 · 예배 순서 예정표') +
      row('#/exchange', 'send', '다른 앱과 주고받기', '설교 워크벤치 · 주보 만들기') +
      row('#/settings', 'sliders', '설정', '설교자 · 예배 이름 · 글자 크기 · 색 · 준비 일정') +
      row('#/data', 'database', '데이터', '백업 · 복원 · 초안 파일 불러오기') +
      row('#/help', 'help', '도움말', '자주 묻는 질문') + '</ul>' +
      (app.installPrompt ? '<ul class="list panel"><li><button class="item" type="button" data-act="install"><span class="ico">' + I('install') + '</span><span class="main"><span class="title">홈 화면에 설치</span><span class="meta">앱처럼 열고, 인터넷 없이도 씁니다</span></span></button></li></ul>' : '') +
      (root.Family ? Family.listHtml('planner', I) : '') +
      '<p class="saved-note">절기 설교 플래너 ' + esc(app.VERSION) + ' · 피클 목회 앱 5호</p>');
  }
  function settings() {
    var s = A().db.settings;
    return page(band('bar', '설정', '#/more'),
      '<section class="panel form-panel">' +
      field('설교자', '<input class="input"' + attrs('settings.preacher', '') + ' value="' + esc(s.preacher) + '" placeholder="새 계획에 자동으로 들어갑니다">') +
      field('교회·공동체', '<input class="input"' + attrs('settings.church', '') + ' value="' + esc(s.church) + '" placeholder="인쇄·안내 문구 머리에 들어갑니다">') +
      '</section>' +
      sectionHead('예배 이름') +
      '<section class="panel form-panel"><p class="hint">기본: ' + esc(LP.WORSHIP_TYPES.join(' · ')) + '</p>' +
      (s.types.length ? '<div class="chips">' + s.types.map(function (x) { return '<button class="chip" type="button" data-act="type-del" data-v="' + esc(x) + '" aria-label="' + esc(x) + ' 지우기">' + esc(x) + ' ' + I('x', 'sm') + '</button>'; }).join('') + '</div>' : '') +
      '<div class="add-row"><input class="input" id="type-new" placeholder="예: 청년부 예배, 금요 찬양의 밤" maxlength="20"><button class="btn" type="button" data-act="type-add">' + I('plus') + '더하기</button></div></section>' +
      sectionHead('보기') +
      '<section class="panel form-panel"><div class="field"><span>화면</span>' + seg('theme', s.theme, [{ v: 'auto', label: '밝게' }, { v: 'dark', label: '어둡게' }, { v: 'device', label: '기기 설정' }]) + '</div>' +
      '<div class="field"><span>글자 크기</span>' + seg('font', s.fontScale, [{ v: 1, label: '보통' }, { v: 1.12, label: '크게' }, { v: 1.25, label: '아주 크게' }, { v: 1.4, label: '가장 크게' }]) + '</div>' +
      '<div class="field"><span>교회력 표시</span>' + seg('season-mode', s.seasonMode, [{ v: 'creation', label: '창조절 포함' }, { v: 'general', label: '일반' }, { v: 'fixed', label: '숨기기' }]) + '</div>' +
      '<p class="hint">창조절 포함: 9월 첫 주일부터 대림절 전까지를 창조절로 셉니다.</p></section>' +
      sectionHead('준비 일정') +
      '<section class="panel form-panel"><div class="field"><span>설교일에서 거꾸로 세기</span>' + seg('prep-pace', s.prepPace, [{ v: 'normal', label: '기본' }, { v: 'early', label: '여유 있게' }]) + '</div>' +
      '<p class="hint">' + esc(LP.PREP_STEPS.map(function (x) { return x.label + ' D-' + (s.prepPace === 'early' ? x.early : x.normal); }).join(' · ')) + '</p>' +
      '<p class="hint">주일 설교 기준 기본: 월 본문 확정 · 수 주해 · 금 원고 · 토 리허설. "여유 있게"는 하루~사흘 일찍 잡습니다. 홈의 "준비를 서두를 설교"도 이 일정을 따릅니다.</p></section>');
  }
  function data() {
    var app = A(), db = app.db, s = db.settings;
    return page(band('bar', '데이터', '#/more'),
      '<section class="panel data-sum three"><div><b>' + db.plans.length + '</b><span>계획</span></div><div><b>' + db.series.length + '</b><span>시리즈</span></div><div><b>' + db.plans.filter(function (p) { return p.status === 'done'; }).length + '</b><span>완료</span></div></section>' +
      '<p class="hint">' + I('lock') + ' 저장 위치: ' + esc(app.storeLabel()) + (s.lastBackupAt ? ' · 마지막 백업 ' + esc(LP.relDay(s.lastBackupAt.slice(0, 10))) : '') + '</p>' +
      sectionHead('백업') +
      '<section class="panel form-panel"><button class="btn primary block" type="button" data-act="backup">' + I('download') + '백업 파일 받기</button>' +
      '<label class="btn block file-btn">' + I('upload') + '백업에서 복원<input type="file" accept=".json,application/json" data-act-change="restore" hidden></label>' +
      '<p class="hint">초안(한 파일짜리 플래너)에서 받은 JSON 백업도 그대로 열립니다.</p></section>' +
      sectionHead('처음으로') +
      '<section class="panel form-panel"><button class="btn block" type="button" data-act="load-sample">' + I('eye') + '예시 계획 넣기</button>' +
      '<button class="btn danger block" type="button" data-act="reset">' + I('trash') + '모든 기록 지우기</button></section>');
  }
  function help() {
    var faq = [
      ['가·나·다해는 어떻게 정하나요?', '대림절 첫 주일에 새 교회력 해가 시작됩니다. 그 해가 끝나는 해를 3으로 나눈 나머지가 1이면 가해, 2면 나해, 0이면 다해입니다. 예: 2026년 대림절부터 2027년 11월까지는 나해입니다.'],
      ['성서정과 본문은 어디서 왔나요?', '개정공동성서정과(RCL)의 큰 절기 33개 주일·축일 본문을 가·나·다해별로 담았습니다. 본문 위치만 있고 번역문은 없습니다. 성령강림절 후 평범한 주일은 담겨 있지 않으니 자유롭게 정하세요.'],
      ['한국 교회 기념 주일은?', '신년감사주일(1월 첫 주일), 삼일절 기념주일(3월 1일에 가장 가까운 주일), 어린이주일·어버이주일(5월 첫째·둘째 주일), 맥추감사주일(7월 첫 주일), 광복절 기념주일, 종교개혁주일(10월 마지막 주일), 추수감사주일(11월 셋째 주일), 성서주일(12월 둘째 주일)을 셉니다. 교회마다 다르면 그 날짜에 계획을 직접 잡으세요.'],
      ['설교 워크벤치와 어떻게 이어지나요?', '더보기 → 설교 워크벤치와 주고받기. 보내면 워크벤치에 설교 준비 칸이 생기고, 워크벤치에서 "플래너로 보내기"를 하면 이곳 계획의 제목·본문·준비 단계가 맞춰집니다. 같은 주소에서 설치해 쓰면 파일 없이 바로 주고받습니다.'],
      ['우리 교회 예배 이름을 쓰려면?', '더보기 → 설정 → 예배 이름에서 "청년부 예배"처럼 더하세요. 계획을 만들 때 고를 수 있습니다.'],
      ['인터넷이 없어도 되나요?', '네. 한 번 열면 기기에 저장되어 비행기 모드에서도 열립니다. 기록도 기기 안에만 있습니다.'],
      ['다른 기기로 옮기려면?', '더보기 → 데이터 → 백업 파일 받기. 그 파일을 다른 기기에서 "백업에서 복원"으로 여세요.'],
      ['예배 순서와 맡은 분은 어디에 적나요?', '계획 편집 화면 → 예배 순서 · 담당자. "주일 낮 예배 순서로 시작"이나 "지난 순서 복사"를 누르고 찬송 번호와 맡은 분을 적으세요. 최근 4주 안에 부른 찬송이면 알려 줍니다. 더보기 → 내보내기 → 예배 순서 예정표에서 4주·5주치를 인쇄하거나 단톡방에 보냅니다.'],
      ['성경 한 권을 연속 강해하려면?', '시리즈 → 연속 강해 나누기. 성경과 장 범위, 첫 날, 한 편에 몇 장을 고르면 날짜별 미리보기가 나옵니다. 부활절·성탄절 같은 큰 절기와 한국 교회 기념 주일, 이미 계획이 있는 날은 건너뛸 수 있습니다.'],
      ['준비 일정(D-6, D-4…)은 무엇인가요?', '설교일에서 거꾸로 센 마감일입니다. 기본은 월요일 본문 확정, 수요일 주해, 금요일 원고, 토요일 리허설입니다. 마감이 지난 단계는 빨갛게 보이고, 홈의 "준비를 서두를 설교"에도 나옵니다. 더보기 → 설정 → 준비 일정에서 "여유 있게"로 바꿀 수 있습니다.'],
      ['교역자 회의에 출력하려면?', '더보기 → 내보내기 → 기간(3달·교회력 한 해) → A4로 인쇄. PDF로 저장할 수도 있습니다.']
    ];
    return page(band('bar', '도움말', '#/more'), '<section class="panel faq">' + faq.map(function (f) { return '<details><summary>' + esc(f[0]) + I('down') + '</summary><p>' + esc(f[1]) + '</p></details>'; }).join('') + '</section>');
  }

  LP.Views = { band: band, home: home, year: year, plans: plans, seriesList: seriesList, seriesDetail: seriesDetail, editor: editor, exportView: exportView,
    exchange: exchange, more: more, settings: settings, data: data, help: help, field: field, seg: seg, rangePlans: rangePlans, rangeTitle: rangeTitle, dayLine: dayLine, orderPlans: orderPlans, orderTitle: orderTitle, orderWarn: orderWarn, familyHtml: familyHtml };
})(typeof window !== 'undefined' ? window : globalThis);

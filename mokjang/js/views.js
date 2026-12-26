/* =========================================================================
   목장 수첩 2.3 — views (화면 HTML 문자열)
   모든 사용자 입력은 esc()를 거칩니다. data-act = 클릭 동작, data-bind = 입력 저장.
   ========================================================================= */
(function (root) {
  'use strict';
  var MJ = root.MJ, esc = MJ.esc, I = MJ.icon;
  var A = function () { return MJ.App; };

  function av(m, cls) {
    if (m.photo) return '<span class="av photo' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><img src="' + esc(m.photo) + '" alt=""></span>';
    return '<span class="av' + (cls ? ' ' + cls : '') + '" style="background:' + MJ.avatarColor(m.id + m.name) + '" aria-hidden="true">' + esc(MJ.initials(m.name)) + '</span>';
  }
  function withPhone(list) { return list.filter(function (x) { return x.member.phone; }).length; }

  /* 홈: 이번 주 모임 카드 (날짜·장소, 지난 모임에서 정한 일, 안내 보내기) */
  function weekCard(db, g) {
    var nd = MJ.nextMeetingDate(g);
    var ot = MJ.openTasks(db, g.id);
    var tasks = ot.tasks;
    if (!nd && !tasks.length) return '';
    var dd = nd ? MJ.daysBetween(MJ.todayISO(), nd) : null;
    var when = nd ? (dd === 0 ? '오늘' : dd === 1 ? '내일' : dd + '일 뒤') : '';
    var place = [g.time, g.place].filter(Boolean).join(' · ');
    var h = '<section class="panel week-card">';
    if (nd) {
      h += '<div class="wk-top"><span class="wk-date"><b>' + MJ.parseISO(nd).getDate() + '</b><small>' + esc(g.weekday) + '요일</small></span>' +
        '<span class="wk-main"><b>' + (dd === 0 ? '오늘 모임이 있습니다' : '다음 모임 · ' + esc(when)) + '</b><small>' + esc(MJ.fmtMD(nd)) + (place ? ' · ' + esc(place) : '') + '</small></span></div>';
    }
    if (tasks.length) {
      var left = tasks.filter(function (t) { return !t.done; }).length;
      h += '<div class="wk-tasks"><p class="wk-label">' + esc(MJ.fmtShort(ot.meeting.date)) + ' 모임에서 정한 일' + (left ? ' · 남은 일 ' + left + '개' : ' · 모두 마쳤어요') + '</p><ul>' +
        tasks.map(function (t) {
          return '<li><button type="button" class="wk-task' + (t.done ? ' done' : '') + '" data-act="task-toggle" data-id="' + esc(ot.meeting.id) + '" data-sub="' + esc(t.id) + '" aria-pressed="' + !!t.done + '">' +
            '<span class="tick">' + (t.done ? I('check', 'sm') : '') + '</span><span>' + esc(t.text) + '</span></button></li>';
        }).join('') + '</ul></div>';
    }
    if (nd) {
      var n = withPhone(MJ.bulkTargets(db, g.id, 'reminder'));
      h += '<div class="wk-acts"><button class="btn" data-act="message-group" type="button">' + I('share') + '단톡방에 안내</button>' +
        (n ? '<button class="btn" data-act="bulk-msg" data-v="reminder" type="button">' + I('message') + '한 분씩 문자</button>' : '') + '</div>';
    }
    return h + '</section>';
  }
  function nextCard(db, m) {
    var ns = MJ.nextStep(db, m), b = ns.btn;
    var btn = '';
    if (b) btn = '<button class="btn' + (ns.kind === 'calm' || ns.kind === 'rest' ? '' : ' primary') + '" type="button" data-act="' + b.act + '" data-id="' + esc(b.id || m.id) + '"' + (b.tpl ? ' data-tpl="' + b.tpl + '"' : '') + (b.v ? ' data-v="' + b.v + '"' : '') + '>' + I(b.icon, 'sm') + esc(b.label) + '</button>';
    return '<section class="panel next-card k-' + ns.kind + '"><span class="nc-ico">' + I(ns.icon) + '</span><p>' + esc(ns.text) + '</p>' + btn + '</section>';
  }
  /* 2.3 민감 표시: 앱 안에서만 보이는 작은 자물쇠 */
  function lockTag() { return '<span class="tag rest lock-tag" title="민감 — 공유·보고서에 나가지 않음">' + I('lock', 'sm') + '민감</span>'; }
  function sensToggle(bind, id, on, what) {
    return '<label class="toggle-row sens-row"><span><b>' + I('lock', 'sm') + ' 민감한 내용으로 가리기</b><small>' + what + ' 카톡 요약·보고서·인쇄·AI 브리프·내보내는 파일에 나가지 않습니다. 앱 안과 백업에는 남습니다.</small></span>' +
      '<span class="switch"><input type="checkbox" data-bind="' + bind + '" data-id="' + esc(id) + '"' + (on ? ' checked' : '') + '><span></span></span></label>';
  }
  function dayTag(x) {
    var t = x.days === 0 ? '오늘' : x.days === 1 ? '내일' : 'D-' + x.days;
    return '<span class="tag ' + (x.tone === 'comfort' ? 'rest' : 'season') + '">' + esc(t) + '</span>';
  }
  /* 홈: 다가오는 특별한 날 (14일 안) */
  function daysCard(db, g) {
    var list = MJ.upcomingDays(db, g.id);
    if (!list.length) return '';
    var h = sectionHead('다가오는 특별한 날', '<span class="count">' + MJ.UPCOMING_DAYS + '일 안 · ' + list.length + '</span>') + '<ul class="panel list care">';
    list.slice(0, 8).forEach(function (x) {
      var m = x.member, comfort = x.tone === 'comfort';
      h += '<li><div class="item care-row">' +
        '<button class="care-main" data-act="open-member" data-id="' + esc(m.id) + '" type="button">' + av(m) +
        '<span class="main"><span class="title">' + esc(m.name) + ' ' + dayTag(x) + '</span><span class="meta">' + esc(MJ.mdText(x.md) + ' · ' + x.label) + '</span></span></button>' +
        '<span class="end">' +
        (m.phone ? '<a class="icon-btn" href="' + esc(MJ.telHref(m.phone)) + '" aria-label="' + esc(m.name) + '에게 전화">' + I('phone') + '</a>' : '') +
        '<button class="btn sm' + (comfort ? '' : ' primary') + '" data-act="message" data-id="' + esc(m.id) + '" data-tpl="' + esc(x.tpl) + '" data-day="' + esc(x.key) + '" type="button">' + I(comfort ? 'heart' : 'gift', 'sm') + (comfort ? '위로 문자' : '축하 문자') + '</button>' +
        '</span></div></li>';
    });
    return h + '</ul>' + (list.some(function (x) { return x.tone === 'comfort'; }) ? '<p class="hint">' + I('heart', 'sm') + ' 추모일은 축하 대신 조용한 위로와 안부 문구가 들어갑니다.</p>' : '');
  }
  function tagFor(r) { return '<span class="tag ' + r.level + '">' + esc(r.tag) + '</span>'; }
  function roleTag(m) {
    if (m.status === '쉼') return '<span class="tag rest">쉼</span>';
    if (m.status === '이적') return '<span class="tag rest">이적</span>';
    if (m.role === '새가족') return '<span class="tag new">새가족</span>';
    if (m.role === '예비목원') return '<span class="tag new">예비목원</span>';
    if (m.role === '목자') return '<span class="tag season">목자</span>';
    return '';
  }
  function sectionHead(title, aside) {
    return '<div class="sec-head"><h2>' + title + '</h2>' + (aside || '') + '</div>';
  }
  function empty(icon, title, text, btn) {
    return '<div class="empty">' + I(icon, 'lg') + '<b>' + title + '</b><p>' + text + '</p>' + (btn || '') + '</div>';
  }
  function input(bind, id, val, ph, type, extra) {
    return '<input class="input" type="' + (type || 'text') + '" data-bind="' + bind + '" data-id="' + esc(id) + '" value="' + esc(val) + '" placeholder="' + esc(ph || '') + '"' + (extra || '') + '>';
  }
  function textarea(bind, id, val, ph, rows) {
    return '<textarea class="textarea" rows="' + (rows || 3) + '" data-bind="' + bind + '" data-id="' + esc(id) + '" placeholder="' + esc(ph || '') + '">' + esc(val) + '</textarea>';
  }
  function select(bind, id, val, opts) {
    return '<select class="select" data-bind="' + bind + '" data-id="' + esc(id) + '">' + opts.map(function (o) {
      var v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.label : o;
      return '<option value="' + esc(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('') + '</select>';
  }
  function field(label, html) { return '<label class="field"><span>' + label + '</span>' + html + '</label>'; }
  function seg(act, cur, opts, extra) {
    return '<div class="seg" role="group">' + opts.map(function (o) {
      return '<button type="button" data-act="' + act + '" data-v="' + esc(o.v) + '"' + (extra || '') + ' aria-pressed="' + (String(o.v) === String(cur)) + '">' + esc(o.label) + '</button>';
    }).join('') + '</div>';
  }
  function memberOptions(gid, sel, blank) {
    var list = MJ.groupMembers(A().db, gid);
    return '<option value="">' + esc(blank || '목장 전체') + '</option>' + list.map(function (m) {
      return '<option value="' + esc(m.id) + '"' + (m.id === sel ? ' selected' : '') + '>' + esc(m.name) + '</option>';
    }).join('');
  }

  /* ================================================================ band */
  /* 수첩 첫 장: 식구 이름. 먼저 연락할 분은 형광펜으로 */
  var ROLL_MAX = 12;
  function roll(db, g) {
    var list = MJ.groupMembers(db, g.id);
    if (!list.length) return '<ul class="roll"><li><button type="button" data-act="new-member">' + I('plus', 'sm') + '<b>첫 식구 적기</b></button></li></ul>';
    var care = {}, n = 0;
    MJ.careQueue(db, g.id).forEach(function (c) { if (c.top.level === 'urgent' || c.top.level === 'due') { care[c.member.id] = c.top.tag; n++; } });
    var show = list.length > ROLL_MAX ? list.slice(0, ROLL_MAX - 1) : list;
    return '<ul class="roll" aria-label="목장 식구">' + show.map(function (m) {
      var note = m.role !== '목원' ? m.role : m.status === '쉼' ? '쉼' : '';
      return '<li><button type="button" data-act="open-member" data-id="' + esc(m.id) + '"' + (care[m.id] ? ' aria-label="' + esc(m.name + (note ? ', ' + note : '') + ', 먼저 연락할 분: ' + care[m.id]) + '"' : '') + '><b' + (care[m.id] ? ' class="mk"' : '') + '>' + esc(m.name) + '</b>' + (note ? '<small>' + esc(note) + '</small>' : '') + '</button></li>';
    }).join('') + (show.length < list.length ? '<li><a href="#/members">모두 보기 (' + list.length + '명)</a></li>' : '') + '</ul>' +
      (n ? '<p class="roll-key"><i>형광펜</i> 그은 ' + n + '명은 먼저 연락할 분입니다</p>' : '');
  }
  function band(kind, title, back) {
    var app = A(), s = app.season, g = app.curGroup(), db = app.db;
    var lit = app.seasonFixed ? '' : '<span class="lit">' + esc(s.label) + '</span>';
    if (kind === 'home') {
      var mt = g ? MJ.meetingsDesc(db, g.id).filter(function (m) { return m.date === MJ.todayISO(); })[0] : null;
      return '<header class="band home-band">' +
        '<div class="nb-top"><span>' + esc(MJ.fmtMD(MJ.todayISO())) + '</span>' + lit + '</div>' +
        (g ? '<button class="nb-name" data-act="pick-group" type="button" aria-label="' + esc(g.name) + ', 목장 바꾸기"><h1>' + esc(g.name) + '</h1>' + I('down') + '</button>' + roll(db, g) +
          '<button class="band-btn" data-act="' + (mt ? 'open-meeting' : 'new-meeting') + '"' + (mt ? ' data-id="' + esc(mt.id) + '"' : '') + ' type="button">' + I(mt ? 'edit' : 'plus') + (mt ? '오늘 모임 이어서 기록' : '오늘 모임 기록하기') + '</button>'
          : '<h1>목장 수첩</h1>') +
        '</header>';
    }
    return '<header class="band bar-band">' +
      (back ? '<a class="icon-btn" href="' + back + '" aria-label="뒤로">' + I('left') + '</a>' : '') +
      '<h1>' + title + '</h1>' +
      lit + '</header>';
  }

  /* ================================================================ onboarding */
  function onboarding() {
    return '<div class="onboard">' +
      '<div class="ob-mark">' + I('users', 'lg') + '</div>' +
      '<h2>목장 수첩에 오신 것을 환영합니다</h2>' +
      '<p>모임 직후 3분이면 출석·기도제목·나눔을 남기고, 챙길 사람을 놓치지 않게 도와드립니다. 모든 기록은 이 휴대폰 안에만 저장됩니다.</p>' +
      '<form class="panel ob-form" data-form="onboard">' +
      field('목장 이름', '<input class="input" name="name" required placeholder="예: 새싹 목장" autocomplete="off">') +
      '<div class="row2">' + field('모임 요일', '<select class="select" name="weekday">' + MJ.WD.map(function (w) { return '<option' + (w === '수' ? ' selected' : '') + '>' + w + '</option>'; }).join('') + '</select>') +
      field('시간', '<input class="input" type="time" name="time" value="19:30">') + '</div>' +
      field('목자 이름', '<input class="input" name="leader" placeholder="예: 홍길동" autocomplete="name">') +
      field('교회 이름 (선택)', '<input class="input" name="church" placeholder="예: 은혜교회">') +
      '<button class="btn primary block" type="submit">시작하기</button>' +
      '</form>' +
      '<div class="ob-alt"><button class="btn ghost" data-act="sample" type="button">' + I('eye') + '샘플로 먼저 둘러보기</button>' +
      '<button class="btn ghost" data-act="go" data-href="#/data" type="button">' + I('database') + '백업 파일로 복원</button></div></div>';
  }

  /* ================================================================ home */
  function home() {
    var app = A(), db = app.db, g = app.curGroup();
    if (!g) return band('home') + '<main class="view nb">' + onboarding() + '</main>';
    var h = [];
    var box = root.Family ? MJ.readMeetingPack(Family.peekFrom('guide', 'mokjang')) : null;
    if (box) h.push('<button class="notice" data-act="take-guide" type="button">' + I('download') + '<span><b>목장 교안에서 모임이 왔습니다.</b> ' + esc(MJ.fmtMD(box.date) + ' ' + box.title) + '</span>' + I('right', 'sm') + '</button>');
    var flk = root.Family ? MJ.readFlock(Family.peekFrom('people', 'mokjang')) : null;
    if (flk) h.push('<button class="notice" data-act="take-flock" type="button">' + I('users') + '<span><b>교인 명부에서 목장 식구 ' + flk.members.length + '명이 왔습니다.</b> 눌러서 받으세요.</span>' + I('right', 'sm') + '</button>');
    var miss = MJ.missingMeeting(db, g);
    if (miss) {
      h.push('<button class="notice warn" data-act="new-meeting" data-date="' + miss + '" type="button">' + I('alert') +
        '<span><b>' + esc(MJ.fmtMD(miss)) + ' 모임 기록이 없습니다.</b> 눌러서 지금 남겨 주세요.</span>' + I('right', 'sm') + '</button>');
    }
    h.push(weekCard(db, g));
    var queue = MJ.careQueue(db, g.id);
    var nb = withPhone(MJ.bulkTargets(db, g.id, 'care'));
    h.push(sectionHead('오늘 챙길 사람', queue.length ? (nb >= 2 ? '<button class="link" data-act="bulk-msg" data-v="care" type="button">' + I('message', 'sm') + '차례로 문자</button>' : '<span class="count">' + queue.length + '명</span>') : ''));
    if (!queue.length) {
      h.push('<div class="panel calm">' + I('heart') + '<p>지금은 따로 챙길 사람이 없습니다. 모두 잘 연결되어 있어요.</p></div>');
    } else {
      h.push('<ul class="panel list care">');
      queue.slice(0, app.ui.careAll ? 99 : 6).forEach(function (c) {
        var m = c.member;
        var more = c.reasons.length > 1 ? ' 외 ' + (c.reasons.length - 1) + '건' : '';
        h.push('<li><div class="item care-row">' +
          '<button class="care-main" data-act="open-member" data-id="' + esc(m.id) + '" type="button">' + av(m) +
          '<span class="main"><span class="title">' + esc(m.name) + ' ' + tagFor(c.top) + '</span><span class="meta">' + esc(c.top.text + more) + '</span></span></button>' +
          '<span class="end">' +
          (m.phone ? '<a class="icon-btn" href="' + esc(MJ.telHref(m.phone)) + '" aria-label="' + esc(m.name) + '에게 전화">' + I('phone') + '</a>' : '') +
          '<button class="icon-btn" data-act="message" data-id="' + esc(m.id) + '" data-tpl="' + esc(c.top.tpl || 'absent') + '" type="button" aria-label="' + esc(m.name) + '에게 문자">' + I('message') + '</button>' +
          '<button class="icon-btn" data-act="log-contact" data-id="' + esc(m.id) + '" type="button" aria-label="' + esc(m.name) + ' 연락 기록">' + I('check') + '</button>' +
          '</span></div></li>');
      });
      h.push('</ul>');
      if (queue.length > 6 && !app.ui.careAll) h.push('<button class="btn ghost more-btn" data-act="care-all" type="button">' + (queue.length - 6) + '명 더 보기</button>');
    }
    h.push(daysCard(db, g));
    var stale = MJ.vipStale(db, g.id);
    if (stale.length) {
      h.push('<button class="notice" data-act="go" data-href="#/vips" type="button">' + I('spark') + '<span><b>VIP(태신자) ' + stale.length + '분 소식이 ' + Math.round(MJ.VIP_STALE_DAYS / 7) + '주 넘게 없습니다.</b> ' + esc(stale.slice(0, 3).map(function (v) { return v.name; }).join(', ') + (stale.length > 3 ? ' 외' : '')) + ' — 안부를 묻거나 기도해 주세요.</span>' + I('right', 'sm') + '</button>');
    }

    var act = MJ.activePrayers(db, g.id);
    var ym = MJ.monthKey(MJ.todayISO());
    var answered = db.prayers.filter(function (p) { return p.groupId === g.id && p.answered && MJ.monthKey(p.answeredAt) === ym; }).length;
    h.push(sectionHead('기도', '<a class="link" href="#/prayer">전체 보기</a>'));
    h.push('<div class="panel pray-card"><div class="pray-nums"><div><b>' + act.length + '</b><span>기도 중</span></div><div><b>' + answered + '</b><span>이번 달 응답</span></div></div>' +
      (act.length ? '<button class="btn primary" data-act="pray-now" type="button">' + I('pray') + '지금 기도하기</button>' : '<button class="btn" data-act="add-prayer" type="button">' + I('plus') + '기도제목 추가</button>') + '</div>');

    var list = MJ.meetingsDesc(db, g.id);
    var last8 = list.slice(0, 8).reverse();
    h.push(sectionHead('출석 흐름', list.length ? '<span class="count">최근 4회 평균 ' + (MJ.avgRate(list.slice(0, 4)) == null ? '—' : MJ.avgRate(list.slice(0, 4)) + '%') + '</span>' : ''));
    if (!last8.length) h.push('<div class="panel calm">' + I('calendar') + '<p>모임이 쌓이면 출석 흐름이 여기에 보입니다.</p></div>');
    else {
      h.push('<div class="panel chart" role="img" aria-label="최근 ' + last8.length + '회 출석률">');
      last8.forEach(function (mt) {
        var r = MJ.rateOf(mt);
        h.push('<button class="col" data-act="open-meeting" data-id="' + esc(mt.id) + '" type="button"><span class="val">' + (r == null ? '–' : r) + '</span>' +
          '<span class="bar"><i style="height:' + (r == null ? 2 : Math.max(4, r)) + '%"></i></span><span class="cap">' + MJ.fmtShort(mt.date) + '</span></button>');
      });
      h.push('</div>');
    }

    h.push((typeof Family !== 'undefined' ? Family.tipHtml('mokjang', I) : ''));
    var lb = db.settings.lastBackupAt;
    var hasData = db.meetings.length + db.members.length > 3;
    if (hasData && (!lb || MJ.daysAgo(lb.slice(0, 10)) > 14)) {
      var lockOn = db.settings.lock && db.settings.lock.enabled;
      h.push('<button class="notice warn" ' + (lockOn ? 'data-act="go" data-href="#/data"' : 'data-act="backup"') + ' type="button">' + I('database') + '<span><b>' + (lb ? '백업한 지 ' + MJ.daysAgo(lb.slice(0, 10)) + '일 지났습니다.' : '아직 백업 파일이 없습니다.') + '</b> ' + (lockOn ? '눌러서 암호 백업을 받아 두세요.' : '누르면 바로 백업 파일을 저장합니다.') + '</span>' + I(lockOn ? 'right' : 'download', 'sm') + '</button>');
    }
    if (app.installPrompt && !app.ui.installDismissed) {
      h.push('<div class="notice">' + I('install') + '<span><b>홈 화면에 설치하면</b> 앱처럼 바로 열리고 인터넷 없이도 씁니다.</span><button class="btn sm primary" data-act="install" type="button">설치</button></div>');
    }
    return band('home') + '<main class="view nb">' + h.join('') + '</main>';
  }

  /* ================================================================ meetings */
  function meetings() {
    var app = A(), db = app.db, g = app.curGroup();
    if (!g) return band('bar', '모임') + '<main class="view">' + onboarding() + '</main>';
    var list = MJ.meetingsDesc(db, g.id);
    var h = ['<div class="toolbar"><button class="btn primary" data-act="new-meeting" type="button">' + I('plus') + '새 모임 기록</button></div>'];
    if (!list.length) h.push(empty('calendar', '아직 모임 기록이 없습니다', '모임이 끝나면 "새 모임 기록"을 눌러 주세요. 출석은 전원 출석으로 시작하니 빠진 분만 바꾸면 됩니다.'));
    var cur = '';
    list.forEach(function (mt) {
      var ym = MJ.monthKey(mt.date);
      if (ym !== cur) { if (cur) h.push('</ul>'); cur = ym; h.push('<h3 class="month">' + MJ.monthLabel(ym) + '</h3><ul class="panel list">'); }
      var c = MJ.attendCounts(mt), d = MJ.parseISO(mt.date);
      var sea = root.Liturgy ? root.Liturgy.seasonOf(d, app.litMode) : null;
      var np = MJ.meetingPrayers(db, mt.id).filter(function (p) { return p.text; }).length;
      h.push('<li><button class="item" data-act="open-meeting" data-id="' + esc(mt.id) + '" type="button">' +
        '<span class="date-block" style="--dot:' + (sea && !app.seasonFixed ? sea.tint : 'var(--season-tint)') + '"><b>' + d.getDate() + '</b><small>' + MJ.WD[d.getDay()] + '</small></span>' +
        '<span class="main"><span class="title">' + esc(mt.title || '제목 없는 모임') + '</span>' +
        '<span class="meta">' + esc([mt.passage, sea && !app.seasonFixed ? sea.label : ''].filter(Boolean).join(' · ') || '본문 미기록') + '</span></span>' +
        '<span class="end"><span class="att-mini">' + (c.total ? (c.P + c.L) + '/' + c.total : '—') + (np ? '<small>기도 ' + np + '</small>' : '') + '</span>' + I('right', 'sm') + '</span></button></li>');
    });
    if (cur) h.push('</ul>');
    return band('bar', '모임 기록') + '<main class="view">' + h.join('') + '</main>';
  }

  function meetingEditor(mt) {
    var app = A(), db = app.db, g = MJ.byId(db.groups, mt.groupId) || app.curGroup();
    var members = MJ.groupMembers(db, g.id);
    var c = MJ.attendCounts(mt);
    var id = mt.id;
    var h = [];
    h.push('<section class="panel form-panel">' +
      field('날짜', input('meeting.date', id, mt.date, '', 'date')) +
      field('제목', input('meeting.title', id, mt.title, '예: 요한복음 15장 — 포도나무와 가지', 'text', ' id="mt-title"')) +
      field('본문', input('meeting.passage', id, mt.passage, '예: 요한복음 15:1-11')) +
      field('한 줄 요약', input('meeting.summary', id, mt.summary, '오늘 모임을 한 문장으로')) + '</section>');

    h.push(sectionHead('출석', '<span class="count" id="att-count">' + (c.P + c.L) + '/' + c.total + '</span>'));
    if (!members.length) h.push('<div class="panel calm">' + I('userplus') + '<p>목원이 없습니다. 먼저 목원을 추가해 주세요.</p><button class="btn" data-act="new-member" type="button">목원 추가</button></div>');
    else {
      h.push('<div class="att-tools"><button class="btn sm" data-act="att-all" data-id="' + esc(id) + '" type="button">' + I('check', 'sm') + '전원 출석</button><span class="legend">출 출석 · 지 지각 · 결 결석 · 병 병결 · 여 여행</span></div>');
      h.push('<ul class="panel list att">');
      members.forEach(function (m) {
        var s = mt.attend[m.id] || '';
        h.push('<li class="att-row">' + av(m) + '<span class="att-name">' + esc(m.name) + (m.role !== '목원' ? '<small>' + esc(m.role) + '</small>' : '') + '</span>' +
          '<span class="att-btns" role="radiogroup" aria-label="' + esc(m.name) + ' 출석">' + MJ.ATT_KEYS.map(function (k) {
            return '<button type="button" role="radio" class="ab ' + MJ.ATT[k].cls + '" data-act="att" data-id="' + esc(id) + '" data-mid="' + esc(m.id) + '" data-v="' + k + '" aria-checked="' + (s === k) + '" aria-label="' + MJ.ATT[k].label + '">' + MJ.ATT[k].short + '</button>';
          }).join('') + '</span></li>');
      });
      h.push('</ul>');
    }

    h.push(sectionHead('방문자', '<button class="btn sm" data-act="add-visitor" data-id="' + esc(id) + '" type="button">' + I('plus', 'sm') + '추가</button>'));
    if (mt.visitors.length) {
      h.push('<ul class="panel list rows">');
      mt.visitors.forEach(function (v) {
        h.push('<li class="edit-row"><div class="row2 grow">' + input('visitor.name', id, v.name, '이름', 'text', ' data-sub="' + esc(v.id) + '"') + input('visitor.note', id, v.note, '메모 (누구 지인 등)', 'text', ' data-sub="' + esc(v.id) + '"') + '</div>' +
          (v.memberId ? '<span class="tag new">목원 등록됨</span>' : '<button class="btn sm" data-act="visitor-to-member" data-id="' + esc(id) + '" data-sub="' + esc(v.id) + '" type="button">새가족 등록</button>') +
          '<button class="icon-btn" data-act="del-visitor" data-id="' + esc(id) + '" data-sub="' + esc(v.id) + '" type="button" aria-label="방문자 삭제">' + I('x', 'sm') + '</button></li>');
      });
      h.push('</ul>');
    }

    var ps = MJ.meetingPrayers(db, id);
    h.push(sectionHead('기도제목', '<button class="btn sm" data-act="add-mt-prayer" data-id="' + esc(id) + '" type="button">' + I('plus', 'sm') + '추가</button>'));
    if (ps.length) {
      h.push('<ul class="panel list rows">');
      ps.forEach(function (p) {
        h.push('<li class="edit-row prayer-row"><select class="select who" data-bind="prayer.memberId" data-id="' + esc(p.id) + '" aria-label="누구의 기도제목">' + memberOptions(g.id, p.memberId, '목장 전체') + '</select>' +
          '<textarea class="textarea grow" rows="1" data-bind="prayer.text" data-id="' + esc(p.id) + '" placeholder="기도제목">' + esc(p.text) + '</textarea>' +
          '<button class="icon-btn' + (p.answered ? ' on' : '') + '" data-act="answer" data-id="' + esc(p.id) + '" type="button" aria-label="응답 표시">' + I('check', 'sm') + '</button>' +
          '<button class="icon-btn' + (p.sensitive ? ' on' : '') + '" data-act="toggle-sensitive" data-id="' + esc(p.id) + '" type="button" aria-pressed="' + !!p.sensitive + '" aria-label="민감한 기도제목으로 가리기" title="민감 — 공유에서 빠짐">' + I('lock', 'sm') + '</button>' +
          '<button class="icon-btn" data-act="del-prayer" data-id="' + esc(p.id) + '" type="button" aria-label="기도제목 삭제">' + I('x', 'sm') + '</button></li>');
      });
      h.push('</ul>');
      h.push('<p class="hint">' + I('lock', 'sm') + ' 자물쇠를 누른 기도제목은 "민감"으로 가려져 카톡 요약·보고서에 나가지 않습니다.</p>');
    }

    h.push(sectionHead('나눔 질문'));
    h.push(textarea('meeting.questions', id, mt.questions, '1. 오늘 말씀에서 마음에 남은 한 구절은?\n2. 이번 주에 실천할 한 가지는?', 3));
    h.push(sectionHead('나눔 · 메모'));
    h.push(textarea('meeting.notes', id, mt.notes, '나눈 이야기, 기억할 일', 4));
    h.push('<div class="panel form-panel">' + sensToggle('meeting.notesSensitive', id, mt.notesSensitive, '켜 두면 이 나눔 메모는') + '</div>');

    var vl = MJ.vipsOf(db, g.id);
    h.push(sectionHead('VIP 나눔 <small class="count">선택</small>', '<a class="link" href="#/vips">VIP 명단</a>'));
    if (!vl.length) h.push('<p class="hint">' + I('spark', 'sm') + ' 목장이 함께 기도하는 VIP(태신자)가 있으면 더보기 → VIP 명단에 올려 두세요. 여기서 모임 때 나눈 소식을 짧게 적을 수 있습니다.</p>');
    else {
      h.push('<ul class="panel list rows">');
      vl.forEach(function (v) {
        var here = v.log.filter(function (l) { return l.meetingId === id; });
        h.push('<li class="edit-row vip-row"><button class="care-main" type="button" data-act="open-vip" data-id="' + esc(v.id) + '">' + av(v) +
          '<span class="main"><span class="title">' + esc(v.name) + ' <span class="tag new">' + esc(MJ.vipStageLabel(v.stage)) + '</span></span>' +
          '<span class="meta">' + (here.length ? esc(here.map(function (l) { return l.text || '나눔'; }).join(' / ')) : '이번 모임 나눔 없음') + '</span></span></button>' +
          '<button class="btn sm" type="button" data-act="vip-log" data-id="' + esc(v.id) + '" data-kind="share" data-mt="' + esc(id) + '">' + I('plus', 'sm') + '나눔</button></li>');
      });
      h.push('</ul><p class="hint">VIP 나눔 내용은 이 기기에만 남고, 보고서에는 이름과 단계만 나갑니다.</p>');
    }

    h.push(sectionHead('다음 주를 위해', '<button class="btn sm" data-act="add-task" data-id="' + esc(id) + '" type="button">' + I('plus', 'sm') + '추가</button>'));
    if (mt.nextWeek.length) {
      h.push('<ul class="panel list rows">');
      mt.nextWeek.forEach(function (t) {
        h.push('<li class="edit-row"><label class="check"><input type="checkbox" data-bind="task.done" data-id="' + esc(id) + '" data-sub="' + esc(t.id) + '"' + (t.done ? ' checked' : '') + '><span></span></label>' +
          input('task.text', id, t.text, '할 일', 'text', ' data-sub="' + esc(t.id) + '"') +
          '<button class="icon-btn" data-act="del-task" data-id="' + esc(id) + '" data-sub="' + esc(t.id) + '" type="button" aria-label="할 일 삭제">' + I('x', 'sm') + '</button></li>');
      });
      h.push('</ul>');
    }

    h.push(sectionHead('나누기'));
    h.push('<div class="share-grid">' +
      '<button class="btn" data-act="share-report" data-type="kakao" data-id="' + esc(id) + '" type="button">' + I('message') + '카톡 요약 보내기</button>' +
      '<button class="btn" data-act="open-report" data-type="weekly" data-id="' + esc(id) + '" type="button">' + I('file') + '주간 보고서</button>' +
      '<button class="btn" data-act="message-group" data-id="' + esc(id) + '" type="button">' + I('calendar') + '다음 모임 안내 문구</button>' +
      '<button class="btn" data-act="bulk-msg" data-v="reminder" data-id="' + esc(id) + '" type="button">' + I('message') + '한 분씩 안내 문자</button>' +
      '<button class="btn danger" data-act="del-meeting" data-id="' + esc(id) + '" type="button">' + I('trash') + '이 모임 삭제</button></div>');
    return band('bar', esc(MJ.fmtMD(mt.date)), '#/meetings') + '<main class="view">' + h.join('') + '<p class="saved-note">입력하는 즉시 저장됩니다</p></main>';
  }

  /* ================================================================ members */
  function members() {
    var app = A(), db = app.db, g = app.curGroup();
    if (!g) return band('bar', '목원') + '<main class="view">' + onboarding() + '</main>';
    var f = app.ui.memberFilter || 'all';
    var all = MJ.groupMembers(db, g.id, { all: true });
    var h = ['<div class="toolbar"><label class="search">' + I('search', 'sm') + '<input class="input" type="search" id="member-q" placeholder="이름·연락처·메모 검색" value="' + esc(app.ui.memberQuery) + '" aria-label="목원 검색"></label>' +
      '<button class="btn primary" data-act="new-member" type="button">' + I('userplus') + '<span class="hide-sm">목원 </span>추가</button></div>'];
    h.push(seg('member-filter', f, [{ v: 'all', label: '전체 ' + all.filter(function (m) { return m.status !== '이적'; }).length }, { v: 'care', label: '챙길 사람' }, { v: 'new', label: '새가족' }, { v: 'rest', label: '쉼·이적' }]));
    var q = (app.ui.memberQuery || '').trim().toLowerCase();
    var list = all.filter(function (m) {
      if (f === 'all' && m.status === '이적') return false;
      if (f === 'new' && !(m.role === '새가족' || m.role === '예비목원')) return false;
      if (f === 'rest' && m.status === '활동') return false;
      if (f === 'care' && !MJ.careReasons(db, m).length) return false;
      if (q && (m.name + ' ' + m.phone + ' ' + m.note + ' ' + m.family).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    if (!all.length) h.push(empty('users', '목원 명단이 비어 있습니다', '한 분씩 추가하거나, 더보기 → 데이터에서 엑셀(CSV) 명단을 한꺼번에 불러올 수 있습니다.', '<button class="btn primary" data-act="new-member" type="button">첫 목원 추가</button>'));
    else if (!list.length) h.push(empty('search', '맞는 목원이 없습니다', '검색어나 보기 조건을 바꿔 보세요.'));
    else {
      h.push('<ul class="panel list">');
      list.forEach(function (m) {
        var st = MJ.memberStats(db, m.id, g.id), lc = MJ.lastContact(db, m), r = MJ.careReasons(db, m)[0];
        var meta = [st.rate == null ? '출석 기록 없음' : '출석률 ' + st.rate + '%', lc.days == null ? '' : (lc.days === 0 ? '오늘 만남' : '마지막 연락 ' + lc.days + '일 전')].filter(Boolean).join(' · ');
        h.push('<li><button class="item" data-act="open-member" data-id="' + esc(m.id) + '" type="button">' + av(m) +
          '<span class="main"><span class="title">' + esc(m.name) + ' ' + roleTag(m) + '</span><span class="meta">' + esc(meta) + '</span></span>' +
          '<span class="end">' + (r ? tagFor(r) : '') + I('right', 'sm') + '</span></button></li>');
      });
      h.push('</ul>');
    }
    return band('bar', '목원') + '<main class="view">' + h.join('') + '</main>';
  }

  function heat(db, m) {
    var rows = MJ.memberStats(db, m.id, m.groupId).rows.slice(0, 12).reverse();
    if (!rows.length) return '';
    return '<div class="heat" role="img" aria-label="최근 ' + rows.length + '회 출석">' + rows.map(function (r) {
      return '<span class="hc ' + MJ.ATT[r.status].cls + '" title="' + esc(r.meeting.date + ' ' + MJ.ATT[r.status].label) + '">' + MJ.ATT[r.status].short + '</span>';
    }).join('') + '</div>';
  }

  function memberDetail(m) {
    var app = A(), db = app.db, g = MJ.byId(db.groups, m.groupId) || app.curGroup();
    var st = MJ.memberStats(db, m.id, g.id), lc = MJ.lastContact(db, m), reasons = MJ.careReasons(db, m);
    var id = m.id;
    var h = [];
    var since = m.joined ? MJ.sinceText(m.joined) : '';
    h.push('<section class="person"><button class="av-btn" type="button" data-act="photo" data-id="' + esc(id) + '" aria-label="' + esc(m.name) + '님 사진 ' + (m.photo ? '보기' : '넣기') + '">' + av(m, 'lg') + '<span class="cam">' + I('camera', 'sm') + '</span></button>' +
      '<div><h2>' + esc(m.name) + '</h2><p class="who-line">' + esc(g.name) + (since ? ' · 함께한 지 ' + esc(since) : '') + '</p><p>' + esc(m.role) + (m.status !== '활동' ? ' · ' + esc(m.status) : '') + (m.phone ? ' · ' + esc(m.phone) : '') + '</p>' +
      (reasons.length > 1 ? '<div class="tags">' + reasons.map(tagFor).join('') + '</div>' : '') + '</div></section>');
    h.push(nextCard(db, m));
    h.push('<div class="quick">' +
      (m.phone ? '<a class="qbtn" href="' + esc(MJ.telHref(m.phone)) + '">' + I('phone') + '<span>전화</span></a>' : '<button class="qbtn" data-act="focus-phone" type="button">' + I('phone') + '<span>번호 입력</span></button>') +
      '<button class="qbtn" data-act="message" data-id="' + esc(id) + '" data-tpl="' + esc((reasons[0] && reasons[0].tpl) || 'absent') + '" type="button">' + I('message') + '<span>문자</span></button>' +
      '<button class="qbtn" data-act="log-contact" data-id="' + esc(id) + '" type="button">' + I('check') + '<span>연락 기록</span></button>' +
      '<button class="qbtn" data-act="add-prayer" data-id="' + esc(id) + '" type="button">' + I('pray') + '<span>기도제목</span></button></div>');
    h.push('<div class="stats panel">' +
      '<div><b>' + (st.rate == null ? '—' : st.rate + '%') + '</b><span>출석률</span></div>' +
      '<div><b>' + (st.streak ? st.streak + '주' : st.presentStreak ? st.presentStreak + '주' : '—') + '</b><span>' + (st.streak ? '연속 결석' : '연속 출석') + '</span></div>' +
      '<div><b>' + (lc.days == null ? '—' : lc.days === 0 ? '오늘' : lc.days + '일 전') + '</b><span>마지막 연락' + (lc.how ? ' · ' + esc(lc.how) : '') + '</span></div></div>');
    var hm = heat(db, m);
    if (hm) h.push(sectionHead('최근 출석') + '<div class="panel pad">' + hm + '</div>');

    if (m.role === '새가족' || m.role === '예비목원') {
      h.push(sectionHead('새가족 정착 단계'));
      h.push('<ol class="panel steps">' + MJ.NEWCOMER_STEPS.map(function (s, i) {
        var done = m.steps[s.k];
        return '<li class="' + (done ? 'done' : '') + '"><button type="button" data-act="toggle-step" data-id="' + esc(id) + '" data-v="' + s.k + '" aria-pressed="' + !!done + '">' +
          '<span class="num">' + (done ? I('check', 'sm') : i + 1) + '</span><span class="main"><b>' + s.label + '</b><small>' + (done ? esc(MJ.fmtMD(done)) : '눌러서 완료 표시') + '</small></span></button></li>';
      }).join('') + '</ol>');
    }

    h.push(sectionHead('기본 정보'));
    h.push('<section class="panel form-panel">' +
      '<div class="row2">' + field('이름', input('member.name', id, m.name, '이름')) + field('연락처', input('member.phone', id, m.phone, '010-0000-0000', 'tel', ' id="member-phone" inputmode="tel"')) + '</div>' +
      '<div class="row2">' + field('구분', select('member.role', id, m.role, MJ.ROLES)) + field('상태', select('member.status', id, m.status, MJ.MSTATUS)) + '</div>' +
      '<div class="row2">' + field('생일 (월-일)', input('member.birthday', id, m.birthday, '03-14', 'text', ' inputmode="numeric"')) + field('결혼기념일 (월-일)', input('member.wedding', id, m.wedding, '05-22', 'text', ' inputmode="numeric"')) + '</div>' +
      '<div class="row2">' + field('세례일', input('member.baptism', id, m.baptism, '2015-04-05', 'text', ' inputmode="numeric"')) + field('등록일', input('member.joined', id, m.joined, '', 'date')) + '</div>' +
      '<div class="row2">' + field('연락 주기', select('member.cadence', id, m.cadence, [{ v: 0, label: '기본 (' + (db.settings.cadenceDays > 0 ? db.settings.cadenceDays + '일' : '끔') + ')' }].concat(MJ.CADENCES))) + field('가족', input('member.family', id, m.family, '배우자·자녀 등')) + '</div>' +
      field('목양 메모 ' + (m.noteSensitive ? lockTag() + ' <em>가려져 보고서·공유에 나가지 않습니다</em>' : '<em>보고서에 들어갑니다</em>'), textarea('member.note', id, m.note, '직장, 신앙 여정, 기억할 일', 3)) +
      sensToggle('member.noteSensitive', id, m.noteSensitive, '켜 두면 목양 메모는') +
      field('비공개 메모 ' + I('lock', 'sm') + ' <em>어떤 보고서·공유에도 들어가지 않습니다</em>', textarea('member.privateNote', id, m.privateNote, '나만 볼 메모', 2)) +
      '</section>');

    /* 2.3 특별한 날 */
    var mdays = m.days || [];
    h.push(sectionHead('특별한 날', '<button class="btn sm" data-act="add-day" data-id="' + esc(id) + '" type="button">' + I('plus', 'sm') + '추가</button>'));
    var sd = MJ.specialDaysOf(m);
    if (!sd.length) h.push('<p class="hint">생일·결혼기념일·세례일은 위 기본 정보에, 추모일(기일)이나 다른 기념일은 "추가"로 넣어 두면 14일 전부터 홈에 알려 드립니다.</p>');
    else {
      h.push('<ul class="panel list">' + sd.map(function (x) {
        var n = MJ.daysUntilMD(x.md), editable = mdays.some(function (d) { return d.id === x.key; });
        var inner = '<span class="ico">' + I(x.tone === 'comfort' ? 'heart' : 'gift') + '</span><span class="main"><span class="title">' + esc(x.label) + '</span><span class="meta">' + esc(MJ.mdText(x.md) + ' · ' + (n === 0 ? '오늘' : n + '일 남음')) + '</span></span>';
        return '<li>' + (editable ? '<button class="item" type="button" data-act="edit-day" data-id="' + esc(id) + '" data-sub="' + esc(x.key) + '">' + inner + '<span class="end">' + I('right', 'sm') + '</span></button>' : '<div class="item">' + inner + '</div>') + '</li>';
      }).join('') + '</ul><p class="hint">날짜는 양력입니다. 음력 기일은 그해 양력 날짜로 바꿔 적어 주세요.</p>');
    }

    /* 타임라인 */
    var tl = [];
    st.rows.slice(0, 20).forEach(function (r) { tl.push({ date: r.meeting.date, kind: 'att', html: '<span class="tag ' + MJ.ATT[r.status].cls + '">' + MJ.ATT[r.status].label + '</span> ' + esc(r.meeting.title || '목장 모임'), act: 'open-meeting', id: r.meeting.id }); });
    db.visits.forEach(function (v) { if (v.memberId === id) tl.push({ date: v.date, kind: 'visit', html: (v.sensitive ? lockTag() + ' ' : '') + '<b>' + esc(v.type) + (v.planned ? ' 예정' : '') + '</b> ' + esc(v.summary) + (v.followUp ? '<small>' + (v.done ? '후속 완료: ' : '후속: ') + esc(v.followUp) + '</small>' : ''), act: 'edit-visit', id: v.id }); });
    db.prayers.forEach(function (p) { if (p.memberId === id && p.text) tl.push({ date: p.date, kind: 'prayer', html: I('pray', 'sm') + ' ' + (p.sensitive ? lockTag() + ' ' : '') + esc(p.text) + (p.answered ? '<small>응답: ' + esc(p.answerNote || '감사') + '</small>' : ''), act: 'edit-prayer', id: p.id }); });
    tl.sort(function (a, b) { return b.date.localeCompare(a.date); });
    h.push(sectionHead('함께한 기록', '<span class="count">' + tl.length + '</span>'));
    if (!tl.length) h.push('<div class="panel calm"><p>아직 기록이 없습니다.</p></div>');
    else h.push('<ul class="panel timeline">' + tl.slice(0, 40).map(function (t) {
      return '<li class="tl-' + t.kind + '"><button type="button" data-act="' + t.act + '" data-id="' + esc(t.id) + '"><time>' + MJ.fmtShort(t.date) + '</time><span>' + t.html + '</span></button></li>';
    }).join('') + '</ul>');

    h.push('<div class="share-grid">' +
      '<button class="btn" data-act="open-report" data-type="member" data-mid="' + esc(id) + '" type="button">' + I('file') + '목원 카드 보고서</button>' +
      '<button class="btn danger" data-act="del-member" data-id="' + esc(id) + '" type="button">' + I('trash') + '목원 삭제</button></div>');
    return band('bar', esc(m.name), '#/members') + '<main class="view">' + h.join('') + '</main>';
  }

  /* ================================================================ prayer */
  function prayer() {
    var app = A(), db = app.db, g = app.curGroup();
    if (!g) return band('bar', '기도') + '<main class="view">' + onboarding() + '</main>';
    var tab = app.ui.prayerTab || 'active';
    var act = MJ.activePrayers(db, g.id);
    var ans = db.prayers.filter(function (p) { return p.groupId === g.id && p.answered && p.text; }).sort(function (a, b) { return (b.answeredAt || b.date).localeCompare(a.answeredAt || a.date); });
    var h = [];
    h.push('<div class="pray-hero panel"><div><b>' + act.length + '</b> 기도제목이 함께 기도를 기다립니다</div>' +
      '<button class="btn primary block" data-act="pray-now" type="button"' + (act.length ? '' : ' disabled') + '>' + I('pray') + '지금 기도하기</button>' +
      '<p class="hint">오래 기도하지 못한 제목부터 한 장씩 보여 드립니다.</p></div>');
    h.push('<div class="toolbar">' + seg('prayer-tab', tab, [{ v: 'active', label: '기도 중 ' + act.length }, { v: 'answered', label: '응답 ' + ans.length }]) +
      '<button class="btn" data-act="add-prayer" type="button">' + I('plus') + '<span class="hide-sm">추가</span></button></div>');
    var list = tab === 'answered' ? ans : act;
    if (!list.length) h.push(tab === 'answered' ? empty('heart', '아직 응답 기록이 없습니다', '기도제목이 응답되면 체크하고 어떻게 응답되었는지 적어 두세요. 감사의 기록이 쌓입니다.') : empty('pray', '기도 중인 제목이 없습니다', '모임에서 나눈 기도제목이나 목원의 기도 부탁을 추가해 주세요.'));
    else {
      h.push('<ul class="panel list">');
      list.forEach(function (p) {
        var m = p.memberId ? MJ.byId(db.members, p.memberId) : null;
        var meta = tab === 'answered'
          ? (p.answeredAt ? MJ.fmtShort(p.answeredAt) + ' 응답' : '응답') + (p.answerNote ? ' · ' + p.answerNote : '')
          : MJ.fmtShort(p.date) + ' 나눔' + (p.prayedCount ? ' · ' + p.prayedCount + '번 기도' : '') + (p.lastPrayedAt ? ' · 마지막 ' + (MJ.daysAgo(p.lastPrayedAt) === 0 ? '오늘' : MJ.daysAgo(p.lastPrayedAt) + '일 전') : '');
        h.push('<li><button class="item prayer-item" data-act="edit-prayer" data-id="' + esc(p.id) + '" type="button">' +
          (m ? av(m) : '<span class="av group" aria-hidden="true">' + I('users', 'sm') + '</span>') +
          '<span class="main"><span class="who">' + esc(m ? m.name : '목장 전체') + (p.sensitive ? ' ' + lockTag() : '') + '</span><span class="ptext">' + esc(p.text) + '</span><span class="meta">' + esc(meta) + '</span></span></button></li>');
      });
      h.push('</ul>');
    }
    return band('bar', '기도') + '<main class="view">' + h.join('') + '</main>';
  }

  /* ================================================================ more */
  function more() {
    var app = A(), db = app.db, g = app.curGroup();
    var open = g ? db.visits.filter(function (v) { return v.groupId === g.id && !v.done && (v.followUp || v.planned); }).length : 0;
    var items = [
      ['#/care', 'heart', '심방 · 돌봄', '예정 심방, 후속 조치, 연락 기록' + (open ? ' · 진행 중 ' + open + '건' : '')],
      ['#/vips', 'spark', 'VIP 명단 (태신자)', g ? '함께 기도하며 섬기는 분 ' + MJ.vipCounts(db, g.id).total + '명 · 섬긴 일과 기도 기록' : '함께 기도하며 섬기는 분'],
      ['#/reports', 'file', '보고서 · 공유', '카톡 요약, 주간·월간 보고, 옵시디언, AI 브리프'],
      ['#/templates', 'message', '메시지 문구', '결석 안부·생일·새가족 환영·모임 안내·정착 안부·기념일·추모일'],
      ['#/groups', 'layers', '목장 관리', db.groups.length + '개 목장 · 요일·시간·장소'],
      ['#/settings', 'sliders', '설정', '글자 크기, 화면, 교회력 표시, 잠금'],
      ['#/data', 'database', '데이터 · 백업', '백업·복원, 엑셀 명단, 캘린더 내보내기'],
      ['#/help', 'help', '도움말', '사용법과 홈 화면 설치 방법']
    ];
    return band('bar', '더보기') + '<main class="view"><ul class="panel list">' + items.map(function (x) {
      return '<li><a class="item" href="' + x[0] + '"><span class="ico">' + I(x[1]) + '</span><span class="main"><span class="title">' + x[2] + '</span><span class="meta">' + esc(x[3]) + '</span></span><span class="end">' + I('right', 'sm') + '</span></a></li>';
    }).join('') + '</ul>' + (typeof Family !== 'undefined' ? Family.listHtml('mokjang', I) : '') + '<p class="saved-note">목장 수첩 ' + esc(app.VERSION) + ' · 저장 위치: ' + esc(app.storeLabel()) + '</p></main>';
  }

  function care() {
    var app = A(), db = app.db, g = app.curGroup();
    if (!g) return band('bar', '심방 · 돌봄', '#/more') + '<main class="view">' + onboarding() + '</main>';
    var all = MJ.visitsDesc(db, g.id);
    var planned = all.filter(function (v) { return v.planned && !v.done; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
    var follow = all.filter(function (v) { return !v.planned && v.followUp && !v.done; });
    var log = all.filter(function (v) { return !v.planned; });
    function row(v) {
      var m = MJ.byId(db.members, v.memberId);
      var due = v.dueDate ? MJ.daysBetween(MJ.todayISO(), v.dueDate) : null;
      return '<li><button class="item" data-act="edit-visit" data-id="' + esc(v.id) + '" type="button">' + (m ? av(m) : '<span class="av group">' + I('users', 'sm') + '</span>') +
        '<span class="main"><span class="title">' + esc(m ? m.name : '목원 미지정') + ' · ' + esc(v.type) + (v.sensitive ? ' ' + lockTag() : '') + '</span><span class="meta">' + esc(v.planned ? v.summary || '' : (v.followUp && !v.done ? '후속: ' + v.followUp : v.summary)) + '</span></span>' +
        '<span class="end">' + (due != null && !v.done && v.followUp ? '<span class="tag ' + (due < 0 ? 'urgent' : 'due') + '">' + (due < 0 ? '기한 지남' : due === 0 ? '오늘까지' : 'D-' + due) + '</span>' : '<span class="date-s">' + MJ.fmtShort(v.date) + '</span>') + '</span></button></li>';
    }
    var h = ['<div class="toolbar"><button class="btn primary" data-act="log-contact" type="button">' + I('plus') + '돌봄 기록</button><button class="btn" data-act="plan-visit" type="button">' + I('calendar') + '심방 예정</button></div>'];
    if (planned.length) h.push(sectionHead('예정된 심방', '<span class="count">' + planned.length + '</span>') + '<ul class="panel list">' + planned.map(row).join('') + '</ul>');
    if (follow.length) h.push(sectionHead('후속 조치', '<span class="count">' + follow.length + '</span>') + '<ul class="panel list">' + follow.map(row).join('') + '</ul>');
    h.push(sectionHead('돌봄 기록', '<span class="count">' + log.length + '</span>'));
    if (!log.length) h.push(empty('heart', '돌봄 기록이 없습니다', '전화·문자·심방·식사를 기록하면 목원별 "마지막 연락"이 자동으로 바뀌고, 연락 주기가 지난 분을 홈에서 알려 드립니다.'));
    else h.push('<ul class="panel list">' + log.slice(0, 60).map(row).join('') + '</ul>');
    return band('bar', '심방 · 돌봄', '#/more') + '<main class="view">' + h.join('') + '</main>';
  }

  function reports() {
    var app = A(), db = app.db, g = app.curGroup(), o = app.ui.report;
    if (!g) return band('bar', '보고서', '#/more') + '<main class="view">' + onboarding() + '</main>';
    var h = ['<div class="chips" role="group" aria-label="보고서 종류">' + MJ.Reports.TYPES.map(function (t) {
      return '<button type="button" class="chip" data-act="report-type" data-v="' + t.id + '" aria-pressed="' + (o.type === t.id) + '">' + esc(t.label) + '</button>';
    }).join('') + '</div>'];
    var t = MJ.Reports.TYPES.filter(function (x) { return x.id === o.type; })[0];
    h.push('<p class="hint">' + esc(t.desc) + '</p>');
    var opts = '';
    if (o.type === 'weekly' || o.type === 'kakao') {
      var list = MJ.meetingsDesc(db, g.id);
      opts = field('모임', '<select class="select" data-act-change="report-meeting">' + list.map(function (m) { return '<option value="' + esc(m.id) + '"' + (m.id === o.meetingId ? ' selected' : '') + '>' + esc(MJ.fmtShort(m.date) + ' ' + (m.title || '제목 없음')) + '</option>'; }).join('') + '</select>');
    } else if (o.type === 'monthly' || o.type === 'district') {
      opts = field('달', '<input class="input" type="month" data-act-change="report-month" value="' + esc(o.month) + '">');
    } else if (o.type === 'member') {
      opts = field('목원', '<select class="select" data-act-change="report-member">' + MJ.groupMembers(db, g.id, { all: true }).map(function (m) { return '<option value="' + esc(m.id) + '"' + (m.id === o.memberId ? ' selected' : '') + '>' + esc(m.name) + '</option>'; }).join('') + '</select>');
    }
    if (opts) h.push('<div class="panel form-panel">' + opts + '</div>');
    var r = app.currentReport();
    h.push('<div class="report-actions">' +
      '<button class="btn primary" data-act="report-share" type="button"' + (r.empty ? ' disabled' : '') + '>' + I('share') + '공유</button>' +
      '<button class="btn" data-act="report-copy" type="button"' + (r.empty ? ' disabled' : '') + '>' + I('copy') + '복사</button>' +
      '<button class="btn" data-act="report-download" type="button"' + (r.empty ? ' disabled' : '') + '>' + I('download') + '파일</button>' +
      '<button class="btn" data-act="report-print" type="button"' + (r.empty ? ' disabled' : '') + '>' + I('print') + '인쇄</button></div>');
    h.push(r.empty ? '<div class="panel calm"><p>' + esc(r.empty) + '</p></div>' : '<pre class="report-pre" tabindex="0" aria-label="보고서 미리보기">' + esc(r.text) + '</pre><p class="hint">파일 이름: ' + esc(r.filename) + '</p>');
    if (o.type === 'ai') h.push('<p class="hint">' + I('spark', 'sm') + ' 복사한 뒤 Claude나 ChatGPT에 붙여 넣으세요. 비공개 메모와 민감 표시한 내용은 들어가지 않습니다. 목원 실명이 포함되니 공유 범위에 주의하세요.</p>');
    var hid = MJ.Reports.hiddenCount(db, g.id);
    h.push('<p class="hint">' + I('lock', 'sm') + ' 민감 표시한 기도·돌봄·메모' + (hid ? ' ' + hid + '건' : '') + '은 보고서·카톡 요약·인쇄·파일에 들어가지 않습니다. VIP(태신자)는 이름과 단계만 나갑니다.</p>');
    return band('bar', '보고서 · 공유', '#/more') + '<main class="view">' + h.join('') + '</main>';
  }

  function templates() {
    var app = A(), db = app.db;
    var h = ['<p class="hint">{이름} {목장} {목자} {요일} {시간} {장소} {본문} {교회} {기념일} 는 보낼 때 자동으로 채워집니다. {기념일}에는 결혼기념일·세례 기념일·추모일 이름이 들어갑니다.</p>'];
    Object.keys(MJ.TEMPLATE_LABELS).forEach(function (k) {
      h.push(sectionHead(MJ.TEMPLATE_LABELS[k], '<button class="btn sm ghost" data-act="tpl-reset" data-v="' + k + '" type="button">기본값</button>'));
      h.push('<textarea class="textarea" rows="3" data-bind="template.' + k + '" data-id="t" aria-label="' + MJ.TEMPLATE_LABELS[k] + ' 문구">' + esc(db.settings.templates[k]) + '</textarea>');
    });
    return band('bar', '메시지 문구', '#/more') + '<main class="view">' + h.join('') + '</main>';
  }

  function groups() {
    var app = A(), db = app.db;
    var h = ['<div class="toolbar"><button class="btn primary" data-act="new-group" type="button">' + I('plus') + '목장 추가</button></div><ul class="panel list">'];
    db.groups.forEach(function (g) {
      var n = MJ.groupMembers(db, g.id).length;
      h.push('<li><div class="item"><button class="care-main" data-act="edit-group" data-id="' + esc(g.id) + '" type="button"><span class="ico">' + I('layers') + '</span>' +
        '<span class="main"><span class="title">' + esc(g.name) + (g.id === app.ui.groupId ? ' <span class="tag season">지금 보는 목장</span>' : '') + '</span>' +
        '<span class="meta">' + esc([g.weekday ? '매주 ' + g.weekday + '요일 ' + g.time : '', g.place, '목원 ' + n + '명'].filter(Boolean).join(' · ')) + '</span></span></button>' +
        (g.id !== app.ui.groupId ? '<span class="end"><button class="btn sm" data-act="switch-group" data-id="' + esc(g.id) + '" type="button">열기</button></span>' : '') + '</div></li>');
    });
    h.push('</ul>');
    return band('bar', '목장 관리', '#/more') + '<main class="view">' + h.join('') + '</main>';
  }

  function settings() {
    var app = A(), s = app.db.settings;
    var h = [];
    h.push(sectionHead('교회'));
    h.push('<section class="panel form-panel">' + field('교회 이름', input('settings.church', 's', s.church, '예: 은혜교회')) + field('교구·부서 (통합 보고서 제목)', input('settings.district', 's', s.district, '예: 교육국')) + '</section>');
    h.push(sectionHead('보기'));
    h.push('<section class="panel form-panel">' +
      '<div class="field"><span>글자 크기</span>' + seg('set-font', s.fontScale, [{ v: 1, label: '보통' }, { v: 1.12, label: '크게' }, { v: 1.25, label: '아주 크게' }, { v: 1.4, label: '가장 크게' }]) + '</div>' +
      '<div class="field"><span>화면</span>' + seg('set-theme', s.theme, [{ v: 'auto', label: '종이 (밝게)' }, { v: 'dark', label: '어둡게' }, { v: 'device', label: '기기 설정' }]) + '</div>' +
      '<div class="field"><span>교회력 표시</span>' + seg('set-season', s.seasonMode, [{ v: 'creation', label: '창조절 포함' }, { v: 'general', label: '일반' }, { v: 'fixed', label: '숨기기' }]) +
      '<small class="hint">화면 위쪽에 지금 절기 이름과 가는 색 줄을 작게 보여 줍니다.</small></div></section>');
    h.push(sectionHead('돌봄'));
    h.push('<section class="panel form-panel"><div class="field"><span>기본 연락 주기 (이 기간 동안 만나거나 연락하지 않으면 홈에 표시)</span>' +
      seg('set-cadence', s.cadenceDays, MJ.CADENCES) + '</div></section>');
    h.push(sectionHead('잠금'));
    h.push('<section class="panel form-panel"><div class="toggle-row"><span><b>PIN 잠금</b><small>앱을 열 때와 ' + s.lock.after + '분 이상 다른 앱을 쓰다 돌아올 때 PIN을 묻습니다.</small></span>' +
      '<label class="switch"><input type="checkbox" data-act-change="lock-toggle"' + (s.lock.enabled ? ' checked' : '') + (MJ.Security.available() ? '' : ' disabled') + ' aria-label="PIN 잠금"><span></span></label></div>' +
      (s.lock.enabled ? '<div class="field"><span>자동 잠금</span>' + seg('set-lock-after', s.lock.after, [{ v: 1, label: '1분' }, { v: 5, label: '5분' }, { v: 15, label: '15분' }, { v: 60, label: '1시간' }]) + '</div><button class="btn" data-act="change-pin" type="button">PIN 바꾸기</button>' : '') +
      (MJ.Security.available() ? '' : '<p class="hint">이 브라우저에서는 잠금을 쓸 수 없습니다(HTTPS 주소에서 열어 주세요).</p>') +
      '<p class="hint">' + I('lock', 'sm') + ' PIN은 화면 잠금입니다. 휴대폰 자체 잠금과 함께 쓰세요. 백업 파일은 데이터 화면의 "암호 백업"으로 따로 보호할 수 있습니다.</p></section>');
    return band('bar', '설정', '#/more') + '<main class="view">' + h.join('') + '</main>';
  }

  function data() {
    var app = A(), db = app.db, g = app.curGroup(), s = db.settings;
    var h = [];
    h.push('<div class="panel data-sum"><div><b>' + db.groups.length + '</b><span>목장</span></div><div><b>' + db.members.length + '</b><span>목원</span></div><div><b>' + db.meetings.length + '</b><span>모임</span></div><div><b>' + db.prayers.length + '</b><span>기도</span></div><div><b>' + db.visits.length + '</b><span>돌봄</span></div></div>');
    h.push('<p class="hint">마지막 백업: ' + (s.lastBackupAt ? esc(s.lastBackupAt.slice(0, 10)) + ' (' + MJ.daysAgo(s.lastBackupAt.slice(0, 10)) + '일 전)' : '없음') + ' · 저장 위치: ' + esc(app.storeLabel()) + '</p>');
    h.push(sectionHead('백업'));
    h.push('<div class="share-grid">' +
      '<button class="btn primary" data-act="backup" type="button">' + I('download') + '백업 파일 저장</button>' +
      '<button class="btn" data-act="backup-enc" type="button"' + (MJ.Security.available() ? '' : ' disabled') + '>' + I('lock') + '암호 걸어 백업</button>' +
      '<button class="btn" data-act="backup-share" type="button">' + I('share') + '백업 파일 보내기</button>' +
      '<label class="btn file-btn">' + I('database') + '백업 복원 · 받은 파일 열기<input type="file" accept=".json,application/json" data-act-change="restore" hidden></label></div>');
    h.push('<p class="hint">복원은 지금 기록을 백업 파일 내용으로 바꿉니다. 1.0(이전 버전) 백업도 그대로 불러옵니다. 새가족 돌봄(4호)에서 받은 "목장으로" 파일은 기록을 바꾸지 않고 새가족만 더합니다.</p>');
    h.push(sectionHead('명단 · 캘린더'));
    h.push('<div class="share-grid">' +
      '<label class="btn file-btn">' + I('userplus') + '엑셀(CSV) 명단 불러오기<input type="file" accept=".csv,.txt,text/csv" data-act-change="import-csv" hidden></label>' +
      '<button class="btn" data-act="export-csv" type="button">' + I('download') + '명단 CSV 저장</button>' +
      '<button class="btn" data-act="export-ics" type="button">' + I('calendar') + '생일·모임 캘린더(.ics)</button></div>');
    h.push('<p class="hint">CSV 첫 줄에 이름, 연락처, 생일, 구분 같은 머리글이 있으면 알아서 맞춥니다. 불러온 목원은 "' + esc(g ? g.name : '현재 목장') + '"에 들어갑니다. 캘린더 파일을 휴대폰 캘린더에 추가하면 생일과 모임 전에 알림이 옵니다.</p>');
    h.push(sectionHead('기타'));
    h.push('<div class="share-grid">' +
      '<button class="btn" data-act="persist" type="button">' + I('lock') + '저장 공간 보호 요청</button>' +
      '<button class="btn" data-act="sample" type="button">' + I('eye') + '샘플 데이터 불러오기</button>' +
      '<button class="btn danger" data-act="reset" type="button">' + I('trash') + '모든 기록 지우기</button></div>');
    return band('bar', '데이터 · 백업', '#/more') + '<main class="view">' + h.join('') + '</main>';
  }

  /* ================================================================ 2.3 VIP(태신자) */
  function vipMeta(db, v) {
    var link = v.memberId ? MJ.byId(db.members, v.memberId) : null, t = MJ.vipLastTouch(v), n = t ? MJ.daysAgo(t) : null;
    return [v.relation, link ? '연결: ' + link.name : '', n == null ? '' : n === 0 ? '오늘 기록' : '마지막 기록 ' + n + '일 전'].filter(Boolean).join(' · ');
  }
  function vips() {
    var app = A(), db = app.db, g = app.curGroup();
    if (!g) return band('bar', 'VIP 명단', '#/more') + '<main class="view">' + onboarding() + '</main>';
    var all = MJ.vipsOf(db, g.id, { all: true });
    var stale = MJ.vipStale(db, g.id).map(function (v) { return v.id; });
    var h = ['<div class="toolbar"><button class="btn primary" data-act="new-vip" type="button">' + I('plus') + 'VIP 추가</button></div>'];
    h.push('<p class="hint">VIP(태신자)는 목장이 함께 기도하며 섬기고 초대하는 분입니다. 관계·메모·기록은 이 기기에만 남고, 보고서에는 이름과 단계만 나갑니다.</p>');
    if (!all.length) h.push(empty('spark', '아직 VIP 명단이 없습니다', '목원의 가족·이웃·직장 동료 가운데 함께 기도할 분을 올려 보세요. 섬긴 일과 기도를 적어 두면 오래 소식이 없을 때 홈에서 알려 드립니다.', '<button class="btn primary" data-act="new-vip" type="button">첫 VIP 추가</button>'));
    MJ.VIP_STAGES.forEach(function (st) {
      var list = all.filter(function (v) { return v.stage === st.k; });
      if (!list.length) return;
      h.push('<h3 class="month">' + esc(st.label) + (st.k === 'joined' ? ' (목원이 된 분)' : '') + ' · ' + list.length + '</h3><ul class="panel list">');
      list.forEach(function (v) {
        h.push('<li><button class="item" data-act="open-vip" data-id="' + esc(v.id) + '" type="button">' + av(v) +
          '<span class="main"><span class="title">' + esc(v.name) + '</span><span class="meta">' + esc(vipMeta(db, v) || '눌러서 기록하기') + '</span></span>' +
          '<span class="end">' + (stale.indexOf(v.id) >= 0 ? '<span class="tag due">소식 뜸</span>' : '') + I('right', 'sm') + '</span></button></li>');
      });
      h.push('</ul>');
    });
    return band('bar', 'VIP 명단', '#/more') + '<main class="view">' + h.join('') + '</main>';
  }
  function vipDetail(v) {
    var app = A(), db = app.db, g = MJ.byId(db.groups, v.groupId) || app.curGroup(), id = v.id;
    var cur = MJ.VIP_STAGES.map(function (x) { return x.k; }).indexOf(v.stage);
    var h = [];
    h.push('<section class="person">' + av(v, 'lg') + '<div><h2>' + esc(v.name) + '</h2><p class="who-line">' + esc(['VIP(태신자)', v.relation].filter(Boolean).join(' · ')) + '</p><p>' + esc(MJ.vipStageLabel(v.stage)) + (v.phone ? ' · ' + esc(v.phone) : '') + '</p></div></section>');
    h.push('<div class="quick vip-quick">' +
      (v.phone ? '<a class="qbtn" href="' + esc(MJ.telHref(v.phone)) + '">' + I('phone') + '<span>전화</span></a>' : '') +
      '<button class="qbtn" data-act="vip-log" data-id="' + esc(id) + '" data-kind="serve" type="button">' + I('gift') + '<span>섬긴 일</span></button>' +
      '<button class="qbtn" data-act="vip-log" data-id="' + esc(id) + '" data-kind="pray" type="button">' + I('pray') + '<span>기도 기록</span></button></div>');
    h.push(sectionHead('지금 어디쯤', '<span class="count">눌러서 바꾸기</span>'));
    h.push('<ol class="panel steps">' + MJ.VIP_STAGES.map(function (s, i) {
      var done = i <= cur;
      return '<li class="' + (done ? 'done' : '') + '"><button type="button" data-act="vip-stage" data-id="' + esc(id) + '" data-v="' + s.k + '" aria-pressed="' + (i === cur) + '">' +
        '<span class="num">' + (done ? I('check', 'sm') : i + 1) + '</span><span class="main"><b>' + s.label + '</b><small>' + (i === cur ? '지금 단계' : done ? '지나옴' : '') + '</small></span></button></li>';
    }).join('') + '</ol>');
    if (v.stage === 'joined') {
      var jm = v.joinedMemberId ? MJ.byId(db.members, v.joinedMemberId) : null;
      h.push('<section class="panel next-card k-newcomer"><span class="nc-ico">' + I('userplus') + '</span><p>' + (jm ? esc(jm.name) + '님은 목원(새가족)으로 옮겨졌습니다.' : '등록하셨군요! 새가족 목원으로 옮기면 출석과 정착 단계를 챙길 수 있습니다.') + '</p>' +
        (jm ? '<button class="btn" type="button" data-act="open-member" data-id="' + esc(jm.id) + '">' + I('right', 'sm') + '목원 화면</button>' : '<button class="btn primary" type="button" data-act="vip-convert" data-id="' + esc(id) + '">' + I('userplus', 'sm') + '목원으로 등록</button>') + '</section>');
    }
    h.push(sectionHead('기본 정보'));
    h.push('<section class="panel form-panel">' +
      '<div class="row2">' + field('이름', input('vip.name', id, v.name, '이름')) + field('연락처 (선택)', input('vip.phone', id, v.phone, '010-0000-0000', 'tel', ' inputmode="tel"')) + '</div>' +
      '<div class="row2">' + field('관계', input('vip.relation', id, v.relation, '예: 박서윤 님 직장 동료')) +
      field('연결된 목원', '<select class="select" data-bind="vip.memberId" data-id="' + esc(id) + '">' + memberOptions(g.id, v.memberId, '없음') + '</select>') + '</div>' +
      field('메모 ' + I('lock', 'sm') + ' <em>이 기기에만 — 어떤 보고서·공유에도 나가지 않습니다</em>', textarea('vip.note', id, v.note, '형편, 기도할 일, 마음 문이 열린 계기', 3)) + '</section>');
    var log = v.log.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    h.push(sectionHead('섬긴 일과 기도', '<span class="count">' + log.length + '</span>'));
    if (!log.length) h.push('<div class="panel calm"><p>아직 기록이 없습니다. 위의 "섬긴 일"·"기도 기록"을 눌러 남겨 주세요.</p></div>');
    else h.push('<ul class="panel timeline">' + log.map(function (l) {
      var k = MJ.VIP_LOG_KINDS.filter(function (x) { return x.k === l.kind; })[0];
      return '<li><button type="button" data-act="vip-log-edit" data-id="' + esc(id) + '" data-sub="' + esc(l.id) + '"><time>' + MJ.fmtShort(l.date) + '</time><span>' + I(l.kind === 'pray' ? 'pray' : l.kind === 'share' ? 'users' : 'gift', 'sm') + ' <b>' + esc(k ? k.label : '') + '</b> ' + esc(l.text) + '</span></button></li>';
    }).join('') + '</ul>');
    h.push('<div class="share-grid"><button class="btn danger" data-act="del-vip" data-id="' + esc(id) + '" type="button">' + I('trash') + 'VIP 명단에서 삭제</button></div>');
    return band('bar', esc(v.name), '#/vips') + '<main class="view">' + h.join('') + '<p class="saved-note">입력하는 즉시 저장됩니다</p></main>';
  }

  function help() {
    var Q = [
      ['매주 어떻게 쓰나요?', '모임이 끝나면 홈의 <b>오늘 모임 기록하기</b>를 누릅니다. 전원 출석으로 시작하니 빠진 분만 결석·지각으로 바꾸고, 기도제목과 한 줄 요약을 적으면 끝입니다. 저장은 자동입니다.'],
      ['"오늘 챙길 사람"은 어떻게 정해지나요?', '2주 연속 결석, 연락 주기(기본 2주) 동안 만나거나 연락하지 않은 분, 후속 조치가 남은 심방, 7일 안의 생일·결혼기념일, 새가족의 다음 정착 단계를 모아서 급한 순서로 보여 줍니다. 전화·문자 후 <b>✓(연락 기록)</b>을 누르면 목록에서 빠집니다.'],
      ['카카오톡으로 보내려면?', '모임 화면 아래 <b>카톡 요약 보내기</b>를 누르면 공유 창이 뜹니다. 카카오톡을 고르세요. 공유 창이 없는 컴퓨터에서는 글이 복사되니 붙여 넣으면 됩니다.'],
      ['홈 화면에 설치하기', '<b>안드로이드(크롬/삼성 인터넷)</b>: 주소창 메뉴(⋮) → "홈 화면에 추가" 또는 "앱 설치".<br><b>아이폰(사파리)</b>: 아래 공유 버튼 → "홈 화면에 추가".<br>설치하면 인터넷이 없어도 열립니다.'],
      ['기록은 어디에 저장되나요?', '이 휴대폰의 브라우저 안에만 저장되고 어떤 서버로도 보내지 않습니다. 그래서 휴대폰을 바꾸거나 브라우저 데이터를 지우면 사라집니다. 한 달에 한 번 <b>데이터 → 백업 파일 저장</b>을 해 두세요.'],
      ['다른 휴대폰으로 옮기려면?', '지금 휴대폰에서 백업 파일을 저장(또는 "백업 파일 보내기"로 나에게 전송)하고, 새 휴대폰에서 앱을 연 뒤 <b>데이터 → 백업에서 복원</b>을 누르세요.'],
      ['절기 표시의 색이 바뀌는 이유', '화면 위쪽의 작은 절기 표시만 교회력을 따라 색이 바뀝니다. 대림절은 보라, 성탄·부활은 금색, 사순절은 자주, 성령강림절은 빨강, 창조절은 초록입니다. 설정의 "교회력 표시"에서 숨길 수 있습니다.'],
      ['새가족 돌봄(4호)에서 파일을 받았어요', '담당 교역자가 보낸 "목장으로-…mokjang.json" 파일은 데이터 · 백업 → "백업 복원 · 받은 파일 열기"로 엽니다. 목장을 고르면 새가족 목원으로 들어가고, 지금 기록은 바뀌지 않습니다. 같은 분이 이미 있으면 건너뜁니다.'],
      ['여러 분께 한 번에 문자를 보내려면?', '홈의 <b>한 분씩 문자</b>(모임 안내)나 "오늘 챙길 사람" 옆 <b>차례로 문자</b>를 누르세요. 이름마다 "보내기"를 누르면 그분 이름이 들어간 문자 창이 열리고, 보내고 돌아와 다음 분을 누르면 됩니다. 안부·생일 문자는 연락 기록도 함께 남습니다.'],
      ['목원 사진을 넣으려면?', '목원 화면 위쪽 이름 동그라미를 누르고 사진을 찍거나 고르세요. 작게 줄여서 이 기기에만 저장하고, 보고서·카톡 요약·명단 파일에는 들어가지 않습니다. 백업 파일에는 함께 들어갑니다.'],
      ['"정착 한 달 안부"가 떴어요', '새가족 정착 단계에서 <b>목장 정착</b>을 표시한 날부터 한 달, 석 달이 되면 안부를 여쭐 때라고 알려 드립니다. 전화나 문자를 하고 ✓(연락 기록)을 누르면 사라집니다.'],
      ['비공개 메모는?', '목원 화면의 비공개 메모는 보고서·카톡 요약·AI 브리프 어디에도 들어가지 않습니다. 단, 백업 파일에는 들어가니 백업은 "암호 걸어 백업"을 권합니다.'],
      ['VIP(태신자) 명단은?', '목장이 함께 기도하며 섬기는 분을 더보기 → <b>VIP 명단</b>에 올립니다. 기도 중 → 만나는 중 → 목장 초대 → 예배 참석 → 등록 순으로 단계를 눌러 바꾸고, 섬긴 일과 기도를 날짜와 함께 적습니다. 모임 화면의 "VIP 나눔"에서도 적을 수 있습니다. 3주 넘게 기록이 없으면 홈에서 알려 드리고, "등록"이 되면 버튼 하나로 새가족 목원이 됩니다. 보고서에는 이름과 단계만 나갑니다.'],
      ['특별한 날 알림은?', '생일·결혼기념일·세례일과 목원 화면 "특별한 날"에 넣은 추모일(기일)·기타 기념일이 14일 안에 있으면 홈 <b>다가오는 특별한 날</b>에 나옵니다. 축하 문자 또는 위로 문자를 한 번에 보낼 수 있습니다. 날짜는 <b>양력</b>입니다. 음력 기일은 그해 양력 날짜로 적어 주세요. 캘린더(.ics) 파일에도 해마다 들어갑니다.'],
      ['"민감"으로 가리기는?', '기도제목·돌봄 기록·모임 나눔 메모·목양 메모에서 <b>민감한 내용으로 가리기</b>를 켜면 자물쇠 표시가 붙고, 카톡 요약·주간·월간 보고·목원 카드·교육국 통합·AI 브리프·인쇄·명단 파일 어디에도 나가지 않습니다. 앱 안에서는 그대로 보이고 백업 파일에는 들어갑니다.']
    ];
    return band('bar', '도움말', '#/more') + '<main class="view"><div class="panel faq">' + Q.map(function (q, i) {
      return '<details' + (i === 0 ? ' open' : '') + '><summary>' + q[0] + I('down', 'sm') + '</summary><p>' + q[1] + '</p></details>';
    }).join('') + '</div></main>';
  }

  MJ.Views = {
    home: home, meetings: meetings, meetingEditor: meetingEditor, members: members, memberDetail: memberDetail, prayer: prayer,
    more: more, care: care, reports: reports, templates: templates, groups: groups, settings: settings, data: data, help: help,
    band: band, av: av, field: field, seg: seg, memberOptions: memberOptions, tagFor: tagFor,
    vips: vips, vipDetail: vipDetail, lockTag: lockTag
  };
})(typeof window !== 'undefined' ? window : globalThis);

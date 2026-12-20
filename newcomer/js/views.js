/* =========================================================================
   새가족 돌봄 2.3 — views (화면 HTML 문자열)
   모든 사용자 입력은 esc()를 거칩니다. data-act = 클릭, data-bind = 입력 즉시 저장.
   ========================================================================= */
(function (root) {
  'use strict';
  var NC = root.NC, esc = NC.esc, I = NC.icon;
  var A = function () { return NC.App; };

  /* ---------------------------------------------------------------- 작은 조각 */
  function av(n, cls) {
    if (n.photo) return '<span class="av photo' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><img src="' + esc(n.photo) + '" alt=""></span>';
    return '<span class="av' + (cls ? ' ' + cls : '') + '" style="background:' + NC.avatarColor(n.id + n.name) + '" aria-hidden="true">' + esc(NC.initials(n.name)) + '</span>';
  }
  var SEV_CLS = { danger: 'urgent', warn: 'due', info: 'new' };
  function alertTag(a) { return '<span class="tag ' + SEV_CLS[a.sev] + '">' + esc(a.title) + '</span>'; }
  function stageTag(n) {
    if (n.status === 'paused') return '<span class="tag rest">잠시 쉼</span>';
    if (n.status === 'left') return '<span class="tag rest">연락 끊김</span>';
    return '<span class="tag ' + (n.stage === 'settled' ? 'ok' : 'season') + ' st-' + n.stage + '">' + esc(NC.stageOf(n.stage).short) + '</span>';
  }
  function snoozeTag(n) {
    if (NC.isSnoozed(n)) return '<span class="tag rest">' + esc(NC.fmtShort(n.snoozeUntil)) + '까지 미룸</span>';
    if (NC.snoozeReturned(n)) return '<span class="tag due">미뤄 둔 분</span>';
    return '';
  }
  function relSel(name, cur, blank) {
    return '<select class="select" name="' + name + '">' + (blank ? '<option value="">' + esc(blank) + '</option>' : '') +
      NC.RELATIONS.filter(function (r) { return r !== '본인'; }).map(function (r) { return '<option' + (r === cur ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select>';
  }
  /* 가족 한 줄 입력 (등록 시트·데스크 공용). i = 번호 */
  function famRow(i, desk) {
    return '<div class="fam-row" data-fam-row="' + i + '">' +
      '<div class="row2">' + field('관계', relSel('fam_rel_' + i, i === 0 ? '배우자' : '자녀')) + field('이름', '<input class="input" name="fam_name_' + i + '" autocomplete="off" placeholder="이름">') + '</div>' +
      '<div class="row2">' + (desk ? '' : field('연락처 (선택)', '<input class="input" name="fam_phone_' + i + '" type="tel" inputmode="tel" placeholder="010-0000-0000">')) +
      field('태어난 해 (자녀는 꼭)', '<input class="input" name="fam_by_' + i + '" inputmode="numeric" maxlength="4" placeholder="예: 2016">') + '</div></div>';
  }
  function dplus(n) { var d = NC.daysBetween(NC.dayOf(n.registeredAt), NC.todayISO()); return d === 0 ? '오늘' : 'D+' + d; }
  function sectionHead(title, aside) { return '<div class="sec-head"><h2>' + title + '</h2>' + (aside || '') + '</div>'; }
  function empty(icon, title, text, btn) { return '<div class="empty">' + I(icon, 'lg') + '<b>' + title + '</b><p>' + text + '</p>' + (btn || '') + '</div>'; }
  function field(label, html, cls) { return '<label class="field' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span>' + html + '</label>'; }
  function bindInput(kind, key, id, val, ph, type, extra) {
    return '<input class="input" type="' + (type || 'text') + '" data-bind="' + kind + '.' + key + '" data-id="' + esc(id) + '" value="' + esc(val) + '" placeholder="' + esc(ph || '') + '"' + (extra || '') + '>';
  }
  function bindArea(kind, key, id, val, ph, rows) {
    return '<textarea class="textarea" rows="' + (rows || 2) + '" data-bind="' + kind + '.' + key + '" data-id="' + esc(id) + '" placeholder="' + esc(ph || '') + '">' + esc(val) + '</textarea>';
  }
  function bindSelect(kind, key, id, val, opts, blank) {
    var list = opts.slice();
    if (val && list.indexOf(val) < 0) list.push(val);
    return '<select class="select" data-bind="' + kind + '.' + key + '" data-id="' + esc(id) + '">' + (blank != null ? '<option value="">' + esc(blank) + '</option>' : '') +
      list.map(function (o) { return '<option' + (o === val ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
  }
  function seg(act, cur, opts, extra) {
    return '<div class="seg" role="group">' + opts.map(function (o) {
      return '<button type="button" data-act="' + act + '" data-v="' + esc(o.v) + '"' + (extra || '') + ' aria-pressed="' + (String(o.v) === String(cur)) + '">' + esc(o.label) + '</button>';
    }).join('') + '</div>';
  }
  function radios(name, list, cur) {
    return '<div class="chips" role="radiogroup">' + list.map(function (o) {
      var v = typeof o === 'object' ? o.k : o, l = typeof o === 'object' ? o.label : o;
      return '<label class="chip"><input type="radio" name="' + name + '" value="' + esc(v) + '"' + (v === cur ? ' checked' : '') + '><span>' + esc(l) + '</span></label>';
    }).join('') + '</div>';
  }
  function checks(name, list, cur) {
    cur = cur || [];
    return '<div class="chips">' + list.map(function (o) {
      return '<label class="chip"><input type="checkbox" name="' + name + '" value="' + esc(o.k) + '"' + (cur.indexOf(o.k) >= 0 ? ' checked' : '') + '><span>' + esc(o.label) + '</span></label>';
    }).join('') + '</div>';
  }
  function datalists() {
    var db = A().db;
    function dl(id, list) { return '<datalist id="' + id + '">' + list.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'; }
    return dl('dl-barnabas', NC.barnabasList(db)) + dl('dl-mokjang', NC.mokjangList(db)) + dl('dl-visitor', NC.visitorList(db)) + dl('dl-hospital', NC.hospitalList(db)) +
      dl('dl-names', db.newcomers.map(function (n) { return n.name; }).concat(db.visits.map(function (v) { return v.name; })).filter(function (x, i, a) { return a.indexOf(x) === i; }));
  }

  /* ================================================================ band */
  function band(kind, title, back, aside) {
    var app = A(), s = app.season, db = app.db;
    if (kind === 'home') {
      var ribbon = s.ribbon.map(function (r) {
        return '<i style="left:' + (r.from * 100).toFixed(2) + '%;width:' + ((r.to - r.from) * 100).toFixed(2) + '%;background:' + r.tint + '" title="' + esc(r.name) + '"></i>';
      }).join('') + '<b style="left:' + (s.marker * 100).toFixed(2) + '%"></b>';
      var labels = ['대림', '성탄', '사순', '부활', s.ribbon.some(function (r) { return r.key === 'creation'; }) ? '창조절' : '성령강림 후'];
      return '<header class="band home-band">' +
        '<div class="band-top"><span class="who">' + esc([db.settings.church, db.settings.pastor].filter(Boolean).join(' · ') || '새가족 돌봄') + '</span><span class="app-name">새가족 돌봄</span></div>' +
        '<h1>' + esc(app.seasonFixed ? '새가족 돌봄' : s.label) + '</h1>' +
        '<p class="sub">' + esc(NC.fmtMD(NC.todayISO())) + (app.seasonFixed ? '' : ' · ' + esc(s.countdown)) + '</p>' +
        (app.seasonFixed ? '' : '<div class="ribbon" role="img" aria-label="교회력 한 해 중 오늘의 위치: ' + esc(s.label) + '">' + ribbon + '</div><div class="ribbon-labels" aria-hidden="true">' + labels.map(function (l) { return '<span>' + l + '</span>'; }).join('') + '</div>') +
        (db.settings.onboarded ? '<button class="band-btn" data-act="new-nc" type="button">' + I('userplus') + '새가족 등록</button>' : '') +
        '</header>';
    }
    return '<header class="band bar-band">' +
      (back ? '<a class="icon-btn" href="' + back + '" aria-label="뒤로">' + I('left') + '</a>' : '') +
      '<h1>' + title + '</h1>' + (aside || '<span class="season-chip">' + esc(app.seasonFixed ? (db.settings.church || '') : s.label) + '</span>') + '</header>';
  }

  /* ================================================================ 처음 */
  function onboarding() {
    return band('home') + '<main class="view"><div class="onboard">' +
      '<div class="ob-mark">' + I('sprout', 'lg') + '</div><h2>새가족 한 분 한 분을<br>정착까지 함께</h2>' +
      '<p>처음 오신 분을 등록하면 환영 연락, 4주 교육, 만남, 목장 정착까지 다음 할 일을 알려 드립니다. 연락이 늦어지면 홈 화면에 먼저 띄워 드립니다.</p>' +
      '<form class="panel ob-form" data-form="onboard">' +
      field('교회 이름', '<input class="input" name="church" placeholder="예: 예시교회" autocomplete="organization">') +
      field('담당자 (보고서·문자에 들어감)', '<input class="input" name="pastor" placeholder="예: 김OO 전도사">') +
      '<button class="btn primary block" type="submit">시작하기</button></form>' +
      '<div class="ob-alt"><button class="btn ghost" type="button" data-act="sample">' + I('eye') + '예시로 먼저 둘러보기</button>' +
      '<label class="btn ghost file-btn">' + I('download') + '백업·1.0 파일 열기<input type="file" accept=".json,application/json" data-act-change="restore" hidden></label></div>' +
      '<p class="hint">' + I('lock', 'sm') + ' 모든 기록은 이 기기 안에만 저장됩니다. 서버로 보내지 않습니다.</p>' +
      '</div></main>';
  }

  /* ================================================================ 홈 */
  function home() {
    var app = A(), db = app.db;
    if (!db.settings.onboarded) return onboarding();
    var alerts = NC.computeAlerts(db);
    var h = band('home') + '<main class="view">';
    if (!db.newcomers.length && !db.visits.length) {
      h += empty('sprout', '아직 등록한 새가족이 없습니다', '주일에 오신 분을 "새가족 등록"으로 적어 주세요. 교회 입구 태블릿에서는 "안내 데스크 모드"를 쓰면 새가족이 직접 적을 수 있습니다.',
        '<div class="ob-alt"><button class="btn primary" data-act="new-nc" type="button">' + I('userplus') + '새가족 등록</button><button class="btn" data-act="go" data-href="#/desk" type="button">' + I('tablet') + '안내 데스크 모드</button></div>') +
        '<button class="btn ghost more-btn" data-act="sample" type="button">' + I('eye') + '예시로 둘러보기</button>';
      return h + notices() + '</main>';
    }
    /* 오늘 챙길 분 */
    var bad = alerts.filter(function (a) { return a.sev !== 'info'; }).length;
    h += sectionHead('오늘 챙길 분', alerts.length ? '<span class="count">' + (bad ? '늦어짐 ' + bad + ' · ' : '') + alerts.length + '건</span>' : '');
    if (alerts.length) {
      var shown = app.ui.allAlerts ? alerts : alerts.slice(0, 6);
      h += '<ul class="list panel care">' + shown.map(alertRow).join('') + '</ul>';
      if (alerts.length > 6) h += '<button class="btn ghost sm more-btn" data-act="all-alerts" type="button">' + (app.ui.allAlerts ? '줄여 보기' : '모두 보기 (' + alerts.length + ')') + '</button>';
    } else h += '<div class="panel calm">' + I('check', 'lg') + '<b>늦어진 분이 없습니다</b><span>모두 제때 연락하고 있어요. 감사합니다.</span></div>';
    var sz = NC.snoozedList(db);
    if (sz.length) h += '<button class="btn ghost sm more-btn" type="button" data-act="go" data-href="#/people?snoozed=1">' + I('clock', 'sm') + '미뤄 둔 분 ' + sz.length + '명 · 가장 빠른 날 ' + esc(NC.fmtShort(sz[0].snoozeUntil)) + '</button>';

    /* 흐름 */
    var active = db.newcomers.filter(function (n) { return n.status === 'active'; });
    h += sectionHead('정착 흐름', '<a class="link" href="#/people">모두 보기</a>');
    h += '<div class="panel stage-strip">' + NC.STAGES.map(function (s) {
      var c = active.filter(function (n) { return n.stage === s.k; }).length;
      return '<button type="button" class="ss st-' + s.k + '" data-act="go" data-href="#/people?stage=' + s.k + '"><b>' + c + '</b><span>' + esc(s.short) + '</span></button>';
    }).join('') + '</div>';

    /* 주일 출석 */
    var lastSun = NC.recentSundays(1)[0], came = active.filter(function (n) { return NC.attended(n, lastSun); }).length;
    h += '<button class="panel sunday-card" type="button" data-act="go" data-href="#/sunday">' + '<span class="sc-ico">' + I('church') + '</span>' +
      '<span class="main"><span class="title">' + (lastSun === NC.todayISO() ? '오늘' : '지난') + ' 주일 출석 체크</span><span class="meta">' + esc(NC.fmtShort(lastSun)) + ' · ' +
      (came ? '새가족 ' + came + '명이 오셨습니다' : '체크해 두면 빠지신 분을 알려 드립니다') + '</span></span><span class="sc-num"><b>' + came + '</b><small>/ ' + active.length + '</small></span>' + I('right') + '</button>';

    /* 이번 주일 교육 */
    var sun = NC.nextSundayAfter(NC.addDays(NC.todayISO(), -1));
    var edu = NC.eduThisSunday(db);
    if (edu.length) {
      h += sectionHead('이번 주일 새가족 교육', '<button class="link" type="button" data-act="bulk-msg" data-v="edu">' + I('message', 'sm') + ' 안내 문자 · ' + esc(NC.fmtShort(sun)) + '</button>');
      h += '<ul class="list panel">' + edu.map(function (x) {
        return '<li><button class="item" type="button" data-act="go" data-href="#/n/' + esc(x.n.id) + '">' + av(x.n) + '<span class="main"><span class="title">' + esc(x.n.name) + '</span><span class="meta">' + x.e.week + '주차 · ' + esc(x.e.title) + (x.e.moved ? ' · 날짜 미뤄짐' : '') + '</span></span><span class="end">' + I('right') + '</span></button></li>';
      }).join('') + '</ul>';
    }

    /* 이번 달 */
    var st = NC.computeStats(db, NC.rangeOf('month'));
    h += sectionHead(NC.rangeOf('month').label + ' 한눈에', '<a class="link" href="#/reports">보고서</a>');
    h += '<div class="panel stats four"><div><b>' + st.registered + '</b><span>새로 등록</span></div><div><b>' + st.inProgress + '</b><span>함께 가는 중</span></div><div><b>' + st.settled + '</b><span>정착</span></div><div><b>' + st.visitsDone + '</b><span>심방</span></div></div>';
    return h + notices() + '<p class="saved-note">' + I('lock', 'sm') + ' 기록은 이 기기에만 저장됩니다</p></main>';
  }
  function alertRow(a) {
    var db = A().db, n = a.ncId ? NC.byId(db.newcomers, a.ncId) : null, v = a.visitId ? NC.byId(db.visits, a.visitId) : null;
    var lead = n ? av(n) : '<span class="ico">' + I(NC.careType(v.type).icon) + '</span>';
    var href = n ? '#/n/' + n.id : '';
    var btn = '';
    if (a.kind === 'no_contact' || a.kind === 'contact_due' || a.kind === 'absent' || a.kind === 'settle_check' || a.kind === 'snooze_back') btn = '<button class="btn sm" type="button" data-act="contact" data-id="' + esc(n.id) + '">' + I('phone', 'sm') + '연락</button>';
    else if (a.kind === 'pause_end') btn = '<button class="btn sm" type="button" data-act="reactivate" data-id="' + esc(n.id) + '">다시 함께</button>';
    else if (a.kind === 'ready') btn = '<button class="btn sm" type="button" data-act="apply-rec" data-id="' + esc(n.id) + '">옮기기</button>';
    else if (v) btn = '<button class="btn sm" type="button" data-act="visit-done" data-id="' + esc(v.id) + '">' + I('check', 'sm') + '다녀옴</button>';
    var main = '<span class="main"><span class="title">' + esc(a.name) + ' ' + alertTag(a) + '</span><span class="meta">' + esc(a.detail) + (n && n.barnabas ? ' · 바나바 ' + esc(n.barnabas) : '') + '</span></span>';
    var later = n && a.kind !== 'pause_end' ? '<button class="icon-btn snz-btn" type="button" data-act="snooze" data-id="' + esc(n.id) + '" aria-label="' + esc(a.name) + '님 다시 알려 주기 (미뤄 두기)" title="다시 알려 주기">' + I('clock', 'sm') + '</button>' : '';
    return '<li class="item care-row">' + (n ? '<a class="care-main" href="' + href + '">' : '<button class="care-main" type="button" data-act="edit-visit" data-id="' + esc(v.id) + '">') + lead + main + (n ? '</a>' : '</button>') +
      '<span class="end">' + btn + later + '</span></li>';
  }
  function notices() {
    var app = A(), db = app.db, h = '';
    var last = db.settings.lastBackupAt, cnt = db.newcomers.length + db.visits.length;
    if (cnt >= 3 && (!last || NC.daysBetween(NC.dayOf(last), NC.todayISO()) > 14)) {
      var lockOn = db.settings.lock && db.settings.lock.enabled;
      h += '<button class="notice warn" type="button" ' + (lockOn ? 'data-act="go" data-href="#/data"' : 'data-act="backup"') + '>' + I('alert') + '<span>' + (last ? '백업한 지 ' + NC.daysBetween(NC.dayOf(last), NC.todayISO()) + '일 지났습니다.' : '아직 백업한 적이 없습니다.') + (lockOn ? ' 눌러서 암호 백업을 받아 두세요.' : ' 누르면 바로 백업 파일을 저장합니다.') + '</span>' + I(lockOn ? 'right' : 'download') + '</button>';
    }
    h += (typeof Family !== 'undefined' ? Family.tipHtml('newcomer', I) : '');
    if (app.installPrompt && !app.ui.installDismissed) h += '<button class="notice" type="button" data-act="install">' + I('install') + '<span>홈 화면에 설치하면 인터넷이 없어도 바로 열립니다.</span>' + I('right') + '</button>';
    return h;
  }

  /* ================================================================ 새가족 목록 */
  function people() {
    var app = A(), db = app.db, u = app.ui.people;
    if (!db.settings.onboarded) return onboarding();
    var alerts = NC.computeAlerts(db);
    var list = NC.sortNewcomers(NC.filterNewcomers(db, { q: u.q, stage: u.stage, status: u.status, delayed: u.delayed, snoozed: u.snoozed, barnabas: u.barnabas, alerts: alerts }), u.sort, alerts);
    var szN = NC.snoozedList(db).length;
    var base = NC.filterNewcomers(db, { status: u.status, alerts: alerts });
    var h = band('bar', '새가족', '', '<button class="icon-btn" data-act="new-nc" type="button" aria-label="새가족 등록">' + I('userplus') + '</button>') + '<main class="view wide">';
    h += '<div class="toolbar"><div class="search">' + I('search') + '<input class="input" id="people-q" type="search" placeholder="이름·연락처·바나바·목장·동기로 찾기" value="' + esc(u.q) + '" aria-label="새가족 찾기"></div>' +
      '<select class="select sort" data-act-change="people-sort" aria-label="정렬">' + [['urgent', '급한 순'], ['recent', '최근 등록'], ['oldest', '오래된 등록'], ['name', '이름']].map(function (o) { return '<option value="' + o[0] + '"' + (u.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>';
    h += '<div class="chips scroll" role="group" aria-label="단계">' + [{ k: 'all', short: '전체' }].concat(NC.STAGES).map(function (s) {
      var c = s.k === 'all' ? base.length : base.filter(function (n) { return n.stage === s.k; }).length;
      return '<button class="chip" type="button" data-act="people-stage" data-v="' + s.k + '" aria-pressed="' + (u.stage === s.k) + '">' + esc(s.short) + ' <b>' + c + '</b></button>';
    }).join('') + '<button class="chip warn-chip" type="button" data-act="people-delayed" aria-pressed="' + !!u.delayed + '">' + I('alert', 'sm') + '늦어진 분만</button>' +
      (szN || u.snoozed ? '<button class="chip" type="button" data-act="people-snoozed" aria-pressed="' + !!u.snoozed + '">' + I('clock', 'sm') + '미뤄 둔 분 <b>' + szN + '</b></button>' : '') + '</div>';
    h += '<div class="toolbar">' + seg('people-status', u.status, [{ v: 'active', label: '함께 가는 중' }, { v: 'paused', label: '잠시 쉼' }, { v: 'left', label: '연락 끊김' }]) +
      (app.wide ? seg('people-view', u.view, [{ v: 'list', label: '목록' }, { v: 'board', label: '보드' }]) : '') + '</div>';
    if (!db.newcomers.length) return h + empty('sprout', '아직 등록한 분이 없습니다', '주일에 오신 분을 등록해 주세요.', '<button class="btn primary" data-act="new-nc" type="button">' + I('userplus') + '새가족 등록</button>') + '</main>';
    if (!list.length) return h + empty('search', '맞는 분이 없습니다', u.q ? '"' + esc(u.q) + '"으로 찾은 분이 없습니다.' : u.snoozed ? '지금 미뤄 둔 분이 없습니다.' : '조건을 바꿔 보세요.') + '</main>';
    if (u.snoozed) {
      h += '<p class="hint">' + I('clock', 'sm') + ' 정한 날이 되면 홈 "오늘 챙길 분"에 "미뤄 둔 분"으로 다시 나옵니다.</p>';
      return h + '<ul class="list panel">' + list.map(function (n) {
        return '<li class="item care-row"><a class="care-main" href="#/n/' + esc(n.id) + '">' + av(n) + '<span class="main"><span class="title">' + esc(n.name) + ' ' + stageTag(n) + '</span><span class="meta">' + esc(NC.fmtMD(n.snoozeUntil)) + '에 다시' + (n.snoozeReason ? ' · ' + esc(n.snoozeReason) : '') + '</span></span></a>' +
          '<span class="end"><button class="btn sm" type="button" data-act="snooze-cancel" data-id="' + esc(n.id) + '">지금 다시</button></span></li>';
      }).join('') + '</ul></main>';
    }
    if (app.wide && u.view === 'board' && u.stage === 'all') return h + board(list, alerts) + '</main>';
    h += '<ul class="list panel">' + list.map(function (n) { return personRow(n, alerts); }).join('') + '</ul>';
    return h + '<p class="hint center">' + list.length + '명</p></main>';
  }
  function personRow(n, alerts) {
    var al = NC.alertsFor(alerts, n.id)[0];
    var fam = n.familyId ? NC.familyOf(A().db, n).length : 0;
    var meta = [NC.fmtShort(n.registeredAt) + ' 등록', fam ? '가족 ' + (fam + 1) + '명' + (n.relation && n.relation !== '본인' ? ' · ' + n.relation : '') : '', n.barnabas ? '바나바 ' + n.barnabas : '', n.mokjang].filter(Boolean).join(' · ');
    return '<li><a class="item" href="#/n/' + esc(n.id) + '">' + av(n) + '<span class="main"><span class="title">' + esc(n.name) + ' ' + stageTag(n) + snoozeTag(n) + '</span><span class="meta">' + esc(meta) + '</span>' +
      (al ? '<span class="meta">' + alertTag(al) + '</span>' : '') + '</span><span class="end"><span class="dplus">' + esc(dplus(n)) + '</span>' + I('right') + '</span></a></li>';
  }
  function board(list, alerts) {
    return '<div class="board" role="list">' + NC.STAGES.map(function (s) {
      var col = list.filter(function (n) { return n.stage === s.k; });
      return '<section class="bcol st-' + s.k + '" data-drop="' + s.k + '" role="listitem" aria-label="' + esc(s.label) + '"><h3>' + I(s.icon, 'sm') + esc(s.label) + ' <span>' + col.length + '</span></h3>' +
        col.map(function (n) {
          var al = NC.alertsFor(alerts, n.id)[0];
          return '<a class="bcard" href="#/n/' + esc(n.id) + '" draggable="true" data-drag="' + esc(n.id) + '">' + '<b>' + esc(n.name) + '</b><small>' + esc(dplus(n)) + (n.barnabas ? ' · ' + esc(n.barnabas) : '') + '</small>' +
            (n.stage === 'education' ? '<small>교육 ' + NC.eduDone(n) + '/4</small>' : '') + (al ? alertTag(al) : '') + '</a>';
        }).join('') + (col.length ? '' : '<p class="hint">여기로 끌어 옮기기</p>') + '</section>';
    }).join('') + '</div>';
  }

  /* ================================================================ 새가족 상세 */
  function person(n) {
    var app = A(), db = app.db, alerts = NC.alertsFor(NC.computeAlerts(db), n.id), rec = NC.recommend(n), si = NC.stageIndex(n.stage);
    var h = band('bar', esc(n.name), '#/people', '<button class="icon-btn" data-act="nc-more" data-id="' + esc(n.id) + '" type="button" aria-label="더 보기">' + I('more') + '</button>') + '<main class="view">';
    h += '<div class="person"><button class="av-btn" type="button" data-act="photo" data-id="' + esc(n.id) + '" aria-label="' + (n.photo ? '사진 바꾸기' : '얼굴 사진 넣기') + '">' + av(n, 'lg') + '<span class="cam">' + I('camera', 'sm') + '</span></button>' +
      '<div><h2>' + esc(n.name) + '</h2><p>' + esc(NC.fmtMD(n.registeredAt)) + ' 등록 · ' + esc(dplus(n)) + (n.source ? ' · ' + esc(n.source) : '') + '</p>' +
      ((n.barnabas || n.mokjang) ? '<p class="who-line">' + [n.barnabas ? '바나바 ' + esc(n.barnabas) : '', n.mokjang ? esc(n.mokjang) : ''].filter(Boolean).join(' · ') + '</p>' : '') +
      '<div class="tags">' + stageTag(n) + snoozeTag(n) + alerts.map(alertTag).join('') + (n.fromDesk ? '<span class="tag">데스크 등록</span>' : '') + '</div></div></div>';
    /* 단계 */
    var entered = { registered: n.registeredAt };
    n.timeline.forEach(function (t) { if (t.type === 'stage' && t.to) entered[t.to] = t.at; });
    h += '<ol class="stepper" aria-label="정착 단계">' + NC.STAGES.map(function (s, i) {
      return '<li class="' + (i < si ? 'done' : i === si ? 'cur' : '') + '"><button type="button" data-act="set-stage" data-id="' + esc(n.id) + '" data-v="' + s.k + '" aria-current="' + (i === si ? 'step' : 'false') + '"><span class="dot">' + (i < si ? I('check', 'sm') : I(s.icon, 'sm')) + '</span><span>' + esc(s.short) + '</span>' +
        '<small class="st-date">' + (i <= si && entered[s.k] ? esc(NC.fmtShort(entered[s.k])) : '&nbsp;') + '</small></button></li>';
    }).join('') + '</ol>';
    /* 다음 걸음 */
    var ready = rec && rec.kind === 'advance';
    h += '<div class="panel next-card' + (ready ? ' ready' : '') + '" aria-label="다음 걸음"><span class="nc-ico">' + I(ready ? 'check' : n.stage === 'settled' ? 'users' : 'flag') + '</span><div class="nc-text"><b>' + esc(NC.nextStep(db, n)) + '</b>' + (rec && rec.kind === 'blocked' ? '<span>' + esc(rec.label) + ': ' + esc(rec.reason) + '</span>' : '') + '</div>' +
      (rec && rec.kind === 'advance' ? '<button class="btn primary" type="button" data-act="apply-rec" data-id="' + esc(n.id) + '">' + (rec.to === 'settled' ? '정착 완료로' : esc(NC.stageOf(rec.to).label) + '으로') + ' 옮기기</button>' : '') +
      (n.stage === 'settled' ? '<button class="btn" type="button" data-act="to-mokjang" data-id="' + esc(n.id) + '">' + I('send') + '목장 수첩으로 보내기</button>' : '') + '</div>';
    /* 다시 알려 주기 */
    if (NC.isSnoozed(n) || NC.snoozeReturned(n)) {
      var back = NC.snoozeReturned(n);
      h += '<div class="panel snooze-card' + (back ? ' back' : '') + '"><span class="nc-ico">' + I('clock') + '</span><div class="nc-text"><b>' + (back ? esc(NC.snoozeNote(n)) + ' — 다시 챙길 때입니다' : esc(NC.fmtMD(n.snoozeUntil)) + '에 다시 알려 드립니다') + '</b>' +
        '<span>' + (n.snoozeReason && !back ? esc(n.snoozeReason) + ' · ' : '') + (n.snoozedAt ? esc(NC.fmtMD(n.snoozedAt)) + '에 미룸' : '') + (back ? ' · 연락이 닿으면 이 표시는 저절로 사라집니다' : ' · 그때까지 홈 알림에서 빠집니다') + '</span></div>' +
        '<div class="snz-acts"><button class="btn sm" type="button" data-act="snooze" data-id="' + esc(n.id) + '">' + (back ? '또 미루기' : '날짜 바꾸기') + '</button><button class="btn sm ghost" type="button" data-act="snooze-cancel" data-id="' + esc(n.id) + '">' + (back ? '표시 지우기' : '미루기 취소') + '</button></div></div>';
    }
    /* 빠른 동작 */
    h += '<div class="quick">' +
      (n.phone ? '<a class="qbtn" href="tel:' + esc(NC.phoneDigits(n.phone)) + '" data-act="call" data-id="' + esc(n.id) + '">' + I('phone') + '<span>전화</span></a>' : '<button class="qbtn" type="button" data-act="focus-phone">' + I('phone') + '<span>번호 적기</span></button>') +
      '<button class="qbtn" type="button" data-act="message" data-id="' + esc(n.id) + '">' + I('message') + '<span>문자</span></button>' +
      '<button class="qbtn" type="button" data-act="log" data-id="' + esc(n.id) + '">' + I('note') + '<span>기록</span></button>' +
      '<button class="qbtn" type="button" data-act="new-visit" data-id="' + esc(n.id) + '">' + I('calendar') + '<span>심방 잡기</span></button></div>';
    /* 가족 */
    var fam = NC.familyOf(db, n);
    if (fam.length) {
      var behind = NC.familyBehind(db, n);
      h += sectionHead('함께 등록한 가족', '<button class="link" type="button" data-act="fam-add" data-id="' + esc(n.id) + '">+ 가족</button>');
      h += '<ul class="list panel">' + fam.map(function (m) {
        return '<li><a class="item" href="#/n/' + esc(m.id) + '">' + av(m) + '<span class="main"><span class="title">' + esc(m.name) + ' ' + stageTag(m) + '</span><span class="meta">' +
          esc([m.relation, m.birthYear ? m.birthYear + '년생' : '', m.phone].filter(Boolean).join(' · ')) + '</span></span><span class="end">' + I('right') + '</span></a></li>';
      }).join('') + '</ul>';
      if (behind.length && n.status === 'active') h += '<button class="btn block" type="button" data-act="fam-advance" data-id="' + esc(n.id) + '">' + I('users') + '가족 ' + behind.length + '명도 "' + esc(NC.stageOf(n.stage).label) + '"(으)로 함께 옮기기</button>';
    }
    /* 첫 주 연락 계획 */
    if (NC.showPlan(n)) {
      var plan = NC.firstWeekPlan(n), pdone = plan.filter(function (x) { return x.done; }).length;
      h += sectionHead('첫 주 연락 계획', '<span class="count">' + pdone + ' / ' + plan.length + '</span>');
      h += '<ul class="list panel edu plan">' + plan.map(function (p) {
        var tag = p.state === 'late' ? '<span class="tag due">늦었지만 함</span>' : p.done ? '<span class="tag ok">' + (p.auto ? '기록으로 체크' : '체크함') + '</span>' :
          p.state === 'overdue' ? '<span class="tag urgent">지남</span>' : p.state === 'today' ? '<span class="tag due">오늘까지</span>' : '<span class="tag new">' + esc(NC.fmtShort(p.due)) + '까지</span>';
        return '<li class="edu-row' + (p.done ? ' done' : '') + '"><label class="check"><input type="checkbox" data-act-change="plan" data-id="' + esc(n.id) + '" data-k="' + p.k + '"' + (p.done ? ' checked' : '') + (p.auto ? ' disabled' : '') + ' aria-label="' + esc(p.label) + ' 마침"><span></span></label>' +
          '<span class="main"><span class="title">' + esc(p.label) + '</span><span class="meta">' + (p.done && p.at ? esc(NC.fmtMD(p.at)) + ' · ' : esc(NC.fmtMD(p.due)) + '까지 · ') + esc(p.hint) + '</span></span>' + tag + '</li>';
      }).join('') + '</ul>';
    }
    /* 연락 기록 */
    var atts = NC.contactAttempts(n).slice().reverse(), sm = NC.attemptSummary(n);
    h += sectionHead('연락 기록', '<span class="count">' + (sm.total ? '시도 ' + sm.total + '번 · 닿음 ' + sm.reached + '번 ' : '') + '<button class="link" type="button" data-act="log" data-id="' + esc(n.id) + '">+ 기록</button></span>');
    h += atts.length ? '<ul class="panel timeline">' + atts.map(function (t) { return tlRow(n, t, true); }).join('') + '</ul>' :
      '<div class="panel calm"><span>아직 연락한 기록이 없습니다. 전화를 걸면 끝난 뒤 "통화함 / 안 받음"을 물어봅니다.</span></div>';
    /* 교육 */
    var sch = NC.eduSchedule(db, n);
    h += sectionHead('새가족 교육', '<span class="count">' + NC.eduDone(n) + ' / 4</span>');
    h += '<ul class="list panel edu">' + sch.map(function (e) {
      var tag = e.done ? '<span class="tag ok">' + esc(NC.fmtShort(e.at) || '마침') + '</span>' : e.state === 'today' ? '<span class="tag due">오늘</span>' : e.state === 'past' ? '<span class="tag rest">지난 주</span>' : e.next ? '<span class="tag new">' + esc(NC.relDay(e.date)) + '</span>' : '';
      return '<li class="edu-row' + (e.done ? ' done' : '') + '"><label class="check"><input type="checkbox" data-act-change="edu" data-id="' + esc(n.id) + '" data-week="' + e.week + '"' + (e.done ? ' checked' : '') + ' aria-label="' + e.week + '주차 마침"><span></span></label>' +
        '<span class="main"><span class="title">' + e.week + '주차 · ' + esc(e.title) + '</span><span class="meta">' + esc(NC.fmtMD(e.date)) + (e.moved && e.next ? ' · 미뤄진 날짜' : '') + '</span></span>' + tag + '</li>';
    }).join('') + '</ul>';
    /* 주일 출석 */
    var at = NC.attendanceOf(n, 8);
    h += sectionHead('주일 출석', '<span class="count">최근 8주 ' + at.count + '번' + (at.missed >= 2 ? ' · <em class="due-text">' + at.missed + '주 연속 빠짐</em>' : '') + '</span>');
    h += '<div class="panel att-strip" role="group" aria-label="최근 8주 주일 출석">' + at.weeks.map(function (w) {
      return '<button type="button" class="att-day' + (w.on ? ' on' : '') + '" data-act="att" data-id="' + esc(n.id) + '" data-v="' + w.date + '" aria-pressed="' + w.on + '" aria-label="' + esc(NC.fmtMD(w.date)) + ' 주일 ' + (w.on ? '출석' : '출석 안 함') + '">' +
        '<span class="ad-dot">' + (w.on ? I('check', 'sm') : '') + '</span><small>' + esc(NC.fmtShort(w.date)) + '</small></button>';
    }).join('') + '</div>';
    /* 정착 조건 */
    if (si >= 3) {
      h += sectionHead('정착 조건');
      h += '<ul class="list panel conds">' + NC.settleChecks(n).map(function (c) { return '<li class="' + (c.ok ? 'ok' : '') + '">' + I(c.ok ? 'check' : 'x', 'sm') + esc(c.label) + '</li>'; }).join('') + '</ul>';
    }
    /* 정보 */
    var id = n.id;
    h += sectionHead('기본 정보') + '<section class="panel form-panel">' +
      '<div class="row2">' + field('이름', bindInput('n', 'name', id, n.name)) + field('연락처', bindInput('n', 'phone', id, n.phone, '010-0000-0000', 'tel', ' id="nc-phone" inputmode="tel"')) + '</div>' +
      '<div class="row2">' + field('처음 오신 날', bindInput('n', 'regDay', id, NC.dayOf(n.registeredAt), '', 'date')) + field('태어난 해', bindInput('n', 'birthYear', id, n.birthYear, '예: 1985', 'text', ' inputmode="numeric" maxlength="4"')) + '</div>' +
      '<div class="row2">' + field('방문 경로', bindSelect('n', 'source', id, n.source, NC.SOURCES, '고르기')) + field('인도한 분', bindInput('n', 'referrer', id, n.referrer, '있다면 이름', 'text', ' list="dl-barnabas"')) + '</div>' +
      '<div class="row2">' + field('신앙', bindSelect('n', 'faith', id, n.faith, NC.FAITHS, '고르기')) + (n.familyId ? field('가족 안에서', bindSelect('n', 'relation', id, n.relation, NC.RELATIONS, '고르기')) : '<div class="field"><span>가족</span><button class="btn" type="button" data-act="fam-add" data-id="' + esc(id) + '">' + I('users', 'sm') + '가족 더하기·잇기</button></div>') + '</div>' +
      field('오시게 된 계기 (방문 동기)', bindArea('n', 'whyCame', id, n.whyCame, '어떻게 우리 교회에 오셨나요?')) +
      '<div class="row2">' + field('이전 교회', bindInput('n', 'prevChurch', id, n.prevChurch, '있다면')) + field('사는 곳', bindInput('n', 'area', id, n.area, '동네·아파트 정도')) + '</div>' +
      field('가족', bindInput('n', 'family', id, n.family, '예: 부부와 자녀 둘')) +
      '<div class="field"><span>자녀 교육부서</span><div class="chips">' + NC.DEPTS.map(function (d) {
        return '<button class="chip" type="button" data-act="dept" data-id="' + esc(id) + '" data-v="' + d.k + '" aria-pressed="' + (n.childrenDept.indexOf(d.k) >= 0) + '">' + esc(d.label) + '</button>';
      }).join('') + '</div></div>' +
      (n.childrenDept.length ? field('자녀 메모', bindInput('n', 'childrenNote', id, n.childrenNote, '이름·나이·학년')) : '') +
      '<div class="row2">' + field('담당 바나바', bindInput('n', 'barnabas', id, n.barnabas, '이름', 'text', ' list="dl-barnabas"')) + field('배정 목장', bindInput('n', 'mokjang', id, n.mokjang, '목장 이름', 'text', ' list="dl-mokjang"')) + '</div>' +
      field('첫인상 한 줄', bindInput('n', 'firstImpression', id, n.firstImpression, '다음에 만날 때 기억할 것')) +
      '</section>';
    h += sectionHead('나만 보는 기록', '<span class="count">' + I('lock', 'sm') + ' 단톡방·바나바 카드에 안 나감</span>') + '<section class="panel form-panel">' +
      field('기도제목', bindArea('n', 'prayer', id, n.prayer, '함께 기도할 제목')) + field('사역 메모', bindArea('n', 'notes', id, n.notes, '상담·사정 등 나만 알아야 할 것', 3)) + '</section>';
    /* 심방 */
    var vs = NC.sortVisits(NC.visitsFor(db, n.id));
    if (vs.length) { h += sectionHead('심방', '<span class="count">' + vs.length + '</span>') + '<ul class="list panel">' + vs.map(visitRow).join('') + '</ul>'; }
    /* 타임라인 */
    var tl = n.timeline.filter(function (t) { return !NC.isAttempt(t); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    h += sectionHead('지나온 길', '<span class="count">단계·교육·메모</span>');
    h += tl.length ? '<ul class="panel timeline">' + tl.map(function (t) { return tlRow(n, t); }).join('') + '</ul>' : '<div class="panel calm"><span>아직 단계 이동이나 메모가 없습니다.</span></div>';
    return h + datalists() + '</main>';
  }
  function tlText(t) {
    if (t.type === 'stage') return (t.from ? NC.stageOf(t.from).short + ' → ' : '') + NC.stageOf(t.to).label;
    if (t.type === 'call') return t.connected ? '전화 — 통화함' : '전화 — 받지 않음';
    if (t.type === 'visit') return t.visited ? '만남' : '찾아갔지만 못 만남';
    if (t.type === 'other') return t.connected ? '기타 연락 — 닿음' : '기타 연락 — 닿지 않음';
    if (t.type === 'education') return '새가족 교육 ' + (t.week || '') + '주차';
    return NC.ACTS[t.type].label;
  }
  function tlRow(n, t, withTime) {
    var miss = NC.isAttempt(t) && !NC.isReached(t);
    var tm = withTime && !/^\d{4}-\d{2}-\d{2}$/.test(t.at) ? NC.fmtTime(t.at) : '';
    return '<li><button type="button" data-act="tl-edit" data-id="' + esc(n.id) + '" data-sub="' + esc(t.id) + '"><time>' + esc(NC.fmtShort(t.at)) + (tm ? '<small>' + esc(tm) + '</small>' : '') + '</time><span class="tl-ico' + (miss ? ' miss' : '') + '">' + I(NC.ACTS[t.type].icon, 'sm') + '</span>' +
      '<span><b>' + esc(tlText(t)) + (miss ? ' <em class="miss-text">닿지 않음</em>' : '') + '</b>' + (t.note ? '<small>' + esc(t.note) + '</small>' : '') + (t.by ? '<small>' + esc(t.by) + '</small>' : '') + '</span></button></li>';
  }

  /* ================================================================ 주일 출석 */
  function sunday() {
    var app = A(), db = app.db, u = app.ui.sunday;
    if (!db.settings.onboarded) return onboarding();
    var days = NC.recentSundays(4), date = days.indexOf(u.date) >= 0 ? u.date : days[3];
    var list = db.newcomers.filter(function (n) { return n.status !== 'left' && NC.dayOf(n.registeredAt) <= date; }).sort(function (a, b) {
      return (a.stage === 'settled') - (b.stage === 'settled') || NC.stageIndex(a.stage) - NC.stageIndex(b.stage) || a.name.localeCompare(b.name, 'ko');
    });
    var came = list.filter(function (n) { return NC.attended(n, date); });
    var h = band('bar', '주일 출석', '#/') + '<main class="view">';
    h += seg('sun-date', date, days.map(function (d) { return { v: d, label: d === NC.todayISO() ? '오늘' : NC.fmtShort(d) }; }));
    h += '<div class="panel att-sum"><div><b>' + came.length + '</b><span>오신 분</span></div><div><b>' + (list.length - came.length) + '</b><span>못 오신 분</span></div><p>' + esc(NC.fmtMD(date)) + ' 주일 · 이름을 누르면 출석으로 바뀝니다</p></div>';
    if (!list.length) return h + empty('church', '이 주일에 체크할 분이 없습니다', '새가족을 먼저 등록해 주세요.') + '</main>';
    h += '<ul class="list panel att-list">' + list.map(function (n) {
      var on = NC.attended(n, date), miss = NC.missedInRow(n);
      return '<li><button class="item att-row' + (on ? ' on' : '') + '" type="button" data-act="att" data-id="' + esc(n.id) + '" data-v="' + date + '" aria-pressed="' + on + '">' + av(n) +
        '<span class="main"><span class="title">' + esc(n.name) + ' ' + stageTag(n) + '</span><span class="meta">최근 8주 ' + NC.attendanceOf(n, 8).count + '번' + (miss >= 2 ? ' · ' + miss + '주 연속 빠짐' : '') + '</span></span>' +
        '<span class="att-mark" aria-hidden="true">' + (on ? I('check') + '왔어요' : '체크') + '</span></button></li>';
    }).join('') + '</ul>';
    var absent = list.filter(function (n) { return !NC.attended(n, date) && n.phone && n.status === 'active'; });
    if (absent.length && date < NC.todayISO()) h += '<button class="btn block" type="button" data-act="bulk-msg" data-v="absent" data-date="' + date + '">' + I('message') + '못 오신 ' + absent.length + '분께 안부 문자</button>';
    return h + '<p class="hint center">' + I('lock', 'sm') + ' 출석은 이 기기에만 남고, 2주 연속 빠지시면 홈에서 알려 드립니다.</p></main>';
  }

  /* ================================================================ 심방 */
  function visitRow(v) {
    var b = NC.visitBucket(v), ct = NC.careType(v.type);
    var when = b === 'done' ? NC.fmtMD(v.completedDate) + ' 다녀옴' : NC.relDay(v.scheduledDate) + (v.time ? ' ' + v.time : '');
    var tag = b === 'overdue' ? '<span class="tag urgent">예정일 지남</span>' : b === 'today' ? '<span class="tag due">오늘</span>' : '';
    var place = NC.Reports.visitPlace(v);
    return '<li class="item care-row"><button class="care-main" type="button" data-act="edit-visit" data-id="' + esc(v.id) + '"><span class="ico ct-' + v.type + '">' + I(ct.icon) + '</span>' +
      '<span class="main"><span class="title">' + esc(v.name) + ' ' + tag + '</span><span class="meta">' + esc([ct.label, when, place, v.visitor].filter(Boolean).join(' · ')) + '</span>' +
      (b === 'done' && v.report ? '<span class="meta clamp">' + esc(v.report) + '</span>' : '') + '</span></button>' +
      '<span class="end">' + (b === 'done' ? '' : '<button class="btn sm" type="button" data-act="visit-done" data-id="' + esc(v.id) + '">' + I('check', 'sm') + '다녀옴</button>') + '</span></li>';
  }
  function care() {
    var app = A(), db = app.db, u = app.ui.care;
    if (!db.settings.onboarded) return onboarding();
    var h = band('bar', '심방', '', '<button class="icon-btn" data-act="new-visit" type="button" aria-label="심방 잡기">' + I('plus') + '</button>') + '<main class="view">';
    h += seg('care-tab', u.tab, [{ v: 'todo', label: '할 심방' }, { v: 'done', label: '다녀온 심방' }]);
    h += '<div class="chips scroll" role="group" aria-label="심방 종류">' + [{ k: 'all', label: '전체' }].concat(NC.CARE_TYPES).map(function (c) {
      return '<button class="chip" type="button" data-act="care-type" data-v="' + c.k + '" aria-pressed="' + (u.type === c.k) + '">' + esc(c.label) + '</button>';
    }).join('') + '</div>';
    var list = NC.sortVisits(db.visits.filter(function (v) { return (u.tab === 'done') === (v.status === 'done') && (u.type === 'all' || v.type === u.type); }));
    if (!list.length) {
      h += empty('calendar', u.tab === 'done' ? '다녀온 심방이 없습니다' : '잡힌 심방이 없습니다', '심방을 미리 잡아 두면 홈에서 그날 알려 드리고, 캘린더 파일로도 받을 수 있습니다.',
        '<button class="btn primary" data-act="new-visit" type="button">' + I('plus') + '심방 잡기</button>');
    } else if (u.tab === 'todo') {
      [['overdue', '예정일 지남'], ['today', '오늘'], ['upcoming', '다가오는 심방']].forEach(function (g) {
        var part = list.filter(function (v) { return NC.visitBucket(v) === g[0]; });
        if (part.length) h += '<h3 class="month">' + g[1] + ' · ' + part.length + '</h3><ul class="list panel">' + part.map(visitRow).join('') + '</ul>';
      });
    } else {
      var months = {};
      list.forEach(function (v) { var k = v.completedDate.slice(0, 7); (months[k] = months[k] || []).push(v); });
      Object.keys(months).sort().reverse().forEach(function (k) {
        h += '<h3 class="month">' + Number(k.slice(0, 4)) + '년 ' + Number(k.slice(5)) + '월 · ' + months[k].length + '</h3><ul class="list panel">' + months[k].map(visitRow).join('') + '</ul>';
      });
    }
    h += '<div class="share-grid tools"><button class="btn" type="button" data-act="print-care">' + I('print') + '병원·요양원 기도 목록</button><button class="btn" type="button" data-act="export-ics">' + I('calendar') + '캘린더에 넣기</button></div>';
    return h + '</main>';
  }

  /* ================================================================ 보고 */
  function bars(rows, max, cls) {
    max = Math.max(1, max);
    return '<ul class="hbars">' + rows.map(function (r) {
      return '<li><span class="hb-label">' + esc(r.label) + '</span><span class="hb-track"><i class="' + (cls || '') + (r.cls ? ' ' + r.cls : '') + '" style="width:' + Math.round(r.n / max * 100) + '%"></i></span><span class="hb-val">' + esc(r.val != null ? r.val : r.n) + '</span></li>';
    }).join('') + '</ul>';
  }
  function reports() {
    var app = A(), db = app.db, u = app.ui.report;
    if (!db.settings.onboarded) return onboarding();
    var range = NC.rangeOf(u.range), st = NC.computeStats(db, range);
    var h = band('bar', '보고') + '<main class="view">';
    h += seg('report-range', u.range, [{ v: 'week', label: '7일' }, { v: 'month', label: '이번 달' }, { v: 'quarter', label: '3달' }, { v: 'year', label: '올해' }, { v: 'all', label: '전체' }]);
    h += '<div class="panel stats four"><div><b>' + st.registered + '</b><span>새로 등록</span></div><div><b>' + (st.registered ? st.contactedRate + '%' : '-') + '</b><span>' + (db.settings.contactHours / 24) + '일 안 연락</span></div><div><b>' + st.settled + '</b><span>정착</span></div><div><b>' + st.visitsDone + '</b><span>심방</span></div></div>';
    if (st.avgContactHours != null) h += '<p class="hint center">첫 연락까지 평균 ' + (st.avgContactHours < 48 ? st.avgContactHours + '시간' : Math.round(st.avgContactHours / 24) + '일') + ' · 전체 정착률 ' + st.settleRate + '%</p>';
    h += sectionHead('정착 흐름', '<span class="count">' + esc(range.label) + ' 등록 ' + st.registered + '명</span>');
    h += st.registered ? '<div class="panel pad">' + bars(st.funnel.map(function (f) { return { label: f.short, n: f.reached, val: f.reached + '명 · ' + f.pct + '%', cls: 'st-' + f.k }; }), st.registered, 'funnel') + '</div>' : '<div class="panel calm"><span>이 기간에 등록한 분이 없습니다.</span></div>';
    if (st.bySource.length) {
      h += sectionHead('방문 경로', '<span class="count">' + esc(range.label) + ' 등록</span>') + '<div class="panel pad">' + bars(st.bySource.map(function (s) { return { label: s.key, n: s.total, val: s.total + '명' + (s.settled ? ' · 정착 ' + s.settled : '') }; }), st.bySource[0].total) + '</div>';
    }
    /* 정착률 (석 달 안) */
    var co = NC.cohortSettlement(db), bs = NC.settleBySource(db);
    h += sectionHead('정착률', '<span class="count">등록하고 석 달 안에 정착</span>');
    if (co.length) {
      h += '<div class="panel pad"><p class="hint">등록한 달마다 나눠 셉니다. 석 달이 아직 안 된 달은 "아직 이름"으로 둡니다.</p>' + bars(co.map(function (r) {
        return r.mature ? { label: r.short, n: r.rate, val: r.rate + '% (' + r.settled + '/' + r.total + '명)' } : { label: r.short, n: 0, val: '아직 이름 · ' + r.total + '명', cls: 'young' };
      }), 100, 'rate') + '</div>';
    } else h += '<div class="panel calm"><span>최근 1년 안에 등록한 분이 없습니다.</span></div>';
    if (bs.rows.length) {
      h += sectionHead('방문 경로별 정착률', '<span class="count">석 달이 지난 ' + bs.total + '명' + (bs.rate != null ? ' · 전체 ' + bs.rate + '%' : '') + '</span>') +
        '<div class="panel pad">' + bars(bs.rows.map(function (r) { return { label: r.key, n: r.rate, val: r.rate + '% (' + r.settled + '/' + r.total + '명)' }; }), 100, 'rate') +
        (bs.young ? '<p class="hint">석 달이 안 된 ' + bs.young + '명은 아직 셈에 넣지 않았습니다.</p>' : '') + '</div>';
    }
    if (st.byBarnabas.length) {
      h += sectionHead('바나바별', '<span class="count">맡은 분 · 연락 닿음 · 정착</span>') + '<ul class="list panel">' + st.byBarnabas.map(function (b) {
        return '<li class="item"><span class="main"><span class="title">' + esc(b.key) + '</span><span class="meta">함께 가는 중 ' + b.active + '명</span></span><span class="end nums"><b>' + b.total + '</b><b>' + b.contacted + '</b><b>' + b.settled + '</b></span></li>';
      }).join('') + '</ul>';
    }
    if (st.byMokjang.length) h += sectionHead('목장 배정') + '<div class="panel pad">' + bars(st.byMokjang.map(function (m) { return { label: m.key, n: m.total, val: m.total + '명 · 정착 ' + m.settled }; }), st.byMokjang[0].total) + '</div>';
    if (st.sundays.some(function (x) { return x.n; })) h += sectionHead('주일 출석', '<span class="count">새가족 · 최근 주일</span>') + '<div class="panel pad">' + bars(st.sundays.map(function (x) { return { label: NC.fmtShort(x.date), n: x.n, val: x.n + '명' }; }), Math.max.apply(null, st.sundays.map(function (x) { return x.n; }).concat([1]))) + '</div>';
    h += sectionHead('심방 종류', '<span class="count">다녀옴 ' + st.visitsDone + '건</span>') + '<div class="panel pad">' + bars(st.byType.map(function (t) { return { label: t.label, n: t.n }; }), Math.max.apply(null, st.byType.map(function (t) { return t.n; }))) + '</div>';
    /* 내보내기 */
    h += sectionHead('내보내기');
    h += '<section class="panel form-panel"><label class="toggle-row"><span><b>기도제목·병원 정보 넣기</b><small>교역자 회의용. 단톡방 안내에는 어떤 경우에도 넣지 않습니다</small></span><span class="switch"><input type="checkbox" data-act-change="report-private"' + (u.withPrivate ? ' checked' : '') + '><span></span></span></label>' +
      '<div class="share-grid"><button class="btn primary" type="button" data-act="print-report">' + I('print') + '보고서 인쇄·PDF</button><button class="btn" type="button" data-act="share-chat">' + I('share') + '단톡방 안내</button>' +
      '<button class="btn" type="button" data-act="export-md">' + I('file') + '옵시디언 노트</button><button class="btn" type="button" data-act="export-csv">' + I('download') + '명단 CSV</button></div></section>';
    h += sectionHead('단톡방 안내 미리보기', '<span class="count">' + I('lock', 'sm') + ' 민감정보 없음</span>') + '<pre class="report-pre">' + esc(NC.Reports.groupChatText(db, { range: range.kind === 'all' ? NC.rangeOf('week') : range })) + '</pre>';
    return h + '</main>';
  }

  /* ================================================================ 더보기 */
  function more() {
    var db = A().db;
    function row(href, icon, title, meta, act) {
      return '<li><' + (act ? 'button type="button" data-act="' + act + '"' : 'a href="' + href + '"') + ' class="item"><span class="ico">' + I(icon) + '</span><span class="main"><span class="title">' + title + '</span><span class="meta">' + meta + '</span></span><span class="end">' + I('right') + '</span></' + (act ? 'button' : 'a') + '></li>';
    }
    return band('bar', '더보기') + '<main class="view">' +
      '<ul class="list panel">' + row('#/sunday', 'church', '주일 출석 체크', '새가족이 예배에 오셨는지 한 번에') + row('#/desk', 'tablet', '안내 데스크 모드', '교회 입구 태블릿에서 새가족이 직접 적기') + row('#/reports', 'chart', '보고', '정착 흐름 · 바나바별 · 인쇄 · 단톡방') + '</ul>' +
      '<ul class="list panel">' + row('#/settings', 'sliders', '설정', '교회 · 연락 기준 · 교육 과정 · 글자 크기 · 잠금') + row('#/templates', 'message', '문자 문구', '환영 인사 · 교육 안내 · 만남 요청') +
      row('#/data', 'database', '데이터', '백업 · 암호 백업 · 복원 · 예시') + row('#/help', 'help', '도움말', '자주 묻는 질문 · 목장 수첩과 잇기') + '</ul>' +
      '<ul class="list panel">' + row('#/people?snoozed=1', 'clock', '미뤄 둔 분', '다시 알려 줄 날을 정해 둔 분 ' + NC.snoozedList(db).length + '명') + '</ul>' +
      (typeof Family !== 'undefined' ? Family.listHtml('newcomer', I) : '') +
      '<p class="saved-note">새가족 돌봄 ' + esc(A().VERSION) + ' · 새가족 ' + db.newcomers.length + '명 · 심방 ' + db.visits.length + '건</p></main>';
  }
  function settings() {
    var s = A().db.settings;
    return band('bar', '설정', '#/more') + '<main class="view">' +
      sectionHead('우리 교회') + '<section class="panel form-panel">' + field('교회 이름', bindInput('settings', 'church', '', s.church, '예시교회')) + field('담당자', bindInput('settings', 'pastor', '', s.pastor, '이름과 직분')) + '</section>' +
      sectionHead('경보 기준') + '<section class="panel form-panel"><div class="field"><span>환영 연락은 등록 뒤 이 시간 안에</span>' + seg('set-hours', s.contactHours, [24, 48, 72, 96, 120].map(function (x) { return { v: x, label: x / 24 + '일' }; })) + '</div>' +
      '<div class="field"><span>한 단계에 이만큼 머물면 알림</span>' + seg('set-stale', s.staleDays, [7, 10, 14, 21, 28].map(function (x) { return { v: x, label: x + '일' }; })) + '</div></section>' +
      sectionHead('새가족 교육 과정', '<span class="count">교회 교재 이름으로</span>') + '<section class="panel form-panel">' + s.curriculum.map(function (c, i) {
        return field((i + 1) + '주차', '<input class="input" data-bind="cur.' + i + '" data-id="" value="' + esc(c) + '">');
      }).join('') + '<p class="hint">등록한 날 다음 주일부터 한 주에 한 과씩 날짜를 잡아 드립니다.</p></section>' +
      sectionHead('보기') + '<section class="panel form-panel"><div class="field"><span>글자 크기</span>' + seg('set-font', s.fontScale, [{ v: 1, label: '보통' }, { v: 1.12, label: '크게' }, { v: 1.25, label: '아주 크게' }, { v: 1.4, label: '가장 크게' }]) + '</div>' +
      '<div class="field"><span>화면</span>' + seg('set-theme', s.theme, [{ v: 'auto', label: '기기 따라' }, { v: 'light', label: '밝게' }, { v: 'dark', label: '어둡게' }]) + '</div>' +
      '<div class="field"><span>머리띠 색</span>' + seg('set-season', s.seasonMode, [{ v: 'creation', label: '교회력(창조절)' }, { v: 'general', label: '교회력(일반)' }, { v: 'fixed', label: '앱 색 고정' }]) + '</div></section>' +
      sectionHead('잠금') + '<section class="panel form-panel"><label class="toggle-row"><span><b>PIN으로 잠그기</b><small>기도제목·건강 정보가 있으니 켜 두기를 권합니다</small></span><span class="switch"><input type="checkbox" data-act-change="lock-toggle"' + (s.lock.enabled ? ' checked' : '') + '><span></span></span></label>' +
      (s.lock.enabled ? '<div class="field"><span>다른 앱에 다녀온 뒤 잠그기</span>' + seg('set-lock-after', s.lock.after, [{ v: 1, label: '1분' }, { v: 5, label: '5분' }, { v: 15, label: '15분' }, { v: 60, label: '1시간' }]) + '</div><button class="btn" type="button" data-act="change-pin">PIN 바꾸기</button>' : '') +
      '<label class="toggle-row"><span><b>데스크 모드에서 개인정보 동의 받기</b><small>새가족이 직접 적을 때 동의 상자를 보여 줍니다</small></span><span class="switch"><input type="checkbox" data-bind="settings.deskConsent" data-id=""' + (s.deskConsent ? ' checked' : '') + '><span></span></span></label></section>' +
      '</main>';
  }
  function templates() {
    var t = A().db.settings.templates;
    return band('bar', '문자 문구', '#/more') + '<main class="view"><p class="hint">{이름} {교회} {담당} {바나바} {목장} {주차} {과정} {날짜} 는 보낼 때 알맞게 바뀝니다.</p>' +
      Object.keys(NC.TEMPLATE_LABELS).map(function (k) {
        return '<section class="panel form-panel">' + field(NC.TEMPLATE_LABELS[k], '<textarea class="textarea" rows="4" data-bind="tpl.' + k + '" data-id="">' + esc(t[k]) + '</textarea>') +
          '<button class="btn ghost sm" type="button" data-act="tpl-reset" data-v="' + k + '">기본 문구로</button></section>';
      }).join('') + '</main>';
  }
  function data() {
    var app = A(), db = app.db, s = db.settings;
    return band('bar', '데이터', '#/more') + '<main class="view">' +
      '<div class="panel data-sum three"><div><b>' + db.newcomers.length + '</b><span>새가족</span></div><div><b>' + db.visits.length + '</b><span>심방</span></div><div><b>' + (s.lastBackupAt ? esc(NC.fmtShort(s.lastBackupAt)) : '없음') + '</b><span>마지막 백업</span></div></div>' +
      '<p class="hint">' + I('database', 'sm') + ' 저장 위치: ' + esc(app.storeLabel()) + '</p>' +
      sectionHead('백업') + '<section class="panel form-panel"><div class="share-grid"><button class="btn primary" type="button" data-act="backup">' + I('download') + '백업 파일 받기</button><button class="btn" type="button" data-act="backup-enc">' + I('lock') + '암호 걸어 백업</button></div>' +
      '<button class="btn" type="button" data-act="backup-share">' + I('share') + '백업 파일 보내기 (내 드라이브·메일)</button>' +
      '<p class="hint">개인정보가 들어 있으니 다른 사람에게 보낼 때는 꼭 "암호 걸어 백업"을 써 주세요.</p></section>' +
      sectionHead('불러오기') + '<section class="panel form-panel"><label class="btn file-btn">' + I('file') + '백업 파일 열기 (1.0·데스크 파일도 됨)<input type="file" accept=".json,application/json" data-act-change="restore" hidden></label>' +
      '<button class="btn" type="button" data-act="persist">' + I('database') + '이 기기에 오래 보관 요청</button></section>' +
      sectionHead('명단 내보내기') + '<section class="panel form-panel"><div class="share-grid"><button class="btn" type="button" data-act="export-csv">새가족 CSV</button><button class="btn" type="button" data-act="export-visit-csv">심방 CSV</button></div>' +
      '<p class="hint">CSV에는 기도제목·메모·병원 정보가 들어가지 않습니다. (보고 화면의 "기도제목·병원 정보 넣기"를 켜면 넣습니다)</p></section>' +
      sectionHead('그 밖') + '<section class="panel form-panel"><button class="btn" type="button" data-act="sample">' + I('eye') + '예시 기록 불러오기</button><button class="btn danger" type="button" data-act="reset">' + I('trash') + '모든 기록 지우기</button></section>' +
      '</main>';
  }
  function help() {
    var Q = [
      ['정착 단계는 어떻게 넘어가나요?', '전화가 닿거나 문자를 보내면 "환영 연락", 교육을 체크하면 "새가족 교육", 4주를 모두 마치거나 만나면 "심방·만남"으로 저절로 넘어갑니다. 받지 않은 전화, 찾아갔지만 못 만난 방문은 단계를 올리지 않습니다. 단계 동그라미를 눌러 직접 옮길 수도 있습니다.'],
      ['"정착 완료"는 언제 되나요?', '환영 연락이 닿았고, 직접 만났고, 목장이 정해지면 "정착 완료할 때"라고 알려 드립니다. 버튼 한 번으로 옮깁니다.'],
      ['빨간 경보는 무엇인가요?', '등록 뒤 3일(설정에서 바꿈)이 지나도 연락이 닿지 않은 분, 심방 예정일이 지난 일정입니다. 같은 단계에 14일 넘게 머문 분은 노란색으로 알려 드립니다. "잠시 쉼"으로 둔 분은 경보에서 빠집니다.'],
      ['바나바에게는 무엇이 가나요?', '새가족 화면 오른쪽 위 ⋯ → "바나바 카드 보내기". 이름·연락처·오신 계기·교육 일정만 갑니다. 기도제목, 사역 메모, 건강 정보는 가지 않습니다.'],
      ['목장 수첩(1호)과 어떻게 잇나요?', '정착을 마친 분 화면에서 "목장 수첩으로 보내기"를 누르면 파일이 만들어집니다. 목자에게 카톡으로 보내면, 목자가 목장 수첩 → 더보기 → 데이터 · 백업 → "백업 복원 · 받은 파일 열기"로 열어 목원으로 바로 넣습니다. 기도제목과 메모는 보내지 않습니다.'],
      ['안내 데스크 모드는요?', '교회 입구 태블릿에 띄워 두면 새가족이 이름·연락처·오신 계기를 직접 적습니다. 다른 분의 기록은 보이지 않고, 나갈 때는 PIN(켜 둔 경우)이 필요합니다. 태블릿에 적힌 분은 태블릿에서 백업 파일을 받아 담당자 기기에서 열고 "합치기"를 고르면 옮겨집니다.'],
      ['주일 출석은 왜 체크하나요?', '처음 몇 주가 가장 쉽게 끊기는 때입니다. 이름만 눌러 두면 2주 연속 빠지신 분을 홈에서 알려 드리고, 정착한 뒤 한 달·석 달에는 안부를 여쭐 때라고 알려 드립니다.'],
      ['사진은 어디로 가나요?', '이 기기와 백업 파일에만 있습니다. 바나바 카드, 목장 수첩 파일, 보고서, 단톡방 안내에는 들어가지 않습니다.'],
      ['여러 기기에서 함께 쓸 수 있나요?', '서버가 없어 자동으로 맞춰지지 않습니다. 한 사람(담당 교역자)이 기록하고, 바나바에게는 카드로, 목자에게는 파일로 나눠 주는 방식입니다. 기기를 바꿀 때는 백업 → 복원.'],
      ['연락 기록과 "첫 주 연락 계획"은 무엇인가요?', '전화·문자·손편지·방문을 할 때마다 "기록"으로 남기면 새가족 화면 "연락 기록"에 날짜와 시각, 누가 했는지가 쌓입니다. 받지 않은 전화도 남겨 두면 몇 번 시도했는지 보입니다(받지 않은 전화는 연락이 닿은 것으로 치지 않습니다). 처음 5주 동안은 "48시간 안 환영 연락 · 1주 안 다른 방법으로 한 번 더 · 손편지 · 두 번째 주일 인사"가 체크 목록으로 나오고, 기록을 남기면 저절로 체크됩니다.'],
      ['"다시 알려 주기"는 언제 쓰나요?', '출장·출산·병환처럼 지금은 연락을 미뤄야 할 때 씁니다. 홈 알림의 시계 단추나 새가족 화면에서 1주·2주·1달·날짜를 고르고 사유를 적으면, 그날까지 홈 알림에서 빠졌다가 그날 "미뤄 둔 분 (사유)"로 다시 나옵니다. 미뤄 둔 분 목록은 새가족 탭 "미뤄 둔 분" 칩이나 더보기에서 봅니다.'],
      ['가족이 함께 왔어요', '새가족 등록에서 "가족 함께 등록"을 켜고 배우자·자녀 이름을 적으면 한 분씩 따로 등록되고 가족으로 묶입니다. 기도제목·메모는 사람마다 따로 적습니다. 가족 화면에서 "가족도 함께 옮기기"로 단계를 한 번에 옮기고, 연락 기록을 남길 때 "가족 모두에게 기록"을 켜면 가족 모두에게 남습니다. 목장 수첩으로 보낼 때도 가족을 함께 보낼 수 있습니다.'],
      ['정착률은 어떻게 셈하나요?', '보고 화면에서 등록한 달마다 "석 달 안에 정착한 분 / 그 달에 등록한 분"을 보여 드립니다. 석 달이 아직 안 된 달은 "아직 이름"으로 두고 비율을 내지 않습니다. 방문 경로(지인 초대·전도·이사·온라인·지나가다 등)별 비율도 함께 나오며, 표에는 이름이 들어가지 않습니다.'],
      ['1.0을 쓰고 있었어요', '같은 브라우저에서 2.0을 열면 1.0 기록을 저절로 옮깁니다. 다른 곳에 있다면 1.0의 "JSON 백업" 파일을 데이터 → "백업 파일 열기"로 여세요.']
    ];
    return band('bar', '도움말', '#/more') + '<main class="view"><div class="panel faq">' + Q.map(function (q) { return '<details><summary>' + esc(q[0]) + I('down', 'sm') + '</summary><p>' + esc(q[1]) + '</p></details>'; }).join('') + '</div></main>';
  }

  /* ================================================================ 안내 데스크 */
  function desk() {
    var app = A(), s = app.db.settings, d = app.ui.desk;
    if (d.thanks) {
      return '<main class="desk"><div class="desk-thanks">' + '<div class="ob-mark">' + I('heart', 'lg') + '</div><h1>' + esc(d.thanks) + '님,<br>환영합니다!</h1><p>적어 주셔서 감사합니다. 곧 연락드리겠습니다.</p>' +
        '<button class="btn primary desk-big" type="button" data-act="desk-next">다음 분 적기</button></div>' +
        '<button class="desk-exit" type="button" data-act="desk-exit">' + I('x', 'sm') + '나가기</button></main>';
    }
    return '<main class="desk"><form class="desk-form" data-form="desk" autocomplete="off">' +
      '<header><p class="desk-church">' + esc(s.church || '우리 교회') + '</p><h1>처음 오신 것을<br>환영합니다</h1><p>아래 내용을 적어 주시면 교회 생활을 안내해 드리겠습니다.</p></header>' +
      field('이름 <em>*</em>', '<input class="input" name="name" required autocomplete="off" autocapitalize="off">') +
      field('연락처', '<input class="input" name="phone" type="tel" inputmode="tel" placeholder="010-0000-0000" autocomplete="off">') +
      '<div class="field"><span>어떻게 오셨나요?</span>' + radios('source', NC.SOURCES.filter(function (x) { return x !== '병원·심방'; })) + '</div>' +
      '<div class="field"><span>신앙생활</span>' + radios('faith', NC.FAITHS.filter(function (x) { return x !== '기타'; })) + '</div>' +
      field('함께 오신 가족', '<input class="input" name="family" placeholder="예: 아내, 자녀 둘">') +
      '<details class="desk-fam"><summary>' + I('users') + '가족도 함께 적기 (선택)' + I('down', 'sm') + '</summary><p class="hint">가족 한 분 한 분을 따로 환영해 드리려고 합니다. 아는 만큼만 적어 주세요.</p>' +
      [0, 1, 2].map(function (i) { return famRow(i, true); }).join('') + '</details>' +
      '<div class="field"><span>자녀가 있다면 (교회학교 안내)</span>' + checks('childrenDept', NC.DEPTS) + '</div>' +
      field('기도 부탁 (선택)', '<textarea class="textarea" name="prayer" rows="2"></textarea>') +
      (s.deskConsent ? '<label class="consent"><input type="checkbox" name="consent" required><span><b>개인정보 수집·이용에 동의합니다.</b> 적어 주신 이름·연락처·내용은 새가족 안내와 교회 생활 돌봄에만 쓰이며, 요청하시면 언제든 지웁니다.</span></label>' : '') +
      '<button class="btn primary desk-big" type="submit">' + I('check') + '적었어요</button></form>' +
      '<button class="desk-exit" type="button" data-act="desk-exit">' + I('x', 'sm') + '나가기</button></main>';
  }

  NC.Views = { famRow: famRow, relSel: relSel, snoozeTag: snoozeTag, home: home, people: people, person: person, care: care, reports: reports, more: more, settings: settings, templates: templates, data: data, help: help, desk: desk,
    sunday: sunday, onboarding: onboarding, field: field, radios: radios, checks: checks, av: av, datalists: datalists, tlText: tlText, visitRow: visitRow };
})(typeof window !== 'undefined' ? window : globalThis);

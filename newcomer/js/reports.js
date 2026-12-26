/* =========================================================================
   새가족 돌봄 2.3 — reports (순수 로직: 문자열 만들기)
   민감정보 등급
   - 단톡방 안내: 이름·단계·바나바·목장·심방 날짜/유형만. 연락처·병원·건강·기도제목·메모 없음
   - 바나바 카드: 위 + 연락처·방문 동기·자녀 부서. 기도제목·메모·건강 없음
   - 목장으로 보내기: 1호 목장 수첩용. 기도제목·사역 메모·병원 정보 없음
   - 주간 보고서: 기도제목·병원 정보는 "넣기"를 고를 때만
   - 정착률 표(등록 달별·방문 경로별): 숫자만. 이름 없음
   ========================================================================= */
(function (root) {
  'use strict';
  var NC = root.NC, esc = NC.esc;
  var BOM = '\uFEFF';

  function safeName(s) { return String(s || '').replace(/[\\\/:*?"<>|]+/g, '').replace(/\s+/g, '-').slice(0, 60); }
  function stamp() { var d = NC.now(); return NC.todayISO() + ' ' + NC.fmtTime(d.toISOString()); }
  function churchOf(db) { return db.settings.church || '우리 교회'; }
  function regDay(n) { return NC.dayOf(n.registeredAt); }
  function eduMarks(n) { var a = []; for (var w = 1; w <= 4; w++) a.push(n.education[w].done ? '●' : '○'); return a.join(''); }
  function visitPlace(v) {
    if (v.type === 'hospital') return [v.hospitalName, v.ward, v.room].filter(Boolean).join(' ');
    return v.place;
  }

  /* ---------------------------------------------------------- 옵시디언 */
  function markdown(db, range) {
    range = range || NC.rangeOf('all');
    var t = NC.todayISO(), st = NC.computeStats(db, range), alerts = NC.computeAlerts(db);
    var L = ['---', 'title: "새가족·심방 현황 ' + t + '"', 'date: ' + t, 'created: ' + NC.now().toISOString(), 'tags: [새가족, 심방, 정착]',
      'church: "' + churchOf(db).replace(/"/g, "'") + '"', 'period: "' + range.label + '"', 'source: 새가족 돌봄 2.3', '---', '',
      '# 새가족·심방 현황 (' + t + ')', '', '[[새가족사역]] · [[심방일지]] · [[목장 수첩]]', '',
      '## 정착 흐름 (' + range.label + ' 등록 ' + st.registered + '명)', '', '| 단계 | 도달 | 머무는 중 | 비율 | 이어짐 |', '|---|---:|---:|---:|---:|'];
    st.funnel.forEach(function (f) { L.push('| ' + f.label + ' | ' + f.reached + ' | ' + f.current + ' | ' + f.pct + '% | ' + f.conv + '% |'); });
    L.push('');
    var co = NC.cohortSettlement(db);
    if (co.length) {
      L.push('## 등록 달별 정착률 (석 달 안)', '', '| 등록 달 | 등록 | 석 달 안 정착 | 비율 |', '|---|---:|---:|---:|');
      co.forEach(function (r) { L.push('| ' + r.label + ' | ' + r.total + ' | ' + (r.mature ? r.settled : '-') + ' | ' + (r.mature ? r.rate + '%' : '아직 이름') + ' |'); });
      L.push('');
    }
    var bad = alerts.filter(function (a) { return a.sev !== 'info'; });
    if (bad.length) {
      L.push('> [!warning] 놓치지 말 분 ' + bad.length + '건');
      bad.forEach(function (a) { L.push('> - **' + a.name + '** — ' + a.title + ' (' + a.detail + ')'); });
    } else L.push('> [!success] 늦어진 분이 없습니다');
    L.push('');
    var ready = alerts.filter(function (a) { return a.kind === 'ready'; });
    if (ready.length) {
      L.push('> [!tip] 다음 단계로 옮길 분');
      ready.forEach(function (a) { L.push('> - **' + a.name + '** — ' + a.title); });
      L.push('');
    }
    var list = NC.sortNewcomers(db.newcomers.filter(function (n) { return n.status !== 'left'; }), 'urgent', alerts);
    L.push('## 새가족 (' + list.length + '명)', '');
    list.forEach(function (n) {
      var warn = NC.alertsFor(alerts, n.id).some(function (a) { return a.sev !== 'info'; });
      L.push('### ' + n.name + ' · ' + NC.stageOf(n.stage).label + (warn ? ' ⚠️' : '') + (n.status === 'paused' ? ' (잠시 쉼)' : ''));
      L.push('- 등록: ' + regDay(n) + (n.source ? ' · ' + n.source : '') + (n.referrer ? ' (인도: ' + n.referrer + ')' : '') + (n.faith ? ' · ' + n.faith : ''));
      var fam = NC.familyOf(db, n);
      if (fam.length) L.push('- 가족: ' + fam.map(function (m) { return m.name + (m.relation ? '(' + m.relation + ')' : ''); }).join(', '));
      if (n.whyCame) L.push('- 방문 동기: ' + n.whyCame);
      L.push('- 바나바: ' + (n.barnabas || '-') + ' · 목장: ' + (n.mokjang || '-'));
      L.push('- 교육: ' + NC.eduSchedule(db, n).map(function (e) { return e.week + '주차 ' + (e.done ? '✅' : '⬜'); }).join(' '));
      if (n.childrenDept.length) L.push('- 자녀: ' + n.childrenDept.map(NC.deptLabel).join(', ') + (n.childrenNote ? ' (' + n.childrenNote + ')' : ''));
      if (n.prayer) L.push('- 기도제목: ' + n.prayer);
      L.push('- 다음: ' + NC.nextStep(db, n));
      L.push('');
    });
    var vs = NC.sortVisits(db.visits.filter(function (v) { return v.status === 'scheduled' || NC.inRange(v.completedDate, range); }));
    L.push('## 심방 (' + vs.length + '건)', '');
    vs.forEach(function (v) {
      var b = NC.visitBucket(v);
      L.push('- [' + (b === 'done' ? 'x' : ' ') + '] ' + (b === 'done' ? v.completedDate : v.scheduledDate) + ' **' + v.name + '** · ' + NC.careType(v.type).label +
        (visitPlace(v) ? ' · ' + visitPlace(v) : '') + (v.visitor ? ' · ' + v.visitor : '') + (b === 'overdue' ? ' ⚠️ 예정일 지남' : ''));
      if (v.patientStatus) L.push('  - 상태: ' + v.patientStatus);
      if (v.recoveryPrayer || v.prayerRequest) L.push('  - 기도: ' + (v.recoveryPrayer || v.prayerRequest));
      if (v.report) L.push('  - 나눈 이야기: ' + v.report);
      if (v.followUp) L.push('  - 이어서 할 일: ' + v.followUp);
    });
    L.push('', '---', '_새가족 돌봄 2.3에서 만듦 · ' + stamp() + '_');
    return L.join('\n');
  }

  /* ---------------------------------------------------------- 주간 보고서 (A4) */
  function weeklyReportHtml(db, o) {
    o = o || {};
    var range = o.range || NC.rangeOf('week'), st = NC.computeStats(db, range), alerts = NC.computeAlerts(db), priv = !!o.withPrivate;
    var h = [];
    h.push('<div class="rep"><header class="rep-head"><div><h1>새가족·심방 보고</h1><p>' + esc(churchOf(db)) + ' · ' + esc(range.from ? NC.fmtMD(range.from) + ' ~ ' + NC.fmtMD(range.to) : '전체 기간') + '</p></div>' +
      '<p class="rep-by">작성 ' + esc(db.settings.pastor || '') + '<br>' + esc(NC.todayISO()) + '</p></header>');
    var kpi = [['새로 등록', st.registered + '명'], ['3일 안 연락', st.registered ? st.contactedRate + '%' : '-'], ['정착 완료', st.settled + '명'], ['함께 가는 중', st.inProgress + '명'], ['심방', st.visitsDone + '건']];
    h.push('<div class="rep-kpi">' + kpi.map(function (k) { return '<div><b>' + esc(k[1]) + '</b><span>' + esc(k[0]) + '</span></div>'; }).join('') + '</div>');
    h.push('<h2>1. 정착 흐름</h2><table><thead><tr><th>단계</th><th>도달</th><th>머무는 중</th><th>비율</th></tr></thead><tbody>' +
      st.funnel.map(function (f) { return '<tr><td>' + esc(f.label) + '</td><td>' + f.reached + '</td><td>' + f.current + '</td><td>' + f.pct + '%</td></tr>'; }).join('') + '</tbody></table>');
    var reg = db.newcomers.filter(function (n) { return NC.inRange(n.registeredAt, range); });
    h.push('<h2>2. 새로 오신 분 (' + reg.length + '명)</h2>');
    if (reg.length) {
      h.push('<table><thead><tr><th>이름</th><th>등록</th><th>경로</th><th>단계</th><th>바나바</th><th>목장</th><th>교육</th></tr></thead><tbody>' +
        reg.map(function (n) { return '<tr><td>' + esc(n.name) + '</td><td>' + esc(NC.fmtShort(n.registeredAt)) + '</td><td>' + esc(n.source) + '</td><td>' + esc(NC.stageOf(n.stage).short) + '</td><td>' + esc(n.barnabas) + '</td><td>' + esc(n.mokjang) + '</td><td>' + eduMarks(n) + '</td></tr>'; }).join('') + '</tbody></table>');
    } else h.push('<p class="muted">이 기간에 새로 등록한 분이 없습니다.</p>');
    var done = db.visits.filter(function (v) { return v.status === 'done' && NC.inRange(v.completedDate, range); });
    var plan = NC.sortVisits(db.visits.filter(function (v) { return v.status === 'scheduled'; })).slice(0, 12);
    h.push('<h2>3. 심방 (다녀옴 ' + done.length + '건 · 예정 ' + plan.length + '건)</h2>');
    if (done.length || plan.length) {
      h.push('<table><thead><tr><th>날짜</th><th>대상</th><th>유형</th><th>심방자</th><th>상태</th>' + (priv ? '<th>장소·상태</th>' : '') + '</tr></thead><tbody>' +
        NC.sortVisits(done.concat(plan)).map(function (v) {
          var b = NC.visitBucket(v);
          return '<tr><td>' + esc(NC.fmtShort(b === 'done' ? v.completedDate : v.scheduledDate)) + '</td><td>' + esc(v.name) + '</td><td>' + esc(NC.careType(v.type).label) + '</td><td>' + esc(v.visitor) + '</td><td>' +
            (b === 'done' ? '다녀옴' : b === 'overdue' ? '<b>예정일 지남</b>' : b === 'today' ? '오늘' : '예정') + '</td>' +
            (priv ? '<td>' + esc([visitPlace(v), v.patientStatus].filter(Boolean).join(' · ')) + '</td>' : '') + '</tr>';
        }).join('') + '</tbody></table>');
    } else h.push('<p class="muted">심방 기록이 없습니다.</p>');
    var bad = alerts.filter(function (a) { return a.sev !== 'info'; });
    h.push('<h2>4. 놓치지 말 분 (' + bad.length + ')</h2>' + (bad.length ? '<ul>' + bad.map(function (a) { return '<li><b>' + esc(a.name) + '</b> — ' + esc(a.title) + ' · ' + esc(a.detail) + '</li>'; }).join('') + '</ul>' : '<p class="muted">늦어진 분이 없습니다.</p>'));
    if (st.byBarnabas.length) {
      h.push('<h2>5. 바나바별</h2><table><thead><tr><th>바나바</th><th>맡은 분</th><th>연락 닿음</th><th>정착</th></tr></thead><tbody>' +
        st.byBarnabas.map(function (b) { return '<tr><td>' + esc(b.key) + '</td><td>' + b.total + '</td><td>' + b.contacted + '</td><td>' + b.settled + '</td></tr>'; }).join('') + '</tbody></table>');
    }
    h.push(settleTablesHtml(db, '6. 정착률 — 등록하고 석 달 안에 정착한 비율'));
    if (priv) {
      var pr = [];
      reg.concat(db.newcomers.filter(function (n) { return reg.indexOf(n) < 0 && n.status === 'active' && n.stage !== 'settled'; })).forEach(function (n) { if (n.prayer) pr.push([n.name, n.prayer]); });
      done.concat(plan).forEach(function (v) { var p = v.recoveryPrayer || v.prayerRequest; if (p) pr.push([v.name, p]); });
      h.push('<h2>7. 기도제목</h2>' + (pr.length ? '<ul>' + pr.map(function (x) { return '<li><b>' + esc(x[0]) + '</b> — ' + esc(x[1]) + '</li>'; }).join('') + '</ul>' : '<p class="muted">적은 기도제목이 없습니다.</p>'));
    }
    h.push('<footer class="rep-foot">새가족 돌봄 2.3 · ' + esc(stamp()) + (priv ? ' · 개인정보가 들어 있습니다. 보고 뒤 파기해 주세요.' : '') + '</footer></div>');
    return h.join('');
  }

  /* 정착률 두 표 (숫자만, 이름 없음) — 보고서 인쇄에 들어감 */
  function settleTablesHtml(db, title) {
    var co = NC.cohortSettlement(db), bs = NC.settleBySource(db), h = [];
    h.push('<h2>' + esc(title) + '</h2>');
    if (!co.length && !bs.rows.length) { h.push('<p class="muted">최근 1년 안에 등록한 분이 없습니다.</p>'); return h.join(''); }
    if (co.length) {
      h.push('<table class="settle"><thead><tr><th>등록한 달</th><th>등록</th><th>석 달 안 정착</th><th>비율</th></tr></thead><tbody>' + co.map(function (r) {
        return '<tr><td>' + esc(r.label) + '</td><td>' + r.total + '명</td><td>' + (r.mature ? r.settled + '명' : '-') + '</td><td>' + (r.mature ? '<b>' + r.rate + '%</b>' : '아직 이름') + '</td></tr>';
      }).join('') + '</tbody></table>');
    }
    if (bs.rows.length) {
      h.push('<table class="settle"><thead><tr><th>방문 경로</th><th>등록 (석 달 지남)</th><th>석 달 안 정착</th><th>비율</th></tr></thead><tbody>' + bs.rows.map(function (r) {
        return '<tr><td>' + esc(r.key) + '</td><td>' + r.total + '명</td><td>' + r.settled + '명</td><td><b>' + r.rate + '%</b></td></tr>';
      }).join('') + '</tbody></table>');
    }
    h.push('<p class="muted">석 달이 아직 안 된 달·분은 비율에서 뺐습니다' + (bs.young ? ' (석 달이 안 된 분 ' + bs.young + '명)' : '') + '. 연락이 끊긴 분도 등록 수에 들어갑니다.</p>');
    return h.join('');
  }

  /* ---------------------------------------------------------- 단톡방 안내 (민감정보 없음) */
  function groupChatText(db, o) {
    o = o || {};
    var range = o.range || NC.rangeOf('week');
    var L = ['[' + churchOf(db) + ' 새가족 소식] ' + NC.fmtMD(NC.todayISO()), ''];
    var reg = db.newcomers.filter(function (n) { return NC.inRange(n.registeredAt, range); });
    L.push('■ 새로 오신 분 ' + reg.length + '명');
    reg.forEach(function (n) { L.push('· ' + n.name + ' — ' + NC.stageOf(n.stage).short + (n.barnabas ? ' · 바나바 ' + n.barnabas : '') + (n.mokjang ? ' · ' + n.mokjang : '')); });
    var going = db.newcomers.filter(function (n) { return reg.indexOf(n) < 0 && n.status === 'active' && n.stage !== 'settled'; });
    if (going.length) {
      L.push('', '■ 함께 가는 중 ' + going.length + '명');
      going.forEach(function (n) { L.push('· ' + n.name + ' — ' + NC.stageOf(n.stage).short + (n.stage === 'education' ? ' ' + NC.eduDone(n) + '/4주' : '') + (n.barnabas ? ' · 바나바 ' + n.barnabas : '')); });
    }
    var settled = db.newcomers.filter(function (n) { var s = NC.settledAt(n); return s && NC.inRange(s, range); });
    if (settled.length) { L.push('', '■ 정착을 축하합니다'); settled.forEach(function (n) { L.push('· ' + n.name + (n.mokjang ? ' → ' + n.mokjang : '')); }); }
    var plan = NC.sortVisits(db.visits.filter(function (v) { return v.status === 'scheduled' && v.scheduledDate <= NC.addDays(NC.todayISO(), 7); }));
    if (plan.length) {
      L.push('', '■ 이번 주 심방');
      plan.forEach(function (v) { L.push('· ' + NC.fmtShort(v.scheduledDate) + ' ' + v.name + ' (' + NC.careType(v.type).label + ')'); });
    }
    L.push('', '새가족들이 교회에 잘 뿌리내리도록 이름을 불러 기도해 주세요.');
    return L.join('\n');
  }

  /* ---------------------------------------------------------- 바나바 카드 */
  function barnabasCard(db, n) {
    var sch = NC.eduSchedule(db, n), nx = sch.filter(function (x) { return x.next; })[0];
    var L = ['[' + churchOf(db) + ' 새가족 바나바 카드]', '',
      '■ ' + n.name + (n.birthYear ? ' (' + n.birthYear + '년생)' : ''),
      '· 연락처: ' + (n.phone || '-'),
      '· 처음 오신 날: ' + NC.fmtMD(n.registeredAt) + (n.source ? ' · ' + n.source : '') + (n.referrer ? ' (인도: ' + n.referrer + ')' : '')];
    if (n.faith) L.push('· 신앙: ' + n.faith + (n.prevChurch ? ' (' + n.prevChurch + ')' : ''));
    if (n.whyCame) L.push('· 오시게 된 계기: ' + n.whyCame);
    var fam = NC.familyOf(db, n);
    if (fam.length) L.push('· 함께 등록한 가족: ' + fam.map(function (m) { return m.name + (m.relation ? '(' + m.relation + ')' : ''); }).join(', '));
    else if (n.family) L.push('· 가족: ' + n.family);
    if (n.area) L.push('· 사는 곳: ' + n.area);
    if (n.childrenDept.length) L.push('· 자녀: ' + n.childrenDept.map(NC.deptLabel).join(', '));
    L.push('', '■ 지금: ' + NC.stageOf(n.stage).label);
    if (nx && n.stage !== 'settled') L.push('■ 새가족 교육: ' + nx.week + '주차 "' + nx.title + '" · ' + NC.fmtMD(nx.date));
    L.push('', '첫 4주 동안 한 주에 한 번 안부를 전하고, 주일에 먼저 다가가 함께 앉아 주세요.',
      '나눈 이야기는 ' + (db.settings.pastor || '담당 교역자') + '에게 알려 주세요.',
      '', '※ 이 카드의 연락처는 바나바 섬김에만 써 주시고, 다른 곳에 옮기지 말아 주세요.');
    return L.join('\n');
  }

  /* ---------------------------------------------------------- 1호 목장 수첩으로 */
  var MOKJANG_FORMAT = 'mokjang-newcomer';
  function mokjangPack(db, list) {
    list = list.filter(Boolean);
    var first = function (n, pred) { for (var i = 0; i < n.timeline.length; i++) if (pred(n.timeline[i])) return NC.dayOf(n.timeline[i].at); return ''; };
    return {
      format: MOKJANG_FORMAT, v: 1, from: db.settings.pastor || '', church: db.settings.church || '', sentAt: NC.now().toISOString(),
      groupName: list.length && list.every(function (n) { return n.mokjang === list[0].mokjang; }) ? list[0].mokjang : '',
      members: list.map(function (n) {
        var eduAt = [];
        for (var w = 1; w <= 4; w++) if (n.education[w].done && n.education[w].at) eduAt.push(NC.dayOf(n.education[w].at));
        var fam = NC.familyOf(db, n);
        var note = [n.whyCame ? '오시게 된 계기: ' + n.whyCame : '', n.faith ? '신앙: ' + n.faith : '', n.barnabas ? '바나바: ' + n.barnabas : '',
          fam.length ? '가족: ' + fam.map(function (m) { return m.name + (m.relation ? '(' + m.relation + ')' : ''); }).join(', ') : '',
          n.childrenDept.length ? '자녀: ' + n.childrenDept.map(NC.deptLabel).join(', ') : '', n.area ? '사는 곳: ' + n.area : ''].filter(Boolean).join(' / ');
        var m = {
          name: n.name, phone: n.phone, role: '새가족', joined: NC.dayOf(n.registeredAt), family: n.family, note: note, groupName: n.mokjang,
          steps: {
            visit: NC.dayOf(n.registeredAt), call: n.firstContactAt ? NC.dayOf(n.firstContactAt) : '',
            second: [first(n, function (t) { return t.type === 'education' && t.week; }), first(n, function (t) { return t.type === 'visit' && t.visited; })].filter(Boolean).sort()[0] || '',
            'class': NC.eduDone(n) === 4 ? (eduAt.sort().pop() || NC.todayISO()) : '',
            settled: n.stage === 'settled' ? NC.dayOf(NC.settledAt(n)) || NC.todayISO() : ''
          }
        };
        /* 2.3: 있으면 더하는 칸(받는 쪽은 몰라도 됨) */
        if (n.familyId) { m.familyKey = n.familyId; m.relation = n.relation; }
        if (n.birthYear) m.birthYear = n.birthYear;
        return m;
      })
    };
  }
  /* ---------------------------------------------------------- 11호 교인 명부로
     이름·연락처·가족 관계·사는 곳·목장·등록일만. 계기·신앙·기도제목·메모·사진은 넣지 않음 */
  function peoplePack(db, list) {
    return { format: 'church-apps.newfamily', v: 1, from: 'newcomer', by: db.settings.pastor || '', sentAt: NC.now().toISOString(), members: list.filter(Boolean).map(function (n) {
      return { ref: n.id, fam: n.familyId || '', name: n.name, rel: n.relation || '', phone: n.phone, birth: '', year: n.birthYear || '', address: n.area || '', group: n.mokjang || '', joined: NC.dayOf(n.registeredAt), kids: n.childrenDept.map(NC.deptLabel).join(', ') };
    }) };
  }
  function mokjangFileName(pkg) {
    var fam = pkg.members.length > 1 && pkg.members[0].familyKey && pkg.members.every(function (m) { return m.familyKey === pkg.members[0].familyKey; });
    var who = pkg.members.length === 1 ? pkg.members[0].name : fam ? pkg.members[0].name + '-가족' + pkg.members.length + '명' : pkg.members.length + '명';
    return safeName('목장으로-' + (pkg.groupName ? pkg.groupName + '-' : '') + who + '-' + NC.todayISO()) + '.mokjang.json';
  }

  /* ---------------------------------------------------------- CSV */
  function csvCell(v) { var s = String(v == null ? '' : v); return /[",\r\n]/.test(s) || /^[=+\-@]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function csv(rows) { return BOM + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n'); }
  function newcomerCSV(db, withPrivate) {
    var head = ['이름', '연락처', '등록일', '경로', '방문 동기', '신앙', '단계', '상태', '바나바', '목장', '교육(주)', '첫 연락', '자녀 부서', '가족', '사는 곳', '인도한 분', '함께 등록한 가족', '관계', '연락 시도', '닿은 연락'];
    if (withPrivate) head.push('기도제목', '메모');
    return csv([head].concat(db.newcomers.map(function (n) {
      var r = [n.name, n.phone, regDay(n), n.source, n.whyCame, n.faith, NC.stageOf(n.stage).label, NC.statusOf(n.status).label, n.barnabas, n.mokjang,
        NC.eduDone(n), n.firstContactAt ? NC.dayOf(n.firstContactAt) : '', n.childrenDept.map(NC.deptLabel).join(' '), n.family, n.area, n.referrer,
        NC.familyOf(db, n).map(function (m) { return m.name; }).join(' '), n.familyId ? n.relation : '', NC.attemptSummary(n).total, NC.attemptSummary(n).reached];
      if (withPrivate) r.push(n.prayer, n.notes);
      return r;
    })));
  }
  function visitCSV(db, withPrivate) {
    var head = ['대상', '유형', '상태', '예정일', '시간', '다녀온 날', '심방자', '연결된 새가족'];
    if (withPrivate) head.push('장소', '병원', '병동', '호실', '환우 상태', '기도제목', '나눈 이야기', '이어서 할 일');
    return csv([head].concat(NC.sortVisits(db.visits).map(function (v) {
      var n = v.linkedNewcomerId ? NC.byId(db.newcomers, v.linkedNewcomerId) : null;
      var r = [v.name, NC.careType(v.type).label, v.status === 'done' ? '다녀옴' : '예정', v.scheduledDate, v.time, v.completedDate, v.visitor, n ? n.name : ''];
      if (withPrivate) r.push(v.place, v.hospitalName, v.ward, v.room, v.patientStatus, v.recoveryPrayer || v.prayerRequest, v.report, v.followUp);
      return r;
    })));
  }

  /* ---------------------------------------------------------- 캘린더 (예정 심방·교육) */
  function icsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ics(db) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//newcomer-care//KO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:새가족 돌봄'];
    var stampv = NC.todayISO().replace(/-/g, '') + 'T000000Z', today = NC.todayISO();
    db.visits.filter(function (v) { return v.status === 'scheduled' && v.scheduledDate >= today; }).forEach(function (v) {
      var d = v.scheduledDate.replace(/-/g, '');
      var start = v.time ? 'DTSTART:' + d + 'T' + v.time.split(':').map(function (x) { return pad(Number(x)); }).join('') + '00' : 'DTSTART;VALUE=DATE:' + d;
      L.push('BEGIN:VEVENT', 'UID:' + v.id + '@newcomer-care', 'DTSTAMP:' + stampv, start, v.time ? 'DURATION:PT1H' : 'DURATION:P1D',
        'SUMMARY:' + icsEsc('심방 · ' + v.name + ' (' + NC.careType(v.type).label + ')'), 'LOCATION:' + icsEsc(visitPlace(v)),
        'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(v.name + ' 심방'), 'END:VALARM', 'END:VEVENT');
    });
    db.newcomers.filter(function (n) { return n.status === 'active' && n.stage !== 'settled'; }).forEach(function (n) {
      NC.eduSchedule(db, n).forEach(function (e) {
        if (e.done || e.date < today) return;
        L.push('BEGIN:VEVENT', 'UID:' + n.id + '-edu' + e.week + '@newcomer-care', 'DTSTAMP:' + stampv, 'DTSTART;VALUE=DATE:' + e.date.replace(/-/g, ''), 'DURATION:P1D',
          'SUMMARY:' + icsEsc('새가족 교육 ' + e.week + '주차 · ' + n.name), 'END:VEVENT');
      });
    });
    L.push('END:VCALENDAR');
    return L.join('\r\n');
  }

  /* ---------------------------------------------------------- 병원·요양원 기도 목록 (인쇄) */
  function careListHtml(db, o) {
    o = o || {};
    var list = db.visits.filter(function (v) { return v.type === 'hospital' && (v.status === 'scheduled' || NC.daysBetween(v.completedDate, NC.todayISO()) <= (o.days || 30)); });
    var seen = {}, rows = [];
    NC.sortVisits(list).forEach(function (v) { var k = v.name; if (seen[k]) return; seen[k] = true; rows.push(v); });
    rows.sort(function (a, b) { return (a.hospitalName + a.ward + a.room).localeCompare(b.hospitalName + b.ward + b.room, 'ko'); });
    return '<div class="rep"><header class="rep-head"><div><h1>병원·요양원 심방 기도 목록</h1><p>' + esc(churchOf(db)) + ' · ' + esc(NC.fmtMD(NC.todayISO())) + '</p></div></header>' +
      (rows.length ? '<table><thead><tr><th>이름</th><th>병원</th><th>병동·호실</th><th>회복 기도제목</th><th>최근 심방</th></tr></thead><tbody>' + rows.map(function (v) {
        return '<tr><td><b>' + esc(v.name) + '</b></td><td>' + esc(v.hospitalName) + '</td><td>' + esc([v.ward, v.room].filter(Boolean).join(' ')) + '</td><td>' + esc(v.recoveryPrayer || v.prayerRequest) + '</td><td>' + esc(NC.fmtShort(v.completedDate || v.scheduledDate)) + (v.status === 'scheduled' ? ' 예정' : '') + '</td></tr>';
      }).join('') + '</tbody></table>' : '<p class="muted">최근 30일 안의 병원·요양원 심방이 없습니다.</p>') +
      '<footer class="rep-foot">새가족 돌봄 2.3 · 건강 정보가 들어 있습니다. 예배 후 회수·파기해 주세요.</footer></div>';
  }

  /* ---------------------------------------------------------- 백업 봉투 */
  function backupObj(db) {
    var o = JSON.parse(JSON.stringify(db));
    o.exportedAt = NC.now().toISOString();
    o.settings.lock = { enabled: false, hash: '', salt: '', after: o.settings.lock ? o.settings.lock.after : 5 };
    return o;
  }
  function isBackup(o) { return !!(o && typeof o === 'object' && (o.app === 'newcomer-care' || o.app === 'newcomer-care-tracker' || Array.isArray(o.newcomers) || (o.data && Array.isArray(o.data.newcomers)))); }

  NC.Reports = { markdown: markdown, weeklyReportHtml: weeklyReportHtml, groupChatText: groupChatText, barnabasCard: barnabasCard,
    mokjangPack: mokjangPack, peoplePack: peoplePack, mokjangFileName: mokjangFileName, MOKJANG_FORMAT: MOKJANG_FORMAT,
    newcomerCSV: newcomerCSV, visitCSV: visitCSV, csvCell: csvCell, ics: ics, careListHtml: careListHtml,
    backupObj: backupObj, isBackup: isBackup, safeName: safeName, visitPlace: visitPlace, settleTablesHtml: settleTablesHtml };
})(typeof window !== 'undefined' ? window : globalThis);

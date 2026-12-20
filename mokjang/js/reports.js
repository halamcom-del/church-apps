/* =========================================================================
   목장 수첩 2.3 — reports (순수 로직)
   주간·월간·목원 카드·AI 브리프·카톡 요약·교육국 통합 · CSV · ICS · mdToHtml
   비공개 메모(privateNote)는 어떤 출력에도 넣지 않습니다.
   2.3: 모든 출력은 shareable(db)를 거칩니다 — "민감" 표시한 기도·돌봄 기록·메모,
        VIP(태신자)의 메모·관계·연락처·기록 내용은 빠지고, VIP는 이름·단계·숫자만 나갑니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var MJ = root.MJ;

  var REPORT_TYPES = [
    { id: 'kakao', label: '카톡 요약', ext: 'txt', desc: '단톡방에 바로 붙여 넣는 짧은 글' },
    { id: 'weekly', label: '주간 보고', ext: 'md', desc: '모임 하나의 전체 기록' },
    { id: 'monthly', label: '월간 요약', ext: 'md', desc: '한 달 출석 격자와 기도 응답' },
    { id: 'member', label: '목원 카드', ext: 'md', desc: '한 사람의 출석·기도·돌봄 이력' },
    { id: 'district', label: '교육국 통합', ext: 'md', desc: '모든 목장의 한 달 요약' },
    { id: 'ai', label: 'AI 목양 브리프', ext: 'md', desc: 'Claude·ChatGPT에 붙여 넣을 요청문' }
  ];

  function yamlStr(s) { return '"' + String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ') + '"'; }
  function tagOf(s) { return String(s || '').replace(/[\s#,\[\]{}()|]+/g, '_').replace(/^_+|_+$/g, '') || '목장'; }
  function cell(s) { return String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\n+/g, ' '); }
  function pct(v) { return v == null ? '—' : v + '%'; }
  function safeName(s) { return String(s || '').replace(/[\\\/:*?"<>|]+/g, '').replace(/\s+/g, '-').slice(0, 60); }
  function stamp() { var d = MJ.now(); return MJ.todayISO() + ' ' + MJ.hhmm(d); }
  function nameOf(db, id) { var m = id ? MJ.byId(db.members, id) : null; return m ? m.name : ''; }
  function footer(h) { h.push(''); h.push('---'); h.push('_목장 수첩에서 생성 · ' + stamp() + '_'); }

  /* ---------------------------------------------------------- 2.3 공유용 사본 */
  function shareable(db) {
    if (db && db.__shareable) return db;
    var o = JSON.parse(JSON.stringify(db));
    o.members = (o.members || []).map(function (m) { m.privateNote = ''; m.photo = ''; if (m.noteSensitive) m.note = ''; return m; });
    o.meetings = (o.meetings || []).map(function (mt) { if (mt.notesSensitive) mt.notes = ''; return mt; });
    o.prayers = (o.prayers || []).filter(function (p) { return !p.sensitive; });
    o.visits = (o.visits || []).filter(function (v) { return !v.sensitive; });
    o.vips = (o.vips || []).map(function (v) {
      return { id: v.id, groupId: v.groupId, name: v.name, stage: v.stage, memberId: '', phone: '', relation: '', note: '', joinedMemberId: v.joinedMemberId, createdAt: v.createdAt,
        log: (v.log || []).map(function (l) { return { id: l.id, date: l.date, kind: l.kind, meetingId: l.meetingId, text: '' }; }) };
    });
    Object.defineProperty(o, '__shareable', { value: true, enumerable: false });
    return o;
  }
  /* 공유에서 빠지는 민감 항목 수 (목장 하나) */
  function hiddenCount(db, gid) {
    var n = 0;
    db.prayers.forEach(function (p) { if (p.groupId === gid && p.sensitive && p.text) n++; });
    db.visits.forEach(function (v) { if (v.groupId === gid && v.sensitive) n++; });
    db.meetings.forEach(function (mt) { if (mt.groupId === gid && mt.notesSensitive && mt.notes) n++; });
    db.members.forEach(function (m) { if (m.groupId === gid && m.noteSensitive && m.note) n++; });
    return n;
  }
  function vipLine(db, g) {
    var c = MJ.vipCounts(db, g.id);
    if (!c.total && !c.joined) return '';
    return MJ.VIP_STAGES.filter(function (s) { return c[s.k]; }).map(function (s) { return s.label + ' ' + c[s.k]; }).join(' · ');
  }

  function weekVisits(db, g, date) {
    return MJ.visitsDesc(db, g.id).filter(function (v) { return !v.planned && v.date >= MJ.addDays(date, -6) && v.date <= date; });
  }

  /* ---------------------------------------------------------- 카톡 요약 */
  function kakao(db, g, mt) {
    if (!mt) return { empty: '아직 모임 기록이 없습니다.' };
    var c = MJ.attendCounts(mt);
    var members = MJ.groupMembers(db, g.id, { all: true });
    var h = [];
    h.push('[' + g.name + '] ' + MJ.fmtMD(mt.date) + ' 모임');
    if (mt.title || mt.passage) h.push('말씀: ' + [mt.title, mt.passage].filter(Boolean).join(' · '));
    if (c.total) {
      h.push('출석: ' + (c.P + c.L) + '/' + c.total + '명');
      var miss = members.filter(function (m) { var s = mt.attend[m.id]; return s && s !== 'P' && s !== 'L'; })
        .map(function (m) { return m.name + '(' + MJ.ATT[mt.attend[m.id]].label + ')'; });
      if (miss.length) h.push('함께 못한 분: ' + miss.join(', '));
    }
    if (mt.visitors.length) h.push('반가운 방문: ' + mt.visitors.map(function (v) { return v.name; }).join(', '));
    if (mt.summary) { h.push(''); h.push('한 줄 나눔: ' + mt.summary); }
    var ps = MJ.meetingPrayers(db, mt.id).filter(function (p) { return p.text; });
    if (ps.length) {
      h.push(''); h.push('🙏 함께 기도해요');
      ps.forEach(function (p) {
        var nm = nameOf(db, p.memberId);
        h.push('· ' + (nm ? nm + ': ' : '') + p.text + (p.answered ? ' (응답됨' + (p.answerNote ? ' — ' + p.answerNote : '') + ')' : ''));
      });
    }
    var vc = MJ.vipCounts(db, g.id).total;
    if (vc) { h.push(''); h.push('💌 VIP(태신자) ' + vc + '분을 위해 함께 기도해요'); }
    var next = mt.nextWeek.filter(function (t) { return t.text && !t.done; });
    if (next.length) { h.push(''); h.push('다음 주: ' + next.map(function (t) { return t.text; }).join(' / ')); }
    return { text: h.join('\n'), filename: safeName('목장카톡-' + g.name + '-' + mt.date) + '.txt', title: g.name + ' 카톡 요약' };
  }

  /* ---------------------------------------------------------- 주간 보고 */
  function weekly(db, g, mt) {
    if (!mt) return { empty: '아직 모임 기록이 없습니다. 먼저 모임을 기록해 주세요.' };
    var cnt = MJ.attendCounts(mt), present = cnt.P + cnt.L;
    var members = MJ.groupMembers(db, g.id, { all: true });
    var church = db.settings.church;
    var h = ['---'];
    h.push('title: ' + yamlStr('목장 보고 · ' + mt.date));
    h.push('aliases:'); h.push('  - ' + yamlStr(g.name + ' ' + mt.date));
    h.push('date: ' + mt.date);
    h.push('group: ' + yamlStr(g.name));
    if (church) h.push('church: ' + yamlStr(church));
    if (g.leader) h.push('leader: ' + yamlStr(g.leader));
    h.push('attendance: ' + yamlStr(present + '/' + cnt.total));
    if (root.Liturgy) h.push('season: ' + yamlStr(root.Liturgy.seasonOf(MJ.parseISO(mt.date), db.settings.seasonMode === 'general' ? 'general' : 'creation').label));
    h.push('tags:'); h.push('  - 목장/보고'); h.push('  - 목장/' + tagOf(g.name));
    h.push('---'); h.push('');
    h.push('# ' + g.name + ' · ' + MJ.fmtDate(mt.date)); h.push('');
    if (mt.summary) { h.push('> [!summary] 이번 주 한 줄'); h.push('> ' + mt.summary); h.push(''); }
    h.push('## 모임 정보'); h.push('');
    h.push('| 항목 | 내용 |'); h.push('| --- | --- |');
    h.push('| 날짜 | ' + MJ.fmtDate(mt.date) + ' |');
    h.push('| 제목 | ' + cell(mt.title || '목장 모임') + ' |');
    h.push('| 본문 | ' + cell(mt.passage || '—') + ' |');
    h.push('| 장소 | ' + cell(g.place || '—') + ' |');
    h.push('| 인도 | ' + cell(g.leader || '—') + ' |');
    h.push('');
    h.push('## 출석 (' + present + '/' + cnt.total + ')'); h.push('');
    if (!cnt.total) h.push('_출석을 기록하지 않았습니다._');
    else {
      h.push('| 이름 | 구분 | 상태 |'); h.push('| --- | --- | --- |');
      members.forEach(function (m) { var s = mt.attend[m.id]; if (s) h.push('| [[' + cell(m.name) + ']] | ' + m.role + ' | ' + MJ.ATT[s].label + ' |'); });
      var absent = members.filter(function (m) { return mt.attend[m.id] === 'A'; });
      if (absent.length) { h.push(''); h.push('**결석** — ' + absent.map(function (m) { return '[[' + m.name + ']]'; }).join(', ') + ' → 이번 주 안부 연락'); }
      var sick = members.filter(function (m) { return mt.attend[m.id] === 'S'; });
      if (sick.length) { h.push(''); h.push('**병결** — ' + sick.map(function (m) { return '[[' + m.name + ']]'; }).join(', ')); }
    }
    if (mt.visitors.length) { h.push(''); h.push('**방문** — ' + mt.visitors.map(function (v) { return v.name + (v.note ? ' (' + v.note + ')' : ''); }).join(', ')); }
    h.push(''); h.push('## 기도제목'); h.push('');
    var ps = MJ.meetingPrayers(db, mt.id).filter(function (p) { return p.text; });
    if (!ps.length) h.push('_기록된 기도제목이 없습니다._');
    ps.forEach(function (p) {
      var nm = nameOf(db, p.memberId);
      h.push('- [' + (p.answered ? 'x' : ' ') + '] ' + (nm ? '**[[' + nm + ']]** — ' : '') + p.text + (p.answered && p.answerNote ? ' ✅ ' + p.answerNote : ''));
    });
    if (mt.questions) { h.push(''); h.push('## 나눔 질문'); h.push(''); h.push(mt.questions); }
    if (mt.notes) { h.push(''); h.push('## 나눔 · 메모'); h.push(''); h.push(mt.notes); }
    var vs = weekVisits(db, g, mt.date);
    if (vs.length) {
      h.push(''); h.push('## 이번 주 돌봄 (' + vs.length + '건)'); h.push('');
      vs.forEach(function (v) { var nm = nameOf(db, v.memberId); h.push('- ' + MJ.fmtShort(v.date) + ' · **' + v.type + '**' + (nm ? ' · [[' + nm + ']]' : '') + (v.summary ? ' — ' + v.summary : '')); });
    }
    var vl = MJ.vipsOf(db, g.id);
    if (vl.length) {
      h.push(''); h.push('## VIP (태신자) ' + vl.length + '명'); h.push('');
      vl.forEach(function (v) {
        var shared = v.log.some(function (l) { return l.meetingId === mt.id; });
        h.push('- ' + v.name + ' · ' + MJ.vipStageLabel(v.stage) + (shared ? ' · 이번 모임에서 나눔' : ''));
      });
    }
    h.push(''); h.push('## 다음 주를 위해'); h.push('');
    var nx = mt.nextWeek.filter(function (t) { return t.text; });
    if (nx.length) nx.forEach(function (t) { h.push('- [' + (t.done ? 'x' : ' ') + '] ' + t.text); }); else h.push('- [ ] ');
    footer(h);
    return { text: h.join('\n'), filename: safeName('목장보고-' + g.name + '-' + mt.date) + '.md', title: g.name + ' 목장 보고 ' + mt.date };
  }

  /* ---------------------------------------------------------- 월간 요약 */
  function grid(db, g, list) {
    var members = MJ.groupMembers(db, g.id, { all: true });
    var cols = list.slice().reverse();
    var h = [];
    h.push('| 이름 | ' + cols.map(function (m) { return MJ.fmtShort(m.date); }).join(' | ') + ' |');
    h.push('| --- | ' + cols.map(function () { return ':-:'; }).join(' | ') + ' |');
    members.forEach(function (m) {
      h.push('| [[' + cell(m.name) + ']] | ' + cols.map(function (mt) { var s = mt.attend[m.id]; return s ? MJ.ATT[s].short : '·'; }).join(' | ') + ' |');
    });
    return h;
  }
  function monthly(db, g, ym) {
    ym = ym || MJ.monthKey(MJ.todayISO());
    var list = MJ.monthMeetings(db, g.id, ym);
    var members = MJ.groupMembers(db, g.id, { all: true });
    var tot = { P: 0, L: 0, A: 0, S: 0, T: 0 };
    list.forEach(function (mt) { var c = MJ.attendCounts(mt); MJ.ATT_KEYS.forEach(function (k) { tot[k] += c[k]; }); });
    var ps = MJ.prayersDesc(db, g.id).filter(function (p) { return p.text && MJ.monthKey(p.date) === ym; });
    var answered = MJ.prayersDesc(db, g.id).filter(function (p) { return p.answered && MJ.monthKey(p.answeredAt || p.date) === ym; });
    var vs = MJ.visitsDesc(db, g.id).filter(function (v) { return !v.planned && MJ.monthKey(v.date) === ym; });
    var h = ['---'];
    h.push('title: ' + yamlStr('목장 월간 요약 · ' + ym)); h.push('month: ' + yamlStr(ym)); h.push('group: ' + yamlStr(g.name));
    if (db.settings.church) h.push('church: ' + yamlStr(db.settings.church));
    h.push('meetings: ' + list.length);
    h.push('tags:'); h.push('  - 목장/월간'); h.push('  - 목장/' + tagOf(g.name));
    h.push('---'); h.push('');
    h.push('# ' + g.name + ' · ' + MJ.monthLabel(ym) + ' 요약'); h.push('');
    h.push('## 요약'); h.push('');
    h.push('- 모임 **' + list.length + '회** · 평균 출석률 **' + pct(MJ.avgRate(list)) + '**');
    h.push('- 출석 ' + tot.P + ' · 지각 ' + tot.L + ' · 결석 ' + tot.A + ' · 병결 ' + tot.S + ' · 여행 ' + tot.T);
    h.push('- 기도제목 **' + ps.length + '건** · 이 달에 응답 **' + answered.length + '건**');
    h.push('- 심방·돌봄 **' + vs.length + '건**');
    var vline = vipLine(db, g);
    if (vline) {
      var vlog = 0, vjoin = 0;
      MJ.vipsOf(db, g.id, { all: true }).forEach(function (v) { v.log.forEach(function (l) { if (MJ.monthKey(l.date) === ym) vlog++; }); });
      h.push('- VIP(태신자) ' + vline + ' · 이 달 섬김·나눔 **' + vlog + '건**');
    }
    h.push('');
    h.push('## 출석 격자'); h.push('');
    if (!list.length) h.push('_이 달에는 모임 기록이 없습니다._');
    else { grid(db, g, list).forEach(function (l) { h.push(l); }); h.push(''); h.push('_출 출석 · 지 지각 · 결 결석 · 병 병결 · 여 여행 · · 기록 없음_'); }
    h.push(''); h.push('## 주차별 모임'); h.push('');
    if (list.length) {
      h.push('| 날짜 | 제목 | 본문 | 출석 | 출석률 |'); h.push('| --- | --- | --- | --- | --- |');
      list.slice().reverse().forEach(function (mt) { var c = MJ.attendCounts(mt); h.push('| ' + MJ.fmtShort(mt.date) + ' | ' + cell(mt.title || '—') + ' | ' + cell(mt.passage || '—') + ' | ' + (c.P + c.L) + '/' + c.total + ' | ' + pct(MJ.rateOf(mt)) + ' |'); });
    } else h.push('_기록 없음_');
    h.push(''); h.push('## 목원별 출석'); h.push('');
    h.push('| 이름 | 출석 | 지각 | 결석 | 병결 | 여행 | 출석률 |'); h.push('| --- | --- | --- | --- | --- | --- | --- |');
    members.forEach(function (m) {
      var st = MJ.monthStats(db, m.id, g.id, ym);
      h.push('| [[' + cell(m.name) + ']] | ' + (st.total ? [st.P, st.L, st.A, st.S, st.T, pct(st.rate)].join(' | ') : '— | — | — | — | — | —') + ' |');
    });
    h.push(''); h.push('_출석률 = (출석+지각) ÷ 기록된 모임_');
    h.push(''); h.push('## 기도제목'); h.push('');
    if (!ps.length) h.push('_기록 없음_');
    ps.forEach(function (p) { var nm = nameOf(db, p.memberId); h.push('- [' + (p.answered ? 'x' : ' ') + '] ' + MJ.fmtShort(p.date) + ' · ' + (nm ? '**[[' + nm + ']]** — ' : '') + p.text + (p.answered && p.answerNote ? ' ✅ ' + p.answerNote : '')); });
    if (answered.length) {
      h.push(''); h.push('## 응답된 기도'); h.push('');
      answered.forEach(function (p) { var nm = nameOf(db, p.memberId); h.push('- ' + (nm ? '[[' + nm + ']] — ' : '') + p.text + (p.answerNote ? ' → ' + p.answerNote : '')); });
    }
    if (vs.length) {
      h.push(''); h.push('## 심방 · 돌봄'); h.push('');
      vs.forEach(function (v) { var nm = nameOf(db, v.memberId); h.push('- ' + MJ.fmtShort(v.date) + ' · **' + v.type + '**' + (nm ? ' · [[' + nm + ']]' : '') + (v.summary ? ' — ' + v.summary : '') + (v.followUp ? (v.done ? ' (후속 완료)' : ' (후속: ' + v.followUp + ')') : '')); });
    }
    var vall = MJ.vipsOf(db, g.id);
    if (vall.length) {
      h.push(''); h.push('## VIP (태신자)'); h.push('');
      vall.forEach(function (v) { h.push('- ' + v.name + ' · ' + MJ.vipStageLabel(v.stage)); });
    }
    h.push(''); h.push('## 다음 달을 위해'); h.push('');
    var care = MJ.careQueue(db, g.id).filter(function (c) { return c.top.level === 'urgent' || c.top.level === 'due'; });
    if (care.length) care.forEach(function (c) { h.push('- [ ] [[' + c.member.name + ']] — ' + c.top.text); }); else h.push('- [ ] ');
    footer(h);
    return { text: h.join('\n'), filename: safeName('목장월간-' + g.name + '-' + ym) + '.md', title: g.name + ' 월간 요약 ' + ym };
  }

  /* ---------------------------------------------------------- 목원 카드 */
  function member(db, g, m) {
    if (!m) return { empty: '목원이 없습니다. 먼저 목원을 추가해 주세요.' };
    var st = MJ.memberStats(db, m.id, g.id);
    var lc = MJ.lastContact(db, m);
    var vs = MJ.visitsDesc(db, g.id).filter(function (v) { return v.memberId === m.id && !v.planned; });
    var ps = MJ.prayersDesc(db, g.id).filter(function (p) { return p.memberId === m.id && p.text; });
    var h = ['---'];
    h.push('title: ' + yamlStr(m.name)); h.push('aliases:'); h.push('  - ' + yamlStr(m.name + ' (' + g.name + ')'));
    h.push('group: ' + yamlStr(g.name)); h.push('role: ' + yamlStr(m.role)); h.push('status: ' + yamlStr(m.status));
    if (m.phone) h.push('phone: ' + yamlStr(m.phone));
    if (m.birthday) h.push('birthday: ' + yamlStr(m.birthday));
    if (m.joined) h.push('joined: ' + m.joined);
    h.push('attendance: ' + yamlStr(pct(st.rate)));
    h.push('tags:'); h.push('  - 목장/목원'); h.push('  - 목장/' + tagOf(g.name));
    h.push('---'); h.push('');
    h.push('# ' + m.name); h.push('');
    h.push('## 기본 정보'); h.push('');
    h.push('| 항목 | 내용 |'); h.push('| --- | --- |');
    h.push('| 목장 | ' + cell(g.name) + ' |'); h.push('| 구분 | ' + m.role + ' |'); h.push('| 상태 | ' + m.status + ' |');
    h.push('| 연락처 | ' + cell(m.phone || '—') + ' |');
    h.push('| 생일 | ' + cell(MJ.mdText(m.birthday) || '—') + ' |');
    if (m.wedding) h.push('| 결혼기념일 | ' + cell(MJ.mdText(m.wedding)) + ' |');
    if (m.baptism) h.push('| 세례 | ' + cell(m.baptism) + ' |');
    if (m.family) h.push('| 가족 | ' + cell(m.family) + ' |');
    h.push('| 등록 | ' + (m.joined || '—') + ' |');
    h.push('| 출석률 | ' + pct(st.rate) + ' (출석 ' + st.P + ' / 지각 ' + st.L + ' / 결석 ' + st.A + ' / 병결 ' + st.S + ' / 여행 ' + st.T + ') |');
    h.push('| 마지막 연락 | ' + (lc.date ? lc.date + ' (' + lc.how + ', ' + lc.days + '일 전)' : '—') + ' |');
    h.push('');
    if (m.role === '새가족' || m.role === '예비목원') {
      h.push('## 새가족 정착'); h.push('');
      MJ.NEWCOMER_STEPS.forEach(function (s) { h.push('- [' + (m.steps[s.k] ? 'x' : ' ') + '] ' + s.label + (m.steps[s.k] ? ' (' + m.steps[s.k] + ')' : '')); });
      h.push('');
    }
    if (m.note) { h.push('## 목양 메모'); h.push(''); h.push(m.note); h.push(''); }
    h.push('## 출석 이력 (최근 12회)'); h.push('');
    if (!st.rows.length) h.push('_기록 없음_');
    else { h.push('| 날짜 | 모임 | 상태 |'); h.push('| --- | --- | --- |'); st.rows.slice(0, 12).forEach(function (r) { h.push('| ' + r.meeting.date + ' | ' + cell(r.meeting.title || '—') + ' | ' + MJ.ATT[r.status].label + ' |'); }); }
    h.push(''); h.push('## 기도제목'); h.push('');
    if (!ps.length) h.push('_기록 없음_');
    ps.slice(0, 15).forEach(function (p) { h.push('- [' + (p.answered ? 'x' : ' ') + '] ' + MJ.fmtShort(p.date) + ' · ' + p.text + (p.answered && p.answerNote ? ' ✅ ' + p.answerNote : '')); });
    h.push(''); h.push('## 심방 · 돌봄'); h.push('');
    if (!vs.length) h.push('_기록 없음_');
    vs.slice(0, 15).forEach(function (v) { h.push('- ' + MJ.fmtShort(v.date) + ' · **' + v.type + '** — ' + (v.summary || '') + (v.followUp ? (v.done ? ' (후속 완료)' : ' (후속: ' + v.followUp + ')') : '')); });
    footer(h);
    return { text: h.join('\n'), filename: safeName('목원카드-' + m.name) + '.md', title: m.name + ' 목원 카드' };
  }

  /* ---------------------------------------------------------- 교육국 통합 */
  function district(db, ym) {
    ym = ym || MJ.monthKey(MJ.todayISO());
    if (!db.groups.length) return { empty: '목장이 없습니다.' };
    var h = ['---'];
    h.push('title: ' + yamlStr('목장 통합 보고 · ' + ym)); h.push('month: ' + yamlStr(ym));
    if (db.settings.church) h.push('church: ' + yamlStr(db.settings.church));
    if (db.settings.district) h.push('district: ' + yamlStr(db.settings.district));
    h.push('groups: ' + db.groups.length);
    h.push('tags:'); h.push('  - 목장/통합');
    h.push('---'); h.push('');
    h.push('# ' + (db.settings.district || '목장') + ' 통합 보고 · ' + MJ.monthLabel(ym)); h.push('');
    h.push('| 목장 | 목자 | 인원 | 모임 | 평균 출석률 | 기도 | 응답 | 돌봄 | VIP | 살필 사람 |');
    h.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    var sum = { mem: 0, mt: 0, p: 0, a: 0, v: 0, vip: 0 };
    db.groups.forEach(function (g) {
      var list = MJ.monthMeetings(db, g.id, ym);
      var mem = MJ.groupMembers(db, g.id).length;
      var ps = MJ.prayersDesc(db, g.id).filter(function (p) { return p.text && MJ.monthKey(p.date) === ym; }).length;
      var an = MJ.prayersDesc(db, g.id).filter(function (p) { return p.answered && MJ.monthKey(p.answeredAt || p.date) === ym; }).length;
      var vs = MJ.visitsDesc(db, g.id).filter(function (v) { return !v.planned && MJ.monthKey(v.date) === ym; }).length;
      var care = MJ.careQueue(db, g.id).filter(function (c) { return c.top.level === 'urgent'; }).length;
      var vip = MJ.vipCounts(db, g.id).total;
      sum.mem += mem; sum.mt += list.length; sum.p += ps; sum.a += an; sum.v += vs; sum.vip += vip;
      h.push('| ' + cell(g.name) + ' | ' + cell(g.leader || '—') + ' | ' + mem + ' | ' + list.length + ' | ' + pct(MJ.avgRate(list)) + ' | ' + ps + ' | ' + an + ' | ' + vs + ' | ' + vip + ' | ' + care + ' |');
    });
    h.push('| **합계** | | ' + sum.mem + ' | ' + sum.mt + ' | | ' + sum.p + ' | ' + sum.a + ' | ' + sum.v + ' | ' + sum.vip + ' | |');
    db.groups.forEach(function (g) {
      var list = MJ.monthMeetings(db, g.id, ym);
      h.push(''); h.push('## ' + g.name); h.push('');
      if (!list.length) { h.push('_이 달 모임 기록 없음_'); return; }
      grid(db, g, list).forEach(function (l) { h.push(l); });
      var care = MJ.careQueue(db, g.id).filter(function (c) { return c.top.level === 'urgent' || c.top.level === 'due'; });
      if (care.length) { h.push(''); care.forEach(function (c) { h.push('- [ ] ' + c.member.name + ' — ' + c.top.text); }); }
    });
    footer(h);
    return { text: h.join('\n'), filename: safeName('목장통합-' + (db.settings.district || '전체') + '-' + ym) + '.md', title: '목장 통합 보고 ' + ym };
  }

  /* ---------------------------------------------------------- AI 브리프 */
  function ai(db, g) {
    var recent = MJ.meetingsDesc(db, g.id).slice(0, 3);
    var vs = MJ.visitsDesc(db, g.id).filter(function (v) { return !v.planned && v.date >= MJ.addDays(MJ.todayISO(), -28); });
    var h = [];
    h.push('# 목양 브리프 — ' + g.name + ' (' + MJ.todayISO() + ')'); h.push('');
    h.push('아래는 한국 교회 한 목장의 실제 기록입니다. 이 자료만 근거로 답해 주세요.'); h.push('');
    h.push('## 요청'); h.push('');
    h.push('1. 다음 모임 나눔지 초안: 본문 관찰 → 적용 질문 3개 → 마무리 기도');
    h.push('2. 연락이 필요한 목원 각각에게 보낼 짧은 안부 메시지 (카카오톡, 3문장 이내, 이름 넣기)');
    h.push('3. 다음 주 설교·심방으로 이어질 목양 포인트 3가지');
    h.push('');
    h.push('## 목장 개요'); h.push('');
    if (db.settings.church) h.push('- 교회: ' + db.settings.church);
    h.push('- 목장: ' + g.name + (g.weekday ? ' · 매주 ' + g.weekday + '요일 ' + (g.time || '') : '') + (g.place ? ' · ' + g.place : ''));
    if (root.Liturgy) h.push('- 교회력: ' + root.Liturgy.seasonOf(MJ.now(), db.settings.seasonMode === 'general' ? 'general' : 'creation').label);
    var act = MJ.groupMembers(db, g.id);
    h.push('- 함께하는 사람: ' + act.length + '명 — ' + act.map(function (m) { return m.name + '/' + m.role; }).join(', '));
    h.push('');
    h.push('## 최근 모임'); h.push('');
    if (!recent.length) h.push('_모임 기록 없음_');
    recent.forEach(function (mt) {
      var c = MJ.attendCounts(mt);
      h.push('### ' + mt.date + ' · ' + (mt.title || '제목 없음')); h.push('');
      if (mt.passage) h.push('- 본문: ' + mt.passage);
      h.push('- 출석: ' + (c.P + c.L) + '/' + c.total + (c.A ? ' · 결석 ' + c.A + '명' : ''));
      if (mt.summary) h.push('- 요약: ' + mt.summary);
      var ps = MJ.meetingPrayers(db, mt.id).filter(function (p) { return p.text; });
      if (ps.length) { h.push('- 기도제목:'); ps.forEach(function (p) { var nm = nameOf(db, p.memberId); h.push('  - ' + (nm ? nm + ': ' : '') + p.text + (p.answered ? ' (응답됨)' : '')); }); }
      if (mt.notes) h.push('- 나눔 메모: ' + mt.notes.replace(/\n+/g, ' '));
      h.push('');
    });
    h.push('## 목원 요약'); h.push('');
    h.push('| 이름 | 구분 | 상태 | 출석률 | 연속 결석 | 마지막 연락 | 목양 메모 |'); h.push('| --- | --- | --- | --- | --- | --- | --- |');
    MJ.groupMembers(db, g.id, { all: true }).forEach(function (m) {
      var st = MJ.memberStats(db, m.id, g.id), lc = MJ.lastContact(db, m);
      h.push('| ' + cell(m.name) + ' | ' + m.role + ' | ' + m.status + ' | ' + pct(st.rate) + ' | ' + st.streak + '주 | ' + (lc.days != null ? lc.days + '일 전' : '—') + ' | ' + cell(m.note) + ' |');
    });
    var avl = vipLine(db, g);
    if (avl) { h.push(''); h.push('## VIP (태신자, 이름은 넣지 않음)'); h.push(''); h.push('- ' + avl); }
    var care = MJ.careQueue(db, g.id);
    if (care.length) { h.push(''); h.push('## 지금 살펴야 할 사람'); h.push(''); care.forEach(function (c) { h.push('- ' + c.member.name + ': ' + c.reasons.map(function (r) { return r.text; }).join(', ')); }); }
    if (vs.length) {
      h.push(''); h.push('## 최근 4주 돌봄'); h.push('');
      vs.forEach(function (v) { h.push('- ' + v.date + ' · ' + v.type + ' · ' + (nameOf(db, v.memberId) || '미지정') + ' — ' + (v.summary || '') + (v.followUp ? (v.done ? ' (후속 완료)' : ' (후속 예정: ' + v.followUp + ')') : '')); });
    }
    h.push(''); h.push('## 답변 형식'); h.push('');
    h.push('- 나눔지는 그대로 인쇄할 수 있는 문장으로');
    h.push('- 안부 메시지는 목원 이름을 넣어 개인별로');
    h.push('- 자료에 없는 내용은 추측하지 말고 "자료 없음"으로 표시');
    footer(h);
    return { text: h.join('\n'), filename: safeName('목양브리프-' + g.name + '-' + MJ.todayISO()) + '.md', title: g.name + ' 목양 브리프' };
  }

  function build(db, g, opt) {
    opt = opt || {};
    db = shareable(db);
    if (g) g = MJ.byId(db.groups, g.id) || g;
    if (!g && opt.type !== 'district') return { empty: '목장을 먼저 만들어 주세요.' };
    var mt = opt.meetingId ? MJ.byId(db.meetings, opt.meetingId) : (g ? MJ.meetingsDesc(db, g.id)[0] : null);
    if (mt && g && mt.groupId !== g.id) mt = MJ.meetingsDesc(db, g.id)[0];
    switch (opt.type) {
      case 'kakao': return kakao(db, g, mt);
      case 'weekly': return weekly(db, g, mt);
      case 'monthly': return monthly(db, g, opt.month);
      case 'member': {
        var m = opt.memberId ? MJ.byId(db.members, opt.memberId) : MJ.groupMembers(db, g.id)[0];
        return member(db, g, m && m.groupId === g.id ? m : MJ.groupMembers(db, g.id)[0]);
      }
      case 'district': return district(db, opt.month);
      default: return ai(db, g);
    }
  }

  /* ---------------------------------------------------------- CSV */
  var CSV_COLS = [['이름', 'name'], ['구분', 'role'], ['상태', 'status'], ['연락처', 'phone'], ['생일', 'birthday'], ['결혼기념일', 'wedding'], ['등록일', 'joined'], ['가족', 'family'], ['메모', 'note']];
  function csvCell(v) { var s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function membersCSV(db, gid) {
    db = shareable(db);
    var rows = [['목장'].concat(CSV_COLS.map(function (c) { return c[0]; })).join(',')];
    db.members.filter(function (m) { return !gid || m.groupId === gid; }).forEach(function (m) {
      var g = MJ.byId(db.groups, m.groupId);
      rows.push([g ? g.name : ''].concat(CSV_COLS.map(function (c) { return m[c[1]]; })).map(csvCell).join(','));
    });
    return '\ufeff' + rows.join('\r\n');
  }
  function parseCSV(text) {
    text = String(text || '').replace(/^\ufeff/, '');
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',' || ch === '\t') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim(); }); });
  }
  /* 첫 줄 머리글을 읽어 목원 배열로. 머리글이 없으면 이름,연락처,생일 순서로 봄 */
  function membersFromCSV(text, gid) {
    var rows = parseCSV(text);
    if (!rows.length) return [];
    var head = rows[0].map(function (s) { return String(s).trim(); });
    var map = {};
    var aliases = { name: ['이름', '성명', 'name'], role: ['구분', '직분', 'role'], status: ['상태', 'status'], phone: ['연락처', '전화', '휴대폰', '핸드폰', 'phone'], birthday: ['생일', '생년월일', 'birthday'], wedding: ['결혼기념일', 'wedding'], joined: ['등록일', 'joined'], family: ['가족', 'family'], note: ['메모', '비고', 'note'] };
    Object.keys(aliases).forEach(function (k) { head.forEach(function (h, i) { if (aliases[k].indexOf(h) >= 0 && map[k] == null) map[k] = i; }); });
    var body = rows;
    if (map.name != null) body = rows.slice(1); else map = { name: 0, phone: 1, birthday: 2 };
    return body.map(function (r) {
      var get = function (k) { return map[k] != null ? String(r[map[k]] || '').trim() : ''; };
      var name = get('name');
      if (!name) return null;
      var bd = MJ.monthDay(get('birthday'));
      return { id: MJ.uid('m'), groupId: gid, name: name, role: MJ.ROLES.indexOf(get('role')) >= 0 ? get('role') : '목원',
        status: MJ.MSTATUS.indexOf(get('status')) >= 0 ? get('status') : '활동', phone: get('phone'),
        birthday: bd ? MJ.pad(bd.m) + '-' + MJ.pad(bd.d) : '', wedding: get('wedding'), joined: get('joined'), family: get('family'), note: get('note') };
    }).filter(Boolean);
  }

  /* ---------------------------------------------------------- ICS 캘린더 */
  function icsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function ics(db, gid) {
    db = shareable(db);
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//mokjang-notebook//KO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:목장 수첩'];
    var stampv = MJ.todayISO().replace(/-/g, '') + 'T000000Z';
    var BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    var groups = db.groups.filter(function (g) { return !gid || g.id === gid; });
    groups.forEach(function (g) {
      if (g.weekday) {
        var wd = MJ.WD.indexOf(g.weekday);
        var first = MJ.parseISO(MJ.todayISO()); first.setDate(first.getDate() + ((wd - first.getDay() + 7) % 7));
        var t = (g.time || '19:30').split(':');
        var dt = MJ.isoOf(first).replace(/-/g, '') + 'T' + MJ.pad(Number(t[0]) || 19) + MJ.pad(Number(t[1]) || 0) + '00';
        L.push('BEGIN:VEVENT', 'UID:' + g.id + '-weekly@mokjang', 'DTSTAMP:' + stampv, 'DTSTART:' + dt, 'DURATION:PT2H',
          'RRULE:FREQ=WEEKLY;BYDAY=' + BYDAY[wd], 'SUMMARY:' + icsEsc(g.name + ' 모임'), 'LOCATION:' + icsEsc(g.place),
          'BEGIN:VALARM', 'TRIGGER:-PT3H', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(g.name + ' 모임 준비'), 'END:VALARM', 'END:VEVENT');
      }
      MJ.groupMembers(db, g.id).forEach(function (m) {
        /* 생일·결혼기념일·세례일·추모일·기타 (양력, 해마다) */
        MJ.specialDaysOf(m).forEach(function (x) {
          var md = MJ.monthDay(x.md);
          if (!md) return;
          /* 2월 29일은 윤년(2024)부터 시작해야 캘린더가 해마다 잡음 */
          var y = md.m === 2 && md.d === 29 ? 2024 : MJ.now().getFullYear();
          var ds = y + MJ.pad(md.m) + MJ.pad(md.d);
          var uidKey = x.key === 'birthday' || x.key === 'wedding' || x.key === 'baptism' ? x.key : 'day-' + x.key;
          var what = x.kind === 'memorial' ? m.name + '님 가정 · ' + x.label : m.name + ' ' + x.label;
          L.push('BEGIN:VEVENT', 'UID:' + m.id + '-' + uidKey + '@mokjang', 'DTSTAMP:' + stampv, 'DTSTART;VALUE=DATE:' + ds,
            'RRULE:FREQ=YEARLY', 'SUMMARY:' + icsEsc(what + ' (' + g.name + ')'),
            'BEGIN:VALARM', 'TRIGGER:-PT15H', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(what), 'END:VALARM', 'END:VEVENT');
        });
      });
    });
    L.push('END:VCALENDAR');
    return L.join('\r\n');
  }

  /* ---------------------------------------------------------- md → html (인쇄) */
  function inlineMd(s) {
    var t = MJ.esc(s);
    t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
    t = t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    t = t.replace(/(^|[\s(])_(.+?)_(?=$|[\s).,])/g, '$1<i>$2</i>');
    t = t.replace(/\[\[([^\]]+)\]\]/g, '$1');
    return t;
  }
  function mdToHtml(md) {
    var lines = String(md || '').split(/\r?\n/), out = [], i = 0, list = [], table = [];
    if (lines[0] === '---') { i = 1; while (i < lines.length && lines[i] !== '---') i++; i++; }
    function fl() { if (list.length) { out.push('<ul>' + list.join('') + '</ul>'); list = []; } }
    function ft() {
      if (!table.length) return;
      var rows = table.filter(function (r) { return !/^\|?\s*:?-+:?[-\s:|]*\|?$/.test(r.trim()); });
      out.push('<table>' + rows.map(function (r, idx) {
        var cells = r.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/);
        var tag = idx === 0 ? 'th' : 'td';
        return '<tr>' + cells.map(function (c) { return '<' + tag + '>' + inlineMd(c.trim().replace(/\\\|/g, '|')) + '</' + tag + '>'; }).join('') + '</tr>';
      }).join('') + '</table>');
      table = [];
    }
    for (; i < lines.length; i++) {
      var ln = lines[i], m;
      if (/^\s*$/.test(ln)) { fl(); ft(); continue; }
      if ((m = ln.match(/^(#{1,4})\s+(.*)$/))) { fl(); ft(); out.push('<h' + m[1].length + '>' + inlineMd(m[2]) + '</h' + m[1].length + '>'); continue; }
      if (/^---+\s*$/.test(ln)) { fl(); ft(); out.push('<hr>'); continue; }
      if (/^\|/.test(ln)) { fl(); table.push(ln); continue; }
      ft();
      if ((m = ln.match(/^>\s*\[!\w+\]\s*(.*)$/))) { fl(); out.push('<p class="callout"><b>' + inlineMd(m[1] || '메모') + '</b></p>'); continue; }
      if ((m = ln.match(/^>\s?(.*)$/))) { fl(); out.push('<blockquote>' + inlineMd(m[1]) + '</blockquote>'); continue; }
      if ((m = ln.match(/^\s*[-*]\s+(.*)$/))) {
        var t = m[1], box = '', cb = t.match(/^\[( |x|X)\]\s*(.*)$/);
        if (cb) { box = cb[1].toLowerCase() === 'x' ? '☑ ' : '☐ '; t = cb[2]; }
        list.push('<li>' + box + inlineMd(t) + '</li>'); continue;
      }
      if ((m = ln.match(/^\s*\d+\.\s+(.*)$/))) { list.push('<li>' + inlineMd(m[1]) + '</li>'); continue; }
      fl(); out.push('<p>' + inlineMd(ln) + '</p>');
    }
    fl(); ft();
    return out.join('\n');
  }

  MJ.Reports = {
    TYPES: REPORT_TYPES, build: build,
    kakao: function (db, g, mt) { db = shareable(db); return kakao(db, g, mt && MJ.byId(db.meetings, mt.id)); },
    weekly: function (db, g, mt) { db = shareable(db); return weekly(db, g, mt && MJ.byId(db.meetings, mt.id)); },
    monthly: function (db, g, ym) { return monthly(shareable(db), g, ym); },
    member: function (db, g, m) { db = shareable(db); return member(db, g, m && MJ.byId(db.members, m.id)); },
    district: function (db, ym) { return district(shareable(db), ym); },
    ai: function (db, g) { return ai(shareable(db), g); },
    membersCSV: membersCSV, parseCSV: parseCSV, membersFromCSV: membersFromCSV, ics: ics, mdToHtml: mdToHtml,
    shareable: shareable, hiddenCount: hiddenCount,
    yamlStr: yamlStr, tagOf: tagOf, cell: cell, safeName: safeName
  };
})(typeof window !== 'undefined' ? window : globalThis);

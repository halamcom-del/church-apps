/* =========================================================================
   교육부서 운영 1.0 — exchange (부서 파일 주고받기 · 주보 만들기로 행사 보내기)
   부서 파일: 한 부서의 행사·예산·봉사자(+새해 예산안 고친 줄, 지운 목록)만. 영수증 사진은 넣지 않음.
   합칠 때 파일은 자기 부서 것만 바꿀 수 있음. 같은 id는 나중에 고친 쪽이 이김.
   ========================================================================= */
(function (root) {
  'use strict';
  var ED = root.ED, FORMAT = 'church-apps.edu-dept';
  var NORM = { event: ED.normEvent, budget: ED.normBudget, volunteer: ED.normVolunteer, plan: ED.normPlan };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function titleOf(kind, x) { return kind === 'volunteer' ? x.name : x.title || '(이름 없음)'; }
  function outItem(db, kind, x) {
    var o = clone(x);
    if (kind === 'budget') { o.hasPhoto = x.photos.length > 0; delete o.photos; delete o.remotePhoto; }
    /* 다른 부서 봉사자가 맡은 자리는 이름만 (연락처는 그 부서에) */
    if (kind === 'event') o.slots.forEach(function (s, i) { var v = s.volId && ED.byId(db.volunteers, s.volId); o.slots[i].who = v && v.dept !== x.dept ? v.name : v ? '' : s.who; });
    return o;
  }
  function pack(db, dept) {
    var o = { format: FORMAT, v: 1, dept: dept, deptLabel: ED.deptLabel(db, dept), from: db.settings.pastor, sentAt: ED.nowIso() };
    ED.KINDS.forEach(function (k) { o[ED.LISTS[k]] = db[ED.LISTS[k]].filter(function (x) { return x.dept === dept; }).map(function (x) { return outItem(db, k, x); }); });
    o.deleted = db.tombs.filter(function (t) { return t.dept === dept; }).map(clone);
    return o;
  }
  function fileName(db, dept) { return ED.Reports.safeName('교육부서-' + ED.deptLabel(db, dept) + '-' + ED.todayISO()) + '.edudept.json'; }

  /* 파일 읽기: 이상한 값은 버리고 센다. 앞날로 적힌 고친 시각은 지금으로 */
  function read(o) {
    if (!ED.isObj(o) || o.format !== FORMAT) return { error: '교육부서 운영의 부서 파일이 아닙니다' };
    if (typeof o.v !== 'number' || o.v < 1) return { error: '부서 파일 형식이 맞지 않습니다' };
    if (o.v > 1) return { error: '더 새로운 앱에서 만든 파일입니다. 앱을 먼저 업데이트해 주세요' };
    var dept = ED.cleanId(o.dept); if (!dept) return { error: '어느 부서 파일인지 알 수 없습니다' };
    var nowT = ED.nowIso(), cap = function (t) { return t > nowT ? nowT : t; };
    var p = { dept: dept, deptLabel: ED.str(o.deptLabel, 20).trim(), from: ED.str(o.from, 60).trim(), sentAt: cap(ED.stamp(o.sentAt) || nowT), items: [], deleted: [], bad: 0, foreign: 0 };
    var seen = Object.create(null);
    ED.KINDS.forEach(function (k) {
      var L = o[ED.LISTS[k]]; if (L == null) return;
      if (!Array.isArray(L)) { p.bad++; return; }
      if (L.length > 5000) p.bad += L.length - 5000;
      ED.arr(L, 5000).forEach(function (r) {
        if (!ED.isObj(r) || !ED.cleanId(r.id)) { p.bad++; return; }
        if (r.dept != null && r.dept !== dept) { p.foreign++; return; }
        var x = NORM[k](Object.assign({}, r, { dept: dept, photos: [], remotePhoto: r.hasPhoto === true })), key = k + ':' + r.id;
        if (!x || seen[key]) { p.bad++; return; }
        if (k === 'plan' && !x.year) { p.bad++; return; }
        seen[key] = true; x.updatedAt = cap(x.updatedAt); p.items.push({ kind: k, id: x.id, x: x });
      });
    });
    ED.arr(o.deleted, 2000).forEach(function (r) { var t = ED.normTomb(r); if (!t || (r.dept != null && r.dept !== dept)) { p.bad++; return; } t.dept = dept; t.at = cap(t.at); if (!seen[t.kind + ':' + t.id]) p.deleted.push(t); });
    return { pkg: p };
  }

  /* 견줄 내용: 고친 시각·사진·빌려 적은 이름은 뺌 */
  function keyOf(kind, x) {
    var o = clone(x); ['updatedAt', 'createdAt', 'photos', 'remotePhoto'].forEach(function (k) { delete o[k]; });
    if (o.slots) o.slots.forEach(function (s) { delete s.who; });
    return JSON.stringify(o, Object.keys(flatKeys(o)).sort());
  }
  function flatKeys(o, m) { m = m || {}; if (Array.isArray(o)) o.forEach(function (v) { flatKeys(v, m); }); else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { m[k] = 1; flatKeys(o[k], m); }); return m; }

  function localDept(db, pkg) {
    var L = db.settings.depts, d = L.filter(function (x) { return x.k === pkg.dept; })[0] || (pkg.deptLabel && L.filter(function (x) { return x.label === pkg.deptLabel; })[0]);
    return d ? d.k : '';
  }
  /* state: new 새로 · changed 바뀜 · conflict 양쪽 다 고침 · kept 내 쪽이 더 새것 · same 그대로 · gone 여기서 지운 것 · foreign 다른 부서 것 */
  function preview(db, pkg) {
    var k = localDept(db, pkg), dept = k || pkg.dept, base = db.sync[dept] || '';
    var pv = { dept: dept, label: k ? ED.deptLabel(db, k) : pkg.deptLabel || '새 부서', newDept: !k, from: pkg.from, sentAt: pkg.sentAt, items: [], deletions: [], bad: pkg.bad, foreign: pkg.foreign, wrongDept: db.settings.mode === 'dept' && db.settings.dept !== dept };
    pkg.items.forEach(function (it) {
      var x = Object.assign({}, it.x, { dept: dept }), mine = ED.byId(db[ED.LISTS[it.kind]], it.id), st, r = { kind: it.kind, id: it.id, title: titleOf(it.kind, x), x: x, mine: mine, win: 'file' };
      if (!mine) { var t = db.tombs.filter(function (q) { return q.kind === it.kind && q.id === it.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; })[0]; st = t && t.at >= x.updatedAt ? 'gone' : 'new'; }
      else if (mine.dept !== dept) { st = 'foreign'; pv.foreign++; }
      else if (keyOf(it.kind, mine) === keyOf(it.kind, x)) st = 'same';
      else if (mine.updatedAt > base && x.updatedAt > base && base) { st = 'conflict'; r.win = x.updatedAt > mine.updatedAt ? 'file' : 'mine'; }
      else if (x.updatedAt > mine.updatedAt) st = 'changed';
      else if (!base || x.updatedAt === mine.updatedAt) { st = 'conflict'; r.win = 'mine'; }
      else st = 'kept';
      r.state = st; pv.items.push(r);
    });
    pkg.deleted.forEach(function (t) {
      var mine = ED.byId(db[ED.LISTS[t.kind]], t.id);
      if (mine && mine.dept === dept && mine.updatedAt <= t.at) pv.deletions.push({ kind: t.kind, id: t.id, title: titleOf(t.kind, mine), at: t.at });
    });
    pv.count = function (s) { return pv.items.filter(function (i) { return i.state === s; }).length; };
    pv.delDefault = pv.deletions.length <= 5;
    return pv;
  }
  /* 무엇이 달라졌는지 짧게 */
  var FIELDS = { title: '이름', name: '이름', start: '시작', end: '끝', time: '시간', endTime: '끝 시간', place: '장소', leader: '담당', status: '상태', planned: '편성', requested: '청구', spent: '쓴 돈', amount: '금액', category: '분류', phone: '연락처', date: '쓴 날', desc: '안내', memo: '메모', bulletin: '주보 한 줄', receipt: '영수증', roles: '역할', off: '못 오는 날', active: '함께함', tasks: '준비 목록', slots: '맡은 분', eventId: '행사 연결' };
  /* 다른 부서 봉사자의 빌려 적은 이름(who)은 바뀐 것으로 치지 않음 */
  function bare(k, v) { return JSON.stringify(k === 'slots' && Array.isArray(v) ? v.map(function (s) { var o = clone(s); delete o.who; return o; }) : v); }
  function diff(kind, a, b) {
    var out = [];
    Object.keys(FIELDS).forEach(function (k) {
      if (!(k in b) || bare(k, a[k]) === bare(k, b[k])) return;
      var show = function (v) { return k === 'status' ? ED.labelIn(kind === 'budget' ? ED.BSTATUSES : ED.STATUSES, v) : typeof v === 'number' ? ED.won(v) : ED.isDate(v) ? ED.fmtShortW(v) : String(v || '없음').slice(0, 20); };
      out.push(FIELDS[k] + (['string', 'number'].indexOf(typeof b[k]) >= 0 && ['memo', 'desc', 'eventId', 'phone'].indexOf(k) < 0 ? ' ' + show(a[k]) + ' → ' + show(b[k]) : ''));
    });
    return out.slice(0, 4).join(', ') + (out.length > 4 ? ' 외 ' + (out.length - 4) : '');
  }
  /* choice: { win: {'event:id': 'file'|'mine'}, del: true|false } */
  function apply(db, pv, choice) {
    choice = choice || {}; var win = choice.win || {}, n = { added: 0, changed: 0, deleted: 0, kept: 0 };
    if (pv.wrongDept) return n;
    if (pv.newDept) db.settings.depts.push({ k: pv.dept, label: pv.label, hidden: false });
    pv.items.forEach(function (r) {
      var L = ED.LISTS[r.kind], mine = ED.byId(db[L], r.id);
      if (mine && mine.dept !== pv.dept) return;
      var use = r.state === 'new' || r.state === 'changed' || (r.state === 'conflict' && (win[r.kind + ':' + r.id] || r.win) === 'file');
      if (mine && r.kind === 'budget') mine.remotePhoto = r.x.remotePhoto;
      if (!use) { if (r.state === 'conflict' || r.state === 'kept') n.kept++; return; }
      var x = clone(r.x);
      if (mine) { if (r.kind === 'budget') x.photos = mine.photos; x.createdAt = mine.createdAt || x.createdAt; Object.keys(mine).forEach(function (k) { delete mine[k]; }); Object.assign(mine, x); n.changed++; }
      else { db[L].push(x); db.tombs = db.tombs.filter(function (t) { return !(t.kind === r.kind && t.id === r.id && t.dept === pv.dept); }); n.added++; }
    });
    if (choice.del) pv.deletions.forEach(function (t) {
      var L = ED.LISTS[t.kind], mine = ED.byId(db[L], t.id); if (!mine || mine.dept !== pv.dept) return;
      /* 다른 부서의 행사·예산은 건드리지 않음 (빠진 분은 화면에서 "다시 정해 주세요") */
      db[L] = db[L].filter(function (o) { return o !== mine; });
      db.tombs.push({ kind: t.kind, id: t.id, dept: pv.dept, title: t.title, at: t.at }); n.deleted++;
    });
    if (!db.sync[pv.dept] || db.sync[pv.dept] < pv.sentAt) db.sync[pv.dept] = pv.sentAt;
    return n;
  }

  /* ---------------------------------------------------------- 주보 만들기(7호)
     제목·부서·날짜·시각·장소·"주보에 실을 한 줄"만. 전화번호 모양은 지움 */
  function eventsPack(db, events) {
    return { format: 'church-apps.events', v: 1, from: 'edu', sentAt: ED.nowIso(), events: events.map(function (e) {
      return { eventId: e.id, title: ED.scrub(ED.eventTitle(e)), dept: ED.deptLabel(db, e.dept), start: e.start, end: e.end, time: e.time, place: ED.scrub(e.place), note: ED.scrub(e.bulletin) };
    }) };
  }
  /* 교회 공간·비품(10호)으로: 이름·부서·장소·날짜와 시각만. 봉사자·예산·메모는 넣지 않음 */
  function bookingPack(db, events) {
    return { format: 'church-apps.booking', v: 1, from: 'edu', by: ED.scrub(db.settings.pastor), sentAt: ED.nowIso(), asks: events.map(function (e) { return { ref: e.id, title: ED.scrub(ED.eventTitle(e)), dept: ED.deptLabel(db, e.dept), place: ED.scrub(e.place), date: e.start, start: e.time, endDate: e.end, end: e.endTime }; }) };
  }
  /* 교회 재정(8호)으로: 청구·승인·정산한 지출만. 메모·연락처·사진은 넣지 않음 */
  function spendAmt(b) { return b.status === 'settled' ? b.spent : b.requested || b.planned; }
  function spendable(db) { return ED.ofYear(ED.scope(db).budgets, db.settings.fiscalYear).filter(function (b) { return b.status !== 'planned' && spendAmt(b) > 0; }).sort(function (a, b) { return (a.date || '9') < (b.date || '9') ? 1 : -1; }); }
  function spendPack(db, list) {
    return { format: 'church-apps.spend', v: 1, from: 'edu', by: ED.scrub(db.settings.pastor), sentAt: ED.nowIso(), items: list.map(function (b) {
      var e = ED.byId(db.events, b.eventId); return { id: b.id, title: ED.scrub(b.title), dept: ED.deptLabel(db, b.dept), category: ED.scrub(b.category), event: e ? ED.scrub(ED.eventTitle(e)) : '', amt: spendAmt(b), date: b.date, receipt: !!(b.receipt || b.photos.length || b.remotePhoto), spent: b.status === 'settled' };
    }) };
  }
  ED.Exchange = { spendAmt: spendAmt, spendable: spendable, spendPack: spendPack, FORMAT: FORMAT, pack: pack, fileName: fileName, read: read, preview: preview, apply: apply, diff: diff, eventsPack: eventsPack, bookingPack: bookingPack, titleOf: titleOf };
})(typeof window !== 'undefined' ? window : globalThis);

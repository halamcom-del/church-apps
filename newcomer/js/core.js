/* =========================================================================
   새가족 돌봄 2.0 — core (순수 로직: DOM 없음, Node 테스트 가능)
   스키마 v2 · 1.0 옮기기 · 정착 단계 자동 이동 · 지연 경보 · 교육 일정 · 통계
   ========================================================================= */
(function (root) {
  'use strict';
  var NC = root.NC = root.NC || {};

  /* ------------------------------------------------------------ constants */
  var STAGES = [
    { k: 'registered', label: '방문 등록', short: '등록', icon: 'sprout', hint: '첫 방문 후 등록' },
    { k: 'contacted', label: '환영 연락', short: '연락', icon: 'phone', hint: '전화·문자로 환영 인사' },
    { k: 'education', label: '새가족 교육', short: '교육', icon: 'book', hint: '4주 새가족 교육' },
    { k: 'visit', label: '심방·만남', short: '만남', icon: 'house', hint: '직접 만나 교제' },
    { k: 'settled', label: '목장 정착', short: '정착', icon: 'users', hint: '목장 배정과 정착 완료' }
  ];
  var STAGE_KEYS = STAGES.map(function (s) { return s.k; });
  var SOURCES = ['예배 방문', '지인 초대', '전도', '온라인', '병원·심방', '이사 와서', '기타'];
  var FAITHS = ['처음 믿음', '다른 교회에서 옴', '오랜만에 다시', '모태 신앙', '기타'];
  var STATUSES = [
    { k: 'active', label: '함께 가는 중' },
    { k: 'paused', label: '잠시 쉼' },
    { k: 'left', label: '연락 끊김·다른 교회' }
  ];
  var CARE_TYPES = [
    { k: 'general', label: '일반', icon: 'users' },
    { k: 'family', label: '가정', icon: 'house' },
    { k: 'hospital', label: '병원·요양원', icon: 'hospital' },
    { k: 'phone', label: '전화', icon: 'phone' },
    { k: 'crisis', label: '위기', icon: 'alert' }
  ];
  var DEPTS = [
    { k: 'toddler', label: '영아부' }, { k: 'preschool', label: '유치부' },
    { k: 'elementary', label: '초등부' }, { k: 'youth', label: '청소년부' }
  ];
  var DEFAULT_CURRICULUM = ['환영과 비전', '예배와 말씀', '교제와 목장', '헌신과 등록'];
  var ACTS = {
    call: { label: '전화', icon: 'phone' }, text: { label: '문자·카톡', icon: 'message' },
    visit: { label: '만남·심방', icon: 'house' }, education: { label: '교육', icon: 'book' },
    note: { label: '메모', icon: 'note' }, stage: { label: '단계 이동', icon: 'right' }
  };
  var DEFAULT_TEMPLATES = {
    welcome: '{이름}님, 안녕하세요. {교회} {담당}입니다. 지난 주일 함께 예배드려 정말 반가웠습니다. 교회 생활에 궁금한 것이 있으면 언제든 편하게 연락 주세요. 이번 주도 평안하시길 기도합니다.',
    education: '{이름}님, 이번 주일 예배 후 새가족 교육 {주차}주차 "{과정}" 시간이 있습니다. 기다리겠습니다. 문의는 {담당}에게 주세요.',
    meet: '{이름}님, {교회} {담당}입니다. 한번 찾아뵙고 차 한잔 나누고 싶은데, 편하신 날과 시간을 알려 주시겠어요?',
    care: '{이름}님, {교회} {담당}입니다. 요즘 어떻게 지내시는지 안부 여쭙니다. 기도할 일이 있으면 편하게 알려 주세요. 주일에 반갑게 뵙기를 기다리겠습니다.'
  };
  var TEMPLATE_LABELS = { welcome: '환영 인사', education: '교육 안내', meet: '만남 요청', care: '안부' };
  var AV_COLORS = ['#B9473A', '#B07A12', '#3F7A4E', '#2F6FA0', '#5A4A9A', '#8A3F7A', '#2E7C7C', '#7A5A3A', '#5C6B2E', '#A0465E'];
  var WD = ['일', '월', '화', '수', '목', '금', '토'];

  /* --------------------------------------------------------------- utils */
  var _now = null;
  function now() { return _now ? new Date(_now.getTime()) : new Date(); }
  function setNow(d) { _now = d ? new Date(d) : null; }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var seq = 0;
  function uid(p) { seq += 1; return (p || 'id') + '_' + Date.now().toString(36) + seq.toString(36) + Math.random().toString(36).slice(2, 6); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function str(v) { return v == null ? '' : String(v); }
  function pick(v, list, dflt) { return list.indexOf(v) >= 0 ? v : dflt; }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return isoOf(now()); }
  function parseISO(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(str(s));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  /* ISO 날짜시간(UTC 'Z' 포함)이든 'YYYY-MM-DD'든 이 기기 시간대의 날짜로 */
  function dayOf(v) {
    if (!v) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
    var d = new Date(v);
    return isNaN(d.getTime()) ? '' : isoOf(d);
  }
  function toTime(v) {
    if (!v) return NaN;
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return parseISO(v).getTime();
    return new Date(v).getTime();
  }
  function addDays(s, n) { var d = parseISO(s) || parseISO(todayISO()); d.setDate(d.getDate() + n); return isoOf(d); }
  function daysBetween(a, b) { var x = parseISO(a), y = parseISO(b); return x && y ? Math.round((y - x) / 86400000) : 0; }
  function hoursSince(v, at) { var t = toTime(v); return isNaN(t) ? 0 : ((at ? toTime(at) : now().getTime()) - t) / 3600000; }
  function fmtMD(s) { var d = parseISO(dayOf(s)); return d ? (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')' : ''; }
  function fmtShort(s) { var d = parseISO(dayOf(s)); return d ? (d.getMonth() + 1) + '/' + d.getDate() : ''; }
  function fmtTime(v) { var d = new Date(v); return isNaN(d.getTime()) ? '' : pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function relDay(s) {
    var n = daysBetween(todayISO(), dayOf(s));
    if (n === 0) return '오늘'; if (n === 1) return '내일'; if (n === -1) return '어제';
    if (n > 1 && n < 7) return n + '일 뒤'; if (n < -1 && n > -7) return (-n) + '일 전';
    return fmtMD(s);
  }
  function nextSundayAfter(s) { var d = parseISO(s) || parseISO(todayISO()); d.setDate(d.getDate() + (7 - d.getDay())); return isoOf(d); }
  function byId(list, id) { for (var i = 0; i < (list || []).length; i++) if (list[i].id === id) return list[i]; return null; }
  function initials(name) { var n = str(name).replace(/\s*(가정|집사|권사|장로|성도|님)$/, '').trim(); return n.length >= 3 ? n.slice(1, 3) : n.slice(0, 2); }
  function avatarColor(seed) { var h = 0; seed = str(seed); for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0; return AV_COLORS[h % AV_COLORS.length]; }
  function stageOf(k) { return STAGES[Math.max(0, STAGE_KEYS.indexOf(k))]; }
  function stageIndex(k) { var i = STAGE_KEYS.indexOf(k); return i < 0 ? 0 : i; }
  function careType(k) { for (var i = 0; i < CARE_TYPES.length; i++) if (CARE_TYPES[i].k === k) return CARE_TYPES[i]; return CARE_TYPES[0]; }
  function statusOf(k) { for (var i = 0; i < STATUSES.length; i++) if (STATUSES[i].k === k) return STATUSES[i]; return STATUSES[0]; }
  function deptLabel(k) { for (var i = 0; i < DEPTS.length; i++) if (DEPTS[i].k === k) return DEPTS[i].label; return ''; }
  function phoneDigits(p) { return str(p).replace(/[^\d+]/g, ''); }

  /* -------------------------------------------------------------- schema */
  function emptyDB() {
    var t = now().toISOString();
    return {
      app: 'newcomer-care', version: 2, createdAt: t, updatedAt: t,
      settings: {
        church: '', pastor: '', theme: 'auto', fontScale: 1, seasonMode: 'creation',
        contactHours: 72, staleDays: 14, curriculum: DEFAULT_CURRICULUM.slice(),
        templates: Object.assign({}, DEFAULT_TEMPLATES),
        lock: { enabled: false, hash: '', salt: '', after: 5 },
        lastBackupAt: '', onboarded: false, deskConsent: true
      },
      newcomers: [], visits: []
    };
  }
  function normEdu(e) {
    var o = {};
    e = e && typeof e === 'object' ? e : {};
    for (var w = 1; w <= 4; w++) {
      var x = e[w] != null ? e[w] : e[String(w)];
      if (x === true) o[w] = { done: true, at: '' };
      else if (x && typeof x === 'object') o[w] = { done: !!x.done, at: x.done ? str(x.at) : '' };
      else o[w] = { done: false, at: '' };
    }
    return o;
  }
  function normTimeline(list) {
    return (Array.isArray(list) ? list : []).filter(function (t) { return t && ACTS[t.type]; }).map(function (t) {
      return { id: t.id || uid('tl'), type: t.type, at: str(t.at) || now().toISOString(), by: str(t.by), note: str(t.note),
        connected: !!t.connected, visited: !!t.visited, week: t.week ? Number(t.week) || null : null,
        from: t.from ? str(t.from) : null, to: t.to ? str(t.to) : null };
    });
  }
  function normDates(list) {
    return (Array.isArray(list) ? list : []).map(dayOf).filter(function (d, i, a) { return d && a.indexOf(d) === i; }).sort();
  }
  function normalizeNewcomer(n) {
    n = n || {};
    var t = now().toISOString();
    var reg = str(n.registeredAt) || t;
    var stage = pick(n.stage, STAGE_KEYS, 'registered');
    return {
      id: n.id || uid('nc'), name: str(n.name).trim() || '이름 없음', phone: str(n.phone),
      registeredAt: reg, source: str(n.source), whyCame: str(n.whyCame), faith: str(n.faith != null ? n.faith : n.faithBackground),
      prevChurch: str(n.prevChurch), family: str(n.family), area: str(n.area), birthYear: str(n.birthYear),
      firstImpression: str(n.firstImpression), prayer: str(n.prayer), notes: str(n.notes),
      stage: stage, stageEnteredAt: str(n.stageEnteredAt) || reg, firstContactAt: n.firstContactAt ? str(n.firstContactAt) : null,
      status: pick(n.status, STATUSES.map(function (s) { return s.k; }), 'active'), snoozeUntil: str(n.snoozeUntil),
      barnabas: str(n.barnabas), mokjang: str(n.mokjang),
      childrenDept: (Array.isArray(n.childrenDept) ? n.childrenDept : []).filter(function (d, i, a) { return deptLabel(d) && a.indexOf(d) === i; }),
      childrenNote: str(n.childrenNote), education: normEdu(n.education), timeline: normTimeline(n.timeline),
      sentToMokjangAt: str(n.sentToMokjangAt), consent: !!n.consent, fromDesk: !!n.fromDesk,
      attendance: normDates(n.attendance), photo: /^data:image\/(jpeg|png|webp);base64,/.test(str(n.photo)) && str(n.photo).length < 400000 ? str(n.photo) : '',
      createdAt: str(n.createdAt) || t, updatedAt: str(n.updatedAt) || t
    };
  }
  function normalizeVisit(v) {
    v = v || {};
    var t = now().toISOString();
    var type = pick(v.type, CARE_TYPES.map(function (c) { return c.k; }), 'general');
    var status = v.status === 'done' ? 'done' : 'scheduled';
    return {
      id: v.id || uid('vt'), name: str(v.name).trim() || '이름 없음', type: type, status: status,
      scheduledDate: dayOf(str(v.scheduledDate)) || (status === 'done' ? dayOf(str(v.completedDate)) : '') || todayISO(),
      time: /^\d{1,2}:\d{2}$/.test(str(v.time)) ? str(v.time) : '',
      completedDate: status === 'done' ? (dayOf(str(v.completedDate)) || dayOf(str(v.scheduledDate)) || todayISO()) : '',
      visitor: str(v.visitor), place: str(v.place), hospitalName: str(v.hospitalName), ward: str(v.ward), room: str(v.room),
      patientStatus: str(v.patientStatus), recoveryPrayer: str(v.recoveryPrayer), prayerRequest: str(v.prayerRequest),
      notes: str(v.notes), report: str(v.report), followUp: str(v.followUp),
      linkedNewcomerId: v.linkedNewcomerId ? str(v.linkedNewcomerId) : '',
      createdAt: str(v.createdAt) || t, updatedAt: str(v.updatedAt) || t
    };
  }
  /* v2 DB · 1.0 상태 그대로 · 1.0 내보내기 봉투({app, version, data}) 모두 받음 */
  function normalize(raw) {
    var d = emptyDB();
    if (!raw || typeof raw !== 'object') return d;
    var src = raw;
    if (raw.data && typeof raw.data === 'object' && (Array.isArray(raw.data.newcomers) || Array.isArray(raw.data.visits))) src = raw.data;
    var v1 = !(src.version >= 2 && src.app === 'newcomer-care');
    var s = src.settings || {};
    d.createdAt = str(src.createdAt || (src.meta && src.meta.createdAt)) || d.createdAt;
    d.updatedAt = str(src.updatedAt || (src.meta && src.meta.updatedAt)) || d.updatedAt;
    d.settings.church = str(s.church != null ? s.church : s.orgName);
    d.settings.pastor = str(s.pastor != null ? s.pastor : s.pastorName);
    d.settings.theme = pick(s.theme, ['auto', 'light', 'dark'], 'auto');
    d.settings.fontScale = [1, 1.12, 1.25].indexOf(Number(s.fontScale)) >= 0 ? Number(s.fontScale) : 1;
    d.settings.seasonMode = pick(s.seasonMode, ['creation', 'general', 'fixed'], 'creation');
    d.settings.contactHours = [24, 48, 72, 96, 120].indexOf(Number(s.contactHours)) >= 0 ? Number(s.contactHours) : 72;
    d.settings.staleDays = [7, 10, 14, 21, 28].indexOf(Number(s.staleDays)) >= 0 ? Number(s.staleDays) : 14;
    var cur = Array.isArray(s.curriculum) ? s.curriculum : [];
    d.settings.curriculum = DEFAULT_CURRICULUM.map(function (x, i) { return str(cur[i]).trim() || x; });
    d.settings.templates = Object.assign({}, DEFAULT_TEMPLATES, s.templates && typeof s.templates === 'object' ? s.templates : {});
    var lk = s.lock || {};
    d.settings.lock = { enabled: !!(lk.enabled && lk.hash), hash: str(lk.hash), salt: str(lk.salt), after: [1, 5, 15, 60].indexOf(Number(lk.after)) >= 0 ? Number(lk.after) : 5 };
    d.settings.lastBackupAt = str(s.lastBackupAt);
    d.settings.deskConsent = s.deskConsent !== false;
    d.newcomers = (Array.isArray(src.newcomers) ? src.newcomers : []).filter(Boolean).map(normalizeNewcomer);
    d.visits = (Array.isArray(src.visits) ? src.visits : []).filter(Boolean).map(normalizeVisit);
    var ids = d.newcomers.map(function (n) { return n.id; });
    d.visits.forEach(function (v) { if (v.linkedNewcomerId && ids.indexOf(v.linkedNewcomerId) < 0) v.linkedNewcomerId = ''; });
    d.settings.onboarded = !!s.onboarded || (v1 && (d.newcomers.length > 0 || d.visits.length > 0));
    return d;
  }

  /* --------------------------------------------------------- 성공 기반 판정 */
  function hasSuccessfulContact(n) {
    if (n.firstContactAt) return true;
    return n.timeline.some(function (t) { return (t.type === 'call' && t.connected) || t.type === 'text' || (t.type === 'visit' && t.visited) || (t.type === 'education' && t.week); });
  }
  function hasSuccessfulVisit(n) { return n.timeline.some(function (t) { return t.type === 'visit' && t.visited; }); }
  function eduDone(n) { var c = 0; for (var w = 1; w <= 4; w++) if (n.education[w].done) c++; return c; }
  function settleChecks(n) {
    return [
      { k: 'contact', label: '환영 연락이 닿음', ok: hasSuccessfulContact(n) },
      { k: 'visit', label: '직접 만남', ok: hasSuccessfulVisit(n) },
      { k: 'mokjang', label: '목장 배정', ok: !!n.mokjang.trim() }
    ];
  }

  /* ------------------------------------------------------------- 단계 이동 */
  function touch(n) { n.updatedAt = now().toISOString(); }
  function setStage(n, to, by, at) {
    if (STAGE_KEYS.indexOf(to) < 0 || n.stage === to) return false;
    var t = at || now().toISOString();
    n.timeline.push({ id: uid('tl'), type: 'stage', at: t, by: str(by), note: '', connected: false, visited: false, week: null, from: n.stage, to: to });
    n.stage = to; n.stageEnteredAt = t;
    if (to === 'settled' && n.status !== 'active') n.status = 'active';
    touch(n);
    return true;
  }
  function advanceTo(n, to, by, at) { return stageIndex(to) > stageIndex(n.stage) ? setStage(n, to, by, at) : false; }
  /* 활동 기록 + 자동 이동. 부재중 전화·불발 방문은 단계를 올리지 않음 */
  function logActivity(n, act) {
    act = act || {};
    if (!ACTS[act.type] || act.type === 'stage') return null;
    var at = act.at || now().toISOString();
    var e = { id: uid('tl'), type: act.type, at: at, by: str(act.by), note: str(act.note), connected: !!act.connected, visited: !!act.visited,
      week: act.type === 'education' ? (Number(act.week) >= 1 && Number(act.week) <= 4 ? Number(act.week) : null) : null, from: null, to: null };
    n.timeline.push(e);
    var moved = [];
    function mark() { if (!n.firstContactAt) n.firstContactAt = at; }
    function adv(to) { if (advanceTo(n, to, act.by, at)) moved.push(to); }
    if (e.type === 'call' && e.connected) { mark(); adv('contacted'); }
    else if (e.type === 'text') { mark(); adv('contacted'); }
    else if (e.type === 'visit' && e.visited) { mark(); adv('visit'); }
    else if (e.type === 'education' && e.week) {
      mark();
      n.education[e.week] = { done: true, at: at };
      adv('education');
      if (eduDone(n) === 4) adv('visit');
    }
    if (n.status === 'left' && (e.connected || e.visited || e.type === 'education')) n.status = 'active';
    touch(n);
    return { entry: e, moved: moved };
  }
  function toggleEducation(n, week, done, by) {
    week = Number(week);
    if (!(week >= 1 && week <= 4)) return null;
    if (done) {
      if (n.education[week].done) return { moved: [] };
      return logActivity(n, { type: 'education', week: week, by: by });
    }
    n.education[week] = { done: false, at: '' };
    touch(n);
    return { moved: [] };
  }

  /* ------------------------------------------------------------- 교육 일정 */
  /* 등록한 날 다음 주일부터 매주 1주차씩.
     아직 안 한 주차의 날짜가 지나갔으면 이번 주일(오늘이 주일이면 오늘)부터 다시 잡음 */
  function eduSchedule(db, n) {
    var start = nextSundayAfter(dayOf(n.registeredAt));
    var today = todayISO(), cur = db.settings.curriculum;
    var coming = nextSundayAfter(addDays(today, -1));
    var list = [], k = 0, shift = 0;
    for (var w = 1; w <= 4; w++) if (!n.education[w].done) { k = w; break; }
    if (k) { var planned = addDays(start, (k - 1) * 7); if (planned < today) shift = daysBetween(planned, coming); }
    for (w = 1; w <= 4; w++) {
      var e = n.education[w];
      var date = addDays(start, (w - 1) * 7 + (!e.done && k && w >= k ? shift : 0));
      var st = e.done ? 'done' : date < today ? 'past' : date === today ? 'today' : 'later';
      list.push({ week: w, title: cur[w - 1], date: date, done: e.done, at: e.at, state: st, next: w === k, moved: !e.done && w >= k && shift > 0 });
    }
    return list;
  }

  /* ------------------------------------------------------------ 주일 출석 */
  /* 오늘을 포함해(오늘이 주일이면) 거꾸로 k번의 주일 */
  function recentSundays(k, base) {
    var d = parseISO(base || todayISO()); d.setDate(d.getDate() - d.getDay());
    var out = [];
    for (var i = 0; i < k; i++) { out.unshift(isoOf(d)); d.setDate(d.getDate() - 7); }
    return out;
  }
  function attended(n, date) { return n.attendance.indexOf(date) >= 0; }
  function toggleAttendance(n, date, on) {
    date = dayOf(date);
    if (!date) return false;
    var i = n.attendance.indexOf(date);
    if (on && i < 0) { n.attendance.push(date); n.attendance.sort(); }
    else if (!on && i >= 0) n.attendance.splice(i, 1);
    else return false;
    touch(n);
    return true;
  }
  /* 첫 출석 뒤로 지나간 주일(오늘 제외) 중 최근에 연달아 빠진 횟수 */
  function missedInRow(n) {
    if (!n.attendance.length) return 0;
    var first = n.attendance[0], today = todayISO(), c = 0;
    var list = recentSundays(12).filter(function (d) { return d < today && d > first; }).reverse();
    for (var i = 0; i < list.length; i++) { if (attended(n, list[i])) break; c++; }
    return c;
  }
  function attendanceOf(n, k) {
    var weeks = recentSundays(k || 8).map(function (d) { return { date: d, on: attended(n, d), before: !n.attendance.length || d < n.attendance[0] && d < dayOf(n.registeredAt) }; });
    return { weeks: weeks, count: weeks.filter(function (w) { return w.on; }).length, total: n.attendance.length, missed: missedInRow(n) };
  }

  /* 이번 주일(오늘이 주일이면 오늘) 교육을 받을 분 */
  function eduThisSunday(db) {
    var sun = nextSundayAfter(addDays(todayISO(), -1));
    return db.newcomers.filter(function (n) { return n.status === 'active' && n.stage !== 'settled'; }).map(function (n) {
      var x = eduSchedule(db, n).filter(function (e) { return e.next; })[0];
      return x && x.date <= sun && (n.stage === 'education' || n.stage === 'contacted' || x.week > 1) ? { n: n, e: x } : null;
    }).filter(Boolean);
  }

  /* ---------------------------------------------------- 정착 뒤 안부 점검 */
  var CHECKS = [{ d: 30, label: '정착 한 달 안부' }, { d: 90, label: '정착 석 달 안부' }];
  function successAt(t) { return (t.type === 'call' && t.connected) || t.type === 'text' || (t.type === 'visit' && t.visited); }
  function settleCheck(n) {
    if (n.stage !== 'settled') return null;
    var sd = dayOf(n.stageEnteredAt), days = daysBetween(sd, todayISO());
    for (var i = CHECKS.length - 1; i >= 0; i--) {
      var c = CHECKS[i];
      if (days < c.d) continue;
      if (days > c.d + 45) return null;
      var from = addDays(sd, c.d - 7);
      var done = n.timeline.some(function (t) { return successAt(t) && dayOf(t.at) >= from; });
      return done ? null : { label: c.label, day: c.d, days: days };
    }
    return null;
  }

  /* --------------------------------------------------------------- 경보 */
  var SEV = { danger: 0, warn: 1, info: 2 };
  function isSnoozed(n) { return !!n.snoozeUntil && n.snoozeUntil >= todayISO(); }
  function computeAlerts(db) {
    var out = [], today = todayISO(), H = db.settings.contactHours, D = db.settings.staleDays;
    db.newcomers.forEach(function (n) {
      if (n.status !== 'active' || isSnoozed(n)) return;
      var regDay = dayOf(n.registeredAt);
      var days = daysBetween(regDay, today);
      if (n.stage === 'registered' && !hasSuccessfulContact(n)) {
        var h = hoursSince(n.registeredAt);
        if (h >= H) out.push({ kind: 'no_contact', sev: 'danger', w: 1000 + days, ncId: n.id, name: n.name, days: days, title: '아직 연락 못 함', detail: '등록한 지 ' + days + '일' });
        else if (h >= 24) out.push({ kind: 'contact_due', sev: 'info', w: 100 + days, ncId: n.id, name: n.name, days: days, title: '환영 연락할 때', detail: '등록 ' + (days ? days + '일째' : '오늘') });
      }
      var rec = recommend(n);
      if (n.stage !== 'settled' && !(rec && rec.kind === 'advance') && hoursSince(n.stageEnteredAt) >= D * 24) {
        var sd = daysBetween(dayOf(n.stageEnteredAt), today);
        out.push({ kind: 'stale', sev: 'warn', w: 500 + sd, ncId: n.id, name: n.name, days: sd, title: stageOf(n.stage).short + ' 단계에서 ' + sd + '일째', detail: '다음 걸음을 함께 정해 보세요' });
      }
      var miss = missedInRow(n);
      if (miss >= 2) out.push({ kind: 'absent', sev: 'warn', w: 400 + miss, ncId: n.id, name: n.name, days: miss, title: '주일 ' + miss + '주 연속 못 오심', detail: '안부를 여쭤 보세요' });
      var sc = settleCheck(n);
      if (sc) out.push({ kind: 'settle_check', sev: 'info', w: 40, ncId: n.id, name: n.name, days: sc.days, title: sc.label, detail: (n.mokjang ? n.mokjang + ' · ' : '') + '정착 ' + sc.days + '일째' });
      if (rec && rec.kind === 'advance') out.push({ kind: 'ready', sev: 'info', w: 60, ncId: n.id, name: n.name, days: 0, title: rec.label, detail: rec.reason });
    });
    db.visits.forEach(function (v) {
      if (v.status !== 'scheduled') return;
      if (v.scheduledDate < today) {
        var od = daysBetween(v.scheduledDate, today);
        out.push({ kind: 'overdue_visit', sev: 'danger', w: 800 + od, visitId: v.id, name: v.name, days: od, title: '심방 예정일이 지남', detail: careType(v.type).label + ' · ' + od + '일 지남' });
      } else if (v.scheduledDate === today) {
        out.push({ kind: 'visit_today', sev: 'info', w: 50, visitId: v.id, name: v.name, days: 0, title: '오늘 심방', detail: careType(v.type).label + (v.time ? ' · ' + v.time : '') });
      }
    });
    out.sort(function (a, b) { return SEV[a.sev] - SEV[b.sev] || b.w - a.w || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); });
    return out;
  }
  function alertsFor(alerts, ncId) { return alerts.filter(function (a) { return a.ncId === ncId; }); }

  /* ------------------------------------------------------------ 다음 걸음 */
  function recommend(n) {
    if (n.stage === 'visit') {
      var c = settleChecks(n), miss = c.filter(function (x) { return !x.ok; });
      if (!miss.length) return { kind: 'advance', to: 'settled', label: '정착 완료할 때', reason: '연락·만남·목장 배정을 모두 마쳤습니다' };
      return { kind: 'blocked', to: null, label: '정착까지 남은 것', reason: miss.map(function (x) { return x.label; }).join(', ') };
    }
    if (n.stage === 'registered' && hasSuccessfulContact(n)) return { kind: 'advance', to: 'contacted', label: '환영 연락 단계로', reason: '연락이 닿았습니다' };
    if (n.stage === 'education' && eduDone(n) === 4) return { kind: 'advance', to: 'visit', label: '심방·만남 단계로', reason: '교육 4주를 모두 마쳤습니다' };
    return null;
  }
  function nextStep(db, n) {
    if (n.status === 'left') return '연락이 끊긴 분입니다. 다시 닿으면 기록을 남겨 주세요';
    if (n.status === 'paused') return '잠시 쉬는 중입니다' + (n.snoozeUntil ? ' (' + fmtMD(n.snoozeUntil) + '까지)' : '');
    var miss = missedInRow(n);
    if (miss >= 2) return '주일에 ' + miss + '주 연속 못 오셨습니다. 안부를 여쭤 보세요';
    var sc = settleCheck(n);
    if (sc) return sc.label + '를 여쭐 때입니다 (정착 ' + sc.days + '일째)';
    switch (n.stage) {
      case 'registered': return hasSuccessfulContact(n) ? '환영 연락 단계로 옮겨 주세요' : '환영 전화나 문자를 드려 주세요';
      case 'contacted': return '새가족 교육 1주차 "' + db.settings.curriculum[0] + '"에 초대해 주세요';
      case 'education': {
        var nx = eduSchedule(db, n).filter(function (x) { return x.next; })[0];
        return nx ? '교육 ' + nx.week + '주차 "' + nx.title + '" · ' + relDay(nx.date) : '교육을 모두 마쳤습니다';
      }
      case 'visit': { var r = recommend(n); return r.kind === 'advance' ? '정착 완료로 옮길 수 있습니다' : '남은 것: ' + r.reason; }
      default: return n.sentToMokjangAt ? '목장에 보냈습니다 (' + fmtMD(n.sentToMokjangAt) + ')' : '목장 수첩으로 보내 목자에게 이어 주세요';
    }
  }

  /* --------------------------------------------------------------- 퍼널·통계 */
  function inRange(v, r) { var d = dayOf(v); return !!d && (!r || ((!r.from || d >= r.from) && (!r.to || d <= r.to))); }
  function computeFunnel(list) {
    var total = list.length;
    var prev = total;
    return STAGES.map(function (s, i) {
      var reached = list.filter(function (n) { return stageIndex(n.stage) >= i; }).length;
      var current = list.filter(function (n) { return n.stage === s.k; }).length;
      var row = { k: s.k, label: s.label, short: s.short, reached: reached, current: current,
        pct: total ? Math.round(reached / total * 100) : 0, conv: i === 0 ? (total ? 100 : 0) : (prev ? Math.round(reached / prev * 100) : 0) };
      prev = reached;
      return row;
    });
  }
  function firstContactHours(n) { return n.firstContactAt ? Math.max(0, hoursSince(n.registeredAt, n.firstContactAt)) : null; }
  function settledAt(n) {
    for (var i = n.timeline.length - 1; i >= 0; i--) if (n.timeline[i].type === 'stage' && n.timeline[i].to === 'settled') return n.timeline[i].at;
    return n.stage === 'settled' ? n.stageEnteredAt : '';
  }
  function groupCount(list, keyFn) {
    var m = {};
    list.forEach(function (n) {
      var k = keyFn(n) || '(정하지 않음)';
      var o = m[k] || (m[k] = { key: k, total: 0, contacted: 0, settled: 0, active: 0 });
      o.total++;
      if (hasSuccessfulContact(n)) o.contacted++;
      if (n.stage === 'settled') o.settled++;
      else if (n.status === 'active') o.active++;
    });
    return Object.keys(m).map(function (k) { var o = m[k]; o.rate = o.total ? Math.round(o.settled / o.total * 100) : 0; return o; })
      .sort(function (a, b) { return b.total - a.total || (a.key < b.key ? -1 : 1); });
  }
  function computeStats(db, range) {
    var all = db.newcomers;
    var reg = all.filter(function (n) { return inRange(n.registeredAt, range); });
    var hrs = reg.map(firstContactHours).filter(function (h) { return h != null; });
    var within = hrs.filter(function (h) { return h <= db.settings.contactHours; }).length;
    var settledIn = all.filter(function (n) { var s = settledAt(n); return s && inRange(s, range); });
    var alerts = computeAlerts(db);
    var visitsDone = db.visits.filter(function (v) { return v.status === 'done' && inRange(v.completedDate, range); });
    return {
      registered: reg.length,
      contactedRate: reg.length ? Math.round(within / reg.length * 100) : 0,
      avgContactHours: hrs.length ? Math.round(hrs.reduce(function (a, b) { return a + b; }, 0) / hrs.length) : null,
      settled: settledIn.length,
      inProgress: all.filter(function (n) { return n.stage !== 'settled' && n.status === 'active'; }).length,
      paused: all.filter(function (n) { return n.status === 'paused'; }).length,
      settleRate: all.length ? Math.round(all.filter(function (n) { return n.stage === 'settled'; }).length / all.length * 100) : 0,
      delayed: alerts.filter(function (a) { return a.sev !== 'info' && a.ncId; }).length,
      overdueVisits: alerts.filter(function (a) { return a.kind === 'overdue_visit'; }).length,
      visitsDone: visitsDone.length,
      visitsScheduled: db.visits.filter(function (v) { return v.status === 'scheduled' && inRange(v.scheduledDate, range); }).length,
      funnel: computeFunnel(reg.length ? reg : []),
      bySource: groupCount(reg, function (n) { return n.source; }),
      byBarnabas: groupCount(all.filter(function (n) { return n.status !== 'left'; }), function (n) { return n.barnabas; }),
      byMokjang: groupCount(all.filter(function (n) { return n.mokjang; }), function (n) { return n.mokjang; }),
      byType: CARE_TYPES.map(function (c) { return { k: c.k, label: c.label, n: visitsDone.filter(function (v) { return v.type === c.k; }).length }; }),
      sundays: recentSundays(8).filter(function (d) { return d <= todayISO() && (!range || !range.from || d >= range.from); })
        .map(function (d) { return { date: d, n: all.filter(function (n) { return attended(n, d); }).length }; })
    };
  }
  function rangeOf(kind, base) {
    var t = base || todayISO(), d = parseISO(t);
    if (kind === 'week') return { kind: kind, from: addDays(t, -6), to: t, label: '최근 7일' };
    if (kind === 'month') return { kind: kind, from: t.slice(0, 8) + '01', to: t, label: (d.getMonth() + 1) + '월' };
    if (kind === 'quarter') return { kind: kind, from: addDays(t, -89), to: t, label: '최근 3달' };
    if (kind === 'year') return { kind: kind, from: t.slice(0, 4) + '-01-01', to: t, label: t.slice(0, 4) + '년' };
    return { kind: 'all', from: '', to: '', label: '전체' };
  }

  /* --------------------------------------------------------- 찾기·정렬 */
  function searchText(n) {
    return [n.name, n.phone, phoneDigits(n.phone), n.barnabas, n.mokjang, n.whyCame, n.source, n.faith, n.prevChurch, n.family, n.area, n.prayer, n.notes, n.firstImpression, n.childrenNote].join(' ').toLowerCase();
  }
  function filterNewcomers(db, o) {
    o = o || {};
    var q = str(o.q).trim().toLowerCase(), alerts = o.alerts || computeAlerts(db);
    var flagged = {};
    alerts.forEach(function (a) { if (a.ncId && a.sev !== 'info') flagged[a.ncId] = true; });
    return db.newcomers.filter(function (n) {
      /* status: 'active'(기본·함께 가는 중) | 'paused' | 'left' | 'any' */
      var st = o.status || 'active';
      if (st !== 'any' && n.status !== st) return false;
      if (o.stage && o.stage !== 'all' && n.stage !== o.stage) return false;
      if (o.barnabas && n.barnabas !== o.barnabas) return false;
      if (o.delayed && !flagged[n.id]) return false;
      if (q && searchText(n).indexOf(q) < 0) return false;
      return true;
    });
  }
  function sortNewcomers(list, key, alerts) {
    var pr = {};
    (alerts || []).forEach(function (a) { if (a.ncId) pr[a.ncId] = Math.max(pr[a.ncId] || 0, (2 - SEV[a.sev]) * 10000 + a.w); });
    var a = list.slice();
    var by = {
      urgent: function (x, y) { return (pr[y.id] || 0) - (pr[x.id] || 0) || (y.registeredAt < x.registeredAt ? -1 : 1); },
      recent: function (x, y) { return y.registeredAt < x.registeredAt ? -1 : y.registeredAt > x.registeredAt ? 1 : 0; },
      oldest: function (x, y) { return x.registeredAt < y.registeredAt ? -1 : x.registeredAt > y.registeredAt ? 1 : 0; },
      name: function (x, y) { return x.name.localeCompare(y.name, 'ko'); }
    };
    return a.sort(by[key] || by.urgent);
  }
  function visitBucket(v) {
    if (v.status === 'done') return 'done';
    var t = todayISO();
    return v.scheduledDate < t ? 'overdue' : v.scheduledDate === t ? 'today' : 'upcoming';
  }
  function visitsFor(db, ncId) { return db.visits.filter(function (v) { return v.linkedNewcomerId === ncId; }); }
  function sortVisits(list) {
    var order = { overdue: 0, today: 1, upcoming: 2, done: 3 };
    return list.slice().sort(function (a, b) {
      var x = order[visitBucket(a)], y = order[visitBucket(b)];
      if (x !== y) return x - y;
      if (x === 3) return a.completedDate < b.completedDate ? 1 : a.completedDate > b.completedDate ? -1 : 0;
      return (a.scheduledDate + a.time) < (b.scheduledDate + b.time) ? -1 : 1;
    });
  }
  function distinct(list) { var o = []; list.forEach(function (x) { x = str(x).trim(); if (x && o.indexOf(x) < 0) o.push(x); }); return o.sort(function (a, b) { return a.localeCompare(b, 'ko'); }); }
  function barnabasList(db) { return distinct(db.newcomers.map(function (n) { return n.barnabas; })); }
  function mokjangList(db) { return distinct(db.newcomers.map(function (n) { return n.mokjang; })); }
  function visitorList(db) { return distinct(db.visits.map(function (v) { return v.visitor; }).concat([db.settings.pastor])); }
  function hospitalList(db) { return distinct(db.visits.map(function (v) { return v.hospitalName; })); }

  /* ------------------------------------------------------------- 만들기 */
  function newNewcomer(db, f) {
    f = f || {};
    var day = dayOf(str(f.date)) || todayISO();
    var at = day === todayISO() ? now().toISOString() : new Date(parseISO(day).getTime() + 11 * 3600000).toISOString();
    var n = normalizeNewcomer({ name: f.name, phone: f.phone, registeredAt: at, stageEnteredAt: at, source: f.source, whyCame: f.whyCame, faith: f.faith,
      family: f.family, area: f.area, prevChurch: f.prevChurch, barnabas: f.barnabas, prayer: f.prayer, childrenDept: f.childrenDept, childrenNote: f.childrenNote,
      consent: f.consent, fromDesk: f.fromDesk, firstImpression: f.firstImpression });
    return n;
  }
  function samePerson(db, name, phone) {
    var p = phoneDigits(phone);
    return db.newcomers.filter(function (n) { return n.name === str(name).trim() && (!p || !phoneDigits(n.phone) || phoneDigits(n.phone) === p); })[0] || null;
  }
  /* 다른 기기(안내 데스크 태블릿 등)의 백업에서 "없는 분·없는 심방만" 더하기. 설정은 건드리지 않음 */
  function mergeDB(db, other) {
    var res = { newcomers: [], visits: [], skipped: [] };
    var ids = {};
    db.newcomers.forEach(function (n) { ids[n.id] = 1; });
    other.newcomers.forEach(function (n) {
      if (ids[n.id]) return;
      if (samePerson(db, n.name, n.phone)) { res.skipped.push(n.name); return; }
      db.newcomers.push(n); ids[n.id] = 1; res.newcomers.push(n);
    });
    var vids = {};
    db.visits.forEach(function (v) { vids[v.id] = 1; });
    other.visits.forEach(function (v) {
      if (vids[v.id]) return;
      if (v.linkedNewcomerId && !ids[v.linkedNewcomerId]) v.linkedNewcomerId = '';
      db.visits.push(v); res.visits.push(v);
    });
    return res;
  }
  function newVisit(f) { return normalizeVisit(f); }
  function completeVisit(db, v, o) {
    o = o || {};
    v.status = 'done'; v.completedDate = dayOf(o.date) || todayISO();
    if (o.report != null) v.report = str(o.report);
    if (o.followUp != null) v.followUp = str(o.followUp);
    v.updatedAt = now().toISOString();
    var n = v.linkedNewcomerId ? byId(db.newcomers, v.linkedNewcomerId) : null;
    var r = null;
    if (n && v.type !== 'phone') r = logActivity(n, { type: 'visit', visited: true, by: v.visitor, note: careType(v.type).label + ' 심방' + (v.report ? ' — ' + v.report : '') });
    else if (n && v.type === 'phone') r = logActivity(n, { type: 'call', connected: true, by: v.visitor, note: '전화 심방' });
    return r;
  }
  function reopenVisit(v) { v.status = 'scheduled'; v.completedDate = ''; v.updatedAt = now().toISOString(); }

  /* ------------------------------------------------------------- 문구 */
  function fill(tpl, vars) { return str(tpl).replace(/\{([^}]+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; }); }
  function templateVars(db, n) {
    var nx = n ? eduSchedule(db, n).filter(function (x) { return x.next; })[0] : null;
    return {
      '이름': n ? n.name.replace(/\s*(가정)$/, '') : '', '교회': db.settings.church || '우리 교회', '담당': db.settings.pastor || '새가족 담당자',
      '바나바': n ? n.barnabas || '바나바' : '', '목장': n ? n.mokjang || '목장' : '',
      '주차': nx ? String(nx.week) : '1', '과정': nx ? nx.title : db.settings.curriculum[0], '날짜': nx ? fmtMD(nx.date) : ''
    };
  }

  Object.assign(NC, {
    STAGES: STAGES, STAGE_KEYS: STAGE_KEYS, SOURCES: SOURCES, FAITHS: FAITHS, STATUSES: STATUSES, CARE_TYPES: CARE_TYPES, DEPTS: DEPTS,
    DEFAULT_CURRICULUM: DEFAULT_CURRICULUM, ACTS: ACTS, DEFAULT_TEMPLATES: DEFAULT_TEMPLATES, TEMPLATE_LABELS: TEMPLATE_LABELS, WD: WD,
    now: now, setNow: setNow, esc: esc, uid: uid, str: str, todayISO: todayISO, isoOf: isoOf, parseISO: parseISO, dayOf: dayOf, addDays: addDays,
    daysBetween: daysBetween, hoursSince: hoursSince, fmtMD: fmtMD, fmtShort: fmtShort, fmtTime: fmtTime, relDay: relDay, nextSundayAfter: nextSundayAfter,
    byId: byId, initials: initials, avatarColor: avatarColor, stageOf: stageOf, stageIndex: stageIndex, careType: careType, statusOf: statusOf,
    deptLabel: deptLabel, phoneDigits: phoneDigits,
    emptyDB: emptyDB, normalize: normalize, normalizeNewcomer: normalizeNewcomer, normalizeVisit: normalizeVisit,
    hasSuccessfulContact: hasSuccessfulContact, hasSuccessfulVisit: hasSuccessfulVisit, eduDone: eduDone, settleChecks: settleChecks,
    setStage: setStage, logActivity: logActivity, toggleEducation: toggleEducation, eduSchedule: eduSchedule,
    isSnoozed: isSnoozed, computeAlerts: computeAlerts, alertsFor: alertsFor, recommend: recommend, nextStep: nextStep,
    computeFunnel: computeFunnel, computeStats: computeStats, rangeOf: rangeOf, inRange: inRange, firstContactHours: firstContactHours, settledAt: settledAt,
    filterNewcomers: filterNewcomers, sortNewcomers: sortNewcomers, visitBucket: visitBucket, visitsFor: visitsFor, sortVisits: sortVisits,
    barnabasList: barnabasList, mokjangList: mokjangList, visitorList: visitorList, hospitalList: hospitalList,
    newNewcomer: newNewcomer, samePerson: samePerson, mergeDB: mergeDB,
    recentSundays: recentSundays, attended: attended, toggleAttendance: toggleAttendance, missedInRow: missedInRow, attendanceOf: attendanceOf, settleCheck: settleCheck, eduThisSunday: eduThisSunday, newVisit: newVisit, completeVisit: completeVisit, reopenVisit: reopenVisit,
    fill: fill, templateVars: templateVars
  });
})(typeof window !== 'undefined' ? window : globalThis);

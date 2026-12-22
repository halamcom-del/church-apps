/* =========================================================================
   교육부서 운영 1.0 — core (순수 로직: DOM 없음, Node 테스트 가능)
   스키마 · 날짜 · 행사(여러 날) · 준비 일정 · 봉사자 겹침·추천 · 예산·결산 · 새해 예산안
   ========================================================================= */
(function (root) {
  'use strict';
  var ED = root.ED = root.ED || {};

  /* ------------------------------------------------------------ constants */
  var DEPTS = [
    { k: 'edu', label: '교육부 공통' }, { k: 'infant', label: '영아부' }, { k: 'preschool', label: '유치부' }, { k: 'kinder', label: '유년부' },
    { k: 'elementary', label: '초등부' }, { k: 'middle', label: '중등부' }, { k: 'high', label: '고등부' }, { k: 'youth', label: '청년부' }
  ];
  var STATUSES = [
    { k: 'planning', label: '기획중', cls: 'rest' }, { k: 'preparing', label: '준비중', cls: 'new' },
    { k: 'imminent', label: '진행임박', cls: 'due' }, { k: 'done', label: '완료', cls: 'ok' }
  ];
  var BSTATUSES = [
    { k: 'planned', label: '편성', cls: 'rest' }, { k: 'requested', label: '청구', cls: 'new' },
    { k: 'approved', label: '승인', cls: 'due' }, { k: 'settled', label: '정산완료', cls: 'ok' }
  ];
  var ROLES = [
    { k: 'lead', label: '진행' }, { k: 'teacher', label: '반 교사' }, { k: 'assist', label: '보조 교사' }, { k: 'praise', label: '찬양 인도' }, { k: 'prayer', label: '기도' },
    { k: 'media', label: '영상·음향' }, { k: 'welcome', label: '안내·접수' }, { k: 'snack', label: '간식·준비' }, { k: 'safety', label: '안전·인솔' }
  ];
  var CONFIRMS = [{ k: 'ask', label: '확인 전' }, { k: 'yes', label: '가능' }, { k: 'no', label: '어려움' }];
  var CATEGORIES = ['성탄절 행사', '성경학교', '수련회', '행사 운영', '교재·교구', '찬양·악기', '간식·식사', '교사 지원', '예비비', '기타'];
  var SMS = {
    ask: '{이름}님, 안녕하세요. {교회} {담당}입니다. {날짜} {행사}에서 {역할}(으)로 함께해 주실 수 있을까요? 시간은 {시간}, 장소는 {장소}입니다. 가능하신지 답장 부탁드립니다. 감사합니다.',
    remind: '{이름}님, {교회} {담당}입니다. {날짜} {행사}에서 {역할}(으)로 섬겨 주셔서 감사합니다. {시간}, {장소}에서 뵙겠습니다. 어려운 사정이 생기면 바로 알려 주세요.'
  };
  var SMS_LABELS = { ask: '부탁드리기', remind: '다시 알리기' };
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var MAX_DAYS = 60;

  /* --------------------------------------------------------------- utils */
  var _now = null;
  function now() { return _now ? new Date(_now.getTime()) : new Date(); }
  function setNow(d) { _now = d ? new Date(d) : null; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var seq = 0;
  function uid(p) { seq += 1; return (p || 'id') + '_' + Date.now().toString(36) + seq.toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function str(v, max) { return (typeof v === 'string' || typeof v === 'number' ? String(v) : '').replace(/\u0000/g, '').slice(0, max || 200); }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function arr(v, max) { return Array.isArray(v) ? v.slice(0, max || 5000) : []; }
  function oneOf(v, list, dflt) { for (var i = 0; i < list.length; i++) if (list[i].k === v) return v; return dflt; }
  function cleanId(v) { v = typeof v === 'string' ? v : ''; return /^[A-Za-z0-9_.:-]{1,80}$/.test(v) && !/^(__proto__|constructor|prototype|toString|valueOf|hasOwnProperty)$/.test(v) ? v : ''; }
  function byId(list, id) { for (var i = 0; i < (list || []).length; i++) if (list[i].id === id) return list[i]; return null; }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return isoOf(now()); }
  function parseISO(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function isDate(s) { if (typeof s !== 'string' || !/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(s)) return false; var d = parseISO(s); return !!d && isoOf(d) === s; }
  function dayOf(v) { if (!v) return ''; if (isDate(v)) return v; var d = new Date(v); return isNaN(d.getTime()) ? '' : isoOf(d); }
  function addDays(s, n) { var d = parseISO(s) || now(); d.setDate(d.getDate() + n); return isoOf(d); }
  function daysBetween(a, b) { var x = parseISO(a), y = parseISO(b); return x && y ? Math.round((y - x) / 86400000) : 0; }
  function normTime(v) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(v == null ? '' : v).trim()); return m && +m[1] < 24 && +m[2] < 60 ? pad(+m[1]) + ':' + m[2] : ''; }
  function stamp(v) { if (typeof v !== 'string') return ''; var t = new Date(v).getTime(); return isNaN(t) ? '' : new Date(t).toISOString(); }
  function nowIso() { return now().toISOString(); }
  function touch(o) { o.updatedAt = nowIso(); return o; }
  function fmtMD(s) { var d = parseISO(dayOf(s)); return d ? (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')' : ''; }
  function fmtShort(s) { var d = parseISO(dayOf(s)); return d ? (d.getMonth() + 1) + '/' + d.getDate() : ''; }
  function fmtShortW(s) { var d = parseISO(dayOf(s)); return d ? (d.getMonth() + 1) + '/' + d.getDate() + '(' + WD[d.getDay()] + ')' : ''; }
  function relDay(s) {
    var n = daysBetween(todayISO(), dayOf(s));
    if (n === 0) return '오늘'; if (n === 1) return '내일'; if (n === -1) return '어제';
    return n > 1 ? n + '일 뒤' : (-n) + '일 전';
  }
  function dday(s) { var n = daysBetween(todayISO(), s); return n === 0 ? '오늘' : n > 0 ? 'D-' + n : 'D+' + (-n); }
  /* 금액: "1,200,000원" · 숫자 · 빈칸. 음수·이상한 값은 0 */
  function amount(v) {
    var n = typeof v === 'number' ? v : Number(String(v == null ? '' : v).replace(/[,\s원₩]/g, '') || 0);
    if (!isFinite(n) || n <= 0) return 0;
    return Math.min(Math.round(n), 1e12);
  }
  function comma(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function won(n) { return comma(n) + '원'; }
  function phoneDigits(p) { return String(p || '').replace(/[^\d+]/g, ''); }
  /* 밖으로 나가는 글에서 전화번호 모양을 지움 */
  function scrub(s) {
    return String(s == null ? '' : s).replace(/(?:\+82[-.\s]?|\(?0)\d{1,2}\)?[-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)/g, function (m, at, all) {
      /* 더 긴 숫자(100000000000)의 한가운데는 번호가 아님 */
      return /\d/.test(all.charAt(at - 1)) ? m : '(번호 뺌)';
    });
  }
  function fill(tpl, vars) { return String(tpl || '').replace(/\{([^{}\s]{1,8})\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : m; }).replace(/[ \t]{2,}/g, ' ').trim(); }
  /* 짧은 지문(53비트). 보안용이 아니라 "같은 글자인가"를 볼 때만 */
  function hash(s) {
    var a = 0xdeadbeef, b = 0x41c6ce57;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  function labelIn(list, k) { for (var i = 0; i < list.length; i++) if (list[i].k === k) return list[i].label; return ''; }
  function infoIn(list, k) { for (var i = 0; i < list.length; i++) if (list[i].k === k) return list[i]; return list[0]; }
  function roleLabel(k) { return labelIn(ROLES, k) || '봉사'; }

  /* ---------------------------------------------------------------- 회계연도
     시작 달이 7월 이후면(예: 12월) 그 달부터 다음 해 회계연도로 셉니다. */
  function fiscalYearOf(iso, startMonth) {
    var d = parseISO(iso) || now(), y = d.getFullYear(), m = d.getMonth() + 1, s = startMonth || 1;
    if (s === 1) return y;
    return s >= 7 ? (m >= s ? y + 1 : y) : (m >= s ? y : y - 1);
  }

  /* --------------------------------------------------------------- 스키마 */
  function emptyDB() {
    return {
      app: 'edu-ops', version: 1,
      settings: {
        church: '', pastor: '', mode: 'all', dept: '', depts: DEPTS.map(function (d) { return { k: d.k, label: d.label, hidden: false }; }),
        fiscalYear: fiscalYearOf(todayISO(), 1), fyStart: 1, templates: { ask: SMS.ask, remind: SMS.remind },
        theme: 'auto', fontScale: 1, seasonMode: 'creation', lock: { enabled: false, hash: '', salt: '', after: 5 }, lastBackupAt: '', onboarded: false
      },
      events: [], budgets: [], plans: [], volunteers: [], tombs: [], sync: {}, updatedAt: ''
    };
  }
  function normTask(r) {
    if (!isObj(r)) return null;
    var text = str(r.text, 200).trim(); if (!text) return null;
    var lead = typeof r.lead === 'number' && isFinite(r.lead) && Math.abs(r.lead) <= 400 ? Math.round(r.lead) : null;
    return { id: cleanId(r.id) || uid('t'), text: text, due: isDate(r.due) ? r.due : '', lead: isDate(r.due) ? lead : null, done: r.done === true, doneAt: r.done === true ? dayOf(str(r.doneAt)) : '' };
  }
  function normSlot(r, days) {
    if (!isObj(r)) return null;
    var vol = cleanId(r.volId);
    return {
      id: cleanId(r.id) || uid('s'), role: oneOf(r.role, ROLES, 'teacher'), note: str(r.note, 80).trim(), volId: vol, who: vol ? str(r.who, 40).trim() : '',
      days: arr(r.days, MAX_DAYS).filter(function (d, i, a) { return days.indexOf(d) >= 0 && a.indexOf(d) === i; }).sort(),
      state: vol ? oneOf(r.state, CONFIRMS, 'ask') : 'ask', sentAt: vol ? stamp(r.sentAt) : '',
      declined: arr(r.declined, 30).map(cleanId).filter(Boolean)
    };
  }
  function uniq(list) { var seen = Object.create(null); return list.filter(function (x) { if (!x || seen[x.id]) return false; seen[x.id] = true; return true; }); }
  function normEvent(r) {
    if (!isObj(r) || !isDate(r.start)) return null;
    var end = isDate(r.end) && r.end >= r.start ? r.end : r.start;
    if (daysBetween(r.start, end) >= MAX_DAYS) end = addDays(r.start, MAX_DAYS - 1);
    var e = {
      id: cleanId(r.id) || uid('ev'), title: str(r.title, 120).trim(), dept: cleanId(r.dept) || 'edu', start: r.start, end: end, time: normTime(r.time), endTime: normTime(r.endTime),
      place: str(r.place, 120).trim(), leader: str(r.leader, 60).trim(), status: oneOf(r.status, STATUSES, 'planning'), desc: str(r.desc, 2000), memo: str(r.memo, 4000), bulletin: str(r.bulletin, 200),
      tpl: cleanId(r.tpl), tasks: [], slots: [], createdAt: stamp(r.createdAt), updatedAt: stamp(r.updatedAt)
    };
    var days = eventDays(e);
    e.tasks = uniq(arr(r.tasks, 300).map(normTask));
    e.slots = uniq(arr(r.slots, 300).map(function (s) { return normSlot(s, days); }));
    return e;
  }
  function normYear(v, dflt) { v = Number(v); return v >= 2000 && v <= 2100 ? Math.round(v) : dflt; }
  function normBudget(r, year) {
    if (!isObj(r)) return null;
    var title = str(r.title, 120).trim(); if (!title) return null;
    return {
      id: cleanId(r.id) || uid('b'), year: normYear(r.year, year || fiscalYearOf(todayISO(), 1)), dept: cleanId(r.dept) || 'edu', category: str(r.category, 40).trim() || '기타', title: title, eventId: cleanId(r.eventId),
      planned: amount(r.planned), requested: amount(r.requested), spent: amount(r.spent), status: oneOf(r.status, BSTATUSES, 'planned'), receipt: r.receipt === true, date: isDate(r.date) ? r.date : '', memo: str(r.memo, 1000),
      photos: uniq(arr(r.photos, 40).map(function (p) { return isObj(p) && cleanId(p.id) ? { id: p.id, at: stamp(p.at) } : null; })), remotePhoto: r.remotePhoto === true,
      createdAt: stamp(r.createdAt), updatedAt: stamp(r.updatedAt)
    };
  }
  /* 새해 예산안에서 고친 줄만 저장. sourceId 없으면 새해에만 있는 줄 */
  function normPlan(r) {
    if (!isObj(r)) return null;
    var src = cleanId(r.sourceId), title = str(r.title, 120).trim(); if (!src && !title) return null;
    return { id: cleanId(r.id) || uid('np'), year: normYear(r.year, 0), sourceId: src, dept: cleanId(r.dept) || 'edu', category: str(r.category, 40).trim() || '기타', title: title, amount: amount(r.amount), memo: str(r.memo, 500), updatedAt: stamp(r.updatedAt) };
  }
  function normVolunteer(r) {
    if (!isObj(r)) return null;
    var name = str(r.name, 40).trim(); if (!name) return null;
    return {
      id: cleanId(r.id) || uid('v'), name: name, dept: cleanId(r.dept) || 'edu', roles: ROLES.filter(function (x) { return arr(r.roles).indexOf(x.k) >= 0; }).map(function (x) { return x.k; }), phone: str(r.phone, 30).trim(),
      off: arr(r.off, 400).filter(isDate).filter(function (d, i, a) { return a.indexOf(d) === i; }).sort(), active: r.active !== false, memo: str(r.memo, 1000), createdAt: stamp(r.createdAt), updatedAt: stamp(r.updatedAt)
    };
  }
  var KINDS = ['event', 'budget', 'volunteer', 'plan'];
  function normTomb(r) { return isObj(r) && KINDS.indexOf(r.kind) >= 0 && cleanId(r.id) && stamp(r.at) ? { kind: r.kind, id: r.id, dept: cleanId(r.dept) || 'edu', title: str(r.title, 120), at: stamp(r.at) } : null; }
  function normDepts(list) {
    var out = [], seen = Object.create(null);
    arr(list, 60).forEach(function (d) { if (!isObj(d)) return; var k = cleanId(d.k), l = str(d.label, 20).trim(); if (!k || seen[k]) return; seen[k] = true; out.push({ k: k, label: l || labelIn(DEPTS, k) || '이름 없는 부서', hidden: d.hidden === true }); });
    DEPTS.forEach(function (d) { if (!seen[d.k]) out.push({ k: d.k, label: d.label, hidden: false }); });
    return out;
  }
  function normalize(raw) {
    var db = emptyDB(); if (!isObj(raw)) return db;
    var s = isObj(raw.settings) ? raw.settings : {}, t = db.settings;
    t.church = str(s.church, 60).trim(); t.pastor = str(s.pastor, 60).trim(); t.depts = normDepts(s.depts);
    var ok = Object.create(null); t.depts.forEach(function (d) { ok[d.k] = true; });
    t.dept = ok[s.dept] ? s.dept : ''; t.mode = s.mode === 'dept' && t.dept ? 'dept' : 'all';
    t.fyStart = [1, 3, 12].indexOf(Number(s.fyStart)) >= 0 ? Number(s.fyStart) : 1;
    t.fiscalYear = normYear(s.fiscalYear, fiscalYearOf(todayISO(), t.fyStart));
    var tp = isObj(s.templates) ? s.templates : {};
    t.templates = { ask: str(tp.ask, 1000) || SMS.ask, remind: str(tp.remind, 1000) || SMS.remind };
    t.theme = ['auto', 'dark', 'device'].indexOf(s.theme) >= 0 ? s.theme : 'auto';
    t.fontScale = [1, 1.12, 1.25, 1.4].indexOf(Number(s.fontScale)) >= 0 ? Number(s.fontScale) : 1;
    t.seasonMode = ['creation', 'general', 'fixed'].indexOf(s.seasonMode) >= 0 ? s.seasonMode : 'creation';
    var l = isObj(s.lock) ? s.lock : {};
    t.lock = { enabled: l.enabled === true && !!l.hash && !!l.salt, hash: str(l.hash), salt: str(l.salt), after: [1, 5, 15, 60].indexOf(Number(l.after)) >= 0 ? Number(l.after) : 5 };
    t.lastBackupAt = stamp(s.lastBackupAt); t.onboarded = s.onboarded === true;
    var fix = function (x) { if (x && !ok[x.dept]) x.dept = 'edu'; return x; };
    db.events = uniq(arr(raw.events, 20000).map(normEvent).map(fix));
    db.budgets = uniq(arr(raw.budgets, 20000).map(function (b) { return normBudget(b, t.fiscalYear); }).map(fix));
    db.plans = uniq(arr(raw.plans, 20000).map(normPlan).map(fix)).filter(function (p) { return p.year; });
    db.volunteers = uniq(arr(raw.volunteers, 20000).map(normVolunteer).map(fix));
    db.tombs = arr(raw.tombs, 5000).map(normTomb).filter(Boolean);
    if (isObj(raw.sync)) Object.keys(raw.sync).slice(0, 100).forEach(function (k) { if (ok[k] && stamp(raw.sync[k])) db.sync[k] = stamp(raw.sync[k]); });
    db.updatedAt = stamp(raw.updatedAt);
    return db;
  }

  /* ---------------------------------------------------------------- 부서 */
  function deptLabel(db, k) { return labelIn(db.settings.depts, k) || '다른 부서'; }
  function shownDepts(db) { return db.settings.depts.filter(function (d) { return !d.hidden; }); }
  function deptInUse(db, k) { return db.settings.dept === k || ['events', 'budgets', 'volunteers', 'plans'].some(function (L) { return db[L].some(function (x) { return x.dept === k; }); }); }
  /* 새 부서의 열쇠는 이름에서 만듦 → 두 기기에서 같은 이름으로 더해도 같은 부서 */
  function addDept(db, label) {
    label = str(label, 20).trim(); if (!label) return null;
    var same = db.settings.depts.filter(function (d) { return d.label === label; })[0];
    if (same) { same.hidden = false; return same; }
    var d = { k: 'd_' + hash(label), label: label, hidden: false };
    if (labelIn(db.settings.depts, d.k)) d.k = uid('d');
    db.settings.depts.push(d); return d;
  }
  /* 화면에 보일 범위: 한 부서 담당이면 자기 부서만 */
  function scope(db, dept) {
    var k = db.settings.mode === 'dept' ? db.settings.dept : (dept && dept !== 'all' ? dept : '');
    var f = function (x) { return !k || x.dept === k; };
    return { dept: k, events: db.events.filter(f), budgets: db.budgets.filter(f), volunteers: db.volunteers.filter(f), plans: db.plans.filter(f) };
  }
  function defaultDept(db) { return db.settings.mode === 'dept' ? db.settings.dept : 'edu'; }

  /* ---------------------------------------------------------------- 행사 */
  function eventDays(ev) { var out = [], n = daysBetween(ev.start, ev.end); for (var i = 0; i <= Math.min(n, MAX_DAYS - 1); i++) out.push(addDays(ev.start, i)); return out; }
  function isMulti(ev) { return ev.end > ev.start; }
  function nights(ev) { var n = daysBetween(ev.start, ev.end); return n ? n + '박 ' + (n + 1) + '일' : ''; }
  function whenText(ev) { return isMulti(ev) ? fmtMD(ev.start) + ' ~ ' + fmtMD(ev.end) : fmtMD(ev.start); }
  function timeText(ev) { return ev.time ? ev.time + (ev.endTime ? '~' + ev.endTime : '') : ''; }
  function eventTitle(ev) { return ev.title || '(이름 없는 행사)'; }
  function byStart(a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : (a.time || '99') < (b.time || '99') ? -1 : (a.time || '99') > (b.time || '99') ? 1 : a.title.localeCompare(b.title, 'ko'); }
  function upcoming(events, days) { var t = todayISO(), to = days == null ? '9999' : addDays(t, days); return events.filter(function (e) { return e.status !== 'done' && e.end >= t && e.start <= to; }).sort(byStart); }
  function progress(ev) { var d = ev.tasks.filter(function (t) { return t.done; }).length; return { done: d, total: ev.tasks.length, pct: ev.tasks.length ? Math.round(d / ev.tasks.length * 100) : 0 }; }

  /* lead: 시작 며칠 전(0 = 행사 날, 음수 = 끝나고 며칠 뒤) */
  function dueOf(ev, lead) { return lead >= 0 ? addDays(ev.start, -lead) : addDays(ev.end, -lead); }
  function leadLabel(n) {
    if (n == null) return ''; if (n === 0) return '행사 날';
    var a = Math.abs(n), t = a % 7 === 0 ? a / 7 + '주' : a + '일';
    return n > 0 ? t + ' 전' : '끝나고 ' + t + ' 뒤';
  }
  /* 날짜를 옮기면 끝나지 않은 일의 기한과 맡은 날도 따라 옮김 */
  function moveEvent(ev, start, end) {
    if (!isDate(start)) return 0;
    var delta = daysBetween(ev.start, start);
    if (!isDate(end) || end < start) end = addDays(start, daysBetween(ev.start, ev.end));
    if (daysBetween(start, end) >= MAX_DAYS) end = addDays(start, MAX_DAYS - 1);
    var moved = 0; ev.start = start; ev.end = end;
    ev.tasks.forEach(function (t) {
      if (t.done || !t.due) return;
      var d = t.lead != null ? dueOf(ev, t.lead) : addDays(t.due, delta);
      if (d !== t.due) { t.due = d; moved++; }
    });
    var days = eventDays(ev);
    ev.slots.forEach(function (s) { s.days = s.days.map(function (d) { return addDays(d, delta); }).filter(function (d) { return days.indexOf(d) >= 0; }); if (s.days.length === days.length) s.days = []; });
    touch(ev); return moved;
  }
  /* 끝난 행사는 "끝나고 할 일"만 남김 */
  function openTasks(events, untilDays) {
    var t = todayISO(), to = addDays(t, untilDays == null ? 6 : untilDays), out = [];
    events.forEach(function (ev) {
      ev.tasks.forEach(function (k) {
        if (k.done || !k.due || k.due > to || (ev.status === 'done' && k.due <= ev.end)) return;
        out.push({ ev: ev, task: k, days: daysBetween(t, k.due) });
      });
    });
    return out.sort(function (a, b) { return a.task.due < b.task.due ? -1 : a.task.due > b.task.due ? 1 : byStart(a.ev, b.ev); });
  }
  function sortedTasks(ev) { return ev.tasks.slice().sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || ((a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : 0); }); }

  /* ------------------------------------------------------------ 봉사자·겹침 */
  function slotDays(ev, slot) { return slot.days.length ? slot.days : eventDays(ev); }
  /* 봉사자마다 맡은 자리 (어려움이라고 한 자리는 뺌) */
  function bookings(db) {
    var m = Object.create(null);
    db.events.forEach(function (ev) { ev.slots.forEach(function (s) { if (!s.volId || s.state === 'no') return; (m[s.volId] = m[s.volId] || []).push({ ev: ev, slot: s, days: slotDays(ev, s) }); }); });
    return m;
  }
  function clash(db, volId, days, exceptSlot, idx) {
    var v = byId(db.volunteers, volId), out = { off: [], doubles: [] };
    if (v) out.off = days.filter(function (d) { return v.off.indexOf(d) >= 0; });
    ((idx || bookings(db))[volId] || []).forEach(function (b) {
      if (exceptSlot && b.slot === exceptSlot) return;
      var same = b.days.filter(function (d) { return days.indexOf(d) >= 0; });
      if (same.length) out.doubles.push({ ev: b.ev, slot: b.slot, days: same });
    });
    return out;
  }
  function slotWho(db, s) { if (!s.volId) return ''; var v = byId(db.volunteers, s.volId); return v ? v.name : s.who; }
  function slotIssues(db, ev, s, idx) {
    var r = { open: false, declined: false, off: [], doubles: [], text: [] };
    if (!s.volId) { r.open = true; return r; }
    if (!slotWho(db, s)) { r.open = true; r.text.push('명단에서 빠진 분입니다. 다시 정해 주세요'); return r; }
    if (s.state === 'no') { r.declined = true; r.open = true; r.text.push('어렵다고 하셨습니다. 다른 분을 정해 주세요'); return r; }
    var c = clash(db, s.volId, slotDays(ev, s), s, idx); r.off = c.off; r.doubles = c.doubles;
    if (c.off.length) r.text.push('못 오는 날: ' + c.off.map(fmtShortW).join(', '));
    c.doubles.forEach(function (d) { r.text.push((d.ev === ev ? '이 행사에서 ' + roleLabel(d.slot.role) + '도 맡음' : '같은 날 ' + eventTitle(d.ev) + ' ' + roleLabel(d.slot.role) + (d.ev.time ? ' ' + d.ev.time : '')) + ' (' + d.days.map(fmtShortW).join(', ') + ')'); });
    return r;
  }
  function eventPeople(db, ev, idx) {
    var o = { need: ev.slots.length, open: 0, clash: 0, waiting: 0, ok: 0 }; idx = idx || bookings(db);
    ev.slots.forEach(function (s) { var r = slotIssues(db, ev, s, idx); if (r.open) o.open++; else { if (r.off.length || r.doubles.length) o.clash++; if (s.state === 'yes') o.ok++; else o.waiting++; } });
    return o;
  }
  function assign(ev, slot, volId) {
    if (slot.volId && slot.state === 'no' && slot.volId !== volId && slot.declined.indexOf(slot.volId) < 0) slot.declined.push(slot.volId);
    slot.volId = volId || ''; slot.who = ''; slot.state = 'ask'; slot.sentAt = ''; touch(ev);
  }
  /* 고르게 맡기: 역할이 맞고, 그날들에 비어 있는 분 중 한 해 동안 적게 맡은 순 → 오래 쉰 순 → 이름순 */
  function workload(idx, volId, at, except) {
    var from = addDays(at, -365), days = 0, last = '';
    (idx[volId] || []).forEach(function (b) { if (b.slot === except || b.ev.end < from) return; days++; if (b.ev.start > last) last = b.ev.start; });
    return { count: days, last: last };
  }
  function candidates(db, ev, slot) {
    var idx = bookings(db), days = slotDays(ev, slot);
    return db.volunteers.filter(function (v) { return v.active; }).map(function (v) {
      var c = clash(db, v.id, days, slot, idx), w = workload(idx, v.id, ev.start, slot), fits = v.roles.indexOf(slot.role) >= 0, no = slot.declined.indexOf(v.id) >= 0;
      return { v: v, fits: fits, off: c.off, doubles: c.doubles, declined: no, count: w.count, last: w.last, ok: fits && !c.off.length && !c.doubles.length && !no };
    }).sort(function (a, b) { return (b.ok ? 1 : 0) - (a.ok ? 1 : 0) || a.count - b.count || (a.last < b.last ? -1 : a.last > b.last ? 1 : 0) || a.v.name.localeCompare(b.v.name, 'ko') || (a.v.id < b.v.id ? -1 : 1); });
  }
  function recommend(db, ev, slot, n) { return candidates(db, ev, slot).filter(function (c) { return c.ok && c.v.id !== slot.volId; }).slice(0, n || 3); }
  /* 문자 보낼 분: 한 행사에서 한 분에게 한 통 */
  function textTargets(db, ev) {
    var out = [];
    ev.slots.forEach(function (s) {
      if (!s.volId || s.state === 'no') return;
      var v = byId(db.volunteers, s.volId); if (!v) return;
      var t = out.filter(function (x) { return x.v === v; })[0]; if (!t) out.push(t = { v: v, slots: [] });
      t.slots.push(s);
    });
    return out;
  }
  function smsVars(db, ev, t) {
    var days = []; t.slots.forEach(function (s) { slotDays(ev, s).forEach(function (d) { if (days.indexOf(d) < 0) days.push(d); }); }); days.sort();
    var roles = t.slots.map(function (s) { return roleLabel(s.role); }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var all = days.length === eventDays(ev).length;
    return { '이름': t.v.name, '교회': db.settings.church, '담당': db.settings.pastor || '교육부서 담당', '행사': eventTitle(ev), '역할': roles.join('·'),
      '날짜': all ? whenText(ev) : days.map(fmtMD).join(', '), '시간': timeText(ev) || '추후 안내', '장소': ev.place || '추후 안내' };
  }

  /* ---------------------------------------------------------------- 예산 */
  function useState(planned, spent) {
    var rate = planned > 0 ? Math.round(spent / planned * 100) : 0;
    var lv = spent > planned ? 'over' : planned > 0 && spent / planned >= 0.85 ? 'warn' : 'ok';
    return { rate: rate, level: lv, left: planned - spent, label: lv === 'over' ? (planned ? '초과 ' + rate + '%' : '편성 없이 씀') : lv === 'warn' ? '주의 ' + rate + '%' : rate + '%' };
  }
  function hasReceipt(b) { return b.receipt || b.photos.length > 0 || b.remotePhoto; }
  function receiptMissing(b) { return b.spent > 0 && !hasReceipt(b); }
  function unsettled(b) { return b.status === 'requested' || b.status === 'approved'; }
  function sum(list) {
    var o = { count: list.length, planned: 0, requested: 0, spent: 0, over: 0, warn: 0, missing: 0, unsettled: 0 };
    list.forEach(function (b) { o.planned += b.planned; o.requested += b.requested; o.spent += b.spent; var u = useState(b.planned, b.spent); if (u.level === 'over') o.over++; if (u.level === 'warn') o.warn++; if (receiptMissing(b)) o.missing++; if (unsettled(b)) o.unsettled++; });
    var t = useState(o.planned, o.spent); o.rate = t.rate; o.level = t.level; o.left = t.left; o.label = t.label; return o;
  }
  function byDept(db, list) { return db.settings.depts.map(function (d) { return { k: d.k, label: d.label, s: sum(list.filter(function (b) { return b.dept === d.k; })) }; }).filter(function (x) { return x.s.count; }); }
  function ofYear(list, y) { return list.filter(function (b) { return b.year === y; }); }
  function years(db) {
    var y = db.settings.fiscalYear, c = fiscalYearOf(todayISO(), db.settings.fyStart), set = [y, c];
    db.budgets.forEach(function (b) { if (set.indexOf(b.year) < 0) set.push(b.year); });
    return set.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return b - a; });
  }
  /* 상태를 옮길 때 빈 금액을 앞 단계 금액으로 이어 줌 */
  function setBudgetStatus(b, st, o) {
    o = o || {}; b.status = oneOf(st, BSTATUSES, b.status);
    if (o.requested != null) b.requested = amount(o.requested);
    if (o.spent != null) b.spent = amount(o.spent);
    if (o.date != null) b.date = isDate(o.date) ? o.date : '';
    if (o.receipt != null) b.receipt = !!o.receipt;
    return touch(b);
  }

  /* ------------------------------------------------------------ 새해 예산안 */
  function baseId(id) { return id.replace(/^fy\d{4}_/, ''); }
  function planIdOf(b) { return 'np_' + b.id; }
  function pctOf(prev, next) { return prev > 0 ? Math.round((next - prev) / prev * 1000) / 10 : next > 0 ? 100 : 0; }
  /* 올해 줄마다 새해 줄 하나(고친 적 없으면 전년 그대로) + 새해에만 있는 줄 */
  function nextRows(db, y, dept) {
    var sc = scope(db, dept), rows = ofYear(sc.budgets, y).map(function (b) {
      var p = db.plans.filter(function (x) { return x.sourceId === b.id && x.year === y + 1; })[0], a = p ? p.amount : b.planned;
      return { id: planIdOf(b), src: b, plan: p || null, dept: b.dept, category: b.category, title: b.title, prev: b.planned, spent: b.spent, amount: a, diff: a - b.planned, pct: pctOf(b.planned, a), memo: p ? p.memo : '' };
    });
    sc.plans.forEach(function (p) { if (!p.sourceId && p.year === y + 1) rows.push({ id: p.id, src: null, plan: p, dept: p.dept, category: p.category, title: p.title, prev: 0, spent: 0, amount: p.amount, diff: p.amount, pct: pctOf(0, p.amount), memo: p.memo }); });
    var order = db.settings.depts.map(function (d) { return d.k; });
    return rows.sort(function (a, b) { return order.indexOf(a.dept) - order.indexOf(b.dept) || (a.src ? 0 : 1) - (b.src ? 0 : 1); });
  }
  function nextSum(rows) { var p = 0, n = 0; rows.forEach(function (r) { p += r.prev; n += r.amount; }); return { prev: p, next: n, diff: n - p, pct: pctOf(p, n), count: rows.length }; }
  function setNext(db, y, id, value) {
    var row = nextRows(db, y).filter(function (r) { return r.id === id; })[0]; if (!row) return null;
    var p = row.plan;
    if (!p) { p = { id: row.id, year: y + 1, sourceId: row.src.id, dept: row.dept, category: row.category, title: row.title, amount: 0, memo: '', updatedAt: '' }; db.plans.push(p); }
    p.amount = amount(value); return touch(p);
  }
  function stepNext(db, y, id, step) {
    var row = nextRows(db, y).filter(function (r) { return r.id === id; })[0]; if (!row || !row.prev) return null;
    return setNext(db, y, id, Math.max(0, Math.round(row.prev * (1 + (row.pct + step) / 100))));
  }
  function bulkNext(db, y, pct, dept) {
    pct = Number(pct); if (!isFinite(pct) || pct < -100 || pct > 1000) return 0;
    var n = 0; nextRows(db, y, dept).forEach(function (r) { if (r.src) { setNext(db, y, r.id, Math.round(r.prev * (1 + pct / 100))); n++; } }); return n;
  }
  function resetNext(db, y, dept) { var n = 0; nextRows(db, y, dept).forEach(function (r) { if (r.src && r.plan && r.plan.amount !== r.prev) { setNext(db, y, r.id, r.prev); n++; } }); return n; }
  /* 새 회계연도 시작: 새해 예산안을 편성액으로 옮김. 이미 옮긴 줄은 다시 만들지 않음 */
  function startYear(db, y) {
    var added = 0, skipped = 0;
    nextRows(db, y).forEach(function (r) {
      var id = 'fy' + (y + 1) + '_' + baseId(r.src ? r.src.id : r.id);
      if (!r.amount || byId(db.budgets, id)) { skipped++; return; }
      db.budgets.push(touch(normBudget({ id: id, year: y + 1, dept: r.dept, category: r.category, title: r.title, planned: r.amount, memo: r.memo, createdAt: nowIso() }))); added++;
    });
    db.settings.fiscalYear = y + 1;
    return { added: added, skipped: skipped };
  }

  /* ---------------------------------------------------------------- 지우기 (흔적을 남겨 부서 파일과 맞춤) */
  function tomb(db, kind, x, dept) {
    db.tombs = db.tombs.filter(function (t) { return !(t.kind === kind && t.id === x.id && t.dept === (dept || x.dept)); });
    db.tombs.push({ kind: kind, id: x.id, dept: dept || x.dept, title: str(x.title || x.name, 120), at: nowIso() });
    if (db.tombs.length > 1000) db.tombs = db.tombs.slice(-1000);
  }
  var LISTS = { event: 'events', budget: 'budgets', volunteer: 'volunteers', plan: 'plans' };
  function remove(db, kind, id) {
    var L = LISTS[kind], x = byId(db[L], id); if (!x) return null;
    db[L] = db[L].filter(function (o) { return o.id !== id; }); tomb(db, kind, x);
    if (kind === 'event') db.budgets.forEach(function (b) { if (b.eventId === id) { b.eventId = ''; touch(b); } });
    if (kind === 'volunteer') db.events.forEach(function (e) { var hit = false; e.slots.forEach(function (s) { if (s.volId === id) { s.volId = ''; s.who = ''; s.state = 'ask'; s.sentAt = ''; hit = true; } }); if (hit) touch(e); });
    if (kind === 'budget') db.plans.filter(function (p) { return p.sourceId === id; }).forEach(function (p) { db.plans = db.plans.filter(function (o) { return o !== p; }); tomb(db, 'plan', p); });
    return x;
  }
  /* 부서를 바꾸면 옛 부서에는 "지워짐"으로 알림 */
  function setDept(db, kind, x, dept) { if (!dept || x.dept === dept) return; tomb(db, kind, x, x.dept); x.dept = dept; touch(x); if (kind === 'budget') db.plans.forEach(function (p) { if (p.sourceId === x.id) setDept(db, 'plan', p, dept); }); }

  /* ---------------------------------------------------------------- 오늘 챙길 것 */
  function today(db) {
    var sc = scope(db), t = todayISO(), idx = bookings(db), up = upcoming(sc.events), tasks = openTasks(sc.events, 6);
    return {
      tasks: tasks, late: tasks.filter(function (x) { return x.days < 0; }).length,
      people: up.filter(function (e) { return e.start <= addDays(t, 60); }).map(function (e) { return { ev: e, p: eventPeople(db, e, idx) }; }).filter(function (x) { return x.p.open || x.p.clash; }),
      receipts: sc.budgets.filter(receiptMissing).sort(function (a, b) { return a.date < b.date ? -1 : 1; }),
      finish: sc.events.filter(function (e) { return e.status !== 'done' && e.end < t; }).sort(byStart),
      next: up.slice(0, 4), upcoming: up
    };
  }
  function hasData(db) { return !!(db.events.length || db.budgets.length || db.volunteers.length || db.plans.length); }

  Object.assign(ED, {
    DEPTS: DEPTS, STATUSES: STATUSES, BSTATUSES: BSTATUSES, ROLES: ROLES, CONFIRMS: CONFIRMS, CATEGORIES: CATEGORIES, SMS: SMS, SMS_LABELS: SMS_LABELS, WD: WD, KINDS: KINDS, LISTS: LISTS,
    now: now, setNow: setNow, nowIso: nowIso, esc: esc, uid: uid, pad: pad, str: str, isObj: isObj, arr: arr, cleanId: cleanId, byId: byId, isoOf: isoOf, todayISO: todayISO, parseISO: parseISO, isDate: isDate, dayOf: dayOf, addDays: addDays,
    daysBetween: daysBetween, normTime: normTime, stamp: stamp, touch: touch, fmtMD: fmtMD, fmtShort: fmtShort, fmtShortW: fmtShortW, relDay: relDay, dday: dday, amount: amount, comma: comma, won: won, phoneDigits: phoneDigits, scrub: scrub, fill: fill, hash: hash,
    labelIn: labelIn, infoIn: infoIn, roleLabel: roleLabel, fiscalYearOf: fiscalYearOf, emptyDB: emptyDB, normalize: normalize, normEvent: normEvent, normBudget: normBudget, normPlan: normPlan, normVolunteer: normVolunteer, normTomb: normTomb,
    deptLabel: deptLabel, shownDepts: shownDepts, deptInUse: deptInUse, addDept: addDept, scope: scope, defaultDept: defaultDept,
    eventDays: eventDays, isMulti: isMulti, nights: nights, whenText: whenText, timeText: timeText, eventTitle: eventTitle, byStart: byStart, upcoming: upcoming, progress: progress, dueOf: dueOf, leadLabel: leadLabel, moveEvent: moveEvent, openTasks: openTasks, sortedTasks: sortedTasks,
    slotDays: slotDays, bookings: bookings, clash: clash, slotWho: slotWho, slotIssues: slotIssues, eventPeople: eventPeople, assign: assign, workload: workload, candidates: candidates, recommend: recommend, textTargets: textTargets, smsVars: smsVars,
    useState: useState, hasReceipt: hasReceipt, receiptMissing: receiptMissing, unsettled: unsettled, sum: sum, byDept: byDept, ofYear: ofYear, years: years, setBudgetStatus: setBudgetStatus,
    pctOf: pctOf, nextRows: nextRows, nextSum: nextSum, setNext: setNext, stepNext: stepNext, bulkNext: bulkNext, resetNext: resetNext, startYear: startYear,
    tomb: tomb, remove: remove, setDept: setDept, today: today, hasData: hasData
  });
})(typeof window !== 'undefined' ? window : globalThis);

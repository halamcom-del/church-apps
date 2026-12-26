/* =========================================================================
   목장 수첩 2.3 — core (순수 로직: DOM 없음, Node 테스트 가능)
   스키마 v2 · v1 마이그레이션 · 통계 · 돌봄 목록 · 템플릿
   ========================================================================= */
(function (root) {
  'use strict';
  var MJ = root.MJ = root.MJ || {};

  /* ------------------------------------------------------------ constants */
  var ATT = {
    P: { label: '출석', short: '출', cls: 'ok' },
    L: { label: '지각', short: '지', cls: 'due' },
    A: { label: '결석', short: '결', cls: 'urgent' },
    S: { label: '병결', short: '병', cls: 'rest' },
    T: { label: '여행', short: '여', cls: 'new' }
  };
  var ATT_KEYS = ['P', 'L', 'A', 'S', 'T'];
  var ROLES = ['목자', '목원', '새가족', '예비목원'];
  var MSTATUS = ['활동', '쉼', '이적'];
  var VISIT_TYPES = ['심방', '전화', '문자', '식사', '상담', '병원 방문', '새가족 만남', '생일 축하'];
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var NEWCOMER_STEPS = [
    { k: 'visit', label: '첫 방문' },
    { k: 'call', label: '환영 연락' },
    { k: 'second', label: '두 번째 참석' },
    { k: 'class', label: '새가족 교육' },
    { k: 'settled', label: '목장 정착' }
  ];
  var CADENCES = [{ v: 7, label: '매주' }, { v: 14, label: '2주마다' }, { v: 28, label: '4주마다' }, { v: -1, label: '알림 끄기' }];
  var DEFAULT_TEMPLATES = {
    absent: '{이름}님, 안녕하세요. {목장} {목자}입니다. 요즘 얼굴을 못 봬서 안부 여쭙니다. 늘 기도로 함께하고 있어요. 편하실 때 연락 주세요.',
    birthday: '{이름}님, 생일 축하드립니다! 올 한 해도 주님의 은혜가 가득하시길 {목장} 식구들이 함께 기도합니다.',
    welcome: '{이름}님, 지난 모임에 와 주셔서 정말 반가웠어요. 다음 {요일}요일 {시간}에도 함께해요. 궁금한 것은 언제든 연락 주세요.',
    reminder: '[{목장}] 이번 주 {요일}요일 {시간}, {장소}에서 모입니다. 함께 나눌 말씀은 {본문}입니다. 기다릴게요!',
    settle: '{이름}님, {목장} {목자}입니다. 목장에 함께하신 지 시간이 꽤 흘렀네요. 요즘 지내시기는 어떠세요? 불편한 점이나 기도제목이 있으면 편하게 나눠 주세요.',
    anniversary: '{이름}님, {기념일} 축하드립니다! 주님이 함께하신 시간을 감사하며 {목장} 식구들이 함께 기도합니다.',
    memorial: '{이름}님, {목장} {목자}입니다. 곧 {기념일} 날이라 마음이 쓰여 안부 여쭙니다. 그리운 마음 위에 주님의 위로가 함께하시길 기도할게요. 이야기 나누고 싶으실 때 언제든 연락 주세요.'
  };
  var TEMPLATE_LABELS = { absent: '결석 안부', birthday: '생일 축하', welcome: '새가족 환영', reminder: '모임 안내', settle: '정착 안부', anniversary: '기념일 축하', memorial: '추모일 위로' };
  /* 2.3 특별한 날: 생일·결혼기념일·세례일은 목원 필드, 추모일·기타는 members[].days */
  var DAY_KINDS = [{ k: 'memorial', label: '추모일' }, { k: 'other', label: '기타' }];
  var UPCOMING_DAYS = 14;
  /* 2.3 VIP(태신자) 단계 */
  var VIP_STAGES = [
    { k: 'pray', label: '기도 중' },
    { k: 'meet', label: '만나는 중' },
    { k: 'invite', label: '목장 초대' },
    { k: 'worship', label: '예배 참석' },
    { k: 'joined', label: '등록' }
  ];
  var VIP_LOG_KINDS = [{ k: 'serve', label: '섬긴 일' }, { k: 'pray', label: '기도' }, { k: 'share', label: '모임 나눔' }];
  var VIP_STALE_DAYS = 21;
  var SETTLE_CHECKS = [30, 90];
  var AV_COLORS = ['#B9473A', '#94650A', '#3F7A4E', '#2F6FA0', '#5A4A9A', '#8A3F7A', '#2E7C7C', '#7A5A3A', '#5C6B2E', '#A0465E'];

  /* --------------------------------------------------------------- utils */
  var _now = null;
  function now() { return _now ? new Date(_now.getTime()) : new Date(); }
  function setNow(d) { _now = d ? new Date(d) : null; }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid(p) { return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return isoOf(now()); }
  function hhmm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function parseISO(s) {
    if (!s || typeof s !== 'string') return null;
    var p = s.split('-').map(Number);
    if (p.length < 3 || !p[0] || !p[1] || !p[2]) return null;
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function fmtDate(s) {
    var d = parseISO(s);
    if (!d) return '—';
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + ' (' + WD[d.getDay()] + ')';
  }
  function fmtMD(s) {
    var d = parseISO(s);
    if (!d) return '—';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일';
  }
  function fmtShort(s) { var d = parseISO(s); return d ? pad(d.getMonth() + 1) + '.' + pad(d.getDate()) : '—'; }
  function monthKey(s) { return (s || '').slice(0, 7); }
  function monthLabel(ym) { return (!ym || ym.length < 7) ? '—' : ym.slice(0, 4) + '년 ' + Number(ym.slice(5, 7)) + '월'; }
  function addDays(iso, n) { var d = parseISO(iso); if (!d) return iso; d.setDate(d.getDate() + n); return isoOf(d); }
  function daysBetween(a, b) { /* b - a (일) */
    var da = parseISO(a), db = parseISO(b);
    if (!da || !db) return null;
    return Math.round((db - da) / 86400000);
  }
  function daysAgo(iso) { return daysBetween(iso, todayISO()); }
  function monthDay(b) {
    if (!b) return null;
    var m = String(b).match(/(?:\d{4}\s*[-\/.]\s*)?(\d{1,2})\s*[-\/.]\s*(\d{1,2})/);
    if (!m) return null;
    var mm = Number(m[1]), dd = Number(m[2]);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    return { m: mm, d: dd };
  }
  function mdText(b) { var md = monthDay(b); return md ? md.m + '월 ' + md.d + '일' : (b || ''); }
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  /* 그 해의 기념일 날짜. 2월 29일은 윤년이 아니면 2월 28일로 봄 */
  function mdInYear(md, y) {
    if (md.m === 2 && md.d === 29 && !isLeap(y)) return new Date(y, 1, 28);
    return new Date(y, md.m - 1, md.d);
  }
  /* 다음 기념일까지 남은 날 (오늘이면 0) */
  function daysUntilMD(b) {
    var md = monthDay(b);
    if (!md) return null;
    var t = parseISO(todayISO());
    var y = t.getFullYear();
    var next = mdInYear(md, y);
    if (next < t) next = mdInYear(md, y + 1);
    return Math.round((next - t) / 86400000);
  }
  function mdNorm(b) { var md = monthDay(b); return md ? pad(md.m) + '-' + pad(md.d) : ''; }
  function lastWeekdayISO(wd) { /* 오늘 포함 가장 최근 해당 요일 */
    var d = parseISO(todayISO());
    d.setDate(d.getDate() - ((d.getDay() - wd + 7) % 7));
    return isoOf(d);
  }
  function initials(name) { var s = String(name || '').trim(); return s ? s.charAt(0) : '?'; }
  function avatarColor(key) {
    var s = String(key || ''), h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return AV_COLORS[h % AV_COLORS.length];
  }
  function fill(tpl, vars) {
    return String(tpl || '').replace(/\{([^}]+)\}/g, function (m, k) { return vars[k] != null && vars[k] !== '' ? vars[k] : m; });
  }
  function telHref(p) { var n = String(p || '').replace(/[^\d+]/g, ''); return n ? 'tel:' + n : ''; }
  function smsHref(p, body) {
    var n = String(p || '').replace(/[^\d+]/g, '');
    if (!n) return '';
    return 'sms:' + n + (body ? '?body=' + encodeURIComponent(body) : '');
  }

  /* --------------------------------------------------------------- schema */
  function emptyDB() {
    return {
      app: 'mokjang-notebook', version: 2,
      createdAt: now().toISOString(), updatedAt: now().toISOString(),
      settings: {
        church: '', district: '', note: '',
        theme: 'auto', fontScale: 1, seasonMode: 'creation', cadenceDays: 14,
        lock: { enabled: false, hash: '', salt: '', after: 5 },
        lastBackupAt: '', onboarded: false,
        templates: Object.assign({}, DEFAULT_TEMPLATES)
      },
      groups: [], members: [], meetings: [], prayers: [], visits: [], vips: []
    };
  }

  function str(v) { return v == null ? '' : String(v); }
  function pick(v, list, dflt) { return list.indexOf(v) >= 0 ? v : dflt; }

  function normalize(raw) {
    var d = emptyDB();
    if (!raw || typeof raw !== 'object') return d;
    var s = raw.settings || {};
    d.createdAt = raw.createdAt || d.createdAt;
    d.updatedAt = raw.updatedAt || d.updatedAt;
    d.settings.church = str(s.church); d.settings.district = str(s.district); d.settings.note = str(s.note);
    d.settings.theme = s.theme === 'light' ? 'auto' : pick(s.theme, ['auto', 'dark', 'device'], 'auto');
    d.settings.fontScale = [1, 1.12, 1.25, 1.4].indexOf(Number(s.fontScale)) >= 0 ? Number(s.fontScale) : 1;
    d.settings.seasonMode = pick(s.seasonMode, ['creation', 'general', 'fixed'], 'creation');
    d.settings.cadenceDays = [7, 14, 28, -1].indexOf(Number(s.cadenceDays)) >= 0 ? Number(s.cadenceDays) : 14;
    var lk = s.lock || {};
    d.settings.lock = { enabled: !!(lk.enabled && lk.hash), hash: str(lk.hash), salt: str(lk.salt), after: [1, 5, 15, 60].indexOf(Number(lk.after)) >= 0 ? Number(lk.after) : 5 };
    d.settings.lastBackupAt = str(s.lastBackupAt);
    d.settings.onboarded = !!s.onboarded || (Array.isArray(raw.groups) && raw.groups.length > 0);
    d.settings.templates = Object.assign({}, DEFAULT_TEMPLATES, s.templates || {});

    var firstG = function () { return d.groups[0] ? d.groups[0].id : ''; };
    d.groups = (Array.isArray(raw.groups) ? raw.groups : []).filter(Boolean).map(function (g) {
      return { id: g.id || uid('g'), name: str(g.name) || '이름 없는 목장', weekday: pick(g.weekday, WD.concat(['']), ''),
        time: str(g.time), place: str(g.place), leader: str(g.leader), phone: str(g.phone), note: str(g.note) };
    });
    var gids = d.groups.map(function (g) { return g.id; });
    var fixG = function (id) { return gids.indexOf(id) >= 0 ? id : firstG(); };

    d.members = (Array.isArray(raw.members) ? raw.members : []).filter(Boolean).map(function (m) {
      var st = m.steps || {};
      return {
        id: m.id || uid('m'), groupId: fixG(m.groupId), name: str(m.name) || '이름 없음',
        role: pick(m.role, ROLES, '목원'), status: pick(m.status, MSTATUS, '활동'),
        phone: str(m.phone), birthday: str(m.birthday), wedding: str(m.wedding), baptism: str(m.baptism),
        joined: str(m.joined), family: str(m.family), note: str(m.note), privateNote: str(m.privateNote),
        cadence: [0, 7, 14, 28, -1].indexOf(Number(m.cadence)) >= 0 ? Number(m.cadence) : 0,
        photo: /^data:image\/(jpeg|png|webp);base64,/.test(str(m.photo)) && str(m.photo).length < 400000 ? str(m.photo) : '',
        noteSensitive: !!m.noteSensitive,
        days: (Array.isArray(m.days) ? m.days : []).filter(function (x) { return x && mdNorm(x.md); }).map(function (x) {
          return { id: x.id || uid('d'), kind: pick(x.kind, ['memorial', 'other'], 'other'), label: str(x.label), md: mdNorm(x.md) };
        }),
        steps: NEWCOMER_STEPS.reduce(function (o, x) { o[x.k] = str(st[x.k]); return o; }, {})
      };
    });

    var prayers = [];
    d.meetings = (Array.isArray(raw.meetings) ? raw.meetings : []).filter(Boolean).map(function (mt) {
      var att = {};
      if (mt.attend && typeof mt.attend === 'object') {
        Object.keys(mt.attend).forEach(function (k) { if (ATT[mt.attend[k]]) att[k] = mt.attend[k]; });
      }
      var id = mt.id || uid('mt');
      var gid = fixG(mt.groupId);
      var date = str(mt.date) || todayISO();
      /* v1: 모임 안의 기도제목 → v2 최상위 prayers */
      (Array.isArray(mt.prayers) ? mt.prayers : []).forEach(function (p) {
        if (!p) return;
        prayers.push(Object.assign({}, p, { groupId: gid, meetingId: id, date: p.date || date }));
      });
      return {
        id: id, groupId: gid, date: date,
        title: str(mt.title), passage: str(mt.passage), summary: str(mt.summary), notes: str(mt.notes), questions: str(mt.questions),
        notesSensitive: !!mt.notesSensitive,
        attend: att,
        visitors: (Array.isArray(mt.visitors) ? mt.visitors : []).map(function (v, i) {
          if (typeof v === 'string') return { id: 'vs' + i, name: v, note: '', memberId: '' };
          return { id: v.id || uid('vs'), name: str(v.name), note: str(v.note), memberId: str(v.memberId) };
        }),
        nextWeek: (Array.isArray(mt.nextWeek) ? mt.nextWeek : []).map(function (t) {
          if (typeof t === 'string') return { id: uid('t'), text: t, done: false };
          return { id: t.id || uid('t'), text: str(t.text), done: !!t.done };
        }),
        createdAt: mt.createdAt || now().toISOString()
      };
    });

    prayers = prayers.concat(Array.isArray(raw.prayers) ? raw.prayers : []);
    var seen = {};
    d.prayers = prayers.filter(function (p) { return p && (p.text || p.memberId); }).map(function (p) {
      return {
        id: p.id || uid('p'), groupId: fixG(p.groupId), memberId: str(p.memberId), meetingId: str(p.meetingId),
        date: str(p.date) || todayISO(), text: str(p.text),
        answered: !!p.answered, answeredAt: str(p.answeredAt) || (p.answered ? str(p.date) : ''), answerNote: str(p.answerNote),
        prayedCount: Math.max(0, Number(p.prayedCount) || 0), lastPrayedAt: str(p.lastPrayedAt),
        sensitive: !!p.sensitive,
        createdAt: p.createdAt || now().toISOString()
      };
    }).filter(function (p) { if (seen[p.id]) return false; seen[p.id] = 1; return true; });

    d.visits = (Array.isArray(raw.visits) ? raw.visits : []).filter(Boolean).map(function (v) {
      return {
        id: v.id || uid('v'), groupId: fixG(v.groupId), memberId: str(v.memberId),
        date: str(v.date) || todayISO(), type: pick(v.type, VISIT_TYPES, '심방'),
        summary: str(v.summary), followUp: str(v.followUp), dueDate: str(v.dueDate),
        done: !!v.done, planned: !!v.planned, sensitive: !!v.sensitive, createdAt: v.createdAt || now().toISOString()
      };
    });

    var mids = d.members.map(function (m) { return m.id; });
    var stageKeys = VIP_STAGES.map(function (x) { return x.k; });
    d.vips = (Array.isArray(raw.vips) ? raw.vips : []).filter(function (v) { return v && str(v.name).trim(); }).map(function (v) {
      return {
        id: v.id || uid('vip'), groupId: fixG(v.groupId), name: str(v.name).trim(), phone: str(v.phone), relation: str(v.relation),
        memberId: mids.indexOf(str(v.memberId)) >= 0 ? str(v.memberId) : '',
        stage: pick(v.stage, stageKeys, 'pray'), note: str(v.note),
        joinedMemberId: mids.indexOf(str(v.joinedMemberId)) >= 0 ? str(v.joinedMemberId) : '',
        log: (Array.isArray(v.log) ? v.log : []).filter(Boolean).map(function (l) {
          return { id: l.id || uid('vl'), date: str(l.date) || todayISO(), kind: pick(l.kind, VIP_LOG_KINDS.map(function (x) { return x.k; }), 'serve'), text: str(l.text), meetingId: str(l.meetingId) };
        }),
        createdAt: v.createdAt || now().toISOString()
      };
    });
    return d;
  }

  /* ------------------------------------------------------------- queries */
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  var ROLE_ORDER = { '목자': 0, '목원': 1, '새가족': 2, '예비목원': 3 };
  function groupMembers(db, gid, opts) {
    opts = opts || {};
    return db.members.filter(function (m) {
      if (m.groupId !== gid) return false;
      return opts.all ? true : m.status !== '이적';
    }).sort(function (a, b) {
      return (ROLE_ORDER[a.role] - ROLE_ORDER[b.role]) || a.name.localeCompare(b.name, 'ko');
    });
  }
  function byDateDesc(a, b) { return (b.date || '').localeCompare(a.date || '') || String(b.createdAt).localeCompare(String(a.createdAt)); }
  function meetingsDesc(db, gid) { return db.meetings.filter(function (m) { return m.groupId === gid; }).sort(byDateDesc); }
  function visitsDesc(db, gid) { return db.visits.filter(function (v) { return v.groupId === gid; }).sort(byDateDesc); }
  function prayersDesc(db, gid) { return db.prayers.filter(function (p) { return p.groupId === gid; }).sort(byDateDesc); }
  function meetingPrayers(db, mtId) { return db.prayers.filter(function (p) { return p.meetingId === mtId; }); }

  /* ------------------------------------------------------------- stats */
  function attendCounts(mt) {
    var c = { P: 0, L: 0, A: 0, S: 0, T: 0, total: 0 };
    if (!mt || !mt.attend) return c;
    Object.keys(mt.attend).forEach(function (k) { var s = mt.attend[k]; if (c[s] != null) { c[s]++; c.total++; } });
    return c;
  }
  function rateOf(mt) { var c = attendCounts(mt); return c.total ? Math.round((c.P + c.L) / c.total * 100) : null; }
  function avgRate(list) {
    var v = list.map(rateOf).filter(function (x) { return x != null; });
    return v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length) : null;
  }
  function memberStats(db, mid, gid) {
    var m = byId(db.members, mid);
    var g = gid || (m ? m.groupId : '');
    var st = { P: 0, L: 0, A: 0, S: 0, T: 0, total: 0, rate: null, streak: 0, presentStreak: 0, last: null, lastPresent: '', rows: [] };
    meetingsDesc(db, g).forEach(function (mt) {
      var s = mt.attend ? mt.attend[mid] : null;
      if (!s || !ATT[s]) return;
      st[s]++; st.total++;
      st.rows.push({ meeting: mt, status: s });
      if (!st.lastPresent && (s === 'P' || s === 'L')) st.lastPresent = mt.date;
    });
    st.rate = st.total ? Math.round((st.P + st.L) / st.total * 100) : null;
    for (var i = 0; i < st.rows.length; i++) { if (st.rows[i].status === 'A') st.streak++; else break; }
    for (var j = 0; j < st.rows.length; j++) { var x = st.rows[j].status; if (x === 'P' || x === 'L') st.presentStreak++; else break; }
    st.last = st.rows[0] || null;
    return st;
  }
  function monthMeetings(db, gid, ym) { return meetingsDesc(db, gid).filter(function (m) { return monthKey(m.date) === ym; }); }
  function monthStats(db, mid, gid, ym) {
    var st = { P: 0, L: 0, A: 0, S: 0, T: 0, total: 0, rate: null };
    monthMeetings(db, gid, ym).forEach(function (mt) { var s = mt.attend ? mt.attend[mid] : null; if (s && ATT[s]) { st[s]++; st.total++; } });
    st.rate = st.total ? Math.round((st.P + st.L) / st.total * 100) : null;
    return st;
  }
  /* 마지막으로 만난·연락한 날 = 최근 출석/지각 모임 vs 최근 돌봄 기록(예정 제외) */
  function lastContact(db, m) {
    var st = memberStats(db, m.id, m.groupId);
    var best = st.lastPresent || '', how = best ? '모임' : '';
    db.visits.forEach(function (v) {
      if (v.memberId !== m.id || v.planned) return;
      if (v.date <= todayISO() && v.date > best) { best = v.date; how = v.type; }
    });
    return { date: best, how: how, days: best ? daysAgo(best) : null };
  }
  function cadenceOf(db, m) { return m.cadence ? m.cadence : db.settings.cadenceDays; }

  /* -------------------------------------------------------- care queue */
  /* 한 목원당 한 줄. level: urgent > due > season > new */
  var LEVEL_RANK = { urgent: 0, due: 1, season: 2, new: 3 };
  function careReasons(db, m, opts) {
    opts = opts || {};
    var out = [];
    if (m.status === '이적') return out;
    var st = memberStats(db, m.id, m.groupId);
    if (m.status === '활동' && st.streak >= 2) {
      out.push({ kind: 'absent', level: 'urgent', tag: '연락 필요', text: st.streak + '주 연속 결석', tpl: 'absent' });
    }
    var cad = cadenceOf(db, m);
    if (cad > 0 && m.role !== '목자') {
      var lc = lastContact(db, m);
      if (lc.date && lc.days > cad && !(m.status === '활동' && st.streak >= 2)) {
        out.push({ kind: 'cadence', level: 'due', tag: '연락할 때', text: '마지막 연락 ' + lc.days + '일 전', tpl: m.status === '쉼' ? 'absent' : 'absent' });
      }
    }
    db.visits.forEach(function (v) {
      if (v.memberId !== m.id) return;
      if (v.planned && !v.done) {
        var dd = daysBetween(todayISO(), v.date);
        if (dd != null && dd <= 1) out.push({ kind: 'planned', level: dd < 0 ? 'urgent' : 'due', tag: dd < 0 ? '예정 지남' : (dd === 0 ? '오늘 ' + v.type : '내일 ' + v.type), text: v.type + ' 예정' + (v.summary ? ' · ' + v.summary : ''), visitId: v.id });
        return;
      }
      if (v.followUp && !v.done) {
        var due = v.dueDate ? daysBetween(todayISO(), v.dueDate) : null;
        out.push({ kind: 'followup', level: due != null && due < 0 ? 'urgent' : 'due', tag: due != null && due < 0 ? '기한 지남' : '후속 조치', text: v.followUp, visitId: v.id });
      }
    });
    var bd = daysUntilMD(m.birthday);
    if (bd != null && bd <= 7) out.push({ kind: 'birthday', level: 'season', tag: bd === 0 ? '오늘 생일' : '생일 D-' + bd, text: mdText(m.birthday) + ' 생일', tpl: 'birthday' });
    var wd = daysUntilMD(m.wedding);
    if (wd != null && wd <= 7) out.push({ kind: 'wedding', level: 'season', tag: wd === 0 ? '오늘 결혼기념일' : '결혼기념일 D-' + wd, text: mdText(m.wedding) + ' 결혼기념일', tpl: 'anniversary', dayKey: 'wedding' });
    specialDaysOf(m).forEach(function (x) {
      if (x.key === 'birthday' || x.key === 'wedding') return;
      var n = daysUntilMD(x.md);
      if (n == null || n > 7) return;
      out.push({ kind: 'day', level: 'season', tag: n === 0 ? '오늘 ' + x.short : x.short + ' D-' + n, text: mdText(x.md) + ' ' + x.label, tpl: x.tpl, dayKey: x.key, tone: x.tone });
    });
    var sc = settleCheck(db, m);
    if (sc) out.push({ kind: 'settle', level: 'new', tag: sc.label, text: sc.label + ' 안부를 여쭐 때', tpl: 'settle' });
    if (m.role === '새가족' || m.role === '예비목원') {
      var next = NEWCOMER_STEPS.filter(function (s) { return !m.steps[s.k]; })[0];
      if (next) out.push({ kind: 'newcomer', level: 'new', tag: '새가족', text: '다음 단계: ' + next.label, tpl: next.k === 'call' ? 'welcome' : '', step: next.k });
    }
    return out.sort(function (a, b) { return LEVEL_RANK[a.level] - LEVEL_RANK[b.level]; });
  }
  /* 정착 뒤 안부: 정착한 날부터 30일·90일이 지나고 45일 동안. 그 무렵(7일 전부터) 연락 기록이 있으면 사라짐 */
  function settleCheck(db, m) {
    var s = m.steps && m.steps.settled;
    if (!s || m.status === '이적') return null;
    var age = daysAgo(s);
    if (age == null) return null;
    for (var i = SETTLE_CHECKS.length - 1; i >= 0; i--) {
      var d = SETTLE_CHECKS[i];
      if (age >= d && age < d + 45) {
        var from = addDays(s, d - 7), today = todayISO();
        var met = db.visits.some(function (v) { return v.memberId === m.id && !v.planned && v.date >= from && v.date <= today; });
        return met ? null : { days: d, label: d === 30 ? '정착 한 달' : '정착 석 달' };
      }
    }
    return null;
  }

  /* 상세 화면 "다음 걸음": 가장 급한 한 가지를 문장과 버튼 하나로 */
  function nextStep(db, m) {
    var r = careReasons(db, m)[0];
    if (!r) {
      if (m.status === '이적') return { kind: 'none', icon: 'users', text: '다른 목장으로 옮기신 분입니다.', btn: null };
      if (m.status === '쉼') return { kind: 'rest', icon: 'heart', text: '쉬는 중입니다. 가끔 전화로 안부를 여쭤 주세요.', btn: { act: 'message', tpl: 'absent', label: '안부 문자', icon: 'message' } };
      var lc = lastContact(db, m);
      return { kind: 'calm', icon: 'check', text: '잘 연결되어 있습니다.' + (lc.days != null ? ' 마지막으로 만난 지 ' + (lc.days === 0 ? '오늘' : lc.days + '일') + (lc.days === 0 ? '' : ' 됐어요') + '.' : ''), btn: null };
    }
    var msg = function (tpl, label) { return { act: 'message', tpl: tpl, label: label || '문자 보내기', icon: 'message' }; };
    switch (r.kind) {
      case 'absent': return { kind: r.kind, icon: 'alert', text: r.text + '입니다. 안부 문자나 전화를 드려 보세요.', btn: msg('absent', '안부 문자') };
      case 'planned': return { kind: r.kind, icon: 'calendar', text: r.tag + '이 있습니다.' + (r.text.indexOf(' · ') > 0 ? ' ' + r.text.split(' · ').slice(1).join(' · ') : ''), btn: { act: 'edit-visit', id: r.visitId, label: '열기', icon: 'right' } };
      case 'followup': return { kind: r.kind, icon: 'flag', text: (r.tag === '기한 지남' ? '기한이 지난 후속 조치: ' : '후속 조치: ') + r.text, btn: { act: 'edit-visit', id: r.visitId, label: '열기', icon: 'right' } };
      case 'cadence': return { kind: r.kind, icon: 'clock', text: r.text + '입니다. 짧게 안부를 여쭤 보세요.', btn: msg('absent', '안부 문자') };
      case 'birthday': return { kind: r.kind, icon: 'gift', text: (r.tag === '오늘 생일' ? '오늘이 생일입니다.' : r.text + '이 다가옵니다 (' + r.tag.replace('생일 ', '') + ').') + ' 축하 문자를 보내 보세요.', btn: msg('birthday', '축하 문자') };
      case 'wedding': return { kind: r.kind, icon: 'gift', text: r.text + '이 다가옵니다. 가정을 위해 기도하고 축하를 전해 보세요.', btn: msg('anniversary', '축하 문자') };
      case 'day': return r.tone === 'comfort'
        ? { kind: r.kind, icon: 'heart', text: r.text + '이 다가옵니다 (' + r.tag + '). 마음을 담아 조용히 안부를 여쭤 보세요.', btn: msg('memorial', '위로 문자') }
        : { kind: r.kind, icon: 'gift', text: r.text + '이 다가옵니다 (' + r.tag + '). 축하를 전해 보세요.', btn: msg('anniversary', '축하 문자') };
      case 'settle': return { kind: r.kind, icon: 'heart', text: '목장에 정착한 지 ' + (r.tag === '정착 한 달' ? '한 달' : '석 달') + '이 지났습니다. 잘 지내시는지 안부를 여쭤 보세요.', btn: msg('settle', '안부 문자') };
      case 'newcomer': return { kind: r.kind, icon: 'userplus', text: '새가족 다음 단계는 "' + r.text.replace('다음 단계: ', '') + '"입니다.', btn: r.tpl ? msg(r.tpl, '환영 문자') : { act: 'toggle-step', v: r.step, label: '마쳤어요', icon: 'check' } };
    }
    return { kind: r.kind, icon: 'heart', text: r.text, btn: null };
  }

  /* 함께한 기간: 12일째 / 7개월째 / 3년째 */
  function sinceText(iso) {
    var n = daysAgo(iso);
    if (n == null || n < 0) return '';
    if (n < 31) return (n + 1) + '일째';
    var a = parseISO(iso), t = parseISO(todayISO());
    var mo = (t.getFullYear() - a.getFullYear()) * 12 + (t.getMonth() - a.getMonth()) - (t.getDate() < a.getDate() ? 1 : 0);
    if (mo < 12) return Math.max(1, mo) + '개월째';
    return Math.floor(mo / 12) + '년째';
  }

  /* 다음 모임 날짜 (오늘이 모임 요일이면 오늘) */
  function nextMeetingDate(g) {
    if (!g || !g.weekday) return null;
    var wd = WD.indexOf(g.weekday);
    var t = parseISO(todayISO());
    t.setDate(t.getDate() + ((wd - t.getDay() + 7) % 7));
    return isoOf(t);
  }
  /* 가장 최근 모임에서 정한 "다음 주를 위해" 중 아직 안 한 것 */
  function openTasks(db, gid) {
    var mt = meetingsDesc(db, gid)[0];
    if (!mt) return { meeting: null, tasks: [] };
    return { meeting: mt, tasks: mt.nextWeek.filter(function (t) { return t.text; }) };
  }
  /* 차례로 문자 보낼 사람: reminder = 활동 중인 목원 전체(목자 제외), care = 오늘 챙길 사람 중 문자 문구가 있는 분 */
  function bulkTargets(db, gid, kind) {
    if (kind === 'reminder') {
      return groupMembers(db, gid).filter(function (m) { return m.status === '활동' && m.role !== '목자'; }).map(function (m) { return { member: m, tpl: 'reminder', tag: '' }; });
    }
    return careQueue(db, gid).map(function (c) {
      var r = c.reasons.filter(function (x) { return x.tpl; })[0];
      return r ? { member: c.member, tpl: r.tpl, tag: r.tag, level: r.level } : null;
    }).filter(Boolean);
  }

  function careQueue(db, gid) {
    return groupMembers(db, gid).map(function (m) {
      var r = careReasons(db, m);
      return r.length ? { member: m, reasons: r, top: r[0] } : null;
    }).filter(Boolean).sort(function (a, b) {
      return (LEVEL_RANK[a.top.level] - LEVEL_RANK[b.top.level]) || a.member.name.localeCompare(b.member.name, 'ko');
    });
  }

  /* 지난 모임 요일에 기록이 없는지 */
  function missingMeeting(db, g) {
    if (!g || !g.weekday) return null;
    var wd = WD.indexOf(g.weekday);
    var last = lastWeekdayISO(wd);
    if (last === todayISO()) last = addDays(last, -7); /* 오늘 모임은 아직 진행 중일 수 있음 */
    var list = meetingsDesc(db, g.id);
    if (!list.length) return null;
    if (list[0].date >= last) return null;
    if (daysAgo(last) > 13) return null;
    return last;
  }

  function activePrayers(db, gid) {
    return db.prayers.filter(function (p) {
      if (p.groupId !== gid || p.answered || !p.text) return false;
      var m = p.memberId ? byId(db.members, p.memberId) : null;
      return !m || m.status !== '이적';
    }).sort(function (a, b) {
      return (a.lastPrayedAt || '').localeCompare(b.lastPrayedAt || '') || (b.date || '').localeCompare(a.date || '');
    });
  }

  function templateVars(db, g, m, mt, extra) {
    return Object.assign({
      '이름': m ? m.name : '', '목장': g ? g.name : '', '목자': g && g.leader ? g.leader + ' 목자' : '목자',
      '요일': g ? g.weekday : '', '시간': g ? g.time : '', '장소': g ? g.place : '',
      '본문': mt && mt.passage ? mt.passage : '', '교회': db.settings.church
    }, extra || {});
  }

  /* ---------------------------------------------------------- 2.3 특별한 날 */
  /* 한 목원의 기념일 목록: key·kind·label·short·md·tone(happy|comfort)·tpl */
  function specialDaysOf(m) {
    var out = [];
    if (mdNorm(m.birthday)) out.push({ key: 'birthday', kind: 'birthday', label: '생일', short: '생일', md: mdNorm(m.birthday), tone: 'happy', tpl: 'birthday' });
    if (mdNorm(m.wedding)) out.push({ key: 'wedding', kind: 'wedding', label: '결혼기념일', short: '결혼기념일', md: mdNorm(m.wedding), tone: 'happy', tpl: 'anniversary' });
    if (mdNorm(m.baptism)) out.push({ key: 'baptism', kind: 'baptism', label: '세례 기념일', short: '세례일', md: mdNorm(m.baptism), tone: 'happy', tpl: 'anniversary' });
    (m.days || []).forEach(function (x) {
      if (!mdNorm(x.md)) return;
      if (x.kind === 'memorial') out.push({ key: x.id, kind: 'memorial', label: x.label || '추모일', short: '추모일', md: mdNorm(x.md), tone: 'comfort', tpl: 'memorial' });
      else out.push({ key: x.id, kind: 'other', label: x.label || '기념일', short: x.label || '기념일', md: mdNorm(x.md), tone: 'happy', tpl: 'anniversary' });
    });
    return out;
  }
  /* 다가오는 특별한 날 (오늘 포함 within일 안). 이적한 분은 빼고 가까운 순 */
  function upcomingDays(db, gid, within) {
    var lim = within == null ? UPCOMING_DAYS : within, out = [];
    groupMembers(db, gid).forEach(function (m) {
      specialDaysOf(m).forEach(function (x) {
        var n = daysUntilMD(x.md);
        if (n != null && n <= lim) out.push(Object.assign({ member: m, days: n }, x));
      });
    });
    return out.sort(function (a, b) { return (a.days - b.days) || a.member.name.localeCompare(b.member.name, 'ko'); });
  }
  /* 문자 문구의 {기념일}: key가 있으면 그 날, 없으면 문구 종류에 맞는 가장 가까운 날 */
  function dayVars(m, tpl, key) {
    if (!m) return {};
    var list = specialDaysOf(m);
    var hit = key ? list.filter(function (x) { return x.key === key; })[0] : null;
    if (!hit) hit = list.filter(function (x) { return x.tpl === tpl; }).sort(function (a, b) { return daysUntilMD(a.md) - daysUntilMD(b.md); })[0];
    return { '기념일': hit ? hit.label : (tpl === 'memorial' ? '추모일' : '기념일') };
  }

  /* ---------------------------------------------------------- 2.3 VIP(태신자) */
  function vipStageLabel(k) { var s = VIP_STAGES.filter(function (x) { return x.k === k; })[0]; return s ? s.label : ''; }
  function vipsOf(db, gid, opts) {
    opts = opts || {};
    var order = VIP_STAGES.map(function (x) { return x.k; });
    return (db.vips || []).filter(function (v) { return v.groupId === gid && (opts.all || v.stage !== 'joined'); }).sort(function (a, b) {
      return (order.indexOf(a.stage) - order.indexOf(b.stage)) || a.name.localeCompare(b.name, 'ko');
    });
  }
  /* 마지막으로 챙긴 날 = 기록 중 가장 최근(없으면 명단에 올린 날) */
  function vipLastTouch(v) {
    var best = String(v.createdAt || '').slice(0, 10);
    (v.log || []).forEach(function (l) { if (l.date && l.date <= todayISO() && l.date > best) best = l.date; });
    return best;
  }
  function vipStale(db, gid, days) {
    var lim = days == null ? VIP_STALE_DAYS : days;
    return vipsOf(db, gid).filter(function (v) { var t = vipLastTouch(v); var n = t ? daysAgo(t) : null; return n == null || n > lim; });
  }
  function vipCounts(db, gid) {
    var c = { total: 0 };
    VIP_STAGES.forEach(function (s) { c[s.k] = 0; });
    vipsOf(db, gid, { all: true }).forEach(function (v) { c[v.stage]++; if (v.stage !== 'joined') c.total++; });
    return c;
  }
  /* 등록한 VIP → 새가족 목원. 이미 옮겼으면 그 목원을 돌려줌. VIP 메모는 비공개 메모로 */
  function vipToMember(db, v) {
    if (!v) return null;
    var ex = v.joinedMemberId ? byId(db.members, v.joinedMemberId) : null;
    if (ex) return ex;
    var link = v.memberId ? byId(db.members, v.memberId) : null;
    var today = todayISO();
    var m = {
      id: uid('m'), groupId: v.groupId, name: v.name, role: '새가족', status: '활동', phone: v.phone, birthday: '', wedding: '', baptism: '',
      joined: today, family: '', note: 'VIP(태신자)에서 등록' + (link ? ' · ' + link.name + '님과 연결' : ''), privateNote: v.note, cadence: 0, photo: '',
      noteSensitive: false, days: [],
      steps: NEWCOMER_STEPS.reduce(function (o, s) { o[s.k] = s.k === 'visit' ? today : ''; return o; }, {})
    };
    db.members.push(m);
    v.joinedMemberId = m.id; v.stage = 'joined';
    return m;
  }

  /* 4호 새가족 돌봄에서 보낸 "목장으로 보내기" 파일 → 목원으로 추가 (같은 이름·번호는 건너뜀) */
  var NEWCOMER_FORMAT = 'mokjang-newcomer';
  function isNewcomerPack(o) { return !!(o && o.format === NEWCOMER_FORMAT && Array.isArray(o.members)); }
  function importNewcomers(db, pkg, gid) {
    var res = { added: [], skipped: [] };
    if (!isNewcomerPack(pkg) || !byId(db.groups, gid)) return res;
    var digits = function (p) { return String(p || '').replace(/\D/g, ''); };
    pkg.members.forEach(function (x) {
      var name = str(x && x.name).trim();
      if (!name) return;
      var dup = db.members.filter(function (m) { return m.groupId === gid && m.name === name && (!digits(x.phone) || !digits(m.phone) || digits(m.phone) === digits(x.phone)); })[0];
      if (dup) { res.skipped.push(name); return; }
      var st = x.steps || {};
      var m = {
        id: uid('m'), groupId: gid, name: name, role: '새가족', status: '활동', phone: str(x.phone), birthday: '', wedding: '', baptism: '',
        joined: str(x.joined) || todayISO(), family: str(x.family), note: str(x.note) + (pkg.from ? (x.note ? ' / ' : '') + '보낸 분: ' + str(pkg.from) : ''), privateNote: '', cadence: 0, noteSensitive: false, days: [],
        steps: NEWCOMER_STEPS.reduce(function (o, s) { o[s.k] = /^\d{4}-\d{2}-\d{2}$/.test(str(st[s.k])) ? str(st[s.k]) : ''; return o; }, {})
      };
      db.members.push(m);
      res.added.push(m);
    });
    return res;
  }

  /* 11호 교인 명부에서 온 목장 식구(church-apps.flock): 새로 온 분은 목원으로, 이미 있는 분은 빈칸만 채움 */
  var FLOCK_FORMAT = 'church-apps.flock';
  function readFlock(o) {
    if (!(o && o.format === FLOCK_FORMAT && Array.isArray(o.members))) return null;
    var s = function (v, n) { return str(v).trim().slice(0, n); }, md = function (v) { return /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(str(v)) ? v : ''; };
    var L = o.members.slice(0, 300).map(function (x) { x = x || {}; return { name: s(x.name, 40), role: s(x.role, 20), phone: s(x.phone, 30), birthday: md(x.birthday), lunar: s(x.lunarBirth, 30), wedding: md(x.wedding), family: s(x.family, 60), joined: /^\d{4}-\d{2}-\d{2}$/.test(str(x.joined)) ? x.joined : '' }; }).filter(function (x) { return x.name; });
    return L.length ? { by: s(o.by, 40), groupName: s(o.groupName, 40), members: L } : null;
  }
  function importFlock(db, p, gid) {
    var res = { added: [], filled: [], same: [] }; if (!p || !byId(db.groups, gid)) return res; var dg = function (v) { return str(v).replace(/\D/g, ''); };
    p.members.forEach(function (x) {
      var m = db.members.filter(function (y) { return y.groupId === gid && y.name === x.name && (!dg(x.phone) || !dg(y.phone) || dg(y.phone) === dg(x.phone)); })[0], lu = x.lunar ? '생일 ' + x.lunar : '', role = x.role && ROLES.indexOf(x.role) < 0 ? x.role : '';
      if (!m) { m = { id: uid('m'), groupId: gid, name: x.name, role: ROLES.indexOf(x.role) >= 0 ? x.role : '목원', status: '활동', phone: x.phone, birthday: x.birthday, wedding: x.wedding, baptism: '', joined: x.joined, family: x.family, note: [role, lu].filter(Boolean).join(' · '), privateNote: '', cadence: 0, photo: '', noteSensitive: false, days: [], steps: NEWCOMER_STEPS.reduce(function (o, s) { o[s.k] = ''; return o; }, {}) }; db.members.push(m); res.added.push(m); return; }
      var n = 0; ['phone', 'birthday', 'wedding', 'family', 'joined'].forEach(function (k) { if (x[k] && !str(m[k]).trim()) { m[k] = x[k]; n++; } }); if (lu && !m.birthday && str(m.note).indexOf(x.lunar) < 0) { m.note = (m.note ? m.note + ' / ' : '') + lu; n++; } (n ? res.filled : res.same).push(m);
    }); return res;
  }

  /* 9호 목장 교안에서 온 모임(church-apps.meeting): 제목·본문·질문·해 볼 일·기도제목. 같은 날 기록이 있으면 빈칸만 채움 */
  var MEETING_FORMAT = 'church-apps.meeting';
  function readMeetingPack(o) {
    if (!(o && o.format === MEETING_FORMAT && o.meeting && typeof o.meeting === 'object')) return null;
    var m = o.meeting, s = function (v, n) { return str(v).trim().slice(0, n); }, L = function (v) { return (Array.isArray(v) ? v : []).map(function (x) { return s(x, 400); }).filter(Boolean).slice(0, 30); };
    return { date: /^20\d{2}-\d{2}-\d{2}$/.test(str(m.date)) ? m.date : todayISO(), title: s(m.title, 120), passage: s(m.passage, 100), summary: s(m.summary, 1500), questions: L(m.questions).join('\n'), next: L(m.next), prayers: L(m.prayers) };
  }
  function importMeeting(db, p, gid) {
    if (!p || !byId(db.groups, gid)) return null;
    var mt = db.meetings.filter(function (x) { return x.groupId === gid && x.date === p.date; })[0], isNew = !mt, n = 0;
    if (isNew) { mt = { id: uid('mt'), groupId: gid, date: p.date, title: '', passage: '', summary: '', notes: '', questions: '', notesSensitive: false, attend: {}, visitors: [], nextWeek: [], createdAt: now().toISOString() }; db.meetings.push(mt); }
    ['title', 'passage', 'summary', 'questions'].forEach(function (k) { if (p[k] && !str(mt[k]).trim()) { mt[k] = p[k]; n++; } });
    p.next.forEach(function (t) { if (!mt.nextWeek.some(function (x) { return x.text === t; })) { mt.nextWeek.push({ id: uid('t'), text: t, done: false }); n++; } });
    p.prayers.forEach(function (t) { if (!db.prayers.some(function (x) { return x.groupId === gid && !x.answered && x.text === t; })) { db.prayers.push({ id: uid('p'), groupId: gid, memberId: '', meetingId: mt.id, date: p.date, text: t, answered: false, answeredAt: '', answerNote: '', prayedCount: 0, lastPrayedAt: '', sensitive: false, createdAt: now().toISOString() }); n++; } });
    return { meeting: mt, isNew: isNew, filled: n };
  }

  Object.assign(MJ, {
    readFlock: readFlock, importFlock: importFlock, MEETING_FORMAT: MEETING_FORMAT, readMeetingPack: readMeetingPack, importMeeting: importMeeting,
    ATT: ATT, ATT_KEYS: ATT_KEYS, ROLES: ROLES, MSTATUS: MSTATUS, VISIT_TYPES: VISIT_TYPES, WD: WD,
    NEWCOMER_STEPS: NEWCOMER_STEPS, CADENCES: CADENCES, DEFAULT_TEMPLATES: DEFAULT_TEMPLATES, TEMPLATE_LABELS: TEMPLATE_LABELS,
    now: now, setNow: setNow, esc: esc, uid: uid, pad: pad, isoOf: isoOf, todayISO: todayISO, hhmm: hhmm,
    parseISO: parseISO, fmtDate: fmtDate, fmtMD: fmtMD, fmtShort: fmtShort, monthKey: monthKey, monthLabel: monthLabel,
    addDays: addDays, daysBetween: daysBetween, daysAgo: daysAgo, monthDay: monthDay, mdText: mdText, daysUntilMD: daysUntilMD,
    lastWeekdayISO: lastWeekdayISO, initials: initials, avatarColor: avatarColor, fill: fill, telHref: telHref, smsHref: smsHref,
    emptyDB: emptyDB, normalize: normalize, byId: byId, groupMembers: groupMembers, meetingsDesc: meetingsDesc,
    visitsDesc: visitsDesc, prayersDesc: prayersDesc, meetingPrayers: meetingPrayers,
    attendCounts: attendCounts, rateOf: rateOf, avgRate: avgRate, memberStats: memberStats, monthMeetings: monthMeetings,
    monthStats: monthStats, lastContact: lastContact, cadenceOf: cadenceOf, careReasons: careReasons, careQueue: careQueue,
    missingMeeting: missingMeeting, activePrayers: activePrayers, templateVars: templateVars,
    SETTLE_CHECKS: SETTLE_CHECKS, settleCheck: settleCheck, nextStep: nextStep, sinceText: sinceText,
    nextMeetingDate: nextMeetingDate, openTasks: openTasks, bulkTargets: bulkTargets,
    NEWCOMER_FORMAT: NEWCOMER_FORMAT, isNewcomerPack: isNewcomerPack, importNewcomers: importNewcomers,
    DAY_KINDS: DAY_KINDS, UPCOMING_DAYS: UPCOMING_DAYS, isLeap: isLeap, mdNorm: mdNorm,
    specialDaysOf: specialDaysOf, upcomingDays: upcomingDays, dayVars: dayVars,
    VIP_STAGES: VIP_STAGES, VIP_LOG_KINDS: VIP_LOG_KINDS, VIP_STALE_DAYS: VIP_STALE_DAYS, vipStageLabel: vipStageLabel,
    vipsOf: vipsOf, vipLastTouch: vipLastTouch, vipStale: vipStale, vipCounts: vipCounts, vipToMember: vipToMember
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = MJ;
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
   절기 설교 플래너 1.2 — core (순수 로직: DOM 없음, Node 테스트 가능)
   스키마 v2 · 초안(v1) 이전 · 날마다 교회력 정보 · 설교 계획 · 시리즈 · 다른 앱과 주고받기
   ========================================================================= */
(function (root) {
  'use strict';
  var LP = root.LP = root.LP || {};

  /* --------------------------------------------------------------- 상수 */
  var WORSHIP_TYPES = ['주일예배', '수요예배', '금요기도회', '새벽기도', '병원·요양원 예배', '교육·특강', '특별 예배'];
  var STATUS = [
    { v: 'idea', label: '구상', hint: '제목·본문을 생각하는 중' },
    { v: 'study', label: '주해', hint: '본문을 연구하는 중' },
    { v: 'draft', label: '원고', hint: '원고를 쓰는 중' },
    { v: 'done', label: '완료', hint: '준비를 마침' }
  ];
  var CHECKS = [
    { k: 'text', label: '본문 확정' },
    { k: 'study', label: '주해 마침' },
    { k: 'manuscript', label: '원고 탈고' },
    { k: 'music', label: '찬양팀에 알림' },
    { k: 'bulletin', label: '주보·자막 마감' }
  ];
  /* 1.1 예배 순서: 순서 종류. num = 찬송가 장·교독문 번호(숫자만, 가사는 넣지 않음) */
  var ORDER_KINDS = [
    { k: 'call', label: '예배로 부름' }, { k: 'hymn', label: '찬송', num: '장' }, { k: 'responsive', label: '교독문', num: '번' },
    { k: 'prayer', label: '기도' }, { k: 'reading', label: '성경 봉독' }, { k: 'choir', label: '찬양' }, { k: 'sermon', label: '설교' },
    { k: 'offering', label: '봉헌' }, { k: 'notice', label: '광고' }, { k: 'benediction', label: '축도' }, { k: 'other', label: '기타' }
  ];
  /* 1.1 거꾸로 세는 준비 일정: 설교일 며칠 전까지(기본 / 여유 있게). k = 준비 체크, rehearsal = 단계 '완료' */
  var PREP_STEPS = [
    { k: 'text', label: '본문 확정', normal: 6, early: 9 },
    { k: 'study', label: '주해 마침', normal: 4, early: 6 },
    { k: 'music', label: '찬양팀에 알림', normal: 3, early: 5 },
    { k: 'manuscript', label: '원고 탈고', normal: 2, early: 3 },
    { k: 'bulletin', label: '주보·자막 마감', normal: 2, early: 3 },
    { k: 'rehearsal', label: '리허설 · 준비 마침', normal: 1, early: 2 }
  ];
  var SERIES_COLORS = ['#34508F', '#6D3FB0', '#2E7D4F', '#B3261E', '#A0670F', '#1F6F78', '#8A3F7A', '#5A6270'];
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var FORMAT = 'church-apps.plan';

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
  function uid(p) { seq++; return (p || 'id') + '_' + Date.now().toString(36) + seq.toString(36) + Math.random().toString(36).slice(2, 6); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return isoOf(now()); }
  function parseISO(s) {
    if (!s || typeof s !== 'string') return null;
    var p = s.slice(0, 10).split('-').map(Number);
    if (p.length < 3 || !p[0] || !p[1] || !p[2]) return null;
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function isISO(s) { return typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !!parseISO(s); }
  function fmtDate(s) { var d = parseISO(s); return d ? d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')' : ''; }
  function fmtMD(s) { var d = parseISO(s); return d ? (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일' : ''; }
  function fmtShort(s) { var d = parseISO(s); return d ? pad(d.getMonth() + 1) + '.' + pad(d.getDate()) : '—'; }
  function addDays(iso, n) { var d = parseISO(iso); if (!d) return iso; d.setDate(d.getDate() + n); return isoOf(d); }
  function daysBetween(a, b) { var x = parseISO(a), y = parseISO(b); if (!x || !y) return 0; return Math.round((y - x) / 86400000); }
  function daysAgo(iso) { return daysBetween(iso, todayISO()); }
  function nextSundayISO(from) { var d = parseISO(from || todayISO()); d.setDate(d.getDate() + ((7 - d.getDay()) % 7)); return isoOf(d); }
  function relDay(iso) {
    var n = daysBetween(todayISO(), iso);
    if (n === 0) return '오늘';
    if (n === 1) return '내일';
    if (n === -1) return '어제';
    if (n > 0) return n < 14 ? n + '일 뒤' : Math.round(n / 7) + '주 뒤';
    n = -n;
    if (n < 14) return n + '일 전';
    if (n < 63) return Math.round(n / 7) + '주 전';
    return Math.round(n / 30) + '달 전';
  }
  function dday(iso) { var n = daysBetween(todayISO(), iso); return n === 0 ? '오늘' : n > 0 ? 'D-' + n : relDay(iso); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function str(v) { return v == null ? '' : String(v); }
  function byDate(a, b) { return a.date.localeCompare(b.date) || typeTime(a) - typeTime(b); }
  function typeTime(p) { var i = WORSHIP_TYPES.indexOf(p.worshipType); return i < 0 ? 50 : i; }
  function statusLabel(v) { for (var i = 0; i < STATUS.length; i++) if (STATUS[i].v === v) return STATUS[i].label; return ''; }
  function statusIdx(v) { for (var i = 0; i < STATUS.length; i++) if (STATUS[i].v === v) return i; return 0; }

  /* --------------------------------------------------------------- 스키마 */
  function emptyDB() {
    return {
      app: 'sermon-planner', version: 2, updatedAt: '',
      settings: { church: '', preacher: '', theme: 'auto', fontScale: 1, seasonMode: 'creation', types: [], lastBackupAt: '', onboarded: false, lastSentAt: '', prepPace: 'normal' },
      plans: [], series: []
    };
  }
  function checks(raw) { var o = {}; CHECKS.forEach(function (c) { o[c.k] = !!(raw && raw[c.k]); }); return o; }
  function orderKind(k) { for (var i = 0; i < ORDER_KINDS.length; i++) if (ORDER_KINDS[i].k === k) return ORDER_KINDS[i]; return null; }
  function orderItem(raw) {
    raw = raw || {};
    var k = orderKind(raw.kind) ? raw.kind : 'other';
    return { id: str(raw.id) || uid('oi'), kind: k, num: str(raw.num).replace(/\D/g, '').slice(0, 4), text: str(raw.text).slice(0, 80), person: str(raw.person).slice(0, 40) };
  }
  function order(raw) {
    var ids = {};
    return (Array.isArray(raw) ? raw : []).filter(function (x) { return x && typeof x === 'object'; }).slice(0, 40).map(function (x) {
      var o = orderItem(x); if (ids[o.id]) o.id = uid('oi'); ids[o.id] = 1; return o;
    });
  }
  function plan(raw) {
    raw = raw || {};
    var t = now().toISOString();
    return {
      id: str(raw.id) || uid('pl'),
      date: isISO(raw.date) ? raw.date : nextSundayISO(),
      worshipType: str(raw.worshipType).trim() || '주일예배',
      title: str(raw.title), scripture: str(raw.scripture), preacher: str(raw.preacher),
      seriesId: str(raw.seriesId),
      status: statusIdx(raw.status) || raw.status === 'idea' ? (STATUS[statusIdx(raw.status)].v) : 'idea',
      bigIdea: str(raw.bigIdea), notes: str(raw.notes), music: str(raw.music),
      checks: checks(raw.checks),
      sermonRef: str(raw.sermonRef),
      leader: str(raw.leader).slice(0, 40), order: order(raw.order),
      createdAt: str(raw.createdAt) || t, updatedAt: str(raw.updatedAt) || t
    };
  }
  function series(raw) {
    raw = raw || {};
    return { id: str(raw.id) || uid('se'), name: str(raw.name).trim() || '이름 없는 시리즈', color: /^#[0-9a-fA-F]{6}$/.test(raw.color || '') ? raw.color : SERIES_COLORS[0], note: str(raw.note) };
  }
  /* 초안(단일 HTML) 형식 → 2.0 */
  var V1_SERVICE = { sunday: '주일예배', friday: '금요기도회', hospital: '병원·요양원 예배', education: '교육·특강', dawn: '새벽기도', watchnight: '특별 예배', christmas: '특별 예배', holyweek: '특별 예배', other: '특별 예배' };
  var V1_STATUS = { idea: 'idea', exegesis: 'study', draft: 'draft', done: 'done' };
  var V1_CHECK = { textConfirm: 'text', exegesisDone: 'study', manuscriptDone: 'manuscript', worshipTeamShared: 'music', bulletinPptDone: 'bulletin' };
  function fromV1(src) {
    var d = emptyDB();
    var st = src.settings || {};
    d.settings.theme = st.theme === 'dark' ? 'dark' : 'auto';
    d.settings.onboarded = true;
    (src.series || []).forEach(function (s) { if (s && typeof s === 'object') d.series.push(series({ id: s.id, name: s.name, color: s.color, note: s.description })); });
    (src.entries || []).forEach(function (e) {
      if (!e || !isISO(e.date)) return;
      var ck = {}; Object.keys(V1_CHECK).forEach(function (k) { ck[V1_CHECK[k]] = !!(e.checklist && e.checklist[k]); });
      d.plans.push(plan({ id: e.id, date: e.date, worshipType: V1_SERVICE[e.service] || '특별 예배', title: e.title, scripture: e.scripture, preacher: e.preacher,
        seriesId: e.seriesId, status: V1_STATUS[e.status] || 'idea', bigIdea: e.bigIdea, notes: e.researchNotes, music: e.worshipNotes, checks: ck, createdAt: e.createdAt, updatedAt: e.updatedAt }));
    });
    return d;
  }
  function isV1(raw) { var src = raw && raw.data && typeof raw.data === 'object' ? raw.data : raw; return !!(src && Array.isArray(src.entries)); }
  function normalize(raw) {
    if (!raw || typeof raw !== 'object') return emptyDB();
    if (isV1(raw)) return fromV1(raw.data && Array.isArray(raw.data.entries) ? raw.data : raw);
    var d = emptyDB(), s = raw.settings || {}, st = d.settings;
    ['church', 'preacher', 'lastBackupAt', 'lastSentAt'].forEach(function (k) { if (s[k] != null) st[k] = str(s[k]); });
    if (['auto', 'light', 'dark', 'device'].indexOf(s.theme) >= 0) st.theme = s.theme === 'light' ? 'auto' : s.theme;
    if ([1, 1.12, 1.25, 1.4].indexOf(Number(s.fontScale)) >= 0) st.fontScale = Number(s.fontScale);
    if (['creation', 'general', 'fixed'].indexOf(s.seasonMode) >= 0) st.seasonMode = s.seasonMode;
    st.types = (Array.isArray(s.types) ? s.types : []).map(function (x) { return str(x).trim(); }).filter(function (x, i, a) { return x && WORSHIP_TYPES.indexOf(x) < 0 && a.indexOf(x) === i; });
    st.onboarded = !!s.onboarded;
    st.prepPace = s.prepPace === 'early' ? 'early' : 'normal';
    var sIds = {};
    (Array.isArray(raw.series) ? raw.series : []).forEach(function (x) { var n = series(x); if (sIds[n.id]) n.id = uid('se'); sIds[n.id] = 1; d.series.push(n); });
    var pIds = {};
    (Array.isArray(raw.plans) ? raw.plans : []).forEach(function (x) {
      if (!x || typeof x !== 'object') return;
      var n = plan(x); if (pIds[n.id]) n.id = uid('pl'); pIds[n.id] = 1;
      if (n.seriesId && !sIds[n.seriesId]) n.seriesId = '';
      d.plans.push(n);
    });
    d.updatedAt = str(raw.updatedAt);
    return d;
  }
  function allTypes(db) { return WORSHIP_TYPES.concat(db.settings.types || []); }

  /* --------------------------------------------------------------- 교회력 정보 */
  function L() { return root.Liturgy; }
  function modeOf(db) { var m = db && db.settings.seasonMode; return m === 'general' ? 'general' : 'creation'; }
  var infoCache = {};
  function dayInfo(iso, mode) {
    mode = mode || 'creation';
    var ck = iso + mode; if (infoCache[ck]) return infoCache[ck];
    var d = parseISO(iso), Li = L();
    var s = Li.seasonOf(d, mode), cy = Li.cycleOf(d), key = Li.rclKey(d), col = Li.liturgicalColor(d, mode);
    var specials = Li.specialsOn(d).map(function (x) { return { key: x.key, name: x.name, kind: x.kind }; });
    var r = LP.Lectionary ? LP.Lectionary.get(key, cy.code) : null;
    var name = r ? r.name : (d.getDay() === 0 ? s.label.replace(/ 주$/, ' 주일') : '');
    var out = { iso: iso, sunday: d.getDay() === 0, seasonKey: s.key, season: s.name, label: s.label, name: name, cycle: cy.code, cycleName: cy.name, litYear: cy.year,
      rclKey: key, rcl: r, color: col, colorName: Li.COLORS[col].name, colorHex: Li.COLORS[col].hex, specials: specials, tint: s.tint, band: s.band };
    infoCache[ck] = out;
    return out;
  }
  /* 교회력 한 해(대림 첫 주일 시작)의 모든 주일 + 큰 평일, 절기별로 묶음. year = 끝나는 해(예: 2027 = 2026 대림 ~ 2027 11월) */
  function yearDays(year, mode) {
    var Li = L(), start = isoOf(Li.advent1(year - 1)), end = addDays(isoOf(Li.advent1(year)), -1), days = [];
    for (var x = start; x <= end; x = addDays(x, 7)) days.push(x);
    [year - 1, year].forEach(function (y) {
      Li.specialDays(y).forEach(function (sp) {
        var iso = isoOf(sp.date);
        if (iso >= start && iso <= end && sp.date.getDay() !== 0 && days.indexOf(iso) < 0) days.push(iso);
      });
    });
    var E = isoOf(Li.easter(year)); [addDays(E, -3)].forEach(function (x) { if (days.indexOf(x) < 0) days.push(x); });
    days.sort();
    var groups = [];
    days.forEach(function (iso) {
      var inf = dayInfo(iso, mode), g = groups[groups.length - 1];
      if (!g || g.key !== inf.seasonKey) { g = { key: inf.seasonKey, name: inf.season, tint: inf.tint, band: inf.band, days: [] }; groups.push(g); }
      g.days.push(inf);
    });
    return { year: year, start: start, end: end, cycleName: dayInfo(start, mode).cycleName, groups: groups };
  }
  function currentYear() { return L().cycleOf(now()).year; }

  /* --------------------------------------------------------------- 계획 */
  function newPlan(db, seed) {
    seed = seed || {};
    return plan({ date: seed.date || nextSundayISO(addDays(todayISO(), 1)), worshipType: seed.worshipType || '주일예배', title: seed.title || '', scripture: seed.scripture || '',
      preacher: seed.preacher != null ? seed.preacher : db.settings.preacher, seriesId: seed.seriesId || '', status: 'idea' });
  }
  function plansOn(db, iso) { return db.plans.filter(function (p) { return p.date === iso; }).sort(byDate); }
  function plansBetween(db, a, b) { return db.plans.filter(function (p) { return p.date >= a && p.date <= b; }).sort(byDate); }
  function progress(p) { var n = 0; CHECKS.forEach(function (c) { if (p.checks[c.k]) n++; }); return { done: n, total: CHECKS.length }; }
  /* 거꾸로 세는 준비 일정: 단계마다 마감일·했는지·늦었는지 */
  function prepSchedule(p, pace) {
    var t = todayISO(), early = pace === 'early';
    return PREP_STEPS.map(function (s) {
      var off = early ? s.early : s.normal, due = addDays(p.date, -off);
      var done = s.k === 'rehearsal' ? p.status === 'done' : !!p.checks[s.k];
      var live = p.date >= t && !done;
      return { k: s.k, label: s.label, offset: off, due: due, done: done, overdue: live && due < t, today: live && due === t };
    }).sort(function (a, b) { return a.due.localeCompare(b.due); });
  }
  function shortMD(iso) { var d = parseISO(iso); return (d.getMonth() + 1) + '/' + d.getDate() + '(' + WD[d.getDay()] + ')'; }
  /* 날이 가까운데 준비가 늦은 계획 — 거꾸로 세는 일정과 같은 기준. 돌려주는 모양 {level, text} */
  function lateness(p, pace) {
    var d = daysBetween(todayISO(), p.date);
    if (d < 0 || p.status === 'done') return null;
    var sch = prepSchedule(p, pace);
    var over = sch.filter(function (s) { return s.overdue; });
    if (over.length) {
      var hard = d <= 3 || over.some(function (s) { return s.k === 'manuscript' || s.k === 'rehearsal'; });
      return { level: hard ? 'urgent' : 'due', text: dday(p.date) + ' · ' + over[0].label + (over.length > 1 ? ' 외 ' + (over.length - 1) + '가지' : '') + ' 늦음 · ' + shortMD(over[0].due) + '까지였음' };
    }
    var now0 = sch.filter(function (s) { return s.today; })[0];
    if (now0) return { level: 'due', text: dday(p.date) + ' · 오늘까지 ' + now0.label };
    if (d <= 14 && !p.scripture.trim()) return { level: 'due', text: dday(p.date) + ' · 본문이 비어 있음' };
    return null;
  }
  /* 앞으로 n주의 주일 중 주일예배 계획이 없는 날 */
  function emptySundays(db, weeks) {
    var out = [], sun = nextSundayISO();
    for (var i = 0; i < weeks; i++) {
      var d = addDays(sun, i * 7);
      if (!db.plans.some(function (p) { return p.date === d && p.worshipType === '주일예배'; })) out.push(d);
    }
    return out;
  }
  function seriesOf(db, p) { return p.seriesId ? byId(db.series, p.seriesId) : null; }
  function seriesStats(db, s) {
    var ps = db.plans.filter(function (p) { return p.seriesId === s.id; }).sort(byDate);
    return { plans: ps, count: ps.length, done: ps.filter(function (p) { return p.status === 'done' || p.date < todayISO(); }).length, from: ps.length ? ps[0].date : '', to: ps.length ? ps[ps.length - 1].date : '' };
  }
  function searchText(db, p) { var s = seriesOf(db, p); return [p.title, p.scripture, p.preacher, p.bigIdea, p.notes, p.music, p.worshipType, s ? s.name : ''].join(' ').toLowerCase(); }
  function filterPlans(db, o) {
    o = o || {};
    var q = str(o.q).trim().toLowerCase(), t = todayISO();
    return db.plans.filter(function (p) {
      if (!o.past && p.date < addDays(t, -7)) return false;
      if (o.type && p.worshipType !== o.type) return false;
      if (o.status && p.status !== o.status) return false;
      if (o.series && p.seriesId !== o.series) return false;
      if (q && searchText(db, p).indexOf(q) < 0) {
        var inf = dayInfo(p.date, modeOf(db));
        if ((inf.name + ' ' + inf.specials.map(function (x) { return x.name; }).join(' ')).toLowerCase().indexOf(q) < 0) return false;
      }
      return true;
    }).sort(byDate);
  }
  /* 성서정과 본문 넣기: part = 'all' | 'ot' | 'psalm' | 'epistle' | 'gospel' */
  function applyRcl(p, r, part) {
    if (!r) return false;
    var parts = part === 'all' ? ['ot', 'psalm', 'epistle', 'gospel'] : [part];
    var cur = p.scripture.split(/\s*\/\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (part === 'all') cur = [];
    parts.forEach(function (k) { if (r[k] && cur.indexOf(r[k]) < 0) cur.push(r[k]); });
    var next = cur.join(' / ');
    if (next === p.scripture) return false;
    p.scripture = next;
    if (!p.checks.text && part === 'all') p.checks.text = true;
    return true;
  }
  /* 시리즈 한꺼번에: count번, every일 간격 */
  function makeSeriesPlans(db, o) {
    var s = series({ name: o.name, color: o.color, note: o.note }), made = [];
    var n = Math.max(1, Math.min(52, Number(o.count) || 1)), every = Number(o.every) || 7;
    for (var i = 0; i < n; i++) {
      made.push(newPlan(db, { date: addDays(o.start, i * every), worshipType: o.worshipType || '주일예배', seriesId: s.id, title: '' }));
    }
    return { series: s, plans: made };
  }
  function setStatus(p, v) {
    p.status = v;
    if (v === 'done') CHECKS.forEach(function (c) { if (c.k !== 'music' && c.k !== 'bulletin') p.checks[c.k] = true; });
    if (statusIdx(v) >= 1) p.checks.text = p.checks.text || !!p.scripture.trim();
    if (statusIdx(v) >= 2) p.checks.study = true;
  }

  /* --------------------------------------------------------------- 다른 앱과 주고받기 */
  /* 3호 설교 워크벤치 상태 ↔ 플래너 상태 */
  var FROM_SERMON = { idea: 'idea', study: 'study', draft: 'draft', ready: 'done', preached: 'done' };
  function pack(db, plans) {
    return { format: FORMAT, v: 1, from: 'planner', sender: db.settings.preacher || '', exportedAt: now().toISOString(),
      items: plans.map(function (p) {
        var s = seriesOf(db, p);
        return { key: p.id, planId: p.id, sermonRef: p.sermonRef, date: p.date, worshipType: p.worshipType, title: p.title, scripture: p.scripture,
          series: s ? s.name : '', bigIdea: p.bigIdea, status: p.status, preacher: p.preacher };
      }) };
  }
  function isPack(o) { return !!(o && o.format === FORMAT && Array.isArray(o.items)); }
  function sameSlot(p, it) {
    if (p.date !== it.date) return false;
    if (it.worshipType && p.worshipType !== it.worshipType) return false;
    return !p.title || !it.title || p.title === it.title || (p.scripture && p.scripture === it.scripture);
  }
  /* 설교 워크벤치에서 온 묶음을 합침. 설교 쪽 제목·본문이 더 정확하다고 봄 */
  function mergePack(db, pkg) {
    var res = { added: 0, updated: 0, ids: [] };
    if (!isPack(pkg)) return res;
    pkg.items.forEach(function (it) {
      if (!isISO(it.date)) return;
      var st = pkg.from === 'sermon' ? (FROM_SERMON[it.status] || 'idea') : (statusIdx(it.status) || it.status === 'idea' ? it.status : 'idea');
      var p = db.plans.filter(function (x) { return (it.planId && x.id === it.planId) || (it.key && x.sermonRef === it.key); })[0] ||
        db.plans.filter(function (x) { return !x.sermonRef && sameSlot(x, it); })[0];
      var sid = '';
      if (it.series) {
        var s = db.series.filter(function (x) { return x.name === it.series; })[0];
        if (!s) { s = series({ name: it.series, color: SERIES_COLORS[db.series.length % SERIES_COLORS.length] }); db.series.push(s); }
        sid = s.id;
      }
      if (p) {
        var changed = false;
        function set(k, v) { if (v && p[k] !== v) { p[k] = v; changed = true; } }
        if (pkg.from === 'sermon') { set('sermonRef', it.key); set('title', it.title); set('scripture', it.scripture); }
        else { if (!p.title) set('title', it.title); if (!p.scripture) set('scripture', it.scripture); }
        if (!p.bigIdea) set('bigIdea', it.bigIdea);
        if (!p.seriesId && sid) set('seriesId', sid);
        if (statusIdx(st) > statusIdx(p.status)) { setStatus(p, st); changed = true; }
        if (changed) { p.updatedAt = now().toISOString(); res.updated++; res.ids.push(p.id); }
      } else {
        var n = plan({ date: it.date, worshipType: it.worshipType || '주일예배', title: it.title, scripture: it.scripture, bigIdea: it.bigIdea, preacher: it.preacher, seriesId: sid,
          sermonRef: pkg.from === 'sermon' ? it.key : '' });
        setStatus(n, st);
        db.plans.push(n); res.added++; res.ids.push(n.id);
      }
    });
    return res;
  }

  Object.assign(LP, {
    ORDER_KINDS: ORDER_KINDS, PREP_STEPS: PREP_STEPS, orderKind: orderKind, orderItem: orderItem, normOrder: order, prepSchedule: prepSchedule,
    WORSHIP_TYPES: WORSHIP_TYPES, STATUS: STATUS, CHECKS: CHECKS, SERIES_COLORS: SERIES_COLORS, WD: WD, FORMAT: FORMAT,
    now: now, setNow: setNow, esc: esc, uid: uid, isoOf: isoOf, todayISO: todayISO, parseISO: parseISO, isISO: isISO, fmtDate: fmtDate, fmtMD: fmtMD, fmtShort: fmtShort,
    addDays: addDays, daysBetween: daysBetween, daysAgo: daysAgo, nextSundayISO: nextSundayISO, relDay: relDay, dday: dday, byId: byId, str: str, byDate: byDate,
    statusLabel: statusLabel, statusIdx: statusIdx, emptyDB: emptyDB, plan: plan, series: series, normalize: normalize, isV1: isV1, allTypes: allTypes,
    modeOf: modeOf, dayInfo: dayInfo, yearDays: yearDays, currentYear: currentYear,
    newPlan: newPlan, plansOn: plansOn, plansBetween: plansBetween, progress: progress, lateness: lateness, emptySundays: emptySundays,
    seriesOf: seriesOf, seriesStats: seriesStats, filterPlans: filterPlans, applyRcl: applyRcl, makeSeriesPlans: makeSeriesPlans, setStatus: setStatus,
    pack: pack, isPack: isPack, mergePack: mergePack
  });
})(typeof window !== 'undefined' ? window : globalThis);

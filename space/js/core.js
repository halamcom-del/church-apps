/* =========================================================================
   교회 공간·비품 1.0 — core (순수 로직: DOM 없음, Node 테스트 가능)
   공간 예약(books) · 비품(items)과 대여(loans) · 차량(cars)과 운행(trips) · 수리(fixes)
   시간은 "날짜 번호 × 1440 + 분"으로 바꿔 견주므로 밤 12시를 넘는 예약과 여러 날 예약도 맞습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var SP = root.SP = root.SP || {};

  /* ------------------------------------------------------------ constants */
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var STATUS = [{ k: 'ask', label: '신청' }, { k: 'ok', label: '확정' }, { k: 'no', label: '돌려보냄' }, { k: 'off', label: '취소' }];
  var SETUPS = [
    { k: '', label: '그대로 씀', help: '' }, { k: 'worship', label: '예배형', help: '앞을 보고 의자를 줄지어 놓기' }, { k: 'class', label: '교실형', help: '책상과 의자를 앞으로' },
    { k: 'groups', label: '모둠형', help: '책상을 모아 6~8명씩' }, { k: 'u', label: 'ㄷ자형', help: '서로 보이게 ㄷ자로' }, { k: 'banquet', label: '식사형', help: '둥근 상이나 긴 상에 둘러앉기' }, { k: 'free', label: '비워 두기', help: '의자와 책상을 치우기' }
  ];
  var ITEM_ST = [{ k: 'ok', label: '쓸 수 있음' }, { k: 'check', label: '점검 필요' }, { k: 'repair', label: '수리 중' }, { k: 'retire', label: '더 쓰지 않음' }];
  var CATS = ['음향', '영상', '조명', '책상·의자', '주방', '행사', '교육', '기타'];
  var CONDS = [{ k: 'ok', label: '이상 없음' }, { k: 'hurt', label: '고장·파손' }, { k: 'lost', label: '없어짐' }];
  var LEVELS = [{ k: 'urgent', label: '급함' }, { k: 'normal', label: '보통' }, { k: 'low', label: '나중에' }];
  var FIX_ST = [{ k: 'open', label: '접수' }, { k: 'doing', label: '고치는 중' }, { k: 'done', label: '끝남' }];
  var FREQS = [{ k: '', label: '한 번만' }, { k: 'week', label: '매주' }, { k: 'two', label: '격주' }, { k: 'nth', label: '매달 같은 주·요일' }, { k: 'date', label: '매달 같은 날짜' }];
  var MAX_REPEAT = 53;
  var TASKS = { pre: ['의자와 책상 놓기', '마이크와 스피커 켜 보기', '화면 켜 보기', '냉난방 켜기'], post: ['의자와 책상 제자리로', '음향·영상 끄기', '쓰레기 치우기', '불 끄고 문 잠그기'] };

  /* --------------------------------------------------------------- utils */
  var _now = null, _n = 0;
  function now() { return _now ? new Date(_now.getTime()) : new Date(); }
  function setNow(v) { _now = v ? new Date(v) : null; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function str(v) { return typeof v === 'string' ? v : typeof v === 'number' && isFinite(v) ? String(v) : ''; }
  /* 한 줄 글과 여러 줄 글. 제어 문자를 빼고 길이를 자름 */
  function line(v, max) { return str(v).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim().slice(0, max || 200); }
  function memo(v, max) { return str(v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').slice(0, max || 3000); }
  function lines(v) { return memo(v, 20000).split('\n').map(function (s) { return s.trim(); }).filter(Boolean); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function uid(p) { _n = (_n + 1) % 1e6; return (p || 'x') + '_' + Date.now().toString(36) + _n.toString(36) + Math.random().toString(36).slice(2, 7); }
  function cleanId(v) { v = str(v); return /^[A-Za-z0-9_-]{1,64}$/.test(v) && !(v in {}) ? v : ''; }
  function int(v, lo, hi, d) { v = Math.round(Number(v)); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return isoOf(now()); }
  function nowIso() { return now().toISOString(); }
  function parseISO(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function isDate(s) { return typeof s === 'string' && /^(19|20)\d{2}-\d{2}-\d{2}$/.test(s) && isoOf(parseISO(s)) === s; }
  function isStamp(s) { return typeof s === 'string' && s.length < 40 && !isNaN(Date.parse(s)); }
  function addDays(s, n) { var d = parseISO(s); d.setDate(d.getDate() + n); return isoOf(d); }
  function daysTo(s) { return Math.round((parseISO(s) - parseISO(todayISO())) / 864e5); }
  function fmtMD(s) { if (!isDate(s)) return ''; var d = parseISO(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + WD[d.getDay()] + ')'; }
  function fmtLong(s) { return isDate(s) ? parseISO(s).getFullYear() + '년 ' + fmtMD(s) : ''; }
  function fmtShort(s) { if (!isDate(s)) return ''; var d = parseISO(s); return (d.getMonth() + 1) + '/' + d.getDate(); }
  function dayWord(s) { if (!isDate(s)) return ''; var n = daysTo(s); return n === 0 ? '오늘' : n === 1 ? '내일' : n === -1 ? '어제' : n > 0 ? n + '일 뒤' : -n + '일 전'; }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function touch(o) { o.updatedAt = nowIso(); return o; }
  /* 받침에 맞는 조사: josa('말씀', '을/를') → '말씀을' */
  function josa(w, pair) {
    w = String(w); var p = pair.split('/'), c = w.replace(/["'”’)\]]+$/, '').slice(-1).charCodeAt(0);
    if (c >= 0xAC00 && c <= 0xD7A3) return w + (((c - 0xAC00) % 28) ? p[0] : p[1]);
    if (c >= 48 && c <= 57) return w + (/[013678]/.test(String.fromCharCode(c)) ? p[0] : p[1]);
    return w + p[0] + '(' + p[1] + ')';
  }
  function label(list, k) { var h = list.filter(function (x) { return x.k === k; })[0]; return h ? h.label : ''; }
  function oneOf(v, list, d) { return list.some(function (x) { return (x.k == null ? x : x.k) === v; }) ? v : d; }
  function comma(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ------------------------------------------------------------ 시간 */
  function isTime(t) { return typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t); }
  function dayNo(d) { var p = d.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5); }
  function dayOf(n) { var d = new Date(n * 864e5); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function abs(date, time) { var t = time.split(':'); return dayNo(date) * 1440 + (+t[0]) * 60 + (+t[1]); }
  function fromAbs(n) { var d = Math.floor(n / 1440), m = n - d * 1440; return { date: dayOf(d), time: pad(Math.floor(m / 60)) + ':' + pad(m % 60) }; }
  function nowAbs() { var d = now(); return dayNo(isoOf(d)) * 1440 + d.getHours() * 60 + d.getMinutes(); }
  function shiftDays(d, n) { return dayOf(dayNo(d) + n); }
  /* 언제부터 언제까지: 7월 3일(금) 19:00~21:00 */
  function whenText(b) { return b.endDate && b.endDate !== b.date ? fmtMD(b.date) + ' ' + b.start + ' ~ ' + (dayNo(b.endDate) - dayNo(b.date) === 1 && b.end <= '06:00' ? '다음 날 ' : fmtMD(b.endDate) + ' ') + b.end : fmtMD(b.date) + ' ' + b.start + '~' + b.end; }
  function hoursText(b) { return b.endDate && b.endDate !== b.date ? b.start + '~' + (dayNo(b.endDate) - dayNo(b.date) === 1 ? '다음 날 ' : fmtShort(b.endDate) + ' ') + b.end : b.start + '~' + b.end; }

  /* ------------------------------------------------------------ 자료 모양 */
  function span(o, r) {
    o.date = isDate(r.date) ? r.date : todayISO(); o.start = isTime(r.start) ? r.start : '10:00'; o.end = isTime(r.end) ? r.end : ''; if (!o.end) { var e = fromAbs(abs(o.date, o.start) + 60); o.end = e.time; o.endDate = e.date; }
    else o.endDate = isDate(r.endDate) && r.endDate >= o.date ? r.endDate : o.date;
    /* 끝이 시작보다 이르면 다음 날로 봄 (송구영신 예배 23:00~01:00) */
    if (o.endDate === o.date && o.end <= o.start) o.endDate = shiftDays(o.date, 1); if (dayNo(o.endDate) - dayNo(o.date) > 31) o.endDate = shiftDays(o.date, 31); return o;
  }
  function plan(v) { var seen = {}; return arr(v).filter(isObj).map(function (p) { return { id: cleanId(p.id), qty: int(p.qty, 1, 9999, 1) }; }).filter(function (p) { if (!p.id || has(seen, p.id)) return false; seen[p.id] = 1; return true; }).slice(0, 40); }
  function task(t) { return { id: cleanId(t.id) || uid('t'), text: line(t.text, 120), when: t.when === 'post' ? 'post' : 'pre', done: t.done === true }; }
  function pics(v) { return arr(v).filter(isObj).map(function (p) { return { id: cleanId(p.id), at: isStamp(p.at) ? p.at : nowIso() }; }).filter(function (p) { return p.id; }).slice(0, 12); }
  function base(o, r) { o.createdAt = isStamp(r.createdAt) ? r.createdAt : nowIso(); o.updatedAt = isStamp(r.updatedAt) ? r.updatedAt : o.createdAt; if (r.sample === true) o.sample = true; return o; }
  function space(r) { r = isObj(r) ? r : {}; return base({ id: cleanId(r.id) || uid('s'), name: line(r.name, 40), building: line(r.building, 30), floor: line(r.floor, 20), cap: int(r.cap, 0, 99999, 0), amen: line(r.amen, 200), setup: oneOf(r.setup, SETUPS, ''), approve: r.approve !== false, parentId: cleanId(r.parentId), note: memo(r.note, 500).trim(), off: r.off === true }, r); }
  function book(r) {
    r = isObj(r) ? r : {}; return base(span({ id: cleanId(r.id) || uid('b'), spaceId: cleanId(r.spaceId), title: line(r.title, 80), dept: line(r.dept, 40), who: line(r.who, 40), phone: line(r.phone, 30), people: int(r.people, 0, 99999, 0), setup: oneOf(r.setup, SETUPS, ''), pre: int(r.pre, 0, 720, 0), post: int(r.post, 0, 720, 0), status: oneOf(r.status, STATUS, 'ok'), why: line(r.why, 200), memo: memo(r.memo, 1500).trim(), staff: line(r.staff, 60), plan: plan(r.plan), tasks: arr(r.tasks).filter(isObj).map(task).filter(function (t) { return t.text; }).slice(0, 40), series: cleanId(r.series), src: line(r.src, 90), notice: r.notice !== false }, r), r);
  }
  function item(r) { r = isObj(r) ? r : {}; return base({ id: cleanId(r.id) || uid('i'), name: line(r.name, 60), cat: CATS.indexOf(r.cat) >= 0 ? r.cat : '기타', total: int(r.total, 0, 99999, 1), loc: line(r.loc, 60), status: oneOf(r.status, ITEM_ST, 'ok'), note: memo(r.note, 500).trim() }, r); }
  function loan(r) {
    r = isObj(r) ? r : {}; var o = base({ id: cleanId(r.id) || uid('l'), itemId: cleanId(r.itemId), qty: int(r.qty, 1, 99999, 1), who: line(r.who, 40), dept: line(r.dept, 40), phone: line(r.phone, 30), bookId: cleanId(r.bookId), outAt: isStamp(r.outAt) ? r.outAt : nowIso(), due: isDate(r.due) ? r.due : todayISO(), pics: pics(r.pics), memo: memo(r.memo, 500).trim(), backs: [] }, r), left = o.qty;
    arr(r.backs).filter(isObj).forEach(function (b) { var q = Math.min(left, int(b.qty, 0, 99999, 0)); if (q < 1) return; left -= q; o.backs.push({ id: cleanId(b.id) || uid('k'), at: isStamp(b.at) ? b.at : nowIso(), qty: q, cond: oneOf(b.cond, CONDS, 'ok'), memo: line(b.memo, 200), pics: pics(b.pics) }); }); return o;
  }
  function car(r) { r = isObj(r) ? r : {}; return base({ id: cleanId(r.id) || uid('c'), name: line(r.name, 40), plate: line(r.plate, 20), seats: int(r.seats, 0, 99, 0), km: int(r.km, 0, 9999999, 0), note: memo(r.note, 500).trim(), off: r.off === true }, r); }
  function trip(r) { r = isObj(r) ? r : {}; return base(span({ id: cleanId(r.id) || uid('r'), carId: cleanId(r.carId), title: line(r.title, 80), place: line(r.place, 60), dept: line(r.dept, 40), driver: line(r.driver, 40), who: line(r.who, 40), phone: line(r.phone, 30), people: int(r.people, 0, 99, 0), status: oneOf(r.status, STATUS, 'ok'), why: line(r.why, 200), kmOut: int(r.kmOut, 0, 9999999, 0), kmIn: int(r.kmIn, 0, 9999999, 0), fuel: int(r.fuel, 0, 99999999, 0), memo: memo(r.memo, 1000).trim(), src: line(r.src, 90), log: line(r.log, 90) }, r), r); }
  function fix(r) { r = isObj(r) ? r : {}; return base({ id: cleanId(r.id) || uid('f'), kind: oneOf(r.kind, ['space', 'item', 'car', 'etc'], 'etc'), target: cleanId(r.target), title: line(r.title, 100), level: oneOf(r.level, LEVELS, 'normal'), status: oneOf(r.status, FIX_ST, 'open'), who: line(r.who, 40), cost: int(r.cost, 0, 999999999, 0), memo: memo(r.memo, 1500).trim(), pics: pics(r.pics), at: isStamp(r.at) ? r.at : nowIso(), doneAt: isStamp(r.doneAt) ? r.doneAt : '' }, r); }
  function mine(r) { r = isObj(r) ? r : {}; return { ref: cleanId(r.ref), title: line(r.title, 80), when: line(r.when, 80), place: line(r.place, 60), at: isStamp(r.at) ? r.at : nowIso() }; }
  function settings(s) {
    s = isObj(s) ? s : {}; var a = isObj(s.asker) ? s.asker : {}, from = int(s.from, 0, 23, 6), to = int(s.to, 1, 24, 22);
    return { me: line(s.me, 40), church: line(s.church, 60), onboarded: s.onboarded === true, theme: ['auto', 'dark', 'device'].indexOf(s.theme) >= 0 ? s.theme : 'auto', fontScale: [1, 1.12, 1.25, 1.4].indexOf(Number(s.fontScale)) >= 0 ? Number(s.fontScale) : 1.12, seasonMode: ['creation', 'general', 'fixed'].indexOf(s.seasonMode) >= 0 ? s.seasonMode : 'creation', lastBackupAt: isStamp(s.lastBackupAt) ? s.lastBackupAt : '', from: from, to: to > from + 3 ? to : Math.min(24, from + 4), asker: { who: line(a.who, 40), dept: line(a.dept, 40), phone: line(a.phone, 30) } };
  }
  function uniq(L) { var seen = {}; return L.filter(function (x) { if (has(seen, x.id)) return false; seen[x.id] = 1; return true; }); }
  function normalize(d) {
    d = isObj(d) ? d : {}; var L = function (k, f, max) { return uniq(arr(d[k]).filter(isObj).slice(0, max || 20000).map(f)); };
    var o = { app: 'church-space', v: 1, settings: settings(d.settings), spaces: L('spaces', space, 300), books: L('books', book), items: L('items', item, 3000), loans: L('loans', loan), cars: L('cars', car, 100), trips: L('trips', trip), fixes: L('fixes', fix), mine: arr(d.mine).map(mine).filter(function (m) { return m.ref; }).slice(-20), updatedAt: isStamp(d.updatedAt) ? d.updatedAt : '' };
    o.loans = o.loans.filter(function (l) { return byId(o.items, l.itemId); }); o.trips = o.trips.filter(function (t) { return byId(o.cars, t.carId); });
    o.books.forEach(function (b) { if (b.spaceId && !byId(o.spaces, b.spaceId)) b.spaceId = ''; });
    /* 스스로를 품거나 돌고 도는 공간은 풀어 둠 */
    o.spaces.forEach(function (s) { var p = s, n = 0; while (p && p.parentId && n++ < 20) { p = byId(o.spaces, p.parentId); if (p === s) { s.parentId = ''; break; } } if (n > 19 || (s.parentId && !byId(o.spaces, s.parentId))) s.parentId = ''; }); return o;
  }
  function emptyDB() { return normalize({}); }
  function hasData(db) { return db.spaces.length + db.items.length + db.cars.length + db.books.length > 0; }

  /* ------------------------------------------------------------ 찾기 */
  function spaceName(db, id) { var s = byId(db.spaces, id); return s ? s.name || '(이름 없는 공간)' : '공간 없음'; }
  function placeOf(s) { return [s.building, s.floor].filter(Boolean).join(' '); }
  function sortedSpaces(db, all) { var L = db.spaces.filter(function (s) { return all || !s.off; }); return L.sort(function (a, b) { return placeOf(a).localeCompare(placeOf(b), 'ko') || b.cap - a.cap || a.name.localeCompare(b.name, 'ko'); }); }
  function live(b) { return b.status === 'ok' || b.status === 'ask'; }
  function byTime(a, b) { return abs(a.date, a.start) - abs(b.date, b.start) || a.createdAt.localeCompare(b.createdAt); }
  function range(b) { return [abs(b.date, b.start), abs(b.endDate, b.end)]; }
  function wide(b) { var r = range(b); return [r[0] - (b.pre || 0), r[1] + (b.post || 0)]; }
  function touchDay(b, date) { var a = dayNo(date) * 1440, r = range(b); return r[0] < a + 1440 && r[1] > a; }
  function onDay(list, date) { return list.filter(function (b) { return live(b) && touchDay(b, date); }).sort(byTime); }
  /* 같은 자리를 나눠 쓰는 공간: 나 + 나를 품은 공간들 + 내가 품은 공간들 (칸막이로 나뉜 교육관 등) */
  function kin(db, id) {
    var out = {}, s = byId(db.spaces, id), n = 0, down = function (pid) { db.spaces.forEach(function (x) { if (x.parentId === pid && !has(out, x.id)) { out[x.id] = 1; down(x.id); } }); }; if (!s) return out; out[id] = 1;
    down(id); while (s && s.parentId && n++ < 20) { out[s.parentId] = 1; s = byId(db.spaces, s.parentId); } return out;
  }
  /* 겹치는 예약. hard = 확정된 것과 겹침, buf = 준비·정리 시간만 겹침 */
  function clashes(db, b, skip) {
    if (!b.spaceId) return []; var k = kin(db, b.spaceId), w = wide(b), r = range(b);
    return db.books.filter(function (x) { return x.id !== b.id && live(x) && has(k, x.spaceId) && !(skip && skip(x)); }).map(function (x) { var y = wide(x), q = range(x); if (!(w[0] < y[1] && y[0] < w[1])) return null; return { b: x, hard: x.status === 'ok', buf: !(r[0] < q[1] && q[0] < r[1]), near: x.spaceId !== b.spaceId }; }).filter(Boolean).sort(function (a, c) { return c.hard - a.hard || byTime(a.b, c.b); });
  }
  /* 지금 이 공간을 쓰고 있는 예약과 다음 예약 */
  function nowIn(db, id) { var k = kin(db, id), n = nowAbs(), L = db.books.filter(function (b) { return b.status === 'ok' && has(k, b.spaceId); }).sort(byTime); return { now: L.filter(function (b) { var r = range(b); return r[0] <= n && n < r[1]; })[0] || null, next: L.filter(function (b) { return range(b)[0] > n; })[0] || null }; }

  /* ------------------------------------------------------------ 반복 */
  function nthDate(date, i) { /* 같은 달 몇째 주 같은 요일. 다섯째 주가 없는 달은 건너뜀 */
    var d = parseISO(date), nth = Math.ceil(d.getDate() / 7), f = new Date(d.getFullYear(), d.getMonth() + i, 1), day = 1 + (d.getDay() - f.getDay() + 7) % 7 + (nth - 1) * 7, r = new Date(f.getFullYear(), f.getMonth(), day); return r.getMonth() === f.getMonth() ? isoOf(r) : '';
  }
  function repeatDates(date, freq, count) {
    var out = [], i, d = parseISO(date); count = int(count, 1, MAX_REPEAT, 1); if (!freq) return [date];
    for (i = 0; out.length < count && i < 200; i++) { var x = freq === 'week' ? shiftDays(date, i * 7) : freq === 'two' ? shiftDays(date, i * 14) : freq === 'nth' ? nthDate(date, i) : (function () { var r = new Date(d.getFullYear(), d.getMonth() + i, d.getDate()); return r.getDate() === d.getDate() ? isoOf(r) : ''; })(); if (x) out.push(x); } return out;
  }
  function repeatText(date, freq) { var d = parseISO(date), w = WD[d.getDay()] + '요일'; return freq === 'week' ? '매주 ' + w : freq === 'two' ? '격주 ' + w : freq === 'nth' ? '매달 ' + ['첫째', '둘째', '셋째', '넷째', '다섯째'][Math.ceil(d.getDate() / 7) - 1] + ' ' + w : freq === 'date' ? '매달 ' + d.getDate() + '일' : ''; }
  /* 한 예약 틀을 날짜마다 펼침 */
  function spread(b, freq, count) { var dates = repeatDates(b.date, freq, count), len = dayNo(b.endDate) - dayNo(b.date), sid = dates.length > 1 ? uid('g') : ''; return dates.map(function (d, i) { return book(Object.assign({}, JSON.parse(JSON.stringify(b)), { id: i ? '' : b.id, date: d, endDate: shiftDays(d, len), series: sid || b.series, tasks: b.tasks.map(function (t) { return { text: t.text, when: t.when }; }) })); }); }
  function seriesAfter(db, b) { return b.series ? db.books.filter(function (x) { return x.series === b.series && x.date >= b.date && live(x); }).sort(byTime) : [b]; }

  /* ------------------------------------------------------------ 비품 */
  function outQty(l) { return l.qty - l.backs.reduce(function (n, b) { return n + b.qty; }, 0); }
  function isOut(l) { return outQty(l) > 0; }
  function late(l) { return isOut(l) && l.due < todayISO(); }
  function lateDays(l) { return dayNo(todayISO()) - dayNo(l.due); }
  function lostQty(db, id) { return db.loans.reduce(function (n, l) { return n + (l.itemId === id ? l.backs.reduce(function (m, b) { return m + (b.cond === 'lost' ? b.qty : 0); }, 0) : 0); }, 0); }
  function usable(it) { return it.status === 'repair' || it.status === 'retire' ? 0 : it.total; }
  function inNow(db, it) { return Math.max(0, usable(it) - db.loans.reduce(function (n, l) { return n + (l.itemId === it.id ? outQty(l) : 0); }, 0)); }
  /* 그 시간에 남는 수: 나가 있는 것 + 다른 예약이 쓰기로 한 것. 예약에서 나간 대여는 한 번만 셈 */
  function freeAt(db, itemId, a, z, skipBook) {
    var it = byId(db.items, itemId); if (!it) return { free: 0, total: 0, used: 0, by: [] }; var used = 0, by = [], n = nowAbs(), outOf = {};
    db.loans.forEach(function (l) { if (l.itemId !== itemId) return; var q = outQty(l); if (!q) return; if (l.bookId) outOf[l.bookId] = (outOf[l.bookId] || 0) + q; if (l.bookId && l.bookId === skipBook) return; var d = new Date(l.outAt), s = dayNo(isoOf(d)) * 1440 + d.getHours() * 60 + d.getMinutes(), e = Math.max((dayNo(l.due) + 1) * 1440, late(l) ? n + 1 : 0); if (a < e && s < z) { used += q; by.push({ what: l.who || l.dept || '대여', qty: q }); } });
    db.books.forEach(function (b) { if (!live(b) || b.id === skipBook) return; var p = b.plan.filter(function (x) { return x.id === itemId; })[0], r; if (!p) return; r = wide(b); if (!(a < r[1] && r[0] < z)) return; var q = Math.max(0, p.qty - (outOf[b.id] || 0)); if (q) { used += q; by.push({ what: b.title || spaceName(db, b.spaceId), qty: q }); } });
    return { total: usable(it), used: used, free: usable(it) - used, by: by };
  }
  function shortages(db, b) { var w = wide(b); return b.plan.map(function (p) { var f = freeAt(db, p.id, w[0], w[1], b.id), it = byId(db.items, p.id); return it && f.free < p.qty ? { item: it, want: p.qty, free: Math.max(0, f.free), by: f.by } : null; }).filter(Boolean); }
  function lend(db, o) { var l = loan(o); db.loans.push(l); return l; }
  /* 돌려받기. 고장이면 수리 요청을, 없어졌으면 보유 수를 줄임 */
  function giveBack(db, l, o) {
    var q = Math.min(outQty(l), int(o.qty, 0, 99999, 0)), it = byId(db.items, l.itemId), res = { qty: q, fix: null }; if (q < 1) return res;
    l.backs.push({ id: uid('k'), at: o.at || nowIso(), qty: q, cond: oneOf(o.cond, CONDS, 'ok'), memo: line(o.memo, 200), pics: pics(o.pics) }); touch(l); if (!it) return res;
    if (o.cond === 'hurt') { res.fix = fix({ kind: 'item', target: it.id, title: it.name + (q > 1 ? ' ' + q + '개' : '') + ' 고장', memo: [o.memo, (l.dept || l.who) ? '쓴 곳: ' + (l.dept || l.who) : ''].filter(Boolean).join('\n'), pics: o.pics }); db.fixes.push(res.fix); if (it.total === 1) it.status = 'repair'; else if (it.status === 'ok') it.status = 'check'; touch(it); }
    if (o.cond === 'lost') { it.total = Math.max(0, it.total - q); touch(it); } return res;
  }
  /* 예약에 적은 비품을 한꺼번에 내줌. 이미 나간 만큼은 뺌 */
  function lendPlan(db, b) { var out = []; b.plan.forEach(function (p) { if (!byId(db.items, p.id)) return; var had = db.loans.filter(function (l) { return l.bookId === b.id && l.itemId === p.id; }).reduce(function (n, l) { return n + l.qty; }, 0), q = p.qty - had; if (q > 0) out.push(lend(db, { itemId: p.id, qty: q, who: b.who, dept: b.dept, phone: b.phone, bookId: b.id, due: b.endDate, outAt: nowIso() })); }); return out; }

  /* ------------------------------------------------------------ 차량 */
  function tripClash(db, t) { var r = range(t); return db.trips.filter(function (x) { if (x.id === t.id || !live(x)) return false; var q = range(x); return r[0] < q[1] && q[0] < r[1] && (x.carId === t.carId || (t.driver && x.driver === t.driver)); }).map(function (x) { return { t: x, car: x.carId === t.carId, hard: x.status === 'ok' }; }); }
  function tripKm(t) { return t.kmIn > t.kmOut && t.kmOut ? t.kmIn - t.kmOut : 0; }
  function needKm(t) { return t.status === 'ok' && !t.kmIn && range(t)[1] < nowAbs(); }
  function carKm(db, id) { var c = byId(db.cars, id); return db.trips.reduce(function (n, t) { return t.carId === id ? Math.max(n, t.kmIn, t.kmOut) : n; }, c ? c.km : 0); }
  function closeTrip(db, t, o) { t.kmOut = int(o.kmOut, 0, 9999999, 0); t.kmIn = int(o.kmIn, 0, 9999999, 0); t.fuel = int(String(o.fuel || '').replace(/\D/g, ''), 0, 99999999, 0); if (o.driver != null) t.driver = line(o.driver, 40); if (o.memo != null) t.memo = memo(o.memo, 1000).trim(); touch(t); return t; }
  function carMonth(db, id, ym) { var L = db.trips.filter(function (t) { return t.carId === id && t.status === 'ok' && t.date.slice(0, 7) === ym; }); return { n: L.length, km: L.reduce(function (n, t) { return n + tripKm(t); }, 0), fuel: L.reduce(function (n, t) { return n + t.fuel; }, 0) }; }

  /* ------------------------------------------------------------ 수리 */
  function targetName(db, f) { var x = f.kind === 'space' ? byId(db.spaces, f.target) : f.kind === 'item' ? byId(db.items, f.target) : f.kind === 'car' ? byId(db.cars, f.target) : null; return x ? x.name : ''; }
  function fixes(db, all) { var lv = { urgent: 0, normal: 1, low: 2 }; return db.fixes.filter(function (f) { return all || f.status !== 'done'; }).sort(function (a, b) { return (a.status === 'done') - (b.status === 'done') || lv[a.level] - lv[b.level] || a.at.localeCompare(b.at); }); }
  function setFix(db, f, st) { f.status = st; f.doneAt = st === 'done' ? nowIso() : ''; touch(f); var it = f.kind === 'item' && byId(db.items, f.target); if (it && st === 'done' && !db.fixes.some(function (x) { return x !== f && x.kind === 'item' && x.target === it.id && x.status !== 'done'; }) && (it.status === 'repair' || it.status === 'check')) { it.status = 'ok'; touch(it); } }

  /* ------------------------------------------------------------ 오늘 챙길 일 */
  function todo(db) {
    var t = todayISO(), n = nowAbs(), out = [];
    db.books.filter(function (b) { return b.status === 'ask' && range(b)[1] > n; }).sort(byTime).forEach(function (b) { out.push({ k: 'ask', b: b }); });
    db.trips.filter(function (b) { return b.status === 'ask' && range(b)[1] > n; }).sort(byTime).forEach(function (b) { out.push({ k: 'trip-ask', t: b }); });
    db.loans.filter(late).sort(function (a, b) { return a.due < b.due ? -1 : 1; }).forEach(function (l) { out.push({ k: 'late', l: l }); });
    db.loans.filter(function (l) { return isOut(l) && l.due === t; }).forEach(function (l) { out.push({ k: 'due', l: l }); });
    fixes(db).filter(function (f) { return f.level === 'urgent'; }).forEach(function (f) { out.push({ k: 'fix', f: f }); });
    db.trips.filter(function (x) { return needKm(x) && dayNo(t) - dayNo(x.date) < 15; }).forEach(function (x) { out.push({ k: 'km', t: x }); });
    db.books.filter(function (b) { return b.status === 'ok' && b.plan.length && touchDay(b, t); }).forEach(function (b) { var s = shortages(db, b); if (s.length) out.push({ k: 'short', b: b, s: s }); }); return out;
  }
  function weekOf(date) { var d = parseISO(date), s = shiftDays(date, -d.getDay()), out = []; for (var i = 0; i < 7; i++) out.push(shiftDays(s, i)); return out; }

  Object.assign(SP, {
    WD: WD, STATUS: STATUS, SETUPS: SETUPS, ITEM_ST: ITEM_ST, CATS: CATS, CONDS: CONDS, LEVELS: LEVELS, FIX_ST: FIX_ST, FREQS: FREQS, TASKS: TASKS, MAX_REPEAT: MAX_REPEAT,
    now: now, setNow: setNow, esc: esc, has: has, isObj: isObj, arr: arr, str: str, line: line, memo: memo, lines: lines, pad: pad, uid: uid, cleanId: cleanId, int: int, isoOf: isoOf, todayISO: todayISO, nowIso: nowIso, parseISO: parseISO, isDate: isDate, isStamp: isStamp, addDays: addDays, daysTo: daysTo, fmtMD: fmtMD, fmtLong: fmtLong, fmtShort: fmtShort, dayWord: dayWord, byId: byId, touch: touch, josa: josa,
    label: label, oneOf: oneOf, comma: comma, isTime: isTime, dayNo: dayNo, dayOf: dayOf, abs: abs, fromAbs: fromAbs, nowAbs: nowAbs, shiftDays: shiftDays, whenText: whenText, hoursText: hoursText,
    space: space, book: book, item: item, loan: loan, car: car, trip: trip, fix: fix, task: task, mine: mine, settings: settings, normalize: normalize, emptyDB: emptyDB, hasData: hasData,
    spaceName: spaceName, placeOf: placeOf, sortedSpaces: sortedSpaces, live: live, byTime: byTime, range: range, wide: wide, touchDay: touchDay, onDay: onDay, kin: kin, clashes: clashes, nowIn: nowIn, repeatDates: repeatDates, repeatText: repeatText, spread: spread, seriesAfter: seriesAfter,
    outQty: outQty, isOut: isOut, late: late, lateDays: lateDays, lostQty: lostQty, usable: usable, inNow: inNow, freeAt: freeAt, shortages: shortages, lend: lend, giveBack: giveBack, lendPlan: lendPlan,
    tripClash: tripClash, tripKm: tripKm, needKm: needKm, carKm: carKm, closeTrip: closeTrip, carMonth: carMonth, targetName: targetName, fixes: fixes, setFix: setFix, todo: todo, weekOf: weekOf
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);

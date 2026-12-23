/* =========================================================================
   교회 재정 1.0 — core (순수 로직: DOM 없음, Node 테스트 가능)
   헌금(gives)·지출(exps)·기금 옮김(moves)은 따로 두고, 장부 줄과 잔액은 늘 여기서 셈합니다.
   장부에 오른 것은 지우지 않고 까닭을 적어 취소합니다. 고침·취소·마감은 logs에 남습니다.
   주민등록번호는 받지도, 담지도 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var FN = root.FN = root.FN || {};

  /* ------------------------------------------------------------ constants */
  var NOTES = [50000, 10000, 5000, 1000, 500, 100, 50, 10];
  var SERVICES = ['주일 1부', '주일 2부', '주일 3부', '주일 오후', '수요예배', '금요기도회', '새벽', '기타'];
  var METHODS = [{ k: 'cash', label: '현금' }, { k: 'bank', label: '계좌이체' }, { k: 'check', label: '수표' }, { k: 'card', label: '카드' }];
  var XSTATES = [{ k: 'ask', label: '청구', cls: 'due' }, { k: 'ok', label: '승인', cls: 'new' }, { k: 'paid', label: '지급', cls: 'ok' }, { k: 'no', label: '돌려보냄', cls: 'rest' }];
  var CATS = [
    ['in', 'tithe', '십일조', 1, 'general'], ['in', 'sunday', '주일헌금', 1, 'general'], ['in', 'thanks', '감사헌금', 1, 'general'], ['in', 'season', '절기헌금', 1, 'general'],
    ['in', 'mission', '선교헌금', 1, 'mission'], ['in', 'relief', '구제헌금', 1, 'relief'], ['in', 'build', '건축헌금', 1, 'build'], ['in', 'edu', '교육부 후원', 1, 'general'],
    ['in', 'fee', '행사 참가비', 0, 'general'], ['in', 'meal', '식대·실비', 0, 'general'], ['in', 'interest', '이자·기타 수입', 0, 'general'],
    ['out', 'x-worship', '예배·찬양', 0, 'general'], ['out', 'x-edu', '교육부', 0, 'general'], ['out', 'x-mission', '선교', 0, 'mission'], ['out', 'x-relief', '구제', 0, 'relief'],
    ['out', 'x-staff', '사례·인건비', 0, 'general'], ['out', 'x-office', '행정·사무', 0, 'general'], ['out', 'x-building', '시설·관리', 0, 'general'], ['out', 'x-event', '행사', 0, 'general'],
    ['out', 'x-build', '건축', 0, 'build'], ['out', 'x-etc', '기타 지출', 0, 'general']
  ];
  var FUNDS = [['general', '일반회계'], ['build', '건축기금'], ['mission', '선교기금'], ['relief', '구제기금']];
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var E_LIMIT = 300000000; /* 앞해 발급 합계가 이만큼이면 전자기부금영수증 */

  /* --------------------------------------------------------------- utils */
  var _now = null;
  function now() { return _now ? new Date(_now.getTime()) : new Date(); }
  function setNow(d) { _now = d ? new Date(d) : null; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var seq = 0;
  function uid(p) { seq += 1; return (p || 'id') + '_' + Date.now().toString(36) + seq.toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function str(v, max) { return (typeof v === 'string' || typeof v === 'number' ? String(v) : '').replace(/\u0000/g, '').slice(0, max || 200); }
  /* 주민등록번호 모양은 어느 칸에 적어도 담지 않음 */
  function noRRN(s) { return s.replace(/(^|\D)\d{6}\s*[-–]\s*[1-8]\d{6}(?!\d)/g, '$1(주민번호 뺌)').replace(/(^|\D)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[1-4]\d{6}(?!\d)/g, '$1(주민번호 뺌)'); }
  function text(v, max) { return noRRN(str(v, max || 200)).trim(); }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function arr(v, max) { return Array.isArray(v) ? v.slice(0, max || 5000) : []; }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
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
  function stamp(v) { if (typeof v !== 'string') return ''; var t = new Date(v).getTime(); return isNaN(t) ? '' : new Date(t).toISOString(); }
  function nowIso() { return now().toISOString(); }
  function touch(o) { o.updatedAt = nowIso(); return o; }
  function fmtMD(s) { var d = parseISO(dayOf(s)); return d ? (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')' : ''; }
  function fmtFull(s) { var d = parseISO(dayOf(s)); return d ? d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일' : ''; }
  function fmtShort(s) { var d = parseISO(dayOf(s)); return d ? (d.getMonth() + 1) + '/' + d.getDate() : ''; }
  function fmtShortW(s) { var d = parseISO(dayOf(s)); return d ? (d.getMonth() + 1) + '/' + d.getDate() + '(' + WD[d.getDay()] + ')' : ''; }
  function fmtDot(s) { return dayOf(s).replace(/-/g, '.'); }
  function relDay(s) { var n = daysBetween(todayISO(), dayOf(s)); if (n === 0) return '오늘'; if (n === 1) return '내일'; if (n === -1) return '어제'; return n > 1 ? n + '일 뒤' : (-n) + '일 전'; }
  function amount(v) { var n = typeof v === 'number' ? v : Number(String(v == null ? '' : v).replace(/[,\s원₩]/g, '') || 0); if (!isFinite(n) || n <= 0) return 0; return Math.min(Math.round(n), 1e12); }
  function comma(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function won(n) { n = Math.round(Number(n) || 0); return (n < 0 ? '−' : '') + comma(Math.abs(n)) + '원'; }
  function bare(s) { return String(s || '').replace(/\s/g, '').toLowerCase(); }
  function lastSunday(iso) { var d = parseISO(iso || todayISO()); return addDays(isoOf(d), -d.getDay()); }
  function labelIn(list, k) { for (var i = 0; i < list.length; i++) if (list[i].k === k) return list[i].label; return ''; }
  function infoIn(list, k) { for (var i = 0; i < list.length; i++) if (list[i].k === k) return list[i]; return list[0]; }
  function hash(s) {
    var a = 0xdeadbeef, b = 0x41c6ce57;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  /* 이름의 직분은 견줄 때 뺌 */
  function nameKey(s) { return bare(s).replace(/\(.*?\)/g, '').replace(/(담임목사|목사|전도사|장로|권사|안수집사|집사|성도|청년|학생|사모|님)+$/, ''); }
  function mask(name) { var n = nameKey(name); return n.length < 2 ? '○' : n.length === 2 ? n[0] + '○' : n[0] + new Array(n.length - 1).join('○') + n[n.length - 1]; }
  function maskAcct(s) { return String(s || '').replace(/\d(?=(?:\D*\d){4})/g, '•'); }
  /* 금액을 한글로 (결의서) */
  function koreanWon(n) {
    n = amount(n); if (!n) return '영원'; var D = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'], U = ['', '십', '백', '천'], B = ['', '만', '억', '조'], out = '', g = 0;
    while (n > 0) { var part = n % 10000, s = ''; for (var i = 0; i < 4; i++) { var d = Math.floor(part / Math.pow(10, i)) % 10; if (d) s = D[d] + U[i] + s; } if (s) out = s + B[g] + out; n = Math.floor(n / 10000); g++; }
    return out + '원';
  }

  /* 회계연도: 시작 달이 7월 이후면 그 달부터 다음 해로 셈 */
  function fiscalYearOf(iso, startMonth) { var d = parseISO(iso) || now(), y = d.getFullYear(), m = d.getMonth() + 1, s = startMonth || 1; if (s === 1) return y; return s >= 7 ? (m >= s ? y + 1 : y) : (m >= s ? y : y - 1); }
  function yearRange(y, startMonth) { var s = startMonth || 1, a = s >= 7 ? y - 1 : y; if (s === 1) return { from: y + '-01-01', to: y + '-12-31' }; var from = a + '-' + pad(s) + '-01'; return { from: from, to: addDays((a + 1) + '-' + pad(s) + '-01', -1) }; }
  function fy(db, iso) { return fiscalYearOf(iso, db.settings.fyStart); }

  /* --------------------------------------------------------------- 스키마 */
  function emptyDB() {
    return {
      app: 'church-finance', version: 1,
      settings: {
        church: '', pastor: '', treasurer: '', regNo: '', addr: '', law: '「법인세법 시행령」 제39조제1항제1호마목', mode: 'all', me: '', services: SERVICES.slice(), counters: [],
        fyStart: 1, year: fiscalYearOf(todayISO(), 1), openDate: '', theme: 'auto', fontScale: 1, seasonMode: 'creation', lock: { enabled: false, hash: '', salt: '', after: 5 }, lastBackupAt: '', onboarded: false
      },
      cats: CATS.map(function (c) { return { id: c[1], kind: c[0], name: c[2], deduct: !!c[3], fund: c[4], hidden: false }; }),
      funds: FUNDS.map(function (f) { return { id: f[0], name: f[1], opening: 0, hidden: false }; }),
      people: [], gives: [], exps: [], moves: [], counts: [], banks: [], pledges: [], budgets: {}, plans: {}, closes: {}, receipts: [], logs: [], updatedAt: ''
    };
  }
  function normVoid(v) { return isObj(v) && stamp(v.at) ? { at: stamp(v.at), why: text(v.why, 200) || '까닭 없음' } : null; }
  function normPerson(r) { if (!isObj(r)) return null; var n = text(r.name, 40); if (!n) return null; return { id: cleanId(r.id) || uid('p'), name: n, no: text(r.no, 12), group: text(r.group, 40), addr: text(r.addr, 200), note: text(r.note, 300), active: r.active !== false, updatedAt: stamp(r.updatedAt) }; }
  function normGive(r) {
    if (!isObj(r) || !isDate(r.date) || !amount(r.amt)) return null; var who = cleanId(r.who);
    return { id: cleanId(r.id) || uid('g'), date: r.date, svc: text(r.svc, 30), cat: cleanId(r.cat) || 'sunday', who: who, guest: who ? '' : text(r.guest, 40), amt: amount(r.amt), method: oneOf(r.method, METHODS, 'cash'), fund: cleanId(r.fund) || 'general', note: text(r.note, 200), countId: cleanId(r.countId), 'void': normVoid(r['void']), createdAt: stamp(r.createdAt), updatedAt: stamp(r.updatedAt) };
  }
  function normLine(r) { if (!isObj(r)) return null; var t = text(r.text, 100), a = amount(r.amt); return t || a ? { text: t, amt: a } : null; }
  function normExp(r) {
    if (!isObj(r) || !isDate(r.date)) return null; var lines = arr(r.lines, 40).map(normLine).filter(Boolean), amt = lines.length ? lines.reduce(function (n, l) { return n + l.amt; }, 0) : amount(r.amt); if (!amt) return null;
    var st = oneOf(r.state, XSTATES, 'ask');
    return { id: cleanId(r.id) || uid('x'), no: text(r.no, 20), date: r.date, title: text(r.title, 100) || '지출', cat: cleanId(r.cat) || 'x-etc', fund: cleanId(r.fund) || 'general', lines: lines, amt: amt, payee: text(r.payee, 60), acct: str(r.acct, 60).replace(/(^|\D)\d{6}-[1-8]\d{6}(?!\d)/g, '$1(주민번호 뺌)').trim(), by: text(r.by, 40), state: st, okBy: text(r.okBy, 40), okAt: dayOf(str(r.okAt)), paidAt: st === 'paid' ? dayOf(str(r.paidAt)) || r.date : '', method: oneOf(r.method, METHODS, 'bank'), receipt: r.receipt === true, noReceipt: text(r.noReceipt, 100), photos: arr(r.photos, 40).map(function (p) { return isObj(p) && cleanId(p.id) ? { id: p.id, at: stamp(p.at) } : null; }).filter(Boolean), note: text(r.note, 300), src: str(r.src, 100), 'void': normVoid(r['void']), createdAt: stamp(r.createdAt), updatedAt: stamp(r.updatedAt) };
  }
  function normMove(r) { if (!isObj(r) || !isDate(r.date) || !amount(r.amt) || !cleanId(r.from) || !cleanId(r.to) || r.from === r.to) return null; return { id: cleanId(r.id) || uid('m'), date: r.date, from: r.from, to: r.to, amt: amount(r.amt), note: text(r.note, 200), 'void': normVoid(r['void']), createdAt: stamp(r.createdAt), updatedAt: stamp(r.updatedAt) }; }
  function normCash(c) { var o = {}; NOTES.forEach(function (n) { var v = isObj(c) ? Math.floor(Number(c[n])) : 0; o[n] = isFinite(v) && v > 0 ? Math.min(v, 100000) : 0; }); return o; }
  function normItem(r) { if (!isObj(r) || !amount(r.amt)) return null; var who = cleanId(r.who); return { id: cleanId(r.id) || uid('i'), who: who, guest: who ? '' : text(r.guest, 40), no: text(r.no, 12), cat: cleanId(r.cat) || 'sunday', amt: amount(r.amt), method: r.method === 'check' ? 'check' : 'cash' }; }
  function normSheet(r) { r = isObj(r) ? r : {}; return { by: text(r.by, 40), cash: normCash(r.cash), check: amount(r.check), items: uniq(arr(r.items, 1000).map(normItem)), at: stamp(r.at) }; }
  function normCount(r) {
    if (!isObj(r) || !isDate(r.date)) return null; var sh = arr(r.sheets, 2).map(normSheet); while (sh.length < 2) sh.push(normSheet({}));
    return { id: cleanId(r.id) || uid('c'), date: r.date, svc: text(r.svc, 30) || SERVICES[0], sheets: sh, pick: r.pick === 1 ? 1 : 0, state: r.state === 'done' ? 'done' : 'open', doneAt: stamp(r.doneAt), why: text(r.why, 200), bankAt: dayOf(str(r.bankAt)), sentAt: stamp(r.sentAt), createdAt: stamp(r.createdAt), updatedAt: stamp(r.updatedAt) };
  }
  function normBank(r) { if (!isObj(r) || !isDate(r.date)) return null; var a = Math.round(Number(r.amt)); if (!isFinite(a) || !a || Math.abs(a) > 1e12) return null; return { id: cleanId(r.id) || uid('k'), key: str(r.key, 60), date: r.date, amt: a, text: text(r.text, 120), links: arr(r.links, 60).filter(function (l) { return isObj(l) && /^(give|exp|count)$/.test(l.k) && cleanId(l.id); }).map(function (l) { return { k: l.k, id: l.id }; }), skip: text(r.skip, 100) }; }
  function normPledge(r) { if (!isObj(r) || !amount(r.target)) return null; return { id: cleanId(r.id) || uid('d'), year: Math.round(Number(r.year)) || now().getFullYear(), who: cleanId(r.who), fund: cleanId(r.fund) || 'build', label: text(r.label, 60), target: amount(r.target), note: text(r.note, 200) }; }
  function normReceipt(r) { if (!isObj(r) || !cleanId(r.who)) return null; return { id: cleanId(r.id) || uid('r'), no: text(r.no, 20), year: Math.round(Number(r.year)) || 0, who: r.who, name: text(r.name, 40), amt: amount(r.amt), n: Math.max(0, Math.round(Number(r.n)) || 0), at: stamp(r.at), again: Math.max(0, Math.round(Number(r.again)) || 0) }; }
  function normLog(r) { if (!isObj(r) || !stamp(r.at)) return null; return { id: cleanId(r.id) || uid('l'), at: stamp(r.at), act: text(r.act, 20), ref: cleanId(r.ref), what: text(r.what, 300), why: text(r.why, 200) }; }
  function uniq(list) { var seen = Object.create(null); return list.filter(function (x) { if (!x || seen[x.id]) return false; seen[x.id] = true; return true; }); }
  function yearMap(o, f) { var out = {}; if (isObj(o)) Object.keys(o).forEach(function (y) { if (/^20\d{2}$/.test(y)) { var v = f(o[y]); if (v) out[y] = v; } }); return out; }
  function amtMap(m) { if (!isObj(m)) return null; var o = {}; Object.keys(m).forEach(function (k) { if (cleanId(k) && m[k] != null) o[k] = amount(m[k]); }); return o; }
  function normalize(raw) {
    var db = emptyDB(); if (!isObj(raw)) return db; var s = isObj(raw.settings) ? raw.settings : {}, t = db.settings;
    ['church', 'pastor', 'treasurer', 'me'].forEach(function (k) { t[k] = text(s[k], 60); }); t.regNo = str(s.regNo, 30).trim(); t.addr = text(s.addr, 200); if (typeof s.law === 'string') t.law = text(s.law, 120);
    t.mode = s.mode === 'counter' ? 'counter' : 'all'; t.fyStart = [1, 3, 12].indexOf(s.fyStart) >= 0 ? s.fyStart : 1; t.year = s.year >= 2000 && s.year < 2200 ? Math.round(s.year) : fiscalYearOf(todayISO(), t.fyStart); t.openDate = isDate(s.openDate) ? s.openDate : '';
    var sv = arr(s.services, 20).map(function (x) { return text(x, 30); }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }); if (sv.length) t.services = sv;
    t.counters = arr(s.counters, 40).map(function (x) { return text(x, 40); }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    t.theme = ['auto', 'light', 'dark', 'device'].indexOf(s.theme) >= 0 ? s.theme : 'auto'; t.fontScale = [1, 1.12, 1.25, 1.4].indexOf(s.fontScale) >= 0 ? s.fontScale : 1; t.seasonMode = ['creation', 'general', 'fixed'].indexOf(s.seasonMode) >= 0 ? s.seasonMode : 'creation';
    if (isObj(s.lock) && s.lock.enabled === true && str(s.lock.hash) && str(s.lock.salt)) t.lock = { enabled: true, hash: str(s.lock.hash), salt: str(s.lock.salt), after: [1, 5, 15, 60].indexOf(s.lock.after) >= 0 ? s.lock.after : 5 };
    t.lastBackupAt = stamp(s.lastBackupAt); t.onboarded = s.onboarded === true;
    if (Array.isArray(raw.funds)) { var f = uniq(arr(raw.funds, 40).map(function (r) { return isObj(r) && cleanId(r.id) && text(r.name, 30) ? { id: r.id, name: text(r.name, 30), opening: Math.round(Number(r.opening)) || 0, hidden: r.hidden === true } : null; })); if (f.length) db.funds = f; }
    if (Array.isArray(raw.cats)) { var c = uniq(arr(raw.cats, 120).map(function (r) { return isObj(r) && cleanId(r.id) && text(r.name, 30) ? { id: r.id, kind: r.kind === 'out' ? 'out' : 'in', name: text(r.name, 30), deduct: r.kind !== 'out' && r.deduct === true, fund: byId(db.funds, r.fund) ? r.fund : db.funds[0].id, hidden: r.hidden === true } : null; })); if (c.length) db.cats = c; }
    var L = function (k, fn, max) { db[k] = uniq(arr(raw[k], max || 50000).map(fn)); };
    L('people', normPerson, 5000); L('gives', normGive); L('exps', normExp); L('moves', normMove); L('counts', normCount); L('banks', normBank); L('pledges', normPledge, 5000); L('receipts', normReceipt, 20000); L('logs', normLog, 50000);
    /* 없는 항목·기금·사람을 가리키면 바로잡음: 금액은 버리지 않음 */
    var fund = function (id, cat) { if (byId(db.funds, id)) return id; var q = byId(db.cats, cat); return q ? q.fund : db.funds[0].id; }, cat = function (id, kind) { var q = byId(db.cats, id); if (q && q.kind === kind) return id; q = db.cats.filter(function (z) { return z.kind === kind; }); return q.length ? q[q.length - 1].id : id; };
    db.gives.forEach(function (g) { g.cat = cat(g.cat, 'in'); g.fund = fund(g.fund, g.cat); if (g.who && !byId(db.people, g.who)) { g.who = ''; g.guest = g.guest || '이름 모름'; } });
    db.exps.forEach(function (x) { x.cat = cat(x.cat, 'out'); x.fund = fund(x.fund, x.cat); });
    db.moves = db.moves.filter(function (m) { return byId(db.funds, m.from) && byId(db.funds, m.to); });
    db.budgets = yearMap(raw.budgets, amtMap); db.plans = yearMap(raw.plans, amtMap);
    db.closes = yearMap(raw.closes, function (v) { return isObj(v) && stamp(v.at) ? { at: stamp(v.at), by: text(v.by, 40), funds: isObj(v.funds) ? Object.keys(v.funds).reduce(function (o, k) { if (cleanId(k)) o[k] = Math.round(Number(v.funds[k])) || 0; return o; }, {}) : {}, 'in': amount(v['in']), out: amount(v.out) } : null; });
    db.updatedAt = stamp(raw.updatedAt); return db;
  }
  function hasData(db) { return !!(db.gives.length || db.exps.length || db.counts.length || db.people.length || db.moves.length || db.funds.some(function (f) { return f.opening; })); }

  /* ---------------------------------------------------------------- 이름표 */
  function catName(db, id) { var c = byId(db.cats, id); return c ? c.name : '항목 없음'; }
  function fundName(db, id) { var f = byId(db.funds, id); return f ? f.name : '기금 없음'; }
  function catsOf(db, kind, keep) { return db.cats.filter(function (c) { return c.kind === kind && (!c.hidden || c.id === keep); }); }
  function fundsOf(db, keep) { return db.funds.filter(function (f) { return !f.hidden || f.id === keep; }); }
  function personName(db, id) { var p = byId(db.people, id); return p ? p.name : ''; }
  function whoOf(db, g) { return g.who ? personName(db, g.who) : g.guest || '무기명'; }
  function log(db, act, ref, what, why) { db.logs.push({ id: uid('l'), at: nowIso(), act: act, ref: ref || '', what: text(what, 300), why: text(why, 200) }); }

  /* ---------------------------------------------------------------- 마감 */
  function isClosed(db, iso) { return !!db.closes[fy(db, iso)]; }

  /* ---------------------------------------------------------------- 장부 줄과 잔액 */
  /* 한 줄: {k:'give'|'exp'|'move', id, date, in, out, title, sub, void} */
  function rows(db, o) {
    o = o || {}; var L = [];
    db.gives.forEach(function (g) { L.push({ k: 'give', id: g.id, o: g, date: g.date, 'in': g.amt, out: 0, fund: g.fund, cat: g.cat, title: catName(db, g.cat), sub: whoOf(db, g), at: g.createdAt, 'void': g['void'] }); });
    db.exps.forEach(function (x) { if (x.state === 'paid') L.push({ k: 'exp', id: x.id, o: x, date: x.paidAt, 'in': 0, out: x.amt, fund: x.fund, cat: x.cat, title: x.title, sub: catName(db, x.cat), at: x.createdAt, 'void': x['void'] }); });
    db.moves.forEach(function (m) {
      var t = { k: 'move', id: m.id, o: m, date: m.date, cat: '', title: '기금 옮김', sub: fundName(db, m.from) + ' → ' + fundName(db, m.to), at: m.createdAt, 'void': m['void'] };
      if (o.fund) { if (m.from === o.fund) L.push(Object.assign({}, t, { 'in': 0, out: m.amt, fund: m.from })); if (m.to === o.fund) L.push(Object.assign({}, t, { 'in': m.amt, out: 0, fund: m.to })); }
      else L.push(Object.assign({}, t, { 'in': 0, out: 0, fund: '', moved: m.amt }));
    });
    L = L.filter(function (r) { return (!o.fund || r.fund === o.fund) && (!o.from || r.date >= o.from) && (!o.to || r.date <= o.to) && (o.voids || !r['void']); });
    return L.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.k === 'exp') - (b.k === 'exp') || (a.at < b.at ? -1 : a.at > b.at ? 1 : 0); });
  }
  function balance(db, o) {
    o = o || {}; var n = db.funds.reduce(function (s, f) { return s + (!o.fund || f.id === o.fund ? f.opening : 0); }, 0), end = o.to || '9999';
    db.gives.forEach(function (g) { if (!g['void'] && g.date <= end && (!o.fund || g.fund === o.fund)) n += g.amt; });
    db.exps.forEach(function (x) { if (!x['void'] && x.state === 'paid' && x.paidAt <= end && (!o.fund || x.fund === o.fund)) n -= x.amt; });
    if (o.fund) db.moves.forEach(function (m) { if (!m['void'] && m.date <= end) { if (m.from === o.fund) n -= m.amt; if (m.to === o.fund) n += m.amt; } });
    return n;
  }
  /* 통장 화면: 여러 헌금이 든 예배는 한 줄로 묶음 (누가 얼마인지는 눌러서) */
  function passbook(db, o) {
    o = o || {}; var all = rows(db, { fund: o.fund }), out = [], run = balanceStart(db, o.fund), map = Object.create(null);
    all.forEach(function (r) {
      if (r.k === 'give') { var key = r.date + '|' + r.o.svc + '|' + (r.o.method === 'bank' ? 'b' : 'c'), h = map[key]; run += r['in']; if (h) { h['in'] += r['in']; h.n++; h.bal = run; return; } h = { k: 'gives', date: r.date, svc: r.o.svc, bank: r.o.method === 'bank', 'in': r['in'], out: 0, n: 1, title: (r.o.svc || '헌금') + (r.o.svc ? ' 헌금' : '') + (r.o.method === 'bank' ? ' (이체)' : ''), sub: '', bal: run }; map[key] = h; out.push(h); }
      else { run += r['in'] - r.out; out.push(Object.assign({}, r, { bal: run })); }
    });
    /* 묶은 줄 뒤에 끼어든 것이 있어도 남은 금액이 차례대로 이어지게 다시 셈 */
    run = balanceStart(db, o.fund); out.forEach(function (r) { run += r['in'] - r.out; r.bal = run; if (r.k === 'gives') r.sub = r.n + '건'; });
    return out;
  }
  /* 한 줄씩 다 보는 장부. 남은 돈은 앞 기간에서 이어짐 */
  function passbookFull(db, o) { var run = o.from ? balance(db, { fund: o.fund, to: addDays(o.from, -1) }) : balanceStart(db, o.fund), L = rows(db, o); L.open = run; L.forEach(function (r) { if (!r['void']) run += r['in'] - r.out; r.bal = run; }); L.close = run; return L; }
  /* 영수증에는 직분을 뺀 이름만 */
  function receiptName(s) { s = String(s || '').replace(/\(.*?\)/g, '').trim(); return s.replace(/\s+(담임목사|목사|전도사|장로|권사|안수집사|집사|성도|청년|학생|사모)$/, ''); }
  function balanceStart(db, fund) { return db.funds.reduce(function (s, f) { return s + (!fund || f.id === fund ? f.opening : 0); }, 0); }

  /* ---------------------------------------------------------------- 모으기 */
  function live(l) { return l.filter(function (x) { return !x['void']; }); }
  function sum(l) { return l.reduce(function (n, x) { return n + x.amt; }, 0); }
  function givesIn(db, a, b) { return live(db.gives).filter(function (g) { return g.date >= a && g.date <= b; }); }
  function paidIn(db, a, b) { return live(db.exps).filter(function (x) { return x.state === 'paid' && x.paidAt >= a && x.paidAt <= b; }); }
  function byCat(db, list, kind) { var m = Object.create(null); list.forEach(function (x) { var c = m[x.cat] = m[x.cat] || { amt: 0, n: 0 }; c.amt += x.amt; c.n++; }); return db.cats.filter(function (c) { return c.kind === kind && m[c.id]; }).map(function (c) { return { id: c.id, name: c.name, amt: m[c.id].amt, n: m[c.id].n }; }); }
  function summary(db, a, b) {
    var g = givesIn(db, a, b), x = paidIn(db, a, b), before = addDays(a, -1);
    return { from: a, to: b, income: byCat(db, g, 'in'), spend: byCat(db, x, 'out'), inSum: sum(g), outSum: sum(x), open: balance(db, { to: before }), close: balance(db, { to: b }),
      funds: db.funds.map(function (f) { var i = sum(g.filter(function (q) { return q.fund === f.id; })), o = sum(x.filter(function (q) { return q.fund === f.id; })), mv = 0; live(db.moves).forEach(function (m) { if (m.date >= a && m.date <= b) { if (m.from === f.id) mv -= m.amt; if (m.to === f.id) mv += m.amt; } }); return { id: f.id, name: f.name, open: balance(db, { fund: f.id, to: before }), 'in': i, out: o, move: mv, close: balance(db, { fund: f.id, to: b }) }; }).filter(function (f) { return f.open || f['in'] || f.out || f.move || f.close || f.id === 'general'; }) };
  }
  function yearSummary(db, y) { var r = yearRange(y, db.settings.fyStart); return summary(db, r.from, r.to); }
  function years(db) { var m = {}; m[fy(db, todayISO())] = 1; m[db.settings.year] = 1; db.gives.concat(db.moves).forEach(function (g) { m[fy(db, g.date)] = 1; }); db.exps.forEach(function (x) { m[fy(db, x.paidAt || x.date)] = 1; }); Object.keys(db.budgets).forEach(function (y) { m[y] = 1; }); return Object.keys(m).map(Number).sort(function (a, b) { return b - a; }); }
  function months(db, y) { var r = yearRange(y, db.settings.fyStart), out = [], d = r.from; for (var i = 0; i < 12; i++) { var nx = parseISO(d); nx.setMonth(nx.getMonth() + 1); var e = addDays(isoOf(nx), -1); out.push({ from: d, to: e, label: Number(d.slice(5, 7)) + '월', 'in': sum(givesIn(db, d, e)), out: sum(paidIn(db, d, e)) }); d = isoOf(nx); } return out; }

  /* ---------------------------------------------------------------- 명부 */
  /* 봉투 번호 또는 이름으로 찾기 → {hit, many} */
  function findPerson(db, q) {
    q = text(q, 40); if (!q) return { hit: null, many: [] }; var P = db.people;
    if (/^\d+$/.test(q)) { var n = P.filter(function (p) { return p.no && Number(p.no) === Number(q); }); return { hit: n.length === 1 ? n[0] : null, many: n.length > 1 ? n : [] }; }
    var full = P.filter(function (p) { return bare(p.name) === bare(q); }); if (full.length === 1) return { hit: full[0], many: [] };
    var k = nameKey(q), m = P.filter(function (p) { return k && nameKey(p.name) === k; }); return { hit: m.length === 1 ? m[0] : null, many: m.length > 1 ? m : [] };
  }
  function suggest(db, q, max) { q = bare(q); if (!q) return []; return db.people.filter(function (p) { return bare(p.name).indexOf(q) === 0 || p.no === q; }).concat(db.people.filter(function (p) { return bare(p.name).indexOf(q) > 0; })).slice(0, max || 5); }
  function nextNo(db) { return String(db.people.reduce(function (n, p) { return Math.max(n, Number(p.no) || 0); }, 0) + 1); }
  function personYear(db, id, y) { var L = live(db.gives).filter(function (g) { return g.who === id && g.date.slice(0, 4) === String(y); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }); return { list: L, total: sum(L), cats: byCat(db, L, 'in') }; }
  /* 한 줄에 한 사람: 번호, 이름, 소속, 주소 (쉼표·탭) */
  function parsePeople(txt) {
    var out = []; String(txt || '').split(/\r?\n/).forEach(function (l) {
      var c = l.split(/\t|,/).map(function (x) { return x.trim().replace(/^"|"$/g, ''); }); if (!c.join('')) return; if (/^(이름|성명|번호|봉투)/.test(c[0]) ) return;
      var no = /^\d{1,6}$/.test(c[0]) ? c.shift() : ''; if (!c[0]) return; out.push({ no: no, name: text(c[0], 40), group: text(c[1], 40), addr: text(c.slice(2).join(' '), 200) });
    }); return out;
  }
  function addPeople(db, list) { var n = 0, same = 0; list.forEach(function (r) { if (db.people.some(function (p) { return bare(p.name) === bare(r.name) && (!r.no || p.no === r.no || !p.no); })) { same++; return; } var p = normPerson(Object.assign({ id: uid('p') }, r)); if (!p) return; if (p.no && db.people.some(function (q) { return q.no === p.no; })) p.no = ''; db.people.push(touch(p)); n++; }); return { added: n, same: same }; }

  /* ---------------------------------------------------------------- 계수 */
  function cashSum(c) { return NOTES.reduce(function (n, d) { return n + d * (c[d] || 0); }, 0); }
  function sheetInfo(s) { var cash = cashSum(s.cash), ic = 0, ik = 0; s.items.forEach(function (i) { if (i.method === 'check') ik += i.amt; else ic += i.amt; }); return { cash: cash, check: s.check, counted: cash + s.check, items: ic + ik, itemCash: ic, itemCheck: ik, diff: cash + s.check - ic - ik, started: cash + s.check + ic + ik > 0 }; }
  function itemsKey(db, s) { var m = Object.create(null); s.items.forEach(function (i) { var k = i.cat + '|' + i.method; m[k] = (m[k] || 0) + i.amt; }); return m; }
  /* 두 분이 센 것 견주기 */
  function compare(db, c) {
    var a = c.sheets[0], b = c.sheets[1], A = sheetInfo(a), B = sheetInfo(b), diffs = [];
    if (!A.started || !B.started) return { ready: false, same: false, diffs: [], A: A, B: B };
    NOTES.forEach(function (n) { if (a.cash[n] !== b.cash[n]) diffs.push({ what: comma(n) + '원', a: a.cash[n] + '장', b: b.cash[n] + '장', gap: Math.abs(a.cash[n] - b.cash[n]) * n }); });
    if (a.check !== b.check) diffs.push({ what: '수표', a: won(a.check), b: won(b.check), gap: Math.abs(a.check - b.check) });
    if (a.items.length && b.items.length) { var x = itemsKey(db, a), y = itemsKey(db, b), keys = Object.keys(x).concat(Object.keys(y)).filter(function (k, i, l) { return l.indexOf(k) === i; }); keys.forEach(function (k) { if ((x[k] || 0) !== (y[k] || 0)) diffs.push({ what: catName(db, k.split('|')[0]) + (k.split('|')[1] === 'check' ? ' (수표)' : ''), a: won(x[k] || 0), b: won(y[k] || 0), gap: Math.abs((x[k] || 0) - (y[k] || 0)) }); }); }
    return { ready: true, same: !diffs.length, diffs: diffs, A: A, B: B };
  }
  /* 장부에 올릴 쪽: 봉투 내역이 있는 쪽 */
  function pickOf(c) { var a = c.sheets[0].items.length, b = c.sheets[1].items.length; return a && b ? c.pick : b ? 1 : 0; }
  function countState(db, c) {
    if (c.state === 'done') return { k: 'done', label: '장부에 올림', cls: 'ok' }; var m = compare(db, c), s = sheetInfo(c.sheets[pickOf(c)]);
    if (!m.A.started && !m.B.started) return { k: 'new', label: '세기 전', cls: 'rest' }; if (!m.ready) return { k: 'one', label: '한 분만 셈', cls: 'due' }; if (!m.same) return { k: 'diff', label: '두 분이 다름', cls: 'urgent' };
    if (!s.items) return { k: 'items', label: '봉투 적기', cls: 'new' }; return s.diff ? { k: 'gap', label: '봉투와 다름', cls: 'urgent' } : { k: 'ready', label: '올릴 수 있음', cls: 'new' };
  }
  function newCount(db, o) { var c = normCount({ id: uid('c'), date: o.date, svc: o.svc, sheets: [{ by: o.a }, { by: o.b }], createdAt: nowIso() }); db.counts.push(touch(c)); return c; }
  function postCount(db, c, why) {
    if (c.state === 'done' || isClosed(db, c.date)) return null; var s = c.sheets[pickOf(c)], ids = [];
    s.items.forEach(function (i) { var cat = byId(db.cats, i.cat), g = normGive({ id: uid('g'), date: c.date, svc: c.svc, cat: i.cat, who: i.who, guest: i.guest, amt: i.amt, method: i.method, fund: cat ? cat.fund : db.funds[0].id, countId: c.id, createdAt: nowIso() }); if (g) { db.gives.push(touch(g)); ids.push(g.id); } });
    c.state = 'done'; c.doneAt = nowIso(); c.why = text(why, 200); touch(c); log(db, '계수 올림', c.id, c.date + ' ' + c.svc + ' ' + won(sum(s.items)) + ' ' + ids.length + '건', c.why); return ids;
  }
  /* 다시 열기: 올린 헌금은 취소로 남기고 계수만 다시 엶 */
  function reopenCount(db, c, why) { var n = 0; db.gives.forEach(function (g) { if (g.countId === c.id && !g['void']) { g['void'] = { at: nowIso(), why: '계수 다시 열기: ' + text(why, 150) }; touch(g); n++; } }); c.state = 'open'; c.doneAt = ''; c.bankAt = ''; unlink(db, 'count', c.id); touch(c); log(db, '계수 다시 엶', c.id, c.date + ' ' + c.svc + ' · 올렸던 헌금 ' + n + '건 취소', why); return n; }

  /* ---------------------------------------------------------------- 고치기·취소 */
  function changes(db, a, b, kind) {
    var out = [], w = function (l, x, y) { if (x !== y) out.push(l + ' ' + (x || '없음') + ' → ' + (y || '없음')); };
    w('날짜', a.date, b.date); w('금액', won(a.amt), won(b.amt)); w('항목', catName(db, a.cat), catName(db, b.cat)); w('기금', fundName(db, a.fund), fundName(db, b.fund)); w('방법', labelIn(METHODS, a.method), labelIn(METHODS, b.method));
    if (kind === 'give') { w('드린 분', whoOf(db, a), whoOf(db, b)); w('예배', a.svc, b.svc); } else { w('내용', a.title, b.title); w('받는 곳', a.payee, b.payee); w('지급한 날', a.paidAt, b.paidAt); w('상태', labelIn(XSTATES, a.state), labelIn(XSTATES, b.state)); }
    w('메모', a.note, b.note); return out;
  }
  function editGive(db, id, patch, why) { var g = byId(db.gives, id), n = g && normGive(Object.assign({}, g, patch)); if (!n || g['void'] || isClosed(db, g.date) || isClosed(db, n.date)) return null; var d = changes(db, g, n, 'give'); if (!d.length) return []; Object.assign(g, n); touch(g); log(db, '헌금 고침', id, d.join(', '), why); return d; }
  function editExp(db, id, patch, why) { var x = byId(db.exps, id), n = x && normExp(Object.assign({}, x, patch)); if (!n || x['void']) return null; if (x.state === 'paid' && isClosed(db, x.paidAt)) return null; if (n.state === 'paid' && isClosed(db, n.paidAt)) return null; var d = changes(db, x, n, 'exp'), was = x.state; Object.assign(x, n); touch(x); if (d.length && was === 'paid') log(db, '지출 고침', id, d.join(', '), why); return d; }
  /* 아직 지급하지 않은 결의는 장부에 없으므로 마감과 상관없음 */
  function rowClosed(db, kind, x) { return kind === 'exp' ? x.state === 'paid' && isClosed(db, x.paidAt) : isClosed(db, x.date); }
  function voidRow(db, kind, id, why) { var x = byId(db[{ give: 'gives', exp: 'exps', move: 'moves' }[kind]], id); why = text(why, 200); if (!x || x['void'] || !why) return false; if (rowClosed(db, kind, x)) return false; x['void'] = { at: nowIso(), why: why }; touch(x); unlink(db, kind, id); log(db, '취소', id, rowText(db, kind, x), why); return true; }
  function restoreRow(db, kind, id, why) { var x = byId(db[{ give: 'gives', exp: 'exps', move: 'moves' }[kind]], id); if (!x || !x['void'] || rowClosed(db, kind, x)) return false; if (kind === 'give' && x.countId) { var c = byId(db.counts, x.countId); if (c && c.state !== 'done') return false; } x['void'] = null; touch(x); log(db, '되살림', id, rowText(db, kind, x), why); return true; }
  function rowText(db, kind, x) { return kind === 'give' ? x.date + ' ' + catName(db, x.cat) + ' ' + whoOf(db, x) + ' ' + won(x.amt) : kind === 'exp' ? (x.paidAt || x.date) + ' ' + x.title + ' ' + won(x.amt) : x.date + ' ' + fundName(db, x.from) + ' → ' + fundName(db, x.to) + ' ' + won(x.amt); }

  /* ---------------------------------------------------------------- 지출결의 */
  function nextExpNo(db, date) { var y = String(fy(db, date)), n = 0; db.exps.forEach(function (x) { var m = /^(\d{4})-(\d+)$/.exec(x.no); if (m && m[1] === y) n = Math.max(n, Number(m[2])); }); n++; return y + '-' + (n < 1000 ? ('00' + n).slice(-3) : n); }
  function addExp(db, o) { var x = normExp(Object.assign({ id: uid('x'), createdAt: nowIso() }, o)); if (!x || (x.state === 'paid' && isClosed(db, x.paidAt))) return null; if (!x.no) x.no = nextExpNo(db, x.date); db.exps.push(touch(x)); return x; }
  function setExpState(db, x, st, o) {
    o = o || {}; if (x['void'] || (x.state === 'paid' && isClosed(db, x.paidAt)) || (st === 'paid' && isClosed(db, o.paidAt || todayISO()))) return false; var was = x.state; x.state = st;
    if (st === 'ok') { x.okBy = text(o.okBy, 40) || x.okBy; x.okAt = o.okAt || todayISO(); } if (st === 'ask') { x.okAt = ''; x.okBy = ''; }
    if (st === 'paid') { x.paidAt = isDate(o.paidAt) ? o.paidAt : todayISO(); if (o.method) x.method = oneOf(o.method, METHODS, x.method); if (!x.okAt) x.okAt = x.paidAt; } else x.paidAt = '';
    if (was === 'paid' && st !== 'paid') unlink(db, 'exp', x.id); touch(x); if (was === 'paid' || st === 'no') log(db, '지출 상태', x.id, x.title + ' ' + won(x.amt) + ' · ' + labelIn(XSTATES, was) + ' → ' + labelIn(XSTATES, st), o.why); return true;
  }
  function proofMissing(x) { return x.state === 'paid' && !x['void'] && !x.receipt && !x.photos.length && !x.noReceipt; }

  /* ---------------------------------------------------------------- 예산 */
  function budgetRows(db, y, kind) {
    var r = yearRange(y, db.settings.fyStart), b = db.budgets[y] || {}, m = Object.create(null); (kind === 'in' ? givesIn(db, r.from, r.to) : paidIn(db, r.from, r.to)).forEach(function (x) { m[x.cat] = (m[x.cat] || 0) + x.amt; });
    var ask = Object.create(null); if (kind === 'out') live(db.exps).forEach(function (x) { if ((x.state === 'ask' || x.state === 'ok') && fy(db, x.date) === y) ask[x.cat] = (ask[x.cat] || 0) + x.amt; });
    return db.cats.filter(function (c) { return c.kind === kind && (!c.hidden || b[c.id] || m[c.id]); }).map(function (c) { var p = b[c.id] || 0, u = m[c.id] || 0; return { id: c.id, name: c.name, plan: p, used: u, ask: ask[c.id] || 0, rate: p ? Math.round(u / p * 100) : 0, level: kind === 'out' && p && u > p ? 'over' : kind === 'out' && p && u >= p * 0.85 ? 'warn' : '' }; });
  }
  function yearPassed(db, y) { var r = yearRange(y, db.settings.fyStart), t = todayISO(), n = daysBetween(r.from, r.to) + 1, d = daysBetween(r.from, t) + 1; return Math.max(0, Math.min(100, Math.round(d / n * 100))); }
  /* 새해 예산안: 고친 금액이 없으면 올해 예산(없으면 올해 쓴 돈) */
  function planRows(db, y, kind) { var pl = db.plans[y + 1] || {}; return budgetRows(db, y, kind).map(function (r) { var base = r.plan || r.used, set = has(pl, r.id); return Object.assign(r, { base: base, next: set ? pl[r.id] : base, set: set, diff: (set ? pl[r.id] : base) - base }); }); }
  function setPlan(db, y, cat, v) { (db.plans[y + 1] = db.plans[y + 1] || {})[cat] = amount(v); }
  function bulkPlan(db, y, kind, pct) { var n = 0; planRows(db, y, kind).forEach(function (r) { if (!r.base) return; setPlan(db, y, r.id, Math.round(r.base * (1 + pct / 100) / 10000) * 10000); n++; }); return n; }
  function applyPlan(db, y) { var b = {}, n = 0; ['in', 'out'].forEach(function (k) { planRows(db, y, k).forEach(function (r) { if (r.next) { b[r.id] = r.next; n++; } }); }); db.budgets[y + 1] = b; log(db, '예산 확정', '', (y + 1) + '년 예산 ' + n + '개 항목', ''); return n; }

  /* ---------------------------------------------------------------- 작정 */
  function pledgeInfo(db, p) { var g = live(db.gives).filter(function (x) { return x.fund === p.fund && x.date.slice(0, 4) === String(p.year) && (!p.who || x.who === p.who); }), s = sum(g); return { paid: s, rate: Math.round(s / p.target * 100), left: Math.max(0, p.target - s), n: g.length }; }

  /* ---------------------------------------------------------------- 통장 맞춰 보기 */
  function linked(db) { var m = Object.create(null); db.banks.forEach(function (b) { b.links.forEach(function (l) { m[l.k + ':' + l.id] = b.id; }); }); return m; }
  function unlink(db, k, id) { db.banks.forEach(function (b) { b.links = b.links.filter(function (l) { return !(l.k === k && l.id === id); }); }); }
  function countCash(c) { var i = sheetInfo(c.sheets[pickOf(c)]); return i.counted || i.items; }
  /* 견줄 거리: 통장에 찍혀야 할 것들 */
  function ledgerSide(db) {
    var L = []; live(db.gives).forEach(function (g) { if (g.method === 'bank') L.push({ k: 'give', id: g.id, date: g.date, amt: g.amt, name: g.who ? personName(db, g.who) : g.guest, text: catName(db, g.cat) + ' · ' + whoOf(db, g) }); });
    db.counts.forEach(function (c) { if (c.state === 'done') L.push({ k: 'count', id: c.id, date: c.date, amt: countCash(c), name: '', text: c.svc + ' 계수 입금' }); });
    live(db.exps).forEach(function (x) { if (x.state === 'paid' && x.method === 'bank') L.push({ k: 'exp', id: x.id, date: x.paidAt, amt: -x.amt, name: x.payee, text: x.title }); }); return L;
  }
  /* 짝 찾기. 하나뿐일 때만 저절로 잇고, 여럿이면 고르게 함 */
  function candidates(db, b, side, used) {
    used = used || linked(db); return (side || ledgerSide(db)).filter(function (s) { if (used[s.k + ':' + s.id] || s.amt !== b.amt) return false; var d = daysBetween(s.date, b.date); return s.k === 'count' ? d >= 0 && d <= 10 : Math.abs(d) <= 5; })
      .map(function (s) { var n = nameKey(s.name); return Object.assign({ hit: !!(n && bare(b.text).indexOf(n) >= 0), gap: Math.abs(daysBetween(s.date, b.date)) }, s); }).sort(function (x, y) { return y.hit - x.hit || x.gap - y.gap; });
  }
  function autoMatch(db) {
    var n = 0, side = ledgerSide(db), used = linked(db), open = db.banks.filter(function (b) { return !b.links.length && !b.skip; });
    [true, false].forEach(function (needName) {
      open.forEach(function (b) {
        if (b.links.length) return; var c = candidates(db, b, side, used); if (!c.length) return; var pick = needName ? (c[0].hit && !(c[1] && c[1].hit && c[1].gap === c[0].gap) ? c[0] : null) : null;
        if (!needName && c.length === 1) { var rival = open.filter(function (o) { return o !== b && !o.links.length && o.amt === b.amt && candidates(db, o, side, used).some(function (z) { return z.id === c[0].id; }); }); if (!rival.length) pick = c[0]; }
        if (pick) { b.links = [{ k: pick.k, id: pick.id }]; used[pick.k + ':' + pick.id] = b.id; if (pick.k === 'count') byId(db.counts, pick.id).bankAt = b.date; n++; }
      });
    }); return n;
  }
  function bankView(db, from, to) {
    var used = linked(db), B = db.banks.filter(function (b) { return (!from || b.date >= from) && (!to || b.date <= to); }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }), span = B.length ? { from: B[B.length - 1].date, to: B[0].date } : null;
    var only = span ? ledgerSide(db).filter(function (s) { return !used[s.k + ':' + s.id] && s.date >= span.from && s.date <= (s.k === 'count' ? addDays(span.to, -3) : span.to); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }) : [];
    return { all: B, open: B.filter(function (b) { return !b.links.length && !b.skip; }), done: B.filter(function (b) { return b.links.length; }), skipped: B.filter(function (b) { return b.skip && !b.links.length; }), only: only, span: span };
  }
  function linkText(db, l) { var o = l.k === 'give' ? byId(db.gives, l.id) : l.k === 'exp' ? byId(db.exps, l.id) : byId(db.counts, l.id); if (!o) return '없어진 기록'; return l.k === 'give' ? fmtShort(o.date) + ' ' + catName(db, o.cat) + ' · ' + whoOf(db, o) : l.k === 'exp' ? fmtShort(o.paidAt) + ' ' + o.title : fmtShort(o.date) + ' ' + o.svc + ' 계수'; }

  /* ---------------------------------------------------------------- 기부금 영수증 (늘 달력 해 1~12월) */
  function deductible(db, g) { var c = byId(db.cats, g.cat); return !g['void'] && !!g.who && !!(c && c.deduct); }
  function receiptList(db, y) {
    var m = Object.create(null); db.gives.forEach(function (g) { if (deductible(db, g) && g.date.slice(0, 4) === String(y)) (m[g.who] = m[g.who] || []).push(g); });
    return db.people.filter(function (p) { return m[p.id]; }).map(function (p) { var L = m[p.id].sort(function (a, b) { return a.date < b.date ? -1 : 1; }), had = db.receipts.filter(function (r) { return r.who === p.id && r.year === y; })[0] || null, t = sum(L); return { p: p, gives: L, total: t, issued: had, changed: !!(had && had.amt !== t) }; }).sort(function (a, b) { return (Number(a.p.no) || 1e9) - (Number(b.p.no) || 1e9) || a.p.name.localeCompare(b.p.name, 'ko'); });
  }
  /* 달마다 한 줄로 (양식의 줄 수에 맞춤) */
  function receiptRows(r, mode) { var m = Object.create(null), out = []; r.gives.forEach(function (g) { var k = mode === 'year' ? g.date.slice(0, 4) : g.date.slice(0, 7); if (!m[k]) { m[k] = { from: g.date, to: g.date, amt: 0, n: 0 }; out.push(m[k]); } var x = m[k]; x.amt += g.amt; x.n++; x.to = g.date; }); return out; }
  function issueReceipt(db, r, y) { if (r.issued) { r.issued.amt = r.total; r.issued.n = r.gives.length; r.issued.name = r.p.name; r.issued.at = nowIso(); r.issued.again++; log(db, '영수증 다시', r.issued.id, r.issued.no + ' ' + r.p.name + ' ' + won(r.total), ''); return r.issued; } var n = 0; db.receipts.forEach(function (q) { if (q.year === y) n = Math.max(n, Number(q.no.split('-')[1]) || 0); }); n++; var o = normReceipt({ id: uid('r'), no: y + '-' + (n < 1000 ? ('00' + n).slice(-3) : n), year: y, who: r.p.id, name: r.p.name, amt: r.total, n: r.gives.length, at: nowIso() }); db.receipts.push(o); log(db, '영수증 발급', o.id, o.no + ' ' + r.p.name + ' ' + won(r.total), ''); return o; }

  /* ---------------------------------------------------------------- 연말 마감 */
  function closeCheck(db, y) {
    var r = yearRange(y, db.settings.fyStart), inY = function (d) { return d >= r.from && d <= r.to; }, L = [], add = function (k, n, t, href, stop) { if (n) L.push({ k: k, n: n, text: t, href: href, stop: !!stop }); };
    add('count', db.counts.filter(function (c) { return c.state !== 'done' && inY(c.date); }).length, '장부에 안 올린 계수', '#/counts', true);
    add('ask', live(db.exps).filter(function (x) { return (x.state === 'ask' || x.state === 'ok') && inY(x.date); }).length, '아직 지급하지 않은 결의', '#/spend');
    add('proof', live(db.exps).filter(function (x) { return proofMissing(x) && inY(x.paidAt); }).length, '영수증이 없는 지출', '#/spend');
    add('bank', bankView(db, r.from, r.to).open.length, '통장에만 있는 줄', '#/bank'); add('only', bankView(db, r.from, r.to).only.length, '장부에만 있는 줄', '#/bank');
    add('guest', live(db.gives).filter(function (g) { return g.guest && inY(g.date); }).length, '명부와 잇지 않은 이름', '#/names');
    db.funds.forEach(function (f) { if (balance(db, { fund: f.id, to: r.to }) < 0) add('minus', 1, f.name + ' 잔액이 0원보다 적음', '#/funds'); });
    if (todayISO() <= r.to) L.unshift({ k: 'early', n: 0, text: '아직 ' + y + '년이 끝나지 않았습니다', href: '', stop: true }); return L;
  }
  function closeYear(db, y, by) { var s = yearSummary(db, y); db.closes[y] = { at: nowIso(), by: text(by, 40), funds: s.funds.reduce(function (o, f) { o[f.id] = f.close; return o; }, {}), 'in': s.inSum, out: s.outSum }; log(db, '연말 마감', '', y + '년 · 수입 ' + won(s.inSum) + ' · 지출 ' + won(s.outSum) + ' · 이월 ' + won(s.close), ''); if (db.settings.year === y) db.settings.year = y + 1; return db.closes[y]; }
  function reopenYear(db, y, why) { if (!db.closes[y] || !text(why)) return false; delete db.closes[y]; log(db, '마감 풀기', '', y + '년', why); return true; }
  /* 처음 잔액은 마감한 해가 있으면 바꾸지 못함 */
  function setOpening(db, id, v) { var f = byId(db.funds, id), n = Math.round(Number(String(v).replace(/[,\s원₩]/g, '')) || 0); if (!f || Object.keys(db.closes).length || f.opening === n) return false; log(db, '처음 잔액', id, f.name + ' ' + won(f.opening) + ' → ' + won(n), ''); f.opening = n; return true; }

  /* ---------------------------------------------------------------- 할 일 (오래된 것부터) */
  function todo(db) {
    var t = todayISO(), L = [], add = function (icon, title, meta, href, cls) { L.push({ icon: icon, title: title, meta: meta, href: href, cls: cls || '' }); };
    var un = live(db.gives).filter(function (g) { return g.guest && !isClosed(db, g.date); });
    db.counts.filter(function (c) { return c.state !== 'done'; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (c) { var s = countState(db, c); add('coins', fmtShortW(c.date) + ' ' + c.svc + ' 계수', s.label, '#/c/' + c.id, s.cls === 'urgent' ? 'urgent' : 'due'); });
    var ask = live(db.exps).filter(function (x) { return x.state === 'ask'; }), ok = live(db.exps).filter(function (x) { return x.state === 'ok'; }), pr = live(db.exps).filter(function (x) { return proofMissing(x) && !isClosed(db, x.paidAt); }), bk = bankView(db).open.filter(function (b) { return !isClosed(db, b.date); });
    if (ask.length) add('stamp', '승인을 기다리는 지출 ' + ask.length + '건', won(sum(ask)), '#/spend?f=ask', 'due'); if (ok.length) add('wallet', '지급할 지출 ' + ok.length + '건', won(sum(ok)), '#/spend?f=ok', 'due');
    if (un.length) add('users', '누구인지 이을 이름 ' + un.length + '건', '명부와 이어야 기부금 영수증에 들어갑니다', '#/names'); if (bk.length) add('bank', '통장에만 있는 줄 ' + bk.length + '건', '장부에 적거나 넘겨 주세요', '#/bank'); if (pr.length) add('receipt', '영수증이 없는 지출 ' + pr.length + '건', won(sum(pr)), '#/spend?f=proof');
    var late = db.counts.filter(function (c) { return c.state === 'done' && !c.bankAt && daysBetween(c.date, t) >= 3 && daysBetween(c.date, t) <= 40 && db.banks.length; }); if (late.length) add('bank', '입금을 확인할 계수 ' + late.length + '건', '통장에 들어간 날을 맞춰 보세요', '#/bank');
    var m = now().getMonth() + 1, y = now().getFullYear(), py = m <= 2 ? y - 1 : m === 12 ? y : 0; if (py) { var R = receiptList(db, py), left = R.filter(function (r) { return !r.issued || r.changed; }).length; if (left) add('file', py + '년 기부금 영수증 ' + left + '명', m === 12 ? '새해 1월에 드릴 준비를 하세요' : '아직 드리지 않은 분이 있습니다', '#/receipts'); }
    var fyNow = fy(db, t); if (!db.closes[fyNow - 1] && years(db).indexOf(fyNow - 1) >= 0 && live(db.gives).some(function (g) { return fy(db, g.date) === fyNow - 1; })) add('lock', (fyNow - 1) + '년 마감하기', '마감하면 지난해 기록이 바뀌지 않습니다', '#/close');
    return L;
  }

  Object.assign(FN, {
    NOTES: NOTES, SERVICES: SERVICES, METHODS: METHODS, XSTATES: XSTATES, WD: WD, E_LIMIT: E_LIMIT,
    now: now, setNow: setNow, esc: esc, uid: uid, pad: pad, str: str, text: text, noRRN: noRRN, isObj: isObj, arr: arr, has: has, oneOf: oneOf, cleanId: cleanId, byId: byId, isoOf: isoOf, todayISO: todayISO, parseISO: parseISO, isDate: isDate, dayOf: dayOf, addDays: addDays, daysBetween: daysBetween, stamp: stamp, nowIso: nowIso, touch: touch,
    fmtMD: fmtMD, fmtFull: fmtFull, fmtShort: fmtShort, fmtShortW: fmtShortW, fmtDot: fmtDot, relDay: relDay, amount: amount, comma: comma, won: won, bare: bare, lastSunday: lastSunday, labelIn: labelIn, infoIn: infoIn, hash: hash, nameKey: nameKey, mask: mask, maskAcct: maskAcct, koreanWon: koreanWon,
    fiscalYearOf: fiscalYearOf, yearRange: yearRange, fy: fy, emptyDB: emptyDB, normalize: normalize, hasData: hasData, normPerson: normPerson, normGive: normGive, normExp: normExp, normMove: normMove, normCount: normCount, normSheet: normSheet, normItem: normItem, normBank: normBank, normPledge: normPledge,
    catName: catName, fundName: fundName, catsOf: catsOf, fundsOf: fundsOf, personName: personName, whoOf: whoOf, log: log, isClosed: isClosed, rows: rows, balance: balance, passbook: passbook, passbookFull: passbookFull, receiptName: receiptName, live: live, sum: sum, givesIn: givesIn, paidIn: paidIn, byCat: byCat, summary: summary, yearSummary: yearSummary, years: years, months: months,
    findPerson: findPerson, suggest: suggest, nextNo: nextNo, personYear: personYear, parsePeople: parsePeople, addPeople: addPeople, cashSum: cashSum, sheetInfo: sheetInfo, compare: compare, pickOf: pickOf, countState: countState, newCount: newCount, postCount: postCount, reopenCount: reopenCount, countCash: countCash,
    editGive: editGive, editExp: editExp, voidRow: voidRow, rowClosed: rowClosed, restoreRow: restoreRow, rowText: rowText, nextExpNo: nextExpNo, addExp: addExp, setExpState: setExpState, proofMissing: proofMissing, budgetRows: budgetRows, yearPassed: yearPassed, planRows: planRows, setPlan: setPlan, bulkPlan: bulkPlan, applyPlan: applyPlan, pledgeInfo: pledgeInfo,
    linked: linked, unlink: unlink, candidates: candidates, autoMatch: autoMatch, bankView: bankView, linkText: linkText, ledgerSide: ledgerSide, deductible: deductible, receiptList: receiptList, receiptRows: receiptRows, issueReceipt: issueReceipt, closeCheck: closeCheck, closeYear: closeYear, reopenYear: reopenYear, setOpening: setOpening, todo: todo
  });
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
   교인 명부 1.0 — core (순수 로직: DOM 없음, Node 테스트 가능)
   가정(homes) · 교인(people) · 기념일(days) · 챙긴 기록(care)
   날짜는 "1955-03-05", 해를 모르면 "0000-03-05". 음력이면 lunar: true (윤달이면 leap: true).
   목양 메모(memo, care.note)는 이 기기와 백업 밖으로 나가지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var CD = root.CD = root.CD || {}, L = CD.Lunar;

  /* ------------------------------------------------------------ constants */
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var RELS = ['세대주', '배우자', '자녀', '부모', '형제자매', '손주', '기타'];
  var ORDERS = ['담임목사', '목사', '전도사', '사모', '원로장로', '장로', '안수집사', '권사', '집사', '성도', '청년', '학생', '어린이'];
  var STATES = [{ k: 'member', label: '등록 교인' }, { k: 'new', label: '새가족' }, { k: 'rest', label: '쉬는 중' }, { k: 'away', label: '옮기심·이사' }, { k: 'gone', label: '별세' }];
  var VIS = [{ k: 'all', label: '주소록에 실음', short: '주소록' }, { k: 'lead', label: '교구·목장까지만', short: '교구·목장' }, { k: 'none', label: '아무 데도 싣지 않음', short: '비공개' }];
  var KINDS = [{ k: 'birth', label: '생일', icon: 'gift' }, { k: 'wedding', label: '결혼기념일', icon: 'heart' }, { k: 'memorial', label: '추모일', icon: 'candle' }, { k: 'baptism', label: '세례 받은 날', icon: 'drop' }, { k: 'office', label: '임직한 날', icon: 'star' }, { k: 'etc', label: '그 밖의 날', icon: 'calendar' }];
  var HOWS = [{ k: 'msg', label: '문자·카톡' }, { k: 'call', label: '전화' }, { k: 'visit', label: '심방' }, { k: 'gift', label: '선물·카드' }, { k: 'meet', label: '교회에서 만남' }];
  var STALE = 90;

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


  /* ------------------------------------------------------------ 날짜 (음력·해를 모르는 날 포함) */
  function ymd(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str(s)); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; }
  function okDay(s, lunar) { var p = ymd(s); if (!p || p.m < 1 || p.m > 12 || p.d < 1) return ''; if (p.y && (p.y < 1880 || p.y > 2100)) return ''; if (lunar) return p.d <= 30 ? s : ''; return p.d <= new Date(p.y || 2000, p.m, 0).getDate() ? s : ''; }
  /* "1955.3.5" "550305" "3월 5일" "19550305" → 1955-03-05 */
  function looseDay(v, lunar) {
    v = str(v).trim().replace(/\((음|양|윤|음력|양력|윤달)\)|음력|양력|윤달|[음양]$/g, '').trim(); if (!v) return ''; var m, y = 0, a, b;
    if ((m = /^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})/.exec(v)) || (m = /^(\d{4})(\d{2})(\d{2})(?!\d)/.exec(v))) { y = +m[1]; a = +m[2]; b = +m[3]; }
    else if ((m = /^(\d{2})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})/.exec(v)) || (m = /^(\d{2})(\d{2})(\d{2})(?!\d)/.exec(v))) { y = +m[1]; y += y > now().getFullYear() % 100 ? 1900 : 2000; a = +m[2]; b = +m[3]; }
    else if ((m = /^(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?$/.exec(v)) || (m = /^(\d{2})(\d{2})$/.exec(v))) { a = +m[1]; b = +m[2]; }
    else if (/^\d{5}(\.\d+)?$/.test(v) && +v > 7000 && +v < 80000) return isoOf(new Date(1899, 11, 30 + Math.floor(+v))); /* 엑셀 날짜 번호 */
    else return ''; return okDay(('000' + y).slice(-4) + '-' + pad(a) + '-' + pad(b), lunar);
  }
  function dayText(o, noYear) { var p = ymd(o.date); if (!p) return ''; return (o.lunar ? '음력 ' : '') + (p.y && !noYear ? p.y + '년 ' : '') + (o.lunar && o.leap ? '윤' : '') + p.m + '월 ' + p.d + '일'; }
  /* 어느 양력 해에 오는 날들. 음력은 앞뒤 음력 해를 모두 봄 */
  function occ(o, year) {
    var p = ymd(o.date), out = []; if (!p) return out; if (!o.lunar) { if (p.y && year < p.y) return out; return [{ iso: year + '-' + pad(p.m) + '-' + pad(Math.min(p.d, new Date(year, p.m, 0).getDate())), n: p.y ? year - p.y : null }]; }
    [year - 1, year].forEach(function (ly) { if (p.y && ly < p.y) return; var s = L.toSolar(ly, p.m, p.d, o.leap); if (s && +s.slice(0, 4) === year) out.push({ iso: s, n: p.y ? ly - p.y : null }); }); return out;
  }

  /* ------------------------------------------------------------ 이름 */
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', SOFT = { 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ' };
  function cho(s) { return String(s).split('').map(function (c) { var n = c.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : c; }).join(''); }
  function letter(name) { var c = cho(String(name).trim().charAt(0)); c = SOFT[c] || c; return /^[ㄱ-ㅎ]$/.test(c) ? c : /^[a-z]$/i.test(c) ? 'A' : '#'; }
  function digits(p) { return String(p || '').replace(/\D/g, ''); }
  function phone(v) { var d = digits(v), s = line(v, 30); if (/^10\d{8}$/.test(d)) d = '0' + d; if (/^01\d{9}$/.test(d)) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7); if (/^02\d{7,8}$/.test(d)) return '02-' + d.slice(2, -4) + '-' + d.slice(-4); if (/^0\d{9,10}$/.test(d)) return d.slice(0, 3) + '-' + d.slice(3, -4) + '-' + d.slice(-4); return s; }
  function maskPhone(p) { var m = /^(\d{2,3})-(\d{3,4})-(\d{4})$/.exec(p || ''); return m ? m[1] + '-' + m[2].replace(/\d/g, '○') + '-' + m[3] : ''; }
  /* 주민등록번호처럼 생긴 글은 어디서든 지움 */
  function noRRN(s) { return String(s).replace(/\d{6}\s*[-–]?\s*[1-8][\d*]{6}(?!\d)/g, ''); }

  /* ------------------------------------------------------------ records */
  function base(o, r) { o.createdAt = isStamp(r.createdAt) ? r.createdAt : nowIso(); o.updatedAt = isStamp(r.updatedAt) ? r.updatedAt : o.createdAt; if (r.sample === true) o.sample = true; return o; }
  function when(o, r, k) { o.lunar = r.lunar === true; o.leap = o.lunar && r.leap === true; o[k] = okDay(r[k], o.lunar); return o; }
  function home(r) { r = isObj(r) ? r : {}; return base({ id: cleanId(r.id) || uid('h'), name: line(r.name, 40), headId: cleanId(r.headId), district: line(r.district, 30), group: line(r.group, 30), address: line(noRRN(str(r.address)), 160), phone: phone(r.phone), vis: oneOf(r.vis, VIS, 'lead'), memo: memo(r.memo, 4000) }, r); }
  function person(r) {
    r = isObj(r) ? r : {}; return base(when({ id: cleanId(r.id) || uid('p'), homeId: cleanId(r.homeId), name: line(noRRN(str(r.name)), 40), rel: oneOf(r.rel, RELS, '기타'), order: line(r.order, 20), state: oneOf(r.state, STATES, 'member'), dept: line(r.dept, 60), phone: phone(r.phone), joined: isDate(r.joined) ? r.joined : '', baptized: isDate(r.baptized) ? r.baptized : '', vis: r.vis === 'home' ? 'home' : oneOf(r.vis, VIS, 'home'), memo: memo(r.memo, 4000), src: line(r.src, 90) }, r, 'birth'), r);
  }
  function day(r) { r = isObj(r) ? r : {}; return base(when({ id: cleanId(r.id) || uid('d'), kind: oneOf(r.kind, KINDS, 'etc'), own: r.own === 'h' ? 'h' : 'p', oid: cleanId(r.oid), title: line(r.title, 60), memo: line(r.memo, 200) }, r, 'date'), r); }
  function care(r) { r = isObj(r) ? r : {}; return base({ id: cleanId(r.id) || uid('c'), own: r.own === 'h' ? 'h' : 'p', oid: cleanId(r.oid), key: line(r.key, 80), year: int(r.year, 0, 2200, 0), at: isDate(r.at) ? r.at : todayISO(), how: oneOf(r.how, HOWS, 'msg'), note: memo(r.note, 2000).trim() }, r); }
  function got(r) { return { id: cleanId(r.id) || uid('v'), name: line(r.name, 60), at: isStamp(r.at) ? r.at : nowIso(), env: isObj(r.env) ? r.env : null }; }
  function settings(s) {
    s = isObj(s) ? s : {}; var k = isObj(s.show) ? s.show : {}, t = { me: line(s.me, 40), church: line(s.church, 60), onboarded: s.onboarded === true, theme: oneOf(s.theme, ['auto', 'dark', 'device'], 'auto'), fontScale: [1, 1.12, 1.25, 1.4].indexOf(s.fontScale) >= 0 ? s.fontScale : 1, seasonMode: oneOf(s.seasonMode, ['creation', 'general', 'fixed'], 'creation'), lastBackupAt: isStamp(s.lastBackupAt) ? s.lastBackupAt : '', ahead: [7, 14, 30].indexOf(s.ahead) >= 0 ? s.ahead : 14, show: { birth: true, wedding: k.wedding !== false, memorial: k.memorial !== false, baptism: k.baptism === true, office: k.office !== false, etc: k.etc !== false }, lock: { enabled: false, hash: '', salt: '', after: 5 } };
    if (isObj(s.lock) && s.lock.enabled === true && str(s.lock.hash) && str(s.lock.salt)) t.lock = { enabled: true, hash: str(s.lock.hash), salt: str(s.lock.salt), after: [1, 5, 15, 60].indexOf(s.lock.after) >= 0 ? s.lock.after : 5 }; return t;
  }
  function uniq(A) { var seen = {}; return A.filter(function (x) { if (has(seen, x.id)) return false; seen[x.id] = 1; return true; }); }
  function normalize(d) {
    d = isObj(d) ? d : {}; var O = function (k, f) { return uniq(arr(d[k]).filter(isObj).map(f)); }, db = { app: 'church-people', v: 1, settings: settings(d.settings), homes: O('homes', home), people: O('people', person).filter(function (p) { return p.name; }), days: O('days', day).filter(function (x) { return x.date; }), care: O('care', care), got: O('got', got).filter(function (x) { return x.env; }).slice(-12), updatedAt: isStamp(d.updatedAt) ? d.updatedAt : '' };
    var H = index(db.homes), P = index(db.people); db.people.forEach(function (p) { if (!H[p.homeId]) p.homeId = ''; }); db.homes.forEach(function (h) { if (!P[h.headId] || P[h.headId].homeId !== h.id) { var m = db.people.filter(function (p) { return p.homeId === h.id; }); h.headId = (m.filter(function (p) { return p.rel === '세대주'; })[0] || m[0] || { id: '' }).id; } });
    var own = function (x) { return (x.own === 'h' ? H : P)[x.oid]; }; db.days = db.days.filter(own); db.care = db.care.filter(own); return db;
  }
  function index(A) { var o = Object.create(null); A.forEach(function (x) { o[x.id] = x; }); return o; }
  function emptyDB() { return normalize({}); }
  function hasData(db) { return db.people.length + db.homes.length > 0; }

  /* ------------------------------------------------------------ 가정·교인 */
  function live(p) { return p.state !== 'away' && p.state !== 'gone'; }
  function relRank(p) { return RELS.indexOf(p.rel); }
  function family(db, hid) { return db.people.filter(function (p) { return p.homeId === hid; }).sort(function (a, b) { return relRank(a) - relRank(b) || (a.birth || '9').localeCompare(b.birth || '9'); }); }
  function homeOf(db, p) { return p.homeId ? byId(db.homes, p.homeId) : null; }
  function homeName(db, h) { if (h.name) return h.name; var p = byId(db.people, h.headId) || family(db, h.id)[0]; return p ? p.name + ' 가정' : '이름 없는 가정'; }
  function called(p) { return p.name + (p.order ? ' ' + p.order : ''); }
  function visOf(db, p) { if (p.vis !== 'home') return p.vis; var h = homeOf(db, p); return h ? h.vis : 'lead'; }
  /* need: 'all' = 주소록, 'lead' = 교구·목장 파일 */
  function allowed(db, p, need) { var v = visOf(db, p); return live(p) && (v === 'all' || (need === 'lead' && v === 'lead')); }
  /* 밖으로 나가는 이름: 비공개인 세대주의 이름이 가정 이름으로 새지 않게 함 */
  function openHome(h, need) { return h.vis === 'all' || (need === 'lead' && h.vis === 'lead'); }
  function openName(db, h, need) { if (h.name && openHome(h, need)) return h.name; var p = byId(db.people, h.headId); if (!p || !allowed(db, p, need)) p = family(db, h.id).filter(function (x) { return allowed(db, x, need); })[0]; return p ? p.name + ' 가정' : ''; }
  function groupOf(db, p) { var h = homeOf(db, p); return h ? h.group : ''; }
  function areas(db) { var o = {}; db.homes.forEach(function (h) { var n = db.people.filter(function (p) { return p.homeId === h.id && live(p); }).length; if (!n) return; var k = h.district + '\u0001' + h.group; o[k] = o[k] || { district: h.district, group: h.group, homes: 0, people: 0 }; o[k].homes++; o[k].people += n; }); return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return (a.district || '힣').localeCompare(b.district || '힣', 'ko', { numeric: true }) || (a.group || '힣').localeCompare(b.group || '힣', 'ko', { numeric: true }); }); }
  function byName(a, b) { return a.name.localeCompare(b.name, 'ko'); }
  function find(db, q, all) {
    q = str(q).trim().toLowerCase(); var W = q.split(/\s+/).filter(Boolean), H = index(db.homes); return db.people.filter(function (p) {
      if (!all && !live(p) && !q) return false; var h = H[p.homeId] || {}; return W.every(function (w) { var d = digits(w); if (/^[ㄱ-ㅎ]+$/.test(w)) return cho(p.name).split('').map(function (c) { return SOFT[c] || c; }).join('').indexOf(w.split('').map(function (c) { return SOFT[c] || c; }).join('')) >= 0; if (d.length >= 3 && d.length === w.replace(/-/g, '').length) return digits(p.phone).indexOf(d) >= 0 || digits(h.phone).indexOf(d) >= 0; return [p.name, p.order, p.dept, h.district, h.group, h.address, h.name].some(function (x) { return String(x || '').toLowerCase().indexOf(w) >= 0; }); });
    }).sort(byName);
  }
  function setHead(db, h, pid) { var o = byId(db.people, h.headId), n = byId(db.people, pid); if (!n) return; if (o && o !== n && o.rel === '세대주') o.rel = '기타'; n.rel = '세대주'; h.headId = pid; touch(h); touch(n); }
  /* 가정을 지우면 식구는 가정 없음으로 남고, 교인을 지우면 그분의 기념일과 기록도 지움 */
  function dropHome(db, h) { db.homes = db.homes.filter(function (x) { return x !== h; }); db.people.forEach(function (p) { if (p.homeId === h.id) p.homeId = ''; }); var ok = function (x) { return !(x.own === 'h' && x.oid === h.id); }; db.days = db.days.filter(ok); db.care = db.care.filter(ok); }
  function dropPerson(db, p) { db.people = db.people.filter(function (x) { return x !== p; }); var ok = function (x) { return !(x.own === 'p' && x.oid === p.id); }; db.days = db.days.filter(ok); db.care = db.care.filter(ok); var h = byId(db.homes, p.homeId); if (h) { var m = family(db, h.id); if (!m.length) { h.headId = ''; } else if (h.headId === p.id) { h.headId = m[0].id; } } }

  /* ------------------------------------------------------------ 기념일 */
  /* {key, kind, own, oid, name, date, lunar, leap} */
  function sources(db) {
    var out = [], sh = db.settings.show, P = index(db.people), H = index(db.homes), alive = function (h) { return db.people.some(function (p) { return p.homeId === h.id && live(p); }); };
    db.people.forEach(function (p) { if (!live(p)) return; if (p.birth) out.push({ key: 'b:' + p.id, kind: 'birth', own: 'p', oid: p.id, name: called(p), date: p.birth, lunar: p.lunar, leap: p.leap }); if (sh.baptism && p.baptized) out.push({ key: 'z:' + p.id, kind: 'baptism', own: 'p', oid: p.id, name: called(p), date: p.baptized, lunar: false, leap: false }); });
    db.days.forEach(function (x) { if (!sh[x.kind]) return; var o = x.own === 'h' ? H[x.oid] : P[x.oid]; if (!o || (x.own === 'h' ? !alive(o) : !live(o) && x.kind !== 'memorial')) return; var nm = x.own === 'h' ? homeName(db, o) : called(o); if (x.kind === 'wedding' && x.own === 'h') { var c = family(db, o.id).filter(function (p) { return live(p) && (p.rel === '세대주' || p.rel === '배우자'); }); if (c.length === 2) nm = c[0].name + ' · ' + c[1].name; } out.push({ key: 'd:' + x.id, kind: x.kind, own: x.own, oid: x.oid, name: nm, title: x.title, date: x.date, lunar: x.lunar, leap: x.leap }); }); return out;
  }
  function between(db, a, b, S) { var out = []; (S || sources(db)).forEach(function (e) { for (var y = +a.slice(0, 4); y <= +b.slice(0, 4); y++) occ(e, y).forEach(function (o) { if (o.iso >= a && o.iso <= b) out.push({ e: e, iso: o.iso, n: o.n, done: doneOf(db, e, y) }); }); }); return out.sort(function (x, y) { return x.iso < y.iso ? -1 : x.iso > y.iso ? 1 : (x.e.kind === 'memorial') - (y.e.kind === 'memorial') || x.e.name.localeCompare(y.e.name, 'ko'); }); }
  function doneOf(db, e, year) { return db.care.filter(function (c) { return c.key === e.key && c.year === year; })[0] || null; }
  function nextOf(e) { var t = todayISO(), y = +t.slice(0, 4), i, r; for (i = y; i < y + 3; i++) { r = occ(e, i).filter(function (o) { return o.iso >= t; })[0]; if (r) return r; } return null; }
  function age(p) { var q = ymd(p.birth); if (!q || !q.y) return null; var t = todayISO(), y = +t.slice(0, 4), n = null; [y, y - 1].forEach(function (i) { occ({ date: p.birth, lunar: p.lunar, leap: p.leap }, i).forEach(function (o) { if (o.iso <= t && (n == null || o.n > n)) n = o.n; }); }); return n == null ? 0 : n; }
  /* 몇 번째인지. 큰 생신·큰 해는 big */
  function countText(kind, n) { if (n == null || n < 1) return kind === 'memorial' && n === 0 ? '별세하신 해' : ''; return kind === 'birth' ? '만 ' + n + '세' : kind === 'memorial' ? n + '주기' : n + '주년'; }
  function bigText(kind, n) { if (n == null) return ''; if (kind === 'birth') return { 1: '첫돌', 60: '환갑', 69: '칠순(세는나이 70)', 79: '팔순(세는나이 80)', 89: '구순(세는나이 90)', 99: '백수(세는나이 100)' }[n] || ''; if (kind === 'wedding') return { 1: '첫 해', 25: '은혼', 50: '금혼', 60: '회혼' }[n] || (n > 0 && n % 10 === 0 ? n + '주년' : ''); if (kind === 'memorial') return n === 1 ? '첫 기일' : ''; return ''; }
  function kindLabel(k) { return label(KINDS, k); }

  /* ------------------------------------------------------------ 연락 · 점검 */
  function lastCare(db, p) { return db.care.reduce(function (m, c) { return ((c.own === 'p' && c.oid === p.id) || (c.own === 'h' && p.homeId && c.oid === p.homeId)) && c.at > m ? c.at : m; }, ''); }
  function lastMap(db) { var m = Object.create(null); db.care.forEach(function (c) { var k = c.own + c.oid; if (!(m[k] > c.at)) m[k] = c.at; }); return function (p) { var a = m['p' + p.id] || '', b = p.homeId && m['h' + p.homeId] || ''; return a > b ? a : b; }; }
  function mark(db, e, iso, o) { var y = +iso.slice(0, 4), c = doneOf(db, e, y); if (c) db.care.splice(db.care.indexOf(c), 1); c = care({ own: e.own, oid: e.oid, key: e.key, year: y, at: o.at || todayISO(), how: o.how, note: o.note }); db.care.push(c); return c; }
  function checks(db) {
    var P = db.people.filter(live), H = index(db.homes), out = [], last = lastMap(db), t = todayISO(), seen = {}, add = function (k, title, help, list) { if (list.length) out.push({ k: k, title: title, help: help, list: list }); }, kid = function (p) { var a = age(p); return /어린이|유아|영아/.test(p.order) || (a != null && a < 13); };
    add('nohome', '가정이 없는 분', '가정에 넣으면 주소와 목장이 함께 보입니다', P.filter(function (p) { return !H[p.homeId]; }));
    add('nogroup', '목장이 없는 분', '', P.filter(function (p) { return H[p.homeId] && !H[p.homeId].group; }));
    add('nobirth', '생일이 없는 분', '생일이 있어야 챙길 날을 알려 드립니다', P.filter(function (p) { return !p.birth; }));
    add('nophone', '연락처가 없는 분', '어린이는 빼고 셉니다', P.filter(function (p) { return !p.phone && !kid(p); }));
    var ph = {}, nm = {}; P.forEach(function (p) { var d = digits(p.phone); if (d) (ph[d] = ph[d] || []).push(p); (nm[p.name] = nm[p.name] || []).push(p); });
    add('dupphone', '같은 번호를 쓰는 분', '한 가정 안에서 같은 번호는 빼고 셉니다', Object.keys(ph).reduce(function (a, k) { var x = ph[k]; return x.length > 1 && x.some(function (p) { return !p.homeId || p.homeId !== x[0].homeId; }) ? a.concat(x) : a; }, []));
    add('samename', '이름이 같은 분', '다른 분인지, 두 번 적힌 분인지 살펴보세요', Object.keys(nm).reduce(function (a, k) { return nm[k].length > 1 ? a.concat(nm[k]) : a; }, []));
    add('stale', STALE + '일 넘게 연락이 없는 분', '한 번이라도 기록한 분만 셉니다', P.filter(function (p) { var a = last(p); return a && daysTo(a) < -STALE; })); return out;
  }

  Object.assign(CD, { WD: WD, RELS: RELS, ORDERS: ORDERS, STATES: STATES, VIS: VIS, KINDS: KINDS, HOWS: HOWS, STALE: STALE, now: now, setNow: setNow, esc: esc, has: has, isObj: isObj, arr: arr, str: str, line: line, memo: memo, lines: lines, pad: pad, uid: uid, cleanId: cleanId, int: int, isoOf: isoOf, todayISO: todayISO, nowIso: nowIso, parseISO: parseISO, isDate: isDate, isStamp: isStamp, addDays: addDays, daysTo: daysTo, fmtMD: fmtMD, fmtLong: fmtLong, fmtShort: fmtShort, dayWord: dayWord, byId: byId, touch: touch, josa: josa, label: label, oneOf: oneOf, comma: comma,
    ymd: ymd, okDay: okDay, looseDay: looseDay, dayText: dayText, occ: occ, cho: cho, letter: letter, digits: digits, phone: phone, maskPhone: maskPhone, noRRN: noRRN, home: home, person: person, day: day, care: care, got: got, normalize: normalize, index: index, emptyDB: emptyDB, hasData: hasData, live: live, family: family, homeOf: homeOf, homeName: homeName, called: called, visOf: visOf, allowed: allowed, openHome: openHome, openName: openName, groupOf: groupOf, areas: areas, byName: byName, find: find, setHead: setHead, dropHome: dropHome, dropPerson: dropPerson, sources: sources, between: between, doneOf: doneOf, nextOf: nextOf, age: age, countText: countText, bigText: bigText, kindLabel: kindLabel, lastCare: lastCare, mark: mark, checks: checks });
})(typeof window !== 'undefined' ? window : globalThis);

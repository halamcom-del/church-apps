/* =========================================================================
   주보 만들기 1.0 — core (순수 로직: DOM 없음, Node 테스트 가능)
   주보 자료 모양 · 예배 틀 · 시간 계산 · 절기 · 지난주 복사 · 준비 점검
   ========================================================================= */
(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};

  /* --------------------------------------------------------------- 상수 */
  var WORSHIP_TYPES = ['주일예배', '수요예배', '금요기도회', '새벽기도', '병원·요양원 예배', '교육·특강', '특별 예배'];
  /* 순서 종류. num = 찬송가 장·교독문 번호(숫자만, 가사·본문은 싣지 않음) */
  var KINDS = [
    { k: 'call', label: '예배로 부름', min: 2, stand: true },
    { k: 'hymn', label: '찬송', min: 4, num: '장', person: '다같이', stand: true },
    { k: 'responsive', label: '교독문', min: 3, num: '번', person: '다같이', stand: true },
    { k: 'creed', label: '신앙고백', min: 1, person: '다같이', stand: true },
    { k: 'prayer', label: '기도', min: 4 },
    { k: 'reading', label: '성경 봉독', min: 3 },
    { k: 'praise', label: '경배와 찬양', min: 15, person: '찬양팀', stand: true },
    { k: 'choir', label: '성가대 찬양', min: 5, person: '성가대' },
    { k: 'sermon', label: '설교', min: 30 },
    { k: 'offering', label: '봉헌', min: 4 },
    { k: 'sacrament', label: '성례', min: 15 },
    { k: 'notice', label: '광고', min: 3 },
    { k: 'benediction', label: '축도', min: 1, stand: true },
    { k: 'other', label: '기타', min: 2 }
  ];
  var ROLES = [{ k: 'leader', label: '인도' }, { k: 'people', label: '회중' }, { k: 'all', label: '함께' }];
  var DUTY_ROLES = ['인도', '대표기도', '성경 봉독', '봉헌기도', '찬양', '안내', '방송', '차량'];
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  /* 인쇄 글자 단계(pt). 0이 기본 */
  var STEPS = { '-1': 12.5, '0': 11.5, '1': 10.6, '2': 9.8, '3': 9 };
  var STEP_LABEL = { '-1': '크게', '0': '보통', '1': '조금 작게', '2': '작게', '3': '가장 작게' };
  var LIMIT = { items: 60, ads: 40, prayers: 40, duties: 20, lines: 40, songs: 20, links: 6, services: 12, text: 6000, short: 200 };

  /* --------------------------------------------------------------- utils */
  var _now = null;
  function now() { return _now ? new Date(_now.getTime()) : new Date(); }
  function setNow(d) { _now = d ? new Date(d) : null; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function br(v) { return esc(v).replace(/\r\n|\r|\n/g, '<br>'); }
  var seq = 0;
  function uid(p) { seq++; return (p || 'id') + '_' + Date.now().toString(36) + seq.toString(36) + Math.random().toString(36).slice(2, 6); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return isoOf(now()); }
  function parseISO(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\d/.test(s)) return null;
    var p = s.slice(0, 10).split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2]);
    return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2] ? d : null;
  }
  function isISO(s) { return typeof s === 'string' && s.length === 10 && !!parseISO(s); }
  function fmtDate(s) { var d = parseISO(s); return d ? d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')' : ''; }
  function fmtLong(s) { var d = parseISO(s); return d ? d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일' : ''; }
  function fmtMD(s) { var d = parseISO(s); return d ? (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일' : ''; }
  function shortMD(s) { var d = parseISO(s); return d ? (d.getMonth() + 1) + '/' + d.getDate() + '(' + WD[d.getDay()] + ')' : ''; }
  function addDays(iso, n) { var d = parseISO(iso); if (!d) return iso; d.setDate(d.getDate() + n); return isoOf(d); }
  function daysBetween(a, b) { var x = parseISO(a), y = parseISO(b); return x && y ? Math.round((y - x) / 86400000) : 0; }
  function nextSundayISO(from) { var d = parseISO(from || todayISO()); d.setDate(d.getDate() + ((7 - d.getDay()) % 7)); return isoOf(d); }
  function relDay(iso) {
    var n = daysBetween(todayISO(), iso);
    if (n === 0) return '오늘'; if (n === 1) return '내일'; if (n === -1) return '어제';
    if (n > 0) return n < 14 ? n + '일 뒤' : Math.round(n / 7) + '주 뒤';
    n = -n; return n < 14 ? n + '일 전' : n < 63 ? Math.round(n / 7) + '주 전' : Math.round(n / 30) + '달 전';
  }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function str(v, max) { var s = v == null || typeof v === 'object' ? '' : String(v); return max ? s.slice(0, max) : s; }
  function arr(v, max) { return (Array.isArray(v) ? v : []).slice(0, max || 1000); }
  function objs(v, max) { return arr(v, max).filter(function (x) { return x && typeof x === 'object' && !Array.isArray(x); }); }
  function int(v, lo, hi, def) { var n = Math.round(Number(v)); if (v === '' || v == null || isNaN(n)) n = def; return Math.max(lo, Math.min(hi, n)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function oneLine(s) { return String(s == null ? '' : s).replace(/\s*[\r\n]+\s*/g, ' ').trim(); }
  /* 주소는 http/https만 */
  function safeUrl(u) {
    u = str(u, 500).trim();
    if (/^www\./i.test(u)) u = 'https://' + u;
    return /^https?:\/\/[^\s<>"'`\\@\/?#]+(?:[\/?#][^\s<>"'`\\]*)?$/i.test(u) ? u : '';
  }

  /* --------------------------------------------------------------- 시각 */
  function parseClock(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(str(s).trim()); if (!m || +m[1] > 23 || +m[2] > 59) return null; return +m[1] * 60 + +m[2]; }
  function fmtClock(n) { n = ((Math.round(n) % 1440) + 1440) % 1440; return pad(Math.floor(n / 60)) + ':' + pad(n % 60); }
  function normTime(s, def) { var p = parseClock(s); return p == null ? (def == null ? '' : def) : fmtClock(p); }
  function timeKo(s) { var p = parseClock(s); if (p == null) return ''; var h = Math.floor(p / 60), m = p % 60, h12 = h % 12 || 12; return (h < 12 ? '오전 ' : '오후 ') + h12 + '시' + (m ? ' ' + m + '분' : ''); }
  /* 순서마다 시작·끝. '예배 전' 준비(pre)는 시작 시각에서 거꾸로 셈. 자정을 넘기면 day=1 */
  function schedule(b) {
    var start = parseClock(b.start); if (start == null) start = 660;
    var pre = 0, tot = 0;
    b.items.forEach(function (x) { if (x.pre) pre += x.min; else tot += x.min; });
    var cp = start - pre, cur = start;
    function lab(n) { return { t: fmtClock(n), day: Math.floor(n / 1440) }; }
    var rows = b.items.map(function (x) {
      var s; if (x.pre) { s = cp; cp += x.min; } else { s = cur; cur += x.min; }
      var a = lab(s), z = lab(s + x.min);
      return { id: x.id, from: s, to: s + x.min, start: a.t, end: z.t, startDay: a.day, endDay: z.day, min: x.min, pre: !!x.pre };
    });
    var e = lab(start + tot), diff = b.target ? tot - b.target : 0;
    return { rows: rows, start: fmtClock(start), end: e.t, endDay: e.day, total: tot, target: b.target, diff: diff, over: !!b.target && diff > 0, preStart: pre ? fmtClock(start - pre) : '' };
  }
  function dayMark(day) { return day > 0 ? '다음 날 ' : day < 0 ? '전날 ' : ''; }
  function diffLabel(s) { return !s.target ? '' : s.diff > 0 ? '목표보다 ' + s.diff + '분 깁니다' : s.diff < 0 ? '목표까지 ' + -s.diff + '분 여유' : '목표 시간과 꼭 맞습니다'; }

  /* --------------------------------------------------------------- 자료 모양 */
  function kindOf(k) { for (var i = 0; i < KINDS.length; i++) if (KINDS[i].k === k) return KINDS[i]; return null; }
  function roleLabel(k) { for (var i = 0; i < ROLES.length; i++) if (ROLES[i].k === k) return ROLES[i].label; return '함께'; }
  function song(x) { return { title: oneLine(str(x.title, 120)), hymn: str(x.hymn).replace(/\D/g, '').slice(0, 4) }; }
  function item(raw) {
    raw = raw || {};
    var kd = kindOf(raw.kind) || kindOf('other');
    return {
      id: str(raw.id, 60) || uid('it'), kind: kd.k,
      title: raw.title == null ? kd.label : str(raw.title, 80),
      num: str(raw.num).replace(/\D/g, '').slice(0, 4),
      ref: str(raw.ref, LIMIT.short), person: str(raw.person, 60),
      min: int(raw.min, 0, 600, kd.min),
      stand: raw.stand == null ? !!kd.stand : !!raw.stand,
      pub: raw.pub !== false, pre: !!raw.pre,
      say: str(raw.say, 1500), cue: str(raw.cue, 1500),
      text: str(raw.text, LIMIT.text), textOn: raw.textOn == null ? !!str(raw.text) : !!raw.textOn,
      lines: objs(raw.lines, LIMIT.lines).map(function (l) { return { id: str(l.id, 60) || uid('ln'), who: ROLES.some(function (r) { return r.k === l.who; }) ? l.who : 'leader', text: str(l.text, 1500) }; }),
      songs: objs(raw.songs, LIMIT.songs).map(song).filter(function (s) { return s.title || s.hymn; })
    };
  }
  function ad(raw) { raw = raw || {}; return { id: str(raw.id, 60) || uid('ad'), text: str(raw.text, 1500), until: isISO(raw.until) ? raw.until : '', repeat: !!raw.repeat, src: str(raw.src, 120) }; }
  function prayer(raw) { raw = raw || {}; return { id: str(raw.id, 60) || uid('pr'), text: str(raw.text, 1000) }; }
  function duty(raw) { raw = raw || {}; return { id: str(raw.id, 60) || uid('du'), role: str(raw.role, 40), now: str(raw.now, 120), next: str(raw.next, 120) }; }
  function dedupe(list, pre) { var seen = {}; list.forEach(function (x) { if (seen[x.id]) x.id = uid(pre); seen[x.id] = 1; }); return list; }
  function layout(raw) {
    raw = raw || {};
    var o = { step: {}, tight: {}, place: { texts: 2, prayers: 3, duties: 4, info: 4 } }, rs = raw.step || {}, rt = raw.tight || {}, rp = raw.place || {};
    [1, 2, 3, 4].forEach(function (p) { o.step[p] = int(rs[p], -1, 3, 0); o.tight[p] = !!rt[p]; });
    ['texts', 'prayers', 'duties', 'info'].forEach(function (k) { if ([2, 3, 4].indexOf(Number(rp[k])) >= 0) o.place[k] = Number(rp[k]); });
    return o;
  }
  function strMap(raw, max) { var o = {}; if (raw && typeof raw === 'object') Object.keys(raw).slice(0, max || 400).forEach(function (k) { if (typeof raw[k] === 'string' && !/^__/.test(k)) o[k] = raw[k].slice(0, 6000); }); return o; }
  function bulletin(raw) {
    raw = raw || {};
    var t = now().toISOString();
    return {
      id: str(raw.id, 60) || uid('bl'), date: isISO(raw.date) ? raw.date : nextSundayISO(),
      type: str(raw.type, 40).trim() || '주일예배', name: str(raw.name, 60).trim() || '주일 낮 예배',
      start: normTime(raw.start, '11:00'), target: int(raw.target, 0, 600, 70), place: str(raw.place, 60), no: str(raw.no, 30),
      preacher: str(raw.preacher, 60), leader: str(raw.leader, 60), sermonTitle: str(raw.sermonTitle, 120), sermonText: str(raw.sermonText, 120), series: str(raw.series, 80),
      seasonName: str(raw.seasonName, 40), verse: str(raw.verse, 300), coverId: str(raw.coverId, 60),
      items: dedupe(objs(raw.items, LIMIT.items).map(item), 'it'),
      ads: dedupe(objs(raw.ads, LIMIT.ads).map(ad), 'ad'),
      prayers: dedupe(objs(raw.prayers, LIMIT.prayers).map(prayer), 'pr'),
      duties: dedupe(objs(raw.duties, LIMIT.duties).map(duty), 'du'),
      layout: layout(raw.layout), skip: { ads: !!(raw.skip && raw.skip.ads), prayers: !!(raw.skip && raw.skip.prayers), duties: !!(raw.skip && raw.skip.duties) },
      planId: str(raw.planId, 80), recv: strMap(raw.recv), sample: !!raw.sample,
      createdAt: str(raw.createdAt, 40) || t, updatedAt: str(raw.updatedAt, 40) || t
    };
  }
  function emptyDB() {
    return {
      app: 'bulletin-maker', version: 1, updatedAt: '',
      settings: { church: '', line: '', motto: '', address: '', phone: '', pastor: '', leader: '', place: '', info: '', links: [], services: [], printFont: 'serif',
        theme: 'auto', fontScale: 1, seasonMode: 'creation', lastBackupAt: '', onboarded: false },
      bulletins: [], library: [], images: {}
    };
  }
  function link(x) { return { id: str(x.id, 60) || uid('lk'), label: str(x.label, 40), url: str(x.url, 500) }; }
  function svcTime(x) { return { id: str(x.id, 60) || uid('sv'), name: str(x.name, 40), time: str(x.time, 60), place: str(x.place, 40) }; }
  function libItem(x) { x = x || {}; return { id: str(x.id, 60) || uid('tx'), title: str(x.title, 80).trim() || '제목 없는 글', cat: str(x.cat, 20) || '기타', text: str(x.text, LIMIT.text) }; }
  function normalize(raw) {
    if (!raw || typeof raw !== 'object') return emptyDB();
    if (WB.V1 && WB.V1.is(raw)) return WB.V1.migrate(raw).db;
    var d = emptyDB(), s = raw.settings || {}, st = d.settings;
    ['church', 'line', 'motto', 'address', 'phone', 'pastor', 'leader', 'place', 'lastBackupAt'].forEach(function (k) { st[k] = str(s[k], 300); });
    st.info = str(s.info, 1500);
    st.links = objs(s.links, LIMIT.links).map(link);
    st.services = objs(s.services, LIMIT.services).map(svcTime);
    if (s.printFont === 'sans') st.printFont = 'sans';
    if (['auto', 'light', 'dark', 'device'].indexOf(s.theme) >= 0) st.theme = s.theme === 'light' ? 'auto' : s.theme;
    if ([1, 1.12, 1.25, 1.4].indexOf(Number(s.fontScale)) >= 0) st.fontScale = Number(s.fontScale);
    if (['creation', 'general', 'fixed'].indexOf(s.seasonMode) >= 0) st.seasonMode = s.seasonMode;
    st.onboarded = !!s.onboarded;
    d.bulletins = dedupe(objs(raw.bulletins, 3000).map(bulletin), 'bl');
    d.library = dedupe(objs(raw.library, 500).map(libItem), 'tx');
    var im = raw.images && typeof raw.images === 'object' ? raw.images : {};
    d.bulletins.forEach(function (b) {
      if (!b.coverId) return;
      var v = Object.prototype.hasOwnProperty.call(im, b.coverId) ? im[b.coverId] : '';
      if (isImage(v)) d.images[b.coverId] = v; else b.coverId = '';
    });
    d.updatedAt = str(raw.updatedAt, 40);
    return d;
  }
  function isImage(v) { return typeof v === 'string' && v.length < 3e6 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(v); }

  /* --------------------------------------------------------------- 절기 */
  function modeOf(db) { return db && db.settings.seasonMode === 'general' ? 'general' : 'creation'; }
  function seasonFor(iso, mode) {
    var d = parseISO(iso) || now(), s = root.Liturgy.seasonOf(d, mode || 'creation'), sp = root.Liturgy.specialsOn(d);
    var auto = sp.length ? sp[0].name : d.getDay() === 0 ? (s.key === 'christmas' ? '성탄절 후 ' + (d.getMonth() === 11 || d.getDate() === 1 ? '첫째' : '둘째') + ' 주일' : s.label.replace(/ 주$/, ' 주일')) : s.label;
    return { key: s.key, name: s.name, label: auto, band: s.band, tint: s.tint, soft: s.soft };
  }
  function seasonLabel(b, mode) { return b.seasonName.trim() || seasonFor(b.date, mode).label; }

  /* --------------------------------------------------------------- 순서 한 줄 읽기(자동 채움 포함) */
  function dutyFor(b, title) {
    var t = title.replace(/\s/g, ''), r = b.duties.filter(function (d) { var x = d.role.replace(/\s/g, ''); return x && d.now.trim() && t.indexOf(x) >= 0; })[0];
    return r ? r.now.trim() : '';
  }
  function autoPerson(b, it) {
    var t = it.title || '';
    if (it.kind === 'sermon' || it.kind === 'benediction') return b.preacher.trim();
    var d = dutyFor(b, t); if (d) return d;
    if (it.kind === 'call' || it.kind === 'notice') return b.leader.trim();
    var k = kindOf(it.kind); return k && k.person || '';
  }
  function personOf(b, it) { return it.person.trim() || autoPerson(b, it); }
  function autoRef(b, it) { return it.kind === 'sermon' ? b.sermonTitle.trim() : it.kind === 'reading' ? b.sermonText.trim() : ''; }
  function detailOf(b, it) {
    var k = kindOf(it.kind), out = [];
    if (k.num && it.num) out.push(it.num + k.num);
    var r = it.ref.trim() || autoRef(b, it); if (r) out.push(r);
    return out.join(' ');
  }
  function songLabel(s) {
    if (s.hymn && new RegExp('(^|\\D)0*' + s.hymn + '\\s*장').test(s.title)) return s.title; /* 2호 곡 이름에 이미 장 번호가 있을 때 */
    return s.title + (s.hymn ? (s.title ? ' (찬송 ' : '찬송 ') + s.hymn + '장' + (s.title ? ')' : '') : '');
  }
  /* 한 줄에 한 곡. "제목 (찬송 123장)"이나 "찬송 123장"의 번호도 알아봄 */
  function parseSongs(text) {
    return str(text, 4000).split(/\r?\n/).map(function (l) {
      l = l.trim(); var m = /^(.*?)\s*\(\s*(?:찬송가?|새찬송가)?\s*(\d{1,4})\s*장\s*\)$/.exec(l) || /^()(?:찬송가?|새찬송가)?\s*(\d{1,4})\s*장$/.exec(l);
      return song(m ? { title: m[1], hymn: m[2] } : { title: l });
    }).filter(function (s) { return s.title || s.hymn; }).slice(0, LIMIT.songs);
  }
  function titleOf(it) { return it.title.trim() || kindOf(it.kind).label; }
  /* 회중에게 보이는 것만: 이 함수 밖에서 say·cue·내부 순서를 공개물에 넣지 않습니다 */
  function publicItems(b) {
    return b.items.filter(function (x) { return x.pub; }).map(function (x) {
      return { title: titleOf(x), detail: detailOf(b, x), person: personOf(b, x), stand: x.stand, kind: x.kind, songs: x.songs.map(songLabel),
        text: x.textOn ? x.text.trim() : '', lines: x.textOn ? x.lines.filter(function (l) { return l.text.trim(); }).map(function (l) { return { who: l.who, text: l.text.trim() }; }) : [] };
    });
  }
  function liveAds(b) { return b.ads.filter(function (a) { return a.text.trim() && (!a.until || a.until >= b.date); }); }
  function pastAds(b) { return b.ads.filter(function (a) { return a.until && a.until < b.date; }); }
  function livePrayers(b) { return b.prayers.filter(function (a) { return a.text.trim(); }); }
  function liveDuties(b) { return b.duties.filter(function (d) { return d.role.trim() && (d.now.trim() || d.next.trim()); }); }

  /* --------------------------------------------------------------- 예배 틀 */
  function I(kind, title, o) { return Object.assign({ kind: kind, title: title }, o || {}); }
  var CHECK = I('other', '방송 점검', { person: '방송실', min: 10, pub: false, pre: true, cue: '마이크, 자막, 반주 소리를 확인합니다', stand: false });
  function hymn(t) { return I('hymn', t, { cue: '찬송 자막' }); }
  var SERMON = I('sermon', '설교', { cue: '설교 제목 자막, 본문 자막' });
  var NOTICE = I('notice', '광고', { say: '자세한 내용은 주보를 봐 주시기 바랍니다.', cue: '광고 자막' });
  var LORD = I('prayer', '주기도문', { person: '다같이', min: 1, stand: true, lib: 'lord', textOn: false, cue: '주기도문 자막' });
  var CREED = I('creed', '신앙고백', { ref: '사도신경', lib: 'creed', textOn: false, cue: '사도신경 자막' });
  var TEMPLATES = [
    { v: 'sunday', label: '주일 낮 예배', type: '주일예배', start: '11:00', target: 70, hint: '부름부터 축도까지 13가지', items: [CHECK, I('call', '예배로 부름'), hymn('경배 찬송'), I('responsive', '교독문', { cue: '교독문 자막' }), CREED, hymn('찬송'),
      I('prayer', '대표기도', { cue: '기도 마이크' }), I('reading', '성경 봉독', { cue: '성경 본문 자막' }), I('choir', '성가대 찬양', { cue: '성가대 마이크, 곡명 자막' }), SERMON, hymn('결단 찬송'), I('offering', '봉헌기도'), NOTICE, I('benediction', '축도')] },
    { v: 'wednesday', label: '수요예배', type: '수요예배', start: '19:30', target: 55, hint: '짧고 단순한 저녁 예배', items: [CHECK, hymn('찬송'), I('prayer', '기도', { cue: '기도 마이크' }), I('reading', '성경 봉독', { cue: '성경 본문 자막' }), SERMON, hymn('찬송'), I('prayer', '합심기도', { person: '다같이', min: 6 }), NOTICE, I('benediction', '축도')] },
    { v: 'friday', label: '금요기도회', type: '금요기도회', start: '21:00', target: 90, hint: '찬양과 말씀, 함께하는 기도', items: [CHECK, I('praise', '경배와 찬양', { cue: '찬양 자막' }), I('prayer', '기도'), I('reading', '성경 봉독', { cue: '성경 본문 자막' }), SERMON, I('praise', '응답 찬양', { min: 8, cue: '찬양 자막' }), I('prayer', '합심기도', { person: '다같이', min: 20, cue: '기도제목 자막' }), NOTICE, I('benediction', '축도')] },
    { v: 'dawn', label: '새벽기도', type: '새벽기도', start: '05:30', target: 40, hint: '찬송, 말씀, 기도', items: [hymn('찬송'), I('reading', '성경 봉독'), I('sermon', '말씀', { min: 15 }), I('prayer', '개인기도', { person: '다같이', min: 15 })] },
    { v: 'christmas', label: '성탄 예배', type: '특별 예배', start: '11:00', target: 75, hint: '성탄 촛불과 특별 찬양', items: [CHECK, I('call', '성탄 촛불 점화', { min: 3, cue: '조명을 낮추고 촛불에 맞춤' }), I('call', '예배로 부름'), hymn('성탄 찬송'), I('prayer', '대표기도', { cue: '기도 마이크' }), I('reading', '성경 봉독', { cue: '성경 본문 자막' }), I('choir', '성탄 찬양', { min: 8, cue: '성가대 마이크, 곡명 자막' }), SERMON, hymn('성탄 찬송'), I('offering', '봉헌기도'), NOTICE, I('benediction', '축도')] },
    { v: 'watchnight', label: '송구영신 예배', type: '특별 예배', start: '22:50', target: 90, hint: '자정을 넘기는 시각까지 계산', items: [CHECK, I('call', '예배로 부름'), hymn('찬송'), I('prayer', '대표기도', { cue: '기도 마이크' }), I('other', '한 해 돌아보기', { min: 8, cue: '영상 재생' }), I('reading', '성경 봉독', { cue: '성경 본문 자막' }), I('sermon', '설교', { min: 25, cue: '설교 제목 자막' }), I('prayer', '감사와 결단의 기도', { person: '다같이', min: 15 }), I('other', '새해맞이', { person: '다같이', min: 2, cue: '자정 시계 화면' }), hymn('새해 찬송'), I('offering', '봉헌기도'), NOTICE, I('benediction', '축도')] },
    { v: 'hospital', label: '병원·요양원 예배', type: '병원·요양원 예배', start: '14:00', target: 30, hint: '앉아서 드리는 30분 예배', items: [I('call', '환영과 부름', { stand: false }), I('hymn', '찬송', { min: 3, stand: false }), I('prayer', '기도', { min: 3 }), I('reading', '성경 봉독', { min: 2 }), I('sermon', '말씀', { min: 10 }), I('prayer', '위로의 기도', { min: 4 }), I('prayer', '주기도문', { person: '다같이', min: 1, lib: 'lord', textOn: true }), I('benediction', '축도', { stand: false })] },
    { v: 'blank', label: '빈 순서', type: '주일예배', start: '11:00', target: 60, hint: '처음부터 직접 만들기', items: [] }
  ];
  function template(v) { for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].v === v) return TEMPLATES[i]; return TEMPLATES[0]; }
  function templateForType(type) { var n = normType(type); return n === '수요예배' ? 'wednesday' : n === '금요기도회' ? 'friday' : n === '새벽기도' ? 'dawn' : n === '병원·요양원 예배' ? 'hospital' : 'sunday'; }
  function templateItems(v) {
    return template(v).items.map(function (x) { var o = clone(x); if (o.lib && WB.Library) o.text = WB.Library.text(o.lib); return item(o); });
  }
  /* 예배 이름이 앱마다 조금씩 달라도 같은 예배로 알아봄 */
  function normType(s) {
    s = str(s).replace(/\s/g, '');
    if (/병원|요양/.test(s)) return '병원·요양원 예배';
    if (/수요/.test(s)) return '수요예배'; if (/금요/.test(s)) return '금요기도회'; if (/새벽/.test(s)) return '새벽기도';
    if (/교육|특강/.test(s)) return '교육·특강';
    if (/청년|중고등|학생|유년|유치|어린이부|교육부/.test(s)) return s;
    if (/주일오후|주일저녁|주일찬양/.test(s)) return s;
    if (/주일/.test(s)) return '주일예배';
    if (/특별|성탄|송구영신|부활|고난/.test(s)) return '특별 예배';
    return s;
  }
  function nextNo(no, fromISO, toISO) {
    no = str(no).trim(); if (!no) return '';
    var y1 = str(fromISO).slice(0, 4), y2 = str(toISO).slice(0, 4), m = /^(\d{4})(\D+)(\d+)$/.exec(no);
    if (m && m[1] === y1 && y2 > y1) return y2 + m[2] + '1';
    return no.replace(/(\d+)(?!.*\d)/, function (x) { var n = String(Number(x) + 1); while (n.length < x.length) n = '0' + n; return n; });
  }
  function defaultDuties() { return DUTY_ROLES.map(function (r) { return duty({ role: r }); }); }
  function fromTemplate(db, v, date) {
    var t = template(v), s = db.settings, last = lastOf(db, t.type, date);
    return bulletin({ date: date, type: t.type, name: t.label === '빈 순서' ? '주일 낮 예배' : t.label, start: t.start, target: t.target, place: s.place, preacher: s.pastor, leader: s.leader,
      no: last ? nextNo(last.no, last.date, date) : '', items: templateItems(v), duties: defaultDuties() });
  }
  /* 예배 틀마다 알맞은 다음 날짜 */
  function defaultDate(db, v) {
    var t = todayISO(), y = Number(t.slice(0, 4));
    function dow(n) { var d = parseISO(t); d.setDate(d.getDate() + ((n - d.getDay() + 7) % 7)); return isoOf(d); }
    if (v === 'christmas' || v === 'watchnight') { var e = v === 'christmas' ? '-12-25' : '-12-31'; return y + e >= t ? y + e : (y + 1) + e; }
    if (v === 'hospital') return t;
    if (v === 'dawn') return addDays(t, 1);
    var iso = dow(v === 'wednesday' ? 3 : v === 'friday' ? 5 : 0), ty = normType(template(v).type), n = 0;
    while (n++ < 60 && db.bulletins.some(function (b) { return b.date === iso && normType(b.type) === ty; })) iso = addDays(iso, 7);
    return iso;
  }
  /* 이 날보다 앞선, 같은 예배의 가장 가까운 주보 */
  function lastOf(db, type, before) {
    var n = normType(type);
    return db.bulletins.filter(function (b) { return normType(b.type) === n && (!before || b.date < before); }).sort(function (a, b) { return b.date.localeCompare(a.date); })[0] || null;
  }
  function nextDateFor(b) {
    var d = addDays(b.date, 7), t = todayISO(), n = 0;
    while (d < t && n++ < 600) d = addDays(d, 7);
    return d;
  }
  /* 지난주 주보에서 시작: 날짜·호수는 다음으로, 주마다 바뀌는 것은 비움, 매주 싣는 광고는 남김 */
  function copyForNext(last, date) {
    date = isISO(date) ? date : nextDateFor(last);
    var c = clone(last), oneWeek = daysBetween(last.date, date) <= 7, map = {};
    c.id = ''; c.date = date; c.no = nextNo(last.no, last.date, date);
    c.sermonTitle = ''; c.sermonText = ''; c.seasonName = ''; c.verse = ''; c.planId = ''; c.recv = {}; c.sample = false; c.createdAt = ''; c.updatedAt = ''; c.skip = {};
    last.duties.forEach(function (d) { if (d.now.trim()) map[d.role.replace(/\s/g, '')] = d.now.trim(); });
    c.items.forEach(function (x) {
      x.id = ''; x.num = ''; x.songs = [];
      if (['reading', 'sermon', 'choir', 'hymn', 'praise', 'responsive'].indexOf(x.kind) >= 0) x.ref = '';
      if (['reading', 'responsive', 'hymn'].indexOf(x.kind) >= 0) { x.text = ''; x.lines = []; x.textOn = false; }
      if (x.kind === 'sermon' && x.person.trim() === last.preacher.trim()) x.person = '';
      if ((x.kind === 'prayer' || x.kind === 'offering') && x.person !== '다같이') x.person = '';
      x.lines.forEach(function (l) { l.id = ''; });
    });
    c.duties = last.duties.map(function (d) { return { role: d.role, now: oneWeek ? d.next : '', next: '' }; });
    var lead = c.duties.filter(function (d) { return d.role.replace(/\s/g, '') === '인도'; })[0];
    if (lead && lead.now.trim()) c.leader = lead.now.trim();
    c.ads = last.ads.filter(function (a) { return a.repeat ? (!a.until || a.until >= date) : a.until && a.until >= date; }).map(function (a) { a = clone(a); a.id = ''; return a; });
    c.prayers.forEach(function (p) { p.id = ''; });
    c.layout = layout({ place: last.layout.place });
    return bulletin(c);
  }
  function duplicate(b) { var c = clone(b); c.id = ''; c.sample = false; c.planId = ''; c.recv = {}; c.createdAt = ''; c.updatedAt = ''; c.name = b.name + ' (사본)'; return bulletin(c); }

  /* --------------------------------------------------------------- 찾기 */
  function byDate(a, b) { return a.date.localeCompare(b.date) || a.start.localeCompare(b.start); }
  function upcoming(db) { var t = todayISO(); return db.bulletins.filter(function (b) { return b.date >= t; }).sort(byDate); }
  function past(db) { var t = todayISO(); return db.bulletins.filter(function (b) { return b.date < t; }).sort(function (a, b) { return byDate(b, a); }); }
  /* 홈에서 먼저 보여 줄 주보: 오는 주일 것, 없으면 그 전에 있는 예배 */
  function focus(db) {
    var sun = nextSundayISO(), up = upcoming(db);
    return up.filter(function (b) { return b.date === sun && normType(b.type) === '주일예배'; })[0] || up.filter(function (b) { return b.date <= sun; })[0] || null;
  }

  /* --------------------------------------------------------------- 준비 점검 */
  function readiness(db, b) {
    var out = [];
    function add(code, group, ok, label, to) { out.push(Object.assign({ code: code, group: group, ok: !!ok, label: label }, to)); }
    add('church', 'info', db.settings.church.trim(), '교회 이름', { route: '#/church', focus: 'f-church' });
    add('preacher', 'info', b.preacher.trim(), '설교자', { tab: 'info', focus: 'f-preacher' });
    if (b.items.some(function (x) { return x.kind === 'sermon'; }) || !b.items.length) {
      add('sermonTitle', 'info', b.sermonTitle.trim(), '설교 제목', { tab: 'info', focus: 'f-sermonTitle' });
      add('sermonText', 'info', b.sermonText.trim(), '설교 본문', { tab: 'info', focus: 'f-sermonText' });
    }
    add('items', 'order', b.items.some(function (x) { return x.pub; }), b.items.length ? '주보에 보일 순서' : '예배 순서', { tab: 'order', focus: '' });
    b.items.forEach(function (x, i) {
      if (!x.pub) return;
      var n = (i + 1) + '번 ' + titleOf(x);
      if (x.kind === 'hymn' || x.kind === 'responsive') add('num', 'order', x.num || x.ref.trim(), n + ' 번호', { tab: 'order', item: x.id, focus: 'i-num' });
      if (x.kind === 'praise') add('songs', 'order', x.songs.length || x.ref.trim(), n + ' 곡', { tab: 'order', item: x.id, focus: 'i-ref' });
      if (['prayer', 'offering', 'reading', 'call', 'sermon', 'benediction'].indexOf(x.kind) >= 0) add('person', 'order', personOf(b, x), n + ' 맡은 분', { tab: 'order', item: x.id, focus: 'i-person' });
    });
    var sc = schedule(b);
    if (b.target && b.items.length) add('time', 'order', !sc.over, sc.over ? '예상 시간이 목표보다 ' + sc.diff + '분 깁니다' : '예상 시간', { tab: 'order', focus: '' });
    add('ads', 'news', liveAds(b).length || b.skip.ads, '광고', { tab: 'news', focus: 'ad-new', skip: 'ads' });
    add('prayers', 'news', livePrayers(b).length || b.skip.prayers, '기도제목', { tab: 'news', focus: 'pr-new', skip: 'prayers' });
    add('duties', 'duty', b.duties.some(function (d) { return d.next.trim(); }) || b.skip.duties, '다음 주 섬김이', { tab: 'duty', focus: '', skip: 'duties' });
    var done = out.filter(function (x) { return x.ok; }).length;
    return { checks: out, todo: out.filter(function (x) { return !x.ok; }), done: done, total: out.length, pct: Math.floor(done / out.length * 100) };
  }

  Object.assign(WB, {
    WORSHIP_TYPES: WORSHIP_TYPES, KINDS: KINDS, ROLES: ROLES, DUTY_ROLES: DUTY_ROLES, WD: WD, STEPS: STEPS, STEP_LABEL: STEP_LABEL, LIMIT: LIMIT, TEMPLATES: TEMPLATES,
    now: now, setNow: setNow, esc: esc, br: br, uid: uid, isoOf: isoOf, todayISO: todayISO, parseISO: parseISO, isISO: isISO, fmtDate: fmtDate, fmtLong: fmtLong, fmtMD: fmtMD, shortMD: shortMD,
    addDays: addDays, daysBetween: daysBetween, nextSundayISO: nextSundayISO, relDay: relDay, byId: byId, str: str, arr: arr, objs: objs, int: int, clone: clone, oneLine: oneLine, safeUrl: safeUrl,
    parseClock: parseClock, fmtClock: fmtClock, normTime: normTime, timeKo: timeKo, schedule: schedule, dayMark: dayMark, diffLabel: diffLabel,
    kindOf: kindOf, roleLabel: roleLabel, song: song, item: item, ad: ad, prayer: prayer, duty: duty, link: link, svcTime: svcTime, libItem: libItem, layout: layout, bulletin: bulletin, emptyDB: emptyDB, normalize: normalize, isImage: isImage,
    modeOf: modeOf, seasonFor: seasonFor, seasonLabel: seasonLabel, autoPerson: autoPerson, personOf: personOf, autoRef: autoRef, detailOf: detailOf, songLabel: songLabel, parseSongs: parseSongs, titleOf: titleOf,
    publicItems: publicItems, liveAds: liveAds, pastAds: pastAds, livePrayers: livePrayers, liveDuties: liveDuties,
    template: template, templateForType: templateForType, templateItems: templateItems, normType: normType, nextNo: nextNo, defaultDate: defaultDate, defaultDuties: defaultDuties, fromTemplate: fromTemplate, lastOf: lastOf, nextDateFor: nextDateFor, copyForNext: copyForNext, duplicate: duplicate,
    byDate: byDate, upcoming: upcoming, past: past, focus: focus, readiness: readiness
  });
})(typeof window !== 'undefined' ? window : globalThis);

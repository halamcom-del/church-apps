/* =========================================================================
   주보 만들기 1.0 — exchange (다른 교회 앱에서 받기 · docs/exchange-주보.md)
   5호 예배 순서 / 2호 찬양 곡 / 6호 교육부서 행사 / 8호 헌금 보고(항목별 합계만) / 10호 모임 장소
   1) read  : 받은 묶음을 검사하고 필요한 칸만 남김
   2) plan  : 지금 주보와 견주어 "무엇이 바뀌는지" 목록을 만듦 (db는 그대로)
   3) apply : 고른 것만 넣음
   이미 적은 글을 바꾸는 항목은 처음에 꺼 둡니다. 전에 이 길로 받은 뒤 손대지 않은 칸만 켜 둡니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var WB = root.WB;
  var FROM = {
    planner: { key: 'planner', app: '절기 설교 플래너', what: '예배 순서' },
    conti: { key: 'conti', app: '찬양 콘티', what: '찬양 곡' },
    edu: { key: 'edu', app: '교육부서 운영', what: '행사 소식' },
    finance: { key: 'finance', app: '교회 재정', what: '헌금 보고' },
    space: { key: 'space', app: '교회 공간·비품', what: '모임 장소' }
  };
  var FORMATS = { 'church-apps.service': 'planner', 'church-apps.songs': 'conti', 'church-apps.events': 'edu', 'church-apps.offering': 'finance', 'church-apps.places': 'space' };

  var NEWS = { edu: 1, finance: 1, space: 1 }; /* 광고로 들어가는 것 */

  function t(v, n) { return WB.oneLine(WB.str(v, n || 120)); }
  function date(v) { return WB.isISO(v) ? v : ''; }
  function kindOfPackage(o) { return o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(FORMATS, o.format) ? FORMATS[o.format] : ''; }
  function read(o) {
    var from = kindOfPackage(o); if (!from) return null;
    var list = [];
    if (from === 'planner') list = WB.objs(o.services, 60).map(function (s) {
      return { id: t(s.planId, 80), date: date(s.date), type: t(s.worshipType, 40) || '주일예배', title: t(s.title), scripture: t(s.scripture), series: t(s.series, 80), preacher: t(s.preacher, 60), leader: t(s.leader, 60),
        order: WB.objs(s.order, 40).map(orderItem) };
    });
    if (from === 'conti') list = WB.objs(o.sets, 60).map(function (s) {
      return { id: t(s.setId, 80), date: date(s.date), type: t(s.worship, 40) || '주일예배', leader: t(s.leader, 60), songs: WB.objs(s.songs, 20).map(WB.song).filter(function (x) { return x.title || x.hymn; }) };
    }).filter(function (s) { return s.songs.length; });
    if (from === 'edu') list = WB.objs(o.events, 60).map(function (e) {
      var a = date(e.start), z = date(e.end);
      return { id: t(e.eventId, 80), date: a, end: z && z > a ? z : a, title: t(e.title), dept: t(e.dept, 40), time: WB.normTime(e.time, ''), place: t(e.place, 60), note: t(e.note, 300) };
    }).filter(function (e) { return e.title; });
    if (from === 'finance') list = WB.objs(o.reports, 12).map(function (r) {
      var a = date(r.start), z = date(r.end), rows = WB.objs(r.rows, 40).map(function (x) { return { name: t(x.name, 30), amt: amount(x.amt) }; }).filter(function (x) { return x.name && x.amt; });
      return { id: t(r.id, 80), date: a && z && a <= z ? a : z, end: z, rows: rows };
    }).filter(function (r) { return r.end && r.rows.length; });
    if (from === 'space') { var w = o.week || {}, wa = date(w.start), wz = date(w.end); list = [{ id: t(w.id, 40) || wa, date: wa, end: wz >= wa ? wz : wa, rows: WB.objs(o.rows, 60).map(function (r) { return { date: date(r.date), time: WB.normTime(r.start, ''), title: t(r.title, 60), place: t(r.place, 40) }; }).filter(function (r) { return r.date && r.title && r.place; }) }].filter(function (x) { return x.rows.length; }); }
    list = list.filter(function (x) { return x.date; });
    return { from: from, app: FROM[from].app, what: FROM[from].what, list: list };
  }
  function amount(v) { v = Number(v); return isFinite(v) && v > 0 ? Math.min(Math.round(v), 1e12) : 0; }
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  /* 합계는 받은 값을 믿지 않고 항목을 더해 셈 */
  function offeringText(r) {
    var md = function (d) { return WB.fmtMD(d).replace(/ (.)요일$/, '($1)'); }, total = r.rows.reduce(function (n, x) { return n + x.amt; }, 0);
    return '헌금 보고 (' + (r.date !== r.end ? md(r.date) + ' ~ ' : '') + md(r.end) + ') : ' + r.rows.map(function (x) { return x.name + ' ' + comma(x.amt) + '원'; }).join(', ') + (r.rows.length > 1 ? ' / 합계 ' + comma(total) + '원' : '');
  }
  /* 5호의 한 줄 → 주보의 한 줄 */
  function orderItem(o) {
    var text = t(o.text, 80), k = WB.kindOf(o.kind) ? o.kind : 'other', title = '', ref = '';
    if (/사도신경|신앙고백/.test(text)) { k = 'creed'; title = '신앙고백'; ref = /사도신경/.test(text) ? '사도신경' : ''; }
    else if (k === 'reading' || k === 'sermon') { if (/\d|제목/.test(text)) ref = text; else title = text; }
    else if (k === 'benediction' && /주기도/.test(text)) title = text;
    else title = text;
    return { kind: k, title: title, ref: ref, num: WB.str(o.num).replace(/\D/g, '').slice(0, 4), person: t(o.person, 60) };
  }
  function placesText(x) {
    var md = function (d) { return WB.fmtMD(d).replace(/ (.)요일$/, '($1)'); }, last = '', L = [];
    x.rows.forEach(function (r) { var s = (r.date !== last ? md(r.date) + ' ' : '') + (r.time ? WB.timeKo(r.time) + ' ' : '') + r.title + ' - ' + r.place; if (r.date !== last) L.push([s]); else L[L.length - 1].push(s); last = r.date; });
    var out = '모임 장소 안내 : ' + L.map(function (d) { return d.join(', '); }).join(' / '); return out.length > 1400 ? out.slice(0, 1380).replace(/[,\/][^,\/]*$/, '') + ' / 그 밖은 문 앞 안내를 봐 주세요' : out;
  }
  function eventText(e) {
    var md = function (d) { return WB.fmtMD(d).replace(/ (.)요일$/, '($1)'); }, when = md(e.date) + (e.end !== e.date ? ' ~ ' + md(e.end) : '');
    var s = (e.dept ? '[' + e.dept + '] ' : '') + e.title + ' : ' + when + (e.time ? ' ' + WB.timeKo(e.time) : '') + (e.place ? ', ' + e.place : '');
    return s + (e.note ? '. ' + e.note : '');
  }

  /* 받을 주보 찾기: 전에 받은 표시 → 이름까지 같은 예배 → 같은 종류 예배 */
  function findTarget(db, from, x) {
    if (from === 'planner' && x.id) { var had = db.bulletins.filter(function (b) { return b.planId === x.id && b.date === x.date; })[0]; if (had) return had; }
    var day = db.bulletins.filter(function (b) { return b.date === x.date; });
    var bare = function (s) { return String(s).replace(/\s/g, ''); };
    return day.filter(function (b) { return bare(b.name) === bare(x.type) || bare(b.type) === bare(x.type); })[0] || day.filter(function (b) { return WB.normType(b.type) === WB.normType(x.type); })[0] || null;
  }
  /* 한 칸 견주기. recvKey에 지난번에 받은 값이 남아 있음 */
  function cell(out, b, key, label, was, to, meta) {
    was = String(was || '').trim(); to = String(to || '').trim();
    if (!to || was === to) { if (to) out.same++; return; }
    var untouched = was && b && b.recv[key] === was;
    out.changes.push(Object.assign({ key: key, label: label, was: was, to: to, mode: was ? 'replace' : 'fill', on: !was || untouched, untouched: !!untouched }, meta));
  }
  /* 같은 종류끼리 짝짓기: 이름이 같은 것 → 전에 받은 것 → 남은 것 차례대로 */
  function matchItems(b, order) {
    var used = {}, hits = order.map(function () { return null; });
    function pass(test) {
      order.forEach(function (o, i) {
        if (hits[i]) return;
        var h = b.items.filter(function (x) { return x.kind === o.kind && !x.pre && !used[x.id] && test(x, o); })[0];
        if (h) { hits[i] = h; used[h.id] = 1; }
      });
    }
    pass(function (x, o) { return o.title && x.title.trim() === o.title; });
    pass(function (x, o) { return o.title && b.recv['it.' + x.id + '.title'] === o.title; });
    pass(function () { return true; });
    return order.map(function (o, i) { return { o: o, hit: hits[i] }; });
  }
  function plan(db, norm, opts) {
    opts = opts || {};
    var entries = [];
    norm.list.forEach(function (x, n) {
      if (NEWS[norm.from]) return;
      var b = findTarget(db, norm.from, x), out = { changes: [], same: 0 };
      var e = { n: n, x: x, targetId: b ? b.id : '', isNew: !b, date: x.date, name: b ? b.name : x.type };
      if (!b) { out.changes.push({ key: 'new', label: '새 주보를 만들어 넣습니다', was: '', to: [x.title, x.scripture, x.songs && x.songs.length ? x.songs.length + '곡' : '', x.order && x.order.length ? '예배 순서 ' + x.order.length + '가지' : ''].filter(Boolean).join(' · ') || x.type, mode: 'new', on: x.date >= WB.todayISO() }); }
      else if (norm.from === 'planner') {
        [['sermonTitle', '설교 제목', x.title], ['sermonText', '설교 본문', x.scripture], ['series', '시리즈', x.series], ['preacher', '설교자', x.preacher], ['leader', '인도자', x.leader]].forEach(function (r) { cell(out, b, r[0], r[1], b[r[0]], r[2], { op: 'field', field: r[0] }); });
        if (!b.items.length && x.order.length) out.changes.push({ key: 'order', label: '예배 순서', was: '', to: x.order.length + '가지 순서', mode: 'fill', on: true, op: 'order' });
        else {
          var prev = '';
          matchItems(b, x.order).forEach(function (r, i) {
            var o = r.o, hit = r.hit;
            if (!hit) { out.changes.push({ key: 'add.' + i, label: '순서 더하기', was: '', to: [o.title || WB.kindOf(o.kind).label, o.num ? o.num + (WB.kindOf(o.kind).num || '') : '', o.ref, o.person].filter(Boolean).join(' · '), mode: 'fill', on: true, op: 'add', i: i, after: prev }); prev = 'add.' + i; return; }
            var nm = WB.titleOf(hit), key = 'it.' + hit.id + '.';
            if (o.title && o.title !== hit.title.trim()) cell(out, b, key + 'title', '순서 이름', hit.title, o.title, { op: 'item', id: hit.id, field: 'title' });
            cell(out, b, key + 'num', nm + ' 번호', hit.num, o.num, { op: 'item', id: hit.id, field: 'num' });
            cell(out, b, key + 'ref', nm + ' 내용', hit.ref, o.ref, { op: 'item', id: hit.id, field: 'ref' });
            if (o.person && !hit.person.trim() && WB.personOf(b, hit) === o.person) out.same++;
            else cell(out, b, key + 'person', nm + ' 맡은 분', hit.person, o.person, { op: 'item', id: hit.id, field: 'person' });
            prev = hit.id;
          });
        }
      } else if (norm.from === 'conti' && x.songs.length) {
        var pi = praiseItem(b, x), to = x.songs.map(WB.songLabel).join(' / ');
        if (!pi) out.changes.push({ key: 'praise', label: '경배와 찬양 순서를 더해 곡 넣기', was: '', to: to, mode: 'fill', on: true, op: 'praise' });
        else {
          cell(out, b, 'it.' + pi.id + '.songs', WB.titleOf(pi) + ' 곡', pi.songs.map(WB.songLabel).join(' / '), to, { op: 'songs', id: pi.id });
          if (x.leader) { if (pi.person.trim() === x.leader) out.same++; else cell(out, b, 'it.' + pi.id + '.person', WB.titleOf(pi) + ' 맡은 분', pi.person === '찬양팀' ? '' : pi.person, x.leader, { op: 'item', id: pi.id, field: 'person' }); }
        }
      }
      e.changes = out.changes; e.same = out.same; entries.push(e);
    });
    if (NEWS[norm.from]) {
      var tg = opts.targetId ? WB.byId(db.bulletins, opts.targetId) : WB.focus(db) || WB.upcoming(db)[0] || null;
      var day = tg ? tg.date : WB.nextSundayISO(), o2 = { changes: [], same: 0 }, late = 0;
      norm.list.slice().sort(function (a, b) { return a.date.localeCompare(b.date); }).forEach(function (x) {
        var money = norm.from === 'finance', room = norm.from === 'space', src = money ? 'offering:' + (x.id || x.end) : room ? 'places:' + x.id : 'edu:' + (x.id || x.title + x.date), text = money ? offeringText(x) : room ? placesText(x) : eventText(x), until = money ? day : x.end, had = tg ? tg.ads.filter(function (a) { return a.src === src; })[0] : null;
        var twin = !had && tg ? tg.ads.filter(function (a) { return a.text.trim() === text; })[0] : null;
        if (twin) { o2.same++; return; }
        if (!money && x.end < day) { late++; return; }
        if (!had) { o2.changes.push({ key: 'ad.' + src, label: '광고 더하기', was: '', to: text, mode: 'fill', on: true, op: 'ad', src: src, until: until }); return; }
        cell(o2, tg, 'ad.' + src, '광고 고치기', had.text, text, { op: 'adset', src: src, until: until });
      });
      entries.push({ n: 0, x: null, targetId: tg ? tg.id : '', isNew: !tg, date: day, name: tg ? tg.name : '주일 낮 예배', changes: o2.changes, same: o2.same, late: late });
    }
    var total = 0; entries.forEach(function (e) { total += e.changes.length; });
    return { from: norm.from, entries: entries, total: total };
  }
  function praiseItem(b, x) {
    var had = b.items.filter(function (i) { return b.recv['set.' + i.id] === x.id && x.id; })[0];
    return had || b.items.filter(function (i) { return i.kind === 'praise' && i.pub; })[0] || b.items.filter(function (i) { return i.kind === 'choir' && /찬양팀|경배/.test(i.title + i.person); })[0] || null;
  }
  function keyOf(e, c) { return e.n + '|' + c.key; }
  function defaults(p) { var on = {}; p.entries.forEach(function (e) { e.changes.forEach(function (c) { if (c.on) on[keyOf(e, c)] = 1; }); }); return on; }

  function makeItem(o) { return WB.item({ kind: o.kind, title: o.title || undefined, ref: o.ref, num: o.num, person: o.person, text: o.kind === 'creed' && o.ref === '사도신경' && WB.Library ? WB.Library.text('creed') : '', textOn: false }); }
  function remember(b, it, o) { ['title', 'num', 'ref', 'person'].forEach(function (f) { if (o[f]) b.recv['it.' + it.id + '.' + f] = o[f]; }); }
  function setSongs(b, it, x) { it.songs = x.songs.map(WB.song); b.recv['it.' + it.id + '.songs'] = it.songs.map(WB.songLabel).join(' / '); b.recv['set.' + it.id] = x.id; }
  function addPraise(b, x) {
    var at = 0; b.items.forEach(function (i, n) { if (i.pre) at = n + 1; });
    var it = WB.item({ kind: 'praise', person: x.leader || '찬양팀' }); b.items.splice(at, 0, it); setSongs(b, it, x); return it;
  }
  /* on = 고른 것 {키:1}. 돌려주는 값: 넣은 수와 바뀐 주보들 */
  function apply(db, norm, p, on) {
    var res = { done: 0, ids: [], created: 0 };
    p.entries.forEach(function (e) {
      var picked = e.changes.filter(function (c) { return on[keyOf(e, c)]; }); if (!picked.length) return;
      var x = e.x, b = e.targetId ? WB.byId(db.bulletins, e.targetId) : null;
      if (!b) {
        b = WB.fromTemplate(db, WB.templateForType(x ? x.type : '주일예배'), e.date);
        if (x) { b.type = WB.WORSHIP_TYPES.indexOf(x.type) >= 0 ? x.type : WB.normType(x.type); if (x.type !== WB.template(WB.templateForType(x.type)).type) b.name = x.type; /* 예: 특별 예배, 주일 2부 예배 */ }
        db.bulletins.push(b); res.created++;
        if (norm.from === 'planner') {
          ['title:sermonTitle', 'scripture:sermonText', 'series:series', 'preacher:preacher', 'leader:leader'].forEach(function (r) { r = r.split(':'); if (x[r[0]]) { b[r[1]] = x[r[0]]; b.recv[r[1]] = x[r[0]]; } });
          if (x.order.length) b.items = x.order.map(function (o) { var it = makeItem(o); remember(b, it, o); return it; });
        } else if (norm.from === 'conti' && x.songs.length) { var pi = praiseItem(b, x); if (pi) { setSongs(b, pi, x); if (x.leader) { pi.person = x.leader; b.recv['it.' + pi.id + '.person'] = x.leader; } } else addPraise(b, x); }
      }
      if (norm.from === 'planner') b.planId = x.id;
      var added = {};
      picked.forEach(function (c) {
        var it;
        if (c.mode === 'new') { res.done++; return; }
        if (c.op === 'field') b[c.field] = c.to;
        if (c.op === 'item') { it = WB.byId(b.items, c.id); if (!it) return; it[c.field] = c.to; }
        if (c.op === 'order') b.items = x.order.map(function (o) { var n = makeItem(o); remember(b, n, o); return n; });
        if (c.op === 'add') {
          it = makeItem(x.order[c.i]); remember(b, it, x.order[c.i]); added[c.key] = it.id;
          var prev = added[c.after] || c.after, at = -1; b.items.forEach(function (i, n) { if (i.id === prev) at = n; });
          if (at < 0) b.items.forEach(function (i, n) { if (i.pre) at = n; });
          b.items.splice(at + 1, 0, it);
        }
        if (c.op === 'songs') { it = WB.byId(b.items, c.id); if (!it) return; setSongs(b, it, x); }
        if (c.op === 'praise') addPraise(b, x);
        if (c.op === 'ad') b.ads.push(WB.ad({ text: c.to, until: c.until, src: c.src }));
        if (c.op === 'adset') b.ads.forEach(function (a) { if (a.src === c.src) { a.text = c.to; a.until = c.until; } });
        if (['field', 'item', 'ad', 'adset'].indexOf(c.op) >= 0) b.recv[c.key] = c.to;
        res.done++;
      });
      b.updatedAt = WB.now().toISOString();
      res.ids.push(b.id);
    });
    return res;
  }
  /* 우편함에 온 것 */
  function waiting() {
    var F = root.Family; if (!F || !F.peekFrom) return [];
    return ['planner', 'conti', 'edu', 'finance', 'space'].map(function (k) {
      var pkg = F.peekFrom(k, 'bulletin'), n = pkg ? read(pkg) : null;
      return n && n.from === k && n.list.length ? { from: k, app: n.app, what: n.what, count: n.list.length, pkg: pkg, norm: n } : null;
    }).filter(Boolean);
  }
  WB.Exchange = { FROM: FROM, NEWS: NEWS, placesText: placesText, isPackage: function (o) { return !!kindOfPackage(o); }, read: read, plan: plan, apply: apply, defaults: defaults, keyOf: keyOf, eventText: eventText, offeringText: offeringText, waiting: waiting, findTarget: findTarget };
})(typeof window !== 'undefined' ? window : globalThis);

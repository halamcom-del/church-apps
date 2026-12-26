/* =========================================================================
   교인 명부 1.0 — exchange (다른 앱 · 암호 명단)
   4호 새가족 → church-apps.newfamily (정착한 가정)
   → 1호 목장 수첩 church-apps.flock (한 목장 식구의 이름·직분·연락처·생일 월일)
   → 교구·목장 church-apps.people-share (이름·직분·연락처, 고르면 주소·생일). 언제나 암호를 걸어 보냄
   목양 메모와 연락 기록, "아무 데도 싣지 않음"인 분은 어디에도 넣지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var CD = root.CD;
  var FAM = 'church-apps.newfamily', FLOCK = 'church-apps.flock', SHARE = 'church-apps.people-share';
  function wrap(f, o) { return Object.assign({ format: f, v: 1, from: 'people', sentAt: CD.nowIso() }, o); }

  /* ---------------------------------------------------------------- 4호에서 */
  function readFamily(o) {
    if (!CD.isObj(o) || o.format !== FAM) return null; var L = CD.arr(o.members).filter(function (x) { return CD.isObj(x) && CD.line(x.name, 40); }).slice(0, 300).map(function (x) { return { ref: CD.cleanId(x.ref), fam: CD.cleanId(x.fam), name: CD.line(x.name, 40), rel: CD.line(x.rel, 20), phone: CD.phone(x.phone), birth: CD.okDay(x.birth, false), year: /^(19|20)\d\d$/.test(CD.str(x.year)) ? x.year : '', address: CD.line(x.address, 160), group: CD.line(x.group, 30), joined: CD.isDate(x.joined) ? x.joined : '', kids: CD.line(x.kids, 200) }; }); return L.length ? { by: CD.line(o.by, 40), members: L } : null;
  }
  function takeFamily(db, p) {
    var F = Object.create(null), n = { added: [], filled: [] }, find = function (x) { var s = 'new:' + x.ref, d = CD.digits(x.phone); return db.people.filter(function (y) { return (x.ref && y.src === s) || (y.name === x.name && d && CD.digits(y.phone) === d); })[0]; };
    p.members.forEach(function (x) { var had = find(x); if (had && had.homeId && x.fam && !F[x.fam]) F[x.fam] = CD.byId(db.homes, had.homeId); });
    p.members.forEach(function (x) {
      var had = find(x), k = x.fam || x.ref || x.name, h = F[k]; if (!h && had && had.homeId) h = CD.byId(db.homes, had.homeId); if (!h) { h = CD.home({ address: x.address, group: x.group }); db.homes.push(h); } F[k] = h; ['address', 'group'].forEach(function (q) { if (x[q] && !h[q]) h[q] = x[q]; });
      if (had) { if (!had.phone) had.phone = x.phone; if (!had.birth) had.birth = x.birth; if (!had.joined) had.joined = x.joined; if (!had.homeId) had.homeId = h.id; if (!had.src) had.src = 'new:' + x.ref; CD.touch(had); n.filled.push(had); return; }
      var r = CD.Importer.rel(x.rel), q = CD.person({ homeId: h.id, name: x.name, rel: r && r !== '기타' ? r : h.headId ? '기타' : '세대주', order: r === '자녀' ? '' : '성도', state: 'new', phone: x.phone, birth: x.birth, joined: x.joined, memo: [x.year ? x.year + '년생' : '', x.kids ? '자녀: ' + x.kids : ''].filter(Boolean).join('\n'), src: x.ref ? 'new:' + x.ref : '' }); db.people.push(q); if (!h.headId || (q.rel === '세대주' && CD.byId(db.people, h.headId).rel !== '세대주')) h.headId = q.id; n.added.push(q);
    }); return n;
  }
  function waiting() { return root.Family ? readFamily(Family.peekFrom('newcomer', 'people')) : null; }

  /* ---------------------------------------------------------------- 1호로 */
  function inArea(db, o) { var H = CD.index(db.homes); return db.people.filter(function (p) { var h = H[p.homeId]; return h && (!o.district || h.district === o.district) && (!o.group || h.group === o.group) && CD.allowed(db, p, o.need || 'lead'); }).sort(function (a, b) { var x = H[a.homeId], y = H[b.homeId]; return x === y ? CD.RELS.indexOf(a.rel) - CD.RELS.indexOf(b.rel) : CD.homeName(db, x).localeCompare(CD.homeName(db, y), 'ko'); }); }
  function flockPack(db, o) {
    var L = inArea(db, { district: o.district, group: o.group }).filter(function (p) { return !o.ids || o.ids.indexOf(p.id) >= 0; }); return wrap(FLOCK, { by: db.settings.me, church: db.settings.church, groupName: o.group, members: L.map(function (p) { var h = CD.homeOf(db, p), w = db.days.filter(function (d) { return d.own === 'h' && d.oid === h.id && d.kind === 'wedding' && !d.lunar; })[0], q = CD.ymd(p.birth), pair = p.rel === '세대주' || p.rel === '배우자'; return { ref: p.id, name: p.name, role: p.order, phone: p.phone, birthday: q && !p.lunar ? p.birth.slice(5) : '', lunarBirth: q && p.lunar ? CD.dayText({ date: p.birth, lunar: true, leap: p.leap }, true) : '', wedding: w && pair ? w.date.slice(5) : '', family: CD.openName(db, h, 'lead'), joined: p.joined }; }) });
  }

  /* ---------------------------------------------------------------- 교구·목장에 암호 명단 */
  function sharePack(db, o) {
    var L = inArea(db, o), at = {}; return wrap(SHARE, { church: db.settings.church, by: db.settings.me, title: [o.district, o.group].filter(Boolean).join(' ') || '전체', rows: L.map(function (p) { var h = CD.homeOf(db, p), r = { h: CD.openName(db, h, 'lead'), g: h.group, n: p.name, o: p.order, t: p.phone }; if (o.address && CD.openHome(h, 'lead') && !at[h.id]) { at[h.id] = 1; r.a = h.address; } if (o.birth && p.birth) r.b = CD.dayText({ date: p.birth, lunar: p.lunar, leap: p.leap }, true); return r; }) });
  }
  function readShare(o) { if (!CD.isObj(o) || o.format !== SHARE) return null; var s = function (v, n) { return CD.line(v, n); }; return { church: s(o.church, 60), by: s(o.by, 40), title: s(o.title, 60) || '명단', sentAt: CD.isStamp(o.sentAt) ? o.sentAt : '', rows: CD.arr(o.rows).filter(function (r) { return CD.isObj(r) && s(r.n, 40); }).slice(0, 5000).map(function (r) { return { home: s(r.h, 40), group: s(r.g, 30), name: s(r.n, 40), order: s(r.o, 20), phone: CD.phone(r.t), address: s(r.a, 160), birth: s(r.b, 40) }; }) }; }

  CD.Exchange = { FAM: FAM, FLOCK: FLOCK, SHARE: SHARE, readFamily: readFamily, takeFamily: takeFamily, waiting: waiting, inArea: inArea, flockPack: flockPack, sharePack: sharePack, readShare: readShare };
})(typeof window !== 'undefined' ? window : globalThis);

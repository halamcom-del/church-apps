/* =========================================================================
   교인 명부 1.0 — draft (피클 초안 한 파일짜리 앱의 기록 옮기기)
   localStorage 'church_directory_anniversary_v1' 또는 그 앱의 JSON 백업. 원본은 건드리지 않음.
   ========================================================================= */
(function (root) {
  'use strict';
  var CD = root.CD;
  var KEY = 'church_directory_anniversary_v1', V = { 'public': 'all', district: 'lead', 'private': 'none', inherit: 'home' };
  function convert(o) {
    if (CD.isObj(o) && CD.isObj(o.data)) o = Object.assign({ church: o.church }, o.data); if (!CD.isObj(o) || !Array.isArray(o.households) || !Array.isArray(o.members)) return null; var meta = CD.isObj(o.meta) ? o.meta : {}; if (meta.sample === true) return { db: CD.emptyDB(), allSample: true };
    var L = function (k) { return CD.arr(o[k]).filter(CD.isObj); }, d = { settings: { church: meta.churchName || (CD.isObj(o.church) ? o.church.name : o.church), onboarded: true }, care: [], days: [] };
    d.homes = L('households').map(function (h) { return { id: h.id, name: h.name, headId: h.headMemberId, district: h.district, group: h.mokjang, address: h.address, phone: h.phone, vis: V[h.visibility] || 'lead', memo: h.careMemo }; });
    d.people = L('members').map(function (m) { var b = CD.str(m.birth), y = /^\d{4}$/.test(b), memo = [CD.str(m.careMemo), y ? b + '년생' : '', CD.str(m.lunarNote)].filter(Boolean).join('\n'); if (CD.isDate(CD.str(m.lastContact).slice(0, 10))) d.care.push({ own: 'p', oid: m.id, at: m.lastContact.slice(0, 10), how: 'call', note: '' }); return { id: m.id, homeId: m.householdId, name: m.name, rel: m.rel, order: m.order, state: { '방문': 'new', '휴면': 'rest' }[m.stage] || 'member', dept: [m.dept].concat(CD.arr(m.services)).filter(function (x) { return typeof x === 'string' && x; }).join(', '), phone: m.phone, birth: y ? '' : b, lunar: m.lunar === true, vis: V[m.visibility] || 'home', memo: memo }; });
    d.days = L('anniversaries').filter(function (a) { return a.type !== 'baptism' || a.ownerType === 'household'; }).map(function (a) { return { id: a.id, kind: { wedding: 'wedding', memorial: 'memorial', ordination: 'office', baptism: 'baptism' }[a.type] || 'etc', own: a.ownerType === 'household' ? 'h' : 'p', oid: a.ownerId, title: a.type === 'memorial' ? a.memo : '', memo: a.memo, date: a.date, lunar: a.lunar === true }; });
    L('anniversaries').forEach(function (a) { if (a.type === 'baptism' && a.ownerType !== 'household') d.people.forEach(function (p) { if (p.id === a.ownerId) p.baptized = a.date; }); }); var log = CD.isObj(o.careLog) ? o.careLog : {};
    Object.keys(log).slice(0, 5000).forEach(function (k) { var b = /^b:(.+)$/.exec(k), a = !b && L('anniversaries').filter(function (x) { return x.id === k; })[0]; if (!CD.isObj(log[k])) return; Object.keys(log[k]).forEach(function (y) { var r = log[k][y]; if (CD.isObj(r) && r.done) d.care.push({ own: a && a.ownerType === 'household' ? 'h' : 'p', oid: b ? b[1] : a ? a.ownerId : '', key: b ? k : 'd:' + k, year: +y, at: CD.str(r.at).slice(0, 10), how: 'msg' }); }); });
    var db = CD.normalize(d); return { db: db, allSample: !CD.hasData(db) };
  }
  CD.Draft = { KEY: KEY, convert: convert };
})(typeof window !== 'undefined' ? window : globalThis);

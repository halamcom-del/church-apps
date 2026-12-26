/* =========================================================================
   교회 공간·비품 1.0 — draft (피클 초안 한 파일짜리 앱의 기록 옮기기)
   localStorage 'church_space_equipment_hub_v1' 또는 그 앱의 JSON 백업. 원본은 건드리지 않음.
   ========================================================================= */
(function (root) {
  'use strict';
  var SP = root.SP, KEY = 'church_space_equipment_hub_v1';
  var SETUP = { worship: 'worship', theater: 'worship', groups: 'groups', u: 'u', banquet: 'banquet', free: 'free' }, ST = { approved: 'ok', pending: 'ask', rejected: 'no' };
  function stamp(v) { return SP.isStamp(v) ? new Date(v).toISOString() : ''; }
  function convert(o) {
    if (SP.isObj(o) && SP.isObj(o.data)) o = o.data; if (!SP.isObj(o) || !Array.isArray(o.spaces) || !Array.isArray(o.reservations)) return null; if (SP.isObj(o.meta) && o.meta.sample === true) return { db: SP.emptyDB(), allSample: true };
    var L = function (k) { return SP.arr(o[k]).filter(SP.isObj); }, bn = {}; L('buildings').forEach(function (b) { bn[b.id] = b.name; });
    var d = { settings: { church: SP.isObj(o.church) ? o.church.name : o.church, onboarded: true } };
    d.spaces = L('spaces').map(function (s) { return { id: s.id, name: s.name, building: bn[s.buildingId], floor: s.floor, cap: s.capacity, amen: Array.isArray(s.amenities) ? s.amenities.join(', ') : s.amenities, setup: SETUP[s.defaultSetup] || '', approve: s.needsApproval !== false, parentId: s.parentId }; });
    d.books = L('reservations').map(function (r) {
      var tasks = [], staff = '', notes = ''; L('sheets').filter(function (q) { return q.reservationId === r.id; }).forEach(function (q) { staff = staff || q.assignee; notes = notes || q.notes; ['setupTasks', 'teardownTasks'].forEach(function (k, i) { SP.arr(q[k]).filter(SP.isObj).forEach(function (t) { tasks.push({ text: t.text, done: t.done, when: i ? 'post' : 'pre' }); }); }); });
      return { id: r.id, spaceId: r.spaceId, title: r.title, dept: r.dept, who: '', phone: '', memo: [r.memo, r.contact ? '연락: ' + r.contact : '', notes].filter(Boolean).join('\n'), date: r.date, start: r.start, end: r.end, setup: SETUP[r.setup] || '', pre: r.bufferBefore, post: r.bufferAfter, status: r.status === 'cancelled' ? 'off' : ST[r.approval] || 'ok', why: r.rejectReason, plan: SP.arr(r.equipmentPlan).filter(SP.isObj).map(function (p) { return { id: p.itemId, qty: p.qty }; }), series: SP.isObj(r.recurrence) ? r.recurrence.groupId : '', tasks: tasks, staff: staff };
    });
    d.items = L('items').map(function (i) { return { id: i.id, name: i.name, cat: { '의자·테이블': '책상·의자', '의자·책상': '책상·의자' }[i.category] || i.category, total: i.total, loc: i.location, status: i.status, note: i.note }; });
    d.loans = L('loans').map(function (l) { return { id: l.id, itemId: l.itemId, qty: l.qty, who: l.borrower, dept: l.dept, bookId: l.reservationId, outAt: stamp(l.outAt), due: String(l.dueAt || '').slice(0, 10), memo: l.memo, backs: SP.arr(l.returns).filter(SP.isObj).map(function (b) { return { at: stamp(b.at), qty: b.qty, cond: { damaged: 'hurt', lost: 'lost' }[b.condition] || 'ok', memo: b.memo }; }) }; });
    d.fixes = L('workOrders').map(function (w) { return { id: w.id, kind: w.targetType === 'space' ? 'space' : 'item', target: w.targetId, title: w.title, level: w.priority, status: { progress: 'doing' }[w.status] || w.status, who: w.assignee, memo: [w.memo, w.costMemo ? '비용: ' + w.costMemo : ''].filter(Boolean).join('\n'), at: stamp(w.createdAt), doneAt: stamp(w.doneAt) }; });
    var db = SP.normalize(d); return { db: db, allSample: !SP.hasData(db) };
  }
  SP.Draft = { KEY: KEY, convert: convert };
})(typeof window !== 'undefined' ? window : globalThis);

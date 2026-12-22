/* =========================================================================
   교육부서 운영 1.0 — draft (피클 초안 'education_ops_board_v1' · 초안 JSON 백업 옮기기)
   초안은 처음 열면 예시 기록이 저절로 들어 있었습니다. 손대지 않은 예시는 진짜 기록이 아니므로
   내용의 지문(hash)으로 알아보고 빼고 옮깁니다. 초안의 교회·담당자 이름은 처음부터 채워져 있던 값이라
   옮기지 않고 다시 여쭙니다. 원본 저장값은 지우지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var ED = root.ED, KEY = 'education_ops_board_v1';
  /* 예시 기록의 지문 (글자는 담지 않음) */
  var SAMPLE = {
    events: { ev1: '1ktb6xgpd8e', ev2: '1ri6w5vusz7', ev3: 'ejvncgr776', ev4: '1qm2fp9ahh4', ev5: '17j0ihnta44', ev6: 'rhzrpoz9pg', ev7: '26cyuyoqk5y' },
    budgets: { b1: '2dafwgbrmcv', b2: '11jwrlh9ett', b3: 'prrcdbuka3', b4: 'b32xs90pr4', b5: '10mi0owmjlq', b6: '24k742pn0o8', b7: '1no0xfhc4k7', b8: '1uz3ulq5w3y', b9: '18yrl37hb8c', b10: '17wt84wqqxe', b11: '155m34ng40', b12: 'vgp4w6b794', b13: '29t27cd7nci', b14: '1ps8emb1fwv', b15: 'tcrxgn4u3q', b16: '1bmjb3707kj' },
    nextBudgets: { n1: '1r993arqxaf', n2: '11wi5v7zkzd', n3: 'g206h2c1lk', n4: '4jbeg6i3n3', n5: 'v5chir4w7s', n6: '25gs9j6srzw', n7: '1gv3vlsyg8l', n8: '1l7868xu2ub', n9: '1n3v7kz4yz6', n10: 'mh6ux3vt6z', n11: '1nzojv6mcr1', n12: '27tvho30gau', n13: 's2107qbxlo', n14: '26oxog8iz3i', n15: 'rblt87u5po', n16: 'isdzun8410' },
    volunteers: { v1: 'mwg25pwfva', v2: 'xvr663ftg7', v3: '1ig0ouhcu1r', v4: '1hvwbmou4sn', v5: '2caa8a9csf5', v6: '1e1l21f54uw', v7: 't5j0t0n27s', v8: '888ahzs8ma', v9: '1b8fs7y2jz0', v10: '1ohpbq7tp3c', v11: '49hhcqew12', v12: '1x3ik2a2xuf', v13: '125w78n71gw', v14: '22z82wkkdzp' }
  };
  function j(v) { return ED.hash(JSON.stringify(v)); }
  function s(v) { return v == null ? '' : String(v).trim(); }
  var PRINT = {
    events: function (e) { return j([s(e.title), e.department, e.date, s(e.startTime), s(e.endTime), s(e.location), s(e.leader), e.status, s(e.description), ED.arr(e.checklist).map(function (c) { return [s(c && c.text), !!(c && c.done)]; }), ED.arr(e.slots).map(function (x) { return [x && x.role, s(x && x.note), (x && x.volunteerId) || '']; })]); },
    budgets: function (b) { return j([Number(b.year) || 0, b.department, s(b.category), s(b.title), Number(b.planned) || 0, Number(b.requested) || 0, Number(b.spent) || 0, b.status, !!b.receipt, s(b.date), s(b.memo)]); },
    nextBudgets: function (n) { return j([n.sourceId || '', Number(n.nextAmount) || 0, s(n.memo)]); },
    volunteers: function (v) { return j([s(v.name), v.department, ED.arr(v.roles), s(v.phone), ED.arr(v.blackouts), v.active !== false, s(v.memo)]); }
  };
  function untouched(kind, x) { var t = SAMPLE[kind]; return !!(t && Object.prototype.hasOwnProperty.call(t, x.id) && t[x.id] === PRINT[kind](x)); }

  function unwrap(o) {
    if (!ED.isObj(o)) return null;
    if (o.app === 'edu-ops' || o.format) return null;
    var d = ED.isObj(o.data) && !o.events ? o.data : o;
    if (!Array.isArray(d.events) && !Array.isArray(d.budgets) && !Array.isArray(d.volunteers)) return null;
    /* 초안 표시가 있거나, 초안에만 있던 칸(department·date)을 쓰는 기록 */
    if (o.app === 'education-ops-board' || d.app === 'education-ops-board') return d;
    return ED.arr(d.events).concat(ED.arr(d.budgets), ED.arr(d.volunteers)).some(function (x) { return ED.isObj(x) && 'department' in x; }) ? d : null;
  }
  /* 돌려주는 값: { db, counts, skipped, allSample } 또는 null(초안이 아님) */
  function convert(o) {
    var d = unwrap(o); if (!d) return null;
    var obj = function (k) { return ED.arr(d[k], 20000).filter(ED.isObj); };
    var E = obj('events'), B = obj('budgets'), V = obj('volunteers'), N = obj('nextBudgets'), st = ED.isObj(d.settings) ? d.settings : {};
    var newE = Object.create(null); E.forEach(function (e) { if (!untouched('events', e)) newE[e.id] = true; });
    var sampleE = SAMPLE.events || {}, nx = Object.create(null); N.forEach(function (n) { if (n.sourceId && !untouched('nextBudgets', n) && SAMPLE.nextBudgets && Object.prototype.hasOwnProperty.call(SAMPLE.nextBudgets, n.id)) nx[n.sourceId] = true; });
    var ev = E.filter(function (e) { return newE[e.id]; });
    var bu = B.filter(function (b) { return !untouched('budgets', b) || nx[b.id] || (b.eventId && newE[b.eventId] && !Object.prototype.hasOwnProperty.call(sampleE, b.eventId)); });
    var used = Object.create(null); ev.forEach(function (e) { ED.arr(e.slots).forEach(function (x) { if (x && x.volunteerId) used[x.volunteerId] = true; }); });
    var vo = V.filter(function (v) { return !untouched('volunteers', v) || used[v.id]; });
    var y = Number(st.fiscalYear) || ED.fiscalYearOf(ED.todayISO(), 1), t = ED.nowIso(), keep = Object.create(null); bu.forEach(function (b) { keep[b.id] = b; });
    var plans = [];
    N.forEach(function (n) {
      var src = n.sourceId && keep[n.sourceId], a = ED.amount(n.nextAmount);
      if (src ? a === ED.amount(src.planned) && !n.memo : n.sourceId) return;
      plans.push({ id: src ? 'np_' + src.id : n.id, year: y + 1, sourceId: src ? src.id : '', dept: n.department, category: n.category, title: n.title, amount: a, memo: n.memo, updatedAt: t });
    });
    var db = ED.normalize({
      settings: { fiscalYear: y, theme: st.theme === 'dark' ? 'dark' : 'auto', onboarded: true },
      events: ev.map(function (e) { return { id: e.id, title: e.title, dept: e.department, start: e.date, end: e.date, time: e.startTime, endTime: e.endTime, place: e.location, leader: e.leader, status: e.status, desc: e.description, createdAt: e.createdAt, updatedAt: e.updatedAt || t,
        tasks: ED.arr(e.checklist).map(function (c) { return typeof c === 'string' ? { text: c } : c; }), slots: ED.arr(e.slots).filter(ED.isObj).map(function (x) { return { id: x.id, role: x.role, note: x.note, volId: x.volunteerId || '' }; }) }; }),
      budgets: bu.map(function (b) { return { id: b.id, year: b.year, dept: b.department, category: b.category, title: b.title, eventId: newE[b.eventId] ? b.eventId : '', planned: b.planned, requested: b.requested, spent: b.spent, status: b.status, receipt: b.receipt === true, date: b.date, memo: b.memo, updatedAt: t }; }),
      plans: plans,
      volunteers: vo.map(function (v) { return { id: v.id, name: v.name, dept: v.department, roles: v.roles, phone: v.phone, off: v.blackouts, active: v.active, memo: v.memo, updatedAt: t }; })
    });
    var skipped = E.length + B.length + V.length - ev.length - bu.length - vo.length, kept = db.events.length + db.budgets.length + db.volunteers.length;
    if (!kept) db.settings.onboarded = false;
    return { db: db, counts: { events: db.events.length, budgets: db.budgets.length, volunteers: db.volunteers.length }, skipped: skipped, allSample: !kept };
  }
  ED.Draft = { KEY: KEY, convert: convert, PRINT: PRINT };
})(typeof window !== 'undefined' ? window : globalThis);

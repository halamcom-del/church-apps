/* =========================================================================
   교회 재정 1.0 — draft (피클 초안 'church_finance_studio_v1' · 초안 JSON 백업 옮기기)
   초안이 "샘플"이라고 표시해 둔 기록은 빼고, 직접 넣은 것만 옮깁니다. 원본은 그대로 둡니다.
   초안의 교회 이름은 처음부터 채워져 있던 값이라 옮기지 않고 다시 여쭙니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var FN = root.FN, KEY = 'church_finance_studio_v1';
  var METHOD = { '현금': 'cash', '계좌이체': 'bank', '수표': 'check', '카드': 'card' }, SEED = { m: /^m\d{2}$/, e: /^e\d{4}$/, x: /^x\d{4}$/, p: /^pl\d{3}$/, c: /^cc\d{4}$/ };
  function pick(o) { if (!FN.isObj(o)) return null; var d = FN.isObj(o.state) ? o.state : FN.isObj(o.data) && !o.entries ? o.data : o; return d.appId === 'church-finance-studio' && Array.isArray(d.entries) ? d : null; }
  function convert(o) {
    var d = pick(o); if (!d) return null; var db = FN.emptyDB(), skip = 0, seed = d.sample === true, obj = function (k) { return FN.arr(d[k], 50000).filter(FN.isObj); };
    var keep = function (list, re) { return list.filter(function (x) { if (seed && re.test(String(x.id))) { skip++; return false; } return true; }); };
    var E = keep(obj('entries'), SEED.e), X = keep(obj('expenses'), SEED.x), C = keep(obj('cashCounts'), SEED.c), P = keep(obj('pledges'), SEED.p), used = Object.create(null); E.forEach(function (e) { if (e.memberId) used[e.memberId] = 1; }); P.forEach(function (p) { if (p.memberId) used[p.memberId] = 1; });
    var M = obj('members').filter(function (m) { if (seed && SEED.m.test(String(m.id)) && !used[m.id]) { skip++; return false; } return true; });
    if (!E.length && !X.length && !C.length && !P.length && !M.length) return { db: db, skipped: skip, allSample: true };
    db.funds = obj('funds').map(function (f) { return { id: f.id, name: f.name, opening: seed ? 0 : f.opening }; }); db.cats = obj('categories').map(function (c) { return { id: c.id, kind: c.kind === 'expense' ? 'out' : 'in', name: c.name, deduct: c.kind !== 'expense' && c.receiptable === true, fund: c.defaultFund }; });
    if (!db.funds.length) delete db.funds; if (!db.cats.length) delete db.cats;
    var vo = function (r) { return r['void'] ? { at: r.voidedAt || r.createdAt || FN.nowIso(), why: r.voidReason || '초안에서 취소' } : null; };
    db.people = M.map(function (m, i) { return { id: m.id, no: String(i + 1), name: m.name, group: m.group, note: m.note }; });
    db.gives = E.map(function (e) { return { id: e.id, date: e.date, svc: /^\d부$/.test(e.service) ? '주일 ' + e.service : e.service === '수요' ? '수요예배' : e.service === '금요' ? '금요기도회' : e.service, cat: e.catId, who: e.memberId || '', guest: e.guestName, amt: e.amount, method: METHOD[e.method] || 'cash', fund: e.fundId, note: e.note, 'void': vo(e), createdAt: e.createdAt }; });
    db.exps = X.map(function (x) { return { id: x.id, date: x.date, title: x.note || x.payee || '지출', cat: x.catId, fund: x.fundId, amt: x.amount, payee: x.payee, state: 'paid', paidAt: x.date, method: METHOD[x.method] || 'bank', note: x.note, 'void': vo(x), createdAt: x.createdAt, noReceipt: '초안에서 옮김' }; });
    db.counts = C.map(function (c) { return { id: c.id, date: c.date, svc: c.service === 'ALL' ? '하루 전체' : c.service, sheets: [{ cash: c.counts }], state: 'done', doneAt: c.savedAt, why: c.note }; });
    db.pledges = P.map(function (p) { return { id: p.id, year: p.year, who: p.targetType === 'member' ? p.memberId : '', fund: p.fundId, label: p.label, target: p.target, note: p.note }; });
    db.budgets = seed ? {} : d.budgets; db.logs = obj('auditLog').filter(function (l) { return !seed || !/^[ex]\d{4}$/.test(String(l.targetId)); }).map(function (l) { return { id: l.id, at: l.at, act: l.action === 'restore' ? '되살림' : '취소', ref: l.targetId, what: l.detail, why: l.reason }; });
    db.settings.onboarded = false; db = FN.normalize(db); return { db: db, skipped: skip, allSample: false };
  }
  FN.Draft = { KEY: KEY, convert: convert };
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
   교회 재정 1.0 — exchange
   1) 계수 파일: 계수위원 휴대폰 → 회계 (봉투 이름·금액이 들어 있어 암호를 걸 수 있음)
   2) 계수 준비 파일: 회계 → 계수위원 (예배·헌금 항목 이름만. 교인 명부는 넣지 않음)
   3) 6호 교육부서 지출 받기  4) 7호 주보로 헌금 보고 보내기 (항목별 합계만, 이름 없음)
   ========================================================================= */
(function (root) {
  'use strict';
  var FN = root.FN, COUNT = 'church-apps.count', SETUP = 'church-apps.count-setup', SPEND = 'church-apps.spend', OFFER = 'church-apps.offering';

  /* ---------------------------------------------------------------- 계수 파일 */
  function countPack(db, c, slot) {
    var s = c.sheets[slot || 0];
    return { format: COUNT, v: 1, date: c.date, svc: c.svc, by: s.by || db.settings.me, sentAt: FN.nowIso(), cash: Object.assign({}, s.cash), check: s.check,
      items: s.items.map(function (i) { return { no: i.no, name: i.who ? FN.personName(db, i.who) : /^\d+번 봉투$/.test(i.guest) ? '' : i.guest, cat: i.cat, catName: FN.catName(db, i.cat), amt: i.amt, method: i.method }; }) };
  }
  function countFile(c, by) { return ('계수-' + c.date + '-' + c.svc + (by ? '-' + by : '')).replace(/[\\/:*?"<>|\s]+/g, '') + '.count.json'; }
  function readCount(o) {
    if (!FN.isObj(o) || o.format !== COUNT) return null; if (o.v > 1) return { error: '더 새로운 앱에서 만든 파일입니다. 앱을 먼저 업데이트해 주세요' }; if (!FN.isDate(o.date)) return { error: '날짜가 없는 계수 파일입니다' };
    return { date: o.date, svc: FN.text(o.svc, 30) || '기타', by: FN.text(o.by, 40), sentAt: FN.stamp(o.sentAt), cash: FN.isObj(o.cash) ? o.cash : {}, check: FN.amount(o.check), items: FN.arr(o.items, 1000).filter(FN.isObj) };
  }
  /* 봉투 번호·이름을 명부와 잇고 항목을 맞춤 */
  function toSheet(db, p) {
    var un = 0, odd = 0, cats = FN.catsOf(db, 'in', ''), items = p.items.map(function (r) {
      if (!FN.amount(r.amt)) return null; var no = FN.text(r.no, 12), name = FN.text(r.name, 40), f = no ? FN.findPerson(db, no) : { hit: null }, g = name ? FN.findPerson(db, name) : { hit: null };
      /* 번호와 이름이 서로 다른 분을 가리키면 저절로 잇지 않음 */
      var hit = f.hit && name && FN.nameKey(f.hit.name) !== FN.nameKey(name) ? null : f.hit || g.hit; if (!hit && (name || no)) un++;
      var cat = cats.filter(function (c) { return c.id === r.cat; })[0] || cats.filter(function (c) { return FN.bare(c.name) === FN.bare(FN.text(r.catName, 30)); })[0]; if (!cat) { odd++; cat = cats[0]; }
      return FN.normItem({ who: hit ? hit.id : '', guest: name || (no ? no + '번 봉투' : ''), no: no, cat: cat.id, amt: r.amt, method: r.method });
    }).filter(Boolean);
    return { sheet: FN.normSheet({ by: p.by, cash: p.cash, check: p.check, items: items, at: p.sentAt }), unknown: un, odd: odd };
  }
  /* slot: 넣을 자리. 이름이 같은 자리 → 빈 자리 → 물어봄(-1) */
  function countPlan(db, p) {
    var c = db.counts.filter(function (x) { return x.date === p.date && FN.bare(x.svc) === FN.bare(p.svc); })[0] || null, t = toSheet(db, p), r = { p: p, count: c, sheet: t.sheet, unknown: t.unknown, odd: t.odd, slot: 0, again: false };
    if (!c) return r; if (c.state === 'done' || FN.isClosed(db, c.date)) { r.done = true; return r; }
    var same = p.by ? [0, 1].filter(function (i) { return FN.bare(c.sheets[i].by) === FN.bare(p.by); }) : [], free = [0, 1].filter(function (i) { return !FN.sheetInfo(c.sheets[i]).started && !c.sheets[i].by; }), blank = [0, 1].filter(function (i) { return !FN.sheetInfo(c.sheets[i]).started; });
    if (same.length) { r.slot = same[0]; r.again = FN.sheetInfo(c.sheets[r.slot]).started; } else r.slot = free.length ? free[0] : blank.length ? blank[0] : -1; return r;
  }
  function countApply(db, r, slot) { var c = r.count; if (!c) { c = FN.newCount(db, { date: r.p.date, svc: r.p.svc }); if (db.settings.services.indexOf(r.p.svc) < 0) db.settings.services.push(r.p.svc); } c.sheets[slot] = r.sheet; FN.touch(c); return c; }

  function setupPack(db) { return { format: SETUP, v: 1, church: db.settings.church, services: db.settings.services.slice(), cats: FN.catsOf(db, 'in', '').map(function (c) { return { id: c.id, name: c.name }; }), sentAt: FN.nowIso() }; }
  function readSetup(db, o) {
    if (!FN.isObj(o) || o.format !== SETUP) return null; var cats = FN.arr(o.cats, 60).map(function (c) { return FN.isObj(c) && FN.cleanId(c.id) && FN.text(c.name, 30) ? { id: c.id, name: FN.text(c.name, 30) } : null; }).filter(Boolean); if (!cats.length) return { error: '계수 준비 파일이 비어 있습니다' };
    return { church: FN.text(o.church, 60), services: FN.arr(o.services, 20).map(function (x) { return FN.text(x, 30); }).filter(Boolean), cats: cats };
  }
  function setupApply(db, s) { db.settings.church = s.church || db.settings.church; if (s.services.length) db.settings.services = s.services; var out = db.cats.filter(function (c) { return c.kind === 'out'; }), old = db.cats.filter(function (c) { return c.kind === 'in'; }); db.cats = s.cats.map(function (c) { var h = FN.byId(old, c.id); return { id: c.id, kind: 'in', name: c.name, deduct: h ? h.deduct : false, fund: h ? h.fund : db.funds[0].id, hidden: false }; }).concat(old.filter(function (c) { return !FN.byId(s.cats, c.id); }).map(function (c) { c.hidden = true; return c; }), out); }

  /* ---------------------------------------------------------------- 6호 교육부서 → 지출결의 */
  function readSpend(o) {
    if (!FN.isObj(o) || o.format !== SPEND) return null;
    return { from: FN.text(o.by, 40), sentAt: FN.stamp(o.sentAt), list: FN.arr(o.items, 300).map(function (r) { if (!FN.isObj(r) || !FN.cleanId(r.id) || !FN.amount(r.amt)) return null; return { src: 'edu:' + r.id, title: FN.text(r.title, 100) || '교육부 지출', dept: FN.text(r.dept, 30), cat: FN.text(r.category, 40), event: FN.text(r.event, 60), amt: FN.amount(r.amt), date: FN.isDate(r.date) ? r.date : FN.todayISO(), receipt: r.receipt === true, spent: r.spent === true }; }).filter(Boolean) };
  }
  function spendPlan(db, p) { return p.list.map(function (r) { var had = db.exps.filter(function (x) { return x.src === r.src && !x['void']; })[0] || null, st = !had ? 'new' : had.amt === r.amt ? 'same' : had.state === 'ask' ? 'changed' : 'locked'; return { r: r, had: had, state: st, on: st === 'new' || st === 'changed' }; }); }
  function spendApply(db, plan, on, cat) {
    var n = 0, c = FN.byId(db.cats, cat) || FN.catsOf(db, 'out', '')[0]; plan.forEach(function (q, i) {
      if (!on[i] || q.state === 'same' || q.state === 'locked') return; var r = q.r, note = [r.dept, r.event, r.cat].filter(Boolean).join(' · ') + (r.spent ? ' (부서에서 이미 쓴 돈)' : '');
      if (q.had) { q.had.lines = []; q.had.amt = r.amt; q.had.title = r.title; q.had.note = note; FN.touch(q.had); } else FN.addExp(db, { date: r.date, title: r.title, cat: c.id, fund: c.fund, amt: r.amt, by: p(r.dept), state: 'ask', note: note, src: r.src }); n++;
    }); return n; function p(d) { return d || '교육부'; }
  }

  /* ---------------------------------------------------------------- 주보로 (항목별 합계만) */
  function offeringPack(db, a, b) {
    var L = FN.byCat(db, FN.givesIn(db, a, b), 'in'), total = L.reduce(function (n, c) { return n + c.amt; }, 0);
    return { format: OFFER, v: 1, from: 'finance', sentAt: FN.nowIso(), reports: total ? [{ id: a + '_' + b, start: a, end: b, rows: L.map(function (c) { return { name: c.name, amt: c.amt }; }), total: total }] : [] };
  }
  function waitingSpend() { var F = root.Family; if (!F || !F.peekFrom) return null; var o = readSpend(F.peekFrom('edu', 'finance')); return o && o.list.length ? o : null; }

  FN.Exchange = { COUNT: COUNT, SETUP: SETUP, SPEND: SPEND, countPack: countPack, countFile: countFile, readCount: readCount, countPlan: countPlan, countApply: countApply, setupPack: setupPack, readSetup: readSetup, setupApply: setupApply, readSpend: readSpend, spendPlan: spendPlan, spendApply: spendApply, offeringPack: offeringPack, waitingSpend: waitingSpend };
})(typeof window !== 'undefined' ? window : globalThis);

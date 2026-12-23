/* 교회 재정 1.0 — sample (둘러보기용 예시. 교회·사람·금액 모두 지어낸 것) */
(function (root) {
  'use strict';
  var FN = root.FN;
  function build() {
    var db = FN.emptyDB(), t = FN.todayISO(), sun = FN.lastSunday(t), y = Number(t.slice(0, 4)), s = db.settings, k = 0, id = function (p) { k++; return p + '_s' + k; };
    s.church = '예시교회'; s.pastor = '김예시 목사'; s.treasurer = '이보기 집사'; s.regNo = '000-00-00000'; s.addr = '예시시 보기구 샘플로 12'; s.onboarded = true; s.services = ['주일 1부', '주일 2부', '수요예배', '금요기도회']; s.counters = ['박가상 집사', '최모형 권사', '정견본 집사'];
    db.funds[0].opening = 8200000; db.funds[1].opening = 15000000; db.funds[2].opening = 1800000; db.funds[3].opening = 900000;
    db.people = ['김믿음 장로|2남선교회', '이소망 권사|2여전도회', '박사랑 집사|1남선교회', '최은혜 집사|2여전도회', '정평안 집사|1남선교회', '강기쁨 성도|청년부', '조온유 권사|1여전도회', '윤충성 안수집사|1남선교회', '임지혜 집사|2여전도회', '장화평 성도|청년부', '오감사 권사|1여전도회', '서겸손 집사|1남선교회'].map(function (r, i) { r = r.split('|'); return FN.normPerson({ id: 'p_s' + (i + 1), no: String(i + 1), name: r[0], group: r[1], addr: i < 9 ? '예시시 보기구 견본로 ' + (i * 7 + 3) : '' }); });
    var give = function (d, svc, cat, who, amt, method, extra) { if (d > t) return; var c = FN.byId(db.cats, cat); db.gives.push(FN.normGive(Object.assign({ id: id('g'), date: d, svc: svc, cat: cat, who: who ? 'p_s' + who : '', amt: amt, method: method || 'cash', fund: c.fund, createdAt: d + 'T05:00:00.000Z' }, extra || {}))); };
    var spend = function (d, title, cat, amt, o) { if (d > t) return; var c = FN.byId(db.cats, cat); FN.addExp(db, Object.assign({ id: id('x'), date: d, title: title, cat: cat, fund: c.fund, amt: amt, state: 'paid', paidAt: d, okBy: '김예시 목사', okAt: d, by: '이보기 집사', method: 'bank', receipt: true, createdAt: d + 'T06:00:00.000Z' }, o || {})); };
    var start = FN.addDays(sun, -7 * 24); if (start.slice(0, 4) !== String(y) && Number(t.slice(5, 7)) > 3) start = FN.lastSunday(y + '-01-10');
    for (var w = 0, d = start; d < sun; d = FN.addDays(d, 7), w++) {
      give(d, '주일 1부', 'sunday', 0, 284000 + (w * 37 % 11) * 13000); give(d, '주일 2부', 'sunday', 0, 612000 + (w * 53 % 13) * 21000);
      for (var p = 1; p <= 12; p++) { if ((w + p) % 4 === 0) give(d, p % 3 ? '주일 2부' : '주일 1부', 'tithe', p, 150000 + (p * 7 % 6) * 60000, p % 4 === 1 ? 'bank' : 'cash'); if ((w * 5 + p) % 11 === 0) give(d, '주일 2부', 'thanks', p, 30000 + (p % 4) * 20000); }
      if (w % 4 === 1) { give(d, '주일 2부', 'mission', 2, 50000); give(d, '주일 2부', 'mission', 7, 30000); give(d, '주일 2부', 'build', 8, 200000, 'bank'); } if (w % 6 === 2) give(d, '주일 2부', 'relief', 3, 50000);
      if (w % 4 === 0) { spend(FN.addDays(d, 4), '사례비', 'x-staff', 1800000); spend(FN.addDays(d, 5), '전기·수도 요금', 'x-building', 214000 + (w % 5) * 18000, { payee: '예시전력' }); } if (w % 4 === 2) { spend(FN.addDays(d, 2), '선교사 후원', 'x-mission', 100000); spend(FN.addDays(d, 3), '주보 용지와 토너', 'x-office', 86000, { method: 'card' }); } if (w % 5 === 3) spend(FN.addDays(d, 1), '주일학교 간식', 'x-edu', 74000, { method: 'card' });
    }
    /* 지난주: 두 분이 세어 맞은 것 */
    var last = FN.addDays(sun, -7), c1 = FN.normCount({ id: 'c_s1', date: last, svc: '주일 2부', sheets: [{ by: '박가상 집사', cash: { 50000: 6, 10000: 58, 5000: 21, 1000: 87, 500: 6, 100: 12 }, items: [] }, { by: '최모형 권사', cash: { 50000: 6, 10000: 58, 5000: 21, 1000: 87, 500: 6, 100: 12 }, items: [] }], state: 'done', doneAt: last + 'T06:00:00.000Z', createdAt: last + 'T04:00:00.000Z' }), sumNow = FN.sheetInfo(c1.sheets[0]).counted;
    c1.sheets[0].items = [{ who: 'p_s4', no: '4', cat: 'tithe', amt: 300000 }, { who: 'p_s6', no: '6', cat: 'thanks', amt: 50000 }, { cat: 'sunday', amt: sumNow - 350000 }].map(function (i) { return FN.normItem(Object.assign({ id: id('i') }, i)); });
    db.gives = db.gives.filter(function (g) { return !(g.date === last && g.svc === '주일 2부' && g.method === 'cash'); }); c1.sheets[0].items.forEach(function (i) { give(last, '주일 2부', i.cat, i.who ? i.who.slice(3) : 0, i.amt, 'cash', { countId: c1.id }); }); db.counts.push(c1);
    /* 이번 주: 두 분이 다르게 셈 */
    db.counts.push(FN.normCount({ id: 'c_s2', date: sun, svc: '주일 2부', sheets: [{ by: '박가상 집사', cash: { 50000: 9, 10000: 64, 5000: 18, 1000: 73, 500: 4, 100: 10 }, items: [{ id: id('i'), who: 'p_s1', no: '1', cat: 'tithe', amt: 350000 }, { id: id('i'), who: 'p_s9', no: '9', cat: 'tithe', amt: 200000 }, { id: id('i'), guest: '김새싹', cat: 'thanks', amt: 50000 }, { id: id('i'), cat: 'sunday', amt: 656000 }] }, { by: '최모형 권사', cash: { 50000: 9, 10000: 63, 5000: 18, 1000: 73, 500: 4, 100: 10 }, items: [] }], createdAt: sun + 'T04:00:00.000Z' }));
    give(FN.addDays(sun, -3), '', 'thanks', 0, 100000, 'bank', { guest: '한마음' });
    spend(FN.addDays(sun, 1), '성탄 장식 재료', 'x-worship', 132000, { state: 'ask', paidAt: '', okAt: '', okBy: '', by: '조온유 권사', receipt: false, lines: [{ text: '조명 줄 4개', amt: 72000 }, { text: '리본과 원단', amt: 60000 }], payee: '조온유 권사' });
    spend(FN.addDays(sun, -2), '이웃 돕기 쌀 10포', 'x-relief', 380000, { state: 'ok', paidAt: '', receipt: false, payee: '예시쌀가게', acct: '예시은행 000-0000-0000' }); spend(FN.addDays(sun, -4), '강단 꽃', 'x-worship', 60000, { receipt: false, method: 'cash' });
    db.moves.push(FN.normMove({ id: 'm_s1', date: FN.addDays(sun, -20), from: 'general', to: 'relief', amt: 500000, note: '성탄 구제비로 옮김', createdAt: sun + 'T00:00:00.000Z' }));
    db.pledges = [{ id: 'd_s1', year: y, who: '', fund: 'build', label: y + ' 건축헌금 작정', target: 6000000 }, { id: 'd_s2', year: y, who: 'p_s8', fund: 'build', label: '윤충성 안수집사 건축 작정', target: 1500000 }].map(FN.normPledge);
    var fyr = FN.fy(db, t), B = { tithe: 24000000, sunday: 26000000, thanks: 3000000, season: 2500000, mission: 1200000, relief: 800000, build: 4000000, 'x-worship': 1500000, 'x-edu': 800000, 'x-mission': 1300000, 'x-relief': 1200000, 'x-staff': 21600000, 'x-office': 900000, 'x-building': 3000000, 'x-event': 1200000 }; db.budgets[fyr] = B; s.year = fyr;
    /* 통장: 이체 헌금, 계수 입금, 요금, 모르는 줄 */
    var bank = function (d, a, text) { if (d <= t) db.banks.push(FN.normBank({ id: id('k'), key: id('key'), date: d, amt: a, text: text })); }, from = FN.addDays(sun, -28);
    db.gives.forEach(function (g) { if (g.method === 'bank' && g.date >= from) bank(g.date, g.amt, g.who ? FN.nameKey(FN.personName(db, g.who)) : g.guest); }); db.exps.forEach(function (x) { if (x.state === 'paid' && x.method === 'bank' && x.paidAt >= from) bank(x.paidAt, -x.amt, x.payee || x.title); }); bank(FN.addDays(last, 1), sumNow, '현금입금'); bank(FN.addDays(sun, -1), 1842, '예금이자'); bank(FN.addDays(sun, -5), -33000, '예시통신 자동이체'); FN.autoMatch(db);
    db.logs = []; return FN.normalize(JSON.parse(JSON.stringify(db)));
  }
  FN.Sample = { build: build };
})(typeof window !== 'undefined' ? window : globalThis);

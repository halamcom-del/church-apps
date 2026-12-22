/* =========================================================================
   절기 설교 플래너 1.2 — worship (순수 로직: DOM 없음, Node 테스트 가능)
   예배 순서 틀 · 지난 순서 복사 · 찬송 겹침 알림 · 찬송 사용 횟수
   연속 강해 나누기(성경 66권 장 수 — 숫자만)
   찬송은 번호만 다룹니다. 가사는 넣지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var LP = root.LP;

  /* --------------------------------------------------------------- 예배 순서 틀 */
  var TEMPLATES = [
    { v: 'sunday', label: '주일 낮 예배', items: [
      ['call', '예배로 부름'], ['hymn', '경배 찬송'], ['responsive', ''], ['other', '신앙고백 (사도신경)'], ['hymn', '찬송'],
      ['prayer', '대표기도'], ['reading', ''], ['choir', '성가대'], ['sermon', ''], ['hymn', '결단 찬송'],
      ['offering', '봉헌기도'], ['notice', ''], ['benediction', '']] },
    { v: 'wednesday', label: '수요예배', items: [
      ['hymn', ''], ['prayer', '기도'], ['reading', ''], ['sermon', ''], ['hymn', ''], ['benediction', '주기도문 또는 축도']] },
    { v: 'dawn', label: '새벽기도', items: [
      ['hymn', ''], ['reading', ''], ['sermon', ''], ['prayer', '통성기도']] }
  ];
  function templateFor(worshipType) { return worshipType === '수요예배' ? 'wednesday' : worshipType === '새벽기도' ? 'dawn' : 'sunday'; }
  function fromTemplate(v, p) {
    var t = TEMPLATES.filter(function (x) { return x.v === v; })[0] || TEMPLATES[0];
    return t.items.map(function (x) { return LP.orderItem({ kind: x[0], text: x[1], person: x[0] === 'sermon' && p ? p.preacher : '' }); });
  }
  /* 지난 순서 복사: 순서·담당자는 그대로, 찬송·교독문 번호는 비움(주마다 바뀌므로) */
  function copyOrder(items) { return (items || []).map(function (x) { return LP.orderItem({ kind: x.kind, text: x.text, person: x.person }); }); }
  /* 이 계획 전에 순서가 있는 가장 가까운 계획(같은 예배 먼저) */
  function lastOrderPlan(db, p) {
    var prev = db.plans.filter(function (x) { return x !== p && x.date < p.date && x.order && x.order.length; })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });
    return prev.filter(function (x) { return x.worshipType === p.worshipType; })[0] || prev[0] || null;
  }

  /* --------------------------------------------------------------- 주보 만들기(7호)로 (docs/exchange-주보.md)
     설교 제목·본문·순서·맡은 분만. 핵심 메시지·연구 메모·찬양 메모는 넣지 않음 */
  function servicePack(db, plans) {
    return { format: 'church-apps.service', v: 1, from: 'planner', sentAt: LP.now().toISOString(),
      services: plans.map(function (p) {
        var s = LP.seriesOf(db, p);
        return { planId: p.id, date: p.date, worshipType: p.worshipType, title: p.title, scripture: p.scripture, series: s ? s.name : '', preacher: p.preacher, leader: p.leader || '',
          order: (p.order || []).map(function (x) { return { kind: x.kind, num: x.num, text: x.text, person: x.person }; }) };
      }) };
  }
  /* 주보에 보낼 만한 계획: 오늘부터 4주, 제목·본문·순서 중 하나라도 적힌 것 */
  function bulletinPlans(db) {
    var t = LP.todayISO();
    return LP.plansBetween(db, t, LP.addDays(t, 28)).filter(function (p) { return p.title.trim() || p.scripture.trim() || (p.order && p.order.length); });
  }

  /* --------------------------------------------------------------- 요약 */
  function nums(p, kind) { return (p.order || []).filter(function (x) { return x.kind === kind && x.num; }).map(function (x) { return x.num; }); }
  function people(items) { return items.map(function (x) { return x.person.trim(); }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(' · '); }
  function orderSummary(p) {
    var o = p.order || [];
    var prayers = o.filter(function (x) { return x.kind === 'prayer'; });
    var rep = prayers.filter(function (x) { return /대표/.test(x.text); });
    var call = o.filter(function (x) { return x.kind === 'call'; });
    return {
      leader: (p.leader || '').trim() || people(call),
      prayer: people(rep.length ? rep : prayers.slice(0, 1)),
      offering: people(o.filter(function (x) { return x.kind === 'offering'; })),
      choir: people(o.filter(function (x) { return x.kind === 'choir'; })),
      hymns: nums(p, 'hymn'), responsive: nums(p, 'responsive')
    };
  }

  /* --------------------------------------------------------------- 찬송 */
  /* 같은 찬송을 지난 weeks주(이 계획 날짜 전, 같은 날 제외) 안에 불렀는지. 다른 예배도 셈 */
  function hymnRepeats(db, p, weeks) {
    var from = LP.addDays(p.date, -7 * (weeks || 4)), mine = nums(p, 'hymn').filter(function (x, i, a) { return a.indexOf(x) === i; });
    if (!mine.length) return [];
    var others = db.plans.filter(function (x) { return x !== p && x.date >= from && x.date < p.date && x.order && x.order.length; })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });
    var out = [];
    mine.forEach(function (n) {
      var uses = others.filter(function (x) { return nums(x, 'hymn').indexOf(n) >= 0; })
        .map(function (x) { return { id: x.id, date: x.date, worshipType: x.worshipType, title: x.title }; });
      if (uses.length) out.push({ num: n, uses: uses });
    });
    return out;
  }
  /* 기간 안의 찬송 사용 횟수, 많이 부른 순 */
  function hymnCounts(db, from, to) {
    var map = {};
    db.plans.forEach(function (p) {
      if ((from && p.date < from) || (to && p.date > to)) return;
      nums(p, 'hymn').forEach(function (n) {
        var m = map[n] || (map[n] = { num: n, count: 0, last: '' });
        m.count++; if (p.date > m.last) m.last = p.date;
      });
    });
    return Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (a, b) { return b.count - a.count || Number(a.num) - Number(b.num); });
  }

  /* --------------------------------------------------------------- 성경 66권 (장 수만) */
  var BIBLE = [
    ['창세기', 50], ['출애굽기', 40], ['레위기', 27], ['민수기', 36], ['신명기', 34], ['여호수아', 24], ['사사기', 21], ['룻기', 4],
    ['사무엘상', 31], ['사무엘하', 24], ['열왕기상', 22], ['열왕기하', 25], ['역대상', 29], ['역대하', 36], ['에스라', 10], ['느헤미야', 13],
    ['에스더', 10], ['욥기', 42], ['시편', 150], ['잠언', 31], ['전도서', 12], ['아가', 8], ['이사야', 66], ['예레미야', 52],
    ['예레미야애가', 5], ['에스겔', 48], ['다니엘', 12], ['호세아', 14], ['요엘', 3], ['아모스', 9], ['오바댜', 1], ['요나', 4],
    ['미가', 7], ['나훔', 3], ['하박국', 3], ['스바냐', 3], ['학개', 2], ['스가랴', 14], ['말라기', 4],
    ['마태복음', 28], ['마가복음', 16], ['누가복음', 24], ['요한복음', 21], ['사도행전', 28], ['로마서', 16], ['고린도전서', 16], ['고린도후서', 13],
    ['갈라디아서', 6], ['에베소서', 6], ['빌립보서', 4], ['골로새서', 4], ['데살로니가전서', 5], ['데살로니가후서', 3], ['디모데전서', 6], ['디모데후서', 4],
    ['디도서', 3], ['빌레몬서', 1], ['히브리서', 13], ['야고보서', 5], ['베드로전서', 5], ['베드로후서', 3], ['요한일서', 5], ['요한이서', 1],
    ['요한삼서', 1], ['유다서', 1], ['요한계시록', 22]
  ].map(function (x, i) { return { name: x[0], chapters: x[1], ot: i < 39 }; });
  function book(name) { for (var i = 0; i < BIBLE.length; i++) if (BIBLE[i].name === name) return BIBLE[i]; return null; }
  function chapterRef(name, a, b) { var u = name === '시편' ? '편' : '장'; return name + ' ' + (a === b ? a : a + '-' + b) + u; }

  /* 건너뛰는 날(절기 주일 건너뛰기를 켰을 때):
     큰 절기 = 성탄절 · 종려주일 · 부활절 · 성령강림절,
     한국 교회 기념 주일 = 신년감사 · 삼일절 · 어린이 · 어버이 · 맥추감사 · 광복절 · 종교개혁 · 추수감사 · 성서주일 */
  var FEAST_SKIP = ['christmas', 'palm', 'easter', 'pentecost'];
  function feastOn(iso) {
    var sp = root.Liturgy.specialsOn(LP.parseISO(iso)).filter(function (x) { return x.kind === 'korean' || FEAST_SKIP.indexOf(x.key) >= 0; })[0];
    return sp ? sp.name : '';
  }
  var MAX_SPLIT = 120;
  /* 장 나누기만: per = 한 편에 몇 장, total = 모두 몇 편(per 대신) */
  function chapterGroups(from, to, per, total) {
    var C = to - from + 1, g = [], a = from;
    if (C < 1) return g;
    if (total) {
      var T = Math.max(1, Math.min(C, Math.floor(total))), base = Math.floor(C / T), extra = C % T;
      for (var i = 0; i < T; i++) { var n = base + (i < extra ? 1 : 0); g.push([a, a + n - 1]); a += n; }
    } else {
      per = Math.max(1, Math.floor(per) || 1);
      for (; a <= to; a += per) g.push([a, Math.min(to, a + per - 1)]);
    }
    return g;
  }
  /* 연속 강해 나누기: 날짜를 붙인 미리보기. o = {book, from, to, per, total, start, worshipType, every, skipFeasts, skipExisting} */
  function splitBook(db, o) {
    var b = book(o.book), res = { items: [], skipped: [], capped: false, error: '' };
    if (!b) { res.error = '성경을 골라 주세요'; return res; }
    var from = Math.max(1, Math.min(b.chapters, Math.floor(Number(o.from)) || 1));
    var to = Math.max(from, Math.min(b.chapters, Math.floor(Number(o.to)) || b.chapters));
    if (!LP.isISO(o.start)) { res.error = '첫 날을 골라 주세요'; return res; }
    var groups = chapterGroups(from, to, Number(o.per) || 1, o.total ? Number(o.total) : 0);
    if (groups.length > MAX_SPLIT) { groups = groups.slice(0, MAX_SPLIT); res.capped = true; }
    var type = o.worshipType || '주일예배', every = Number(o.every) || 7, d = o.start, guard = 0;
    while (res.items.length < groups.length && guard++ < 1000) {
      var why = '';
      if (o.skipFeasts) why = feastOn(d);
      if (!why && o.skipExisting) {
        var ex = db.plans.filter(function (p) { return p.date === d && p.worshipType === type; })[0];
        if (ex) why = '이미 계획 있음' + (ex.title ? ' (' + ex.title + ')' : '');
      }
      if (why) res.skipped.push({ date: d, reason: why });
      else { var g = groups[res.items.length]; res.items.push({ date: d, a: g[0], b: g[1], scripture: chapterRef(b.name, g[0], g[1]) }); }
      d = LP.addDays(d, every);
    }
    res.from = from; res.to = to; res.book = b.name;
    return res;
  }
  /* 미리보기대로 시리즈와 계획을 만듦(db는 그대로, 돌려준 것을 더함) */
  function makeExpository(db, o, split) {
    split = split || splitBook(db, o);
    var name = (o.name || '').trim() || split.book + ' 강해';
    var s = LP.series({ name: name, color: o.color || LP.SERIES_COLORS[db.series.length % LP.SERIES_COLORS.length],
      note: chapterRef(split.book, split.from, split.to).replace(/(\d+)-(\d+)/, '$1–$2') + ' 연속 강해 · ' + split.items.length + '편' });
    var plans = split.items.map(function (it) { return LP.newPlan(db, { date: it.date, worshipType: o.worshipType || '주일예배', scripture: it.scripture, seriesId: s.id }); });
    return { series: s, plans: plans };
  }

  Object.assign(LP, {
    ORDER_TEMPLATES: TEMPLATES, templateFor: templateFor, fromTemplate: fromTemplate, copyOrder: copyOrder, lastOrderPlan: lastOrderPlan,
    servicePack: servicePack, bulletinPlans: bulletinPlans,
    orderSummary: orderSummary, hymnRepeats: hymnRepeats, hymnCounts: hymnCounts,
    BIBLE: BIBLE, bibleBook: book, chapterRef: chapterRef, feastOn: feastOn, chapterGroups: chapterGroups, splitBook: splitBook, makeExpository: makeExpository, MAX_SPLIT: MAX_SPLIT
  });
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
   교인 명부 1.0 — sample (모두 가상의 교회·사람. 전화번호는 010-0000-00xx)
   ========================================================================= */
(function (root) {
  'use strict';
  var CD = root.CD;
  function build() {
    var t = CD.todayISO(), Y = +t.slice(0, 4), md = function (n) { return CD.addDays(t, n).slice(4); }, lu = function (n, y) { var r = CD.Lunar.fromSolar(CD.addDays(t, n)); return y + '-' + CD.pad(r.m) + '-' + CD.pad(Math.min(r.d, 29)); }, no = 10, tel = function () { return '010-0000-00' + (++no); };
    var H = [['h1', '1교구', '믿음목장', '예시시 가나동 12-3', 'all', '사업장 이전으로 바쁘신 때. 저녁 심방이 좋음'], ['h2', '1교구', '믿음목장', '예시시 가나동 45, 101동 202호', 'all', ''], ['h3', '1교구', '소망목장', '예시시 다라동 7-1', 'all', '남편 신앙을 위해 기도 부탁하심'], ['h4', '2교구', '사랑목장', '예시시 마바동 88', 'lead', ''], ['h5', '2교구', '사랑목장', '예시시 마바동 90, 가동 301호', 'all', ''], ['h6', '2교구', '기쁨목장', '예시시 사아동 5', 'none', '연락처를 아무에게도 알리지 말아 달라고 하심'], ['h7', '1교구', '소망목장', '', 'all', '']].map(function (a) { return { id: a[0], district: a[1], group: a[2], address: a[3], vis: a[4], memo: a[5] }; });
    var P = function (id, h, name, rel, order, birth, o) { return Object.assign({ id: id, homeId: h, name: name, rel: rel, order: order, birth: birth }, o || {}); };
    var people = [
      P('p1', 'h1', '김예시', '세대주', '장로', lu(0, Y - 69), { lunar: true, phone: tel(), dept: '당회', baptized: '1975-04-06' }), P('p2', 'h1', '박보기', '배우자', '권사', (Y - 66) + md(40), { phone: tel(), dept: '여선교회' }), P('p3', 'h1', '김가상', '자녀', '집사', (Y - 38) + md(6), { phone: tel(), dept: '찬양팀' }),
      P('p4', 'h2', '이모형', '세대주', '안수집사', (Y - 52) + md(-1), { phone: tel(), dept: '차량부' }), P('p5', 'h2', '최견본', '배우자', '집사', (Y - 50) + md(120), { phone: tel() }), P('p6', 'h2', '이샘플', '자녀', '학생', (Y - 16) + md(3), { phone: tel(), dept: '중고등부' }), P('p7', 'h2', '이보기', '자녀', '어린이', (Y - 9) + md(200), { dept: '유초등부' }),
      P('p8', 'h3', '정가명', '세대주', '권사', lu(5, Y - 74), { lunar: true, phone: tel() }), P('p9', 'h3', '오예시', '자녀', '성도', '', { phone: tel(), state: 'rest' }),
      P('p10', 'h4', '한견본', '세대주', '집사', (Y - 45) + md(12), { phone: tel(), dept: '유초등부 교사' }), P('p11', 'h4', '윤모형', '배우자', '집사', '0000' + md(25), { phone: tel() }), P('p12', 'h5', '서가상', '세대주', '성도', (Y - 33) + md(9), { phone: tel(), state: 'new', joined: CD.addDays(t, -80) }), P('p13', 'h5', '문샘플', '배우자', '성도', '', { phone: '', state: 'new', joined: CD.addDays(t, -80) }), P('p14', 'h5', '서보기', '자녀', '어린이', (Y - 1) + md(9), {}),
      P('p15', 'h6', '강가명', '세대주', '성도', (Y - 41) + md(2), { phone: tel() }), P('p16', 'h7', '조예시', '세대주', '집사', (Y - 58) + md(18), { phone: tel() }), P('p17', '', '김예시', '기타', '성도', '', { phone: tel(), memo: '이름이 같은 장로님과 다른 분' })
    ];
    var days = [{ id: 'd1', kind: 'wedding', own: 'h', oid: 'h2', date: (Y - 25) + md(4) }, { id: 'd2', kind: 'memorial', own: 'h', oid: 'h3', title: '고 정견본 장로', date: lu(8, Y - 1), lunar: true }, { id: 'd3', kind: 'wedding', own: 'h', oid: 'h1', date: (Y - 42) + md(60) }, { id: 'd4', kind: 'office', own: 'p', oid: 'p1', title: '장로 임직', date: (Y - 10) + md(33) }, { id: 'd5', kind: 'wedding', own: 'h', oid: 'h4', date: (Y - 10) + md(-3) }];
    var care = [{ id: 'c1', own: 'p', oid: 'p16', at: CD.addDays(t, -120), how: 'call', note: '무릎 수술 뒤 회복 중. 다음 달에 다시 연락드리기로 함' }, { id: 'c2', own: 'h', oid: 'h1', at: CD.addDays(t, -20), how: 'visit', note: '가정 예배 드림' }, { id: 'c3', own: 'p', oid: 'p4', key: 'b:p4', year: +CD.addDays(t, -1).slice(0, 4), at: CD.addDays(t, -1), how: 'msg' }, { id: 'c4', own: 'p', oid: 'p9', at: CD.addDays(t, -100), how: 'msg', note: '' }];
    H.forEach(function (h, i) { h.headId = ['p1', 'p4', 'p8', 'p10', 'p12', 'p15', 'p16'][i]; }); var db = CD.normalize({ settings: { me: '홍길동 목사', church: '예시교회', onboarded: true }, homes: H, people: people, days: days, care: care });
    ['homes', 'people', 'days', 'care'].forEach(function (k) { db[k].forEach(function (x) { x.sample = true; }); }); return db;
  }
  CD.Sample = { build: build };
})(typeof window !== 'undefined' ? window : globalThis);

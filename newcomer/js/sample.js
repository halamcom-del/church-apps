/* =========================================================================
   새가족 돌봄 2.3 — 예시 기록 (모든 이름·교회·병원은 가상, 전화는 010-0000-00xx)
   오늘을 기준으로 날짜를 만들어 언제 열어도 "오늘 챙길 분"이 보입니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var NC = root.NC;

  function at(daysAgo, h, m) {
    var d = NC.now(); d.setDate(d.getDate() - daysAgo); d.setHours(h == null ? 11 : h, m || 0, 0, 0);
    return d.toISOString();
  }
  function day(n) { return NC.addDays(NC.todayISO(), n); }

  function build() {
    var db = NC.emptyDB();
    db.settings.church = '예시교회';
    db.settings.pastor = '이한결 전도사';
    db.settings.onboarded = true;
    var P = db.settings.pastor;

    function person(o, daysAgo) {
      var n = NC.normalizeNewcomer(Object.assign({ registeredAt: at(daysAgo, 12, 10), stageEnteredAt: at(daysAgo, 12, 10), createdAt: at(daysAgo, 12, 10) }, o));
      db.newcomers.push(n);
      return n;
    }
    function act(n, daysAgo, a) { a.at = at(daysAgo, a.h || 15); a.by = a.by || P; NC.logActivity(n, a); }

    /* 1. 등록 4일째, 아직 연락이 닿지 않음 (부재중 1번) → 빨간 경보 */
    var a = person({ id: 'nc_s_jiwoo', name: '한지우', phone: '010-0000-0011', source: '지인 초대', referrer: '김은솔 집사', faith: '처음 믿음', birthYear: '1994',
      whyCame: '직장 동료가 성탄 음악회에 초대해서 왔다가 예배까지 드림', area: '역 근처 오피스텔', barnabas: '김은솔 집사',
      prayer: '새 직장에 잘 적응하도록', firstImpression: '조용하지만 찬양 시간에 눈물을 보임' }, 4);
    act(a, 3, { type: 'call', connected: false, h: 19, note: '받지 않으심' });
    act(a, 2, { type: 'call', connected: false, note: '받지 않으심. 문자는 내일 드리기' });

    /* 2. 어제 등록한 가정 → 연락할 때 (정보성) */
    person({ id: 'nc_s_yerin', name: '서예린 가정', phone: '010-0000-0012', source: '이사 와서', faith: '다른 교회에서 옴', prevChurch: '이사 전 동네 교회',
      family: '부부와 자녀 둘', childrenDept: ['preschool', 'elementary'], childrenNote: '첫째 초2, 둘째 6살', area: '새로 입주한 단지',
      whyCame: '이사 오고 집에서 가까운 교회를 찾다가', barnabas: '박하늘 권사' }, 1);

    /* 3. 연락은 닿았지만 16일째 같은 단계 → 주황 경보 */
    var c = person({ id: 'nc_s_sehun', name: '오세훈', phone: '010-0000-0013', source: '온라인', faith: '오랜만에 다시', birthYear: '1987',
      whyCame: '유튜브 예배를 보다가 직접 와 보고 싶어서', barnabas: '김은솔 집사', prayer: '어머니 건강' }, 18);
    act(c, 16, { type: 'call', connected: true, note: '반갑게 받으심. 교육은 다음 달부터 가능하다고 하심' });

    /* 4. 교육 2주차까지 마침 */
    var d = person({ id: 'nc_s_gaeun', name: '문가은', phone: '010-0000-0014', source: '전도', faith: '처음 믿음', birthYear: '2001',
      whyCame: '캠퍼스에서 받은 초대장', barnabas: '박하늘 권사', mokjang: '' }, 20);
    act(d, 19, { type: 'text', note: '환영 문자, 답장 옴' });
    act(d, 13, { type: 'education', week: 1 });
    act(d, 6, { type: 'education', week: 2 });

    /* 5. 연락·만남·목장 배정을 모두 마침 → 정착 완료 추천 */
    var e = person({ id: 'nc_s_doyun', name: '백도윤', phone: '010-0000-0015', source: '지나가다 들름', faith: '다른 교회에서 옴', birthYear: '1979',
      family: '아내와 함께', whyCame: '회사 근처라 수요예배부터 나오심', barnabas: '김은솔 집사', mokjang: '은혜 목장' }, 45);
    act(e, 44, { type: 'call', connected: true });
    [1, 2, 3, 4].forEach(function (w) { act(e, 42 - w * 7, { type: 'education', week: w }); });
    act(e, 5, { type: 'visit', visited: true, note: '가정 방문. 은혜 목장 목자와 함께 저녁 식사' });

    /* 6. 정착 완료, 목장으로 보냄 */
    var f = person({ id: 'nc_s_seoa', name: '윤서아', phone: '010-0000-0016', source: '지인 초대', referrer: '박하늘 권사', faith: '모태 신앙', birthYear: '1998',
      whyCame: '대학 친구의 결혼식 이후 교회에 관심', barnabas: '박하늘 권사', mokjang: '소망 목장' }, 75);
    act(f, 74, { type: 'text' });
    act(f, 71, { type: 'letter', note: '환영 카드와 작은 화분' });
    [1, 2, 3, 4].forEach(function (w) { act(f, 74 - w * 7, { type: 'education', week: w }); });
    act(f, 42, { type: 'visit', visited: true, note: '카페에서 만남' });
    NC.setStage(f, 'settled', P, at(40, 16));
    f.sentToMokjangAt = at(40, 17);

    /* 7. 잠시 쉼 (해외 출장) → 경보에서 빠짐 */
    var g = person({ id: 'nc_s_minjae', name: '장민재', phone: '010-0000-0017', source: '예배 방문', faith: '오랜만에 다시', status: 'paused', snoozeUntil: day(10),
      whyCame: '부모님 권유', barnabas: '김은솔 집사', notes: '한 달 해외 출장. 돌아오면 교육 시작' }, 30);
    act(g, 29, { type: 'call', connected: true });
    g.status = 'paused';

    /* 8. 가족 함께 등록 (부부와 자녀) — 연락은 가족 모두에게 함께 기록 */
    var fam = NC.newFamily(db, { name: '강태오', phone: '010-0000-0018', source: '이사 와서', area: '새로 입주한 단지', barnabas: '박하늘 권사', faith: '다른 교회에서 옴',
      whyCame: '이사 오고 아이 교회학교를 찾다가' }, [
      { relation: '배우자', name: '유다인', phone: '010-0000-0019', birthYear: '1989' },
      { relation: '자녀', name: '강하린', birthYear: '2016', childrenDept: ['elementary'] }
    ]);
    fam.forEach(function (n) { n.registeredAt = n.stageEnteredAt = n.createdAt = at(9, 12, 20); n.timeline = []; db.newcomers.push(n); });
    var t0 = fam[0];
    t0.birthYear = '1987'; t0.family = '부부와 초등학생 딸';
    function famAct(daysAgo, a) { a.at = at(daysAgo, a.h || 15); a.by = a.by || P; NC.logActivityFamily(db, t0, a, true); }
    famAct(8, { type: 'call', connected: false, h: 11, note: '받지 않으심' });
    famAct(8, { type: 'text', h: 13, note: '환영 문자' });
    famAct(5, { type: 'letter', note: '가족 환영 카드' });

    /* 9. 다시 알려 주기 (출산 뒤 몸조리) → 날짜가 될 때까지 홈 알림에서 빠짐 */
    var h = person({ id: 'nc_s_sua', name: '임수아', phone: '010-0000-0020', source: '지인 초대', referrer: '김은솔 집사', faith: '오랜만에 다시', birthYear: '1992',
      whyCame: '친구 따라 왔다가', barnabas: '김은솔 집사' }, 25);
    act(h, 24, { type: 'call', connected: true, note: '곧 출산이라 한 달쯤 뒤에 교육 시작하고 싶다고 하심' });
    NC.snoozeNewcomer(h, day(9), '출산 뒤 몸조리', P);
    h.snoozedAt = at(3);

    /* 10~12. 몇 달 전에 오신 분들 (보고 화면의 "등록 달별 정착률"용) */
    var o1 = person({ id: 'nc_s_eunchae', name: '노은채', phone: '010-0000-0021', source: '지인 초대', referrer: '박하늘 권사', faith: '처음 믿음', birthYear: '1996',
      barnabas: '박하늘 권사', mokjang: '기쁨 목장' }, 150);
    act(o1, 149, { type: 'text' });
    [1, 2, 3, 4].forEach(function (w) { act(o1, 149 - w * 7, { type: 'education', week: w }); });
    act(o1, 115, { type: 'visit', visited: true, note: '목장 모임에 함께 감' });
    NC.setStage(o1, 'settled', P, at(110, 16));
    act(o1, 18, { type: 'text', note: '정착 석 달 안부' });
    var o2 = person({ id: 'nc_s_minhyuk', name: '구민혁', phone: '010-0000-0022', source: '온라인', faith: '오랜만에 다시', birthYear: '1990', barnabas: '김은솔 집사' }, 140);
    act(o2, 139, { type: 'call', connected: true });
    o2.status = 'left';
    act(o2, 100, { type: 'note', note: '다른 지역으로 이사' });
    var o3 = person({ id: 'nc_s_soyun', name: '탁소윤', phone: '010-0000-0023', source: '전도', faith: '처음 믿음', birthYear: '2000', barnabas: '박하늘 권사', mokjang: '소망 목장' }, 200);
    act(o3, 199, { type: 'call', connected: false });
    act(o3, 196, { type: 'text' });
    [1, 2, 3, 4].forEach(function (w) { act(o3, 190 - w * 14, { type: 'education', week: w }); });
    act(o3, 70, { type: 'visit', visited: true });
    NC.setStage(o3, 'settled', P, at(60, 16));
    act(o3, 30, { type: 'call', connected: true, note: '정착 한 달 안부' });

    /* 주일 출석 (지난 주일들) */
    var sun = NC.recentSundays(12, NC.addDays(NC.todayISO(), -1));
    function came(n, list) { list.forEach(function (i) { var d = sun[sun.length - 1 - i]; if (d >= NC.dayOf(n.registeredAt)) NC.toggleAttendance(n, d, true); }); }
    came(d, [0, 1, 2]);
    came(e, [0, 1, 2, 3, 4, 5]);
    came(f, [2, 3, 4, 6, 7, 8, 9, 10]);  /* 윤서아: 정착 뒤 최근 2주 못 옴 */
    came(g, [3]);
    fam.forEach(function (n) { came(n, [0, 1]); });

    /* 심방 */
    function visit(o) { db.visits.push(NC.normalizeVisit(Object.assign({ visitor: P, createdAt: at(10) }, o))); }
    visit({ id: 'vt_s_hosp', name: '최순례 권사', type: 'hospital', scheduledDate: day(0), time: '14:00', hospitalName: '예시요양병원', ward: '3병동', room: '305호',
      patientStatus: '고관절 수술 후 회복 중', recoveryPrayer: '통증이 줄고 다시 걸을 수 있도록', notes: '보호자(딸)에게 미리 연락' });
    visit({ id: 'vt_s_crisis', name: '나준호 성도', type: 'crisis', scheduledDate: day(-2), time: '19:30', place: '교회 상담실', prayerRequest: '갑작스러운 실직, 가정의 평안',
      notes: '목장 목자가 알려 줌' });
    visit({ id: 'vt_s_phone', name: '서예린 가정', type: 'phone', scheduledDate: day(2), linkedNewcomerId: 'nc_s_yerin', notes: '자녀 교육부서 안내' });
    visit({ id: 'vt_s_doyun', name: '백도윤', type: 'family', status: 'done', scheduledDate: day(-5), completedDate: day(-5), place: '자택', linkedNewcomerId: 'nc_s_doyun',
      report: '은혜 목장 목자와 함께 식사. 아내분도 다음 주 예배에 오기로', followUp: '아내분 등록 안내' });
    visit({ id: 'vt_s_hosp2', name: '최순례 권사', type: 'hospital', status: 'done', scheduledDate: day(-9), completedDate: day(-9), hospitalName: '예시요양병원', ward: '3병동', room: '305호',
      patientStatus: '수술 직후', recoveryPrayer: '수술 부위 회복', report: '시편 23편으로 기도' });
    visit({ id: 'vt_s_seoa', name: '윤서아', type: 'general', status: 'done', scheduledDate: day(-42), completedDate: day(-42), place: '교회 앞 카페', linkedNewcomerId: 'nc_s_seoa' });
    return NC.normalize(db);
  }

  NC.Sample = { build: build };
})(typeof window !== 'undefined' ? window : globalThis);

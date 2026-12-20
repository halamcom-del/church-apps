/* =========================================================================
   목장 수첩 2.3 — 샘플 데이터 (모든 교회·인물·기록은 가상입니다)
   날짜는 "오늘"을 기준으로 계산해서 언제 열어도 살아 있는 예시가 됩니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var MJ = root.MJ;

  function mdFromToday(n) { var d = MJ.parseISO(MJ.addDays(MJ.todayISO(), n)); return MJ.pad(d.getMonth() + 1) + '-' + MJ.pad(d.getDate()); }

  function build() {
    var d = MJ.emptyDB();
    var T = MJ.todayISO();
    d.settings.church = '은혜교회';
    d.settings.district = '교육국';
    d.settings.note = '샘플 데이터 · 교회와 인물, 기록은 모두 가상입니다';
    d.settings.onboarded = true;

    var g1 = { id: 'g_s1', name: '새싹 목장', weekday: '수', time: '19:30', place: '중앙동 카페 쉼표', leader: '정다운', phone: '010-0000-0000', note: '교육국 소속' };
    var g2 = { id: 'g_s2', name: '열매 목장', weekday: '금', time: '20:00', place: '목자 가정', leader: '정다운', phone: '010-0000-0000', note: '새로 시작한 목장' };
    d.groups = [g1, g2];

    var P = [
      ['정다운', '목자', '활동', '010-0000-0000', '07-20', '', '2021-03-07', '', '담당 목자.', ''],
      ['박서윤', '목원', '활동', '010-0000-0001', '03-14', '05-22', '2019-03-10', '남편 이재훈, 자녀 둘', '초등 교사. 기도에 민감한 분.', ''],
      ['이준호', '목원', '활동', '010-0000-0002', '07-02', mdFromToday(5), '2020-09-06', '아내 김하은', '회사원. 이직 준비 중.', '이직 면접 일정은 본인이 공개 원치 않음'],
      ['최민아', '목원', '활동', '010-0000-0003', '11-21', '', '2022-01-16', '', '병원 교대 근무로 수요 모임 참석이 들쭉날쭉.', ''],
      ['정하늘', '목원', '활동', '010-0000-0004', '05-30', '', MJ.addDays(T, -120), '', '대학원생. 학기 중에는 늦게 합류. 올해 새가족으로 와서 정착.', ''],
      ['오세훈', '목원', '활동', '010-0000-0005', '09-09', '', '2018-11-25', '아내, 자녀 하나', '사업체 운영. 출장이 잦음.', ''],
      ['한지우', '새가족', '활동', '010-0000-0006', '02-18', '', MJ.addDays(T, -30), '', '지인 초청으로 처음 온 새가족.', ''],
      ['서미경', '목원', '쉼', '010-0000-0007', '12-03', '', '2017-05-14', '', '건강 회복 중. 당분간 쉼. 전화로 안부.', '진단명은 보고서에 쓰지 않기'],
      ['김도현', '예비목원', '활동', '010-0000-0008', mdFromToday(3), '', MJ.addDays(T, -16), '', '목원 등록 전. 두 번 참석.', ''],
      ['윤소망', '목원', '활동', '010-0000-0009', '06-11', '', '2026-10-05', '자녀 셋', '열매 목장.', '']
    ];
    var id = {};
    d.members = P.map(function (p, i) {
      var mid = 'm_s' + (i + 1);
      id[p[0]] = mid;
      return { id: mid, groupId: i === 9 ? g2.id : g1.id, name: p[0], role: p[1], status: p[2], phone: p[3], birthday: p[4], wedding: p[5],
        baptism: '', joined: p[6], family: p[7], note: p[8], privateNote: p[9], cadence: p[0] === '서미경' ? 7 : 0,
        steps: { visit: '', call: '', second: '', class: '', settled: '' } };
    });
    var m = function (n) { return MJ.byId(d.members, id[n]); };
    m('한지우').steps = { visit: MJ.addDays(T, -30), call: MJ.addDays(T, -27), second: MJ.addDays(T, -23), class: '', settled: '' };
    m('김도현').steps = { visit: MJ.addDays(T, -16), call: '', second: '', class: '', settled: '' };
    /* 2.3 특별한 날: 세례일·추모일·기타 */
    m('오세훈').baptism = '2010-' + mdFromToday(2);
    m('최민아').days = [{ id: 'd_s1', kind: 'memorial', label: '어머님 기일', md: mdFromToday(9) }];
    m('박서윤').days = [{ id: 'd_s2', kind: 'other', label: '큰아이 수능', md: mdFromToday(12) }];
    m('정하늘').steps = { visit: MJ.addDays(T, -120), call: MJ.addDays(T, -118), second: MJ.addDays(T, -113), class: MJ.addDays(T, -90), settled: MJ.addDays(T, -34) };

    var base = MJ.lastWeekdayISO(3);
    if (base === T) base = MJ.addDays(base, -7);
    var plan = [
      ['요한복음 15장 — 포도나무와 가지', '요한복음 15:1-11', '머무름이 열매를 낸다. 이번 주는 서로에게 머무는 시간을 갖기로.'],
      ['시편 23편 — 광야의 목자', '시편 23:1-6', '부족함이 없다는 고백은 상황이 아니라 동행에 대한 신뢰였다.'],
      ['마태복음 5장 — 팔복', '마태복음 5:1-12', '애통하는 자가 위로받는다. 서로의 슬픔을 들어 주기로.'],
      ['로마서 8장 — 아바 아버지', '로마서 8:12-17', '두려움의 영이 아니라 자녀의 영. 기도가 서툴러도 괜찮다.'],
      ['창세기 12장 — 부르심과 순종', '창세기 12:1-9', '떠남은 상실이 아니라 약속을 향한 걸음.'],
      ['데살로니가전서 5장 — 범사에 감사', '데살로니가전서 5:12-18', '감사는 상황이 아니라 태도. 감사 한 가지씩 나눔.'],
      ['누가복음 15장 — 잃은 양', '누가복음 15:1-7', '한 사람을 찾는 마음.'],
      ['요한복음 21장 — 내 양을 먹이라', '요한복음 21:15-17', '사랑은 돌봄으로 증명된다.']
    ];
    var roster = ['정다운', '박서윤', '이준호', '최민아', '정하늘', '오세훈', '서미경'];
    var over = [
      { '최민아': 'A', '서미경': 'S', '한지우': 'P', '김도현': 'P' },
      { '최민아': 'A', '서미경': 'S', '정하늘': 'L', '한지우': 'P', '김도현': 'P' },
      { '오세훈': 'T', '서미경': 'S', '한지우': 'P' },
      { '정하늘': 'L', '서미경': 'S', '한지우': 'P' },
      { '서미경': 'S', '한지우': 'P' },
      { '오세훈': 'A' },
      { '정하늘': 'L' },
      {}
    ];
    var notes = [
      '한지우 님이 지인 문서연 님과 함께 왔습니다. 두 분 다 다음 주에도 오기로.\n다음 주 간식은 정하늘.',
      '박서윤 자매님 남편 건강 검진 일정이 있습니다.',
      '서미경 자매님은 건강 회복으로 쉼 중. 주중에 전화 안부.',
      '오세훈 집사님 출장 중 영상으로 잠깐 인사.', '', '', '', ''
    ];
    d.meetings = plan.map(function (p, i) {
      var att = {};
      roster.forEach(function (n) { att[id[n]] = 'P'; });
      Object.keys(over[i]).forEach(function (n) { att[id[n]] = over[i][n]; });
      return {
        id: 'mt_s' + i, groupId: g1.id, date: MJ.addDays(base, -7 * i), title: p[0], passage: p[1], summary: p[2], notes: notes[i],
        questions: i === 0 ? '1. 요즘 내가 "머물러" 있는 자리는 어디인가요?\n2. 이번 주에 한 사람에게 머무는 시간을 낸다면 누구인가요?' : '',
        attend: att, notesSensitive: i === 2,
        visitors: i === 0 ? [{ id: 'vs1', name: '문서연', note: '한지우 지인', memberId: '' }] : [],
        nextWeek: i === 0 ? [
          { id: 't1', text: '서미경 자매님 진료 결과 확인', done: false },
          { id: 't2', text: '한지우 님 새가족 교육 안내', done: false },
          { id: 't3', text: '김도현 님 목원 등록 안내', done: true }
        ] : [],
        createdAt: new Date().toISOString()
      };
    });
    d.meetings.push({ id: 'mt_b1', groupId: g2.id, date: MJ.addDays(base, -5), title: '누가복음 15장 — 잃은 양', passage: '누가복음 15:1-7',
      summary: '한 사람을 찾는 마음.', notes: '윤소망 자매님 자녀 첫 등원 이야기.', questions: '', attend: { m_s10: 'P', m_s1: 'P' },
      visitors: [], nextWeek: [], createdAt: new Date().toISOString() });

    var pr = [
      [0, '박서윤', '자녀 진로 앞에서 지혜를 구합니다', 0, '', 3],
      [0, '이준호', '이직 결과를 기다립니다', 0, '', 5],
      [1, '정하늘', '학기 말 논문 마감을 감당하도록', 1, '마감을 무사히 마쳤습니다', 4],
      [1, '서미경', '건강 회복과 마음의 평안', 0, '', 7],
      [2, '최민아', '교대 근무 중에도 신앙의 리듬을 지키도록', 0, '', 2],
      [2, '한지우', '첫 발걸음이 두렵지 않도록', 1, '다음 주에도 오겠다고 마음을 열었습니다', 3],
      [3, '오세훈', '출장 중 가정을 지켜 주시도록', 0, '', 1],
      [3, '박서윤', '남편 건강 검진 결과를 위해', 1, '결과가 모두 정상으로 나왔습니다', 4],
      [4, '김도현', '목원으로 자리 잡는 마음', 0, '', 0]
    ];
    d.prayers = pr.map(function (x, i) {
      var mt = d.meetings[x[0]];
      return { id: 'p_s' + i, groupId: g1.id, memberId: id[x[1]], meetingId: mt.id, date: mt.date, text: x[2], answered: !!x[3],
        answeredAt: x[3] ? MJ.addDays(mt.date, 6) : '', answerNote: x[4], prayedCount: x[5],
        lastPrayedAt: x[5] ? MJ.addDays(T, -x[5]) : '', sensitive: x[1] === '서미경', createdAt: new Date().toISOString() };
    });

    var V = [
      ['서미경', -2, '전화', '건강 상태 확인. 수면이 조금 나아졌고 다음 주 병원 진료 예정.', '진료 결과 문자로 확인하기', MJ.addDays(T, 3), false, false],
      ['한지우', -27, '새가족 만남', '첫 방문 후 커피. 목장 소개. 다음 모임 참석 의사 확인.', '', '', false, false],
      ['이준호', -9, '심방', '가정 심방. 이직 준비로 마음이 무거웠음. 함께 기도하고 저녁을 나눔.', '결과 나오면 연락 받기', '', true, false],
      ['박서윤', -40, '식사', '생일 식사. 자녀 이야기와 학교 생활 나눔.', '', '', false, false],
      ['오세훈', -45, '전화', '출장 일정 확인과 안부.', '', '', false, false],
      ['김도현', 1, '새가족 만남', '점심 식사하며 목장 소개', '', '', false, true]
    ];
    d.visits = V.map(function (v, i) {
      return { id: 'v_s' + i, groupId: g1.id, memberId: id[v[0]], date: MJ.addDays(T, v[1]), type: v[2], summary: v[3], followUp: v[4],
        dueDate: v[5], done: v[6], planned: v[7], sensitive: i === 0, createdAt: new Date().toISOString() };
    });

    /* 2.3 VIP(태신자) — 모두 가상 인물 */
    var VP = [
      ['vip_s1', '문서연', '한지우 님 지인', '한지우', 'invite', '010-0000-0021', '첫 모임에 함께 옴. 아이 둘 키우는 중.', [[-35, 'serve', '한지우 님과 함께 커피 대접'], [-21, 'pray', '마음이 열리도록 목장이 함께 기도'], [MJ.daysBetween(T, base), 'share', '이번 모임에 함께 와서 나눔에 참여', 'mt_s0']]],
      ['vip_s2', '강태오', '이준호 님 직장 동료', '이준호', 'pray', '', '최근 가족 일로 힘든 시기.', [[-10, 'pray', '이준호 님이 점심 때 안부를 물음']]],
      ['vip_s3', '임수정', '박서윤 님 이웃', '박서윤', 'meet', '010-0000-0022', '', [[-30, 'serve', '김장 김치 나눔']]],
      ['vip_s4', '배진우', '오세훈 님 거래처 대표', '오세훈', 'worship', '010-0000-0023', '주일 2부 예배에 두 번 옴.', [[-6, 'serve', '예배 뒤 점심 함께']]]
    ];
    d.vips = VP.map(function (v) {
      return { id: v[0], groupId: g1.id, name: v[1], relation: v[2], memberId: id[v[3]], stage: v[4], phone: v[5], note: v[6], joinedMemberId: '',
        log: v[7].map(function (l, j) { return { id: v[0] + '_l' + j, date: MJ.addDays(T, l[0]), kind: l[1], text: l[2], meetingId: l[3] || '' }; }),
        createdAt: MJ.addDays(T, -60) + 'T09:00:00.000Z' };
    });
    return d;
  }

  MJ.Sample = { build: build };
})(typeof window !== 'undefined' ? window : globalThis);

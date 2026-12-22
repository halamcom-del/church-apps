/* =========================================================================
   교육부서 운영 1.0 — sample (둘러보기용 예시. 모두 가상 인물·가상 교회, 번호 010-0000-00xx, 날짜는 오늘 기준)
   ========================================================================= */
(function (root) {
  'use strict';
  var ED = root.ED;
  function build() {
    var db = ED.emptyDB(), t = ED.todayISO(), D = function (n) { return ED.addDays(t, n); }, at = ED.nowIso();
    /* 다음 주일 기준으로 잡아 요일이 어색하지 않게 */
    var sun = D((7 - ED.parseISO(t).getDay()) % 7 || 7), S = function (n) { return ED.addDays(sun, n); };
    db.settings.church = '예시교회'; db.settings.pastor = '김예시 목사'; db.settings.onboarded = true;
    var Y = db.settings.fiscalYear;
    db.volunteers = [
      ['v1', '이보기 집사', 'preschool', ['lead', 'teacher', 'praise'], []], ['v2', '박견본 집사', 'edu', ['lead', 'media', 'welcome'], []], ['v3', '최모형 선생님', 'elementary', ['praise', 'teacher', 'welcome'], []],
      ['v4', '정가상 집사', 'middle', ['prayer', 'teacher', 'safety'], []], ['v5', '강연습 청년', 'youth', ['media', 'praise', 'assist'], [S(6)]], ['v6', '윤시범 권사', 'kinder', ['teacher', 'prayer', 'snack'], [S(0)]],
      ['v7', '한본보기 장로', 'edu', ['lead', 'prayer', 'safety'], []], ['v8', '오시늉 선생님', 'infant', ['teacher', 'assist', 'snack'], []], ['v9', '서맛보기 집사', 'high', ['media', 'safety', 'welcome'], []], ['v10', '문둘러 청년', 'youth', ['assist', 'snack', 'praise'], []]
    ].map(function (a, i) { return ED.normVolunteer({ id: 'smp_' + a[0], name: a[1], dept: a[2], roles: a[3], off: a[4], phone: '010-0000-00' + ED.pad(i + 1), active: true, createdAt: at, updatedAt: at }); });
    function ev(id, k, o, doneTo, who) {
      var r = ED.createEvent(db, k, o, {}), e = r.ev; e.id = 'smp_' + id; e.status = o.status; e.bulletin = o.bulletin || ''; e.desc = o.desc || ''; e.leader = o.leader || '';
      e.tasks.forEach(function (x) { if (x.due < D(doneTo)) { x.done = true; x.doneAt = x.due; } });
      (who || []).forEach(function (w, i) { var s = e.slots[i]; if (!s || !w) return; s.volId = 'smp_' + w[0]; s.state = w[1] || 'ask'; if (w[2]) s.days = w[2]; if (w[1]) s.sentAt = at; });
      return e;
    }
    ev('e1', 'children', { title: '유치부 발표회', dept: 'preschool', start: S(0), time: '10:30', endTime: '12:00', place: '유치부실', status: 'imminent', leader: '이보기 집사', bulletin: '유치부 어린이들의 발표회에 함께해 주세요.' }, -1, [['v1', 'yes'], ['v3', 'yes'], ['v6'], ['v5', 'yes'], null]);
    ev('e2', 'closing', { title: '교육부서 결산 모임', dept: 'edu', start: S(0), time: '13:30', endTime: '15:00', place: '교육관 회의실', status: 'preparing', leader: '김예시 목사' }, -4, [['v7', 'yes'], ['v4', 'yes'], ['v3'], null]);
    ev('e3', 'retreat', { title: '중고등부 수련회', dept: 'edu', start: S(20), end: S(22), time: '09:00', endTime: '15:00', place: '예시 수양관', status: 'preparing', leader: '김예시 목사', bulletin: '중고등부 수련회를 위해 기도해 주세요. 신청은 각 부서로.', desc: '중등부와 고등부가 함께 떠나는 2박 3일 수련회입니다.' }, -2, [['v2', 'yes'], ['v4', 'yes'], ['v9'], ['v5', 'no'], ['v7'], ['v2', 'yes', [S(20)]], null, ['v9']]);
    ev('e4', 'winter', { title: '초등부 성경학교', dept: 'elementary', start: S(33), end: S(34), time: '09:30', endTime: '15:00', place: '초등부실', status: 'planning', leader: '최모형 선생님' }, -3, [null, ['v3', 'yes'], null, null]);
    ev('e5', 'training', { title: '새 교사 오리엔테이션', dept: 'edu', start: S(-14), time: '13:30', endTime: '15:00', place: '세미나실', status: 'done', leader: '김예시 목사' }, 0, [['v7', 'yes'], ['v6', 'yes'], ['v2', 'yes'], ['v10', 'yes'], ['v9', 'yes']]);
    db.budgets = [
      ['b1', 'preschool', '행사 운영', '발표회 꾸미기', 'e1', 300000, 280000, 265000, 'settled', false, D(-6)], ['b2', 'preschool', '행사 운영', '발표회 어린이 선물', 'e1', 250000, 250000, 272000, 'settled', true, D(-5)],
      ['b3', 'edu', '행사 운영', '결산 모임 다과·자료', 'e2', 120000, 100000, 0, 'requested', false, ''], ['b4', 'edu', '수련회', '수련회 숙소 계약금', 'e3', 1500000, 1500000, 700000, 'approved', true, D(-12)],
      ['b5', 'edu', '수련회', '수련회 차량', 'e3', 900000, 0, 0, 'planned', false, ''], ['b6', 'elementary', '교재·교구', '성경학교 교재', 'e4', 420000, 0, 0, 'planned', false, ''],
      ['b7', 'elementary', '교재·교구', '분반 공부 교재', '', 480000, 480000, 456000, 'settled', true, D(-60)], ['b8', 'youth', '행사 운영', '청년부 기도회', '', 200000, 180000, 140000, 'settled', true, D(-30)],
      ['b9', 'infant', '교재·교구', '영아부 교구', '', 150000, 150000, 98000, 'settled', true, D(-45)], ['b10', 'edu', '교사 지원', '교사 교육 자료', 'e5', 250000, 200000, 186000, 'settled', true, D(-13)]
    ].map(function (a) { return ED.normBudget({ id: 'smp_' + a[0], year: Y, dept: a[1], category: a[2], title: a[3], eventId: a[4] ? 'smp_' + a[4] : '', planned: a[5], requested: a[6], spent: a[7], status: a[8], receipt: a[9], date: a[10], createdAt: at, updatedAt: at }); });
    ED.setNext(db, Y, 'np_smp_b2', 280000); ED.setNext(db, Y, 'np_smp_b7', 500000);
    db.plans.push(ED.normPlan({ id: 'smp_np1', year: Y + 1, dept: 'edu', category: '교사 지원', title: '교사 안전 교육', amount: 300000, updatedAt: at }));
    return ED.normalize(db);
  }
  ED.Sample = { build: build };
})(typeof window !== 'undefined' ? window : globalThis);

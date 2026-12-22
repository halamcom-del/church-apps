/* =========================================================================
   교육부서 운영 1.0 — templates (행사 틀: 거꾸로 세는 준비 일정 · 필요한 역할 · 예산 줄 이름)
   tasks: [며칠 전, 할 일]  (0 = 행사 날, 음수 = 끝나고 며칠 뒤)
   금액은 짐작해 넣지 않습니다. 줄 이름과 분류만 있고 금액은 빈칸(0)입니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var ED = root.ED;
  var AFTER = [[-3, '영수증 모으고 정산하기'], [-7, '사진 정리와 감사 인사 보내기']];
  var T = [
    { k: 'christmas', label: '성탄 발표회', icon: 'spark', hint: '발표·의상·무대·선물', days: 1,
      tasks: [[56, '발표 순서와 맡을 부서 정하기'], [42, '곡·대본 정하고 연습 시작'], [28, '의상·소품 준비'], [21, '무대·음향·영상 담당 정하기'], [14, '가정에 안내문 보내기'], [10, '선물·간식 주문'], [7, '전체 연습'], [3, '자막·영상 확인'], [1, '무대 꾸미기와 마지막 연습'], [0, '출석 확인과 귀가 지도']],
      roles: [['lead', '사회'], ['praise', ''], ['teacher', '아이들 대기·인솔'], ['media', '음향·자막'], ['welcome', '가족 안내'], ['snack', '간식·선물'], ['safety', '귀가 지도']],
      budget: [['성탄절 행사', '무대·소품'], ['성탄절 행사', '의상'], ['성탄절 행사', '선물'], ['간식·식사', '간식']] },
    { k: 'vbs', label: '여름성경학교', icon: 'sun', hint: '주제·교재·교사·안전', days: 3,
      tasks: [[84, '날짜·주제·장소 정하기'], [70, '교재 고르고 예산 청구'], [56, '교사·봉사자 모집'], [42, '강습회 참석, 찬양·율동 정하기'], [28, '신청 받기 시작, 안내문 보내기'], [21, '교구·재료 주문'], [14, '교사 모임과 역할 나누기'], [10, '간식·식사 정하기'], [7, '보험·비상 연락망·구급함 확인'], [3, '반 편성과 이름표'], [1, '장소 꾸미기와 예행연습'], [0, '출석과 건강 확인']],
      roles: [['lead', '전체 진행'], ['teacher', '1반'], ['teacher', '2반'], ['assist', ''], ['praise', '찬양·율동'], ['media', ''], ['welcome', '접수·이름표'], ['snack', '간식·식사'], ['safety', '안전·응급']],
      budget: [['성경학교', '교재·교구'], ['성경학교', '꾸미기 재료'], ['간식·식사', '간식·식사'], ['성경학교', '선물·상품'], ['성경학교', '보험·안전용품']] },
    { k: 'winter', label: '겨울성경학교', icon: 'book', hint: '방학 중 하루~며칠', days: 2,
      tasks: [[56, '날짜·주제·장소 정하기'], [42, '교재 고르고 예산 청구'], [35, '교사·봉사자 모집'], [28, '신청 받기 시작, 안내문 보내기'], [21, '교구·재료 주문'], [14, '교사 모임과 역할 나누기'], [7, '난방·보험·비상 연락망 확인'], [7, '간식·식사 정하기'], [3, '반 편성과 이름표'], [1, '장소 꾸미기와 예행연습'], [0, '출석과 건강 확인']],
      roles: [['lead', '전체 진행'], ['teacher', '1반'], ['teacher', '2반'], ['assist', ''], ['praise', '찬양·율동'], ['welcome', '접수'], ['snack', '간식·식사'], ['safety', '안전·응급']],
      budget: [['성경학교', '교재·교구'], ['간식·식사', '간식·식사'], ['성경학교', '선물·상품'], ['성경학교', '보험·안전용품']] },
    { k: 'retreat', label: '수련회', icon: 'flag', hint: '숙소·차량·보험·동의서', days: 3,
      tasks: [[84, '날짜·장소 정하고 예약'], [70, '강사 섭외'], [56, '주제·일정표 짜기'], [49, '예산 청구와 회비 정하기'], [42, '참가 신청 받기 시작'], [28, '차량 예약'], [21, '교사·조장 모임'], [14, '여행자 보험과 보호자 동의서'], [10, '방·조 편성'], [7, '준비물 안내 보내기'], [5, '식단·간식 확인'], [3, '구급약·비상 연락망 챙기기'], [0, '출발 인원 확인']],
      roles: [['lead', '전체 진행'], ['teacher', '1조'], ['teacher', '2조'], ['praise', ''], ['prayer', '저녁 기도회'], ['media', ''], ['snack', '식사·간식'], ['safety', '숙소·차량·응급']],
      budget: [['수련회', '숙소·장소'], ['수련회', '차량'], ['간식·식사', '식사·간식'], ['수련회', '강사비'], ['수련회', '교재·프로그램'], ['수련회', '보험']] },
    { k: 'children', label: '어린이주일', icon: 'gift', hint: '함께 드리는 예배·선물', days: 1,
      tasks: [[42, '예배 순서와 맡을 어린이 정하기'], [28, '찬양·특송 연습 시작'], [21, '선물 고르고 주문'], [14, '가정에 안내문 보내기'], [7, '순서 맡은 어린이 연습'], [3, '선물 포장'], [1, '예배실 꾸미기'], [0, '선물 나누기']],
      roles: [['lead', '예배 진행'], ['praise', '특송 지도'], ['teacher', '어린이 인솔'], ['media', ''], ['welcome', '선물 나누기']],
      budget: [['행사 운영', '어린이 선물'], ['행사 운영', '꾸미기'], ['간식·식사', '간식']] },
    { k: 'graduation', label: '졸업·진급예배', icon: 'layers', hint: '명단·증서·새 반 배정', days: 1,
      tasks: [[35, '졸업·진급 명단 확인'], [28, '예배 순서 정하기'], [21, '졸업장·선물 주문'], [14, '가정에 안내문 보내기'], [14, '새 학년 담임 배정'], [7, '졸업장 이름 확인'], [7, '사진·영상 모으기'], [1, '자리 배치와 순서 연습'], [-7, '새 반 출석부와 연락처 넘기기']],
      roles: [['lead', '예배 진행'], ['prayer', ''], ['teacher', '졸업생 인솔'], ['media', '영상·사진'], ['welcome', '']],
      budget: [['행사 운영', '졸업장·선물'], ['행사 운영', '꽃·꾸미기'], ['간식·식사', '간식']] },
    { k: 'training', label: '교사 교육·오리엔테이션', icon: 'users', hint: '새 교사·자료·안전 교육', days: 1,
      tasks: [[28, '날짜·장소·강사 정하기'], [21, '대상자 명단 확인'], [14, '초대 문자 보내기'], [10, '자료 만들기'], [7, '자료 인쇄'], [3, '참석 확인'], [1, '자리·다과 준비'], [-7, '빠진 분께 자료 전하기']],
      roles: [['lead', '진행'], ['prayer', ''], ['welcome', '등록·자료 나누기'], ['snack', '다과'], ['media', '']],
      budget: [['교사 지원', '교육 자료'], ['교사 지원', '강사비'], ['간식·식사', '다과']] },
    { k: 'closing', label: '결산 모임', icon: 'chart', hint: '결산·평가·새해 예산안', days: 1,
      tasks: [[28, '부서마다 결산 자료 부탁하기'], [21, '영수증 모두 모으기'], [14, '부서 결산 받아 합치기'], [10, '새해 예산안 초안 만들기'], [7, '회의 자료 보내기'], [3, '보고서 인쇄'], [1, '자리·다과 준비'], [-3, '결정된 내용 나누기']],
      roles: [['lead', '회의 진행'], ['prayer', ''], ['welcome', '자료 나누기'], ['snack', '다과']],
      budget: [['행사 운영', '회의 자료'], ['간식·식사', '다과']] },
    { k: 'blank', label: '빈 행사', icon: 'plus', hint: '처음부터 직접 적기', days: 1, tasks: [], roles: [], budget: [] }
  ];
  T.forEach(function (t) { if (t.k !== 'blank' && !t.tasks.some(function (x) { return x[0] === -3; })) t.tasks.push(AFTER[0]); if (['christmas', 'vbs', 'winter', 'retreat', 'children'].indexOf(t.k) >= 0) t.tasks.push(AFTER[1]); });
  function tplOf(k) { return T.filter(function (t) { return t.k === k; })[0] || T[T.length - 1]; }

  /* 틀로 행사 만들기. opt: {tasks, slots, budget} 넣을지 */
  function createEvent(db, k, d, opt) {
    var t = tplOf(k), start = ED.isDate(d.start) ? d.start : ED.todayISO(), late = 0; opt = opt || {};
    var ev = ED.normEvent({ id: ED.uid('ev'), title: d.title || t.label, dept: d.dept || ED.defaultDept(db), start: start, end: ED.isDate(d.end) && d.end >= start ? d.end : start, time: d.time, endTime: d.endTime, place: d.place, leader: d.leader, status: 'planning', tpl: t.k, createdAt: ED.nowIso() });
    if (opt.tasks !== false) ev.tasks = t.tasks.map(function (x) { return { id: ED.uid('t'), text: x[1], lead: x[0], due: ED.dueOf(ev, x[0]), done: false, doneAt: '' }; }).map(function (x) { /* 늦게 만든 행사: 이미 지난 기한은 오늘까지로 */ if (opt.clamp && x.due < ED.todayISO() && ev.end >= ED.todayISO()) { x.due = ED.todayISO(); late++; } return x; }).sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; });
    if (opt.slots !== false) ev.slots = t.roles.map(function (x) { return { id: ED.uid('s'), role: x[0], note: x[1], volId: '', who: '', days: [], state: 'ask', sentAt: '', declined: [] }; });
    ED.touch(ev); db.events.push(ev);
    var bs = [];
    if (opt.budget) { var y = ED.fiscalYearOf(ev.start, db.settings.fyStart); bs = t.budget.map(function (x) { return ED.touch(ED.normBudget({ id: ED.uid('b'), year: y, dept: ev.dept, category: x[0], title: ED.eventTitle(ev) + ' ' + x[1], eventId: ev.id, createdAt: ED.nowIso() })); }); db.budgets = db.budgets.concat(bs); }
    return { ev: ev, budgets: bs, late: late };
  }
  /* 날짜가 정해진 절기 행사는 첫 날짜를 채워 줌 */
  function suggestDate(k) {
    var y = ED.now().getFullYear(), t = ED.todayISO(), f = k === 'christmas' ? function (yy) { return yy + '-12-24'; } : k === 'children' ? function (yy) { var d = new Date(yy, 4, 1); return ED.isoOf(new Date(yy, 4, 1 + (7 - d.getDay()) % 7)); } : null;
    return !f ? '' : f(y) >= t ? f(y) : f(y + 1);
  }
  ED.suggestDate = suggestDate; ED.TEMPLATES = T; ED.tplOf = tplOf; ED.createEvent = createEvent;
})(typeof window !== 'undefined' ? window : globalThis);

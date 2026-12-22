/* =========================================================================
   주보 만들기 1.0 — sample (예시)
   교회·사람·전화번호는 모두 지어낸 것입니다. 날짜는 오늘을 기준으로 만듭니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var WB = root.WB;
  function set(b, title, o, nth) { var l = b.items.filter(function (x) { return x.title === title; })[nth || 0]; if (l) Object.assign(l, o); }
  function build() {
    var sun = WB.nextSundayISO(), prev = WB.addDays(sun, -7), db = WB.emptyDB();
    Object.assign(db.settings, { church: '예시교회', line: '', motto: '서로의 이름을 기억하는 교회', address: '예시시 가상구 보기로 12', phone: '010-0000-0011', pastor: '정다온 목사', leader: '김예시 장로', place: '본당', info: '새로 오신 분은 1층 안내석에서 도와드립니다.', onboarded: true,
      services: [['주일 낮 예배', '주일 오전 11시', '본당'], ['교회학교', '주일 오전 9시 30분', '교육관'], ['수요예배', '수요일 저녁 7시 30분', '본당'], ['금요기도회', '금요일 밤 9시', '본당'], ['새벽기도', '월~금 오전 5시 30분', '소예배실']].map(function (x) { return WB.svcTime({ name: x[0], time: x[1], place: x[2] }); }) });
    function duties(rows) { return rows.map(function (r) { return { role: r[0], now: r[1], next: r[2] }; }); }
    var a = WB.fromTemplate(db, 'sunday', prev);
    a.id = 'bl_s_prev'; a.no = '51'; a.sermonTitle = '길을 내는 사람'; a.sermonText = '이사야 40:1-11';
    set(a, '경배 찬송', { num: '8' }); set(a, '교독문', { num: '92' }); set(a, '찬송', { num: '104' }); set(a, '결단 찬송', { num: '180' }); set(a, '성가대 찬양', { ref: '기다림의 노래' });
    a.duties = duties([['인도', '김예시 장로', '이보기 장로'], ['대표기도', '박샘플 권사', '최가상 집사'], ['봉헌기도', '한모형 집사', '윤견본 집사'], ['안내', '1조', '2조'], ['차량', '오표본 집사', '장본보기 집사']]);
    a.ads = [{ text: '예배 뒤 1층 식당에서 점심을 함께 나눕니다. 처음 오신 분도 꼭 함께해 주세요.', repeat: true }, { text: '성경공부 새 반이 시작됩니다. 신청은 교육관 게시판에 적어 주세요.', until: prev }];
    a.prayers = [{ text: '아픈 가운데 있는 교우들의 회복을 위해' }, { text: '새로 등록한 가정이 잘 자리 잡도록' }];
    a = WB.bulletin(a); a.sample = true;
    var b = WB.copyForNext(a, sun);
    b.id = 'bl_s_this'; b.sermonTitle = '문을 여는 기쁨'; b.sermonText = '누가복음 1:39-55';
    set(b, '예배로 부름', { text: WB.Library.text('call'), textOn: true, say: '모두 자리에서 일어나 예배를 시작하겠습니다.', lines: [{ who: 'leader', text: '지난 한 주 우리와 함께하신 하나님께 감사합시다.' }, { who: 'people', text: '우리의 마음을 모아 감사드립니다.' }, { who: 'all', text: '기쁨으로 예배합시다.' }] });
    set(b, '경배 찬송', { num: '21' }); set(b, '교독문', { num: '95' }); set(b, '성가대 찬양', { ref: '작은 빛의 노래' });
    b.duties.forEach(function (d, i) { d.next = ['김예시 장로', '송예문 권사', '한모형 집사', '3조', ''][i] || ''; });
    b.ads.push(WB.ad({ text: '다음 주일 예배 뒤 부서별 새해 계획 모임이 있습니다. 부서장은 계획서를 준비해 주세요.', until: WB.addDays(sun, 7) }));
    b.ads.push(WB.ad({ text: '겨울철 미끄럼 사고를 막기 위해 주차장 쪽 계단 대신 정문을 이용해 주세요.' }));
    b = WB.bulletin(b); b.sample = true;
    db.bulletins = [a, b];
    return db;
  }
  WB.Sample = { build: build };
})(typeof window !== 'undefined' ? window : globalThis);

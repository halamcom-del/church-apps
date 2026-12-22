/* =========================================================================
   절기 설교 플래너 1.2 — sample (익명 예시)
   설교자·교회는 가상입니다. 날짜는 오늘을 기준으로 만들고,
   제목은 그날의 성서정과·특별한 날에 맞춰 붙입니다(직접 지은 제목).
   1.1: 지난 주일·이번·다음 주일 예배 순서(가상의 이름, 찬송은 번호만).
   ========================================================================= */
(function (root) {
  'use strict';
  var LP = root.LP;

  var BY_KEY = {
    'advent-1': ['깨어 기다리는 사람', '오실 주님을 맞을 준비'], 'advent-2': ['광야에 길을 내라', '위로하라, 내 백성을'],
    'advent-3': ['기쁨으로 기다림', '오실 이가 당신입니까'], 'advent-4': ['그 이름 임마누엘', '말씀대로 내게 이루어지이다'],
    'christmas': ['오늘 너희에게 나셨으니', '구유에 누인 표적'], 'christmas-1': ['성전에서 만난 아기', '자라 가는 아이'],
    'epiphany': ['별을 따라온 사람들', '먼 곳에서 온 경배'], 'epiphany-1': ['하늘이 열리던 날', '물에서 올라오신 주님'],
    'epiphany-2': ['와서 보라', '부르심 앞의 대답'], 'epiphany-3': ['그물을 버려두고', '빛이 비치는 땅'],
    'epiphany-4': ['복이 있는 사람', '권위 있는 새 가르침'], 'epiphany-5': ['소금과 빛', '깊은 데로 가서'],
    'transfiguration': ['산 위에서 본 영광', '그의 말을 들으라'], 'ash-wednesday': ['티끌에서 시작하는 길', '마음을 찢으라'],
    'lent-1': ['광야의 사십 일', '시험 앞에서'], 'lent-2': ['떠나라는 부르심', '자기 십자가를 지고'],
    'lent-3': ['목마른 자의 우물', '성전을 깨끗하게'], 'lent-4': ['보지 못하던 사람', '돌아온 아들'],
    'lent-5': ['마른 뼈가 살아나리라', '한 알의 밀'], 'palm-sunday': ['나귀를 타신 왕', '호산나에서 십자가까지'],
    'maundy-thursday': ['발을 씻기신 밤', '서로 사랑하라'], 'good-friday': ['다 이루었다', '십자가 아래에서'],
    'easter': ['빈 무덤의 아침', '살아나셨다'], 'easter-2': ['닫힌 문 안으로', '보지 않고 믿는 사람'],
    'easter-3': ['엠마오로 가는 길', '떡을 떼실 때'], 'easter-4': ['선한 목자', '내 양은 내 음성을 듣는다'],
    'easter-5': ['길이요 진리요 생명', '포도나무와 가지'], 'easter-6': ['보혜사를 보내리라', '친구라 부르시는 주님'],
    'easter-7': ['하나 되게 하소서', '기도하는 공동체'], 'ascension': ['올라가신 주님', '하늘을 쳐다보는 사람들'],
    'pentecost': ['바람과 불의 날', '각 사람에게 주시는 성령'], 'trinity': ['거룩, 거룩, 거룩', '하나님의 깊은 사귐'],
    'christ-king': ['왕이신 그리스도', '지극히 작은 자 하나에게']
  };
  var BY_SPECIAL = {
    newyear: '새해, 다시 말씀 앞에', march1: '자유를 주신 하나님', children: '어린아이를 품으신 예수', parents: '네 부모를 공경하라',
    firstfruits: '첫 열매를 드리는 기쁨', liberation: '종 되었던 집에서', reformation: '오직 말씀, 오직 은혜', thanksgiving: '범사에 감사하라',
    bible: '내 발에 등, 내 길에 빛', christmaseve: '고요한 밤, 오신 빛', yearend: '여기까지 도우신 하나님'
  };
  var SP_TEXT = {
    newyear: '여호수아 1:1-9', march1: '갈라디아서 5:1, 13-14', children: '마가복음 10:13-16', parents: '에베소서 6:1-4', firstfruits: '출애굽기 23:16',
    liberation: '출애굽기 20:1-3', reformation: '로마서 1:16-17', thanksgiving: '데살로니가전서 5:16-18', bible: '시편 119:105-112', christmaseve: '누가복음 2:1-14', yearend: '사무엘상 7:12'
  };
  var PSALMS = [['시편 1편', '시냇가에 심은 나무'], ['시편 23편', '부족함이 없는 사람'], ['시편 46편', '피난처 되시는 하나님'], ['시편 90편', '우리의 날을 계수하는 지혜'],
    ['시편 121편', '눈을 들어 산을 보니'], ['시편 139편', '나를 아시는 주님'], ['시편 103편', '내 영혼아 여호와를 송축하라'], ['시편 42편', '목마른 사슴처럼']];

  /* 예배 순서 예시: [사회, 대표기도, 봉헌기도, 찬송 번호 셋, 교독문 번호]. 지난 주일과 다음 주일에 같은 찬송(305장)을 넣어 겹침 알림을 보여 줌 */
  var ORDERS = [
    ['김예시 장로', '이보기 권사', '박샘플 집사', ['8', '305', '288'], '12'],
    ['최가상 장로', '오모범 장로', '윤예문 권사', ['64', '393', '94'], '15'],
    ['김예시 장로', '서보기 집사', '강샘플 권사', ['21', '305', '425'], '20']
  ];
  function withOrder(p, o) {
    p.leader = o[0];
    var h = 0;
    p.order = LP.fromTemplate('sunday', p).map(function (x) {
      if (x.kind === 'hymn') x.num = o[3][h++] || '';
      if (x.kind === 'responsive') x.num = o[4];
      if (x.kind === 'call') x.person = o[0];
      if (x.kind === 'prayer') x.person = o[1];
      if (x.kind === 'offering') x.person = o[2];
      if (x.kind === 'choir') x.person = '시온 찬양대';
      if (x.kind === 'benediction') x.person = p.preacher;
      return x;
    });
  }
  function build() {
    var t = LP.todayISO(), who = '정다온', mode = 'creation';
    var db = LP.emptyDB();
    db.settings.preacher = who; db.settings.church = '예시교회'; db.settings.onboarded = true; db.settings.types = ['청년부 예배'];
    var sSeason = LP.series({ id: 'se_s_season', name: '교회력과 함께 걷는 말씀', color: '#34508F', note: '절기마다 성서정과 복음서를 따라 갑니다.' });
    var sPs = LP.series({ id: 'se_s_psalms', name: '시편과 함께 걷는 길', color: '#2E7D4F', note: '수요예배·병원 예배에서 함께 읽는 시편.' });
    db.series.push(sSeason, sPs);
    var n = 0;
    function status(date, p) {
      var d = LP.daysBetween(t, date);
      if (d < 0) LP.setStatus(p, 'done');
      else if (d <= 1) { LP.setStatus(p, 'done'); p.checks.music = true; p.checks.bulletin = true; }
      else if (d <= 7) { LP.setStatus(p, 'draft'); p.checks.music = true; }
      else if (d <= 21 && p.title) LP.setStatus(p, 'study');
      else p.status = 'idea';
      if (d < 0) { p.checks.music = true; p.checks.bulletin = true; }
    }
    function add(date, type, title, scripture, seriesId, extra) {
      var p = LP.plan(Object.assign({ id: 'pl_s_' + (++n), date: date, worshipType: type, title: title, scripture: scripture, preacher: who, seriesId: seriesId || '' }, extra || {}));
      status(date, p); db.plans.push(p); return p;
    }
    var sun = LP.nextSundayISO(t);
    /* 지난 두 주 + 앞으로 열두 주의 주일예배 */
    for (var i = -2; i < 12; i++) {
      var d = LP.addDays(sun, i * 7), inf = LP.dayInfo(d, mode);
      var sp = inf.specials.filter(function (x) { return BY_SPECIAL[x.key]; })[0];
      var title = sp ? BY_SPECIAL[sp.key] : inf.rcl && BY_KEY[inf.rclKey] ? BY_KEY[inf.rclKey][i & 1] : '';
      var scr = sp && SP_TEXT[sp.key] && !inf.rcl ? SP_TEXT[sp.key] : inf.rcl ? inf.rcl.gospel : '';
      if (!title) { var ps = PSALMS[(i + 8) % PSALMS.length]; title = ps[1]; scr = ps[0]; }
      if (i >= 9) { title = ''; } /* 먼 주일은 아직 비어 있음 */
      if (i === 10) continue;
      var extra = i === 0 ? { bigIdea: '하나님은 약속하신 그대로, 우리와 함께 계시려고 가장 낮은 자리로 오신다.', notes: '본문 흐름: 약속 → 순종 → 찬양. 원어 메모는 설교 워크벤치에서.', music: '대림·성탄 찬송 2곡, 봉헌 특송' } : null;
      var sp0 = add(d, '주일예배', title, title ? scr : '', inf.rcl ? sSeason.id : '', extra);
      if (ORDERS[i + 1]) withOrder(sp0, ORDERS[i + 1]);
    }
    /* 앞으로 90일 안의 평일 큰 날 */
    LP.Lectionary && root.Liturgy.upcomingSpecials(LP.parseISO(t), 90).forEach(function (x) {
      var iso = LP.isoOf(x.date);
      if (x.date.getDay() === 0) return;
      if (x.key === 'christmaseve' || x.key === 'yearend' || x.key === 'goodfriday' || x.key === 'ash') {
        var inf = LP.dayInfo(iso, mode);
        add(iso, '특별 예배', BY_SPECIAL[x.key] || (inf.rcl && BY_KEY[inf.rclKey] ? BY_KEY[inf.rclKey][0] : x.name), inf.rcl ? inf.rcl.gospel : SP_TEXT[x.key] || '', sSeason.id);
      }
      if (x.key === 'christmas' && x.date.getDay() !== 0) add(iso, '특별 예배', BY_KEY.christmas[0], '누가복음 2:1-14', sSeason.id);
    });
    /* 수요예배 시편 네 번 */
    var wed = LP.addDays(sun, 3);
    for (var w = 0; w < 4; w++) add(LP.addDays(wed, w * 7), '수요예배', PSALMS[w][1], PSALMS[w][0], sPs.id);
    /* 병원·요양원 예배 (둘째 주 목요일 무렵) */
    add(LP.addDays(sun, 11), '병원·요양원 예배', '골짜기를 지날 때', '시편 23편', sPs.id, { music: '귀에 익은 찬송 위주로 2곡' });
    add(LP.addDays(sun, 39), '병원·요양원 예배', '나를 붙드시는 오른손', '시편 139:7-12', sPs.id);
    /* 청년부 예배 (직접 더한 예배 이름 예시) */
    add(LP.addDays(sun, 13), '청년부 예배', '', '', '');
    db.plans.sort(LP.byDate);
    return db;
  }

  LP.Sample = { build: build };
})(typeof window !== 'undefined' ? window : globalThis);

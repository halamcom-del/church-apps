/* =========================================================================
   설교 워크벤치 2.3 — sample (익명 예시)
   설교자·교회는 가상 인물입니다. 본문은 공개된 개역한글(1961) 또는 직접 옮긴 사역만 씁니다.
   날짜는 오늘을 기준으로 만듭니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var SB = root.SB;

  function build() {
    var t = SB.todayISO(), sun = SB.nextSundayISO(SB.addDays(t, 1));
    var who = '정다온';
    var series = '창세기 강해 · 믿음의 여정';
    var list = [
      {
        id: 'p_s_moriah', title: '모리아로 가는 길 — 여호와 이레', scripture: '창세기 22:1-14', date: sun,
        worshipTypes: ['주일예배'], preacher: who, series: series, tags: ['아케다', '여호와이레', '시험'], targetMinutes: 25, status: 'draft',
        bigIdea: '하나님은 가장 소중한 것을 내려놓는 자리에서, 먼저 준비해 두신 것을 보게 하신다.',
        passage: {
          translation: '사역(직접 옮김)',
          text: '1 이 일들 뒤에 하나님이 아브라함을 시험하셨다. 그를 부르시니 그가 "제가 여기 있습니다" 하고 대답하였다.\n' +
            '2 하나님이 말씀하셨다. "네 아들, 네가 사랑하는 외아들 이삭을 데리고 모리아 땅으로 가거라. 내가 일러 줄 산에서 그를 번제로 바쳐라."\n' +
            '3 아브라함이 아침 일찍 일어나 나귀에 안장을 얹고, 종 둘과 아들 이삭을 데리고, 번제에 쓸 나무를 쪼개어 하나님이 일러 주신 곳으로 길을 떠났다.\n' +
            '4 사흘째 되는 날, 아브라함이 눈을 들어 멀리 그곳을 바라보았다.\n' +
            '5 아브라함이 종들에게 말하였다. "너희는 나귀와 함께 여기 머물러라. 나와 아이는 저기 가서 예배하고 너희에게 돌아오겠다."\n' +
            '6 아브라함은 번제 나무를 아들 이삭에게 지우고, 자기는 불과 칼을 손에 들었다. 두 사람이 함께 걸어갔다.\n' +
            '7 이삭이 아버지를 불렀다. "아버지." "그래, 내 아들아." "불과 나무는 여기 있는데, 번제로 드릴 어린 양은 어디 있습니까?"\n' +
            '8 아브라함이 대답하였다. "내 아들아, 번제로 드릴 어린 양은 하나님이 친히 준비하실 것이다." 두 사람이 함께 걸어갔다.\n' +
            '9 하나님이 일러 주신 곳에 이르자 아브라함이 제단을 쌓고 나무를 벌여 놓은 뒤, 아들 이삭을 묶어 제단 나무 위에 눕혔다.\n' +
            '10 아브라함이 손을 내밀어 칼을 잡고 아들을 잡으려 하였다.\n' +
            '11 그때 여호와의 사자가 하늘에서 그를 불렀다. "아브라함아, 아브라함아." 그가 "제가 여기 있습니다" 하고 대답하였다.\n' +
            '12 "그 아이에게 손을 대지 마라. 아무 일도 하지 마라. 네가 네 외아들까지 아끼지 않았으니, 이제 나는 네가 하나님을 경외하는 줄 안다."\n' +
            '13 아브라함이 눈을 들어 보니, 뒤쪽 덤불에 숫양 한 마리가 뿔이 걸려 있었다. 아브라함이 가서 그 숫양을 잡아 아들 대신 번제로 드렸다.\n' +
            '14 아브라함이 그곳 이름을 "여호와 이레"라 하였다. 그래서 오늘까지 "여호와의 산에서 준비될 것이다" 하는 말이 있다.',
          structure: 'A  부르심 — "제가 여기 있습니다" (1-2절)\n  B  사흘 길과 "함께 걸어갔다" (3-6절)\n    C  이삭의 물음과 "하나님이 준비하실 것이다" (7-8절)\n  B\' 제단과 결박 (9-10절)\nA\' 다시 부르심 — "제가 여기 있습니다" (11-14절)',
          questions: [
            { q: '"시험하셨다"(니사)는 무엇을 드러내기 위한 시험인가? 12절의 "이제 안다"와 어떻게 이어지는가?', answer: '아브라함의 경외를 드러내는 시험. 하나님이 몰라서가 아니라 아브라함이 그 자리에 서는 것이 목적.', done: true },
            { q: '"함께 걸어갔다"가 6절과 8절에 두 번 나오는 이유는?', answer: '', done: false },
            { q: '"보다"(라아)와 "준비하다"(이레)가 같은 말이라는 점은 설교에서 어떻게 살릴까?', answer: '', done: false }
          ]
        },
        words: [
          { original: 'הִנֵּנִי', translit: 'hinneni', strong: 'H2009', grammar: '감탄사 + 1인칭 접미', meaning: '보소서, 제가 여기 있습니다', note: '1, 7, 11절에 세 번. 하나님 앞에서도, 아들 앞에서도 같은 대답.', verse: '1' },
          { original: 'רָאָה', translit: "ra'ah", strong: 'H7200', grammar: '동사 칼 미완료 (이르에)', meaning: '보다, 돌보아 마련하다', note: '8절 "하나님이 친히 준비하실 것이다"는 직역하면 "하나님이 스스로 보실 것이다".', verse: '8' },
          { original: 'עָקַד', translit: 'aqad', strong: 'H6123', grammar: '동사 칼 와익톨', meaning: '묶다, 결박하다', note: '구약에 단 한 번. 유대 전통이 이 본문을 "아케다(결박)"라 부르는 까닭.', verse: '9' }
        ],
        haggadah: [
          { type: '미드라시', source: '창세기 랍바 56장', content: '이삭이 아버지에게 "제가 떨지 않도록 단단히 묶어 주세요"라고 말했다고 전한다.', insight: '본문은 이삭의 마음을 말하지 않는다. 전승은 그 빈자리를 이삭의 자발성으로 채운다. 설교에서는 "함께 걸어갔다"의 침묵을 존중하자.' },
          { type: '교부·초기교회', source: '이레네우스·테르툴리아누스 등', content: '나무를 지고 산을 오르는 이삭을 십자가를 지신 그리스도의 예표로 읽었다.', insight: '예표론은 결론부에서 짧게. 본문의 일차 의미(아브라함의 경외)를 먼저 세운다.' }
        ],
        crossRefs: [
          { ref: '히브리서 11:17-19', note: '아브라함은 하나님이 죽은 자 가운데서도 살리실 수 있다고 생각했다.' },
          { ref: '로마서 8:32', note: '자기 아들을 아끼지 아니하시고 — 창 22:12의 "아끼지 않았다"와 같은 울림.' },
          { ref: '요한복음 1:29', note: '하나님의 어린 양 — 8절의 물음에 대한 신약의 대답.' }
        ],
        sermon: {
          intro: '살다 보면 "왜 하필 이것입니까?" 하고 묻게 되는 날이 있습니다. 오늘 본문의 아브라함도 그런 아침을 맞았습니다. 그런데 성경은 그의 마음을 길게 설명하지 않습니다. 그저 "아침 일찍 일어나" 길을 떠났다고만 말합니다. 오늘 우리는 그 사흘 길을 아브라함과 함께 걸어 보려고 합니다.',
          points: [
            { title: '부르심 앞에서 — "제가 여기 있습니다"', text: '하나님이 부르실 때 아브라함은 "제가 여기 있습니다"라고 대답합니다. 이 대답은 본문에서 세 번 나옵니다. 하나님 앞에서, 아들 앞에서, 그리고 다시 하나님 앞에서. 믿음은 모든 것을 이해한 다음에 하는 대답이 아니라, 부르시는 분 앞에 내가 서 있다는 고백입니다.', note: '1·7·11절 손으로 짚으며' },
            { title: '함께 걸어간 길 — 침묵 속의 동행', text: '"두 사람이 함께 걸어갔다." 이 말이 두 번 나옵니다. 이삭의 질문 앞과 뒤입니다. 아버지는 모든 답을 주지 못했지만 아들 곁을 떠나지 않았습니다. 우리 인생에도 답보다 동행이 먼저 필요한 길이 있습니다.', note: '' },
            { title: '산에서 보게 되는 것 — 여호와 이레', text: '"하나님이 친히 준비하실 것이다"는 직역하면 "하나님이 스스로 보실 것이다"입니다. 아브라함이 눈을 들었을 때 숫양은 이미 그곳에 있었습니다. 하나님의 준비는 우리가 내려놓는 자리에서 비로소 눈에 들어옵니다.', note: '라아 = 보다/준비하다' }
          ],
          illustrations: '이번 주에 내려놓기 어려운 것 한 가지를 적어 보십시오. 그리고 그 옆에 "여호와 이레"라고 적어 두십시오. 아직 숫양이 보이지 않아도, 하나님은 이미 보고 계십니다.',
          conclusion: '모리아 산은 훗날 예루살렘 성전이 선 자리로 기억됩니다. 그리고 그 근처 언덕에서 하나님은 당신의 아들을 아끼지 않으셨습니다. 아브라함이 받은 질문, "어린 양은 어디 있습니까?"에 대한 하나님의 대답이 바로 그분입니다.'
        },
        share: { questions: '1. 요즘 "제가 여기 있습니다"라고 대답하기 어려운 부르심이 있나요?\n2. 답을 몰라도 누군가와 "함께 걸어갔던" 경험을 나눠 봅시다.\n3. 지난 일을 돌아볼 때 "하나님이 미리 준비해 두셨구나" 하고 깨달은 적이 있나요?', memo: '' }
      },
      {
        id: 'p_s_bethel', title: '돌베개의 밤, 벧엘', scripture: '창세기 28:10-22', date: SB.addDays(sun, 14),
        worshipTypes: ['주일예배'], preacher: who, series: series, tags: ['야곱', '벧엘'], targetMinutes: 25, status: 'idea',
        bigIdea: '', passage: { translation: '', text: '', structure: '', questions: [] }, sermon: { points: [{}, {}, {}] }
      },
      {
        id: 'p_s_shepherds', title: '들판의 목자들에게 먼저', scripture: '누가복음 2:8-14', date: SB.addDays(sun, 4),
        worshipTypes: ['특별 예배'], preacher: who, series: '', tags: ['성탄', '목자'], targetMinutes: 15, status: 'study',
        bigIdea: '가장 먼저 기쁜 소식을 들은 사람은 밤에 일하던 사람들이었다.',
        passage: { translation: '', text: '', structure: '8-9 밤의 들판, 주의 영광\n10-12 두려워 말라 — 표적: 구유\n13-14 하늘 군대의 찬송', questions: [{ q: '왜 하필 목자들인가? 당시 목자의 사회적 자리는?' }, { q: '"표적"이 화려한 것이 아니라 구유와 강보인 이유' }] },
        words: [
          { original: 'εὐαγγελίζομαι', translit: 'euangelizomai', strong: 'G2097', grammar: '동사 중간태 직설법 현재 1인칭 단수', meaning: '좋은 소식을 전하다', note: '10절. 로마 황제의 "복음"(즉위 소식)과 대비.', verse: '10' },
          { original: 'εἰρήνη', translit: 'eirēnē', strong: 'G1515', grammar: '명사 여성 주격 단수', meaning: '평화', note: '14절. "로마의 평화"와 다른 평화.', verse: '14' }
        ],
        crossRefs: [{ ref: '미가 5:2', note: '베들레헴' }, { ref: '에스겔 34:11-16', note: '내가 친히 내 양의 목자가 되리라' }],
        sermon: { points: [{ title: '밤에 일하던 사람들' }, { title: '구유라는 표적' }, { title: '땅에는 평화' }] }
      },
      {
        id: 'p_s_ps23', title: '부족함이 없는 사람', scripture: '시편 23:1-6', date: SB.addDays(t, -16),
        worshipTypes: ['수요예배'], preacher: who, series: '시편 묵상', tags: ['목자', '위로'], targetMinutes: 20, status: 'preached',
        bigIdea: '부족함이 없다는 고백은 가진 것이 아니라 함께 계신 분에게서 나온다.',
        passage: {
          translation: '개역한글',
          text: '1 여호와는 나의 목자시니 내가 부족함이 없으리로다\n2 그가 나를 푸른 초장에 누이시며 쉴만한 물가으로 인도하시는도다\n3 내 영혼을 소생시키시고 자기 이름을 위하여 의의 길로 인도하시는도다\n4 내가 사망의 음침한 골짜기로 다닐찌라도 해를 두려워하지 않을 것은 주께서 나와 함께 하심이라 주의 지팡이와 막대기가 나를 안위하시나이다\n5 주께서 내 원수의 목전에서 내게 상을 베푸시고 기름으로 내 머리에 바르셨으니 내 잔이 넘치나이다\n6 나의 평생에 선하심과 인자하심이 정녕 나를 따르리니 내가 여호와의 집에 영원히 거하리로다',
          structure: '1-3 목자이신 하나님 (3인칭 "그가")\n4 골짜기에서 — 2인칭 "주께서"로 바뀜\n5-6 잔치를 베푸시는 주인',
          questions: [{ q: '4절에서 "그가"가 "주께서"로 바뀌는 이유', answer: '가장 어두운 자리에서 하나님에 대한 이야기가 하나님께 드리는 이야기로 바뀐다.', done: true }]
        },
        words: [
          { original: 'רֹעֶה', translit: "ro'eh", strong: 'H7462', grammar: '분사 칼 남성 단수 + 1인칭 접미', meaning: '나의 목자', note: '', verse: '1' },
          { original: 'צַלְמָוֶת', translit: 'tsalmavet', strong: 'H6757', grammar: '명사', meaning: '짙은 어둠, 죽음의 그늘', note: '"사망의 음침한"으로 옮긴 한 낱말.', verse: '4' }
        ],
        sermon: {
          intro: '"부족함이 없으리로다." 이 말씀을 읽을 때 마음 한편에서 "정말 그런가?" 하는 물음이 올라옵니다.',
          points: [
            { title: '목자가 누구인가', text: '시인은 자기 형편보다 먼저 목자를 말합니다.' },
            { title: '골짜기에서 바뀌는 말투', text: '4절에서 "그가"는 "주께서"가 됩니다. 가장 어두운 곳에서 우리는 하나님에 대해 말하던 사람에서 하나님께 말하는 사람이 됩니다.' },
            { title: '따라오는 인자하심', text: '"따르리니"는 뒤쫓아 온다는 뜻입니다. 선하심과 인자하심이 우리 뒤를 쫓아옵니다.' }
          ],
          illustrations: '', conclusion: '오늘 밤 골짜기를 걷는 분이 계시다면, 그 자리에서 "주께서 나와 함께 하심이라" 한 줄만 붙드십시오.'
        },
        share: { questions: '1. 요즘 내가 지나고 있는 "골짜기"는?\n2. 하나님께 "주께서"라고 직접 말해 본 기도를 나눠 봅시다.', memo: '' },
        after: { reflection: '4절 말투 변화에서 반응이 컸다. 결론을 더 짧게 해도 좋았겠다.' },
        deliveries: [
          { id: 'dv_s_ps23_1', date: SB.addDays(t, -16), place: '예시교회 본당', worshipType: '수요예배', minutes: 21, note: '' },
          { id: 'dv_s_ps23_2', date: SB.addDays(t, -9), place: '○○요양원', worshipType: '병원·요양원 예배', minutes: 20, note: '어르신들과 1절을 함께 외움. 큰 글씨 본문을 미리 나눠 드리면 좋겠다.' }
        ]
      },
      {
        id: 'p_s_prodigal', title: '아직 거리가 먼데', scripture: '누가복음 15:11-24', date: SB.addDays(sun, -56),
        worshipTypes: ['주일예배'], preacher: who, series: '', tags: ['은혜', '회복'], targetMinutes: 25, status: 'preached',
        bigIdea: '아버지는 아들이 다 돌아오기 전에 먼저 달려 나오셨다.',
        passage: { translation: '', text: '', structure: '11-16 떠남\n17-19 돌이킴\n20-24 달려 나온 아버지', questions: [] },
        words: [{ original: 'σπλαγχνίζομαι', translit: 'splanchnizomai', strong: 'G4697', grammar: '동사 수동태 디포넌트', meaning: '불쌍히 여기다(창자가 끊어지듯)', note: '20절', verse: '20' }],
        sermon: { intro: '', points: [{ title: '떠나는 아들' }, { title: '스스로 돌이킴' }, { title: '아직 거리가 먼데' }],
          illustrations: '이번 주에 내려놓기 어려운 것 한 가지를 종이에 적어 보십시오. 그리고 그 옆에 "아버지가 달려오신다"라고 적어 두십시오. 아직 길이 멀어 보여도, 아버지는 이미 보고 계십니다.', conclusion: '' },
        after: { minutes: 27, place: '', reflection: '' } /* 2.2 형식 그대로 — 전한 기록으로 옮겨지는지 보여 줌 */
      },
      {
        id: 'p_s_pray', title: '쉬지 말고', scripture: '데살로니가전서 5:16-18', date: SB.addDays(t, -6),
        worshipTypes: ['금요기도회'], preacher: who, series: '', tags: ['기도', '감사'], targetMinutes: 15, status: 'preached',
        bigIdea: '기도는 시간을 따로 떼는 일이기 전에, 하루 내내 하나님 쪽으로 몸을 돌리는 일이다.',
        passage: { translation: '', text: '', structure: '16 항상 기뻐하라\n17 쉬지 말고 기도하라\n18 범사에 감사하라', questions: [] },
        sermon: { intro: '기도가 어렵다고 느끼실 때가 있습니다.', points: [{ title: '항상', text: '' }, { title: '쉬지 말고', text: '' }, { title: '범사에', text: '' }], illustrations: '', conclusion: '' }
      }
    ];
    function at(n) { return SB.addDays(t, n) + 'T09:00:00.000Z'; }
    var seeds = [
      { id: 'sd_s_raah', kind: 'thought', text: '"보다"와 "준비하다"가 한 낱말(라아) — 하나님은 미리 보시는 분', ref: '창 22:8', tags: ['여호와이레'], createdAt: at(-5) },
      { id: 'sd_s_lamp', kind: 'illus', text: '정전된 밤, 손전등 하나로 온 식구가 한 방에 모였던 기억. 빛이 작을수록 서로 가까이 앉는다.', ref: '', tags: ['성탄', '빛'], createdAt: at(-3) },
      { id: 'sd_s_stone', kind: 'question', text: '야곱은 왜 하필 돌을 베개로 삼았을까? 광야의 밤과 집을 떠난 마음', ref: '창 28:11', tags: ['야곱'], createdAt: at(-30) },
      { id: 'sd_s_ruth', kind: 'passage', text: '룻 1:16 — "어머니의 하나님이 나의 하나님이 되시리니" 떠나지 않는 사랑', ref: '', tags: ['가족', '충성'], createdAt: at(-40) },
      { id: 'sd_s_notebook', kind: 'illus', text: '감사 공책을 십 년째 쓰는 어느 집사님 — 하루 세 줄, 아픈 날에도 한 줄은 적는다.', ref: '', tags: ['감사', '기도'], createdAt: at(-21), usedIn: [] }
    ];
    var db = SB.normalize({ settings: { preacher: who, church: '예시교회', onboarded: true, targetMinutes: 25 }, projects: list,
      seeds: seeds.map(function (x) { return SB.makeSeed(x); }) });
    db.settings.lastProjectId = 'p_s_moriah';
    return db;
  }

  SB.Sample = { build: build };
})(typeof window !== 'undefined' ? window : globalThis);

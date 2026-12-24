/* 목장 교안 1.0 — 예시 (모두 가상. 실제 교회·사람과 무관) */
(function (root) {
  'use strict';
  var MG = root.MG;
  function sunday(n) { var t = MG.todayISO(), d = MG.parseISO(t).getDay(); return MG.addDays(t, (7 - d) % 7 + n * 7); }
  function build() {
    var db = MG.emptyDB(), s = db.settings; s.me = '김예시 목사'; s.church = '예시교회'; s.cell = '믿음목장'; s.onboarded = true;
    var g = MG.guide({ id: 'g_s1', sample: true, title: '어둠이 이기지 못한 빛', date: sunday(0), preacher: '김예시 목사', occasion: '성탄절', ref: '요한복음 1:1-14', ref2: '이사야 9:2', memory: '빛이 어둠 속에 비치니, 어둠이 그 빛을 이기지 못했다. (요한복음 1:5, 풀어 옮김)', core: '예수님은 어두운 자리로 직접 찾아오신 빛입니다.',
      summary: '요한은 예수님의 탄생을 마구간이 아니라 태초에서 시작합니다. 세상을 지으신 말씀이 사람이 되어 우리 곁에 오셨습니다.\n빛은 멀리서 어둠을 꾸짖지 않고 어둠 속으로 들어왔습니다. 어둠은 그 빛을 끄지 못했습니다.', words: [{ term: '성육신', mean: '하나님이 사람이 되어 우리 가운데 오신 일', ref: '요 1:14' }, { term: '말씀', mean: '요한복음 첫머리에서 예수님을 부르는 이름', ref: '요 1:1' }], target: 60,
      steps: [
        { k: 'open', qs: [{ id: 's1a', text: '성탄절 하면 가장 먼저 떠오르는 장면은 무엇인가요?', tag: '나눔', tip: '목자가 먼저 어릴 때 이야기를 짧게 꺼내 주세요.' }, { id: 's1b', text: '갑자기 불이 나갔을 때, 무엇이 가장 먼저 생각났나요?', tag: '나눔', more: ['그때 누구와 함께 있었나요?'] }] },
        { k: 'word', qs: [{ id: 's1c', text: '본문을 돌아가며 한 절씩 읽고, 눈에 머문 낱말을 하나씩 말해 주세요.', tag: '관찰', tip: '읽기 어려워하는 분은 넘어가도 괜찮다고 먼저 말해 주세요.' }, { id: 's1d', text: '빛이 왔을 때 사람들은 저마다 어떻게 맞이했나요?', tag: '관찰', expect: '알아보지 못한 사람(10절), 맞아들이지 않은 사람(11절), 영접한 사람(12절)' }, { id: 's1e', text: '하나님이 말씀으로만 하지 않고 사람이 되어 오신 까닭은 무엇일까요?', tag: '해석', care: '교리 설명이 길어지지 않게 해 주세요. 느낀 대로 말해도 좋습니다.' }] },
        { k: 'life', qs: [{ id: 's1f', text: '요즘 내 삶에서 빛이 필요한 곳은 어디인가요?', tag: '나눔', tip: '1분쯤 생각할 시간을 주세요. 무거운 이야기가 나오면 고치려 하지 말고 들어 주세요.', more: ['그 자리에 예수님이 함께 계신다면 무슨 말씀을 하실까요?'] }, { id: 's1g', text: '누군가 내 어두운 자리로 들어와 준 일이 언제 있었나요?', tag: '나눔' }, { id: 's1h', text: '이번 성탄에 혼자 지낼 것 같은 이웃을 떠올려 보세요. 무엇을 함께할 수 있을까요?', tag: '적용' }] },
        { k: 'pray', qs: [{ id: 's1i', text: '오늘 나눈 이야기 가운데 함께 기도하고 싶은 것은 무엇인가요?', tag: '나눔' }] }
      ],
      open: '빛으로 오신 예수님, 한 해의 끝에 저희를 한자리에 모아 주셔서 고맙습니다. 서로의 이야기를 귀하게 듣게 해 주세요. 예수님 이름으로 기도합니다. 아멘.', close: '예수님, 저희가 돌아가는 자리마다 함께 가 주세요. 어두운 곳에 작은 빛을 들고 들어가게 해 주세요. 예수님 이름으로 기도합니다. 아멘.',
      acts: ['혼자 지내는 이웃 한 분에게 안부 전하기', '요한복음 1장을 천천히 한 번 더 읽기'], prays: ['성탄에 외로운 이웃들을 위해', '몸과 마음이 아픈 분들의 회복을 위해', '새해를 준비하는 우리 목장을 위해'] });
    var p = MG.guide({ id: 'g_s2', sample: true, title: '기다림에도 이름이 있다', date: sunday(-1), preacher: '김예시 목사', occasion: '대림절', ref: '누가복음 2:25-35', core: '시므온의 기다림은 가만히 있는 것이 아니라 하나님을 바라보는 일이었습니다.', summary: '시므온은 오래 기다렸지만 지치지 않았습니다. 그는 위로를 기다렸고, 마침내 아기 예수님을 품에 안았습니다.', target: 60,
      steps: [{ k: 'open', qs: [{ id: 's2a', text: '무언가를 손꼽아 기다렸던 때는 언제였나요?', tag: '나눔' }] }, { k: 'word', qs: [{ id: 's2b', text: '시므온은 어떤 사람으로 그려지고 있나요?', tag: '관찰' }, { id: 's2c', text: '아기를 안은 시므온은 어떤 마음이었을까요?', tag: '해석' }] }, { k: 'life', qs: [{ id: 's2d', text: '지금 내가 오래 기다리고 있는 것은 무엇인가요?', tag: '나눔' }, { id: 's2e', text: '기다리다 지칠 때 나를 붙들어 준 것은 무엇이었나요?', tag: '나눔' }] }, { k: 'pray', qs: [{ id: 's2f', text: '옆 사람의 기다림을 위해 한 문장으로 기도해 준다면 어떻게 기도하고 싶으세요?', tag: '나눔' }] }],
      acts: ['기다리는 일을 하나 적고 날마다 기도하기'], prays: ['오래 기다리는 분들을 위해'], reviews: [{ id: 'r_s1', date: sunday(-1), cell: '믿음목장', by: '박가상 집사', mins: { open: 14, word: 15, life: 34, pray: 9 }, good: ['s2d'], memo: '"오래 기다리는 것"을 물었을 때 조용했지만, 한 분이 시작하자 모두 이야기했다.' }, { id: 'r_s2', date: sunday(-1), cell: '소망목장', by: '최모형 권사', mins: { open: 12, word: 18, life: 31, pray: 10 }, good: ['s2d', 's2f'], memo: '' }] });
    var o = MG.makeDraft(db, { title: '길을 내시는 하나님', ref: '이사야 43:16-21', date: sunday(1), preacher: '김예시 목사', summary: '하나님은 바다 가운데 길을 내셨고, 이제 광야에 길을 내겠다고 하십니다. 옛일에 묶이지 말고 새 일을 보라고 하십니다.' }); o.id = 'g_s3'; o.sample = true;
    db.guides = [p, g, o]; db.bank = [MG.bankItem({ id: 'b_s1', step: 'open', tag: '나눔', text: '우리 목장에서 함께 먹은 음식 가운데 다시 먹고 싶은 것은 무엇인가요?', theme: '우리 목장', easy: true })]; return MG.normalize(db);
  }
  MG.Sample = { build: build };
})(typeof window !== 'undefined' ? window : globalThis);

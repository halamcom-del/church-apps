/* =========================================================================
   목장 교안 1.0 — content (질문 은행 · 용어 풀이 · 교안 초안 만들기)
   질문은 모두 새로 지은 것입니다. [번호, 단계, 갈래, 주제, 새가족도 편함, 글]
   ========================================================================= */
(function (root) {
  'use strict';
  var MG = root.MG;
  var THEMES = ['누구나', '성탄·대림', '새해', '사순·부활', '성령·선교', '감사', '위로', '공동체', '기도', '가정', '제자'];
  var RAW = [
    ['open', '나눔', '누구나', 1, '지난 한 주를 날씨로 표현한다면 어떤 날씨였나요?'],
    ['open', '나눔', '누구나', 1, '이번 주에 나를 웃게 한 일을 하나 들려주세요.'],
    ['open', '나눔', '누구나', 1, '요즘 가장 자주 먹는 음식은 무엇인가요?'],
    ['open', '나눔', '누구나', 1, '하루 가운데 가장 좋아하는 시간은 언제인가요?'],
    ['open', '나눔', '누구나', 1, '어릴 때 살던 동네를 떠올리면 어떤 장면이 먼저 생각나나요?'],
    ['open', '나눔', '누구나', 1, '최근에 누군가에게 들은 고마운 말은 무엇이었나요?'],
    ['open', '나눔', '위로', 1, '마음이 지칠 때 찾아가는 곳이나 하는 일은 무엇인가요?'],
    ['open', '나눔', '가정', 1, '우리 집에서 가장 오래된 물건에는 어떤 이야기가 담겨 있나요?'],
    ['open', '나눔', '성탄·대림', 1, '성탄절 하면 가장 먼저 떠오르는 장면은 무엇인가요?'],
    ['open', '나눔', '성탄·대림', 1, '지금까지 받은 선물 가운데 가장 기억에 남는 것은 무엇인가요?'],
    ['open', '나눔', '성탄·대림', 1, '무언가를 손꼽아 기다렸던 때는 언제였나요?'],
    ['open', '나눔', '새해', 1, '새해에 꼭 한 번 가 보고 싶은 곳은 어디인가요?'],
    ['open', '나눔', '새해', 1, '지난해의 나에게 한마디를 건넨다면 어떤 말을 해 주고 싶으세요?'],
    ['open', '나눔', '사순·부활', 1, '겨울이 지나고 봄이 온 것을 무엇을 보고 아시나요?'],
    ['open', '나눔', '사순·부활', 1, '다시 시작할 힘을 얻었던 때는 언제였나요?'],
    ['open', '나눔', '감사', 1, '오늘 여기 오기까지 고마웠던 사람은 누구인가요?'],
    ['open', '나눔', '감사', 1, '올해 거둔 것 가운데 작지만 뿌듯한 것은 무엇인가요?'],
    ['open', '나눔', '공동체', 1, '이 모임에서 처음 만난 날, 무엇이 기억에 남아 있나요?'],
    ['open', '나눔', '성령·선교', 1, '다른 나라나 낯선 동네에서 받은 친절은 어떤 것이었나요?'],
    ['word', '관찰', '누구나', 1, '본문을 돌아가며 한 절씩 읽고, 눈에 머문 낱말을 하나씩 말해 주세요.'],
    ['word', '관찰', '누구나', 0, '본문에서 되풀이되는 말은 무엇인가요?'],
    ['word', '관찰', '누구나', 0, '본문에 나오는 사람들은 저마다 어떻게 움직이고 있나요?'],
    ['word', '관찰', '누구나', 0, '이야기의 앞과 뒤에서 무엇이 달라졌나요?'],
    ['word', '관찰', '누구나', 1, '본문에서 어렵거나 낯설게 들린 말은 무엇인가요?'],
    ['word', '관찰', '누구나', 1, '이 장면을 그림으로 그린다면 무엇을 가장 크게 그리고 싶으세요?'],
    ['word', '해석', '누구나', 0, '이 본문에서 하나님은 어떤 분으로 보이나요?'],
    ['word', '해석', '누구나', 0, '이 말씀을 처음 들은 사람들은 어떤 마음이었을까요?'],
    ['word', '해석', '누구나', 1, '이 말씀을 요즘 말로 바꾸면 어떻게 말할 수 있을까요?'],
    ['word', '해석', '성탄·대림', 0, '하나님이 약한 아기로 오신 까닭은 무엇일까요?'],
    ['word', '해석', '사순·부활', 0, '예수님은 이 길을 걸으며 무엇을 바라보고 계셨을까요?'],
    ['word', '해석', '성령·선교', 0, '성령이 오신 뒤에 제자들에게 달라진 것은 무엇인가요?'],
    ['word', '심화', '누구나', 0, '이 본문과 함께 떠오르는 다른 성경 이야기는 무엇인가요?'],
    ['word', '심화', '제자', 0, '이 말씀이 우리 교회와 동네에는 어떤 뜻으로 들리나요?'],
    ['life', '적용', '누구나', 0, '이 말씀이 요즘 내 삶의 어느 자리에 가장 필요한가요?'],
    ['life', '적용', '누구나', 0, '이 말씀대로 살려고 할 때 무엇이 가장 어려운가요?'],
    ['life', '적용', '누구나', 1, '이번 주에 한 가지만 해 본다면 무엇부터 해 보고 싶으세요?'],
    ['life', '나눔', '성탄·대림', 0, '내 삶에서 빛이 필요한 곳은 어디인가요?'],
    ['life', '적용', '성탄·대림', 0, '올 성탄에 혼자 지낼 것 같은 이웃을 떠올려 보세요. 무엇을 함께할 수 있을까요?'],
    ['life', '나눔', '새해', 0, '지난 한 해, 하나님이 붙들어 주셨다고 느낀 때는 언제였나요?'],
    ['life', '적용', '새해', 0, '새해에 내려놓고 싶은 것과 붙잡고 싶은 것은 무엇인가요?'],
    ['life', '적용', '사순·부활', 0, '하나님 앞에서 방향을 돌려야 할 곳은 어디인가요?'],
    ['life', '나눔', '사순·부활', 0, '끝났다고 생각한 자리에서 새로 시작된 일은 무엇이었나요?'],
    ['life', '적용', '성령·선교', 0, '복음을 전하고 싶은 한 사람에게 어떤 말로 다가가고 싶으세요?'],
    ['life', '나눔', '감사', 0, '당연하게 여겼는데 돌아보니 은혜였던 것은 무엇인가요?'],
    ['life', '적용', '감사', 1, '이번 주에 고맙다고 말하고 싶은 사람은 누구인가요?'],
    ['life', '나눔', '위로', 0, '힘들 때 나를 버티게 해 준 것은 무엇이었나요?'],
    ['life', '적용', '위로', 0, '지금 위로가 필요한 사람 곁에서 우리가 할 수 있는 작은 일은 무엇일까요?'],
    ['life', '나눔', '공동체', 0, '우리 목장이 서로에게 힘이 되었던 때는 언제였나요?'],
    ['life', '적용', '공동체', 0, '마음이 멀어진 사람과 다시 이어지려면 무엇부터 할 수 있을까요?'],
    ['life', '나눔', '기도', 0, '기도가 잘 되지 않을 때, 나는 어떻게 하나님께 다가가나요?'],
    ['life', '적용', '기도', 0, '하루 가운데 언제, 어디에서 기도하면 이어 갈 수 있을까요?'],
    ['life', '적용', '가정', 0, '이 말씀을 우리 집 식탁으로 가져간다면 무엇이 달라질까요?'],
    ['life', '적용', '제자', 0, '일터나 학교에서 예수님의 제자로 산다는 것은 어떤 모습일까요?'],
    ['pray', '나눔', '누구나', 1, '오늘 나눈 이야기 가운데 함께 기도하고 싶은 것은 무엇인가요?'],
    ['pray', '나눔', '누구나', 1, '오늘 들은 이야기 가운데 마음에 오래 남을 한마디는 무엇인가요?'],
    ['pray', '적용', '누구나', 0, '이번 주에 붙들고 싶은 한 구절은 어디인가요?'],
    ['pray', '나눔', '기도', 1, '옆 사람을 위해 한 문장으로 기도해 준다면 어떻게 기도하고 싶으세요?'],
    ['pray', '적용', '공동체', 0, '먼저 전화 한 통 걸어 보고 싶은 분은 누구인가요?']
  ];
  var BANK = RAW.map(function (r, i) { return { id: 'std' + (i + 1), step: r[0], tag: r[1], theme: r[2], easy: !!r[3], text: r[4], mine: false }; });
  function bank(db) { return db.bank.concat(BANK); }

  var WORDS = [
    ['임마누엘', '"하나님이 우리와 함께 계시다"라는 뜻의 이름', '마 1:23'], ['성육신', '하나님이 사람이 되어 우리 가운데 오신 일', '요 1:14'], ['샬롬', '다툼이 없는 것을 넘어 모든 것이 온전한 평화', '민 6:26'], ['은혜', '받을 자격이 없는데 거저 주시는 하나님의 사랑', '엡 2:8'],
    ['언약', '하나님이 백성과 맺으신 변하지 않는 약속', '창 17:7'], ['메시아', '기름 부음을 받은 분, 곧 하나님이 보내기로 약속하신 구원자', '요 1:41'], ['회개', '후회에 그치지 않고 하나님께로 방향을 돌리는 것', '행 3:19'], ['구원', '죄와 죽음에서 건져 하나님과 함께 살게 하시는 일', '엡 2:8'],
    ['부활', '예수님이 죽음을 이기고 다시 살아나신 일이며 우리의 소망', '고전 15:20'], ['십자가', '예수님이 우리 죄를 지고 죽으신 자리', '벧전 2:24'], ['성령', '우리 안에 계시며 돕고 가르치시는 하나님의 영', '요 14:26'], ['복음', '예수 그리스도를 통해 하나님이 주신 기쁜 소식', '막 1:15'],
    ['제자', '예수님을 배우고 따르는 사람', '마 16:24'], ['안식', '일을 멈추고 하나님 안에서 쉬는 것', '출 20:8'], ['대림절', '오신 주님을 기억하고 다시 오실 주님을 기다리는 네 주간', '사 40:3'], ['사순절', '부활절 전 40일 동안 예수님의 고난을 묵상하는 절기', '마 4:2'],
    ['칭의', '하나님이 우리를 의롭다고 받아 주시는 것', '롬 5:1'], ['성화', '하나님을 닮아 가도록 날마다 새로워지는 것', '살전 4:3'], ['교제', '하나님과, 또 서로와 삶을 함께 나누는 것', '행 2:42'], ['중보기도', '다른 사람을 위해 대신 드리는 기도', '딤전 2:1'],
    ['하나님 나라', '하나님이 다스리시는 곳, 이미 왔고 아직 다 이루어지지 않은 나라', '막 1:15'], ['소망', '아직 보이지 않아도 하나님의 약속을 믿고 기다리는 마음', '롬 8:24'], ['긍휼', '아픈 사람과 함께 아파하며 손 내미는 마음', '눅 10:33'], ['영광', '하나님의 무게와 빛이 드러나는 것', '시 19:1']
  ].map(function (w) { return { term: w[0], mean: w[1], ref: w[2] }; });
  function findWords(text, max) { text = String(text || ''); return WORDS.map(function (w) { return { w: w, i: text.indexOf(w.term) }; }).filter(function (x) { return x.i >= 0; }).sort(function (a, b) { return a.i - b.i; }).slice(0, max || 3).map(function (x) { return x.w; }); }

  /* 날짜에 맞는 주제. 특별한 날이 앞뒤 며칠 안이면 그날, 아니면 절기 */
  function themeOf(date) {
    var L = root.Liturgy; if (!L) return '누구나'; var d = MG.parseISO(date), md = date.slice(5); if (md >= '12-28' || md <= '01-10') return '새해';
    var sp = { thanksgiving: '감사', firstfruits: '감사', children: '가정', parents: '가정', newyear: '새해' }, hit = ''; try { L.upcomingSpecials(MG.parseISO(MG.addDays(date, -3)), 7).forEach(function (x) { if (!hit && MG.has(sp, x.key)) hit = sp[x.key]; }); } catch (e) {}
    if (hit) return hit; var k = L.seasonOf(d, 'general').key; return { advent: '성탄·대림', christmas: '성탄·대림', lent: '사순·부활', holyweek: '사순·부활', easter: '사순·부활', pentecost: '성령·선교' }[k] || '누구나';
  }
  function seasonName(date) { var L = root.Liturgy; if (!L) return ''; try { return L.seasonOf(MG.parseISO(date), 'general').label || ''; } catch (e) { return ''; } }
  /* 은행에서 고르기: 주제가 맞고, 최근에 쓰지 않았고, 이미 고른 것과 겹치지 않는 것 */
  function pick(db, step, themes, taken, n, easy) {
    var out = [], L = bank(db).filter(function (b) { return b.step === step && (!easy || b.easy); });
    var score = function (b, i) { var t = themes.indexOf(b.theme), u = MG.usedBefore(db, b.text, '', 0.9)[0]; return (t < 0 ? 50 : t * 4) + (u ? 100 - Math.min(90, Math.max(0, -MG.daysTo(u.g.date)) / 4) : 0) + i / 1000; };
    L.map(function (b, i) { return { b: b, s: score(b, i) }; }).sort(function (a, b) { return a.s - b.s; }).forEach(function (x) { if (out.length < n && !taken.concat(out).some(function (t) { return MG.alike(t.text || t, x.b.text) >= 0.62; })) out.push(x.b); }); return out;
  }
  var TIP = { open: '정답이 없는 질문입니다. 목자가 먼저 짧게 답하면 말문이 트입니다.', word: '본문을 다시 보며 답하게 해 주세요. 설명은 짧게, 발견은 함께.', life: '먼저 1분쯤 생각할 시간을 주세요. 말하기 어려운 분은 넘어가도 괜찮다고 알려 주세요.', pray: '들은 이야기는 이 자리에만 두기로 약속하고 기도합니다.' };

  /* 설교에서 온 재료 → 교안 초안. 만든 질문은 모두 고칠 수 있음 */
  function makeDraft(db, src) {
    src = src || {}; var date = MG.isDate(src.date) ? src.date : MG.todayISO(), th = themeOf(date), themes = [th, '누구나'], title = MG.line(src.title, 120), ref = MG.line(src.ref, 100), sum = MG.memo(src.summary, 3000).trim(), core = MG.line(src.core, 300), key = MG.lines(src.summary)[0] || '';
    var given = MG.arr(src.questions).map(function (q) { return MG.line(q, 400).replace(/^(\d{1,2}[.)]|[-•·*①-⑳])\s*/, ''); }).filter(function (q) { return q.length > 3; }).slice(0, 8), g = MG.guide({ title: title, ref: ref, date: date, preacher: src.preacher, series: src.series, core: core, summary: sum || core, target: db.settings.target, occasion: seasonName(date), sermonRef: src.sermonRef });
    var Q = function (k, text, tag, tip) { MG.stepIn(g, k).qs.push(MG.question({ text: text, tag: tag, tip: tip || TIP[k] }, k)); }, B = function (k, n, easy) { pick(db, k, themes, given.concat(g.steps.reduce(function (a, s) { return a.concat(s.qs); }, [])), n, easy).forEach(function (b) { Q(k, b.text, b.tag); }); };
    B('open', 2, true);
    var look = given.filter(function (q) { return /(본문|구절|말씀에서|몇 절|등장|이야기에서|장면)/.test(q); }), live = given.filter(function (q) { return look.indexOf(q) < 0; });
    look.slice(0, 3).forEach(function (q) { Q('word', q, '관찰'); }); live = live.concat(look.slice(3));
    if (!look.length) Q('word', (ref ? josa(ref) : '본문을') + ' 돌아가며 한 절씩 읽고, 눈에 머문 낱말을 하나씩 말해 주세요.', '관찰');
    if (core || key) { var c = (core || key).split(/[.!?。]\s*/)[0], short = c.length > 50 ? c.slice(0, 48).replace(/\s\S*$/, '') + '…' : c; Q('word', '설교에서 "' + short.replace(/["“”.]+/g, '').trim() + '"라는 말씀을 들었습니다. 본문 어디에서 그렇게 느끼셨나요?', '해석'); }
    if (MG.stepIn(g, 'word').qs.length < 3) B('word', 3 - MG.stepIn(g, 'word').qs.length);
    live.slice(0, 4).forEach(function (q) { Q('life', q, '적용'); }); if (MG.stepIn(g, 'life').qs.length < 3) B('life', 3 - MG.stepIn(g, 'life').qs.length); B('pray', 1);
    g.words = findWords([title, core, sum].join(' '), 3).map(MG.word);
    g.open = '하나님, 한 주를 지켜 주시고 이 자리에 함께 모이게 하시니 고맙습니다. ' + (title ? '"' + title + '" 말씀을 다시 나눌 때 ' : '말씀을 나눌 때 ') + '서로의 이야기를 귀하게 듣게 하시고, 우리 마음에 주시는 말씀을 듣게 해 주세요. 예수님 이름으로 기도합니다. 아멘.';
    g.close = '하나님, 오늘 나눈 말씀과 서로의 이야기를 마음에 담아 갑니다. 저마다의 자리로 돌아가 말씀대로 한 걸음 살아 보게 하시고, 다시 만날 때까지 지켜 주세요. 예수님 이름으로 기도합니다. 아멘.';
    g.acts = [{ text: ref ? '이번 주에 ' + josa(ref) + ' 한 번 더 천천히 읽기' : '이번 주에 본문을 한 번 더 천천히 읽기' }, { text: '목장 식구 한 분에게 안부 전하기' }].map(function (x) { return MG.item(x, 'a'); });
    g.prays = [{ text: '오늘 말씀이 한 주의 삶으로 이어지도록' }, { text: '몸과 마음이 아픈 분들의 회복을 위해' }, { text: '오늘 함께하지 못한 목장 식구들을 위해' }].map(function (x) { return MG.item(x, 'p'); }); return g;
  }
  function josa(w) { return MG.josa(w, '을/를'); }

  Object.assign(MG, { THEMES: THEMES, BANK: BANK, bank: bank, WORDS: WORDS, findWords: findWords, themeOf: themeOf, pick: pick, makeDraft: makeDraft, STEP_TIP: TIP });
})(typeof window !== 'undefined' ? window : globalThis);

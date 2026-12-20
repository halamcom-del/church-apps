/* =========================================================================
   찬양 콘티 2.3 — 샘플 데이터
   곡 6개의 가사·코드는 이 앱을 위해 새로 지은 예시입니다(실제 찬양곡 아님, 자유 사용).
   사람 이름은 모두 가상입니다. 날짜는 오늘 기준으로 계산합니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var PC = root.PC;

  var SONGS = [
    { id: 'song_s1', title: '새 아침의 노래', artist: '예시 곡 · 찬양 콘티 샘플', originalKey: 'G', bpm: 118, time: '4/4',
      form: 'I - V1 - C - V2 - C - C - O', tags: ['경배', '아침', '기쁨'],
      memo: '밝게 시작하는 첫 곡. 마지막 후렴 반복 때 드럼 빼고 손뼉.',
      chordpro: [
        '{title: 새 아침의 노래}', '{key: G}', '{tempo: 118}',
        '{section: I}', '[G] [D] [Em] [C]',
        '{section: V1}',
        '[G]새 아침 햇살이 [D]창을 두드릴 때', '[Em]주의 신실하심 [C]다시 노래해',
        '[G]어제의 눈물도 [D]주가 닦으시니', '[C]오늘을 [D]주께 [G]드려요',
        '{section: C}',
        '[C]찬양해 [D]온 맘 다해', '[Em]주의 이름 [G/B]높이 들어', '[C]새 노래로 [D]주께 나가리', '[C]주는 [D]나의 [G]기쁨',
        '{section: V2}',
        '[G]길 위의 걸음도 [D]주가 아시오니', '[Em]두려움 없이 [C]나 걸어가리',
        '[G]연약한 손을 [D]붙드시는 주님', '[C]오늘도 [D]함께 [G]하시네',
        '{section: O}', '[G] [D] [Em] [C] [G]'
      ].join('\n') },
    { id: 'song_s2', title: '빛으로 오신 주', artist: '예시 곡 · 찬양 콘티 샘플', originalKey: 'D', bpm: 72, time: '4/4',
      form: 'I - V1 - V2 - C - C - O', tags: ['대림', '성탄', '빛', '소망'],
      memo: '대림절·성탄절. 1절은 건반만, 2절부터 밴드.',
      chordpro: [
        '{title: 빛으로 오신 주}', '{key: D}', '{tempo: 72}',
        '{section: I}', '[D] [A/C#] [Bm] [G]',
        '{section: V1}',
        '[D]어둔 밤 지나 [A/C#]새벽이 오듯', '[Bm]소망의 빛이 [G]세상에 오네',
        '[D]낮은 곳으로 [A]오신 그 사랑', '[G]우릴 [A]찾아 [D]오셨네',
        '{section: V2}',
        '[D]말구유 위에 [A/C#]누이신 아기', '[Bm]하늘의 영광 [G]내려놓으셨네',
        '[D]가난한 맘에 [A]임하신 평화', '[G]우릴 [A]품어 [D]주시네',
        '{section: C}',
        '[G]오소서 [A]임마누엘', '[F#m]우리 [Bm]안에 오소서', '[G]기다리는 [A]이 맘 위에', '[Em7]빛으로 [A]오소[D]서',
        '{section: O}', '[G] [A] [D]'
      ].join('\n') },
    { id: 'song_s3', title: '고요한 기다림', artist: '예시 곡 · 찬양 콘티 샘플', originalKey: 'Em', bpm: 66, time: '4/4',
      form: 'V1 - C - V2 - C - B - C', tags: ['기도', '대림', '기다림', '묵상'],
      memo: '기도 시간 전. 브릿지 후 후렴은 아주 작게.',
      chordpro: [
        '{title: 고요한 기다림}', '{key: Em}', '{tempo: 66}',
        '{section: V1}',
        '[Em]주 앞에 [C]고요히 [G]앉아 [D]', '[Em]내 맘의 [C]소리를 [D]내려놓네',
        '[Em]말하지 [C]않아도 [G]아시는 [D]주', '[C]그 품에 [D]나 [Em]쉬네',
        '{section: C}',
        '[C]기다리네 [D]주의 때를', '[G]바라보네 [Em]주의 얼굴', '[C]더디 와도 [D]늦지 않는', '[C]주의 [D]약속 [Em]믿네',
        '{section: V2}',
        '[Em]바람이 [C]멈추고 [G]물결 [D]잔잔할 때', '[Em]들리는 [C]세미한 [D]음성',
        '[Em]두려워 [C]말아라 [G]내가 [D]있다', '[C]그 말씀 [D]붙[Em]드네',
        '{section: B}',
        '{c: 점점 작게}',
        '[Am]밤이 깊을수록 [Em]아침은 가까워', '[Am]눈물 [B7]뒤에 [Em]주의 위로'
      ].join('\n') },
    { id: 'song_s4', title: '들판의 꽃처럼', artist: '예시 곡 · 찬양 콘티 샘플', originalKey: 'A', bpm: 96, time: '4/4',
      form: 'I - V1 - C - V2 - C - O', tags: ['감사', '창조', '일상'],
      memo: '',
      chordpro: [
        '{title: 들판의 꽃처럼}', '{key: A}', '{tempo: 96}',
        '{section: I}', '[A] [E] [F#m] [D]',
        '{section: V1}',
        '[A]들판에 핀 [E]작은 꽃도', '[F#m]주가 입히[D]시네', '[A]공중 나는 [E]새 한 마리', '[D]주가 [E]먹이[A]시네',
        '{section: C}',
        '[D]염려 대신 [E]감사로', '[C#m]오늘을 [F#m]살아가리', '[D]내일 일은 [E]주께 맡기고', '[D]감사 [E]노래 [A]하리',
        '{section: V2}',
        '[A]빈 손으로 [E]나아가도', '[F#m]채우시는 [D]주', '[A]넘치도록 [E]부으신 은혜', '[D]세어 [E]보아[A]요',
        '{section: O}', '[D] [E] [A]'
      ].join('\n') },
    { id: 'song_s5', title: '함께 걷는 길', artist: '예시 곡 · 찬양 콘티 샘플', originalKey: 'C', bpm: 128, time: '4/4',
      form: 'I - V1 - P - C - V2 - P - C - B - C×2 - O', tags: ['공동체', '파송', '동행', '기쁨'],
      memo: '파송 찬양. 브릿지에서 한 키 올려도 좋음.',
      chordpro: [
        '{title: 함께 걷는 길}', '{key: C}', '{tempo: 128}',
        '{section: I}', '[C] [G] [Am] [F]',
        '{section: V1}',
        '[C]주가 부르신 [G]이 길 위에', '[Am]우리 함께 [F]서 있네', '[C]서로의 짐을 [G]나눠 지고', '[F]한 걸음 [G]내딛네',
        '{section: P}',
        '[Dm]혼자가 [Em]아니야', '[F]주의 손이 [G]우릴 이끄네',
        '{section: C}',
        '[C]함께 걷는 [G]이 길', '[Am]사랑으로 [F]걸어가', '[C]세상 끝까지 [G]주의 빛을', '[F]전하[G]리[C]',
        '{section: V2}',
        '[C]지친 이웃을 [G]일으키며', '[Am]주의 손이 [F]되리라', '[C]작은 섬김이 [G]모일 때', '[F]주의 나라 [G]보이리',
        '{section: B}',
        '[F]보내소서 [G]우릴 보내소서', '[Am]주가 [Em]가신 그 [F]길로 [G]',
        '{section: O}', '[F] [G] [C]'
      ].join('\n') },
    { id: 'song_s6', title: '은혜의 강가에서', artist: '예시 곡 · 찬양 콘티 샘플', originalKey: 'Bb', bpm: 80, time: '4/4',
      form: 'V1 - C - V2 - C - C', tags: ['은혜', '회개', '십자가', '보혈'],
      memo: '설교 전 마지막 곡으로 자주 씀.',
      chordpro: [
        '{title: 은혜의 강가에서}', '{key: Bb}', '{tempo: 80}',
        '{section: V1}',
        '[Bb]은혜의 강가에 [F/A]나 서 있네', '[Gm]목마른 내 영혼 [Eb]주께 나가네',
        '[Bb]다 갚을 수 없는 [F]그 사랑 앞에', '[Eb]빈 마음 [F]드려[Bb]요',
        '{section: C}',
        '[Eb]흐르네 [F]주의 은혜', '[Dm]십자가 [Gm]그 사랑으로', '[Eb]씻으시네 [F]새롭게 하시네', '[Eb]나를 [F]살리[Bb]네',
        '{section: V2}',
        '[Bb]무너진 자리에 [F/A]다시 세우신', '[Gm]넘어진 나를 [Eb]일으키신 주',
        '[Bb]그 강물 따라 [F]나 걸어가리', '[Eb]주만 [F]따라[Bb]가리'
      ].join('\n') }
  ];

  var PEOPLE = [
    ['김은솔', ['인도', '싱어']], ['윤가람', ['싱어', '인도']], ['박하은', ['건반']], ['이도윤', ['어쿠스틱 기타', '일렉 기타']],
    ['최준서', ['베이스']], ['한시온', ['드럼']], ['오세빈', ['자막·방송']], ['정다솜', ['싱어']]
  ];
  var TEAM = [['인도', '김은솔'], ['싱어', '윤가람'], ['싱어', '정다솜'], ['건반', '박하은'], ['어쿠스틱 기타', '이도윤'], ['베이스', '최준서'], ['드럼', '한시온'], ['자막·방송', '오세빈']];

  function build() {
    var db = PC.emptyDB();
    var stamp = PC.now().toISOString();
    db.settings.team = '은혜교회 찬양팀';
    db.settings.church = '은혜교회';
    db.settings.me = { name: '김은솔', instrument: 'vocal' };
    db.settings.onboarded = true;
    db.songs = SONGS.map(function (s) { var o = PC.normalizeSong(s); o.createdAt = o.updatedAt = stamp; return o; });
    PC.byId(db.songs, 'song_s1').leaderKeys = { '김은솔': 'G', '윤가람': 'A' };
    db.people = PEOPLE.map(function (p, i) { return PC.normalizePerson({ id: 'pp_s' + i, name: p[0], roles: p[1], phone: i === 6 ? '' : '010-0000-00' + PC.pad(i + 11) }); });
    var team = TEAM.map(function (t) { return { role: t[0], name: t[1] }; });

    var sun = PC.nextSundayISO();
    function S(off) { return PC.addDays(sun, off); }
    function mk(id, name, date, leader, items, extra) {
      var s = PC.normalizeSet(Object.assign({
        id: id, name: name, date: date, leader: leader, team: team,
        items: items.map(function (x, i) { return { id: id + '_i' + i, songId: x[0], key: x[1] || '', capo: x[2] == null ? 'auto' : x[2], form: x[3] || '', note: x[4] || '', trans: x[5] || null }; }),
        createdAt: stamp, updatedAt: stamp
      }, extra || {}));
      db.sets.push(s);
    }
    /* 다가오는 예배 */
    mk('set_s0', '주일 2부 예배', S(0), '김은솔', [
      ['song_s1', 'G', 'auto', '', '밝게 시작. 인트로 2번 돌고 바로 1절'],
      ['song_s5', 'A', 'auto', 'I - V1 - P - C - V2 - P - C - C - O', '2절은 싱어 둘이 화음'],
      ['song_s6', 'Bb', 'auto', '', '설교 전 마지막 곡. 후렴 반복은 인도자 신호', { kind: 'pad', text: '건반 패드 4마디, 인도자 짧은 멘트' }],
      ['song_s3', 'Em', 'auto', '', '기도 시간 배경. 브릿지 후 후렴은 피아노만', { kind: 'pray', text: '설교 후 합심 기도로 이어 감' }]
    ], { scripture: '이사야 9:2-7', theme: '빛, 기다림', memo: '리허설 주일 오전 9:30 · 본당' });
    mk('set_s1', '성탄 전야 예배', S(4), '윤가람', [
      ['song_s2', 'D', 'auto', '', '촛불 점화 때'],
      ['song_s4', 'A', 'auto', 'V1 - C - V2 - C', '']
    ], { scripture: '누가복음 2:8-14', theme: '성탄, 기쁨' });
    /* 지난 예배 (이력·추천·반복 경고용) */
    mk('set_p1', '주일 2부 예배', S(-7), '김은솔', [['song_s1', 'G'], ['song_s4', 'A'], ['song_s6', 'Bb']]);
    mk('set_p2', '금요 기도회', S(-9), '윤가람', [['song_s3', 'Em'], ['song_s6', 'A', 0]]);
    mk('set_p3', '주일 2부 예배', S(-14), '김은솔', [['song_s3', 'Em'], ['song_s5', 'C'], ['song_s6', 'Bb']]);
    mk('set_p4', '주일 2부 예배', S(-21), '윤가람', [['song_s4', 'A'], ['song_s5', 'D'], ['song_s3', 'Em']]);
    mk('set_p5', '주일 2부 예배', S(-35), '김은솔', [['song_s1', 'A'], ['song_s4', 'G']]);
    mk('set_p6', '주일 2부 예배', S(-42), '김은솔', [['song_s5', 'C'], ['song_s6', 'Bb']]);
    return db;
  }

  PC.Sample = { build: build, SONGS: SONGS };
})(typeof window !== 'undefined' ? window : globalThis);
